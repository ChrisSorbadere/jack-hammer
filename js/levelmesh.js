import * as THREE from 'three';
import { cellAt } from './level.js';
import { chunkOf } from './sectors.js';

// Construit la géométrie d'un niveau à hauteurs : sols, plafonds, murs, contremarches, linteaux.
// Une géométrie fusionnée par texture et par secteur de 16 × 16 cases : peu d'appels de dessin,
// et les secteurs hors du champ de vision ne sont pas dessinés. Matériaux partagés entre secteurs
// (Three.js trie alors les secteurs du plus proche au plus lointain : moins de pixels calculés pour rien).
const STOREY = 3.2;   // hauteur d'un motif de mur
const TILE = 2;       // taille d'un motif de sol

// T60 : texture d'un mur plein vu depuis une case : celle de la pièce (innerWall) si elle en a une,
// sauf mur fissuré (il doit rester repérable) ; sinon celle du mur
export function wallKey(cell, n) {
  const own = n.wallTex ?? 'wall.png';
  return cell.innerWall && !own.startsWith('crack:') ? cell.innerWall : own;
}
export const PLINTH = { tex: 'wood_dark.jpg', h: 0.1, gap: 0.012 };

const MATS = new Map();
function material(key, tex) {
  if (!MATS.has(key)) MATS.set(key, new THREE.MeshLambertMaterial({ map: tex(key) }));
  return MATS.get(key);
}

export function buildLevelMesh(lvl, tex) {
  const buckets = new Map();
  let sector = '0,0';
  const bucket = key => {
    const k = sector + '|' + key;
    if (!buckets.has(k)) buckets.set(k, { key, pos: [], nor: [], uv: [] });
    return buckets.get(k);
  };
  const push = (b, verts, n, uvs) => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      b.pos.push(...verts[k]); b.nor.push(...n); b.uv.push(...uvs[k]);
    }
  };
  // Face horizontale (sol si up = true, plafond sinon)
  const flat = (key, x0, z0, x1, z1, y, up) => {
    const v = up ? [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]] : [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
    push(bucket(key), v, [0, up ? 1 : -1, 0], v.map(p => [p[0] / TILE, p[2] / TILE]));
  };
  // Face verticale entre a et b (points au sol), de y0 à y1, tournée vers la normale n
  const wall = (key, a, b, y0, y1, n) => {
    if (y1 - y0 < 1e-3) return;
    const ab = [b[0] - a[0], b[1] - a[1]];
    // sens anti-horaire vu depuis la normale
    if (ab[0] * n[2] - ab[1] * n[0] < 0) [a, b] = [b, a];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u0 = (a[0] + a[1]) / TILE;
    const v = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]];
    const uvs = [[u0, y0 / STOREY], [u0 + len / TILE, y0 / STOREY], [u0 + len / TILE, y1 / STOREY], [u0, y1 / STOREY]];
    push(bucket(key), v, n, uvs);
  };

  const c = lvl.cell;
  const def = lvl.def || {};
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) {
    const cell = cellAt(lvl, i, j);
    sector = chunkOf(i, j);
    const x0 = i * c, x1 = x0 + c, z0 = j * c, z1 = z0 + c;
    const full = n => n.solid || n.fake;               // un faux mur se dessine comme un mur plein
    if (full(cell)) {
      // toit d'un bloc plein s'il touche le ciel
      if (dirs.some(([di, dj]) => { const n = cellAt(lvl, i + di, j + dj); return !full(n) && n.baseCeil === Infinity; }))
        flat(def.roofTex ?? 'roof_plates.png', x0, z0, x1, z1, cell.top, true);
      if (cell.fake) flat(cell.floorTex ?? 'concrete.png', x0, z0, x1, z1, cell.baseFloor, true);   // sol sous les pieds en le traversant
      continue;
    }
    flat(cell.floorTex ?? 'concrete.png', x0, z0, x1, z1, cell.baseFloor, true);
    if (cell.baseCeil !== Infinity) flat(cell.ceilTex ?? 'roof_plates.png', x0, z0, x1, z1, cell.baseCeil, false);
    for (const [di, dj] of dirs) {
      const n = cellAt(lvl, i + di, j + dj);
      // segment de frontière et normale tournée vers l'intérieur de la case
      const a = di === 1 ? [x1, z0] : di === -1 ? [x0, z0] : dj === 1 ? [x0, z1] : [x0, z0];
      const b = di === 1 ? [x1, z1] : di === -1 ? [x0, z1] : dj === 1 ? [x1, z1] : [x1, z0];
      const inward = [-di, 0, -dj], outward = [di, 0, dj];
      if (full(n)) {
        const top = cell.baseCeil === Infinity ? n.top : cell.baseCeil;
        wall(wallKey(cell, n), a, b, cell.baseFloor, top, inward);
        if (cell.baseCeil !== Infinity && cell.plinth) {          // T60 : plinthe en bois, à peine décollée du mur
          const o = [inward[0] * PLINTH.gap, inward[2] * PLINTH.gap];
          wall(def.plinthTex ?? PLINTH.tex, [a[0] + o[0], a[1] + o[1]], [b[0] + o[0], b[1] + o[1]], cell.baseFloor, cell.baseFloor + PLINTH.h, inward);
        }
        continue;
      }
      if (n.baseFloor > cell.baseFloor) wall(n.stepTex ?? def.stepTex ?? 'concrete.png', a, b, cell.baseFloor, n.baseFloor, inward);
      if (cell.baseCeil !== Infinity && n.baseCeil > cell.baseCeil)
        wall(cell.wallTex ?? 'wall.png', a, b, cell.baseCeil, Math.min(n.baseCeil, Math.max(cell.top, cell.baseCeil + 0.3)), outward);
    }
  }

  const group = new THREE.Group();
  for (const [sk, b] of buckets) {
    const key = b.key;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material(key, tex));
    mesh.receiveShadow = mesh.castShadow = true;
    mesh.name = 'level:' + sk;
    group.add(mesh);
  }
  return group;
}
