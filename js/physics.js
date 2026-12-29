import { cellAt } from './level.js';

// Collisions cercle (vu de dessus, carré de demi-côté r) / grille à hauteurs, axe par axe, par petits pas.
export const STEP_UP = 0.55;   // marche franchissable sans sauter
export const HEAD = 1.8;       // hauteur du joueur

const cellOf = (lvl, x, z) => cellAt(lvl, Math.floor(x / lvl.cell), Math.floor(z / lvl.cell));

export function isSolid(lvl, x, z) { return cellOf(lvl, x, z).solid; }

function corners(lvl, x, z, r) {
  return [cellOf(lvl, x - r, z - r), cellOf(lvl, x + r, z - r), cellOf(lvl, x - r, z + r), cellOf(lvl, x + r, z + r)];
}

// Sol le plus haut / plafond le plus bas sous l'empreinte du joueur
// y (facultatif) : hauteur actuelle de celui qui marche ; le dessus d'un objet (boîte avec « top ») compte alors comme
// un sol s'il est à portée de pas (T26 : monter sur les caisses, voitures, bureaux…). Sans y : sol de la grille seulement.
export function groundAt(lvl, x, z, r, y) {
  let g = Math.max(...corners(lvl, x, z, r).map(c => c.solid ? -Infinity : c.floor));
  if (y !== undefined) for (const b of lvl.boxes || []) {
    if (b.top === undefined || b.top > y + STEP_UP || b.top <= g) continue;
    if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) g = b.top;
  }
  return g;
}
export function ceilAt(lvl, x, z, r) { return Math.min(...corners(lvl, x, z, r).map(c => c.solid ? Infinity : c.ceil)); }

function cellBlocks(c, y, head) {
  return c.solid || c.floor > y + STEP_UP || c.ceil < Math.max(c.floor, y) + head;
}
function gridBlocked(lvl, x, z, r, y, head = HEAD) { return corners(lvl, x, z, r).some(c => cellBlocks(c, y, head)); }

function hitBox(lvl, x, z, r, y) {
  for (const b of lvl.boxes || []) {
    if ((b.top ?? Infinity) <= y + STEP_UP) continue;
    if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) return b;
  }
  return null;
}
function blocked(lvl, x, z, r, y, head) { return gridBlocked(lvl, x, z, r, y, head) || !!hitBox(lvl, x, z, r, y); }

// Le bord avant du corps (côté où il va) est-il dans une case infranchissable ?
function murDevant(lvl, x, z, d, r, y, axis, head) {
  const s = Math.sign(d) * r, a = axis === 'x' ? cellOf(lvl, x + s, z - r) : cellOf(lvl, x - r, z + s), b = axis === 'x' ? cellOf(lvl, x + s, z + r) : cellOf(lvl, x + r, z + s);
  return cellBlocks(a, y, head) || cellBlocks(b, y, head);
}
function slideAxis(lvl, x, z, d, r, y, axis, head) {
  const cur = axis === 'x' ? x : z;
  if (d === 0) return cur;
  const nx = axis === 'x' ? x + d : x, nz = axis === 'z' ? z + d : z;
  if (!blocked(lvl, nx, nz, r, y, head)) return cur + d;
  const eps = 1e-6;
  const b = !gridBlocked(lvl, nx, nz, r, y, head) && hitBox(lvl, nx, nz, r, y);
  let v;
  if (b) v = axis === 'x' ? (d > 0 ? b.minX - r - eps : b.maxX + r + eps) : (d > 0 ? b.minZ - r - eps : b.maxZ + r + eps);
  else if (murDevant(lvl, nx, nz, d, r, y, axis, head)) {
    // T90 : la limite est le bord du mur touché. Avant, un corps entré d'un cheveu dans un mur (bousculade) visait le mur suivant et passait à travers.
    const c = lvl.cell; v = d > 0 ? Math.floor((cur + d + r) / c) * c - r - eps : (Math.floor((cur + d - r) / c) + 1) * c + r + eps;
  } else { const c = lvl.cell; v = d > 0 ? Math.floor((cur + r) / c + 1) * c - r - eps : Math.ceil((cur - r) / c - 1) * c + r + eps; }
  return d > 0 ? Math.max(cur, Math.min(v, cur + d)) : Math.min(cur, Math.max(v, cur + d));
}

// head : hauteur du corps (1,8 debout, 1,0 accroupi)
export function moveCircle(lvl, pos, dx, dz, r, y = 0, head = HEAD) {
  const maxStep = r * 0.9;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / maxStep));
  let x = pos.x, z = pos.z;
  for (let s = 0; s < steps; s++) {
    const ny = Math.max(y, groundAt(lvl, x, z, r, y));
    x = slideAxis(lvl, x, z, dx / steps, r, ny, 'x', head);
    z = slideAxis(lvl, x, z, dz / steps, r, ny, 'z', head);
  }
  return { x, z };
}
