# Internationalisation (i18n) — SlayZombie

Ce dossier contient les dictionnaires de localisation du jeu.

## Fichiers existants

- `fr.json` : Français (langue par défaut / repli)
- `en.json` : Anglais
- `template.json` : Modèle complet avec toutes les clés requises pour une nouvelle langue

## Comment ajouter une nouvelle langue

### 1. Dupliquer le template

Copiez `template.json` vers un nouveau fichier nommé selon le code ISO de la langue (ex: `es.json` pour l'espagnol, `de.json` pour l'allemand, `it.json` pour l'italien) :

```bash
cp engine/i18n/template.json engine/i18n/es.json
```

### 2. Traduire les textes

- Modifiez les valeurs dans votre nouveau fichier JSON.
- **Important** : Conservez intactes les variables entre accolades comme `{score}`, `{wave}`, `{amount}`, `{sec}`, `{weapon}`, `{type}`, etc.

### 3. Enregistrer le nom de la langue

Dans la section `"languages"` de votre nouveau fichier, ainsi que dans `fr.json` et `en.json`, ajoutez le libellé de la langue :

```json
"languages": {
  "fr": "Français",
  "en": "English",
  "es": "Español"
}
```

Le jeu découvrira automatiquement le nouveau fichier sans aucune configuration supplémentaire et l'ajoutera au sélecteur de langue dans les paramètres !
