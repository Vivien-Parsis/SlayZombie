# SlayZombie

**SlayZombie** est un FPS rétro post-apocalyptique solo mêlant un environnement **3D** et des entités en **sprites pixel art 2D** (*billboarding*), directement inspiré des classiques **Doom (1 & 2)**.

Vous incarnez un survivant pris au piège dans une arène industrielle infestée et devez survivre au plus grand nombre possible de vagues infinies de morts-vivants, débloquer un arsenal de plus en plus dévastateur et repousser le colosse **Goliath**.

Le jeu est exécutable directement dans un **navigateur Web**, en **application de bureau portable Windows (Electron)** ou hébergé via un conteneur **Docker (Nginx Alpine)**.

---

## Sommaire de la documentation du projet

Le dépôt est accompagné de guides spécialisés dans chaque sous-dossier :

- **[`PROJECT.md`](PROJECT.md)** — Cahier des charges complet, contraintes techniques et feuille de route par phases.
- **[`SOURCE.md`](SOURCE.md)** — Registre exhaustif des ressources et licences libres (**CC0** / **SIL OFL**, zéro clause NC/ND).
- **[`engine/config/README.md`](engine/config/README.md)** — Guide détaillé de tous les fichiers JSON de configuration et d'équilibrage.
- **[`engine/maps/README.md`](engine/maps/README.md)** — Guide de création de nouvelles arènes ASCII/JSON (avec gabarit [`template.json`](engine/maps/template.json)).
- **[`engine/i18n/README.md`](engine/i18n/README.md)** — Guide d'ajout de nouvelles langues (avec gabarit [`template.json`](engine/i18n/template.json)).
- **[`engine/assets/README.md`](engine/assets/README.md)** & **[`engine/assets/PALETTE.md`](engine/assets/PALETTE.md)** — Charte graphique Pixel Art, résolutions par catégorie et palette officielle unique **SZ-48** (48 couleurs).
- **[`engine/sprite/README.md`](engine/sprite/README.md)** — Architecture des générateurs procéduraux de spritesheets et textures 2D.

---

## Fonctionnement du jeu

### 1. Contrôles & Déplacements
> **Périphériques pris en charge (Disclaimer)** : **SlayZombie** se joue **exclusivement au clavier et à la souris**. Le mode tactile (smartphones / tablettes) et les manettes (*gamepads*) ne sont pas pris en charge pour l'instant — un bandeau d'avertissement dédié est affiché directement dans l'application (et mis en évidence si un écran tactile ou une manette est détecté).

Le moteur prend nativement en charge les claviers **AZERTY (ZQSD)**, **QWERTY (WASD)** et les **touches fléchées**, avec redéfinition complète dans le menu *Paramètres › Contrôles* :

| Action | Commande par défaut | Détail |
| :--- | :--- | :--- |
| **Se déplacer** | `Z Q S D` / `W A S D` | Déplacements rapides avec collisions AABB et glissement le long des murs |
| **Sauter** | `Espace` | Saut unique au sol permettant de franchir les obstacles bas et d'esquiver l'acide |
| **Sprinter** | `Maj` (*Shift*) | Vitesse ×1.5 consommant l'endurance (impossible en visant ou à endurance vide) |
| **Tirer** | `Clic gauche` | Tir semi-automatique ou rafale automatique selon l'arme équipée |
| **Viser (ADS)** | `Clic droit` | Remonte l'arme dans l'axe, zoome le FOV et resserre de 50 % le cône de dispersion |
| **Recharger** | `R` | Recharge depuis la réserve (automatique lorsque le chargeur est vide) |
| **Changer d'arme** | `Molette` ou `1` à `5` | Parcourt uniquement les armes déjà débloquées |
| **Pause** | `Échap` | Gèle intégralement la simulation (automatique en cas de perte de focus) |
| **Plein écran** | `F11` (Electron) / Menu | Bascule entre mode fenêtré et plein écran |

### 2. Arsenal, Progression & Précision dynamique
Le joueur débute chaque partie avec deux armes, puis débloque une nouvelle arme lourde **toutes les 10 vagues** (accompagnée d'une réserve initiale de munitions) :

1. **Pétoire rouillée (`rusty_pistol`, dès la vague 1)** : Arme de secours artisanale à **munitions infinies**, portée réduite et forte dispersion.
2. **Pistolet 9mm (`pistol`, dès la vague 1)** : Arme la plus précise au premier tir, idéale pour enchaîner les *headshots*.
3. **Fusil à pompe (`shotgun`, débloqué à la vague 10)** : Projette 8 plombs dans un cône fixe dévastateur à courte portée (resserré en visant).
4. **Fusil d'assaut (`rifle`, débloqué à la vague 20)** : Tir automatique à haute cadence ; précis au coup par coup mais se disperse en rafale prolongée.
5. **Lance-roquettes (`launcher`, débloqué à la vague 30)** : Tire une ogive explosive infligeant de lourds dégâts de zone décroissants avec la distance.

> **Dispersion & Recul** : L'écartement du viseur dynamique reflète en temps réel la dispersion actuelle. Courir, sprinter ou sauter élargit le cône de tir, tandis que s'arrêter et viser (`Clic droit`) le réduit. Chaque tir applique un recul visuel (caméra + arme) sans fausser la trajectoire réelle au centre du viseur.

### 3. Bestiaire & Vagues infinies
Les ennemis apparaissent par vagues de plus en plus nombreuses et résistantes (jusqu'à **50 monstres actifs simultanément**, le surplus attendant en file de spawn) :

- **Pool de monstres standards (*dès la vague 1*, pondéré via `standardPool` dans `waves.json`)** :
  - **Zombie Normal** : Poursuit le joueur au corps à corps.
  - **Rampant (*Crawler*)** : Infecté mutilé rampant rapidement au ras du sol (`0.82 m`), forçant à abaisser la visée.
  - **Chauve-souris infectée (*Bat*)** : Prédateur ailé rapide et fragile volant à hauteur d'yeux par-dessus les caisses basses avant de piquer au contact.
- **Cracheur / Spitter** (*dès la vague 3*) : Fragile mais garde ses distances et crache des globes d'acide lents esquivables (notamment en sautant).
- **Zombie Élite** (*dès la vague 5*) : Juggernaut tactique rapide et lourdement blindé, plus généreux en butin.
- **Boss Goliath** (*toutes les 10 vagues*) : Colosse démoniaque aux PV massifs. Sa mort garantit le drop d'un **plastron (+100 armure)** et d'un **boost temporaire**.

### 4. Santé, Armure, Butin & Boosts
- **Règle d'armure (50 %)** : Tant que vous possédez de l'armure, les dégâts subis sont réduits de moitié (50 % absorbés par l'armure, 50 % retirés aux PV).
- **Objets au sol** : Trousse de soin (**+10 PV**), Casque (**+15 armure**), Plastron (**+100 armure**), et caisses de munitions (seules les munitions des armes déjà débloquées peuvent apparaître).
- **5 Boosts temporaires** : **Vitesse** (+10 %), **Dégâts** (+25 %), **Munitions infinies**, **Invincibilité** et **Régénération** de vie. Ramasser un boost déjà actif réinitialise sa durée ; différents boosts peuvent se cumuler simultanément.

### 5. Score, Accessibilité & Sauvegarde
- **Barème de score** : `+10 pts` par zombie/cracheur, `+50 pts` par élite, `+200 pts` par boss, `+25 pts` bonus par *headshot*, et `+100 pts` par vague survécue.
- **Sauvegarde locale** : Le meilleur score, les touches, le volume, la sensibilité, le FOV (60°–110°), l'échelle de rendu (50 %–100 %), la langue (`FR`/`EN`) et les options d'accessibilité (réduction des flashs, désactivation secousses / balancement / recul, sous-titres sonores) sont sauvegardés de façon versionnée dans `localStorage`.

---

## Configuration & Personnalisation (JSON)

Toute l'équilibrage du jeu est piloté sans toucher au code via les fichiers JSON du dossier [`engine/config/`](engine/config/README.md), validés au démarrage par `ConfigLoader.js` :

| Fichier | Paramètres clés configurables |
| :--- | :--- |
| [`engine/config/player.json`](engine/config/player.json) | `moveSpeed`, `sprintMultiplier`, `jumpHeight`, `gravity`, `maxHealth`, `maxArmor`, jauge et régénération d'endurance (`maxStamina`, `staminaDrain`, `staminaRegen`). |
| [`engine/config/weapons.json`](engine/config/weapons.json) | Plafonds `maxReserve` par type de munition, multiplicateurs de dispersion (`move`, `sprint`, `air`, `aim`), et stats complètes des 5 armes (`damage`, `pellets`, `fireRate`, `magazineSize`, `reloadTime`, `baseSpread`, `spreadPerShot`, `maxSpread`, `recoilPitch`, `explosionRadius`). |
| [`engine/config/enemies.json`](engine/config/enemies.json) | PV, vitesse, dégâts, portée, `headRatio` (zone critique de tir à la tête) et paramètres de tir à distance du cracheur (`preferredDistance`, `projectileSpeed`, `projectileDamage`). |
| [`engine/config/waves.json`](engine/config/waves.json) | `maxActiveEnemies` (50), taille des vagues (`base`, `perWave`, `max`), coefficients de scaling par vague, vagues d'entrée (`spitter`, `elite`), fréquence du boss (`everyNWaves: 10`), déblocage d'armes (`unlockEveryNWaves: 10`, `unlockOrder`) et points de `score`. |
| [`engine/config/items.json`](engine/config/items.json) | Valeurs de soin/armure/munitions, durée au sol (`lifetime`, `blinkTime`) et tables de probabilités pondérées (`lootTables`) par type de monstre. |
| [`engine/config/boosts.json`](engine/config/boosts.json) | Durée, multiplicateurs et taux d'apparition (`dropChance`) des 5 bonus temporaires. |
| [`engine/config/settings.json`](engine/config/settings.json) | Valeurs par défaut des réglages d'affichage, audio, contrôles et accessibilité. |
| [`engine/maps/*.json`](engine/maps/README.md) | 4 arènes officielles (`arena1.json` 22×38, `arena2_semicircle.json` demi-cercle 25×42, `arena3_circle.json` cercle 46×46, `arena4_octagon.json` octogone 52×52) définies par grille ASCII (`#` mur, `.` sol, `P` joueur, `M` spawn mob, `1`/`2`/`3` obstacles), détectées automatiquement dans le sélecteur d'arène avec prévisualisation 2D et 3D (voir [`engine/maps/README.md`](engine/maps/README.md)). |

> **Validation robuste** : Une valeur hors bornes déclenche un avertissement en console et bascule sur une valeur par défaut sûre. Une erreur de syntaxe JSON ou un champ critique invalide affiche un écran d'erreur dédié précisant exactement le fichier et le champ à corriger.

---

## Structure du projet

```text
SlayZombie/
├── .gitignore
├── .dockerignore              # Fichiers exclus du contexte de build Docker
├── Dockerfile                 # Build multi-stage (compilation Node/Vite + serveur Nginx Alpine)
├── package.json               # Dépendances (Three.js, Vite, Electron) et scripts npm
├── package-lock.json          # Verrouillage exact des dépendances npm
├── vite.config.js             # Configuration Vite (base relative './' compatible Electron)
├── electron-main.js           # Processus principal Electron (fenêtre, plein écran F11, quitter)
├── electron-preload.cjs       # Pont IPC sécurisé (contextBridge) Renderer ↔ Electron Main
├── index.html                 # Point d'entrée HTML5 (canvas 3D, couches HUD et menus)
├── README.md                  # Documentation générale, guide d'utilisation et de déploiement
├── PROJECT.md                 # Cahier des charges et suivi des phases de développement
├── SOURCE.md                  # Sources et licences de toutes les ressources (CC0 / SIL OFL)
├── public/                    # Icônes statiques de l'application (favicon, .ico, .png, .svg)
│   ├── favicon.ico
│   ├── icon.ico
│   ├── icon.png
│   └── icon.svg
├── scripts/
│   └── generate-icons.js      # Générateur des icônes (.ico, .png) depuis le SVG source
└── engine/
    ├── assets/                # Charte graphique et palette de couleurs
    │   ├── README.md          # Spécifications des résolutions et règles pixel art
    │   ├── PALETTE.md         # Documentation de la palette officielle SZ-48 (48 couleurs)
    │   ├── palette.json       # Palette SZ-48 au format JSON
    │   └── image/
    │       └── icon.svg
    ├── config/                # Fichiers JSON éditables d'équilibrage et de paramétrage
    │   ├── README.md          # Documentation détaillée des paramètres JSON
    │   ├── player.json        # Stats du joueur (PV, vitesse, saut, sprint, endurance)
    │   ├── settings.json      # Paramètres par défaut (FOV, rendu, audio, touches, accessibilité)
    │   ├── weapons.json       # Stats des 5 armes, munitions, dispersion et recul
    │   ├── enemies.json       # Stats des 4 types de zombies (normal, cracheur, élite, boss)
    │   ├── waves.json         # Progression infinie, boss, déblocage d'armes et score
    │   ├── items.json         # Soins, armures, munitions et tables de loot
    │   └── boosts.json        # Bonus temporaires et taux de drop
    ├── i18n/                  # Internationalisation (aucun texte en dur dans le code)
    │   ├── README.md          # Guide d'ajout d'une nouvelle langue
    │   ├── fr.json            # Français (langue par défaut / repli)
    │   ├── en.json            # Anglais
    │   └── template.json      # Gabarit prêt à traduire
    ├── maps/                  # Cartes d'arènes au format JSON + grille ASCII
    │   ├── README.md          # Guide de création de cartes
    │   ├── arena1.json        # Arène principale avec obstacles franchissables et couverts
    │   └── template.json      # Modèle vierge pour nouvelle carte
    ├── sprite/                # Générateurs procéduraux Canvas 2D (Palette SZ-48)
    │   ├── README.md          # Conventions techniques des générateurs pixel art
    │   ├── index.js           # Point d'entrée central des générateurs
    │   ├── EnemySprites.js    # Spritesheets 256×192 (4×3 frames 64×64) des mobs et acide
    │   ├── WeaponSprites.js   # Viewmodels FPS 64×64 (vue arrière axiale) et icônes HUD 56×36
    │   ├── ItemSprites.js     # Loots au sol 32×32 et icônes de boosts
    │   └── WorldTextures.js   # Textures seamless 64×64 (briques, caisses, béton, sol, plafond)
    ├── src/
    │   ├── main.js            # Initialisation, assemblage des modules et commandes console
    │   ├── core/              # Noyau du moteur
    │   │   ├── Game.js        # Boucle requestAnimationFrame, états (MENU, PLAYING, PAUSED, GAME_OVER)
    │   │   ├── ConfigLoader.js # Validation stricte des schémas JSON et écran d'erreur
    │   │   ├── SaveManager.js # Sauvegarde localStorage versionnée et tolérante aux pannes
    │   │   ├── I18n.js        # Traductions dynamiques et détection de la langue navigateur
    │   │   ├── ObjectPool.js  # Pooling mémoire sans GC (mobs, projectiles, particules, drops)
    │   │   ├── Palette.js     # Constantes de la palette SZ-48 et résolutions d'assets
    │   │   └── DebugOverlay.js # Overlay F3 (FPS, draw calls, hitboxes 3D, outils de test)
    │   ├── world/
    │   │   ├── Map.js         # Construction 3D par InstancedMesh, brouillard et éclairage
    │   │   └── Physics.js     # Collisions AABB (murs, obstacles franchissables, mobs, raycasts)
    │   ├── player/
    │   │   ├── Player.js      # Contrôles FPS, caméra, saut, sprint, santé et armure (50 %)
    │   │   └── Inventory.js   # Chargeurs et réserves plafonnées de munitions
    │   ├── combat/
    │   │   ├── Weapons.js     # Tirs hitscan/plombs/roquettes, dispersion, recul et viewmodel
    │   │   ├── Enemies.js     # IA de poursuite/contournement, cracheurs, headshots et pools
    │   │   └── TestTargets.js # Cibles d'entraînement pour tests balistiques
    │   ├── gameplay/
    │   │   ├── WaveManager.js # Vagues infinies, file d'attente, paliers d'armes et score
    │   │   ├── Drops.js       # Spawns de butin filtrés, clignotement et ramassage
    │   │   └── Boosts.js      # Gestion des multiplicateurs temporaires actifs
    │   ├── audio/
    │   │   └── AudioManager.js # Synthétiseur procédural Web Audio API et spatialisation HRTF 3D
    │   ├── fx/
    │   │   └── FxManager.js   # Flashs, sang, impacts, explosions et secousses caméra
    │   └── ui/
    │       └── UIManager.js   # HUD rétro Doom, viseur dynamique, menus, modales et sources
    └── styles/
        ├── fonts/             # Police locale Pixelify Sans (Regular & Bold)
        └── main.css           # Feuille de style pixel art du HUD, des menus et de l'overlay F3
```

---

## Prérequis & Installation

- **[Node.js](https://nodejs.org/)** (version 18 ou supérieure recommandée) et **npm**.

Installez les dépendances à la racine du projet :

```bash
npm install
```

---

## Lancement & Packaging

### 1. Version Web (Navigateur)

```bash
# Serveur de développement Vite avec rechargement à chaud (http://localhost:5173)
npm run dev

# Build optimisé de production dans dist/
npm run build

# Prévisualisation locale du build de production
npm run preview
```

### 2. Version Bureau Windows (Electron — Exécutable Portable)

```bash
# Compiler le jeu et ouvrir l'application Electron en local
npm run electron

# Générer l'exécutable Windows portable autonome (sans installateur)
npm run electron:build
```

L'exécutable portable autonome est généré dans `release/SlayZombie-1.0.0-Portable.exe` : il se lance directement d'un double-clic sans installation requise, avec gestion native du plein écran (`F11` ou menu *Paramètres*) et du bouton **Quitter**.

### 3. Déploiement avec Docker (Hébergement Web)

Le projet inclut un `Dockerfile` multi-stage compilant l'application avec `node:20-alpine` puis servant les fichiers statiques via `nginx:alpine` :

```bash
# 1. Construire l'image Docker
docker build -t slayzombie .

# 2. Lancer le conteneur sur le port 8080
docker run -d -p 8080:80 --name slayzombie slayzombie
```

Le jeu est alors immédiatement accessible sur `http://localhost:8080`.

---

## Mode Débogage & Commandes Console

Le mode debug affiche en temps réel les FPS, le temps de frame, le nombre de mobs actifs, les *draw calls*, les hitboxes 3D colorées (joueur, corps/tête des monstres, obstacles proches, trajectoires de tirs et rayons d'explosion) ainsi que des outils de test.

> [!NOTE]
> L'activation d'un outil de test marque la session en cours (`tainted`) et désactive l'enregistrement du meilleur score pour garantir l'intégrité des records.

### Raccourcis clavier
- **F3** : Afficher / masquer le panneau de débogage et les hitboxes (avec confirmation à la première ouverture).
- **F4** : Activer / désactiver l'invincibilité (*Godmode*).
- **F5** : Passer immédiatement à la vague suivante.
- **F6** : Débloquer toutes les armes et remplir toutes les munitions.
- **F7** : Provoquer la mort immédiate du joueur (test de l'écran *Game Over*).

### Commandes depuis la console du navigateur / DevTools (`F12`)
Pratique sur les claviers compacts ou ordinateurs portables où `F3` est associé aux touches multimédias `Fn` :

```javascript
debug();            // Bascule immédiatement l'overlay F3 (ou toggleDebug())
debug.invincible(); // Active / désactive l'invincibilité (F4)
debug.nextWave();   // Passe à la vague suivante (F5)
debug.giveAmmo();   // Débloque l'arsenal et remplit les munitions (F6)
debug.kill();       // Déclenche le Game Over (F7)
```

---

## Clarification sur l'usage de l'IA

Ce projet a été conçu et développé avec l'assistance d'outils d'**intelligence artificielle générative** (assistants de code IA) dans le cadre d'une démarche d'ingénierie dirigée par l'humain :

- **Conception & Direction humaine** : L'idée originale, le cahier des charges ([`PROJECT.md`](PROJECT.md)), les mécaniques de gameplay, les règles d'équilibrage, la direction artistique post-apocalyptique (vue des armes, lisibilité des ennemis, ergonomie du HUD) ainsi que les tests et validations fonctionnelles ont été définis, pilotés et itérés par l'auteur du projet.
- **Accompagnement technique par l'IA** : L'IA a été mobilisée comme copilote de développement pour accélérer l'écriture de l'architecture modulaire JavaScript/Three.js, coder les générateurs procéduraux sur Canvas 2D (spritesheets pixel art respectant la palette SZ-48 et textures *seamless*), synthétiser les effets sonores via la Web Audio API (zéro dépendance audio externe), mettre en place la validation de schémas JSON et structurer la documentation technique.
- **Propriété & Licences** : L'intégralité des assets procéduraux générés par le code du moteur est placée dans le domaine public (**CC0**), et les rares ressources externes utilisées (police *Pixelify Sans*, icône vectorielle) disposent de licences ouvertes vérifiées et documentées dans [`SOURCE.md`](SOURCE.md).

---

## Technologies principales

- **Moteur 3D & Billboarding 2D** : [Three.js](https://threejs.org/) (`InstancedMesh`, `THREE.Sprite`, `NearestFilter`)
- **Audio 3D & Synthèse** : Web Audio API native (synthèse procédurale + spatialisation `PannerNode` HRTF)
- **Bundler Web** : [Vite](https://vitejs.dev/)
- **Application Desktop** : [Electron](https://www.electronjs.org/) & `electron-builder` (cible Windows Portable)
- **Conteneurisation Web** : [Docker](https://www.docker.com/) (`node:20-alpine` + `nginx:alpine`)
