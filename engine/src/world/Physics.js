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

  /** Hauteur du sol le plus haut sous l'empreinte (x ± r, z ± r). */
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
        if (h > ground) ground = h;
      }
    }
    return ground;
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
        hit = true;
        if (axis === 'x') {
          body.x = delta > 0 ? Math.min(body.x, col * cs - r - SKIN) : Math.max(body.x, (col + 1) * cs + r + SKIN);
        } else {
          body.z = delta > 0 ? Math.min(body.z, row * cs - r - SKIN) : Math.max(body.z, (row + 1) * cs + r + SKIN);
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
}
