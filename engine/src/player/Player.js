import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { GameState } from '../core/Game.js';

/**
 * Joueur FPS : vue (`PointerLockControls`), déplacements, saut unique, sprint + endurance.
 *
 * Les touches sont lues à chaque image dans `game.settings.bindings` (table de bindings
 * redéfinissable : `forward`, `backward`, `left`, `right`, `jump`, `sprint`, ...). Les boutons de
 * souris sont exposés sous les codes `Mouse0`, `Mouse1`, `Mouse2`.
 *
 * Le pointer lock est géré par `Game` ; `PointerLockControls` n'en est que le contrôleur de vue
 * (il suit l'état du verrou sur le canvas).
 *
 * Propriétés utiles aux autres systèmes : `aiming` (posé par Weapons.js : bloque le sprint),
 * `speedMultiplier` (boost de vitesse), `stamina`, `sprinting`, `onGround`.
 */
export class Player {
  /**
   * @param {object} options
   * @param {import('../core/Game.js').Game} options.game
   * @param {import('../world/Map.js').GameMap} options.map
   * @param {import('../world/Physics.js').Physics} options.physics
   * @param {object} options.config Contenu validé de `config/player.json`
   */
  constructor({ game, map, physics, config }) {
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

    this.stamina = config.maxStamina;
    this.sprinting = false;
    this.exhausted = false;
    this._sinceSprint = Infinity;

    /** Posé par le système d'armes : pas de sprint en visant. */
    this.aiming = false;
    /** Multiplicateur de vitesse (boost). N'affecte pas la hauteur de saut. */
    this.speedMultiplier = 1;

    /** Recul visuel courant (rad) ajouté à la rotation de la caméra, résorbé progressivement. */
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this._recoilRate = 8;

    this._keys = new Set();

    game.camera.rotation.order = 'YXZ';
    this.controls = new PointerLockControls(game.camera, game.canvas);
    this.controls.pointerSpeed = game.settings.sensitivity;

    this._bindInput();
    game.on('update', (dt) => this.update(dt));
    game.on('newgame', () => this.reset());
    game.on('settings', (s) => {
      this.controls.pointerSpeed = s.sensitivity;
    });
    game.on('state', ({ to }) => {
      if (to !== GameState.PLAYING) this._keys.clear();
    });

    this.reset();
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
    this.stamina = this.cfg.maxStamina;
    this.sprinting = false;
    this.exhausted = false;
    this._sinceSprint = Infinity;
    this._keys.clear();
    this.recoilPitch = this.recoilYaw = 0;
    this.game.camera.rotation.set(0, playerSpawn.angle, 0);
    this._syncCamera();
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

    // Saut unique : uniquement au sol (pas de double saut)
    if (body.onGround && this.isDown('jump')) {
      body.vy = Math.sqrt(2 * cfg.gravity * cfg.jumpHeight);
      body.onGround = false;
    }
    this.physics.moveVertical(body, dt, cfg.gravity);

    this._updateRecoil(dt);
    this._syncCamera();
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
