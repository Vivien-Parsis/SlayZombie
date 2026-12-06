/** Tolérance verticale : un corps dont les pieds sont à ≤ hauteur + EPS « est sur » l'obstacle. */
const EPS = 1e-3;
/** Marge de séparation après résolution d'une collision horizontale. */
const SKIN = 1e-4;

/**
 * Collisions AABB sur la grille de la carte.
 *
 * Un corps (`{ x, y, z, radius, height, vy, onGround }`) est une boîte centrée en (x, z), dont les
 * pieds sont à `y`. Chaque cellule solide est une boîte [col·cs, (col+1)·cs] × [0, hauteur].
 *  - Horizontal : un obstacle ne bloque que si son sommet dépasse les pieds (saut / franchissement
 *    des obstacles bas). Résolution axe par axe → glissement le long des murs.
 *  - Vertical : sol = sommet le plus haut sous le corps (atterrissage sur obstacles), plafond.
 *
 * Les collisions joueur ↔ mobs et mobs ↔ mobs seront ajoutées en phase 4.
 */
export class Physics {
  /** @param {import('./Map.js').GameMap} map */
  constructor(map) {
    this.map = map;
  }

  /** Change la carte active utilisée pour les collisions. */
  setMap(map) {
    this.map = map;
  }

  /** Hauteur du sol le plus haut sous l'empreinte (x ± r, z ± r). Les murs hauts sont exclus. */
  groundHeight(x, z, radius) {
    const { map } = this;
    const cs = map.cellSize;
    const c0 = Math.floor((x - radius) / cs);
    const c1 = Math.floor((x + radius) / cs);
    const r0 = Math.floor((z - radius) / cs);
    const r1 = Math.floor((z + radius) / cs);
    let ground = 0;
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const h = map.heightAtCell(c, r);
        // Les murs (hauteur >= wallHeight) sont infranchissables et ne constituent pas un sol
        if (h < map.wallHeight - 1e-6 && h > ground) ground = h;
      }
    }
    return ground;
  }

  /**
   * Repousse une position (x, z) si son empreinte circulaire pénètre un mur plein.
   * Utilisé lors du spawn des entités (notamment le Boss Goliath au large rayon de 0.85m).
   * @param {number} x
   * @param {number} z
   * @param {number} radius
   * @returns {{ x: number, z: number }}
   */
  findSafePosition(x, z, radius) {
    const { map } = this;
    const cs = map.cellSize;
    let safeX = x;
    let safeZ = z;

    for (let iter = 0; iter < 4; iter++) {
      const c0 = Math.floor((safeX - radius) / cs);
      const c1 = Math.floor((safeX + radius) / cs);
      const r0 = Math.floor((safeZ - radius) / cs);
      const r1 = Math.floor((safeZ + radius) / cs);

      for (let row = r0; row <= r1; row++) {
        for (let col = c0; col <= c1; col++) {
          if (map.heightAtCell(col, row) >= map.wallHeight - 1e-6) {
            const minX = col * cs;
            const maxX = minX + cs;
            const minZ = row * cs;
            const maxZ = minZ + cs;

            const closeX = Math.max(minX, Math.min(safeX, maxX));
            const closeZ = Math.max(minZ, Math.min(safeZ, maxZ));
            const dx = safeX - closeX;
            const dz = safeZ - closeZ;
            const distSq = dx * dx + dz * dz;

            if (distSq < radius * radius) {
              const dist = Math.sqrt(distSq);
              if (dist > 1e-4) {
                const pen = radius - dist + 0.02;
                safeX += (dx / dist) * pen;
                safeZ += (dz / dist) * pen;
              } else {
                const cx = (col + 0.5) * cs;
                const cz = (row + 0.5) * cs;
                const nx = safeX - cx;
                const nz = safeZ - cz;
                const nlen = Math.hypot(nx, nz) || 1;
                safeX += (nx / nlen) * (radius + 0.05);
                safeZ += (nz / nlen) * (radius + 0.05);
              }
            }
          }
        }
      }
    }
    return { x: safeX, z: safeZ };
  }

  /**
   * Déplace horizontalement le corps de (dx, dz) en le repoussant des obstacles.
   * @returns {{ hitX: boolean, hitZ: boolean }}
   */
  moveHorizontal(body, dx, dz) {
    const hit = { hitX: false, hitZ: false };
    if (dx !== 0) hit.hitX = this._moveAxis(body, 'x', dx);
    if (dz !== 0) hit.hitZ = this._moveAxis(body, 'z', dz);
    return hit;
  }

  _moveAxis(body, axis, delta) {
    const { map } = this;
    const cs = map.cellSize;
    const r = body.radius;
    const prevPos = body[axis];
    body[axis] += delta;

    const x = body.x;
    const z = body.z;
    const c0 = Math.floor((x - r) / cs);
    const c1 = Math.floor((x + r) / cs);
    const r0 = Math.floor((z - r) / cs);
    const r1 = Math.floor((z + r) / cs);
    let hit = false;

    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        if (map.heightAtCell(col, row) <= body.y + EPS) continue; // franchissable : pieds au-dessus

        if (axis === 'x') {
          const cellCenter = (col + 0.5) * cs;
          // Ne bloque que si l'obstacle est situé dans la direction du mouvement
          if (delta > 0 && cellCenter > prevPos) {
            body.x = Math.min(body.x, col * cs - r - SKIN);
            hit = true;
          } else if (delta < 0 && cellCenter < prevPos) {
            body.x = Math.max(body.x, (col + 1) * cs + r + SKIN);
            hit = true;
          }
        } else {
          const cellCenter = (row + 0.5) * cs;
          if (delta > 0 && cellCenter > prevPos) {
            body.z = Math.min(body.z, row * cs - r - SKIN);
            hit = true;
          } else if (delta < 0 && cellCenter < prevPos) {
            body.z = Math.max(body.z, (row + 1) * cs + r + SKIN);
            hit = true;
          }
        }
      }
    }
    return hit;
  }

  /**
   * Intègre la gravité : met à jour `y`, `vy`, `onGround` (sol, obstacles bas, plafond).
   * @param {number} gravity Accélération (m/s², positive)
   */
  moveVertical(body, dt, gravity) {
    const { map } = this;
    body.vy -= gravity * dt;
    body.y += body.vy * dt;

    const ground = this.groundHeight(body.x, body.z, body.radius);
    body.onGround = false;
    if (body.y <= ground + EPS && body.vy <= 0) {
      body.y = ground;
      body.vy = 0;
      body.onGround = true;
    }

    const maxY = map.ceilingHeight - body.height;
    if (body.y > maxY) {
      body.y = maxY;
      if (body.vy > 0) body.vy = 0;
    }
  }

  // ───────────────────────────── Collisions Mobs ─────────────────────────────

  /**
   * Empêche deux mobs de se chevaucher (séparation souple pondérée par la masse en XZ).
   * Les mobs plus gros (boss) résistent davantage à la poussée.
   * @param {Array<{ body: object, isAlive?: boolean }>} mobs
   */
  resolveMobMobCollisions(mobs) {
    const n = mobs.length;
    for (let i = 0; i < n; i++) {
      const m1 = mobs[i];
      if (m1.isAlive === false) continue;
      const a = m1.body;
      if (!a) continue;

      for (let j = i + 1; j < n; j++) {
        const m2 = mobs[j];
        if (m2.isAlive === false) continue;
        const b = m2.body;
        if (!b) continue;

        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const distSq = dx * dx + dz * dz;
        const minDist = a.radius + b.radius;
        if (distSq < minDist * minDist && distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const overlap = minDist - dist;
          const nx = dx / dist;
          const nz = dz / dist;

          const massA = a.radius * a.radius;
          const massB = b.radius * b.radius;
          const totalMass = massA + massB;
          const ratioA = massB / totalMass;
          const ratioB = massA / totalMass;

          a.x -= nx * overlap * ratioA;
          a.z -= nz * overlap * ratioA;
          b.x += nx * overlap * ratioB;
          b.z += nz * overlap * ratioB;
        }
      }
    }
  }

  /**
   * Collision joueur ↔ mobs.
   * Règle : le joueur ne peut PAS sauter par-dessus un mob (collision cylindrique pleine en XZ,
   * quelle que soit la hauteur Y du joueur).
   * @param {object} playerBody
   * @param {Array<{ body: object, isAlive?: boolean }>} mobs
   * @returns {boolean} `true` si collision
   */
  collidePlayerWithMobs(playerBody, mobs) {
    let hit = false;
    for (const mob of mobs) {
      if (mob.isAlive === false) continue;
      const mb = mob.body;
      if (!mb) continue;

      const dx = playerBody.x - mb.x;
      const dz = playerBody.z - mb.z;
      const distSq = dx * dx + dz * dz;
      const minDist = playerBody.radius + mb.radius;

      if (distSq < minDist * minDist) {
        hit = true;
        const dist = Math.sqrt(distSq);
        if (dist > 1e-4) {
          const nx = dx / dist;
          const nz = dz / dist;
          const push = minDist - dist + SKIN;
          playerBody.x += nx * push;
          playerBody.z += nz * push;
        } else {
          playerBody.z += minDist + SKIN;
        }
      }
    }
    return hit;
  }

  /**
   * Repousse un mob s'il tente d'entrer dans le rayon du joueur.
   * @param {object} mobBody
   * @param {object} playerBody
   */
  collideMobWithPlayer(mobBody, playerBody) {
    const dx = mobBody.x - playerBody.x;
    const dz = mobBody.z - playerBody.z;
    const distSq = dx * dx + dz * dz;
    const minDist = mobBody.radius + playerBody.radius;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      if (dist > 1e-4) {
        const nx = dx / dist;
        const nz = dz / dist;
        const push = minDist - dist + SKIN;
        mobBody.x += nx * push;
        mobBody.z += nz * push;
      }
      return true;
    }
    return false;
  }

  /**
   * Teste si un rayon touche la hitbox verticale d'un mob (pour les tirs en l'air).
   * @param {THREE.Vector3} rayOrigin
   * @param {THREE.Vector3} rayDir
   * @param {number} maxRange
   * @param {object} mob
   * @returns {{ hit: boolean, distance: number, point: THREE.Vector3, isHeadshot: boolean } | null}
   */
  checkRayMob(rayOrigin, rayDir, maxRange, mob) {
    const { body, config } = mob;
    const r = body.radius;
    const minY = body.y;
    const maxY = body.y + config.height;
    const headY = body.y + config.height * (1 - config.headRatio);

    // Test cylindrique simple
    const ox = rayOrigin.x - body.x;
    const oz = rayOrigin.z - body.z;
    const dx = rayDir.x;
    const dz = rayDir.z;

    const a = dx * dx + dz * dz;
    if (a < 1e-6) return null;
    const b = 2 * (ox * dx + oz * dz);
    const c = ox * ox + oz * oz - r * r;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return null;

    const t = (-b - Math.sqrt(disc)) / (2 * a);
    if (t < 0 || t > maxRange) return null;

    const hitY = rayOrigin.y + rayDir.y * t;
    if (hitY < minY || hitY > maxY) return null;

    return {
      hit: true,
      distance: t,
      point: rayOrigin.clone().addScaledVector(rayDir, t),
      isHeadshot: hitY >= headY,
    };
  }
}

