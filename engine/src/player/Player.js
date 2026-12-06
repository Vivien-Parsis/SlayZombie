import * as THREE from 'three';
import { Emitter, GameState } from '../core/Game.js';

/**
 * Joueur FPS : vue (`PointerLockControls`), déplacements, saut unique, sprint + endurance,
 * santé, armure (réduction 50%) et indicateur de direction des dégâts.
 *
 * Les touches sont lues à chaque image dans `game.settings.bindings` (table de bindings
 * redéfinissable : `forward`, `backward`, `left`, `right`, `jump`, `sprint`, ...). Les boutons de
 * souris sont exposés sous les codes `Mouse0`, `Mouse1`, `Mouse2`.
 */
export class Player extends Emitter {
  /**
   * @param {object} options
   * @param {import('../core/Game.js').Game} options.game
   * @param {import('../world/Map.js').GameMap} options.map
   * @param {import('../world/Physics.js').Physics} options.physics
   * @param {object} options.config Contenu validé de `config/player.json`
   */
  constructor({ game, map, physics, config }) {
    super();
    this.game = game;
    this.map = map;
    this.physics = physics;
    this.cfg = config;

    /** Corps physique : pieds en `y`. */
    this.body = {
      x: 0,
      y: 0,
      z: 0,
      vy: 0,
      onGround: true,
      radius: config.radius,
      height: config.height,
    };
    this.vx = 0;
    this.vz = 0;

    this.maxHealth = config.maxHealth ?? 100;
    this.health = this.maxHealth;
    this.maxArmor = config.maxArmor ?? 100;
    this.armor = config.startArmor ?? 0;

    this.stamina = config.maxStamina;
    this.sprinting = false;
    this.exhausted = false;
    this._sinceSprint = Infinity;

    /** Posé par le système d'armes : pas de sprint en visant. */
    this.aiming = false;
    /** Multiplicateur de vitesse (boost). N'affecte pas la hauteur de saut. */
    this.speedMultiplier = 1;
    /** Invincibilité (boost) : aucun dégât reçu. */
    this.invincible = false;

    /** Recul visuel courant (rad) ajouté à la rotation de la caméra, résorbé progressivement. */
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this._recoilRate = 8;

    this.enemies = null;
    this.lastDamage = null;
    this._damageIndicatorTimer = 0;
    this._flashTimer = 0;

    this._keys = new Set();

    game.camera.rotation.order = 'YXZ';
    this.controls = {
      isLocked: false,
      pointerSpeed: game.settings.sensitivity ?? 1,
    };

    this._bindInput();
    game.on('update', (dt) => this.update(dt));
    game.on('newgame', () => this.reset());
    game.on('settings', (s) => {
      this.controls.pointerSpeed = s.sensitivity ?? 1;
    });
    game.on('state', ({ to }) => {
      if (to !== GameState.PLAYING) {
        this._keys.clear();
      }
    });

    this.reset();
  }

  setEnemies(enemies) {
    this.enemies = enemies;
  }

  /** Met à jour la carte active et replace le joueur à son nouveau point de départ. */
  setMap(map) {
    this.map = map;
    this.reset();
  }

  get isAlive() {
    return this.health > 0;
  }

  get position() {
    return this.body;
  }

  /** Box3 du joueur (hitbox de debug). */
  getBox(target = new THREE.Box3()) {
    const { x, y, z, radius, height } = this.body;
    return target.set(new THREE.Vector3(x - radius, y, z - radius), new THREE.Vector3(x + radius, y + height, z + radius));
  }

  /** Replace le joueur au point de départ de la carte et réinitialise ses états. */
  reset() {
    const { playerSpawn } = this.map;
    const b = this.body;
    b.x = playerSpawn.x;
    b.z = playerSpawn.z;
    b.y = this.physics.groundHeight(b.x, b.z, b.radius);
    b.vy = 0;
    b.onGround = true;
    this.vx = this.vz = 0;
    this.speedMultiplier = 1;
    this.invincible = false;
    this.health = this.maxHealth;
    this.armor = this.cfg.startArmor ?? 0;
    this.stamina = this.cfg.maxStamina;
    this.sprinting = false;
    this.exhausted = false;
    this._sinceSprint = Infinity;
    this._keys.clear();
    this.recoilPitch = this.recoilYaw = 0;
    this.lastDamage = null;
    this.game.camera.rotation.order = 'YXZ';
    this.game.camera.rotation.set(0, playerSpawn.angle, 0);
    this._syncCamera();
  }


  // ───────────────────────────── Entrées ─────────────────────────────

  _bindInput() {
    window.addEventListener('keydown', (e) => {
      if (this.game.state !== GameState.PLAYING) return;
      this._keys.add(e.code);
      if (e.key) this._keys.add(e.key.toLowerCase());
      if (e.code === this.game.settings.bindings.jump || e.code === 'Space') e.preventDefault();
    });

    window.addEventListener('keyup', (e) => {
      this._keys.delete(e.code);
      if (e.key) this._keys.delete(e.key.toLowerCase());
    });

    window.addEventListener('mousedown', (e) => {
      if (this.game.state === GameState.PLAYING) {
        this._keys.add(`Mouse${e.button}`);
        // Si le curseur a perdu le pointer lock pendant la partie, un clic le reverrouille
        if (document.pointerLockElement !== this.game.canvas) {
          try {
            this.game.canvas.requestPointerLock?.();
          } catch {}
        }
      }
    });

    window.addEventListener('mouseup', (e) => this._keys.delete(`Mouse${e.button}`));
    window.addEventListener('blur', () => this._keys.clear());

    // Visée à la souris directe et réactive
    document.addEventListener('mousemove', (e) => {
      if (this.game.state !== GameState.PLAYING) return;
      const isLocked = document.pointerLockElement === this.game.canvas || document.pointerLockElement === document.body;
      if (!isLocked) return;

      const sens = (this.game.settings.sensitivity ?? 1) * 0.0022;
      const cam = this.game.camera;

      cam.rotation.order = 'YXZ';
      cam.rotation.y -= e.movementX * sens;
      const limit = Math.PI / 2 - 0.05;
      cam.rotation.x = Math.max(-limit, Math.min(limit, cam.rotation.x - e.movementY * sens));
      cam.rotation.z = 0;
    });

    document.addEventListener('pointerlockchange', () => {
      this.controls.isLocked = document.pointerLockElement === this.game.canvas || document.pointerLockElement === document.body;
    });

    this.game.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** `true` si la touche associée à l'action est enfoncée (bindings utilisateur prioritaires). */
  isDown(action) {
    const bound = this.game.settings.bindings?.[action];
    if (bound) {
      if (this._keys.has(bound)) return true;
      if (bound.startsWith('Key') && this._keys.has(bound.slice(3).toLowerCase())) return true;
      return false;
    }

    // Uniquement en repli de sécurité si la table de bindings est absente :
    switch (action) {
      case 'forward':
        return (
          this._keys.has('KeyW') ||
          this._keys.has('KeyZ') ||
          this._keys.has('ArrowUp') ||
          this._keys.has('w') ||
          this._keys.has('z')
        );
      case 'backward':
        return (
          this._keys.has('KeyS') ||
          this._keys.has('ArrowDown') ||
          this._keys.has('s')
        );
      case 'left':
        return (
          this._keys.has('KeyA') ||
          this._keys.has('KeyQ') ||
          this._keys.has('ArrowLeft') ||
          this._keys.has('a') ||
          this._keys.has('q')
        );
      case 'right':
        return (
          this._keys.has('KeyD') ||
          this._keys.has('ArrowRight') ||
          this._keys.has('d')
        );
      case 'jump':
        return this._keys.has('Space');
      case 'sprint':
        return this._keys.has('ShiftLeft') || this._keys.has('ShiftRight');
      case 'fire':
        return this._keys.has('Mouse0');
      case 'aim':
        return this._keys.has('Mouse2');
      case 'reload':
        return this._keys.has('KeyR') || this._keys.has('r');
      default:
        return false;
    }
  }

  // ───────────────────────────── Simulation ─────────────────────────────

  update(dt) {
    const { cfg, body } = this;

    // Direction souhaitée dans le repère de la caméra (yaw uniquement)
    let ix = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
    let iz = (this.isDown('forward') ? 1 : 0) - (this.isDown('backward') ? 1 : 0);
    const len = Math.hypot(ix, iz);
    const moving = len > 0;
    if (moving) {
      ix /= len;
      iz /= len;
    }

    this._updateSprint(dt, moving);

    const yaw = this.game.camera.rotation.y;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const speed = cfg.moveSpeed * (this.sprinting ? cfg.sprintMultiplier : 1) * this.speedMultiplier;
    // avant = (-sin, -cos) ; droite = (cos, -sin)
    const targetX = (ix * cos - iz * sin) * speed;
    const targetZ = (-ix * sin - iz * cos) * speed;

    // Accélération vers la vitesse cible ; contrôle réduit en l'air (l'élan est conservé)
    const accel = cfg.groundAcceleration * (body.onGround ? 1 : cfg.airControl);
    const dvx = targetX - this.vx;
    const dvz = targetZ - this.vz;
    const dv = Math.hypot(dvx, dvz);
    const maxDv = accel * dt;
    if (dv <= maxDv) {
      this.vx = targetX;
      this.vz = targetZ;
    } else {
      this.vx += (dvx / dv) * maxDv;
      this.vz += (dvz / dv) * maxDv;
    }

    const { hitX, hitZ } = this.physics.moveHorizontal(body, this.vx * dt, this.vz * dt);
    if (hitX) this.vx = 0;
    if (hitZ) this.vz = 0;

    // Collisions joueur ↔ mobs (le joueur ne peut pas sauter par-dessus un mob)
    if (this.enemies?.activeMobs) {
      this.physics.collidePlayerWithMobs(body, this.enemies.activeMobs);
    }

    // Saut unique : uniquement au sol (pas de double saut)
    if (body.onGround && this.isDown('jump')) {
      body.vy = Math.sqrt(2 * cfg.gravity * cfg.jumpHeight);
      body.onGround = false;
    }
    this.physics.moveVertical(body, dt, cfg.gravity);

    // Maintien du blocage contre les mobs même en l'air / chute
    if (this.enemies?.activeMobs) {
      this.physics.collidePlayerWithMobs(body, this.enemies.activeMobs);
    }

    this._updateRecoil(dt);
    this._syncCamera();
  }

  // ───────────────────────────── Santé & Armure ─────────────────────────────

  /**
   * Encaisse des dégâts.
   * Règle de l'armure : si l'armure est active (> 0), 50% des dégâts sont absorbés par l'armure.
   * Calcule également la direction du coup reçu (par rapport à l'orientation de la caméra).
   * @param {number} amount Dégâts bruts
   * @param {{ x: number, y?: number, z: number }} [sourcePos] Position de la source du coup (mob ou projectile)
   * @returns {{ damage: number, healthDamage: number, armorAbsorb: number, dead: boolean }}
   */
  takeDamage(amount, sourcePos) {
    if (this.game.debug.invincible || this.invincible || this.health <= 0 || amount <= 0) {
      return { damage: 0, healthDamage: 0, armorAbsorb: 0, dead: false };
    }

    // Règle de réduction des dégâts : 50% absorbés par l'armure si disponible
    let armorAbsorb = 0;
    if (this.armor > 0) {
      armorAbsorb = Math.min(this.armor, amount * 0.5);
      this.armor -= armorAbsorb;
    }
    const healthDamage = amount - armorAbsorb;
    this.health = Math.max(0, this.health - healthDamage);

    // Calcul de la direction du coup reçu par rapport à la caméra
    let relativeAngle = 0;
    if (sourcePos) {
      const dx = sourcePos.x - this.body.x;
      const dz = sourcePos.z - this.body.z;
      const camYaw = this.game.camera.rotation.y;
      const angleToSource = Math.atan2(dx, -dz);
      relativeAngle = angleToSource - camYaw;
      while (relativeAngle > Math.PI) relativeAngle -= 2 * Math.PI;
      while (relativeAngle < -Math.PI) relativeAngle += 2 * Math.PI;
    }

    const dead = this.health <= 0;
    const payload = {
      amount,
      healthDamage,
      armorAbsorb,
      health: this.health,
      armor: this.armor,
      sourcePos,
      relativeAngle,
      dead,
    };

    this.lastDamage = payload;
    this.emit('damage', payload);
    this.game.emit('player_damage', payload);

    if (dead) {
      this.game.gameOver();
    }

    return payload;
  }

  /**
   * Soigne le joueur (sans dépasser `maxHealth`).
   * @param {number} amount
   * @returns {number} Quantité effectivement soignée
   */
  heal(amount) {
    const before = this.health;
    this.health = Math.min(this.maxHealth, this.health + Math.max(0, amount));
    return this.health - before;
  }

  /**
   * Ajoute de l'armure (sans dépasser `maxArmor`).
   * @param {number} amount
   * @returns {number} Quantité effectivement ajoutée
   */
  addArmor(amount) {
    const before = this.armor;
    this.armor = Math.min(this.maxArmor, this.armor + Math.max(0, amount));
    return this.armor - before;
  }



  /**
   * Impulsion de recul visuel (rad) : la caméra est poussée puis revient en douceur.
   * Sans effet si l'option d'accessibilité `disableVisualRecoil` est active.
   * Purement visuel : `Weapons` retire cet offset pour calculer la direction réelle du tir.
   * @param {number} pitch Vers le haut (> 0)
   * @param {number} yaw Latéral (signé)
   * @param {number} recovery Vitesse de retour (1/s)
   */
  applyRecoil(pitch, yaw, recovery) {
    if (this.game.settings.accessibility.disableVisualRecoil) return;
    const cam = this.game.camera;
    const limit = Math.PI / 2 - 0.01;
    const newX = Math.min(limit, cam.rotation.x + pitch);
    this.recoilPitch += newX - cam.rotation.x;
    cam.rotation.x = newX;
    cam.rotation.y += yaw;
    this.recoilYaw += yaw;
    this._recoilRate = recovery;
  }

  _updateRecoil(dt) {
    if (this.recoilPitch === 0 && this.recoilYaw === 0) return;
    const f = Math.exp(-this._recoilRate * dt);
    const cam = this.game.camera;
    const nextPitch = Math.abs(this.recoilPitch * f) < 1e-5 ? 0 : this.recoilPitch * f;
    const nextYaw = Math.abs(this.recoilYaw * f) < 1e-5 ? 0 : this.recoilYaw * f;
    cam.rotation.x += nextPitch - this.recoilPitch;
    cam.rotation.y += nextYaw - this.recoilYaw;
    this.recoilPitch = nextPitch;
    this.recoilYaw = nextYaw;
  }

  _updateSprint(dt, moving) {
    const { cfg } = this;
    const wants = this.isDown('sprint') && moving && !this.aiming && !this.exhausted && this.stamina > 0;
    this.sprinting = wants;

    if (wants) {
      this.stamina = Math.max(0, this.stamina - cfg.staminaDrain * dt);
      this._sinceSprint = 0;
      if (this.stamina === 0) {
        this.exhausted = true;
        this.sprinting = false;
      }
    } else {
      this._sinceSprint += dt;
      if (this._sinceSprint >= cfg.staminaRegenDelay) {
        this.stamina = Math.min(cfg.maxStamina, this.stamina + cfg.staminaRegen * dt);
      }
      if (this.exhausted && this.stamina >= cfg.staminaResume) this.exhausted = false;
    }
  }

  _syncCamera() {
    const { x, y, z } = this.body;
    this.game.camera.position.set(x, y + this.cfg.eyeHeight, z);
  }
}

