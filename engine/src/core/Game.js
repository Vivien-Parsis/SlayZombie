import * as THREE from 'three';

/** États du jeu. */
export const GameState = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
});

/** Transitions autorisées de la machine d'états. */
const TRANSITIONS = {
  [GameState.MENU]: [GameState.PLAYING],
  [GameState.PLAYING]: [GameState.PAUSED, GameState.GAME_OVER],
  [GameState.PAUSED]: [GameState.PLAYING, GameState.MENU],
  [GameState.GAME_OVER]: [GameState.PLAYING, GameState.MENU],
};

/** Delta time maximal (s) : évite les sauts de simulation après un onglet en arrière-plan. */
const MAX_DT = 0.1;
/** Délai (ms) pendant lequel Échap est ignoré après une perte de pointer lock (évite le double traitement). */
const LOCK_LOSS_ESCAPE_GUARD_MS = 200;

/** Mini émetteur d'événements. */
export class Emitter {
  constructor() {
    this._handlers = new Map();
  }

  on(event, fn) {
    if (!this._handlers.has(event)) this._handlers.set(event, new Set());
    this._handlers.get(event).add(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    this._handlers.get(event)?.delete(fn);
  }

  emit(event, payload) {
    const set = this._handlers.get(event);
    if (set) for (const fn of set) fn(payload);
  }
}

/**
 * Cœur du moteur : renderer, scène, caméra, boucle de jeu et machine d'états.
 *
 * Événements :
 *  - `update` (dt)       : simulation, émis UNIQUEMENT en état PLAYING (gel complet en pause)
 *  - `frame` (dtBrut)    : émis à chaque image, quel que soit l'état (debug, UI)
 *  - `state` ({from,to}) : changement d'état
 *  - `newgame`           : début de partie (réinitialiser vagues, score, joueur...)
 *  - `gameover` (result) : fin de partie ({ score, bestScore, isNewBest, tainted })
 *  - `settings`          : réglages modifiés
 *  - `resize`            : redimensionnement ou changement d'échelle de rendu
 *  - `debug` ({action})  : outils de test du mode debug
 */
export class Game extends Emitter {
  /**
   * @param {object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {import('./SaveManager.js').SaveManager} options.save
   */
  constructor({ canvas, save }) {
    super();
    this.canvas = canvas;
    this.save = save;
    this.settings = save.settings;

    this.state = GameState.MENU;
    /** Temps de jeu simulé (s), n'avance qu'en PLAYING. */
    this.elapsed = 0;
    this.frameTimeMs = 0;
    this.lastResult = null;
    this.currentMapId = 'arena1';

    /** Données de session lues par le debug et mises à jour par les phases suivantes. */
    this.stats = { wave: 0, activeEnemies: 0, score: 0 };
    /** Mode debug : un score obtenu après usage des outils n'est jamais enregistré. */
    this.debug = { invincible: false, used: false };

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, 1, 0.1, 180);
    /** Facteur de zoom de visée, appliqué au FOV choisi (1 = pas de zoom). */
    this.zoom = 1;

    this._pendingPlay = false;
    this._lastLockLoss = -Infinity;
    this._lastTime = 0;
    this._raf = 0;
    this._running = false;

    this._bindEvents();
    this._applyRenderScale();
    this.resize();
  }

  // ───────────────────────────── Boucle ─────────────────────────────

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._raf = requestAnimationFrame(this._frame);
  }

  stop() {
    this._running = false;
    cancelAnimationFrame(this._raf);
  }

  _frame = (now) => {
    if (!this._running) return;
    this._raf = requestAnimationFrame(this._frame);

    const rawDt = (now - this._lastTime) / 1000;
    this._lastTime = now;
    this.frameTimeMs = rawDt * 1000;

    if (this.state === GameState.PLAYING) {
      const dt = Math.min(rawDt, MAX_DT);
      this.elapsed += dt;
      this.emit('update', dt);
    }
    this.emit('frame', rawDt);

    this.renderer.render(this.scene, this.camera);
  };

  // ───────────────────────────── Affichage ─────────────────────────────

  /** Adapte renderer et caméra à la taille de la fenêtre. */
  resize() {
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    // `false` : la taille CSS reste gérée par la feuille de style (canvas 100 %)
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.emit('resize', { width: w, height: h });
  }

  _applyRenderScale() {
    // < 1 : le canvas est rendu en plus basse résolution puis étiré (rendu pixelisé net)
    this.renderer.setPixelRatio(this.settings.renderScale);
  }

  _applyFov() {
    this.camera.fov = this.settings.fov / this.zoom;
    this.camera.updateProjectionMatrix();
  }

  /** Définit le zoom de visée (> 1 = zoom), calculé à partir du FOV choisi dans les paramètres. */
  setZoom(zoom) {
    this.zoom = Math.max(1, zoom);
    this._applyFov();
  }

  /**
   * Modifie, valide et sauvegarde des réglages (ex. `{ fov: 100 }`), puis les applique.
   * @param {object} patch
   */
  updateSettings(patch) {
    this.settings = this.save.updateSettings(patch);
    this._applyRenderScale();
    this.resize();
    this._applyFov();
    this.emit('settings', this.settings);
  }

  /**
   * Restaure tous les paramètres par défaut et les applique.
   */
  resetSettings() {
    this.settings = this.save.resetSettings();
    this._applyRenderScale();
    this.resize();
    this._applyFov();
    this.emit('settings', this.settings);
    return this.settings;
  }

  // ───────────────────────────── Machine d'états ─────────────────────────────

  _setState(next) {
    const from = this.state;
    if (!TRANSITIONS[from].includes(next)) {
      console.warn(`[Game] transition interdite ${from} → ${next}`);
      return false;
    }
    this.state = next;
    this.emit('state', { from, to: next });
    return true;
  }

  /** Lance une nouvelle partie depuis le menu ou l'écran de game over. */
  startGame() {
    if (this.state !== GameState.MENU && this.state !== GameState.GAME_OVER) return;
    this.elapsed = 0;
    this.stats.wave = 0;
    this.stats.activeEnemies = 0;
    this.stats.score = 0;
    this.debug.used = false;
    this.debug.invincible = false;
    this.lastResult = null;
    this.emit('newgame');
    this._enterPlaying();
  }

  /** Met le jeu en pause (libère la souris) : simulation totalement gelée. */
  pause() {
    if (this.state !== GameState.PLAYING) return;
    this._setState(GameState.PAUSED);
    this._releasePointer();
  }

  /** Reprend la partie (demande à nouveau le pointer lock). */
  resume() {
    if (this.state !== GameState.PAUSED) return;
    this._enterPlaying();
  }

  /** Retourne au menu principal depuis la pause ou le game over. */
  quitToMenu() {
    if (this.state !== GameState.PAUSED && this.state !== GameState.GAME_OVER) return;
    this._pendingPlay = false;
    this._setState(GameState.MENU);
  }

  /** Définit l'identifiant de l'arène active (pour l'enregistrement du meilleur score par carte). */
  setCurrentMapId(mapId) {
    if (mapId) this.currentMapId = mapId;
  }

  /**
   * Termine la partie. Le score est enregistré comme meilleur score de l'arène jouée
   * sauf si les outils de debug ont été utilisés.
   * @param {number} [score]
   */
  gameOver(score = this.stats.score) {
    if (this.state !== GameState.PLAYING) return;
    const mapId = this.currentMapId || 'arena1';
    const tainted = this.debug.used;
    const isNewBest = !tainted && this.save.submitScore(score, mapId);
    const bestScore = this.save.getBestScore(mapId);
    this.lastResult = { score, bestScore, mapId, isNewBest, tainted };
    this._setState(GameState.GAME_OVER);
    this._releasePointer();
    this.emit('gameover', this.lastResult);
  }

  // ───────────────────────────── Pointer lock ─────────────────────────────

  _enterPlaying() {
    if (!this.canvas.requestPointerLock) {
      this._setState(GameState.PLAYING);
      return;
    }
    this._pendingPlay = true;
    try {
      const p = this.canvas.requestPointerLock();
      p?.catch?.(() => this._onPointerLockError());
    } catch {
      this._onPointerLockError();
    }
  }

  _releasePointer() {
    this._pendingPlay = false;
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  _onPointerLockError() {
    // Si le verrou est refusé ou différé par le navigateur, on bascule tout de même en PLAYING
    // pour que le jeu démarre. Un clic ultérieur sur le canvas retentera le pointer lock.
    if (this._pendingPlay) {
      this._pendingPlay = false;
      this._setState(GameState.PLAYING);
    }
    console.warn('[Game] pointer lock non accordé immédiatement : cliquez sur le jeu pour capturer la souris.');
  }

  _onPointerLockChange = () => {
    const locked = document.pointerLockElement === this.canvas || document.pointerLockElement === document.body;
    if (locked) {
      if (this._pendingPlay) {
        this._pendingPlay = false;
        this._setState(GameState.PLAYING);
      } else if (this.state !== GameState.PLAYING) {
        document.exitPointerLock?.();
      }
    } else if (this.state === GameState.PLAYING) {
      // Pointer lock perdu (Échap navigateur, Alt-Tab...) : pause automatique
      this._lastLockLoss = performance.now();
      this.pause();
    }
  };

  // ───────────────────────────── Évènements navigateur ─────────────────────────────

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    document.addEventListener('pointerlockerror', () => this._onPointerLockError());

    // Pause automatique à la perte du focus / de la visibilité
    window.addEventListener('blur', () => this.pause());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.code !== this.settings.bindings.pause) return;
      if (performance.now() - this._lastLockLoss < LOCK_LOSS_ESCAPE_GUARD_MS) return;
      if (this.state === GameState.PLAYING) this.pause();
      else if (this.state === GameState.PAUSED) this.resume();
    });
  }
}
