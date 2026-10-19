import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Palette du SVG
const colors = {
  frame: [0xC3, 0xC6, 0xC8, 0xFF], // #C3C6C8
  blueDark: [0x00, 0x5F, 0xAD, 0xFF], // #005FAD
  blueBright: [0x00, 0x71, 0xCE, 0xFF], // #0071CE
  blueLight: [0x5E, 0x96, 0xDC, 0xFF], // #5E96DC
  blueMuted: [0x4F, 0x7F, 0xBA, 0xFF], // #4F7FBA
  greenBright: [0x00, 0xBD, 0x5E, 0xFF], // #00BD5E
  greenDark: [0x00, 0x96, 0x38, 0xFF], // #009638
  transparent: [0, 0, 0, 0],
};

// Grille 6 colonnes x 4 lignes
const grid = [
  // Ligne 0
  [colors.blueDark, colors.blueBright, colors.blueLight, colors.blueBright, colors.blueDark, colors.blueBright],
  // Ligne 1
  [colors.blueMuted, colors.blueDark, colors.blueBright, colors.greenBright, colors.blueMuted, colors.blueDark],
  // Ligne 2
  [colors.greenBright, colors.blueLight, colors.greenBright, colors.greenDark, colors.greenBright, colors.blueLight],
  // Ligne 3
  [colors.greenBright, colors.greenDark, colors.greenDark, colors.greenBright, colors.greenBright, colors.greenDark],
];

// Table CRC32
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function makeChunk(type, data) {
  const len = data.length;
  const buf = Buffer.alloc(8 + len + 4);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4, 4, 'ascii');
  data.copy(buf, 8);
  const typeAndData = buf.subarray(4, 8 + len);
  const crcVal = crc32(typeAndData);
  buf.writeUInt32BE(crcVal, 8 + len);
  return buf;
}

function renderRgba(size) {
  // Le viewBox est 374x374
  // Échelle 14x14 blocs (chaque bloc = 26.714)
  // Cadre gris : x de 0 à 374 (0 à 14 blocs), y de 53.43 à 320.57 (2 à 12 blocs)
  // Pixels : x de 1 à 13 blocs (6 colonnes de 2 blocs), y de 3 à 11 blocs (4 lignes de 2 blocs)
  const img = Buffer.alloc(size * size * 4);

  for (let py = 0; py < size; py++) {
    const ny = (py + 0.5) / size * 14; // coordonnée en blocs de 0 à 14
    for (let px = 0; px < size; px++) {
      const nx = (px + 0.5) / size * 14; // coordonnée en blocs de 0 à 14
      let color = colors.transparent;

      // Est-on dans le rectangle gris (y entre 2 et 12, x entre 0 et 14) ?
      if (ny >= 2 && ny < 12 && nx >= 0 && nx < 14) {
        // Est-on dans la grille de pixels (x entre 1 et 13, y entre 3 et 11) ?
        if (nx >= 1 && nx < 13 && ny >= 3 && ny < 11) {
          const col = Math.floor((nx - 1) / 2);
          const row = Math.floor((ny - 3) / 2);
          const clampedCol = Math.max(0, Math.min(5, col));
          const clampedRow = Math.max(0, Math.min(3, row));
          color = grid[clampedRow][clampedCol];
        } else {
          color = colors.frame;
        }
      }

      const idx = (py * size + px) * 4;
      img[idx] = color[0];
      img[idx + 1] = color[1];
      img[idx + 2] = color[2];
      img[idx + 3] = color[3];
    }
  }
  return img;
}

function createPng(size) {
  const rgba = renderRgba(size);
  const rawScanlines = Buffer.alloc(size * (1 + size * 4));
  let srcOffset = 0;
  let dstOffset = 0;

  for (let y = 0; y < size; y++) {
    rawScanlines[dstOffset++] = 0; // Filter: None
    rgba.copy(rawScanlines, dstOffset, srcOffset, srcOffset + size * 4);
    dstOffset += size * 4;
    srcOffset += size * 4;
  }

  const compressed = zlib.deflateSync(rawScanlines, { level: 9 });

  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(size, 0);
  ihdrData.writeUInt32BE(size, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  const ihdrChunk = makeChunk('IHDR', ihdrData);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createIco(pngBuffers, sizes) {
  const count = pngBuffers.length;
  const headerLen = 6;
  const dirEntryLen = 16;
  const header = Buffer.alloc(headerLen);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(count, 4);

  const dirEntries = [];
  let currentOffset = headerLen + dirEntryLen * count;

  for (let i = 0; i < count; i++) {
    const size = sizes[i];
    const data = pngBuffers[i];
    const entry = Buffer.alloc(dirEntryLen);
    entry[0] = size >= 256 ? 0 : size; // Width
    entry[1] = size >= 256 ? 0 : size; // Height
    entry[2] = 0; // Palette count
    entry[3] = 0; // Reserved
    entry.writeUInt16LE(1, 4); // Color planes
    entry.writeUInt16LE(32, 6); // Bits per pixel
    entry.writeUInt32LE(data.length, 8); // Image size in bytes
    entry.writeUInt32LE(currentOffset, 12); // Offset
    dirEntries.push(entry);
    currentOffset += data.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers]);
}

// Génération
const sizes = [16, 32, 48, 64, 128, 256];
const pngBuffers = sizes.map(s => createPng(s));
const icoBuffer = createIco(pngBuffers, sizes);
const png256 = pngBuffers[pngBuffers.length - 1];

// Dossier cible unique : public/
const publicDir = path.join(rootDir, 'public');
fs.mkdirSync(publicDir, { recursive: true });

// Copier le SVG original
const sourceSvg = path.join(rootDir, 'engine', 'assets', 'image', 'icon.svg');
const destPublicSvg = path.join(publicDir, 'icon.svg');
fs.copyFileSync(sourceSvg, destPublicSvg);

// Écrire les icônes dans public/
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
fs.writeFileSync(path.join(publicDir, 'icon.ico'), icoBuffer);
fs.writeFileSync(path.join(publicDir, 'icon.png'), png256);

console.log('Icon assets generated in public/:');
console.log(' - public/icon.svg');
console.log(' - public/favicon.ico');
console.log(' - public/icon.ico');
console.log(' - public/icon.png');
