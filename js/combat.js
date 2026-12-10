import { cellAt } from './level.js';

// Tirs instantanés (hitscan) : rayon contre le décor (grille à hauteurs) et contre les ennemis (cylindres).
export function aimDir(yaw, pitch) {
  const c = Math.cos(pitch);
  return { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c };
}

export function spreadDirs(yaw, pitch, n, spread, rng = Math.random) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const r = spread * Math.sqrt(rng()), a = rng() * Math.PI * 2;
    out.push(aimDir(yaw + Math.cos(a) * r, pitch + Math.sin(a) * r));
  }
  return out;
}

// Avance par petits pas ; renvoie { dist, point, normal } ou null au-delà de maxDist
const STEP = 0.04;
// Rayon contre les objets solides du décor (boîtes marquées blocksRay, avec hauteur) : méthode des « tranches »
export function rayBoxes(lvl, o, d, maxDist) {
  let best = null;
  for (const b of lvl.boxes || []) {
    if (!b.blocksRay) continue;
    let t0 = 0, t1 = maxDist, axis = null;
    for (const [k, lo, hi] of [['x', b.minX, b.maxX], ['y', b.minY, b.maxY], ['z', b.minZ, b.maxZ]]) {
      if (Math.abs(d[k]) < 1e-9) { if (o[k] < lo || o[k] > hi) { t0 = Infinity; break; } continue; }
      let a = (lo - o[k]) / d[k], e = (hi - o[k]) / d[k];
      if (a > e) [a, e] = [e, a];
      if (a > t0) { t0 = a; axis = k; }
      if (e < t1) t1 = e;
      if (t0 > t1) break;
    }
    if (t0 > t1 || t0 === Infinity || !axis || (best && t0 >= best.dist)) continue;   // !axis : départ dans la boîte
    const normal = { x: 0, y: 0, z: 0 };
    normal[axis] = -Math.sign(d[axis]);
    best = { dist: t0, point: { x: o.x + d.x * t0, y: o.y + d.y * t0, z: o.z + d.z * t0 }, normal };
  }
  return best;
}

export function raycastLevel(lvl, o, d, maxDist) {
  const box = rayBoxes(lvl, o, d, maxDist);
  const wall = raycastCells(lvl, o, d, box ? box.dist : maxDist);
  return wall ?? box;
}

function raycastCells(lvl, o, d, maxDist) {
  const c = lvl.cell;
  let prev = null;
  for (let t = 0; t <= maxDist; t += STEP) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    const cell = cellAt(lvl, Math.floor(x / c), Math.floor(z / c));
    if (cell.solid || cell.fake || y <= cell.floor || y >= cell.ceil) {
      // normale approximative : quelle coordonnée a changé de case / franchi le sol ou le plafond
      let normal = { x: 0, y: 0, z: 0 };
      const wallish = cell.solid || cell.fake;
      if (!wallish && y <= cell.floor) normal.y = 1;
      else if (!wallish && y >= cell.ceil) normal.y = -1;
      else if (prev && Math.floor(prev.x / c) !== Math.floor(x / c)) normal.x = -Math.sign(d.x);
      else if (prev && Math.floor(prev.z / c) !== Math.floor(z / c)) normal.z = -Math.sign(d.z);
      else if (prev) normal.y = d.y > 0 ? -1 : 1;    // entrée par le dessus d'une marche
      return { dist: t, point: { x: x - d.x * STEP * 0.5, y: y - d.y * STEP * 0.5, z: z - d.z * STEP * 0.5 }, normal };
    }
    prev = { x, z };
  }
  return null;
}

// Rayon contre un cylindre vertical { x, z, y (pied), radius, height } : côté, dessus ou dessous ; renvoie la distance ou null
export function rayCylinder(o, d, e) {
  const ox = o.x - e.x, oz = o.z - e.z;
  let best = null;
  const a = d.x * d.x + d.z * d.z;
  if (a > 1e-12) {
    const b = 2 * (ox * d.x + oz * d.z), cc = ox * ox + oz * oz - e.radius * e.radius;
    const disc = b * b - 4 * a * cc;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      for (const t of [(-b - s) / (2 * a), (-b + s) / (2 * a)]) {
        if (t < 0) continue;
        const y = o.y + d.y * t;
        if (y >= e.y && y <= e.y + e.height) { best = t; break; }
      }
    }
  }
  // faces du dessus et du dessous (tir vers le haut sur une lampe, vers le bas sur une mini-araignée)
  if (Math.abs(d.y) > 1e-9) for (const py of [e.y, e.y + e.height]) {
    const t = (py - o.y) / d.y;
    if (t < 0 || (best !== null && t >= best)) continue;
    const x = ox + d.x * t, z = oz + d.z * t;
    if (x * x + z * z <= e.radius * e.radius) best = t;
  }
  return best;
}

// Résultat : { enemy | null, dist, point, normal }
export function hitscan(lvl, enemies, o, d, maxDist) {
  const wall = raycastLevel(lvl, o, d, maxDist);
  let best = null, bestT = wall ? wall.dist : maxDist;
  for (const e of enemies) {
    if (e.dead || e.hidden) continue;
    const t = rayCylinder(o, d, e);
    if (t !== null && t < bestT) { best = e; bestT = t; }
  }
  if (best) return { enemy: best, dist: bestT, point: { x: o.x + d.x * bestT, y: o.y + d.y * bestT, z: o.z + d.z * bestT }, normal: null };
  if (wall) return { enemy: null, ...wall };
  return null;
}

// Dégâts d'une explosion à la distance d (décroissance linéaire jusqu'au rayon)
export function explosionDamage(d, radius, damage) {
  if (d >= radius) return 0;
  return Math.round(damage * (1 - d / radius));
}

// T30 : tir dans la tête (partie haute du robot, selon son type) : dégâts doublés
export const HEADSHOT = 2;
export function isHeadshot(e, point) {
  return e?.head != null && !!point && point.y >= e.y + e.height * e.head;
}

// T30 : un impact peut-il rester sur cette surface ? Pas sur ce qui bouge ou disparaît
// (porte, passage secret, ascenseur, mur fissuré, faux mur) : il flotterait dans le vide ensuite.
export function steadySurface(lvl, p, n) {
  const c = lvl.cell;
  for (const q of [p, { x: p.x - (n?.x ?? 0) * 0.1, z: p.z - (n?.z ?? 0) * 0.1 }]) {
    const cell = cellAt(lvl, Math.floor(q.x / c), Math.floor(q.z / c));
    if (cell.door || cell.lift || cell.breakable || cell.fake) return false;
  }
  return true;
}
