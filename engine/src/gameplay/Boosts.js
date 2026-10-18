import { Emitter, GameState } from '../core/Game.js';

/**
 * Gestionnaire des boosts temporaires actifs.
 *
 * Règles :
 * - Bonus lâchés aléatoirement par les mobs, actifs pendant une durée limitée (config/boosts.json).
 * - Types :
 *   - speed : vitesse joueur +10%
 *   - damage : dégâts armes +25%
 *   - infiniteAmmo : munitions infinies (aucun décompte)
 *   - invincibility : joueur invincible (dégâts annulés)
 *   - regen : régénération de santé dans le temps
 * - Ramasser un boost déjà actif réinitialise sa durée (pas de cumul).
 * - Des boosts de types différents peuvent être actifs simultanément.
 * - Réinitialisé à chaque nouvelle partie.
 */
export class Boosts extends Emitter {
  /**
   * @param {object} options
   * @param {import('../core/Game.js').Game} options.game
   * @param {import('../player/Player.js').Player} options.player
   * @param {import('../combat/Weapons.js').Weapons} options.weapons
   * @param {import('../player/Inventory.js').Inventory} options.inventory
   * @param {object} options.config Contenu validé de `config/boosts.json`
   */
  constructor({ game, player, weapons, inventory, config }) {
    super();
    this.game = game;
    this.player = player;
    this.weapons = weapons;
    this.inventory = inventory;
    this.config = config;

    /** Boosts actuellement actifs : id -> { remaining, duration, config } */
    this.active = new Map();

    this._buildUiOverlay();

    game.on('update', (dt) => this.update(dt));
    game.on('newgame', () => this.reset());
  }

  /**
   * Active ou réinitialise la durée d'un boost.
   * @param {string} id Clé du boost ('speed', 'damage', 'infiniteAmmo', 'invincibility', 'regen')
   */
  applyBoost(id) {
    const boostCfg = this.config.boosts[id];
    if (!boostCfg) return;

    const isNew = !this.active.has(id);
    this.active.set(id, {
      remaining: boostCfg.duration,
      duration: boostCfg.duration,
      config: boostCfg,
    });

    this._applyEffects();

    if (isNew) {
      this.emit('activated', { id, boost: boostCfg });
      this.game.emit('boost_activated', { id, boost: boostCfg });
    } else {
      this.emit('refreshed', { id, boost: boostCfg });
    }

    this._updateUi();
  }

  isBoostActive(id) {
    return this.active.has(id);
  }

  getBoostRemaining(id) {
    return this.active.get(id)?.remaining ?? 0;
  }

  update(dt) {
    if (this.game.state !== GameState.PLAYING) return;
    if (this.active.size === 0) return;

    let changed = false;

    for (const [id, data] of this.active.entries()) {
      data.remaining -= dt;

      // Effet continu de régénération
      if (data.config.regenPerSecond && data.config.regenPerSecond > 0) {
        this.player.heal(data.config.regenPerSecond * dt);
      }

      if (data.remaining <= 0) {
        this.active.delete(id);
        changed = true;
        this.emit('expired', { id, boost: data.config });
        this.game.emit('boost_expired', { id, boost: data.config });
      }
    }

    if (changed) {
      this._applyEffects();
    }

    this._updateUi();
  }

  _applyEffects() {
    // Vitesse joueur
    const speedBoost = this.active.get('speed');
    this.player.speedMultiplier = speedBoost ? speedBoost.config.speedMultiplier : 1;

    // Dégâts armes
    const damageBoost = this.active.get('damage');
    this.weapons.damageMultiplier = damageBoost ? damageBoost.config.damageMultiplier : 1;

    // Cadence arme (si définie)
    this.weapons.fireRateMultiplier = damageBoost?.config.fireRateMultiplier ?? 1;

    // Munitions infinies
    this.inventory.infinite = this.active.has('infiniteAmmo');

    // Invincibilité
    this.player.invincible = this.active.has('invincibility');
  }

  reset() {
    this.active.clear();
    this._applyEffects();
    this._updateUi();
  }

  // ───────────────────────────── HUD des Boosts Actifs ─────────────────────────────

  _buildUiOverlay() {
    // Le HUD des boosts et l'écran de teinte sont gérés de manière centralisée par UIManager.
  }

  _updateUi() {
    // Mis à jour à chaque frame par UIManager._updateBoosts()
  }
}
