# SlayZombie

SlayZombie est un jeu solo de type fps. Mon inspiration principal est les jeu doom (1/2).
Le jeu ce déroulera dans un univers post-apocalyptique où le joueur incarne un survivant qui doit survivre face a des vagues successives de morts-vivants.

## Techno

- **Architecture** : Application front-end exécutable dans le navigateur et sous forme d'application desktop
- **Langages** : JavaScript (ES6+), HTML5, CSS3
- **Moteur 3D & Sprites** : Three.js (rendu 3D, billboarding 2D avec `THREE.Sprite`, textures pixel art nettes via `NearestFilter`, caméra FPS via `PointerLockControls`)
- **Bundler & Outillage** : Vite
- **Application Desktop** : Electron
- **Physique & Collisions** : Détection AABB (Axis-Aligned Bounding Box) custom pour des déplacements rapides et réactifs type Doom
- **Audio** : Web Audio API / Howler.js (support de l'audio 3D spatialisé)
- **Déploiement Web** : Docker (serveur Nginx Alpine multi-stage)

## Contrainte

- jeu premiere personne en 3D
- graphisme des sprites en 2D, les mobs regardes les joueurs. (comme dans doom 1/2)
- monde en 3D (comme dans doom 1/2)
- colision avec mur et mobs
- saut : touche espace, avec gravité et hauteur/vitesse de saut configurables (`player.json`). Le joueur ne peut sauter que s'il est au sol (pas de double saut), peut franchir les petits obstacles (hauteur ≤ hauteur de saut) et ne peut pas traverser les murs hauts. Possibilité de tirer, viser et recharger en l'air. Un mob ne peut pas être traversé en sautant (collision joueur/mob conservée), mais on peut atterrir sur un obstacle bas. Le boost de vitesse n'affecte pas la hauteur du saut
- Survivre a le plus de vagues possible. Nombre de vague infinis et nombre de mobs augmente a chaque vague
- type de mobs : normal, cracheur, élite, boss (toute les 10 vagues tu a un boss). Stats evolué selon la vague
- mob cracheur : attaque à distance en crachant un projectile lent (esquivable, notamment en sautant). Il garde ses distances (portée et distance préférée configurables dans `enemies.json`), a peu de PV et apparaît à partir d'une vague définie dans `waves.json` (ex. vague 3). Mêmes règles de dégâts/armure que les autres attaques, +10 points à la mort comme un mob normal
- système de score : += 10 point pour chaque mob tué, +100 pour chaque vague, +25 par headshot, +=50 pour chaque monstre elite tué
- app electron pour avoir l'application sur le bureau
- sprit mob : doit etre generer ou trouver sur des sources libres de droit. Indique les sources dans SOURCE.md (style : pixel art)
- Pouvoir jouer au clavier (ZQSD pour se déplacer, clic gauche pour tirer, clic droit pour viser, molette pour changer d'arme, espace pour sauter, Maj pour sprinter, Échap pour la pause). Possibilité de pouvoir redefinir les touches dans les menus
- menue : jouer, paramètre, quitter
- systeme d'arme : Pétoire rouillée (arme de secours à munitions infinies), Pistolet, fusil à pompe, fusil d'assaut, lance-roquettes. Chaque arme a ses propres stats (dégats, cadence de tir, vitesse de rechargement, vitesse de tir, taille de chargeur, nombre de balles par chargeur ...) et son propre type de munitions (sauf la pétoire rouillée qui a des munitions infinies). Les munitions des armes lourdes sont limitées : réserve maximale par type de munition (`maxReserve` dans `weapons.json`)
- armes de départ et déblocage : le joueur commence avec la pétoire rouillée (secours infini) et le pistolet. Une nouvelle arme se débloque toutes les X vagues (X = 10 par défaut, modifiable via `unlockEveryNWaves` dans `waves.json`). Ordre par défaut : fusil à pompe (vague 10), fusil d'assaut (vague 20), lance-roquettes (vague 30). Notification à l'écran + son au déblocage, l'arme est donnée avec un peu de munitions. Les armes verrouillées ne sont pas sélectionnables à la molette et leurs munitions ne drop pas. Les déblocages sont réinitialisés à chaque nouvelle partie
- sprint : touche Maj (redéfinissable), vitesse x1.5 (configurable dans `player.json`) consommant une jauge d'endurance qui se régénère au repos. Pas de sprint en visant ni lorsque l'endurance est vide. Barre d'endurance dans le HUD
- précision et recul : chaque arme a sa dispersion (cône de tir) et son recul, configurables dans `weapons.json` (`baseSpread`, `spreadPerShot`, `maxSpread`, `spreadRecovery`, `recoilPitch`, `recoilYaw`, `recoilRecovery`)
  - la dispersion augmente à chaque tir (rafale) et se résorbe progressivement quand on arrête de tirer
  - modificateurs de dispersion : x plus élevé en se déplaçant, encore plus en sprintant et en l'air (saut), réduite en visant (clic droit) ; multiplicateurs configurables (`moveSpreadMultiplier`, `airSpreadMultiplier`, `aimSpreadMultiplier`)
  - le premier tir d'une arme à l'arrêt est précis (dispersion minimale) ; le pistolet est le plus précis, le fusil d'assaut se disperse en rafale
  - le fusil à pompe a un cône fixe pour ses plombs (plus serré en visant) et le lance-roquettes une dispersion très faible
  - recul visuel : à chaque tir, la caméra est poussée vers le haut avec une légère déviation latérale aléatoire, puis revient en douceur ; le sprite de l'arme recule aussi. Le recul est purement visuel (la direction de tir réelle dépend uniquement de la dispersion)
  - le viseur est dynamique : son écartement reflète la dispersion actuelle
  - l'option d'accessibilité « désactiver le recul visuel » supprime le recul caméra/arme sans modifier la dispersion
- Barres de vie, de munition, d'armure
- les munitions se récupère en tuant des monstres
- systeme de santé : +=10 par trousse de soin, -=10 par coup reçu, +=100 armure par plastron, +=15 armure par casque, -=10 armure par coup reçu
- les dégats sont réduits de 50% si vous avez de l'armure. Si vous avez de l'armure et que vous recevez un coup, l'armure sera réduite de 50% du montant des dégats reçus
- son : tirs, mobs, environement (soit tu genere, soit tu trouve des sons libre de droit, indique les sources dans SOURCE.md)
- hud : style pixel art, avec les icones des armes en pixel art, les barres de vie, de munition, d'armure en pixel art
- ambiance : post apo
- pouvoir modifier facilement les stats de config (json) des vagues, mobs, armes, items, ... (tout en fait)
- map: pour l'instant une seule map. future : pouvoir choisir la map avant de lancer une partie. Type arène, mais avec des obstacles
- fx : explosions, tirs de roquettes, tirs de pompes, tirs de fusil d'assaut, tirs de pistolet, mort des mobs, ramassage de munitions, ramassage d'armure, ramassage de soin
- indicateur sur le viseur : tir, headshot, touché par un mob, rechargement, recup de drop, weapon swap
- boosts temporaires : bonus lâchés aléatoirement par les mobs, actifs pendant une durée limitée (valeurs par défaut, toutes modifiables dans `boosts.json`) : vitesse +10%, +25% dégats, munitions infinies (pendant un temps), invincibilité (pendant un temps), regen vie (pendant un temps)
- règles des boosts :
  - taux de drop rare sur les mobs normaux, plus élevé sur les élites
  - boss : drop garanti d'un plastron (+100 armure) en plus d'un boost garanti
  - ramasser un boost déjà actif réinitialise sa durée (pas de cumul de l'effet)
  - des boosts de types différents peuvent être actifs en même temps
  - un boost non ramassé disparaît du sol après un délai (ex. 15 s), avec clignotement avant disparition
  - HUD : icône pixel art + barre/compteur de temps restant pour chaque boost actif
  - FX/son : effet de ramassage, teinte d'écran pendant le boost, son d'activation et de fin
- objectif de performance : 60 FPS stables sur une machine moyenne avec jusqu'à 50 mobs actifs simultanément (`maxActiveEnemies` dans `waves.json` ; les mobs en surplus attendent en file de spawn). Pooling des objets fréquents (mobs, projectiles, FX, drops) pour éviter les allocations et le garbage collector
- résolution et FOV réglables dans les paramètres : FOV (60 à 110°, défaut 90°), échelle de rendu (50 à 100 %), plein écran. Le zoom de visée est calculé à partir du FOV choisi
- sauvegarde (`localStorage`, fonctionne aussi dans Electron) : meilleur score, touches, volume, sensibilité, FOV, échelle de rendu, langue, options d'accessibilité. Sauvegarde versionnée : si les données sont corrompues ou d'une ancienne version, retour aux valeurs par défaut sans planter
- validation des JSON : chaque fichier de `config/` et `maps/` est vérifié au chargement (champs obligatoires, types, bornes). Valeur invalide = valeur par défaut + avertissement en console ; erreur bloquante = écran d'erreur indiquant le fichier et le champ fautif
- mode debug (F3, désactivé par défaut avec modale de confirmation) : affichage FPS/temps de frame, nombre de mobs actifs, vague, position, hitboxes (joueur, ennemis, obstacles, balles hitscan avec tracés, roquettes et projectiles de cracheur avec code couleur) ; outils de test (invincibilité, passer à la vague suivante, donner des munitions). Les scores obtenus avec ces outils ne sont pas enregistrés
- pause : touche Échap, libère la souris et ouvre le menu pause (reprendre, paramètres, quitter vers le menu). Le jeu est totalement gelé (vagues, boosts, mobs, projectiles, sons). Pause automatique si la fenêtre perd le focus ou si le pointer lock est perdu
- accessibilité (options sauvegardées) : réduction des flashs (dégâts, explosions, teinte des boosts), désactivation du tremblement de caméra, du balancement de marche et du recul visuel, sous-titres sonores (ex. « [Cracheur] », « [Explosion] »)
- indicateur de direction des dégâts : flèche/arc rouge autour du viseur pointant vers la source du coup reçu (corps à corps ou projectile de cracheur), orienté par rapport à la caméra et qui s'estompe en ~1 s
- licences : uniquement des ressources CC0 ou CC-BY (sprites, sons, textures, polices), jamais NC/ND. Chaque ressource est listée dans `SOURCE.md` avec : nom, auteur, URL, licence, et mention « généré » avec l'outil utilisé le cas échéant
- cohérence du pixel art : une seule palette de couleurs documentée, une résolution fixe par catégorie (mobs 64×64, icônes HUD 32×32, textures 64×64), `NearestFilter` partout, aucun lissage, police pixel pour le HUD et les menus
- langues : tous les textes dans `engine/i18n/` (`fr.json` par défaut, `en.json`), aucun texte en dur dans le code, choix de la langue dans les paramètres, retour au français si une clé manque

## Structure dossier

```text
SlayZombie/
├── .gitignore
├── .dockerignore              # Fichiers exclus du build Docker
├── Dockerfile                 # Conteneur multi-stage (build Vite + serveur Nginx Alpine)
├── package.json               # Dépendances (Three.js, Vite, Electron) et scripts
├── package-lock.json          # Verrouillage exact des versions des dépendances npm
├── vite.config.js             # Configuration de Vite pour le bundling
├── electron-main.js           # Script principal d'Electron pour l'app de bureau
├── electron-preload.cjs       # Pont IPC sécurisé (contextBridge) pour plein écran et fermeture
├── index.html                 # Point d'entrée HTML de l'application
├── README.md                  # Guide de lancement et de build (Web & Electron)
├── PROJECT.md                 # Spécifications et documentation du projet
├── SOURCE.md                  # Sources et licences des ressources libres
├── node_modules/              # Dépendances du projet installées via npm (non versionné)
├── public/                    # Assets statiques distribués à la racine (icônes, favicon)
│   ├── favicon.ico            # Favicon classique pour navigateurs web
│   ├── icon.ico               # Icône Windows multi-résolution pour l'application Electron
│   ├── icon.png               # Icône haute résolution (256×256)
│   └── icon.svg               # Icône vectorielle SVG
├── scripts/                   # Scripts utilitaires de développement et d'automatisation
│   └── generate-icons.js      # Générateur des formats d'icônes (.ico, .png) depuis le SVG
└── engine/
    ├── assets/                # Documentation visuelle, palette et ressources sources
    │   ├── README.md          # Guide des assets, résolutions par catégorie et règles pixel art
    │   ├── PALETTE.md         # Documentation complète de la palette officielle SZ-48 (48 couleurs)
    │   ├── palette.json       # Palette SZ-48 au format JSON (tooling et interopérabilité)
    │   └── image/             # Images et icônes sources
    │       └── icon.svg       # Icône vectorielle source
    ├── config/                # Fichiers JSON éditables pour paramétrer facilement tout le jeu
    │   ├── README.md          # Guide de configuration et documentation des paramètres
    │   ├── player.json        # Stats du joueur : PV, vitesse, sprint, endurance, force de saut, gravité, hauteur des yeux
    │   ├── settings.json      # Valeurs par défaut des paramètres : FOV, échelle de rendu, volume, sensibilité, langue, accessibilité
    │   ├── weapons.json       # Stats des armes (dégâts, cadence, chargeurs, dispersion, recul, réserves)
    │   ├── enemies.json       # Stats des zombies (normal, cracheur, élite, boss : PV, vitesse, dégâts, portée, loots)
    │   ├── waves.json         # Progression des vagues, paliers de boss, déblocage des armes, plafonds de mobs actifs
    │   ├── items.json         # Soins (+10), armures (+15 casque, +100 plastron) et loots de munitions
    │   └── boosts.json        # Boosts temporaires : effet, multiplicateur, durée, taux de drop par type de mob
    ├── i18n/                  # Textes du jeu par langue (aucun texte en dur dans le code)
    │   ├── README.md          # Guide de contribution aux traductions
    │   ├── fr.json            # Français (langue par défaut)
    │   ├── en.json            # Anglais
    │   └── template.json      # Gabarit vierge pour ajouter de nouvelles langues
    ├── maps/                  # Arènes de jeu au format JSON (grille ASCII + métadonnées)
    │   ├── README.md          # Guide de création et format des maps
    │   ├── arena1.json        # Première arène : disposition des murs, obstacles, textures et spawns
    │   └── template.json      # Modèle de conception pour nouvelles maps
    ├── sprite/                # Générateurs procéduraux de spritesheets et textures pixel art
    │   ├── README.md          # Guide et conventions de génération des sprites
    │   ├── index.js           # Point d'entrée et réexport central des générateurs de sprites
    │   ├── EnemySprites.js    # Générateur procédural pixel art des spritesheets d'animation et projectiles (SZ-48)
    │   ├── WeaponSprites.js   # Générateur procédural pixel art des viewmodels d'armes (64×64) et icônes HUD (56×36)
    │   ├── ItemSprites.js     # Générateur procédural pixel art des items au sol (32×32) et boosts (32×32 / HUD)
    │   └── WorldTextures.js   # Générateur procédural des textures seamless 64×64 (murs, caisses, béton, sol, plafond)
    ├── src/
    │   ├── main.js            # Point d'entrée JavaScript et instanciation du jeu
    │   ├── core/              # Noyau du moteur, indépendant du gameplay
    │   │   ├── Game.js        # Boucle principale (game loop) et états du jeu (menu, jeu, pause, mort)
    │   │   ├── ConfigLoader.js # Chargement et validation des JSON (champs, types, bornes, valeurs par défaut, erreurs claires)
    │   │   ├── SaveManager.js # Sauvegarde versionnée en localStorage (meilleur score, touches, paramètres)
    │   │   ├── I18n.js        # Gestion des langues et récupération des textes par clé
    │   │   ├── ObjectPool.js  # Pooling des mobs, projectiles, FX et drops
    │   │   ├── Palette.js     # Constantes de la palette SZ-48, rampes de couleurs et résolutions par catégorie
    │   │   └── DebugOverlay.js # Mode debug (F3) : FPS, hitboxes, outils de test
    │   ├── world/             # Monde 3D et collisions
    │   │   ├── Map.js         # Générateur du monde 3D à partir du JSON de la map
    │   │   └── Physics.js     # Collisions AABB (joueur contre murs/obstacles et joueur contre mobs), détection du sol et collisions verticales
    │   ├── player/            # Tout ce qui concerne le joueur
    │   │   ├── Player.js      # Contrôles FPS (ZQSD + saut + sprint), gravité, endurance, vie, armure (réduction 50%) et caméra
    │   │   └── Inventory.js   # Gestion des réserves de munitions (balles, cartouches, roquettes) avec plafonds, armures et soins
    │   ├── combat/            # Armes, ennemis et rendu graphique associé
    │   │   ├── Weapons.js     # Gestion des armes, déblocage progressif, cadences de tir, rechargement, dispersion dynamique et recul
    │   │   ├── Enemies.js     # IA zombies et cracheurs (projectiles), billboarding 2D et cycle de vie des monstres
    │   │   └── TestTargets.js # Cibles de tir pour le mode debug et tests de trajectoire/dispersion
    │   ├── gameplay/          # Boucle de jeu : progression et récompenses
    │   │   ├── WaveManager.js # Gestionnaire des vagues et progression de la difficulté
    │   │   ├── Drops.js       # Gestion des objets au sol récupérables après la mort des monstres
    │   │   └── Boosts.js      # Boosts temporaires actifs : application des multiplicateurs, timers, expiration
    │   ├── audio/             # Système audio et bruitages
    │   │   └── AudioManager.js # Moteur audio, synthèse sonore Web Audio et spatialisation 3D
    │   ├── fx/                # Rendu des effets visuels
    │   │   └── FxManager.js   # Particules, sang, débris, éclairs de tir et impacts
    │   └── ui/
    │       └── UIManager.js   # HUD pixel art (barres, endurance, icônes, munitions, viseur dynamique, indicateur de dégâts, sous-titres), menus
    └── styles/
        ├── fonts/             # Polices locales rétro
        │   ├── PixelifySans-Regular.ttf # Police TTF régulière
        │   └── PixelifySans-Bold.ttf    # Police TTF grasse
        └── main.css           # Styles graphiques du HUD rétro, des menus et du canvas
```

## Plan d'action

> Chaque phase se termine par une version **jouable/testable**. Les assets sont d'abord des placeholders (formes et couleurs simples), puis remplacés par le pixel art final en phase 8.

### Phase 0 — Initialisation du projet

- [x] `package.json` : dépendances (three, vite, electron, electron-builder, howler) + scripts (`dev`, `build`, `preview`, `electron`, `electron:build`)
- [x] `vite.config.js` : `base: './'` (obligatoire pour Electron), gestion des assets
- [x] `.gitignore`, `SOURCE.md` (vide, rempli au fur et à mesure)
- [x] `index.html` + `engine/styles/main.css` : canvas plein écran, conteneurs HUD et menus
- [x] `engine/src/main.js` : scène Three.js minimale

✅ **Livrable** : `npm run dev` affiche une scène 3D.

### Phase 1 — Noyau du moteur

- [x] `Game.js` : renderer, scène, caméra, boucle `requestAnimationFrame` avec delta time, redimensionnement, échelle de rendu et FOV réglables
- [x] `Game.js` : machine d'états (`MENU`, `PLAYING`, `PAUSED`, `GAME_OVER`) ; Échap = pause, pause automatique à la perte du focus / du pointer lock, gel complet de la simulation
- [x] `ConfigLoader.js` : chargement des fichiers JSON de `config/` et `maps/` avec validation (champs, types, bornes, valeurs par défaut, écran d'erreur clair)
- [x] `SaveManager.js` + `config/settings.json` : sauvegarde `localStorage` versionnée, retour aux valeurs par défaut si corrompue
- [x] `I18n.js` + `i18n/fr.json` / `en.json` : textes par clé, langue choisie, fallback français
- [x] `ObjectPool.js` : pooling générique réutilisable (mobs, projectiles, FX, drops)
- [x] `DebugOverlay.js` : F3 pour afficher FPS, nombre de mobs, hitboxes ; outils de test (scores non enregistrés)

✅ **Livrable** : menu, pause (Échap / perte de focus) et game over fonctionnels, FOV et échelle de rendu réglables, F3 pour le debug, config et sauvegarde validées.

### Phase 2 — Monde & déplacements

- [x] `maps/arena1.json` : grille ASCII de l'arène, obstacles, spawns joueur/mobs
- [x] `Map.js` : génération des murs/sol/plafond depuis le JSON, textures `NearestFilter`, brouillard, éclairage
- [x] `Player.js` : `PointerLockControls`, déplacements ZQSD, saut (espace), touches lues depuis une table de bindings (pour la redéfinition future)
- [x] `config/player.json` : vitesse, force de saut, gravité
- [x] `Player.js` : vitesse verticale, gravité, état « au sol », saut unique (pas de double saut), contrôle limité en l'air
- [x] `Player.js` : sprint (Maj) avec jauge d'endurance (consommation, régénération, blocage en visant ou à endurance vide), paramètres dans `player.json`
- [x] `Physics.js` : collisions AABB joueur ↔ murs/obstacles (avec glissement le long des murs) et collisions verticales (sol, atterrissage sur obstacles bas, plafond)
- [x] `maps/arena1.json` : hauteurs d'obstacles variables (certains franchissables en sautant)

✅ **Livrable** : se déplacer, sprinter et sauter dans l'arène sans traverser les murs.

### Phase 3 — Armes & munitions

- [x] `config/weapons.json` : stats des 4 armes, type de munition et réserve maximale (`maxReserve`)
- [x] `Inventory.js` : réserves par type (balles, cartouches, roquettes) plafonnées, contenu des chargeurs
- [x] `Weapons.js` : tir hitscan via raycast (pistolet, fusil d'assaut), dispersion multi-plombs (pompe), projectile + dégâts de zone (roquette)
- [x] `Weapons.js` : cadence, rechargement, changement d'arme à la molette, visée clic droit (zoom FOV)
- [x] `Weapons.js` : état verrouillé/débloqué par arme (départ : pistolet seul), la molette ne parcourt que les armes débloquées
- [x] `config/weapons.json` + `Weapons.js` : dispersion dynamique (augmente à chaque tir, récupère au repos) avec modificateurs mouvement / sprint / en l'air / visée, appliquée à la direction du raycast et au cône des plombs du pompe
- [x] `Weapons.js` + `Player.js` : recul visuel (impulsion caméra pitch/yaw aléatoire avec retour progressif, recul du sprite d'arme), désactivable via l'option d'accessibilité
- [x] Sprite de l'arme en vue FPS (placeholder)

✅ **Livrable** : tirer sur des cibles statiques avec les 4 armes, avec dispersion et recul perceptibles (déblocage forcé en debug).

### Phase 4 — Ennemis

- [x] `config/enemies.json` : stats normal / cracheur / élite / boss (le cracheur : portée, distance préférée, cadence, vitesse et dégâts du projectile)
- [x] `Enemies.js` : sprites billboard (`THREE.Sprite`), animations par spritesheet (marche, attaque, mort)
- [x] `Enemies.js` : IA (poursuite du joueur, attaque au contact), hitbox corps + tête (headshot)
- [x] `Enemies.js` : IA du cracheur (garde ses distances, tire un projectile lent esquivable, utilise `ObjectPool.js` pour les projectiles)
- [x] `Player.js` : calcul de la direction du coup reçu (mob ou projectile) pour l'indicateur de dégâts
- [x] `Physics.js` : collisions mobs ↔ murs, mobs ↔ mobs, joueur ↔ mobs (le joueur ne peut pas sauter par-dessus un mob ; hitbox verticale prise en compte pour les tirs en l'air)
- [x] `Player.js` : santé, armure et règle de réduction des dégâts (50%)

✅ **Livrable** : combattre des zombies et pouvoir mourir.

### Phase 5 — Boucle de jeu : vagues, drops, score

- [x] `config/waves.json` : nombre de mobs, scaling des stats, part d'élites, boss toutes les 10 vagues, vague d'apparition et proportion des cracheurs, `maxActiveEnemies`, `unlockEveryNWaves` (10) et ordre de déblocage des armes
- [x] `WaveManager.js` : spawn des vagues infinies avec file d'attente au-delà de `maxActiveEnemies`, pause entre deux vagues
- [x] `WaveManager.js` + `Weapons.js` : déblocage d'une arme toutes les 10 vagues (notification, son, munitions de départ de l'arme)
- [x] `config/items.json` + `Drops.js` : tables de loot, objets au sol, ramassage par proximité (munitions, soins, casque, plastron)
- [x] `config/boosts.json` + `Boosts.js` : drop des boosts, timers, multiplicateurs appliqués à `Player.js` (vitesse, invincibilité) et `Weapons.js` (cadence, dégâts, munitions infinies)
- [x] `Drops.js` : drop garanti d'un plastron + d'un boost sur les boss ; pas de drop de munitions pour les armes verrouillées
- [x] Système de score (+10 mob dont cracheur, +50 élite, +25 headshot, +100 vague)

✅ **Livrable** : partie complète jouable du début au game over.

### Phase 6 — Interface

- [x] `UIManager.js` : HUD (vie, armure, endurance, munitions chargeur/réserve, icône d'arme, vague, score, notification de déblocage d'arme, compteur FPS)
- [x] HUD des boosts actifs : icônes + temps restant
- [x] Indicateurs sur le viseur : tir, hitmarker, headshot, dégâts reçus, rechargement, ramassage, changement d'arme
- [x] Viseur dynamique : écartement des branches lié à la dispersion actuelle de l'arme (tir, mouvement, sprint, saut, visée)
- [x] Menu principal : Jouer, Paramètres, Quitter
- [x] Paramètres : redéfinition des touches (dont saut et sprint), sensibilité souris, volume, FOV, échelle de rendu, plein écran, langue (sauvegardés via `SaveManager.js`)
- [x] Paramètres d'accessibilité : réduction des flashs, désactivation du tremblement de caméra / balancement / recul, sous-titres sonores
- [x] Indicateur de direction des dégâts (arc/flèche rouge autour du viseur, orienté selon la caméra, estompé en ~1 s)
- [x] Écrans de pause (reprendre, paramètres, quitter vers le menu) et de game over (score final, meilleur score)
- [x] Tous les textes lus via `I18n.js` (aucun texte en dur)

✅ **Livrable** : interface complète, réactive et configurable sans texte en dur.

### Phase 7 — FX & audio

- [x] `FxManager.js` : flash de bouche, impacts, explosions, mort des mobs, effets de ramassage, flash écran sur dégâts, teinte d'écran pendant les boosts, projectile et impact du cracheur (flashs atténués si l'option d'accessibilité est active)
- [x] `AudioManager.js` : tirs, mobs dont cracheurs (spatialisés en 3D), ramassages, déblocage d'arme, activation/fin des boosts, ambiance post-apo
- [x] Sous-titres sonores associés aux sons principaux (si l'option est active)
- [x] Renseigner les sources des sons dans `SOURCE.md`

✅ **Livrable** : ambiance audio et retours visuels complets et immersifs avec prise en charge de l'accessibilité.

### Phase 8 — Assets finaux (pixel art)

- [x] Définir et documenter la palette unique de couleurs et les résolutions par catégorie (mobs 64×64, icônes HUD 32×32, textures 64×64)
- [x] Sprites des mobs (normal, cracheur, élite, boss) avec animations
- [x] Sprites des armes en vue FPS, icônes HUD, items et boosts au sol
- [x] Textures post-apo des murs, sols et obstacles
- [x] Remplacement des placeholders + sources dans `SOURCE.md` (nom, auteur, URL, licence CC0/CC-BY uniquement)

### Phase 9 — Packaging, déploiement & équilibrage

- [x] `electron-main.js` : fenêtre, plein écran, bouton Quitter fonctionnel
- [x] `npm run electron:build` : génération de l'exécutable Windows (app portable, pas d'installateur)
- [ ] Test de l'image Docker (`docker build` / `docker run`) *(Dockerfile & `.dockerignore` corrigés et prêts ; Docker Desktop non installé sur ce poste)*
- [x] Équilibrage via les JSON (armes, mobs, vagues, boosts, déblocage d'armes toutes les 10 vagues, dispersion et recul des armes)
- [x] Validation de l'objectif de performance : 60 FPS avec 50 mobs actifs (web et Electron)
- [x] Vérification finale des licences dans `SOURCE.md` et de la complétude des traductions `fr.json` / `en.json`
- [x] Mettre a jour le README.md. Clarifier l'usage de l'ia pour coder. Detailler plus la configuration. Fonctionement du jeu; Mettre lien vers les autres readme.md . rajouter la structure de dossier de project.md

### Phase 10 — Évolutions futures

- [x] Nouvelles maps (arènes avec obstacles : demi-cercle `25×42`, cercle `46×46`, octogone `52×52`)
- [x] Écran de sélection de map avant de lancer une partie (avec prévisualisation 2D tactique zoomable et visite panoramique 3D)
- [ ] Editeur de maps
- [ ] Notion de roguelike : (item) buff perma a choix a tout les boss
- [ ] Ajout du support de manette