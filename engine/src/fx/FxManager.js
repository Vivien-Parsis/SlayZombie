import * as THREE from 'three';
import { ObjectPool } from '../core/ObjectPool.js';

/**
 * FxManager.js — Gestionnaire unifié des effets visuels (particules, flashs,
 * explosions, caméra shake, projectiles de cracheur, ramassages).
 *
 * Respecte les options d'accessibilité :
 * - `reduceFlashes` : flash de bouche et flashs d'explosion grandement atténués
 * - `disableCameraShake` : aucune secousse de caméra appliquée
 */
export class FxManager {
  /**
   * @param {object} options
   * @param {import('../core/Game.js').Game} options.game
   * @param {THREE.Scene} options.scene
   * @param {THREE.Camera} options.camera
   * @param {import('../world/Physics.js').Physics} options.physics
   * @param {import('../ui/UIManager.js').UIManager} [options.ui]
   */
  constructor({ game, scene, camera, physics, ui }) {
    this.game = game;
    this.scene = scene;
    this.camera = camera;
    this.physics = physics;
    this.ui = ui;

    // Shake de caméra (trauma system)
    this._trauma = 0;
    this._shakeTime = 0;
    this._lastShakePitch = 0;
    this._lastShakeYaw = 0;
    this._lastShakeRoll = 0;
    this._baseCameraPos = new THREE.Vector3();

    // Flash de bouche (PointLight)
    this._muzzleLight = new THREE.PointLight(0xffaa44, 0, 8);
    this._muzzleTimer = 0;
    this.scene.add(this._muzzleLight);

    // Lumière d'explosion
    this._explosionLight = new THREE.PointLight(0xff7722, 0, 14);
    this._explosionLightTimer = 0;
    this.scene.add(this._explosionLight);

    // Pool de particules génériques (sparks, sang, débris, fumée, acide)
    this._initParticlePool();
  }

  _initParticlePool() {
    const geo = new THREE.SphereGeometry(1, 6, 5);
    this._pool = new ObjectPool({
      create: () => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, fog: false }));
        m.visible = false;
        this.scene.add(m);
        return m;
      },
      onAcquire: (m, pos, color, size, life, growTo = size, opacity = 1, vx = 0, vy = 0, vz = 0, gravity = 0) => {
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
      size: 64,
      maxSize: 300,
    });
  }

  // ───────────────────────────── Flash de bouche ─────────────────────────────

  onWeaponFire(weaponId) {
    const s = this.game.settings.accessibility;
    const isReduced = s.reduceFlashes;

    // Positionner la lumière de flash juste devant la caméra
    const fwd = new THREE.Vector3();
    this.camera.getWorldDirection(fwd);
    this._muzzleLight.position.copy(this.camera.position).addScaledVector(fwd, 0.4);

    const baseIntensity = weaponId === 'shotgun' ? 4.5 : (weaponId === 'launcher' ? 5.0 : 3.0);
    this._muzzleLight.intensity = isReduced ? baseIntensity * 0.2 : baseIntensity;
    this._muzzleLight.color.setHex(weaponId === 'launcher' ? 0xff7722 : 0xffbb55);
    this._muzzleTimer = 0.05;

    // Recul caméra supplémentaire léger sur tir lourd (shotgun/launcher)
    if (!s.disableCameraShake && (weaponId === 'shotgun' || weaponId === 'launcher')) {
      this.addCameraShake(weaponId === 'launcher' ? 0.2 : 0.12);
    }
  }

  // ───────────────────────────── Impacts de balles ─────────────────────────────

  spawnImpact(point, dir, isMonster = false, headshot = false) {
    const count = isMonster ? (headshot ? 7 : 4) : 3;
    const baseColor = isMonster ? (headshot ? 0xffff22 : 0xd32f2f) : 0xffb74d;

    for (let i = 0; i < count; i++) {
      const spreadX = (Math.random() - 0.5) * 2.2 - (dir ? dir.x * 1.2 : 0);
      const spreadY = 1.0 + Math.random() * 2.5;
      const spreadZ = (Math.random() - 0.5) * 2.2 - (dir ? dir.z * 1.2 : 0);
      const life = 0.35 + Math.random() * 0.3;
      const size = (isMonster ? 0.05 : 0.035) + Math.random() * 0.02;
      const color = isMonster && !headshot && Math.random() < 0.35 ? 0x880e4f : baseColor;

      this._pool.acquire(point, color, size, life, size * 0.6, 1, spreadX, spreadY, spreadZ, 16);
    }
  }

  // ───────────────────────────── Explosions ─────────────────────────────

  spawnExplosion(center, radius = 4) {
    const s = this.game.settings.accessibility;

    // 1. Flash d'explosion
    this._explosionLight.position.copy(center);
    this._explosionLight.intensity = s.reduceFlashes ? 1.5 : 7.0;
    this._explosionLight.distance = radius * 3.5;
    this._explosionLightTimer = 0.25;

    // 2. Onde de choc / boule de feu centrale
    this._pool.acquire(center, 0xff7043, 0.4, 0.35, radius * 0.8, 0.8);

    // 3. Éclats et flammes projetés
    const debrisCount = 14;
    for (let i = 0; i < debrisCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 5.0;
      const vx = Math.cos(angle) * speed;
      const vy = 2.0 + Math.random() * 4.5;
      const vz = Math.sin(angle) * speed;
      const color = Math.random() < 0.5 ? 0xff5722 : (Math.random() < 0.5 ? 0xff9800 : 0x424242);
      this._pool.acquire(center, color, 0.08, 0.5 + Math.random() * 0.4, 0.04, 1, vx, vy, vz, 18);
    }

    // 4. Secousse de caméra selon la distance au joueur
    if (!s.disableCameraShake) {
      const dist = this.camera.position.distanceTo(center);
      const intensity = Math.max(0, 1 - dist / (radius * 4));
      if (intensity > 0) {
        this.addCameraShake(intensity * 0.65);
      }
    }
  }

  // ───────────────────────────── Mort des mobs ─────────────────────────────

  spawnMobDeath(position, type = 'normal', headshot = false) {
    const isBoss = type === 'boss';
    const isSpitter = type === 'spitter';
    const isBat = type === 'bat';
    const count = isBoss ? 24 : (headshot ? 12 : 8);
    const baseColor = isSpitter ? 0x76ff03 : isBat ? 0x9c27b0 : (isBoss ? 0xff1744 : 0xb71c1c);

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (isBoss ? 3.0 : 1.5) + Math.random() * 3.0;
      const vx = Math.cos(angle) * speed;
      const vy = 1.5 + Math.random() * (isBoss ? 5.0 : 3.0);
      const vz = Math.sin(angle) * speed;
      const color = isSpitter && Math.random() < 0.4 ? 0x33691e : baseColor;
      const size = (isBoss ? 0.09 : 0.05) + Math.random() * 0.03;

      this._pool.acquire(position, color, size, 0.45 + Math.random() * 0.35, size * 0.5, 1, vx, vy, vz, 16);
    }
  }

  // ───────────────────────────── Projectile & Impact Cracheur ─────────────────────────────

  spawnSpitterTrail(position) {
    // Bulle / particule d'acide traînante
    const pos = position.clone().add(new THREE.Vector3(
      (Math.random() - 0.5) * 0.1,
      (Math.random() - 0.5) * 0.1,
      (Math.random() - 0.5) * 0.1,
    ));
    this._pool.acquire(pos, 0x76ff03, 0.045, 0.22, 0.01, 0.8, 0, 0.2, 0, 0);
  }

  spawnSpitterImpact(position) {
    // Éclaboussure corrosive au sol
    for (let i = 0; i < 9; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.8;
      const vx = Math.cos(angle) * speed;
      const vy = 1.0 + Math.random() * 2.2;
      const vz = Math.sin(angle) * speed;
      this._pool.acquire(
        position,
        Math.random() < 0.4 ? 0xb2ff59 : 0x64dd17,
        0.055,
        0.45 + Math.random() * 0.3,
        0.02,
        0.9,
        vx,
        vy,
        vz,
        15,
      );
    }
  }

  // ───────────────────────────── Ramassages ─────────────────────────────

  spawnPickupEffect(position, type = 'item', id = '') {
    const isBoost = type === 'boost';
    let color = 0xffd54f; // Munitions par défaut (doré)
    if (isBoost) color = 0xce93d8; // Violet
    else if (id.startsWith('heal')) color = 0x66bb6a; // Vert
    else if (id.startsWith('armor') || id.startsWith('helmet')) color = 0x4fc3f7; // Bleu

    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 1.8;
      const vx = Math.cos(angle) * speed;
      const vy = 1.5 + Math.random() * 2.0;
      const vz = Math.sin(angle) * speed;
      this._pool.acquire(position, color, 0.045, 0.35 + Math.random() * 0.25, 0.02, 1, vx, vy, vz, 8);
    }
  }

  // ───────────────────────────── Camera Shake ─────────────────────────────

  addCameraShake(amount) {
    if (this.game.settings.accessibility.disableCameraShake) return;
    this._trauma = Math.min(1.0, this._trauma + amount);
  }

  // ───────────────────────────── Mise à jour par frame ─────────────────────────────

  update(dt) {
    // 1. Extinction du flash de bouche
    if (this._muzzleTimer > 0) {
      this._muzzleTimer -= dt;
      if (this._muzzleTimer <= 0) {
        this._muzzleLight.intensity = 0;
      }
    }

    // 2. Extinction du flash d'explosion
    if (this._explosionLightTimer > 0) {
      this._explosionLightTimer -= dt;
      if (this._explosionLightTimer <= 0) {
        this._explosionLight.intensity = 0;
      }
    }

    // 3. Mise à jour des particules actives
    const physics = this.physics;
    this._pool.forEachActive((m) => {
      const u = m.userData;
      u.life -= dt;
      if (u.life <= 0) {
        this._pool.release(m);
        return;
      }

      const t = 1 - u.life / u.max;

      // Physique (vitesse + gravité + atterrissage au sol)
      if (u.gravity > 0) {
        if (!u.onGround) {
          u.vy -= u.gravity * dt;
          m.position.x += u.vx * dt;
          m.position.y += u.vy * dt;
          m.position.z += u.vz * dt;

          const groundH = physics ? physics.groundHeight(m.position.x, m.position.z, 0.05) : 0;
          if (m.position.y <= groundH + 0.02) {
            m.position.y = groundH + 0.02;
            u.onGround = true;
            u.vx *= 0.2;
            u.vz *= 0.2;
            u.vy = 0;
          }
        } else {
          // Au sol : glisse légèrement et s'estompe
          m.position.x += u.vx * dt;
          m.position.z += u.vz * dt;
          u.vx *= Math.max(0, 1 - dt * 6);
          u.vz *= Math.max(0, 1 - dt * 6);
        }
      } else {
        m.position.x += u.vx * dt;
        m.position.y += u.vy * dt;
        m.position.z += u.vz * dt;
      }

      // Croissance et fondu d'opacité
      const curSize = THREE.MathUtils.lerp(u.size, u.growTo, t);
      m.scale.setScalar(curSize);
      m.material.opacity = u.opacity * (1 - t);
    });

    // 4. Camera Shake (perlin/trig noise sur trauma au carré sans dérive cumulative)
    this.camera.rotation.x -= this._lastShakePitch;
    this.camera.rotation.y -= this._lastShakeYaw;
    this.camera.rotation.z -= this._lastShakeRoll;

    if (this._trauma > 0) {
      this._trauma = Math.max(0, this._trauma - dt * 1.5);
      if (!this.game.settings.accessibility.disableCameraShake) {
        this._shakeTime += dt * 35;
        const shake = this._trauma * this._trauma;
        const maxPitch = 0.04;
        const maxYaw = 0.04;
        const maxRoll = 0.02;

        this._lastShakePitch = Math.sin(this._shakeTime * 1.1) * maxPitch * shake;
        this._lastShakeYaw = Math.cos(this._shakeTime * 0.9) * maxYaw * shake;
        this._lastShakeRoll = Math.sin(this._shakeTime * 1.3) * maxRoll * shake;

        this.camera.rotation.x += this._lastShakePitch;
        this.camera.rotation.y += this._lastShakeYaw;
        this.camera.rotation.z += this._lastShakeRoll;
      } else {
        this._lastShakePitch = 0;
        this._lastShakeYaw = 0;
        this._lastShakeRoll = 0;
      }
    } else {
      this._lastShakePitch = 0;
      this._lastShakeYaw = 0;
      this._lastShakeRoll = 0;
    }
  }

  reset() {
    this.camera.rotation.x -= this._lastShakePitch;
    this.camera.rotation.y -= this._lastShakeYaw;
    this.camera.rotation.z -= this._lastShakeRoll;
    this._lastShakePitch = 0;
    this._lastShakeYaw = 0;
    this._lastShakeRoll = 0;
    this._pool.releaseAll();
    this._muzzleLight.intensity = 0;
    this._explosionLight.intensity = 0;
    this._trauma = 0;
  }
}
