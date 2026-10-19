import * as THREE from 'three';
import { ConfigError } from '../core/ConfigLoader.js';

/** Caractères réservés de la grille ASCII. */
const CH_WALL = '#';
const CH_FLOOR = '.';
const CH_PLAYER = 'P';
const CH_MOB = 'M';

/** Résolution des textures placeholders générées (pixel art net, remplacées en phase 8). */
const TEX_SIZE = 64;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Dessine une texture pixel art procédurale 64×64 (placeholder). */
function makeTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEX_SIZE;
  const ctx = canvas.getContext('2d');
  const rand = rng(kind.length * 977 + kind.charCodeAt(0));
  const px = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const shade = (base, amt) => {
    const n = parseInt(base.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, v + amt));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  };
  const noise = (base, amount, step = 2) => {
    for (let y = 0; y < TEX_SIZE; y += step) {
      for (let x = 0; x < TEX_SIZE; x += step) {
        px(x, y, step, step, shade(base, Math.round((rand() - 0.5) * amount)));
      }
    }
  };

  switch (kind) {
    case 'wall': {
      px(0, 0, TEX_SIZE, TEX_SIZE, '#2a221c');
      for (let row = 0; row < 8; row++) {
        const offset = row % 2 ? 8 : 0;
        for (let col = -1; col < 4; col++) {
          const x = col * 16 + offset;
          px(x + 1, row * 8 + 1, 14, 6, shade('#6a5646', Math.round((rand() - 0.5) * 36)));
        }
      }
      break;
    }
    case 'crate': {
      noise('#6b4a2b', 26);
      px(0, 0, TEX_SIZE, 4, '#3a2815');
      px(0, TEX_SIZE - 4, TEX_SIZE, 4, '#3a2815');
      px(0, 0, 4, TEX_SIZE, '#3a2815');
      px(TEX_SIZE - 4, 0, 4, TEX_SIZE, '#3a2815');
      for (let i = 4; i < TEX_SIZE - 4; i += 2) {
        px(i, i, 2, 2, '#3a2815');
        px(TEX_SIZE - 4 - i, i, 2, 2, '#3a2815');
      }
      break;
    }
    case 'concrete': {
      noise('#55514a', 24);
      for (let i = 0; i < 6; i++) px(Math.floor(rand() * 60), Math.floor(rand() * 60), 3 + Math.floor(rand() * 8), 2, '#2c2a26');
      px(0, 0, TEX_SIZE, 2, '#3a3834');
      break;
    }
    case 'floor': {
      noise('#3a342c', 22);
      px(0, 0, TEX_SIZE, 1, '#25201b');
      px(0, 0, 1, TEX_SIZE, '#25201b');
      break;
    }
    default: {
      noise('#2a2622', 16);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

/**
 * Monde 3D généré depuis le JSON d'une carte :
 *  - grille ASCII : `#` mur, `.` sol, `P` départ joueur, `M` spawn mob, autres caractères = obstacles
 *    déclarés dans `obstacles` (hauteur variable)
 *  - sol, plafond, murs/obstacles (`InstancedMesh` regroupés par hauteur), brouillard, éclairage
 *
 * Coordonnées monde : cellule (col, row) → centre (x, z) = ((col+.5)·cellSize, (row+.5)·cellSize).
 */
export class GameMap {
  /**
   * @param {object} data Carte validée (voir `MAP_SCHEMA`)
   * @param {string} [file] Libellé du fichier pour les messages d'erreur
   */
  constructor(data, file = 'engine/maps/arena1.json') {
    this.data = data;
    this.name = data.name;
    this.cellSize = data.cellSize;
    this.wallHeight = data.wallHeight;
    this.ceilingHeight = data.ceilingHeight;
    this.theme = data.theme;

    this.rows = data.grid.length;
    this.cols = data.grid[0].length;
    /** Hauteur de chaque cellule (0 = sol libre) ; indexée `row * cols + col`. */
    this.heights = new Float32Array(this.cols * this.rows);
    /** Texture de chaque cellule solide (`wall`, `crate`, `concrete`) ; `null` si libre. */
    this.cellTextures = new Array(this.cols * this.rows).fill(null);
    this.playerSpawn = null;
    this.mobSpawns = [];
    this.group = new THREE.Group();
    this.group.name = 'map';

    this._parse(file);
    this._build();
  }

  // ───────────────────────────── Analyse de la grille ─────────────────────────────

  _parse(file) {
    const { data, cols, rows, cellSize } = this;
    const obstacleDefs = new Map();
    for (const o of data.obstacles) {
      if (o.char.length !== 1 || [CH_WALL, CH_FLOOR, CH_PLAYER, CH_MOB].includes(o.char)) {
        throw new ConfigError(file, 'obstacles', `caractère d'obstacle invalide ("${o.char}")`);
      }
      obstacleDefs.set(o.char, o);
    }

    data.grid.forEach((line, row) => {
      if (line.length !== cols) {
        throw new ConfigError(file, `grid[${row}]`, `largeur ${line.length} ≠ ${cols} (toutes les lignes doivent avoir la même largeur)`);
      }
      for (let col = 0; col < cols; col++) {
        const ch = line[col];
        const i = row * cols + col;
        const cx = (col + 0.5) * cellSize;
        const cz = (row + 0.5) * cellSize;
        if (ch === CH_WALL) {
          this.heights[i] = this.wallHeight;
          this.cellTextures[i] = 'wall';
        } else if (ch === CH_FLOOR) {
          // sol libre
        } else if (ch === CH_PLAYER) {
          if (this.playerSpawn) throw new ConfigError(file, `grid[${row}]`, 'plusieurs départs joueur (P)');
          this.playerSpawn = { x: cx, z: cz, angle: 0 };
        } else if (ch === CH_MOB) {
          this.mobSpawns.push({ x: cx, z: cz });
        } else if (obstacleDefs.has(ch)) {
          const def = obstacleDefs.get(ch);
          this.heights[i] = def.height;
          this.cellTextures[i] = def.texture;
        } else {
          throw new ConfigError(file, `grid[${row}][${col}]`, `caractère inconnu "${ch}" (ni mur, ni sol, ni obstacle déclaré)`);
        }
      }
    });

    if (!this.playerSpawn) throw new ConfigError(file, 'grid', 'départ joueur (P) manquant');
    if (this.mobSpawns.length === 0) throw new ConfigError(file, 'grid', 'aucun spawn de mob (M)');
    this._validateBorder(file);
  }

  /** L'arène doit être fermée : les cellules de bord sont des murs hauts. */
  _validateBorder(file) {
    const { cols, rows } = this;
    for (let c = 0; c < cols; c++) {
      for (const r of [0, rows - 1]) {
        if (this.heights[r * cols + c] < this.ceilingHeight) {
          throw new ConfigError(file, `grid[${r}][${c}]`, 'le bord de la carte doit être un mur (#)');
        }
      }
    }
    for (let r = 0; r < rows; r++) {
      for (const c of [0, cols - 1]) {
        if (this.heights[r * cols + c] < this.ceilingHeight) {
          throw new ConfigError(file, `grid[${r}][${c}]`, 'le bord de la carte doit être un mur (#)');
        }
      }
    }
  }

  // ───────────────────────────── Requêtes ─────────────────────────────

  /** Hauteur de la cellule ; hors carte = mur infini. */
  heightAtCell(col, row) {
    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return Infinity;
    return this.heights[row * this.cols + col];
  }

  /** Boîtes AABB des cellules solides dans un rayon (debug / tirs). */
  boxesNear(x, z, radius) {
    const cs = this.cellSize;
    const c0 = Math.max(0, Math.floor((x - radius) / cs));
    const c1 = Math.min(this.cols - 1, Math.floor((x + radius) / cs));
    const r0 = Math.max(0, Math.floor((z - radius) / cs));
    const r1 = Math.min(this.rows - 1, Math.floor((z + radius) / cs));
    const boxes = [];
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const h = this.heights[r * this.cols + c];
        if (h > 0) boxes.push(new THREE.Box3(new THREE.Vector3(c * cs, 0, r * cs), new THREE.Vector3((c + 1) * cs, h, (r + 1) * cs)));
      }
    }
    return boxes;
  }

  // ───────────────────────────── Construction 3D ─────────────────────────────

  _build() {
    const { cols, rows, cellSize: cs, theme } = this;
    this._textures = {};
    const tex = (name) => (this._textures[name] ??= makeTexture(name));

    // Sol et plafond
    const w = cols * cs;
    const d = rows * cs;
    const floorTex = tex('floor').clone();
    floorTex.needsUpdate = true;
    floorTex.repeat.set(cols, rows);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(w / 2, 0, d / 2);
    this.group.add(floor);

    const ceilTex = tex('ceiling').clone();
    ceilTex.needsUpdate = true;
    ceilTex.repeat.set(cols, rows);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: ceilTex }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(w / 2, this.ceilingHeight, d / 2);
    this.group.add(ceiling);

    // Murs et obstacles : un InstancedMesh par couple (texture, hauteur)
    const groups = new Map();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (this.heights[i] <= 0) continue;
        const key = `${this.cellTextures[i]}|${this.heights[i]}`;
        if (!groups.has(key)) groups.set(key, { texture: this.cellTextures[i], height: this.heights[i], cells: [] });
        groups.get(key).cells.push([c, r]);
      }
    }

    this._geometries = [];
    this._materials = {};
    const m = new THREE.Matrix4();
    for (const { texture, height, cells } of groups.values()) {
      const geo = new THREE.BoxGeometry(cs, height, cs);
      // Faces latérales : l'échelle verticale des UV suit la hauteur (texels carrés)
      const uv = geo.attributes.uv;
      const nrm = geo.attributes.normal;
      for (let k = 0; k < uv.count; k++) {
        if (Math.abs(nrm.getY(k)) < 0.5) uv.setY(k, uv.getY(k) * (height / cs));
      }
      this._geometries.push(geo);
      const mat = (this._materials[texture] ??= new THREE.MeshLambertMaterial({ map: tex(texture) }));
      const mesh = new THREE.InstancedMesh(geo, mat, cells.length);
      cells.forEach(([c, r], idx) => {
        m.makeTranslation((c + 0.5) * cs, height / 2, (r + 0.5) * cs);
        mesh.setMatrixAt(idx, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
    }

    // Éclairage
    this.group.add(new THREE.AmbientLight(new THREE.Color(theme.ambientColor), theme.ambientIntensity));
    const lampGeo = new THREE.CylinderGeometry(0.25, 0.32, 0.12, 8);
    this._geometries.push(lampGeo);
    for (const l of this.data.lights) {
      const ly = (l.y !== undefined && l.y > 0) ? l.y : (this.ceilingHeight - 0.6);
      const light = new THREE.PointLight(new THREE.Color(l.color), l.intensity, l.distance, 1.5);
      light.position.set(l.x * cs, ly, l.z * cs);
      this.group.add(light);

      // Spot lumineux visible au plafond
      const lampMat = new THREE.MeshBasicMaterial({ color: l.color, fog: false });
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.set(l.x * cs, this.ceilingHeight - 0.06, l.z * cs);
      this.group.add(lamp);
    }
  }

  /** Ajoute la carte à la scène et applique fond + brouillard. */
  addToScene(scene) {
    scene.add(this.group);
    scene.background = new THREE.Color(this.theme.background);
    scene.fog = new THREE.Fog(new THREE.Color(this.theme.fogColor), this.theme.fogNear, this.theme.fogFar);
  }

  dispose(scene) {
    scene?.remove(this.group);
    for (const g of this._geometries) g.dispose();
    for (const m of Object.values(this._materials)) m.dispose();
    for (const t of Object.values(this._textures)) t.dispose();
  }
}
