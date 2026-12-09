# Sources & licences

Uniquement des ressources **CC0**, **CC-BY** ou **SIL Open Font License 1.1** (100 % libres, sans aucune clause NC ni ND).
Pour chaque ressource : nom, auteur, URL, licence, et mention « généré » avec l'outil utilisé le cas échéant.

## Sprites

| Nom | Auteur | URL | Licence | Généré (outil) |
| ----- | -------- | ----- | --------- | ---------------- |
| Spritesheets ennemis (Zombie, Rampant, Chauve-souris infectée, Cracheur, Élite, Boss Goliath) | SlayZombie Engine | Interne (`engine/sprite/EnemySprites.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 256×192 px, frames 64×64 animées 4×3, Palette SZ-48) |
| Sprites des armes en vue FPS (Pétoire rouillée, Pistolet 9mm, Fusil à pompe, Fusil d'assaut, Lance-roquettes avec mains) | SlayZombie Engine | Interne (`engine/sprite/WeaponSprites.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 64×64 px, vue arrière axiale orthographique centrée style Doom, Palette SZ-48) |
| Icônes des armes pour le HUD (56×36 px) | SlayZombie Engine | Interne (`engine/sprite/WeaponSprites.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 56×36 px, silhouettes profilées, Palette SZ-48) |
| Boussole tactique HUD & icônes pixel-art des mobs (Zombie 11×9, Rampant 13×7, Chauve-souris 15×8, Cracheur 13×10, Élite 17×14, Boss Goliath 23×14) | SlayZombie Engine | Interne (`engine/src/ui/UIManager.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D pixel-art, Palette SZ-48) |
| Items & Loots au sol (Soins, Casque, Gilet, Munitions) | SlayZombie Engine | Interne (`engine/sprite/ItemSprites.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 32×32 px, Palette SZ-48) |
| Boosts temporaires au sol & icônes HUD (Vitesse, Dégâts, Munitions infinies, Invincibilité, Régénération) | SlayZombie Engine | Interne (`engine/sprite/ItemSprites.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 32×32 px avec halo holographique, Palette SZ-48) |
| Particules, sang, débris & projectiles d'acide | SlayZombie Engine | Interne (`engine/src/fx/FxManager.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 16×16 / 32×32 px & Three.js Sprites) |

## Sons

| Nom | Auteur | URL | Licence | Généré (outil) |
| ----- | -------- | ----- | --------- | ---------------- |
| Tirs d'armes (pétoire, pistolet, pompe, fusil, roquette) | SlayZombie Engine | Interne (`engine/src/audio/AudioManager.js`) | CC0 (Domaine Public) | Généré (Web Audio API - Oscillateurs & Filtres Bruit) |
| Rechargement & percussion vide | SlayZombie Engine | Interne (`engine/src/audio/AudioManager.js`) | CC0 (Domaine Public) | Généré (Web Audio API - Synthèse soustractive) |
| Explosions & débris | SlayZombie Engine | Interne (`engine/src/audio/AudioManager.js`) | CC0 (Domaine Public) | Généré (Web Audio API - Sub-bass sweep & Filtre résonant) |
| Râle zombie & Rugissement Goliath | SlayZombie Engine | Interne (`engine/src/audio/AudioManager.js`) | CC0 (Domaine Public) | Généré (Web Audio API - Sawtooth LFO & Bandpass) |
| Crachat & splash acide du Cracheur | SlayZombie Engine | Interne (`engine/src/audio/AudioManager.js`) | CC0 (Domaine Public) | Généré (Web Audio API - FM noise & Highpass sizzle) |
| Ramassage items (soins, armure, munitions) | SlayZombie Engine | Interne (`engine/src/audio/AudioManager.js`) | CC0 (Domaine Public) | Généré (Web Audio API - Chimes & harmoniques) |
| Activation & fin des boosts | SlayZombie Engine | Interne (`engine/src/audio/AudioManager.js`) | CC0 (Domaine Public) | Généré (Web Audio API - Arpèges ascendant/descendant) |
| Fanfare de déblocage d'arme | SlayZombie Engine | Interne (`engine/src/audio/AudioManager.js`) | CC0 (Domaine Public) | Généré (Web Audio API - Accords polyphoniques) |
| Dégâts joueur & impacts de balles | SlayZombie Engine | Interne (`engine/src/audio/AudioManager.js`) | CC0 (Domaine Public) | Généré (Web Audio API - Pitch drop & crunch) |
| Ambiances sonores procédurales par arène (`industrial`, `bunker`, `reactor`, `foundry`) | SlayZombie Engine | Interne (`engine/src/audio/AudioManager.js`) | CC0 (Domaine Public) | Généré (Web Audio API - Oscillateurs modulés LFO & bruit filtré paramétrés par JSON) |

## Textures d'environnement

| Nom | Auteur | URL | Licence | Généré (outil) |
| ----- | -------- | ----- | --------- | ---------------- |
| Murs de briques industrielles dégradées ('wall') | SlayZombie Engine | Interne (`engine/sprite/WorldTextures.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 64×64 px, raccordable seamless, Palette SZ-48) |
| Caisses barricadées de ravitaillement ('crate') | SlayZombie Engine | Interne (`engine/sprite/WorldTextures.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 64×64 px, cadre acier, stencil danger, Palette SZ-48) |
| Barricades de béton armé fissuré ('concrete') | SlayZombie Engine | Interne (`engine/sprite/WorldTextures.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 64×64 px, fer à béton apparent, Palette SZ-48) |
| Dalles d'acier larmé & usine ('floor') | SlayZombie Engine | Interne (`engine/sprite/WorldTextures.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 64×64 px, raccordable 100% seamless, Palette SZ-48) |
| Plafond technique à poutrelles IPN & gaines ('ceiling') | SlayZombie Engine | Interne (`engine/sprite/WorldTextures.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 64×64 px, raccordable seamless, Palette SZ-48) |
| Textures d'arène Bunker (`bunker_wall`, `ammo_crate`, `steel_pillar`, `bunker_floor`, `bunker_ceiling`) | SlayZombie Engine | Interne (`engine/sprite/WorldTextures.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 64×64 px, raccordable seamless, Palette SZ-48) |
| Textures d'arène Labo Bio (`lab_wall`, `bio_crate`, `containment_pillar`, `lab_floor`, `lab_ceiling`) | SlayZombie Engine | Interne (`engine/sprite/WorldTextures.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 64×64 px, raccordable seamless, Palette SZ-48) |
| Textures d'arène Fonderie (`foundry_wall`, `slag_crate`, `obsidian_pillar`, `foundry_floor`, `foundry_ceiling`) | SlayZombie Engine | Interne (`engine/sprite/WorldTextures.js`) | CC0 (Domaine Public) | Généré (HTML5 Canvas 2D 64×64 px, raccordable seamless, Palette SZ-48) |

## Polices

| Nom | Auteur | URL | Licence | Généré (outil) |
| ----- | -------- | ----- | --------- | ---------------- |
| Pixelify Sans | Stefie Justprince | [https://fonts.google.com/specimen/Pixelify+Sans](https://fonts.google.com/specimen/Pixelify+Sans) | SIL Open Font License 1.1 (Libre, sans clause NC/ND) | Non |

## Icône de l'application & Favicon

| Nom | Auteur | URL | Licence | Généré (outil) |
| ----- | -------- | ----- | --------- | ---------------- |
| Pixelated (icon.svg) | SVG Repo | [https://www.svgrepo.com/svg/82188/pixelated](https://www.svgrepo.com/svg/82188/pixelated) | CC0 (Domaine Public) | Non (Vectoriel SVG converti en ICO multi-résolution & PNG) |

## Palette de couleurs

| Nom | Auteur | URL | Licence | Généré (outil) |
| ----- | -------- | ----- | --------- | ---------------- |
| Palette SZ-48 (48 couleurs post-apocalyptiques) | SlayZombie Engine | [PALETTE.md](engine/assets/PALETTE.md) | CC0 (Domaine Public) | Non (Création originale interne pour SlayZombie) |
