# Configuration du jeu — SlayZombie

Ce dossier contient l'ensemble des fichiers de configuration JSON qui régissent le gameplay, l'équilibrage, les armes, les ennemis, les vagues, les loots et les paramètres par défaut du jeu.

Tous ces fichiers sont lus et validés au lancement par le moteur (`ConfigLoader.js`). Vous pouvez modifier n'importe quelle valeur pour ajuster le gameplay à votre convenance !

---

## Sommaire des fichiers

| Fichier | Rôle principal |
| :--- | :--- |
| [`player.json`](file:///c:/Users/vivie/Documents/code/SlayZombie/engine/config/player.json) | Statistiques du joueur : déplacements, saut, sprint, endurance, armure initiale. |
| [`weapons.json`](file:///c:/Users/vivie/Documents/code/SlayZombie/engine/config/weapons.json) | Caractéristiques des armes, munitions, dispersion, recul et réserves. |
| [`enemies.json`](file:///c:/Users/vivie/Documents/code/SlayZombie/engine/config/enemies.json) | Types d'ennemis (normal, cracheur, élite, boss), points de vie, dégâts, vitesse. |
| [`waves.json`](file:///c:/Users/vivie/Documents/code/SlayZombie/engine/config/waves.json) | Progression des vagues, mise à l'échelle des stats, paliers de boss et déblocage d'armes. |
| [`items.json`](file:///c:/Users/vivie/Documents/code/SlayZombie/engine/config/items.json) | Objets au sol (soins, armures, munitions) et probabilités de drop par ennemi. |
| [`boosts.json`](file:///c:/Users/vivie/Documents/code/SlayZombie/engine/config/boosts.json) | Bonus temporaires (vitesse, dégâts, munitions infinies, invincibilité, regen). |
| [`settings.json`](file:///c:/Users/vivie/Documents/code/SlayZombie/engine/config/settings.json) | Réglages par défaut : audio, affichage, commandes clavier/souris, accessibilité. |

---

## Détail des fichiers

### 1. `player.json` (Joueur)

* **`moveSpeed`** : Vitesse de déplacement au sol (m/s).
* **`sprintMultiplier`** : Multiplicateur de vitesse lors du sprint (ex: `1.5` pour +50%).
* **`maxStamina` / `staminaDrainRate` / `staminaRegenRate`** : Jauge d'endurance et taux de régénération.
* **`jumpHeight`** : Hauteur maximale du saut (m).
* **`gravity`** : Force de gravité appliquée en l'air.
* **`groundAcceleration` / `airControl`** : Réactivité des mouvements au sol et contrôle en l'air.
* **`maxHealth` / `startArmor` / `maxArmor`** : Points de vie et armure maximum.

---

### 2. `weapons.json` (Arsenal & Munitions)

Définit chaque arme (`rusty_pistol`, `pistol`, `shotgun`, `rifle`, `launcher`) :

* **`damage`** : Dégâts infligés par balle ou plomb.
* **`fireRate`** : Nombre de tirs par seconde.
* **`magazineSize`** : Capacité du chargeur.
* **`reloadTime`** : Durée du rechargement en secondes.
* **`range`** : Portée maximale effective du tir (m).
* **`infiniteAmmo`** : `true` pour accorder des munitions infinies (ex: Pétoire rouillée).
* **`startUnlocked`** : `true` si l'arme est disponible dès la première vague.
* **`pellets`** : Nombre de plombs projetés par coup (ex: `8` pour le fusil à pompe).
* **`baseSpread` / `maxSpread` / `spreadRecovery`** : Dispersion dynamique du cône de tir.
* **`recoilPitch` / `recoilYaw`** : Intensité du recul visuel de la caméra.
* **`ammo`** : Réserves maximales transportables par type de munition (`bullets`, `shells`, `rockets`).

---

### 3. `enemies.json` (Bestiaire)

Configure les 4 types d'ennemis (`no
rmal`, `spitter`, `elite`, `boss`) :

* **`health`** : Points de vie de base.
* **`speed`** : Vitesse de course (m/s).
* **`damage`** : Dégâts infligés par coup au corps à corps.
* **`attackRate` / `attackRange`** : Fréquence et portée des attaques de mêlée.
* **`headRatio`** : Hauteur relative de la zone critique de headshot (ex: `0.25` = 25% supérieur).
* **Spécifique au cracheur (`spitter`)** : `projectileDamage`, `projectileSpeed`, `projectileRange`, `preferredDistance`.

---

### 4. `waves.json` (Système de vagues)

* **`firstWaveDelay` / `waveDelay`** : Délais de préparation entre les vagues (s).

* **`mobs`** : Nombre de monstres de base (`base`) et augmentation par vague (`perWave`).
* **`scaling`** : Pourcentage d'augmentation par vague des PV (`healthPerWave`), dégâts (`damagePerWave`) et vitesse (`speedPerWave`).
* **`boss` (`everyNWaves`)** : Fréquence d'apparition du Goliath (ex: toutes les `10` vagues).
* **`unlockEveryNWaves` / `unlockOrder`** : Paliers et ordre de déblocage des armes au fil de la survie.
* **`score`** : Points attribués par mob éliminé, élite, boss, headshot et vague terminée.

---

### 5. `items.json` (Loots au sol)

* **`items`** : Montants apportés par chaque ramassage (`medkit`, `helmet`, `vest`, `ammo_bullets`, etc.).
* **`lifetime` / `blinkTime`** : Durée avant disparition d'un objet au sol et début du clignotement d'avertissement.
* **`lootTables`** : Pourcentage de chance qu'un ennemi laisse tomber chaque objet à sa mort.

---

### 6. `boosts.json` (Bonus temporaires)

* Définit les 5 types de power-ups lâchés par les zombies :

  * `speed` : Vitesse de déplacement accrue.
  * `damage` : Multiplicateur de dégâts sur toutes les armes.
  * `infiniteAmmo` : Munitions infinies sans rechargement pour toutes les armes.
  * `invincible` : Immunité totale aux coups des monstres.
  * `regen` : Régénération continue des points de vie.
* **`dropChance`** : Taux de drop global selon le type de monstre éliminé.

---

### 7. `settings.json` (Options par défaut)

* Réglages initiaux appliqués lors du premier lancement :
  * Sensibilité de la souris (`sensitivity`), volume audio (`volume`), FOV (`fov`), échelle de rendu (`renderScale`).
  * Touches configurées par défaut (`bindings`).
  * Options d'accessibilité (`reduceFlashes`, `disableCameraShake`, `disableViewBob`, `disableVisualRecoil`, `subtitles`).

---

## Validation et sécurité

Tous les fichiers sont soumis à des contrôles de validité stricts :

1. **Types et bornes :** Les nombres trop faibles ou négatifs, les textes manquants et les couleurs hexadécimales invalides sont automatiquement corrigés par des valeurs de repli sûres.
2. **Écran d'erreur clair :** En cas d'erreur de syntaxe JSON (virgule manquante, accolade orpheline), le jeu affiche un écran d'aide précis indiquant le fichier et la ligne à corriger.
