import * as THREE from 'three';
import { ConfigError, loadConfigs } from './core/ConfigLoader.js';
import { DebugOverlay } from './core/DebugOverlay.js';
import { Game } from './core/Game.js';
import { I18n } from './core/I18n.js';
import { SaveManager } from './core/SaveManager.js';
import { UIManager } from './ui/UIManager.js';

/** Scène de test (placeholder) : remplacée par Map.js en phase 2. */
function buildTestScene(game) {
  const { scene, camera } = game;
  scene.background = new THREE.Color(0x14110e);
  scene.fog = new THREE.Fog(0x14110e, 5, 30);
  camera.position.set(0, 1.7, 5);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    new THREE.MeshStandardMaterial({ color: 0x8a3b2b, roughness: 0.9 })
  );
  cube.position.set(0, 1, 0);
  scene.add(cube);

  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const light = new THREE.DirectionalLight(0xffd9a0, 1.2);
  light.position.set(5, 10, 5);
  scene.add(light);

  // La simulation (`update`) n'est émise qu'en PLAYING : le cube s'arrête en pause.
  game.on('update', (dt) => {
    cube.rotation.y += dt * 0.8;
    cube.rotation.x += dt * 0.3;
  });

  return { cube };
}

function bootstrap() {
  const ui = new UIManager(document.getElementById('menus'));

  try {
    const { config, i18n: dictionaries } = loadConfigs();

    const save = new SaveManager(config.settings);
    const i18n = new I18n(dictionaries, { language: save.settings.language });

    const game = new Game({ canvas: document.getElementById('game-canvas'), save });
    const debug = new DebugOverlay(game, i18n);
    const { cube } = buildTestScene(game);
    debug.addHitboxSource(() => [new THREE.Box3().setFromObject(cube)]);

    game.on('settings', (settings) => i18n.setLanguage(settings.language));

    ui.attach(game, i18n);
    game.start();

    // Accès console pour les tests manuels en dev : `__game.gameOver(1234)`
    if (import.meta.env.DEV) window.__game = game;
  } catch (error) {
    if (!(error instanceof ConfigError)) console.error(error);
    ui.showFatalError(error);
  }
}

bootstrap();
