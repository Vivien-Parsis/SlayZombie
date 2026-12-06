/** Aplatit un dictionnaire imbriqué en clés pointées : `{ a: { b: 'x' } }` → `{ 'a.b': 'x' }`. */
export function flattenDictionary(obj, label = 'i18n', prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      out[path] = v;
    } else if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      flattenDictionary(v, label, path, out);
    } else {
      console.warn(`[I18n] ${label} › ${path} : une chaîne était attendue, clé ignorée.`);
    }
  }
  return out;
}

/** Détecte la langue préférée du navigateur parmi les langues disponibles. */
export function detectBrowserLanguage(availableLanguages, fallback = 'fr') {
  if (typeof navigator === 'undefined') return fallback;
  const navLangs = navigator.languages || (navigator.language ? [navigator.language] : []);
  for (const lang of navLangs) {
    if (!lang) continue;
    const code = lang.split('-')[0].toLowerCase();
    const isAvailable = Array.isArray(availableLanguages)
      ? availableLanguages.includes(code)
      : (code in availableLanguages);
    if (isAvailable) return code;
  }
  return fallback;
}

/**
 * Gestion des langues : textes récupérés par clé (`menu.play`), interpolation `{nom}`,
 * retour au français si la clé manque dans la langue choisie.
 */
export class I18n {
  /**
   * @param {Record<string, object>} dictionaries Dictionnaires bruts par code de langue
   * @param {{ language?: string, fallback?: string }} [options]
   */
  constructor(dictionaries, { language, fallback = 'fr' } = {}) {
    this.fallback = fallback;
    this.dictionaries = {};
    for (const [code, dict] of Object.entries(dictionaries)) {
      this.dictionaries[code] = flattenDictionary(dict, `${code}.json`);
    }
    if (!this.dictionaries[fallback]) {
      throw new Error(`[I18n] dictionnaire de repli "${fallback}" introuvable`);
    }
    this._listeners = new Set();
    this._warned = new Set();
    this.language = fallback;
    const initialLang = language || detectBrowserLanguage(Object.keys(this.dictionaries), fallback);
    this.setLanguage(initialLang);
  }

  get languages() {
    return Object.keys(this.dictionaries);
  }

  /** Change la langue (repli sur le français si inconnue) et notifie les abonnés. */
  setLanguage(code) {
    if (!this.dictionaries[code]) {
      console.warn(`[I18n] langue inconnue "${code}" : retour à "${this.fallback}".`);
      code = this.fallback;
    }
    const changed = code !== this.language;
    this.language = code;
    if (typeof document !== 'undefined') document.documentElement.lang = code;
    if (changed) this._listeners.forEach((fn) => fn(code));
  }

  /** Abonnement aux changements de langue ; retourne la fonction de désabonnement. */
  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  /** Indique si une clé existe dans la langue courante ou le dictionnaire de repli. */
  has(key) {
    return (key in (this.dictionaries[this.language] ?? {})) ||
      (key in (this.dictionaries[this.fallback] ?? {}));
  }

  /**
   * Texte d'une clé. Clé absente de la langue courante → français ; absente partout → la clé brute.
   * @param {string} key
   * @param {Record<string, string|number>} [params] Valeurs pour les `{placeholders}`
   */
  t(key, params) {
    let text = this.dictionaries[this.language][key];
    if (text === undefined) {
      text = this.dictionaries[this.fallback][key];
      if (text === undefined) {
        this._warnOnce(`${this.language}:${key}`, `[I18n] clé introuvable : "${key}"`);
        return key;
      }
      this._warnOnce(`${this.language}:${key}`, `[I18n] clé "${key}" absente de ${this.language}.json : repli ${this.fallback}.`);
    }
    if (params) {
      text = text.replace(/\{(\w+)\}/g, (m, name) => (name in params ? String(params[name]) : m));
    }
    return text;
  }

  /** Clés du français absentes d'une langue (contrôle de complétude des traductions). */
  missingKeys(code) {
    const target = this.dictionaries[code] ?? {};
    return Object.keys(this.dictionaries[this.fallback]).filter((k) => !(k in target));
  }

  _warnOnce(id, message) {
    if (this._warned.has(id)) return;
    this._warned.add(id);
    console.warn(message);
  }
}
