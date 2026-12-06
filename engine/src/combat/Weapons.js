import * as THREE from 'three';
import { Emitter, GameState } from '../core/Game.js';
import { ObjectPool } from '../core/ObjectPool.js';
import { WEAPON_IDS } from '../core/ConfigLoader.js';
import { createWeaponViewmodelTexture } from '../../sprite/WeaponSprites.js';

const DEG = Math.PI / 180;
/** Délai minimal (s) entre deux changements d'arme à la molette (trackpads). */
const WHEEL_COOLDOWN_S = 0.12;
/** Fenêtre (s) pendant laquelle un clic « semi-auto » trop tôt reste mémorisé. */
const FIRE_BUFFER_S = 0.12;
/** Délai (s) entre deux « clic à vide ». */
const EMPTY_CLICK_S = 0.3;
/** Position centrée style Doom 1/2 du sprite d'arme dans le repère caméra. */
const SPRITE_HIP = new THREE.Vector3(0, -0.32, -0.6);
const SPRITE_AIM = new THREE.Vector3(0, -0.23, -0.6);
const SPRITE_SIZE = 0.58;
const SPRITE_KICK_Z = 0.08;
const SPRITE_KICK_Y = 0.055;
const SPRITE_KICK_DECAY = 14;
const ZOOM_SPEED = 12;
const ROCKET_HIT_PUSHBACK = 0.05;

const ROCKET_BOX_SIZE = new THREE.Vector3(0.24, 0.24, 0.48);
const BULLET_IMPACT_SIZE = new THREE.Vector3(0.22, 0.22, 0.22);
const BULLET_STEP_SIZE = new THREE.Vector3(0.12, 0.12, 0.12);
const DEBUG_BULLET_DURATION = 0.45;
const DEBUG_EXPLOSION_DURATION = 0.4;



/**
 * Système d'armes : tir hitscan (pistolet, fusil d'assaut), plombs multiples (pompe), roquette avec
 * dégâts de zone (lance-roquettes), cadence, rechargement, changement d'arme (molette), visée
 * (clic droit, zoom FOV), déblocage par arme, dispersion dynamique et recul visuel.
 *
 * Cibles : tout objet enregistré via `addTarget` — `{ mesh: THREE.Mesh, hitRadius?: number,
 * takeDamage(amount, info) }`. `Enemies.js` (phase 4) utilisera la même interface.
 *
 * Dispersion (degrés, demi-angle du cône) : `(baseSpread + chaleur) × modificateurs`, où la chaleur
 * augmente de `spreadPerShot` à chaque tir (plafonnée par `maxSpread`) et se résorbe de
 * `spreadRecovery`/s. Modificateurs : air > sprint > déplacement, puis visée.
 * Le recul visuel (caméra + sprite) n'influence jamais la direction réelle du tir.
 *
 * Événements : `fire`, `hit` ({ target, damage, point }), `reload`, `reloaded`, `switch`, `unlock`,
 * `empty`.
 */
export class Weapons extends Emitter {
  /**
   * @param {object} options
   * @param {import('../core/Game.js').Game} options.game
   * @param {import('../player/Player.js').Player} options.player
   * @param {import('../player/Inventory.js').Inventory} options.inventory
   * @param {import('../world/Map.js').GameMap} options.map
   * @param {object} options.config Contenu validé de `config/weapons.json`
   */
  constructor({ game, player, inventory, map, physics, config }) {
    super();
    this.game = game;
    this.player = player;
    this.inventory = inventory;
    this.map = map;
    this.physics = physics || player.physics;
    this.config = config;

    /** Multiplicateurs temporaires (boosts, phase 5). */
    this.damageMultiplier = 1;
    this.fireRateMultiplier = 1;

    this.unlocked = new Set();
    this.currentId = WEAPON_IDS[0];
    this.aiming = false;

    this._heat = 0;
    this._cooldown = 0;
    this._switchTimer = 0;
    this._reloading = false;
    this._reloadElapsed = 0;
    this._fireBuffer = 0;
    this._emptyTimer = 0;
    this._prevFire = false;
    this._prevReload = false;
    this._lastWheel = -Infinity;
    this._zoom = 1;
    this._aimLerp = 0;
    this._bobPhase = 0;
    this._bobAmp = 0;
    this._kick = 0;
    this._displayId = this.currentId;

    this._targets = new Set();
    this._rayObjects = [];
    this._rayDirty = true;
    this._worldMeshes = map.group.children.filter((o) => o.isMesh);
    this._raycaster = new THREE.Raycaster();
    this._raycaster.layers.enable(1); // Inclut les colliders cylindriques des ennemis (layer 1)
    this._origin = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._quat = new THREE.Quaternion();

    this._debugBullets = [];
    this._debugExplosions = [];

    this._buildFx();
    this._buildSprite();

    game.on('update', (dt) => this.update(dt));
    game.on('newgame', () => this.reset());
    game.on('state', ({ to }) => {
      if (this.sprite) {
        this.sprite.visible = to === GameState.PLAYING || to === GameState.PAUSED;
      }
      if (to !== GameState.PLAYING) this._onLeavePlaying();
    });
    game.on('debug', ({ action }) => {
      if (action === 'giveAmmo') this.debugGiveAll();
    });
    window.addEventListener('wheel', (e) => this._onWheel(e), { passive: true });
    window.addEventListener('keydown', (e) => {
      if (this.game.state !== GameState.PLAYING) return;
      // Sélection directe des armes (compatible AZERTY &, é, ", ', ( et QWERTY 1 à 5)
      const digitMap = {
        Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4,
        Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3, Numpad5: 4,
        '&': 0, 'é': 1, '"': 2, '\'': 3, '(': 4,
        '1': 0, '2': 1, '3': 2, '4': 3, '5': 4,
      };
      const idx = digitMap[e.code] ?? (e.key ? digitMap[e.key] : undefined);
      if (idx !== undefined && idx < WEAPON_IDS.length) {
        const targetId = WEAPON_IDS[idx];
        if (this.unlocked.has(targetId) && targetId !== this.currentId) {
          this.select(targetId);
        }
      }
    });

    this.reset();
  }

  // ───────────────────────────── État ─────────────────────────────

  get weapon() {
    return this.config.weapons[this.currentId];
  }

  get reloading() {
    return this._reloading;
  }

  /** Progression du rechargement (0..1). */
  get reloadProgress() {
    return this._reloading ? Math.min(1, this._reloadElapsed / this.weapon.reloadTime) : 0;
  }

  isUnlocked(id) {
    return this.unlocked.has(id);
  }

  /** Armes débloquées dans l'ordre de la config. */
  get unlockedIds() {
    return WEAPON_IDS.filter((id) => this.unlocked.has(id));
  }

  /** `true` si au moins une arme débloquée utilise ce type de munitions (les autres ne drop pas). */
  isAmmoUnlocked(ammoType) {
    return this.unlockedIds.some((id) => this.config.weapons[id].ammoType === ammoType);
  }

  /** Nouvelle partie : seul le pistolet est débloqué, inventaire remis à zéro. */
  reset() {
    this.inventory.reset();
    this.damageMultiplier = 1;
    this.fireRateMultiplier = 1;
    this.unlocked.clear();
    for (const id of WEAPON_IDS) {
      if (this.config.weapons[id].startUnlocked) this.unlock(id);
    }
    if (this.unlocked.size === 0) this.unlock(WEAPON_IDS[0]);
    this.currentId = this.unlocked.has('pistol') ? 'pistol' : this.unlockedIds[0];
    this._displayId = this.currentId;
    this._heat = 0;
    this._cooldown = 0;
    this._switchTimer = 0;
    this._cancelReload();
    this._clearTransient();
    this._onLeavePlaying();
    this._applySprite(this.currentId);
  }

  /**
   * Débloque une arme. Par défaut, la donne avec son chargeur plein et `unlockAmmo` munitions en réserve.
   * @param {string} id
   * @param {{ give?: boolean }} [options]
   */
  unlock(id, { give = true } = {}) {
    const w = this.config.weapons[id];
    if (!w) return false;
    const isNew = !this.unlocked.has(id);
    this.unlocked.add(id);
    if (give && isNew) {
      this.inventory.addAmmo(w.ammoType, w.unlockAmmo);
      this.inventory.fillMagazine(id);
    }
    if (isNew) this.emit('unlock', { id });
    return isNew;
  }

  /** Outil de debug : débloque toutes les armes, chargeurs et réserves pleins. */
  debugGiveAll() {
    for (const id of WEAPON_IDS) {
      this.unlock(id, { give: false });
      this.inventory.fillMagazine(id);
    }
    for (const type of Object.keys(this.config.ammo)) {
      this.inventory.addAmmo(type, this.inventory.maxReserve(type));
    }
  }

  _onLeavePlaying() {
    this._prevFire = false;
    this._prevReload = false;
    this._fireBuffer = 0;
    this.aiming = false;
    this.player.aiming = false;
    this._aimLerp = 0;
    this._bobAmp = 0;
    this._zoom = 1;
    this.game.setZoom(1);
  }

  // ───────────────────────────── Sélection ─────────────────────────────

  /** Sélectionne une arme débloquée. @returns {boolean} */
  select(id) {
    if (id === this.currentId || !this.unlocked.has(id)) return false;
    this._cancelReload();
    this.currentId = id;
    this._heat = 0;
    this._cooldown = 0;
    this._fireBuffer = 0;
    this._switchTimer = this.config.switchTime;
    this.emit('switch', { id });
    return true;
  }

  /** Arme suivante (`dir` = 1) ou précédente (`dir` = -1) parmi les armes débloquées. */
  cycle(dir) {
    const ids = this.unlockedIds;
    if (ids.length < 2) return;
    const i = ids.indexOf(this.currentId);
    this.select(ids[(i + dir + ids.length) % ids.length]);
  }

  _onWheel(e) {
    if (this.game.state !== GameState.PLAYING || e.deltaY === 0) return;
    const now = performance.now() / 1000;
    if (now - this._lastWheel < WHEEL_COOLDOWN_S) return;
    this._lastWheel = now;
    this.cycle(e.deltaY > 0 ? 1 : -1);
  }

  // ───────────────────────────── Dispersion ─────────────────────────────

  /** Dispersion actuelle (degrés, demi-angle du cône), modificateurs inclus. */
  get currentSpread() {
    const w = this.weapon;
    const m = this.config.spread;
    const { player } = this;
    let mod = 1;
    if (!player.body.onGround) mod = m.airSpreadMultiplier;
    else if (player.sprinting) mod = m.sprintSpreadMultiplier;
    else if (Math.hypot(player.vx, player.vz) > m.moveSpeedThreshold) mod = m.moveSpreadMultiplier;
    if (this.aiming) mod *= m.aimSpreadMultiplier;
    return (w.baseSpread + this._heat) * mod;
  }

  /** Calcule la base de visée (sans recul visuel) : avant, droite, haut. */
  _computeAimBasis() {
    const cam = this.game.camera;
    this._euler.set(cam.rotation.x - this.player.recoilPitch, cam.rotation.y - this.player.recoilYaw, 0);
    this._quat.setFromEuler(this._euler);
    this._fwd.set(0, 0, -1).applyQuaternion(this._quat);
    this._right.set(1, 0, 0).applyQuaternion(this._quat);
    this._up.set(0, 1, 0).applyQuaternion(this._quat);
  }

  /** Direction de tir aléatoire dans un cône uniforme de demi-angle `spreadDeg` (vers `this._dir`). */
  _spreadDirection(spreadDeg) {
    const r = Math.tan(spreadDeg * DEG) * Math.sqrt(Math.random());
    const a = Math.random() * Math.PI * 2;
    return this._dir
      .copy(this._fwd)
      .addScaledVector(this._right, Math.cos(a) * r)
      .addScaledVector(this._up, Math.sin(a) * r)
      .normalize();
  }

  // ───────────────────────────── Cibles & raycast ─────────────────────────────

  /** Met à jour la carte active pour les raycasts d'armes et de roquettes. */
  setMap(map) {
    this.map = map;
    this._worldMeshes = map.group.children.filter((o) => o.isMesh);
    this._rayDirty = true;
    this._clearTransient();
  }

  addTarget(target) {
    this._targets.add(target);
    target.mesh.userData.target = target;
    this._rayDirty = true;
  }

  removeTarget(target) {
    this._targets.delete(target);
    this._rayDirty = true;
  }

  _rayList() {
    if (this._rayDirty) {
      this._rayObjects = [...this._worldMeshes];
      for (const t of this._targets) this._rayObjects.push(t.mesh);
      this._rayDirty = false;
    }
    return this._rayObjects;
  }

  /** Premier impact le long du rayon (monde + cibles). */
  _cast(origin, dir, far) {
    for (const t of this._targets) {
      const m = t.mesh;
      if (m && !m.matrixAutoUpdate) {
        m.updateMatrix();
        m.matrixWorld.copy(m.matrix);
      }
    }
    this._raycaster.set(origin, dir);
    this._raycaster.far = far;
    this._raycaster.camera = this.game.camera;
    return this._raycaster.intersectObjects(this._rayList(), false)[0] ?? null;
  }

  // ───────────────────────────── Boucle ─────────────────────────────

  update(dt) {
    const { player } = this;
    const w = this.weapon;

    this._cooldown = Math.max(0, this._cooldown - dt);
    this._emptyTimer = Math.max(0, this._emptyTimer - dt);
    this._fireBuffer = Math.max(0, this._fireBuffer - dt);
    this._heat = Math.max(0, this._heat - w.spreadRecovery * dt);
    this._kick = Math.max(0, this._kick - this._kick * SPRITE_KICK_DECAY * dt - 0.001);

    const prevSwitch = this._switchTimer;
    this._switchTimer = Math.max(0, this._switchTimer - dt);
    if (prevSwitch > 0 && this._switchTimer === 0) this._displayId = this.currentId;

    this.aiming = player.isDown('aim');
    player.aiming = this.aiming;

    // Entrées (front montant pour semi-auto et rechargement)
    const fireDown = player.isDown('fire');
    if (fireDown && !this._prevFire) this._fireBuffer = FIRE_BUFFER_S;
    this._prevFire = fireDown;
    const reloadDown = player.isDown('reload');
    const reloadPressed = reloadDown && !this._prevReload;
    this._prevReload = reloadDown;

    if (this._reloading) {
      this._reloadElapsed += dt;
      if (this._reloadElapsed >= w.reloadTime) this._finishReload();
    } else if (reloadPressed) {
      this.startReload();
    }

    const ready = this._cooldown <= 0 && this._switchTimer <= 0 && !this._reloading;
    const wantsFire = w.automatic ? fireDown : this._fireBuffer > 0;
    if (ready && wantsFire) this._tryFire();

    // Rechargement automatique quand le chargeur est vide
    if (!this._reloading && this._switchTimer <= 0 && this._cooldown <= 0 && this.inventory.magazine(this.currentId) === 0) {
      this.startReload();
    }

    this._updateZoom(dt);
    this._updateProjectiles(dt);
    this._updateFx(dt);
    this._updateSprite(dt);

    for (let i = this._debugBullets.length - 1; i >= 0; i--) {
      const b = this._debugBullets[i];
      b.life -= dt;
      if (b.life <= 0) this._debugBullets.splice(i, 1);
    }
    for (let i = this._debugExplosions.length - 1; i >= 0; i--) {
      const ex = this._debugExplosions[i];
      ex.life -= dt;
      if (ex.life <= 0) this._debugExplosions.splice(i, 1);
    }
  }

  // ───────────────────────────── Tir ─────────────────────────────

  _tryFire() {
    const { inventory } = this;
    if (inventory.magazine(this.currentId) <= 0) {
      this._fireBuffer = 0;
      if (this._emptyTimer <= 0) {
        this._emptyTimer = EMPTY_CLICK_S;
        this.emit('empty', { id: this.currentId });
      }
      if (!this.startReload()) return;
      return;
    }
    this._fire();
  }

  _fire() {
    const w = this.weapon;
    const { player } = this;
    this.inventory.consume(this.currentId);
    this._fireBuffer = 0;
    this._cooldown = 1 / (w.fireRate * this.fireRateMultiplier);

    const spread = this.currentSpread;
    this._heat = Math.min(this._heat + w.spreadPerShot, Math.max(0, w.maxSpread - w.baseSpread));

    this._computeAimBasis();
    this._origin.copy(this.game.camera.position);

    if (w.projectileSpeed > 0) {
      this._spawnRocket(this._spreadDirection(spread));
    } else {
      for (let i = 0; i < w.pellets; i++) this._hitscan(this._spreadDirection(spread));
    }

    // Recul visuel (caméra + sprite), désactivable via l'option d'accessibilité
    if (!this.game.settings.accessibility.disableVisualRecoil) {
      player.applyRecoil(w.recoilPitch * DEG, (Math.random() * 2 - 1) * w.recoilYaw * DEG, w.recoilRecovery);
      this._kick = 1;
    }
    this.emit('fire', { id: this.currentId, spread });
  }

  _hitscan(dir) {
    const w = this.weapon;
    const origin = this._origin.clone();
    const hit = this._cast(this._origin, dir, w.range);
    const endPoint = hit ? hit.point.clone() : origin.clone().addScaledVector(dir, w.range);
    const target = hit?.object?.userData?.target ?? null;

    // Enregistrement de la balle pour le mode debug (hitbox et tracer)
    this._debugBullets.push({
      start: origin,
      end: endPoint,
      dir: dir.clone(),
      hit: !!hit,
      target,
      life: DEBUG_BULLET_DURATION,
      maxLife: DEBUG_BULLET_DURATION,
    });
    if (this._debugBullets.length > 64) this._debugBullets.shift();

    if (!hit) return;
    if (target) {
      const baseDamage = w.damage * this.damageMultiplier;
      const res = target.takeDamage(baseDamage, { point: hit.point, weapon: this.currentId, explosion: false });
      const damage = res?.damage ?? baseDamage;
      const headshot = res?.headshot ?? false;
      this.emit('hit', { target, damage, point: hit.point, headshot });
      this._spawnHitParticles(hit.point, dir, true, headshot);
    } else {
      this.emit('world_hit', { point: hit.point, dir });
      this._spawnHitParticles(hit.point, dir, false, false);
    }
  }

  // ───────────────────────────── Rechargement ─────────────────────────────

  /** Démarre le rechargement. @returns {boolean} `false` si impossible */
  startReload() {
    if (this._reloading || this._switchTimer > 0) return false;
    if (!this.inventory.canReload(this.currentId)) return false;
    this._reloading = true;
    this._reloadElapsed = 0;
    this.emit('reload', { id: this.currentId });
    return true;
  }

  _finishReload() {
    this._reloading = false;
    this.inventory.reload(this.currentId);
    this.emit('reloaded', { id: this.currentId });
  }

  _cancelReload() {
    this._reloading = false;
    this._reloadElapsed = 0;
  }

  // ───────────────────────────── Visée ─────────────────────────────

  _updateZoom(dt) {
    const target = this.aiming ? this.weapon.aimZoom : 1;
    if (this._zoom === target) return;
    const next = this._zoom + (target - this._zoom) * Math.min(1, dt * ZOOM_SPEED);
    this._zoom = Math.abs(next - target) < 0.002 ? target : next;
    this.game.setZoom(this._zoom);
  }

  // ───────────────────────────── Roquettes & explosions ─────────────────────────────

  _spawnRocket(dir) {
    const r = this._rockets.acquire(this._origin, dir);
    if (!r) return;
  }

  _updateProjectiles(dt) {
    const w = this.config.weapons.launcher;
    this._rockets.forEachActive((r) => {
      const step = w.projectileSpeed * dt;
      const hit = this._cast(r.position, r.userData.dir, step);
      if (hit) {
        const p = hit.point.clone().addScaledVector(r.userData.dir, -ROCKET_HIT_PUSHBACK);
        this._rockets.release(r);
        this._explode(p);
        return;
      }
      r.position.addScaledVector(r.userData.dir, step);
      r.userData.traveled += step;
      if (r.userData.traveled >= w.range) {
        this._rockets.release(r);
        this._explode(r.position);
      }
    });
  }

  /** Explosion : dégâts de zone décroissants avec la distance, effet visuel. */
  _explode(center) {
    const w = this.config.weapons.launcher;
    const radius = w.explosionRadius;
    this._debugExplosions.push({
      center: center.clone(),
      radius,
      life: DEBUG_EXPLOSION_DURATION,
      maxLife: DEBUG_EXPLOSION_DURATION,
    });
    if (this._debugExplosions.length > 16) this._debugExplosions.shift();

    this.emit('explosion', { center, radius });
    this.game.emit('weapon_explosion', { center, radius });
    this._spawnFx(center, 0xff9a30, 0.3, 0.35, radius, 0.7);

    // Débris de roquette propulsés vers l'extérieur qui retombent au sol
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 4;
      const vx = Math.cos(angle) * speed;
      const vy = 2.5 + Math.random() * 3.5;
      const vz = Math.sin(angle) * speed;
      this._fxPool.acquire(
        center,
        Math.random() < 0.5 ? 0xff7043 : 0xffb74d,
        0.06,
        0.5 + Math.random() * 0.4,
        0.06,
        1,
        vx,
        vy,
        vz,
        18,
      );
    }

    for (const t of this._targets) {
      const d = Math.max(0, t.mesh.position.distanceTo(center) - (t.hitRadius ?? 0.5));
      if (d >= radius) continue;
      const damage = w.damage * this.damageMultiplier * (1 - d / radius);
      t.takeDamage(damage, { point: center, weapon: 'launcher', explosion: true });
      this.emit('hit', { target: t, damage, point: center });
    }
  }

  // ───────────────────────────── FX ─────────────────────────────

  _buildFx() {
    const geo = new THREE.SphereGeometry(1, 8, 6);
    this._fxPool = new ObjectPool({
      create: () => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, fog: false }));
        m.visible = false;
        this.game.scene.add(m);
        return m;
      },
      onAcquire: (m, pos, color, size, life, growTo, opacity, vx = 0, vy = 0, vz = 0, gravity = 0) => {
        m.position.copy(pos);
        m.material.color.setHex(color);
        m.material.opacity = opacity;
        m.scale.setScalar(size);
        m.userData = {
          life,
          max: life,
          size,
          growTo,
          opacity,
          vx,
          vy,
          vz,
          gravity,
          onGround: false,
        };
        m.visible = true;
      },
      onRelease: (m) => {
        m.visible = false;
      },
      size: 48,
      maxSize: 200,
    });

    const rocketGeo = new THREE.BoxGeometry(0.12, 0.12, 0.45);
    const rocketMat = new THREE.MeshBasicMaterial({ color: 0xffa040, fog: false });
    this._rockets = new ObjectPool({
      create: () => {
        const m = new THREE.Mesh(rocketGeo, rocketMat);
        m.visible = false;
        m.userData = { dir: new THREE.Vector3(), traveled: 0 };
        this.game.scene.add(m);
        return m;
      },
      onAcquire: (m, origin, dir) => {
        m.position.copy(origin).addScaledVector(dir, 0.3);
        m.userData.dir.copy(dir);
        m.userData.traveled = 0;
        m.lookAt(m.position.clone().add(dir));
        m.visible = true;
      },
      onRelease: (m) => {
        m.visible = false;
      },
      size: 4,
      maxSize: 16,
    });
  }

  /**
   * Particules d'impact de tir :
   * - Petites étincelles ou sang projetés
   * - Soumis à la gravité, tombent et atterrissent au sol
   * - Durée de vie courte (~0.5s à ~0.8s) au lieu des anciennes sphères statiques de 6 secondes
   */
  _spawnHitParticles(pos, dir, isMonster, headshot) {
    const count = isMonster ? (headshot ? 6 : 4) : 3;
    const baseColor = isMonster ? (headshot ? 0xffff00 : 0xd32f2f) : 0xffb74d;

    for (let i = 0; i < count; i++) {
      // Rebondit légèrement à l'opposé de la trajectoire de la balle avec dispersion
      const spreadX = (Math.random() - 0.5) * 2.4 - (dir ? dir.x * 1.6 : 0);
      const spreadY = 1.0 + Math.random() * 2.6; // impulsion vers le haut
      const spreadZ = (Math.random() - 0.5) * 2.4 - (dir ? dir.z * 1.6 : 0);
      const life = 0.45 + Math.random() * 0.35; // 0.45s à 0.8s
      const size = (isMonster ? 0.05 : 0.035) + Math.random() * 0.02;
      const color = isMonster && !headshot && Math.random() < 0.4 ? 0x880e4f : baseColor;

      this._fxPool.acquire(
        pos,
        color,
        size,
        life,
        size,
        1,
        spreadX,
        spreadY,
        spreadZ,
        16, // Gravité (m/s²) : chute vers le sol
      );
    }
  }

  /** Rétrocompatibilité : redirige vers _spawnHitParticles. */
  _spawnMark(pos, color, size, life) {
    this._spawnHitParticles(pos, null, false, false);
  }

  _spawnFx(pos, color, size, life, growTo, opacity) {
    this._fxPool.acquire(pos, color, size, life, growTo, opacity);
  }

  _updateFx(dt) {
    const physics = this.physics || this.player.physics;

    this._fxPool.forEachActive((m) => {
      const u = m.userData;
      u.life -= dt;
      if (u.life <= 0) {
        this._fxPool.release(m);
        return;
      }
      const t = 1 - u.life / u.max;

      // Physique des particules (vitesse + gravité + atterrissage au sol)
      if (u.gravity > 0) {
        if (!u.onGround) {
          u.vy -= u.gravity * dt;
          m.position.x += u.vx * dt;
          m.position.y += u.vy * dt;
          m.position.z += u.vz * dt;

          if (physics) {
            const groundY = physics.groundHeight(m.position.x, m.position.z, 0.05);
            if (m.position.y <= groundY + 0.02) {
              m.position.y = groundY + 0.02;
              u.onGround = true;
              u.vy = 0;
              u.vx = 0;
              u.vz = 0;
            }
          }
        }
      }

      if (u.growTo !== u.size) {
        m.scale.setScalar(u.size + (u.growTo - u.size) * t);
        m.material.opacity = u.opacity * (1 - t);
      } else {
        m.material.opacity = u.opacity * Math.max(0, u.life / u.max);
      }
    });
  }

  _clearTransient() {
    this._fxPool.releaseAll();
    this._rockets.releaseAll();
    this._debugBullets.length = 0;
    this._debugExplosions.length = 0;
  }

  // ───────────────────────────── Sprite d'arme (Vue FPS SZ-48) ─────────────────────────────

  _buildSprite() {
    this._textures = {};
    for (const id of WEAPON_IDS) {
      this._textures[id] = createWeaponViewmodelTexture(id);
    }
    this.sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this._textures[this.currentId], transparent: true, depthTest: false, fog: false }),
    );
    this.sprite.scale.set(SPRITE_SIZE, SPRITE_SIZE, 1);
    this.sprite.renderOrder = 999;
    this.sprite.position.copy(SPRITE_HIP);
    this.sprite.visible = this.game.state === GameState.PLAYING || this.game.state === GameState.PAUSED;
    // La caméra doit appartenir à la scène pour que ses enfants soient rendus
    this.game.scene.add(this.game.camera);
    this.game.camera.add(this.sprite);
  }

  _applySprite(id) {
    this.sprite.material.map = this._textures[id];
    this.sprite.material.needsUpdate = true;
  }

  _updateSprite(dt) {
    const { sprite, config, player } = this;
    const targetAim = this.aiming ? 1 : 0;
    this._aimLerp += (targetAim - this._aimLerp) * Math.min(1, dt * ZOOM_SPEED);

    const baseX = SPRITE_HIP.x + (SPRITE_AIM.x - SPRITE_HIP.x) * this._aimLerp;
    let baseY = SPRITE_HIP.y + (SPRITE_AIM.y - SPRITE_HIP.y) * this._aimLerp;
    const baseZ = SPRITE_HIP.z + (SPRITE_AIM.z - SPRITE_HIP.z) * this._aimLerp;

    // Garantit que le bas du sprite (y = 63) reste ancré au bord inférieur même à grand FOV
    const halfFrustumH = Math.abs(baseZ) * Math.tan((this.game.camera.fov * DEG) * 0.5);
    const maxAnchoredY = -halfFrustumH + SPRITE_SIZE * 0.5 - 0.004;
    if (baseY > maxAnchoredY) baseY = maxAnchoredY;

    // Balancement d'arme en U style Doom lors de la marche (désactivé par l'option d'accessibilité)
    let bobX = 0;
    let bobY = 0;
    if (!this.game.settings.accessibility.disableViewBob) {
      const horizSpeed = Math.hypot(player.vx, player.vz);
      const movingGround = player.body.onGround && horizSpeed > 0.4;
      const targetBob = movingGround ? Math.min(1, horizSpeed / Math.max(1, player.cfg.moveSpeed)) * (1 - this._aimLerp * 0.75) : 0;
      this._bobAmp += (targetBob - this._bobAmp) * Math.min(1, dt * 10);
      if (movingGround) {
        this._bobPhase += dt * (player.sprinting ? 11 : 7.5);
      }
      bobX = Math.sin(this._bobPhase) * 0.022 * this._bobAmp;
      bobY = -Math.abs(Math.cos(this._bobPhase)) * 0.018 * this._bobAmp;
    } else {
      this._bobAmp = 0;
    }

    // Descente/remontée lors d'un changement d'arme ; l'arme affichée change au point bas
    let dip = 0;
    if (this._switchTimer > 0) {
      const p = 1 - this._switchTimer / Math.max(config.switchTime, 1e-3);
      dip += Math.sin(p * Math.PI) * 0.5;
      if (p >= 0.5 && this._displayId !== this.currentId) this._displayId = this.currentId;
    }
    if (this._reloading) dip += Math.sin(this.reloadProgress * Math.PI) * 0.28;

    if (sprite.material.map !== this._textures[this._displayId]) this._applySprite(this._displayId);

    sprite.position.set(
      baseX + bobX,
      baseY + bobY - dip - this._kick * SPRITE_KICK_Y,
      baseZ + this._kick * SPRITE_KICK_Z,
    );
    sprite.material.rotation = this._reloading ? Math.sin(this.reloadProgress * Math.PI) * 0.2 : 0;
  }

  /**
   * Retourne les boîtes de debug de toutes les balles / roquettes / explosions récentes (F3).
   */
  getBulletHitboxes() {
    const list = [];

    // Roquettes actives en vol
    this._rockets.forEachActive((r) => {
      const box = new THREE.Box3();
      box.setFromCenterAndSize(r.position, ROCKET_BOX_SIZE);
      list.push({ box, color: 0xff9500 });
    });

    // Explosions de roquettes (rayon de dégâts de zone)
    for (const ex of this._debugExplosions) {
      const s = ex.radius * 2;
      const box = new THREE.Box3();
      box.setFromCenterAndSize(ex.center, new THREE.Vector3(s, s, s));
      list.push({ box, color: 0xff6600 });
    }

    // Balles hitscan récentes (impact + points sur la trajectoire)
    for (const b of this._debugBullets) {
      const impactBox = new THREE.Box3();
      impactBox.setFromCenterAndSize(b.end, BULLET_IMPACT_SIZE);
      list.push({ box: impactBox, color: b.target ? 0xffcc00 : 0xff3b30 });

      const dist = b.start.distanceTo(b.end);
      const step = 2.0;
      for (let d = step; d < dist - 0.5; d += step) {
        const pt = b.start.clone().addScaledVector(b.dir, d);
        const stepBox = new THREE.Box3();
        stepBox.setFromCenterAndSize(pt, BULLET_STEP_SIZE);
        list.push({ box: stepBox, color: 0xff4444 });
      }
    }

    return list;
  }

  /**
   * Retourne les lignes de visée / trajectoire des balles récentes pour DebugOverlay (F3).
   */
  getBulletTraces() {
    return this._debugBullets.map((b) => ({
      start: b.start,
      end: b.end,
      color: b.target ? 0xffcc00 : 0xff3b30,
    }));
  }
}
