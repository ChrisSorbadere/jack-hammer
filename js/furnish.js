// T60 — Intérieurs plus riches, sans encombrer (demande de Chris du 18/12).
// furnish() : quelques meubles le long des murs des pièces marquées `furnish: '<genre>'` dans la légende ;
// clutter() : de petits objets posés sur les bureaux, tables, comptoirs et étagères basses.
// Tout est déterministe (même tirage à chaque partie : les sauvegardes et les tests restent stables)
// et ajouté à la FIN de def.props (les indices des objets déjà là ne bougent pas).
import { cellAt } from './level.js';
import { NOTES } from './story.js';

const F = 'assets/furniture/';
// [modèle, hauteur, profondeur] — la face avant des modèles Kenney regarde vers +Z
export const KITS = {
  office: [['bookcaseClosed', 2.0, 0.45], ['sideTableDrawers', 0.72, 0.45], ['pottedPlant', 1.1, 0.5], ['lampSquareFloor', 1.6, 0.35], ['bookcaseOpenLow', 0.76, 0.4]],
  kitchen: [['kitchenCabinetDrawer', 0.95, 0.6], ['kitchenStoveElectric', 0.95, 0.6], ['kitchenFridgeSmall', 0.9, 0.6], ['kitchenCabinet', 0.95, 0.6]],
  bathroom: [['bathroomCabinetDrawer', 0.9, 0.45], ['trashcan', 0.5, 0.35], ['bathroomSinkSquare', 0.9, 0.5]],
  living: [['loungeSofa', 0.85, 0.85], ['bookcaseOpenLow', 0.76, 0.4], ['sideTable', 0.7, 0.45], ['lampSquareFloor', 1.6, 0.35], ['cabinetTelevision', 0.6, 0.45]],
  // 18/12 : plus de « bancs » Kenney (étroits : on aurait dit des chaises d'enfant) ; hauteurs recalées sur une vraie chaise
  bar: [['cabinetTelevision', 0.6, 0.45], ['pottedPlant', 1.1, 0.5], ['bookcaseOpenLow', 0.76, 0.4], ['speakerSmall', 0.6, 0.3]],
  shop: [['cardboardBoxClosed', 0.6, 0.5], ['pottedPlant', 1.2, 0.5], ['trashcan', 0.5, 0.35], ['cardboardBoxOpen', 0.6, 0.5]],
  storage: [['cardboardBoxClosed', 0.6, 0.5], ['bookcaseOpen', 2.0, 0.45], ['cardboardBoxOpen', 0.6, 0.5], ['coatRackStanding', 1.8, 0.4]],
  lobby: [['pottedPlant', 1.3, 0.5], ['sideTable', 0.7, 0.45], ['pottedPlant', 1.3, 0.5]],
};
const RUG = { office: 'rugRectangle', living: 'rugRound', bar: 'rugSquare', lobby: 'rugRectangle' };
const FAN = new Set(['living', 'bar', 'cafe']);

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
    && cell.baseCeil !== Infinity && def.legend[cell.ch]?.furnishProps !== false && def.legend[cell.ch]?.furnish) || null;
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
      let nearDoor = false;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) if (cellAt(lvl, a + di, b + dj).door) nearDoor = true;
      if (ok && wall && around >= 5 && !nearDoor) spots.push({ a, b, wall });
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
export const FLAT_READY = new Set(['pl_neon.webp', 'pl_grille.webp', 'pl_dalle.webp', 'pl_detecteur.webp', 'pl_gaine.webp',
  'so_flaque.webp', 'so_huile.webp', 'so_papiers.webp', 'so_verre.webp', 'so_gravats.webp', 'so_douilles.webp']);   // planches 7 et 8 reçues le 18/12
export const FLAT_KITS = {
  ceil: { office: [['pl_neon.webp', 1.2, 1.2], ['pl_detecteur.webp', 0.25, 0.25], ['pl_grille.webp', 0.6, 0.6]],
    bar: [['pl_grille.webp', 0.6, 0.6], ['pl_detecteur.webp', 0.25, 0.25]], cafe: [['pl_grille.webp', 0.6, 0.6], ['pl_detecteur.webp', 0.25, 0.25]], kitchen: [['pl_grille.webp', 0.6, 0.6], ['pl_neon.webp', 1.2, 1.2]],
    bathroom: [['pl_grille.webp', 0.6, 0.6]], storage: [['pl_dalle.webp', 0.6, 0.5], ['pl_gaine.webp', 1.6, 0.66]],
    shop: [['pl_neon.webp', 1.2, 1.2], ['pl_gaine.webp', 1.6, 0.66]], living: [['pl_detecteur.webp', 0.25, 0.25]], lobby: [['pl_grille.webp', 0.6, 0.6]] },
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
    if (R() > 0.12) continue;                                     // une case sur huit environ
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

// Deux décalques sur le même mur ? (même orientation à un tour près — π et −π sont le même mur — et même plan)
export function samePlane(a, b) {
  if (Math.cos(a.rot - b.rot) < 0.999) return false;
  const nx = Math.sin(a.rot), nz = Math.cos(a.rot);
  return Math.abs((b.x - a.x) * nx + (b.z - a.z) * nz) < 0.06;
}
// Deux décalques se chevauchent-ils (sur le même mur, marge m) ?
export function overlaps(a, b, m = 0.05) {
  if (!samePlane(a, b)) return false;
  const nx = Math.sin(a.rot), nz = Math.cos(a.rot), u = (b.x - a.x) * nz - (b.z - a.z) * nx;
  return Math.abs(u) < (a.w + b.w) / 2 + m && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + m;
}

// Petits éléments muraux (planches 1 à 6 de Chris) : [image, hauteur (m), hauteur du centre (m), largeur/hauteur de l'image]
export const WALL_ITEMS = {
  eq_interrupteur: [0.14, 1.1, 1.807], eq_thermostat: [0.14, 1.5, 1.373], eq_alarme: [0.16, 1.45, 1], eq_interphone: [0.32, 1.4, 0.564],
  eq_savon: [0.32, 1.25, 1.33], eq_sechemains: [0.28, 1.35, 1.137],
  et_livres: [0.4, 1.65, 2.646], et_cuisine: [0.5, 1.65, 1.916], et_archives: [0.55, 1.7, 1.865], et_pateres: [0.95, 1.35, 0.771],
  et_cles: [0.36, 1.5, 1.107], et_bain: [0.28, 1.5, 3.251],
  us_fissure: [1.0, 1.4, 0.975], us_humidite: [1.1, 1.6, 0.975], us_brule: [1.0, 1.1, 0.973], us_papierpeint: [1.1, 1.5, 0.908],
  us_rouille: [1.0, 1.5, 0.979], us_tag: [0.9, 1.3, 0.973],
  cu_couteaux: [0.32, 1.5, 1.074], cu_casseroles: [0.6, 1.65, 1.498], cu_hygiene: [0.42, 1.55, 0.748], cu_planches: [0.6, 1.45, 1.164],
  cu_platdujour: [0.55, 1.55, 0.775],
  bu_organigramme: [0.45, 1.55, 1.357], bu_graphique: [0.45, 1.55, 1.395], bu_reunion: [0.14, 1.7, 2.632], bu_tableauelec: [0.65, 1.45, 0.947],
  bu_cables: [0.28, 2.35, 3.057], bu_ecran: [0.6, 1.6, 1.506],
  pa_toilettes: [0.32, 1.7, 1.305], pa_fumer: [0.4, 1.6, 0.742], pa_glissant: [0.27, 1.5, 1.506], pa_papier: [0.2, 0.75, 1.666],
  pa_personnel: [0.2, 1.7, 2.094], pa_plan: [0.4, 1.55, 1.312],
};
export const WALL_KITS = {
  office: ['eq_interrupteur', 'eq_thermostat', 'eq_alarme', 'eq_interphone', 'et_livres', 'et_archives', 'bu_organigramme', 'bu_graphique', 'bu_ecran', 'bu_tableauelec', 'pa_plan', 'pa_fumer', 'bu_reunion', 'us_fissure'],
  kitchen: ['eq_interrupteur', 'cu_couteaux', 'cu_casseroles', 'cu_hygiene', 'cu_planches', 'cu_platdujour', 'et_cuisine', 'pa_glissant'],
  bathroom: ['eq_savon', 'eq_sechemains', 'pa_papier', 'et_bain', 'pa_glissant', 'us_humidite'],
  living: ['eq_interrupteur', 'eq_thermostat', 'et_livres', 'et_pateres', 'us_papierpeint', 'us_humidite', 'eq_interphone'],
  bar: ['cu_platdujour', 'pa_fumer', 'eq_interrupteur', 'us_tag', 'et_cuisine'],
  cafe: ['cu_platdujour', 'pa_fumer', 'eq_interrupteur'],
  shop: ['pa_personnel', 'eq_alarme', 'pa_fumer', 'us_tag', 'us_brule', 'eq_interrupteur'],
  storage: ['et_archives', 'et_cles', 'bu_tableauelec', 'bu_cables', 'us_rouille', 'us_humidite', 'pa_personnel', 'et_pateres'],
  lobby: ['pa_plan', 'eq_alarme', 'bu_ecran', 'pa_fumer'],
};
// Décalques muraux ajoutés : sur un mur plein de la pièce, sans chevaucher un autre décalque, jamais derrière un meuble,
// ni sur un interrupteur ou un miroir, et sous le plafond (mêmes règles que les tests des niveaux)
export function wallDecor(def, lvl) {
  const out = [];
  if (!def.legend) return out;
  const c = lvl.cell, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const decals = [...(def.decals ?? [])];
  const along = (d, x, z) => { const nx = Math.sin(d.rot), nz = Math.cos(d.rot); return { u: (x - d.x) * nz - (z - d.z) * nx, depth: (x - d.x) * nx + (z - d.z) * nz }; };
  const fits = d => {
    for (const p of def.props ?? []) {
      if (p[7]?.enemy) continue;
      const { u, depth } = along(d, p[3], p[4]);
      if (depth > -0.1 && depth < 1.2 && Math.abs(u) < d.w / 2 + 0.5 && p[2] + (p[7]?.fly ?? 0) > d.y - d.h / 2) return false;
    }
    for (const s of def.switches ?? []) { const { u, depth } = along(d, s.x, s.z); if (Math.abs(depth) < 0.5 && Math.abs(u) < d.w / 2 + 0.5) return false; }
    for (const m of def.mirrors ?? []) { const { u, depth } = along(d, m.x, m.z); if (Math.abs(depth) < 0.5 && Math.abs(u) < (d.w + m.w) / 2 + 0.2) return false; }
    for (const e of decals) {
      if (!samePlane(e, d)) continue;
      if (overlaps(d, e, 0.15)) return false;
    }
    return true;
  };
  const per = {};
  for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) {
    const cell = cellAt(lvl, i, j), kind = !cell.solid && !cell.door && !cell.lift && !cell.water && cell.baseCeil !== Infinity && def.legend[cell.ch]?.furnish;
    if (!kind || !WALL_KITS[kind]) continue;
    const R = rng(hash(def.id + ':mur:' + i + ',' + j));
    if (R() > 0.3) continue;
    let nearDoor = false;                                           // jamais à côté d'une porte
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) if (cellAt(lvl, i + di, j + dj).door) nearDoor = true;
    if (nearDoor) continue;
    for (const [di, dj] of dirs) {
      const n = cellAt(lvl, i + di, j + dj);
      if (!n.solid || n.fake || n.breakable || n.door) continue;
      const kit = WALL_KITS[kind], name = kit[Math.floor(R() * kit.length)];
      const key = cell.ch + ':' + name;
      if ((per[key] ?? 0) >= 2) continue;                          // pas trois fois la même chose dans une pièce
      const [h, y, aspect] = WALL_ITEMS[name], w = +(h * aspect).toFixed(3);
      const room = cell.baseCeil - cell.baseFloor;
      if (y + h / 2 > room - 0.15) continue;
      const rot = Math.atan2(-di, -dj), slide = (R() - 0.5) * Math.max(0, c - w - 0.3);
      const x = +((i + 0.5) * c + di * c / 2 + (dj ? slide : 0)).toFixed(3), z = +((j + 0.5) * c + dj * c / 2 + (di ? slide : 0)).toFixed(3);
      const d = { x, z, y, w, h, rot, tex: name + '.webp', lit: false, inner: true };
      if (!fits(d)) continue;
      decals.push(d); out.push(d); per[key] = (per[key] ?? 0) + 1;
      break;                                                         // un élément par case au plus
    }
  }
  // une hotte au-dessus de chaque cuisinière, sur le mur derrière elle
  for (const p of def.props ?? []) {
    if (!/kitchenStove/.test(p[1]) || p[7]?.enemy) continue;
    const r = p[5], bx = -Math.sin(r), bz = -Math.cos(r);
    const i = Math.floor((p[3] + bx * 0.9) / c), j = Math.floor((p[4] + bz * 0.9) / c);
    const back = cellAt(lvl, i, j), here = cellAt(lvl, Math.floor(p[3] / c), Math.floor(p[4] / c));
    if (!back.solid || back.fake || back.breakable || Math.abs(bx * bz) > 1e-6) continue;
    const x = Math.abs(bx) > 0.5 ? (bx > 0 ? i * c : (i + 1) * c) : p[3], z = Math.abs(bz) > 0.5 ? (bz > 0 ? j * c : (j + 1) * c) : p[4];
    const [h, , aspect] = [0.62, 0, 1.658], y = Math.min(here.baseCeil - here.baseFloor - 0.45, 2.05);
    const d = { x: +x.toFixed(3), z: +z.toFixed(3), y, w: +(h * aspect).toFixed(3), h, rot: r, tex: 'cu_hotte.webp', lit: false, inner: true };
    if (y - h / 2 > p[2] + 0.4 && decals.every(e => !samePlane(e, d) || Math.hypot(e.x - d.x, e.z - d.z) > 1.2)) { decals.push(d); out.push(d); }
  }
  return out;
}

// T63 : notes et journaux de robots posés sur des surfaces libres (bureaux, tables, comptoirs), bien répartis dans le niveau
const NOTE_SURFACES = ['desk.json', 'deskCorner.json', 'table.json', 'tableRound.json', 'sideTable.json', 'sideTableDrawers.json',
  'kitchenBar.json', 'kitchenCabinet.json', 'kitchenCabinetDrawer.json', 'bookcaseOpenLow.json', 'cabinetTelevision.json'];
export const NOTE_MODEL = { paper: ['books.json', 0.12], log: ['laptop.json', 0.22] };
export function notesFor(def, notes = NOTES[def.id] ?? []) {
  const out = [];
  if (!notes.length) return out;
  const props = def.props ?? [];
  const cand = props.filter(([name, path, , x, z, , , opt = {}]) => !opt.enemy && !opt.fly && NOTE_SURFACES.includes(path.split('/').pop())
    && !props.some(p => p[0] !== name && !p[7]?.enemy && Math.hypot(p[3] - x, p[4] - z) < 0.5))
    .sort((a, b) => hash(def.id + a[0]) - hash(def.id + b[0]));
  const picked = [];
  for (const minD of [30, 18, 8, 0]) for (const c of cand) {
    if (picked.length >= notes.length) break;
    if (picked.includes(c) || picked.some(p => Math.hypot(p[3] - c[3], p[4] - c[4]) < minD)) continue;
    const [model, h] = NOTE_MODEL[notes[picked.length].kind] ?? NOTE_MODEL.paper;
    if (hidesDecal(def.decals, c[3], c[4], c[2] + h)) continue;
    picked.push(c);
  }
  picked.forEach((c, k) => {
    const [model, h] = NOTE_MODEL[notes[k].kind] ?? NOTE_MODEL.paper;
    out.push([`note-${def.id}-${k}`, F + model, h, c[3], c[4], c[5] + 0.3, 0.9, { fly: c[2], use: { note: k } }]);
  });
  return out;
}

// T63 : flaques à ciel ouvert dans les zones où il pleut (environ une case sur trente)
export function puddlesFor(def, lvl) {
  const out = [];
  for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) {
    const cell = cellAt(lvl, i, j);
    if (cell.solid || cell.door || cell.water || cell.baseCeil !== Infinity || def.zones?.[cell.zone]?.weather !== 'rain') continue;
    const R = rng(hash(def.id + ':flaque:' + i + ',' + j));
    if (R() > 0.035) continue;
    const w = 1.2 + R() * 1.1;
    out.push({ x: (i + 0.5) * lvl.cell + (R() - 0.5) * 0.6, z: (j + 0.5) * lvl.cell + (R() - 0.5) * 0.6, w, h: w * (0.7 + R() * 0.3), rot: R() * Math.PI * 2, tex: 'so_flaque.webp', on: 'floor' });
  }
  return out;
}

// Appliqué une fois par niveau, au chargement du module des niveaux
export function enrich(def, lvl) {
  if (def.enriched) return def;
  const meubles = furnish(def, lvl);
  const notes = notesFor({ ...def, props: [...(def.props ?? []), ...meubles] });
  const objets = clutter(def, [...(def.props ?? []), ...meubles, ...notes]);
  def.props = [...(def.props ?? []), ...meubles, ...notes, ...objets];
  const murs = wallDecor({ ...def, props: def.props }, lvl);
  if (murs.length) def.decals = [...(def.decals ?? []), ...murs];
  const flats = [...flatsFor(def, lvl), ...puddlesFor(def, lvl)];
  def.flats = [...(def.flats ?? []), ...flats];
  def.enriched = { meubles: meubles.length, objets: objets.length, plats: flats.length, murs: murs.length, notes: notes.length };
  return def;
}
