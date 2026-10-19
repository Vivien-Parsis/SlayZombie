/**
 * Inventaire du joueur : réserves de munitions par type (plafonnées par `maxReserve`) et
 * contenu des chargeurs de chaque arme.
 *
 * - `reserve(type)` / `magazine(id)` : lecture
 * - `addAmmo(type, n)` : ajoute dans la réserve (plafonnée) et retourne la quantité réellement ajoutée
 *   (utilisé par les drops ; 0 si la réserve est pleine)
 * - `infinite` : munitions infinies (boost) — plus aucune consommation
 *
 * Armures et soins arriveront avec les phases 4 et 5.
 */
export class Inventory {
  /**
   * @param {object} config Contenu validé de `config/weapons.json`
   */
  constructor(config) {
    this.config = config;
    this.infinite = false;
    this._reserve = {};
    this._magazine = {};
    this.reset();
  }

  /** Remet réserves et chargeurs à zéro (nouvelle partie). */
  reset() {
    this.infinite = false;
    for (const type of Object.keys(this.config.ammo)) this._reserve[type] = 0;
    for (const id of Object.keys(this.config.weapons)) this._magazine[id] = 0;
  }

  maxReserve(type) {
    return this.config.ammo[type].maxReserve;
  }

  reserve(type) {
    return this._reserve[type] ?? 0;
  }

  magazine(weaponId) {
    return this._magazine[weaponId] ?? 0;
  }

  /** Ajoute des munitions à la réserve, plafonnées. @returns {number} quantité ajoutée */
  addAmmo(type, amount) {
    const before = this._reserve[type];
    this._reserve[type] = Math.min(this.maxReserve(type), before + Math.max(0, Math.floor(amount)));
    return this._reserve[type] - before;
  }

  /** Remplit le chargeur d'une arme (sans toucher à la réserve) : déblocage / debug. */
  fillMagazine(weaponId) {
    this._magazine[weaponId] = this.config.weapons[weaponId].magazineSize;
  }

  /** Consomme une munition du chargeur. @returns {boolean} `false` si le chargeur est vide */
  consume(weaponId) {
    if (this._magazine[weaponId] <= 0) return false;
    if (!this.infinite) this._magazine[weaponId] -= 1;
    return true;
  }

  /** `true` si le joueur ou l'arme dispose de munitions infinies. */
  isInfinite(weaponId) {
    return this.infinite || Boolean(this.config.weapons[weaponId]?.infiniteAmmo);
  }

  /** `true` si un rechargement est possible (chargeur incomplet et réserve non vide ou munitions infinies). */
  canReload(weaponId) {
    const w = this.config.weapons[weaponId];
    return this._magazine[weaponId] < w.magazineSize && (this.isInfinite(weaponId) || this._reserve[w.ammoType] > 0);
  }

  /** Transfère les munitions de la réserve vers le chargeur (gratuit si munitions infinies). */
  reload(weaponId) {
    const w = this.config.weapons[weaponId];
    const isInf = this.isInfinite(weaponId);
    const missing = w.magazineSize - this._magazine[weaponId];
    const moved = isInf ? missing : Math.min(missing, this._reserve[w.ammoType]);
    if (moved <= 0) return 0;
    this._magazine[weaponId] += moved;
    if (!isInf) this._reserve[w.ammoType] -= moved;
    return moved;
  }
}
