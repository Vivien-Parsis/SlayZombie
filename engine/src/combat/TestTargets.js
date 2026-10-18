import * as THREE from 'three';

/** Positions des cibles relatives au départ du joueur : [décalage latéral (m), distance devant (m)]. */
const LAYOUT = [
  [-2.5, 6],
  [0, 6],
  [2.5, 6],
  [0, 14],
  [0, 20],
];
const FLASH_S = 0.12;

function makeTargetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const rings = ['#e8e0d0', '#c02020', '#e8e0d0', '#c02020', '#e8e0d0'];
  rings.forEach((c, i) => {
    ctx.fillStyle = c;
    const s = 64 - i * 12;
    ctx.fillRect((64 - s) / 2, (64 - s) / 2, s, s);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

/**
 * Cibles statiques de test (placeholder de la phase 3, remplacées par les zombies en phase 4).
 * Elles encaissent les dégâts sans jamais mourir et clignotent à chaque impact.
 */
export class TestTargets {
  /**
   * @param {object} options
   * @param {import('../core/Game.js').Game} options.game
   * @param {import('../world/Map.js').GameMap} options.map
   * @param {import('./Weapons.js').Weapons} options.weapons
   */
  constructor({ game, map, weapons }) {
    this.targets = [];
    const texture = makeTargetTexture();
    const geo = new THREE.BoxGeometry(0.9, 1.8, 0.4);
    const { x, z } = map.playerSpawn;

    for (const [dx, dz] of LAYOUT) {
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texture }));
      mesh.position.set(x + dx, 0.9, z - dz);
      game.scene.add(mesh);
      const target = {
        mesh,
        hitRadius: 0.9,
        hits: 0,
        damageTaken: 0,
        flash: 0,
        takeDamage(amount) {
          this.hits += 1;
          this.damageTaken += amount;
          this.flash = FLASH_S;
          mesh.material.color.setRGB(3, 1.2, 1.2);
        },
      };
      this.targets.push(target);
      weapons.addTarget(target);
    }

    game.on('update', (dt) => {
      for (const t of this.targets) {
        if (t.flash <= 0) continue;
        t.flash -= dt;
        if (t.flash <= 0) t.mesh.material.color.setRGB(1, 1, 1);
      }
    });
    game.on('newgame', () => {
      for (const t of this.targets) {
        t.hits = 0;
        t.damageTaken = 0;
      }
    });
  }
}
