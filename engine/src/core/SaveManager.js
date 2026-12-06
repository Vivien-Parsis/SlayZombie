import { SETTINGS_SCHEMA, ValidationContext, validate } from './ConfigLoader.js';

export const SAVE_KEY = 'slayzombie.save';
export const SAVE_VERSION = 1;

/** localStorage si disponible (peut lever une exception en navigation privée), sinon mémoire. */
function createStorage() {
  try {
    const probe = '__slayzombie_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    console.warn('[Save] localStorage indisponible : sauvegarde en mémoire uniquement.');
    const mem = new Map();
    return {
      getItem: (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => mem.set(k, String(v)),
      removeItem: (k) => mem.delete(k),
    };
  }
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function deepMerge(base, patch) {
  const out = structuredClone(base);
  for (const [k, v] of Object.entries(patch ?? {})) {
    out[k] = isPlainObject(v) && isPlainObject(out[k]) ? deepMerge(out[k], v) : v;
  }
  return out;
}

/**
 * Sauvegarde versionnée dans `localStorage` (fonctionne aussi dans Electron).
 *
 * Format : `{ version, bestScore, settings }`.
 * Données corrompues, illisibles ou d'une autre version => valeurs par défaut (sans planter).
 */
export class SaveManager {
  /**
   * @param {object} defaultSettings Réglages par défaut (issus de `config/settings.json`)
   * @param {Storage} [storage]
   */
  constructor(defaultSettings, storage = createStorage()) {
    this.defaults = defaultSettings;
    this.storage = storage;
    this.bestScores = {};
    this.settings = structuredClone(defaultSettings);
    this.load();
  }

  /** Record global (meilleur score toutes arènes confondues). */
  get bestScore() {
    let max = 0;
    for (const val of Object.values(this.bestScores)) {
      if (Number.isFinite(val) && val > max) max = val;
    }
    return max;
  }

  /** Meilleur score enregistré sur une arène donnée. */
  getBestScore(mapId = 'arena1') {
    const val = this.bestScores[mapId];
    return Number.isFinite(val) && val > 0 ? val : 0;
  }

  /** Relit la sauvegarde ; retourne `true` si elle était valide. */
  load() {
    this.bestScores = {};
    this.settings = structuredClone(this.defaults);
    this.hasSave = false;

    let raw = null;
    try {
      raw = this.storage.getItem(SAVE_KEY);
    } catch (e) {
      console.warn('[Save] lecture impossible :', e);
    }
    if (raw === null) return false;

    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      console.warn('[Save] sauvegarde corrompue (JSON invalide) : valeurs par défaut.');
      return false;
    }
    if (!isPlainObject(data) || data.version !== SAVE_VERSION) {
      console.warn(`[Save] version de sauvegarde incompatible (${data?.version}) : valeurs par défaut.`);
      return false;
    }

    this.settings = this._sanitize(data.settings, this.defaults);
    if (isPlainObject(data.bestScores)) {
      for (const [mapId, val] of Object.entries(data.bestScores)) {
        if (typeof mapId === 'string' && mapId && Number.isFinite(val) && val > 0) {
          this.bestScores[mapId] = Math.floor(val);
        }
      }
    }
    // Migration transparente d'une sauvegarde antérieure (champ global `bestScore` → `arena1`)
    if (Number.isFinite(data.bestScore) && data.bestScore > 0 && !this.bestScores.arena1 && Object.keys(this.bestScores).length === 0) {
      this.bestScores.arena1 = Math.floor(data.bestScore);
    }
    this.hasSave = true;
    return true;
  }

  _sanitize(settings, fallback) {
    const ctx = new ValidationContext('localStorage');
    try {
      return validate(settings, SETTINGS_SCHEMA, ctx, '', fallback);
    } catch (e) {
      console.warn('[Save] réglages illisibles : valeurs de repli.', e);
      return structuredClone(fallback);
    }
  }

  _persist() {
    const payload = JSON.stringify({
      version: SAVE_VERSION,
      bestScore: this.bestScore,
      bestScores: this.bestScores,
      settings: this.settings,
    });
    try {
      this.storage.setItem(SAVE_KEY, payload);
    } catch (e) {
      console.warn('[Save] écriture impossible :', e);
    }
  }

  /**
   * Fusionne un patch (profond) dans les réglages, le valide et le sauvegarde.
   * Une valeur invalide conserve la valeur actuelle.
   */
  updateSettings(patch) {
    this.settings = this._sanitize(deepMerge(this.settings, patch), this.settings);
    this._persist();
    return this.settings;
  }

  /** Enregistre un score sur l'arène donnée s'il bat son record ; retourne `true` si nouveau record. */
  submitScore(score, mapId = 'arena1') {
    const key = mapId || 'arena1';
    const currentBest = this.getBestScore(key);
    if (!Number.isFinite(score) || score <= currentBest) return false;
    this.bestScores[key] = Math.floor(score);
    this._persist();
    return true;
  }

  /** Réinitialise le record d'une arène précise (ou de toutes les arènes si `mapId` est omis) et persiste. */
  resetBestScore(mapId = null) {
    if (mapId) {
      delete this.bestScores[mapId];
    } else {
      this.bestScores = {};
    }
    this._persist();
    return 0;
  }

  /** Restaure tous les paramètres aux valeurs par défaut sans modifier le meilleur score. */
  resetSettings() {
    this.settings = structuredClone(this.defaults);
    this._persist();
    return this.settings;
  }

  /** Efface la sauvegarde et revient aux valeurs par défaut. */
  reset() {
    try {
      this.storage.removeItem(SAVE_KEY);
    } catch (e) {
      console.warn('[Save] suppression impossible :', e);
    }
    this.load();
  }
}
