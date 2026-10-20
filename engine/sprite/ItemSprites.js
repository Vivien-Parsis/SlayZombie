import * as THREE from 'three';
import { PALETTE } from '../src/core/Palette.js';

/**
 * Helper de tracé pixel art.
 */
function px(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w, h);
}

// ───────────────────────────── 1. Items & Munitions au sol (32×32 px) ─────────────────────────────

function drawMedkit(ctx) {
  // Ombre portée au sol
  px(ctx, 4, 27, 24, 3, 'rgba(0, 0, 0, 0.35)');

  // Boîtier principal de la mallette médicale (x: 4..27, y: 7..26)
  px(ctx, 4, 7, 24, 20, PALETTE.charcoal);
  px(ctx, 5, 8, 22, 18, PALETTE.bleachedStone);
  px(ctx, 6, 9, 20, 16, PALETTE.parchmentWhite);

  // Poignée supérieure métallique
  px(ctx, 11, 4, 10, 3, PALETTE.deepCharcoal);
  px(ctx, 13, 5, 6, 2, PALETTE.coldSteel);

  // Fermoirs métalliques latéraux
  px(ctx, 7, 16, 2, 4, PALETTE.ironOre);
  px(ctx, 23, 16, 2, 4, PALETTE.ironOre);

  // Croix rouge médicale vive au centre
  px(ctx, 13, 11, 6, 12, PALETTE.arterialRed);
  px(ctx, 14, 12, 4, 10, PALETTE.vitalCarmine);
  px(ctx, 10, 14, 12, 6, PALETTE.arterialRed);
  px(ctx, 11, 15, 10, 4, PALETTE.vitalCarmine);

  // Reflet de brillance supérieur
  px(ctx, 6, 9, 8, 2, PALETTE.pureFlare);
}

function drawHelmet(ctx) {
  // Ombre portée au sol
  px(ctx, 4, 26, 24, 4, 'rgba(0, 0, 0, 0.35)');

  // Calotte du casque kevlar tactique
  px(ctx, 6, 8, 20, 16, PALETTE.ashBlack);
  px(ctx, 7, 9, 18, 14, PALETTE.tacticalNavy);
  px(ctx, 8, 10, 16, 11, PALETTE.kevlarSlate);
  px(ctx, 10, 10, 11, 4, PALETTE.tacticalBlue);

  // Visière frontale / bandeau sensoriel
  px(ctx, 7, 17, 18, 4, PALETTE.ashBlack);
  px(ctx, 9, 18, 14, 2, PALETTE.cyanBeacon);
  px(ctx, 12, 18, 6, 1, PALETTE.pureFlare); // reflet optique

  // Protège-oreilles et jugulaire inférieure
  px(ctx, 5, 15, 3, 7, PALETTE.tacticalNavy);
  px(ctx, 24, 15, 3, 7, PALETTE.tacticalNavy);
  px(ctx, 10, 23, 12, 2, PALETTE.deepCharcoal);
}

function drawVest(ctx) {
  // Ombre portée au sol
  px(ctx, 4, 27, 24, 3, 'rgba(0, 0, 0, 0.35)');

  // Silhouette du gilet pare-balles lourd
  px(ctx, 5, 6, 22, 21, PALETTE.ashBlack);
  px(ctx, 6, 7, 20, 19, PALETTE.tacticalNavy);
  px(ctx, 7, 8, 18, 17, PALETTE.kevlarSlate);

  // Échancrure du col
  px(ctx, 12, 6, 8, 4, PALETTE.voidBlack);

  // Plaque balistique céramique centrale
  px(ctx, 9, 12, 14, 11, PALETTE.tacticalNavy);
  px(ctx, 10, 13, 12, 9, PALETTE.tacticalBlue);
  px(ctx, 11, 14, 10, 4, PALETTE.cyanBeacon);

  // Sangles d'ajustement latérales
  px(ctx, 4, 14, 3, 3, PALETTE.deepCharcoal);
  px(ctx, 4, 19, 3, 3, PALETTE.deepCharcoal);
  px(ctx, 25, 14, 3, 3, PALETTE.deepCharcoal);
  px(ctx, 25, 19, 3, 3, PALETTE.deepCharcoal);
}

function drawAmmoBullets(ctx) {
  // Ombre portée au sol
  px(ctx, 3, 26, 26, 4, 'rgba(0, 0, 0, 0.35)');

  // Boîte métallique militaire ouverte (x: 4..27, y: 12..25)
  px(ctx, 4, 13, 24, 13, PALETTE.ashBlack);
  px(ctx, 5, 14, 22, 11, PALETTE.putridFleshDark);
  px(ctx, 6, 15, 20, 9, PALETTE.necroticOlive);
  px(ctx, 5, 23, 22, 2, PALETTE.darkSlate); // rebord métal

  // Rangées de cartouches en laiton étincelantes
  // Balle 1
  px(ctx, 8, 9, 3, 9, PALETTE.brassYellow);
  px(ctx, 8, 7, 3, 2, PALETTE.copperOchre); // ogive cuivre
  px(ctx, 9, 10, 1, 7, PALETTE.flashYellow); // reflet
  // Balle 2
  px(ctx, 12, 8, 3, 10, PALETTE.brassYellow);
  px(ctx, 12, 6, 3, 2, PALETTE.copperOchre);
  px(ctx, 13, 9, 1, 8, PALETTE.flashYellow);
  // Balle 3
  px(ctx, 16, 7, 3, 11, PALETTE.brassYellow);
  px(ctx, 16, 5, 3, 2, PALETTE.copperOchre);
  px(ctx, 17, 8, 1, 9, PALETTE.flashYellow);
  // Balle 4
  px(ctx, 20, 9, 3, 9, PALETTE.brassYellow);
  px(ctx, 20, 7, 3, 2, PALETTE.copperOchre);
  px(ctx, 21, 10, 1, 7, PALETTE.flashYellow);
}

function drawAmmoShells(ctx) {
  // Ombre portée au sol
  px(ctx, 3, 26, 26, 4, 'rgba(0, 0, 0, 0.35)');

  // Boîte de cartouches calibre 12 (x: 4..27, y: 11..25)
  px(ctx, 4, 12, 24, 14, PALETTE.ashBlack);
  px(ctx, 5, 13, 22, 12, PALETTE.burntRust);
  px(ctx, 6, 14, 20, 10, PALETTE.brickRust);

  // 3 grosses cartouches de fusil à pompe rouges côte à côte
  // Cartouche 1
  px(ctx, 7, 9, 5, 12, PALETTE.arterialRed);
  px(ctx, 8, 10, 2, 10, PALETTE.vitalCarmine);
  px(ctx, 7, 18, 5, 4, PALETTE.brassYellow); // culot laiton
  px(ctx, 8, 19, 3, 2, PALETTE.flashYellow);
  // Cartouche 2
  px(ctx, 13, 7, 5, 14, PALETTE.arterialRed);
  px(ctx, 14, 8, 2, 12, PALETTE.vitalCarmine);
  px(ctx, 13, 18, 5, 4, PALETTE.brassYellow);
  px(ctx, 14, 19, 3, 2, PALETTE.flashYellow);
  // Cartouche 3
  px(ctx, 19, 9, 5, 12, PALETTE.arterialRed);
  px(ctx, 20, 10, 2, 10, PALETTE.vitalCarmine);
  px(ctx, 19, 18, 5, 4, PALETTE.brassYellow);
  px(ctx, 20, 19, 3, 2, PALETTE.flashYellow);
}

function drawAmmoRockets(ctx) {
  // Ombre portée au sol
  px(ctx, 3, 26, 26, 4, 'rgba(0, 0, 0, 0.35)');

  // Caisse d'armement militaire
  px(ctx, 4, 14, 24, 12, PALETTE.ashBlack);
  px(ctx, 5, 15, 22, 10, PALETTE.darkMud);
  px(ctx, 6, 16, 20, 8, PALETTE.barricadeWood);

  // Corps de roquette explosive lourd
  px(ctx, 12, 10, 8, 14, PALETTE.ironOre);
  px(ctx, 13, 11, 6, 12, PALETTE.coldSteel);

  // Ogive conique avant orange/rouge
  px(ctx, 11, 7, 10, 5, PALETTE.orangeRust);
  px(ctx, 12, 8, 8, 3, PALETTE.brickRust);
  px(ctx, 13, 4, 6, 4, PALETTE.vitalCarmine);
  px(ctx, 14, 3, 4, 2, PALETTE.flashYellow);
  px(ctx, 15, 2, 2, 1, PALETTE.pureFlare); // détonateur

  // Ailerons stabilisateurs arrière
  px(ctx, 8, 21, 16, 3, PALETTE.gunmetalDeep);
  px(ctx, 10, 20, 12, 2, PALETTE.coldSteel);
}

/**
 * Crée la texture Three.js d'un item au sol (32×32 px).
 * @param {'medkit'|'helmet'|'vest'|'ammo_bullets'|'ammo_shells'|'ammo_rockets'} id
 * @returns {THREE.CanvasTexture}
 */
export function createItemDropTexture(id) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  switch (id) {
    case 'medkit':
      drawMedkit(ctx);
      break;
    case 'helmet':
      drawHelmet(ctx);
      break;
    case 'vest':
      drawVest(ctx);
      break;
    case 'ammo_bullets':
      drawAmmoBullets(ctx);
      break;
    case 'ammo_shells':
      drawAmmoShells(ctx);
      break;
    case 'ammo_rockets':
      drawAmmoRockets(ctx);
      break;
    default:
      drawMedkit(ctx);
      break;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

// ───────────────────────────── 2. Boosts au sol & Icônes (32×32 px) ─────────────────────────────

/**
 * Dessine le symbole spécifique d'un boost.
 */
function drawBoostSymbol(ctx, id) {
  switch (id) {
    case 'speed': {
      // Éclair fulgurant cyan
      px(ctx, 16, 8, 4, 4, PALETTE.pureFlare);
      px(ctx, 14, 11, 5, 4, PALETTE.cyanBeacon);
      px(ctx, 12, 14, 7, 3, PALETTE.cyanBeacon);
      px(ctx, 15, 16, 5, 3, PALETTE.pureFlare);
      px(ctx, 13, 19, 4, 4, PALETTE.cyanBeacon);
      px(ctx, 11, 23, 4, 3, PALETTE.tacticalBlue);
      break;
    }
    case 'damage': {
      // Cible / Poing d'impact explosif ambre
      px(ctx, 12, 9, 8, 4, PALETTE.muzzleAmber);
      px(ctx, 10, 12, 12, 8, PALETTE.muzzleAmber);
      px(ctx, 13, 13, 6, 6, PALETTE.brassYellow);
      px(ctx, 14, 14, 4, 4, PALETTE.flashYellow);
      px(ctx, 15, 15, 2, 2, PALETTE.pureFlare);
      // Étincelles radiales
      px(ctx, 8, 15, 2, 2, PALETTE.flashYellow);
      px(ctx, 22, 15, 2, 2, PALETTE.flashYellow);
      px(ctx, 15, 7, 2, 2, PALETTE.flashYellow);
      px(ctx, 15, 23, 2, 2, PALETTE.flashYellow);
      break;
    }
    case 'infiniteAmmo': {
      // Symbole Infini doré (∞)
      px(ctx, 9, 13, 5, 6, PALETTE.brassYellow);
      px(ctx, 18, 13, 5, 6, PALETTE.brassYellow);
      px(ctx, 13, 14, 6, 4, PALETTE.flashYellow);
      px(ctx, 10, 14, 3, 4, PALETTE.pureFlare);
      px(ctx, 19, 14, 3, 4, PALETTE.pureFlare);
      // Évidement des deux boucles
      px(ctx, 11, 15, 1, 2, PALETTE.ashBlack);
      px(ctx, 20, 15, 1, 2, PALETTE.ashBlack);
      break;
    }
    case 'invincibility': {
      // Bouclier / Crâne d'énergie mutagène violet
      px(ctx, 11, 8, 10, 4, PALETTE.mutagenPink);
      px(ctx, 9, 11, 14, 8, PALETTE.mutagenPink);
      px(ctx, 11, 14, 10, 7, PALETTE.bruisedViolet);
      px(ctx, 13, 19, 6, 4, PALETTE.mutagenPink);
      px(ctx, 14, 21, 4, 3, PALETTE.pureFlare); // pointe inférieure
      // Yeux de protection lumineux
      px(ctx, 12, 13, 2, 3, PALETTE.pureFlare);
      px(ctx, 18, 13, 2, 3, PALETTE.pureFlare);
      break;
    }
    case 'regen': {
      // Cœur / Croix bio-luminescente verte
      px(ctx, 14, 8, 4, 16, PALETTE.spitterAcid);
      px(ctx, 8, 14, 16, 4, PALETTE.spitterAcid);
      px(ctx, 14, 10, 4, 12, PALETTE.radioactiveLime);
      px(ctx, 10, 14, 12, 4, PALETTE.radioactiveLime);
      px(ctx, 15, 13, 2, 6, PALETTE.toxicVapour);
      px(ctx, 13, 15, 6, 2, PALETTE.toxicVapour);
      px(ctx, 15, 15, 2, 2, PALETTE.pureFlare); // cœur lumineux
      break;
    }
    default: {
      px(ctx, 12, 12, 8, 8, PALETTE.flashYellow);
      break;
    }
  }
}

/**
 * Crée la texture Three.js d'un boost au sol (32×32 px).
 * Capsule bio-stasis holographique avec halo extérieur et symbole d'énergie.
 * @param {'speed'|'damage'|'infiniteAmmo'|'invincibility'|'regen'} id
 * @param {object} [config]
 * @returns {THREE.CanvasTexture}
 */
export function createBoostDropTexture(id, config = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const colHex = config.color || '#fff';

  // Halo extérieur pulsant
  ctx.fillStyle = colHex;
  ctx.globalAlpha = 0.22;
  ctx.fillRect(4, 4, 24, 24);
  ctx.fillRect(6, 2, 20, 28);
  ctx.fillRect(2, 6, 28, 20);
  ctx.globalAlpha = 1.0;

  // Corps de la capsule cylindrique métallique
  px(ctx, 7, 5, 18, 22, PALETTE.ashBlack);
  px(ctx, 8, 6, 16, 20, PALETTE.voidBlack);

  // Couvercles d'acier renforcés (haut & bas)
  px(ctx, 8, 4, 16, 3, PALETTE.ironOre);
  px(ctx, 10, 3, 12, 2, PALETTE.coldSteel);
  px(ctx, 8, 25, 16, 3, PALETTE.ironOre);
  px(ctx, 10, 27, 12, 2, PALETTE.coldSteel);

  // Tube de verre avec liquide énergétique
  px(ctx, 9, 7, 14, 18, PALETTE.deepCharcoal);

  // Symbole lumineux du boost
  drawBoostSymbol(ctx, id);

  // Reflet vertical sur le verre de la capsule
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(10, 7, 2, 18);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

/**
 * Dessine l'icône 24×24 ou 32×32 d'un boost pour le HUD.
 * @param {HTMLCanvasElement|CanvasRenderingContext2D} target
 * @param {'speed'|'damage'|'infiniteAmmo'|'invincibility'|'regen'} id
 * @param {number} size
 */
export function renderBoostHudIcon(target, id, size = 32) {
  const ctx = target.getContext ? target.getContext('2d') : target;
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  px(ctx, 0, 0, size, size, PALETTE.ashBlack);
  px(ctx, 1, 1, size - 2, size - 2, PALETTE.voidBlack);
  drawBoostSymbol(ctx, id);
}
