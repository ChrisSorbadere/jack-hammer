// Niveau 2 (métro et souterrains) : validité du plan et accessibilité pas à pas (départ, interrupteurs, clés, sortie),
// sans raccourci imprévu. ⚠️ Ce test décrit la solution : ne pas le montrer à Chris.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import def from '../js/levels/niveau-2.js';
import { LEVELS, CAMPAIGN, nextLevel } from '../js/levels/index.js';
import { cellAt } from '../js/level.js';
import { TYPES } from '../js/enemies.js';
import { loadForTest, reachable, has, cellIndex } from './reach.js';

const L = loadForTest(def);
const { lvl, world } = L;
const start = lvl.start;
const sw = id => def.switches.find(s => s.id === id || s.target === id);
const key = c => def.keys.find(k => k.color === c);
const pick = t => def.pickups.find(p => p.type === t);
const cells = pred => { const out = []; for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) if (pred(cellAt(lvl, i, j))) out.push([i, j]); return out; };
const zoneCells = z => cells(c => c.zone === z && !c.solid);
const reachedZones = set => new Set([...set].map(k => { const [i, j] = k.split(',').map(Number); return cellAt(lvl, i, j).zone; }));
const exitCells = () => world.exits.flat().map(({ i, j }) => i + ',' + j);
const toxic = cells(c => c.hazard === 'toxic');
const JUMP = 1.4;
// climb 0,551 : sortie de l'eau au ras du bord (0,55 m au-dessus du « sol effectif » de nage, à l'arrondi près)
const reach = (o = {}, from = start) => reachable(L, from, { collapsed: o.boots ? [] : toxic, swim: true, climb: 0.551, ...o });
const at = (r, p) => has(r, lvl, p.x, p.z);

test('niveau 2 : dans la campagne, après le niveau 1', () => {
  assert.ok(LEVELS.includes(def));
  assert.deepEqual(CAMPAIGN.slice(0, 2), ['centre-ville', 'metro']);
  assert.equal(nextLevel('centre-ville'), def);
});

test('niveau 2 : grille rectangulaire, chaque caractère défini, bord fermé, tout sous un plafond', () => {
  assert.equal(def.rows.length, 56);
  for (const r of def.rows) assert.equal(r.length, 76);
  for (const ch of new Set(def.rows.join(''))) assert.ok(def.legend[ch], 'caractère sans légende : ' + ch);
  for (let i = 0; i < lvl.width; i++) { assert.ok(cellAt(lvl, i, 0).solid); assert.ok(cellAt(lvl, i, lvl.height - 1).solid); }
  for (let j = 0; j < lvl.height; j++) { assert.ok(cellAt(lvl, 0, j).solid); assert.ok(cellAt(lvl, lvl.width - 1, j).solid); }
  assert.deepEqual(cells(c => !c.solid && c.ceil === Infinity), [], 'aucune case à ciel ouvert (pas de survol au jetpack)');
});

test('niveau 2 : 4 zones à thème (et la rame), au moins 6 secrets, une sortie', () => {
  assert.deepEqual(Object.keys(def.zones).sort(), ['centrale', 'egouts', 'rame', 'station', 'tunnels']);
  for (const z of ['station', 'tunnels', 'egouts', 'centrale']) assert.ok(zoneCells(z).length > 40, 'zone ' + z);
  assert.ok(world.secrets.length >= 6, 'secrets : ' + world.secrets.length);
  assert.equal(world.exits.length, 1);
  assert.ok(def.par > 0 && def.bonus?.kind === 'trigger' && def.triggers.some(t => t.id === def.bonus.id));
});

test('niveau 2 : départ, objets, robots, clés et interrupteurs sur des cases libres', () => {
  const free = (x, z, what) => { const [i, j] = cellIndex(lvl, x, z); const c = cellAt(lvl, i, j); assert.ok(!c.solid && !c.door, `${what} dans un mur (${i},${j})`); };
  free(start.x, start.z, 'départ');
  assert.equal(cellAt(lvl, ...cellIndex(lvl, start.x, start.z)).zone, 'station');
  for (const p of def.pickups) free(p.x, p.z, 'objet ' + p.type);
  for (const k of def.keys) free(k.x, k.z, 'carte ' + k.color);
  for (const b of def.barrels) free(b.x, b.z, 'caisse');
  for (const s of def.switches) free(s.x, s.z, 'interrupteur ' + (s.id ?? s.target));
  for (const t of def.teleports) { free(t.x, t.z, 'téléporteur'); free(t.to[0], t.to[1], 'arrivée du téléporteur'); }
  for (const f of def.fixtures) free(f.x, f.z, f.kind);
  for (const [name, , , x, z] of def.props) free(x, z, name);
  const names = def.props.map(p => p[0]);
  assert.equal(new Set(names).size, names.length, 'noms en double dans props');
  // les robots ne sont pas dans l'eau ni sur le sol toxique (sauf les drones)
  for (const p of def.props.filter(p => p[7]?.enemy && !p[7].fly)) {
    const c = cellAt(lvl, ...cellIndex(lvl, p[3], p[4]));
    assert.ok(!c.water, p[0] + ' dans l\'eau');
  }
});

test('niveau 2 : un mini-boss, de nouveaux robots, une escouade avec chef, une arène', () => {
  const enemies = def.props.filter(p => p[7]?.enemy).map(p => p[7].enemy);
  const bosses = enemies.filter(e => TYPES[e.type]?.boss);
  assert.equal(bosses.length, 1);
  assert.equal(bosses[0].type, 'boss2');
  for (const t of ['kamikaze', 'shield', 'medic']) assert.ok(enemies.some(e => e.type === t), t);
  assert.ok(enemies.some(e => e.squad && e.leader));
  assert.equal(def.arenas.length, 1);
  for (const g of def.arenas[0].waves) {
    const w = enemies.filter(e => e.group === g);
    assert.ok(w.length > 0 && w.every(e => e.hidden && !e.skill), 'vague ' + g);
  }
  assert.ok(def.trains.length === 1 && def.trains[0].on === false, 'la rame attend son départ');
});

test('niveau 2 : déclencheurs cohérents (portes, groupes, interrupteurs, rame)', () => {
  const ids = new Set(world.doors.map(d => d.id).filter(Boolean));
  const robots = def.props.filter(p => p[7]?.enemy);
  for (const t of def.triggers) {
    for (const a of t.do) {
      if (a.open || a.close) assert.ok(ids.has(a.open ?? a.close), 'porte inconnue ' + (a.open ?? a.close));
      if (a.spawn) assert.ok(robots.some(p => p[7].enemy.group === a.spawn && p[7].enemy.hidden), 'groupe caché vide ' + a.spawn);
      if (a.teleport) assert.ok(world.teleports.some(x => x.id === a.teleport));
      if (a.train) assert.ok(def.trains.some(x => x.id === a.train));
      if (a.power != null) assert.ok(def.zones[a.zone], 'zone inconnue ' + a.zone);
    }
    for (const id of t.when.switches ?? []) assert.ok(def.switches.some(s => s.id === id), 'interrupteur inconnu ' + id);
    if (t.when.after) assert.ok(def.triggers.some(x => x.id === t.when.after), 'déclencheur inconnu ' + t.when.after);
    if (t.when.killed) for (const p of robots.filter(p => p[7].enemy.group === t.when.killed)) assert.equal(p[7].enemy.skill, undefined);
  }
  for (const s of def.switches) if (s.target) assert.ok(ids.has(s.target), 'cible inconnue ' + s.target);
  for (const a of def.arenas) for (const d of a.doors) assert.ok(ids.has(d), 'porte d\'arène inconnue ' + d);
  // chaque groupe caché a son déclencheur (ou son arène)
  const spawned = new Set([...def.triggers.flatMap(t => t.do.map(a => a.spawn)), ...def.arenas.flatMap(a => a.waves)]);
  for (const p of robots) if (p[7].enemy.hidden) assert.ok(spawned.has(p[7].enemy.group), 'groupe jamais réveillé : ' + p[7].enemy.group);
});

test('niveau 2 : la station seule au départ, aucun raccourci même en sautant', () => {
  const r = reach({ climb: JUMP });
  assert.deepEqual([...reachedZones(r)], ['station']);
  assert.ok(!exitCells().some(k => r.has(k)), 'sortie atteinte trop tôt');
  assert.ok(at(reach(), sw('guichet')), 'interrupteur du guichet (par le conduit)');
  assert.ok(!at(r, sw('manoeuvre')), 'quais fermés');
});

test('niveau 2 : progression complète jusqu\'à la sortie', () => {
  const open = new Set(['grille-quais']);
  // quais : le poste de manœuvre ; la rame reste fermée
  let r = reach({ open });
  assert.ok(at(r, sw('manoeuvre')), 'poste de manœuvre');
  assert.ok(at(r, sw('sirene-quais')), 'sirène des quais');
  assert.ok(!reachedZones(reach({ open, climb: JUMP })).has('rame'));
  // portes de la rame ouvertes : on monte, mais on ne va pas plus loin
  open.add('porte-rame');
  r = reach({ open, climb: JUMP });
  assert.ok(reachedZones(r).has('rame'));
  assert.ok(!reachedZones(r).has('tunnels'), 'tunnels avant le trajet');
  // arrivée : la station fantôme, les tunnels, l'aiguillage ; la carte bleue reste hors d'atteinte
  open.add('sortie-rame');
  r = reach({ open });
  for (const id of ['aiguillage', 'raccourci', 'sirene-depot']) assert.ok(at(r, sw(id)), 'interrupteur ' + id);
  assert.ok(at(r, pick('nightvision')) && at(r, pick('map')) && at(r, pick('rocket')), 'vision nocturne, plan, lance-roquettes');
  assert.ok(!at(reach({ open, climb: JUMP }), key('blue')), 'carte bleue sans la cage');
  assert.ok(!reachedZones(reach({ open, climb: JUMP, rockets: true })).has('egouts'));
  // le raccourci de service ramène aux quais
  const back = reach({ open: new Set([...open, 'porte-service']) }, { x: X(65), z: X(37) });
  assert.ok(at(back, sw('manoeuvre')), 'retour vers les quais');
  // cage ouverte : la passerelle et la carte bleue (par l'échelle)
  open.add('cage');
  r = reach({ open });
  assert.ok(at(r, key('blue')), 'carte bleue');
  // carte bleue : les égouts, le vestiaire et ses bottes, la station de pompage (échelle) ; la grille et le bassin restent fermés
  const keys = new Set(['blue']);
  r = reach({ open, keys });
  assert.ok(at(r, pick('boots')), 'bottes');
  assert.ok(at(r, sw('pompe')), 'pompe (échelle)');
  assert.ok(at(r, sw('vanne')), 'vanne (à la nage)');
  assert.ok(at(r, key('red')), 'carte rouge (en plongée)');
  assert.ok(!at(reachable(L, start, { open, keys, collapsed: toxic }), key('red')), 'carte rouge : il faut nager');
  assert.ok(!reachedZones(reach({ open, keys: new Set(['blue', 'red']), climb: JUMP, boots: true })).has('centrale'), 'grille du collecteur fermée');
  // grille levée, carte rouge, mais sans les bottes : le bassin toxique barre la route
  open.add('grille-collecteur'); keys.add('red');
  assert.ok(!reachedZones(reach({ open, keys })).has('centrale'), 'le bassin toxique est obligatoire');
  // avec les bottes : la centrale, ses deux interrupteurs ; la salle des turbines reste fermée
  r = reach({ open, keys, boots: true });
  for (const id of ['turbines', 'refroidissement', 'transfo']) assert.ok(at(r, sw(id)), 'interrupteur ' + id);
  assert.ok(!exitCells().some(k => r.has(k)));
  // salle des turbines : la mezzanine (échelle) ; la sortie après l'arène
  open.add('entree-turbines');
  r = reach({ open, keys, boots: true });
  assert.ok(at(r, sw('sirene-turbines')) && has(r, lvl, X(8), 7), 'salle des turbines et mezzanine (tourelle)');
  assert.ok(!exitCells().some(k => r.has(k)), 'sortie fermée pendant l\'arène');
  open.add('sortie-turbines');
  r = reach({ open, keys, boots: true });
  assert.ok(exitCells().some(k => r.has(k)), 'sortie atteinte');
});
const X = i => i * 2 + 1;

test('niveau 2 : les bottes avant la première zone toxique, les objets à idées présents', () => {
  const open = new Set(['grille-quais', 'porte-rame', 'sortie-rame', 'cage']);
  const r = reach({ open, keys: new Set(['blue']) });
  assert.ok(at(r, pick('boots')));
  for (const t of ['charges', 'mines', 'map', 'nightvision', 'boots']) assert.ok(pick(t), t);
});

test('niveau 2 : chaque secret est atteignable (une fois tout ouvert), les secrets fermés ne le sont pas sans leur mécanisme', () => {
  const open = new Set(world.doors.map(d => d.id).filter(Boolean));
  const keys = new Set(['blue', 'red']);
  const all = reach({ open, keys, boots: true, rockets: true, teleports: new Set(['consigne']) });
  world.secrets.forEach((s, k) => assert.ok(s.cells.some(({ i, j }) => all.has(i + ',' + j)), 'secret ' + k + ' en ' + s.cells[0].i + ',' + s.cells[0].j));
  const closed = new Set([...open].filter(id => id !== 'placard-transfo'));
  const without = reach({ open: closed, keys, boots: true });
  for (const s of world.secrets) if ('Z,Y'.split(',').includes(s.cells[0].cell.ch) || s.cells[0].cell.ch === ',') assert.ok(!s.cells.some(({ i, j }) => without.has(i + ',' + j)), 'secret ouvert sans son mécanisme : ' + s.cells[0].cell.ch);
  const dry = reachable(L, start, { open, keys });
  for (const s of world.secrets) if (s.cells[0].cell.ch === 'Q' || s.cells[0].cell.ch === 'R') assert.ok(!s.cells.some(({ i, j }) => dry.has(i + ',' + j)), 'grotte sans plonger');
});

test('niveau 2 : des lieux de vie meublés et des objets utilisables dans chaque zone', () => {
  const byZone = {};
  for (const p of def.props) {
    if (p[7]?.enemy) continue;
    const z = cellAt(lvl, ...cellIndex(lvl, p[3], p[4])).zone;
    byZone[z] ??= { furniture: 0, usable: 0 };
    if (/furniture|arcade|market/.test(p[1])) byZone[z].furniture++;
    if (p[7]?.use) byZone[z].usable++;
  }
  for (const z of ['station', 'tunnels', 'egouts', 'centrale']) {
    assert.ok(byZone[z]?.furniture >= 6, 'meubles en ' + z);
    assert.ok(byZone[z]?.usable >= 1, 'objet utilisable en ' + z);
  }
  assert.ok(def.mirrors.length >= 1);
});

test('niveau 2 : aucun objet ne sert de marchepied vers la passerelle du dépôt', () => {
  // la passerelle est 3,2 m au-dessus du dépôt : un objet de plus de 1,8 m à moins de 1,5 m de son bord permettrait d'y sauter
  for (const p of def.props) {
    if (p[7]?.enemy) continue;
    const [i, j] = cellIndex(lvl, p[3], p[4]);
    if (cellAt(lvl, i, j).ch !== 'p') continue;
    const nearEdge = p[3] > 146 - 1.5 - 0.6 && p[4] < 74 + 1;
    assert.ok(!(nearEdge && p[2] + (p[7]?.fly ?? 0) > 1.8), p[1] + ' près de la passerelle');
  }
});

test('niveau 2 : chaque décalque est posé sur un mur plein, face à un espace libre', () => {
  assert.ok(def.decals.length > 60);
  for (const d of def.decals) {
    const nx = Math.sin(d.rot), nz = Math.cos(d.rot);
    const back = cellAt(lvl, ...cellIndex(lvl, d.x - nx * 0.3, d.z - nz * 0.3));
    const front = cellAt(lvl, ...cellIndex(lvl, d.x + nx * 0.3, d.z + nz * 0.3));
    const aboveDoor = back.door && back.baseCeil - back.baseFloor < d.y - d.h / 2;
    assert.ok((back.solid && !back.fake) || aboveDoor, `mur derrière ${d.tex} (${d.x}, ${d.z})`);
    assert.ok(!front.solid, `espace devant ${d.tex} (${d.x}, ${d.z})`);
    assert.ok(d.y + d.h / 2 < front.baseCeil - front.baseFloor - 0.05, `${d.tex} touche le plafond (${d.x}, ${d.z})`);
    // tout le décalque sur le même mur (pas à cheval sur une ouverture)
    for (const s of [-1, 1]) {
      const ex = d.x + s * nz * (d.w / 2 - 0.05), ez = d.z - s * nx * (d.w / 2 - 0.05);
      const b = cellAt(lvl, ...cellIndex(lvl, ex - nx * 0.3, ez - nz * 0.3));
      assert.ok(b.solid || (b.door && aboveDoor), `${d.tex} (${d.x}, ${d.z}) déborde du mur`);
    }
  }
});

test('niveau 2 : aucun décalque n\'en chevauche un autre sur le même mur', () => {
  const D = def.decals.map(d => ({ ...d, u: d.rot === 0 || d.rot === Math.PI ? d.x : d.z }));
  for (let a = 0; a < D.length; a++) for (let b = a + 1; b < D.length; b++) {
    const p = D[a], q = D[b];
    if (p.rot !== q.rot || Math.abs((p.u === p.x ? p.z - q.z : p.x - q.x)) > 0.01) continue;
    const ox = Math.min(p.u + p.w / 2, q.u + q.w / 2) - Math.max(p.u - p.w / 2, q.u - q.w / 2);
    const oy = Math.min(p.y + p.h / 2, q.y + q.h / 2) - Math.max(p.y - p.h / 2, q.y - q.h / 2);
    assert.ok(ox < 0.02 || oy < 0.02, `${p.tex} (${p.x}, ${p.z}, y ${p.y}) chevauche ${q.tex} (${q.x}, ${q.z}, y ${q.y})`);
  }
});

test('niveau 2 : décoration intérieure dans chaque pièce, jamais cachée par un meuble ni posée sur un interrupteur ou un miroir', () => {
  const inner = def.decals.filter(d => d.inner);
  assert.ok(inner.length >= 50, 'décor intérieur : ' + inner.length);
  const along = (d, x, z) => { const nx = Math.sin(d.rot), nz = Math.cos(d.rot); return { u: (x - d.x) * nz - (z - d.z) * nx, depth: (x - d.x) * nx + (z - d.z) * nz }; };
  for (const d of inner) {
    const bottom = d.y - d.h / 2;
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
  // chaque pièce fermée (au moins 6 cases) a au moins un décalque
  const rooms = new Map();
  for (const [i, j] of cells(c => !c.solid && !c.door && c.zone !== 'rame')) {
    const ch = cellAt(lvl, i, j).ch;
    rooms.set(ch, (rooms.get(ch) ?? 0) + 1);
  }
  const decorated = new Set(def.decals.map(d => cellAt(lvl, ...cellIndex(lvl, d.x + Math.sin(d.rot) * 0.3, d.z + Math.cos(d.rot) * 0.3)).ch));
  const bare = [...rooms].filter(([ch, k]) => k >= 6 && !decorated.has(ch) && !/[1-8()[{}|tUWNQT]/.test(ch)).map(([ch]) => ch);
  assert.deepEqual(bare, [], 'pièces sans décoration');
});

import { existsSync } from 'node:fs';
test('niveau 2 : chaque texture et chaque image nommée existe', () => {
  const root = new URL('../', import.meta.url).pathname;
  const tex = new Set();
  for (const s of Object.values(def.legend)) for (const k of ['floorTex', 'ceilTex', 'wallTex', 'stepTex']) if (s[k]) tex.add(s[k].replace(/^crack:/, ''));
  for (const z of Object.values(def.zones)) if (z.wallTex) tex.add(z.wallTex);
  for (const t of tex) if (t.endsWith('.jpg')) assert.ok(existsSync(root + 'assets/textures/' + t), t);
  for (const d of def.decals) assert.ok(existsSync(root + 'assets/decor/' + d.tex), d.tex);
  for (const p of def.props) assert.ok(existsSync(root + p[1]), p[1]);
});
