const noop = () => {};

/**
 * Pool générique d'objets réutilisables (mobs, projectiles, FX, drops).
 * Évite les allocations en cours de partie et donc le garbage collector.
 *
 * @example
 * const bullets = new ObjectPool({
 *   create: () => new Bullet(),
 *   onAcquire: (b, pos, dir) => b.init(pos, dir),
 *   onRelease: (b) => b.hide(),
 *   size: 32,
 * });
 * const b = bullets.acquire(pos, dir);
 * bullets.release(b);
 */
export class ObjectPool {
  /**
   * @param {object} options
   * @param {() => any} options.create Fabrique d'un nouvel objet
   * @param {(obj: any, ...args: any[]) => void} [options.onAcquire] Initialise l'objet à la sortie du pool
   * @param {(obj: any) => void} [options.onRelease] Désactive l'objet au retour dans le pool
   * @param {number} [options.size] Nombre d'objets préalloués
   * @param {number} [options.maxSize] Plafond d'objets (actifs + libres) ; `acquire` renvoie `null` au-delà
   */
  constructor({ create, onAcquire = noop, onRelease = noop, size = 0, maxSize = Infinity }) {
    if (typeof create !== 'function') throw new TypeError('[ObjectPool] `create` est requis');
    this._create = create;
    this._onAcquire = onAcquire;
    this._onRelease = onRelease;
    this.maxSize = maxSize;
    this._free = [];
    this._active = new Set();
    this.prewarm(size);
  }

  /** Préalloue des objets jusqu'à `count` au total (sans dépasser `maxSize`). */
  prewarm(count) {
    while (this.totalCount < Math.min(count, this.maxSize)) {
      const obj = this._create();
      this._onRelease(obj);
      this._free.push(obj);
    }
  }

  /** Sort un objet du pool (le crée si besoin). Retourne `null` si `maxSize` est atteint. */
  acquire(...args) {
    let obj = this._free.pop();
    if (obj === undefined) {
      if (this.totalCount >= this.maxSize) return null;
      obj = this._create();
    }
    this._active.add(obj);
    this._onAcquire(obj, ...args);
    return obj;
  }

  /** Remet un objet dans le pool. Sans effet si l'objet n'est pas actif (protège du double release). */
  release(obj) {
    if (!this._active.delete(obj)) return false;
    this._onRelease(obj);
    this._free.push(obj);
    return true;
  }

  /** Remet tous les objets actifs dans le pool (fin de partie, changement de vague...). */
  releaseAll() {
    for (const obj of this._active) {
      this._onRelease(obj);
      this._free.push(obj);
    }
    this._active.clear();
  }

  /** Parcourt les objets actifs ; `release` est autorisé dans le callback. */
  forEachActive(fn) {
    for (const obj of this._active) fn(obj);
  }

  get activeCount() {
    return this._active.size;
  }

  get freeCount() {
    return this._free.length;
  }

  get totalCount() {
    return this._active.size + this._free.length;
  }
}
