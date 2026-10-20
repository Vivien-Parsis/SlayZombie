# Charte graphique & Assets Pixel Art — SlayZombie

Ce dossier centralise la documentation technique, la charte de résolution par catégorie, les conventions de spritesheet et la charte chromatique pour l'ensemble des éléments visuels du jeu.

Pour le détail complet des 48 teintes officielles, consultez la [Palette SZ-48](PALETTE.md).

---

## 1. Résolutions fixes par catégorie

Afin de garantir une netteté absolue et d'éviter toute disparité de densité de pixels (*pixel creep* / distorsion de texels), chaque type d'asset est assujetti à une résolution strictement définie :

| Catégorie | Résolution unitaire | Format conteneur / Spritesheet | Filtrage Three.js | Contexte d'affichage |
| :--- | :---: | :---: | :---: | :--- |
| **Mobs / Ennemis** | **64×64 px** | Spritesheet 256×192 px (4×3 frames) | `THREE.NearestFilter` | Billboard 2D (`THREE.Sprite`) dans l'espace 3D |
| **Textures d'environnement** | **64×64 px** | Image carrée 64×64 px raccordable (*seamless*) | `THREE.NearestFilter` + `RepeatWrapping` | Faces de cubes (`InstancedMesh`) pour murs, sols, plafonds, caisses |
| **Armes (Vue FPS - Viewmodel)** | **64×64 px** | Sprite 64×64 px ou strip horizontal d'animation | `THREE.NearestFilter` | Plan 2D ancré en bas d'écran caméra avec recul dynamique |
| **Icônes HUD & Menus** | **32×32 px** | Sprite/Canvas 32×32 px (box HUD 56×36) | `imageSmoothingEnabled = false` | Interface HTML5/Canvas UI, barre d'armes, buffs |
| **Items & Loots au sol** | **32×32 px** | Sprite 32×32 px avec halo de contraste | `THREE.NearestFilter` | Billboard 2D flottant au sol avec oscillation sinusoïdale |
| **Particules & FX** | **16×16 px / 32×32 px** | Sprites 16×16 px (débris, sang) ou 32×32 px (flashs, acide) | `THREE.NearestFilter` | Particules éphémères poolées (`FxManager.js`) |

---

## 2. Spécification des Spritesheets Ennemis (64×64 px / frame)

Chaque type de zombie (`normal`, `spitter`, `elite`, `boss`) dispose d'une spritesheet matricielle de **4 colonnes sur 3 lignes** (taille totale : **256×192 px**) :

```text
       Colonne 0        Colonne 1        Colonne 2        Colonne 3
     ┌────────────────┬────────────────┬────────────────┬────────────────┐
L. 0 │ Marche Frame 1 │ Marche Frame 2 │ Marche Frame 3 │ Marche Frame 4 │
     ├────────────────┼────────────────┼────────────────┼────────────────┤
L. 1 │ Attaque Prep   │ Attaque Frappe │ Attaque Impact │ Attaque Retour │
     ├────────────────┼────────────────┼────────────────┼────────────────┤
L. 2 │ Mort Impact    │ Mort Chute     │ Mort Au Sol    │ Mort Décomposé │
     └────────────────┴────────────────┴────────────────┴────────────────┘
```

- **Ligne 0 (y = 0..63) — Marche / Course** : Cycle de marche en 4 pas fluides avec balancement des membres (*bobbing* vertical de 2 à 4 px).
- **Ligne 1 (y = 64..127) — Attaque au corps à corps ou Crachat** : Projection en avant (+4 à +8 px de lunge), ouverture de mâchoire ou poche acide, retour en position.
- **Ligne 2 (y = 128..191) — Mort & effondrement** : Chute progressive vers l'arrière ou vers le bas, aplatissement au sol, flaque de sang ou dissolution acide sur la dernière frame.
- **Ombre au sol** : Tous les sprites en vie intègrent une ellipse d'ombre semi-transparente (`rgba(0,0,0,0.3)`) d'un rayon de 16×4 px centrée en bas (`y = 60`).
- **Générateur dédié** : L'ensemble des tracés pixel art et textures procédurales des monstres est isolé dans [`EnemySprites.js`](../sprite/EnemySprites.js) (`createEnemySpritesheet`, `createAcidTexture`).

---

## 3. Spécification des Textures Environnementales (64×64 px)

- **Générateur dédié** : L'ensemble des textures d'architecture et obstacles est généré procéduralement dans [`WorldTextures.js`](../sprite/WorldTextures.js) (`createWorldTexture`, `createWorldTextureCanvas`).
- Toutes les textures architecturales sont carrées 64×64 px et bouclables (*tileable*) sans couture apparente (*seamless*) :
  - **Murs de briques (`wall`)** : Appareillage en panneresse (briques 14×6 px, joints de mortier 2 px, alternance de rangs pairs/impairs avec décalage de 8 px), briques ébréchées, micro-fissures et suintements de mousse.
  - **Caisses de ravitaillement (`crate`)** : Lattes de bois patinées, cadre métallique extérieur de 4 px avec boulons d'angle, croisillons diagonaux en acier rivetée, stencil militaire ambre de danger et éclaboussures de sang séché.
  - **Béton armé fissuré (`concrete`)** : Surface tachetée d'agrégats de roche, fissure béante brisée, cavité centrale découvrant le fer à béton rouillé nervuré et traces de suie.
  - **Dalles de sol (`floor`)** : Quadrillage régulier de 4 dalles d'acier larmé (plaques antidérapantes losangées), joints d'expansion creux, boulons d'ancrage, grille de vidange et cambouis.
  - **Plafond technique (`ceiling`)** : Poutre maîtresse IPN rivetée en acier sombre, gaine de conduit rigide à colliers, câbles suspendus souples continus et boîtier de dérivation à témoin lumineux ambre.

Configuration Three.js requise :

```js
texture.magFilter = THREE.NearestFilter;
texture.minFilter = THREE.NearestFilter;
texture.generateMipmaps = false;
texture.wrapS = THREE.RepeatWrapping;
texture.wrapT = THREE.RepeatWrapping;
texture.colorSpace = THREE.SRGBColorSpace;
```

---

## 4. Spécification des Armes en vue FPS (64×64 px)

- **Générateur dédié** : Les viewmodels 64×64 px des 5 armes et leurs icônes de profil HUD sont générés dans [`WeaponSprites.js`](../sprite/WeaponSprites.js) (`createWeaponViewmodelTexture`, `renderWeaponHudIcon`).
- **Inspiration esthétique — Doom (1993) & Doom 2** :
  - **Perspective 3/4 FPS rétro (Doom 1993 / Duke3D)** : Les armes adoptent la composition emblématique des sprites 2D des années 90 : l'avant-bras et la poignée entrent par le bas-droite de l'écran (`x: 36..62, y: 44..63`), et le canon/culasse s'étire horizontalement ou en diagonale vers le centre-gauche (`x: 14..36, y: 20..32`). Cela donne une vraie silhouette d'arme identifiable de profil/3/4 avec poignée, détente, glissière, chien et mires, sans jamais ressembler à un tuyau vertical pointé vers le ciel.
  - **Prise en main à deux mains** : Mains gantées tactiques ou bandages crasseux visibles soutenant l'arme par en-dessous et sur les montants latéraux, respectant les postures emblématiques des FPS des années 90.
  - **Éclairage directionnel & biseaux spéculaires** : Fort contraste 3-tons (ombres profondes `#120f0d`, carcasse `#23282e` / `#3d4650`, rehauts d'arête `#9ab0c8` et points blancs purs `#fffef8`).
  - **Détails par arme** :
    - *Pétoire rouillée* (`rusty_pistol`) : Vue 3/4 post-apo avec canon de ferraille pointant vers l'avant-gauche, crosse vermoulue cerclée d'acier, chien extérieur armé, bandages sales tachés de sang séché et mire artisanale en clou courbé.
    - *Pistolet 9mm* (`pistol`) : Hommage au Beretta 92FS de Doom (`PISGA0`), culasse bleuie horizontale détaillée avec biseau métallique supérieur, stries d'armement verticales, extracteur sur la fenêtre d'éjection, chien armé et mires 3-points blancs.
    - *Fusil à pompe* (`shotgun`) : Hommage au Pump Shotgun de Doom 1 & 2 (`SHTGA0`), vue 3/4 diagonale partant du bas-droite vers le centre-gauche, main gauche sous la pompe en bois strié, double canon long, bande ventilée ajourée et grain d'orge en laiton étincelant.
    - *Fusil d'assaut tactique* (`rifle`) : Hommage aux fusils d'assaut rétro, vue 3/4 combat avec boîte de culasse estampée, levier d'armement latéral, chargeur banane courbé gaucher, manchon thermique olive perforé d'évents et compensateur de bouche.
    - *Lance-roquettes lourd* (`launcher`) : Hommage direct au Rocket Launcher de Doom (`MISGA0`), vue 3/4 imposante reposant sur l'épaule droite, énorme tube blindé avec ogive 84mm explosive chargée visible, poignées doubles, bandes de danger jaune/noir et bloc optique HUD cyan.
- **Positionnement caméra** :
  - Tir à la hanche (*hipfire*) : Décalé sur le flanc inférieur droit (`x = 0.24`, `y = -0.30`, `z = -0.60`).
  - Visée épaulée (*ADS - Aim Down Sights*) : Centré au niveau du réticule (`x = 0.05`, `y = -0.27`, `z = -0.60`).
- **Échelle d'affichage** : `SPRITE_SIZE = 0.55` dans le repère Three.js.
- **Animation de recul** : Impulsion mécanique immédiate le long de l'axe Z (`kickZ = 0.1`) et rotation légère vers le haut (`kickY = 0.05`), suivie d'un amortissement exponentiel rapide (`decay = 14`).

---

## 5. Spécification des Icônes HUD & Loots (32×32 px)

- **Générateur dédié** : L'ensemble des items et capsules de boosts au sol ainsi que leurs icônes HUD sont générés dans [`ItemSprites.js`](../sprite/ItemSprites.js) (`createItemDropTexture`, `createBoostDropTexture`, `renderBoostHudIcon`).
- **Icônes d'armes (HUD)** : Silhouette latérale profilée sur canvas 56×36 px avec contour sombre (`#120f0d`), rehauts métalliques clairs (`#9ab0c8`) et garnitures spécifiques (bois, polymère, kevlar).
- **Loots au sol (Items & Boosts 32×32 px)** :
  - Items : Médikits avec croix de vie écarlate, casques tactiques, plastrons pare-balles et boîtes de munitions ouvertes (balles, cartouches de pompe, roquettes).
  - Boosts : Capsules bio-stasis holographiques translucides avec halo externe pulsant et glyphes pixel art haute visibilité (`speed`, `damage`, `infiniteAmmo`, `invincibility`, `regen`).

---

## 6. Règles d'or du Rendu Pixel Art

1. **Aucun anticrénelage** :
   - Sur les éléments HTML Canvas 2D : `ctx.imageSmoothingEnabled = false;` obligatoire avant tout tracé.
   - En CSS : `image-rendering: pixelated; image-rendering: crisp-edges;` appliqué à tous les conteneurs et canvas.
2. **Filtrage Three.js** : `THREE.NearestFilter` sur `magFilter` et `minFilter` pour chaque texture créée ou chargée. Ne jamais générer de mipmaps floues (`generateMipmaps = false`).
3. **Respect strict de la palette** : Utilisez exclusivement les teintes issues de [`PALETTE.md`](PALETTE.md).
4. **Police typographique** : La police de référence pour tous les textes in-game, compteurs et menus est `Pixelify Sans` (Google Fonts / SIL Open Font License).
