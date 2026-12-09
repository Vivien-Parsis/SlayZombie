import * as THREE from 'three';
import { ObjectPool } from '../core/ObjectPool.js';
import { Emitter, GameState } from '../core/Game.js';
import { ENEMY_IDS } from '../core/ConfigLoader.js';
import { createEnemySpritesheet, createAcidTexture } from '../../sprite/EnemySprites.js';

const DEG = Math.PI / 180;
const FLASH_DURATION = 0.12;

// ───────────────────────────── Classe Ennemi ─────────────────────────────


export class Enemy {
  /**
   * @param {object} options
   * @param {string} options.type 'normal' | 'spitter' | 'elite' | 'boss'
   * @param {object} options.config
   * @param {THREE.Texture} options.baseTexture
   * @param {import('../core/Game.js').Game} options.game
   * @param {import('./Weapons.js').Weapons} [options.weapons]
   */
  constructor({ type, config, baseTexture, colliderGeo, colliderMat, game, weapons }) {
    this.type = type;
    this.config = config;
    this.game = game;
    this.weapons = weapons;

    this.body = {
      x: 0,
      y: 0,
      z: 0,
      radius: config.radius,
      height: config.height,
      vy: 0,
      onGround: true,
    };

    this.health = config.health;
    this.maxHealth = config.health;
    this.isAlive = true;

    this.state = 'WALK'; // 'WALK' | 'ATTACK' | 'DYING' | 'DEAD'
    this.attackCooldown = 0;
    this.projectileCooldown = 0;
    /** Multiplicateurs de vague (appliqués au spawn, la config partagée reste intacte). */
    this.damageScale = 1;
    this.speedScale = 1;

    // Animation spritesheet (4 frames par ligne, 3 lignes)
    this.animRow = 0;
    this.animFrame = 0;
    this.animTimer = 0;
    this.flashTimer = 0;
    this.deathTimer = 0;
    this.steerSide = Math.random() < 0.5 ? 1 : -1;
    this.avoidTimer = 0;
    this._bobSeed = Math.random() * Math.PI * 2;

    // Sprite billboard avec texture dédiée (clone indépendant pour offset/repeat)
    this.texture = baseTexture.clone();
    this.texture.repeat.set(1 / 4, 1 / 3);
    this._setFrame(0, 0);

    const aspect = config.spriteWidth > 0 ? config.spriteWidth : config.radius * 2.8;
    this.material = new THREE.SpriteMaterial({
      map: this.texture,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    this.sprite = new THREE.Sprite(this.material);
    this.sprite.scale.set(aspect, config.height, 1);
    this.sprite.userData.target = this;

    // Collider 3D cylindrique partagé sur le layer 1 (ignoré par le rendu caméra, testé uniquement par Raycaster)
    const geo = colliderGeo || new THREE.CylinderGeometry(config.radius, config.radius, config.height, 8);
    const mat = colliderMat || new THREE.MeshBasicMaterial();
    this.colliderMesh = new THREE.Mesh(geo, mat);
    this.colliderMesh.layers.set(1);
    this.colliderMesh.matrixAutoUpdate = false;
    this.colliderMesh.userData.target = this;
    this.mesh = this.colliderMesh; // Utilisé par weapons.addTarget pour le raycast
    this.hitRadius = config.radius * 1.5;

    this._boxTarget = new THREE.Box3();
    this._headBoxTarget = new THREE.Box3();
  }

  _setFrame(row, col) {
    this.animRow = row;
    this.animFrame = col;
    // Y inversé dans Three.js (0 = bas, 1 = haut)
    this.texture.offset.set(col / 4, (2 - row) / 3);
  }

  /**
   * @param {number} x
   * @param {number} z
   * @param {number} groundY
   * @param {{ health?: number, damage?: number, speed?: number }} [scale] Multiplicateurs de vague
   */
  reset(x, z, groundY, scale = {}) {
    this.body.x = x;
    this.body.z = z;
    if (this.config.flying) {
      this.body.y = groundY + (this.config.flyHeight || 1.45);
      this.body.onGround = false;
    } else {
      this.body.y = groundY;
      this.body.onGround = true;
    }
    this.body.vy = 0;

    this.damageScale = scale.damage ?? 1;
    this.speedScale = scale.speed ?? 1;
    this.maxHealth = Math.max(1, Math.round(this.config.health * (scale.health ?? 1)));
    this.health = this.maxHealth;
    this.isAlive = true;
    this.state = 'WALK';
    this.attackCooldown = Math.random() * 0.5;
    this.projectileCooldown = Math.random() * 1.0;
    this.flashTimer = 0;
    this.deathTimer = 0;
    this.animTimer = 0;
    this.steerSide = Math.random() < 0.5 ? 1 : -1;
    this.avoidTimer = 0;

    this._setFrame(0, 0);
    this.material.color.setRGB(1, 1, 1);
    this.sprite.visible = true;
    this.colliderMesh.visible = true;
    this._syncVisual();
    this.weapons?.addTarget(this);
  }

  _syncVisual() {
    const cy = this.body.y + this.config.height / 2;
    this.sprite.position.set(this.body.x, cy, this.body.z);
    this.colliderMesh.position.set(this.body.x, cy, this.body.z);
  }

  /**
   * Contournement réactif des obstacles par sondes ("feelers").
   * Détecte si un obstacle bloque la ligne de poursuite directe et dévie
   * la trajectoire le long du côté libre pour contourner le bloc.
   * @param {import('../world/Map.js').GameMap} map
   * @param {number} dirX
   * @param {number} dirZ
   * @param {number} dt
   * @returns {{ x: number, z: number }}
   */
  _steerAroundObstacles(map, dirX, dirZ, dt) {
    if (dirX === 0 && dirZ === 0) return { x: 0, z: 0 };

    const mb = this.body;
    const cs = map.cellSize;
    const feelerDist = mb.radius + 0.6;

    // Teste si une position devant est un obstacle solide
    const isSolid = (testDirX, testDirZ) => {
      const tx = mb.x + testDirX * feelerDist;
      const tz = mb.z + testDirZ * feelerDist;
      const c0 = Math.floor((tx - mb.radius * 0.7) / cs);
      const c1 = Math.floor((tx + mb.radius * 0.7) / cs);
      const r0 = Math.floor((tz - mb.radius * 0.7) / cs);
      const r1 = Math.floor((tz + mb.radius * 0.7) / cs);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (map.heightAtCell(c, r) > mb.y + 0.1) return true;
        }
      }
      return false;
    };

    // Si on est déjà en train de contourner un obstacle
    if (this.avoidTimer > 0) {
      this.avoidTimer -= dt;
      const sideX = -dirZ * this.steerSide;
      const sideZ = dirX * this.steerSide;
      // La voie directe s'est libérée : reprend la course vers le joueur
      if (!isSolid(dirX, dirZ)) {
        this.avoidTimer = 0;
        return { x: dirX, z: dirZ };
      }
      // Si le côté choisi bute à son tour, inverse la direction
      if (isSolid(sideX, sideZ)) {
        this.steerSide = -this.steerSide;
      }
      // Combine légèrement avance et déviation latérale pour longer la caisse
      const blendedX = dirX * 0.3 + sideX * 0.7;
      const blendedZ = dirZ * 0.3 + sideZ * 0.7;
      const len = Math.hypot(blendedX, blendedZ) || 1;
      return { x: blendedX / len, z: blendedZ / len };
    }

    // Si la voie en face est libre, avance tout droit
    if (!isSolid(dirX, dirZ)) {
      return { x: dirX, z: dirZ };
    }

    // Obstacle devant : teste les deux côtés (à ±70°)
    const angle = 70 * DEG;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    const rX = dirX * cos - dirZ * sin;
    const rZ = dirX * sin + dirZ * cos;
    const rBlocked = isSolid(rX, rZ);

    const lX = dirX * cos + dirZ * sin;
    const lZ = -dirX * sin + dirZ * cos;
    const lBlocked = isSolid(lX, lZ);

    if (!rBlocked && lBlocked) {
      this.steerSide = 1;
      this.avoidTimer = 0.6;
      return { x: rX, z: rZ };
    } else if (!lBlocked && rBlocked) {
      this.steerSide = -1;
      this.avoidTimer = 0.6;
      return { x: lX, z: lZ };
    } else {
      // Les deux côtés libres ou les deux bloqués : suit le côté assigné
      this.avoidTimer = 0.6;
      return this.steerSide === 1 ? { x: rX, z: rZ } : { x: lX, z: lZ };
    }
  }

  /**
   * Retourne les hitboxes pour le mode debug (F3) : corps + tête.
   */
  getBoxes() {
    const { x, y, z, radius, height } = this.body;
    const headHeight = height * (1 - this.config.headRatio);

    this._boxTarget.set(
      new THREE.Vector3(x - radius, y, z - radius),
      new THREE.Vector3(x + radius, y + headHeight, z + radius),
    );

    this._headBoxTarget.set(
      new THREE.Vector3(x - radius * 0.7, y + headHeight, z - radius * 0.7),
      new THREE.Vector3(x + radius * 0.7, y + height, z + radius * 0.7),
    );

    return [this._boxTarget, this._headBoxTarget];
  }

  /**
   * Encaisse des dégâts. Détecte le headshot si le tir a touché la tête.
   * @param {number} amount
   * @param {{ point?: THREE.Vector3, explosion?: boolean }} info
   */
  takeDamage(amount, info = {}) {
    if (!this.isAlive) return { damage: 0, headshot: false, killed: false };

    // Détection Headshot (tir direct au-dessus du seuil de tête)
    const headY = this.body.y + this.config.height * (1 - this.config.headRatio);
    const isHeadshot = !info.explosion && info.point && info.point.y >= headY;
    const finalDamage = isHeadshot ? amount * 2 : amount;

    this.health = Math.max(0, this.health - finalDamage);
    this.flashTimer = FLASH_DURATION;
    this.material.color.setRGB(isHeadshot ? 3.0 : 2.0, 0.4, 0.4);

    const killed = this.health <= 0;
    if (killed) {
      this.die(isHeadshot);
    }

    return { damage: finalDamage, headshot: isHeadshot, killed };
  }

  die(isHeadshot = false) {
    this.isAlive = false;
    this.state = 'DYING';
    this.deathTimer = 0.8; // Durée de l'animation de mort
    this._setFrame(2, 0);
    this.colliderMesh.visible = false;
    this.weapons?.removeTarget(this);
    // Score et loot : écoutés par WaveManager et Drops
    this.game.emit('mobkilled', {
      mob: this,
      type: this.type,
      headshot: isHeadshot,
      x: this.body.x,
      y: this.body.y,
      z: this.body.z,
    });
  }

  update(dt, player, physics, enemies) {
    if (this.state === 'DEAD') return;

    // Flash d'impact
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) this.material.color.setRGB(1, 1, 1);
    }

    // Gestion de la mort
    if (this.state === 'DYING') {
      this.deathTimer -= dt;
      // Une créature volante abattue retombe au sol pendant son animation de mort
      if (this.config.flying) {
        const groundY = physics.groundHeight(this.body.x, this.body.z, this.body.radius);
        if (this.body.y > groundY) {
          this.body.vy -= 18 * dt;
          this.body.y = Math.max(groundY, this.body.y + this.body.vy * dt);
          this._syncVisual();
        }
      }
      // 4 frames sur 0.8 s
      const frame = Math.min(3, Math.floor((1 - this.deathTimer / 0.8) * 4));
      this._setFrame(2, frame);
      if (this.deathTimer <= 0) {
        this.state = 'DEAD';
        this.sprite.visible = false;
        enemies.onMobDied(this);
      }
      return;
    }

    // Décompte des cooldowns
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.projectileCooldown = Math.max(0, this.projectileCooldown - dt);

    const pb = player.body;
    const mb = this.body;
    const dx = pb.x - mb.x;
    const dz = pb.z - mb.z;
    const dist = Math.hypot(dx, dz);

    // ──────────────── IA selon le type d'ennemi ────────────────
    const isSpitter = this.type === 'spitter';
    let moveDirX = 0;
    let moveDirZ = 0;

    if (isSpitter) {
      const prefDist = this.config.preferredDistance;
      // Le cracheur garde ses distances
      if (dist < prefDist - 2.0) {
        // Trop près : recule loin du joueur
        moveDirX = -dx / (dist || 1);
        moveDirZ = -dz / (dist || 1);
      } else if (dist > prefDist + 2.5) {
        // Trop loin : avance vers le joueur
        moveDirX = dx / (dist || 1);
        moveDirZ = dz / (dist || 1);
      }

      // Tir de projectile lent esquivable si portée et cooldown prêts
      if (this.projectileCooldown <= 0 && dist <= this.config.projectileRange) {
        this.state = 'ATTACK';
        this.animTimer = 0;
        this._setFrame(1, 0);
        enemies.fireSpitterProjectile(this, player);
        this.projectileCooldown = 1 / this.config.projectileFireRate;
      }
    } else {
      // Zombie normal / élite / boss : poursuite directe
      if (dist > 0.01) {
        moveDirX = dx / dist;
        moveDirZ = dz / dist;
      }
    }

    // Déplacement avec contournement réactif des obstacles
    const steer = this._steerAroundObstacles(enemies.map, moveDirX, moveDirZ, dt);
    const speed = this.config.speed * this.speedScale;
    const vx = steer.x * speed;
    const vz = steer.z * speed;
    if (vx !== 0 || vz !== 0) {
      const hit = physics.moveHorizontal(mb, vx * dt, vz * dt);
      if (hit.hitX && hit.hitZ) {
        // En cas de coin bloqué, inverse le côté de contournement
        this.steerSide = -this.steerSide;
        this.avoidTimer = 0.5;
      }
    }

    if (this.config.flying) {
      // Vol actif : plane au-dessus des caisses basses et pique à hauteur de visage à courte distance
      const groundY = physics.groundHeight(mb.x, mb.z, mb.radius);
      const baseFly = this.config.flyHeight || 1.45;
      const flapBob = Math.sin(this.animTimer * 8.5 + this._bobSeed) * 0.2;
      const swoopT = dist < 3.2 ? (1 - dist / 3.2) : 0;
      const cruiseY = Math.max(groundY + 0.45, baseFly) + flapBob;
      const attackY = pb.y + player.cfg.height * 0.62 + flapBob * 0.4;
      const desiredY = cruiseY + (attackY - cruiseY) * swoopT;
      const maxY = enemies.map.ceilingHeight - mb.height - 0.12;
      const targetY = Math.max(groundY + 0.35, Math.min(maxY, desiredY));
      mb.y += (targetY - mb.y) * Math.min(1, dt * 6.5);
      mb.vy = 0;
      mb.onGround = false;
    } else {
      physics.moveVertical(mb, dt, player.cfg.gravity);
    }

    // Attaque au contact (portée horizontale + portée verticale compatible vol / rampant)
    const contactRange = this.config.attackRange + pb.radius;
    const vertDist = Math.abs((mb.y + mb.height * 0.5) - (pb.y + pb.height * 0.5));
    const vertReach = (pb.height + mb.height) * 0.65;
    if (dist <= contactRange && vertDist <= vertReach) {
      if (this.attackCooldown <= 0) {
        this.state = 'ATTACK';
        this.animTimer = 0;
        this._setFrame(1, 0);
        player.takeDamage(this.config.damage * this.damageScale, mb);
        this.attackCooldown = 1 / this.config.attackRate;
      }
    }

    // Animation (marche / vol / attaque)
    this.animTimer += dt;
    if (this.state === 'ATTACK') {
      // Animation d'attaque complète en 4 frames sur 0.4 s
      const attackDuration = 0.4;
      const attackFrame = Math.min(3, Math.floor((this.animTimer / attackDuration) * 4));
      this._setFrame(1, attackFrame);
      if (this.animTimer >= attackDuration) {
        this.state = 'WALK';
        this.animTimer = 0;
      }
    } else {
      // Animation en boucle (battement d'ailes rapide pour la chauve-souris, sinon cadencée sur la vitesse)
      const animRate = this.config.flying ? 11.5 : (speed * 1.8);
      const walkFrame = Math.floor(this.animTimer * animRate) % 4;
      this._setFrame(0, walkFrame);
    }

    this._syncVisual();
  }
}

// ───────────────────────────── Gestionnaire des Ennemis ─────────────────────────────

export class Enemies extends Emitter {
  /**
   * @param {object} options
   * @param {import('../core/Game.js').Game} options.game
   * @param {import('../world/Map.js').GameMap} options.map
   * @param {import('../world/Physics.js').Physics} options.physics
   * @param {import('../player/Player.js').Player} options.player
   * @param {import('./Weapons.js').Weapons} options.weapons
   * @param {object} options.config Contenu de `config/enemies.json`
   */
  constructor({ game, map, physics, player, weapons, config }) {
    super();
    this.game = game;
    this.map = map;
    this.physics = physics;
    this.player = player;
    this.weapons = weapons;
    // Résolution robuste des définitions de monstres (gère config, config.enemies ou objet direct)
    const raw = config?.enemies || config || {};
    this.config = raw.normal ? raw : (raw.enemies || raw);

    this.activeMobs = [];
    this._textures = {};
    for (const type of ENEMY_IDS) {
      if (this.config[type]) {
        this._textures[type] = createEnemySpritesheet(type);
      }
    }
    this._acidTexture = createAcidTexture();

    // Géométries et matériau de collision partagés (zéro duplication GPU, 0 draw call sur layer 1)
    this._sharedColliderMat = new THREE.MeshBasicMaterial();
    this._sharedColliderGeos = {};
    const poolSizes = {
      normal: 26,
      crawler: 18,
      bat: 18,
      spitter: 12,
      elite: 12,
      boss: 2,
    };

    // Pool de mobs pré-alloué par type (garantit 60 FPS stables jusqu'à 50 mobs actifs sans GC)
    this._mobPools = new Map();
    for (const type of ENEMY_IDS) {
      const cfg = this.config[type];
      if (!cfg) continue;
      const geo = new THREE.CylinderGeometry(cfg.radius, cfg.radius, cfg.height, 8);
      this._sharedColliderGeos[type] = geo;

      this._mobPools.set(
        type,
        new ObjectPool({
          create: () =>
            new Enemy({
              type,
              config: cfg,
              baseTexture: this._textures[type],
              colliderGeo: geo,
              colliderMat: this._sharedColliderMat,
              game,
              weapons,
            }),
          onAcquire: (mob) => {
            game.scene.add(mob.sprite);
            weapons.addTarget(mob);
          },
          onRelease: (mob) => {
            game.scene.remove(mob.sprite);
            weapons.removeTarget(mob);
          },
          size: poolSizes[type],
        }),
      );
    }

    // Pool de projectiles de cracheur
    this._projectilePool = new ObjectPool({
      create: () => this._buildProjectileMesh(),
      onAcquire: (p) => {
        p.visible = true;
        this.game.scene.add(p);
      },
      onRelease: (p) => {
        p.visible = false;
        this.game.scene.remove(p);
      },
      size: 16,
    });

    player.setEnemies(this);

    game.on('update', (dt) => this.update(dt));
    game.on('newgame', () => this.reset());
    game.on('debug', ({ action }) => {
      if (action === 'killAll') this.killAll();
    });

    this.reset();
  }

  _buildProjectileMesh() {
    const group = new THREE.Group();
    const mat = new THREE.SpriteMaterial({
      map: this._acidTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(0.6, 0.6, 1);
    group.add(sprite);

    group.userData = {
      dir: new THREE.Vector3(),
      speed: 8.5,
      damage: 18,
      range: 22,
      traveled: 0,
      radius: 0.2,
    };
    return group;
  }

  fireSpitterProjectile(spitter, player) {
    const p = this._projectilePool.acquire();
    if (!p) return;

    const sb = spitter.body;
    const originY = sb.y + spitter.config.height * 0.7;
    p.position.set(sb.x, originY, sb.z);

    // Vise le torse du joueur
    const pb = player.body;
    const targetY = pb.y + player.cfg.height * 0.6;
    p.userData.dir.set(pb.x - sb.x, targetY - originY, pb.z - sb.z).normalize();
    p.userData.speed = spitter.config.projectileSpeed || 8.5;
    p.userData.damage = (spitter.config.projectileDamage || 18) * spitter.damageScale;
    p.userData.range = spitter.config.projectileRange || 22;
    p.userData.traveled = 0;
    p.userData.radius = spitter.config.projectileRadius || 0.2;

    this.emit('spitter_fire', { position: p.position.clone() });
    this.game.emit('spitter_fire', { position: p.position.clone() });
  }

  /**
   * @param {'normal'|'spitter'|'elite'|'boss'} type
   * @param {number} x
   * @param {number} z
   * @param {{ health?: number, damage?: number, speed?: number }} [scale] Multiplicateurs de vague
   */
  spawn(type, x, z, scale) {
    const pool = this._mobPools.get(type);
    if (!pool) return null;
    const mob = pool.acquire();
    if (!mob) return null;

    const safe = this.physics.findSafePosition ? this.physics.findSafePosition(x, z, mob.config.radius) : { x, z };
    const groundY = this.physics.groundHeight(safe.x, safe.z, mob.config.radius);
    mob.reset(safe.x, safe.z, groundY, scale);
    this.activeMobs.push(mob);
    this.game.stats.activeEnemies = this.activeMobs.length;
    return mob;
  }

  killAll() {
    for (const mob of [...this.activeMobs]) {
      if (mob.isAlive) mob.die(false);
    }
  }

  onMobDied(mob) {
    const idx = this.activeMobs.indexOf(mob);
    if (idx !== -1) {
      this.activeMobs.splice(idx, 1);
      const pool = this._mobPools.get(mob.type);
      pool?.release(mob);
    }
    this.game.stats.activeEnemies = this.activeMobs.length;
  }

  /** Change la carte active et retire les ennemis / projectiles en cours. */
  setMap(map) {
    this.map = map;
    this.reset();
  }

  /** Retire tous les mobs et projectiles (nouvelle partie, saut de vague) sans score ni loot. */
  reset() {
    for (const mob of this.activeMobs) {
      const pool = this._mobPools.get(mob.type);
      pool?.release(mob);
    }
    this.activeMobs.length = 0;
    this._projectilePool.releaseAll();
    this.game.stats.activeEnemies = 0;
  }

  update(dt) {
    if (this.game.state !== GameState.PLAYING) return;

    const { player, physics } = this;

    // Mise à jour de tous les mobs actifs
    for (let i = this.activeMobs.length - 1; i >= 0; i--) {
      const mob = this.activeMobs[i];
      mob.update(dt, player, physics, this);
    }

    // Résolution des collisions mobs ↔ mobs (évite l'empilement)
    physics.resolveMobMobCollisions(this.activeMobs);

    // Râle aléatoire de monstre proche (sans allocation de tableau)
    this._groanTimer = (this._groanTimer ?? 3.0) - dt;
    if (this._groanTimer <= 0 && this.activeMobs.length > 0) {
      this._groanTimer = 2.5 + Math.random() * 4.0;
      const startIdx = Math.floor(Math.random() * this.activeMobs.length);
      for (let k = 0; k < this.activeMobs.length; k++) {
        const mob = this.activeMobs[(startIdx + k) % this.activeMobs.length];
        if (mob.isAlive) {
          const pos = { x: mob.body.x, y: mob.body.y, z: mob.body.z };
          this.emit('mob_groan', { position: pos, type: mob.type });
          this.game.emit('mob_groan', { position: pos, type: mob.type });
          break;
        }
      }
    }

    // Mise à jour des projectiles de cracheur
    this._updateProjectiles(dt);
  }

  _updateProjectiles(dt) {
    const { player, map } = this;
    const cs = map.cellSize;

    this._projectilePool.forEachActive((p) => {
      const u = p.userData;
      const step = u.speed * dt;
      p.position.addScaledVector(u.dir, step);
      u.traveled += step;

      // Dépassement de portée
      if (u.traveled >= u.range) {
        this._projectilePool.release(p);
        return;
      }

      // Collision avec le monde / obstacles
      const col = Math.floor(p.position.x / cs);
      const row = Math.floor(p.position.z / cs);
      const blockH = map.heightAtCell(col, row);
      if (blockH > p.position.y || p.position.y <= 0.1 || p.position.y >= map.ceilingHeight) {
        this.emit('spitter_impact', { position: p.position.clone() });
        this.game.emit('spitter_impact', { position: p.position.clone() });
        this._projectilePool.release(p);
        return;
      }

      // Collision avec le joueur (boîte / cylindre du joueur)
      const pb = player.body;
      const dx = p.position.x - pb.x;
      const dz = p.position.z - pb.z;
      const distSq = dx * dx + dz * dz;
      const hitRadius = pb.radius + u.radius;

      if (distSq < hitRadius * hitRadius) {
        if (p.position.y >= pb.y && p.position.y <= pb.y + pb.height) {
          player.takeDamage(u.damage, p.position);
          this.emit('spitter_impact', { position: p.position.clone() });
          this.game.emit('spitter_impact', { position: p.position.clone() });
          this._projectilePool.release(p);
          return;
        }
      }

      u.trailTimer = (u.trailTimer ?? 0) - dt;
      if (u.trailTimer <= 0) {
        u.trailTimer = 0.04;
        this.emit('spitter_trail', { position: p.position });
      }
    });
  }

  /**
   * Retourne les boîtes de debug des projectiles de cracheur actifs (F3).
   */
  getProjectileHitboxes() {
    const boxes = [];
    const size = new THREE.Vector3();
    this._projectilePool.forEachActive((p) => {
      const d = (p.userData?.radius || 0.2) * 2;
      size.set(d, d, d);
      const box = new THREE.Box3();
      box.setFromCenterAndSize(p.position, size);
      boxes.push({ box, color: 0x76ff03 });
    });
    return boxes;
  }

  /**
   * Retourne toutes les boîtes de debug des ennemis actifs et de leurs projectiles pour DebugOverlay (F3).
   */
  getAllHitboxes() {
    const boxes = [];
    for (const mob of this.activeMobs) {
      if (mob.isAlive) {
        boxes.push(...mob.getBoxes());
      }
    }
    boxes.push(...this.getProjectileHitboxes());
    return boxes;
  }
}
