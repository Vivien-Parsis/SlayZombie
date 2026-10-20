# Guide de création de cartes (Maps) — SlayZombie

Ce dossier contient les fichiers de configuration JSON définissant les arènes et niveaux 3D de **SlayZombie**.

---

## 📁 Fichiers disponibles

- `arena1.json` : Carte officielle par défaut.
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

### 3. Utiliser la carte dans le jeu

Dans `engine/src/main.js`, remplacez ou sélectionnez votre carte :

```javascript
const map = new GameMap(maps.arena2, 'engine/maps/arena2.json');
```

---

## 🗺️ Anatomie d'un fichier de carte

```json
{
  "name": "Nom de l'arène affiché",
  "cellSize": 2,
  "wallHeight": 4,
  "ceilingHeight": 4,
  "obstacles": [ ... ],
  "theme": { ... },
  "lights": [ ... ],
  "grid": [ ... ]
}
```

### 1. Paramètres généraux

| Propriété | Type | Description |
| --- | --- | --- |
| `name` | `string` | Nom de la carte. |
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

### 3. Obstacles personnalisés (`obstacles`)

Permet d'associer n'importe quel caractère de la grille à une hauteur et une texture 3D spécifique :

```json
"obstacles": [
  { "char": "1", "height": 0.6, "texture": "crate" },
  { "char": "2", "height": 1.1, "texture": "crate" },
  { "char": "3", "height": 2.5, "texture": "concrete" },
  { "char": "4", "height": 4.0, "texture": "wall" }
]
```

- **Hauteur & Saut du joueur** :
  - Si `height` $\le$ `jumpHeight` (ex: `0.6` m ou `1.1` m) : Le joueur peut **sauter par-dessus** ou **monter dessus** pour prendre de la hauteur !
  - Si `height` $>$ `jumpHeight` (ex: `2.5` m ou `4.0` m) : L'obstacle sert de couverture haute infranchissable.
- **Textures disponibles** :
  - `"crate"` : Caisse de ravitaillement en bois pixel art rétro.
  - `"concrete"` : Pilier ou bloc de béton fissuré post-apocalyptique.
  - `"wall"` : Mur de briques sombres.

---

### 4. Ambiance visuelle (`theme`)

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
