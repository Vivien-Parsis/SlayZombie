import * as THREE from 'three';
import { PALETTE } from '../src/core/Palette.js';

/**
 * Tracé pixel art sécurisé et borné strictement dans la cellule 64×64 courante
 * (empêche tout débordement vers une frame voisine de la spritesheet).
 */
function px(ctx, ox, oy, x, y, w, h, col) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const iw = Math.round(w);
  const ih = Math.round(h);
  const x0 = Math.max(0, ix);
  const y0 = Math.max(0, iy);
  const x1 = Math.min(64, ix + iw);
  const y1 = Math.min(64, iy + ih);
  if (x1 <= x0 || y1 <= y0) return;
  ctx.fillStyle = col;
  ctx.fillRect(ox + x0, oy + y0, x1 - x0, y1 - y0);
}

/**
 * Boîte pixel art avec contour sombre 1 px (silhouette nette style Doom).
 */
function outlinedBox(ctx, ox, oy, x, y, w, h, fillCol, outlineCol = PALETTE.ashBlack) {
  px(ctx, ox, oy, x, y, w, h, outlineCol);
  if (w > 2 && h > 2) {
    px(ctx, ox, oy, x + 1, y + 1, w - 2, h - 2, fillCol);
  }
}

/**
 * Ombre portée au sol en pur pixel art étagé (zéro anticrénelage flou).
 */
function drawShadow(ctx, ox, oy, cx = 32, cy = 60, rx = 20, ry = 4) {
  for (let dy = -ry; dy <= ry; dy++) {
    const ny = dy / (ry + 0.5);
    const halfW = Math.round(rx * Math.sqrt(Math.max(0, 1 - ny * ny)));
    if (halfW <= 0) continue;
    const sx = Math.max(0, Math.round(cx - halfW));
    const ex = Math.min(64, Math.round(cx + halfW));
    const sy = Math.round(cy + dy);
    if (sy < 0 || sy >= 64 || ex <= sx) continue;
    ctx.fillStyle = Math.abs(dy) <= 1 ? 'rgba(7, 6, 5, 0.48)' : 'rgba(7, 6, 5, 0.28)';
    ctx.fillRect(ox + sx, oy + sy, ex - sx, 1);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 1. ZOMBIE NORMAL — Survivant infecté éventré (64×64 / frame)
// ═══════════════════════════════════════════════════════════════════════════

function drawNormalHead(ctx, ox, oy, hx, hy, mouthOpen = 0) {
  // Silhouette crânienne arrondie (18×14 px, alignée sur headRatio 25% -> y: 3..17)
  px(ctx, ox, oy, hx + 2, hy, 14, 14, PALETTE.ashBlack);
  px(ctx, ox, oy, hx, hy + 2, 18, 10, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 1, hy + 1, 16, 12, PALETTE.putridFleshDark);
  px(ctx, ox, oy, hx + 2, hy + 2, 14, 9, PALETTE.necroticOlive);
  px(ctx, ox, oy, hx + 3, hy + 2, 9, 4, PALETTE.sicklyMoss);
  px(ctx, ox, oy, hx + 4, hy + 2, 4, 2, PALETTE.bileHighlight); // reflet frontal

  // Mèches de cheveux sales asymétriques + plaque d'os crânien à nu à droite
  px(ctx, ox, oy, hx + 2, hy, 7, 2, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 1, hy + 1, 3, 3, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 11, hy + 1, 4, 3, PALETTE.bleachedStone); // os temporal à nu
  px(ctx, ox, oy, hx + 12, hy + 1, 2, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 10, hy + 2, 2, 2, PALETTE.goreCrimson);   // plaie crânienne

  // Orbites creuses & yeux injectés de sang asymétriques
  px(ctx, ox, oy, hx + 2, hy + 5, 5, 4, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + 11, hy + 5, 5, 4, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + 3, hy + 6, 3, 2, PALETTE.arterialRed);
  px(ctx, ox, oy, hx + 4, hy + 6, 2, 2, PALETTE.vitalCarmine);
  px(ctx, ox, oy, hx + 4, hy + 6, 1, 1, PALETTE.pureFlare);
  px(ctx, ox, oy, hx + 12, hy + 6, 3, 2, PALETTE.vitalCarmine);
  px(ctx, ox, oy, hx + 13, hy + 6, 1, 1, PALETTE.pureFlare);

  // Cavité nasale nécrosée
  px(ctx, ox, oy, hx + 8, hy + 7, 2, 2, PALETTE.voidBlack);

  // Mâchoire déboîtée, chicots et sang frais
  const jawH = 4 + mouthOpen;
  px(ctx, ox, oy, hx + 3, hy + 9, 12, jawH + 1, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 4, hy + 9, 10, jawH, PALETTE.driedBlood);
  px(ctx, ox, oy, hx + 5, hy + 10, 8, Math.max(2, jawH - 1), PALETTE.voidBlack);
  // Dents brisées haut/bas
  px(ctx, ox, oy, hx + 5, hy + 9, 2, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 8, hy + 9, 2, 1, PALETTE.bleachedStone);
  px(ctx, ox, oy, hx + 11, hy + 9, 2, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 6, hy + 8 + jawH, 2, 1, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 10, hy + 8 + jawH, 2, 1, PALETTE.parchmentWhite);
  // Filet de sang coulant du menton
  px(ctx, ox, oy, hx + 7, hy + 9 + jawH, 3, 2, PALETTE.arterialRed);
  px(ctx, ox, oy, hx + 8, hy + 11 + jawH, 1, 2, PALETTE.vitalCarmine);
}

function drawNormalTorso(ctx, ox, oy, bx, by) {
  // Veste civile en lambeaux (largeur 26 px, contour noir net)
  px(ctx, ox, oy, bx + 1, by, 24, 24, PALETTE.ashBlack);
  px(ctx, ox, oy, bx, by + 2, 26, 20, PALETTE.ashBlack);
  px(ctx, ox, oy, bx + 1, by + 1, 24, 21, PALETTE.darkMud);
  px(ctx, ox, oy, bx + 2, by + 2, 9, 19, PALETTE.barricadeWood);  // pan gauche de veste
  px(ctx, ox, oy, bx + 3, by + 2, 5, 9, PALETTE.dryEarth);        // éclairage épaule gauche
  px(ctx, ox, oy, bx + 16, by + 2, 8, 18, PALETTE.charcoal);      // pan droit déchiré sombre
  px(ctx, ox, oy, bx + 18, by + 3, 4, 8, PALETTE.darkSlate);

  // Lambeaux irréguliers au bas de la veste
  px(ctx, ox, oy, bx + 2, by + 22, 4, 3, PALETTE.barricadeWood);
  px(ctx, ox, oy, bx + 19, by + 22, 5, 2, PALETTE.charcoal);

  // Cage thoracique éventrée & viscères au centre (x: bx+7 .. bx+19)
  px(ctx, ox, oy, bx + 7, by + 4, 12, 16, PALETTE.voidBlack);
  px(ctx, ox, oy, bx + 8, by + 5, 10, 14, PALETTE.driedBlood);
  px(ctx, ox, oy, bx + 9, by + 6, 8, 12, PALETTE.goreCrimson);
  px(ctx, ox, oy, bx + 11, by + 12, 5, 5, PALETTE.arterialRed); // viscères luisantes
  // 4 paires de côtes courbées séparées par le sternum brisé
  for (let r = 0; r < 4; r++) {
    const ry = by + 6 + r * 3;
    px(ctx, ox, oy, bx + 8, ry, 4, 2, PALETTE.bleachedStone);
    px(ctx, ox, oy, bx + 9, ry, 3, 1, PALETTE.parchmentWhite);
    px(ctx, ox, oy, bx + 14, ry, 4, 2, PALETTE.bleachedStone);
    px(ctx, ox, oy, bx + 14, ry, 3, 1, PALETTE.parchmentWhite);
  }
  // Taches de sang sur les revers de veste
  px(ctx, ox, oy, bx + 5, by + 8, 2, 5, PALETTE.goreCrimson);
  px(ctx, ox, oy, bx + 19, by + 9, 2, 4, PALETTE.driedBlood);
}

function drawNormalZombie(ctx, ox, oy, frameX, frameY) {
  if (frameY === 0) {
    // ──────── MARCHE TITUBANTE (4 frames) ────────
    const phases = [
      { lLeg: -3, rLeg: 3, bob: 0, sway: -1 },
      { lLeg: 0, rLeg: 0, bob: 1, sway: 0 },
      { lLeg: 3, rLeg: -3, bob: 0, sway: 1 },
      { lLeg: 0, rLeg: 0, bob: 1, sway: 0 },
    ];
    const p = phases[frameX];
    drawShadow(ctx, ox, oy, 32 + p.sway, 60, 21, 4);

    const bx = 19 + p.sway;
    const by = 17 + p.bob;

    // Jambe gauche (pantalon déchiré laissant voir le tibia et la rotule)
    const ly = 40 + p.bob;
    const lh = 17 + p.lLeg;
    outlinedBox(ctx, ox, oy, bx + 1, ly, 9, lh, PALETTE.charcoal);
    px(ctx, ox, oy, bx + 3, ly + 2, 5, Math.max(2, lh - 5), PALETTE.darkSlate);
    // Déchirure au genou gauche : chair putréfiée + rotule
    px(ctx, ox, oy, bx + 2, ly + 6, 6, 5, PALETTE.putridFleshDark);
    px(ctx, ox, oy, bx + 3, ly + 7, 4, 3, PALETTE.necroticOlive);
    px(ctx, ox, oy, bx + 4, ly + 7, 2, 2, PALETTE.parchmentWhite);
    // Botte gauche boueuse
    outlinedBox(ctx, ox, oy, bx - 1, ly + lh - 2, 12, 5, PALETTE.deepCharcoal);
    px(ctx, ox, oy, bx, ly + lh + 1, 10, 1, PALETTE.darkMud);

    // Jambe droite
    const rh = 17 + p.rLeg;
    outlinedBox(ctx, ox, oy, bx + 16, ly, 9, rh, PALETTE.darkMud);
    px(ctx, ox, oy, bx + 18, ly + 2, 5, Math.max(2, rh - 5), PALETTE.charcoal);
    px(ctx, ox, oy, bx + 19, ly + 8, 3, 4, PALETTE.goreCrimson); // sang séché sur le pantalon
    outlinedBox(ctx, ox, oy, bx + 15, ly + rh - 2, 12, 5, PALETTE.deepCharcoal);
    px(ctx, ox, oy, bx + 16, ly + rh + 1, 10, 1, PALETTE.darkMud);

    // Torse éventré
    drawNormalTorso(ctx, ox, oy, bx, by);

    // Bras gauche (manche en lambeau + avant-bras putréfié + griffes sanglantes)
    const laY = by + 2 - p.lLeg;
    outlinedBox(ctx, ox, oy, bx - 8, laY, 9, 8, PALETTE.barricadeWood); // épaule manche
    outlinedBox(ctx, ox, oy, bx - 9, laY + 6, 8, 11, PALETTE.putridFleshDark);
    px(ctx, ox, oy, bx - 8, laY + 7, 5, 9, PALETTE.necroticOlive);
    px(ctx, ox, oy, bx - 7, laY + 8, 2, 6, PALETTE.sicklyMoss);
    // Main griffue gauche
    px(ctx, ox, oy, bx - 10, laY + 16, 8, 5, PALETTE.ashBlack);
    px(ctx, ox, oy, bx - 9, laY + 16, 6, 3, PALETTE.necroticOlive);
    px(ctx, ox, oy, bx - 10, laY + 19, 2, 3, PALETTE.vitalCarmine);
    px(ctx, ox, oy, bx - 7, laY + 19, 2, 3, PALETTE.arterialRed);
    px(ctx, ox, oy, bx - 4, laY + 18, 2, 3, PALETTE.arterialRed);

    // Bras droit (épaule écorchée + muscles à vif + griffes)
    const raY = by + 2 - p.rLeg;
    outlinedBox(ctx, ox, oy, bx + 25, raY, 8, 9, PALETTE.goreCrimson);
    outlinedBox(ctx, ox, oy, bx + 26, raY + 7, 8, 10, PALETTE.putridFleshDark);
    px(ctx, ox, oy, bx + 27, raY + 8, 5, 8, PALETTE.necroticOlive);
    px(ctx, ox, oy, bx + 28, raY + 9, 2, 5, PALETTE.sicklyMoss);
    // Main griffue droite
    px(ctx, ox, oy, bx + 26, raY + 16, 8, 5, PALETTE.ashBlack);
    px(ctx, ox, oy, bx + 27, raY + 16, 6, 3, PALETTE.necroticOlive);
    px(ctx, ox, oy, bx + 26, raY + 18, 2, 3, PALETTE.arterialRed);
    px(ctx, ox, oy, bx + 29, raY + 19, 2, 3, PALETTE.vitalCarmine);
    px(ctx, ox, oy, bx + 32, raY + 19, 2, 3, PALETTE.arterialRed);

    // Tête légèrement penchée
    drawNormalHead(ctx, ox, oy, bx + 4, by - 13, frameX % 2);
  } else if (frameY === 1) {
    // ──────── ATTAQUE FRONTALE VERS LE JOUEUR (4 frames, zéro débordement) ────────
    drawShadow(ctx, ox, oy, 32, 60, 23, 4);
    const lungeY = frameX === 1 || frameX === 2 ? 2 : 0;
    const bx = 19;
    const by = 17 + lungeY;

    // Jambes campées en fente avant
    outlinedBox(ctx, ox, oy, 17, 41, 10, 17, PALETTE.charcoal);
    px(ctx, ox, oy, 19, 46, 5, 4, PALETTE.necroticOlive);
    outlinedBox(ctx, ox, oy, 15, 56, 12, 5, PALETTE.deepCharcoal);

    outlinedBox(ctx, ox, oy, 37, 41, 10, 17, PALETTE.darkMud);
    outlinedBox(ctx, ox, oy, 37, 56, 12, 5, PALETTE.deepCharcoal);

    drawNormalTorso(ctx, ox, oy, bx, by);
    drawNormalHead(ctx, ox, oy, 23, by - 13, frameX <= 2 ? 2 : 1);

    if (frameX === 0) {
      // Frame 0 : Bras levés haut et écartés, griffes prêtes à lacérer
      outlinedBox(ctx, ox, oy, 7, 10, 11, 16, PALETTE.necroticOlive);
      px(ctx, ox, oy, 5, 6, 8, 6, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 6, 4, 2, 3, PALETTE.pureFlare);
      outlinedBox(ctx, ox, oy, 46, 10, 11, 16, PALETTE.necroticOlive);
      px(ctx, ox, oy, 51, 6, 8, 6, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 56, 4, 2, 3, PALETTE.pureFlare);
    } else if (frameX === 1) {
      // Frame 1 : Coup de griffes croisé violent vers la caméra + arcs sanglants
      outlinedBox(ctx, ox, oy, 10, 18, 14, 10, PALETTE.necroticOlive);
      outlinedBox(ctx, ox, oy, 40, 18, 14, 10, PALETTE.necroticOlive);
      // Grosses griffes au premier plan
      px(ctx, ox, oy, 18, 22, 10, 8, PALETTE.ashBlack);
      px(ctx, ox, oy, 19, 23, 8, 6, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 36, 22, 10, 8, PALETTE.ashBlack);
      px(ctx, ox, oy, 37, 23, 8, 6, PALETTE.vitalCarmine);
      // Arcs de lacération diagonaux lumineux devant le torse
      for (let i = 0; i < 6; i++) {
        px(ctx, ox, oy, 14 + i * 5, 16 + i * 4, 5, 2, PALETTE.vitalCarmine);
        px(ctx, ox, oy, 15 + i * 5, 16 + i * 4, 2, 1, PALETTE.pureFlare);
      }
    } else if (frameX === 2) {
      // Frame 2 : Double lacération en X & projections d'hémoglobine
      outlinedBox(ctx, ox, oy, 12, 24, 13, 11, PALETTE.sicklyMoss);
      outlinedBox(ctx, ox, oy, 39, 24, 13, 11, PALETTE.sicklyMoss);
      for (let i = 0; i < 6; i++) {
        px(ctx, ox, oy, 45 - i * 5, 16 + i * 4, 5, 2, PALETTE.arterialRed);
        px(ctx, ox, oy, 16 + i * 5, 20 + i * 3, 4, 2, PALETTE.vitalCarmine);
      }
      // Gouttes de sang projetées (strictement dans 4..60)
      px(ctx, ox, oy, 8, 20, 3, 3, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 53, 19, 3, 3, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 14, 38, 4, 3, PALETTE.arterialRed);
      px(ctx, ox, oy, 47, 37, 4, 3, PALETTE.arterialRed);
    } else {
      // Frame 3 : Retour en garde, griffes dégoulinantes
      outlinedBox(ctx, ox, oy, 10, 22, 9, 15, PALETTE.necroticOlive);
      px(ctx, ox, oy, 10, 36, 7, 5, PALETTE.goreCrimson);
      outlinedBox(ctx, ox, oy, 45, 22, 9, 15, PALETTE.necroticOlive);
      px(ctx, ox, oy, 47, 36, 7, 5, PALETTE.goreCrimson);
    }
  } else {
    // ──────── MORT SANGLANTE & EFFONDREMENT (4 frames) ────────
    if (frameX === 0) {
      // Impact fatal : tête rejetée en arrière, gerbe de sang thoracique
      drawShadow(ctx, ox, oy, 32, 60, 21, 4);
      outlinedBox(ctx, ox, oy, 18, 42, 10, 17, PALETTE.charcoal);
      outlinedBox(ctx, ox, oy, 36, 42, 10, 17, PALETTE.darkMud);
      drawNormalTorso(ctx, ox, oy, 19, 21);
      drawNormalHead(ctx, ox, oy, 22, 7, 3);
      // Bras projetés sur les côtés
      outlinedBox(ctx, ox, oy, 6, 18, 13, 8, PALETTE.necroticOlive);
      outlinedBox(ctx, ox, oy, 45, 16, 13, 8, PALETTE.necroticOlive);
      // Éclaboussure critique
      px(ctx, ox, oy, 25, 16, 14, 10, PALETTE.arterialRed);
      px(ctx, ox, oy, 28, 18, 8, 6, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 16, 11, 4, 4, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 43, 12, 4, 4, PALETTE.arterialRed);
    } else if (frameX === 1) {
      // Effondrement à genoux en avant
      drawShadow(ctx, ox, oy, 32, 60, 24, 4);
      outlinedBox(ctx, ox, oy, 15, 47, 34, 12, PALETTE.charcoal);
      outlinedBox(ctx, ox, oy, 16, 30, 30, 19, PALETTE.barricadeWood);
      px(ctx, ox, oy, 23, 34, 14, 11, PALETTE.goreCrimson);
      px(ctx, ox, oy, 25, 36, 10, 2, PALETTE.parchmentWhite);
      px(ctx, ox, oy, 25, 40, 10, 2, PALETTE.parchmentWhite);
      drawNormalHead(ctx, ox, oy, 21, 20, 2);
      px(ctx, ox, oy, 18, 56, 28, 4, PALETTE.goreCrimson);
    } else if (frameX === 2) {
      // Corps fauché étalé au sol
      drawShadow(ctx, ox, oy, 32, 59, 27, 4);
      px(ctx, ox, oy, 10, 53, 44, 7, PALETTE.driedBlood);
      px(ctx, ox, oy, 14, 54, 36, 5, PALETTE.goreCrimson);
      outlinedBox(ctx, ox, oy, 18, 44, 26, 12, PALETTE.barricadeWood);
      outlinedBox(ctx, ox, oy, 39, 46, 17, 10, PALETTE.charcoal); // jambes au sol
      outlinedBox(ctx, ox, oy, 8, 43, 13, 11, PALETTE.necroticOlive); // tête au sol
      px(ctx, ox, oy, 11, 47, 2, 2, PALETTE.arterialRed);
      px(ctx, ox, oy, 24, 47, 10, 5, PALETTE.goreCrimson);
      px(ctx, ox, oy, 25, 48, 8, 2, PALETTE.parchmentWhite);
    } else {
      // Cadavre inerte dans une large mare d'hémoglobine coagulée
      px(ctx, ox, oy, 5, 53, 54, 8, PALETTE.driedBlood);
      px(ctx, ox, oy, 9, 52, 46, 8, PALETTE.goreCrimson);
      px(ctx, ox, oy, 16, 54, 30, 4, PALETTE.arterialRed);
      // Restes du torse, côtes blanches, crâne et botte
      outlinedBox(ctx, ox, oy, 18, 47, 24, 8, PALETTE.darkMud);
      px(ctx, ox, oy, 24, 49, 3, 4, PALETTE.parchmentWhite);
      px(ctx, ox, oy, 29, 49, 3, 4, PALETTE.parchmentWhite);
      px(ctx, ox, oy, 34, 49, 3, 4, PALETTE.bleachedStone);
      outlinedBox(ctx, ox, oy, 9, 47, 11, 8, PALETTE.necroticOlive);
      px(ctx, ox, oy, 11, 48, 4, 3, PALETTE.bleachedStone);
      outlinedBox(ctx, ox, oy, 43, 49, 12, 7, PALETTE.deepCharcoal);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. ZOMBIE CRACHEUR (SPITTER) — Mutant bioluminescent acide (64×64 / frame)
// ═══════════════════════════════════════════════════════════════════════════

function drawAcidSac(ctx, ox, oy, x, y, w, h, pulse = false) {
  px(ctx, ox, oy, x, y, w, h, PALETTE.ashBlack);
  px(ctx, ox, oy, x + 1, y + 1, w - 2, h - 2, PALETTE.toxicSlimeDark);
  if (w > 4 && h > 4) {
    px(ctx, ox, oy, x + 2, y + 2, w - 4, h - 4, PALETTE.spitterAcid);
  }
  if (w > 6 && h > 6) {
    px(ctx, ox, oy, x + 2, y + 2, w - 5, h - 5, pulse ? PALETTE.toxicVapour : PALETTE.radioactiveLime);
    px(ctx, ox, oy, x + 3, y + 3, 2, 2, pulse ? PALETTE.pureFlare : PALETTE.toxicVapour);
  }
}

function drawSpitterHead(ctx, ox, oy, hx, hy, pulse, spitting = 0) {
  // Crâne mutant bulbeux asymétrique (20×14 px, aligné sur headRatio 25% -> y: 3..17)
  px(ctx, ox, oy, hx + 2, hy, 16, 14, PALETTE.ashBlack);
  px(ctx, ox, oy, hx, hy + 2, 20, 11, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 1, hy + 1, 18, 11, PALETTE.necroticPurpleDark);
  px(ctx, ox, oy, hx + 2, hy + 2, 16, 8, PALETTE.spitterViolet);
  px(ctx, ox, oy, hx + 3, hy + 2, 10, 4, PALETTE.bruisedViolet);
  px(ctx, ox, oy, hx + 5, hy + 1, 4, 2, PALETTE.mutagenPink); // nodule crânien mutant

  // 3 yeux bioluminescents (2 orbites latérales + 1 œil frontal muté)
  px(ctx, ox, oy, hx + 2, hy + 5, 5, 4, PALETTE.toxicSlimeDark);
  px(ctx, ox, oy, hx + 13, hy + 5, 5, 4, PALETTE.toxicSlimeDark);
  px(ctx, ox, oy, hx + 3, hy + 6, 3, 2, PALETTE.radioactiveLime);
  px(ctx, ox, oy, hx + 14, hy + 6, 3, 2, PALETTE.radioactiveLime);
  px(ctx, ox, oy, hx + 4, hy + 6, 1, 1, PALETTE.pureFlare);
  px(ctx, ox, oy, hx + 15, hy + 6, 1, 1, PALETTE.pureFlare);
  // 3ème œil central
  px(ctx, ox, oy, hx + 8, hy + 3, 4, 3, PALETTE.toxicSlimeDark);
  px(ctx, ox, oy, hx + 9, hy + 4, 2, 1, pulse ? PALETTE.pureFlare : PALETTE.toxicVapour);

  // Mandibules fendues et jabot d'acide sous la gorge
  if (spitting > 0) {
    // Gueule béante projetant de l'acide droit vers la caméra
    px(ctx, ox, oy, hx + 3, hy + 8, 14, 8, PALETTE.ashBlack);
    px(ctx, ox, oy, hx + 4, hy + 9, 12, 6, PALETTE.toxicSlimeDark);
    px(ctx, ox, oy, hx + 6, hy + 10, 8, 4, PALETTE.radioactiveLime);
    px(ctx, ox, oy, hx + 8, hy + 11, 4, 2, PALETTE.toxicVapour);
    // Crochets mandibulaires écartés
    px(ctx, ox, oy, hx + 2, hy + 9, 2, 4, PALETTE.parchmentWhite);
    px(ctx, ox, oy, hx + 16, hy + 9, 2, 4, PALETTE.parchmentWhite);
  } else {
    // Jabot gonflé sous les mandibules
    drawAcidSac(ctx, ox, oy, hx + 4, hy + 9, 12, 7, pulse);
    px(ctx, ox, oy, hx + 3, hy + 9, 2, 3, PALETTE.parchmentWhite);  // croc gauche
    px(ctx, ox, oy, hx + 15, hy + 9, 2, 3, PALETTE.parchmentWhite); // croc droit
  }
}

function drawSpitterZombie(ctx, ox, oy, frameX, frameY) {
  const pulse = frameX % 2 === 1;

  if (frameY === 0) {
    // ──────── MARCHE RAMPANTE ARACHNÉENNE (4 frames) ────────
    const legShift = [
      { l: -3, r: 3, bob: 0 },
      { l: 0, r: 0, bob: 2 },
      { l: 3, r: -3, bob: 0 },
      { l: 0, r: 0, bob: 1 },
    ][frameX];

    drawShadow(ctx, ox, oy, 32, 60, 22, 4);
    const by = 18 + legShift.bob;

    // Pattes mutantes arquées digitigrades (x: 14..25 et x: 39..50)
    const lH = 16 + legShift.l;
    const rH = 16 + legShift.r;
    outlinedBox(ctx, ox, oy, 15, 42 + legShift.bob, 9, lH, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, 17, 44 + legShift.bob, 5, Math.max(2, lH - 4), PALETTE.spitterViolet);
    px(ctx, ox, oy, 18, 45 + legShift.bob, 2, 5, PALETTE.bruisedViolet);
    // Serres noires à 3 griffes
    px(ctx, ox, oy, 12, 41 + legShift.bob + lH, 12, 4, PALETTE.voidBlack);
    px(ctx, ox, oy, 12, 43 + legShift.bob + lH, 2, 2, PALETTE.bleachedStone);
    px(ctx, ox, oy, 16, 43 + legShift.bob + lH, 2, 2, PALETTE.bleachedStone);

    outlinedBox(ctx, ox, oy, 40, 42 + legShift.bob, 9, rH, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, 42, 44 + legShift.bob, 5, Math.max(2, rH - 4), PALETTE.spitterViolet);
    px(ctx, ox, oy, 44, 45 + legShift.bob, 2, 5, PALETTE.bruisedViolet);
    px(ctx, ox, oy, 40, 41 + legShift.bob + rH, 12, 4, PALETTE.voidBlack);
    px(ctx, ox, oy, 46, 43 + legShift.bob + rH, 2, 2, PALETTE.bleachedStone);
    px(ctx, ox, oy, 50, 43 + legShift.bob + rH, 2, 2, PALETTE.bleachedStone);

    // Épines dorsales chitineuses dépassant derrière la bosse
    px(ctx, ox, oy, 15, by - 2, 4, 6, PALETTE.ashBlack);
    px(ctx, ox, oy, 16, by - 1, 2, 3, PALETTE.bleachedStone);
    px(ctx, ox, oy, 45, by - 2, 4, 6, PALETTE.ashBlack);
    px(ctx, ox, oy, 46, by - 1, 2, 3, PALETTE.bleachedStone);

    // Torse bossu mutant (x: 18..46, y: by..by+25)
    px(ctx, ox, oy, 18, by, 28, 25, PALETTE.ashBlack);
    px(ctx, ox, oy, 19, by + 1, 26, 23, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, 21, by + 2, 22, 19, PALETTE.spitterViolet);
    px(ctx, ox, oy, 23, by + 3, 18, 6, PALETTE.bruisedViolet);

    // Grosses poches d'acide bioluminescentes sur les flancs et l'abdomen
    drawAcidSac(ctx, ox, oy, 14, by + 5, 9, 13, pulse);
    drawAcidSac(ctx, ox, oy, 41, by + 5, 9, 13, !pulse);
    drawAcidSac(ctx, ox, oy, 25, by + 8, 14, 14, pulse);
    // Veines violettes tendues sur la poche centrale
    px(ctx, ox, oy, 27, by + 10, 2, 5, PALETTE.spitterViolet);
    px(ctx, ox, oy, 35, by + 12, 2, 5, PALETTE.spitterViolet);

    // Bras grêles allongés avec griffes suintantes d'acide
    const armSwing = legShift.l;
    outlinedBox(ctx, ox, oy, 7, by + 7 - armSwing, 8, 14, PALETTE.spitterViolet);
    px(ctx, ox, oy, 9, by + 8 - armSwing, 3, 10, PALETTE.bruisedViolet);
    px(ctx, ox, oy, 6, by + 20 - armSwing, 8, 5, PALETTE.toxicSlimeDark);
    px(ctx, ox, oy, 7, by + 21 - armSwing, 5, 3, PALETTE.radioactiveLime);
    // Goutte d'acide tombant de la griffe gauche
    px(ctx, ox, oy, 8, by + 26 + (frameX * 2), 2, 3, PALETTE.toxicVapour);

    outlinedBox(ctx, ox, oy, 49, by + 7 + armSwing, 8, 14, PALETTE.spitterViolet);
    px(ctx, ox, oy, 52, by + 8 + armSwing, 3, 10, PALETTE.bruisedViolet);
    px(ctx, ox, oy, 50, by + 20 + armSwing, 8, 5, PALETTE.toxicSlimeDark);
    px(ctx, ox, oy, 52, by + 21 + armSwing, 5, 3, PALETTE.radioactiveLime);
    px(ctx, ox, oy, 54, by + 25 + ((frameX + 2) % 4) * 2, 2, 3, PALETTE.radioactiveLime);

    drawSpitterHead(ctx, ox, oy, 22, by - 14, pulse, 0);
  } else if (frameY === 1) {
    // ──────── CRACHAT ACIDE FRONTAL VERS LA CAMÉRA (4 frames, zéro débordement) ────────
    drawShadow(ctx, ox, oy, 32, 60, 23, 4);
    const by = frameX === 0 ? 20 : 18;

    // Pattes ancrées au sol
    outlinedBox(ctx, ox, oy, 14, 43, 10, 16, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, 12, 57, 12, 4, PALETTE.voidBlack);
    outlinedBox(ctx, ox, oy, 40, 43, 10, 16, PALETTE.necroticPurpleDark);
    px(ctx, ox, oy, 40, 57, 12, 4, PALETTE.voidBlack);

    // Torse mutant
    outlinedBox(ctx, ox, oy, 18, by, 28, 25, PALETTE.spitterViolet);
    px(ctx, ox, oy, 20, by + 2, 24, 20, PALETTE.necroticPurpleDark);

    if (frameX === 0) {
      // Frame 0 : Gonflement maximal incandescent des 3 poches avant tir !
      drawAcidSac(ctx, ox, oy, 11, by + 2, 12, 17, true);
      drawAcidSac(ctx, ox, oy, 41, by + 2, 12, 17, true);
      drawAcidSac(ctx, ox, oy, 22, by + 4, 20, 18, true);
      outlinedBox(ctx, ox, oy, 5, by + 10, 7, 12, PALETTE.spitterViolet);
      outlinedBox(ctx, ox, oy, 52, by + 10, 7, 12, PALETTE.spitterViolet);
      drawSpitterHead(ctx, ox, oy, 22, by - 14, true, 0);
    } else if (frameX === 1) {
      // Frame 1 : Contraction violente & éruption acide centrale droit vers le joueur
      drawAcidSac(ctx, ox, oy, 15, by + 6, 8, 12, false);
      drawAcidSac(ctx, ox, oy, 41, by + 6, 8, 12, false);
      drawAcidSac(ctx, ox, oy, 26, by + 9, 12, 12, true);
      outlinedBox(ctx, ox, oy, 8, by + 4, 9, 13, PALETTE.spitterViolet);
      outlinedBox(ctx, ox, oy, 47, by + 4, 9, 13, PALETTE.spitterViolet);
      drawSpitterHead(ctx, ox, oy, 22, by - 14, true, 1);
      // Jet acide frontal jaillissant de la gueule (centré x: 25..39)
      drawAcidSac(ctx, ox, oy, 25, 13, 14, 14, true);
      px(ctx, ox, oy, 29, 16, 6, 6, PALETTE.pureFlare);
    } else if (frameX === 2) {
      // Frame 2 : Glob expulsé + couronne d'éclaboussures corrosives autour de la tête
      drawAcidSac(ctx, ox, oy, 16, by + 7, 7, 10, false);
      drawAcidSac(ctx, ox, oy, 41, by + 7, 7, 10, false);
      drawAcidSac(ctx, ox, oy, 27, by + 10, 10, 10, false);
      outlinedBox(ctx, ox, oy, 9, by + 6, 8, 13, PALETTE.spitterViolet);
      outlinedBox(ctx, ox, oy, 47, by + 6, 8, 13, PALETTE.spitterViolet);
      drawSpitterHead(ctx, ox, oy, 22, by - 13, false, 1);
      // Couronne de gouttelettes acides en projection frontale
      px(ctx, ox, oy, 15, 10, 4, 4, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 45, 10, 4, 4, PALETTE.toxicVapour);
      px(ctx, ox, oy, 13, 21, 5, 4, PALETTE.toxicVapour);
      px(ctx, ox, oy, 46, 21, 5, 4, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 29, 16, 6, 6, PALETTE.radioactiveLime);
    } else {
      // Frame 3 : Recul post-crachat, filaments de bave verte suspendus aux crocs
      drawAcidSac(ctx, ox, oy, 15, by + 6, 8, 12, false);
      drawAcidSac(ctx, ox, oy, 41, by + 6, 8, 12, false);
      drawAcidSac(ctx, ox, oy, 26, by + 9, 12, 12, false);
      outlinedBox(ctx, ox, oy, 9, by + 8, 8, 13, PALETTE.spitterViolet);
      outlinedBox(ctx, ox, oy, 47, by + 8, 8, 13, PALETTE.spitterViolet);
      drawSpitterHead(ctx, ox, oy, 22, by - 12, false, 0);
      px(ctx, ox, oy, 28, 19, 2, 7, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 34, 19, 2, 9, PALETTE.toxicVapour);
    }
  } else {
    // ──────── RUPTURE CHIMIQUE & DISSOLUTION ACIDE (4 frames) ────────
    if (frameX === 0) {
      drawShadow(ctx, ox, oy, 32, 60, 23, 4);
      outlinedBox(ctx, ox, oy, 16, 22, 32, 26, PALETTE.necroticPurpleDark);
      drawSpitterHead(ctx, ox, oy, 22, 8, true, 1);
      // Explosion interne des poches d'acide
      drawAcidSac(ctx, ox, oy, 12, 20, 40, 20, true);
      px(ctx, ox, oy, 8, 14, 5, 5, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 50, 15, 6, 5, PALETTE.toxicVapour);
      px(ctx, ox, oy, 14, 42, 6, 5, PALETTE.mutagenPink);
      px(ctx, ox, oy, 44, 43, 6, 5, PALETTE.radioactiveLime);
    } else if (frameX === 1) {
      drawShadow(ctx, ox, oy, 32, 60, 26, 4);
      outlinedBox(ctx, ox, oy, 12, 34, 40, 20, PALETTE.spitterViolet);
      drawAcidSac(ctx, ox, oy, 16, 36, 32, 16, true);
      px(ctx, ox, oy, 10, 50, 44, 8, PALETTE.spitterAcid);
      px(ctx, ox, oy, 20, 28, 6, 5, PALETTE.bruisedViolet);
      px(ctx, ox, oy, 38, 29, 5, 5, PALETTE.toxicVapour);
    } else if (frameX === 2) {
      // Liquéfaction bouillonnante au sol
      px(ctx, ox, oy, 7, 50, 50, 9, PALETTE.toxicSlimeDark);
      px(ctx, ox, oy, 10, 48, 44, 9, PALETTE.spitterAcid);
      px(ctx, ox, oy, 15, 49, 34, 6, PALETTE.radioactiveLime);
      outlinedBox(ctx, ox, oy, 18, 43, 18, 8, PALETTE.necroticPurpleDark);
      // Bulles de gaz corrosif
      px(ctx, ox, oy, 16, 42, 4, 4, PALETTE.toxicVapour);
      px(ctx, ox, oy, 39, 44, 5, 4, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 41, 45, 2, 2, PALETTE.pureFlare);
    } else {
      // Grande flaque corrosive fumante avec crâne et côtes à moitié dissous
      px(ctx, ox, oy, 5, 52, 54, 8, PALETTE.ashBlack);
      px(ctx, ox, oy, 6, 53, 52, 6, PALETTE.toxicSlimeDark);
      px(ctx, ox, oy, 10, 52, 44, 6, PALETTE.spitterAcid);
      px(ctx, ox, oy, 16, 53, 32, 4, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 26, 54, 12, 2, PALETTE.toxicVapour);
      // Crâne rongé émergeant de l'acide
      outlinedBox(ctx, ox, oy, 19, 47, 10, 7, PALETTE.bleachedStone);
      px(ctx, ox, oy, 21, 48, 6, 3, PALETTE.parchmentWhite);
      px(ctx, ox, oy, 21, 50, 2, 2, PALETTE.voidBlack);
      px(ctx, ox, oy, 25, 50, 2, 2, PALETTE.voidBlack);
      // Bulles d'acide éclateuses
      px(ctx, ox, oy, 36, 48, 4, 4, PALETTE.radioactiveLime);
      px(ctx, ox, oy, 37, 49, 2, 2, PALETTE.pureFlare);
      px(ctx, ox, oy, 45, 50, 3, 3, PALETTE.toxicVapour);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. ZOMBIE ÉLITE — Juggernaut tactique blindé à pointes (64×64 / frame)
// ═══════════════════════════════════════════════════════════════════════════

function drawEliteHelmet(ctx, ox, oy, hx, hy, visorFlare = false) {
  // Casque balistique lourd (22×14 px, aligné sur headRatio 22% -> y: 2..16)
  px(ctx, ox, oy, hx + 2, hy, 18, 15, PALETTE.ashBlack);
  px(ctx, ox, oy, hx, hy + 2, 22, 12, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 2, hy + 1, 18, 12, PALETTE.tacticalNavy);
  px(ctx, ox, oy, hx + 3, hy + 2, 16, 6, PALETTE.kevlarSlate);
  px(ctx, ox, oy, hx + 5, hy + 1, 10, 2, PALETTE.tacticalBlue);
  px(ctx, ox, oy, hx + 7, hy + 1, 5, 1, PALETTE.chromeHighlight); // reflet de calotte

  // Rails tactiques latéraux & cartouches filtrantes de masque à gaz
  outlinedBox(ctx, ox, oy, hx - 1, hy + 9, 6, 6, PALETTE.ironOre);
  px(ctx, ox, oy, hx, hy + 10, 3, 3, PALETTE.coldSteel);
  outlinedBox(ctx, ox, oy, hx + 17, hy + 9, 6, 6, PALETTE.ironOre);
  px(ctx, ox, oy, hx + 19, hy + 10, 3, 3, PALETTE.coldSteel);

  // Masque respirateur d'acier inférieur à grille verticale
  px(ctx, ox, oy, hx + 5, hy + 9, 12, 6, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 6, hy + 10, 10, 4, PALETTE.gunmetalDeep);
  px(ctx, ox, oy, hx + 7, hy + 10, 1, 4, PALETTE.coldSteel);
  px(ctx, ox, oy, hx + 10, hy + 10, 2, 4, PALETTE.coldSteel);
  px(ctx, ox, oy, hx + 14, hy + 10, 1, 4, PALETTE.coldSteel);

  // Visière blindée ambre incandescente (fendue à droite par un éclat)
  px(ctx, ox, oy, hx + 2, hy + 5, 18, 5, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + 3, hy + 6, 16, 3, PALETTE.muzzleAmber);
  px(ctx, ox, oy, hx + 4, hy + 6, 14, 2, PALETTE.brassYellow);
  px(ctx, ox, oy, hx + 5, hy + 6, 10, 2, PALETTE.flashYellow);
  if (visorFlare) {
    px(ctx, ox, oy, hx + 6, hy + 6, 10, 2, PALETTE.pureFlare);
  } else {
    px(ctx, ox, oy, hx + 6, hy + 6, 5, 1, PALETTE.pureFlare);
  }
  // Brèche sanglante sur le coin droit de la visière
  px(ctx, ox, oy, hx + 15, hy + 5, 2, 4, PALETTE.vitalCarmine);
}

function drawElitePauldronsAndTorso(ctx, ox, oy, bx, by) {
  // Plastron balistique kevlar/céramique (largeur 30 px : x = bx..bx+30)
  px(ctx, ox, oy, bx, by, 30, 26, PALETTE.ashBlack);
  px(ctx, ox, oy, bx + 1, by + 1, 28, 24, PALETTE.tacticalNavy);
  px(ctx, ox, oy, bx + 3, by + 2, 24, 20, PALETTE.kevlarSlate);
  // Plaque pectorale céramique biseautée
  outlinedBox(ctx, ox, oy, bx + 5, by + 3, 20, 10, PALETTE.tacticalBlue);
  px(ctx, ox, oy, bx + 7, by + 4, 16, 2, PALETTE.cyanBeacon);
  // Griffure profonde ensanglantée en diagonale sur le plastron
  for (let i = 0; i < 5; i++) {
    px(ctx, ox, oy, bx + 8 + i * 3, by + 5 + i * 2, 3, 2, PALETTE.goreCrimson);
    px(ctx, ox, oy, bx + 9 + i * 3, by + 5 + i * 2, 1, 1, PALETTE.vitalCarmine);
  }
  // Pochettes de chargeurs MOLLE & ceinturon lourd à boucle acier
  for (let m = 0; m < 3; m++) {
    outlinedBox(ctx, ox, oy, bx + 5 + m * 7, by + 13, 6, 6, PALETTE.deepCharcoal);
    px(ctx, ox, oy, bx + 6 + m * 7, by + 14, 4, 1, PALETTE.brassYellow);
  }
  outlinedBox(ctx, ox, oy, bx + 2, by + 20, 26, 5, PALETTE.gunmetalDeep);
  px(ctx, ox, oy, bx + 12, by + 21, 6, 3, PALETTE.coldSteel);
  px(ctx, ox, oy, bx + 13, by + 21, 4, 1, PALETTE.chromeHighlight);

  // Épaulières géantes rivetées à doubles pointes d'acier (x: bx-11..bx+2 et bx+28..bx+41)
  // Épaulière gauche
  outlinedBox(ctx, ox, oy, bx - 11, by - 1, 13, 11, PALETTE.gunmetalDeep);
  px(ctx, ox, oy, bx - 9, by + 1, 9, 7, PALETTE.ironOre);
  px(ctx, ox, oy, bx - 8, by + 1, 7, 2, PALETTE.coldSteel);
  px(ctx, ox, oy, bx - 9, by + 6, 2, 2, PALETTE.chromeHighlight); // rivet
  // Pointes gauches
  px(ctx, ox, oy, bx - 10, by - 6, 4, 6, PALETTE.ashBlack);
  px(ctx, ox, oy, bx - 9, by - 5, 2, 5, PALETTE.chromeHighlight);
  px(ctx, ox, oy, bx - 9, by - 6, 1, 2, PALETTE.pureFlare);
  px(ctx, ox, oy, bx - 4, by - 7, 4, 7, PALETTE.ashBlack);
  px(ctx, ox, oy, bx - 3, by - 6, 2, 6, PALETTE.chromeHighlight);

  // Épaulière droite
  outlinedBox(ctx, ox, oy, bx + 28, by - 1, 13, 11, PALETTE.gunmetalDeep);
  px(ctx, ox, oy, bx + 30, by + 1, 9, 7, PALETTE.ironOre);
  px(ctx, ox, oy, bx + 31, by + 1, 7, 2, PALETTE.coldSteel);
  px(ctx, ox, oy, bx + 37, by + 6, 2, 2, PALETTE.chromeHighlight); // rivet
  // Pointes droites
  px(ctx, ox, oy, bx + 30, by - 7, 4, 7, PALETTE.ashBlack);
  px(ctx, ox, oy, bx + 31, by - 6, 2, 6, PALETTE.chromeHighlight);
  px(ctx, ox, oy, bx + 36, by - 6, 4, 6, PALETTE.ashBlack);
  px(ctx, ox, oy, bx + 37, by - 5, 2, 5, PALETTE.chromeHighlight);
  px(ctx, ox, oy, bx + 38, by - 6, 1, 2, PALETTE.pureFlare);
}

function drawEliteZombie(ctx, ox, oy, frameX, frameY) {
  if (frameY === 0) {
    // ──────── MARCHE BLINDÉE LOURDE (4 frames) ────────
    const step = [
      { l: -3, r: 3, bob: 0 },
      { l: 0, r: 0, bob: 1 },
      { l: 3, r: -3, bob: 0 },
      { l: 0, r: 0, bob: 1 },
    ][frameX];

    drawShadow(ctx, ox, oy, 32, 60, 25, 5);
    const bx = 17;
    const by = 16 + step.bob;

    // Cuissards kevlar, genouillères d'acier et bottes ferrées
    const lh = 16 + step.l;
    const rh = 16 + step.r;
    const ly = 41 + step.bob;

    outlinedBox(ctx, ox, oy, 17, ly, 11, lh, PALETTE.tacticalNavy);
    px(ctx, ox, oy, 19, ly + 1, 7, Math.max(2, lh - 3), PALETTE.kevlarSlate);
    outlinedBox(ctx, ox, oy, 17, ly + 5, 11, 6, PALETTE.ironOre); // genouillère acier gauche
    px(ctx, ox, oy, 19, ly + 6, 7, 2, PALETTE.coldSteel);
    outlinedBox(ctx, ox, oy, 15, ly + lh - 2, 14, 5, PALETTE.gunmetalDeep);
    px(ctx, ox, oy, 17, ly + lh - 1, 10, 2, PALETTE.coldSteel);

    outlinedBox(ctx, ox, oy, 36, ly, 11, rh, PALETTE.tacticalNavy);
    px(ctx, ox, oy, 38, ly + 1, 7, Math.max(2, rh - 3), PALETTE.kevlarSlate);
    outlinedBox(ctx, ox, oy, 36, ly + 5, 11, 6, PALETTE.ironOre); // genouillère acier droite
    px(ctx, ox, oy, 38, ly + 6, 7, 2, PALETTE.coldSteel);
    outlinedBox(ctx, ox, oy, 35, ly + rh - 2, 14, 5, PALETTE.gunmetalDeep);
    px(ctx, ox, oy, 37, ly + rh - 1, 10, 2, PALETTE.coldSteel);

    drawElitePauldronsAndTorso(ctx, ox, oy, bx, by);

    // Bras blindés & gantelets cloutés tachés de sang
    const laY = by + 9 - step.l;
    outlinedBox(ctx, ox, oy, 7, laY, 9, 10, PALETTE.kevlarSlate);
    outlinedBox(ctx, ox, oy, 6, laY + 8, 10, 8, PALETTE.ironOre);
    px(ctx, ox, oy, 8, laY + 9, 6, 3, PALETTE.coldSteel);
    px(ctx, ox, oy, 5, laY + 12, 2, 3, PALETTE.chromeHighlight); // pointes de gantelet
    px(ctx, ox, oy, 7, laY + 14, 6, 2, PALETTE.arterialRed);

    const raY = by + 9 - step.r;
    outlinedBox(ctx, ox, oy, 48, raY, 9, 10, PALETTE.kevlarSlate);
    outlinedBox(ctx, ox, oy, 48, raY + 8, 10, 8, PALETTE.ironOre);
    px(ctx, ox, oy, 50, raY + 9, 6, 3, PALETTE.coldSteel);
    px(ctx, ox, oy, 57, raY + 12, 2, 3, PALETTE.chromeHighlight);
    px(ctx, ox, oy, 51, raY + 14, 6, 2, PALETTE.arterialRed);

    drawEliteHelmet(ctx, ox, oy, 21, by - 14, false);
  } else if (frameY === 1) {
    // ──────── FRAPPE DE BÉLIER BLINDÉE VERS LA CAMÉRA (4 frames, zéro débordement) ────────
    drawShadow(ctx, ox, oy, 32, 60, 26, 5);
    const by = frameX === 1 || frameX === 2 ? 18 : 16;
    const bx = 17;

    // Jambes campées
    outlinedBox(ctx, ox, oy, 16, 42, 11, 16, PALETTE.tacticalNavy);
    outlinedBox(ctx, ox, oy, 14, 56, 14, 5, PALETTE.gunmetalDeep);
    outlinedBox(ctx, ox, oy, 37, 42, 11, 16, PALETTE.tacticalNavy);
    outlinedBox(ctx, ox, oy, 36, 56, 14, 5, PALETTE.gunmetalDeep);

    drawElitePauldronsAndTorso(ctx, ox, oy, bx, by);
    drawEliteHelmet(ctx, ox, oy, 21, by - 14, frameX <= 2);

    if (frameX === 0) {
      // Frame 0 : Gantelet droit armé très haut, visière survoltée
      outlinedBox(ctx, ox, oy, 7, by + 9, 9, 14, PALETTE.ironOre);
      outlinedBox(ctx, ox, oy, 48, by - 8, 12, 16, PALETTE.ironOre);
      px(ctx, ox, oy, 50, by - 6, 8, 6, PALETTE.chromeHighlight);
      px(ctx, ox, oy, 52, by - 9, 4, 3, PALETTE.flashYellow);
    } else if (frameX === 1) {
      // Frame 1 : Direct massif du poing clouté droit projeté au centre vers le joueur !
      outlinedBox(ctx, ox, oy, 6, by + 10, 9, 13, PALETTE.ironOre);
      outlinedBox(ctx, ox, oy, 22, 18, 20, 16, PALETTE.gunmetalDeep);
      px(ctx, ox, oy, 24, 20, 16, 12, PALETTE.coldSteel);
      px(ctx, ox, oy, 26, 21, 12, 4, PALETTE.chromeHighlight);
      // 4 pointes de phalanges géantes face caméra
      for (let k = 0; k < 4; k++) {
        px(ctx, ox, oy, 24 + k * 4, 25, 3, 4, PALETTE.pureFlare);
      }
      // Étincelles cinétiques dorées autour du poing
      px(ctx, ox, oy, 18, 16, 4, 3, PALETTE.flashYellow);
      px(ctx, ox, oy, 43, 17, 4, 3, PALETTE.flashYellow);
    } else if (frameX === 2) {
      // Frame 2 : Onde d'impact métallique & gerbe d'étincelles frontales
      outlinedBox(ctx, ox, oy, 7, by + 8, 9, 14, PALETTE.ironOre);
      outlinedBox(ctx, ox, oy, 24, 24, 18, 15, PALETTE.ironOre);
      px(ctx, ox, oy, 26, 26, 14, 10, PALETTE.coldSteel);
      // Éclats lumineux radiaux (strictement dans 8..56)
      px(ctx, ox, oy, 14, 20, 6, 3, PALETTE.flashYellow);
      px(ctx, ox, oy, 45, 20, 6, 3, PALETTE.flashYellow);
      px(ctx, ox, oy, 16, 36, 5, 3, PALETTE.muzzleAmber);
      px(ctx, ox, oy, 44, 36, 5, 3, PALETTE.muzzleAmber);
      px(ctx, ox, oy, 29, 21, 6, 4, PALETTE.pureFlare);
    } else {
      // Frame 3 : Retour en garde lourde
      outlinedBox(ctx, ox, oy, 7, by + 9, 9, 14, PALETTE.ironOre);
      outlinedBox(ctx, ox, oy, 46, by + 6, 11, 15, PALETTE.ironOre);
      px(ctx, ox, oy, 48, by + 8, 7, 5, PALETTE.coldSteel);
    }
  } else {
    // ──────── RUPTURE DU BLINDAGE & CHUTE LOURDE (4 frames) ────────
    if (frameX === 0) {
      drawShadow(ctx, ox, oy, 32, 60, 24, 5);
      outlinedBox(ctx, ox, oy, 16, 42, 11, 16, PALETTE.tacticalNavy);
      outlinedBox(ctx, ox, oy, 37, 42, 11, 16, PALETTE.tacticalNavy);
      drawElitePauldronsAndTorso(ctx, ox, oy, 17, 19);
      drawEliteHelmet(ctx, ox, oy, 20, 5, true);
      // Court-circuit et explosion du plastron
      px(ctx, ox, oy, 24, 22, 16, 12, PALETTE.flashYellow);
      px(ctx, ox, oy, 27, 25, 10, 6, PALETTE.pureFlare);
      px(ctx, ox, oy, 14, 16, 5, 4, PALETTE.cyanBeacon);
      px(ctx, ox, oy, 46, 18, 5, 4, PALETTE.vitalCarmine);
    } else if (frameX === 1) {
      drawShadow(ctx, ox, oy, 32, 60, 27, 5);
      outlinedBox(ctx, ox, oy, 13, 46, 38, 13, PALETTE.tacticalNavy);
      drawElitePauldronsAndTorso(ctx, ox, oy, 17, 27);
      drawEliteHelmet(ctx, ox, oy, 21, 15, false);
      px(ctx, ox, oy, 26, 33, 12, 8, PALETTE.goreCrimson);
      px(ctx, ox, oy, 30, 35, 5, 4, PALETTE.flashYellow);
    } else if (frameX === 2) {
      drawShadow(ctx, ox, oy, 32, 59, 29, 5);
      px(ctx, ox, oy, 10, 53, 44, 7, PALETTE.driedBlood);
      outlinedBox(ctx, ox, oy, 8, 42, 48, 14, PALETTE.tacticalNavy);
      px(ctx, ox, oy, 12, 44, 38, 10, PALETTE.kevlarSlate);
      outlinedBox(ctx, ox, oy, 9, 39, 16, 12, PALETTE.gunmetalDeep); // casque au sol
      px(ctx, ox, oy, 12, 44, 8, 2, PALETTE.muzzleAmber);
      outlinedBox(ctx, ox, oy, 26, 40, 14, 9, PALETTE.ironOre); // épaulière arrachée
    } else {
      // Carcasse blindée disloquée dans une flaque sombre
      px(ctx, ox, oy, 5, 52, 54, 8, PALETTE.ashBlack);
      px(ctx, ox, oy, 8, 53, 48, 6, PALETTE.driedBlood);
      px(ctx, ox, oy, 14, 54, 34, 4, PALETTE.goreCrimson);
      outlinedBox(ctx, ox, oy, 15, 45, 28, 10, PALETTE.kevlarSlate);
      px(ctx, ox, oy, 19, 47, 18, 4, PALETTE.tacticalBlue);
      // Casque fendu à gauche & épaulière à pointes à droite
      outlinedBox(ctx, ox, oy, 7, 46, 13, 9, PALETTE.tacticalNavy);
      px(ctx, ox, oy, 9, 50, 6, 2, PALETTE.muzzleAmber);
      outlinedBox(ctx, ox, oy, 41, 46, 15, 9, PALETTE.ironOre);
      px(ctx, ox, oy, 44, 43, 3, 4, PALETTE.chromeHighlight);
      px(ctx, ox, oy, 50, 44, 3, 3, PALETTE.chromeHighlight);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. BOSS GOLIATH — Colosse démoniaque écorché à cœur ardent (64×64 / frame)
// ═══════════════════════════════════════════════════════════════════════════

function drawBossHeadAndHorns(ctx, ox, oy, hx, hy, roaring = false) {
  // Grandes cornes de bélier démoniaques recourbées vers le haut (envergure x: hx-9 .. hx+27)
  // Corne gauche
  px(ctx, ox, oy, hx - 6, hy + 2, 7, 6, PALETTE.ashBlack);
  px(ctx, ox, oy, hx - 9, hy - 2, 6, 7, PALETTE.ashBlack);
  px(ctx, ox, oy, hx - 8, hy - 5, 5, 5, PALETTE.ashBlack);
  px(ctx, ox, oy, hx - 5, hy + 3, 5, 4, PALETTE.charcoal);
  px(ctx, ox, oy, hx - 8, hy - 1, 4, 5, PALETTE.lightConcrete);
  px(ctx, ox, oy, hx - 7, hy - 4, 3, 4, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx - 7, hy - 5, 2, 2, PALETTE.pureFlare);

  // Corne droite
  px(ctx, ox, oy, hx + 17, hy + 2, 7, 6, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 21, hy - 2, 6, 7, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 21, hy - 5, 5, 5, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 18, hy + 3, 5, 4, PALETTE.charcoal);
  px(ctx, ox, oy, hx + 22, hy - 1, 4, 5, PALETTE.lightConcrete);
  px(ctx, ox, oy, hx + 22, hy - 4, 3, 4, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 23, hy - 5, 2, 2, PALETTE.pureFlare);

  // Crâne brutal blindé d'os et de muscles écorchés (18×14 px)
  px(ctx, ox, oy, hx + 1, hy, 16, 14, PALETTE.ashBlack);
  px(ctx, ox, oy, hx, hy + 2, 18, 11, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 1, hy + 1, 16, 11, PALETTE.driedBlood);
  px(ctx, ox, oy, hx + 2, hy + 2, 14, 8, PALETTE.goreCrimson);
  // Crête osseuse centrale sur le front
  px(ctx, ox, oy, hx + 7, hy + 1, 4, 4, PALETTE.bleachedStone);
  px(ctx, ox, oy, hx + 8, hy + 1, 2, 3, PALETTE.parchmentWhite);

  // Yeux de braise ardents sous d'épaisses arcades
  px(ctx, ox, oy, hx + 2, hy + 4, 5, 4, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + 11, hy + 4, 5, 4, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + 3, hy + 5, 3, 2, PALETTE.flashYellow);
  px(ctx, ox, oy, hx + 4, hy + 5, 2, 1, PALETTE.pureFlare);
  px(ctx, ox, oy, hx + 12, hy + 5, 3, 2, PALETTE.flashYellow);
  px(ctx, ox, oy, hx + 12, hy + 5, 2, 1, PALETTE.pureFlare);

  // Gueule rugissante garnie de crocs et de feu interne
  const jawExtra = roaring ? 3 : 0;
  px(ctx, ox, oy, hx + 2, hy + 8, 14, 5 + jawExtra, PALETTE.voidBlack);
  if (roaring) {
    px(ctx, ox, oy, hx + 5, hy + 10, 8, 3, PALETTE.muzzleAmber);
    px(ctx, ox, oy, hx + 7, hy + 11, 4, 2, PALETTE.flashYellow);
  }
  // Crocs supérieurs et inférieurs
  px(ctx, ox, oy, hx + 3, hy + 8, 2, 3, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 7, hy + 8, 2, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 13, hy + 8, 2, 3, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 4, hy + 11 + jawExtra, 2, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 12, hy + 11 + jawExtra, 2, 2, PALETTE.parchmentWhite);
}

function drawBossTorso(ctx, ox, oy, bx, by, heartSurge = false) {
  // Torse titanesque en V (largeur 34 px : x = bx..bx+34, hauteur 27 px)
  px(ctx, ox, oy, bx + 2, by, 30, 27, PALETTE.ashBlack);
  px(ctx, ox, oy, bx, by + 2, 34, 18, PALETTE.ashBlack);
  px(ctx, ox, oy, bx + 1, by + 2, 32, 16, PALETTE.driedBlood);
  px(ctx, ox, oy, bx + 3, by + 1, 28, 24, PALETTE.driedBlood);

  // Faisceaux musculaires écorchés (trapèzes, pectoraux, obliques)
  px(ctx, ox, oy, bx + 2, by + 3, 11, 11, PALETTE.goreCrimson);
  px(ctx, ox, oy, bx + 4, by + 4, 7, 5, PALETTE.arterialRed);
  px(ctx, ox, oy, bx + 5, by + 4, 4, 2, PALETTE.vitalCarmine);

  px(ctx, ox, oy, bx + 21, by + 3, 11, 11, PALETTE.goreCrimson);
  px(ctx, ox, oy, bx + 23, by + 4, 7, 5, PALETTE.arterialRed);
  px(ctx, ox, oy, bx + 25, by + 4, 4, 2, PALETTE.vitalCarmine);

  // Pointes osseuses perçant les trapèzes
  px(ctx, ox, oy, bx + 2, by - 3, 4, 5, PALETTE.ashBlack);
  px(ctx, ox, oy, bx + 3, by - 2, 2, 4, PALETTE.parchmentWhite);
  px(ctx, ox, oy, bx + 28, by - 3, 4, 5, PALETTE.ashBlack);
  px(ctx, ox, oy, bx + 29, by - 2, 2, 4, PALETTE.parchmentWhite);

  // Cage osseuse thoracique protégeant le cœur bio-nucléaire central
  px(ctx, ox, oy, bx + 10, by + 6, 14, 15, PALETTE.voidBlack);
  // Cœur mutant incandescent
  px(ctx, ox, oy, bx + 11, by + 7, 12, 13, PALETTE.vitalCarmine);
  px(ctx, ox, oy, bx + 12, by + 8, 10, 11, PALETTE.muzzleAmber);
  px(ctx, ox, oy, bx + 13, by + 9, 8, 9, PALETTE.brassYellow);
  px(ctx, ox, oy, bx + 14, by + 10, 6, 7, PALETTE.flashYellow);
  px(ctx, ox, oy, bx + 15, by + 11, 4, 5, heartSurge ? PALETTE.pureFlare : PALETTE.flashYellow);
  px(ctx, ox, oy, bx + 16, by + 12, 2, 3, PALETTE.pureFlare);

  // Griffes de côtes d'os refermées autour du cœur
  for (let r = 0; r < 3; r++) {
    const ry = by + 8 + r * 4;
    px(ctx, ox, oy, bx + 9, ry, 4, 2, PALETTE.parchmentWhite);
    px(ctx, ox, oy, bx + 21, ry, 4, 2, PALETTE.parchmentWhite);
  }

  // Ceinture pelvienne d'os et de tendons
  px(ctx, ox, oy, bx + 6, by + 22, 22, 4, PALETTE.goreCrimson);
  px(ctx, ox, oy, bx + 13, by + 22, 8, 3, PALETTE.bleachedStone);
}

function drawBossZombie(ctx, ox, oy, frameX, frameY) {
  const surge = frameX % 2 === 0;

  if (frameY === 0) {
    // ──────── MARCHE SISMIQUE DU COLOSSE (4 frames) ────────
    const step = [
      { l: -3, r: 3, bob: 0 },
      { l: 0, r: 0, bob: 2 },
      { l: 3, r: -3, bob: 0 },
      { l: 0, r: 0, bob: 1 },
    ][frameX];

    drawShadow(ctx, ox, oy, 32, 60, 27, 5);
    const bx = 15; // Torse 34 px -> x: 15..49
    const by = 16 + step.bob;

    // Jambes piliers hypertrophiées avec rotules osseuses et sabots lourds
    const lh = 16 + step.l;
    const rh = 16 + step.r;
    const ly = 41 + step.bob;

    outlinedBox(ctx, ox, oy, 16, ly, 12, lh, PALETTE.driedBlood);
    px(ctx, ox, oy, 18, ly + 1, 8, Math.max(2, lh - 3), PALETTE.goreCrimson);
    px(ctx, ox, oy, 19, ly + 2, 4, 5, PALETTE.arterialRed);
    px(ctx, ox, oy, 19, ly + 6, 6, 4, PALETTE.parchmentWhite); // rotule d'os
    outlinedBox(ctx, ox, oy, 14, ly + lh - 2, 15, 5, PALETTE.deepCharcoal);

    outlinedBox(ctx, ox, oy, 36, ly, 12, rh, PALETTE.driedBlood);
    px(ctx, ox, oy, 38, ly + 1, 8, Math.max(2, rh - 3), PALETTE.goreCrimson);
    px(ctx, ox, oy, 41, ly + 2, 4, 5, PALETTE.arterialRed);
    px(ctx, ox, oy, 39, ly + 6, 6, 4, PALETTE.parchmentWhite);
    outlinedBox(ctx, ox, oy, 35, ly + rh - 2, 15, 5, PALETTE.deepCharcoal);

    drawBossTorso(ctx, ox, oy, bx, by, surge);

    // Bras titanesques (x: 4..16 et x: 48..60) avec lames osseuses d'avant-bras
    const laY = by + 2 - step.l;
    outlinedBox(ctx, ox, oy, 5, laY, 11, 13, PALETTE.driedBlood);
    px(ctx, ox, oy, 7, laY + 2, 7, 9, PALETTE.goreCrimson);
    px(ctx, ox, oy, 8, laY + 3, 4, 5, PALETTE.arterialRed);
    // Lame osseuse externe gauche
    px(ctx, ox, oy, 2, laY + 6, 4, 9, PALETTE.ashBlack);
    px(ctx, ox, oy, 3, laY + 7, 2, 7, PALETTE.parchmentWhite);
    // Poing monstrueux gauche
    outlinedBox(ctx, ox, oy, 4, laY + 12, 12, 10, PALETTE.driedBlood);
    px(ctx, ox, oy, 6, laY + 14, 8, 6, PALETTE.goreCrimson);
    px(ctx, ox, oy, 5, laY + 20, 3, 3, PALETTE.parchmentWhite); // griffes d'os
    px(ctx, ox, oy, 10, laY + 20, 3, 3, PALETTE.parchmentWhite);

    const raY = by + 2 - step.r;
    outlinedBox(ctx, ox, oy, 48, raY, 11, 13, PALETTE.driedBlood);
    px(ctx, ox, oy, 50, raY + 2, 7, 9, PALETTE.goreCrimson);
    px(ctx, ox, oy, 52, raY + 3, 4, 5, PALETTE.arterialRed);
    // Lame osseuse externe droite
    px(ctx, ox, oy, 58, raY + 6, 4, 9, PALETTE.ashBlack);
    px(ctx, ox, oy, 59, raY + 7, 2, 7, PALETTE.parchmentWhite);
    // Poing monstrueux droit
    outlinedBox(ctx, ox, oy, 48, raY + 12, 12, 10, PALETTE.driedBlood);
    px(ctx, ox, oy, 50, raY + 14, 8, 6, PALETTE.goreCrimson);
    px(ctx, ox, oy, 51, raY + 20, 3, 3, PALETTE.parchmentWhite);
    px(ctx, ox, oy, 56, raY + 20, 3, 3, PALETTE.parchmentWhite);

    drawBossHeadAndHorns(ctx, ox, oy, 23, by - 11, false);
  } else if (frameY === 1) {
    // ──────── FRACAS SISMIQUE À DEUX POINGS (4 frames, complet avec cornes et cœur) ────────
    drawShadow(ctx, ox, oy, 32, 60, 28, 5);
    const bx = 15;

    if (frameX === 0) {
      // Frame 0 : Hurlement, deux bras colossaux levés au-dessus des cornes, cœur en surcharge !
      const by = 16;
      outlinedBox(ctx, ox, oy, 16, 42, 12, 17, PALETTE.driedBlood);
      outlinedBox(ctx, ox, oy, 36, 42, 12, 17, PALETTE.driedBlood);
      drawBossTorso(ctx, ox, oy, bx, by, true);
      // Bras dressés vers le ciel (x: 3..16 et 48..61, y: 2..22)
      outlinedBox(ctx, ox, oy, 4, 2, 12, 20, PALETTE.goreCrimson);
      px(ctx, ox, oy, 2, 4, 3, 8, PALETTE.parchmentWhite);
      outlinedBox(ctx, ox, oy, 48, 2, 12, 20, PALETTE.goreCrimson);
      px(ctx, ox, oy, 59, 4, 3, 8, PALETTE.parchmentWhite);
      drawBossHeadAndHorns(ctx, ox, oy, 23, by - 11, true);
    } else if (frameX === 1) {
      // Frame 1 : Abattement foudroyant des poings vers l'avant-bas
      const by = 19;
      outlinedBox(ctx, ox, oy, 15, 43, 12, 16, PALETTE.driedBlood);
      outlinedBox(ctx, ox, oy, 37, 43, 12, 16, PALETTE.driedBlood);
      drawBossTorso(ctx, ox, oy, bx, by, true);
      drawBossHeadAndHorns(ctx, ox, oy, 23, by - 10, true);
      // Poings géants plongeant avec traînées ardentes
      px(ctx, ox, oy, 9, 10, 8, 16, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 47, 10, 8, 16, PALETTE.vitalCarmine);
      outlinedBox(ctx, ox, oy, 6, 24, 15, 16, PALETTE.driedBlood);
      px(ctx, ox, oy, 8, 26, 11, 12, PALETTE.arterialRed);
      outlinedBox(ctx, ox, oy, 43, 24, 15, 16, PALETTE.driedBlood);
      px(ctx, ox, oy, 45, 26, 11, 12, PALETTE.arterialRed);
    } else if (frameX === 2) {
      // Frame 2 : IMPACT CATACLYSMIQUE AU SOL — Onde de choc de lave & sang !
      const by = 22;
      outlinedBox(ctx, ox, oy, 15, 44, 12, 14, PALETTE.driedBlood);
      outlinedBox(ctx, ox, oy, 37, 44, 12, 14, PALETTE.driedBlood);
      drawBossTorso(ctx, ox, oy, bx, by, true);
      drawBossHeadAndHorns(ctx, ox, oy, 23, by - 10, true);
      // Poings écrasés au sol
      outlinedBox(ctx, ox, oy, 6, 40, 16, 16, PALETTE.goreCrimson);
      outlinedBox(ctx, ox, oy, 42, 40, 16, 16, PALETTE.goreCrimson);
      // Onde sismique incandescente sur toute la largeur (x: 3..61)
      px(ctx, ox, oy, 3, 55, 58, 6, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 6, 56, 52, 4, PALETTE.muzzleAmber);
      px(ctx, ox, oy, 10, 57, 44, 3, PALETTE.flashYellow);
      px(ctx, ox, oy, 18, 58, 28, 2, PALETTE.pureFlare);
      // Geysers d'éclats rocheux et de feu
      px(ctx, ox, oy, 8, 49, 4, 6, PALETTE.flashYellow);
      px(ctx, ox, oy, 26, 50, 5, 6, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 34, 49, 5, 7, PALETTE.flashYellow);
      px(ctx, ox, oy, 52, 49, 4, 6, PALETTE.flashYellow);
    } else {
      // Frame 3 : Relèvement furieux du colosse
      const by = 18;
      outlinedBox(ctx, ox, oy, 16, 42, 12, 17, PALETTE.driedBlood);
      outlinedBox(ctx, ox, oy, 36, 42, 12, 17, PALETTE.driedBlood);
      drawBossTorso(ctx, ox, oy, bx, by, false);
      outlinedBox(ctx, ox, oy, 5, 22, 12, 20, PALETTE.goreCrimson);
      outlinedBox(ctx, ox, oy, 47, 22, 12, 20, PALETTE.goreCrimson);
      drawBossHeadAndHorns(ctx, ox, oy, 23, by - 11, false);
    }
  } else {
    // ──────── MORT APOCALYPTIQUE DU GOLIATH (4 frames) ────────
    if (frameX === 0) {
      // Supernova du cœur bio-nucléaire !
      drawShadow(ctx, ox, oy, 32, 60, 27, 5);
      outlinedBox(ctx, ox, oy, 16, 42, 12, 17, PALETTE.driedBlood);
      outlinedBox(ctx, ox, oy, 36, 42, 12, 17, PALETTE.driedBlood);
      drawBossTorso(ctx, ox, oy, 15, 18, true);
      drawBossHeadAndHorns(ctx, ox, oy, 23, 6, true);
      // Déflagration aveuglante au centre du thorax
      px(ctx, ox, oy, 18, 20, 28, 20, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 21, 22, 22, 16, PALETTE.flashYellow);
      px(ctx, ox, oy, 25, 25, 14, 10, PALETTE.pureFlare);
      px(ctx, ox, oy, 10, 14, 6, 6, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 48, 15, 6, 6, PALETTE.flashYellow);
    } else if (frameX === 1) {
      // Le colosse s'écroule à genoux, cage thoracique ouverte en deux
      drawShadow(ctx, ox, oy, 32, 60, 29, 5);
      outlinedBox(ctx, ox, oy, 12, 45, 40, 14, PALETTE.driedBlood);
      drawBossTorso(ctx, ox, oy, 15, 26, false);
      drawBossHeadAndHorns(ctx, ox, oy, 23, 15, true);
      px(ctx, ox, oy, 23, 32, 18, 14, PALETTE.goreCrimson);
      px(ctx, ox, oy, 27, 35, 10, 8, PALETTE.muzzleAmber);
      px(ctx, ox, oy, 14, 55, 36, 5, PALETTE.vitalCarmine);
    } else if (frameX === 2) {
      // Montagne de chair et de cornes s'écrasant au sol
      px(ctx, ox, oy, 6, 51, 52, 9, PALETTE.driedBlood);
      px(ctx, ox, oy, 10, 52, 44, 7, PALETTE.goreCrimson);
      outlinedBox(ctx, ox, oy, 8, 39, 48, 15, PALETTE.driedBlood);
      px(ctx, ox, oy, 12, 41, 40, 11, PALETTE.goreCrimson);
      // Cornes géantes et côtes émergeant de la masse
      px(ctx, ox, oy, 10, 34, 6, 7, PALETTE.parchmentWhite);
      px(ctx, ox, oy, 26, 36, 4, 6, PALETTE.parchmentWhite);
      px(ctx, ox, oy, 33, 36, 4, 6, PALETTE.parchmentWhite);
      px(ctx, ox, oy, 28, 44, 8, 5, PALETTE.muzzleAmber);
    } else {
      // Cratère final de sang, cage thoracique géante brisée et cornes abattues
      px(ctx, ox, oy, 3, 51, 58, 10, PALETTE.ashBlack);
      px(ctx, ox, oy, 5, 52, 54, 8, PALETTE.driedBlood);
      px(ctx, ox, oy, 9, 52, 46, 7, PALETTE.goreCrimson);
      px(ctx, ox, oy, 16, 54, 32, 4, PALETTE.arterialRed);
      // Dépouille thoracique & cœur éteint fumant
      outlinedBox(ctx, ox, oy, 16, 44, 30, 10, PALETTE.driedBlood);
      px(ctx, ox, oy, 28, 47, 6, 4, PALETTE.muzzleAmber);
      // Côtes géantes blanches dressées
      for (let r = 0; r < 4; r++) {
        px(ctx, ox, oy, 20 + r * 6, 42, 3, 7, PALETTE.bleachedStone);
        px(ctx, ox, oy, 20 + r * 6, 42, 2, 4, PALETTE.parchmentWhite);
      }
      // Cornes brisées aux deux extrémités
      outlinedBox(ctx, ox, oy, 7, 45, 9, 7, PALETTE.charcoal);
      px(ctx, ox, oy, 6, 43, 5, 4, PALETTE.parchmentWhite);
      outlinedBox(ctx, ox, oy, 47, 46, 9, 7, PALETTE.charcoal);
      px(ctx, ox, oy, 52, 44, 5, 4, PALETTE.parchmentWhite);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. RAMPANT (CRAWLER) — Infecté mutilé rampant au sol (64×64 / frame, SZ-48)
// ═══════════════════════════════════════════════════════════════════════════

function drawCrawlerHead(ctx, ox, oy, hx, hy, mouthOpen = 0) {
  // Crâne relevé vers l'avant (aligné dans les 42% supérieurs -> y: 6..27 pour les headshots)
  px(ctx, ox, oy, hx + 2, hy, 16, 16, PALETTE.ashBlack);
  px(ctx, ox, oy, hx, hy + 2, 20, 12, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 1, hy + 1, 18, 14, PALETTE.putridFleshDark);
  px(ctx, ox, oy, hx + 2, hy + 2, 16, 10, PALETTE.necroticOlive);
  px(ctx, ox, oy, hx + 4, hy + 2, 10, 4, PALETTE.sicklyMoss);
  px(ctx, ox, oy, hx + 5, hy + 2, 4, 2, PALETTE.bileHighlight);

  // Calotte crânienne fracturée à gauche
  px(ctx, ox, oy, hx + 2, hy + 1, 5, 3, PALETTE.bleachedStone);
  px(ctx, ox, oy, hx + 3, hy + 1, 3, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 6, hy + 2, 2, 2, PALETTE.goreCrimson);

  // Grands yeux prédateurs ambre/sang au ras du sol
  px(ctx, ox, oy, hx + 2, hy + 6, 6, 4, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + 12, hy + 6, 6, 4, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + 3, hy + 7, 4, 2, PALETTE.vitalCarmine);
  px(ctx, ox, oy, hx + 4, hy + 7, 2, 1, PALETTE.flashYellow);
  px(ctx, ox, oy, hx + 13, hy + 7, 4, 2, PALETTE.vitalCarmine);
  px(ctx, ox, oy, hx + 14, hy + 7, 2, 1, PALETTE.flashYellow);

  // Mâchoire carnassière béante
  const jawH = 4 + mouthOpen;
  px(ctx, ox, oy, hx + 3, hy + 11, 14, jawH + 2, PALETTE.ashBlack);
  px(ctx, ox, oy, hx + 4, hy + 11, 12, jawH + 1, PALETTE.driedBlood);
  px(ctx, ox, oy, hx + 5, hy + 12, 10, Math.max(2, jawH - 1), PALETTE.voidBlack);
  for (const tx of [5, 8, 11, 14]) {
    px(ctx, ox, oy, hx + tx, hy + 11, 1, 2, PALETTE.parchmentWhite);
  }
  px(ctx, ox, oy, hx + 6, hy + 10 + jawH, 2, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 12, hy + 10 + jawH, 2, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 8, hy + 12 + jawH, 4, 2, PALETTE.arterialRed);
}

function drawCrawlerTorsoAndTrail(ctx, ox, oy, bx, by, tailShift = 0) {
  // Traînée sanglante, colonne vertébrale sectionnée et viscères à l'arrière
  const tx = bx + 10 + tailShift;
  px(ctx, ox, oy, tx - 6, by + 22, 24, 9, PALETTE.driedBlood);
  px(ctx, ox, oy, tx - 3, by + 23, 18, 6, PALETTE.goreCrimson);
  px(ctx, ox, oy, tx + 1, by + 24, 10, 4, PALETTE.arterialRed);
  // Vertèbres apparentes qui dépassent du torse déchiqueté
  for (let v = 0; v < 4; v++) {
    const vx = tx + 3 + v * 3;
    const vy = by + 20 + v * 2;
    outlinedBox(ctx, ox, oy, vx, vy, 5, 4, PALETTE.bleachedStone);
    px(ctx, ox, oy, vx + 1, vy + 1, 2, 1, PALETTE.parchmentWhite);
  }

  // Épaules voûtées et buste en haillons au ras du sol
  outlinedBox(ctx, ox, oy, bx, by, 30, 22, PALETTE.darkMud);
  px(ctx, ox, oy, bx + 2, by + 2, 12, 16, PALETTE.barricadeWood);
  px(ctx, ox, oy, bx + 3, by + 3, 7, 7, PALETTE.dryEarth);
  px(ctx, ox, oy, bx + 16, by + 2, 12, 16, PALETTE.charcoal);
  px(ctx, ox, oy, bx + 18, by + 3, 7, 7, PALETTE.darkSlate);

  // Côtes brisées sous la poitrine
  px(ctx, ox, oy, bx + 9, by + 10, 12, 10, PALETTE.driedBlood);
  px(ctx, ox, oy, bx + 10, by + 11, 4, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, bx + 16, by + 11, 4, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, bx + 10, by + 15, 4, 2, PALETTE.bleachedStone);
  px(ctx, ox, oy, bx + 16, by + 15, 4, 2, PALETTE.bleachedStone);
}

function drawCrawlerArm(ctx, ox, oy, ax, ay, reachY, isLeft) {
  // Bras musclé griffant le sol vers l'avant
  const armH = Math.max(10, reachY - ay);
  outlinedBox(ctx, ox, oy, ax, ay, 9, armH, PALETTE.putridFleshDark);
  px(ctx, ox, oy, ax + 2, ay + 2, 5, Math.max(3, armH - 4), PALETTE.necroticOlive);
  px(ctx, ox, oy, ax + (isLeft ? 2 : 4), ay + 2, 3, 5, PALETTE.sicklyMoss);
  // Main griffue étalée au sol + griffes ensanglantées
  const hy = ay + armH - 2;
  outlinedBox(ctx, ox, oy, ax - 1, hy, 11, 6, PALETTE.necroticOlive);
  for (const cx of [0, 3, 6, 9]) {
    px(ctx, ox, oy, ax - 1 + cx, hy + 4, 2, 3, PALETTE.parchmentWhite);
    px(ctx, ox, oy, ax - 1 + cx, hy + 6, 2, 1, PALETTE.arterialRed);
  }
}

function drawCrawlerZombie(ctx, ox, oy, frameX, frameY) {
  if (frameY === 0) {
    // ──────── RAMPEMENT TRACTÉ ALTERNÉ (4 frames) ────────
    const phases = [
      { lReach: 57, rReach: 48, sway: -2, tail: 3, bob: 0 },
      { lReach: 52, rReach: 52, sway: 0, tail: 0, bob: 1 },
      { lReach: 48, rReach: 57, sway: 2, tail: -3, bob: 0 },
      { lReach: 53, rReach: 51, sway: 0, tail: 1, bob: 1 },
    ];
    const p = phases[frameX];
    drawShadow(ctx, ox, oy, 32 + p.sway, 59, 25, 4);

    const bx = 17 + p.sway;
    const by = 24 + p.bob;
    drawCrawlerTorsoAndTrail(ctx, ox, oy, bx, by, p.tail);
    drawCrawlerArm(ctx, ox, oy, bx - 5, by + 6, p.lReach, true);
    drawCrawlerArm(ctx, ox, oy, bx + 26, by + 6, p.rReach, false);
    drawCrawlerHead(ctx, ox, oy, 22 + p.sway, 8 + p.bob, frameX % 2);
  } else if (frameY === 1) {
    // ──────── ATTAQUE GRIFFUE BONDISSANTE (4 frames) ────────
    drawShadow(ctx, ox, oy, 32, 59, 25, 4);
    const lunge = [0, -3, -4, -1][frameX];
    const bx = 17;
    const by = 23 + lunge;
    drawCrawlerTorsoAndTrail(ctx, ox, oy, bx, by, 0);

    // Bras droit en appui au sol
    drawCrawlerArm(ctx, ox, oy, bx + 26, by + 7, 56, false);

    // Bras gauche projeté vers le haut/avant avec traînée de griffes sanglantes
    const slashY = [34, 16, 22, 38][frameX];
    outlinedBox(ctx, ox, oy, bx - 7, slashY, 11, 20, PALETTE.putridFleshDark);
    px(ctx, ox, oy, bx - 5, slashY + 2, 7, 15, PALETTE.sicklyMoss);
    for (const cx of [-7, -3, 1]) {
      px(ctx, ox, oy, bx + cx, slashY - 4, 2, 5, PALETTE.parchmentWhite);
      px(ctx, ox, oy, bx + cx, slashY - 5, 2, 2, PALETTE.vitalCarmine);
    }
    if (frameX === 1 || frameX === 2) {
      // Arc de lacération rouge vif
      px(ctx, ox, oy, 7, 14, 3, 16, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 10, 12, 2, 12, PALETTE.flashYellow);
    }
    drawCrawlerHead(ctx, ox, oy, 22, 6 + lunge, frameX === 1 || frameX === 2 ? 4 : 1);
  } else {
    // ──────── MORT ÉCRASÉE AU SOL (4 frames) ────────
    drawShadow(ctx, ox, oy, 32, 59, 26, 4);
    if (frameX === 0) {
      drawCrawlerTorsoAndTrail(ctx, ox, oy, 17, 28, 2);
      drawCrawlerArm(ctx, ox, oy, 9, 34, 56, true);
      drawCrawlerArm(ctx, ox, oy, 45, 34, 56, false);
      drawCrawlerHead(ctx, ox, oy, 22, 14, 3);
      px(ctx, ox, oy, 24, 10, 14, 6, PALETTE.vitalCarmine);
    } else if (frameX === 1) {
      px(ctx, ox, oy, 10, 50, 44, 9, PALETTE.driedBlood);
      outlinedBox(ctx, ox, oy, 14, 36, 34, 16, PALETTE.darkMud);
      outlinedBox(ctx, ox, oy, 5, 44, 12, 9, PALETTE.necroticOlive);
      outlinedBox(ctx, ox, oy, 46, 45, 12, 9, PALETTE.necroticOlive);
      outlinedBox(ctx, ox, oy, 22, 32, 18, 12, PALETTE.putridFleshDark);
      px(ctx, ox, oy, 26, 30, 10, 5, PALETTE.arterialRed);
    } else {
      // Cadavre aplati dans une flaque écarlate (frames 2 & 3)
      px(ctx, ox, oy, 7, 51, 50, 9, PALETTE.driedBlood);
      px(ctx, ox, oy, 12, 53, 40, 6, PALETTE.goreCrimson);
      if (frameX === 3) px(ctx, ox, oy, 18, 55, 26, 3, PALETTE.arterialRed);
      outlinedBox(ctx, ox, oy, 15, 44, 32, 11, PALETTE.darkMud);
      px(ctx, ox, oy, 18, 46, 14, 6, PALETTE.barricadeWood);
      outlinedBox(ctx, ox, oy, 5, 48, 11, 7, PALETTE.putridFleshDark);
      outlinedBox(ctx, ox, oy, 47, 49, 11, 7, PALETTE.putridFleshDark);
      px(ctx, ox, oy, 25, 47, 8, 4, PALETTE.bleachedStone);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. CHAUVE-SOURIS INFECTÉE (BAT) — Prédateur ailé rabique (64×64 / frame, SZ-48)
// ═══════════════════════════════════════════════════════════════════════════

function drawBatWing(ctx, ox, oy, side, pose) {
  // side: -1 (aile gauche), +1 (aile droite) ; centre d'attache épaule = (32 + side*7, 26)
  const sx = 32 + side * 7;
  // Poses: 0 = ailes hautes ('V'), 1 = envergure plane large, 2 = battement bas ('M'), 3 = repli intermédiaire
  const wingProfiles = [
    { tipX: 23, tipY: 5, midX: 15, midY: 9, lowY: 29 },
    { tipX: 28, tipY: 16, midX: 18, midY: 14, lowY: 36 },
    { tipX: 25, tipY: 42, midX: 17, midY: 25, lowY: 52 },
    { tipX: 21, tipY: 19, midX: 13, midY: 17, lowY: 38 },
  ];
  const wp = wingProfiles[pose] || wingProfiles[1];

  // Tracé colonne par colonne de la membrane cuirassée déchirée entre l'épaule et l'extrémité
  const span = wp.tipX;
  for (let d = 1; d <= span; d++) {
    const t = d / span;
    const x = sx + side * d;
    const topY = Math.round(
      t < 0.55
        ? 24 + (wp.midY - 24) * (t / 0.55)
        : wp.midY + (wp.tipY - wp.midY) * ((t - 0.55) / 0.45),
    );
    // Festons inférieurs de membrane de chauve-souris (3 arcs entre les phalanges)
    const scallop = Math.round(Math.abs(Math.sin(t * Math.PI * 3)) * 5);
    const botY = Math.round(35 + (wp.lowY - 35) * Math.sin(t * Math.PI * 0.85)) - scallop;
    const hMem = Math.max(3, botY - topY);

    px(ctx, ox, oy, x, topY - 1, 1, hMem + 2, PALETTE.voidBlack);
    px(ctx, ox, oy, x, topY + 1, 1, Math.max(1, hMem - 1), d % 3 === 0 ? PALETTE.necroticPurpleDark : PALETTE.spitterViolet);
    // Os du bras supérieur le long du bord d'attaque
    px(ctx, ox, oy, x, topY, 1, 2, t < 0.7 ? PALETTE.bleachedStone : PALETTE.bruisedViolet);

    // Nervures osseuses internes & plaies infectées sur la membrane
    if (d === Math.round(span * 0.38) || d === Math.round(span * 0.7)) {
      px(ctx, ox, oy, x, topY + 1, 1, Math.max(2, hMem - 2), PALETTE.dryEarth);
    }
    if (d >= 8 && d <= 11 && hMem > 8) {
      px(ctx, ox, oy, x, topY + 5, 1, 3, PALETTE.goreCrimson);
    }
  }
  // Griffe osseuse au coude de l'aile
  const clawX = sx + side * Math.round(span * 0.52);
  px(ctx, ox, oy, clawX, wp.midY - 3, 2, 3, PALETTE.parchmentWhite);
}

function drawBatBodyAndHead(ctx, ox, oy, by, mouthOpen = 0, zoom = 0) {
  // Grandes oreilles pointues nervurées (dans la zone headshot y: 3..26)
  for (const side of [-1, 1]) {
    const ex = side < 0 ? 22 - zoom : 37 + zoom;
    px(ctx, ox, oy, ex, by + 3, 5, 11, PALETTE.voidBlack);
    px(ctx, ox, oy, ex + 1, by + 1, 3, 3, PALETTE.voidBlack);
    px(ctx, ox, oy, ex + 1, by + 3, 3, 9, PALETTE.spitterViolet);
    px(ctx, ox, oy, ex + 2, by + 5, 1, 6, PALETTE.goreCrimson);
  }

  // Crâne bestial rabique (4 yeux infectés luisants + crocs)
  const hw = 16 + zoom * 2;
  const hx = 32 - (hw >> 1);
  outlinedBox(ctx, ox, oy, hx, by + 10, hw, 15, PALETTE.charcoal, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + 2, by + 11, hw - 4, 7, PALETTE.spitterViolet);
  px(ctx, ox, oy, hx + 4, by + 11, hw - 8, 3, PALETTE.bruisedViolet);

  // Yeux principaux écarlates + ocelles mutagènes secondaires
  px(ctx, ox, oy, hx + 2, by + 14, 4, 3, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + hw - 6, by + 14, 4, 3, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + 3, by + 15, 3, 2, PALETTE.vitalCarmine);
  px(ctx, ox, oy, hx + 4, by + 15, 1, 1, PALETTE.flashYellow);
  px(ctx, ox, oy, hx + hw - 5, by + 15, 3, 2, PALETTE.vitalCarmine);
  px(ctx, ox, oy, hx + hw - 5, by + 15, 1, 1, PALETTE.flashYellow);

  // Gueule ouverte garnie de longs crocs blancs et d'écume sanglante
  const mH = 4 + mouthOpen;
  px(ctx, ox, oy, hx + 3, by + 19, hw - 6, mH + 2, PALETTE.voidBlack);
  px(ctx, ox, oy, hx + 4, by + 20, hw - 8, mH, PALETTE.driedBlood);
  px(ctx, ox, oy, hx + 4, by + 19, 2, 4, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + hw - 6, by + 19, 2, 4, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + 6, by + 19 + mH, 1, 2, PALETTE.parchmentWhite);
  px(ctx, ox, oy, hx + hw - 7, by + 19 + mH, 1, 2, PALETTE.parchmentWhite);
  if (mouthOpen > 0) {
    px(ctx, ox, oy, 31, by + 21 + mH, 2, 3, PALETTE.vitalCarmine);
  }

  // Thorax infecté gonflé de pustules + côtes apparentes
  outlinedBox(ctx, ox, oy, 24, by + 24, 16, 17, PALETTE.deepCharcoal, PALETTE.voidBlack);
  px(ctx, ox, oy, 26, by + 26, 12, 13, PALETTE.burntRust);
  px(ctx, ox, oy, 28, by + 27, 8, 9, PALETTE.goreCrimson);
  px(ctx, ox, oy, 27, by + 28, 3, 1, PALETTE.bleachedStone);
  px(ctx, ox, oy, 34, by + 28, 3, 1, PALETTE.bleachedStone);
  px(ctx, ox, oy, 27, by + 31, 3, 1, PALETTE.bleachedStone);
  px(ctx, ox, oy, 34, by + 31, 3, 1, PALETTE.bleachedStone);
  px(ctx, ox, oy, 30, by + 33, 4, 3, PALETTE.vitalCarmine); // cœur/pustule

  // Pattes arrière crochues repliées sous l'abdomen
  for (const lx of [26, 35]) {
    outlinedBox(ctx, ox, oy, lx, by + 40, 3, 7, PALETTE.charcoal, PALETTE.voidBlack);
    px(ctx, ox, oy, lx - 1, by + 46, 2, 2, PALETTE.parchmentWhite);
    px(ctx, ox, oy, lx + 2, by + 46, 2, 2, PALETTE.parchmentWhite);
  }
}

function drawBatZombie(ctx, ox, oy, frameX, frameY) {
  if (frameY === 0) {
    // ──────── VOL BATTU EN 4 PHASES (pas d'ombre au sol en plein air) ────────
    const bodyBob = [2, 0, -3, 0][frameX];
    drawBatWing(ctx, ox, oy, -1, frameX);
    drawBatWing(ctx, ox, oy, 1, frameX);
    drawBatBodyAndHead(ctx, ox, oy, 4 + bodyBob, frameX === 2 ? 2 : 0, 0);
  } else if (frameY === 1) {
    // ──────── PIQUÉ & MORSURE RABIQUE (4 frames) ────────
    const wingPoses = [0, 1, 2, 3];
    const zoom = frameX === 1 || frameX === 2 ? 1 : 0;
    drawBatWing(ctx, ox, oy, -1, wingPoses[frameX]);
    drawBatWing(ctx, ox, oy, 1, wingPoses[frameX]);
    drawBatBodyAndHead(ctx, ox, oy, 3, frameX === 1 || frameX === 2 ? 5 : 1, zoom);
    if (frameX === 1 || frameX === 2) {
      // Éclats de morsure écarlates autour des crocs
      px(ctx, ox, oy, 19, 22, 4, 2, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 41, 22, 4, 2, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 21, 26, 2, 2, PALETTE.flashYellow);
      px(ctx, ox, oy, 41, 26, 2, 2, PALETTE.flashYellow);
    }
  } else {
    // ──────── CHUTE & ÉCRASEMENT AU SOL (4 frames) ────────
    if (frameX === 0) {
      // Impact mortel en vol : ailes disloquées + gerbe de sang
      drawBatWing(ctx, ox, oy, -1, 0);
      drawBatWing(ctx, ox, oy, 1, 2);
      drawBatBodyAndHead(ctx, ox, oy, 10, 4, 0);
      px(ctx, ox, oy, 26, 18, 12, 8, PALETTE.vitalCarmine);
      px(ctx, ox, oy, 22, 14, 4, 4, PALETTE.arterialRed);
    } else if (frameX === 1) {
      // Chute en vrille ailes repliées
      outlinedBox(ctx, ox, oy, 14, 22, 14, 24, PALETTE.spitterViolet, PALETTE.voidBlack);
      outlinedBox(ctx, ox, oy, 36, 26, 14, 22, PALETTE.necroticPurpleDark, PALETTE.voidBlack);
      outlinedBox(ctx, ox, oy, 24, 26, 16, 20, PALETTE.burntRust, PALETTE.voidBlack);
      px(ctx, ox, oy, 28, 22, 8, 8, PALETTE.vitalCarmine);
    } else {
      // Carcasse ailée écrasée au sol (frames 2 & 3)
      drawShadow(ctx, ox, oy, 32, 58, 24, 4);
      px(ctx, ox, oy, 12, 51, 40, 8, PALETTE.driedBlood);
      px(ctx, ox, oy, 18, 53, 28, 5, PALETTE.goreCrimson);
      // Membranes d'ailes étalées au sol
      outlinedBox(ctx, ox, oy, 6, 46, 20, 9, PALETTE.necroticPurpleDark, PALETTE.voidBlack);
      outlinedBox(ctx, ox, oy, 38, 47, 20, 9, PALETTE.spitterViolet, PALETTE.voidBlack);
      px(ctx, ox, oy, 8, 47, 14, 2, PALETTE.bleachedStone);
      px(ctx, ox, oy, 42, 48, 14, 2, PALETTE.bleachedStone);
      // Corps inerte au centre
      outlinedBox(ctx, ox, oy, 24, 44, 16, 11, PALETTE.charcoal, PALETTE.voidBlack);
      px(ctx, ox, oy, 28, 47, 8, 5, PALETTE.arterialRed);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ASSEMBLAGE DE LA SPRITESHEET 256×192 (4 colonnes × 3 lignes de 64×64)
// ═══════════════════════════════════════════════════════════════════════════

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
        case 'crawler':
          drawCrawlerZombie(ctx, ox, oy, frameX, frameY);
          break;
        case 'bat':
          drawBatZombie(ctx, ox, oy, frameX, frameY);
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

// ═══════════════════════════════════════════════════════════════════════════
// PROJECTILE DU CRACHEUR — Globe d'acide bouillonnant (32×32 px, SZ-48)
// ═══════════════════════════════════════════════════════════════════════════

export function createAcidTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const p = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };

  // Silhouette sphérique crénelée sombre (contour 1 px)
  p(11, 5, 10, 22, PALETTE.ashBlack);
  p(5, 11, 22, 10, PALETTE.ashBlack);
  p(7, 7, 18, 18, PALETTE.ashBlack);

  // Couche externe visqueuse sombre
  p(11, 6, 10, 20, PALETTE.toxicSlimeDark);
  p(6, 11, 20, 10, PALETTE.toxicSlimeDark);
  p(8, 8, 16, 16, PALETTE.toxicSlimeDark);

  // Masse acide intermédiaire
  p(11, 8, 10, 16, PALETTE.spitterAcid);
  p(8, 11, 16, 10, PALETTE.spitterAcid);
  p(9, 9, 14, 14, PALETTE.spitterAcid);

  // Cœur radioactif turbulent
  p(10, 10, 11, 11, PALETTE.radioactiveLime);
  p(12, 8, 7, 14, PALETTE.radioactiveLime);
  p(8, 12, 14, 7, PALETTE.radioactiveLime);

  // Noyau incandescent & bulles spéculaires
  p(11, 11, 7, 7, PALETTE.toxicVapour);
  p(12, 12, 3, 3, PALETTE.pureFlare);
  p(18, 16, 2, 2, PALETTE.toxicVapour); // vacuole secondaire

  // Gouttelettes satellites corrosives autour du globe
  p(3, 13, 3, 3, PALETTE.toxicSlimeDark);
  p(4, 14, 2, 2, PALETTE.radioactiveLime);

  p(26, 11, 3, 3, PALETTE.toxicSlimeDark);
  p(26, 12, 2, 2, PALETTE.toxicVapour);

  p(14, 27, 3, 3, PALETTE.spitterAcid);
  p(15, 27, 2, 2, PALETTE.radioactiveLime);

  p(13, 2, 3, 3, PALETTE.spitterAcid);
  p(14, 3, 1, 1, PALETTE.pureFlare);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}
