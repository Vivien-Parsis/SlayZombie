# Générateurs de Sprites Pixel Art — SlayZombie

Ce dossier regroupe l'ensemble des modules JavaScript procéduraux chargés de générer les spritesheets 2D et textures pixel art du jeu, en respectant la charte graphique et la palette officielle [SZ-48](../assets/PALETTE.md).

---

## Architecture des modules

- **[`EnemySprites.js`](EnemySprites.js)** : Génération des spritesheets d'animation des zombies (`normal`, `spitter`, `elite`, `boss`) en résolutions 64×64 px par frame (matrice 4 colonnes × 3 lignes = 256×192 px) et textures de projectiles (acide 32×32 px).
- **[`WeaponSprites.js`](WeaponSprites.js)** :
  - Sprites des armes en vue FPS (viewmodels 64×64 px en vue arrière axiale stricte centrée, sans perspective) : pétoire rouillée, pistolet 9mm, fusil à pompe, fusil d'assaut, lance-roquettes avec mains du joueur.
  - Icônes de profil pour le HUD (canvas 56×36 px).
- **[`ItemSprites.js`](ItemSprites.js)** :
  - Objets au sol (32×32 px) : trousse de soins (`medkit`), casque tactique (`helmet`), gilet pare-balles (`vest`), boîtes de munitions (`ammo_bullets`, `ammo_shells`, `ammo_rockets`).
  - Boosts au sol (32×32 px) : capsules bio-stasis holographiques pulsantes (`speed`, `damage`, `infiniteAmmo`, `invincibility`, `regen`).
  - Icônes de boosts pour les cartes actives du HUD (20×20 / 32×32 px).
- **[`WorldTextures.js`](WorldTextures.js)** :
  - Textures environnementales post-apocalyptiques 64×64 px raccordables sans couture (*seamless*) : murs de briques industrielles (`wall`), caisses barricadées de ravitaillement (`crate`), barricades de béton armé fissuré (`concrete`), dalles d'acier larmé (`floor`), plafond technique à poutrelles IPN (`ceiling`).
- **[`index.js`](index.js)** : Réexport central de l'ensemble des générateurs de sprites et textures.

---

## Conventions techniques

1. **Palette unique** : Toutes les couleurs employées proviennent exclusivement de `PALETTE` définie dans [`Palette.js`](../src/core/Palette.js).
2. **Filtrage Three.js** : `texture.magFilter = THREE.NearestFilter` et `texture.minFilter = THREE.NearestFilter` sans mipmaps pour un rendu pixel art net sans flou.
3. **Canvas 2D** : `ctx.imageSmoothingEnabled = false` sur chaque contexte de dessin.
