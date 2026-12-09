import { Emitter, GameState } from '../core/Game.js';

/**
 * Gestionnaire des vagues de monstres, du déblocage progressif des armes et du score.
 *
 * Fonctionnalités :
 * - Vagues infinies avec scaling progressif (PV, vitesse, dégâts)
 * - File d'attente de spawn respectant `maxActiveEnemies` (jusqu'à 50 simultanés)
 * - Pause / intermission paramétrable entre chaque vague
 * - Boss garanti toutes les 10 vagues (`everyNWaves`)
 * - Apparition des cracheurs (dès vague 3) et des élites (dès vague 5 avec part croissante)
 * - Déblocage d'une arme toutes les 10 vagues dans l'ordre défini (`unlockOrder`)
 * - Décompte et calcul des points de score :
 *   - +10 par mob éliminé (normal ou cracheur)
 *   - +50 par monstre élite ou boss
 *   - +25 supplémentaires en cas de tir à la tête (headshot)
 *   - +100 à chaque vague terminée
 */
export class WaveManager extends Emitter {
  /**
   * @param {object} options
   * @param {import('../core/Game.js').Game} options.game
   * @param {import('../world/Map.js').GameMap} options.map
   * @param {import('../combat/Enemies.js').Enemies} options.enemies
   * @param {import('../combat/Weapons.js').Weapons} options.weapons
   * @param {import('../player/Player.js').Player} options.player
   * @param {import('../core/I18n.js').I18n} [options.i18n]
   * @param {object} options.config Contenu validé de `config/waves.json`
   */
  constructor({ game, map, enemies, weapons, player, i18n, config }) {
    super();
    this.game = game;
    this.map = map;
    this.enemies = enemies;
    this.weapons = weapons;
    this.player = player;
    this.i18n = i18n;
    this.config = config;

    this.wave = 0;
    this.score = 0;
    this.state = 'IDLE'; // 'IDLE' | 'INTERMISSION' | 'ACTIVE'

    this.intermissionTimer = 0;
    this.spawnTimer = 0;
    this.spawnQueue = [];
    this.currentScale = { health: 1, damage: 1, speed: 1 };

    this._notificationTimer = 0;
    this._notificationText = '';

    this._buildUiOverlay();

    game.on('update', (dt) => this.update(dt));
    game.on('newgame', () => this.reset());
    game.on('mobkilled', (e) => this._onMobKilled(e));
    game.on('debug', ({ action }) => {
      if (action === 'nextWave') this.forceNextWave();
    });
    i18n?.onChange?.(() => this._updateUi());
  }

  /** Change la carte active (points de spawn de monstres). */
  setMap(map) {
    this.map = map;
  }

  /**
   * Réinitialise pour une nouvelle partie.
   */
  reset() {
    this.wave = 0;
    this.score = 0;
    this.game.stats.wave = 0;
    this.game.stats.score = 0;
    this.spawnQueue = [];
    this.currentScale = { health: 1, damage: 1, speed: 1 };

    // Commence par le délai avant la première vague
    this.state = 'INTERMISSION';
    this.intermissionTimer = this.config.firstWaveDelay ?? 3;

    this._updateUi();
  }

  /**
   * Ajoute des points au score et met à jour les stats du jeu.
   * @param {number} points
   * @param {string} reason
   */
  addScore(points, reason = '') {
    if (points <= 0) return;
    this.score += points;
    this.game.stats.score = this.score;
    this.emit('score', { score: this.score, delta: points, reason });
    this._updateUi();
  }

  /**
   * Nombre total d'ennemis restants dans la vague courante (actifs sur le terrain + en file d'attente de spawn).
   * @returns {number}
   */
  get remainingEnemies() {
    const active = this.enemies?.activeMobs?.length ?? 0;
    const queued = this.spawnQueue?.length ?? 0;
    return active + queued;
  }

  /**
   * Nombre d'ennemis vivants actuellement déployés sur la carte.
   * @returns {number}
   */
  get activeEnemies() {
    return this.enemies?.activeMobs?.length ?? 0;
  }

  /**
   * Prépare et lance une nouvelle vague.
   * @param {number} waveNumber
   */
  startWave(waveNumber) {
    this.wave = waveNumber;
    this.game.stats.wave = this.wave;
    this.state = 'ACTIVE';
    this.spawnTimer = 0;

    const cfg = this.config;

    // 1. Calcul du scaling des stats pour cette vague
    const wIdx = Math.max(0, this.wave - 1);
    const healthScale = 1 + wIdx * (cfg.scaling?.healthPerWave ?? 0.08);
    const damageScale = 1 + wIdx * (cfg.scaling?.damagePerWave ?? 0.03);
    const speedScale = Math.min(
      cfg.scaling?.maxSpeedMultiplier ?? 1.5,
      1 + wIdx * (cfg.scaling?.speedPerWave ?? 0.008),
    );
    this.currentScale = { health: healthScale, damage: damageScale, speed: speedScale };

    // 2. Calcul du nombre total d'ennemis
    const baseMobs = cfg.mobs?.base ?? 6;
    const perWave = cfg.mobs?.perWave ?? 2;
    const maxMobs = cfg.mobs?.max ?? 150;
    const totalMobs = Math.min(maxMobs, Math.round(baseMobs + wIdx * perWave));

    // 3. Composition de la meute
    const queue = [];

    // Boss : toutes les N vagues (défaut 10)
    const bossEvery = cfg.boss?.everyNWaves ?? 10;
    const isBossWave = this.wave % bossEvery === 0;
    if (isBossWave) {
      queue.push('boss');
    }

    // Part des monstres élites
    let eliteCount = 0;
    const eliteCfg = cfg.elite;
    if (eliteCfg && this.wave >= eliteCfg.startWave) {
      const share = Math.min(
        eliteCfg.maxShare,
        eliteCfg.baseShare + (this.wave - eliteCfg.startWave) * eliteCfg.sharePerWave,
      );
      eliteCount = Math.max(1, Math.round(totalMobs * share));
    }

    // Part des cracheurs
    let spitterCount = 0;
    const spitterCfg = cfg.spitter;
    if (spitterCfg && this.wave >= spitterCfg.startWave) {
      spitterCount = Math.max(1, Math.round(totalMobs * (spitterCfg.share ?? 0.2)));
    }

    for (let i = 0; i < eliteCount; i++) queue.push('elite');
    for (let i = 0; i < spitterCount; i++) queue.push('spitter');

    // Le reste est tiré depuis le pool de monstres standards (normal, rampant, chauve-souris infectée)
    const remaining = Math.max(0, totalMobs - queue.length);
    this._fillStandardPool(queue, remaining);

    // Mélange aléatoire de la file de spawn (sauf le boss placé en tête ou distribué)
    this._shuffleArray(queue);

    this.spawnQueue = queue;

    // Déblocage d'une nouvelle arme toutes les N vagues (ex. vagues 10, 20, 30) dès l'entrée dans la vague
    const unlockEvery = cfg.unlockEveryNWaves ?? 10;
    const unlockedNow = this.wave > 0 && this.wave % unlockEvery === 0
      ? this._tryUnlockNextWeapon(this.wave)
      : false;

    this.emit('wavestart', {
      wave: this.wave,
      totalMobs: this.spawnQueue.length,
      isBossWave,
    });
    this.game.emit('wave_start', { wave: this.wave, isBossWave });

    if (!unlockedNow) {
      if (isBossWave) {
        const msg = this.i18n ? this.i18n.t('waves.bossApproaching', { wave: this.wave }) : `⚠️ VAGUE ${this.wave} : GOLIATH APPROCHE ! ⚠️`;
        this._notify(msg, 4);
      } else {
        const msg = this.i18n ? this.i18n.t('waves.wave', { wave: this.wave }) : `VAGUE ${this.wave}`;
        this._notify(msg, 2.5);
      }
    }

    this._updateUi();
  }

  /**
   * Répartit les emplacements du pool standard (`normal`, `crawler`, `bat`) selon les poids
   * et vagues d'entrée définis dans `waves.json › standardPool`, avec quotas proportionnels
   * + tirage pondéré sur le reste pour garantir une variété équilibrée dès la vague 1.
   * @param {string[]} queue
   * @param {number} count
   */
  _fillStandardPool(queue, count) {
    if (count <= 0) return;

    const poolCfg = this.config.standardPool || {
      normal: { startWave: 1, weight: 52 },
      crawler: { startWave: 1, weight: 25 },
      bat: { startWave: 1, weight: 23 },
    };

    const eligible = Object.entries(poolCfg)
      .filter(([, entry]) => entry && this.wave >= (entry.startWave ?? 1) && (entry.weight ?? 0) > 0)
      .map(([id, entry]) => ({ id, weight: entry.weight }));

    if (eligible.length === 0) {
      for (let i = 0; i < count; i++) queue.push('normal');
      return;
    }

    const totalWeight = eligible.reduce((acc, e) => acc + e.weight, 0);
    let assigned = 0;
    const remainders = [];

    for (const e of eligible) {
      const exact = (count * e.weight) / totalWeight;
      const base = Math.floor(exact);
      for (let k = 0; k < base; k++) queue.push(e.id);
      assigned += base;
      remainders.push({ id: e.id, frac: exact - base + 0.05 });
    }

    // Distribue les places restantes par tirage aléatoire pondéré sur les restes fractionnaires
    let left = count - assigned;
    while (left > 0) {
      const remSum = remainders.reduce((acc, r) => acc + r.frac, 0);
      let roll = Math.random() * remSum;
      let chosen = remainders[0].id;
      for (const r of remainders) {
        roll -= r.frac;
        if (roll <= 0) {
          chosen = r.id;
          break;
        }
      }
      queue.push(chosen);
      left--;
    }
  }

  /**
   * Outil debug ou déclenchement immédiat de la vague suivante.
   */
  forceNextWave() {
    this.enemies.reset();
    this.spawnQueue = [];
    this.startWave(this.wave + 1);
  }

  update(dt) {
    if (this.game.state !== GameState.PLAYING) return;

    // Décompte de la notification temporaire
    if (this._notificationTimer > 0) {
      this._notificationTimer -= dt;
      if (this._notificationTimer <= 0 && this._bannerEl) {
        this._bannerEl.style.opacity = '0';
      }
    }

    // ──────────────── ÉTAT INTERMISSION ────────────────
    if (this.state === 'INTERMISSION') {
      this.intermissionTimer -= dt;
      this._updateUi();

      if (this.intermissionTimer <= 0) {
        this.startWave(this.wave + 1);
      }
      return;
    }

    // ──────────────── ÉTAT VAGUE ACTIVE ────────────────
    if (this.state === 'ACTIVE') {
      const activeCount = this.enemies.activeMobs.length;
      const maxActive = this.config.maxActiveEnemies ?? 50;

      // Spawner depuis la file d'attente si sous le plafond maxActiveEnemies
      if (this.spawnQueue.length > 0 && activeCount < maxActive) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnTimer = this.config.spawnInterval ?? 0.25;

          const type = this.spawnQueue.shift();
          const spawnPoint = this._selectSpawnPoint(type);
          if (spawnPoint) {
            this.enemies.spawn(type, spawnPoint.x, spawnPoint.z, this.currentScale);
          }
        }
      }

      // Vérification de fin de vague : file d'attente vide ET aucun monstre vivant restant
      if (this.spawnQueue.length === 0 && this.enemies.activeMobs.length === 0) {
        this._onWaveCleared();
      }
    }
  }

  _onWaveCleared() {
    // Score pour avoir terminé la vague
    const wavePoints = this.config.score?.wave ?? 100;
    this.addScore(wavePoints, 'wave');

    const clearedWave = this.wave;
    this.emit('wavecomplete', { wave: clearedWave, score: this.score });
    this.game.emit('wave_complete', { wave: clearedWave, score: this.score });

    // Passage en pause / intermission
    this.state = 'INTERMISSION';
    this.intermissionTimer = this.config.waveDelay ?? 6;
    this._updateUi();
  }

  /**
   * Tente de débloquer la prochaine arme verrouillée selon `unlockOrder`.
   * @returns {boolean} `true` si une arme a été débloquée
   */
  _tryUnlockNextWeapon(wave) {
    const order = this.config.unlockOrder || ['shotgun', 'rifle', 'launcher'];
    const lockedIds = order.filter((id) => !this.weapons.isUnlocked(id));

    if (lockedIds.length > 0) {
      const nextWeaponId = lockedIds[0];
      const weaponCfg = this.weapons.config.weapons[nextWeaponId];
      this.weapons.unlock(nextWeaponId);

      const weaponName = this.i18n ? this.i18n.t(`weapons.${nextWeaponId}`) : nextWeaponId.toUpperCase();
      const notif = this.i18n
        ? this.i18n.t('waves.weaponUnlocked', { weapon: weaponName })
        : `★ NOUVELLE ARME DÉBLOQUÉE : ${weaponName} ! ★`;

      this._notify(notif, 5);
      this.emit('weaponunlocked', { id: nextWeaponId, weaponId: nextWeaponId, wave, weapon: weaponCfg });
      this.game.emit('weapon_unlocked', { id: nextWeaponId, weaponId: nextWeaponId, wave });
      return true;
    }
    return false;
  }

  _onMobKilled({ type, headshot }) {
    const scoreCfg = this.config.score || {};

    let points = scoreCfg.mob ?? 10;
    if (type === 'elite') points = scoreCfg.elite ?? 50;
    else if (type === 'boss') points = scoreCfg.boss ?? 50;

    let bonus = 0;
    if (headshot) {
      bonus = scoreCfg.headshot ?? 25;
    }

    this.addScore(points + bonus, headshot ? `${type}+headshot` : type);
  }

  _selectSpawnPoint(type) {
    const spawns = this.map.mobSpawns;
    if (!spawns || spawns.length === 0) return null;

    const minDist = this.config.minSpawnDistance ?? 8;
    const px = this.player.body.x;
    const pz = this.player.body.z;

    // Préfère les points de spawn situés à une distance minimale du joueur
    const farSpawns = spawns.filter((s) => Math.hypot(s.x - px, s.z - pz) >= minDist);
    const candidateList = farSpawns.length > 0 ? farSpawns : spawns;

    const chosen = candidateList[Math.floor(Math.random() * candidateList.length)];
    // Ajoute une petite variation aléatoire autour du point de spawn (le boss reste parfaitement centré pour préserver son dégagement)
    const isBoss = type === 'boss';
    const ox = isBoss ? 0 : (Math.random() - 0.5) * 0.8;
    const oz = isBoss ? 0 : (Math.random() - 0.5) * 0.8;
    return { x: chosen.x + ox, z: chosen.z + oz };
  }

  _shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  _notify(text, duration = 3) {
    this._notificationText = text;
    this._notificationTimer = duration;
    if (this._bannerEl) {
      this._bannerEl.textContent = text;
      this._bannerEl.style.opacity = '1';
    }
  }

  // ───────────────────────────── HUD Vagues & Score ─────────────────────────────

  _buildUiOverlay() {
    const hud = document.getElementById('hud');
    if (!hud) return;
    if (document.getElementById('hud-top-bar')) {
      this._topBar = document.getElementById('hud-top-bar');
      this._bannerEl = document.getElementById('hud-center-banner');
      return;
    }

    // Encart Score et Vague en haut au centre / droite
    const topBar = document.createElement('div');
    topBar.id = 'hud-top-bar';
    Object.assign(topBar.style, {
      position: 'absolute',
      top: '16px',
      left: '24px',
      right: '24px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      pointerEvents: 'none',
      zIndex: '5',
      userSelect: 'none',
      fontFamily: "var(--font-ui), 'Pixelify Sans', 'Courier New', Courier, monospace",
      fontWeight: 'bold',
    });

    topBar.innerHTML = `
      <div id="hud-score-box" style="background:rgba(12,10,8,0.85); border:2px solid #4a3a2c; padding:8px 16px; box-shadow:0 0 10px rgba(0,0,0,0.8);">
        <span style="color:#d8cdb8; font-size:14px;">SCORE : </span>
        <span id="hud-score-val" style="color:#ffd54f; font-size:18px;">0</span>
      </div>

      <div id="hud-wave-center" style="display:flex; flex-direction:column; align-items:center;">
        <div id="hud-wave-box" style="background:rgba(12,10,8,0.85); border:2px solid #b3402a; padding:8px 24px; box-shadow:0 0 12px rgba(179,64,42,0.4);">
          <span style="color:#e0623f; font-size:18px; letter-spacing:0.1em;" id="hud-wave-val">VAGUE 1</span>
        </div>
        <div id="hud-intermission-val" style="color:#ffb300; font-size:12px; margin-top:4px; text-shadow:0 0 6px rgba(0,0,0,0.9);"></div>
      </div>
    `;

    hud.appendChild(topBar);
    this._topBar = topBar;

    // Grande bannière de notification centrale pour début de vague / déblocage arme
    const banner = document.createElement('div');
    banner.id = 'hud-center-banner';
    Object.assign(banner.style, {
      position: 'absolute',
      left: '50%',
      top: '28%',
      transform: 'translate(-50%, -50%)',
      padding: '12px 32px',
      background: 'rgba(16, 12, 10, 0.92)',
      border: '2px solid #e0623f',
      boxShadow: '0 0 24px rgba(224, 98, 63, 0.6)',
      color: '#fff',
      fontFamily: "var(--font-ui), 'Pixelify Sans', 'Courier New', Courier, monospace",
      fontSize: '22px',
      fontWeight: 'bold',
      letterSpacing: '0.15em',
      textAlign: 'center',
      pointerEvents: 'none',
      opacity: '0',
      transition: 'opacity 0.25s ease-out',
      zIndex: '10',
      textShadow: '0 0 8px rgba(0,0,0,1)',
    });
    hud.appendChild(banner);
    this._bannerEl = banner;
  }

  _updateUi() {
    const scoreVal = document.getElementById('hud-score-val');
    const waveVal = document.getElementById('hud-wave-val');
    const interVal = document.getElementById('hud-intermission-val');

    if (scoreVal) scoreVal.textContent = this.score;

    if (waveVal) {
      if (this.wave === 0) {
        waveVal.textContent = this.i18n ? this.i18n.t('waves.preparation') : 'PRÉPARATION';
      } else {
        waveVal.textContent = this.i18n ? this.i18n.t('waves.wave', { wave: this.wave }) : `VAGUE ${this.wave}`;
      }
    }

    if (interVal) {
      if (this.state === 'INTERMISSION' && this.intermissionTimer > 0) {
        const sec = Math.ceil(this.intermissionTimer);
        const next = this.wave + 1;
        interVal.textContent = this.i18n
          ? this.i18n.t('waves.intermission', { wave: next, sec })
          : `Prochaine vague (${next}) dans ${sec}s`;
        interVal.style.color = '#ffd54f';
      } else if (this.state === 'ACTIVE') {
        const count = this.remainingEnemies;
        interVal.textContent = this.i18n
          ? this.i18n.t(count <= 1 ? 'waves.remainingMob' : 'waves.remainingMobs', { count })
          : (count <= 1 ? `Mob restant : ${count}` : `Mobs restants : ${count}`);
        interVal.style.color = count <= 3 ? '#ff5252' : '#ff9a55';
      } else {
        interVal.textContent = '';
      }
    }
  }
}
