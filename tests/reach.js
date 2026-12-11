// Outil de test des niveaux : cases atteignables à pied (parcours en largeur sur la grille à hauteurs).
// Hypothèses : on monte au plus `climb` mètres d'une case à l'autre (0,55 en marchant, ~1,4 en sautant), on descend de
// n'importe quelle hauteur, on passe accroupi sous 1 m et à plat ventre dès 0,62 m (T36), on monte aux échelles (def.ladders). Une porte est franchissable si elle est secrète (E), ordinaire,
// à carte possédée, ou ouverte par l'état donné. Un ascenseur libre se prend dans les deux positions ; un ascenseur
// verrouillé reste dans la position donnée (lifts[id] = 'low' | 'high' | 'both').
import { parseLevel, cellAt } from '../js/level.js';
import { World } from '../js/world.js';

export const CROUCH = 1.0;
export const CRAWL = 0.62;      // T36 : à plat ventre dans les conduits bas

export function loadForTest(def) {
  const lvl = parseLevel(def);
  if (def.start) lvl.start = { x: (def.start[0] + 0.5) * lvl.cell, z: (def.start[1] + 0.5) * lvl.cell };
  return { lvl, world: new World(lvl) };
}

export const cellIndex = (lvl, x, z) => [Math.floor(x / lvl.cell), Math.floor(z / lvl.cell)];

// opts : { swim: on sort de l'eau à la nage (T41), open: Set d'ids de portes, keys: Set de couleurs, lifts: { id: position }, rockets, climb, teleports: Set d'ids actifs, broken: [[i, j]] }
export function reachable({ lvl, world }, from, opts = {}) {
  const open = opts.open ?? new Set(), keys = opts.keys ?? new Set(), lifts = opts.lifts ?? {}, climb = opts.climb ?? 0.55;
  const tps = opts.teleports ?? new Set();
  const doorOf = new Map(), liftOf = new Map();
  for (const d of world.doors) for (const { cell } of d.cells) doorOf.set(cell, d);
  for (const l of world.lifts) for (const { cell } of l.cells) liftOf.set(cell, l);
  const blocked = new Set((opts.collapsed ?? []).map(([i, j]) => i + ',' + j));
  // hauteurs possibles d'une case : [[sol, plafond], …] ; vide si infranchissable
  const spans = (i, j) => {
    const c = cellAt(lvl, i, j);
    if (blocked.has(i + ',' + j)) return [];
    if (c.solid) {
      if (c.breakable && opts.rockets) return [[c.breakable.floor ?? 0, c.breakable.ceil ?? (c.breakable.floor ?? 0) + 3.2]];
      return [];
    }
    const d = doorOf.get(c);
    if (d) {
      const ok = d.secret || open.has(d.id) || (!d.locked && (!d.key || keys.has(d.key)));
      return ok ? [[c.baseFloor, c.baseCeil]] : [];
    }
    const l = liftOf.get(c);
    if (l) {
      const pos = l.locked ? (lifts[l.id] ?? 'low') : 'both';
      const out = [];
      if (pos !== 'high') out.push([l.low, c.baseCeil]);
      if (pos !== 'low') out.push([l.high, c.baseCeil]);
      return out;
    }
    return [[c.baseFloor, c.baseCeil]];
  };
  const [si, sj] = cellIndex(lvl, from.x, from.z);
  const seen = new Set(), cells = new Set();
  const queue = [];
  const startSpan = spans(si, sj);
  const fy = from.y ?? null;
  for (const s of startSpan) if (fy === null || Math.abs(s[0] - fy) < 0.6) queue.push([si, sj, s[0], s[1]]);
  while (queue.length) {
    const [i, j, f, c] = queue.shift();
    const k = i + ',' + j + ',' + f;
    if (seen.has(k)) continue;
    seen.add(k); cells.add(i + ',' + j);
    const here = cellAt(lvl, i, j), l = liftOf.get(here);
    // ascenseur : on passe d'une position à l'autre sur place
    if (l) for (const s of spans(i, j)) if (s[0] !== f) queue.push([i, j, s[0], s[1]]);
    // téléporteurs actifs
    for (const t of world.teleports) {
      if (!tps.has(t.id)) continue;
      const [ti, tj] = cellIndex(lvl, t.x, t.z);
      if (ti !== i || tj !== j) continue;
      const [di, dj] = cellIndex(lvl, t.to.x, t.to.z);
      for (const s of spans(di, dj)) queue.push([di, dj, s[0], s[1]]);
    }
    // T41 : à la nage (opts.swim), on sort de l'eau par la surface (un saut d'environ 0,55 m au-dessus de la surface - 1,1 m)
    const fEff = opts.swim && here.water > 0 ? Math.max(f, here.floor + here.water - 0.55) : f;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (const [nf, nc] of spans(i + di, j + dj)) {
        if (nf - fEff > climb) continue;
        if (nc - nf < CRAWL || Math.min(c, nc) - Math.max(f, nf) < CRAWL) continue;
        queue.push([i + di, j + dj, nf, nc]);
      }
    }
    // T36 : échelles — du pied de l'échelle à la plateforme en haut
    for (const l of lvl.def?.ladders || []) {
      const nx = Math.sin(l.rot ?? 0), nz = Math.cos(l.rot ?? 0);
      const [bi, bj] = cellIndex(lvl, l.x + nx * 0.5, l.z + nz * 0.5), [ti, tj] = cellIndex(lvl, l.x - nx * 0.5, l.z - nz * 0.5);
      if (bi !== i || bj !== j || f > l.top) continue;
      for (const sp of spans(ti, tj)) if (Math.abs(sp[0] - l.top) < 0.3) queue.push([ti, tj, sp[0], sp[1]]);
    }
  }
  return cells;
}

export const has = (set, lvl, x, z) => set.has(cellIndex(lvl, x, z).join(','));
