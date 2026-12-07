import * as THREE from 'three';
import { ConfigError, loadConfigs } from './core/ConfigLoader.js';
import { DebugOverlay } from './core/DebugOverlay.js';
import { Game, GameState } from './core/Game.js';
import { I18n, detectBrowserLanguage } from './core/I18n.js';
import { SaveManager } from './core/SaveManager.js';
import { UIManager } from './ui/UIManager.js';
import { GameMap } from './world/Map.js';
import { Physics } from './world/Physics.js';
import { Player } from './player/Player.js';
import { Inventory } from './player/Inventory.js';
import { Weapons } from './combat/Weapons.js';
import { Enemies } from './combat/Enemies.js';
import { Boosts } from './gameplay/Boosts.js';
import { Drops } from './gameplay/Drops.js';
import { WaveManager } from './gameplay/WaveManager.js';
import { FxManager } from './fx/FxManager.js';
import { AudioManager } from './audio/AudioManager.js';

/** Distance (m) autour du joueur dans laquelle les hitboxes d'obstacles sont affichées en debug. */
const DEBUG_BOX_RADIUS = 8;

function bootstrap() {
  const ui = new UIManager(document.getElementById('menus'), document.getElementById('hud'));

  try {
    const { config, maps, i18n: dictionaries } = loadConfigs();

    const save = new SaveManager(config.settings);

    // Détection automatique de la langue du navigateur si aucune préférence n'est encore enregistrée
    if (!save.hasSave) {
      save.settings.language = detectBrowserLanguage(Object.keys(dictionaries), save.settings.language || 'fr');
    }

    const i18n = new I18n(dictionaries, { language: save.settings.language });

    const game = new Game({ canvas: document.getElementById('game-canvas'), save });
    const debug = new DebugOverlay(game, i18n, ui);

    // Catalogue ordonné (selon `order` défini dans chaque JSON de carte) et validation initiale
    const mapIds = Object.keys(maps).sort((a, b) => {
      const oa = maps[a]?.order ?? 100;
      const ob = maps[b]?.order ?? 100;
      if (oa !== ob) return oa - ob;
      return a.localeCompare(b);
    });

    const mapCatalog = mapIds.map((id) => {
      const file = `engine/maps/${id}.json`;
      const data = maps[id];
      const parsed = GameMap.validateData(data, file);
      let obstacleCount = 0;
      let walkableCount = 0;
      for (const row of data.grid) {
        for (const ch of row) {
          if (ch === '.' || ch === 'P' || ch === 'M') walkableCount++;
          else if (ch !== '#') obstacleCount++;
        }
      }
      return {
        id,
        file,
        data,
        name: parsed.name,
        rows: parsed.rows,
        cols: parsed.cols,
        cellSize: parsed.cellSize,
        wallHeight: parsed.wallHeight,
        ceilingHeight: parsed.ceilingHeight,
        spawnCount: parsed.mobSpawns.length,
        obstacleCount,
        walkableCount,
      };
    });

    let currentMapId = mapCatalog[0]?.id ?? 'arena1';
    game.setCurrentMapId(currentMapId);
    let currentMap = new GameMap(maps[currentMapId], `engine/maps/${currentMapId}.json`);
    currentMap.addToScene(game.scene);
    const physics = new Physics(currentMap);
    const player = new Player({ game, map: currentMap, physics, config: config.player });
    const inventory = new Inventory(config.weapons);
    const weapons = new Weapons({ game, player, inventory, map: currentMap, physics, config: config.weapons });
    const enemies = new Enemies({ game, map: currentMap, physics, player, weapons, config: config.enemies });
    const boosts = new Boosts({ game, player, weapons, inventory, config: config.boosts });
    const drops = new Drops({
      game,
      map: currentMap,
      physics,
      player,
      inventory,
      weapons,
      boosts,
      itemsConfig: config.items,
      boostsConfig: config.boosts,
    });
    const waveManager = new WaveManager({
      game,
      map: currentMap,
      enemies,
      weapons,
      player,
      i18n,
      config: config.waves,
    });

    const fx = new FxManager({
      game,
      scene: game.scene,
      camera: game.camera,
      physics,
      ui,
    });

    const audio = new AudioManager({
      game,
      i18n,
      ui,
      camera: game.camera,
    });
    audio.setAmbientConfig(currentMap.ambient);

    // ───────────────────────────── Liaison Événements FX & Audio ─────────────────────────────
    weapons.on('fire', ({ id }) => {
      fx.onWeaponFire(id);
      audio.playWeaponFire(id);
    });
    weapons.on('empty', () => {
      audio.playWeaponEmpty();
    });
    weapons.on('hit', ({ point, headshot }) => {
      audio.playMobHit(point, headshot);
    });
    weapons.on('world_hit', ({ point, dir }) => {
      fx.spawnImpact(point, dir, false, false);
    });
    weapons.on('explosion', ({ center, radius }) => {
      fx.spawnExplosion(center, radius);
      audio.playExplosion(center);
    });
    weapons.on('reload', () => {
      audio.playWeaponReload();
    });

    enemies.on('spitter_fire', ({ position }) => {
      audio.playSpitterSpit(position);
    });
    enemies.on('spitter_trail', ({ position }) => {
      fx.spawnSpitterTrail(position);
    });
    enemies.on('spitter_impact', ({ position }) => {
      fx.spawnSpitterImpact(position);
      audio.playSpitterImpact(position);
    });
    enemies.on('mob_groan', ({ position, type }) => {
      audio.playMobGroan(position, type);
    });

    game.on('mobkilled', ({ type, headshot, x, y, z }) => {
      const pos = new THREE.Vector3(x, y + 0.6, z);
      fx.spawnMobDeath(pos, type, headshot);
      audio.playMobDie(pos, type);
    });

    player.on('damage', () => {
      audio.playPlayerDamage();
    });

    drops.on('pickup', ({ type, id }) => {
      const pos = new THREE.Vector3(player.body.x, player.body.y + 0.4, player.body.z);
      fx.spawnPickupEffect(pos, type, id);
      if (type !== 'boost') {
        audio.playPickup(type, id);
      }
    });

    boosts.on('activated', ({ id }) => {
      audio.playBoostStart(id);
    });
    boosts.on('refreshed', ({ id }) => {
      audio.playBoostStart(id);
    });
    boosts.on('expired', ({ id }) => {
      audio.playBoostEnd(id);
    });

    waveManager.on('weaponunlocked', ({ id, weaponId }) => {
      audio.playWeaponUnlocked(id ?? weaponId);
    });

    game.on('update', (dt) => {
      fx.update(dt);
      audio.updateListener();
    });

    // Changement dynamique d'arène (utilisé par le sélecteur de carte)
    let previewYaw = 0;
    let previewPitch = -0.1;
    let previewDragging = false;
    let previewAutoSpin = true;

    const selectMap = (mapId) => {
      if (!maps[mapId]) return currentMapId;
      if (mapId === currentMapId) return currentMapId;

      currentMap.dispose(game.scene);
      currentMapId = mapId;
      game.setCurrentMapId(currentMapId);
      currentMap = new GameMap(maps[mapId], `engine/maps/${mapId}.json`);
      currentMap.addToScene(game.scene);

      physics.setMap(currentMap);
      player.setMap(currentMap);
      weapons.setMap(currentMap);
      enemies.setMap(currentMap);
      drops.setMap(currentMap);
      waveManager.setMap(currentMap);
      audio.setAmbientConfig(currentMap.ambient);
      fx.reset();

      // Oriente initialement la caméra panoramique vers le centre de l'arène
      const centerWorldX = (currentMap.cols * currentMap.cellSize) * 0.5;
      const centerWorldZ = (currentMap.rows * currentMap.cellSize) * 0.5;
      const dx = centerWorldX - currentMap.playerSpawn.x;
      const dz = centerWorldZ - currentMap.playerSpawn.z;
      previewYaw = Math.atan2(-dx, -dz);
      previewPitch = -0.08;
      previewAutoSpin = true;
      return currentMapId;
    };

    // Caméra panoramique d'aperçu 3D dans le menu et le sélecteur de carte
    {
      const centerWorldX = (currentMap.cols * currentMap.cellSize) * 0.5;
      const centerWorldZ = (currentMap.rows * currentMap.cellSize) * 0.5;
      previewYaw = Math.atan2(
        -(centerWorldX - currentMap.playerSpawn.x),
        -(centerWorldZ - currentMap.playerSpawn.z),
      );
    }

    window.addEventListener('mousedown', (e) => {
      if (game.state === GameState.MENU && ui.screen === 'preview3d' && e.button === 0) {
        if (!e.target.closest('button')) {
          previewDragging = true;
          previewAutoSpin = false;
        }
      }
    });
    window.addEventListener('mouseup', () => {
      previewDragging = false;
    });
    window.addEventListener('mousemove', (e) => {
      if (previewDragging && game.state === GameState.MENU && ui.screen === 'preview3d') {
        previewYaw -= e.movementX * 0.004;
        previewPitch = Math.max(-0.65, Math.min(0.55, previewPitch - e.movementY * 0.003));
      }
    });

    game.on('frame', (rawDt) => {
      if (game.state !== GameState.MENU) return;
      const dt = Math.min(rawDt, 0.1);
      if (previewAutoSpin || ui.screen !== 'preview3d') {
        previewYaw += dt * 0.22;
      }
      const sp = currentMap.playerSpawn;
      const groundY = physics.groundHeight(sp.x, sp.z, 0.35);
      const camY = Math.min(currentMap.ceilingHeight - 0.75, groundY + 2.1);
      game.camera.position.set(sp.x, camY, sp.z);
      game.camera.rotation.order = 'YXZ';
      game.camera.rotation.set(previewPitch, previewYaw, 0);
    });

    game.on('newgame', () => {
      previewDragging = false;
      previewAutoSpin = true;
      fx.reset();
    });

    debug.setWeapons(weapons);

    debug.addHitboxSource(() => [
      player.getBox(),
      ...enemies.getAllHitboxes(),
      ...currentMap.boxesNear(player.body.x, player.body.z, DEBUG_BOX_RADIUS),
      ...weapons.getBulletHitboxes(),
    ]);

    debug.addTraceSource(() => weapons.getBulletTraces());

    game.on('settings', (settings) => i18n.setLanguage(settings.language));

    ui.attach({
      game,
      i18n,
      player,
      weapons,
      enemies,
      waveManager,
      boosts,
      drops,
      audio,
      maps: mapCatalog,
      selectMap,
      getSelectedMapId: () => currentMapId,
    });
    game.start();

    // ───────────────────────────── Console Dev & Commandes Utiles ─────────────────────────────
    // Permet d'ouvrir le menu debug via console : `debug()` ou `toggleDebug()`
    const debugHelper = (force) => {
      if (force === false || (force === undefined && debug.visible)) {
        return debug.toggle(false);
      }
      return debug.requestToggle();
    };
    debugHelper.toggle = (force) => debugHelper(force);
    debugHelper.invincible = () => debug.runTool('invincible');
    debugHelper.nextWave = () => debug.runTool('nextWave');
    debugHelper.giveAmmo = () => debug.runTool('giveAmmo');
    debugHelper.kill = () => debug.runTool('kill');
    debugHelper.overlay = debug;

    Object.assign(window, {
      debug: debugHelper,
      toggleDebug: debugHelper,
      __debug: debug,
      __game: game,
      __player: player,
      __weapons: weapons,
      __enemies: enemies,
      __boosts: boosts,
      __drops: drops,
      __wave: waveManager,
      __fx: fx,
      __audio: audio,
    });
  } catch (error) {
    if (!(error instanceof ConfigError)) console.error(error);
    ui.showFatalError(error);
  }
}

bootstrap();
