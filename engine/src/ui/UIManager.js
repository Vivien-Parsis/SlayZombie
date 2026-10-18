import { GameState } from '../core/Game.js';

/** Éléments DOM : `h('button', { class: 'btn', onclick }, 'texte')`. */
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

/**
 * Interface minimale de la phase 1 : écrans de menu, pause, paramètres, game over et erreur.
 * Le HUD, la redéfinition des touches et l'accessibilité arrivent en phase 6.
 */
export class UIManager {
  /**
   * @param {HTMLElement} container Conteneur `#menus`
   */
  constructor(container) {
    this.container = container;
    this.i18n = null;
    this.game = null;
    this.screen = null;
    this._settingsReturn = 'menu';
  }

  /** Branche le jeu et les textes ; affiche le menu principal. */
  attach(game, i18n) {
    this.game = game;
    this.i18n = i18n;

    game.on('state', ({ to }) => {
      if (to === GameState.PLAYING) this.show(null);
      else if (to === GameState.PAUSED) this.show('pause');
      else if (to === GameState.GAME_OVER) this.show('gameover');
      else this.show('menu');
    });
    i18n.onChange(() => this.show(this.screen));
    this.show('menu');
  }

  /** Affiche un écran (`null` = aucun, partie en cours). */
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
    this.container.append(builders[name]());
    this.container.querySelector('button, input, select')?.focus({ preventScroll: true });
  }

  /**
   * Écran d'erreur bloquante (JSON invalide...). Utilisable avant que le jeu ou les textes
   * soient chargés : les libellés tombent alors sur un texte de secours.
   * @param {import('../core/ConfigLoader.js').ConfigError | Error} error
   */
  showFatalError(error) {
    const t = (key, fallback) => (this.i18n ? this.i18n.t(key) : fallback);
    this.container.replaceChildren(
      h('section', { class: 'screen panel panel-error', role: 'alert' },
        h('h1', { class: 'title' }, t('error.title', 'Configuration error')),
        h('dl', { class: 'error-details' },
          h('dt', {}, t('error.file', 'File')), h('dd', {}, error.file ?? '—'),
          h('dt', {}, t('error.field', 'Field')), h('dd', {}, error.field ?? '—'),
          h('dt', {}, t('error.message', 'Details')), h('dd', {}, error.detail ?? error.message)),
        h('p', { class: 'hint' }, t('error.hint', 'Fix the JSON file, then reload the page.')))
    );
  }

  // ───────────────────────────── Écrans ─────────────────────────────

  _menuScreen() {
    const { i18n, game } = this;
    return h('section', { class: 'screen panel', 'aria-labelledby': 'screen-title' },
      h('h1', { class: 'title title-logo', id: 'screen-title' }, 'SlayZombie'),
      h('p', { class: 'subtitle' }, i18n.t('menu.tagline')),
      h('div', { class: 'buttons' },
        this._button('menu.play', () => game.startGame(), 'btn-play'),
        this._button('menu.settings', () => this._openSettings('menu')),
        this._button('menu.quit', () => window.close())),
      game.save.bestScore > 0 && h('p', { class: 'score-line' }, i18n.t('menu.bestScore', { score: game.save.bestScore })),
      h('p', { class: 'hint' }, i18n.t('menu.hint')));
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

    const language = h('select', {
      id: 'setting-language',
      onchange: (e) => game.updateSettings({ language: e.target.value }),
    }, i18n.languages.map((code) =>
      h('option', { value: code, selected: code === s.language }, i18n.t(`languages.${code}`))));

    return h('section', { class: 'screen panel', 'aria-labelledby': 'screen-title' },
      h('h1', { class: 'title', id: 'screen-title' }, i18n.t('settings.title')),
      h('div', { class: 'fields' },
        slider('settings.fov', 'setting-fov', {
          min: 60, max: 110, step: 1, value: s.fov,
          format: (v) => `${v}°`, onInput: (v) => game.updateSettings({ fov: v }),
        }),
        slider('settings.renderScale', 'setting-scale', {
          min: 50, max: 100, step: 5, value: Math.round(s.renderScale * 100),
          format: (v) => `${v} %`, onInput: (v) => game.updateSettings({ renderScale: v / 100 }),
        }),
        slider('settings.volume', 'setting-volume', {
          min: 0, max: 100, step: 5, value: Math.round(s.volume * 100),
          format: (v) => `${v} %`, onInput: (v) => game.updateSettings({ volume: v / 100 }),
        }),
        slider('settings.sensitivity', 'setting-sensitivity', {
          min: 0.1, max: 3, step: 0.1, value: s.sensitivity,
          format: (v) => `x${v.toFixed(1)}`, onInput: (v) => game.updateSettings({ sensitivity: v }),
        }),
        h('div', { class: 'field' }, h('label', { for: 'setting-language' }, i18n.t('settings.language')), language)),
      h('div', { class: 'buttons' },
        this._button('settings.back', () => this.show(this._settingsReturn), 'btn-back')));
  }

  _button(key, onClick, id) {
    return h('button', { class: 'btn', type: 'button', id, onclick: onClick }, this.i18n.t(key));
  }
}
