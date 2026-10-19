import { GameState } from '../core/Game.js';
import { WEAPON_IDS } from '../core/ConfigLoader.js';
import sourceMarkdown from '../../../SOURCE.md?raw';

const DEG = Math.PI / 180;

/** Éléments DOM simplifiés : `h('button', { class: 'btn', onclick }, 'texte')`. */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    el.append(child);
  }
  return el;
}

/** Dessine une icône pixel art d'arme sur un canvas 56×36. */
function renderWeaponIcon(canvas, weaponId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;

  const rect = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };

  const dark = '#15110e';
  const metal = '#7a604a';
  const steel = '#b0a090';
  const hand = '#c09070';

  switch (weaponId) {
    case 'rusty_pistol':
      rect(18, 14, 14, 5, dark);
      rect(20, 15, 10, 3, '#8d6e63');
      rect(18, 19, 5, 10, dark);
      rect(19, 20, 3, 8, '#5d4037');
      rect(24, 18, 3, 3, hand);
      break;
    case 'pistol':
      rect(18, 12, 18, 6, dark);
      rect(20, 13, 14, 4, steel);
      rect(18, 18, 6, 12, dark);
      rect(19, 19, 4, 10, metal);
      rect(26, 18, 4, 3, hand);
      break;
    case 'shotgun':
      rect(8, 14, 38, 5, dark);
      rect(10, 15, 34, 3, steel);
      rect(18, 19, 14, 4, '#8a5a3a');
      rect(8, 19, 8, 8, dark);
      rect(9, 20, 6, 6, '#6a4025');
      break;
    case 'rifle':
      rect(6, 13, 44, 5, dark);
      rect(10, 14, 38, 3, '#556b2f');
      rect(18, 18, 12, 5, dark);
      rect(24, 18, 6, 14, dark); // chargeur
      rect(25, 19, 4, 12, '#333');
      rect(8, 18, 8, 8, dark);
      break;
    case 'launcher':
      rect(6, 10, 42, 10, dark);
      rect(8, 11, 38, 8, '#7b241c');
      rect(40, 9, 6, 12, '#e0623f'); // ogive
      rect(14, 20, 6, 10, dark); // poignée
      rect(15, 21, 4, 8, '#444');
      break;
    default:
      rect(12, 14, 32, 6, steel);
  }
}

/**
 * UIManager — Gestionnaire complet de l'interface utilisateur de SlayZombie.
 *
 * Consolide :
 * 1. HUD en jeu (barre supérieure, barre inférieure rétro Doom, boosts actifs)
 * 2. Viseur dynamique (dispersion en temps réel, bloom de tir, hitmarkers, dégâts, rechargement)
 * 3. Menus (Principal, Pause, Game Over, Configuration des touches interactive, Accessibilité)
 * 4. Internationalisation I18n complète (aucun texte en dur)
 */
export class UIManager {
  /**
   * @param {HTMLElement} menuContainer Conteneur `#menus`
   * @param {HTMLElement} [hudContainer] Conteneur `#hud`
   */
  constructor(menuContainer, hudContainer = document.getElementById('hud')) {
    this.container = menuContainer;
    this.hud = hudContainer;

    this.i18n = null;
    this.game = null;
    this.player = null;
    this.weapons = null;
    this.waveManager = null;
    this.boosts = null;
    this.drops = null;

    this.screen = null;
    this._settingsReturn = 'menu';
    this._settingsTab = 'general'; // 'general' | 'controls' | 'accessibility'
    this._listeningBinding = null;

    // État interne du viseur & feedback
    this._crosshairBloom = 0;
    this._hitmarkerTimer = 0;
    this._isHeadshotHit = false;
    this._damageIndicatorTimer = 0;
    this._damageIndicatorAngle = 0;
    this._damageFlashTimer = 0;
    this._weaponSwapTimer = 0;
    this._weaponSwapName = '';
    this._bannerTimer = 0;

    // Détection de disposition de clavier (AZERTY / QWERTY dynamique)
    this._layoutMap = null;
    this._keyLabelOverrides = {};
    this._initKeyboardLayout();

    // Compteur FPS
    this._fpsAcc = 0;
    this._fpsFrames = 0;
    this._currentFps = 60;
  }

  _initKeyboardLayout() {
    if (typeof navigator !== 'undefined' && navigator.keyboard?.getLayoutMap) {
      navigator.keyboard.getLayoutMap().then((map) => {
        this._layoutMap = map;
        if (this.screen === 'settings' || this.screen === 'menu') {
          this.show(this.screen);
        }
      }).catch(() => {});
    }
  }

  /**
   * Branche le jeu, les composants de gameplay et initialise le HUD.
   */
  attach({ game, i18n, player, weapons, waveManager, boosts, drops }) {
    this.game = game;
    this.i18n = i18n;
    this.player = player;
    this.weapons = weapons;
    this.waveManager = waveManager;
    this.boosts = boosts;
    this.drops = drops;

    this._buildHud();
    this._bindEvents();

    i18n.onChange(() => {
      this._updateI18nTexts();
      if (this.screen) this.show(this.screen);
    });

    this.show('menu');
  }

  // ───────────────────────────── Événements & Boucle ─────────────────────────────

  _bindEvents() {
    const { game, player, weapons, waveManager, boosts, drops } = this;

    game.on('state', ({ to }) => {
      if (to === GameState.PLAYING) {
        this.show(null);
        if (this.hud) this.hud.style.display = 'block';
      } else {
        if (to === GameState.PAUSED) this.show('pause');
        else if (to === GameState.GAME_OVER) this.show('gameover');
        else this.show('menu');
      }
    });

    game.on('update', (dt) => this._onUpdate(dt));

    // Feedback d'armes sur le viseur
    weapons?.on('fire', () => {
      this._crosshairBloom = 8; // impulsion d'expansion
    });

    weapons?.on('hit', ({ headshot }) => {
      this._isHeadshotHit = !!headshot;
      this._hitmarkerTimer = headshot ? 0.25 : 0.15;
    });

    weapons?.on('switch', ({ id }) => {
      const name = this.i18n ? this.i18n.t(`weapons.${id}`) : id.toUpperCase();
      this._weaponSwapName = name;
      this._weaponSwapTimer = 1.2;
      this._updateWeaponDisplay();
    });

    weapons?.on('unlock', () => {
      this._updateWeaponDisplay();
    });

    // Feedback joueur (dégâts reçus & flash)
    player?.on('damage', (payload) => {
      if (payload && payload.relativeAngle !== undefined) {
        this._damageIndicatorAngle = payload.relativeAngle;
        this._damageIndicatorTimer = 1.0; // s'estompe en 1 s
      }
      if (!this.game.settings.accessibility.reduceFlashes) {
        this._damageFlashTimer = 0.25;
      }
    });

    // Feedback de ramassage de loots
    drops?.on('pickup', ({ type, id, item, boost }) => {
      let text = '';
      let color = '#ffd54f';
      if (type === 'item' && item) {
        if (item.kind === 'heal') {
          text = this.i18n ? this.i18n.t('hud.pickup.heal', { amount: item.amount }) : `+${item.amount} PV`;
          color = '#ff5252';
        } else if (item.kind === 'armor') {
          text = this.i18n ? this.i18n.t('hud.pickup.armor', { amount: item.amount }) : `+${item.amount} ARM`;
          color = '#40c4ff';
        } else if (item.kind === 'ammo') {
          text = this.i18n
            ? this.i18n.t('hud.pickup.ammo', { amount: item.amount, type: item.ammoType.toUpperCase() })
            : `+${item.amount} ${item.ammoType.toUpperCase()}`;
          color = '#ffd54f';
        }
      } else if (type === 'boost' && boost) {
        text = this.i18n ? this.i18n.t('hud.pickup.boost', { name: id.toUpperCase() }) : `BOOST ${id.toUpperCase()} !`;
        color = boost.color || '#69f0ae';
      }
      if (text) this._spawnPickupToast(text, color);
    });

    // Bannières de vagues
    waveManager?.on('wavestart', ({ wave, isBossWave }) => {
      const text = isBossWave
        ? (this.i18n ? this.i18n.t('waves.bossApproaching', { wave }) : `⚠️ VAGUE ${wave} : GOLIATH APPROCHE ! ⚠️`)
        : (this.i18n ? this.i18n.t('waves.wave', { wave }) : `VAGUE ${wave}`);
      this._showBanner(text, isBossWave ? 4 : 2.5);
    });

    waveManager?.on('weaponunlocked', ({ id }) => {
      const wName = this.i18n ? this.i18n.t(`weapons.${id}`) : id.toUpperCase();
      const text = this.i18n
        ? this.i18n.t('waves.weaponUnlocked', { weapon: wName })
        : `★ NOUVELLE ARME DÉBLOQUÉE : ${wName} ! ★`;
      this._showBanner(text, 5);
      this._updateWeaponDisplay();
    });

    document.addEventListener('fullscreenchange', () => {
      this.game?.updateSettings({ fullscreen: !!document.fullscreenElement });
    });
  }

  _onUpdate(dt) {
    if (this.game.state !== GameState.PLAYING) return;

    this._updateCrosshair(dt);
    this._updateBottomBar(dt);
    this._updateTopBar(dt);
    this._updateBoosts(dt);
    this._updateDamageFx(dt);
  }

  // ───────────────────────────── Construction du HUD ─────────────────────────────

  _buildHud() {
    if (!this.hud) return;
    this.hud.replaceChildren();

    // 1. Flash rouge & Teinte des boosts
    this._flashEl = h('div', { id: 'damage-flash' });
    this._tintEl = h('div', { id: 'boost-screen-tint' });
    this.hud.append(this._flashEl, this._tintEl);

    // 2. Viseur dynamique et indicateurs centraux
    this._buildCrosshairDom();

    // 3. Barre supérieure : Score, Vague, Bannière d'annonce
    this._buildTopBarDom();

    // 4. Barre inférieure rétro Doom (Stats, Emplacement arme, Munitions)
    this._buildBottomBarDom();

    // 5. Liste des boosts actifs (en haut à gauche)
    this._boostsListEl = h('div', { id: 'boosts-hud-list' });
    this.hud.append(this._boostsListEl);

    // 6. Conteneur des notifications de ramassage flottantes
    this._pickupContainer = h('div', { id: 'hud-pickup-container' });
    this.hud.append(this._pickupContainer);

    // 7. Conteneur des sous-titres sonores d'accessibilité
    this._subtitlesContainer = h('div', { id: 'hud-subtitles' });
    this.hud.append(this._subtitlesContainer);
  }

  _buildCrosshairDom() {
    this._crosshairContainer = h('div', { id: 'hud-crosshair-container' });

    // Point central et 4 branches dynamiques
    this._chDot = h('div', { id: 'hud-crosshair-dot' });
    this._chTop = h('div', { class: 'crosshair-tick', id: 'crosshair-tick-top' });
    this._chBottom = h('div', { class: 'crosshair-tick', id: 'crosshair-tick-bottom' });
    this._chLeft = h('div', { class: 'crosshair-tick', id: 'crosshair-tick-left' });
    this._chRight = h('div', { class: 'crosshair-tick', id: 'crosshair-tick-right' });

    // Hitmarker (croix rouge en 'X' avec branches diagonales)
    this._hitmarker = h('div', { id: 'hud-hitmarker' },
      h('div', { class: 'hitmarker-line hitmarker-tl' }),
      h('div', { class: 'hitmarker-line hitmarker-tr' }),
      h('div', { class: 'hitmarker-line hitmarker-bl' }),
      h('div', { class: 'hitmarker-line hitmarker-br' }),
    );

    // Indicateur de rechargement sous le viseur
    this._reloadIndicator = h('div', { id: 'hud-crosshair-reload' },
      h('div', { id: 'hud-crosshair-reload-text' }, 'RECHARGEMENT...'),
      h('div', { id: 'hud-crosshair-reload-bar' },
        h('div', { id: 'hud-crosshair-reload-fill' })),
    );

    // Indicateur de changement d'arme
    this._weaponSwapEl = h('div', { id: 'hud-crosshair-weapon-swap' });

    // Flèche directionnelle des dégâts reçus
    this._damageIndicator = h('div', { id: 'damage-indicator-wrapper' },
      h('div', { id: 'damage-indicator-arrow' }),
    );

    this._crosshairContainer.append(
      this._damageIndicator,
      this._chDot,
      this._chTop,
      this._chBottom,
      this._chLeft,
      this._chRight,
      this._hitmarker,
      this._reloadIndicator,
      this._weaponSwapEl,
    );
    this.hud.append(this._crosshairContainer);
  }

  _buildTopBarDom() {
    this._topBar = h('div', { id: 'hud-top-bar' },
      h('div', { class: 'hud-panel', id: 'hud-score-box' },
        h('span', { id: 'hud-score-label' }, 'SCORE :'),
        h('span', { id: 'hud-score-val' }, '0')),
      h('div', { id: 'hud-wave-center' },
        h('div', { class: 'hud-panel', id: 'hud-wave-box' },
          h('span', { id: 'hud-wave-val' }, 'PRÉPARATION')),
        h('div', { id: 'hud-intermission-val' })),
      h('div', { class: 'hud-panel', id: 'hud-fps-box' },
        h('span', { id: 'hud-fps-val' }, `${this._currentFps} FPS`)),
    );
    this._bannerEl = h('div', { id: 'hud-center-banner' });
    this.hud.append(this._topBar, this._bannerEl);
  }

  _buildBottomBarDom() {
    // Panneau gauche : Santé, Armure, Endurance
    const statsBox = h('div', { class: 'hud-panel', id: 'hud-player-stats' },
      h('div', { class: 'stat-line', id: 'hud-health-line' },
        h('span', { class: 'stat-tag' }, 'PV'),
        h('div', { class: 'stat-bar-outer' }, h('div', { class: 'stat-bar-inner', id: 'hud-health-bar', style: 'width:100%' })),
        h('span', { class: 'stat-val', id: 'hud-health-val' }, '100')),
      h('div', { class: 'stat-line', id: 'hud-armor-line' },
        h('span', { class: 'stat-tag' }, 'ARM'),
        h('div', { class: 'stat-bar-outer' }, h('div', { class: 'stat-bar-inner', id: 'hud-armor-bar', style: 'width:0%' })),
        h('span', { class: 'stat-val', id: 'hud-armor-val' }, '0')),
      h('div', { class: 'stat-line', id: 'hud-stamina-line' },
        h('span', { class: 'stat-tag' }, 'END'),
        h('div', { class: 'stat-bar-outer' }, h('div', { class: 'stat-bar-inner', id: 'hud-stamina-bar', style: 'width:100%' })),
        h('span', { class: 'stat-val', id: 'hud-stamina-val' }, '100')),
    );

    // Panneau central : Emplacement Arme
    this._weaponCanvas = h('canvas', { id: 'hud-weapon-canvas', width: 56, height: 36 });
    const weaponSlot = h('div', { class: 'hud-panel', id: 'hud-weapon-slot' },
      h('div', { id: 'hud-weapon-icon-box' }, this._weaponCanvas),
      h('span', { id: 'hud-weapon-name' }, 'PISTOLET'),
    );

    // Panneau droit : Munitions
    const ammoBox = h('div', { class: 'hud-panel', id: 'hud-ammo-box' },
      h('span', { id: 'hud-ammo-label' }, 'MUNITIONS'),
      h('div', { id: 'hud-ammo-display' },
        h('span', { id: 'hud-ammo-mag' }, '12'),
        h('span', { id: 'hud-ammo-separator' }, '/'),
        h('span', { id: 'hud-ammo-res' }, '36'),
        h('span', { id: 'hud-ammo-infinite' }, '∞'),
      ),
    );

    this._bottomBar = h('div', { id: 'hud-bottom-bar' }, statsBox, weaponSlot, ammoBox);
    this.hud.append(this._bottomBar);
  }

  // ───────────────────────────── Mises à jour du HUD ─────────────────────────────

  _updateCrosshair(dt) {
    if (!this.weapons) return;

    // Décroissance du bloom de tir
    this._crosshairBloom = Math.max(0, this._crosshairBloom - dt * 25);

    // Calcul de l'écartement dynamique lié à la dispersion courante de l'arme
    const cam = this.game.camera;
    const halfFov = Math.tan(((cam?.fov ?? 90) * DEG) / 2);
    const spreadDeg = this.weapons.currentSpread ?? 1;
    const baseRadius = (Math.tan(spreadDeg * DEG) / halfFov) * (window.innerHeight / 2);
    const spreadRadius = Math.max(6, Math.round(baseRadius + this._crosshairBloom));

    // Déplacement des 4 branches du viseur
    this._chTop.style.transform = `translateY(${-spreadRadius}px)`;
    this._chBottom.style.transform = `translateY(${spreadRadius}px)`;
    this._chLeft.style.transform = `translateX(${-spreadRadius}px)`;
    this._chRight.style.transform = `translateX(${spreadRadius}px)`;

    // Hitmarker
    if (this._hitmarkerTimer > 0) {
      this._hitmarkerTimer -= dt;
      this._hitmarker.style.opacity = '1';
      if (this._isHeadshotHit) this._hitmarker.classList.add('headshot');
      else this._hitmarker.classList.remove('headshot');
    } else {
      this._hitmarker.style.opacity = '0';
    }

    // Indicateur de rechargement
    if (this.weapons.reloading) {
      this._reloadIndicator.style.opacity = '1';
      const pct = Math.round(this.weapons.reloadProgress * 100);
      const fillEl = document.getElementById('hud-crosshair-reload-fill');
      if (fillEl) fillEl.style.width = `${pct}%`;
    } else {
      this._reloadIndicator.style.opacity = '0';
    }

    // Changement d'arme sous le viseur
    if (this._weaponSwapTimer > 0) {
      this._weaponSwapTimer -= dt;
      this._weaponSwapEl.textContent = this._weaponSwapName;
      this._weaponSwapEl.style.opacity = '1';
    } else {
      this._weaponSwapEl.style.opacity = '0';
    }
  }

  _updateBottomBar(dt) {
    const { player, weapons } = this;
    if (!player || !weapons) return;

    // Santé
    const hp = Math.max(0, Math.ceil(player.health));
    const hpPct = Math.max(0, Math.min(100, (player.health / player.maxHealth) * 100));
    const hpVal = document.getElementById('hud-health-val');
    const hpBar = document.getElementById('hud-health-bar');
    if (hpVal) hpVal.textContent = hp;
    if (hpBar) hpBar.style.width = `${hpPct}%`;

    // Armure
    const arm = Math.max(0, Math.ceil(player.armor));
    const armPct = Math.max(0, Math.min(100, (player.armor / player.maxArmor) * 100));
    const armVal = document.getElementById('hud-armor-val');
    const armBar = document.getElementById('hud-armor-bar');
    if (armVal) armVal.textContent = arm;
    if (armBar) armBar.style.width = `${armPct}%`;

    // Endurance
    const sta = Math.max(0, Math.ceil(player.stamina));
    const staPct = Math.max(0, Math.min(100, (player.stamina / player.cfg.maxStamina) * 100));
    const staVal = document.getElementById('hud-stamina-val');
    const staBar = document.getElementById('hud-stamina-bar');
    if (staVal) staVal.textContent = sta;
    if (staBar) staBar.style.width = `${staPct}%`;

    // Munitions
    const isInfinite = weapons.inventory.isInfinite(weapons.currentId);
    const magVal = document.getElementById('hud-ammo-mag');
    const resVal = document.getElementById('hud-ammo-res');
    const sep = document.getElementById('hud-ammo-separator');
    const inf = document.getElementById('hud-ammo-infinite');

    if (isInfinite) {
      if (magVal) magVal.textContent = weapons.inventory.magazine(weapons.currentId);
      if (resVal) resVal.style.display = 'none';
      if (sep) sep.style.display = 'inline';
      if (inf) inf.style.display = 'inline-block';
    } else {
      if (magVal) magVal.textContent = weapons.inventory.magazine(weapons.currentId);
      if (resVal) {
        resVal.style.display = 'inline';
        resVal.textContent = weapons.inventory.reserve(weapons.weapon.ammoType);
      }
      if (sep) sep.style.display = 'inline';
      if (inf) inf.style.display = 'none';
    }
  }

  _updateTopBar(dt) {
    if (!this.waveManager) return;

    // Calcul et affichage des FPS
    this._fpsAcc += dt;
    this._fpsFrames += 1;
    if (this._fpsAcc >= 0.25) {
      this._currentFps = Math.max(1, Math.round(this._fpsFrames / this._fpsAcc));
      this._fpsAcc = 0;
      this._fpsFrames = 0;
    }

    const fpsBox = document.getElementById('hud-fps-box');
    const fpsVal = document.getElementById('hud-fps-val');
    const showFps = this.game?.settings?.showFps ?? true;
    if (fpsBox) {
      fpsBox.style.display = showFps ? 'flex' : 'none';
    }
    if (showFps && fpsVal) {
      fpsVal.textContent = `${this._currentFps} FPS`;
      if (this._currentFps >= 55) {
        fpsVal.style.color = '#69f0ae';
      } else if (this._currentFps >= 30) {
        fpsVal.style.color = '#ffd54f';
      } else {
        fpsVal.style.color = '#ff5252';
      }
    }

    // Score
    const scoreVal = document.getElementById('hud-score-val');
    if (scoreVal) scoreVal.textContent = this.waveManager.score;

    // Vague & Intermission
    const waveVal = document.getElementById('hud-wave-val');
    const interVal = document.getElementById('hud-intermission-val');

    if (waveVal) {
      if (this.waveManager.wave === 0) {
        waveVal.textContent = this.i18n ? this.i18n.t('waves.preparation') : 'PRÉPARATION';
      } else {
        waveVal.textContent = this.i18n
          ? this.i18n.t('waves.wave', { wave: this.waveManager.wave })
          : `VAGUE ${this.waveManager.wave}`;
      }
    }

    if (interVal) {
      if (this.waveManager.state === 'INTERMISSION' && this.waveManager.intermissionTimer > 0) {
        const sec = Math.ceil(this.waveManager.intermissionTimer);
        const next = this.waveManager.wave + 1;
        interVal.textContent = this.i18n
          ? this.i18n.t('waves.intermission', { wave: next, sec })
          : `Prochaine vague (${next}) dans ${sec}s`;
      } else {
        interVal.textContent = '';
      }
    }

    // Décompte de la bannière centrale
    if (this._bannerTimer > 0) {
      this._bannerTimer -= dt;
      if (this._bannerTimer <= 0 && this._bannerEl) {
        this._bannerEl.style.opacity = '0';
      }
    }
  }

  _updateBoosts() {
    if (!this.boosts || !this._boostsListEl) return;

    // Teinte d'écran des boosts
    if (this._tintEl) {
      if (this.boosts.active.size > 0 && !this.game.settings.accessibility.reduceFlashes) {
        if (this.boosts.active.has('invincibility')) {
          this._tintEl.style.boxShadow = 'inset 0 0 60px rgba(206, 147, 216, 0.45)';
          this._tintEl.style.opacity = '1';
        } else if (this.boosts.active.has('damage')) {
          this._tintEl.style.boxShadow = 'inset 0 0 60px rgba(255, 112, 67, 0.4)';
          this._tintEl.style.opacity = '1';
        } else if (this.boosts.active.has('infiniteAmmo')) {
          this._tintEl.style.boxShadow = 'inset 0 0 60px rgba(255, 238, 88, 0.35)';
          this._tintEl.style.opacity = '1';
        } else {
          this._tintEl.style.boxShadow = 'inset 0 0 50px rgba(79, 195, 247, 0.35)';
          this._tintEl.style.opacity = '1';
        }
      } else {
        this._tintEl.style.opacity = '0';
      }
    }

    if (this.boosts.active.size === 0) {
      this._boostsListEl.replaceChildren();
      return;
    }

    const cards = [];
    for (const [id, data] of this.boosts.active.entries()) {
      const pct = Math.max(0, Math.min(100, (data.remaining / data.duration) * 100));
      const col = data.config.color || '#fff';
      const sec = Math.ceil(data.remaining);
      const glyph = data.config.glyph || id[0].toUpperCase();

      cards.push(
        h('div', { class: 'boost-hud-card', style: `border-color: ${col};` },
          h('div', {
            style: `width:20px; height:20px; background:${col}; color:#000; font-weight:bold; font-size:12px; display:flex; align-items:center; justify-content:center;`,
          }, glyph),
          h('div', { style: 'display:flex; flex-direction:column; gap:2px; width:110px;' },
            h('div', { style: 'display:flex; justify-content:space-between; font-size:11px; font-weight:bold; color:#fff;' },
              h('span', {}, id.toUpperCase()),
              h('span', { style: `color:${col}` }, `${sec}s`)),
            h('div', { style: 'width:100%; height:4px; background:#221111; overflow:hidden;' },
              h('div', { style: `width:${pct}%; height:100%; background:${col};` })),
          ),
        ),
      );
    }
    this._boostsListEl.replaceChildren(...cards);
  }

  _updateDamageFx(dt) {
    // Flash de dégâts plein écran
    if (this._damageFlashTimer > 0) {
      this._damageFlashTimer -= dt;
      if (this._flashEl) this._flashEl.style.opacity = '1';
    } else if (this._flashEl) {
      this._flashEl.style.opacity = '0';
    }

    // Indicateur de direction des dégâts
    if (this._damageIndicatorTimer > 0) {
      this._damageIndicatorTimer -= dt;
      if (this._damageIndicator) {
        const deg = this._damageIndicatorAngle * (180 / Math.PI);
        this._damageIndicator.style.transform = `translate(-50%, -50%) rotate(${deg}deg)`;
        this._damageIndicator.style.opacity = String(Math.max(0, this._damageIndicatorTimer));
      }
    } else if (this._damageIndicator) {
      this._damageIndicator.style.opacity = '0';
    }
  }

  _updateWeaponDisplay() {
    if (!this.weapons) return;
    renderWeaponIcon(this._weaponCanvas, this.weapons.currentId);
    const nameEl = document.getElementById('hud-weapon-name');
    if (nameEl) {
      const translated = this.i18n ? this.i18n.t(`weapons.${this.weapons.currentId}`) : this.weapons.currentId.toUpperCase();
      nameEl.textContent = translated.toUpperCase();
    }
  }

  _spawnPickupToast(text, color) {
    if (!this._pickupContainer) return;
    const toast = h('div', { class: 'pickup-toast', style: `color: ${color};` }, text);
    this._pickupContainer.append(toast);
    setTimeout(() => toast.remove(), 1200);
  }

  _showBanner(text, duration = 3) {
    if (!this._bannerEl) return;
    this._bannerEl.textContent = text;
    this._bannerEl.style.opacity = '1';
    this._bannerTimer = duration;
  }

  _updateI18nTexts() {
    this._updateWeaponDisplay();
  }

  showSubtitle(text, duration = 1.8) {
    if (!this._subtitlesContainer) return;
    const line = h('div', { class: 'hud-subtitle-line' }, text);
    this._subtitlesContainer.append(line);

    // Limiter à 3 lignes simultanées
    while (this._subtitlesContainer.children.length > 3) {
      this._subtitlesContainer.firstElementChild?.remove();
    }

    setTimeout(() => {
      line.style.opacity = '0';
      line.style.transform = 'translateY(-6px)';
      line.style.transition = 'opacity 0.2s, transform 0.2s';
      setTimeout(() => line.remove(), 220);
    }, duration * 1000);
  }

  // ───────────────────────────── Écrans & Menus ─────────────────────────────

  show(name) {
    this.screen = name;
    this.container.replaceChildren();
    if (!name) return;

    const builders = {
      menu: () => this._menuScreen(),
      pause: () => this._pauseScreen(),
      gameover: () => this._gameOverScreen(),
      settings: () => this._settingsScreen(),
    };

    const screenEl = builders[name]?.();
    if (screenEl) {
      this.container.append(screenEl);
      this.container.querySelector('button, input, select')?.focus({ preventScroll: true });
    }
  }

  showFatalError(error) {
    const t = (key, fallback) => (this.i18n ? this.i18n.t(key) : fallback);
    this.container.replaceChildren(
      h('section', { class: 'screen panel panel-error', role: 'alert' },
        h('h1', { class: 'title' }, t('error.title', 'Erreur de configuration')),
        h('dl', { class: 'error-details' },
          h('dt', {}, t('error.file', 'Fichier')), h('dd', {}, error.file ?? '—'),
          h('dt', {}, t('error.field', 'Champ')), h('dd', {}, error.field ?? '—'),
          h('dt', {}, t('error.message', 'Détail')), h('dd', {}, error.detail ?? error.message)),
        h('p', { class: 'hint' }, t('error.hint', 'Corrigez le fichier JSON puis rechargez la page.'))),
    );
  }

  _menuScreen() {
    const { i18n, game } = this;
    return h('section', { class: 'screen panel', 'aria-labelledby': 'screen-title' },
      h('h1', { class: 'title title-logo', id: 'screen-title' }, 'SlayZombie'),
      h('p', { class: 'subtitle' }, i18n.t('menu.tagline')),
      h('div', { class: 'buttons' },
        this._button('menu.play', () => game.startGame(), 'btn-play'),
        this._button('menu.settings', () => this._openSettings('menu')),
        this._button('menu.quit', () => window.close())),
      game.save.bestScore > 0 && h('div', { class: 'best-score-row' },
        h('p', { class: 'score-line' }, i18n.t('menu.bestScore', { score: game.save.bestScore })),
        h('button', {
          class: 'btn-reset-score',
          type: 'button',
          onclick: () => this._confirmResetBestScore(),
        }, i18n.t('menu.resetBestScore'))),
      this._buildMenuControlsGuide(),
      h('div', { class: 'menu-sources-bar' },
        h('button', {
          class: 'btn-sources-discreet',
          type: 'button',
          id: 'btn-menu-sources',
          onclick: () => this._showSourcesModal(),
        }, i18n ? i18n.t('menu.sources') : 'Sources & Licences')
      )
    );
  }

  /**
   * Construit un bandeau de commandes dynamique et complet dans le menu principal,
   * reflétantfidèlement les touches réelles configurées par le joueur.
   */
  _buildMenuControlsGuide() {
    const { i18n, game } = this;
    const b = game?.settings?.bindings ?? {};

    const fwd = this._formatKeyName(b.forward ?? 'KeyW');
    const left = this._formatKeyName(b.left ?? 'KeyA');
    const bwd = this._formatKeyName(b.backward ?? 'KeyS');
    const right = this._formatKeyName(b.right ?? 'KeyD');

    const jump = this._formatKeyName(b.jump ?? 'Space');
    const sprint = this._formatKeyName(b.sprint ?? 'ShiftLeft');
    const fire = this._formatKeyName(b.fire ?? 'Mouse0');
    const aim = this._formatKeyName(b.aim ?? 'Mouse2');
    const reload = this._formatKeyName(b.reload ?? 'KeyR');
    const pause = this._formatKeyName(b.pause ?? 'Escape');

    const kbd = (key) => h('kbd', { class: 'menu-kbd' }, key);
    const item = (labelKey, ...kbds) => h('span', { class: 'menu-control-item' },
      h('span', { class: 'menu-control-label' }, i18n ? i18n.t(labelKey) : labelKey),
      h('span', { class: 'menu-control-keys' }, ...kbds)
    );

    return h('div', { class: 'menu-controls-guide', 'aria-label': 'Commandes du jeu' },
      h('div', { class: 'menu-controls-row' },
        item('menu.controls.move', kbd(fwd), kbd(left), kbd(bwd), kbd(right)),
        item('menu.controls.jump', kbd(jump)),
        item('menu.controls.sprint', kbd(sprint))
      ),
      h('div', { class: 'menu-controls-row' },
        item('menu.controls.fire', kbd(fire)),
        item('menu.controls.aim', kbd(aim)),
        item('menu.controls.reload', kbd(reload)),
        item('menu.controls.switchWeapon', kbd(i18n ? i18n.t('menu.controls.wheel') : 'Molette / 1-4')),
        item('menu.controls.pause', kbd(pause))
      )
    );
  }

  _pauseScreen() {
    const { i18n, game } = this;
    return h('section', { class: 'screen panel', 'aria-labelledby': 'screen-title' },
      h('h1', { class: 'title', id: 'screen-title' }, i18n.t('pause.title')),
      h('div', { class: 'buttons' },
        this._button('pause.resume', () => game.resume(), 'btn-resume'),
        this._button('pause.settings', () => this._openSettings('pause')),
        this._button('pause.quit', () => game.quitToMenu())));
  }

  _gameOverScreen() {
    const { i18n, game } = this;
    const r = game.lastResult ?? { score: 0, bestScore: game.save.bestScore, isNewBest: false, tainted: false };
    return h('section', { class: 'screen panel panel-danger', 'aria-labelledby': 'screen-title' },
      h('h1', { class: 'title', id: 'screen-title' }, i18n.t('gameover.title')),
      h('p', { class: 'score-line score-big' }, i18n.t('gameover.score', { score: r.score })),
      h('p', { class: 'score-line' }, i18n.t('gameover.bestScore', { score: r.bestScore })),
      r.isNewBest && h('p', { class: 'badge' }, i18n.t('gameover.newBest')),
      r.tainted && h('p', { class: 'hint' }, i18n.t('gameover.debugNotice')),
      h('div', { class: 'buttons' },
        this._button('gameover.retry', () => game.startGame(), 'btn-retry'),
        this._button('gameover.menu', () => game.quitToMenu())));
  }

  _openSettings(from) {
    this._settingsReturn = from;
    this.show('settings');
  }

  _settingsScreen() {
    const { i18n, game } = this;
    const s = game.settings;

    // Barre d'onglets : Général | Contrôles | Accessibilité
    const tabBtn = (tabKey, labelKey) => h('button', {
      class: `tab-btn ${this._settingsTab === tabKey ? 'active' : ''}`,
      type: 'button',
      onclick: () => {
        this._settingsTab = tabKey;
        this.show('settings');
      },
    }, i18n.t(labelKey));

    const tabsBar = h('div', { class: 'settings-tabs' },
      tabBtn('general', 'settings.tabs.general'),
      tabBtn('controls', 'settings.tabs.controls'),
      tabBtn('accessibility', 'settings.tabs.accessibility'),
    );

    let contentPanel = null;
    if (this._settingsTab === 'general') {
      contentPanel = this._buildGeneralSettings(s);
    } else if (this._settingsTab === 'controls') {
      contentPanel = this._buildControlsSettings(s);
    } else {
      contentPanel = this._buildAccessibilitySettings(s);
    }

    return h('section', { class: 'screen panel', 'aria-labelledby': 'screen-title' },
      h('h1', { class: 'title', id: 'screen-title' }, i18n.t('settings.title')),
      tabsBar,
      contentPanel,
      h('div', { class: 'buttons settings-footer-buttons', style: 'margin-top:1.4rem;' },
        h('button', {
          class: 'btn btn-reset-settings',
          type: 'button',
          id: 'btn-reset-settings',
          onclick: () => this._confirmResetAllSettings(),
        }, `↺ ${i18n.t('settings.resetAll')}`),
        this._button('settings.back', () => this.show(this._settingsReturn), 'btn-back')));
  }

  _buildGeneralSettings(s) {
    const { i18n, game } = this;

    const slider = (labelKey, id, { min, max, step, value, format, onInput }) => {
      const out = h('output', { for: id }, format(value));
      const input = h('input', {
        type: 'range', id, min, max, step, value,
        oninput: (e) => {
          const v = Number(e.target.value);
          out.textContent = format(v);
          onInput(v);
        },
      });
      return h('div', { class: 'field' }, h('label', { for: id }, i18n.t(labelKey)), input, out);
    };

    const isFullscreen = !!document.fullscreenElement || !!s.fullscreen;
    const fsBtn = h('button', {
      type: 'button',
      class: `toggle-btn ${isFullscreen ? 'active' : ''}`,
      onclick: () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
        setTimeout(() => this.show('settings'), 80);
      },
    }, isFullscreen ? i18n.t('settings.on') : i18n.t('settings.off'));

    const showFps = s.showFps ?? true;
    const fpsBtn = h('button', {
      type: 'button',
      id: 'setting-fps-toggle',
      class: `toggle-btn ${showFps ? 'active' : ''}`,
      onclick: () => {
        game.updateSettings({ showFps: !showFps });
        this.show('settings');
      },
    }, showFps ? i18n.t('settings.on') : i18n.t('settings.off'));

    const languageSelect = h('select', {
      id: 'setting-language',
      onchange: (e) => game.updateSettings({ language: e.target.value }),
    }, i18n.languages.map((code) =>
      h('option', { value: code, selected: code === s.language }, i18n.t(`languages.${code}`))));

    return h('div', { class: 'tab-panel' },
      slider('settings.fov', 'setting-fov', {
        min: 60, max: 110, step: 1, value: s.fov,
        format: (v) => `${v}°`, onInput: (v) => game.updateSettings({ fov: v }),
      }),
      slider('settings.renderScale', 'setting-scale', {
        min: 50, max: 100, step: 5, value: Math.round(s.renderScale * 100),
        format: (v) => `${v} %`, onInput: (v) => game.updateSettings({ renderScale: v / 100 }),
      }),
      h('div', { class: 'field-toggle' },
        h('span', {}, i18n.t('settings.fullscreen')),
        fsBtn),
      h('div', { class: 'field-toggle' },
        h('span', {}, i18n.t('settings.showFps')),
        fpsBtn),
      h('div', { class: 'field' },
        h('label', { for: 'setting-language' }, i18n.t('settings.language')),
        languageSelect),
      h('div', { class: 'field-toggle' },
        h('span', {}, i18n.t('settings.bestScoreLabel')),
        h('div', { style: 'display:flex; align-items:center; gap:10px;' },
          h('span', { style: 'color:var(--color-accent-hot); font-weight:bold;' }, String(game.save.bestScore)),
          game.save.bestScore > 0 && h('button', {
            type: 'button',
            class: 'btn-reset-score',
            onclick: () => this._confirmResetBestScore(),
          }, i18n.t('menu.resetBestScore'))
        )));
  }

  _buildControlsSettings(s) {
    const { i18n, game } = this;

    const slider = (labelKey, id, { min, max, step, value, format, onInput }) => {
      const out = h('output', { for: id }, format(value));
      const input = h('input', {
        type: 'range', id, min, max, step, value,
        oninput: (e) => {
          const v = Number(e.target.value);
          out.textContent = format(v);
          onInput(v);
        },
      });
      return h('div', { class: 'field' }, h('label', { for: id }, i18n.t(labelKey)), input, out);
    };

    // Table de redéfinition interactive des touches
    const bindingsList = Object.entries(s.bindings).map(([action, currentKey]) => {
      const label = i18n.t(`settings.bindings.${action}`) || action;
      const keyBtn = h('button', {
        type: 'button',
        class: 'binding-key-btn',
        onclick: (e) => this._startKeyRebinding(action, e.currentTarget),
      }, this._formatKeyName(currentKey));

      return h('div', { class: 'binding-row' },
        h('span', {}, label),
        keyBtn);
    });

    return h('div', { class: 'tab-panel' },
      slider('settings.volume', 'setting-volume', {
        min: 0, max: 100, step: 5, value: Math.round(s.volume * 100),
        format: (v) => `${v} %`, onInput: (v) => game.updateSettings({ volume: v / 100 }),
      }),
      slider('settings.sensitivity', 'setting-sensitivity', {
        min: 0.1, max: 3, step: 0.1, value: s.sensitivity,
        format: (v) => `x${v.toFixed(1)}`, onInput: (v) => game.updateSettings({ sensitivity: v }),
      }),
      h('h3', { style: 'margin-top:0.8rem; font-size:1rem; color:var(--color-accent-hot);' },
        i18n.t('settings.bindings.title')),
      h('div', { class: 'bindings-grid' }, ...bindingsList));
  }

  _buildAccessibilitySettings(s) {
    const { i18n, game } = this;
    const a = s.accessibility;

    const toggle = (optKey, labelKey) => {
      const active = !!a[optKey];
      return h('div', { class: 'field-toggle' },
        h('span', {}, i18n.t(labelKey)),
        h('button', {
          type: 'button',
          class: `toggle-btn ${active ? 'active' : ''}`,
          onclick: () => {
            game.updateSettings({
              accessibility: { ...a, [optKey]: !active },
            });
            this.show('settings');
          },
        }, active ? i18n.t('settings.on') : i18n.t('settings.off')));
    };

    return h('div', { class: 'tab-panel' },
      h('h3', { style: 'margin-bottom:0.5rem; font-size:1rem; color:var(--color-accent-hot);' },
        i18n.t('settings.accessibility.title')),
      toggle('reduceFlashes', 'settings.accessibility.reduceFlashes'),
      toggle('disableCameraShake', 'settings.accessibility.disableCameraShake'),
      toggle('disableViewBob', 'settings.accessibility.disableViewBob'),
      toggle('disableVisualRecoil', 'settings.accessibility.disableVisualRecoil'),
      toggle('subtitles', 'settings.accessibility.subtitles'));
  }

  /**
   * Enregistre interactivement la prochaine touche pressée pour l'action donnée.
   */
  _startKeyRebinding(action, btnEl) {
    if (this._listeningBinding) return;
    this._listeningBinding = action;

    btnEl.textContent = this.i18n ? this.i18n.t('settings.pressKey') : '...';
    btnEl.classList.add('btn-listening');

    const finish = (code) => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onMouse, true);
      this._listeningBinding = null;
      btnEl.classList.remove('btn-listening');

      if (code && code !== 'Escape') {
        const bindings = { ...this.game.settings.bindings, [action]: code };
        this.game.updateSettings({ bindings });
      }
      this.show('settings');
    };

    const onKey = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key && e.key.length === 1) {
        this._keyLabelOverrides[e.code] = e.key.toUpperCase();
      }
      finish(e.code);
    };

    const onMouse = (e) => {
      e.preventDefault();
      e.stopPropagation();
      finish(`Mouse${e.button}`);
    };

    setTimeout(() => {
      window.addEventListener('keydown', onKey, { capture: true, once: true });
      window.addEventListener('mousedown', onMouse, { capture: true, once: true });
    }, 60);
  }

  _formatKeyName(code) {
    if (!code) return '—';
    const i18n = this.i18n;

    // Touches spéciales et boutons de souris localisés
    if (code === 'Space') return i18n?.t('keys.space') ?? 'ESPACE';
    if (code === 'ShiftLeft' || code === 'ShiftRight') return i18n?.t('keys.shift') ?? 'MAJ';
    if (code === 'ControlLeft' || code === 'ControlRight') return i18n?.t('keys.ctrl') ?? 'CTRL';
    if (code === 'AltLeft' || code === 'AltRight') return i18n?.t('keys.alt') ?? 'ALT';
    if (code === 'Escape') return i18n?.t('keys.escape') ?? 'ÉCHAP';
    if (code === 'Enter') return i18n?.t('keys.enter') ?? 'ENTRÉE';
    if (code === 'Backspace') return i18n?.t('keys.backspace') ?? 'RETOUR';
    if (code === 'Tab') return i18n?.t('keys.tab') ?? 'TAB';
    if (code === 'CapsLock') return i18n?.t('keys.capsLock') ?? 'VERR.MAJ';
    if (code === 'Mouse0') return i18n?.t('keys.mouseLeft') ?? 'CLIC G';
    if (code === 'Mouse1') return i18n?.t('keys.mouseMiddle') ?? 'CLIC M';
    if (code === 'Mouse2') return i18n?.t('keys.mouseRight') ?? 'CLIC D';
    if (code === 'ArrowUp') return '↑';
    if (code === 'ArrowDown') return '↓';
    if (code === 'ArrowLeft') return '←';
    if (code === 'ArrowRight') return '→';

    // Remplacement explicite saisi récemment par l'utilisateur
    if (this._keyLabelOverrides?.[code]) {
      return this._keyLabelOverrides[code];
    }

    // Si le navigateur fournit la map du clavier physique exact de l'utilisateur
    if (this._layoutMap?.has(code)) {
      const char = this._layoutMap.get(code);
      if (char) return char.toUpperCase();
    }

    // Repli AZERTY si la langue choisie est le français ou si l'OS est FR
    const isFrench = (this.i18n?.current === 'fr') ||
      (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('fr'));
    if (isFrench) {
      const azertyMap = {
        KeyW: 'Z',
        KeyA: 'Q',
        KeyQ: 'A',
        KeyZ: 'W',
        KeyM: ',',
        Semicolon: 'M',
        Comma: ';',
        Period: ':',
      };
      if (azertyMap[code]) return azertyMap[code];
    }

    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    return code;
  }

  _button(key, onClick, id) {
    return h('button', { class: 'btn', type: 'button', id, onclick: onClick }, this.i18n.t(key));
  }

  _confirmResetBestScore() {
    const { i18n, game } = this;
    const modalOverlay = h('div', { class: 'modal-overlay' });
    const modalBox = h('div', { class: 'modal-box', role: 'dialog', 'aria-modal': 'true' },
      h('h2', { class: 'modal-title' }, i18n.t('dialog.resetScoreTitle')),
      h('p', { class: 'modal-text' }, i18n.t('dialog.resetScoreText')),
      h('div', { class: 'modal-actions' },
        h('button', {
          class: 'btn-danger-confirm',
          type: 'button',
          onclick: () => {
            game.save.resetBestScore();
            modalOverlay.remove();
            this.show(this.screen || 'menu');
          },
        }, i18n.t('dialog.confirm')),
        h('button', {
          class: 'btn-cancel',
          type: 'button',
          onclick: () => modalOverlay.remove(),
        }, i18n.t('dialog.cancel'))
      )
    );
    modalOverlay.append(modalBox);
    this.container.append(modalOverlay);
    modalBox.querySelector('.btn-cancel')?.focus();
  }

  _confirmResetAllSettings() {
    const { i18n, game } = this;
    const modalOverlay = h('div', { class: 'modal-overlay' });
    const modalBox = h('div', { class: 'modal-box', role: 'dialog', 'aria-modal': 'true' },
      h('h2', { class: 'modal-title' }, i18n.t('dialog.resetSettingsTitle')),
      h('p', { class: 'modal-text' }, i18n.t('dialog.resetSettingsText')),
      h('div', { class: 'modal-actions' },
        h('button', {
          class: 'btn-danger-confirm',
          type: 'button',
          onclick: () => {
            game.resetSettings();
            modalOverlay.remove();
            this.show('settings');
          },
        }, i18n.t('dialog.confirm')),
        h('button', {
          class: 'btn-cancel',
          type: 'button',
          onclick: () => modalOverlay.remove(),
        }, i18n.t('dialog.cancel'))
      )
    );
    modalOverlay.append(modalBox);
    this.container.append(modalOverlay);
    modalBox.querySelector('.btn-cancel')?.focus();
  }

  /**
   * Boîte de confirmation modale demandée avant d'activer le mode debug.
   */
  confirmDebugMode(onConfirm) {
    if (this._debugModalOpen) return;
    this._debugModalOpen = true;

    const { i18n, game } = this;
    const wasPlaying = game?.state === GameState.PLAYING;
    if (wasPlaying) {
      try {
        document.exitPointerLock?.();
      } catch {}
      game.pause();
    }

    const modalOverlay = h('div', { class: 'modal-overlay', id: 'modal-debug-confirm' });

    const close = () => {
      this._debugModalOpen = false;
      modalOverlay.remove();
      window.removeEventListener('keydown', onKeyModal, true);
    };

    const modalBox = h('div', { class: 'modal-box', role: 'dialog', 'aria-modal': 'true' },
      h('h2', { class: 'modal-title' }, i18n.t('dialog.debugConfirmTitle')),
      h('p', { class: 'modal-text' }, i18n.t('dialog.debugConfirmText')),
      h('div', { class: 'modal-actions' },
        h('button', {
          class: 'btn-danger-confirm',
          type: 'button',
          id: 'btn-confirm-debug',
          onclick: () => {
            close();
            onConfirm?.();
            if (wasPlaying) {
              game.resume();
            }
          },
        }, i18n.t('dialog.confirm')),
        h('button', {
          class: 'btn-cancel',
          type: 'button',
          id: 'btn-cancel-debug',
          onclick: () => {
            close();
            if (wasPlaying) {
              game.resume();
            }
          },
        }, i18n.t('dialog.cancel'))
      )
    );

    const onKeyModal = (e) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
        if (wasPlaying) {
          game.resume();
        }
      }
    };
    window.addEventListener('keydown', onKeyModal, true);

    modalOverlay.append(modalBox);
    this.container.append(modalOverlay);
    modalBox.querySelector('.btn-cancel')?.focus();
  }

  /**
   * Parse et génère l'affichage structuré du document markdown SOURCE.md.
   */
  _renderMarkdownSources(markdown) {
    const lines = markdown.split(/\r?\n/);
    const elements = [];
    let currentSection = null;
    let currentTable = null;
    let currentHeaders = [];


    const flushTable = () => {
      if (currentTable) {
        const wrapper = h('div', { class: 'sources-table-wrapper' }, currentTable);
        if (currentSection) {
          currentSection.append(wrapper);
        } else {
          elements.push(wrapper);
        }
        currentTable = null;
        currentHeaders = [];
      }
    };

    const flushSection = () => {
      flushTable();
      if (currentSection) {
        elements.push(currentSection);
        currentSection = null;
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Le titre principal # est déjà inclus dans l'en-tête de la modale
      if (line.startsWith('# ')) {
        continue;
      }

      // ## Titre de section
      if (line.startsWith('## ')) {
        flushSection();
        const sectionTitle = line.slice(3).trim();
        currentSection = h('div', { class: 'sources-section' },
          h('h3', { class: 'sources-section-title' }, sectionTitle)
        );
        continue;
      }

      // Tableau markdown
      if (line.startsWith('|')) {
        const rawCells = line.split('|').slice(1, -1).map(c => c.trim());
        // Ligne de séparation (|---|---|...)
        if (rawCells.every(c => /^:?-+:?$/.test(c))) {
          continue;
        }

        if (!currentTable) {
          // Ligne d'en-tête
          currentHeaders = rawCells;
          const ths = currentHeaders.map(text => h('th', {}, text));
          currentTable = h('table', { class: 'sources-table' },
            h('thead', {}, h('tr', {}, ...ths)),
            h('tbody')
          );
        } else {
          // Ligne de données (ignorer si toutes les cellules sont vides)
          if (rawCells.every(c => !c)) continue;

          const tbody = currentTable.querySelector('tbody');
          const tds = rawCells.map((val, colIdx) => {
            const header = (currentHeaders[colIdx] || '').toLowerCase();

            // Lien hypertexte cliquable
            if (val.startsWith('http://') || val.startsWith('https://')) {
              return h('td', {},
                h('a', { href: val, target: '_blank', rel: 'noopener noreferrer' }, val)
              );
            }

            // Badge pour Licence
            if (header.includes('licence') || header.includes('license')) {
              return h('td', {}, h('span', { class: 'sources-badge-license' }, val));
            }

            // Badge pour URL Interne
            if (val === 'Interne') {
              return h('td', {}, h('span', { class: 'sources-badge-internal' }, val));
            }

            return h('td', {}, val || '—');
          });

          tbody.append(h('tr', {}, ...tds));
        }
        continue;
      }

      // Paragraphes informatifs (ex: intro)
      flushTable();
      const p = h('p', { class: 'sources-intro' });
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      for (const part of parts) {
        if (part.startsWith('**') && part.endsWith('**')) {
          p.append(h('strong', {}, part.slice(2, -2)));
        } else if (part) {
          p.append(document.createTextNode(part));
        }
      }

      if (currentSection) {
        currentSection.append(p);
      } else {
        elements.push(p);
      }
    }

    flushSection();
    return elements;
  }

  /**
   * Ouvre la modale affichant l'intégralité des sources et licences issues de SOURCE.md.
   */
  _showSourcesModal() {
    const { i18n } = this;
    const modalOverlay = h('div', { class: 'modal-overlay' });

    const closeModal = () => {
      window.removeEventListener('keydown', onKeyDown);
      modalOverlay.remove();
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);

    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });

    const parsedContent = this._renderMarkdownSources(sourceMarkdown);

    const modalBox = h('div', {
      class: 'modal-box modal-box-sources',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'sources-modal-title',
    },
      h('div', { class: 'sources-modal-header' },
        h('h2', { class: 'modal-title', id: 'sources-modal-title' }, i18n ? i18n.t('sources.title') : 'SOURCES & LICENCES'),
        h('p', { class: 'modal-subtitle' }, i18n ? i18n.t('sources.tagline') : 'Ressources et licences de SOURCE.md')
      ),
      h('div', { class: 'sources-content-scroll' }, ...parsedContent),
      h('div', { class: 'modal-actions' },
        h('button', {
          class: 'btn btn-sources-close',
          type: 'button',
          onclick: closeModal,
        }, i18n ? i18n.t('sources.close') : 'Fermer')
      )
    );

    modalOverlay.append(modalBox);
    this.container.append(modalOverlay);
    modalBox.querySelector('.btn-sources-close')?.focus();
  }
}


