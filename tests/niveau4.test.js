// Niveau 4 (vaisseau-mère) : validité du plan et accessibilité pas à pas (départ, interrupteurs, clés, sortie),
// sans raccourci imprévu. ⚠️ Ce test décrit la solution : ne pas le montrer à Chris.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import def from '../js/levels/niveau-4.js';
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
// swim : à la nage (on sort de l'eau par la surface) ; sans swim, on marche au fond sans pouvoir remonter un bord
const reach = (o = {}, from = start) => reachable(L, from, { collapsed: [...(o.boots ? [] : toxic), ...(o.fallen ? COLLAPSE : [])], ...o });
const at = (r, p) => has(r, lvl, p.x, p.z);
const HALL = { x: X(50), z: X(40) };

test('niveau 4 : dans la campagne, après le niveau 3, avec briefing et notes', () => {
  assert.ok(LEVELS.includes(def));
  assert.deepEqual(CAMPAIGN.slice(0, 4), ['centre-ville', 'metro', 'spatioport', 'vaisseau']);
  assert.equal(nextLevel('spatioport'), def);
  assert.ok(BRIEFINGS.vaisseau?.title);
  assert.ok(NOTES.vaisseau?.length >= 4);
  const notes = def.props.filter(p => p[7]?.use?.note != null);
  assert.equal(notes.length, NOTES.vaisseau.length, 'chaque note posée sur un meuble');
  for (const p of notes) assert.ok(p[7].fly > 0.3, 'note sur un meuble : ' + p[0]);
});

test('niveau 4 : grille rectangulaire, chaque caractère défini, bord fermé, tout sous un plafond', () => {
  assert.equal(def.rows.length, 60);
  for (const r of def.rows) assert.equal(r.length, 80);
  for (const ch of new Set(def.rows.join(''))) assert.ok(def.legend[ch], 'caractère sans légende : ' + ch);
  for (let i = 0; i < lvl.width; i++) { assert.ok(cellAt(lvl, i, 0).solid); assert.ok(cellAt(lvl, i, lvl.height - 1).solid); }
  for (let j = 0; j < lvl.height; j++) { assert.ok(cellAt(lvl, 0, j).solid); assert.ok(cellAt(lvl, lvl.width - 1, j).solid); }
  assert.deepEqual(cells(c => !c.solid && c.ceil === Infinity), [], 'aucune case à ciel ouvert (pas de survol au jetpack)');
});

test('niveau 4 : 4 zones à thème, au moins 6 secrets variés, une sortie, un objectif facultatif', () => {
  assert.deepEqual(Object.keys(def.zones).sort(), ['couloirs', 'machines', 'pont', 'soute']);
  for (const z of Object.keys(def.zones)) assert.ok(zoneCells(z).length > 60, 'zone ' + z);
  assert.ok(world.secrets.length >= 6, 'secrets : ' + world.secrets.length);
  assert.equal(world.exits.length, 1);
  assert.ok(def.par > 0 && def.bonus?.kind === 'trigger');
  const t = def.triggers.find(t => t.id === def.bonus.id);
  assert.ok(t && t.when.switches.length === 3);
  const zonesOf = t.when.switches.map(id => { const s = sw(id); return cellAt(lvl, ...cellIndex(lvl, s.x, s.z)).zone; });
  assert.equal(new Set(zonesOf).size, 3, 'capsules de stase dans trois zones');
  // secrets variés : faux mur, mur coulissant, conduit, mur fissuré, sous l'eau, téléporteur, interrupteur caché
  const kinds = new Set(world.secrets.map(s => s.cells[0].cell.ch));
  for (const ch of ['F', 'S', 'C', 'E', 'A', '9', 'V']) assert.ok(kinds.has(ch), 'secret ' + ch);
  assert.ok(def.legend.f.fake && def.legend.j.door.secret && def.legend['~'].ceil < 1 && def.legend['%'].breakable && def.legend.A.water > 0);
  assert.ok(def.switches.some(s => s.hidden && s.shootable) && def.switches.some(s => s.hidden && !s.shootable));
});

test('niveau 4 : départ, objets, robots, clés et interrupteurs sur des cases libres', () => {
  const free = (x, z, what) => { const [i, j] = cellIndex(lvl, x, z); const c = cellAt(lvl, i, j); assert.ok(!c.solid && !c.door, `${what} dans un mur (${i},${j})`); };
  free(start.x, start.z, 'départ');
  assert.equal(cellAt(lvl, ...cellIndex(lvl, start.x, start.z)).zone, 'soute');
  for (const p of def.pickups) free(p.x, p.z, 'objet ' + p.type);
  for (const k of def.keys) free(k.x, k.z, 'carte ' + k.color);
  for (const b of def.barrels) free(b.x, b.z, 'caisse');
  for (const s of def.switches) free(s.x, s.z, 'interrupteur ' + (s.id ?? s.target));
  for (const t of def.teleports) { free(t.x, t.z, 'téléporteur'); free(t.to[0], t.to[1], 'arrivée du téléporteur'); }
  for (const f of def.fixtures) free(f.x, f.z, f.kind);
  for (const [name, , , x, z] of def.props) free(x, z, name);
  const names = def.props.map(p => p[0]);
  assert.equal(new Set(names).size, names.length, 'noms en double dans props');
  // rien sur les cases de l'éboulement (elles deviennent des murs), ni robot ni objet sous l'eau profonde sauf dans l'alcôve
  const fallen = new Set(COLLAPSE.map(c => c.join(',')));
  for (const p of [...def.pickups, ...def.barrels, ...def.props.map(p => ({ x: p[3], z: p[4] }))]) assert.ok(!fallen.has(cellIndex(lvl, p.x, p.z).join(',')), 'objet sous l\'éboulement');
  for (const p of def.props) assert.ok(!(cellAt(lvl, ...cellIndex(lvl, p[3], p[4])).water > 0), p[0] + ' dans l\'eau');
  // les interrupteurs sont dans la pièce, contre un mur (à moins de 0,3 m d'une case pleine)
  for (const s of def.switches) {
    const nearWall = [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([dx, dz]) => cellAt(lvl, ...cellIndex(lvl, s.x + dx, s.z + dz)).solid);
    assert.ok(nearWall, 'interrupteur ' + (s.id ?? s.target) + ' loin d\'un mur');
  }
});

test('niveau 4 : robots Quaternius, un mini-boss à lui, des escouades avec chef, une arène', () => {
  const enemies = def.props.filter(p => p[7]?.enemy).map(p => p[7].enemy);
  const bosses = enemies.filter(e => TYPES[e.type]?.boss);
  assert.equal(bosses.length, 1);
  assert.equal(bosses[0].type, 'boss4');
  assert.match(TYPES.boss4.boss, /\w/);
  for (const e of enemies) assert.ok(TYPES[e.type], 'type inconnu ' + e.type);
  for (const t of ['mech', 'cyberWalker', 'cyberGunner', 'cyberMedic', 'cyberDrone', 'cyberCrusher', 'cyberHeavy', 'kamikaze', 'shield', 'soldier', 'crawler']) assert.ok(enemies.some(e => e.type === t), t);
  assert.ok(new Set(enemies.filter(e => e.squad && e.leader).map(e => e.squad)).size >= 3, 'escouades avec chef');
  assert.equal(def.arenas.length, 1);
  for (const g of def.arenas[0].waves) {
    const w = enemies.filter(e => e.group === g);
    assert.ok(w.length > 0 && w.every(e => e.hidden && !e.skill), 'vague ' + g);
  }
  // les geôliers (condition d'ouverture des cellules) existent dans toutes les difficultés et ne sont pas cachés
  const jail = enemies.filter(e => e.group === 'geoliers');
  assert.equal(jail.length, 3);
  assert.ok(jail.every(e => !e.hidden && !e.skill));
  // moment fort : l'eau (bassin de refroidissement et tunnel noyé)
  assert.ok(cells(c => c.water > 0).length > 40);
});

test('niveau 4 : déclencheurs cohérents (portes, groupes, interrupteurs, éboulement)', () => {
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
    if (t.when.killed) assert.ok(robots.some(p => p[7].enemy.group === t.when.killed), 'groupe inconnu ' + t.when.killed);
  }
  for (const s of def.switches) if (s.target) assert.ok(ids.has(s.target), 'cible inconnue ' + s.target);
  for (const a of def.arenas) for (const d of a.doors) assert.ok(ids.has(d), 'porte d\'arène inconnue ' + d);
  const spawned = new Set([...def.triggers.flatMap(t => t.do.map(a => a.spawn)), ...def.arenas.flatMap(a => a.waves)]);
  for (const p of robots) if (p[7].enemy.hidden) assert.ok(spawned.has(p[7].enemy.group), 'groupe jamais réveillé : ' + p[7].enemy.group);
  // l'éboulement se déclenche dans la salle du réacteur, loin des cases qui s'effondrent
  const t = def.triggers.find(t => t.do.some(a => a.collapse));
  const [i0, j0, i1, j1] = t.when.enter;
  for (const [i, j] of COLLAPSE) assert.ok(i < i0 - 1 || i > i1 || j < j0 - 2 || j > j1, 'éboulement sur le joueur');
  // le sas se referme derrière Jack : il est dans le sas, pas dans l'encadrement
  const sas = def.triggers.find(t => t.id === 'sas');
  const door = world.doors.find(d => d.id === 'sas-soute');
  const [a0, b0, a1, b1] = sas.when.enter;
  assert.ok(door.cells.every(({ i, j }) => i < a0 || i > a1 || j < b0 || j > b1));
});

test('niveau 4 : la soute seule au départ, aucun raccourci même en sautant', () => {
  const r = reach({ climb: JUMP, swim: true });
  assert.deepEqual([...reachedZones(r)], ['soute']);
  assert.ok(!exitCells().some(k => r.has(k)), 'sortie atteinte trop tôt');
  assert.ok(at(r, sw('tri')), 'interrupteur de la salle de tri');
  assert.ok(!at(r, sw('quartier-maitre')), 'poste fermé tant que la salle de tri n\'a rien déverrouillé');
  // la passerelle (3,6 m) : par l'échelle seulement
  const noLadder = reachable({ lvl: { ...lvl, def: { ...def, ladders: [] } }, world }, start, { climb: JUMP });
  assert.ok(![...noLadder].some(k => { const [i, j] = k.split(',').map(Number); return cellAt(lvl, i, j).ch === 'p'; }), 'passerelle hors d\'atteinte sans l\'échelle');
  assert.ok([...r].some(k => { const [i, j] = k.split(',').map(Number); return cellAt(lvl, i, j).ch === 'p'; }), 'passerelle par l\'échelle');
  assert.ok(at(reach({ open: new Set(['porte-poste']) }), sw('quartier-maitre')), 'interrupteur du poste');
  assert.ok(at(r, pick('nightvision')), 'vision nocturne dans la soute (zone sombre)');
});

test('niveau 4 : progression complète jusqu\'à la sortie', () => {
  const open = new Set(['porte-poste', 'sas-soute', 'sas-interieur']);
  // couloirs : tout est libre sauf les cellules ; les machines et le pont restent fermés
  let r = reach({ open, climb: JUMP, swim: true });
  assert.ok(reachedZones(r).has('couloirs'));
  assert.ok(!reachedZones(r).has('machines') && !reachedZones(r).has('pont'), 'machines et pont fermés');
  assert.ok(!at(r, key('blue')), 'carte bleue derrière les cellules');
  assert.ok(at(r, pick('boots')) && def.pickups.some(p => p.type === 'rocket' && at(r, p)), 'bottes et lance-roquettes');
  // le poste de garde est accessible (les geôliers) ; leur mort ouvre les cellules
  const jail = def.props.filter(p => p[7]?.enemy?.group === 'geoliers');
  assert.ok(jail.every(p => at(r, { x: p[3], z: p[4] })), 'geôliers atteignables');
  open.add('cellules');
  r = reach({ open });
  assert.ok(at(r, key('blue')), 'carte bleue');
  assert.ok(at(r, sw('stase-2')));
  // carte bleue : la salle du réacteur ; l'accès s'effondre derrière Jack
  const keys = new Set(['blue']);
  r = reach({ open, keys });
  assert.ok(reachedZones(r).has('machines'));
  r = reach({ open, keys, fallen: true }, HALL);
  assert.ok(!reachedZones(r).has('couloirs') && !reachedZones(r).has('pont'), 'éboulement : bloqué dans les machines');
  assert.ok(at(r, sw('stab-1')) && at(r, pick('map')) && at(r, pick('mines')), 'salle de contrôle : stabilisateur 1, plan, mines');
  assert.ok(!at(r, sw('stab-2')), 'stabilisateur 2 : il faut les bottes');
  assert.ok(at(reach({ open, keys, fallen: true, boots: true }, HALL), sw('stab-2')), 'stabilisateur 2 avec les bottes');
  assert.ok(!at(reach({ open, keys, fallen: true, boots: true, climb: JUMP }, HALL), sw('stab-3')), 'stabilisateur 3 : pas à pied');
  assert.ok(at(reach({ open, keys, fallen: true, swim: true }, HALL), sw('stab-3')), 'stabilisateur 3 à la nage');
  open.add('porte-pompes');
  assert.ok(reach({ open, keys, fallen: true }, { x: X(67), z: X(54) }).has('50,40'), 'ressortir des pompes à pied');
  // les trois stabilisateurs : le pont
  open.add('porte-pont');
  r = reach({ open, keys, fallen: true, boots: true }, HALL);
  assert.ok(reachedZones(r).has('pont'));
  assert.ok(at(r, sw('navigation')) && at(r, sw('raccourci')));
  assert.ok(!at(reach({ open, keys, fallen: true, boots: true, climb: JUMP }, HALL), key('red')), 'carte rouge : il faut le téléporteur');
  r = reach({ open, keys, fallen: true, boots: true, teleports: new Set(['galerie']) }, HALL);
  assert.ok(at(r, key('red')), 'carte rouge par le téléporteur');
  assert.ok(!exitCells().some(k => r.has(k)));
  // le raccourci ramène aux couloirs
  assert.ok(reachedZones(reach({ open: new Set([...open, 'porte-ouest']), keys, fallen: true }, HALL)).has('couloirs'), 'retour par la porte ouest');
  // carte rouge : l'arène ; la sortie après l'arène
  keys.add('red');
  r = reach({ open, keys, fallen: true, boots: true, teleports: new Set(['galerie']) }, HALL);
  assert.ok([...r].some(k => { const [i, j] = k.split(',').map(Number); return cellAt(lvl, i, j).ch === '='; }), 'arène');
  assert.ok([...r].some(k => { const [i, j] = k.split(',').map(Number); return cellAt(lvl, i, j).ch === ':'; }), 'plate-forme par l\'échelle');
  assert.ok(!exitCells().some(k => r.has(k)), 'sortie fermée pendant l\'arène');
  open.add('sas-sortie');
  r = reach({ open, keys, fallen: true, boots: true }, HALL);
  assert.ok(exitCells().some(k => r.has(k)), 'sortie atteinte');
});

test('niveau 4 : les bottes avant la première zone toxique, les objets à idées présents', () => {
  const r = reach({ open: new Set(['porte-poste', 'sas-soute', 'sas-interieur']) });
  assert.ok(at(r, pick('boots')));
  const zonesToxic = new Set(toxic.map(([i, j]) => cellAt(lvl, i, j).zone));
  assert.deepEqual([...zonesToxic], ['machines']);
  for (const t of ['charges', 'mines', 'map', 'nightvision', 'boots', 'drill', 'holo', 'stim', 'shrinker', 'cryo', 'cryotank']) assert.ok(pick(t), t);
});

test('niveau 4 : chaque secret est atteignable (une fois tout ouvert), les secrets fermés ne le sont pas sans leur mécanisme', () => {
  const open = new Set(world.doors.map(d => d.id).filter(Boolean));
  const keys = new Set(['blue', 'red']);
  const all = reach({ open, keys, boots: true, rockets: true, swim: true, teleports: new Set(['capsule', 'galerie']) });
  world.secrets.forEach((s, k) => assert.ok(s.cells.some(({ i, j }) => all.has(i + ',' + j)), 'secret ' + k + ' en ' + s.cells[0].i + ',' + s.cells[0].j));
  const closed = new Set([...open].filter(id => id !== 'armurerie'));
  const without = reach({ open: closed, keys, boots: true, teleports: new Set(['galerie']) });
  for (const s of world.secrets) if (['E', '9', 'V'].includes(s.cells[0].cell.ch)) assert.ok(!s.cells.some(({ i, j }) => without.has(i + ',' + j)), 'secret ouvert sans son mécanisme : ' + s.cells[0].cell.ch);
});

test('niveau 4 : des lieux de vie meublés et des objets utilisables dans chaque zone', () => {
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

test('niveau 4 : aucun objet ne sert de marchepied vers une plateforme haute', () => {
  // passerelle de la soute (3,6 m), galerie des trophées (4,4 m), plate-forme de l'arène (2,4 m) : un objet trop haut
  // à moins de 2 m de leur bord permettrait d'y grimper sans l'échelle ou le téléporteur
  const high = cells(c => !c.solid && !c.lift && c.baseFloor >= 2.4);
  for (const p of def.props) {
    if (p[7]?.enemy) continue;
    const [i, j] = cellIndex(lvl, p[3], p[4]);
    if (cellAt(lvl, i, j).baseFloor > 0) continue;
    const h = p[2] + (p[7]?.fly ?? 0);
    const near = high.some(([hi, hj]) => Math.max(Math.abs(p[3] - X(hi)) - 1, 0) ** 2 + Math.max(Math.abs(p[4] - X(hj)) - 1, 0) ** 2 < 4);
    assert.ok(!(near && h > 1.0), p[1] + ' près d\'une plateforme (' + p[3] + ', ' + p[4] + ')');
  }
});

test('niveau 4 : chaque décalque est posé sur un mur plein, face à un espace libre', () => {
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

test('niveau 4 : aucun décalque n\'en chevauche un autre sur le même mur', () => {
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

test('niveau 4 : décoration intérieure dans chaque pièce, jamais cachée par un meuble ni posée sur un interrupteur ou un miroir', () => {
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

test('niveau 4 : chaque texture et chaque image nommée existe', () => {
  const root = new URL('../', import.meta.url).pathname;
  const tex = new Set();
  for (const s of Object.values(def.legend)) for (const k of ['floorTex', 'ceilTex', 'wallTex', 'stepTex', 'innerWall']) if (s[k]) tex.add(s[k].replace(/^crack:/, ''));
  for (const z of Object.values(def.zones)) if (z.wallTex) tex.add(z.wallTex);
  for (const t of tex) if (t.endsWith('.jpg')) assert.ok(existsSync(root + 'assets/textures/' + t), t);
  for (const d of def.decals) assert.ok(existsSync(root + 'assets/decor/' + d.tex), d.tex);
  for (const p of def.props) assert.ok(existsSync(root + p[1]), p[1]);
  assert.ok(existsSync(root + 'assets/music/' + def.music + '.mp3'), 'musique');
});
