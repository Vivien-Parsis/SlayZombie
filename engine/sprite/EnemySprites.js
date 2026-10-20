import * as THREE from 'three';
import { PALETTE } from '../src/core/Palette.js';

/**
 * Helper de tracé pixel art dans une frame de la spritesheet.
 */
function px(ctx, ox, oy, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(ox + x, oy + y, w, h);
}

/**
 * Dessine l'ombre au sol sous le mob.
 */
function drawShadow(ctx, ox, oy, cx = 32, cy = 60, rx = 16, ry = 4) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ox + cx, oy + cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Spritesheet Zombie Normal (Marche, Attaque griffes, Mort & flaque de sang).
 * Élargi et épaissi pour correspondre au collider cylindrique (diamètre ~0.76 m, 44-48 px).
 */
function drawNormalZombie(ctx, ox, oy, frameX, frameY) {
  const legBob = Math.sin((frameX / 4) * Math.PI * 2);
  const by = 20 + (frameY === 1 ? 2 : Math.abs(legBob) * 2);
  const bx = 19; // Torse centré sur x=32, largeur 26 px (x: 19..45)

  if (frameY !== 2) {
    drawShadow(ctx, ox, oy, 32, 60, 22, 5);
  }

  if (frameY === 0) {
    // ──────── MARCHE (4 frames) ────────
    const l1 = Math.round(legBob * 4);
    const l2 = Math.round(-legBob * 4);

    // Jambe gauche épaisse (largeur 8 px, x: 19..27)
    px(ctx, ox, oy, 19, 42, 8, 16 + l1, PALETTE.darkMud);
    px(ctx, ox, oy, 21, 48 + Math.max(0, l1), 6, 4, PALETTE.necroticOlive); // rotule décharnée
    px(ctx, ox, oy, 17, 57 + l1, 11, 3, PALETTE.deepCharcoal); // grosse botte usée

    // Jambe droite épaisse (largeur 8 px, x: 37..45)
    px(ctx, ox, oy, 37, 42, 8, 16 + l2, PALETTE.charcoal);
    px(ctx, ox, oy, 39, 48 + Math.max(0, l2), 6, 4, PALETTE.necroticOlive);
    px(ctx, ox, oy, 36, 57 + l2, 11, 3, PALETTE.deepCharcoal);

    // Torse élargi & lambeaux de veste civile déchiquetée (largeur 26 px, x: 19..45)
    px(ctx, ox, oy, bx, by, 26, 23, PALETTE.charcoal);
    px(ctx, ox, oy, bx + 2, by + 2, 22, 19, PALETTE.barricadeWood);
    px(ctx, ox, oy, bx + 5, by + 4, 16, 15, PALETTE.darkMud);

    // Plaie béante au thorax & cage thoracique décharnée
    px(ctx, ox, oy, bx + 7, by + 5, 12, 12, PALETTE.putridFleshDark);
    px(ctx, ox, oy, bx + 8, by + 6, 10, 2, PALETTE.parchmentWhite); // côtes
    px(ctx, ox, oy, bx + 8, by + 9, 10, 2, PALETTE.parchmentWhite);
    px(ctx, ox, oy, bx + 9, by + 12, 8, 2, PALETTE.parchmentWhite);
    px(ctx, ox, oy, bx + 11, by + 14, 6, 3, PALETTE.goreCrimson); // viscères séchées

    // Bras décharnés écartés et oscillants (envergure x: 8..56 = 48 px !)
    const a1 = Math.round(-legBob * 3);
    const a2 = Math.round(legBob * 3);

    // Bras gauche (largeur 8 px, x: 10..18)
    px(ctx, ox, oy, 11, by + 3 + a1, 8, 14, PALETTE.necroticOlive);
    px(ctx, ox, oy, 10, by + 13 + a1, 9, 5, PALETTE.sicklyMoss);
    px(ctx, ox, oy, 8, by + 16 + a1, 6, 4, PALETTE.arterialRed); // main griffue ensanglantée

    // Bras droit (largeur 8 px, x: 46..54)
    px(ctx, ox, oy, 45, by + 3 + a2, 8, 14, PALETTE.necroticOlive);
    px(ctx, ox, oy, 45, by + 13 + a2, 9, 5, PALETTE.sicklyMoss);
    px(ctx, ox, oy, 50, by + 16 + a2, 6, 4, PALETTE.arterialRed);

    // Tête large et effrayante (largeur 18 px, x: 23..41)
    const hy = by - 14;
    const hx = 23;
    px(ctx, ox, oy, hx, hy, 18, 14, PALETTE.necroticOlive);
    px(ctx, ox, oy, hx + 1, hy - 1, 16, 3, PALETTE.ashBlack); // cheveux déchiquetés
    px(ctx, ox, oy, hx + 1, hy + 2, 16, 2, PALETTE.putridFleshDark); // arcade sourcilière ombrée

    // Yeux rouges menaçants injectés de sang
    px(ctx, ox, oy, hx + 3, hy + 4, 4, 3, PALETTE.vitalCarmine);
    px(ctx, ox, oy, hx + 4, hy + 5, 2, 2, PALETTE.pureFlare);
    px(ctx, ox, oy, hx + 11, hy + 4, 4, 3, PALETTE.vitalCarmine);
    px(ctx, ox, oy, hx + 12, hy + 5, 2, 2, PALETTE.pureFlare);

    // Mâchoire fendue et dents pourries
    px(ctx, ox, oy, hx + 2, hy + 8, 14, 6, PALETTE.putridFleshDark);
    px(ctx, ox, oy, hx + 3, hy + 9, 3, 2, PALETTE.parchmentWhite);
    px(ctx, ox, oy, hx + 7, hy + 9, 3, 2, PALETTE.parchmentWhite);
    px(ctx, ox, oy, hx + 11, hy + 9, 3, 2, PALETTE.parchmentWhite);
    px(ctx, ox, oy, hx + 4, hy + 12, 10, 2, PALETTE.arterialRed);
  } else if (frameY === 1) {
    // ──────── ATTAQUE (4 frames) ────────
    const lunge = frameX * 3;
    // Fente avant large
    px(ctx, ox, oy, 17, 42, 9, 16, PALETTE.darkMud);
    px(ctx, ox, oy, 37 + Math.min(6, lunge), 42, 9, 16, PALETTE.charcoal);

    // Torse lourd projeté en avant (largeur 26 px)
    px(ctx, ox, oy, bx + lunge, by, 26, 23, PALETTE.charcoal);
    px(ctx, ox, oy, bx + 2 + lunge, by + 2, 22, 19, PALETTE.barricadeWood);
    px(ctx, ox, oy, bx + 7 + lunge, by + 5, 12, 12, PALETTE.putridFleshDark);

    // Tête hargneuse
    const hy = by - 13;
    const hx = 23 + lunge;
    px(ctx, ox, oy, hx, hy, 18, 14, PALETTE.necroticOlive);
    px(ctx, ox, oy, hx + 3, hy + 4, 4, 3, PALETTE.vitalCarmine);
    px(ctx, ox, oy, hx + 11, hy + 4, 4, 3, PALETTE.vitalCarmine);
    px(ctx, ox, oy, hx + 3, hy + 8, 12, 6, PALETTE.goreCrimson); // gueule béante
    px(ctx, ox, oy, hx + 4, hy + 9, 3, 2, PALETTE.parchmentWhite);
    px(ctx, ox, oy, hx + 11, hy + 9, 3, 2, PALETTE.parchmentWhite);

    if (frameX === 0) {
      // Préparation : les deux bras écartés en arrière
      px(ctx, ox, oy, 7, by + 2, 10, 14, PALETTE.necroticOlive);
      px(ctx, ox, oy, 5, by + 14, 7, 5, PALETTE.arterialRed);
      px(ctx, ox, oy, 47, by + 2, 10, 14, PALETTE.necroticOlive);
      px(ctx, ox, oy, 52, by + 14, 7, 5, PALETTE.arterialRed);
    } else if (frameX === 1) {
      // Coup violent de griffes projeté vers l'avant
      px(ctx, ox, oy, 10, by + 6, 8, 12, PALETTE.necroticOlive);
      px(ctx, ox, oy, bx + 22 + lunge, by + 2, 16, 9, PALETTE.necroticOlive);
      px(ctx, ox, oy, bx + 36 + lunge, by, 8, 12, PALETTE.arterialRed);
      // Traînée rouge d'entailles
      px(ctx, ox, oy, bx + 28 + lunge, by - 4, 14, 3, PALETTE.vitalCarmine);
    } else if (frameX === 2) {
      // Impact : griffes enfoncées, éclaboussure massive
      px(ctx, ox, oy, bx + 24 + lunge, by + 2, 18, 9, PALETTE.necroticOlive);
      px(ctx, ox, oy, bx + 38 + lunge, by - 2, 10, 14, PALETTE.vitalCarmine);
      px(ctx, ox, oy, bx + 46 + lunge, by - 4, 4, 4, PALETTE.arterialRed);
      px(ctx, ox, oy, bx + 42 + lunge, by + 14, 5, 4, PALETTE.goreCrimson);
    } else {
      // Récupération
      px(ctx, ox, oy, 14, by + 6, 8, 12, PALETTE.necroticOlive);
      px(ctx, ox, oy, bx + 18, by + 6, 12, 12, PALETTE.necroticOlive);
      px(ctx, ox, oy, bx + 22, by + 16, 7, 5, PALETTE.goreCrimson);
    }
  } else {
    // ──────── MORT (4 frames) ────────
    if (frameX === 0) {
      // Recul brutal sous le choc
      drawShadow(ctx, ox, oy, 32, 60, 20, 5);
      px(ctx, ox, oy, 14, 26, 36, 20, PALETTE.charcoal);
      px(ctx, ox, oy, 18, 12, 18, 14, PALETTE.necroticOlive);
      px(ctx, ox, oy, 22, 16, 10, 3, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 18, 44, 28, 16, PALETTE.darkMud);
      px(ctx, ox, oy, 10, 28, 12, 8, PALETTE.arterialRed);
    } else if (frameX === 1) {
      // Chute lourde à genoux
      drawShadow(ctx, ox, oy, 32, 60, 24, 5);
      px(ctx, ox, oy, 12, 32, 40, 18, PALETTE.charcoal);
      px(ctx, ox, oy, 16, 22, 18, 12, PALETTE.necroticOlive);
      px(ctx, ox, oy, 14, 48, 36, 10, PALETTE.darkMud);
      px(ctx, ox, oy, 20, 56, 24, 4, PALETTE.goreCrimson);
    } else if (frameX === 2) {
      // Étalé de tout son long au sol (largeur 50 px !)
      drawShadow(ctx, ox, oy, 32, 60, 28, 5);
      px(ctx, ox, oy, 7, 44, 50, 12, PALETTE.charcoal);
      px(ctx, ox, oy, 8, 42, 16, 10, PALETTE.necroticOlive);
      px(ctx, ox, oy, 20, 50, 36, 7, PALETTE.darkMud);
      px(ctx, ox, oy, 12, 53, 38, 5, PALETTE.goreCrimson);
    } else {
      // Cadavre inerte et grande flaque de sang (largeur 56 px !)
      px(ctx, ox, oy, 4, 53, 56, 7, PALETTE.driedBlood);
      px(ctx, ox, oy, 8, 51, 48, 7, PALETTE.goreCrimson);
      px(ctx, ox, oy, 12, 48, 40, 5, PALETTE.charcoal);
      px(ctx, ox, oy, 8, 49, 10, 6, PALETTE.necroticOlive);
      px(ctx, ox, oy, 20, 52, 24, 4, PALETTE.arterialRed);
    }
  }
}

/**
 * Spritesheet Zombie Cracheur (Spitter : Poches acides bioluminescentes latérales, crachat toxique).
 * Élargi et épaissi pour correspondre au collider cylindrique (diamètre ~0.70 m, 44-48 px).
 */
function drawSpitterZombie(ctx, ox, oy, frameX, frameY) {
  const legBob = Math.sin((frameX / 4) * Math.PI * 2);
  const by = 22 + (frameY === 1 ? 1 : Math.abs(legBob) * 2);
  const bx = 18; // Torse étendu de x=18 à x=46 (largeur 28 px)

  if (frameY !== 2) {
    drawShadow(ctx, ox, oy, 32, 60, 22, 5);
  }

  // Couleurs de lueur acide selon l'animation
  const glowCol = (frameX % 2 === 0) ? PALETTE.radioactiveLime : PALETTE.toxicVapour;
  const darkGlow = PALETTE.spitterAcid;

  if (frameY === 0) {
    // ──────── MARCHE & SKITTERING (4 frames) ────────
    const l1 = Math.round(legBob * 3);
    const l2 = Math.round(-legBob * 3);

    // Pattes arrière épaisses et arquées (largeur 8 px chacune, écartement x: 16..24 et 40..48)
    px(ctx, ox, oy, 16, 44, 8, 15 + l1, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, 14, 56 + l1, 9, 4, PALETTE.voidBlack);
    px(ctx, ox, oy, 40, 44, 8, 15 + l2, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, 41, 56 + l2, 9, 4, PALETTE.voidBlack);

    // Dos bossu mutant large avec épines vertébrales d'obsidienne
    px(ctx, ox, oy, bx, by, 28, 24, PALETTE.spitterViolet);
    px(ctx, ox, oy, bx + 2, by + 2, 24, 20, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, 15, by + 4, 4, 5, PALETTE.deepCharcoal); // excroissances dorsales
    px(ctx, ox, oy, 16, by + 11, 4, 5, PALETTE.deepCharcoal);
    px(ctx, ox, oy, 44, by + 4, 4, 5, PALETTE.deepCharcoal);
    px(ctx, ox, oy, 44, by + 11, 4, 5, PALETTE.deepCharcoal);

    // Grandes poches d'acide gonflées sur les flancs gauche et droit
    px(ctx, ox, oy, 16, by + 7, 7, 11, darkGlow);
    px(ctx, ox, oy, 17, by + 8, 5, 9, glowCol);
    px(ctx, ox, oy, 41, by + 7, 7, 11, darkGlow);
    px(ctx, ox, oy, 42, by + 8, 5, 9, glowCol);

    // Poche d'acide centrale sur le poitrail
    px(ctx, ox, oy, 26, by + 8, 12, 12, darkGlow);
    px(ctx, ox, oy, 28, by + 9, 8, 10, glowCol);
    px(ctx, ox, oy, 30, by + 11, 4, 6, PALETTE.toxicVapour); // noyau lumineux

    // Bras mutants épais écartés en garde (envergure x: 8..56)
    px(ctx, ox, oy, 9, by + 8, 8, 12, PALETTE.spitterViolet);
    px(ctx, ox, oy, 8, by + 17, 7, 5, PALETTE.radioactiveLime); // griffes suintantes
    px(ctx, ox, oy, 47, by + 8, 8, 12, PALETTE.spitterViolet);
    px(ctx, ox, oy, 49, by + 17, 7, 5, PALETTE.radioactiveLime);

    // Tête difforme élargie avec yeux d'acide (largeur 18 px, x: 23..41)
    const hy = by - 12;
    const hx = 23;
    px(ctx, ox, oy, hx, hy, 18, 14, PALETTE.spitterViolet);
    px(ctx, ox, oy, hx + 1, hy, 16, 3, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, hx + 3, hy + 4, 4, 4, glowCol); // grands yeux toxiques
    px(ctx, ox, oy, hx + 11, hy + 4, 4, 4, glowCol);
    px(ctx, ox, oy, hx + 2, hy + 9, 14, 5, PALETTE.toxicSlimeDark); // mâchoire baveuse
    px(ctx, ox, oy, hx + 5, hy + 12, 8, 3, PALETTE.radioactiveLime);
  } else if (frameY === 1) {
    // ──────── CRACHAT ACIDE (4 frames) ────────
    px(ctx, ox, oy, 15, 44, 9, 16, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, 40, 44, 9, 16, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, bx, by, 28, 24, PALETTE.spitterViolet);

    const hy = by - 12;
    const hx = 23;

    if (frameX === 0) {
      // Gonflement énorme de la gorge et des poches
      px(ctx, ox, oy, hx, hy, 18, 14, PALETTE.spitterViolet);
      px(ctx, ox, oy, hx + 4, hy + 4, 4, 4, PALETTE.toxicVapour);
      px(ctx, ox, oy, 14, by + 4, 36, 16, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 18, by + 6, 28, 12, PALETTE.toxicVapour);
    } else if (frameX === 1) {
      // Ouverture démesurée de la mâchoire + jet acide
      px(ctx, ox, oy, hx + 2, hy, 20, 15, PALETTE.spitterViolet);
      px(ctx, ox, oy, hx + 6, hy + 6, 12, 8, PALETTE.radioactiveLime);
      px(ctx, ox, oy, hx + 16, hy + 5, 14, 10, PALETTE.toxicVapour);
      px(ctx, ox, oy, hx + 26, hy + 7, 8, 6, PALETTE.radioactiveLime);
    } else if (frameX === 2) {
      // Éjection du gros projectile d'acide
      px(ctx, ox, oy, hx + 2, hy, 20, 15, PALETTE.spitterViolet);
      px(ctx, ox, oy, hx + 6, hy + 8, 8, 5, darkGlow);
      // Gros projectile dans les airs
      px(ctx, ox, oy, 40, hy + 3, 20, 14, darkGlow);
      px(ctx, ox, oy, 43, hy + 5, 14, 10, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 46, hy + 7, 8, 6, PALETTE.toxicVapour);
      px(ctx, ox, oy, 34, hy + 9, 5, 4, PALETTE.radioactiveLime); // projections
      px(ctx, ox, oy, 60, hy + 9, 4, 3, PALETTE.toxicVapour);
    } else {
      // Recul et bave résiduelle
      px(ctx, ox, oy, hx - 2, hy + 2, 18, 14, PALETTE.spitterViolet);
      px(ctx, ox, oy, hx + 4, hy + 10, 10, 5, darkGlow);
      px(ctx, ox, oy, hx + 6, hy + 13, 4, 5, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 22, by + 6, 20, 10, darkGlow);
    }
  } else {
    // ──────── MORT ACIDE & DISSOLUTION (4 frames) ────────
    if (frameX === 0) {
      // Rupture explosive des poches
      drawShadow(ctx, ox, oy, 32, 60, 22, 5);
      px(ctx, ox, oy, 14, 26, 36, 22, PALETTE.spitterViolet);
      px(ctx, ox, oy, 18, 14, 18, 14, PALETTE.necroticPurpleDark);
      px(ctx, ox, oy, 16, 26, 32, 16, PALETTE.toxicVapour);
      px(ctx, ox, oy, 10, 20, 44, 6, PALETTE.radioactiveLime);
    } else if (frameX === 1) {
      // Liquéfaction progressive
      drawShadow(ctx, ox, oy, 32, 60, 26, 5);
      px(ctx, ox, oy, 12, 34, 40, 20, PALETTE.spitterViolet);
      px(ctx, ox, oy, 16, 36, 32, 16, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 10, 48, 44, 8, darkGlow);
    } else if (frameX === 2) {
      // Puddle bouillonnant large
      drawShadow(ctx, ox, oy, 32, 60, 28, 5);
      px(ctx, ox, oy, 8, 46, 48, 10, darkGlow);
      px(ctx, ox, oy, 12, 44, 40, 10, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 20, 46, 24, 6, PALETTE.toxicVapour);
    } else {
      // Grande flaque finale d'acide (largeur 54 px !) avec crâne rongé
      px(ctx, ox, oy, 5, 50, 54, 8, PALETTE.toxicSlimeDark);
      px(ctx, ox, oy, 9, 48, 46, 9, darkGlow);
      px(ctx, ox, oy, 15, 49, 34, 5, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 22, 47, 6, 4, PALETTE.parchmentWhite); // crâne
      px(ctx, ox, oy, 38, 50, 8, 3, PALETTE.toxicVapour);
    }
  }
}

/**
 * Spritesheet Zombie Élite (Soldat blindé lourd, casque kevlar, épaulières géantes à pointes).
 * Élargi et épaissi pour correspondre au collider cylindrique (diamètre ~1.00 m, 48-52 px).
 */
function drawEliteZombie(ctx, ox, oy, frameX, frameY) {
  const legBob = Math.sin((frameX / 4) * Math.PI * 2);
  const by = 18 + (frameY === 1 ? 2 : Math.abs(legBob) * 2);
  const bx = 17; // Torse étendu de x=17 à x=47 (largeur 30 px)

  if (frameY !== 2) {
    drawShadow(ctx, ox, oy, 32, 60, 25, 6);
  }

  if (frameY === 0) {
    // ──────── MARCHE LOURDE TACTIQUE (4 frames) ────────
    const l1 = Math.round(legBob * 3);
    const l2 = Math.round(-legBob * 3);

    // Cuissards blindés très larges (largeur 10 px chacun, gauche x: 17..27, droite x: 37..47)
    px(ctx, ox, oy, 17, 42, 10, 16 + l1, PALETTE.tacticalNavy);
    px(ctx, ox, oy, 16, 46 + l1, 11, 5, PALETTE.kevlarSlate);
    px(ctx, ox, oy, 15, 55 + l1, 13, 4, PALETTE.ironOre); // botte ferrée lourde

    px(ctx, ox, oy, 37, 42, 10, 16 + l2, PALETTE.tacticalNavy);
    px(ctx, ox, oy, 37, 46 + l2, 11, 5, PALETTE.kevlarSlate);
    px(ctx, ox, oy, 36, 55 + l2, 13, 4, PALETTE.ironOre);

    // Plastron tactique lourd et épais (largeur 30 px, x: 17..47)
    px(ctx, ox, oy, bx, by, 30, 26, PALETTE.tacticalNavy);
    px(ctx, ox, oy, bx + 2, by + 2, 26, 22, PALETTE.kevlarSlate);
    px(ctx, ox, oy, bx + 5, by + 4, 20, 8, PALETTE.tacticalBlue); // plaque balistique céramique
    px(ctx, ox, oy, bx + 6, by + 14, 18, 5, PALETTE.ironOre); // ceinture ventrale

    // Épaulières géantes d'acier rivetées à doubles pointes (envergure totale x: 6..58 = 52 px !)
    // Épaulière gauche (x: 6..18)
    px(ctx, ox, oy, 6, by - 1, 12, 10, PALETTE.ironOre);
    px(ctx, ox, oy, 7, by + 1, 10, 7, PALETTE.coldSteel);
    px(ctx, ox, oy, 7, by - 5, 3, 5, PALETTE.chromeHighlight); // pointe extérieure gauche
    px(ctx, ox, oy, 13, by - 5, 3, 5, PALETTE.chromeHighlight); // pointe intérieure gauche

    // Épaulière droite (x: 46..58)
    px(ctx, ox, oy, 46, by - 1, 12, 10, PALETTE.ironOre);
    px(ctx, ox, oy, 47, by + 1, 10, 7, PALETTE.coldSteel);
    px(ctx, ox, oy, 48, by - 5, 3, 5, PALETTE.chromeHighlight); // pointe intérieure droite
    px(ctx, ox, oy, 54, by - 5, 3, 5, PALETTE.chromeHighlight); // pointe extérieure droite

    // Bras blindés massifs avec gantelets d'acier (largeur 8 px chacun)
    const a1 = Math.round(-legBob * 2);
    const a2 = Math.round(legBob * 2);

    px(ctx, ox, oy, 7, by + 8 + a1, 8, 14, PALETTE.tacticalNavy);
    px(ctx, ox, oy, 6, by + 16 + a1, 9, 6, PALETTE.coldSteel);
    px(ctx, ox, oy, 5, by + 18 + a1, 3, 3, PALETTE.chromeHighlight); // pointes sur jointures

    px(ctx, ox, oy, 49, by + 8 + a2, 8, 14, PALETTE.tacticalNavy);
    px(ctx, ox, oy, 49, by + 16 + a2, 9, 6, PALETTE.coldSteel);
    px(ctx, ox, oy, 56, by + 18 + a2, 3, 3, PALETTE.chromeHighlight);

    // Casque militaire tactique élargi (largeur 20 px, x: 22..42)
    const hy = by - 15;
    const hx = 22;
    px(ctx, ox, oy, hx, hy, 20, 16, PALETTE.kevlarSlate);
    px(ctx, ox, oy, hx + 1, hy - 1, 18, 4, PALETTE.tacticalNavy); // calotte renforcée
    px(ctx, ox, oy, hx + 3, hy + 10, 14, 5, PALETTE.ironOre); // masque facial d'acier

    // Visière sensorielle ambre étirée (largeur 14 px, x: 25..39)
    px(ctx, ox, oy, hx + 3, hy + 6, 14, 3, PALETTE.brassYellow);
    px(ctx, ox, oy, hx + 4, hy + 6, 12, 2, PALETTE.flashYellow);
    px(ctx, ox, oy, hx + 7, hy + 6, 6, 1, PALETTE.pureFlare); // reflet optique
  } else if (frameY === 1) {
    // ──────── COUP DE POING BLINDÉ / CHARGE (4 frames) ────────
    const lunge = frameX * 4;
    px(ctx, ox, oy, 16, 42, 10, 16, PALETTE.tacticalNavy);
    px(ctx, ox, oy, 38 + lunge, 42, 10, 16, PALETTE.tacticalNavy);
    px(ctx, ox, oy, bx + lunge, by, 30, 26, PALETTE.kevlarSlate);

    const hy = by - 15;
    const hx = 22 + lunge;
    px(ctx, ox, oy, hx, hy, 20, 16, PALETTE.kevlarSlate);
    px(ctx, ox, oy, hx + 3, hy + 6, 14, 3, PALETTE.flashYellow);

    if (frameX === 0) {
      // Armement du poing lourd en arrière
      px(ctx, ox, oy, 6, by + 2, 11, 14, PALETTE.coldSteel);
      px(ctx, ox, oy, 4, by, 4, 6, PALETTE.chromeHighlight);
    } else if (frameX === 1) {
      // Coup de bélier violent en avant (+8px) avec traînée métallique
      px(ctx, ox, oy, bx + 24 + lunge, by + 2, 20, 12, PALETTE.coldSteel);
      px(ctx, ox, oy, bx + 40 + lunge, by, 8, 14, PALETTE.chromeHighlight);
      px(ctx, ox, oy, bx + 28 + lunge, by - 2, 14, 3, PALETTE.flashYellow); // étincelles
    } else if (frameX === 2) {
      // Impact colossal : gerbe d'étincelles
      px(ctx, ox, oy, bx + 26 + lunge, by + 2, 22, 12, PALETTE.coldSteel);
      px(ctx, ox, oy, bx + 44 + lunge, by - 4, 12, 18, PALETTE.flashYellow);
      px(ctx, ox, oy, bx + 48 + lunge, by - 2, 6, 10, PALETTE.pureFlare);
    } else {
      // Rétablissement en garde
      px(ctx, ox, oy, bx + 20, by + 6, 12, 16, PALETTE.coldSteel);
    }
  } else {
    // ──────── DESTRUCTION DE L'ÉLITE (4 frames) ────────
    if (frameX === 0) {
      // Rupture du blindage sous les tirs
      drawShadow(ctx, ox, oy, 32, 60, 22, 6);
      px(ctx, ox, oy, 12, 22, 40, 24, PALETTE.kevlarSlate);
      px(ctx, ox, oy, 16, 10, 20, 15, PALETTE.tacticalNavy);
      px(ctx, ox, oy, 22, 26, 12, 10, PALETTE.flashYellow); // étincelles
    } else if (frameX === 1) {
      // Effondrement lourd à genoux
      drawShadow(ctx, ox, oy, 32, 60, 26, 6);
      px(ctx, ox, oy, 10, 30, 44, 20, PALETTE.kevlarSlate);
      px(ctx, ox, oy, 16, 18, 20, 14, PALETTE.tacticalNavy);
      px(ctx, ox, oy, 16, 48, 32, 12, PALETTE.ironOre);
    } else if (frameX === 2) {
      // Écrasement métallique au sol (largeur 52 px !)
      drawShadow(ctx, ox, oy, 32, 60, 30, 6);
      px(ctx, ox, oy, 6, 42, 52, 14, PALETTE.kevlarSlate);
      px(ctx, ox, oy, 12, 38, 20, 10, PALETTE.tacticalNavy);
      px(ctx, ox, oy, 20, 52, 32, 6, PALETTE.ironOre);
    } else {
      // Carcasse blindée inerte et plaques d'acier au sol (largeur 56 px !)
      px(ctx, ox, oy, 4, 48, 56, 11, PALETTE.deepCharcoal);
      px(ctx, ox, oy, 8, 46, 48, 10, PALETTE.kevlarSlate);
      px(ctx, ox, oy, 14, 44, 20, 8, PALETTE.ironOre);
      px(ctx, ox, oy, 24, 48, 8, 3, PALETTE.brassYellow); // visière éteinte
    }
  }
}

/**
 * Spritesheet Boss Goliath (Colosse mutant, cornes osseuses, cœur bio-luminescent, écrasement de zone).
 */
function drawBossZombie(ctx, ox, oy, frameX, frameY) {
  const legBob = Math.sin((frameX / 4) * Math.PI * 2);
  const by = 18 + (frameY === 1 ? 3 : Math.abs(legBob) * 2);
  const bx = 18;

  if (frameY !== 2) {
    drawShadow(ctx, ox, oy, 32, 60, 24, 6);
  }

  // Pulsation du cœur mutant
  const coreGlow = (frameX % 2 === 0) ? PALETTE.flashYellow : PALETTE.pureFlare;

  if (frameY === 0) {
    // ──────── MARCHE SISMIQUE DU COLOSSE (4 frames) ────────
    const l1 = Math.round(legBob * 3);
    const l2 = Math.round(-legBob * 3);
    // Jambes massives hypertrophiées
    px(ctx, ox, oy, 20, 42, 9, 16 + l1, PALETTE.goreCrimson);
    px(ctx, ox, oy, 18, 48 + l1, 12, 6, PALETTE.driedBlood);
    px(ctx, ox, oy, 17, 56 + l1, 14, 4, PALETTE.deepCharcoal);
    px(ctx, ox, oy, 35, 42, 9, 16 + l2, PALETTE.goreCrimson);
    px(ctx, ox, oy, 34, 48 + l2, 12, 6, PALETTE.driedBlood);
    px(ctx, ox, oy, 33, 56 + l2, 14, 4, PALETTE.deepCharcoal);

    // Torse titanesque et muscles écorchés
    px(ctx, ox, oy, bx, by, 28, 26, PALETTE.driedBlood);
    px(ctx, ox, oy, bx + 2, by + 2, 24, 22, PALETTE.goreCrimson);
    px(ctx, ox, oy, bx + 4, by + 4, 8, 12, PALETTE.arterialRed); // pectoraux
    px(ctx, ox, oy, bx + 16, by + 4, 8, 12, PALETTE.arterialRed);

    // Cœur bio-mutant palpitant
    px(ctx, ox, oy, bx + 10, by + 8, 8, 10, PALETTE.vitalCarmine);
    px(ctx, ox, oy, bx + 11, by + 9, 6, 8, PALETTE.flashYellow);
    px(ctx, ox, oy, bx + 13, by + 11, 3, 4, coreGlow);

    // Bras gigantesques avec éperons osseux
    const a1 = Math.round(-legBob * 3);
    const a2 = Math.round(legBob * 3);
    // Bras gauche
    px(ctx, ox, oy, bx - 8, by + 2 + a1, 8, 18, PALETTE.goreCrimson);
    px(ctx, ox, oy, bx - 9, by + 18 + a1, 10, 8, PALETTE.driedBlood);
    px(ctx, ox, oy, bx - 11, by + 8 + a1, 4, 6, PALETTE.parchmentWhite); // éperon
    // Bras droit
    px(ctx, ox, oy, bx + 28, by + 2 + a2, 8, 18, PALETTE.goreCrimson);
    px(ctx, ox, oy, bx + 27, by + 18 + a2, 10, 8, PALETTE.driedBlood);
    px(ctx, ox, oy, bx + 35, by + 8 + a2, 4, 6, PALETTE.parchmentWhite);

    // Tête avec grandes cornes démoniaques
    const hy = by - 14;
    const hx = bx + 6;
    px(ctx, ox, oy, hx, hy, 16, 15, PALETTE.goreCrimson);
    px(ctx, ox, oy, hx + 2, hy + 2, 12, 4, PALETTE.driedBlood);
    // Yeux de braise
    px(ctx, ox, oy, hx + 3, hy + 5, 3, 3, PALETTE.flashYellow);
    px(ctx, ox, oy, hx + 10, hy + 5, 3, 3, PALETTE.flashYellow);
    // Cornes massives recourbées
    px(ctx, ox, oy, hx - 4, hy - 6, 5, 8, PALETTE.deepCharcoal);
    px(ctx, ox, oy, hx - 6, hy - 9, 4, 5, PALETTE.parchmentWhite); // pointe gauche
    px(ctx, ox, oy, hx + 15, hy - 6, 5, 8, PALETTE.deepCharcoal);
    px(ctx, ox, oy, hx + 18, hy - 9, 4, 5, PALETTE.parchmentWhite); // pointe droite
  } else if (frameY === 1) {
    // ──────── FRACAS AU SOL DU GOLIATH (4 frames) ────────
    px(ctx, ox, oy, 18, 42, 10, 16, PALETTE.goreCrimson);
    px(ctx, ox, oy, 36, 42, 10, 16, PALETTE.goreCrimson);

    const hy = by - 12;
    const hx = bx + 6;

    if (frameX === 0) {
      // Armement : bras levés au-dessus de la tête, cœur incrusté au max
      px(ctx, ox, oy, bx, by, 28, 26, PALETTE.goreCrimson);
      px(ctx, ox, oy, bx + 10, by + 6, 8, 10, PALETTE.pureFlare);
      px(ctx, ox, oy, hx, hy, 16, 14, PALETTE.goreCrimson);
      px(ctx, ox, oy, bx - 6, by - 12, 10, 16, PALETTE.goreCrimson); // bras levés
      px(ctx, ox, oy, bx + 24, by - 12, 10, 16, PALETTE.goreCrimson);
    } else if (frameX === 1) {
      // Abaissement foudroyant vers le sol
      px(ctx, ox, oy, bx, by + 4, 28, 24, PALETTE.goreCrimson);
      px(ctx, ox, oy, hx, hy + 4, 16, 14, PALETTE.goreCrimson);
      px(ctx, ox, oy, bx - 2, by + 14, 12, 20, PALETTE.driedBlood);
      px(ctx, ox, oy, bx + 18, by + 14, 12, 20, PALETTE.driedBlood);
    } else if (frameX === 2) {
      // Impact titanesque : séisme et onde de choc
      px(ctx, ox, oy, bx, by + 6, 28, 22, PALETTE.goreCrimson);
      px(ctx, ox, oy, 8, 52, 48, 6, PALETTE.vitalCarmine); // onde de choc
      px(ctx, ox, oy, 4, 54, 56, 4, PALETTE.flashYellow);
      px(ctx, ox, oy, 12, 48, 6, 6, PALETTE.arterialRed);
      px(ctx, ox, oy, 46, 48, 6, 6, PALETTE.arterialRed);
    } else {
      // Relèvement furieux
      px(ctx, ox, oy, bx, by + 2, 28, 24, PALETTE.goreCrimson);
      px(ctx, ox, oy, hx, hy + 2, 16, 14, PALETTE.goreCrimson);
      px(ctx, ox, oy, bx - 6, by + 6, 8, 16, PALETTE.goreCrimson);
      px(ctx, ox, oy, bx + 26, by + 6, 8, 16, PALETTE.goreCrimson);
    }
  } else {
    // ──────── MORT APOCALYPTIQUE DU GOLIATH (4 frames) ────────
    if (frameX === 0) {
      // Surcharge du cœur et déchirure
      drawShadow(ctx, ox, oy, 32, 60, 24, 6);
      px(ctx, ox, oy, 16, 20, 32, 26, PALETTE.driedBlood);
      px(ctx, ox, oy, 24, 24, 16, 14, PALETTE.pureFlare); // explosion interne
      px(ctx, ox, oy, 22, 22, 20, 18, PALETTE.flashYellow);
    } else if (frameX === 1) {
      // Effondrement titanesque à genoux
      drawShadow(ctx, ox, oy, 32, 60, 26, 6);
      px(ctx, ox, oy, 14, 30, 36, 20, PALETTE.goreCrimson);
      px(ctx, ox, oy, 18, 18, 20, 14, PALETTE.driedBlood);
      px(ctx, ox, oy, 12, 46, 40, 10, PALETTE.vitalCarmine);
    } else if (frameX === 2) {
      // Corps massif écrasé au sol
      drawShadow(ctx, ox, oy, 32, 60, 30, 6);
      px(ctx, ox, oy, 8, 42, 48, 14, PALETTE.goreCrimson);
      px(ctx, ox, oy, 14, 38, 20, 8, PALETTE.deepCharcoal); // cornes brisées
      px(ctx, ox, oy, 6, 50, 52, 6, PALETTE.vitalCarmine);
    } else {
      // Cratère final de sang et ossements du Boss
      px(ctx, ox, oy, 4, 48, 56, 10, PALETTE.driedBlood);
      px(ctx, ox, oy, 8, 46, 48, 10, PALETTE.goreCrimson);
      px(ctx, ox, oy, 14, 48, 36, 6, PALETTE.arterialRed);
      px(ctx, ox, oy, 12, 44, 8, 6, PALETTE.deepCharcoal); // fragment corne
      px(ctx, ox, oy, 42, 44, 8, 6, PALETTE.deepCharcoal);
      px(ctx, ox, oy, 26, 49, 12, 4, PALETTE.parchmentWhite); // cage thoracique géante
    }
  }
}

/**
 * Crée une spritesheet 4 colonnes × 3 lignes (64×64 pixels par frame = 256×192 total).
 * Ligne 0 : Marche (4 frames)
 * Ligne 1 : Attaque (4 frames)
 * Ligne 2 : Mort (4 frames)
 * @param {'normal'|'spitter'|'elite'|'boss'} type
 * @returns {THREE.CanvasTexture}
 */
export function createEnemySpritesheet(type) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  for (let frameY = 0; frameY < 3; frameY++) {
    for (let frameX = 0; frameX < 4; frameX++) {
      const ox = frameX * 64;
      const oy = frameY * 64;

      switch (type) {
        case 'normal':
          drawNormalZombie(ctx, ox, oy, frameX, frameY);
          break;
        case 'spitter':
          drawSpitterZombie(ctx, ox, oy, frameX, frameY);
          break;
        case 'elite':
          drawEliteZombie(ctx, ox, oy, frameX, frameY);
          break;
        case 'boss':
          drawBossZombie(ctx, ox, oy, frameX, frameY);
          break;
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

// ───────────────────────────── Projectile du Cracheur (32×32 Pixel Art) ─────────────────────────────

export function createAcidTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Contour toxique sombre
  ctx.fillStyle = PALETTE.toxicSlimeDark;
  ctx.fillRect(8, 8, 16, 16);
  ctx.fillRect(6, 10, 20, 12);
  ctx.fillRect(10, 6, 12, 20);

  // Masse d'acide vive
  ctx.fillStyle = PALETTE.spitterAcid;
  ctx.fillRect(8, 10, 16, 12);
  ctx.fillRect(10, 8, 12, 16);

  // Cœur lumineux vert radioactif
  ctx.fillStyle = PALETTE.radioactiveLime;
  ctx.fillRect(11, 11, 10, 10);
  ctx.fillRect(13, 9, 6, 14);

  // Noyau central incandescent
  ctx.fillStyle = PALETTE.toxicVapour;
  ctx.fillRect(13, 13, 6, 6);
  ctx.fillStyle = PALETTE.pureFlare;
  ctx.fillRect(14, 14, 3, 3);

  // Gouttelettes et vapeurs autour
  ctx.fillStyle = PALETTE.radioactiveLime;
  ctx.fillRect(4, 14, 3, 3);
  ctx.fillRect(25, 12, 3, 3);
  ctx.fillRect(14, 25, 3, 3);
  ctx.fillRect(13, 3, 3, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}
