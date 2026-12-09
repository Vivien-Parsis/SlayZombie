import * as THREE from 'three';

/**
 * AudioManager.js — Moteur audio procédural Web Audio API avec spatialisation 3D
 * et sous-titres d'accessibilité.
 *
 * Caractéristiques :
 * - Synthèse 100% procédurale (aucun fichier externe requis, aucun 404, compatible Electron & Docker)
 * - Spatialisation 3D native via PannerNode positionné selon la caméra
 * - Volume principal réactif aux paramètres utilisateur
 * - Pause / reprise automatique lors des changements d'état du jeu
 * - Sous-titres sonores d'accessibilité affichés via UIManager
 * - Drone d'ambiance post-apocalyptique continu
 */

export class AudioManager {
  /**
   * @param {object} options
   * @param {import('../core/Game.js').Game} options.game
   * @param {import('../core/I18n.js').I18n} options.i18n
   * @param {import('../ui/UIManager.js').UIManager} [options.ui]
   * @param {THREE.Camera} options.camera
   */
  constructor({ game, i18n, ui, camera }) {
    this.game = game;
    this.i18n = i18n;
    this.ui = ui;
    this.camera = camera;

    this.ctx = null;
    this.masterGain = null;
    this._ambientSession = null;
    this._ambientConfig = {
      preset: 'industrial',
      baseFreq: 55,
      detuneFreq: 57.5,
      filterFreq: 220,
      lfoRate: 0.14,
      noiseLevel: 0.04,
      gain: 0.14,
    };
    this._unlocked = false;
    this._noiseBuffer = null;

    this._lastGroanTime = 0;
    this._ambientRunning = false;

    this._listenerFwd = new THREE.Vector3();
    this._listenerUp = new THREE.Vector3();

    this._initAudioContext();
    this._bindEvents();
  }

  _initAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      this.ctx = new AudioContextClass();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.game.settings.volume ?? 0.8;
      this.masterGain.connect(this.ctx.destination);
      this._createNoiseBuffer();
    } catch (e) {
      console.warn('[Audio] Impossible d\'initialiser l\'AudioContext :', e);
    }
  }

  _unlock() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this._unlocked = true;
    if (!this._ambientRunning && this.game.state === 'PLAYING') {
      this.startAmbient();
    }
  }

  _bindEvents() {
    const unlockHandler = () => this._unlock();
    window.addEventListener('click', unlockHandler, { passive: true });
    window.addEventListener('keydown', unlockHandler, { passive: true });
    window.addEventListener('mousedown', unlockHandler, { passive: true });

    this.game.on('settings', (settings) => {
      if (this.masterGain && typeof settings.volume === 'number') {
        const targetVol = Math.max(0, Math.min(1, settings.volume));
        this.masterGain.gain.setTargetAtTime(targetVol, this.ctx?.currentTime || 0, 0.05);
      }
    });

    this.game.on('state', ({ to }) => {
      if (to === 'PLAYING') {
        this._unlock();
        this.startAmbient();
      } else {
        this.pauseAmbient();
      }
    });

    this.game.on('newgame', () => {
      this._unlock();
      this.startAmbient();
    });

    this.game.on('gameover', () => {
      this.pauseAmbient();
    });
  }

  _createNoiseBuffer() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 2; // 2 secondes de bruit blanc
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuffer = buffer;
  }

  // ───────────────────────────── Spatialisation 3D ─────────────────────────────

  _createPanner(position) {
    if (!this.ctx) return null;
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 2.0;
    panner.maxDistance = 45.0;
    panner.rolloffFactor = 1.2;

    if (position) {
      const x = position.x ?? 0;
      const y = position.y ?? 0;
      const z = position.z ?? 0;
      if (panner.positionX) {
        panner.positionX.setValueAtTime(x, this.ctx.currentTime);
        panner.positionY.setValueAtTime(y, this.ctx.currentTime);
        panner.positionZ.setValueAtTime(z, this.ctx.currentTime);
      } else {
        panner.setPosition(x, y, z);
      }
    }
    return panner;
  }

  updateListener() {
    if (!this.ctx || !this.camera) return;
    const l = this.ctx.listener;
    const pos = this.camera.position;
    const now = this.ctx.currentTime;

    // Position du joueur
    if (l.positionX) {
      l.positionX.setValueAtTime(pos.x, now);
      l.positionY.setValueAtTime(pos.y, now);
      l.positionZ.setValueAtTime(pos.z, now);
    } else {
      l.setPosition(pos.x, pos.y, pos.z);
    }

    // Orientation de la caméra
    const fwd = this._listenerFwd;
    const up = this._listenerUp.set(0, 1, 0);
    this.camera.getWorldDirection(fwd);
    up.applyQuaternion(this.camera.quaternion);

    if (l.forwardX) {
      l.forwardX.setValueAtTime(fwd.x, now);
      l.forwardY.setValueAtTime(fwd.y, now);
      l.forwardZ.setValueAtTime(fwd.z, now);
      l.upX.setValueAtTime(up.x, now);
      l.upY.setValueAtTime(up.y, now);
      l.upZ.setValueAtTime(up.z, now);
    } else {
      l.setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z);
    }
  }

  // ───────────────────────────── Sous-titres Sonores ─────────────────────────────

  _notifySubtitle(key, fallback) {
    if (!this.game.settings.accessibility?.subtitles) return;
    const text = this.i18n ? this.i18n.t(`subtitles.${key}`) : fallback;
    if (this.ui?.showSubtitle) {
      this.ui.showSubtitle(text || fallback);
    }
  }

  // ───────────────────────────── Tirs d'armes ─────────────────────────────

  playWeaponFire(id) {
    if (!this.ctx || !this._unlocked) return;
    const now = this.ctx.currentTime;

    switch (id) {
      case 'rusty_pistol': {
        this._notifySubtitle('rusty_pistol', '[Tir de pistolet rouillé]');
        // 1. Détonation plus sèche et légère
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.06);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.08);

        // 2. Claquement sec métallique usé
        if (this._noiseBuffer) {
          const noise = this.ctx.createBufferSource();
          noise.buffer = this._noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(1800, now);
          filter.Q.value = 2.4;
          const nGain = this.ctx.createGain();
          nGain.gain.setValueAtTime(0.45, now);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(this.masterGain);
          noise.start(now);
          noise.stop(now + 0.09);
        }
        break;
      }

      case 'pistol': {
        this._notifySubtitle('pistol', '[Tir de pistolet]');
        // 1. Kick punch
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.08);
        gain.gain.setValueAtTime(0.7, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.1);

        // 2. Claquement métallique
        if (this._noiseBuffer) {
          const noise = this.ctx.createBufferSource();
          noise.buffer = this._noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(1400, now);
          filter.Q.value = 1.8;
          const nGain = this.ctx.createGain();
          nGain.gain.setValueAtTime(0.65, now);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(this.masterGain);
          noise.start(now);
          noise.stop(now + 0.12);
        }
        break;
      }

      case 'shotgun': {
        this._notifySubtitle('shotgun', '[Tir de fusil à pompe]');
        // 1. Déflagration basse fréquence lourde
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.22);
        gain.gain.setValueAtTime(0.9, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.25);

        // 2. Blast de plombs puissant
        if (this._noiseBuffer) {
          const noise = this.ctx.createBufferSource();
          noise.buffer = this._noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1200, now);
          filter.frequency.exponentialRampToValueAtTime(300, now + 0.32);
          const nGain = this.ctx.createGain();
          nGain.gain.setValueAtTime(1.0, now);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(this.masterGain);
          noise.start(now);
          noise.stop(now + 0.35);
        }

        // 3. Bruit de pompe mécanique (recul)
        setTimeout(() => this._playMechanicalClick(0.08), 280);
        break;
      }

      case 'rifle': {
        this._notifySubtitle('rifle', '[Tir de fusil d\'assaut]');
        // Claquement sec et cadence rapide
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.06);
        gain.gain.setValueAtTime(0.65, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.08);

        if (this._noiseBuffer) {
          const noise = this.ctx.createBufferSource();
          noise.buffer = this._noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.setValueAtTime(1800, now);
          const nGain = this.ctx.createGain();
          nGain.gain.setValueAtTime(0.6, now);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(this.masterGain);
          noise.start(now);
          noise.stop(now + 0.09);
        }
        break;
      }

      case 'launcher': {
        this._notifySubtitle('launcher', '[Tir de roquette]');
        // Rushing whoosh de propulsion
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(90, now);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.28);
        gain.gain.setValueAtTime(0.7, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.32);

        if (this._noiseBuffer) {
          const noise = this.ctx.createBufferSource();
          noise.buffer = this._noiseBuffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(500, now);
          filter.frequency.linearRampToValueAtTime(1400, now + 0.25);
          const nGain = this.ctx.createGain();
          nGain.gain.setValueAtTime(0.8, now);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(this.masterGain);
          noise.start(now);
          noise.stop(now + 0.35);
        }
        break;
      }
    }
  }

  playWeaponEmpty() {
    if (!this.ctx || !this._unlocked) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1600, now);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playWeaponReload() {
    if (!this.ctx || !this._unlocked) return;
    this._notifySubtitle('reload', '[Rechargement]');
    this._playMechanicalClick(0.12);
    setTimeout(() => this._playMechanicalClick(0.18), 350);
  }

  _playMechanicalClick(duration = 0.08) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + duration);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration);
  }

  // ───────────────────────────── Explosions & Impacts ─────────────────────────────

  playExplosion(position) {
    if (!this.ctx || !this._unlocked) return;
    this._notifySubtitle('explosion', '[Explosion !]');
    const now = this.ctx.currentTime;
    const panner = this._createPanner(position);

    // 1. Sub-bass rumble profond
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + 0.9);
    gain.gain.setValueAtTime(1.0, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);

    if (panner) {
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      osc.connect(gain);
      gain.connect(this.masterGain);
    }
    osc.start(now);
    osc.stop(now + 1.1);

    // 2. Débris & souffle bruité
    if (this._noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(120, now + 1.3);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(1.0, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

      if (panner) {
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(panner);
      } else {
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.masterGain);
      }
      noise.start(now);
      noise.stop(now + 1.4);
    }
  }

  playMobHit(position, headshot = false) {
    if (!this.ctx || !this._unlocked) return;
    const now = this.ctx.currentTime;
    const panner = this._createPanner(position);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = headshot ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(headshot ? 520 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(headshot ? 220 : 60, now + 0.08);
    gain.gain.setValueAtTime(headshot ? 0.6 : 0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    if (panner) {
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      osc.connect(gain);
      gain.connect(this.masterGain);
    }
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playMobGroan(position, type = 'normal') {
    if (!this.ctx || !this._unlocked) return;
    const now = this.ctx.currentTime;
    if (now - this._lastGroanTime < 1.2) return; // Limiter la fréquence des râles
    this._lastGroanTime = now;

    const isBoss = type === 'boss';
    const isBat = type === 'bat';
    const isCrawler = type === 'crawler';
    const subKey = isBoss ? 'boss_roar' : isBat ? 'bat_screech' : isCrawler ? 'crawler_hiss' : 'zombie_groan';
    const subFallback = isBoss
      ? '[Rugissement du Goliath]'
      : isBat
      ? '[Cri de chauve-souris infectée]'
      : isCrawler
      ? '[Sifflement de rampant]'
      : '[Râle de zombie]';
    this._notifySubtitle(subKey, subFallback);

    const panner = this._createPanner(position);
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = isBat ? 'triangle' : 'sawtooth';
    osc2.type = isBat ? 'sine' : 'triangle';
    const baseFreq = isBoss ? 48 : isBat ? 680 : isCrawler ? 115 : 85;
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc2.frequency.setValueAtTime(baseFreq * (isBat ? 1.12 : 1.04), now);
    osc1.frequency.linearRampToValueAtTime(baseFreq * (isBat ? 0.58 : 0.8), now + (isBat ? 0.32 : 0.6));

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isBoss ? 280 : isBat ? 1450 : isCrawler ? 560 : 420, now);
    filter.Q.value = isBat ? 5.5 : 4.0;

    const duration = isBoss ? 1.4 : isBat ? 0.36 : 0.8;
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(isBoss ? 0.75 : 0.5, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);

    if (panner) {
      gain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      gain.connect(this.masterGain);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration);
    osc2.stop(now + duration);
  }

  playMobDie(position, type = 'normal') {
    if (!this.ctx || !this._unlocked) return;
    const now = this.ctx.currentTime;
    const panner = this._createPanner(position);

    const isBoss = type === 'boss';
    const isBat = type === 'bat';
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isBat ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(isBoss ? 90 : isBat ? 520 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(isBat ? 95 : 25, now + (isBoss ? 1.2 : isBat ? 0.28 : 0.45));
    gain.gain.setValueAtTime(isBoss ? 0.8 : 0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isBoss ? 1.3 : isBat ? 0.32 : 0.5));

    if (panner) {
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      osc.connect(gain);
      gain.connect(this.masterGain);
    }
    osc.start(now);
    osc.stop(now + (isBoss ? 1.3 : 0.5));
  }

  playSpitterSpit(position) {
    if (!this.ctx || !this._unlocked) return;
    this._notifySubtitle('spitter_spit', '[Crachat de cracheur]');
    const now = this.ctx.currentTime;
    const panner = this._createPanner(position);

    if (this._noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(450, now + 0.3);
      filter.Q.value = 3.5;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      if (panner) {
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(panner);
        panner.connect(this.masterGain);
      } else {
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
      }
      noise.start(now);
      noise.stop(now + 0.35);
    }
  }

  playSpitterImpact(position) {
    if (!this.ctx || !this._unlocked) return;
    this._notifySubtitle('spitter_impact', '[Splash acide]');
    const now = this.ctx.currentTime;
    const panner = this._createPanner(position);

    if (this._noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2600, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      if (panner) {
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(panner);
        panner.connect(this.masterGain);
      } else {
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
      }
      noise.start(now);
      noise.stop(now + 0.4);
    }
  }

  // ───────────────────────────── Ramassages & Boosts ─────────────────────────────

  playPickup(type, id) {
    if (!this.ctx || !this._unlocked) return;
    const now = this.ctx.currentTime;

    if (type === 'boost') {
      this._notifySubtitle('pickup_boost', '[Boost activé !]');
      // Arpège ascendant dynamique C5 -> E5 -> G5 -> C6
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.05);
        gain.gain.setValueAtTime(0.4, now + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.2);
      });
      return;
    }

    // Items de soin (medkit), armure (helmet, vest), munitions (ammo_*)
    if (id === 'medkit' || id.startsWith('heal')) {
      this._notifySubtitle('pickup_health', '[Soin ramassé]');
      const freqs = [440, 659.25];
      freqs.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.07);
        gain.gain.setValueAtTime(0.4, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.15);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.16);
      });
    } else if (id === 'vest' || id === 'helmet' || id.startsWith('armor')) {
      this._notifySubtitle('pickup_armor', '[Armure ramassée]');
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.12);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      this._notifySubtitle('pickup_ammo', '[Munitions ramassées]');
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1100, now);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  }

  playBoostStart(id) {
    this.playPickup('boost', id);
  }

  playBoostEnd(id) {
    if (!this.ctx || !this._unlocked) return;
    this._notifySubtitle('boost_end', '[Fin du boost]');
    const now = this.ctx.currentTime;
    // Arpège descendant G5 -> E5 -> C5
    const freqs = [783.99, 659.25, 523.25];
    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      gain.gain.setValueAtTime(0.3, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.2);
    });
  }

  playWeaponUnlocked(weaponId) {
    if (!this.ctx || !this._unlocked) return;
    this._notifySubtitle('weapon_unlocked', '[Nouvelle arme débloquée !]');
    const now = this.ctx.currentTime;
    // Fanfare de triomphe rétro
    const chords = [
      { f: [261.63, 329.63, 392.0], t: 0, d: 0.2 },
      { f: [329.63, 392.0, 523.25], t: 0.22, d: 0.2 },
      { f: [392.0, 523.25, 659.25], t: 0.45, d: 0.5 },
    ];
    chords.forEach(({ f, t, d }) => {
      f.forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + t);
        gain.gain.setValueAtTime(0.25, now + t);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + d);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + t);
        osc.stop(now + t + d + 0.05);
      });
    });
  }

  playPlayerDamage() {
    if (!this.ctx || !this._unlocked) return;
    this._notifySubtitle('player_damage', '[Dégâts subis]');
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.15);
    gain.gain.setValueAtTime(0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  // ───────────────────────────── Ambiance Post-Apo (Par Arène) ─────────────────────────────

  /**
   * Met à jour le profil d'ambiance sonore selon le JSON de l'arène active.
   * @param {object} [ambientCfg] Objet `ambient` validé de la carte
   */
  setAmbientConfig(ambientCfg) {
    if (!ambientCfg) return;
    this._ambientConfig = { ...this._ambientConfig, ...ambientCfg };
    if (this._ambientRunning) {
      this.startAmbient(true);
    }
  }

  startAmbient(forceRestart = false) {
    if (!this.ctx) return;
    if (this._ambientRunning && !forceRestart) return;
    if (forceRestart && this._ambientRunning) {
      this.pauseAmbient(0.18);
    }

    try {
      if (this.ctx.state === 'suspended' && this._unlocked) {
        this.ctx.resume().catch(() => {});
      }

      const cfg = this._ambientConfig || {};
      const preset = cfg.preset || 'industrial';
      const baseFreq = cfg.baseFreq ?? 55;
      const detuneFreq = cfg.detuneFreq ?? (baseFreq * 1.045);
      const filterFreq = cfg.filterFreq ?? 220;
      const lfoRate = cfg.lfoRate ?? 0.14;
      const noiseLevel = cfg.noiseLevel ?? 0.04;
      const targetGain = cfg.gain ?? 0.14;

      const now = this.ctx.currentTime;
      const sessionGain = this.ctx.createGain();
      sessionGain.gain.setValueAtTime(0.0001, now);
      sessionGain.gain.linearRampToValueAtTime(targetGain, now + 1.4);
      sessionGain.connect(this.masterGain);

      const sources = [];

      // Oscillateurs principaux selon le preset de l'arène
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();

      if (preset === 'bunker') {
        osc1.type = 'sine';
        osc2.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.Q.value = 5.0;
      } else if (preset === 'reactor') {
        osc1.type = 'triangle';
        osc2.type = 'sine';
        filter.type = 'bandpass';
        filter.Q.value = 4.5;
      } else if (preset === 'foundry') {
        osc1.type = 'sawtooth';
        osc2.type = 'sine';
        filter.type = 'lowpass';
        filter.Q.value = 3.2;
      } else {
        // 'industrial'
        osc1.type = 'sine';
        osc2.type = 'triangle';
        filter.type = 'lowpass';
        filter.Q.value = 2.2;
      }

      osc1.frequency.setValueAtTime(baseFreq, now);
      osc2.frequency.setValueAtTime(detuneFreq, now);
      filter.frequency.setValueAtTime(filterFreq, now);

      // Modulation lente (LFO) du filtre pour donner vie à l'espace acoustique
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(lfoRate, now);
      lfoGain.gain.setValueAtTime(filterFreq * 0.35, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      // Sur le preset 'reactor', léger vibrato harmonique lent sur le 2e oscillateur
      if (preset === 'reactor') {
        const vibGain = this.ctx.createGain();
        vibGain.gain.setValueAtTime(1.8, now);
        lfo.connect(vibGain);
        vibGain.connect(osc2.frequency);
      }

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(sessionGain);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);
      sources.push(osc1, osc2, lfo);

      // Couche atmosphérique bruitée (souffle de ventilation, tirage de fourneau, vapeur cryo)
      if (this._noiseBuffer && noiseLevel > 0) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this._noiseBuffer;
        noise.loop = true;

        const nFilter = this.ctx.createBiquadFilter();
        const nGain = this.ctx.createGain();

        if (preset === 'foundry') {
          nFilter.type = 'bandpass';
          nFilter.frequency.setValueAtTime(190, now);
          nFilter.Q.value = 1.6;
        } else if (preset === 'reactor') {
          nFilter.type = 'bandpass';
          nFilter.frequency.setValueAtTime(920, now);
          nFilter.Q.value = 3.5;
        } else if (preset === 'bunker') {
          nFilter.type = 'lowpass';
          nFilter.frequency.setValueAtTime(140, now);
          nFilter.Q.value = 1.2;
        } else {
          nFilter.type = 'bandpass';
          nFilter.frequency.setValueAtTime(340, now);
          nFilter.Q.value = 2.0;
        }

        nGain.gain.setValueAtTime(noiseLevel, now);
        noise.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(sessionGain);
        noise.start(now);
        sources.push(noise);
      }

      this._ambientSession = { gain: sessionGain, sources };
      this._ambientRunning = true;
    } catch (e) {
      console.warn('[Audio] Erreur démarrage ambiance :', e);
    }
  }

  pauseAmbient(fadeSeconds = 0.4) {
    if (!this._ambientSession || !this.ctx) {
      this._ambientRunning = false;
      return;
    }
    const session = this._ambientSession;
    this._ambientSession = null;
    this._ambientRunning = false;

    const now = this.ctx.currentTime;
    try {
      session.gain.gain.cancelScheduledValues(now);
      session.gain.gain.setValueAtTime(Math.max(0.0001, session.gain.gain.value), now);
      session.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSeconds);
    } catch {}

    setTimeout(() => {
      for (const src of session.sources) {
        try {
          src.stop();
          src.disconnect();
        } catch {}
      }
      try {
        session.gain.disconnect();
      } catch {}
    }, Math.ceil(fadeSeconds * 1000) + 60);
  }
}
