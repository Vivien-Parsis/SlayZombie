import * as THREE from 'three';
import { PALETTE } from '../src/core/Palette.js';

/**
 * Helper de tracé pixel art (coordonnées entières, zéro anticrénelage).
 */
function px(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w, h);
}

// ───────────────────────────── 1. Vue FPS : Viewmodels 64×64 px (Vue arrière axiale stricte) ─────────────────────────────
// Projection orthographique pure depuis l'arrière de l'arme (axe du canon centré en x = 32).
// Aucun effet de perspective fuyante ni canon étiré : uniquement l'arrière de la culasse/boîtier,
// les organes de visée alignés, les commandes mécaniques latérales et les mains du survivant.

/**
 * Pétoire rouillée (Vue FPS arrière stricte, 64×64) :
 * Pistolet artisanal post-apocalyptique vu pile de derrière.
 * Cran de mire en ferraille soudée encadrant la pointe d'un clou tordu,
 * culasse octogonale massive en fonte rouillée, collier de plomberie boulonné sur les flancs,
 * gros chien extérieur armé au centre, crosse en bois fissuré ligaturée au fil de fer
 * et deux mains sales entourées de bandages tachés de sang séché.
 */
function drawRustyPistolViewmodel(ctx) {
  // 1. Avant-bras et poignets bandés (ancrés jusqu'en bas y = 64)
  // Poignet gauche (soutien)
  px(ctx, 15, 53, 15, 11, PALETTE.ashBlack);
  px(ctx, 16, 54, 13, 10, PALETTE.darkMud);
  px(ctx, 17, 55, 11, 9, PALETTE.dryEarth);
  px(ctx, 16, 57, 13, 4, PALETTE.parchmentWhite); // bandage gauche
  px(ctx, 17, 58, 11, 1, PALETTE.bleachedStone);
  px(ctx, 19, 58, 3, 2, PALETTE.driedBlood);

  // Poignet droit (principal)
  px(ctx, 33, 52, 16, 12, PALETTE.ashBlack);
  px(ctx, 34, 53, 14, 11, PALETTE.darkMud);
  px(ctx, 35, 54, 12, 10, PALETTE.dryEarth);
  px(ctx, 34, 56, 14, 5, PALETTE.parchmentWhite); // bandage droit
  px(ctx, 35, 57, 12, 1, PALETTE.bleachedStone);
  px(ctx, 35, 60, 12, 1, PALETTE.lightConcrete);
  px(ctx, 40, 57, 4, 3, PALETTE.goreCrimson); // tache de sang
  px(ctx, 41, 58, 2, 2, PALETTE.driedBlood);

  // 2. Mains crasseuses enserrant la crosse par l'arrière
  // Paume et pouce gauche plaqués contre le flanc gauche (x: 19..27, y: 38..55)
  px(ctx, 19, 38, 8, 17, PALETTE.ashBlack);
  px(ctx, 20, 39, 6, 15, PALETTE.darkMud);
  px(ctx, 21, 40, 5, 13, PALETTE.dryEarth);
  px(ctx, 21, 40, 4, 4, PALETTE.weatheredPlank); // articulation du pouce gauche
  px(ctx, 20, 46, 6, 4, PALETTE.parchmentWhite); // bandelette de paume
  px(ctx, 21, 47, 4, 1, PALETTE.bleachedStone);

  // Doigts de la main droite repliés sur le flanc droit (3 phalanges superposées, x: 37..45, y: 39..54)
  px(ctx, 37, 39, 8, 15, PALETTE.ashBlack);
  px(ctx, 38, 40, 6, 4, PALETTE.dryEarth);       // majeur
  px(ctx, 39, 40, 4, 2, PALETTE.weatheredPlank);
  px(ctx, 38, 45, 6, 4, PALETTE.dryEarth);       // annulaire
  px(ctx, 39, 45, 4, 2, PALETTE.weatheredPlank);
  px(ctx, 38, 50, 5, 3, PALETTE.barricadeWood);  // auriculaire
  // Plis sombres entre les doigts
  px(ctx, 38, 44, 6, 1, PALETTE.darkMud);
  px(ctx, 38, 49, 6, 1, PALETTE.darkMud);

  // Pouce droit verrouillé haut à gauche de la carcasse (x: 22..28, y: 35..41)
  px(ctx, 22, 35, 6, 6, PALETTE.ashBlack);
  px(ctx, 23, 36, 5, 4, PALETTE.dryEarth);
  px(ctx, 24, 36, 3, 2, PALETTE.weatheredPlank);

  // 3. Dos de la poignée en bois vermoulu (backstrap central, x: 26..38, y: 39..58)
  px(ctx, 26, 39, 12, 19, PALETTE.ashBlack);
  px(ctx, 27, 40, 10, 17, PALETTE.darkMud);
  px(ctx, 28, 40, 8, 16, PALETTE.barricadeWood);
  px(ctx, 30, 41, 4, 14, PALETTE.dryEarth);
  px(ctx, 31, 42, 2, 11, PALETTE.weatheredPlank); // fibre du bois verticale
  // Fissure sombre dans le bois
  px(ctx, 32, 47, 1, 6, PALETTE.voidBlack);
  // Ligatures horizontales en fil de fer rouillé torsadé
  px(ctx, 26, 43, 12, 3, PALETTE.ashBlack);
  px(ctx, 27, 44, 10, 1, PALETTE.orangeRust);
  px(ctx, 30, 44, 4, 1, PALETTE.copperOchre);
  px(ctx, 26, 51, 12, 3, PALETTE.ashBlack);
  px(ctx, 27, 52, 10, 1, PALETTE.brickRust);
  px(ctx, 31, 52, 3, 1, PALETTE.copperOchre);
  // Talon métallique cabossé au bas de la crosse
  px(ctx, 27, 56, 10, 3, PALETTE.burntRust);
  px(ctx, 29, 57, 6, 1, PALETTE.orangeRust);

  // 4. Collier de serrage de plomberie dépassant sur les flancs + boulon (x: 18..46, y: 30..36)
  // Oreille gauche du collier
  px(ctx, 19, 30, 5, 6, PALETTE.ashBlack);
  px(ctx, 20, 31, 4, 4, PALETTE.burntRust);
  px(ctx, 21, 32, 2, 2, PALETTE.orangeRust);
  // Oreille droite avec gros écrou hexagonal en acier
  px(ctx, 40, 29, 6, 7, PALETTE.ashBlack);
  px(ctx, 40, 30, 4, 5, PALETTE.burntRust);
  px(ctx, 42, 30, 3, 5, PALETTE.ironOre);
  px(ctx, 43, 31, 2, 3, PALETTE.coldSteel);
  px(ctx, 43, 31, 1, 1, PALETTE.chromeHighlight); // éclat sur l'écrou

  // 5. Face arrière octogonale de la culasse en fonte rouillée (x: 24..40, y: 26..40)
  px(ctx, 25, 26, 14, 14, PALETTE.ashBlack);
  px(ctx, 24, 28, 16, 11, PALETTE.ashBlack);
  px(ctx, 26, 27, 12, 12, PALETTE.burntRust);
  px(ctx, 25, 29, 14, 9, PALETTE.burntRust);
  px(ctx, 26, 28, 12, 9, PALETTE.brickRust);
  // Rehauts d'oxydation et piqûres de corrosion
  px(ctx, 26, 27, 4, 2, PALETTE.orangeRust);
  px(ctx, 34, 27, 4, 2, PALETTE.orangeRust);
  px(ctx, 27, 27, 2, 1, PALETTE.copperOchre);
  px(ctx, 35, 27, 2, 1, PALETTE.copperOchre);
  px(ctx, 26, 33, 2, 2, PALETTE.voidBlack); // piqûre profonde gauche
  px(ctx, 36, 34, 2, 2, PALETTE.voidBlack); // piqûre profonde droite
  // Soudure grossière sur le flanc droit
  px(ctx, 37, 30, 2, 3, PALETTE.copperOchre);

  // 6. Logement central et gros chien extérieur armé (vu de dos, x: 29..35, y: 28..38)
  px(ctx, 29, 28, 6, 10, PALETTE.voidBlack);
  px(ctx, 30, 29, 4, 8, PALETTE.gunmetalDeep);
  px(ctx, 30, 29, 4, 5, PALETTE.ironOre);
  // Crête striée du chien artisanal
  px(ctx, 30, 29, 4, 1, PALETTE.chromeHighlight);
  px(ctx, 30, 31, 4, 1, PALETTE.coldSteel);
  px(ctx, 30, 33, 4, 1, PALETTE.copperOchre);

  // 7. Organes de visée de fortune vus dans l'axe (y: 20..27)
  // Oreilles du cran de mire arrière en ferraille soudée
  px(ctx, 26, 22, 4, 5, PALETTE.ashBlack);
  px(ctx, 27, 23, 2, 3, PALETTE.brickRust);
  px(ctx, 27, 22, 2, 1, PALETTE.copperOchre);

  px(ctx, 34, 22, 4, 5, PALETTE.ashBlack);
  px(ctx, 35, 23, 2, 3, PALETTE.brickRust);
  px(ctx, 35, 22, 2, 1, PALETTE.copperOchre);

  // Guidon : pointe du clou tordu visible pile au milieu de l'encoche (x: 31..33)
  px(ctx, 31, 20, 2, 6, PALETTE.ashBlack);
  px(ctx, 31, 21, 2, 4, PALETTE.coldSteel);
  px(ctx, 31, 20, 1, 2, PALETTE.pureFlare); // pointe brillante du clou
}

/**
 * Pistolet militaire 9mm (Vue FPS arrière stricte, 64×64) :
 * Pistolet de combat type Beretta 92FS tenu à deux mains gantées (posture Isosceles) vu pile dans l'axe.
 * Visée tactique 3-points blancs haute visibilité, arrière de culasse chanfreiné en acier bleui,
 * leviers de sûreté ambidextres, chien squelette armé et gants coqués tactiques.
 */
function drawPistolViewmodel(ctx) {
  // 1. Avant-bras en manches tactiques bleu nuit & poignets gantés (y: 52..64)
  px(ctx, 15, 53, 34, 11, PALETTE.ashBlack);
  // Manche gauche
  px(ctx, 16, 54, 15, 10, PALETTE.tacticalNavy);
  px(ctx, 18, 55, 12, 9, PALETTE.kevlarSlate);
  px(ctx, 19, 57, 9, 7, PALETTE.tacticalNavy);
  // Manche droite
  px(ctx, 33, 54, 15, 10, PALETTE.tacticalNavy);
  px(ctx, 34, 55, 12, 9, PALETTE.kevlarSlate);
  px(ctx, 36, 57, 9, 7, PALETTE.tacticalNavy);

  // 2. Gants tactiques coqués en prise à deux mains symétrique (x: 18..46, y: 36..56)
  // Main gauche de soutien verrouillée sur le flanc gauche
  px(ctx, 18, 37, 9, 18, PALETTE.ashBlack);
  px(ctx, 19, 38, 7, 16, PALETTE.deepCharcoal);
  px(ctx, 20, 39, 5, 14, PALETTE.darkSlate);
  // Coque métacarpienne grise sur le gant gauche
  px(ctx, 20, 42, 4, 8, PALETTE.ironOre);
  px(ctx, 21, 43, 2, 6, PALETTE.coldSteel);
  // Pouce gauche verrouillé haut contre la carcasse
  px(ctx, 22, 35, 5, 6, PALETTE.ashBlack);
  px(ctx, 23, 36, 4, 4, PALETTE.deepCharcoal);
  px(ctx, 23, 36, 3, 2, PALETTE.coldSteel);

  // Main droite de tir enveloppant le flanc droit
  px(ctx, 37, 38, 9, 17, PALETTE.ashBlack);
  px(ctx, 38, 39, 7, 15, PALETTE.deepCharcoal);
  // Phalanges coquées repliées à droite
  px(ctx, 39, 40, 5, 3, PALETTE.ironOre);
  px(ctx, 40, 40, 3, 2, PALETTE.coldSteel);
  px(ctx, 39, 45, 5, 3, PALETTE.ironOre);
  px(ctx, 40, 45, 3, 2, PALETTE.coldSteel);
  px(ctx, 39, 50, 4, 3, PALETTE.ironOre);
  // Pouce droit croisé sur le haut du dos de poignée
  px(ctx, 24, 37, 5, 5, PALETTE.deepCharcoal);
  px(ctx, 25, 38, 3, 2, PALETTE.darkSlate);

  // 3. Dos de la poignée polymère quadrillée & queue de castor (x: 25..39, y: 38..58)
  // Queue de castor (beavertail) élargie sous la culasse
  px(ctx, 25, 38, 14, 3, PALETTE.ashBlack);
  px(ctx, 26, 38, 12, 2, PALETTE.ironOre);
  // Corps du backstrap
  px(ctx, 26, 40, 12, 18, PALETTE.voidBlack);
  px(ctx, 27, 40, 10, 16, PALETTE.deepCharcoal);
  px(ctx, 29, 41, 6, 14, PALETTE.gunmetalDeep);
  // Quadrillage antidérapant central (checkering pixelisé)
  for (let y = 42; y <= 52; y += 2) {
    px(ctx, 30, y, 1, 1, PALETTE.ironOre);
    px(ctx, 32, y + 1, 1, 1, PALETTE.ironOre);
    px(ctx, 33, y, 1, 1, PALETTE.ironOre);
  }
  // Talon de chargeur métallique évasé (magwell baseplate)
  px(ctx, 26, 56, 12, 3, PALETTE.ashBlack);
  px(ctx, 27, 56, 10, 2, PALETTE.coldSteel);
  px(ctx, 29, 56, 6, 1, PALETTE.chromeHighlight);

  // 4. Leviers de sûreté / désarmement ambidextres sur les flancs (x: 21..43, y: 29..34)
  // Levier gauche + témoin rouge de mise à feu
  px(ctx, 21, 29, 3, 5, PALETTE.ashBlack);
  px(ctx, 22, 30, 2, 3, PALETTE.coldSteel);
  px(ctx, 23, 29, 1, 1, PALETTE.vitalCarmine);
  // Levier droit
  px(ctx, 40, 29, 3, 5, PALETTE.ashBlack);
  px(ctx, 40, 30, 2, 3, PALETTE.coldSteel);
  px(ctx, 40, 29, 1, 1, PALETTE.vitalCarmine);

  // 5. Arrière de la culasse chanfreinée en acier bleui (x: 24..40, y: 25..39)
  px(ctx, 25, 25, 14, 14, PALETTE.ashBlack);
  px(ctx, 24, 27, 16, 12, PALETTE.ashBlack);
  px(ctx, 26, 26, 12, 12, PALETTE.gunmetalDeep);
  px(ctx, 25, 28, 14, 10, PALETTE.gunmetalDeep);
  px(ctx, 26, 27, 12, 10, PALETTE.ironOre);
  // Biseaux supérieurs réfléchissants gauche et droit
  px(ctx, 26, 26, 4, 1, PALETTE.chromeHighlight);
  px(ctx, 34, 26, 4, 1, PALETTE.chromeHighlight);
  px(ctx, 25, 27, 2, 2, PALETTE.coldSteel);
  px(ctx, 37, 27, 2, 2, PALETTE.coldSteel);
  // Stries d'armement latérales (1 px en relief sur les bords)
  for (let y = 29; y <= 35; y += 2) {
    px(ctx, 24, y, 1, 1, PALETTE.coldSteel);
    px(ctx, 39, y, 1, 1, PALETTE.coldSteel);
  }

  // Plaque arrière de culasse et chien squelette armé au centre (x: 28..36, y: 27..37)
  px(ctx, 28, 27, 8, 10, PALETTE.voidBlack);
  px(ctx, 29, 28, 6, 8, PALETTE.deepCharcoal);
  // Chien extérieur armé
  px(ctx, 30, 28, 4, 7, PALETTE.ironOre);
  px(ctx, 30, 28, 4, 2, PALETTE.chromeHighlight);
  px(ctx, 31, 30, 2, 2, PALETTE.voidBlack); // ajourage du chien squelette
  px(ctx, 31, 33, 2, 2, PALETTE.coldSteel);

  // 6. Visée de combat 3-points blancs alignée dans l'axe (y: 20..26)
  // Plot arrière gauche
  px(ctx, 25, 21, 4, 5, PALETTE.ashBlack);
  px(ctx, 26, 22, 3, 3, PALETTE.gunmetalDeep);
  px(ctx, 26, 22, 2, 2, PALETTE.pureFlare); // point blanc gauche

  // Plot arrière droit
  px(ctx, 35, 21, 4, 5, PALETTE.ashBlack);
  px(ctx, 35, 22, 3, 3, PALETTE.gunmetalDeep);
  px(ctx, 36, 22, 2, 2, PALETTE.pureFlare); // point blanc droit

  // Guidon central visible dans le cran de mire
  px(ctx, 31, 20, 2, 6, PALETTE.ashBlack);
  px(ctx, 31, 21, 2, 4, PALETTE.ironOre);
  px(ctx, 31, 22, 2, 2, PALETTE.pureFlare); // point blanc central
}

/**
 * Fusil à pompe calibre 12 (Vue FPS arrière stricte, 64×64) :
 * Shotgun de combat lourd vu pile de derrière.
 * Bande ventilée supérieure et grain d'orge en laiton doré dans l'axe,
 * large boîtier de culasse en acier avec sûreté de col (tang safety) à témoin rouge,
 * porte-cartouches latéral gauche exposant deux cartouches calibre 12 (culot laiton & jupe rouge),
 * busc de crosse en noyer massif à plaque de couche caoutchouc et main gauche sous la pompe striée.
 */
function drawShotgunViewmodel(ctx) {
  // 1. Bras gauche (sous la pompe) et bras droit (à la poignée de crosse) ancrés en bas
  // Bras et main gauche soutenant la pompe à gauche (x: 10..25, y: 42..64)
  px(ctx, 10, 46, 15, 18, PALETTE.ashBlack);
  px(ctx, 11, 48, 13, 16, PALETTE.tacticalNavy);
  px(ctx, 13, 50, 10, 14, PALETTE.kevlarSlate);
  // Gant gauche replié sous le fût en bois
  px(ctx, 13, 41, 11, 9, PALETTE.ashBlack);
  px(ctx, 14, 42, 9, 7, PALETTE.deepCharcoal);
  px(ctx, 15, 44, 7, 3, PALETTE.coldSteel); // renfort coqué gauche

  // Bras et main droite tenant le col de la crosse (x: 38..53, y: 41..64)
  px(ctx, 38, 45, 15, 19, PALETTE.ashBlack);
  px(ctx, 39, 47, 13, 17, PALETTE.tacticalNavy);
  px(ctx, 41, 49, 10, 15, PALETTE.kevlarSlate);
  // Doigts gantés droits serrant la crosse
  px(ctx, 39, 39, 9, 10, PALETTE.ashBlack);
  px(ctx, 40, 40, 7, 8, PALETTE.deepCharcoal);
  px(ctx, 41, 41, 5, 2, PALETTE.ironOre);
  px(ctx, 41, 45, 5, 2, PALETTE.ironOre);

  // 2. Flanc de la pompe coulissante striée en bois dépassant en bas à gauche (x: 15..25, y: 35..44)
  px(ctx, 15, 35, 10, 9, PALETTE.ashBlack);
  px(ctx, 16, 36, 8, 7, PALETTE.darkMud);
  px(ctx, 17, 36, 7, 6, PALETTE.barricadeWood);
  px(ctx, 18, 37, 5, 4, PALETTE.weatheredPlank);
  // Rainures horizontales de la pompe en bois
  px(ctx, 16, 38, 8, 1, PALETTE.voidBlack);
  px(ctx, 16, 40, 8, 1, PALETTE.voidBlack);
  px(ctx, 17, 37, 6, 1, PALETTE.copperOchre);

  // 3. Porte-cartouches tactique latéral gauche (Side-saddle calibre 12, x: 14..22, y: 25..37)
  px(ctx, 14, 25, 8, 12, PALETTE.ashBlack);
  px(ctx, 15, 26, 6, 10, PALETTE.deepCharcoal);
  // Cartouche supérieure (culot laiton vers l'arrière + corps rouge)
  px(ctx, 15, 26, 3, 4, PALETTE.arterialRed);
  px(ctx, 15, 27, 3, 2, PALETTE.vitalCarmine);
  px(ctx, 18, 26, 3, 4, PALETTE.brassYellow);
  px(ctx, 19, 27, 1, 2, PALETTE.flashYellow); // amorce centrale
  // Cartouche inférieure
  px(ctx, 15, 32, 3, 4, PALETTE.arterialRed);
  px(ctx, 15, 33, 3, 2, PALETTE.vitalCarmine);
  px(ctx, 18, 32, 3, 4, PALETTE.brassYellow);
  px(ctx, 19, 33, 1, 2, PALETTE.flashYellow);

  // Bouton de déverrouillage d'action à droite du boîtier
  px(ctx, 43, 31, 3, 5, PALETTE.ashBlack);
  px(ctx, 43, 32, 2, 3, PALETTE.coldSteel);

  // 4. Large boîtier de culasse en acier lourd vu de derrière (x: 21..43, y: 23..40)
  px(ctx, 22, 23, 20, 17, PALETTE.ashBlack);
  px(ctx, 21, 25, 22, 14, PALETTE.ashBlack);
  px(ctx, 23, 24, 18, 15, PALETTE.gunmetalDeep);
  px(ctx, 22, 26, 20, 12, PALETTE.gunmetalDeep);
  px(ctx, 24, 25, 16, 12, PALETTE.ironOre);
  // Épaulements d'acier poli en haut du boîtier
  px(ctx, 24, 24, 5, 2, PALETTE.coldSteel);
  px(ctx, 35, 24, 5, 2, PALETTE.coldSteel);
  px(ctx, 25, 24, 3, 1, PALETTE.chromeHighlight);
  px(ctx, 36, 24, 3, 1, PALETTE.chromeHighlight);

  // Sûreté supérieure de col (Tang Safety) avec témoin rouge « FEU »
  px(ctx, 29, 26, 6, 7, PALETTE.voidBlack);
  px(ctx, 30, 27, 4, 2, PALETTE.vitalCarmine); // point rouge sécurité désengagée
  px(ctx, 30, 29, 4, 3, PALETTE.coldSteel);    // curseur strié
  px(ctx, 30, 29, 4, 1, PALETTE.chromeHighlight);

  // 5. Crosse en noyer massif vue de derrière & plaque de couche caoutchouc (x: 23..41, y: 34..62)
  px(ctx, 24, 34, 16, 28, PALETTE.ashBlack);
  px(ctx, 23, 37, 18, 22, PALETTE.ashBlack);
  // Busc supérieur en bois chaud (comb)
  px(ctx, 25, 35, 14, 25, PALETTE.darkMud);
  px(ctx, 24, 38, 16, 19, PALETTE.barricadeWood);
  px(ctx, 26, 35, 12, 7, PALETTE.dryEarth);
  px(ctx, 28, 35, 8, 4, PALETTE.weatheredPlank);
  px(ctx, 30, 35, 4, 2, PALETTE.copperOchre); // reflet verni sur le haut du busc

  // Plaque de couche amortissante en caoutchouc noir strié (recoil buttpad, x: 26..38, y: 41..59)
  px(ctx, 26, 41, 12, 18, PALETTE.voidBlack);
  px(ctx, 27, 42, 10, 16, PALETTE.deepCharcoal);
  for (let y = 44; y <= 55; y += 3) {
    px(ctx, 28, y, 8, 1, PALETTE.darkSlate);
  }
  // Deux vis d'acier de la plaque de couche
  px(ctx, 31, 45, 2, 2, PALETTE.coldSteel);
  px(ctx, 31, 53, 2, 2, PALETTE.coldSteel);

  // 6. Bande ventilée et grain d'orge en laiton dans l'axe (y: 18..24)
  px(ctx, 27, 20, 10, 4, PALETTE.ashBlack);
  px(ctx, 28, 21, 2, 2, PALETTE.ironOre); // bord gauche de la rampe
  px(ctx, 34, 21, 2, 2, PALETTE.ironOre); // bord droit de la rampe
  // Grain d'orge doré (bead sight) brillant au centre
  px(ctx, 31, 18, 2, 4, PALETTE.ashBlack);
  px(ctx, 31, 19, 2, 3, PALETTE.brassYellow);
  px(ctx, 31, 19, 2, 2, PALETTE.flashYellow);
  px(ctx, 31, 19, 1, 1, PALETTE.pureFlare);
}

/**
 * Fusil d'assaut tactique (Vue FPS arrière stricte, 64×64) :
 * Carabine d'assaut militaire vue pile de derrière.
 * Hausse à œilleton circulaire protégée par deux oreilles d'acier, guidon au tritium vert au centre,
 * rail Picatinny, large levier d'armement en T, poussoir d'aide au verrouillage (forward assist) à droite,
 * sélecteur de tir à gauche, flancs de garde-main olive, crosse tactique télescopique et base du chargeur.
 */
function drawRifleViewmodel(ctx) {
  // 1. Bras gauche (soutien avant) et bras droit (poignée pistolet) ancrés en bas (y: 44..64)
  px(ctx, 10, 46, 15, 18, PALETTE.ashBlack);
  px(ctx, 11, 48, 13, 16, PALETTE.tacticalNavy);
  px(ctx, 13, 50, 10, 14, PALETTE.kevlarSlate);
  px(ctx, 15, 44, 9, 6, PALETTE.deepCharcoal);
  px(ctx, 16, 45, 6, 3, PALETTE.coldSteel);

  px(ctx, 39, 46, 15, 18, PALETTE.ashBlack);
  px(ctx, 40, 48, 13, 16, PALETTE.tacticalNavy);
  px(ctx, 42, 50, 10, 14, PALETTE.kevlarSlate);
  px(ctx, 39, 42, 9, 8, PALETTE.ashBlack);
  px(ctx, 40, 43, 7, 6, PALETTE.deepCharcoal);
  px(ctx, 41, 44, 5, 2, PALETTE.ironOre);

  // 2. Ailettes latérales du garde-main quad-rail composite olive (x: 18..46, y: 31..38)
  // Rail latéral gauche olive
  px(ctx, 18, 31, 5, 7, PALETTE.ashBlack);
  px(ctx, 19, 32, 4, 5, PALETTE.putridFleshDark);
  px(ctx, 20, 33, 3, 3, PALETTE.necroticOlive);
  px(ctx, 20, 32, 2, 1, PALETTE.bileHighlight);
  // Rail latéral droit olive
  px(ctx, 41, 31, 5, 7, PALETTE.ashBlack);
  px(ctx, 41, 32, 4, 5, PALETTE.putridFleshDark);
  px(ctx, 41, 33, 3, 3, PALETTE.necroticOlive);
  px(ctx, 42, 32, 2, 1, PALETTE.bileHighlight);

  // 3. Poussoir d'aide au verrouillage (Forward Assist) saillant à droite (x: 43..49, y: 33..39)
  px(ctx, 43, 33, 6, 6, PALETTE.ashBlack);
  px(ctx, 43, 34, 5, 4, PALETTE.ironOre);
  px(ctx, 46, 34, 2, 4, PALETTE.coldSteel);
  px(ctx, 47, 35, 1, 2, PALETTE.chromeHighlight);

  // Sélecteur de tir rotatif à gauche avec repère rouge « AUTO »
  px(ctx, 19, 39, 4, 5, PALETTE.ashBlack);
  px(ctx, 20, 40, 3, 3, PALETTE.ironOre);
  px(ctx, 21, 39, 1, 2, PALETTE.vitalCarmine);

  // 4. Boîtier supérieur / inférieur en alliage et composite olive (x: 22..42, y: 30..45)
  px(ctx, 22, 30, 20, 15, PALETTE.ashBlack);
  px(ctx, 23, 31, 18, 13, PALETTE.gunmetalDeep);
  px(ctx, 24, 32, 16, 11, PALETTE.putridFleshDark);
  px(ctx, 25, 32, 14, 6, PALETTE.necroticOlive);
  px(ctx, 26, 32, 12, 2, PALETTE.sicklyMoss);

  // 5. Large levier d'armement en T (T-Charging Handle, x: 20..44, y: 27..31)
  px(ctx, 20, 27, 24, 4, PALETTE.ashBlack);
  px(ctx, 21, 28, 22, 2, PALETTE.ironOre);
  px(ctx, 23, 28, 18, 1, PALETTE.coldSteel);
  px(ctx, 28, 28, 8, 1, PALETTE.chromeHighlight);
  // Loquet de déverrouillage tactique sur l'ailette gauche
  px(ctx, 21, 27, 3, 4, PALETTE.coldSteel);
  px(ctx, 21, 28, 1, 2, PALETTE.chromeHighlight);

  // 6. Crosse tactique télescopique vue de derrière + anneau de sangle + base chargeur (y: 34..64)
  // Anneau d'attache-sangle métallique à gauche
  px(ctx, 22, 46, 4, 6, PALETTE.ashBlack);
  px(ctx, 23, 47, 2, 4, PALETTE.coldSteel);

  // Base du chargeur courbé dépassant tout en bas dans l'axe
  px(ctx, 28, 56, 8, 8, PALETTE.ashBlack);
  px(ctx, 29, 57, 6, 7, PALETTE.gunmetalDeep);
  px(ctx, 30, 58, 4, 5, PALETTE.ironOre);

  // Corps arrière de la crosse télescopique et tube tampon (x: 25..39, y: 34..58)
  px(ctx, 26, 34, 12, 24, PALETTE.ashBlack);
  px(ctx, 25, 38, 14, 17, PALETTE.ashBlack);
  // Couronne circulaire du tube tampon (buffer tube)
  px(ctx, 28, 34, 8, 6, PALETTE.ironOre);
  px(ctx, 29, 35, 6, 4, PALETTE.coldSteel);
  px(ctx, 30, 35, 4, 1, PALETTE.chromeHighlight);
  // Plaque de couche tactique nervurée
  px(ctx, 26, 39, 12, 16, PALETTE.voidBlack);
  px(ctx, 27, 40, 10, 14, PALETTE.deepCharcoal);
  px(ctx, 28, 41, 8, 12, PALETTE.darkSlate);
  for (let y = 42; y <= 50; y += 2) {
    px(ctx, 29, y, 6, 1, PALETTE.voidBlack);
  }
  // Levier de réglage de longueur sous la crosse
  px(ctx, 29, 53, 6, 4, PALETTE.ironOre);
  px(ctx, 30, 54, 4, 2, PALETTE.coldSteel);

  // 7. Embase de rail Picatinny & Hausse à œilleton protégée (y: 14..27)
  // Embase Picatinny avec écrou de serrage à gauche
  px(ctx, 21, 23, 21, 4, PALETTE.ashBlack);
  px(ctx, 22, 24, 2, 2, PALETTE.chromeHighlight); // écrou de montage
  px(ctx, 25, 24, 15, 2, PALETTE.gunmetalDeep);
  px(ctx, 27, 24, 11, 1, PALETTE.coldSteel);

  // Deux oreilles de protection latérales de la hausse
  px(ctx, 24, 15, 4, 9, PALETTE.ashBlack);
  px(ctx, 25, 16, 2, 7, PALETTE.ironOre);
  px(ctx, 25, 16, 1, 5, PALETTE.coldSteel);

  px(ctx, 36, 15, 4, 9, PALETTE.ashBlack);
  px(ctx, 37, 16, 2, 7, PALETTE.ironOre);
  px(ctx, 38, 16, 1, 5, PALETTE.coldSteel);

  // Anneau d'œilleton central (peep ring) et guidon au tritium vert dans l'axe
  px(ctx, 28, 16, 8, 8, PALETTE.ironOre);
  px(ctx, 29, 17, 6, 6, PALETTE.voidBlack); // trou de l'œilleton
  // Guidon central avec point lumineux vert tritium
  px(ctx, 31, 19, 2, 4, PALETTE.ashBlack);
  px(ctx, 31, 19, 2, 2, PALETTE.terminalGreen);
  px(ctx, 31, 19, 1, 1, PALETTE.pureFlare);
}

/**
 * Lance-roquettes lourd 84mm (Vue FPS arrière stricte, 64×64) :
 * Tube antichar post-apocalyptique massif vu pile de derrière.
 * Énorme collerette arrière octogonale blindée et rivetée, peinture rouille industrielle,
 * butées latérales à bandes de danger jaune/noir, culasse verrouillée avec amorce centrale armée,
 * poignée de transport supérieure et boîtier optique HUD cyan déporté sur la gauche.
 */
function drawLauncherViewmodel(ctx) {
  // 1. Deux bras gantés lourds maintenant les poignées jumelles inférieures (y: 47..64)
  // Bras et gant gauche
  px(ctx, 11, 49, 17, 15, PALETTE.ashBlack);
  px(ctx, 12, 51, 15, 13, PALETTE.tacticalNavy);
  px(ctx, 14, 53, 11, 11, PALETTE.kevlarSlate);
  px(ctx, 18, 46, 9, 8, PALETTE.ashBlack);
  px(ctx, 19, 47, 7, 6, PALETTE.deepCharcoal);
  px(ctx, 20, 48, 5, 3, PALETTE.coldSteel);

  // Bras et gant droit
  px(ctx, 36, 49, 17, 15, PALETTE.ashBlack);
  px(ctx, 37, 51, 15, 13, PALETTE.tacticalNavy);
  px(ctx, 39, 53, 11, 11, PALETTE.kevlarSlate);
  px(ctx, 37, 46, 9, 8, PALETTE.ashBlack);
  px(ctx, 38, 47, 7, 6, PALETTE.deepCharcoal);
  px(ctx, 39, 48, 5, 3, PALETTE.coldSteel);

  // Montants mécaniques des poignées sous le tube
  px(ctx, 21, 45, 5, 6, PALETTE.ironOre);
  px(ctx, 38, 45, 5, 6, PALETTE.ironOre);

  // 2. Poignée de transport supérieure en acier avec cran de mire de secours (x: 24..40, y: 12..18)
  px(ctx, 24, 12, 16, 6, PALETTE.ashBlack);
  px(ctx, 25, 13, 14, 2, PALETTE.ironOre);
  px(ctx, 26, 13, 12, 1, PALETTE.coldSteel);
  px(ctx, 27, 15, 10, 3, PALETTE.voidBlack); // jour sous la poignée
  // Encoche de visée centrale sur l'arceau
  px(ctx, 30, 12, 4, 2, PALETTE.voidBlack);
  px(ctx, 31, 13, 2, 1, PALETTE.brassYellow);

  // 3. Boîtier de visée optique HUD déporté sur le flanc gauche (x: 3..18, y: 20..34)
  // Bras métallique latéral de fixation
  px(ctx, 14, 25, 4, 5, PALETTE.ashBlack);
  px(ctx, 14, 26, 4, 3, PALETTE.ironOre);
  // Coque blindée de l'optique
  px(ctx, 3, 20, 12, 14, PALETTE.ashBlack);
  px(ctx, 4, 21, 10, 12, PALETTE.deepCharcoal);
  px(ctx, 4, 21, 10, 1, PALETTE.coldSteel);
  // Écran holographique cyan avec réticule de verrouillage
  px(ctx, 5, 22, 8, 10, PALETTE.tacticalNavy);
  px(ctx, 6, 23, 6, 8, PALETTE.kevlarSlate);
  px(ctx, 6, 26, 6, 2, PALETTE.tacticalBlue); // axe horizontal
  px(ctx, 8, 23, 2, 8, PALETTE.tacticalBlue); // axe vertical
  px(ctx, 7, 26, 4, 2, PALETTE.cyanBeacon);
  px(ctx, 8, 25, 2, 4, PALETTE.cyanBeacon);
  px(ctx, 8, 26, 2, 2, PALETTE.pureFlare);    // point central verrouillé

  // 4. Pare-chocs latéraux à bandes de danger jaune et noir (x: 14..50, y: 28..40)
  // Flanc gauche
  px(ctx, 14, 28, 4, 12, PALETTE.ashBlack);
  px(ctx, 15, 29, 2, 2, PALETTE.brassYellow);
  px(ctx, 15, 33, 2, 2, PALETTE.flashYellow);
  px(ctx, 15, 37, 2, 2, PALETTE.brassYellow);
  // Flanc droit
  px(ctx, 46, 28, 4, 12, PALETTE.ashBlack);
  px(ctx, 47, 29, 2, 2, PALETTE.brassYellow);
  px(ctx, 47, 33, 2, 2, PALETTE.flashYellow);
  px(ctx, 47, 37, 2, 2, PALETTE.brassYellow);

  // 5. Énorme collerette arrière octogonale blindée du tube 84mm (x: 17..47, y: 17..49)
  // Silhouette octogonale extérieure noire
  px(ctx, 22, 17, 20, 32, PALETTE.ashBlack);
  px(ctx, 19, 19, 26, 28, PALETTE.ashBlack);
  px(ctx, 17, 22, 30, 22, PALETTE.ashBlack);

  // Couronne d'acier blindé externe
  px(ctx, 23, 18, 18, 30, PALETTE.gunmetalDeep);
  px(ctx, 20, 20, 24, 26, PALETTE.gunmetalDeep);
  px(ctx, 18, 23, 28, 20, PALETTE.ironOre);
  px(ctx, 23, 18, 18, 2, PALETTE.coldSteel); // reflet zénithal sur la couronne
  px(ctx, 26, 18, 12, 1, PALETTE.chromeHighlight);

  // 8 gros rivets d'acier disposés autour de la bride arrière
  px(ctx, 24, 19, 2, 2, PALETTE.chromeHighlight);
  px(ctx, 38, 19, 2, 2, PALETTE.chromeHighlight);
  px(ctx, 19, 24, 2, 2, PALETTE.chromeHighlight);
  px(ctx, 43, 24, 2, 2, PALETTE.chromeHighlight);
  px(ctx, 19, 40, 2, 2, PALETTE.coldSteel);
  px(ctx, 43, 40, 2, 2, PALETTE.coldSteel);
  px(ctx, 24, 45, 2, 2, PALETTE.coldSteel);
  px(ctx, 38, 45, 2, 2, PALETTE.coldSteel);

  // Anneau intermédiaire peint en rouge-rouille industriel
  px(ctx, 24, 21, 16, 24, PALETTE.burntRust);
  px(ctx, 21, 24, 22, 18, PALETTE.brickRust);
  px(ctx, 25, 22, 14, 3, PALETTE.orangeRust);
  px(ctx, 27, 22, 10, 1, PALETTE.copperOchre);

  // 6. Chambre / Culasse arrière verrouillée et percuteur d'ogive armé au centre (x: 24..40, y: 25..41)
  px(ctx, 25, 25, 14, 16, PALETTE.voidBlack);
  px(ctx, 24, 27, 16, 12, PALETTE.voidBlack);
  px(ctx, 26, 26, 12, 14, PALETTE.deepCharcoal);

  // Barre transversale de verrouillage de la culasse (breech lock bar) avec poignée à droite
  px(ctx, 21, 31, 23, 4, PALETTE.ashBlack);
  px(ctx, 22, 32, 21, 2, PALETTE.coldSteel);
  px(ctx, 25, 32, 14, 1, PALETTE.chromeHighlight);
  px(ctx, 43, 29, 3, 8, PALETTE.ashBlack); // levier de verrouillage droit
  px(ctx, 44, 30, 1, 6, PALETTE.orangeRust);

  // Mécanisme central d'amorce explosive armée (cercle rouge + cœur laiton)
  px(ctx, 28, 29, 8, 8, PALETTE.ashBlack);
  px(ctx, 29, 30, 6, 6, PALETTE.arterialRed);
  px(ctx, 30, 31, 4, 4, PALETTE.vitalCarmine);
  px(ctx, 31, 32, 2, 2, PALETTE.brassYellow);
  px(ctx, 31, 32, 1, 1, PALETTE.pureFlare);
}

/**
 * Crée la texture Three.js du viewmodel 64×64 d'une arme (vue arrière stricte).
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
