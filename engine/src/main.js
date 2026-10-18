import { ConfigError, loadConfigs } from './core/ConfigLoader.js';
import { DebugOverlay } from './core/DebugOverlay.js';
import { Game } from './core/Game.js';
import { I18n } from './core/I18n.js';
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

/** Distance (m) autour du joueur dans laquelle les hitboxes d'obstacles sont affichées en debug. */
const DEBUG_BOX_RADIUS = 8;

function bootstrap() {
  const ui = new UIManager(document.getElementById('menus'));

  try {
    const { config, maps, i18n: dictionaries } = loadConfigs();

    const save = new SaveManager(config.settings);
    const i18n = new I18n(dictionaries, { language: save.settings.language });

    const game = new Game({ canvas: document.getElementById('game-canvas'), save });
    const debug = new DebugOverlay(game, i18n);

    const map = new GameMap(maps.arena1, 'engine/maps/arena1.json');
    map.addToScene(game.scene);
    const physics = new Physics(map);
    const player = new Player({ game, map, physics, config: config.player });
    const inventory = new Inventory(config.weapons);
    const weapons = new Weapons({ game, player, inventory, map, physics, config: config.weapons });
    const enemies = new Enemies({ game, map, physics, player, weapons, config: config.enemies });
    const boosts = new Boosts({ game, player, weapons, inventory, config: config.boosts });
    const drops = new Drops({
      game,
      map,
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
      map,
      enemies,
      weapons,
      player,
      i18n,
      config: config.waves,
    });
    debug.setWeapons(weapons);

    debug.addHitboxSource(() => [
      player.getBox(),
      ...enemies.getAllHitboxes(),
      ...map.boxesNear(player.body.x, player.body.z, DEBUG_BOX_RADIUS),
    ]);

    game.on('settings', (settings) => i18n.setLanguage(settings.language));

    ui.attach(game, i18n);
    game.start();

    // Accès console pour les tests manuels en dev : `__game.gameOver(1234)`
    if (import.meta.env.DEV) {
      Object.assign(window, {
        __game: game,
        __player: player,
        __weapons: weapons,
        __enemies: enemies,
        __boosts: boosts,
        __drops: drops,
        __wave: waveManager,
      });
    }
  } catch (error) {
    if (!(error instanceof ConfigError)) console.error(error);
    ui.showFatalError(error);
  }
}

bootstrap();
