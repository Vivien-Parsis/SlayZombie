import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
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
    this.controls = new PointerLockControls(game.camera, game.canvas);
    this.controls.pointerSpeed = game.settings.sensitivity;

    this._buildDamageFeedback();
    this._bindInput();
    game.on('update', (dt) => this.update(dt));
    game.on('newgame', () => this.reset());
    game.on('settings', (s) => {
      this.controls.pointerSpeed = s.sensitivity;
    });
    game.on('state', ({ to }) => {
      if (to !== GameState.PLAYING) {
        this._keys.clear();
        this._hideDamageFeedback();
      }
    });

    this.reset();
  }

  setEnemies(enemies) {
    this.enemies = enemies;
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
    this._hideDamageFeedback();
    this.game.camera.rotation.set(0, playerSpawn.angle, 0);
    this._syncCamera();
    this._updateHudDisplay();
  }


  // ───────────────────────────── Entrées ─────────────────────────────

  _bindInput() {
    window.addEventListener('keydown', (e) => {
      if (this.game.state !== GameState.PLAYING) return;
      this._keys.add(e.code);
      if (e.code === this.game.settings.bindings.jump) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this._keys.delete(e.code));
    window.addEventListener('mousedown', (e) => {
      if (this.game.state === GameState.PLAYING) this._keys.add(`Mouse${e.button}`);
    });
    window.addEventListener('mouseup', (e) => this._keys.delete(`Mouse${e.button}`));
    window.addEventListener('blur', () => this._keys.clear());
    this.game.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** `true` si la touche associée à l'action (table de bindings) est enfoncée. */
  isDown(action) {
    return this._keys.has(this.game.settings.bindings[action]);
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
    this._updateDamageFeedback(dt);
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

    this._showDamageFeedback(relativeAngle);
    this._updateHudDisplay();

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
    this._updateHudDisplay();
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
    this._updateHudDisplay();
    return this.armor - before;
  }

  // ───────────────────────────── Indicateur de dégâts & HUD ─────────────────────────────

  _buildDamageFeedback() {
    const hudContainer = document.getElementById('hud');
    if (!hudContainer) return;

    // Flash rouge plein écran sur dégâts reçus
    const flash = document.createElement('div');
    flash.id = 'damage-flash';
    Object.assign(flash.style, {
      position: 'absolute',
      inset: '0',
      background: 'radial-gradient(ellipse at center, rgba(255, 0, 0, 0.1) 0%, rgba(200, 0, 0, 0.45) 100%)',
      pointerEvents: 'none',
      opacity: '0',
      transition: 'opacity 0.08s ease-out',
      zIndex: '3',
    });
    hudContainer.appendChild(flash);
    this._flashEl = flash;

    // Indicateur directionnel autour du viseur (flèche / arc rouge orienté)
    const indicatorWrapper = document.createElement('div');
    indicatorWrapper.id = 'damage-indicator-wrapper';
    Object.assign(indicatorWrapper.style, {
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: '120px',
      height: '120px',
      transform: 'translate(-50%, -50%)',
      pointerEvents: 'none',
      zIndex: '4',
      opacity: '0',
      transition: 'opacity 0.15s ease-out',
    });

    const indicatorArrow = document.createElement('div');
    indicatorArrow.id = 'damage-indicator-arrow';
    Object.assign(indicatorArrow.style, {
      position: 'absolute',
      left: '50%',
      top: '6px',
      width: '0',
      height: '0',
      borderLeft: '12px solid transparent',
      borderRight: '12px solid transparent',
      borderBottom: '20px solid #ff2222',
      filter: 'drop-shadow(0 0 8px rgba(255, 0, 0, 0.9))',
      transform: 'translateX(-50%)',
    });
    indicatorWrapper.appendChild(indicatorArrow);
    hudContainer.appendChild(indicatorWrapper);
    this._indicatorWrapper = indicatorWrapper;

    // Mini-HUD santé & armure rétro (en bas à gauche)
    const statusBox = document.createElement('div');
    statusBox.id = 'player-status-hud';
    Object.assign(statusBox.style, {
      position: 'absolute',
      bottom: '24px',
      left: '24px',
      background: 'rgba(12, 10, 8, 0.85)',
      border: '2px solid #4a3a2c',
      padding: '10px 16px',
      fontFamily: "'Courier New', Courier, monospace",
      fontSize: '16px',
      fontWeight: 'bold',
      color: '#fff',
      zIndex: '5',
      userSelect: 'none',
      pointerEvents: 'none',
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      boxShadow: '0 0 10px rgba(0,0,0,0.8)',
    });
    statusBox.innerHTML = `
      <div id="hud-health-line" style="display:flex; align-items:center; gap:8px;">
        <span style="color:#ff3333; width:22px;">PV</span>
        <div style="width:140px; height:12px; background:#221111; border:1px solid #ff3333;">
          <div id="hud-health-bar" style="width:100%; height:100%; background:#ff2222; transition:width 0.15s ease;"></div>
        </div>
        <span id="hud-health-val" style="color:#ff4444; min-width:36px; text-align:right;">100</span>
      </div>
      <div id="hud-armor-line" style="display:flex; align-items:center; gap:8px;">
        <span style="color:#3399ff; width:22px;">ARM</span>
        <div style="width:140px; height:12px; background:#111822; border:1px solid #3399ff;">
          <div id="hud-armor-bar" style="width:0%; height:100%; background:#3399ff; transition:width 0.15s ease;"></div>
        </div>
        <span id="hud-armor-val" style="color:#44aaff; min-width:36px; text-align:right;">0</span>
      </div>
    `;
    hudContainer.appendChild(statusBox);
    this._statusBox = statusBox;
  }

  _showDamageFeedback(relativeAngle) {
    if (this._flashEl && !this.game.settings.accessibility.reduceFlashes) {
      this._flashEl.style.opacity = '1';
      this._flashTimer = 0.35;
    }

    if (this._indicatorWrapper) {
      // Rotation de l'indicateur selon l'angle relatif (0 rad = droit devant = flèche vers le haut)
      const deg = relativeAngle * (180 / Math.PI);
      this._indicatorWrapper.style.transform = `translate(-50%, -50%) rotate(${deg}deg)`;
      this._indicatorWrapper.style.opacity = '1';
      this._damageIndicatorTimer = 1.0; // s'estompe en 1 s
    }
  }

  _updateDamageFeedback(dt) {
    if (this._flashTimer > 0) {
      this._flashTimer -= dt;
      if (this._flashTimer <= 0 && this._flashEl) {
        this._flashEl.style.opacity = '0';
      }
    }

    if (this._damageIndicatorTimer > 0) {
      this._damageIndicatorTimer -= dt;
      if (this._indicatorWrapper) {
        if (this._damageIndicatorTimer <= 0) {
          this._indicatorWrapper.style.opacity = '0';
        } else {
          // Atténuation progressive au cours de la seconde
          this._indicatorWrapper.style.opacity = String(Math.max(0, this._damageIndicatorTimer));
        }
      }
    }
  }

  _hideDamageFeedback() {
    if (this._flashEl) this._flashEl.style.opacity = '0';
    if (this._indicatorWrapper) this._indicatorWrapper.style.opacity = '0';
    this._flashTimer = 0;
    this._damageIndicatorTimer = 0;
  }

  _updateHudDisplay() {
    const healthVal = document.getElementById('hud-health-val');
    const healthBar = document.getElementById('hud-health-bar');
    const armorVal = document.getElementById('hud-armor-val');
    const armorBar = document.getElementById('hud-armor-bar');

    if (healthVal) healthVal.textContent = Math.ceil(this.health);
    if (healthBar) healthBar.style.width = `${Math.max(0, Math.min(100, (this.health / this.maxHealth) * 100))}%`;
    if (armorVal) armorVal.textContent = Math.ceil(this.armor);
    if (armorBar) armorBar.style.width = `${Math.max(0, Math.min(100, (this.armor / this.maxArmor) * 100))}%`;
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

