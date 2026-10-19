import * as THREE from 'three';
import { ObjectPool } from '../core/ObjectPool.js';
import { Emitter, GameState } from '../core/Game.js';

const DEG = Math.PI / 180;
const FLASH_DURATION = 0.12;

// ───────────────────────────── Générateur de Spritesheets Pixel Art ─────────────────────────────

/**
 * Crée une spritesheet procédurale 4 colonnes × 3 lignes (64×64 pixels par frame = 256×192 total).
 * Ligne 0 : Marche (4 frames)
 * Ligne 1 : Attaque (4 frames)
 * Ligne 2 : Mort (4 frames)
 * @param {'normal'|'spitter'|'elite'|'boss'} type
 * @returns {THREE.CanvasTexture}
 */
function createEnemySpritesheet(type) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const palette = {
    normal: { skin: '#4a6844', dark: '#2e422a', clothes: '#3a2c20', clothDark: '#231a14', eye: '#ff2020', blood: '#781010' },
    spitter: { skin: '#5c3a6e', dark: '#382046', clothes: '#241829', clothDark: '#150e18', eye: '#76ff03', acid: '#76ff03', acidDark: '#39b54a' },
    elite: { skin: '#3b4d58', dark: '#232f38', clothes: '#1c2530', armor: '#88929a', eye: '#ff6d00', spike: '#d0d8e0' },
    boss: { skin: '#7a1818', dark: '#4a0c0c', clothes: '#260606', core: '#ff1744', eye: '#ffff00', horn: '#330808' },
  }[type];

  // Helper pour dessiner un rectangle de pixels dans la frame (frameX: 0..3, frameY: 0..2)
  const drawPixel = (fx, fy, x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(fx * 64 + x, fy * 64 + y, w, h);
  };

  for (let frameY = 0; frameY < 3; frameY++) {
    for (let frameX = 0; frameX < 4; frameX++) {
      const legBob = Math.sin((frameX / 4) * Math.PI * 2);
      const isDead = frameY === 2;
      const isAttacking = frameY === 1;

      if (!isDead) {
        // Ombre au sol
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(frameX * 64 + 32, frameY * 64 + 60, 16, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Corps / Tête
        const by = 24 + (isAttacking ? 2 : Math.abs(legBob) * 2);
        const bx = 26;

        // Jambes
        if (!isAttacking) {
          const l1 = Math.round(legBob * 4);
          const l2 = Math.round(-legBob * 4);
          drawPixel(frameX, frameY, 26, 44, 4, 14 + l1, palette.clothDark);
          drawPixel(frameX, frameY, 34, 44, 4, 14 + l2, palette.clothDark);
        } else {
          drawPixel(frameX, frameY, 25, 45, 5, 14, palette.clothDark);
          drawPixel(frameX, frameY, 34, 45, 5, 14, palette.clothDark);
        }

        // Torse
        drawPixel(frameX, frameY, bx, by, 12, 20, palette.clothes);
        drawPixel(frameX, frameY, bx + 2, by + 4, 8, 12, palette.dark);

        // Détails spécifiques
        if (type === 'elite') {
          // Épaulettes blindées
          drawPixel(frameX, frameY, bx - 3, by - 1, 6, 6, palette.armor);
          drawPixel(frameX, frameY, bx + 9, by - 1, 6, 6, palette.armor);
          drawPixel(frameX, frameY, bx - 2, by - 4, 2, 3, palette.spike);
          drawPixel(frameX, frameY, bx + 12, by - 4, 2, 3, palette.spike);
        } else if (type === 'spitter') {
          // Poche d'acide brillante sur la gorge
          const glow = frameX % 2 === 0 ? palette.acid : palette.acidDark;
          drawPixel(frameX, frameY, bx + 3, by + 6, 6, 8, glow);
        } else if (type === 'boss') {
          // Épaules massives et cornes
          drawPixel(frameX, frameY, bx - 6, by - 2, 8, 10, palette.skin);
          drawPixel(frameX, frameY, bx + 10, by - 2, 8, 10, palette.skin);
          drawPixel(frameX, frameY, bx + 4, by + 6, 4, 6, palette.core);
        }

        // Tête
        const hy = by - 14;
        const hx = bx + 1;
        drawPixel(frameX, frameY, hx, hy, 10, 12, palette.skin);
        drawPixel(frameX, frameY, hx + 1, hy + 1, 8, 4, palette.dark);

        // Yeux
        if (type === 'boss') {
          drawPixel(frameX, frameY, hx + 2, hy + 4, 2, 2, palette.eye);
          drawPixel(frameX, frameY, hx + 6, hy + 4, 2, 2, palette.eye);
          drawPixel(frameX, frameY, hx - 2, hy - 4, 3, 5, palette.horn);
          drawPixel(frameX, frameY, hx + 9, hy - 4, 3, 5, palette.horn);
        } else {
          drawPixel(frameX, frameY, hx + 2, hy + 4, 2, 2, palette.eye);
          drawPixel(frameX, frameY, hx + 6, hy + 4, 2, 2, palette.eye);
        }

        // Bras / Attaque
        if (isAttacking) {
          const lunge = frameX * 4;
          if (type === 'spitter') {
            // Bouche ouverte qui crache
            drawPixel(frameX, frameY, hx + 4, hy + 8, 4, 4, palette.acid);
            if (frameX >= 1) {
              drawPixel(frameX, frameY, 44 + lunge, hy + 8, 6, 6, palette.acid);
            }
          } else {
            // Coup de griffes / poings vers l'avant
            drawPixel(frameX, frameY, 38 + lunge, by + 4, 8, 6, palette.skin);
            drawPixel(frameX, frameY, 46 + lunge, by + 3, 4, 3, palette.blood || palette.eye);
          }
        } else {
          // Bras oscillants pendant la marche
          const a1 = Math.round(-legBob * 3);
          const a2 = Math.round(legBob * 3);
          drawPixel(frameX, frameY, bx - 3, by + 4 + a1, 3, 10, palette.skin);
          drawPixel(frameX, frameY, bx + 12, by + 4 + a2, 3, 10, palette.skin);
        }
      } else {
        // Animation de mort (chute et décomposition sur le sol)
        const progress = frameX; // 0, 1, 2, 3
        if (progress === 0) {
          // Revers en arrière
          drawPixel(frameX, frameY, 20, 30, 20, 16, palette.skin);
          drawPixel(frameX, frameY, 18, 22, 12, 10, palette.dark);
          drawPixel(frameX, frameY, 28, 46, 16, 8, palette.clothes);
        } else if (progress === 1) {
          // Chute à genoux
          drawPixel(frameX, frameY, 16, 38, 26, 12, palette.skin);
          drawPixel(frameX, frameY, 12, 32, 10, 8, palette.dark);
          drawPixel(frameX, frameY, 20, 48, 24, 6, palette.clothes);
        } else if (progress === 2) {
          // Étalé au sol
          drawPixel(frameX, frameY, 10, 48, 38, 8, palette.skin);
          drawPixel(frameX, frameY, 16, 44, 10, 6, palette.dark);
          drawPixel(frameX, frameY, 22, 50, 26, 6, palette.clothes);
        } else {
          // Puddle / carcasse finale
          drawPixel(frameX, frameY, 8, 52, 44, 5, palette.dark);
          drawPixel(frameX, frameY, 18, 50, 24, 4, type === 'spitter' ? palette.acidDark : '#441111');
        }
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

// ───────────────────────────── Projectile du Cracheur ─────────────────────────────

function createAcidTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 14);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.3, '#76ff03');
  grad.addColorStop(0.7, '#39b54a');
  grad.addColorStop(1, 'rgba(0, 80, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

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
  constructor({ type, config, baseTexture, game, weapons }) {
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

    // Sprite billboard avec texture dédiée (clone indépendant pour offset/repeat)
    this.texture = baseTexture.clone();
    this.texture.repeat.set(1 / 4, 1 / 3);
    this._setFrame(0, 0);

    const aspect = config.radius * 2.8;
    this.material = new THREE.SpriteMaterial({
      map: this.texture,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    this.sprite = new THREE.Sprite(this.material);
    this.sprite.scale.set(aspect, config.height, 1);
    this.sprite.userData.target = this;

    // Collider 3D cylindrique pour le raycast des tirs (aligné sur la hitbox 3D)
    const colliderGeo = new THREE.CylinderGeometry(config.radius, config.radius, config.height, 10);
    const colliderMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    });
    this.colliderMesh = new THREE.Mesh(colliderGeo, colliderMat);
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
    this.body.y = groundY;
    this.body.vy = 0;
    this.body.onGround = true;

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
    this.colliderMesh.updateMatrixWorld(true);
    this.sprite.updateMatrixWorld(true);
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
    physics.moveVertical(mb, dt, player.cfg.gravity);

    // Attaque au contact
    const contactRange = this.config.attackRange + pb.radius;
    if (dist <= contactRange) {
      if (this.attackCooldown <= 0) {
        this.state = 'ATTACK';
        this._setFrame(1, 1);
        player.takeDamage(this.config.damage * this.damageScale, mb);
        this.attackCooldown = 1 / this.config.attackRate;
      }
    }

    // Animation (marche / attaque)
    this.animTimer += dt;
    if (this.state === 'ATTACK') {
      // Animation d'attaque (0.3 s au total)
      const attackFrame = Math.min(3, Math.floor((this.animTimer * 10) % 4));
      this._setFrame(1, attackFrame);
      if (this.animTimer > 0.35) {
        this.state = 'WALK';
        this.animTimer = 0;
      }
    } else {
      // Animation de marche en boucle (cadencée selon la vitesse)
      const walkFrame = Math.floor(this.animTimer * (speed * 1.8)) % 4;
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
    this._textures = {
      normal: createEnemySpritesheet('normal'),
      spitter: createEnemySpritesheet('spitter'),
      elite: createEnemySpritesheet('elite'),
      boss: createEnemySpritesheet('boss'),
    };
    this._acidTexture = createAcidTexture();

    // Pool de mobs par type
    this._mobPools = new Map();
    for (const type of ['normal', 'spitter', 'elite', 'boss']) {
      this._mobPools.set(
        type,
        new ObjectPool({
          create: () =>
            new Enemy({
              type,
              config: this.config[type],
              baseTexture: this._textures[type],
              game,
              weapons,
            }),
          onAcquire: (mob) => {
            game.scene.add(mob.sprite);
            game.scene.add(mob.colliderMesh);
            weapons.addTarget(mob);
          },
          onRelease: (mob) => {
            game.scene.remove(mob.sprite);
            game.scene.remove(mob.colliderMesh);
            weapons.removeTarget(mob);
          },
          size: 8,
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

    const groundY = this.physics.groundHeight(x, z, mob.config.radius);
    mob.reset(x, z, groundY, scale);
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

    // Râle aléatoire de monstre proche
    this._groanTimer = (this._groanTimer ?? 3.0) - dt;
    if (this._groanTimer <= 0 && this.activeMobs.length > 0) {
      this._groanTimer = 2.5 + Math.random() * 4.0;
      const candidates = this.activeMobs.filter((m) => m.isAlive);
      if (candidates.length > 0) {
        const mob = candidates[Math.floor(Math.random() * candidates.length)];
        const pos = { x: mob.body.x, y: mob.body.y, z: mob.body.z };
        this.emit('mob_groan', { position: pos, type: mob.type });
        this.game.emit('mob_groan', { position: pos, type: mob.type });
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

      this.emit('spitter_trail', { position: p.position });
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
