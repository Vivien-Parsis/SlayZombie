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
    const hud = document.getElementById('hud');
    if (!hud) return;

    // Teinte d'écran subtile lorsqu'au moins un boost est actif
    const tint = document.createElement('div');
    tint.id = 'boost-screen-tint';
    Object.assign(tint.style, {
      position: 'absolute',
      inset: '0',
      pointerEvents: 'none',
      opacity: '0',
      transition: 'opacity 0.2s ease',
      zIndex: '2',
    });
    hud.appendChild(tint);
    this._tintEl = tint;

    // Conteneur d'icônes et jauges des boosts actifs (en haut à gauche sous le score)
    const list = document.createElement('div');
    list.id = 'boosts-hud-list';
    Object.assign(list.style, {
      position: 'absolute',
      top: '64px',
      left: '24px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      pointerEvents: 'none',
      zIndex: '5',
      userSelect: 'none',
    });
    hud.appendChild(list);
    this._listEl = list;
  }

  _updateUi() {
    if (!this._listEl) return;

    // Écran de teinte
    if (this._tintEl) {
      if (this.active.size > 0 && !this.game.settings.accessibility.reduceFlashes) {
        if (this.active.has('invincibility')) {
          this._tintEl.style.boxShadow = 'inset 0 0 60px rgba(206, 147, 216, 0.4)';
          this._tintEl.style.opacity = '1';
        } else if (this.active.has('damage')) {
          this._tintEl.style.boxShadow = 'inset 0 0 60px rgba(255, 112, 67, 0.35)';
          this._tintEl.style.opacity = '1';
        } else if (this.active.has('infiniteAmmo')) {
          this._tintEl.style.boxShadow = 'inset 0 0 60px rgba(255, 238, 88, 0.3)';
          this._tintEl.style.opacity = '1';
        } else {
          this._tintEl.style.boxShadow = 'inset 0 0 50px rgba(79, 195, 247, 0.3)';
          this._tintEl.style.opacity = '1';
        }
      } else {
        this._tintEl.style.opacity = '0';
      }
    }

    if (this.active.size === 0) {
      this._listEl.innerHTML = '';
      return;
    }

    const itemsHtml = [];
    for (const [id, data] of this.active.entries()) {
      const pct = Math.max(0, Math.min(100, (data.remaining / data.duration) * 100));
      const color = data.config.color || '#fff';
      const label = id.toUpperCase();
      const sec = Math.ceil(data.remaining);

      itemsHtml.push(`
        <div style="display:flex; align-items:center; gap:8px; background:rgba(12,10,8,0.85); border:1px solid ${color}; padding:4px 8px; border-radius:2px; box-shadow:0 0 8px rgba(0,0,0,0.8);">
          <div style="width:20px; height:20px; background:${color}; color:#000; font-weight:bold; font-size:12px; display:flex; align-items:center; justify-content:center; border-radius:2px;">
            ${data.config.glyph || label[0]}
          </div>
          <div style="display:flex; flex-direction:column; gap:2px; width:100px;">
            <div style="display:flex; justify-content:space-between; font-size:11px; color:#fff; font-family:'Courier New', monospace; font-weight:bold;">
              <span>${label}</span>
              <span style="color:${color}">${sec}s</span>
            </div>
            <div style="width:100%; height:4px; background:#222; border-radius:1px; overflow:hidden;">
              <div style="width:${pct}%; height:100%; background:${color};"></div>
            </div>
          </div>
        </div>
      `);
    }

    this._listEl.innerHTML = itemsHtml.join('');
  }
}
