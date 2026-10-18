import * as THREE from 'three';
import { Emitter, GameState } from '../core/Game.js';
import { ObjectPool } from '../core/ObjectPool.js';

/**
 * Générateur de textures pixel art pour les items et boosts au sol (32×32).
 */
function createDropTexture(type, id, colorHex, glyph) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Contour lumineux / halo
  const isBoost = type === 'boost';
  ctx.fillStyle = isBoost ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(2, 2, 28, 28);

  // Cadre principal
  ctx.fillStyle = '#14110e';
  ctx.fillRect(4, 4, 24, 24);

  // Bordure colorée
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 24, 24);

  // Graphisme intérieur selon l'objet
  ctx.fillStyle = colorHex;
  if (id === 'medkit') {
    // Croix de soin
    ctx.fillRect(13, 8, 6, 16);
    ctx.fillRect(8, 13, 16, 6);
  } else if (id === 'helmet') {
    // Casque tactique
    ctx.fillRect(9, 10, 14, 10);
    ctx.fillRect(7, 14, 18, 5);
    ctx.fillStyle = '#14110e';
    ctx.fillRect(11, 15, 10, 2);
  } else if (id === 'vest') {
    // Plastron pare-balles
    ctx.fillRect(8, 8, 16, 16);
    ctx.fillStyle = '#14110e';
    ctx.fillRect(13, 8, 6, 4); // col
    ctx.fillRect(8, 8, 3, 5); // épaule gauche
    ctx.fillRect(21, 8, 3, 5); // épaule droite
  } else if (id === 'ammo_bullets') {
    // Cartouches de balles
    ctx.fillRect(9, 11, 4, 12);
    ctx.fillRect(15, 9, 4, 14);
    ctx.fillRect(21, 11, 4, 12);
  } else if (id === 'ammo_shells') {
    // Cartouches de fusil à pompe (rouges)
    ctx.fillRect(9, 10, 6, 14);
    ctx.fillRect(17, 10, 6, 14);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(9, 21, 6, 3);
    ctx.fillRect(17, 21, 6, 3);
  } else if (id === 'ammo_rockets') {
    // Roquette
    ctx.fillRect(13, 8, 6, 16);
    ctx.fillStyle = '#ff7043';
    ctx.fillRect(14, 6, 4, 4); // ogive
  } else {
    // Boost (glyphe pixel centré)
    ctx.font = 'bold 16px "Pixelify Sans", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colorHex;
    ctx.fillText(glyph || '★', 16, 16);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

/**
 * Représente une entité de drop au sol.
 */
class GroundDrop {
  constructor(textures) {
    this.textures = textures;
    this.type = 'item'; // 'item' | 'boost'
    this.id = '';
    this.config = null;
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.groundY = 0;
    this.lifetime = 0;
    this.maxLifetime = 0;
    this.blinkTime = 4;
    this.active = false;
    this.bobOffset = Math.random() * Math.PI * 2;

    this.material = new THREE.SpriteMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    this.sprite = new THREE.Sprite(this.material);
    this.sprite.scale.set(0.7, 0.7, 1);
    this.sprite.visible = false;
  }

  init(type, id, config, x, z, groundY, lifetime, blinkTime) {
    this.type = type;
    this.id = id;
    this.config = config;
    this.x = x;
    this.z = z;
    this.groundY = groundY;
    this.y = groundY + 0.35;
    this.lifetime = lifetime;
    this.maxLifetime = lifetime;
    this.blinkTime = blinkTime;
    this.active = true;

    const key = `${type}:${id}`;
    if (this.textures.has(key)) {
      this.material.map = this.textures.get(key);
      this.material.needsUpdate = true;
    }

    const scale = type === 'boost' ? 0.75 : 0.65;
    this.sprite.scale.set(scale, scale, 1);
    this.sprite.position.set(x, this.y, z);
    this.material.opacity = 1;
    this.sprite.visible = true;
  }

  hide() {
    this.active = false;
    this.sprite.visible = false;
  }
}

/**
 * Gestionnaire des objets au sol (items et boosts).
 *
 * Fonctionnalités :
 * - Pool d'objets réutilisables (ObjectPool)
 * - Tables de loot de config/items.json
 * - Pas de drop de munitions pour les armes verrouillées
 * - Boss : drop garanti d'un plastron + d'un boost
 * - Ramassage par proximité si le joueur en a besoin
 * - Clignotement et disparition après expiration
 */
export class Drops extends Emitter {
  /**
   * @param {object} options
   * @param {import('../core/Game.js').Game} options.game
   * @param {import('../world/Map.js').GameMap} options.map
   * @param {import('../world/Physics.js').Physics} options.physics
   * @param {import('../player/Player.js').Player} options.player
   * @param {import('../player/Inventory.js').Inventory} options.inventory
   * @param {import('../combat/Weapons.js').Weapons} options.weapons
   * @param {import('./Boosts.js').Boosts} options.boosts
   * @param {object} options.itemsConfig Contenu de `config/items.json`
   * @param {object} options.boostsConfig Contenu de `config/boosts.json`
   */
  constructor({ game, map, physics, player, inventory, weapons, boosts, itemsConfig, boostsConfig }) {
    super();
    this.game = game;
    this.map = map;
    this.physics = physics;
    this.player = player;
    this.inventory = inventory;
    this.weapons = weapons;
    this.boosts = boosts;
    this.itemsConfig = itemsConfig;
    this.boostsConfig = boostsConfig;

    this.pickupRadius = itemsConfig.pickupRadius ?? 1.2;

    // Pré-génération des textures pour tous les items et boosts
    this._textures = new Map();
    for (const [id, cfg] of Object.entries(itemsConfig.items)) {
      this._textures.set(`item:${id}`, createDropTexture('item', id, cfg.color, cfg.glyph));
    }
    for (const [id, cfg] of Object.entries(boostsConfig.boosts)) {
      this._textures.set(`boost:${id}`, createDropTexture('boost', id, cfg.color, cfg.glyph));
    }

    // Pool d'objets au sol
    this._pool = new ObjectPool({
      create: () => {
        const drop = new GroundDrop(this._textures);
        this.game.scene.add(drop.sprite);
        return drop;
      },
      onAcquire: (drop, type, id, cfg, x, z, groundY, lifetime, blink) => {
        drop.init(type, id, cfg, x, z, groundY, lifetime, blink);
      },
      onRelease: (drop) => {
        drop.hide();
      },
      size: 16,
      maxSize: itemsConfig.maxDrops ?? 60,
    });

    game.on('update', (dt) => this.update(dt));
    game.on('newgame', () => this.reset());
    game.on('mobkilled', (e) => this.handleMobKilled(e));
  }

  /**
   * Fait apparaître un drop au sol.
   * @param {'item'|'boost'} type
   * @param {string} id
   * @param {number} x
   * @param {number} z
   */
  spawnDrop(type, id, x, z) {
    const isBoost = type === 'boost';
    const cfg = isBoost ? this.boostsConfig.boosts[id] : this.itemsConfig.items[id];
    if (!cfg) return null;

    const lifetime = isBoost ? this.boostsConfig.groundLifetime : this.itemsConfig.lifetime;
    const blink = isBoost ? this.boostsConfig.blinkTime : this.itemsConfig.blinkTime;

    // Détermine la hauteur du sol à cet emplacement
    const groundY = this.physics.groundHeight(x, z, 0.2);

    return this._pool.acquire(type, id, cfg, x, z, groundY, lifetime, blink);
  }

  /**
   * Traite la mort d'un monstre pour générer du loot.
   */
  handleMobKilled({ type, x, y, z }) {
    const table = this.itemsConfig.lootTables[type];
    const isBoss = type === 'boss';

    // 1. Drop d'items de la table de loot
    if (table) {
      const dropRoll = Math.random();
      if (dropRoll <= table.dropChance) {
        // Filtrer les munitions correspondant à des armes encore verrouillées !
        const availableEntries = table.entries.filter((entry) => {
          const itemCfg = this.itemsConfig.items[entry.item];
          if (!itemCfg) return false;
          if (itemCfg.kind === 'ammo') {
            return this.weapons.isAmmoUnlocked(itemCfg.ammoType);
          }
          return true;
        });

        if (availableEntries.length > 0) {
          const totalWeight = availableEntries.reduce((sum, e) => sum + e.weight, 0);
          let roll = Math.random() * totalWeight;
          let chosen = availableEntries[0].item;
          for (const entry of availableEntries) {
            roll -= entry.weight;
            if (roll <= 0) {
              chosen = entry.item;
              break;
            }
          }
          this.spawnDrop('item', chosen, x, z);
        }
      }

      // Items garantis (ex: Boss -> vest garanti)
      if (table.guaranteedItems) {
        for (const guaranteedId of table.guaranteedItems) {
          // Décalage léger en XZ pour ne pas empiler exactement au même point
          const ox = (Math.random() - 0.5) * 0.8;
          const oz = (Math.random() - 0.5) * 0.8;
          this.spawnDrop('item', guaranteedId, x + ox, z + oz);
        }
      }
    }

    // 2. Drop de boosts temporaires
    let shouldDropBoost = false;
    if (isBoss || (table && table.guaranteedBoost)) {
      shouldDropBoost = true;
    } else {
      const boostChance = this.boostsConfig.dropChance[type] ?? 0;
      if (Math.random() <= boostChance) {
        shouldDropBoost = true;
      }
    }

    if (shouldDropBoost) {
      // Choix du boost pondéré par le poids de chaque boost dans boosts.json
      const entries = Object.entries(this.boostsConfig.boosts);
      const totalWeight = entries.reduce((acc, [, cfg]) => acc + (cfg.weight || 1), 0);
      let roll = Math.random() * totalWeight;
      let chosenBoost = entries[0][0];
      for (const [bId, bCfg] of entries) {
        roll -= bCfg.weight || 1;
        if (roll <= 0) {
          chosenBoost = bId;
          break;
        }
      }

      const ox = (Math.random() - 0.5) * 0.7;
      const oz = (Math.random() - 0.5) * 0.7;
      this.spawnDrop('boost', chosenBoost, x + ox, z + oz);
    }
  }

  update(dt) {
    if (this.game.state !== GameState.PLAYING) return;

    const pb = this.player.body;
    const now = this.game.elapsed;

    this._pool.forEachActive((drop) => {
      // Décompte de durée de vie
      drop.lifetime -= dt;

      // Expiration
      if (drop.lifetime <= 0) {
        this._pool.release(drop);
        return;
      }

      // Clignotement avant disparition
      if (drop.lifetime <= drop.blinkTime) {
        const blinkFreq = 10; // Hz
        const visible = Math.floor(drop.lifetime * blinkFreq) % 2 === 0;
        drop.material.opacity = visible ? 1 : 0.2;
      } else {
        drop.material.opacity = 1;
      }

      // Animation de flottement vertical
      drop.y = drop.groundY + 0.35 + Math.sin(now * 3 + drop.bobOffset) * 0.08;
      drop.sprite.position.y = drop.y;

      // Détection de ramassage par proximité
      const dx = pb.x - drop.x;
      const dz = pb.z - drop.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= this.pickupRadius) {
        const picked = this._tryPickup(drop);
        if (picked) {
          this._pool.release(drop);
        }
      }
    });
  }

  _tryPickup(drop) {
    const { player, inventory, boosts } = this;

    if (drop.type === 'boost') {
      boosts.applyBoost(drop.id);
      this.emit('pickup', { type: 'boost', id: drop.id, boost: drop.config });
      this.game.emit('drop_pickup', { type: 'boost', id: drop.id });
      return true;
    }

    if (drop.type === 'item') {
      const cfg = drop.config;

      if (cfg.kind === 'heal') {
        // Ne ramasse que si la vie n'est pas déjà au maximum
        if (player.health >= player.maxHealth) return false;
        player.heal(cfg.amount);
        this.emit('pickup', { type: 'item', id: drop.id, item: cfg });
        this.game.emit('drop_pickup', { type: 'item', id: drop.id });
        return true;
      }

      if (cfg.kind === 'armor') {
        // Ne ramasse que si l'armure n'est pas déjà au maximum
        if (player.armor >= player.maxArmor) return false;
        player.addArmor(cfg.amount);
        this.emit('pickup', { type: 'item', id: drop.id, item: cfg });
        this.game.emit('drop_pickup', { type: 'item', id: drop.id });
        return true;
      }

      if (cfg.kind === 'ammo') {
        // Ne ramasse que si la réserve n'est pas déjà pleine
        const current = inventory.reserve(cfg.ammoType);
        const max = inventory.maxReserve(cfg.ammoType);
        if (current >= max) return false;

        inventory.addAmmo(cfg.ammoType, cfg.amount);
        this.emit('pickup', { type: 'item', id: drop.id, item: cfg });
        this.game.emit('drop_pickup', { type: 'item', id: drop.id });
        return true;
      }
    }

    return false;
  }

  reset() {
    this._pool.releaseAll();
  }
}
