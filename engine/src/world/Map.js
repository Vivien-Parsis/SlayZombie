import * as THREE from 'three';
import { ConfigError } from '../core/ConfigLoader.js';
import { createWorldTexture } from '../../sprite/WorldTextures.js';

/** Caractères réservés de la grille ASCII. */
const CH_WALL = '#';
const CH_FLOOR = '.';
const CH_PLAYER = 'P';
const CH_MOB = 'M';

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
  constructor(data, file = 'engine/maps/arena1.json', options = {}) {
    this.data = data;
    this.name = typeof data.name === 'string'
      ? data.name
      : (data.name?.fr ?? data.name?.en ?? Object.values(data.name ?? {})[0] ?? '');
    this.cellSize = data.cellSize;
    this.wallHeight = data.wallHeight;
    this.ceilingHeight = data.ceilingHeight;
    this.theme = data.theme;
    this.surfaces = {
      wall: data.surfaces?.wall || 'wall',
      floor: data.surfaces?.floor || 'floor',
      ceiling: data.surfaces?.ceiling || 'ceiling',
    };
    this.ambient = data.ambient || { preset: 'industrial' };

    this.rows = data.grid.length;
    this.cols = data.grid[0].length;
    /** Hauteur de chaque cellule (0 = sol libre) ; indexée `row * cols + col`. */
    this.heights = new Float64Array(this.cols * this.rows);
    /** Texture de chaque cellule solide (`wall`, `crate`, `concrete`) ; `null` si libre. */
    this.cellTextures = new Array(this.cols * this.rows).fill(null);
    this.playerSpawn = null;
    this.mobSpawns = [];
    this.group = new THREE.Group();
    this.group.name = 'map';

    this._parse(file);
    if (!options?.validateOnly) {
      this._build();
    }
  }

  /** Valide la structure d'une carte sans allouer de ressources WebGL. */
  static validateData(data, file) {
    return new GameMap(data, file, { validateOnly: true });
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
          this.cellTextures[i] = this.surfaces.wall;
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
    const { data, cols, rows } = this;
    const minBorderH = this.ceilingHeight - 1e-6;
    for (let c = 0; c < cols; c++) {
      for (const r of [0, rows - 1]) {
        if (data.grid[r][c] !== CH_WALL || this.heights[r * cols + c] < minBorderH) {
          throw new ConfigError(file, `grid[${r}][${c}]`, 'le bord de la carte doit être un mur (#)');
        }
      }
    }
    for (let r = 0; r < rows; r++) {
      for (const c of [0, cols - 1]) {
        if (data.grid[r][c] !== CH_WALL || this.heights[r * cols + c] < minBorderH) {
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
    const tex = (name) => (this._textures[name] ??= createWorldTexture(name));

    // Sol et plafond (selon les textures configurées dans `surfaces`)
    const w = cols * cs;
    const d = rows * cs;
    const floorTex = tex(this.surfaces.floor).clone();
    floorTex.needsUpdate = true;
    floorTex.repeat.set(cols, rows);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(w / 2, 0, d / 2);
    this.group.add(floor);

    const ceilTex = tex(this.surfaces.ceiling).clone();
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
    const geos = new Set(this._geometries || []);
    const mats = new Set(Object.values(this._materials || {}));
    const texs = new Set(Object.values(this._textures || {}));
    this.group.traverse((obj) => {
      if (obj.geometry) geos.add(obj.geometry);
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) {
          mats.add(m);
          if (m.map) texs.add(m.map);
        }
      }
    });
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    for (const t of texs) t.dispose();
  }
}
