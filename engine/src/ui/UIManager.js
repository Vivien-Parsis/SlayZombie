import { GameState } from '../core/Game.js';
import { PALETTE } from '../core/Palette.js';
import { renderWeaponHudIcon } from '../../sprite/WeaponSprites.js';
import { renderBoostHudIcon } from '../../sprite/ItemSprites.js';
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
    this.enemies = null;
    this.waveManager = null;
    this.boosts = null;
    this.drops = null;
    this.audio = null;

    this.screen = null;
    this.maps = [];
    this._selectMapFn = null;
    this._getSelectedMapIdFn = null;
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

    // Détection de périphériques non supportés (tactile / manette)
    this._touchUsed = false;
    this._gamepadConnected = false;
    this._initInputDeviceDetection();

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

  _initInputDeviceDetection() {
    if (typeof window === 'undefined') return;

    const checkGamepads = () => {
      const pads = navigator.getGamepads?.() ?? [];
      return Array.from(pads).some(Boolean);
    };

    this._gamepadConnected = checkGamepads();

    const refreshIfMenu = () => {
      if ((this.screen === 'menu' || this.screen === 'settings') && !this._listeningBinding) {
        this.show(this.screen);
      }
    };

    window.addEventListener('gamepadconnected', () => {
      this._gamepadConnected = true;
      if (this.game?.state === GameState.PLAYING && this.i18n) {
        this._showBanner(this.i18n.t('menu.inputDisclaimerWarning'), 4);
      }
      refreshIfMenu();
    });

    window.addEventListener('gamepaddisconnected', () => {
      this._gamepadConnected = checkGamepads();
      refreshIfMenu();
    });

    window.addEventListener('touchstart', () => {
      if (!this._touchUsed) {
        this._touchUsed = true;
        refreshIfMenu();
      }
    }, { passive: true });
  }

  _hasUnsupportedInputActive() {
    if (this._touchUsed || this._gamepadConnected) return true;
    if (typeof window !== 'undefined' && window.matchMedia) {
      const coarsePrimary = window.matchMedia('(pointer: coarse)').matches;
      const hasFinePointer = window.matchMedia('(any-pointer: fine)').matches;
      if (coarsePrimary && !hasFinePointer) return true;
    }
    return false;
  }

  _buildInputDisclaimer(compact = false) {
    const isWarning = this._hasUnsupportedInputActive();
    const textKey = isWarning ? 'menu.inputDisclaimerWarning' : 'menu.inputDisclaimer';
    const classes = [
      'menu-input-disclaimer',
      isWarning ? 'is-warning' : '',
      compact ? 'is-compact' : '',
    ].filter(Boolean).join(' ');

    return h('div', { class: classes, role: 'note' },
      h('span', { class: 'menu-input-disclaimer-icon', 'aria-hidden': 'true' }, isWarning ? '⚠' : '⌨'),
      h('span', { class: 'menu-input-disclaimer-text' }, this.i18n.t(textKey)),
    );
  }

  /**
   * Branche le jeu, les composants de gameplay et initialise le HUD.
   */
  attach({ game, i18n, player, weapons, enemies = null, waveManager, boosts, drops, audio = null, maps = [], selectMap = null, getSelectedMapId = null }) {
    this.game = game;
    this.i18n = i18n;
    this.player = player;
    this.weapons = weapons;
    this.enemies = enemies ?? waveManager?.enemies ?? null;
    this.waveManager = waveManager;
    this.boosts = boosts;
    this.drops = drops;
    this.audio = audio;
    this.maps = maps;
    this._selectMapFn = selectMap;
    this._getSelectedMapIdFn = getSelectedMapId;

    this._buildHud();
    this._bindEvents();
    this._updateI18nTexts();

    // Restaure le mode plein écran sauvegardé si lancé dans Electron
    if (window.electronAPI?.setFullscreen && game.settings.fullscreen) {
      window.electronAPI.setFullscreen(true).catch(() => {});
    }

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
          const ammoLabel = this.i18n ? this.i18n.t(`ammo.${item.ammoType}`) : item.ammoType.toUpperCase();
          text = this.i18n
            ? this.i18n.t('hud.pickup.ammo', { amount: item.amount, type: ammoLabel })
            : `+${item.amount} ${ammoLabel}`;
          color = '#ffd54f';
        }
      } else if (type === 'boost' && boost) {
        const boostLabel = (this.i18n ? this.i18n.t(`boosts.${id}`) : id).toUpperCase();
        text = this.i18n ? this.i18n.t('hud.pickup.boost', { name: boostLabel }) : `BOOST ${boostLabel} !`;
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
      if (!window.electronAPI) {
        this.game?.updateSettings({ fullscreen: !!document.fullscreenElement });
        if (this.screen === 'settings') this.show('settings');
      }
    });

    window.electronAPI?.onFullscreenChanged?.((isFs) => {
      this.game?.updateSettings({ fullscreen: isFs });
      if (this.screen === 'settings') this.show('settings');
    });

    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.repeat) return;
      if (this.container.querySelector('.modal-overlay')) return;
      if (this.screen === 'preview3d') {
        e.preventDefault();
        this.show('mapselect');
      } else if (this.screen === 'mapselect') {
        e.preventDefault();
        this.show('menu');
      }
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
    this._reloadTextEl = h('div', { id: 'hud-crosshair-reload-text' }, this.i18n?.t('hud.reloading') ?? 'RECHARGEMENT...');
    this._reloadFillEl = h('div', { id: 'hud-crosshair-reload-fill' });
    this._reloadIndicator = h('div', { id: 'hud-crosshair-reload' },
      this._reloadTextEl,
      h('div', { id: 'hud-crosshair-reload-bar' }, this._reloadFillEl),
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
    this._scoreLabelEl = h('span', { id: 'hud-score-label' }, `${this.i18n?.t('hud.score') ?? 'SCORE'} :`);
    this._scoreValEl = h('span', { id: 'hud-score-val' }, '0');
    this._waveValEl = h('span', { id: 'hud-wave-val' }, this.i18n?.t('waves.preparation') ?? 'PRÉPARATION');
    this._compassCanvas = h('canvas', {
      id: 'hud-compass-canvas',
      width: 284,
      height: 34,
      role: 'img',
      'aria-label': this.i18n?.t('hud.compass.label') ?? 'Boussole',
    });
    this._compassBoxEl = h('div', { id: 'hud-compass-box' }, this._compassCanvas);
    this._buildCompassIcons();
    this._interValEl = h('div', { id: 'hud-intermission-val' });
    this._fpsValEl = h('span', { id: 'hud-fps-val' }, `${this._currentFps} FPS`);
    this._fpsBoxEl = h('div', { class: 'hud-panel', id: 'hud-fps-box' }, this._fpsValEl);

    this._topBar = h('div', { id: 'hud-top-bar' },
      h('div', { class: 'hud-panel', id: 'hud-score-box' }, this._scoreLabelEl, this._scoreValEl),
      h('div', { id: 'hud-wave-center' },
        h('div', { class: 'hud-panel', id: 'hud-wave-box' }, this._waveValEl),
        this._compassBoxEl,
        this._interValEl),
      this._fpsBoxEl,
    );
    this._bannerEl = h('div', { id: 'hud-center-banner' });
    this.hud.append(this._topBar, this._bannerEl);
  }

  /**
   * Pré-génère les icônes pixel-art grand format de la boussole (palette SZ-48).
   */
  _buildCompassIcons() {
    const bake = (rows, legend) => {
      const hPx = rows.length;
      const wPx = rows[0].length;
      const c = document.createElement('canvas');
      c.width = wPx;
      c.height = hPx;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      for (let y = 0; y < hPx; y++) {
        const line = rows[y];
        for (let x = 0; x < wPx; x++) {
          const col = legend[line[x]];
          if (col) {
            ctx.fillStyle = col;
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      return c;
    };

    // Zombie normal (11×9) : Tête de mort-vivant aux yeux rouges vifs
    this._normalCompassIcon = bake([
      '...#####...',
      '..#BBBBB#..',
      '.#BMMMMMB#.',
      '.#MVV#VVM#.',
      '.#MVV#VVM#.',
      '.#MNNNNNM#.',
      '..#NN#NN#..',
      '..#W#N#W#..',
      '...#####...',
    ], {
      '#': PALETTE.voidBlack,
      B: PALETTE.bileHighlight,
      M: PALETTE.sicklyMoss,
      N: PALETTE.necroticOlive,
      V: PALETTE.vitalCarmine,
      W: PALETTE.parchmentWhite,
    });

    // Rampant / Crawler (13×8) : Crâne bas écorché + griffes étalées au ras du sol
    this._crawlerCompassIcon = bake([
      '....#####....',
      '...#PNNNP#...',
      '.##NFF#FFN##.',
      '#W#NVV#VVN#W#',
      '#W##NNNNN##W#',
      '.###W#R#W###.',
      '....#####....',
    ], {
      '#': PALETTE.voidBlack,
      P: PALETTE.bleachedStone,
      N: PALETTE.sicklyMoss,
      F: PALETTE.flashYellow,
      V: PALETTE.vitalCarmine,
      R: PALETTE.arterialRed,
      W: PALETTE.parchmentWhite,
    });

    // Chauve-souris infectée / Bat (15×9) : Silhouette ailée déployée aux yeux écarlates
    this._batCompassIcon = bake([
      '.#...#...#...#.',
      '#U#.#U###U#.#U#',
      '#UU#UBBBBBU#UU#',
      '#UUUUUV#VUUUUU#',
      '.#UUUUF#FUUUU#.',
      '.#U#UUBBBUU#U#.',
      '..#..#W#W#..#..',
      '......###......',
    ], {
      '#': PALETTE.voidBlack,
      U: PALETTE.spitterViolet,
      B: PALETTE.bruisedViolet,
      V: PALETTE.vitalCarmine,
      F: PALETTE.flashYellow,
      W: PALETTE.parchmentWhite,
    });

    // Cracheur / Spitter (13×11) : Tête mutante violette suintant l'acide vert radioactif
    this._spitterCompassIcon = bake([
      '....#####....',
      '..##UUUUU##..',
      '.#UUBBBBBBU#.',
      '.#UBLLLLLBU#.',
      '.#ULT#U#TLU#.',
      '.#ULT#U#TLU#.',
      '..#ULLLLLU#..',
      '...#LTTTL#...',
      '....#LLL#....',
      '.....###.....',
    ], {
      '#': PALETTE.voidBlack,
      U: PALETTE.spitterViolet,
      B: PALETTE.bruisedViolet,
      L: PALETTE.radioactiveLime,
      T: PALETTE.toxicVapour,
    });

    // Icône spéciale Élite (17×14) : Grand casque/bouclier blindé bleu-cyan à visière dorée
    this._eliteCompassIcon = bake([
      '.....#######.....',
      '...##CCCCCCC##...',
      '..#CCBBBBBBBCC#..',
      '.#CBBBBBBBBBBBC#.',
      '.#BBFFFFFFFFFBB#.',
      '.#BBFFFFYFFFFBB#.',
      '.#BB##YY#YY##BB#.',
      '.#BBBBBBBBBBBBB#.',
      '..#BBBBKKKBBBB#..',
      '..#BBBKKKKKBBB#..',
      '...#BBKKKKKBB#...',
      '....#BKKKKKB#....',
      '.....##KKK##.....',
      '.......###.......',
    ], {
      '#': PALETTE.voidBlack,
      C: PALETTE.cyanBeacon,
      B: PALETTE.tacticalBlue,
      K: PALETTE.kevlarSlate,
      F: PALETTE.flashYellow,
      Y: PALETTE.brassYellow,
    });

    // Icône spéciale Boss Goliath (23×14) : Grand crâne démoniaque cornu écarlate aux yeux incandescents
    this._bossCompassIcon = bake([
      '..##...............##..',
      '.#WW#.....###.....#WW#.',
      '#WWW##..##VVV##..##WWW#',
      '#WWPP###VVVVVVV###PPWW#',
      '.#PPP##VVVAAAVVV##PPP#.',
      '..###VVVVAAAAAVVVV###..',
      '....#VVAAAAAAAAAVV#....',
      '....#AAFFF#A#FFFAA#....',
      '....#AFFFF#G#FFFFA#....',
      '....#AAFF##G##FFAA#....',
      '.....#AAAGGGGGAAA#.....',
      '.....#AGGGGGGGGGA#.....',
      '......#W#W#G#W#W#......',
      '.......#########.......',
    ], {
      '#': PALETTE.voidBlack,
      W: PALETTE.parchmentWhite,
      P: PALETTE.bleachedStone,
      V: PALETTE.vitalCarmine,
      A: PALETTE.arterialRed,
      G: PALETTE.goreCrimson,
      F: PALETTE.flashYellow,
    });
  }

  /**
   * Met à jour la boussole directionnelle des ennemis (60 FPS, zéro allocation DOM, sans points cardinaux).
   */
  _updateCompass() {
    const canvas = this._compassCanvas;
    if (!canvas || !this.player || !this.game) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const centerX = W >> 1;
    const midY = H >> 1;
    const marginX = 18;
    const innerHalfW = (W - marginX * 2) * 0.5;
    const HALF_SPAN = 95 * DEG; // ±95° en vue frontale, au-delà épinglé aux bords avec flèche arrière

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    // Fond sombre du ruban de boussole
    ctx.fillStyle = PALETTE.ashBlack;
    ctx.fillRect(0, 0, W, H);

    // Rail horizontal central subtil
    ctx.fillStyle = PALETTE.deepCharcoal;
    ctx.fillRect(marginX, midY, W - marginX * 2, 1);

    // Orientation horizontale réelle de la caméra (hors recul visuel temporaire)
    const yaw = (this.game.camera?.rotation.y ?? 0) - (this.player.recoilYaw ?? 0);
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    // Graduations angulaires discrètes (sans N/S/E/O) pour ressentir la rotation caméra
    for (let degStep = 0; degStep < 360; degStep += 22.5) {
      const rad = degStep * DEG;
      const wx = Math.sin(rad);
      const wz = -Math.cos(rad);
      const rel = Math.atan2(wx * rightX + wz * rightZ, wx * fwdX + wz * fwdZ);
      if (Math.abs(rel) <= HALF_SPAN) {
        const tx = Math.round(centerX + (rel / HALF_SPAN) * innerHalfW);
        const isMajor = degStep % 45 === 0;
        ctx.fillStyle = isMajor ? PALETTE.concreteGrey : PALETTE.charcoal;
        const tickH = isMajor ? 4 : 2;
        ctx.fillRect(tx, 2, 1, tickH);
        ctx.fillRect(tx, H - 2 - tickH, 1, tickH);
      }
    }

    // Repère central d'axe de visée (0°)
    ctx.fillStyle = PALETTE.muzzleAmber;
    ctx.fillRect(centerX - 2, 0, 5, 2);
    ctx.fillRect(centerX - 1, 2, 3, 1);
    ctx.fillRect(centerX, 3, 1, 1);
    ctx.fillRect(centerX - 2, H - 2, 5, 2);
    ctx.fillRect(centerX - 1, H - 3, 3, 1);
    ctx.fillRect(centerX, H - 4, 1, 1);

    // Rendu des ennemis actifs par ordre d'importance (Normal → Rampant → Chauve-souris → Cracheur → Élite → Boss)
    const mobs = this.enemies?.activeMobs ?? this.waveManager?.enemies?.activeMobs;
    if (!mobs || mobs.length === 0) return;

    const px = this.player.body.x;
    const pz = this.player.body.z;
    const pulse = 0.5 + 0.5 * Math.sin((this.game.elapsed ?? 0) * 7);

    let rearLeftTier = 0;  // 0: aucun, 1: normal/crawler, 2: bat, 3: spitter, 4: elite, 5: boss
    let rearRightTier = 0;
    const tierOrder = ['normal', 'crawler', 'bat', 'spitter', 'elite', 'boss'];

    for (let tierIdx = 0; tierIdx < tierOrder.length; tierIdx++) {
      const targetType = tierOrder[tierIdx];
      const tierRank = targetType === 'boss' ? 5
        : targetType === 'elite' ? 4
        : targetType === 'spitter' ? 3
        : targetType === 'bat' ? 2 : 1;

      for (let i = 0; i < mobs.length; i++) {
        const mob = mobs[i];
        if (!mob || !mob.isAlive || mob.type !== targetType || mob.state === 'DYING' || mob.state === 'DEAD') {
          continue;
        }

        const dx = mob.body.x - px;
        const dz = mob.body.z - pz;
        const dist = Math.hypot(dx, dz);
        const rel = Math.atan2(dx * rightX + dz * rightZ, dx * fwdX + dz * fwdZ);

        let bx;
        if (Math.abs(rel) <= HALF_SPAN) {
          bx = Math.round(centerX + (rel / HALF_SPAN) * innerHalfW);
        } else if (rel < 0) {
          bx = marginX - 2;
          if (tierRank > rearLeftTier) rearLeftTier = tierRank;
        } else {
          bx = W - marginX + 2;
          if (tierRank > rearRightTier) rearRightTier = tierRank;
        }

        if (targetType === 'boss' && this._bossCompassIcon) {
          // Halo pulsant derrière la grande icône du Boss Goliath (23×14)
          ctx.fillStyle = pulse > 0.5 ? PALETTE.flashYellow : PALETTE.vitalCarmine;
          ctx.fillRect(bx - 8, midY - 7, 17, 15);
          ctx.drawImage(
            this._bossCompassIcon,
            Math.round(bx - this._bossCompassIcon.width * 0.5),
            Math.round(midY - this._bossCompassIcon.height * 0.5),
          );
        } else if (targetType === 'elite' && this._eliteCompassIcon) {
          // Grande icône spéciale Élite (17×14)
          ctx.drawImage(
            this._eliteCompassIcon,
            Math.round(bx - this._eliteCompassIcon.width * 0.5),
            Math.round(midY - this._eliteCompassIcon.height * 0.5),
          );
        } else if (targetType === 'spitter' && this._spitterCompassIcon) {
          const scale = dist < 10 ? 1.18 : 1;
          const dw = Math.round(this._spitterCompassIcon.width * scale);
          const dh = Math.round(this._spitterCompassIcon.height * scale);
          ctx.drawImage(
            this._spitterCompassIcon,
            Math.round(bx - dw * 0.5),
            Math.round(midY - dh * 0.5),
            dw,
            dh,
          );
        } else if (targetType === 'bat' && this._batCompassIcon) {
          const scale = dist < 9 ? 1.2 : 1;
          const dw = Math.round(this._batCompassIcon.width * scale);
          const dh = Math.round(this._batCompassIcon.height * scale);
          ctx.drawImage(
            this._batCompassIcon,
            Math.round(bx - dw * 0.5),
            Math.round(midY - dh * 0.5) - 2,
            dw,
            dh,
          );
        } else if (targetType === 'crawler' && this._crawlerCompassIcon) {
          const scale = dist < 8 ? 1.2 : 1;
          const dw = Math.round(this._crawlerCompassIcon.width * scale);
          const dh = Math.round(this._crawlerCompassIcon.height * scale);
          ctx.drawImage(
            this._crawlerCompassIcon,
            Math.round(bx - dw * 0.5),
            Math.round(midY - dh * 0.5) + 3,
            dw,
            dh,
          );
        } else if (this._normalCompassIcon) {
          // Icône Zombie normal (11×9, légèrement agrandie si très proche)
          const scale = dist < 8 ? 1.2 : 1;
          const dw = Math.round(this._normalCompassIcon.width * scale);
          const dh = Math.round(this._normalCompassIcon.height * scale);
          ctx.drawImage(
            this._normalCompassIcon,
            Math.round(bx - dw * 0.5),
            Math.round(midY - dh * 0.5),
            dw,
            dh,
          );
        }
      }
    }

    // Grands chevrons d'alerte latéraux (◄ / ►) si des ennemis se trouvent dans le dos du joueur
    const tierColor = (tier) => {
      if (tier === 5) return pulse > 0.4 ? PALETTE.flashYellow : PALETTE.vitalCarmine;
      if (tier === 4) return PALETTE.cyanBeacon;
      if (tier === 3) return PALETTE.radioactiveLime;
      if (tier === 2) return PALETTE.mutagenPink;
      return PALETTE.vitalCarmine;
    };

    if (rearLeftTier > 0) {
      ctx.fillStyle = tierColor(rearLeftTier);
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(2 + c, midY - c, 2, c * 2 + 1);
      }
    }
    if (rearRightTier > 0) {
      ctx.fillStyle = tierColor(rearRightTier);
      for (let c = 0; c < 4; c++) {
        ctx.fillRect(W - 4 - c, midY - c, 2, c * 2 + 1);
      }
    }
  }

  _buildBottomBarDom() {
    // Panneau gauche : Santé, Armure, Endurance (références DOM mises en cache pour 60 FPS stables)
    this._hpTagEl = h('span', { class: 'stat-tag' }, this.i18n?.t('hud.health') ?? 'VIE');
    this._hpBarEl = h('div', { class: 'stat-bar-inner', id: 'hud-health-bar', style: 'width:100%' });
    this._hpValEl = h('span', { class: 'stat-val', id: 'hud-health-val' }, '100');

    this._armTagEl = h('span', { class: 'stat-tag' }, this.i18n?.t('hud.armor') ?? 'ARM');
    this._armBarEl = h('div', { class: 'stat-bar-inner', id: 'hud-armor-bar', style: 'width:0%' });
    this._armValEl = h('span', { class: 'stat-val', id: 'hud-armor-val' }, '0');

    this._staTagEl = h('span', { class: 'stat-tag' }, this.i18n?.t('hud.stamina') ?? 'END');
    this._staBarEl = h('div', { class: 'stat-bar-inner', id: 'hud-stamina-bar', style: 'width:100%' });
    this._staValEl = h('span', { class: 'stat-val', id: 'hud-stamina-val' }, '100');

    const statsBox = h('div', { class: 'hud-panel', id: 'hud-player-stats' },
      h('div', { class: 'stat-line', id: 'hud-health-line' },
        this._hpTagEl,
        h('div', { class: 'stat-bar-outer' }, this._hpBarEl),
        this._hpValEl),
      h('div', { class: 'stat-line', id: 'hud-armor-line' },
        this._armTagEl,
        h('div', { class: 'stat-bar-outer' }, this._armBarEl),
        this._armValEl),
      h('div', { class: 'stat-line', id: 'hud-stamina-line' },
        this._staTagEl,
        h('div', { class: 'stat-bar-outer' }, this._staBarEl),
        this._staValEl),
    );

    // Panneau central : Emplacement Arme
    this._weaponCanvas = h('canvas', { id: 'hud-weapon-canvas', width: 56, height: 36 });
    this._weaponNameEl = h('span', { id: 'hud-weapon-name' }, '');
    const weaponSlot = h('div', { class: 'hud-panel', id: 'hud-weapon-slot' },
      h('div', { id: 'hud-weapon-icon-box' }, this._weaponCanvas),
      this._weaponNameEl,
    );

    // Panneau droit : Munitions
    this._ammoLabelEl = h('span', { id: 'hud-ammo-label' }, this.i18n?.t('hud.ammo') ?? 'MUNITIONS');
    this._ammoMagEl = h('span', { id: 'hud-ammo-mag' }, '12');
    this._ammoSepEl = h('span', { id: 'hud-ammo-separator' }, '/');
    this._ammoResEl = h('span', { id: 'hud-ammo-res' }, '48');
    this._ammoInfEl = h('span', { id: 'hud-ammo-infinite' }, this.i18n?.t('hud.infinite') ?? '∞');

    const ammoBox = h('div', { class: 'hud-panel', id: 'hud-ammo-box' },
      this._ammoLabelEl,
      h('div', { id: 'hud-ammo-display' },
        this._ammoMagEl,
        this._ammoSepEl,
        this._ammoResEl,
        this._ammoInfEl,
      ),
    );

    this._boostCardEls = new Map();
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
      if (this._reloadFillEl) this._reloadFillEl.style.width = `${pct}%`;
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

  _updateBottomBar() {
    const { player, weapons } = this;
    if (!player || !weapons) return;

    // Santé
    const hp = Math.max(0, Math.ceil(player.health));
    const hpPct = Math.max(0, Math.min(100, (player.health / player.maxHealth) * 100));
    if (this._hpValEl) this._hpValEl.textContent = String(hp);
    if (this._hpBarEl) this._hpBarEl.style.width = `${hpPct}%`;

    // Armure
    const arm = Math.max(0, Math.ceil(player.armor));
    const armPct = Math.max(0, Math.min(100, (player.armor / player.maxArmor) * 100));
    if (this._armValEl) this._armValEl.textContent = String(arm);
    if (this._armBarEl) this._armBarEl.style.width = `${armPct}%`;

    // Endurance
    const sta = Math.max(0, Math.ceil(player.stamina));
    const staPct = Math.max(0, Math.min(100, (player.stamina / player.cfg.maxStamina) * 100));
    if (this._staValEl) this._staValEl.textContent = String(sta);
    if (this._staBarEl) this._staBarEl.style.width = `${staPct}%`;

    // Munitions
    const isInfinite = weapons.inventory.isInfinite(weapons.currentId);
    const mag = String(weapons.inventory.magazine(weapons.currentId));
    if (this._ammoMagEl) this._ammoMagEl.textContent = mag;

    if (isInfinite) {
      if (this._ammoResEl) this._ammoResEl.style.display = 'none';
      if (this._ammoSepEl) this._ammoSepEl.style.display = 'inline';
      if (this._ammoInfEl) this._ammoInfEl.style.display = 'inline-block';
    } else {
      if (this._ammoResEl) {
        this._ammoResEl.style.display = 'inline';
        this._ammoResEl.textContent = String(weapons.inventory.reserve(weapons.weapon.ammoType));
      }
      if (this._ammoSepEl) this._ammoSepEl.style.display = 'inline';
      if (this._ammoInfEl) this._ammoInfEl.style.display = 'none';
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

    const showFps = this.game?.settings?.showFps ?? true;
    if (this._fpsBoxEl) {
      this._fpsBoxEl.style.display = showFps ? 'flex' : 'none';
    }
    if (showFps && this._fpsValEl) {
      this._fpsValEl.textContent = `${this._currentFps} FPS`;
      if (this._currentFps >= 55) {
        this._fpsValEl.style.color = '#69f0ae';
      } else if (this._currentFps >= 30) {
        this._fpsValEl.style.color = '#ffd54f';
      } else {
        this._fpsValEl.style.color = '#ff5252';
      }
    }

    // Score
    if (this._scoreValEl) this._scoreValEl.textContent = String(this.waveManager.score);

    // Vague & Intermission
    if (this._waveValEl) {
      if (this.waveManager.wave === 0) {
        this._waveValEl.textContent = this.i18n ? this.i18n.t('waves.preparation') : 'PRÉPARATION';
      } else {
        this._waveValEl.textContent = this.i18n
          ? this.i18n.t('waves.wave', { wave: this.waveManager.wave })
          : `VAGUE ${this.waveManager.wave}`;
      }
    }

    if (this._interValEl) {
      if (this.waveManager.state === 'INTERMISSION' && this.waveManager.intermissionTimer > 0) {
        const sec = Math.ceil(this.waveManager.intermissionTimer);
        const next = this.waveManager.wave + 1;
        this._interValEl.textContent = this.i18n
          ? this.i18n.t('waves.intermission', { wave: next, sec })
          : `Prochaine vague (${next}) dans ${sec}s`;
        this._interValEl.style.color = '#ffd54f';
      } else if (this.waveManager.state === 'ACTIVE') {
        const count = this.waveManager.remainingEnemies;
        this._interValEl.textContent = this.i18n
          ? this.i18n.t(count <= 1 ? 'waves.remainingMob' : 'waves.remainingMobs', { count })
          : (count <= 1 ? `Mob restant : ${count}` : `Mobs restants : ${count}`);
        this._interValEl.style.color = count <= 3 ? '#ff5252' : '#ff9a55';
      } else {
        this._interValEl.textContent = '';
      }
    }

    // Mise à jour de la boussole tactique des ennemis sous la bulle de vague
    this._updateCompass();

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

    // Nettoie les cartes des boosts expirés (zéro réallocation DOM/Canvas par frame)
    for (const [id, entry] of this._boostCardEls.entries()) {
      if (!this.boosts.active.has(id)) {
        entry.root.remove();
        this._boostCardEls.delete(id);
      }
    }

    for (const [id, data] of this.boosts.active.entries()) {
      const pct = Math.max(0, Math.min(100, (data.remaining / data.duration) * 100));
      const col = data.config.color || '#fff';
      const sec = Math.ceil(data.remaining);
      const label = (this.i18n ? this.i18n.t(`boosts.${id}`) : id).toUpperCase();

      let entry = this._boostCardEls.get(id);
      if (!entry) {
        const iconCanvas = h('canvas', { width: 20, height: 20, style: 'image-rendering: pixelated;' });
        renderBoostHudIcon(iconCanvas, id, 20);
        const nameEl = h('span', {}, label);
        const secEl = h('span', { style: `color:${col}` }, `${sec}s`);
        const fillEl = h('div', { style: `width:${pct}%; height:100%; background:${col};` });
        const root = h('div', { class: 'boost-hud-card', style: `border-color: ${col};` },
          h('div', { style: 'width:20px; height:20px; display:flex; align-items:center; justify-content:center;' }, iconCanvas),
          h('div', { style: 'display:flex; flex-direction:column; gap:2px; width:110px;' },
            h('div', { style: 'display:flex; justify-content:space-between; font-size:11px; font-weight:bold; color:#fff;' }, nameEl, secEl),
            h('div', { style: 'width:100%; height:4px; background:#221111; overflow:hidden;' }, fillEl),
          ),
        );
        entry = { root, nameEl, secEl, fillEl };
        this._boostCardEls.set(id, entry);
        this._boostsListEl.append(root);
      } else {
        entry.nameEl.textContent = label;
        entry.secEl.textContent = `${sec}s`;
        entry.fillEl.style.width = `${pct}%`;
      }
    }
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
    renderWeaponHudIcon(this._weaponCanvas, this.weapons.currentId);
    if (this._weaponNameEl) {
      const translated = this.i18n ? this.i18n.t(`weapons.${this.weapons.currentId}`) : this.weapons.currentId.toUpperCase();
      this._weaponNameEl.textContent = translated.toUpperCase();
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
    if (this.i18n) {
      if (this._scoreLabelEl) this._scoreLabelEl.textContent = `${this.i18n.t('hud.score')} :`;
      if (this._hpTagEl) this._hpTagEl.textContent = this.i18n.t('hud.health');
      if (this._armTagEl) this._armTagEl.textContent = this.i18n.t('hud.armor');
      if (this._staTagEl) this._staTagEl.textContent = this.i18n.t('hud.stamina');
      if (this._ammoLabelEl) this._ammoLabelEl.textContent = this.i18n.t('hud.ammo');
      if (this._ammoInfEl) this._ammoInfEl.textContent = this.i18n.t('hud.infinite');
      if (this._reloadTextEl) this._reloadTextEl.textContent = this.i18n.t('hud.reloading');
      if (this._compassCanvas) this._compassCanvas.setAttribute('aria-label', this.i18n.t('hud.compass.label'));
    }
    this._updateWeaponDisplay();
  }

  _quitApp() {
    if (window.electronAPI?.quit) {
      window.electronAPI.quit();
      return;
    }
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    window.close();
    // Sur navigateur web standard, window.close() est ignoré sur un onglet ouvert manuellement
    setTimeout(() => {
      if (!window.closed && this.screen === 'menu') {
        const existing = this.container.querySelector('.quit-web-hint');
        if (!existing) {
          const hint = h('p', { class: 'hint quit-web-hint', style: 'color: var(--color-accent-hot); margin-top: 0.8rem;' },
            this.i18n ? this.i18n.t('menu.quitWebHint') : 'Vous pouvez fermer cet onglet pour quitter.');
          this.container.querySelector('.panel')?.append(hint);
        }
      }
    }, 120);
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
    const prevScreen = this.screen;
    this.screen = name;
    this.container.classList.toggle('menus-preview3d', name === 'preview3d');
    if (this.game?.state === GameState.MENU && this.audio) {
      if (name === 'preview3d') {
        this.audio._unlock?.();
        this.audio.startAmbient();
      } else if (prevScreen === 'preview3d') {
        this.audio.pauseAmbient(0.25);
      }
    }
    this.container.replaceChildren();
    if (!name) return;

    const builders = {
      menu: () => this._menuScreen(),
      mapselect: () => this._mapSelectScreen(),
      preview3d: () => this._preview3dScreen(),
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
        this._button('menu.play', () => {
          if (this.maps.length > 0) this.show('mapselect');
          else game.startGame();
        }, 'btn-play'),
        this._button('menu.settings', () => this._openSettings('menu')),
        this._button('menu.quit', () => this._quitApp(), 'btn-quit')),
      game.save.bestScore > 0 && h('div', { class: 'best-score-row' },
        h('p', { class: 'score-line' }, i18n.t('menu.bestScore', { score: game.save.bestScore })),
        h('button', {
          class: 'btn-reset-score',
          type: 'button',
          onclick: () => this._confirmResetBestScore(),
        }, i18n.t('menu.resetBestScore'))),
      this._buildInputDisclaimer(),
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
    const activeEntry = this._getSelectedMapEntry();
    const mapId = game.lastResult?.mapId ?? activeEntry?.id ?? 'arena1';
    const mapEntry = this.maps.find((m) => m.id === mapId) ?? activeEntry;
    const mapName = mapEntry ? this._getMapDisplayName(mapEntry) : mapId;
    const fallbackBest = game.save.getBestScore(mapId);
    const r = game.lastResult ?? { score: 0, bestScore: fallbackBest, mapId, isNewBest: false, tainted: false };
    return h('section', { class: 'screen panel panel-danger', 'aria-labelledby': 'screen-title' },
      h('h1', { class: 'title', id: 'screen-title' }, i18n.t('gameover.title')),
      h('p', { class: 'score-line score-big' }, i18n.t('gameover.score', { score: r.score })),
      h('p', { class: 'score-line' }, i18n.t('gameover.arenaBestScore', { map: mapName, score: r.bestScore })),
      r.isNewBest && h('p', { class: 'badge' }, i18n.t('gameover.newBest')),
      r.tainted && h('p', { class: 'hint' }, i18n.t('gameover.debugNotice')),
      h('div', { class: 'buttons' },
        this._button('gameover.retry', () => game.startGame(), 'btn-retry'),
        this.maps.length > 1 && this._button('gameover.changeMap', () => {
          game.quitToMenu();
          this.show('mapselect');
        }, 'btn-change-map'),
        this._button('gameover.menu', () => game.quitToMenu())));
  }

  // ───────────────────────────── Sélection & Prévisualisation de Carte ─────────────────────────────

  _getSelectedMapEntry() {
    const selectedId = this._getSelectedMapIdFn?.() ?? this.maps[0]?.id;
    return this.maps.find((m) => m.id === selectedId) ?? this.maps[0] ?? null;
  }

  _resolveMapText(value) {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'object') {
      const lang = this.i18n?.language ?? 'fr';
      const fallback = this.i18n?.fallback ?? 'fr';
      return value[lang] ?? value[fallback] ?? Object.values(value)[0] ?? '';
    }
    return '';
  }

  _getMapDisplayName(entry) {
    if (!entry) return '';
    return this._resolveMapText(entry.data?.name) || entry.name || entry.id;
  }

  _getMapShapeLabel(entry) {
    if (!entry) return '';
    const resolved = this._resolveMapText(entry.data?.shape);
    if (resolved) return resolved;
    return this.i18n ? this.i18n.t('mapSelect.customShape') : '';
  }

  _getMapDescription(entry) {
    if (!entry) return '';
    const resolved = this._resolveMapText(entry.data?.description);
    if (resolved) return resolved;
    return this.i18n ? this.i18n.t('mapSelect.customDesc', { file: entry.file }) : '';
  }

  _chooseMap(mapId, targetScreen = 'mapselect') {
    this._selectMapFn?.(mapId);
    this.show(targetScreen);
  }

  _cycleMap(delta, targetScreen) {
    if (this.maps.length < 2) return;
    const current = this._getSelectedMapEntry();
    const idx = Math.max(0, this.maps.findIndex((m) => m.id === current?.id));
    const next = this.maps[(idx + delta + this.maps.length) % this.maps.length];
    if (next) this._chooseMap(next.id, targetScreen);
  }

  /**
   * Dessine un plan tactique 2D pixel-art fidèle de la carte sur un `<canvas>`.
   */
  _renderMapBlueprint(canvas, mapData, { maxWidth = 380, maxHeight = 235, minimal = false } = {}) {
    if (!canvas || !mapData?.grid?.length) return;
    const rows = mapData.grid.length;
    const cols = mapData.grid[0].length;
    const pad = minimal ? 2 : 8;

    const rawScale = Math.min((maxWidth - pad * 2) / cols, (maxHeight - pad * 2) / rows);
    const cellPx = minimal
      ? Math.max(1, rawScale)
      : Math.max(3, Math.floor(rawScale));

    const drawW = Math.round(cols * cellPx);
    const drawH = Math.round(rows * cellPx);
    canvas.width = drawW + pad * 2;
    canvas.height = drawH + pad * 2;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    // Fond sombre du plan
    ctx.fillStyle = '#0c0908';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Table des hauteurs d'obstacles déclarés
    const obsMap = new Map();
    for (const o of mapData.obstacles || []) {
      obsMap.set(o.char, o);
    }

    // Couleur de mur sur le plan selon la surface configurée dans le JSON
    const wallSurface = mapData.surfaces?.wall || 'wall';
    const wallColors = {
      wall: ['#3b2b23', '#563f34'],
      bunker_wall: ['#233749', '#3e6282'],
      lab_wall: ['#34494a', '#5a7f7d'],
      foundry_wall: ['#451f15', '#7a3520'],
    };
    const [wallBaseCol, wallHiCol] = wallColors[wallSurface] || wallColors.wall;

    // Pré-calcul léger des halos lumineux sur le sol (en mode détaillé)
    const lights = !minimal && Array.isArray(mapData.lights) ? mapData.lights : [];

    for (let r = 0; r < rows; r++) {
      const line = mapData.grid[r];
      for (let c = 0; c < cols; c++) {
        const ch = line[c];
        const x = Math.round(pad + c * cellPx);
        const y = Math.round(pad + r * cellPx);
        const w = Math.max(1, Math.round(pad + (c + 1) * cellPx) - x);
        const hPx = Math.max(1, Math.round(pad + (r + 1) * cellPx) - y);

        if (ch === '#') {
          ctx.fillStyle = wallBaseCol;
          ctx.fillRect(x, y, w, hPx);
          if (!minimal && cellPx >= 4) {
            ctx.fillStyle = wallHiCol;
            ctx.fillRect(x, y, w, 1);
          }
          continue;
        }

        // Sol praticable + halo subtil des lampes proches
        let floorR = 23, floorG = 19, floorB = 16;
        if (lights.length > 0) {
          let glow = 0;
          for (const l of lights) {
            const d = Math.hypot((c + 0.5) - l.x, (r + 0.5) - l.z);
            const radCells = (l.distance || 20) / (mapData.cellSize || 2) * 0.55;
            if (d < radCells) {
              glow += (1 - d / radCells) * 0.35;
            }
          }
          glow = Math.min(0.45, glow);
          floorR = Math.round(floorR + 48 * glow);
          floorG = Math.round(floorG + 32 * glow);
          floorB = Math.round(floorB + 22 * glow);
        }
        ctx.fillStyle = `rgb(${floorR},${floorG},${floorB})`;
        ctx.fillRect(x, y, w, hPx);

        if (!minimal && cellPx >= 5) {
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          ctx.fillRect(x, y, w, 1);
          ctx.fillRect(x, y, 1, hPx);
        }

        if (obsMap.has(ch)) {
          const obs = obsMap.get(ch);
          if (obs.height <= 0.8) {
            ctx.fillStyle = '#c68642'; // Caisse basse (0.6m)
          } else if (obs.height <= 1.3) {
            ctx.fillStyle = '#f0a830'; // Caisse haute franchissable (1.1m)
          } else {
            ctx.fillStyle = '#7e8c99'; // Pilier béton haut (2.5m+)
          }
          const inset = !minimal && cellPx >= 6 ? 1 : 0;
          ctx.fillRect(x + inset, y + inset, Math.max(1, w - inset * 2), Math.max(1, hPx - inset * 2));
        } else if (ch === 'M') {
          ctx.fillStyle = '#ff4433';
          const mInset = !minimal && cellPx >= 6 ? 1 : 0;
          ctx.fillRect(x + mInset, y + mInset, Math.max(2, w - mInset * 2), Math.max(2, hPx - mInset * 2));
        } else if (ch === 'P') {
          ctx.fillStyle = '#00e676';
          ctx.fillRect(x, y, Math.max(2, w), Math.max(2, hPx));
          if (!minimal && cellPx >= 5) {
            ctx.strokeStyle = '#b9f6ca';
            ctx.lineWidth = 1;
            ctx.strokeRect(x - 0.5, y - 0.5, w + 1, hPx + 1);
          }
        }
      }
    }
  }

  _mapSelectScreen() {
    const { i18n, game } = this;
    const selected = this._getSelectedMapEntry();
    if (!selected) {
      return h('section', { class: 'screen panel' },
        this._button('mapSelect.back', () => this.show('menu')));
    }

    const mapCards = this.maps.map((entry) => {
      const isSelected = entry.id === selected.id;
      const thumbCanvas = h('canvas', { class: 'map-thumb-canvas', 'aria-hidden': 'true' });
      this._renderMapBlueprint(thumbCanvas, entry.data, { maxWidth: 84, maxHeight: 54, minimal: true });

      const shapeText = this._getMapShapeLabel(entry);
      const widthM = Math.round(entry.cols * entry.cellSize);
      const depthM = Math.round(entry.rows * entry.cellSize);
      const cardBest = game.save.getBestScore(entry.id);

      return h('button', {
        type: 'button',
        class: `map-card-btn ${isSelected ? 'active' : ''}`,
        onclick: () => {
          if (!isSelected) this._chooseMap(entry.id, 'mapselect');
        },
        ondblclick: () => {
          this._selectMapFn?.(entry.id);
          game.startGame();
        },
      },
        h('div', { class: 'map-card-thumb' }, thumbCanvas),
        h('div', { class: 'map-card-info' },
          h('div', { class: 'map-card-title-row' },
            h('span', { class: 'map-card-name' }, this._getMapDisplayName(entry)),
            shapeText && h('span', { class: 'map-card-shape' }, shapeText),
          ),
          h('span', { class: 'map-card-meta' },
            i18n.t('mapSelect.cardDimensions', {
              rows: entry.rows,
              cols: entry.cols,
              widthM,
              depthM,
            })),
          h('span', { class: `map-card-best ${cardBest > 0 ? 'has-score' : ''}` },
            cardBest > 0
              ? i18n.t('mapSelect.cardBest', { score: cardBest })
              : i18n.t('mapSelect.noBest')),
        ),
      );
    });

    const blueprintCanvas = h('canvas', {
      class: 'map-blueprint-canvas',
      role: 'img',
      'aria-label': this._getMapDisplayName(selected),
    });
    this._renderMapBlueprint(blueprintCanvas, selected.data, { maxWidth: 410, maxHeight: 235 });

    const legendDot = (color, labelKey) => h('span', { class: 'map-legend-item' },
      h('span', { class: 'map-legend-swatch', style: `background:${color};` }),
      h('span', {}, i18n.t(labelKey)),
    );

    const selWidthM = Math.round(selected.cols * selected.cellSize);
    const selDepthM = Math.round(selected.rows * selected.cellSize);

    return h('section', { class: 'screen panel panel-mapselect', 'aria-labelledby': 'screen-title' },
      h('div', { class: 'mapselect-header' },
        h('h1', { class: 'title', id: 'screen-title' }, i18n.t('mapSelect.title')),
        h('p', { class: 'subtitle mapselect-subtitle' }, i18n.t('mapSelect.subtitle')),
      ),

      h('div', { class: 'mapselect-layout' },
        h('div', { class: 'mapselect-list', role: 'listbox', 'aria-label': i18n.t('mapSelect.title') },
          ...mapCards,
        ),

        h('div', { class: 'mapselect-preview-pane' },
          h('div', { class: 'map-preview-topbar' },
            h('div', { class: 'map-preview-titles' },
              h('h2', { class: 'map-preview-name' }, this._getMapDisplayName(selected)),
              this._getMapShapeLabel(selected) && h('span', { class: 'map-card-shape' }, this._getMapShapeLabel(selected)),
            ),
            h('div', { class: 'map-preview-tools' },
              h('button', {
                type: 'button',
                class: 'btn-preview-tool',
                onclick: () => this._openBlueprintModal(selected),
              }, i18n.t('mapSelect.zoom2d')),
              h('button', {
                type: 'button',
                class: 'btn-preview-tool btn-preview-3d',
                onclick: () => this.show('preview3d'),
              }, i18n.t('mapSelect.preview3d')),
            ),
          ),

          h('div', {
            class: 'map-blueprint-wrap',
            onclick: () => this._openBlueprintModal(selected),
            title: i18n.t('mapSelect.zoom2d'),
          }, blueprintCanvas),

          h('div', { class: 'map-legend' },
            legendDot('#3b2b23', 'mapSelect.legend.wall'),
            legendDot('#c68642', 'mapSelect.legend.lowCrate'),
            legendDot('#f0a830', 'mapSelect.legend.highCrate'),
            legendDot('#7e8c99', 'mapSelect.legend.pillar'),
            legendDot('#00e676', 'mapSelect.legend.player'),
            legendDot('#ff4433', 'mapSelect.legend.spawns'),
          ),

          h('p', { class: 'map-preview-desc' }, this._getMapDescription(selected)),

          h('div', { class: 'map-stats-row map-stats-row-5' },
            h('div', { class: 'map-stat-chip map-stat-chip-best' },
              h('span', { class: 'map-stat-label' }, i18n.t('mapSelect.stats.best')),
              h('div', { class: 'map-stat-best-line' },
                h('strong', { class: 'map-stat-val map-stat-val-gold' },
                  String(game.save.getBestScore(selected.id))),
                game.save.getBestScore(selected.id) > 0 && h('button', {
                  type: 'button',
                  class: 'btn-reset-arena-score',
                  title: i18n.t('menu.resetBestScore'),
                  'aria-label': i18n.t('menu.resetBestScore'),
                  onclick: () => this._confirmResetBestScore(selected),
                }, '↺'),
              ),
            ),
            h('div', { class: 'map-stat-chip' },
              h('span', { class: 'map-stat-label' }, i18n.t('mapSelect.stats.grid')),
              h('strong', { class: 'map-stat-val' }, `${selected.rows} × ${selected.cols}`),
            ),
            h('div', { class: 'map-stat-chip' },
              h('span', { class: 'map-stat-label' }, i18n.t('mapSelect.stats.size')),
              h('strong', { class: 'map-stat-val' },
                `${selDepthM}×${selWidthM}×${Number((selected.ceilingHeight ?? 4).toFixed(1))}m`),
            ),
            h('div', { class: 'map-stat-chip' },
              h('span', { class: 'map-stat-label' }, i18n.t('mapSelect.stats.spawns')),
              h('strong', { class: 'map-stat-val' }, String(selected.spawnCount)),
            ),
            h('div', { class: 'map-stat-chip' },
              h('span', { class: 'map-stat-label' }, i18n.t('mapSelect.stats.obstacles')),
              h('strong', { class: 'map-stat-val' }, String(selected.obstacleCount)),
            ),
          ),
        ),
      ),

      h('div', { class: 'mapselect-actions' },
        h('button', {
          type: 'button',
          class: 'btn btn-secondary',
          onclick: () => this.show('menu'),
        }, i18n.t('mapSelect.back')),
        h('button', {
          type: 'button',
          class: 'btn btn-secondary',
          onclick: () => this.show('preview3d'),
        }, i18n.t('mapSelect.preview3dFull')),
        h('button', {
          type: 'button',
          class: 'btn btn-primary-launch',
          id: 'btn-launch-map',
          onclick: () => game.startGame(),
        }, i18n.t('mapSelect.launch')),
      ),
    );
  }

  _preview3dScreen() {
    const { i18n, game } = this;
    const selected = this._getSelectedMapEntry();
    const shape = this._getMapShapeLabel(selected);

    return h('section', { class: 'preview3d-overlay', 'aria-label': i18n.t('mapSelect.preview3dFull') },
      h('div', { class: 'preview3d-topbar' },
        h('div', { class: 'preview3d-title-block' },
          h('span', { class: 'preview3d-badge' }, i18n.t('mapSelect.preview3dBadge')),
          h('h2', { class: 'preview3d-name' }, this._getMapDisplayName(selected)),
          shape && h('span', { class: 'map-card-shape' }, shape),
          selected && h('span', { class: 'preview3d-dims' }, `${selected.rows}×${selected.cols}`),
        ),
        h('p', { class: 'preview3d-hint' }, i18n.t('mapSelect.dragHint')),
      ),

      h('div', { class: 'preview3d-bottombar' },
        this.maps.length > 1 && h('div', { class: 'preview3d-cycle-group' },
          h('button', {
            type: 'button',
            class: 'btn btn-secondary btn-compact',
            onclick: () => this._cycleMap(-1, 'preview3d'),
          }, i18n.t('mapSelect.prevMap')),
          h('button', {
            type: 'button',
            class: 'btn btn-secondary btn-compact',
            onclick: () => this._cycleMap(1, 'preview3d'),
          }, i18n.t('mapSelect.nextMap')),
        ),
        h('div', { class: 'preview3d-action-group' },
          h('button', {
            type: 'button',
            class: 'btn btn-secondary btn-compact',
            onclick: () => this.show('mapselect'),
          }, i18n.t('mapSelect.backToSelect')),
          h('button', {
            type: 'button',
            class: 'btn btn-primary-launch btn-compact',
            onclick: () => game.startGame(),
          }, i18n.t('mapSelect.launch')),
        ),
      ),
    );
  }

  _openBlueprintModal(entry) {
    if (!entry) return;
    const { i18n } = this;
    const modalOverlay = h('div', { class: 'modal-overlay' });

    const closeModal = () => {
      window.removeEventListener('keydown', onKeyDown);
      modalOverlay.remove();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });

    const zoomCanvas = h('canvas', { class: 'map-blueprint-canvas map-blueprint-zoom' });
    this._renderMapBlueprint(zoomCanvas, entry.data, { maxWidth: 680, maxHeight: 480 });

    const legendDot = (color, labelKey) => h('span', { class: 'map-legend-item' },
      h('span', { class: 'map-legend-swatch', style: `background:${color};` }),
      h('span', {}, i18n.t(labelKey)),
    );

    const modalBox = h('div', {
      class: 'modal-box modal-box-blueprint',
      role: 'dialog',
      'aria-modal': 'true',
    },
      h('div', { class: 'sources-modal-header' },
        h('h2', { class: 'modal-title' }, `${this._getMapDisplayName(entry)} (${entry.rows}×${entry.cols})`),
        h('p', { class: 'modal-subtitle' }, this._getMapDescription(entry)),
      ),
      h('div', { class: 'map-blueprint-modal-wrap' }, zoomCanvas),
      h('div', { class: 'map-legend' },
        legendDot('#3b2b23', 'mapSelect.legend.wall'),
        legendDot('#c68642', 'mapSelect.legend.lowCrate'),
        legendDot('#f0a830', 'mapSelect.legend.highCrate'),
        legendDot('#7e8c99', 'mapSelect.legend.pillar'),
        legendDot('#00e676', 'mapSelect.legend.player'),
        legendDot('#ff4433', 'mapSelect.legend.spawns'),
      ),
      h('div', { class: 'modal-actions' },
        h('button', {
          type: 'button',
          class: 'btn btn-sources-close',
          onclick: closeModal,
        }, i18n.t('sources.close')),
      ),
    );

    modalOverlay.append(modalBox);
    this.container.append(modalOverlay);
    modalBox.querySelector('.btn-sources-close')?.focus();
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

    const isFullscreen = window.electronAPI ? !!s.fullscreen : (!!document.fullscreenElement || !!s.fullscreen);
    const fsBtn = h('button', {
      type: 'button',
      class: `toggle-btn ${isFullscreen ? 'active' : ''}`,
      onclick: async () => {
        if (window.electronAPI?.toggleFullscreen) {
          const next = await window.electronAPI.toggleFullscreen();
          game.updateSettings({ fullscreen: next });
          this.show('settings');
          return;
        }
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
      this._buildInputDisclaimer(true),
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

  _confirmResetBestScore(arenaEntry = null) {
    const { i18n, game } = this;
    const modalOverlay = h('div', { class: 'modal-overlay' });
    const bodyText = arenaEntry
      ? i18n.t('dialog.resetArenaScoreText', { map: this._getMapDisplayName(arenaEntry) })
      : i18n.t('dialog.resetScoreText');

    const modalBox = h('div', { class: 'modal-box', role: 'dialog', 'aria-modal': 'true' },
      h('h2', { class: 'modal-title' }, i18n.t('dialog.resetScoreTitle')),
      h('p', { class: 'modal-text' }, bodyText),
      h('div', { class: 'modal-actions' },
        h('button', {
          class: 'btn-danger-confirm',
          type: 'button',
          onclick: () => {
            game.save.resetBestScore(arenaEntry?.id ?? null);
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


