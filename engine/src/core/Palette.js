/**
 * Module officiel de la Palette SZ-48 (SlayZombie Master Palette - 48 couleurs).
 * Référence unique du pixel art pour l'ensemble des systèmes visuels du moteur.
 * Zéro lissage, contraste garanti, cohérence rétro post-apocalyptique.
 */

export const PALETTE = Object.freeze({
  // I. Ténèbres & Ombres (Darks & Outlines)
  voidBlack: '#070605',
  ashBlack: '#120f0d',
  deepCharcoal: '#1c1815',
  charcoal: '#2b2520',

  // II. Béton, Roc & Asphalte (Urban Concrete & Slate)
  darkSlate: '#3b3834',
  concreteGrey: '#55514a',
  lightConcrete: '#7c766d',
  bleachedStone: '#a8a195',

  // III. Acier, Métal Froid & Armes (Gunmetal & Cold Steel)
  gunmetalDeep: '#23282e',
  ironOre: '#3d4650',
  coldSteel: '#637080',
  chromeHighlight: '#9ab0c8',

  // IV. Terre, Bois Brûlé & Cuir (Earth, Wood & Leather)
  darkMud: '#2a1c12',
  barricadeWood: '#4e3422',
  dryEarth: '#734e32',
  weatheredPlank: '#9e6e47',

  // V. Rouille, Mortier & Brique (Rust, Mortar & Brick)
  burntRust: '#441810',
  brickRust: '#6e2c1a',
  orangeRust: '#a04724',
  copperOchre: '#cf6e38',

  // VI. Chair Zombie & Décomposition (Undead Decay)
  putridFleshDark: '#253322',
  necroticOlive: '#405638',
  sicklyMoss: '#5c7b50',
  bileHighlight: '#85a973',

  // VII. Toxine, Acide & Cracheur (Spitter Acid & Biohazard)
  toxicSlimeDark: '#1f3810',
  spitterAcid: '#3da61c',
  radioactiveLime: '#6ae624',
  toxicVapour: '#abff60',

  // VIII. Mutants, Violet & Mutagène (Mutants & Invincibility)
  necroticPurpleDark: '#261630',
  spitterViolet: '#4d2d61',
  bruisedViolet: '#794a96',
  mutagenPink: '#b274db',

  // IX. Sang, Organes & Boss Goliath (Gore & Goliath Boss)
  driedBlood: '#330707',
  goreCrimson: '#690f0f',
  arterialRed: '#a81a1a',
  vitalCarmine: '#eb2828',

  // X. Flammes, Soufre & Munitions (Fire, Amber & Explosions)
  gunpowderBlack: '#301a08',
  muzzleAmber: '#c75516',
  brassYellow: '#e09b19',
  flashYellow: '#ffd23f',

  // XI. Blindage, Kevlar & Tactique (Armor & Tactical Blue)
  tacticalNavy: '#101e2b',
  kevlarSlate: '#23425e',
  tacticalBlue: '#3e76a6',
  cyanBeacon: '#6bb7f5',

  // XII. Interface, HUD & Témoins (HUD, Terminal & Flare)
  terminalDark: '#0d1710',
  terminalGreen: '#36c968',
  parchmentWhite: '#ded5c5',
  pureFlare: '#fffef8'
});

/**
 * Rampes chromatiques thématiques de 4 teintes ordonnées de l'ombre au reflet le plus vif.
 */
export const PALETTE_RAMPS = Object.freeze({
  dark: [PALETTE.voidBlack, PALETTE.ashBlack, PALETTE.deepCharcoal, PALETTE.charcoal],
  concrete: [PALETTE.darkSlate, PALETTE.concreteGrey, PALETTE.lightConcrete, PALETTE.bleachedStone],
  steel: [PALETTE.gunmetalDeep, PALETTE.ironOre, PALETTE.coldSteel, PALETTE.chromeHighlight],
  wood: [PALETTE.darkMud, PALETTE.barricadeWood, PALETTE.dryEarth, PALETTE.weatheredPlank],
  rust: [PALETTE.burntRust, PALETTE.brickRust, PALETTE.orangeRust, PALETTE.copperOchre],
  zombie: [PALETTE.putridFleshDark, PALETTE.necroticOlive, PALETTE.sicklyMoss, PALETTE.bileHighlight],
  acid: [PALETTE.toxicSlimeDark, PALETTE.spitterAcid, PALETTE.radioactiveLime, PALETTE.toxicVapour],
  mutant: [PALETTE.necroticPurpleDark, PALETTE.spitterViolet, PALETTE.bruisedViolet, PALETTE.mutagenPink],
  blood: [PALETTE.driedBlood, PALETTE.goreCrimson, PALETTE.arterialRed, PALETTE.vitalCarmine],
  fire: [PALETTE.gunpowderBlack, PALETTE.muzzleAmber, PALETTE.brassYellow, PALETTE.flashYellow],
  armor: [PALETTE.tacticalNavy, PALETTE.kevlarSlate, PALETTE.tacticalBlue, PALETTE.cyanBeacon],
  ui: [PALETTE.terminalDark, PALETTE.terminalGreen, PALETTE.parchmentWhite, PALETTE.pureFlare]
});

/**
 * Résolutions standard par catégorie d'asset dans SlayZombie.
 */
export const ASSET_RESOLUTIONS = Object.freeze({
  mob: { width: 64, height: 64, sheetWidth: 256, sheetHeight: 192, cols: 4, rows: 3 },
  texture: { width: 64, height: 64 },
  weaponFps: { width: 64, height: 64 },
  hudIcon: { width: 32, height: 32 },
  groundDrop: { width: 32, height: 32 },
  fxSmall: { width: 16, height: 16 },
  fxLarge: { width: 32, height: 32 }
});
