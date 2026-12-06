/**
 * Module de génération des textures d'environnement post-apocalyptiques 64×64 px (SZ-48).
 * Murs, caisses d'obstacles, barricades de béton fissuré, sols industriels et plafonds techniques.
 *
 * Toutes les textures sont strictement conçues en pixel art haute définition rétro,
 * respectant la palette officielle SZ-48 sans aucun lissage flou (NearestFilter),
 * avec raccordement sans couture (seamless tiling) pour les surfaces répétées.
 */

import * as THREE from 'three';
import { PALETTE } from '../src/core/Palette.js';

const TEX_SIZE = 64;

/**
 * Générateur pseudo-aléatoire déterministe pour textures procédurales reproductibles.
 */
function createSeededRng(seed) {
  let s = (seed >>> 0) || 12345;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Crée un canvas 2D 64×64 avec lissage désactivé.
 */
function createCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEX_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. MUR DE BRIQUES POST-APOCALYPTIQUE ('wall')
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Mur de briques industrielles dégradées (64×64 px, raccordable).
 * Appareillage en panneresse (8 rangées de 8 px, décalage alterné de 8 px).
 * Mortier sombre, briques d'argile rouillée, fissures, éclats et suintements.
 */
export function drawWallTexture(ctx) {
  const rand = createSeededRng(0xdeadbeef);

  // 1. Fond mortier sombre et suie
  ctx.fillStyle = PALETTE.ashBlack;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // Trame granuleuse de mortier dans les joints
  for (let y = 0; y < TEX_SIZE; y += 2) {
    for (let x = 0; x < TEX_SIZE; x += 2) {
      if (rand() > 0.4) {
        ctx.fillStyle = rand() > 0.5 ? PALETTE.deepCharcoal : PALETTE.charcoal;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // 2. Briques : 8 rangées de 8 px de haut, briques de 16 px de large
  // Hauteur brique = 6 px, mortier = 2 px (yMortier = 6..7).
  const brickPalette = [
    PALETTE.burntRust,
    PALETTE.brickRust,
    PALETTE.brickRust,
    PALETTE.orangeRust,
    PALETTE.copperOchre
  ];

  for (let row = 0; row < 8; row++) {
    const y0 = row * 8;
    const isOdd = (row % 2 === 1);
    const offsetX = isOdd ? 8 : 0;

    // 5 briques par rangée pour couvrir les débordements avec wrapping
    for (let b = -1; b < 5; b++) {
      const bx = b * 16 + offsetX;
      const bw = 14; // 14 px brique + 2 px joint vertical
      const bh = 6;  // 6 px brique + 2 px joint horizontal

      // Choix d'une nuance dominante par brique
      const brickSeed = (row * 37 + b * 19 + 7) & 0xff;
      const baseIdx = Math.floor((brickSeed % 100) / 25);
      const mainColor = brickPalette[Math.min(brickPalette.length - 1, baseIdx + 1)];
      const shadowColor = brickPalette[Math.max(0, baseIdx)];
      const highlightColor = brickPalette[Math.min(brickPalette.length - 1, baseIdx + 2)];

      // Dessin de la brique avec gestion du wrapping horizontal
      for (let py = 0; py < bh; py++) {
        for (let px = 0; px < bw; px++) {
          const wx = (bx + px + TEX_SIZE * 2) % TEX_SIZE;
          const wy = y0 + py;

          // Biseau spéculaire : bord supérieur et gauche plus clair
          if (py === 0 || px === 0) {
            ctx.fillStyle = (py === 0 && px > 0) ? highlightColor : mainColor;
          } else if (py === bh - 1 || px === bw - 1) {
            // Ombre inférieure et droite
            ctx.fillStyle = shadowColor;
          } else {
            // Corps de brique texturé
            const grain = rand();
            if (grain < 0.15) ctx.fillStyle = highlightColor;
            else if (grain > 0.85) ctx.fillStyle = shadowColor;
            else ctx.fillStyle = mainColor;
          }

          // Ébréchures aléatoires aux coins
          if ((px === 0 && py === 0 && rand() > 0.7) ||
              (px === bw - 1 && py === 0 && rand() > 0.7) ||
              (px === 0 && py === bh - 1 && rand() > 0.6)) {
            ctx.fillStyle = PALETTE.voidBlack;
          }

          ctx.fillRect(wx, wy, 1, 1);
        }
      }
    }
  }

  // 3. Fissures structurelles ramifiées post-apocalyptiques
  const drawCrack = (startX, startY, steps, dirX) => {
    let cx = startX;
    let cy = startY;
    for (let s = 0; s < steps; s++) {
      const wx = (cx + TEX_SIZE * 2) % TEX_SIZE;
      const wy = Math.min(TEX_SIZE - 1, Math.max(0, cy));
      ctx.fillStyle = PALETTE.voidBlack;
      ctx.fillRect(wx, wy, 1, 1);
      // Éclat clair bordant la fissure
      if (rand() > 0.6) {
        ctx.fillStyle = PALETTE.bleachedStone;
        ctx.fillRect((wx + 1) % TEX_SIZE, wy, 1, 1);
      }
      cx += dirX + Math.floor((rand() - 0.5) * 2.5);
      cy += 1;
    }
  };

  drawCrack(18, 4, 18, 0);
  drawCrack(46, 30, 20, -1);

  // 4. Coulures d'humidité / mousses végétales s'écoulant des joints
  const mossDrips = [
    { x: 12, startY: 0, length: 14 },
    { x: 30, startY: 16, length: 12 },
    { x: 48, startY: 0, length: 10 },
    { x: 56, startY: 32, length: 11 }
  ];

  mossDrips.forEach(drip => {
    for (let sy = 0; sy < drip.length; sy++) {
      const wx = (drip.x + Math.floor(Math.sin(sy * 0.5) * 1.2) + TEX_SIZE) % TEX_SIZE;
      const wy = (drip.startY + sy) % TEX_SIZE;
      ctx.fillStyle = (sy < 4) ? PALETTE.toxicSlimeDark : (sy > drip.length - 3) ? PALETTE.putridFleshDark : PALETTE.necroticOlive;
      ctx.fillRect(wx, wy, (sy % 3 === 0) ? 2 : 1, 1);
    }
  });

  // 5. Traces de suie et sang séché en bas de mur
  for (let x = 0; x < TEX_SIZE; x++) {
    const sootH = Math.floor(rand() * 3);
    if (sootH > 0) {
      ctx.fillStyle = PALETTE.ashBlack;
      ctx.fillRect(x, TEX_SIZE - sootH, 1, sootH);
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. CAISSE DE RAVITAILLEMENT RENFORCÉE ('crate')
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Caisse militaire/post-apo robuste (64×64 px).
 * Lattes de bois patinées, armature extérieure en acier rivetée, croisillons diagonaux,
 * stencil militaire d'avertissement et salissures.
 */
export function drawCrateTexture(ctx) {
  const rand = createSeededRng(0xca155e);

  // 1. Fond planches de bois usées
  ctx.fillStyle = PALETTE.barricadeWood;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // 4 planches horizontales séparées par des fentes d'ombre
  const plankH = 16;
  for (let p = 0; p < 4; p++) {
    const py = p * plankH;

    // Texture veinée de la planche
    for (let y = py; y < py + plankH - 1; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const grain = rand();
        if (grain < 0.20) ctx.fillStyle = PALETTE.darkMud;
        else if (grain < 0.65) ctx.fillStyle = PALETTE.dryEarth;
        else if (grain < 0.90) ctx.fillStyle = PALETTE.barricadeWood;
        else ctx.fillStyle = PALETTE.weatheredPlank;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Rainure sombre entre les planches
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(0, py + plankH - 1, TEX_SIZE, 1);
    // Biseau d'accroche de lumière sur la planche suivante
    if (p < 3) {
      ctx.fillStyle = PALETTE.weatheredPlank;
      ctx.fillRect(0, py + plankH, TEX_SIZE, 1);
    }
  }

  // 2. Nœuds de bois et griffures
  for (let k = 0; k < 3; k++) {
    const kx = 14 + k * 18 + Math.floor(rand() * 8);
    const ky = 8 + k * 16 + Math.floor(rand() * 6);
    ctx.fillStyle = PALETTE.darkMud;
    ctx.fillRect(kx, ky, 3, 2);
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(kx + 1, ky, 1, 2);
  }

  // 3. Croisillon diagonal de renfort en acier (X)
  const drawThickDiagonal = (x1, y1, x2, y2, thickness) => {
    const steps = 54;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(x1 + (x2 - x1) * t);
      const y = Math.round(y1 + (y2 - y1) * t);
      for (let dy = -thickness; dy <= thickness; dy++) {
        for (let dx = -thickness; dx <= thickness; dx++) {
          if (dx * dx + dy * dy <= thickness * thickness) {
            const px = x + dx;
            const py = y + dy;
            if (px >= 4 && px < TEX_SIZE - 4 && py >= 4 && py < TEX_SIZE - 4) {
              ctx.fillStyle = (dy === -thickness || dx === -thickness) ? PALETTE.coldSteel :
                              (dy === thickness || dx === thickness) ? PALETTE.gunmetalDeep : PALETTE.ironOre;
              ctx.fillRect(px, py, 1, 1);
            }
          }
        }
      }
    }
  };

  drawThickDiagonal(6, 6, 57, 57, 2);
  drawThickDiagonal(57, 6, 6, 57, 2);

  // Rivet central du croisement
  ctx.fillStyle = PALETTE.ashBlack;
  ctx.fillRect(30, 30, 4, 4);
  ctx.fillStyle = PALETTE.chromeHighlight;
  ctx.fillRect(31, 31, 2, 2);

  // 4. Cadre métallique lourd périmétrique (4 px d'épaisseur)
  const bw = 4;
  // Bords
  ctx.fillStyle = PALETTE.ironOre;
  ctx.fillRect(0, 0, TEX_SIZE, bw);
  ctx.fillRect(0, TEX_SIZE - bw, TEX_SIZE, bw);
  ctx.fillRect(0, 0, bw, TEX_SIZE);
  ctx.fillRect(TEX_SIZE - bw, 0, bw, TEX_SIZE);

  // Biseaux métalliques (lumière haut/gauche, ombre bas/droite)
  ctx.fillStyle = PALETTE.coldSteel;
  ctx.fillRect(0, 0, TEX_SIZE, 1);
  ctx.fillRect(0, 0, 1, TEX_SIZE);
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(0, TEX_SIZE - 1, TEX_SIZE, 1);
  ctx.fillRect(TEX_SIZE - 1, 0, 1, TEX_SIZE);

  // Ombre portée interne du cadre
  ctx.fillStyle = PALETTE.ashBlack;
  ctx.fillRect(bw, bw, TEX_SIZE - bw * 2, 1);
  ctx.fillRect(bw, bw, 1, TEX_SIZE - bw * 2);

  // 5. Renforts d'angle triangulaires / plaques d'équerre avec boulons
  const corners = [
    [1, 1], [TEX_SIZE - 5, 1], [1, TEX_SIZE - 5], [TEX_SIZE - 5, TEX_SIZE - 5]
  ];
  corners.forEach(([cx, cy]) => {
    // Plaque d'angle
    ctx.fillStyle = PALETTE.gunmetalDeep;
    ctx.fillRect(cx, cy, 4, 4);
    // Boulon hexagonal étincelant
    ctx.fillStyle = PALETTE.chromeHighlight;
    ctx.fillRect(cx + 1, cy + 1, 2, 2);
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(cx + 2, cy + 2, 1, 1);
  });

  // Boulons intermédiaires sur les traverses du cadre
  const midBolts = [
    [31, 1], [31, TEX_SIZE - 3], [1, 31], [TEX_SIZE - 3, 31]
  ];
  midBolts.forEach(([bx, by]) => {
    ctx.fillStyle = PALETTE.chromeHighlight;
    ctx.fillRect(bx, by, 2, 2);
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(bx + 1, by + 1, 1, 1);
  });

  // 6. Stencil militaire d'avertissement au pochoir (Triangle de danger ambre/noir)
  // Centré à (x: 26..38, y: 16..26)
  ctx.fillStyle = PALETTE.brassYellow;
  for (let r = 0; r < 8; r++) {
    const rw = r * 2 + 1;
    ctx.fillRect(32 - r, 16 + r, rw, 1);
  }
  // Point d'exclamation noir dans le triangle
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(31, 18, 2, 3);
  ctx.fillRect(31, 22, 2, 1);

  // 7. Éclaboussures de sang séché sur l'angle inférieur droit
  ctx.fillStyle = PALETTE.driedBlood;
  ctx.fillRect(44, 48, 5, 4);
  ctx.fillRect(48, 52, 6, 5);
  ctx.fillStyle = PALETTE.goreCrimson;
  ctx.fillRect(46, 49, 2, 2);
  ctx.fillRect(50, 53, 2, 2);
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. BÉTON ARMÉ FISSURÉ ('concrete')
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Barricade ou pilier de béton armé lourd (64×64 px, raccordable).
 * Agrégats de roche grise, fissures béantes avec armature de fer à béton apparente,
 * suie et ébréchures.
 */
export function drawConcreteTexture(ctx) {
  const rand = createSeededRng(0xb07e2c);

  // 1. Fond granuleux de béton
  ctx.fillStyle = PALETTE.darkSlate;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // Trame multi-tons d'agrégats et de porosité
  const shades = [
    PALETTE.charcoal,
    PALETTE.darkSlate,
    PALETTE.concreteGrey,
    PALETTE.lightConcrete
  ];

  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const n = rand();
      if (n < 0.15) ctx.fillStyle = shades[0];
      else if (n < 0.45) ctx.fillStyle = shades[1];
      else if (n < 0.85) ctx.fillStyle = shades[2];
      else ctx.fillStyle = shades[3];
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Petits éclats de roche claire incrustés
  for (let i = 0; i < 18; i++) {
    const rx = Math.floor(rand() * 62);
    const ry = Math.floor(rand() * 62);
    ctx.fillStyle = PALETTE.bleachedStone;
    ctx.fillRect(rx, ry, 1, 1);
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(rx + 1, ry + 1, 1, 1);
  }

  // 2. Fissure principale béante en diagonale brisée (contenue de y: 6 à y: 58)
  const crackPoints = [
    [24, 6], [22, 12], [26, 20], [30, 28],
    [33, 36], [36, 44], [34, 52], [38, 58]
  ];

  // Rendu de la fracture
  for (let i = 0; i < crackPoints.length - 1; i++) {
    const [x1, y1] = crackPoints[i];
    const [x2, y2] = crackPoints[i + 1];
    const segSteps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));

    for (let s = 0; s <= segSteps; s++) {
      const t = s / segSteps;
      const cx = Math.round(x1 + (x2 - x1) * t + (rand() - 0.5) * 1.5);
      const cy = Math.round(y1 + (y2 - y1) * t);

      // Cœur de la faille
      ctx.fillStyle = PALETTE.voidBlack;
      ctx.fillRect((cx + TEX_SIZE) % TEX_SIZE, cy, 2, 1);

      // Bord éclairé (éclat de pierre)
      ctx.fillStyle = PALETTE.bleachedStone;
      ctx.fillRect((cx - 1 + TEX_SIZE) % TEX_SIZE, cy, 1, 1);

      // Bord ombragé
      ctx.fillStyle = PALETTE.deepCharcoal;
      ctx.fillRect((cx + 2 + TEX_SIZE) % TEX_SIZE, cy, 1, 1);
    }
  }

  // 3. Cratère d'impact au milieu de la faille dévoilant le fer à béton
  // Zone (x: 24..36, y: 24..36)
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(26, 26, 12, 10);
  ctx.fillRect(28, 24, 8, 14);

  // Tiges d'armature métallique (fer à béton cranté rouillé)
  // Tige verticale
  for (let by = 25; by < 38; by++) {
    ctx.fillStyle = (by % 2 === 0) ? PALETTE.copperOchre : PALETTE.orangeRust;
    ctx.fillRect(30, by, 2, 1);
    // Crans du fer à béton
    if (by % 3 === 0) {
      ctx.fillStyle = PALETTE.burntRust;
      ctx.fillRect(29, by, 4, 1);
    }
  }

  // Tige horizontale sécante
  for (let bx = 27; bx < 37; bx++) {
    ctx.fillStyle = (bx % 2 === 0) ? PALETTE.orangeRust : PALETTE.burntRust;
    ctx.fillRect(bx, 31, 1, 2);
  }

  // Éclats rocheux suspendus autour du cratère
  ctx.fillStyle = PALETTE.bleachedStone;
  ctx.fillRect(25, 25, 2, 1);
  ctx.fillRect(37, 35, 1, 2);
  ctx.fillRect(27, 36, 2, 1);

  // 4. Traces de suie de déflagration / brûlure en éventail
  for (let angle = 0; angle < Math.PI * 2; angle += 0.3) {
    const dist = 8 + rand() * 10;
    const sx = Math.round(32 + Math.cos(angle) * dist);
    const sy = Math.round(31 + Math.sin(angle) * dist);
    if (sx >= 0 && sx < TEX_SIZE && sy >= 0 && sy < TEX_SIZE) {
      ctx.fillStyle = rand() > 0.5 ? PALETTE.ashBlack : PALETTE.gunpowderBlack;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // 5. Biseau supérieur d'arête de bloc
  ctx.fillStyle = PALETTE.lightConcrete;
  ctx.fillRect(0, 0, TEX_SIZE, 1);
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(0, TEX_SIZE - 1, TEX_SIZE, 1);
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. SOL INDUSTRIEL & ACIER LARMÉ ('floor')
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Dalles d'acier larmé et béton industriel (64×64 px, 100% raccordable).
 * Grille modulaire 2×2 de plaques d'acier anti-dérapantes (32×32 px),
 * joints creux, boulons d'ancrage, grille de vidange centrale et usure crasseuse.
 */
export function drawFloorTexture(ctx) {
  const rand = createSeededRng(0xf1007d);

  // 1. Fond base acier usé / tôle patinée
  ctx.fillStyle = PALETTE.darkSlate;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // Trame métallique rugueuse
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const val = rand();
      if (val < 0.20) ctx.fillStyle = PALETTE.charcoal;
      else if (val < 0.60) ctx.fillStyle = PALETTE.darkSlate;
      else if (val < 0.88) ctx.fillStyle = PALETTE.concreteGrey;
      else ctx.fillStyle = PALETTE.ironOre;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // 2. Motif d'acier larmé (Diamond Tread) sur chaque dalle 32×32
  // Petits reliefs diagonaux alternés
  for (let tileY = 0; tileY < 2; tileY++) {
    for (let tileX = 0; tileX < 2; tileX++) {
      const ox = tileX * 32;
      const oy = tileY * 32;

      // Reliefs antidérapants espacés de 8 px
      for (let py = 6; py <= 26; py += 6) {
        for (let px = 6; px <= 26; px += 6) {
          // Si c'est la dalle en bas à droite, on réserve le centre pour la grille
          if (tileX === 1 && tileY === 1 && px >= 12 && px <= 20 && py >= 12 && py <= 20) {
            continue;
          }

          // Larmier / relief en losange étiré
          ctx.fillStyle = PALETTE.lightConcrete;
          ctx.fillRect(ox + px, oy + py, 3, 1);
          ctx.fillRect(ox + px + 1, oy + py - 1, 1, 3);

          ctx.fillStyle = PALETTE.deepCharcoal;
          ctx.fillRect(ox + px + 1, oy + py + 1, 2, 1);
        }
      }
    }
  }

  // 3. Grille de drainage technique dans la dalle bas-droite (x: 42..54, y: 42..54)
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(42, 42, 12, 12);
  ctx.fillStyle = PALETTE.gunmetalDeep;
  ctx.strokeRect(42.5, 42.5, 11, 11);

  // Barres ajourées de la grille
  for (let gy = 44; gy <= 52; gy += 2) {
    ctx.fillStyle = PALETTE.ironOre;
    ctx.fillRect(43, gy, 10, 1);
    ctx.fillStyle = PALETTE.coldSteel;
    ctx.fillRect(43, gy, 1, 1);
  }

  // 4. Joints creux d'expansion modulaires (séparation 2×2 seamless)
  // Lignes médianes à x = 32 et y = 32, et bordures à x = 0 et y = 0
  const joints = [0, 32];
  joints.forEach(j => {
    // Joint vertical
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(j, 0, 1, TEX_SIZE);
    ctx.fillStyle = PALETTE.ashBlack;
    ctx.fillRect((j + 1) % TEX_SIZE, 0, 1, TEX_SIZE);
    ctx.fillStyle = PALETTE.lightConcrete;
    ctx.fillRect((j + 2) % TEX_SIZE, 0, 1, TEX_SIZE);

    // Joint horizontal
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(0, j, TEX_SIZE, 1);
    ctx.fillStyle = PALETTE.ashBlack;
    ctx.fillRect(0, (j + 1) % TEX_SIZE, TEX_SIZE, 1);
    ctx.fillStyle = PALETTE.lightConcrete;
    ctx.fillRect(0, (j + 2) % TEX_SIZE, TEX_SIZE, 1);
  });

  // 5. Gros boulons d'ancrage industriels aux coins de chaque dalle 32×32
  const boltPositions = [
    [4, 4], [28, 4], [4, 28], [28, 28],
    [36, 4], [60, 4], [36, 28], [60, 28],
    [4, 36], [28, 36], [4, 60], [28, 60],
    [36, 36], [60, 36], [36, 60], [60, 60]
  ];

  boltPositions.forEach(([bx, by]) => {
    // Cavité d'empreinte
    ctx.fillStyle = PALETTE.deepCharcoal;
    ctx.fillRect(bx - 1, by - 1, 4, 4);
    // Tête de boulon acier
    ctx.fillStyle = PALETTE.coldSteel;
    ctx.fillRect(bx, by, 2, 2);
    // Reflet spéculaire
    ctx.fillStyle = PALETTE.chromeHighlight;
    ctx.fillRect(bx, by, 1, 1);
  });

  // 6. Tache de cambouis / suintement d'huile dans le coin supérieur gauche
  ctx.fillStyle = PALETTE.ashBlack;
  ctx.fillRect(10, 12, 8, 6);
  ctx.fillRect(12, 10, 5, 10);
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(12, 13, 4, 3);

  // Traces d'oxydation rouille près des joints
  ctx.fillStyle = PALETTE.burntRust;
  ctx.fillRect(30, 18, 2, 6);
  ctx.fillRect(33, 20, 1, 4);
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. PLAFOND TECHNIQUE & POUTRELLES ('ceiling')
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Plafond industriel de hangar ou complexe souterrain (64×64 px, raccordable).
 * Poutres métalliques IPN rivetées, réseau de câbles suspendus, grilles d'aération
 * et caissons d'acier sombre.
 */
export function drawCeilingTexture(ctx) {
  const rand = createSeededRng(0xce1114);

  // 1. Fond sombre de gaine technique
  ctx.fillStyle = PALETTE.ashBlack;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // 2. Grilles techniques ajourées dans les caissons
  for (let y = 0; y < TEX_SIZE; y += 2) {
    for (let x = 0; x < TEX_SIZE; x += 2) {
      ctx.fillStyle = ((x + y) % 4 === 0) ? PALETTE.voidBlack : PALETTE.deepCharcoal;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // 3. Poutre maîtresse horizontale (IPN en acier lourd) de y = 26 à 38 (12 px de large)
  const beamY = 26;
  const beamH = 12;

  // Semelle supérieure
  ctx.fillStyle = PALETTE.gunmetalDeep;
  ctx.fillRect(0, beamY, TEX_SIZE, beamH);

  // Bord supérieur biseauté (lumière réfléchie)
  ctx.fillStyle = PALETTE.coldSteel;
  ctx.fillRect(0, beamY, TEX_SIZE, 1);
  ctx.fillStyle = PALETTE.chromeHighlight;
  ctx.fillRect(0, beamY + 1, TEX_SIZE, 1);

  // Âme centrale plus sombre
  ctx.fillStyle = PALETTE.ironOre;
  ctx.fillRect(0, beamY + 2, TEX_SIZE, beamH - 4);

  // Bord inférieur en ombre
  ctx.fillStyle = PALETTE.ashBlack;
  ctx.fillRect(0, beamY + beamH - 1, TEX_SIZE, 1);
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(0, beamY + beamH, TEX_SIZE, 2);

  // Rangée de gros rivets d'assemblage sur la poutre
  for (let rx = 4; rx < TEX_SIZE; rx += 8) {
    ctx.fillStyle = PALETTE.chromeHighlight;
    ctx.fillRect(rx, beamY + 3, 2, 2);
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(rx + 1, beamY + 4, 1, 1);

    ctx.fillStyle = PALETTE.chromeHighlight;
    ctx.fillRect(rx, beamY + 7, 2, 2);
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(rx + 1, beamY + 8, 1, 1);
  }

  // 4. Conduits et câbles électriques haute tension suspendus
  // Conduit rigide supérieur (y = 8..11)
  ctx.fillStyle = PALETTE.darkSlate;
  ctx.fillRect(0, 8, TEX_SIZE, 3);
  ctx.fillStyle = PALETTE.concreteGrey;
  ctx.fillRect(0, 8, TEX_SIZE, 1);
  ctx.fillStyle = PALETTE.deepCharcoal;
  ctx.fillRect(0, 10, TEX_SIZE, 1);

  // Colliers de fixation du conduit
  for (let cx = 12; cx < TEX_SIZE; cx += 20) {
    ctx.fillStyle = PALETTE.coldSteel;
    ctx.fillRect(cx, 7, 2, 5);
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(cx + 1, 7, 1, 5);
  }

  // Deux câbles suspendus souples traversants (période 2*PI pour raccord parfait sans couture)
  for (let x = 0; x < TEX_SIZE; x++) {
    // Courbure du premier câble
    const cy1 = Math.round(48 + Math.sin((x / TEX_SIZE) * Math.PI * 2) * 2.5);
    ctx.fillStyle = PALETTE.charcoal;
    ctx.fillRect(x, cy1, 1, 2);
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(x, cy1 + 1, 1, 1);

    // Deuxième câble plus fin
    const cy2 = Math.round(54 + Math.cos((x / TEX_SIZE) * Math.PI * 2) * 2);
    ctx.fillStyle = PALETTE.darkSlate;
    ctx.fillRect(x, cy2, 1, 1);
  }

  // 5. Boîtier de dérivation technique avec témoin d'avertissement ambre
  // Situé à (x: 48..58, y: 14..22)
  ctx.fillStyle = PALETTE.gunmetalDeep;
  ctx.fillRect(48, 14, 10, 8);
  ctx.fillStyle = PALETTE.coldSteel;
  ctx.strokeRect(48.5, 14.5, 9, 7);

  // Voyant LED / témoin ambre
  ctx.fillStyle = PALETTE.muzzleAmber;
  ctx.fillRect(52, 17, 2, 2);
  ctx.fillStyle = PALETTE.flashYellow;
  ctx.fillRect(52, 17, 1, 1);
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. TEXTURES SPÉCIALISÉES PAR ARÈNE (BUNKER, LABO BIO, FONDERIE) — PALETTE SZ-48
// ─────────────────────────────────────────────────────────────────────────────

/** Mur blindé de bunker militaire ('bunker_wall') : plaques acier-kevlar rivetées + bande danger. */
export function drawBunkerWallTexture(ctx) {
  const rand = createSeededRng(0xb04ce7);
  ctx.fillStyle = PALETTE.tacticalNavy;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // 2 rangées de grandes plaques blindées (32 px de haut)
  for (let row = 0; row < 2; row++) {
    const y0 = row * 32;
    const offX = row === 1 ? 16 : 0;
    for (let col = -1; col < 3; col++) {
      const bx = col * 32 + offX;
      for (let py = 1; py < 31; py++) {
        for (let px = 1; px < 31; px++) {
          const wx = (bx + px + TEX_SIZE * 2) % TEX_SIZE;
          const wy = y0 + py;
          if (py === 1 || px === 1) ctx.fillStyle = PALETTE.coldSteel;
          else if (py === 30 || px === 30) ctx.fillStyle = PALETTE.gunmetalDeep;
          else {
            const g = rand();
            ctx.fillStyle = g < 0.25 ? PALETTE.kevlarSlate : g < 0.82 ? PALETTE.ironOre : PALETTE.gunmetalDeep;
          }
          ctx.fillRect(wx, wy, 1, 1);
        }
      }
      // Rivets d'angle
      for (const [rx, ry] of [[3, 3], [28, 3], [3, 28], [28, 28]]) {
        const wx = (bx + rx + TEX_SIZE * 2) % TEX_SIZE;
        ctx.fillStyle = PALETTE.chromeHighlight;
        ctx.fillRect(wx, y0 + ry, 2, 2);
        ctx.fillStyle = PALETTE.voidBlack;
        ctx.fillRect((wx + 1) % TEX_SIZE, y0 + ry + 1, 1, 1);
      }
    }
  }

  // Bande de sécurité zébrée ambre/noir en partie basse (y = 52..59)
  for (let y = 52; y < 60; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const stripe = ((x + y) >> 3) & 1;
      ctx.fillStyle = stripe ? PALETTE.brassYellow : PALETTE.ashBlack;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(0, 51, TEX_SIZE, 1);
  ctx.fillRect(0, 60, TEX_SIZE, 1);
}

/** Caisson de munitions militaire ('ammo_crate') : acier olive tactique, loquets laiton. */
export function drawAmmoCrateTexture(ctx) {
  const rand = createSeededRng(0xa440c2);
  ctx.fillStyle = PALETTE.putridFleshDark;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  for (let y = 4; y < TEX_SIZE - 4; y++) {
    for (let x = 4; x < TEX_SIZE - 4; x++) {
      const g = rand();
      ctx.fillStyle = g < 0.25 ? PALETTE.putridFleshDark : g < 0.8 ? PALETTE.necroticOlive : PALETTE.sicklyMoss;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Nervures embouties horizontales
  for (const ry of [14, 24, 38, 48]) {
    ctx.fillStyle = PALETTE.ashBlack;
    ctx.fillRect(6, ry, 52, 2);
    ctx.fillStyle = PALETTE.bileHighlight;
    ctx.fillRect(6, ry + 2, 52, 1);
  }
  // Bordure acier sombre
  ctx.fillStyle = PALETTE.gunmetalDeep;
  ctx.fillRect(0, 0, TEX_SIZE, 4);
  ctx.fillRect(0, TEX_SIZE - 4, TEX_SIZE, 4);
  ctx.fillRect(0, 0, 4, TEX_SIZE);
  ctx.fillRect(TEX_SIZE - 4, 0, 4, TEX_SIZE);
  ctx.fillStyle = PALETTE.coldSteel;
  ctx.fillRect(0, 0, TEX_SIZE, 1);
  ctx.fillRect(0, 0, 1, TEX_SIZE);

  // Deux loquets métalliques dorés
  for (const lx of [16, 42]) {
    ctx.fillStyle = PALETTE.ashBlack;
    ctx.fillRect(lx - 1, 18, 8, 12);
    ctx.fillStyle = PALETTE.brassYellow;
    ctx.fillRect(lx, 19, 6, 10);
    ctx.fillStyle = PALETTE.flashYellow;
    ctx.fillRect(lx + 1, 20, 4, 2);
  }
}

/** Colonne d'acier blindé nervuré ('steel_pillar'). */
export function drawSteelPillarTexture(ctx) {
  const rand = createSeededRng(0x57ee19);
  ctx.fillStyle = PALETTE.gunmetalDeep;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // Cannelures verticales blindées
  for (let x = 0; x < TEX_SIZE; x++) {
    const mod = x % 8;
    for (let y = 0; y < TEX_SIZE; y++) {
      if (mod === 0) ctx.fillStyle = PALETTE.voidBlack;
      else if (mod === 1) ctx.fillStyle = PALETTE.chromeHighlight;
      else if (mod < 5) ctx.fillStyle = rand() > 0.2 ? PALETTE.coldSteel : PALETTE.ironOre;
      else ctx.fillStyle = PALETTE.gunmetalDeep;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Bague centrale cerclée à témoin ambre
  ctx.fillStyle = PALETTE.ashBlack;
  ctx.fillRect(0, 26, TEX_SIZE, 12);
  ctx.fillStyle = PALETTE.tacticalBlue;
  ctx.fillRect(0, 28, TEX_SIZE, 8);
  for (let rx = 4; rx < TEX_SIZE; rx += 12) {
    ctx.fillStyle = PALETTE.flashYellow;
    ctx.fillRect(rx, 30, 4, 4);
  }
}

/** Sol tactique de bunker ('bunker_floor'). */
export function drawBunkerFloorTexture(ctx) {
  const rand = createSeededRng(0xb0f100);
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const n = rand();
      ctx.fillStyle = n < 0.3 ? PALETTE.deepCharcoal : n < 0.78 ? PALETTE.gunmetalDeep : PALETTE.ironOre;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(0, 0, TEX_SIZE, 1);
  ctx.fillRect(0, 0, 1, TEX_SIZE);
  ctx.fillRect(0, 32, TEX_SIZE, 1);
  ctx.fillRect(32, 0, 1, TEX_SIZE);
  // Marquages d'angle tactiques jaunes
  ctx.fillStyle = PALETTE.brassYellow;
  ctx.fillRect(3, 3, 8, 2);
  ctx.fillRect(3, 3, 2, 8);
  ctx.fillRect(53, 59, 8, 2);
  ctx.fillRect(59, 53, 2, 8);
}

/** Plafond blindé de bunker ('bunker_ceiling'). */
export function drawBunkerCeilingTexture(ctx) {
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  for (let y = 0; y < TEX_SIZE; y += 16) {
    ctx.fillStyle = PALETTE.tacticalNavy;
    ctx.fillRect(0, y + 2, TEX_SIZE, 12);
    ctx.fillStyle = PALETTE.kevlarSlate;
    ctx.fillRect(0, y + 2, TEX_SIZE, 2);
  }
  for (let x = 8; x < TEX_SIZE; x += 32) {
    ctx.fillStyle = PALETTE.gunmetalDeep;
    ctx.fillRect(x, 0, 8, TEX_SIZE);
    ctx.fillStyle = PALETTE.cyanBeacon;
    ctx.fillRect(x + 3, 18, 2, 2);
    ctx.fillRect(x + 3, 50, 2, 2);
  }
}

/** Paroi de laboratoire de confinement ('lab_wall') : panneaux clairs encrassés & conduites bio-acides. */
export function drawLabWallTexture(ctx) {
  const rand = createSeededRng(0x1ab099);
  ctx.fillStyle = PALETTE.darkSlate;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // Panneaux modulaires verticaux en alliage clair usé
  for (const px0 of [2, 34]) {
    for (let y = 4; y < 48; y++) {
      for (let x = px0; x < px0 + 28; x++) {
        const g = rand();
        ctx.fillStyle = g < 0.18 ? PALETTE.concreteGrey : g < 0.78 ? PALETTE.lightConcrete : PALETTE.bleachedStone;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = PALETTE.pureFlare;
    ctx.fillRect(px0, 4, 28, 1);
    ctx.fillStyle = PALETTE.gunmetalDeep;
    ctx.fillRect(px0, 48, 28, 2);
  }

  // Conduite horizontale pressurisée d'agent mutagène/acide (y = 52..59)
  ctx.fillStyle = PALETTE.necroticPurpleDark;
  ctx.fillRect(0, 51, TEX_SIZE, 10);
  ctx.fillStyle = PALETTE.spitterAcid;
  ctx.fillRect(0, 53, TEX_SIZE, 5);
  ctx.fillStyle = PALETTE.radioactiveLime;
  ctx.fillRect(0, 54, TEX_SIZE, 2);
  for (let bx = 6; bx < TEX_SIZE; bx += 16) {
    ctx.fillStyle = PALETTE.ironOre;
    ctx.fillRect(bx, 50, 4, 12);
    ctx.fillStyle = PALETTE.chromeHighlight;
    ctx.fillRect(bx + 1, 51, 2, 2);
  }

  // Suintements acides depuis un joint fissuré
  for (let sy = 0; sy < 14; sy++) {
    ctx.fillStyle = sy < 5 ? PALETTE.radioactiveLime : PALETTE.spitterAcid;
    ctx.fillRect(19 + (sy % 2), 36 + sy, 2, 1);
  }
}

/** Conteneur scellé biohazard ('bio_crate'). */
export function drawBioCrateTexture(ctx) {
  const rand = createSeededRng(0xb10c7a);
  ctx.fillStyle = PALETTE.tacticalNavy;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  for (let y = 4; y < TEX_SIZE - 4; y++) {
    for (let x = 4; x < TEX_SIZE - 4; x++) {
      ctx.fillStyle = rand() < 0.65 ? PALETTE.kevlarSlate : PALETTE.tacticalBlue;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Cadre métallique chromé
  ctx.fillStyle = PALETTE.ironOre;
  ctx.fillRect(0, 0, TEX_SIZE, 5);
  ctx.fillRect(0, TEX_SIZE - 5, TEX_SIZE, 5);
  ctx.fillRect(0, 0, 5, TEX_SIZE);
  ctx.fillRect(TEX_SIZE - 5, 0, 5, TEX_SIZE);
  ctx.fillStyle = PALETTE.chromeHighlight;
  ctx.fillRect(1, 1, TEX_SIZE - 2, 1);

  // Hublot central contenant un mutagène vert luminescent
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(18, 16, 28, 32);
  for (let y = 18; y < 46; y++) {
    for (let x = 20; x < 44; x++) {
      const dist = Math.hypot(x - 32, y - 32);
      ctx.fillStyle = dist < 5 ? PALETTE.toxicVapour : dist < 10 ? PALETTE.radioactiveLime : PALETTE.spitterAcid;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Barres de protection devant le hublot
  for (const bx of [25, 32, 39]) {
    ctx.fillStyle = PALETTE.gunmetalDeep;
    ctx.fillRect(bx, 16, 2, 32);
  }
}

/** Pilier de réacteur à anneaux énergétiques ('containment_pillar'). */
export function drawContainmentPillarTexture(ctx) {
  ctx.fillStyle = PALETTE.gunmetalDeep;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  for (let x = 6; x < 58; x++) {
    ctx.fillStyle = (x % 4 === 0) ? PALETTE.tacticalNavy : PALETTE.ironOre;
    ctx.fillRect(x, 0, 1, TEX_SIZE);
  }
  // Anneaux lumineux cyan et violet
  for (const [ry, colMain, colGlow] of [[10, PALETTE.tacticalBlue, PALETTE.cyanBeacon], [30, PALETTE.spitterViolet, PALETTE.mutagenPink], [50, PALETTE.tacticalBlue, PALETTE.cyanBeacon]]) {
    ctx.fillStyle = PALETTE.voidBlack;
    ctx.fillRect(0, ry - 1, TEX_SIZE, 8);
    ctx.fillStyle = colMain;
    ctx.fillRect(0, ry, TEX_SIZE, 6);
    ctx.fillStyle = colGlow;
    ctx.fillRect(0, ry + 2, TEX_SIZE, 2);
  }
}

/** Sol caillebotis de laboratoire au-dessus d'une cuve acide ('lab_floor'). */
export function drawLabFloorTexture(ctx) {
  ctx.fillStyle = PALETTE.toxicSlimeDark;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // Lueur acide sous la grille
  for (let y = 0; y < TEX_SIZE; y += 8) {
    for (let x = 0; x < TEX_SIZE; x += 8) {
      if (((x + y) >> 3) % 3 === 0) {
        ctx.fillStyle = PALETTE.spitterAcid;
        ctx.fillRect(x + 2, y + 2, 4, 4);
      }
    }
  }
  // Caillebotis métallique ajouré
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      if (x % 4 < 2 || y % 4 < 2) {
        ctx.fillStyle = (x % 32 === 0 || y % 32 === 0) ? PALETTE.chromeHighlight : PALETTE.gunmetalDeep;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

/** Plafond de dôme scientifique ('lab_ceiling'). */
export function drawLabCeilingTexture(ctx) {
  ctx.fillStyle = PALETTE.tacticalNavy;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  ctx.fillStyle = PALETTE.ironOre;
  ctx.fillRect(0, 28, TEX_SIZE, 8);
  ctx.fillRect(28, 0, 8, TEX_SIZE);
  ctx.fillStyle = PALETTE.spitterViolet;
  ctx.fillRect(0, 12, TEX_SIZE, 3);
  ctx.fillStyle = PALETTE.cyanBeacon;
  ctx.fillRect(31, 31, 2, 2);
}

/** Mur de fonderie infernale ('foundry_wall') : blocs de basalte calciné & veines en fusion. */
export function drawFoundryWallTexture(ctx) {
  const rand = createSeededRng(0xf004d2);
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // Joints incandescents en arrière-plan
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      ctx.fillStyle = rand() > 0.35 ? PALETTE.burntRust : PALETTE.muzzleAmber;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Gros blocs cyclopéens de fonte/basalte (4 rangées de 16 px)
  for (let row = 0; row < 4; row++) {
    const y0 = row * 16;
    const offX = (row % 2) * 16;
    for (let b = -1; b < 3; b++) {
      const bx = b * 32 + offX;
      for (let py = 1; py < 15; py++) {
        for (let px = 1; px < 31; px++) {
          const wx = (bx + px + TEX_SIZE * 2) % TEX_SIZE;
          const wy = y0 + py;
          if (py === 1) ctx.fillStyle = PALETTE.brickRust;
          else if (py === 14 || px === 30) ctx.fillStyle = PALETTE.ashBlack;
          else {
            const g = rand();
            ctx.fillStyle = g < 0.35 ? PALETTE.ashBlack : g < 0.78 ? PALETTE.charcoal : PALETTE.burntRust;
          }
          ctx.fillRect(wx, wy, 1, 1);
        }
      }
    }
  }

  // Veine de métal en fusion lézardant la paroi
  let vx = 20;
  for (let vy = 0; vy < TEX_SIZE; vy++) {
    vx = (vx + (vy % 3 === 0 ? 1 : (vy % 5 === 0 ? -1 : 0)) + TEX_SIZE) % TEX_SIZE;
    ctx.fillStyle = PALETTE.muzzleAmber;
    ctx.fillRect(vx, vy, 3, 1);
    ctx.fillStyle = PALETTE.flashYellow;
    ctx.fillRect((vx + 1) % TEX_SIZE, vy, 1, 1);
  }
}

/** Coffre de fonderie en fer rouillé ('slag_crate'). */
export function drawSlagCrateTexture(ctx) {
  const rand = createSeededRng(0x51a6c7);
  ctx.fillStyle = PALETTE.burntRust;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  for (let y = 5; y < TEX_SIZE - 5; y++) {
    for (let x = 5; x < TEX_SIZE - 5; x++) {
      const g = rand();
      ctx.fillStyle = g < 0.3 ? PALETTE.burntRust : g < 0.75 ? PALETTE.brickRust : PALETTE.orangeRust;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Grille de ventilation rougeoyante au centre
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(16, 18, 32, 28);
  for (let gy = 21; gy <= 43; gy += 4) {
    ctx.fillStyle = PALETTE.muzzleAmber;
    ctx.fillRect(18, gy, 28, 2);
    ctx.fillStyle = PALETTE.flashYellow;
    ctx.fillRect(22, gy, 20, 1);
  }
  // Armature en fonte noire rivetée
  ctx.fillStyle = PALETTE.ashBlack;
  ctx.fillRect(0, 0, TEX_SIZE, 5);
  ctx.fillRect(0, TEX_SIZE - 5, TEX_SIZE, 5);
  ctx.fillRect(0, 0, 5, TEX_SIZE);
  ctx.fillRect(TEX_SIZE - 5, 0, 5, TEX_SIZE);
  for (let r = 6; r < 58; r += 12) {
    ctx.fillStyle = PALETTE.copperOchre;
    ctx.fillRect(r, 2, 2, 2);
    ctx.fillRect(r, 60, 2, 2);
  }
}

/** Monolithe de basalte et scorie ardente ('obsidian_pillar'). */
export function drawObsidianPillarTexture(ctx) {
  const rand = createSeededRng(0x0b51d1);
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const g = rand();
      ctx.fillStyle = g < 0.4 ? PALETTE.ashBlack : g < 0.85 ? PALETTE.deepCharcoal : PALETTE.driedBlood;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Fissures verticales incandescentes
  for (const fx of [14, 34, 50]) {
    let cx = fx;
    for (let y = 0; y < TEX_SIZE; y++) {
      if (y % 4 === 0) cx += (rand() > 0.5 ? 1 : -1);
      const wx = (cx + TEX_SIZE) % TEX_SIZE;
      ctx.fillStyle = PALETTE.goreCrimson;
      ctx.fillRect(wx, y, 3, 1);
      ctx.fillStyle = PALETTE.brassYellow;
      ctx.fillRect((wx + 1) % TEX_SIZE, y, 1, 1);
    }
  }
}

/** Pavés de fonderie braisés ('foundry_floor'). */
export function drawFoundryFloorTexture(ctx) {
  const rand = createSeededRng(0xf0f100);
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const g = rand();
      ctx.fillStyle = g < 0.35 ? PALETTE.ashBlack : g < 0.78 ? PALETTE.charcoal : PALETTE.darkMud;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Joints incandescents entre dalles 32x32
  for (const j of [0, 32]) {
    ctx.fillStyle = PALETTE.goreCrimson;
    ctx.fillRect(j, 0, 2, TEX_SIZE);
    ctx.fillRect(0, j, TEX_SIZE, 2);
    ctx.fillStyle = PALETTE.muzzleAmber;
    ctx.fillRect(j, 0, 1, TEX_SIZE);
    ctx.fillRect(0, j, TEX_SIZE, 1);
  }
}

/** Plafond de fonderie enfumé ('foundry_ceiling'). */
export function drawFoundryCeilingTexture(ctx) {
  ctx.fillStyle = PALETTE.voidBlack;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  for (let y = 4; y < TEX_SIZE; y += 16) {
    ctx.fillStyle = PALETTE.gunpowderBlack;
    ctx.fillRect(0, y, TEX_SIZE, 8);
    ctx.fillStyle = PALETTE.burntRust;
    ctx.fillRect(0, y, TEX_SIZE, 2);
  }
  ctx.fillStyle = PALETTE.muzzleAmber;
  ctx.fillRect(28, 28, 8, 8);
  ctx.fillStyle = PALETTE.flashYellow;
  ctx.fillRect(30, 30, 4, 4);
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. FABRIQUE DE TEXTURE THREE.JS & PREVIEW
// ─────────────────────────────────────────────────────────────────────────────

export const WORLD_TEXTURE_IDS = Object.freeze([
  'wall', 'crate', 'concrete', 'floor', 'ceiling',
  'bunker_wall', 'ammo_crate', 'steel_pillar', 'bunker_floor', 'bunker_ceiling',
  'lab_wall', 'bio_crate', 'containment_pillar', 'lab_floor', 'lab_ceiling',
  'foundry_wall', 'slag_crate', 'obsidian_pillar', 'foundry_floor', 'foundry_ceiling',
]);

/**
 * Dessine la texture pixel art 64×64 sur un canvas selon le type demandé.
 * @param {string} kind Identifiant de texture (voir `WORLD_TEXTURE_IDS`)
 * @returns {HTMLCanvasElement}
 */
export function createWorldTextureCanvas(kind) {
  const { canvas, ctx } = createCanvas();

  switch (kind) {
    case 'wall': drawWallTexture(ctx); break;
    case 'crate': drawCrateTexture(ctx); break;
    case 'concrete': drawConcreteTexture(ctx); break;
    case 'floor': drawFloorTexture(ctx); break;
    case 'ceiling': drawCeilingTexture(ctx); break;

    case 'bunker_wall': drawBunkerWallTexture(ctx); break;
    case 'ammo_crate': drawAmmoCrateTexture(ctx); break;
    case 'steel_pillar': drawSteelPillarTexture(ctx); break;
    case 'bunker_floor': drawBunkerFloorTexture(ctx); break;
    case 'bunker_ceiling': drawBunkerCeilingTexture(ctx); break;

    case 'lab_wall': drawLabWallTexture(ctx); break;
    case 'bio_crate': drawBioCrateTexture(ctx); break;
    case 'containment_pillar': drawContainmentPillarTexture(ctx); break;
    case 'lab_floor': drawLabFloorTexture(ctx); break;
    case 'lab_ceiling': drawLabCeilingTexture(ctx); break;

    case 'foundry_wall': drawFoundryWallTexture(ctx); break;
    case 'slag_crate': drawSlagCrateTexture(ctx); break;
    case 'obsidian_pillar': drawObsidianPillarTexture(ctx); break;
    case 'foundry_floor': drawFoundryFloorTexture(ctx); break;
    case 'foundry_ceiling': drawFoundryCeilingTexture(ctx); break;

    default:
      drawConcreteTexture(ctx);
      break;
  }

  return canvas;
}

/**
 * Crée et configure une texture Three.js pixel art optimisée pour l'environnement.
 * Rendu net sans mipmaps, NearestFilter, et RepeatWrapping.
 * @param {string} kind
 * @returns {THREE.CanvasTexture}
 */
export function createWorldTexture(kind) {
  const canvas = createWorldTextureCanvas(kind);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}
