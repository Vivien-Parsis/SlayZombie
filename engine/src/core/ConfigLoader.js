/**
 * ConfigLoader : chargement et validation des JSON de `config/`, `maps/` et `i18n/`.
 *
 * - Valeur invalide (type, borne, enum...) => valeur par défaut + avertissement console.
 * - Champ absent mais avec valeur par défaut => valeur par défaut silencieuse.
 * - Champ obligatoire (sans `default`) manquant/invalide, JSON illisible ou fichier
 *   requis absent => `ConfigError` bloquante (affichée par l'écran d'erreur).
 *
 * Les JSON sont importés en texte brut (`?raw`) et parsés à l'exécution : une erreur
 * de syntaxe produit donc un message clair au lieu de casser le build.
 */

const configFiles = import.meta.glob('../../config/*.json', { query: '?raw', import: 'default', eager: true });
const mapFiles = import.meta.glob('../../maps/*.json', { query: '?raw', import: 'default', eager: true });
const i18nFiles = import.meta.glob('../../i18n/*.json', { query: '?raw', import: 'default', eager: true });

/** Fichiers sans lesquels le jeu ne peut pas démarrer. */
const REQUIRED_FILES = {
  config: ['settings', 'player', 'weapons', 'enemies', 'waves', 'items', 'boosts'],
  maps: ['arena1'],
  i18n: ['fr'],
};

/** Erreur bloquante de configuration : indique le fichier et le champ fautif. */
export class ConfigError extends Error {
  constructor(file, field, message) {
    super(`${file} › ${field} : ${message}`);
    this.name = 'ConfigError';
    this.file = file;
    this.field = field;
    this.detail = message;
  }
}

class ValidationContext {
  constructor(file) {
    this.file = file;
    this.warnings = [];
  }

  warn(path, message) {
    const text = `${this.file} › ${path || '(racine)'} : ${message}`;
    this.warnings.push(text);
    console.warn(`[Config] ${text}`);
  }
}

const hasDefault = (schema, fallback) => fallback !== undefined || schema.default !== undefined;

const clone = (value) => (value !== null && typeof value === 'object' ? structuredClone(value) : value);

const join = (path, key) => (path ? `${path}.${key}` : String(key));

/** Valeur de repli : celle fournie par l'appelant (ex. réglages courants), sinon `schema.default`. */
function resolveDefault(schema, fallback) {
  return clone(fallback !== undefined ? fallback : schema.default);
}

function invalid(ctx, path, message, schema, fallback) {
  if (hasDefault(schema, fallback)) {
    ctx.warn(path, `${message} → valeur par défaut utilisée`);
    return resolveDefault(schema, fallback);
  }
  throw new ConfigError(ctx.file, path || '(racine)', message);
}

/**
 * Valide `value` selon `schema` et retourne la valeur nettoyée.
 *
 * Types de schéma :
 *  - `{ type: 'number', min, max, integer, default }`
 *  - `{ type: 'boolean', default }`
 *  - `{ type: 'string', enum, minLength, default }`
 *  - `{ type: 'object', fields: { nom: schéma } }`
 *  - `{ type: 'array', items: schéma, minLength, maxLength }`
 *
 * Un champ sans `default` est obligatoire.
 *
 * @param {*} value Donnée à valider
 * @param {object} schema Schéma du champ
 * @param {ValidationContext} ctx Contexte (fichier + avertissements)
 * @param {string} [path] Chemin du champ (pour les messages)
 * @param {*} [fallback] Valeurs de repli alternatives aux `default` du schéma
 */
export function validate(value, schema, ctx, path = '', fallback) {
  const missing = value === undefined;

  if (missing) {
    if (!hasDefault(schema, fallback) && schema.type !== 'object') {
      throw new ConfigError(ctx.file, path || '(racine)', 'champ obligatoire manquant');
    }
    if (schema.type !== 'object') return resolveDefault(schema, fallback);
  }

  switch (schema.type) {
    case 'number': {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return invalid(ctx, path, `nombre attendu (reçu : ${JSON.stringify(value)})`, schema, fallback);
      }
      if (schema.integer && !Number.isInteger(value)) {
        return invalid(ctx, path, `entier attendu (reçu : ${value})`, schema, fallback);
      }
      if (schema.min !== undefined && value < schema.min) {
        return invalid(ctx, path, `${value} < minimum (${schema.min})`, schema, fallback);
      }
      if (schema.max !== undefined && value > schema.max) {
        return invalid(ctx, path, `${value} > maximum (${schema.max})`, schema, fallback);
      }
      return value;
    }

    case 'boolean':
      if (typeof value !== 'boolean') {
        return invalid(ctx, path, `booléen attendu (reçu : ${JSON.stringify(value)})`, schema, fallback);
      }
      return value;

    case 'string': {
      if (typeof value !== 'string') {
        return invalid(ctx, path, `chaîne attendue (reçu : ${JSON.stringify(value)})`, schema, fallback);
      }
      if (schema.minLength !== undefined && value.length < schema.minLength) {
        return invalid(ctx, path, `longueur < ${schema.minLength}`, schema, fallback);
      }
      if (schema.enum && !schema.enum.includes(value)) {
        return invalid(ctx, path, `valeur "${value}" hors de [${schema.enum.join(', ')}]`, schema, fallback);
      }
      if (schema.pattern && !schema.pattern.test(value)) {
        return invalid(ctx, path, `format invalide ("${value}", attendu : ${schema.patternHint ?? schema.pattern})`, schema, fallback);
      }
      return value;
    }

    case 'localizedString': {
      if (typeof value === 'string') {
        if (schema.minLength !== undefined && value.length < schema.minLength) {
          return invalid(ctx, path, `longueur < ${schema.minLength}`, schema, fallback);
        }
        return value;
      }
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        const minLen = schema.minLength ?? 0;
        const clean = {};
        for (const [lang, strVal] of Object.entries(value)) {
          if (typeof strVal === 'string' && strVal.length >= minLen) {
            clean[lang] = strVal;
          } else {
            ctx.warn(join(path, lang), 'chaîne valide attendue → entrée ignorée');
          }
        }
        if (Object.keys(clean).length === 0) {
          return invalid(ctx, path, 'chaîne ou objet { fr, en, ... } non vide attendu', schema, fallback);
        }
        return clean;
      }
      return invalid(ctx, path, `chaîne ou objet de traductions attendu (reçu : ${JSON.stringify(value)})`, schema, fallback);
    }

    case 'array': {
      if (!Array.isArray(value)) {
        return invalid(ctx, path, 'tableau attendu', schema, fallback);
      }
      if (schema.minLength !== undefined && value.length < schema.minLength) {
        return invalid(ctx, path, `moins de ${schema.minLength} éléments`, schema, fallback);
      }
      if (schema.maxLength !== undefined && value.length > schema.maxLength) {
        return invalid(ctx, path, `plus de ${schema.maxLength} éléments`, schema, fallback);
      }
      return value.map((item, i) => validate(item, schema.items, ctx, `${path}[${i}]`));
    }

    case 'object': {
      let source = value;
      if (!missing && (typeof value !== 'object' || value === null || Array.isArray(value))) {
        if (hasDefault(schema, fallback)) {
          ctx.warn(path, 'objet attendu → valeur par défaut utilisée');
          source = undefined;
        } else {
          throw new ConfigError(ctx.file, path || '(racine)', 'objet attendu');
        }
      }
      source = source ?? {};

      const result = {};
      for (const [key, fieldSchema] of Object.entries(schema.fields)) {
        const sub = fallback !== undefined ? fallback?.[key] : schema.default?.[key];
        result[key] = validate(source[key], fieldSchema, ctx, join(path, key), sub);
      }
      for (const key of Object.keys(source)) {
        if (!(key in schema.fields)) ctx.warn(join(path, key), 'champ inconnu ignoré');
      }
      return result;
    }

    default:
      throw new Error(`[ConfigLoader] type de schéma inconnu : ${schema.type} (${path})`);
  }
}

const num = (min, max, def, extra = {}) => ({ type: 'number', min, max, default: def, ...extra });
const bool = (def) => ({ type: 'boolean', default: def });
const key = (def) => ({ type: 'string', minLength: 1, default: def });

/** Schéma des réglages joueur (`settings.json`, également utilisé par `SaveManager`). */
export const SETTINGS_SCHEMA = {
  type: 'object',
  fields: {
    volume: num(0, 1, 0.8),
    sensitivity: num(0.1, 3, 1),
    fov: num(60, 110, 90, { integer: true }),
    renderScale: num(0.5, 1, 1),
    fullscreen: bool(false),
    showFps: bool(true),
    language: { type: 'string', enum: ['fr', 'en'], default: 'fr' },
    accessibility: {
      type: 'object',
      fields: {
        reduceFlashes: bool(false),
        disableCameraShake: bool(false),
        disableViewBob: bool(false),
        disableVisualRecoil: bool(false),
        subtitles: bool(false),
      },
    },
    bindings: {
      type: 'object',
      fields: {
        forward: key('KeyW'),
        backward: key('KeyS'),
        left: key('KeyA'),
        right: key('KeyD'),
        jump: key('Space'),
        sprint: key('ShiftLeft'),
        reload: key('KeyR'),
        fire: key('Mouse0'),
        aim: key('Mouse2'),
        pause: key('Escape'),
      },
    },
  },
};

const color = (def) => ({ type: 'string', pattern: /^#[0-9a-fA-F]{6}$/, patternHint: '#rrggbb', default: def });

/** Schéma de `config/player.json` : déplacements, saut, sprint et endurance. */
export const PLAYER_SCHEMA = {
  type: 'object',
  fields: {
    moveSpeed: num(0.5, 30, 6),
    sprintMultiplier: num(1, 3, 1.5),
    groundAcceleration: num(1, 500, 60),
    airControl: num(0, 1, 0.3),
    jumpHeight: num(0.1, 5, 1.2),
    gravity: num(1, 100, 28),
    eyeHeight: num(0.5, 3, 1.7),
    height: num(0.8, 3, 1.8),
    radius: num(0.1, 1, 0.35),
    maxStamina: num(1, 1000, 100),
    staminaDrain: num(0, 1000, 25),
    staminaRegen: num(0, 1000, 18),
    staminaRegenDelay: num(0, 10, 0.8),
    staminaResume: num(0, 1000, 20),
    maxHealth: num(1, 10000, 100),
    maxArmor: num(0, 10000, 100),
    startArmor: num(0, 10000, 0),
  },
};

export const WEAPON_IDS = ['rusty_pistol', 'pistol', 'shotgun', 'rifle', 'launcher'];
export const AMMO_TYPES = ['bullets', 'shells', 'rockets'];

/** Schéma d'une arme de `config/weapons.json` (angles en degrés, temps en secondes). */
const weaponSchema = (extra = {}) => ({
  type: 'object',
  fields: {
    ammoType: { type: 'string', enum: AMMO_TYPES },
    infiniteAmmo: bool(false),
    startUnlocked: bool(false),
    unlockAmmo: num(0, 1000, 0, { integer: true }),
    damage: num(0, 10000),
    pellets: num(1, 64, 1, { integer: true }),
    fireRate: num(0.1, 100),
    automatic: bool(false),
    reloadTime: num(0.05, 30),
    magazineSize: num(1, 1000, undefined, { integer: true }),
    range: num(1, 500, 100),
    baseSpread: num(0, 45, 0.5),
    spreadPerShot: num(0, 45, 0),
    maxSpread: num(0, 45, 5),
    spreadRecovery: num(0, 200, 6),
    recoilPitch: num(0, 45, 1),
    recoilYaw: num(0, 45, 0.3),
    recoilRecovery: num(0.1, 100, 8),
    aimZoom: num(1, 4, 1.3),
    spriteColor: color('#888888'),
    projectileSpeed: num(1, 200, 0),
    explosionRadius: num(0, 50, 0),
    ...extra,
  },
});

/** Schéma de `config/weapons.json` : munitions, modificateurs de dispersion, 4 armes. */
export const WEAPONS_SCHEMA = {
  type: 'object',
  fields: {
    ammo: {
      type: 'object',
      fields: Object.fromEntries(
        AMMO_TYPES.map((t) => [t, { type: 'object', fields: { maxReserve: num(0, 9999, 100, { integer: true }) } }]),
      ),
    },
    switchTime: num(0, 5, 0.28),
    spread: {
      type: 'object',
      fields: {
        moveSpreadMultiplier: num(1, 20, 1.8),
        sprintSpreadMultiplier: num(1, 20, 2.5),
        airSpreadMultiplier: num(1, 20, 3),
        aimSpreadMultiplier: num(0, 1, 0.5),
        moveSpeedThreshold: num(0, 30, 0.5),
      },
    },
    weapons: {
      type: 'object',
      fields: Object.fromEntries(WEAPON_IDS.map((id) => [id, weaponSchema()])),
    },
  },
};

export const ENEMY_IDS = ['normal', 'crawler', 'bat', 'spitter', 'elite', 'boss'];

/** Schéma d'un ennemi dans `config/enemies.json`. */
const enemySchema = () => ({
  type: 'object',
  fields: {
    name: { type: 'string', minLength: 1, default: 'Zombie' },
    health: num(1, 100000, 50),
    speed: num(0.1, 50, 3.2),
    damage: num(0, 1000, 15),
    attackRate: num(0.1, 20, 1),
    attackRange: num(0.1, 10, 1.25),
    radius: num(0.1, 5, 0.4),
    height: num(0.3, 10, 1.8),
    spriteWidth: num(0, 10, 0),
    headRatio: num(0.05, 0.9, 0.25),
    flying: bool(false),
    flyHeight: num(0, 10, 1.45),
    color: color('#4a6844'),
    preferredDistance: num(0, 100, 0),
    projectileRange: num(0, 500, 0),
    projectileFireRate: num(0, 20, 0),
    projectileSpeed: num(0, 100, 0),
    projectileDamage: num(0, 1000, 0),
    projectileRadius: num(0.01, 5, 0.2),
  },
});

/** Schéma de `config/enemies.json`. */
export const ENEMIES_SCHEMA = {
  type: 'object',
  fields: {
    enemies: {
      type: 'object',
      fields: Object.fromEntries(ENEMY_IDS.map((id) => [id, enemySchema()])),
    },
  },
};

const str = (def) => ({ type: 'string', minLength: 1, default: def });

/** Schéma de `config/waves.json` : progression, composition, boss, déblocage d'armes, score. */
export const WAVES_SCHEMA = {
  type: 'object',
  fields: {
    firstWaveDelay: num(0, 120, 3),
    waveDelay: num(0, 120, 6),
    maxActiveEnemies: num(1, 200, 50, { integer: true }),
    spawnInterval: num(0.02, 10, 0.25),
    minSpawnDistance: num(0, 100, 8),
    mobs: {
      type: 'object',
      fields: {
        base: num(1, 1000, 6, { integer: true }),
        perWave: num(0, 100, 2),
        max: num(1, 2000, 150, { integer: true }),
      },
    },
    scaling: {
      type: 'object',
      fields: {
        healthPerWave: num(0, 10, 0.08),
        damagePerWave: num(0, 10, 0.03),
        speedPerWave: num(0, 10, 0.008),
        maxSpeedMultiplier: num(1, 10, 1.5),
      },
    },
    elite: {
      type: 'object',
      fields: {
        startWave: num(1, 10000, 5, { integer: true }),
        baseShare: num(0, 1, 0.05),
        sharePerWave: num(0, 1, 0.01),
        maxShare: num(0, 1, 0.3),
      },
    },
    spitter: {
      type: 'object',
      fields: {
        startWave: num(1, 10000, 3, { integer: true }),
        share: num(0, 1, 0.2),
      },
    },
    standardPool: {
      type: 'object',
      fields: {
        normal: {
          type: 'object',
          fields: {
            startWave: num(1, 10000, 1, { integer: true }),
            weight: num(0, 1000, 52),
          },
        },
        crawler: {
          type: 'object',
          fields: {
            startWave: num(1, 10000, 1, { integer: true }),
            weight: num(0, 1000, 25),
          },
        },
        bat: {
          type: 'object',
          fields: {
            startWave: num(1, 10000, 1, { integer: true }),
            weight: num(0, 1000, 23),
          },
        },
      },
    },
    boss: {
      type: 'object',
      fields: { everyNWaves: num(1, 10000, 10, { integer: true }) },
    },
    unlockEveryNWaves: num(1, 10000, 10, { integer: true }),
    unlockOrder: {
      type: 'array',
      items: { type: 'string', enum: WEAPON_IDS },
      default: ['shotgun', 'rifle', 'launcher'],
    },
    score: {
      type: 'object',
      fields: {
        mob: num(0, 1e6, 10, { integer: true }),
        elite: num(0, 1e6, 50, { integer: true }),
        boss: num(0, 1e6, 50, { integer: true }),
        headshot: num(0, 1e6, 25, { integer: true }),
        wave: num(0, 1e6, 100, { integer: true }),
      },
    },
  },
};

export const ITEM_IDS = ['medkit', 'helmet', 'vest', 'ammo_bullets', 'ammo_shells', 'ammo_rockets'];
export const BOOST_IDS = ['speed', 'damage', 'infiniteAmmo', 'invincibility', 'regen'];

/** Schéma d'un objet au sol : `kind` = heal | armor | ammo (`ammoType` requis pour `ammo`). */
const itemSchema = (kind, amount, ammoType, colorHex, glyph) => ({
  type: 'object',
  fields: {
    kind: { type: 'string', enum: ['heal', 'armor', 'ammo'], default: kind },
    amount: num(0, 10000, amount),
    ammoType: { type: 'string', enum: [...AMMO_TYPES, 'none'], default: ammoType },
    color: color(colorHex),
    glyph: str(glyph),
  },
});

const lootTableSchema = () => ({
  type: 'object',
  fields: {
    dropChance: num(0, 1, 0.3),
    entries: {
      type: 'array',
      items: { type: 'object', fields: { item: str('medkit'), weight: num(0, 10000, 1) } },
      default: [],
    },
    guaranteedItems: { type: 'array', items: { type: 'string', minLength: 1 }, default: [] },
    guaranteedBoost: bool(false),
  },
});

/** Schéma de `config/items.json` : objets au sol et tables de loot par type de mob. */
export const ITEMS_SCHEMA = {
  type: 'object',
  fields: {
    pickupRadius: num(0.3, 5, 1.2),
    lifetime: num(0, 600, 30),
    blinkTime: num(0, 60, 5),
    maxDrops: num(1, 500, 60, { integer: true }),
    items: {
      type: 'object',
      fields: {
        medkit: itemSchema('heal', 10, 'none', '#e53935', '+'),
        helmet: itemSchema('armor', 15, 'none', '#42a5f5', 'H'),
        vest: itemSchema('armor', 100, 'none', '#1e88e5', 'V'),
        ammo_bullets: itemSchema('ammo', 20, 'bullets', '#ffb300', 'B'),
        ammo_shells: itemSchema('ammo', 6, 'shells', '#ef6c00', 'S'),
        ammo_rockets: itemSchema('ammo', 2, 'rockets', '#8d6e63', 'R'),
      },
    },
    lootTables: {
      type: 'object',
      fields: Object.fromEntries(ENEMY_IDS.map((id) => [id, lootTableSchema()])),
    },
  },
};

/** Schéma d'un boost : effets (multiplicateurs / drapeaux) et durée. */
const boostSchema = (durationDef, weightDef, colorHex, glyph, extra = {}) => ({
  type: 'object',
  fields: {
    duration: num(0.5, 600, durationDef),
    weight: num(0, 10000, weightDef),
    speedMultiplier: num(0.1, 10, 1),
    damageMultiplier: num(0.1, 100, 1),
    fireRateMultiplier: num(0.1, 10, 1),
    infiniteAmmo: bool(false),
    invincible: bool(false),
    regenPerSecond: num(0, 1000, 0),
    color: color(colorHex),
    glyph: str(glyph),
    ...extra,
  },
});

/** Schéma de `config/boosts.json` : boosts temporaires, taux de drop par type de mob. */
export const BOOSTS_SCHEMA = {
  type: 'object',
  fields: {
    groundLifetime: num(1, 600, 15),
    blinkTime: num(0, 60, 4),
    dropChance: {
      type: 'object',
      fields: {
        normal: num(0, 1, 0.03),
        crawler: num(0, 1, 0.03),
        bat: num(0, 1, 0.03),
        spitter: num(0, 1, 0.04),
        elite: num(0, 1, 0.2),
        boss: num(0, 1, 1),
      },
    },
    boosts: {
      type: 'object',
      fields: {
        speed: boostSchema(15, 3, '#4fc3f7', 'S', { speedMultiplier: num(0.1, 10, 1.1) }),
        damage: boostSchema(15, 3, '#ff7043', 'D', { damageMultiplier: num(0.1, 100, 1.25) }),
        infiniteAmmo: boostSchema(10, 2, '#ffee58', 'A', { infiniteAmmo: bool(true) }),
        invincibility: boostSchema(8, 1, '#ce93d8', 'I', { invincible: bool(true) }),
        regen: boostSchema(12, 3, '#66bb6a', '+', { regenPerSecond: num(0, 1000, 5) }),
      },
    },
  },
};


export const WORLD_TEXTURE_IDS = [
  'wall', 'crate', 'concrete', 'floor', 'ceiling',
  'bunker_wall', 'ammo_crate', 'steel_pillar', 'bunker_floor', 'bunker_ceiling',
  'lab_wall', 'bio_crate', 'containment_pillar', 'lab_floor', 'lab_ceiling',
  'foundry_wall', 'slag_crate', 'obsidian_pillar', 'foundry_floor', 'foundry_ceiling',
];

export const AMBIENT_PRESETS = ['industrial', 'bunker', 'reactor', 'foundry'];

/** Schéma des cartes (`maps/*.json`) : grille ASCII, surfaces, obstacles, ambiance visuelle & sonore, lumières. */
export const MAP_SCHEMA = {
  type: 'object',
  fields: {
    order: num(0, 9999, 100, { integer: true }),
    name: { type: 'localizedString', minLength: 1 },
    shape: { type: 'localizedString', default: '' },
    description: { type: 'localizedString', default: '' },
    cellSize: num(0.5, 10, 2),
    wallHeight: num(1, 20, 4),
    ceilingHeight: num(1, 20, 4),
    surfaces: {
      type: 'object',
      fields: {
        wall: { type: 'string', enum: WORLD_TEXTURE_IDS, default: 'wall' },
        floor: { type: 'string', enum: WORLD_TEXTURE_IDS, default: 'floor' },
        ceiling: { type: 'string', enum: WORLD_TEXTURE_IDS, default: 'ceiling' },
      },
    },
    ambient: {
      type: 'object',
      fields: {
        preset: { type: 'string', enum: AMBIENT_PRESETS, default: 'industrial' },
        baseFreq: num(20, 400, 55),
        detuneFreq: num(20, 600, 57.5),
        filterFreq: num(40, 4000, 220),
        lfoRate: num(0.02, 10, 0.14),
        noiseLevel: num(0, 1, 0.04),
        gain: num(0, 0.5, 0.14),
      },
    },
    obstacles: {
      type: 'array',
      minLength: 0,
      items: {
        type: 'object',
        fields: {
          char: { type: 'string', minLength: 1 },
          height: num(0.05, 20),
          texture: { type: 'string', enum: WORLD_TEXTURE_IDS, default: 'crate' },
        },
      },
    },
    theme: {
      type: 'object',
      fields: {
        background: color('#14110e'),
        fogColor: color('#14110e'),
        fogNear: num(0, 500, 6),
        fogFar: num(1, 500, 38),
        ambientColor: color('#a89880'),
        ambientIntensity: num(0, 10, 1.1),
      },
    },
    lights: {
      type: 'array',
      items: {
        type: 'object',
        fields: {
          x: num(-1000, 1000),
          z: num(-1000, 1000),
          y: num(0, 20, 3),
          color: color('#ff9a55'),
          intensity: num(0, 100, 30),
          distance: num(0, 500, 16),
        },
      },
      default: [],
    },
    grid: { type: 'array', minLength: 3, items: { type: 'string', minLength: 3 } },
  },
};

/** Registre des schémas par nom de fichier (`config/<nom>.json`, `maps/<nom>.json`). */
const SCHEMAS = {
  config: {
    settings: SETTINGS_SCHEMA,
    player: PLAYER_SCHEMA,
    weapons: WEAPONS_SCHEMA,
    enemies: ENEMIES_SCHEMA,
    waves: WAVES_SCHEMA,
    items: ITEMS_SCHEMA,
    boosts: BOOSTS_SCHEMA,
  },
  maps: { arena1: MAP_SCHEMA },
  i18n: {},
};

/**
 * Enregistre le schéma d'un fichier (utilisé par les phases suivantes :
 * `player`, `weapons`, `enemies`, `waves`, `items`, `boosts`, `maps`).
 * @param {'config'|'maps'|'i18n'} group
 * @param {string} name Nom du fichier sans extension
 * @param {object} schema
 */
export function registerSchema(group, name, schema) {
  SCHEMAS[group][name] = schema;
}

function parseJson(raw, label) {
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new ConfigError(label, '(JSON)', `syntaxe invalide : ${e.message}`);
  }
}

function loadGroup(group, files, dir, warnings) {
  const out = {};
  for (const [path, raw] of Object.entries(files)) {
    const name = path.split('/').pop().replace(/\.json$/, '');
    if ((group === 'i18n' || group === 'maps') && (name === 'template' || name.startsWith('_'))) {
      continue;
    }
    const label = `${dir}/${name}.json`;
    const data = parseJson(raw, label);
    const schema = SCHEMAS[group]?.[name] || (group === 'maps' ? MAP_SCHEMA : null);
    if (schema) {
      const ctx = new ValidationContext(label);
      out[name] = validate(data, schema, ctx);
      warnings.push(...ctx.warnings);
    } else {
      out[name] = data;
    }
  }
  for (const name of REQUIRED_FILES[group]) {
    if (!(name in out)) {
      throw new ConfigError(`${dir}/${name}.json`, '(fichier)', 'fichier requis introuvable');
    }
  }
  return out;
}

/**
 * Charge et valide tous les JSON du moteur.
 * @returns {{ config: object, maps: object, i18n: object, warnings: string[] }}
 * @throws {ConfigError} sur erreur bloquante
 */
export function loadConfigs() {
  const warnings = [];
  const config = loadGroup('config', configFiles, 'engine/config', warnings);
  const maps = loadGroup('maps', mapFiles, 'engine/maps', warnings);
  const i18n = loadGroup('i18n', i18nFiles, 'engine/i18n', warnings);
  return { config, maps, i18n, warnings };
}

export { ValidationContext };
