// Niveau 1 : validité du plan et accessibilité pas à pas (départ, interrupteurs, clés, sortie), sans raccourci imprévu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import def from '../js/levels/niveau-1.js';
import { LEVELS, CAMPAIGN } from '../js/levels/index.js';
import { cellAt } from '../js/level.js';
import { loadForTest, reachable, has, cellIndex } from './reach.js';

const L = loadForTest(def);
const { lvl, world } = L;
const start = lvl.start;
const sw = id => def.switches.find(s => s.id === id || s.target === id);
const key = c => def.keys.find(k => k.color === c);
const zoneCells = z => { const out = []; for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) if (cellAt(lvl, i, j).zone === z && !cellAt(lvl, i, j).solid) out.push([i, j]); return out; };
const reachedZones = set => new Set([...set].map(k => { const [i, j] = k.split(',').map(Number); return cellAt(lvl, i, j).zone; }));
const exitCells = () => world.exits.flat().map(({ i, j }) => i + ',' + j);
const JUMP = 1.4;

test('niveau 1 : dans la campagne à la place de la rue d\'essai', () => {
  assert.ok(LEVELS.includes(def));
  assert.equal(CAMPAIGN[0], 'centre-ville');
  assert.ok(!CAMPAIGN.includes('rue-essai'));
  assert.ok(LEVELS.some(l => l.id === 'rue-essai'), 'la rue d\'essai reste disponible pour les tests');
});

test('niveau 1 : grille rectangulaire, chaque caractère défini dans la légende', () => {
  assert.equal(def.rows.length, 56);
  for (const r of def.rows) assert.equal(r.length, 72);
  const used = new Set(def.rows.join(''));
  for (const ch of used) assert.ok(def.legend[ch], 'caractère sans légende : ' + ch);
  // le bord de la carte est fermé
  for (let i = 0; i < lvl.width; i++) { assert.ok(cellAt(lvl, i, 0).solid); assert.ok(cellAt(lvl, i, lvl.height - 1).solid); }
  for (let j = 0; j < lvl.height; j++) { assert.ok(cellAt(lvl, 0, j).solid); assert.ok(cellAt(lvl, lvl.width - 1, j).solid); }
});

test('niveau 1 : 4 zones à thème, au moins 6 secrets, une sortie', () => {
  assert.deepEqual(Object.keys(def.zones).sort(), ['bureaux', 'parking', 'rue', 'toits']);
  for (const z of Object.keys(def.zones)) assert.ok(zoneCells(z).length > 40, 'zone ' + z);
  assert.ok(world.secrets.length >= 6, 'secrets : ' + world.secrets.length);
  assert.equal(world.exits.filter(cells => !cells[0].cell.secretExit).length, 1, 'une sortie (plus la sortie secrète, T41)');
});

test('niveau 1 : départ, objets, robots, clés et interrupteurs sur des cases libres', () => {
  const free = (x, z, what) => { const [i, j] = cellIndex(lvl, x, z); const c = cellAt(lvl, i, j); assert.ok(!c.solid && !c.door, `${what} dans un mur (${i},${j})`); };
  free(start.x, start.z, 'départ');
  assert.equal(cellAt(lvl, ...cellIndex(lvl, start.x, start.z)).zone, 'rue');
  for (const p of def.pickups) free(p.x, p.z, 'objet ' + p.type);
  for (const k of def.keys) free(k.x, k.z, 'carte ' + k.color);
  for (const b of def.barrels) free(b.x, b.z, 'caisse');
  for (const s of def.switches) free(s.x, s.z, 'interrupteur ' + (s.id ?? s.target));
  for (const t of def.teleports) { free(t.x, t.z, 'téléporteur'); free(t.to[0], t.to[1], 'arrivée du téléporteur'); }
  for (const [name, , , x, z] of def.props) free(x, z, name);
  const names = def.props.map(p => p[0]);
  assert.equal(new Set(names).size, names.length, 'noms en double dans props');
});

test('niveau 1 : déclencheurs cohérents (portes, groupes, interrupteurs)', () => {
  const ids = new Set(world.doors.map(d => d.id).filter(Boolean));
  const liftIds = new Set(world.lifts.map(l => l.id));
  const robots = def.props.filter(p => p[7]?.enemy);
  for (const t of def.triggers) {
    for (const a of t.do) {
      if (a.open || a.close) assert.ok(ids.has(a.open ?? a.close), 'porte inconnue ' + (a.open ?? a.close));
      if (a.lift) assert.ok(liftIds.has(a.lift), 'ascenseur inconnu ' + a.lift);
      if (a.spawn) assert.ok(robots.some(p => p[7].enemy.group === a.spawn && p[7].enemy.hidden), 'groupe caché vide ' + a.spawn);
      if (a.teleport) assert.ok(world.teleports.some(x => x.id === a.teleport));
    }
    for (const id of t.when.switches ?? []) assert.ok(def.switches.some(s => s.id === id), 'interrupteur inconnu ' + id);
    // un groupe à détruire ne doit dépendre d'aucune difficulté (sinon blocage en Facile)
    if (t.when.killed) {
      const g = robots.filter(p => p[7].enemy.group === t.when.killed);
      assert.ok(g.length > 0);
      for (const p of g) assert.equal(p[7].enemy.skill, undefined, 'robot réservé dans le groupe ' + t.when.killed);
    }
  }
  for (const s of def.switches) if (s.target) assert.ok(ids.has(s.target) || liftIds.has(s.target), 'cible inconnue ' + s.target);
});

test('niveau 1 : la rue seule au départ, aucun raccourci même en sautant', () => {
  const r = reachable(L, start, { climb: JUMP });
  assert.deepEqual([...reachedZones(r)], ['rue']);
  assert.ok(!exitCells().some(k => r.has(k)), 'sortie atteinte trop tôt');
  const walk = reachable(L, start);
  assert.ok(has(walk, lvl, sw('grille').x, sw('grille').z), 'interrupteur de la supérette');
  assert.ok(has(walk, lvl, sw('courant-rue').x, sw('courant-rue').z), 'interrupteur du café');
});

test('niveau 1 : progression complète jusqu\'à la sortie', () => {
  const open = new Set(['grille-parking']);
  // parking : loge accessible, archives fermées
  let r = reachable(L, start, { open });
  const loge = def.switches.find(s => s.target === 'porte-archives');
  assert.ok(has(r, lvl, loge.x, loge.z), 'loge du gardien');
  assert.ok(!has(r, lvl, key('blue').x, key('blue').z));
  assert.ok(!reachedZones(reachable(L, start, { open, climb: JUMP })).has('bureaux'));
  // porte temporisée ouverte : carte bleue
  open.add('porte-archives');
  r = reachable(L, start, { open });
  assert.ok(has(r, lvl, key('blue').x, key('blue').z), 'carte bleue');
  // carte bleue : les bureaux ; l'étage reste fermé
  const keys = new Set(['blue']);
  r = reachable(L, start, { open, keys });
  for (const id of ['securite', 'serveurs']) assert.ok(has(r, lvl, sw(id).x, sw(id).z), 'interrupteur ' + id);
  assert.ok(has(r, lvl, sw('entree').x, sw('entree').z), 'interrupteur de l\'entrée');
  const r2 = reachable(L, start, { open, keys, climb: JUMP });
  assert.ok(!has(r2, lvl, key('red').x, key('red').z), 'étage fermé');
  // éboulement de l'escalier : on ressort par l'entrée principale
  const collapsed = [[27, 20], [28, 20], [27, 21], [28, 21]];
  const lobby = { x: 70, z: 70 };
  assert.ok(!reachedZones(reachable(L, lobby, { open, keys, collapsed })).has('rue'));
  assert.ok(reachedZones(reachable(L, lobby, { open: new Set([...open, 'entree']), keys, collapsed })).has('parking'));
  // courant rétabli : l'ascenseur, la carte rouge, le lance-roquettes ; pas les toits
  open.add('porte-ascenseur');
  r = reachable(L, lobby, { open, keys, collapsed });
  assert.ok(has(r, lvl, key('red').x, key('red').z), 'carte rouge');
  const rocket = def.pickups.find(p => p.type === 'rocket');
  assert.ok(has(r, lvl, rocket.x, rocket.z), 'lance-roquettes');
  assert.ok(!reachedZones(reachable(L, lobby, { open, keys, collapsed, climb: JUMP })).has('toits'));
  // carte rouge : les toits et le jetpack ; le château d'eau reste hors d'atteinte sans jetpack
  keys.add('red');
  r = reachable(L, lobby, { open, keys, collapsed });
  const jet = def.pickups.find(p => p.type === 'jetpack');
  assert.ok(has(r, lvl, jet.x, jet.z), 'jetpack');
  const rj = reachable(L, lobby, { open, keys, collapsed, climb: JUMP, rockets: true });
  assert.ok(!has(rj, lvl, key('yellow').x, key('yellow').z), 'carte jaune sans jetpack');
  // avec le jetpack (6,5 m au-dessus du sol), on atteint le château d'eau depuis un toit voisin
  const [ki, kj] = cellIndex(lvl, key('yellow').x, key('yellow').z);
  const top = cellAt(lvl, ki, kj).floor;
  let near = false;
  for (const k of r) {
    const [i, j] = k.split(',').map(Number), c = cellAt(lvl, i, j);
    if (c.zone !== 'toits' || c.ceil !== Infinity) continue;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = cellAt(lvl, i + di, j + dj);
      if (n.ch === cellAt(lvl, ki, kj).ch && top - c.floor <= 6.0) near = true;
    }
  }
  assert.ok(near, 'château d\'eau à portée de jetpack');
  // pas de descente vers la rue tant que le monte-charge est en bas
  const roofs = reachable(L, { x: 120, z: 60 }, { open, keys, collapsed, climb: JUMP, rockets: true });
  assert.ok(!reachedZones(roofs).has('rue'), 'toits fermés vers la rue');
  // carte jaune : le monte-charge monte, la barrière s'ouvre, il redescend : la station et la sortie
  keys.add('yellow'); open.add('barriere');
  const tower = { x: key('yellow').x, z: key('yellow').z };
  r = reachable(L, tower, { open, keys, lifts: { 'monte-charge': 'both' } });
  assert.ok(exitCells().some(k => r.has(k)), 'sortie atteinte');
});

test('niveau 1 : chaque secret est atteignable (une fois tout ouvert)', () => {
  const open = new Set(world.doors.map(d => d.id).filter(Boolean));
  const keys = new Set(['blue', 'red', 'yellow']);
  const all = reachable(L, start, { open, keys, rockets: true, teleports: new Set(['enseigne']), lifts: { 'monte-charge': 'both' } });
  world.secrets.forEach((s, k) => assert.ok(s.cells.some(({ i, j }) => all.has(i + ',' + j)), 'secret ' + k + ' en ' + s.cells[0].i + ',' + s.cells[0].j));
  // les secrets fermés (placard, corniche, cabane) ne s'atteignent pas sans leur mécanisme
  const closed = new Set([...open].filter(id => id !== 'placard-loge'));
  const without = reachable(L, start, { open: closed, keys, lifts: { 'monte-charge': 'both' } });
  const types = new Set(['?', 'l', '$']);
  for (const s of world.secrets) if (types.has(s.cells[0].cell.ch)) assert.ok(!s.cells.some(({ i, j }) => without.has(i + ',' + j)), 'secret ouvert sans son mécanisme : ' + s.cells[0].cell.ch);
});

test('niveau 1 : des lieux de vie meublés et des objets utilisables dans chaque zone', () => {
  const byZone = {};
  for (const p of def.props) {
    if (p[7]?.enemy) continue;
    const z = cellAt(lvl, ...cellIndex(lvl, p[3], p[4])).zone;
    byZone[z] ??= { furniture: 0, usable: 0 };
    if (/furniture|arcade|market/.test(p[1])) byZone[z].furniture++;
    if (p[7]?.use) byZone[z].usable++;
  }
  for (const z of ['rue', 'parking', 'bureaux', 'toits']) {
    assert.ok(byZone[z]?.furniture >= 6, 'meubles en ' + z);
    assert.ok(byZone[z]?.usable >= 1, 'objet utilisable en ' + z);
  }
  assert.ok(def.mirrors.length >= 1);
});

test('niveau 1 : chaque décalque (fenêtre, vitrine) est posé sur un mur plein, face à un espace libre', () => {
  assert.ok(def.decals.length > 60);
  for (const d of def.decals) {
    const nx = Math.sin(d.rot), nz = Math.cos(d.rot);
    const back = cellAt(lvl, ...cellIndex(lvl, d.x - nx * 0.3, d.z - nz * 0.3));
    const front = cellAt(lvl, ...cellIndex(lvl, d.x + nx * 0.3, d.z + nz * 0.3));
    const aboveDoor = back.door && back.baseCeil - back.baseFloor < d.y - d.h / 2;   // enseigne au-dessus d'une porte (sur le linteau)
    assert.ok(back.solid || aboveDoor, `mur derrière ${d.tex} (${d.x}, ${d.z})`);
    assert.ok(!front.solid, `espace devant ${d.tex} (${d.x}, ${d.z})`);
    assert.ok(d.y + d.h / 2 < back.top - front.floor + 0.01, `${d.tex} dépasse du toit (${d.x}, ${d.z})`);
  }
});

test('niveau 1 : aucun décalque n\'en chevauche un autre sur le même mur', () => {
  const D = def.decals.map(d => ({ ...d, u: d.rot === 0 || d.rot === Math.PI ? d.x : d.z }));
  for (let a = 0; a < D.length; a++) for (let b = a + 1; b < D.length; b++) {
    const p = D[a], q = D[b];
    if (p.rot !== q.rot || Math.abs((p.u === p.x ? p.z - q.z : p.x - q.x)) > 0.01) continue;
    const ox = Math.min(p.u + p.w / 2, q.u + q.w / 2) - Math.max(p.u - p.w / 2, q.u - q.w / 2);
    const oy = Math.min(p.y + p.h / 2, q.y + q.h / 2) - Math.max(p.y - p.h / 2, q.y - q.h / 2);
    assert.ok(ox < 0.02 || oy < 0.02, `${p.tex} (${p.x}, ${p.z}, y ${p.y}) chevauche ${q.tex} (${q.x}, ${q.z}, y ${q.y})`);
  }
});

test('niveau 1 : décoration intérieure jamais cachée par un meuble ni posée sur un interrupteur ou un miroir', () => {
  const inner = def.decals.filter(d => d.inner);
  assert.ok(inner.length >= 50);
  const along = (d, x, z) => { const nx = Math.sin(d.rot), nz = Math.cos(d.rot); return { u: (x - d.x) * nz - (z - d.z) * nx, depth: (x - d.x) * nx + (z - d.z) * nz }; };
  for (const d of inner) {
    const bottom = d.y - d.h / 2, top = d.y + d.h / 2;
    const front = cellAt(lvl, ...cellIndex(lvl, d.x + Math.sin(d.rot) * 0.3, d.z + Math.cos(d.rot) * 0.3));
    assert.ok(top < front.baseCeil - front.baseFloor - 0.1, `${d.tex} touche le plafond (${d.x}, ${d.z})`);
    for (const p of def.props) {
      if (p[7]?.enemy) continue;
      const { u, depth } = along(d, p[3], p[4]);
      const h = p[2] + (p[7]?.fly ?? 0);
      if (depth > -0.1 && depth < 1.1 && Math.abs(u) < d.w / 2 + 0.45 && h > bottom + 0.05) assert.fail(`${d.tex} (${d.x}, ${d.z}) caché par ${p[1]}`);
    }
    for (const s of def.switches) {
      const { u, depth } = along(d, s.x, s.z);
      if (Math.abs(depth) < 0.4 && Math.abs(u) < d.w / 2 + 0.4) assert.fail(`${d.tex} (${d.x}, ${d.z}) sur l'interrupteur ${s.id ?? s.target}`);
    }
    for (const m of def.mirrors) {
      const { u, depth } = along(d, m.x, m.z);
      if (Math.abs(depth) < 0.4 && Math.abs(u) < (d.w + m.w) / 2 + 0.1) assert.fail(`${d.tex} sur un miroir`);
    }
  }
});
