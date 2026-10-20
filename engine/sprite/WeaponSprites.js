import * as THREE from 'three';
import { PALETTE } from '../src/core/Palette.js';

/**
 * Helper de tracé pixel art.
 */
function px(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w, h);
}
// ───────────────────────────── 1. Vue FPS : Viewmodels 64×64 px ─────────────────────────────

/**
 * Pétoire rouillée (Vue FPS, 64×64) :
 * Canon à main artisanal de fortune post-apocalyptique (style Blood / Wasteland).
 * Vue FPS 3/4 : long canon en tuyau de plomberie usé et piqué de rouille,
 * carcasse massive en fonte rouillée avec chien armé et clou tordu en mire avant,
 * tenue à deux mains crasseuses enveloppées de bandages sanglants et doigts visibles.
 */
function drawRustyPistolViewmodel(ctx) {
  // 1. Bras et mains crasseuses du survivant avec bandages (sans bloc plat !)
  // Bras droit entrant depuis le coin inférieur droit (x: 42..63, y: 52..63)
  px(ctx, 44, 52, 20, 12, PALETTE.darkMud);
  px(ctx, 46, 54, 18, 10, PALETTE.dryEarth);
  // Bandages diagonaux enroulés autour du poignet droit
  px(ctx, 43, 56, 18, 3, PALETTE.parchmentWhite);
  px(ctx, 45, 57, 16, 1, PALETTE.bleachedStone);
  px(ctx, 46, 60, 16, 3, PALETTE.parchmentWhite);
  px(ctx, 48, 56, 3, 2, PALETTE.driedBlood); // sang séché

  // Main gauche soutenant le bas du manche (bras venant du bas-gauche x: 22..36, y: 50..63)
  px(ctx, 22, 54, 14, 10, PALETTE.darkMud);
  px(ctx, 24, 55, 12, 9, PALETTE.dryEarth);
  px(ctx, 23, 57, 12, 3, PALETTE.parchmentWhite);
  px(ctx, 26, 58, 3, 2, PALETTE.goreCrimson);
  // Doigts de la main gauche sous la crosse
  px(ctx, 32, 52, 6, 4, PALETTE.dryEarth);
  px(ctx, 33, 56, 6, 4, PALETTE.dryEarth);

  // Main droite enveloppant la poignée : 4 doigts articulés repliés
  px(ctx, 34, 43, 6, 4, PALETTE.dryEarth); // index sur la détente
  px(ctx, 35, 47, 6, 4, PALETTE.dryEarth); // majeur
  px(ctx, 36, 51, 6, 4, PALETTE.dryEarth); // annulaire
  px(ctx, 37, 55, 5, 4, PALETTE.dryEarth); // auriculaire
  // Ongles sales et pliures
  px(ctx, 34, 44, 2, 2, PALETTE.darkMud);
  px(ctx, 35, 48, 2, 2, PALETTE.darkMud);
  px(ctx, 36, 52, 2, 2, PALETTE.darkMud);
  // Pouce longeant la carcasse en haut à droite
  px(ctx, 44, 40, 7, 5, PALETTE.dryEarth);
  px(ctx, 45, 41, 5, 3, PALETTE.weatheredPlank);

  // 2. Poignée en bois vermoulu rafistolée (x: 37..47, y: 40..58)
  px(ctx, 37, 40, 10, 19, PALETTE.darkMud);
  px(ctx, 38, 41, 8, 17, PALETTE.barricadeWood);
  px(ctx, 39, 42, 6, 15, PALETTE.weatheredPlank);
  // Fil de fer rouillé torsadé
  px(ctx, 37, 46, 10, 2, PALETTE.burntRust);
  px(ctx, 38, 47, 8, 1, PALETTE.brickRust);
  px(ctx, 37, 52, 10, 2, PALETTE.burntRust);

  // 3. Pontet artisanal en fer forgé et gâchette (x: 28..37, y: 38..46)
  px(ctx, 28, 39, 10, 7, PALETTE.ashBlack);
  px(ctx, 30, 40, 7, 5, PALETTE.voidBlack);
  px(ctx, 32, 40, 2, 4, PALETTE.burntRust); // gâchette rouillée

  // 4. Carcasse arrière massive en fonte rouillée (x: 36..50, y: 28..40)
  px(ctx, 36, 28, 14, 13, PALETTE.ashBlack);
  px(ctx, 37, 29, 12, 11, PALETTE.burntRust);
  px(ctx, 39, 30, 9, 9, PALETTE.brickRust);
  px(ctx, 41, 31, 6, 7, PALETTE.orangeRust);

  // Gros chien mécanique armé à l'arrière
  px(ctx, 47, 25, 4, 8, PALETTE.ashBlack);
  px(ctx, 48, 26, 2, 6, PALETTE.burntRust);
  px(ctx, 48, 25, 2, 1, PALETTE.copperOchre);

  // Cran de mire arrière grossier
  px(ctx, 42, 25, 4, 3, PALETTE.ashBlack);
  px(ctx, 43, 25, 2, 2, PALETTE.copperOchre);

  // 5. Canon en gros tuyau de plomberie usé horizontal (x: 12..38, y: 29..39 - 26 px de long !)
  px(ctx, 12, 29, 26, 10, PALETTE.ashBlack);
  px(ctx, 13, 30, 24, 8, PALETTE.burntRust);
  px(ctx, 14, 31, 22, 6, PALETTE.brickRust);
  px(ctx, 15, 32, 20, 3, PALETTE.orangeRust);

  // Arête métallique supérieure usée à nu
  px(ctx, 14, 29, 24, 1, PALETTE.copperOchre);
  px(ctx, 18, 30, 16, 1, PALETTE.coldSteel); // acier à nu

  // Collier de serrage de plomberie avec gros boulon
  px(ctx, 24, 28, 4, 12, PALETTE.ashBlack);
  px(ctx, 25, 28, 2, 11, PALETTE.burntRust);
  px(ctx, 25, 27, 2, 2, PALETTE.coldSteel); // écrou

  // Bouche du tuyau
  px(ctx, 10, 30, 2, 8, PALETTE.ashBlack);
  px(ctx, 9, 31, 2, 6, PALETTE.voidBlack); // bouche sombre

  // 6. Mire avant : clou tordu soudé au sommet
  px(ctx, 14, 23, 2, 6, PALETTE.ashBlack);
  px(ctx, 14, 24, 1, 4, PALETTE.coldSteel);
  px(ctx, 15, 23, 1, 2, PALETTE.pureFlare); // pointe spéculaire
}

/**
 * Pistolet militaire 9mm (Vue FPS, 64×64) :
 * Hommage direct au légendaire Beretta 92FS de Doom (1993) (PISGA0).
 * Vue FPS 3/4 : culasse d'acier bleui horizontale (34 px de long !),
 * tenue par un bras et une main gantée Doomguy émergeant du coin inférieur droit,
 * doigts articulés et renforts de gants, fenêtre d'éjection, chien armé et visée 3-points blancs.
 */
function drawPistolViewmodel(ctx) {
  // 1. Bras et main droite gantée Doomguy (slanted from bottom-right corner, x: 38..63, y: 44..63)
  // Avant-bras avec manche tactique navy
  px(ctx, 46, 52, 18, 12, PALETTE.tacticalNavy);
  px(ctx, 48, 54, 16, 10, PALETTE.deepCharcoal);
  px(ctx, 50, 56, 14, 8, PALETTE.darkSlate);

  // Poignet et dos du gant
  px(ctx, 40, 46, 16, 12, PALETTE.tacticalNavy);
  px(ctx, 42, 47, 13, 10, PALETTE.deepCharcoal);

  // Doigts articulés repliés sur le devant de la poignée
  px(ctx, 33, 44, 7, 4, PALETTE.deepCharcoal); // index sur la détente
  px(ctx, 34, 48, 7, 4, PALETTE.deepCharcoal); // majeur
  px(ctx, 35, 52, 7, 4, PALETTE.deepCharcoal); // annulaire
  px(ctx, 36, 56, 6, 4, PALETTE.deepCharcoal); // auriculaire
  // Renforts gris métacarpiens sur chaque phalange
  px(ctx, 35, 45, 3, 2, PALETTE.coldSteel);
  px(ctx, 36, 49, 3, 2, PALETTE.coldSteel);
  px(ctx, 37, 53, 3, 2, PALETTE.coldSteel);
  px(ctx, 38, 57, 2, 2, PALETTE.coldSteel);
  // Pouce longeant la carcasse en haut à droite
  px(ctx, 44, 40, 8, 5, PALETTE.deepCharcoal);
  px(ctx, 45, 41, 6, 3, PALETTE.darkSlate);

  // 2. Poignée inclinée de l'arme (Grip) (x: 37..48, y: 40..60)
  px(ctx, 37, 41, 10, 19, PALETTE.voidBlack);
  px(ctx, 38, 42, 8, 17, PALETTE.deepCharcoal);
  px(ctx, 39, 43, 6, 15, PALETTE.gunmetalDeep);
  // Plaquette quadrillée antidérapante
  px(ctx, 40, 45, 5, 11, PALETTE.darkSlate);
  px(ctx, 41, 46, 2, 2, PALETTE.ironOre);
  px(ctx, 41, 51, 2, 2, PALETTE.ironOre);

  // 3. Pontet incurvé et queue de détente (x: 27..37, y: 38..46)
  px(ctx, 27, 39, 11, 7, PALETTE.deepCharcoal);
  px(ctx, 29, 40, 8, 5, PALETTE.voidBlack);
  px(ctx, 32, 40, 2, 4, PALETTE.coldSteel); // détente argentée
  // Index posé sur la détente
  px(ctx, 31, 42, 4, 3, PALETTE.deepCharcoal);

  // 4. Culasse d'acier bleui horizontale (Profil Beretta 92FS Doom PISGA0, x: 14..48, y: 27..38)
  // Corps principal de la culasse (34 pixels de long !)
  px(ctx, 14, 28, 34, 11, PALETTE.ashBlack);
  px(ctx, 15, 29, 32, 9, PALETTE.gunmetalDeep);
  px(ctx, 16, 30, 30, 7, PALETTE.ironOre);
  px(ctx, 17, 30, 28, 4, PALETTE.coldSteel);

  // Biseau supérieur réfléchissant (reflet spéculaire continu)
  px(ctx, 16, 28, 31, 1, PALETTE.chromeHighlight);

  // Nez chanfreiné avant de la culasse et bouche du canon
  px(ctx, 13, 29, 2, 9, PALETTE.ashBlack);
  px(ctx, 12, 31, 2, 5, PALETTE.voidBlack); // bouche du canon 9mm
  px(ctx, 14, 30, 2, 7, PALETTE.gunmetalDeep);

  // Rainures de préhension arrière de la culasse (cocking serrations)
  px(ctx, 41, 30, 1, 7, PALETTE.voidBlack);
  px(ctx, 43, 30, 1, 7, PALETTE.voidBlack);
  px(ctx, 45, 30, 1, 7, PALETTE.voidBlack);

  // Fenêtre d'éjection (cutout découpé sur le dessus du canon de la Beretta)
  px(ctx, 26, 28, 10, 4, PALETTE.voidBlack);
  px(ctx, 27, 29, 8, 2, PALETTE.darkSlate);
  px(ctx, 34, 29, 1, 2, PALETTE.chromeHighlight); // extracteur brillant

  // Chien extérieur armé à l'arrière
  px(ctx, 46, 30, 4, 6, PALETTE.ashBlack);
  px(ctx, 47, 31, 2, 4, PALETTE.coldSteel);

  // 5. Organes de visée alignés
  // Cran de mire arrière (notch)
  px(ctx, 44, 25, 4, 3, PALETTE.ashBlack);
  px(ctx, 45, 25, 2, 2, PALETTE.pureFlare); // point blanc arrière
  // Guidon avant
  px(ctx, 18, 24, 3, 4, PALETTE.ashBlack);
  px(ctx, 19, 24, 2, 2, PALETTE.pureFlare);  // point blanc avant
}

/**
 * Fusil à pompe lourd (Vue FPS, 64×64) :
 * Hommage direct au légendaire Shotgun de Doom (1993) / Doom 2 (SHTGA0).
 * Vue FPS 3/4 : long double canon calibre 12 horizontal (38 px de long !),
 * main gauche de Doomguy soutenant la pompe en bois par en-dessous (bras venant du bas-gauche),
 * main droite à la poignée arrière (bras venant du bas-droit), boîte de culasse avec cartouche 12 visible,
 * et grain d'orge en laiton étincelant au bout du canon.
 */
function drawShotgunViewmodel(ctx) {
  // 1. Boîte de culasse et crosse (arrière-droit, x: 42..62, y: 34..52)
  px(ctx, 42, 34, 20, 18, PALETTE.ashBlack);
  px(ctx, 43, 35, 18, 16, PALETTE.gunmetalDeep);
  px(ctx, 45, 36, 14, 14, PALETTE.ironOre);
  px(ctx, 47, 37, 10, 12, PALETTE.coldSteel);
  // Fenêtre d'éjection avec cartouche calibre 12 laiton/rouge
  px(ctx, 48, 37, 6, 8, PALETTE.voidBlack);
  px(ctx, 49, 39, 4, 5, PALETTE.brassYellow); // culot laiton
  px(ctx, 50, 40, 3, 4, PALETTE.arterialRed);  // plastique rouge de la cartouche

  // Bras droit et main droite tenant la poignée arrière (entrant en diagonale depuis le bas-droit)
  px(ctx, 50, 48, 14, 16, PALETTE.tacticalNavy);
  px(ctx, 52, 50, 12, 14, PALETTE.deepCharcoal);
  px(ctx, 46, 44, 6, 10, PALETTE.deepCharcoal); // doigts sur le grip arrière

  // 2. Long double canon calibre 12 horizontal (x: 8..46, y: 28..37 - 38 px de long !)
  // Canon supérieur (12 gauge)
  px(ctx, 8, 28, 36, 6, PALETTE.ashBlack);
  px(ctx, 9, 29, 34, 4, PALETTE.gunmetalDeep);
  px(ctx, 10, 29, 32, 3, PALETTE.ironOre);
  // Ligne de reflet métallique cylindrique le long du canon
  px(ctx, 9, 28, 34, 1, PALETTE.chromeHighlight);
  px(ctx, 10, 29, 32, 1, PALETTE.coldSteel);

  // Tube magasin inférieur sous le canon
  px(ctx, 14, 34, 30, 4, PALETTE.ashBlack);
  px(ctx, 15, 34, 28, 3, PALETTE.gunmetalDeep);
  px(ctx, 13, 34, 3, 4, PALETTE.coldSteel); // bouchon moleté du magasin

  // Bague d'assemblage / collier double avant reliant les deux tubes
  px(ctx, 14, 28, 3, 10, PALETTE.ashBlack);
  px(ctx, 15, 29, 1, 8, PALETTE.coldSteel);

  // Bouche béante du canon calibre 12
  px(ctx, 7, 29, 2, 5, PALETTE.ashBlack);
  px(ctx, 6, 30, 2, 3, PALETTE.voidBlack); // trou béant

  // Grain d'orge en laiton étincelant (Doom bead sight)
  px(ctx, 10, 25, 3, 3, PALETTE.brassYellow);
  px(ctx, 10, 25, 2, 2, PALETTE.flashYellow);
  px(ctx, 11, 25, 1, 1, PALETTE.pureFlare);

  // 3. Pompe coulissante striée en bois massif (Doom pump forend, x: 22..39, y: 33..43)
  px(ctx, 22, 33, 17, 10, PALETTE.darkMud);
  px(ctx, 23, 34, 15, 8, PALETTE.barricadeWood);
  px(ctx, 24, 34, 13, 7, PALETTE.dryEarth);
  px(ctx, 25, 35, 11, 5, PALETTE.weatheredPlank);
  // Stries de préhension verticales sur la pompe en bois
  px(ctx, 25, 33, 1, 9, PALETTE.voidBlack);
  px(ctx, 28, 33, 1, 9, PALETTE.voidBlack);
  px(ctx, 31, 33, 1, 9, PALETTE.voidBlack);
  px(ctx, 34, 33, 1, 9, PALETTE.voidBlack);
  px(ctx, 37, 33, 1, 9, PALETTE.voidBlack);
  // Reflets chauds sur les arêtes en bois
  px(ctx, 26, 34, 1, 7, PALETTE.copperOchre);
  px(ctx, 29, 34, 1, 7, PALETTE.copperOchre);
  px(ctx, 32, 34, 1, 7, PALETTE.copperOchre);

  // 4. Main gauche iconique de Doom soutenant la pompe par en-dessous
  // Bras entrant en diagonale depuis le bas-gauche (x: 12..28, y: 48..63)
  px(ctx, 14, 50, 16, 14, PALETTE.tacticalNavy);
  px(ctx, 16, 52, 13, 12, PALETTE.deepCharcoal);
  px(ctx, 18, 54, 10, 10, PALETTE.darkSlate);
  // Paume soutenant la pompe
  px(ctx, 22, 42, 13, 10, PALETTE.deepCharcoal);
  // Doigts articulés repliés sur le fût en bois par en-dessous
  px(ctx, 24, 38, 4, 7, PALETTE.deepCharcoal); // index
  px(ctx, 28, 38, 4, 7, PALETTE.deepCharcoal); // majeur
  px(ctx, 32, 39, 4, 7, PALETTE.deepCharcoal); // annulaire
  // Renforts gris métacarpiens
  px(ctx, 24, 43, 4, 3, PALETTE.coldSteel);
  px(ctx, 28, 43, 4, 3, PALETTE.coldSteel);
  px(ctx, 32, 44, 4, 3, PALETTE.coldSteel);
  // Pouce longeant le côté gauche du bois
  px(ctx, 21, 37, 4, 6, PALETTE.darkSlate);
}

/**
 * Fusil d'assaut tactique (Vue FPS, 64×64) :
 * Hommage aux fusils de combat et à la Chaingun de Doom / Duke Nukem 3D.
 * Vue FPS 3/4 : long canon avec compensateur à fentes s'étendant horizontalement,
 * garde-main composite olive perforé soutenu par la main gauche,
 * chargeur banane courbé gaucher proéminent sous l'arme, levier d'armement et viseur aligné.
 */
function drawRifleViewmodel(ctx) {
  // 1. Boîtier de culasse et crosse (arrière-droit, x: 38..62, y: 30..48)
  px(ctx, 38, 30, 24, 18, PALETTE.ashBlack);
  px(ctx, 39, 31, 22, 16, PALETTE.gunmetalDeep);
  px(ctx, 41, 32, 18, 14, PALETTE.darkSlate);
  px(ctx, 43, 33, 14, 12, PALETTE.ironOre);
  // Fenêtre d'éjection droite et déflecteur
  px(ctx, 46, 33, 6, 6, PALETTE.voidBlack);
  px(ctx, 48, 32, 2, 8, PALETTE.coldSteel);
  // Levier d'armement cylindrique
  px(ctx, 53, 33, 4, 5, PALETTE.ashBlack);
  px(ctx, 54, 34, 3, 3, PALETTE.coldSteel);
  px(ctx, 56, 34, 1, 3, PALETTE.chromeHighlight);

  // Rail supérieur Picatinny et œilleton arrière
  px(ctx, 42, 27, 12, 3, PALETTE.ashBlack);
  px(ctx, 43, 27, 10, 1, PALETTE.ironOre);
  px(ctx, 46, 26, 3, 3, PALETTE.ashBlack);
  px(ctx, 47, 27, 1, 1, PALETTE.pureFlare); // point de visée

  // Bras droit et main droite à la poignée pistolet (entrant depuis le bas-droit)
  px(ctx, 48, 48, 16, 16, PALETTE.tacticalNavy);
  px(ctx, 50, 50, 14, 14, PALETTE.deepCharcoal);
  px(ctx, 43, 43, 6, 9, PALETTE.deepCharcoal); // doigts

  // 2. Chargeur banane courbé proéminent sous l'arme (x: 29..39, y: 42..62)
  px(ctx, 32, 42, 8, 20, PALETTE.ashBlack);
  px(ctx, 30, 46, 8, 16, PALETTE.gunmetalDeep);
  px(ctx, 28, 52, 8, 10, PALETTE.deepCharcoal);
  // Nervures de renfort du chargeur
  px(ctx, 33, 44, 2, 16, PALETTE.ironOre);
  px(ctx, 36, 43, 1, 14, PALETTE.coldSteel);

  // 3. Garde-main composite olive perforé horizontal (x: 18..38, y: 28..38)
  px(ctx, 18, 28, 20, 11, PALETTE.putridFleshDark);
  px(ctx, 19, 29, 18, 9, PALETTE.necroticOlive);
  px(ctx, 20, 29, 16, 8, PALETTE.sicklyMoss);
  px(ctx, 20, 28, 16, 1, PALETTE.bileHighlight); // arête éclairée
  // Évents de refroidissement circulaires
  px(ctx, 23, 31, 3, 3, PALETTE.voidBlack);
  px(ctx, 29, 31, 3, 3, PALETTE.voidBlack);
  px(ctx, 35, 31, 3, 3, PALETTE.voidBlack);

  // Main gauche soutenant le garde-main par en-dessous (bras en diagonale depuis le bas-gauche)
  px(ctx, 14, 48, 16, 16, PALETTE.tacticalNavy);
  px(ctx, 16, 50, 13, 14, PALETTE.deepCharcoal);
  px(ctx, 20, 38, 4, 7, PALETTE.darkSlate); // doigts sur le fût
  px(ctx, 25, 38, 4, 7, PALETTE.darkSlate);

  // 4. Canon en acier et bouche avec compensateur à fentes (x: 6..18, y: 30..36)
  px(ctx, 6, 30, 12, 6, PALETTE.ashBlack);
  px(ctx, 7, 31, 10, 4, PALETTE.gunmetalDeep);
  px(ctx, 8, 31, 8, 3, PALETTE.coldSteel);
  px(ctx, 7, 30, 10, 1, PALETTE.chromeHighlight); // reflet métallique

  // Cache-flamme fendu / Compensateur tactique
  px(ctx, 4, 29, 4, 8, PALETTE.ashBlack);
  px(ctx, 3, 30, 2, 6, PALETTE.voidBlack); // bouche du canon
  px(ctx, 5, 29, 1, 2, PALETTE.coldSteel); // fente haute
  px(ctx, 5, 35, 1, 2, PALETTE.coldSteel); // fente basse

  // Guidon avant protégé par des oreilles en acier avec point lumineux
  px(ctx, 9, 25, 3, 5, PALETTE.ashBlack);
  px(ctx, 10, 25, 2, 2, PALETTE.pureFlare);
}

/**
 * Lance-roquettes lourd (Vue FPS, 64×64) :
 * Hommage direct au mythique Rocket Launcher de Doom (1993) (MISGA0).
 * Vue FPS 3/4 imposante : énorme tube de lancement horizontal d'acier avec bandes de danger jaune/noir,
 * ogive 84mm explosive chargée émergeant de la gueule du tube à gauche, viseur HUD cyan sur le dessus,
 * et deux bras de combat gantés convergeant en diagonale depuis les coins inférieurs.
 */
function drawLauncherViewmodel(ctx) {
  // 1. Corps massif du tube lance-roquettes horizontal (de x: 18 à x: 63, y: 24..48)
  // Corps cylindrique principal
  px(ctx, 18, 24, 45, 24, PALETTE.ashBlack);
  px(ctx, 20, 25, 43, 22, PALETTE.burntRust);
  px(ctx, 22, 26, 41, 20, PALETTE.brickRust);
  px(ctx, 24, 27, 39, 18, PALETTE.orangeRust);
  px(ctx, 26, 28, 37, 16, PALETTE.copperOchre);

  // Bandes de danger industrielles jaune et noir (Hazard stripes, x: 28..50, y: 33..40)
  px(ctx, 28, 33, 22, 7, PALETTE.ashBlack);
  px(ctx, 30, 34, 4, 5, PALETTE.brassYellow);
  px(ctx, 38, 34, 4, 5, PALETTE.brassYellow);
  px(ctx, 46, 34, 4, 5, PALETTE.brassYellow);

  // Colliers de renfort d'acier et rivets
  px(ctx, 24, 23, 4, 26, PALETTE.gunmetalDeep);
  px(ctx, 25, 24, 2, 24, PALETTE.coldSteel);
  px(ctx, 25, 23, 2, 2, PALETTE.chromeHighlight); // rivet haut
  px(ctx, 25, 47, 2, 2, PALETTE.chromeHighlight); // rivet bas

  // 2. Énorme collerette avant et gueule béante du tube (x: 10..22, y: 20..50)
  // Collerette évasée octogonale renforcée
  px(ctx, 12, 21, 10, 30, PALETTE.ashBlack);
  px(ctx, 13, 22, 8, 28, PALETTE.gunmetalDeep);
  px(ctx, 14, 23, 6, 26, PALETTE.coldSteel);

  // Intérieur sombre et profond du tube 84mm (Bore cavity)
  px(ctx, 10, 24, 4, 24, PALETTE.ashBlack);
  px(ctx, 8, 25, 3, 22, PALETTE.voidBlack);

  // 3. Ogive 84mm explosive chargée émergeant de la gueule du tube vers l'avant (x: 2..16, y: 28..42)
  // Base de l'ogive
  px(ctx, 12, 30, 6, 10, PALETTE.gunmetalDeep);
  // Anneau rouge de danger explosif
  px(ctx, 10, 31, 3, 8, PALETTE.arterialRed);
  px(ctx, 11, 32, 2, 6, PALETTE.vitalCarmine);

  // Cône ogival avant émergeant vers la gauche
  px(ctx, 6, 31, 5, 8, PALETTE.putridFleshDark);
  px(ctx, 5, 32, 4, 6, PALETTE.necroticOlive);
  px(ctx, 4, 33, 3, 4, PALETTE.sicklyMoss);
  // Fusée détonatrice de contact frontale
  px(ctx, 2, 34, 3, 2, PALETTE.coldSteel);
  px(ctx, 2, 34, 1, 2, PALETTE.pureFlare); // reflet étincelant sur la pointe

  // 4. Viseur optique / Boîtier HUD sur le dessus (x: 22..34, y: 15..24)
  px(ctx, 22, 16, 12, 8, PALETTE.ashBlack);
  px(ctx, 23, 17, 10, 6, PALETTE.deepCharcoal);
  // Lentille optique cyan lumineuse
  px(ctx, 24, 18, 4, 4, PALETTE.tacticalBlue);
  px(ctx, 25, 19, 2, 2, PALETTE.cyanBeacon);
  px(ctx, 25, 19, 1, 1, PALETTE.pureFlare);

  // 5. Deux bras et mains de combat (entrant en diagonale depuis les coins inférieurs)
  // Bras droit et main droite à la poignée arrière de mise à feu (bas-droit, x: 48..63, y: 46..63)
  px(ctx, 48, 50, 16, 14, PALETTE.tacticalNavy);
  px(ctx, 50, 52, 14, 12, PALETTE.deepCharcoal);
  px(ctx, 46, 44, 5, 9, PALETTE.ironOre); // montant mécanique droit
  px(ctx, 44, 46, 4, 6, PALETTE.deepCharcoal); // doigts

  // Bras gauche et main gauche sur la poignée avant (bas-gauche, x: 18..34, y: 46..63)
  px(ctx, 18, 52, 16, 12, PALETTE.tacticalNavy);
  px(ctx, 20, 54, 14, 10, PALETTE.deepCharcoal);
  px(ctx, 26, 44, 4, 8, PALETTE.ironOre); // montant mécanique gauche
  px(ctx, 24, 45, 5, 6, PALETTE.deepCharcoal); // doigts
}

/**
 * Crée la texture Three.js du viewmodel 64×64 d'une arme.
 * @param {'rusty_pistol'|'pistol'|'shotgun'|'rifle'|'launcher'} id
 * @returns {THREE.CanvasTexture}
 */
export function createWeaponViewmodelTexture(id) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  switch (id) {
    case 'rusty_pistol':
      drawRustyPistolViewmodel(ctx);
      break;
    case 'pistol':
      drawPistolViewmodel(ctx);
      break;
    case 'shotgun':
      drawShotgunViewmodel(ctx);
      break;
    case 'rifle':
      drawRifleViewmodel(ctx);
      break;
    case 'launcher':
      drawLauncherViewmodel(ctx);
      break;
    default:
      drawPistolViewmodel(ctx);
      break;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

// ───────────────────────────── 2. Icônes HUD Armes 56×36 px ─────────────────────────────

/**
 * Rendu de l'icône de profil pixel art de l'arme sur le canvas HUD (56×36 px).
 * @param {HTMLCanvasElement} canvas
 * @param {'rusty_pistol'|'pistol'|'shotgun'|'rifle'|'launcher'} id
 */
export function renderWeaponHudIcon(canvas, id) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;

  switch (id) {
    case 'rusty_pistol': {
      // Canon rouillé
      px(ctx, 16, 12, 22, 7, PALETTE.burntRust);
      px(ctx, 18, 13, 19, 4, PALETTE.brickRust);
      px(ctx, 20, 14, 15, 2, PALETTE.orangeRust);
      // Mire avant en clou
      px(ctx, 35, 10, 2, 3, PALETTE.copperOchre);
      // Crosse en bois vermoulu
      px(ctx, 15, 18, 7, 13, PALETTE.darkMud);
      px(ctx, 16, 19, 5, 11, PALETTE.barricadeWood);
      px(ctx, 17, 21, 3, 7, PALETTE.dryEarth);
      // Pontet
      px(ctx, 21, 19, 5, 4, PALETTE.deepCharcoal);
      break;
    }
    case 'pistol': {
      // Culasse acier bleui
      px(ctx, 14, 11, 26, 8, PALETTE.ashBlack);
      px(ctx, 15, 12, 24, 6, PALETTE.gunmetalDeep);
      px(ctx, 16, 13, 22, 4, PALETTE.ironOre);
      px(ctx, 18, 14, 18, 2, PALETTE.coldSteel);
      px(ctx, 20, 14, 12, 1, PALETTE.chromeHighlight);
      // Mires
      px(ctx, 16, 9, 2, 3, PALETTE.pureFlare);
      px(ctx, 37, 9, 2, 3, PALETTE.pureFlare);
      // Poignée polymère
      px(ctx, 14, 18, 8, 14, PALETTE.voidBlack);
      px(ctx, 15, 19, 6, 12, PALETTE.deepCharcoal);
      px(ctx, 16, 21, 4, 8, PALETTE.darkSlate);
      // Pontet et détente
      px(ctx, 22, 18, 6, 5, PALETTE.deepCharcoal);
      px(ctx, 24, 19, 2, 3, PALETTE.coldSteel);
      break;
    }
    case 'shotgun': {
      // Double canon long
      px(ctx, 6, 13, 44, 6, PALETTE.ashBlack);
      px(ctx, 8, 14, 41, 4, PALETTE.gunmetalDeep);
      px(ctx, 10, 15, 38, 2, PALETTE.coldSteel);
      px(ctx, 47, 12, 2, 2, PALETTE.brassYellow); // grain d'orge laiton
      // Pompe en bois
      px(ctx, 22, 18, 14, 5, PALETTE.barricadeWood);
      px(ctx, 23, 19, 12, 3, PALETTE.weatheredPlank);
      // Crosse arrière
      px(ctx, 6, 17, 10, 11, PALETTE.barricadeWood);
      px(ctx, 7, 19, 7, 8, PALETTE.dryEarth);
      break;
    }
    case 'rifle': {
      // Canon fin et cache-flamme
      px(ctx, 6, 14, 44, 5, PALETTE.ashBlack);
      px(ctx, 8, 15, 41, 3, PALETTE.ironOre);
      px(ctx, 47, 13, 3, 7, PALETTE.coldSteel); // cache-flamme
      // Garde-main olive
      px(ctx, 24, 13, 18, 7, PALETTE.putridFleshDark);
      px(ctx, 25, 14, 16, 5, PALETTE.necroticOlive);
      // Boîtier et poignée
      px(ctx, 14, 13, 11, 8, PALETTE.gunmetalDeep);
      px(ctx, 13, 20, 6, 11, PALETTE.deepCharcoal);
      // Chargeur banane courbé
      px(ctx, 22, 19, 6, 13, PALETTE.deepCharcoal);
      px(ctx, 20, 24, 6, 8, PALETTE.gunmetalDeep);
      break;
    }
    case 'launcher': {
      // Gros tube de lancement
      px(ctx, 6, 11, 40, 11, PALETTE.ashBlack);
      px(ctx, 7, 12, 38, 9, PALETTE.burntRust);
      px(ctx, 8, 13, 36, 7, PALETTE.brickRust);
      px(ctx, 9, 14, 34, 4, PALETTE.orangeRust);
      // Anneaux de renfort
      px(ctx, 14, 10, 4, 13, PALETTE.ironOre);
      px(ctx, 32, 10, 4, 13, PALETTE.ironOre);
      // Poignées
      px(ctx, 18, 21, 5, 10, PALETTE.deepCharcoal);
      px(ctx, 28, 21, 5, 8, PALETTE.deepCharcoal);
      // Ogive sortant du tube à droite
      px(ctx, 42, 13, 6, 7, PALETTE.brassYellow);
      px(ctx, 44, 12, 5, 9, PALETTE.vitalCarmine);
      px(ctx, 47, 14, 4, 5, PALETTE.chromeHighlight);
      break;
    }
    default:
      px(ctx, 10, 14, 36, 8, PALETTE.coldSteel);
      break;
  }
}
