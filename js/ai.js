import { cellAt } from './level.js';
import { raycastLevel } from './combat.js';
import { moveCircle, STEP_UP, HEAD } from './physics.js';

// Outils d'intelligence des ennemis : vue, chemin sur la grille, déplacement.
export function lineOfSight(lvl, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz);
  if (d < 1e-6) return true;
  return !raycastLevel(lvl, a, { x: dx / d, y: dy / d, z: dz / d }, d - 0.1);
}

// Plus court chemin (BFS, 8 directions sans couper les coins) ; renvoie les centres de cases (sans le départ)
export function findPath(lvl, from, to, { y = 0, maxNodes = 4000 } = {}) {
  const c = lvl.cell, W = lvl.width;
  const si = Math.floor(from.x / c), sj = Math.floor(from.z / c);
  const ti = Math.floor(to.x / c), tj = Math.floor(to.z / c);
  const ok = (i, j, fromFloor) => {
    const cell = cellAt(lvl, i, j);
    return !cell.solid && cell.floor <= fromFloor + STEP_UP && cell.ceil - cell.floor >= HEAD * 0.8;
  };
  if (!ok(ti, tj, Infinity)) return null;
  const prev = new Map([[sj * W + si, -1]]);
  const queue = [[si, sj]];
  for (let q = 0; q < queue.length && q < maxNodes; q++) {
    const [i, j] = queue[q];
    if (i === ti && j === tj) {
      const path = [];
      for (let k = j * W + i; k !== sj * W + si; k = prev.get(k)) path.push({ x: (k % W + 0.5) * c, z: (Math.floor(k / W) + 0.5) * c });
      return path.reverse();
    }
    const f = cellAt(lvl, i, j).floor;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ni = i + di, nj = j + dj, k = nj * W + ni;
      if (prev.has(k) || !ok(ni, nj, f)) continue;
      if (di && dj && (!ok(i + di, j, f) || !ok(i, j + dj, f))) continue;
      prev.set(k, j * W + i);
      queue.push([ni, nj]);
    }
  }
  return null;
}

// Fait avancer un corps (x, z, y) vers target d'au plus dist ; essaie des angles de contournement si bloqué
export function steerToward(lvl, body, target, dist, radius) {
  const dx = target.x - body.x, dz = target.z - body.z, d = Math.hypot(dx, dz);
  if (d < 1e-6) return { x: body.x, z: body.z };
  const step = Math.min(dist, d), base = Math.atan2(dx, dz);
  let best = { x: body.x, z: body.z }, bestGain = 0;
  for (const off of [0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5]) {
    const a = base + off;
    const p = moveCircle(lvl, body, Math.sin(a) * step, Math.cos(a) * step, radius, body.y ?? 0);
    const gain = d - Math.hypot(target.x - p.x, target.z - p.z);
    if (gain > bestGain + 1e-4) { best = p; bestGain = gain; if (off === 0 && gain > step * 0.9) break; }
  }
  return best;
}
