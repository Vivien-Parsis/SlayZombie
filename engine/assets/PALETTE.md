# Palette de couleurs officielle — SZ-48 (SlayZombie 48)

Ce document établit la **palette unique et exclusive de 48 couleurs (SZ-48)** pour tout le projet *SlayZombie*.  
Pour garantir l'harmonie esthétique rétro post-apocalyptique et la cohérence visuelle exigée par les spécifications du jeu, **aucun asset (mobs, armes, textures, HUD, drops, FX) ne doit employer de couleur hors de cette palette**.

---

## 1. Principes de la palette SZ-48

- **Ambiance post-apocalyptique crasseuse et contrastée** : dominée par les gris de béton en ruine, la rouille, les bruns de terre battue et les chairs nécrosées, relevée par des teintes de danger ultra-lisibles (vert acide, sang artériel, ambre d'alerte, bleu tactique).
- **Rampes de 4 teintes** : chaque famille colorimétrique possède 4 nuances complémentaires (Ombre / Base / Lumière / Reflet) pour permettre un ombrage pixel art net (*cel-shading* / *dithering*).
- **Zéro interpolation** : le rendu dans Three.js utilise strictement `THREE.NearestFilter` et les canvas 2D désactivent le lissage (`imageSmoothingEnabled = false`).
- **Contraste de lecture** : les éléments interactifs (mobs, loots, viseur, HUD) ressortent immédiatement sur les décors sombres et poussiéreux.

---

## 2. Nuancier complet (48 couleurs)

| # | Nom | Hex | RGB | Famille | Rôle & Usage principal |
| :-: | :--- | :-: | :-: | :--- | :--- |
| **01** | Void Black | `#070605` | `(7, 6, 5)` | Ténèbres | Noir profond, fond de scène, néant, ombres d'occlusion |
| **02** | Ash Black | `#120f0d` | `(18, 15, 13)` | Ténèbres | Contour d'assets, fond de panneaux HUD, ombres portées |
| **03** | Deep Charcoal | `#1c1815` | `(28, 24, 21)` | Ténèbres | Teinte de base des métaux noirs, semelles, fentes |
| **04** | Charcoal | `#2b2520` | `(43, 37, 32)` | Ténèbres | Ombrages sombres des murs et vêtements de zombies |
| **05** | Dark Slate | `#3b3834` | `(59, 56, 52)` | Béton & Roc | Béton ombré, asphalte humide, pierre sombre |
| **06** | Concrete Grey | `#55514a` | `(85, 81, 74)` | Béton & Roc | Murs en béton fissuré, dalles de sol industrielles |
| **07** | Light Concrete | `#7c766d` | `(124, 118, 109)` | Béton & Roc | Arêtes de béton, gravats éclairés, fissures claires |
| **08** | Bleached Stone | `#a8a195` | `(168, 161, 149)` | Béton & Roc | Poussière de plâtre, impacts de balles sur pierre |
| **09** | Gunmetal Deep | `#23282e` | `(35, 40, 46)` | Acier & Armes | Carcasses d'armes, culasses dans l'ombre, canons |
| **10** | Iron Ore | `#3d4650` | `(61, 70, 80)` | Acier & Armes | Métal froid, armure lourde des zombies élites |
| **11** | Cold Steel | `#637080` | `(99, 112, 128)` | Acier & Armes | Canons métalliques, platines, reflets acier |
| **12** | Chrome Highlight | `#9ab0c8` | `(154, 176, 200)` | Acier & Armes | Reflets vifs sur armes, pointes d'armure élite |
| **13** | Dark Mud | `#2a1c12` | `(42, 28, 18)` | Terre & Bois | Terre détrempée, bois brûlé, semelles de bottes |
| **14** | Barricade Wood | `#4e3422` | `(78, 52, 34)` | Terre & Bois | Caisses en bois barricadées, crosses d'armes |
| **15** | Dry Earth | `#734e32` | `(115, 78, 50)` | Terre & Bois | Lattes de caisses, gravier rouillé, vêtements civils |
| **16** | Weathered Plank | `#9e6e47` | `(158, 110, 71)` | Terre & Bois | Tranches de bois clair, fibres de bois arrachées |
| **17** | Burnt Rust | `#441810` | `(68, 24, 16)` | Rouille & Brique | Métal très corrodé, mortier sombre, briques brûlées |
| **18** | Brick Rust | `#6e2c1a` | `(110, 44, 26)` | Rouille & Brique | Murs de briques rétro, caisses rouillées, taches |
| **19** | Orange Rust | `#a04724` | `(160, 71, 36)` | Rouille & Brique | Rouille active sur pétoire, éclat de brique |
| **20** | Copper Ochre | `#cf6e38` | `(207, 110, 56)` | Rouille & Brique | Reflets cuivrés, métal oxydé exposé au soleil |
| **21** | Putrid Flesh Dark | `#253322` | `(37, 51, 34)` | Zombie Standard | Ombres de chair putréfiée, plis de peau de zombie |
| **22** | Necrotic Olive | `#405638` | `(64, 86, 56)` | Zombie Standard | Peau de zombie standard, lambeaux de chair pourrie |
| **23** | Sickly Moss | `#5c7b50` | `(92, 123, 80)` | Zombie Standard | Teinte claire des muscles décomposés, mousse |
| **24** | Bile Highlight | `#85a973` | `(133, 169, 115)` | Zombie Standard | Reflets sur crâne de zombie, pustules sèches |
| **25** | Toxic Slime Dark | `#1f3810` | `(31, 56, 16)` | Acide & Cracheur | Poches d'acide dans l'ombre, liquide visqueux |
| **26** | Spitter Acid | `#3da61c` | `(61, 166, 28)` | Acide & Cracheur | Peau toxique du cracheur, flaques d'acide au sol |
| **27** | Radioactive Lime | `#6ae624` | `(106, 230, 36)` | Acide & Cracheur | Projectiles d'acide, yeux de cracheur, bulles |
| **28** | Toxic Vapour | `#abff60` | `(171, 255, 96)` | Acide & Cracheur | Cœur incandescent du jet acide, vapeur toxique |
| **29** | Necrotic Purple Dark | `#261630` | `(38, 22, 48)` | Mutants & Boss | Tissu nécrotique profond, ombres du cracheur mutant |
| **30** | Spitter Violet | `#4d2d61` | `(77, 45, 97)` | Mutants & Boss | Peau violacée du cracheur, bosses mutantes |
| **31** | Bruised Violet | `#794a96` | `(121, 74, 150)` | Mutants & Boss | Reflets violacés sur chair mutante, boost invincibilité |
| **32** | Mutagen Pink | `#b274db` | `(178, 116, 219)` | Mutants & Boss | Cœur radioactif mutant, étincelles d'invincibilité |
| **33** | Dried Blood | `#330707` | `(51, 7, 7)` | Sang & Goliath | Sang séché, crûte, cornes et peau d'ombre du Goliath |
| **34** | Gore Crimson | `#690f0f` | `(105, 15, 15)` | Sang & Goliath | Chair musculaire du Boss Goliath, taches de sang murales |
| **35** | Arterial Red | `#a81a1a` | `(168, 26, 26)` | Sang & Goliath | Éclaboussures de sang frais, hitmarker critique |
| **36** | Vital Carmine | `#eb2828` | `(235, 40, 40)` | Sang & Goliath | Cœur du Boss, barre de vie HUD, croix de soin médikit |
| **37** | Gunpowder Black | `#301a08` | `(48, 26, 8)` | Flamme & Munitions | Résidus de poudre, douilles brûlées, fumée |
| **38** | Muzzle Amber | `#c75516` | `(199, 85, 22)` | Flamme & Munitions | Cartouches de pompe, flamme d'explosion, débris |
| **39** | Brass Yellow | `#e09b19` | `(224, 155, 25)` | Flamme & Munitions | Douilles de balles, ogives de roquettes, boost dégâts |
| **40** | Flash Yellow | `#ffd23f` | `(255, 210, 63)` | Flamme & Munitions | Flash de bouche à feu, étincelles, boost munitions |
| **41** | Tactical Navy | `#101e2b` | `(16, 30, 43)` | Blindage & Élite | Tissu pare-balles sombre, fond de jauge armure |
| **42** | Kevlar Slate | `#23425e` | `(35, 66, 94)` | Blindage & Élite | Armure tactique de l'élite, plastron pare-balles |
| **43** | Tactical Blue | `#3e76a6` | `(62, 118, 166)` | Blindage & Élite | Casque et gilet tactique au sol, jauge armure HUD |
| **44** | Cyan Beacon | `#6bb7f5` | `(107, 183, 245)` | Blindage & Élite | Halo item armure, boost vitesse, lueur tactique |
| **45** | Terminal Dark | `#0d1710` | `(13, 23, 16)` | Interface & HUD | Fond d'écran radar / compteur, ombre portée texte |
| **46** | Terminal Green | `#36c968` | `(54, 201, 104)` | Interface & HUD | Boost régénération, validation menu, indicateur sûr |
| **47** | Parchment White | `#ded5c5` | `(222, 213, 197)` | Interface & HUD | Typographie principale HUD et menus, os apparents |
| **48** | Pure Flare | `#fffef8` | `(255, 254, 248)` | Interface & HUD | Centre du flash de tir, hitmarker headshot, reflets max |

---

## 3. Répartition fonctionnelle par entité de jeu

### A. Monstres (Bestiaire)

- **Zombie Normal** : Peau (`#405638`, `#5c7b50`, `#85a973`), Vêtements (`#2b2520`, `#4e3422`), Yeux (`#eb2828`), Sang (`#690f0f`).
- **Cracheur (Spitter)** : Peau mutante (`#4d2d61`, `#794a96`), Sécrétions acides (`#3da61c`, `#6ae624`, `#abff60`), Yeux (`#6ae624`).
- **Zombie Élite** : Peau cendrée (`#3d4650`, `#637080`), Armure kevlar/métal (`#23425e`, `#9ab0c8`), Pointes (`#ded5c5`), Yeux (`#e09b19`).
- **Boss Goliath** : Chair hypertrophiée (`#690f0f`, `#330707`), Cornes chitineuses (`#1c1815`), Cœur muté incandescent (`#eb2828`, `#ffd23f`), Yeux (`#ffd23f`).

### B. Arsenal (Armes en vue FPS & Icônes)

- **Pétoire rouillée** : Acier rouillé (`#6e2c1a`, `#a04724`), Crosse bois abîmé (`#4e3422`), Mains (`#cf6e38`, `#9e6e47`).
- **Pistolet 9mm** : Culasse acier (`#637080`, `#9ab0c8`), Poignée composite (`#1c1815`, `#3d4650`).
- **Fusil à pompe** : Canons acier noirci (`#3d4650`, `#637080`), Pompe bois (`#734e32`, `#9e6e47`), Carcasse (`#1c1815`).
- **Fusil d'assaut** : Corps militaire olive/carbone (`#3b3834`, `#405638`), Chargeur (`#23282e`), Canon ventilé (`#637080`).
- **Lance-roquettes** : Tube lourd peint (`#441810`, `#6e2c1a`), Poignée (`#1c1815`), Ogive apparente (`#e09b19`, `#eb2828`).

### C. Environnement & Décors

- **Mur en briques (`wall`)** : Mortier (`#1c1815`, `#2b2520`), Briques (`#6e2c1a`, `#a04724`, `#441810`).
- **Caisse barricadée (`crate`)** : Lattes (`#4e3422`, `#734e32`, `#9e6e47`), Renforts sombres (`#2a1c12`).
- **Béton fissuré (`concrete`)** : Surface (`#55514a`, `#7c766d`), Fissures sombres (`#1c1815`, `#3b3834`), Éclats (`#a8a195`).
- **Sol industriel (`floor`)** : Dalles métal/béton (`#3b3834`, `#55514a`), Joints et grille (`#120f0d`, `#1c1815`).

### D. Objets & Loots au sol (Drops)

- **Soins (`medkit`)** : Boîtier blanc sale (`#ded5c5`), Croix de vie écarlate (`#eb2828`), Bordure sombre (`#120f0d`).
- **Casque tactique (`helmet`)** : Calotte kevlar (`#3e76a6`), Visière (`#101e2b`), Reflet (`#6bb7f5`).
- **Gilet pare-balles (`vest`)** : Plaques balistiques (`#23425e`, `#3e76a6`), Sangles (`#120f0d`).
- **Munitions (`ammo_bullets`, `ammo_shells`, `ammo_rockets`)** : Laiton (`#e09b19`), Cartouche rouge (`#a81a1a`), Ogive (`#cf6e38`).
- **Boosts temporaires** :
  - Vitesse : Cyan (`#6bb7f5`)
  - Dégâts : Orange brûlé (`#c75516`, `#e09b19`)
  - Munitions infinies : Jaune éclatant (`#ffd23f`)
  - Invincibilité : Violet mutagène (`#b274db`)
  - Régénération : Vert santé (`#36c968`)
