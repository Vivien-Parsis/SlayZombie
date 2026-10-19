import * as THREE from 'three';
import { GameState } from './Game.js';
import { ObjectPool } from './ObjectPool.js';

const TOGGLE_KEY = 'F3';
const TOOL_KEYS = {
  F4: 'invincible',
  F5: 'nextWave',
  F6: 'giveAmmo',
  F7: 'kill',
};
const STATS_REFRESH_S = 0.25;

/**
 * Mode debug (F3, désactivé par défaut) : FPS / temps de frame, mobs actifs, vague, position,
 * hitboxes et outils de test. Dès qu'un outil est utilisé, la partie en cours est marquée
 * `game.debug.used` : son score n'est pas enregistré.
 *
 * Les phases suivantes branchent leurs données via :
 *  - `game.stats.wave` / `game.stats.activeEnemies` (mis à jour par WaveManager / Enemies)
 *  - `addHitboxSource(() => iterableDeBox3)` (joueur, mobs, obstacles)
 *  - `game.on('debug', ({ action }) => ...)` pour réagir aux outils
 */
export class DebugOverlay {
  /**
   * @param {import('./Game.js').Game} game
   * @param {import('./I18n.js').I18n} i18n
   * @param {import('../ui/UIManager.js').UIManager} [ui]
   */
  constructor(game, i18n, ui = null) {
    this.game = game;
    this.i18n = i18n;
    this.ui = ui;
    this.visible = false;
    this._hitboxSources = new Set();
    this._weapons = null;
    this._acc = 0;
    this._frames = 0;
    this._maxFrameMs = 0;
    this._toastTimer = 0;

    this._buildDom();
    this._hitboxGroup = new THREE.Group();
    this._hitboxGroup.visible = false;
    game.scene.add(this._hitboxGroup);
    this._helperPool = new ObjectPool({
      create: () => {
        const helper = new THREE.Box3Helper(new THREE.Box3(), 0x00ff66);
        this._hitboxGroup.add(helper);
        return helper;
      },
      onAcquire: (h) => { h.visible = true; },
      onRelease: (h) => { h.visible = false; },
      size: 64,
    });

    this._traceSources = new Set();
    this._tracePool = new ObjectPool({
      create: () => {
        const positions = new Float32Array(6);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.LineBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.85, depthTest: false });
        const line = new THREE.Line(geo, mat);
        this._hitboxGroup.add(line);
        return line;
      },
      onAcquire: (l) => { l.visible = true; },
      onRelease: (l) => { l.visible = false; },
      size: 16,
    });

    window.addEventListener('keydown', (e) => this._onKey(e));
    game.on('frame', (dt) => this._onFrame(dt));
    game.on('state', () => this._refresh());
    i18n.onChange(() => this._refresh());
    this._refresh();
  }

  /** Enregistre une source de hitboxes : `fn()` retourne un itérable de `THREE.Box3` ou `{ box: THREE.Box3, color: number }`. */
  addHitboxSource(fn, defaultColor = 0x00ff66) {
    const entry = typeof fn === 'function' ? { fn, color: defaultColor } : fn;
    this._hitboxSources.add(entry);
    return () => this._hitboxSources.delete(entry);
  }

  /** Enregistre une source de tracés de tirs : `fn()` retourne un itérable de `{ start: THREE.Vector3, end: THREE.Vector3, color?: number }`. */
  addTraceSource(fn) {
    this._traceSources.add(fn);
    return () => this._traceSources.delete(fn);
  }

  /** Connecte le gestionnaire d'armes pour afficher les munitions en debug. */
  setWeapons(weapons) {
    this._weapons = weapons;
  }

  /** Connecte le gestionnaire d'interface pour les boîtes de confirmation. */
  setUI(ui) {
    this.ui = ui;
  }

  /**
   * Bascule l'affichage du mode debug en demandant confirmation à l'utilisateur
   * si le mode debug est actuellement désactivé.
   */
  requestToggle() {
    if (this.visible) {
      return this.toggle(false);
    }
    if (this.ui?.confirmDebugMode) {
      this.ui.confirmDebugMode(() => this.toggle(true));
      return false;
    }
    return this.toggle(true);
  }

  toggle(force = !this.visible) {
    this.visible = force;
    this.el.hidden = !this.visible;
    this._hitboxGroup.visible = this.visible;
    if (!this.visible) {
      this._helperPool.releaseAll();
      this._tracePool.releaseAll();
    }
    this._refresh();
    return this.visible;
  }

  // ───────────────────────────── Outils de test ─────────────────────────────

  /** Exécute un outil de test (marque la partie comme « debug » si elle est en cours). */
  runTool(action) {
    const { game } = this;
    if (game.state === GameState.MENU) return;
    game.debug.used = true;

    switch (action) {
      case 'invincible':
        game.debug.invincible = !game.debug.invincible;
        this._toast('toast.invincible', { state: this.i18n.t(game.debug.invincible ? 'debug.on' : 'debug.off') });
        break;
      case 'nextWave':
        // WaveManager passe à la vague suivante (il possède le numéro de vague)
        game.emit('debug', { action });
        this._toast('toast.nextWave', { wave: game.stats.wave });
        this._refresh();
        return;
      case 'giveAmmo':
        this._toast('toast.giveAmmo');
        break;
      case 'kill':
        this._toast('toast.kill');
        game.emit('debug', { action });
        game.gameOver();
        this._refresh();
        return;
      default:
        return;
    }
    game.emit('debug', { action });
    this._refresh();
  }

  _toast(key, params) {
    this.toastEl.textContent = this.i18n.t(`debug.${key}`, params);
    this._toastTimer = 2;
  }

  _onKey(e) {
    if (e.code === TOGGLE_KEY) {
      e.preventDefault();
      this.requestToggle();
      return;
    }
    const tool = TOOL_KEYS[e.code];
    if (tool && this.visible) {
      e.preventDefault();
      this.runTool(tool);
    }
  }

  // ───────────────────────────── Affichage ─────────────────────────────

  _buildDom() {
    this.el = document.createElement('aside');
    this.el.id = 'debug-overlay';
    this.el.hidden = true;
    this.el.innerHTML = `
      <h2 id="debug-title"></h2>
      <pre id="debug-stats"></pre>
      <p id="debug-flags"></p>
      <p id="debug-tools"></p>
      <p id="debug-toast"></p>`;
    document.body.appendChild(this.el);
    this.statsEl = this.el.querySelector('#debug-stats');
    this.flagsEl = this.el.querySelector('#debug-flags');
    this.toolsEl = this.el.querySelector('#debug-tools');
    this.toastEl = this.el.querySelector('#debug-toast');
    this.el.querySelector('#debug-title').textContent = this.i18n.t('debug.title');
  }

  _refresh() {
    const t = (k) => this.i18n.t(k);
    this.el.querySelector('#debug-title').textContent = t('debug.title');
    this.toolsEl.textContent = t('debug.tools');
    const flags = [];
    if (this.game.debug.invincible) flags.push(`${t('debug.invincible')}: ${t('debug.on')}`);
    if (this.game.debug.used) flags.push(t('debug.tainted'));
    this.flagsEl.textContent = flags.join(' · ');
  }

  _onFrame(dt) {
    if (!this.visible) return;

    this._acc += dt;
    this._frames += 1;
    this._maxFrameMs = Math.max(this._maxFrameMs, dt * 1000);

    if (this._toastTimer > 0) {
      this._toastTimer -= dt;
      if (this._toastTimer <= 0) this.toastEl.textContent = '';
    }

    this._updateHitboxes();
    this._updateTraces();

    if (this._acc >= STATS_REFRESH_S) {
      this._renderStats();
      this._acc = 0;
      this._frames = 0;
      this._maxFrameMs = 0;
    }
  }

  _renderStats() {
    const { game, i18n } = this;
    const t = (k) => i18n.t(k);
    const fps = this._frames / this._acc;
    const avgMs = (this._acc / this._frames) * 1000;
    const p = game.camera.position;
    const info = game.renderer.info.render;

    const lines = [
      `${t('debug.fps').padEnd(12)}${fps.toFixed(0)}`,
      `${t('debug.frameTime').padEnd(12)}${avgMs.toFixed(1)} ms (max ${this._maxFrameMs.toFixed(1)})`,
      `${t('debug.enemies').padEnd(12)}${game.stats.activeEnemies}`,
      `${t('debug.wave').padEnd(12)}${game.stats.wave}`,
      `${t('debug.position').padEnd(12)}${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`,
      `${t('debug.drawCalls').padEnd(12)}${info.calls}`,
      `${t('debug.triangles').padEnd(12)}${info.triangles}`,
    ];

    if (this._weapons) {
      const w = this._weapons;
      const mag = w.inventory.magazine(w.currentId);
      const res = w.inventory.reserve(w.weapon.ammoType);
      const reloadInfo = w.reloading ? ` [rechargement ${Math.round(w.reloadProgress * 100)}%]` : '';
      lines.push(`${t('debug.ammo').padEnd(12)}${mag} / ${res} (${w.currentId})${reloadInfo}`);
    }

    this.statsEl.textContent = lines.join('\n');
  }

  _updateHitboxes() {
    this._helperPool.releaseAll();
    for (const entry of this._hitboxSources) {
      const fn = typeof entry === 'function' ? entry : entry.fn;
      const defaultColor = entry.color ?? 0x00ff66;
      const items = fn();
      if (!items) continue;
      for (const item of items) {
        if (!item) continue;
        const isBox = item instanceof THREE.Box3 || (item.min && item.max && !item.box);
        const box = isBox ? item : item.box;
        if (!box) continue;
        const color = (!isBox && item.color !== undefined) ? item.color : defaultColor;
        const helper = this._helperPool.acquire();
        if (!helper) break;
        helper.box.copy(box);
        if (helper.material?.color) {
          helper.material.color.setHex(color);
        }
      }
    }
  }

  _updateTraces() {
    this._tracePool.releaseAll();
    for (const fn of this._traceSources) {
      const traces = fn();
      if (!traces) continue;
      for (const t of traces) {
        if (!t?.start || !t?.end) continue;
        const line = this._tracePool.acquire();
        if (!line) break;
        const pos = line.geometry.attributes.position;
        pos.setXYZ(0, t.start.x, t.start.y, t.start.z);
        pos.setXYZ(1, t.end.x, t.end.y, t.end.z);
        pos.needsUpdate = true;
        if (t.color !== undefined && line.material?.color) {
          line.material.color.setHex(t.color);
        }
      }
    }
  }
}
