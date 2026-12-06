# Guide de création de cartes (Maps) — SlayZombie

Ce dossier contient les fichiers de configuration JSON définissant les arènes et niveaux 3D de **SlayZombie**.

---

## 📁 Fichiers disponibles

- `arena1.json` : **Complexe H** (`22×38`) — Entrepôt industriel symétrique en H.
- `arena2_semicircle.json` : **Hémicycle Oméga** (`25×42`) — Amphithéâtre souterrain en demi-cercle.
- `arena3_circle.json` : **Rotonde Zéro** (`46×46`) — Dôme circulaire avec plateforme centrale et anneau de piliers.
- `arena4_octagon.json` : **Fosse Octogone** (`52×52`) — Vaste fonderie octogonale à huit bastions.
- `template.json` : Modèle complet commenté prêt à être dupliqué.

---

## 🚀 Comment créer une nouvelle carte en 3 étapes

### 1. Dupliquer le template

Copiez `template.json` sous le nom de votre choix (ex: `arena2.json`, `bunker.json`, `courtyard.json`) :

```bash
cp engine/maps/template.json engine/maps/arena2.json
```

### 2. Personnaliser le fichier JSON

Ouvrez votre nouveau fichier et modifiez le nom, la grille ASCII, les obstacles et les lumières selon vos envies (détails ci-dessous).

### 3. Sélectionner et prévisualiser la carte dans le jeu

Toute carte `.json` placée dans `engine/maps/` (hors `template.json` et fichiers préfixés par `_`) est **automatiquement détectée, validée au démarrage et proposée dans l'écran de sélection d'arène** (accessible en cliquant sur **Jouer**), avec génération automatique de sa miniature, de son plan tactique 2D et de son aperçu panoramique 3D.

---

## 🗺️ Anatomie d'un fichier de carte

```json
{
  "order": 5,
  "name": { "fr": "Nom de l'arène", "en": "Arena Name" },
  "shape": { "fr": "Bunker", "en": "Bunker" },
  "description": { "fr": "Description tactique...", "en": "Tactical description..." },
  "cellSize": 2,
  "wallHeight": 4,
  "ceilingHeight": 4,
  "obstacles": [ ... ],
  "theme": { ... },
  "lights": [ ... ],
  "grid": [ ... ]
}
```

### 1. Paramètres généraux & métadonnées

| Propriété | Type | Description |
| --- | --- | --- |
| `order` | `number` *(optionnel)* | Ordre d'affichage dans le sélecteur de carte (`100` par défaut). |
| `name` | `string` ou `{ fr, en, ... }` | Nom de la carte (chaîne simple ou objet traduit par code langue). |
| `shape` | `string` ou `{ fr, en, ... }` *(optionnel)* | Badge court de forme géométrique affiché dans le sélecteur (ex: `"Cercle"`). |
| `description` | `string` ou `{ fr, en, ... }` *(optionnel)* | Texte descriptif affiché dans le panneau d'aperçu du sélecteur de carte. |
| `cellSize` | `number` | Largeur et profondeur de chaque case en mètres (généralement `2`). |
| `wallHeight` | `number` | Hauteur en mètres des murs extérieurs `#` (ex: `4`). |
| `ceilingHeight` | `number` | Hauteur du plafond en mètres (ex: `4`). |

---

### 2. La Grille ASCII (`grid`)

La carte est dessinée ligne par ligne sous forme d'une matrice de caractères de même longueur :

| Caractère | Signification | Comportement en jeu |
| --- | --- | --- |
| `#` | **Mur plein** | Infranchissable, hauteur égale à `wallHeight`, bloque les déplacements, les tirs et la vue. |
| `.` | **Sol libre** | Espace praticable au sol par le joueur et les monstres. |
| `P` | **Départ Joueur** | Position de spawn initiale du joueur. **(Obligatoire, 1 seul par carte)**. |
| `M` | **Spawn Monstre** | Points d'apparition des vagues d'ennemis. *(Plusieurs conseillés, aux coins ou recoins)*. |
| `1`, `2`, `3`... | **Obstacle custom** | Obstacle personnalisé dont la hauteur et la texture sont définies dans `obstacles`. |

> **Règle importante** : Toutes les chaînes de la grille doivent avoir **exactement la même longueur** (arène rectangulaire fermée par des `#` tout autour).

---

### 3. Surfaces (`surfaces`) & Obstacles personnalisés (`obstacles`)

Le bloc `surfaces` permet de personnaliser les textures des murs `#`, du sol et du plafond de l'arène, tandis que `obstacles` associe chaque chiffre/caractère de la grille à une hauteur et une texture 3D :

```json
"surfaces": {
  "wall": "bunker_wall",
  "floor": "bunker_floor",
  "ceiling": "bunker_ceiling"
},
"obstacles": [
  { "char": "1", "height": 0.6, "texture": "ammo_crate" },
  { "char": "2", "height": 1.15, "texture": "ammo_crate" },
  { "char": "3", "height": 2.8, "texture": "steel_pillar" },
  { "char": "4", "height": 3.9, "texture": "bunker_wall" }
]
```

- **Hauteur & Saut du joueur** :
  - Si `height` $\le$ `jumpHeight` (ex: `0.5` m à `1.15` m) : Le joueur peut **sauter par-dessus** ou **monter dessus** pour prendre de la hauteur !
  - Si `height` $>$ `jumpHeight` (ex: `1.9` m à `4.6` m) : L'obstacle sert de couverture haute infranchissable.
- **20 textures `64×64` (Palette SZ-48) disponibles** :
  - *Industriel (défaut)* : `"wall"`, `"crate"`, `"concrete"`, `"floor"`, `"ceiling"`
  - *Bunker blindé* : `"bunker_wall"`, `"ammo_crate"`, `"steel_pillar"`, `"bunker_floor"`, `"bunker_ceiling"`
  - *Labo bio-confinement* : `"lab_wall"`, `"bio_crate"`, `"containment_pillar"`, `"lab_floor"`, `"lab_ceiling"`
  - *Fonderie infernale* : `"foundry_wall"`, `"slag_crate"`, `"obsidian_pillar"`, `"foundry_floor"`, `"foundry_ceiling"`

---

### 4. Ambiance sonore par arène (`ambient`)

Chaque arène peut définir son propre paysage sonore procédural Web Audio API (joué en partie ainsi que dans l'aperçu 3D) :

```json
"ambient": {
  "preset": "foundry",
  "baseFreq": 38,
  "detuneFreq": 39.6,
  "filterFreq": 155,
  "lfoRate": 0.15,
  "noiseLevel": 0.065,
  "gain": 0.15
}
```

- `preset` : `"industrial"`, `"bunker"`, `"reactor"` ou `"foundry"`.
- `baseFreq` / `detuneFreq` : Fréquences fondamentales (Hz) des oscillateurs d'ambiance.
- `filterFreq` / `lfoRate` : Fréquence centrale du filtre résonant et vitesse de modulation LFO (Hz).
- `noiseLevel` / `gain` : Intensité du souffle atmosphérique filtré et volume global de l'ambiance.

---

### 5. Ambiance visuelle (`theme`)

Définit l'éclairage ambiant et le brouillard volumétrique :

```json
"theme": {
  "background": "#14110e",
  "fogColor": "#14110e",
  "fogNear": 6,
  "fogFar": 40,
  "ambientColor": "#a89880",
  "ambientIntensity": 1.1
}
```

- `fogNear` : Distance en mètres où le brouillard commence à apparaître.
- `fogFar` : Distance où la visibilité devient nulle (masque le fond).
- `ambientIntensity` : Luminosité globale minimale pour que la scène ne soit pas totalement noire.

---

### 5. Lumières 3D ponctuelles (`lights`)

Sources lumineuses dynamiques créant des atmosphères tamisées ou des zones chaudes :

```json
"lights": [
  {
    "x": 6,
    "z": 4,
    "y": 3,
    "color": "#ff9a55",
    "intensity": 30,
    "distance": 18
  }
]
```

- `x`, `z` : Position en cases de la grille (colonne et ligne). Le moteur multiplie automatiquement par `cellSize` pour placer la lumière en mètres 3D (ex: pour le centre de la colonne 5, `x = 5.5`).
- `y` : Hauteur de la source lumineuse par rapport au sol en mètres (défaut : sous le plafond, ex: `3.4` m).
- Des spots lumineux 3D visibles sont automatiquement modélisés et fixés au plafond à ces emplacements.
- `color` : Couleur hexadécimale de la torche / lampe.
- `intensity` : Puissance de la lumière.
- `distance` : Rayon de portée de la lumière en mètres.
