// T60 — Intérieurs plus riches, sans encombrer (demande de Chris du 18/12).
// furnish() : quelques meubles le long des murs des pièces marquées `furnish: '<genre>'` dans la légende ;
// clutter() : de petits objets posés sur les bureaux, tables, comptoirs et étagères basses.
// Tout est déterministe (même tirage à chaque partie : les sauvegardes et les tests restent stables)
// et ajouté à la FIN de def.props (les indices des objets déjà là ne bougent pas).
import { cellAt } from './level.js';

const F = 'assets/furniture/';
// [modèle, hauteur, profondeur] — la face avant des modèles Kenney regarde vers +Z
export const KITS = {
  office: [['bookcaseClosed', 2.0, 0.45], ['sideTableDrawers', 0.6, 0.45], ['pottedPlant', 1.2, 0.5], ['lampSquareFloor', 1.5, 0.35], ['bookcaseOpenLow', 0.9, 0.4]],
  kitchen: [['kitchenCabinetDrawer', 0.95, 0.6], ['kitchenStoveElectric', 0.95, 0.6], ['kitchenFridgeSmall', 0.9, 0.6], ['kitchenCabinet', 0.95, 0.6]],
  bathroom: [['bathroomCabinetDrawer', 0.9, 0.45], ['trashcan', 0.5, 0.35], ['bathroomSinkSquare', 0.9, 0.5]],
  living: [['loungeSofa', 0.85, 0.85], ['bookcaseOpenLow', 0.9, 0.4], ['sideTable', 0.55, 0.45], ['lampSquareFloor', 1.5, 0.35], ['cabinetTelevision', 0.6, 0.45]],
  bar: [['pottedPlant', 1.2, 0.5], ['benchCushion', 0.5, 0.5], ['sideTable', 0.55, 0.45], ['speakerSmall', 0.6, 0.3]],
  shop: [['cardboardBoxClosed', 0.6, 0.5], ['pottedPlant', 1.2, 0.5], ['trashcan', 0.5, 0.35], ['cardboardBoxOpen', 0.6, 0.5]],
  storage: [['cardboardBoxClosed', 0.6, 0.5], ['bookcaseOpen', 2.0, 0.45], ['cardboardBoxOpen', 0.6, 0.5], ['coatRackStanding', 1.8, 0.4]],
  lobby: [['pottedPlant', 1.4, 0.5], ['bench', 0.5, 0.5], ['pottedPlant', 1.4, 0.5]],
};
const RUG = { office: 'rugRectangle', living: 'rugRound', bar: 'rugSquare', lobby: 'rugRectangle' };
const FAN = new Set(['living', 'bar']);

// Petits objets par surface : [modèle, hauteur] ; chance d'en poser un (ou deux sur un bureau)
export const SURFACES = {
  'desk.json': { p: 0.75, n: 2, items: [['computerScreen', 0.45], ['laptop', 0.22], ['lampSquareTable', 0.45], ['books', 0.2], ['plantSmall2', 0.3]] },
  'deskCorner.json': { p: 0.75, n: 2, items: [['computerScreen', 0.45], ['books', 0.2], ['lampSquareTable', 0.45]] },
  'table.json': { p: 0.25, n: 1, items: [['plantSmall1', 0.3], ['books', 0.2], ['radio', 0.2]] },
  'tableRound.json': { p: 0.3, n: 1, items: [['plantSmall3', 0.3], ['radio', 0.2]] },
  'sideTable.json': { p: 0.7, n: 1, items: [['lampRoundTable', 0.45], ['plantSmall2', 0.3], ['books', 0.2]] },
  'sideTableDrawers.json': { p: 0.7, n: 1, items: [['lampSquareTable', 0.45], ['radio', 0.2], ['plantSmall3', 0.3]] },
  'bookcaseOpenLow.json': { p: 0.6, n: 1, items: [['books', 0.2], ['plantSmall1', 0.3], ['speakerSmall', 0.3]] },
  'kitchenCabinet.json': { p: 0.6, n: 1, items: [['kitchenCoffeeMachine', 0.35], ['toaster', 0.2], ['kitchenMicrowave', 0.3], ['kitchenBlender', 0.35]] },
  'kitchenCabinetDrawer.json': { p: 0.6, n: 1, items: [['kitchenMicrowave', 0.3], ['toaster', 0.2], ['kitchenBlender', 0.35]] },
  'kitchenBar.json': { p: 0.4, n: 1, items: [['kitchenCoffeeMachine', 0.35], ['radio', 0.2]] },
  'cabinetTelevision.json': { p: 0.5, n: 1, items: [['televisionVintage', 0.5], ['radio', 0.2]] },
};

function rng(seed) {                    // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

// Un objet de hauteur h posé en (x, z) cacherait-il un décalque (même règle que les tests des niveaux) ?
export function hidesDecal(decals, x, z, h) {
  for (const d of decals ?? []) {
    const nx = Math.sin(d.rot), nz = Math.cos(d.rot);
    const u = (x - d.x) * nz - (z - d.z) * nx, depth = (x - d.x) * nx + (z - d.z) * nz;
    if (depth > -0.1 && depth < 1.2 && Math.abs(u) < d.w / 2 + 0.5 && h > d.y - d.h / 2 + 0.02) return true;
  }
  return false;
}

// Points à garder dégagés : départ, objets, clés, interrupteurs, miroirs, téléporteurs, échelles, caisses, décor existant
function busyPoints(def, lvl) {
  const pts = [];
  const add = (x, z, r = 1.3) => pts.push({ x, z, r });
  if (def.start) add((def.start[0] + 0.5) * lvl.cell, (def.start[1] + 0.5) * lvl.cell, 1.6);
  for (const k of ['pickups', 'keys', 'switches', 'barrels', 'fixtures', 'ladders', 'charges', 'mines']) for (const o of def[k] ?? []) add(o.x, o.z);
  for (const m of def.mirrors ?? []) add(m.x, m.z, m.w / 2 + 0.8);
  for (const t of def.teleports ?? []) { add(t.x, t.z, 1.6); add(t.to[0], t.to[1], 1.6); }
  for (const p of def.props ?? []) add(p[3], p[4], p[7]?.enemy ? 1.0 : 1.1);
  return pts;
}
const clear = (pts, x, z) => pts.every(p => Math.hypot(p.x - x, p.z - z) > p.r);

export function furnish(def, lvl) {
  const out = [];
  if (!def.legend) return out;
  const pts = busyPoints(def, lvl);
  const c = lvl.cell, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const kindOf = cell => (!cell.solid && !cell.door && !cell.lift && !cell.water && !cell.hazard && !cell.exit && !cell.fake
    && cell.baseCeil !== Infinity && def.legend[cell.ch]?.furnish) || null;
  // pièces = groupes connexes de cases de même lettre meublable
  const seen = new Set();
  for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) {
    const cell = cellAt(lvl, i, j), kind = kindOf(cell);
    if (!kind || seen.has(i + ',' + j)) continue;
    const room = [], stack = [[i, j]];
    seen.add(i + ',' + j);
    while (stack.length) {
      const [a, b] = stack.pop(); room.push([a, b]);
      for (const [di, dj] of dirs) {
        const k = (a + di) + ',' + (b + dj), n = cellAt(lvl, a + di, b + dj);
        if (!seen.has(k) && n.ch === cell.ch && kindOf(n)) { seen.add(k); stack.push([a + di, b + dj]); }
      }
    }
    const R = rng(hash(def.id + ':' + cell.ch + ':' + i + ',' + j));
    const inRoom = (a, b) => room.some(([x, y]) => x === a && y === b);
    // cases contre un mur, entourées de la même pièce (jamais un passage, jamais devant une porte)
    const spots = [];
    for (const [a, b] of room) {
      let wall = null, ok = true;
      for (const [di, dj] of dirs) {
        const n = cellAt(lvl, a + di, b + dj);
        if (n.solid && !n.fake && !n.breakable) { wall ??= [di, dj]; continue; }
        if (!inRoom(a + di, b + dj)) ok = false;                  // porte, autre pièce, faux mur, escalier : on laisse libre
      }
      let around = 0;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) if (inRoom(a + di, b + dj)) around++;
      if (ok && wall && around >= 5) spots.push({ a, b, wall });
    }
    for (let k = spots.length - 1; k > 0; k--) { const r = Math.floor(R() * (k + 1)); [spots[k], spots[r]] = [spots[r], spots[k]]; }
    const want = Math.max(1, Math.min(4, Math.round(room.length / 8)));
    const kit = KITS[kind] ?? [];
    let placed = 0, pick = Math.floor(R() * kit.length);
    for (const s of spots) {
      if (placed >= want || !kit.length) break;
      const [model, h, depth] = kit[pick % kit.length];
      const [di, dj] = s.wall, floor = cellAt(lvl, s.a, s.b).baseFloor;
      const x = (s.a + 0.5) * c + di * (c / 2 - depth / 2 - 0.06), z = (s.b + 0.5) * c + dj * (c / 2 - depth / 2 - 0.06);
      const ceil = cellAt(lvl, s.a, s.b).baseCeil - floor;
      if (!clear(pts, x, z) || h > ceil - 0.3 || hidesDecal(def.decals, x, z, h)) continue;
      out.push([`meuble-${def.id}-${out.length}`, F + model + '.json', h, x, z, Math.atan2(-di, -dj), 0.85]);
      pts.push({ x, z, r: 1.3 });
      placed++; pick++;
    }
    // tapis au centre d'une pièce assez grande (sans collision) ; ventilateur au plafond
    const cx = room.reduce((t, [a]) => t + a, 0) / room.length, cz = room.reduce((t, [, b]) => t + b, 0) / room.length;
    const mid = [Math.floor(cx), Math.floor(cz)];
    let block = 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) if (inRoom(mid[0] + di, mid[1] + dj)) block++;
    if (block === 9) {
      const x = (mid[0] + 0.5) * c, z = (mid[1] + 0.5) * c, cl = cellAt(lvl, ...mid);
      if (RUG[kind] && pts.every(p => Math.hypot(p.x - x, p.z - z) > 0.9 || p.r < 1.2))
        out.push([`tapis-${def.id}-${out.length}`, F + RUG[kind] + '.json', 0.03, x, z, R() < 0.5 ? 0 : Math.PI / 2, 0.9, { fly: 0.005 }]);
      const room_h = cl.baseCeil - cl.baseFloor;
      if (FAN.has(kind) && room_h >= 2.6 && room_h <= 4)
        out.push([`ventilo-${def.id}-${out.length}`, F + 'ceilingFan.json', 0.45, x, z, R() * Math.PI, 0.9, { fly: room_h - 0.47 }]);
    }
  }
  return out;
}

export function clutter(def, props) {
  const out = [];
  for (const [name, path, h, x, z, rot, , opt = {}] of props) {
    if (opt.enemy || opt.fly) continue;
    const S = SURFACES[path.split('/').pop()];
    if (!S) continue;
    // déjà un objet posé dessus (écran du niveau…) : on n'ajoute rien
    if (props.some(p => p[0] !== name && !p[7]?.enemy && Math.hypot(p[3] - x, p[4] - z) < 0.5)) continue;
    const R = rng(hash(def.id + ':' + name));
    if (R() > S.p) continue;
    const n = S.n > 1 && R() < 0.5 ? 2 : 1;
    const c = Math.cos(rot), s = Math.sin(rot);
    const used = new Set();
    for (let k = 0; k < n; k++) {
      let it = Math.floor(R() * S.items.length);
      if (used.has(it)) it = (it + 1) % S.items.length;
      used.add(it);
      const [model, ih] = S.items[it];
      const lx = (n === 2 ? (k ? 0.28 : -0.28) : 0) + (R() - 0.5) * 0.12, lz = (R() - 0.5) * 0.08;   // repère du meuble
      const px = x + lx * c + lz * s, pz = z - lx * s + lz * c;
      if (hidesDecal(def.decals, px, pz, h + ih)) continue;
      out.push([`objet-${def.id}-${out.length}`, F + model + '.json', ih, px, pz, rot + (R() - 0.5) * 0.5, 0.9, { fly: h }]);
    }
  }
  return out;
}

// Images à plat (planches 7 et 8 de Chris) : [texture, largeur, profondeur]. Seules celles déjà découpées dans
// assets/decor sont listées dans FLAT_READY (vide tant que les planches ne sont pas arrivées : rien n'est posé).
export const FLAT_READY = new Set([]);
export const FLAT_KITS = {
  ceil: { office: [['pl_neon.webp', 1.2, 0.6], ['pl_detecteur.webp', 0.25, 0.25], ['pl_grille.webp', 0.6, 0.6]],
    bar: [['pl_grille.webp', 0.6, 0.6], ['pl_detecteur.webp', 0.25, 0.25]], kitchen: [['pl_grille.webp', 0.6, 0.6], ['pl_neon.webp', 1.2, 0.6]],
    bathroom: [['pl_grille.webp', 0.6, 0.6]], storage: [['pl_dalle.webp', 0.6, 0.6], ['pl_sprinkler.webp', 0.2, 0.2]],
    shop: [['pl_neon.webp', 1.2, 0.6], ['pl_sprinkler.webp', 0.2, 0.2]], living: [['pl_detecteur.webp', 0.25, 0.25]], lobby: [['pl_grille.webp', 0.6, 0.6]] },
  floor: { office: [['so_papiers.webp', 0.9, 0.7]], storage: [['so_huile.webp', 0.9, 0.7], ['so_gravats.webp', 0.8, 0.8]],
    bathroom: [['so_flaque.webp', 1.0, 0.8]], kitchen: [['so_flaque.webp', 0.9, 0.7]], shop: [['so_verre.webp', 0.8, 0.6], ['so_papiers.webp', 0.9, 0.7]],
    bar: [['so_verre.webp', 0.8, 0.6]], lobby: [['so_douilles.webp', 0.7, 0.5]] },
};
export function flatsFor(def, lvl, ready = FLAT_READY) {
  const out = [];
  if (!def.legend || !ready.size) return out;
  const c = lvl.cell, done = new Set();
  for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) {
    const cell = cellAt(lvl, i, j), kind = !cell.solid && !cell.door && !cell.water && cell.baseCeil !== Infinity && def.legend[cell.ch]?.furnish;
    if (!kind) continue;
    const R = rng(hash(def.id + ':flat:' + i + ',' + j));
    if (R() > 0.22) continue;                                     // une case sur cinq environ
    for (const on of ['ceil', 'floor']) {
      const kit = (FLAT_KITS[on][kind] ?? []).filter(([t]) => ready.has(t));
      if (!kit.length || (on === 'floor' && R() > 0.5)) continue;
      const [tex, w, h] = kit[Math.floor(R() * kit.length)];
      const key = on + ':' + cell.ch + ':' + tex;
      if (on === 'floor' && done.has(key)) continue;              // une flaque ou un tas de papiers par pièce suffit
      done.add(key);
      out.push({ x: (i + 0.5) * c + (R() - 0.5) * 0.5, z: (j + 0.5) * c + (R() - 0.5) * 0.5, w, h, rot: on === 'ceil' ? 0 : R() * Math.PI * 2, tex, on });
    }
  }
  return out;
}

// Appliqué une fois par niveau, au chargement du module des niveaux
export function enrich(def, lvl) {
  if (def.enriched) return def;
  const meubles = furnish(def, lvl);
  const objets = clutter(def, [...(def.props ?? []), ...meubles]);
  def.props = [...(def.props ?? []), ...meubles, ...objets];
  const flats = flatsFor(def, lvl);
  def.flats = [...(def.flats ?? []), ...flats];
  def.enriched = { meubles: meubles.length, objets: objets.length, plats: flats.length };
  return def;
}
