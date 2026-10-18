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
    this.bestScore = 0;
    this.settings = structuredClone(defaultSettings);
    this.load();
  }

  /** Relit la sauvegarde ; retourne `true` si elle était valide. */
  load() {
    this.bestScore = 0;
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
    this.bestScore = Number.isFinite(data.bestScore) && data.bestScore > 0 ? Math.floor(data.bestScore) : 0;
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

  /** Enregistre un score s'il bat le record ; retourne `true` si c'est un nouveau record. */
  submitScore(score) {
    if (!Number.isFinite(score) || score <= this.bestScore) return false;
    this.bestScore = Math.floor(score);
    this._persist();
    return true;
  }

  /** Réinitialise uniquement le meilleur score à 0 et persiste. */
  resetBestScore() {
    this.bestScore = 0;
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
