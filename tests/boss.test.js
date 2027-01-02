// T20 — Boss « Le commandant » : validité du plan et accessibilité pas à pas (départ, interrupteurs, clés, salle du trône, sortie),
// sans raccourci imprévu. ⚠️ Ce test décrit la solution : ne pas le montrer à Chris.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import def from '../js/levels/boss.js';
import { LEVELS, CAMPAIGN, nextLevel } from '../js/levels/index.js';
import { cellAt } from '../js/level.js';
import { TYPES } from '../js/enemies.js';
import { NOTES, BRIEFINGS } from '../js/story.js';
import { lineOfSight } from '../js/ai.js';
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
const hasCh = (r, ch) => [...r].some(k => { const [i, j] = k.split(',').map(Number); return cellAt(lvl, i, j).ch === ch; });
const GARDES = { x: X(23), z: X(20) };
const enemies = def.props.filter(p => p[7]?.enemy).map(p => ({ name: p[0], x: p[3], z: p[4], ...p[7].enemy }));

test('boss : dernier niveau de la campagne, final, avec briefing, notes et réplique de départ', () => {
  assert.ok(LEVELS.includes(def));
  assert.deepEqual(CAMPAIGN, ['centre-ville', 'metro', 'spatioport', 'vaisseau', 'boss']);
  assert.equal(nextLevel('vaisseau'), def);
  assert.equal(nextLevel('boss'), null);
  assert.ok(def.final && def.startVoice === 'bossStart');
  assert.ok(BRIEFINGS.boss?.title);
  assert.ok(NOTES.boss?.length >= 4);
  const notes = def.props.filter(p => p[7]?.use?.note != null);
  assert.equal(notes.length, NOTES.boss.length, 'chaque note posée sur un meuble');
  for (const p of notes) assert.ok(p[7].fly > 0.3, 'note sur un meuble : ' + p[0]);
  assert.ok(existsSync(new URL('../assets/music/' + def.music + '.mp3', import.meta.url)));
});

test('boss : grille rectangulaire, chaque caractère défini, bord fermé, tout sous un plafond', () => {
  assert.equal(def.rows.length, 48);
  for (const r of def.rows) assert.equal(r.length, 64);
  for (const ch of new Set(def.rows.join(''))) assert.ok(def.legend[ch], 'caractère sans légende : ' + ch);
  for (let i = 0; i < lvl.width; i++) { assert.ok(cellAt(lvl, i, 0).solid); assert.ok(cellAt(lvl, i, lvl.height - 1).solid); }
  for (let j = 0; j < lvl.height; j++) { assert.ok(cellAt(lvl, 0, j).solid); assert.ok(cellAt(lvl, lvl.width - 1, j).solid); }
  assert.deepEqual(cells(c => !c.solid && c.ceil === Infinity), [], 'aucune case à ciel ouvert');
});

test('boss : 4 zones à thème, 6 secrets variés, une sortie, un objectif facultatif', () => {
  assert.deepEqual(Object.keys(def.zones).sort(), ['arrivee', 'labos', 'noyau', 'quartiers']);
  for (const z of Object.keys(def.zones)) assert.ok(zoneCells(z).length > 60, 'zone ' + z);
  assert.ok(world.secrets.length >= 6, 'secrets : ' + world.secrets.length);
  assert.equal(world.exits.length, 1);
  assert.ok(def.par > 0 && def.bonus?.kind === 'group');
  const sent = enemies.filter(e => e.group === def.bonus.group);
  assert.equal(sent.length, 4);
  assert.ok(sent.every(e => !e.hidden && !e.skill), 'sentinelles présentes dans toutes les difficultés');
  assert.equal(new Set(sent.map(e => cellAt(lvl, ...cellIndex(lvl, e.x, e.z)).zone)).size, 4, 'une sentinelle par zone');
  // faux mur, mur coulissant, conduit, mur fissuré, interrupteur caché, téléporteur
  const kinds = new Set(world.secrets.map(s => s.cells[0].cell.ch));
  for (const ch of ['F', 'S', 'C', 'T', 'V', 'Z']) assert.ok(kinds.has(ch), 'secret ' + ch);
  assert.ok(def.legend.f.fake && def.legend.j.door.secret && def.legend['~'].ceil < 1 && def.legend['%'].breakable);
  assert.ok(def.switches.some(s => s.hidden && s.shootable) && def.switches.some(s => s.hidden && !s.shootable));
});

test('boss : départ, objets, robots, clés et interrupteurs sur des cases libres', () => {
  const free = (x, z, what) => { const [i, j] = cellIndex(lvl, x, z); const c = cellAt(lvl, i, j); assert.ok(!c.solid && !c.door, `${what} dans un mur (${i},${j})`); };
  free(start.x, start.z, 'départ');
  assert.equal(cellAt(lvl, ...cellIndex(lvl, start.x, start.z)).zone, 'arrivee');
  for (const p of def.pickups) free(p.x, p.z, 'objet ' + p.type);
  for (const k of def.keys) free(k.x, k.z, 'carte ' + k.color);
  for (const b of def.barrels) free(b.x, b.z, 'caisse');
  for (const s of def.switches) free(s.x, s.z, 'interrupteur ' + (s.id ?? s.target));
  for (const t of def.teleports) { free(t.x, t.z, 'téléporteur'); free(t.to[0], t.to[1], 'arrivée du téléporteur'); }
  for (const f of def.fixtures) free(f.x, f.z, f.kind);
  for (const [name, , , x, z] of def.props) free(x, z, name);
  const names = def.props.map(p => p[0]);
  assert.equal(new Set(names).size, names.length, 'noms en double dans props');
  const fallen = new Set(COLLAPSE.map(c => c.join(',')));
  for (const p of [...def.pickups, ...def.barrels, ...def.props.map(p => ({ x: p[3], z: p[4] }))]) assert.ok(!fallen.has(cellIndex(lvl, p.x, p.z).join(',')), 'objet sous l\'éboulement');
  for (const s of def.switches) {
    const nearWall = [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([dx, dz]) => cellAt(lvl, ...cellIndex(lvl, s.x + dx, s.z + dz)).solid);
    assert.ok(nearWall, 'interrupteur ' + (s.id ?? s.target) + ' loin d\'un mur');
  }
});

test('boss : le commandant, chef final protégé par trois générateurs visibles depuis la salle du trône', () => {
  const chefs = enemies.filter(e => TYPES[e.type]?.boss);
  assert.equal(chefs.length, 1);
  const c = chefs[0];
  assert.equal(c.type, 'commandant');
  assert.ok(TYPES.commandant.final);
  assert.ok(c.hidden && !c.skill && c.group === 'commandant');
  assert.deepEqual(def.arenas.map(a => a.waves), [['commandant']]);
  assert.deepEqual(c.guard, ['gen-1', 'gen-2', 'gen-3']);
  const [i0, j0, i1, j1] = def.arenas[0].area;
  const floor = cells(ch => !ch.solid && ch.zone === 'noyau').filter(([i, j]) => i >= i0 && i <= i1 && j >= j0 && j <= j1 && cellAt(lvl, i, j).baseFloor < 1);
  for (const id of c.guard) {
    const s = sw(id);
    assert.ok(s.shootable && !s.hidden, id + ' : à abattre et visible');
    const [si, sj] = cellIndex(lvl, s.x, s.z);
    assert.ok(si >= i0 && si <= i1 && sj >= j0 && sj <= j1, id + ' dans la salle du trône');
    const seen = floor.filter(([i, j]) => lineOfSight(lvl, { x: X(i), y: 1.6, z: X(j) }, { x: s.x, y: s.y, z: s.z })).length;
    assert.ok(seen > floor.length * 0.3, `${id} visible de ${seen} cases sur ${floor.length}`);
  }
  // renforts à chaque phase, l'escorte à l'entrée
  for (const n of [2, 3]) assert.ok(def.triggers.some(t => t.when.phase === n && t.do.some(a => a.spawn)), 'renforts à la phase ' + n);
  for (const t of ['mech', 'cyberWalker', 'cyberGunner', 'cyberMedic', 'cyberDrone', 'cyberCrusher', 'cyberHeavy', 'kamikaze', 'shield', 'soldier', 'crawler', 'drone']) assert.ok(enemies.some(e => e.type === t), t);
  assert.ok(new Set(enemies.filter(e => e.squad && e.leader).map(e => e.squad)).size >= 3, 'escouades avec chef');
  const quai = enemies.filter(e => e.group === 'quai');
  assert.equal(quai.length, 3);
  assert.ok(quai.every(e => !e.hidden && !e.skill));
});

test('boss : déclencheurs cohérents (portes, groupes, interrupteurs, éboulement)', () => {
  const ids = new Set(world.doors.map(d => d.id).filter(Boolean));
  for (const t of def.triggers) {
    for (const a of t.do) {
      if (a.open || a.close) assert.ok(ids.has(a.open ?? a.close), 'porte inconnue ' + (a.open ?? a.close));
      if (a.spawn) assert.ok(enemies.some(e => e.group === a.spawn && e.hidden), 'groupe caché vide ' + a.spawn);
      if (a.teleport) assert.ok(world.teleports.some(x => x.id === a.teleport));
      if (a.power != null) assert.ok(def.zones[a.zone], 'zone inconnue ' + a.zone);
    }
    for (const id of t.when.switches ?? []) assert.ok(def.switches.some(s => s.id === id), 'interrupteur inconnu ' + id);
    if (t.when.after) assert.ok(def.triggers.some(x => x.id === t.when.after), 'déclencheur inconnu ' + t.when.after);
    if (t.when.killed) assert.ok(enemies.some(e => e.group === t.when.killed), 'groupe inconnu ' + t.when.killed);
  }
  for (const s of def.switches) if (s.target) assert.ok(ids.has(s.target), 'cible inconnue ' + s.target);
  for (const a of def.arenas) for (const d of a.doors) assert.ok(ids.has(d), 'porte d\'arène inconnue ' + d);
  const spawned = new Set([...def.triggers.flatMap(t => t.do.map(a => a.spawn)), ...def.arenas.flatMap(a => a.waves)]);
  for (const e of enemies) if (e.hidden) assert.ok(spawned.has(e.group), 'groupe jamais réveillé : ' + e.group);
  const t = def.triggers.find(t => t.do.some(a => a.collapse));
  const [i0, j0, i1, j1] = t.when.enter;
  for (const [i, j] of COLLAPSE) assert.ok(i < i0 - 1 || i > i1 || j < j0 - 2 || j > j1 + 1, 'éboulement sur le joueur');
  assert.ok(world.doors.find(d => d.id === 'porte-labos').timed > 0, 'porte des labos temporisée');
});

test('boss : l\'arrivée seule au départ, aucun raccourci même en sautant', () => {
  const r = reach({ climb: JUMP });
  assert.deepEqual([...reachedZones(r)], ['arrivee']);
  assert.ok(!exitCells().some(k => r.has(k)));
  assert.ok(at(r, pick('boots')), 'bottes');
  assert.ok(enemies.filter(e => e.group === 'quai').every(e => at(r, e)), 'escouade du quai atteignable');
  assert.ok(!at(r, sw('aiguillage')), 'poste fermé tant que l\'escouade tient');
});

test('boss : progression complète jusqu\'à la sortie', () => {
  const open = new Set(['porte-poste']);
  let r = reach({ open, climb: JUMP });
  assert.ok(at(r, sw('aiguillage')) && at(r, pick('rocket')));
  assert.ok(!reachedZones(r).has('labos'));
  open.add('porte-labos');
  r = reach({ open, climb: JUMP });
  assert.ok(reachedZones(r).has('labos'));
  assert.ok(!reachedZones(r).has('quartiers') && !reachedZones(r).has('noyau'));
  assert.ok(at(r, sw('retour')) && at(r, sw('purge-1')) && at(r, sw('purge-2')) && at(r, pick('map')));
  assert.ok(!at(r, key('yellow')), 'carte jaune dans le coffre');
  open.add('porte-coffre');
  assert.ok(!at(reach({ open, climb: JUMP }), key('yellow')), 'carte jaune : il faut les bottes');
  r = reach({ open, boots: true });
  assert.ok(at(r, key('yellow')));
  // carte jaune : les quartiers ; le passage s'effondre derrière Jack
  const keys = new Set(['yellow']);
  r = reach({ open, keys, boots: true });
  assert.ok(reachedZones(r).has('quartiers'));
  assert.ok(!reachedZones(r).has('noyau'));
  r = reach({ open, keys, boots: true, fallen: true, climb: JUMP }, GARDES);
  assert.deepEqual([...reachedZones(r)], ['quartiers'], 'éboulement : plus de retour');
  assert.ok(at(r, key('red')));
  // carte rouge : la salle du trône, les balcons par les échelles ; la sortie après le commandant
  keys.add('red');
  r = reach({ open, keys, fallen: true }, GARDES);
  assert.ok(hasCh(r, '=') && hasCh(r, ':') && hasCh(r, '_'), 'salle du trône, estrade, balcons');
  const noLadder = reachable({ lvl: { ...lvl, def: { ...def, ladders: [] } }, world }, GARDES, { keys, open, collapsed: COLLAPSE, climb: JUMP });
  assert.ok(!hasCh(noLadder, '_'), 'balcons hors d\'atteinte sans les échelles');
  assert.ok(!exitCells().some(k => r.has(k)), 'sortie fermée tant que le commandant tient');
  open.add('sas-capsule');
  r = reach({ open, keys, fallen: true }, GARDES);
  assert.ok(exitCells().some(k => r.has(k)), 'sortie atteinte');
});

test('boss : les bottes avant la zone toxique, les objets à idées présents', () => {
  const zonesToxic = new Set(toxic.map(([i, j]) => cellAt(lvl, i, j).zone));
  assert.deepEqual([...zonesToxic], ['labos']);
  for (const t of ['charges', 'mines', 'map', 'nightvision', 'boots', 'drill', 'holo', 'stim', 'cryo', 'cryotank', 'rocket']) assert.ok(pick(t), t);
  assert.ok(def.fixtures.some(f => f.kind === 'turret'), 'tourelle');
});

test('boss : chaque secret est atteignable (une fois tout ouvert), les secrets fermés ne le sont pas sans leur mécanisme', () => {
  const open = new Set(world.doors.map(d => d.id).filter(Boolean));
  const keys = new Set(['yellow', 'red']);
  const all = reach({ open, keys, boots: true, rockets: true, teleports: new Set(['nid']) });
  world.secrets.forEach((s, k) => assert.ok(s.cells.some(({ i, j }) => all.has(i + ',' + j)), 'secret ' + k + ' en ' + s.cells[0].i + ',' + s.cells[0].j));
  const closed = new Set([...open].filter(id => id !== 'armurerie'));
  const without = reach({ open: closed, keys, boots: true });
  for (const s of world.secrets) if (['T', 'V', 'Z'].includes(s.cells[0].cell.ch)) assert.ok(!s.cells.some(({ i, j }) => without.has(i + ',' + j)), 'secret ouvert sans son mécanisme : ' + s.cells[0].cell.ch);
  // la cible de la serre se voit depuis le sol de la serre
  const c = sw('cible-serre');
  assert.ok(cells(ch => ch.ch === 'g').some(([i, j]) => lineOfSight(lvl, { x: X(i), y: 1.6, z: X(j) }, { x: c.x, y: c.y, z: c.z })));
});

test('boss : des lieux de vie meublés et des objets utilisables dans les zones habitées', () => {
  const byZone = {};
  for (const p of def.props) {
    if (p[7]?.enemy) continue;
    const z = cellAt(lvl, ...cellIndex(lvl, p[3], p[4])).zone;
    byZone[z] ??= { furniture: 0, usable: 0 };
    if (/furniture|arcade|market/.test(p[1])) byZone[z].furniture++;
    if (p[7]?.use) byZone[z].usable++;
  }
  for (const z of ['arrivee', 'labos', 'quartiers']) {
    assert.ok(byZone[z]?.furniture >= 6, 'meubles en ' + z);
    assert.ok(byZone[z]?.usable >= 1, 'objet utilisable en ' + z);
  }
  assert.ok(def.mirrors.length >= 1);
});

test('boss : aucun objet ne sert de marchepied vers un balcon', () => {
  const high = cells(c => !c.solid && !c.lift && c.baseFloor >= 2.4);
  for (const p of def.props) {
    if (p[7]?.enemy) continue;
    const [i, j] = cellIndex(lvl, p[3], p[4]);
    if (cellAt(lvl, i, j).baseFloor > 0.9) continue;
    const h = p[2] + (p[7]?.fly ?? 0) + Math.max(0, cellAt(lvl, i, j).baseFloor);
    const near = high.some(([hi, hj]) => Math.max(Math.abs(p[3] - X(hi)) - 1, 0) ** 2 + Math.max(Math.abs(p[4] - X(hj)) - 1, 0) ** 2 < 4);
    assert.ok(!(near && h > 1.0), p[1] + ' près d\'un balcon (' + p[3] + ', ' + p[4] + ')');
  }
});

test('boss : chaque décalque est posé sur un mur plein, face à un espace libre, sans chevauchement', () => {
  assert.ok(def.decals.length > 50);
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

test('boss : décoration intérieure dans chaque pièce, jamais cachée par un meuble ni posée sur un interrupteur ou un miroir', () => {
  const inner = def.decals.filter(d => d.inner);
  assert.ok(inner.length >= 45, 'décor intérieur : ' + inner.length);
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
  for (const [i, j] of cells(c => !c.solid && !c.door && !c.lift)) { const ch = cellAt(lvl, i, j).ch; rooms.set(ch, (rooms.get(ch) ?? 0) + 1); }
  const decorated = new Set(def.decals.map(d => cellAt(lvl, ...cellIndex(lvl, d.x + Math.sin(d.rot) * 0.3, d.z + Math.cos(d.rot) * 0.3)).ch));
  const bare = [...rooms].filter(([ch, k]) => k >= 6 && !decorated.has(ch)).map(([ch]) => ch);
  assert.deepEqual(bare, [], 'pièces sans décoration');
  // à bord : aucune affiche ni aucun graffiti de la ville ; les images de la Terre seulement dans les quartiers (le butin du commandant)
  assert.ok(!def.decals.some(d => /^(aff|graf|mt|sp)_/.test(d.tex)));
  for (const d of def.decals) if (/^(tab|tap)_/.test(d.tex)) assert.equal(cellAt(lvl, ...cellIndex(lvl, d.x + Math.sin(d.rot) * 0.3, d.z + Math.cos(d.rot) * 0.3)).zone, 'quartiers', d.tex);
});

test('boss : pièces à l\'échelle (toilettes, bureaux, salles)', () => {
  const area = ch => cells(c => c.ch === ch).length * 4;
  for (const ch of ['t', 'm', 'W']) assert.ok(area(ch) >= 12 && area(ch) <= 30, 'sanitaires ' + ch + ' : ' + area(ch));
  for (const ch of ['c', 'r', 'O']) assert.ok(area(ch) >= 15 && area(ch) <= 50, 'bureau ou cuisine ' + ch + ' : ' + area(ch));
  for (const ch of ['w', 'M', 'B', 'K']) assert.ok(area(ch) <= 100, 'salle ' + ch + ' : ' + area(ch));
});

test('boss : chaque texture et chaque image nommée existe', () => {
  const root = new URL('../', import.meta.url).pathname;
  const tex = new Set();
  for (const s of Object.values(def.legend)) for (const k of ['floorTex', 'ceilTex', 'wallTex', 'stepTex', 'innerWall']) if (s[k]) tex.add(s[k].replace(/^crack:/, ''));
  for (const z of Object.values(def.zones)) { if (z.wallTex) tex.add(z.wallTex); if (z.ceilTex) tex.add(z.ceilTex); }
  tex.add(def.doorLook.tex);
  for (const t of tex) if (t.endsWith('.jpg')) assert.ok(existsSync(root + 'assets/textures/' + t), t);
  for (const d of def.decals) assert.ok(existsSync(root + 'assets/decor/' + d.tex), d.tex);
  for (const p of def.props) assert.ok(existsSync(root + p[1]), p[1]);
});
