// Niveau 3 (spatioport) : validité du plan et accessibilité pas à pas (départ, interrupteurs, clés, sortie),
// sans raccourci imprévu. ⚠️ Ce test décrit la solution : ne pas le montrer à Chris.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import def from '../js/levels/niveau-3.js';
import { LEVELS, CAMPAIGN, nextLevel } from '../js/levels/index.js';
import { cellAt } from '../js/level.js';
import { TYPES } from '../js/enemies.js';
import { NOTES, BRIEFINGS } from '../js/story.js';
import { loadForTest, reachable, has, cellIndex } from './reach.js';

const L = loadForTest(def);
const { lvl, world } = L;
const start = lvl.start;
const X = i => i * 2 + 1;
const sw = id => def.switches.find(s => s.id === id || s.target === id);
const key = c => def.keys.find(k => k.color === c);
const pick = t => def.pickups.find(p => p.type === t);
const cells = pred => { const out = []; for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) if (pred(cellAt(lvl, i, j))) out.push([i, j]); return out; };
const zoneCells = z => cells(c => c.zone === z && !c.solid);
const reachedZones = set => new Set([...set].map(k => { const [i, j] = k.split(',').map(Number); return cellAt(lvl, i, j).zone; }));
const exitCells = () => world.exits.flat().map(({ i, j }) => i + ',' + j);
const toxic = cells(c => c.hazard === 'toxic');
const COLLAPSE = def.triggers.find(t => t.do.some(a => a.collapse)).do.find(a => a.collapse).collapse;
const JUMP = 1.4;
const reach = (o = {}, from = start) => reachable(L, from, { collapsed: [...(o.boots ? [] : toxic), ...(o.fallen ? COLLAPSE : [])], ...o });
const at = (r, p) => has(r, lvl, p.x, p.z);

test('niveau 3 : dans la campagne, après le niveau 2, avec briefing et notes', () => {
  assert.ok(LEVELS.includes(def));
  assert.deepEqual(CAMPAIGN.slice(0, 3), ['centre-ville', 'metro', 'spatioport']);
  assert.equal(nextLevel('metro'), def);
  assert.ok(BRIEFINGS.spatioport?.title);
  assert.ok(NOTES.spatioport?.length >= 4);
});

test('niveau 3 : grille rectangulaire, chaque caractère défini, bord fermé, tout sous un plafond', () => {
  assert.equal(def.rows.length, 60);
  for (const r of def.rows) assert.equal(r.length, 80);
  for (const ch of new Set(def.rows.join(''))) assert.ok(def.legend[ch], 'caractère sans légende : ' + ch);
  for (let i = 0; i < lvl.width; i++) { assert.ok(cellAt(lvl, i, 0).solid); assert.ok(cellAt(lvl, i, lvl.height - 1).solid); }
  for (let j = 0; j < lvl.height; j++) { assert.ok(cellAt(lvl, 0, j).solid); assert.ok(cellAt(lvl, lvl.width - 1, j).solid); }
  assert.deepEqual(cells(c => !c.solid && c.ceil === Infinity), [], 'aucune case à ciel ouvert (pas de survol au jetpack)');
});

test('niveau 3 : 4 zones à thème, au moins 6 secrets, une sortie, un objectif facultatif', () => {
  assert.deepEqual(Object.keys(def.zones).sort(), ['controle', 'entrepots', 'hangars', 'quais']);
  for (const z of Object.keys(def.zones)) assert.ok(zoneCells(z).length > 60, 'zone ' + z);
  assert.ok(world.secrets.length >= 6, 'secrets : ' + world.secrets.length);
  assert.equal(world.exits.length, 1);
  assert.ok(def.par > 0 && def.bonus?.kind === 'group');
  const scouts = def.props.filter(p => p[7]?.enemy?.group === def.bonus.group);
  assert.equal(scouts.length, 5);
  assert.ok(scouts.every(p => !p[7].enemy.hidden && !p[7].enemy.skill), 'éclaireurs visibles dans toutes les difficultés');
  assert.equal(new Set(scouts.map(p => cellAt(lvl, ...cellIndex(lvl, p[3], p[4])).zone)).size, 4, 'un éclaireur au moins dans chaque zone');
});

test('niveau 3 : départ, objets, robots, clés et interrupteurs sur des cases libres', () => {
  const free = (x, z, what) => { const [i, j] = cellIndex(lvl, x, z); const c = cellAt(lvl, i, j); assert.ok(!c.solid && !c.door, `${what} dans un mur (${i},${j})`); };
  free(start.x, start.z, 'départ');
  assert.equal(cellAt(lvl, ...cellIndex(lvl, start.x, start.z)).zone, 'hangars');
  for (const p of def.pickups) free(p.x, p.z, 'objet ' + p.type);
  for (const k of def.keys) free(k.x, k.z, 'carte ' + k.color);
  for (const b of def.barrels) free(b.x, b.z, 'caisse');
  for (const s of def.switches) free(s.x, s.z, 'interrupteur ' + (s.id ?? s.target));
  for (const t of def.teleports) { free(t.x, t.z, 'téléporteur'); free(t.to[0], t.to[1], 'arrivée du téléporteur'); }
  for (const f of def.fixtures) free(f.x, f.z, f.kind);
  for (const [name, , , x, z] of def.props) free(x, z, name);
  const names = def.props.map(p => p[0]);
  assert.equal(new Set(names).size, names.length, 'noms en double dans props');
  // rien sur les cases de l'éboulement (elles deviennent des murs)
  const fallen = new Set(COLLAPSE.map(c => c.join(',')));
  for (const p of [...def.pickups, ...def.barrels, ...def.props.map(p => ({ x: p[3], z: p[4] }))]) assert.ok(!fallen.has(cellIndex(lvl, p.x, p.z).join(',')), 'objet sous l\'éboulement');
});

test('niveau 3 : robots Quaternius, un mini-boss Mech de combat, des escouades avec chef, une arène', () => {
  const enemies = def.props.filter(p => p[7]?.enemy).map(p => p[7].enemy);
  const bosses = enemies.filter(e => TYPES[e.type]?.boss);
  assert.equal(bosses.length, 1);
  assert.equal(bosses[0].type, 'bossMech');
  for (const t of ['mech', 'cyberWalker', 'cyberGunner', 'cyberMedic', 'cyberDrone', 'cyberCrusher', 'cyberHeavy', 'kamikaze', 'shield', 'soldier', 'crawler']) assert.ok(enemies.some(e => e.type === t), t);
  assert.ok(new Set(enemies.filter(e => e.squad && e.leader).map(e => e.squad)).size >= 3, 'escouades avec chef');
  assert.equal(def.arenas.length, 1);
  for (const g of def.arenas[0].waves) {
    const w = enemies.filter(e => e.group === g);
    assert.ok(w.length > 0 && w.every(e => e.hidden && !e.skill), 'vague ' + g);
  }
  assert.ok(def.fixtures.some(f => f.kind === 'turret'), 'moment fort : tourelle');
});

test('niveau 3 : déclencheurs cohérents (portes, groupes, interrupteurs, éboulement)', () => {
  const ids = new Set(world.doors.map(d => d.id).filter(Boolean));
  const robots = def.props.filter(p => p[7]?.enemy);
  for (const t of def.triggers) {
    for (const a of t.do) {
      if (a.open || a.close) assert.ok(ids.has(a.open ?? a.close), 'porte inconnue ' + (a.open ?? a.close));
      if (a.spawn) assert.ok(robots.some(p => p[7].enemy.group === a.spawn && p[7].enemy.hidden), 'groupe caché vide ' + a.spawn);
      if (a.teleport) assert.ok(world.teleports.some(x => x.id === a.teleport));
      if (a.power != null) assert.ok(def.zones[a.zone], 'zone inconnue ' + a.zone);
    }
    for (const id of t.when.switches ?? []) assert.ok(def.switches.some(s => s.id === id), 'interrupteur inconnu ' + id);
    if (t.when.after) assert.ok(def.triggers.some(x => x.id === t.when.after), 'déclencheur inconnu ' + t.when.after);
  }
  for (const s of def.switches) if (s.target) assert.ok(ids.has(s.target), 'cible inconnue ' + s.target);
  for (const a of def.arenas) for (const d of a.doors) assert.ok(ids.has(d), 'porte d\'arène inconnue ' + d);
  const spawned = new Set([...def.triggers.flatMap(t => t.do.map(a => a.spawn)), ...def.arenas.flatMap(a => a.waves)]);
  for (const p of robots) if (p[7].enemy.hidden) assert.ok(spawned.has(p[7].enemy.group), 'groupe jamais réveillé : ' + p[7].enemy.group);
  // l'éboulement se déclenche dans l'entrepôt, loin des cases qui s'effondrent
  const t = def.triggers.find(t => t.do.some(a => a.collapse));
  const [i0, j0, i1, j1] = t.when.enter;
  for (const [i, j] of COLLAPSE) assert.ok(i < i0 || i > i1 || j < j0 - 2 || j > j1, 'éboulement sur le joueur');
});

test('niveau 3 : les hangars seuls au départ, aucun raccourci même en sautant', () => {
  const r = reach({ climb: JUMP });
  assert.deepEqual([...reachedZones(r)], ['hangars']);
  assert.ok(!exitCells().some(k => r.has(k)), 'sortie atteinte trop tôt');
  assert.ok(at(reach(), sw('grue')), 'interrupteur de la grue (par la nacelle)');
  assert.ok(!at(reach({ lifts: { nacelle: 'low' } }), sw('grue')) || !world.lifts.find(l => l.id === 'nacelle').locked, 'nacelle libre');
  assert.ok(!at(r, sw('atelier')), 'atelier fermé sans la porte temporisée');
  assert.ok(at(r, def.switches[0]), 'interrupteur de la porte de l\'atelier');
  assert.ok(at(reach({ open: new Set(['porte-atelier']) }), sw('atelier')), 'interrupteur de l\'atelier');
  // la passerelle de la grue (4 m) ne s'atteint pas en sautant sans la nacelle
  const noLift = reachable({ lvl, world: { ...world, lifts: [] } }, start, { climb: JUMP });
  assert.ok(!has(noLift, lvl, sw('grue').x, sw('grue').z), 'passerelle hors d\'atteinte sans la nacelle');
});

test('niveau 3 : progression complète jusqu\'à la sortie', () => {
  const open = new Set(['porte-atelier', 'portail-terminal']);
  // terminal : le hall, le restaurant, la boutique ; la tour (carte jaune) et les quais restent fermés
  let r = reach({ open, climb: JUMP });
  assert.ok(reachedZones(r).has('controle') && reachedZones(r).has('entrepots'));
  assert.ok(!reachedZones(r).has('quais'), 'quais fermés');
  assert.ok(!at(r, sw('tour')), 'vigie fermée');
  // entrepôts : le couloir des bagages s'effondre ; l'interrupteur du rideau ramène aux hangars
  r = reach({ open, fallen: true }, { x: X(50), z: X(38) });
  assert.ok(!reachedZones(r).has('controle') && !reachedZones(r).has('hangars'), 'éboulement : bloqué dans les entrepôts');
  for (const id of ['rideau', 'douane']) assert.ok(at(r, sw(id)), 'interrupteur ' + id);
  assert.ok(at(r, pick('boots')) && at(r, pick('map')) && at(r, pick('mines')), 'bottes, plan, mines');
  assert.ok(def.pickups.some(p => p.type === 'rocket' && at(r, p)), 'lance-roquettes');
  assert.ok(!at(reach({ open, fallen: true, climb: JUMP }, { x: X(50), z: X(38) }), key('yellow')), 'carte jaune sans la chambre froide');
  open.add('rideau-fret');
  assert.ok(at(reach({ open, fallen: true }, { x: X(50), z: X(38) }), sw('tour')) === false, 'tour toujours fermée');
  assert.ok(reachedZones(reach({ open, fallen: true }, { x: X(50), z: X(38) })).has('controle'), 'retour au terminal par les hangars');
  open.add('chambre-froide');
  r = reach({ open, fallen: true });
  assert.ok(at(r, key('yellow')), 'carte jaune');
  // carte jaune : la vigie (ascenseur) ; les quais s'ouvrent
  const keys = new Set(['yellow']);
  r = reach({ open, keys, fallen: true });
  assert.ok(at(r, sw('tour')), 'interrupteur de la vigie');
  assert.ok(!reachedZones(reach({ open, keys, fallen: true, climb: JUMP })).has('quais'));
  open.add('porte-embarquement');
  r = reach({ open, keys, fallen: true });
  assert.ok(reachedZones(r).has('quais'));
  assert.ok(!at(r, key('red')), 'carte rouge : il faut les bottes');
  r = reach({ open, keys, fallen: true, boots: true });
  assert.ok(at(r, key('red')), 'carte rouge');
  assert.ok(!exitCells().some(k => r.has(k)));
  // carte rouge : le pas de tir (arène) et le poste de tir (échelle) ; la sortie après l'arène
  keys.add('red');
  r = reach({ open, keys, fallen: true, boots: true });
  const t = def.fixtures.find(f => f.kind === 'turret');
  assert.ok(has(r, lvl, t.x, t.z), 'poste de tir (tourelle)');
  assert.ok(!exitCells().some(k => r.has(k)), 'sortie fermée pendant l\'arène');
  open.add('sas-navette');
  r = reach({ open, keys, fallen: true, boots: true });
  assert.ok(exitCells().some(k => r.has(k)), 'sortie atteinte');
});

test('niveau 3 : les bottes avant la première zone toxique, les objets à idées présents', () => {
  const r = reach({ open: new Set(['porte-atelier', 'portail-terminal']), fallen: true }, { x: X(50), z: X(38) });
  assert.ok(at(r, pick('boots')));
  const zonesToxic = new Set(toxic.map(([i, j]) => cellAt(lvl, i, j).zone));
  assert.deepEqual([...zonesToxic], ['quais']);
  for (const t of ['charges', 'mines', 'map', 'nightvision', 'boots', 'drill', 'holo', 'stim', 'shrinker']) assert.ok(pick(t), t);
});

test('niveau 3 : chaque secret est atteignable (une fois tout ouvert), les secrets fermés ne le sont pas sans leur mécanisme', () => {
  const open = new Set(world.doors.map(d => d.id).filter(Boolean));
  const keys = new Set(['yellow', 'red']);
  const all = reach({ open, keys, boots: true, rockets: true, teleports: new Set(['saisies']) });
  world.secrets.forEach((s, k) => assert.ok(s.cells.some(({ i, j }) => all.has(i + ',' + j)), 'secret ' + k + ' en ' + s.cells[0].i + ',' + s.cells[0].j));
  const closed = new Set([...open].filter(id => id !== 'armurerie'));
  const without = reach({ open: closed, keys, boots: true });
  for (const s of world.secrets) if (['E', 'U', 'V'].includes(s.cells[0].cell.ch)) assert.ok(!s.cells.some(({ i, j }) => without.has(i + ',' + j)), 'secret ouvert sans son mécanisme : ' + s.cells[0].cell.ch);
});

test('niveau 3 : des lieux de vie meublés et des objets utilisables dans chaque zone', () => {
  const byZone = {};
  for (const p of def.props) {
    if (p[7]?.enemy) continue;
    const z = cellAt(lvl, ...cellIndex(lvl, p[3], p[4])).zone;
    byZone[z] ??= { furniture: 0, usable: 0 };
    if (/furniture|arcade|market/.test(p[1])) byZone[z].furniture++;
    if (p[7]?.use) byZone[z].usable++;
  }
  for (const z of Object.keys(def.zones)) {
    assert.ok(byZone[z]?.furniture >= 6, 'meubles en ' + z);
    assert.ok(byZone[z]?.usable >= 1, 'objet utilisable en ' + z);
  }
  assert.ok(def.mirrors.length >= 1);
});

test('niveau 3 : aucun objet ne sert de marchepied vers une plateforme haute', () => {
  // passerelle de la grue (4 m, hangar B), mezzanine de l'entrepôt (3,2 m), poste de tir (2,8 m) : un objet de plus de 1,4 m
  // à moins de 2 m de leur bord permettrait d'y grimper sans la nacelle, le monte-charge ou l'échelle
  const high = cells(c => !c.solid && !c.lift && c.baseFloor >= 2.8 && c.zone !== 'controle');
  for (const p of def.props) {
    if (p[7]?.enemy) continue;
    const [i, j] = cellIndex(lvl, p[3], p[4]);
    if (cellAt(lvl, i, j).baseFloor > 0) continue;
    const h = p[2] + (p[7]?.fly ?? 0);
    const near = high.some(([hi, hj]) => Math.max(Math.abs(p[3] - X(hi)) - 1, 0) ** 2 + Math.max(Math.abs(p[4] - X(hj)) - 1, 0) ** 2 < 4);
    assert.ok(!(near && h > 1.4), p[1] + ' près d\'une plateforme (' + p[3] + ', ' + p[4] + ')');
  }
});

test('niveau 3 : chaque décalque est posé sur un mur plein, face à un espace libre', () => {
  assert.ok(def.decals.length > 60);
  for (const d of def.decals) {
    const nx = Math.sin(d.rot), nz = Math.cos(d.rot);
    const back = cellAt(lvl, ...cellIndex(lvl, d.x - nx * 0.3, d.z - nz * 0.3));
    const front = cellAt(lvl, ...cellIndex(lvl, d.x + nx * 0.3, d.z + nz * 0.3));
    const aboveDoor = back.door && back.baseCeil - back.baseFloor < d.y - d.h / 2;
    assert.ok((back.solid && !back.fake) || aboveDoor, `mur derrière ${d.tex} (${d.x}, ${d.z})`);
    assert.ok(!front.solid, `espace devant ${d.tex} (${d.x}, ${d.z})`);
    assert.ok(d.y + d.h / 2 < front.baseCeil - front.baseFloor - 0.05, `${d.tex} touche le plafond (${d.x}, ${d.z})`);
    for (const s of [-1, 1]) {
      const ex = d.x + s * nz * (d.w / 2 - 0.05), ez = d.z - s * nx * (d.w / 2 - 0.05);
      const b = cellAt(lvl, ...cellIndex(lvl, ex - nx * 0.3, ez - nz * 0.3));
      assert.ok((b.solid && !b.fake) || (b.door && aboveDoor), `${d.tex} (${d.x}, ${d.z}) déborde du mur`);
    }
  }
});

test('niveau 3 : aucun décalque n\'en chevauche un autre sur le même mur', () => {
  const D = def.decals.map(d => ({ ...d, horiz: Math.abs(Math.sin(d.rot)) < 0.01 }));
  for (let a = 0; a < D.length; a++) for (let b = a + 1; b < D.length; b++) {
    const p = D[a], q = D[b];
    if (Math.cos(p.rot - q.rot) < 0.999) continue;
    if (p.horiz ? Math.abs(p.z - q.z) > 0.01 : Math.abs(p.x - q.x) > 0.01) continue;
    const pu = p.horiz ? p.x : p.z, qu = q.horiz ? q.x : q.z;
    const ox = Math.min(pu + p.w / 2, qu + q.w / 2) - Math.max(pu - p.w / 2, qu - q.w / 2);
    const oy = Math.min(p.y + p.h / 2, q.y + q.h / 2) - Math.max(p.y - p.h / 2, q.y - q.h / 2);
    assert.ok(ox < 0.02 || oy < 0.02, `${p.tex} (${p.x}, ${p.z}, y ${p.y}) chevauche ${q.tex} (${q.x}, ${q.z}, y ${q.y})`);
  }
});

test('niveau 3 : décoration intérieure dans chaque pièce, jamais cachée par un meuble ni posée sur un interrupteur ou un miroir', () => {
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
  const rooms = new Map();
  for (const [i, j] of cells(c => !c.solid && !c.door && !c.lift)) {
    const ch = cellAt(lvl, i, j).ch;
    rooms.set(ch, (rooms.get(ch) ?? 0) + 1);
  }
  const decorated = new Set(def.decals.map(d => cellAt(lvl, ...cellIndex(lvl, d.x + Math.sin(d.rot) * 0.3, d.z + Math.cos(d.rot) * 0.3)).ch));
  const bare = [...rooms].filter(([ch, k]) => k >= 6 && !decorated.has(ch)).map(([ch]) => ch);
  assert.deepEqual(bare, [], 'pièces sans décoration');
});

test('niveau 3 : chaque texture et chaque image nommée existe', () => {
  const root = new URL('../', import.meta.url).pathname;
  const tex = new Set();
  for (const s of Object.values(def.legend)) for (const k of ['floorTex', 'ceilTex', 'wallTex', 'stepTex', 'innerWall']) if (s[k]) tex.add(s[k].replace(/^crack:/, ''));
  for (const z of Object.values(def.zones)) if (z.wallTex) tex.add(z.wallTex);
  for (const t of tex) if (t.endsWith('.jpg')) assert.ok(existsSync(root + 'assets/textures/' + t), t);
  for (const d of def.decals) assert.ok(existsSync(root + 'assets/decor/' + d.tex), d.tex);
  for (const p of def.props) assert.ok(existsSync(root + p[1]), p[1]);
  assert.ok(existsSync(root + 'assets/music/' + def.music + '.mp3'), 'musique');
});
