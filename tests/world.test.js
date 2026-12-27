import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel, cellAt } from '../js/level.js';
import { moveCircle } from '../js/physics.js';
import { World } from '../js/world.js';

// D : porte simple · R : porte rouge (clé) · G : grille commandée par interrupteur · L : ascenseur
const def = {
  cell: 2,
  rows: [
    '##########',
    '#....D...#',
    '#....D...#',
    '#....R...#',
    '#....G...#',
    '#.L......#',
    '##########',
  ],
  legend: {
    D: { door: {} },
    R: { door: { key: 'red' } },
    G: { door: { id: 'gate', locked: true } },
    L: { lift: { id: 'lift', low: 0, high: 2.4 } },
  },
  keys: [{ color: 'red', x: 3, z: 7 }],
  switches: [{ x: 3, z: 9.05, target: 'gate' }],
};
const player = (x, z, yaw = -Math.PI / 2) => ({ x, z, y: 0, yaw, keys: new Set() });

test('les cases de porte contiguës forment une seule porte, fermée au départ', () => {
  const lvl = parseLevel(def); const w = new World(lvl);
  assert.equal(w.doors.length, 3);
  const d = w.doors.find(d => !d.key && !d.locked);
  assert.equal(d.cells.length, 2);
  assert.equal(cellAt(lvl, 5, 1).ceil, cellAt(lvl, 5, 1).floor);
  // fermée : bloque
  const p = moveCircle(lvl, { x: 9, z: 3 }, 3, 0, 0.35, 0);
  assert.ok(p.x < 10, `x=${p.x}`);
});

test('E devant une porte l\'ouvre ; ouverte, on passe ; elle se referme ensuite', () => {
  const lvl = parseLevel(def); const w = new World(lvl);
  const pl = player(9, 3);
  const msg = w.use(pl);
  assert.equal(msg, null);
  for (let t = 0; t < 1.5; t += 0.1) w.update(0.1, pl);
  assert.ok(cellAt(lvl, 5, 1).ceil >= cellAt(lvl, 5, 1).floor + 2.4);
  const p = moveCircle(lvl, { x: 9, z: 3 }, 3, 0, 0.35, 0);
  assert.ok(p.x > 11.5, `x=${p.x}`);
  pl.x = 15; // le joueur s'éloigne
  for (let t = 0; t < 8; t += 0.1) w.update(0.1, pl);
  assert.equal(cellAt(lvl, 5, 1).ceil, cellAt(lvl, 5, 1).floor);
});

test('la porte ne se referme pas sur le joueur', () => {
  const lvl = parseLevel(def); const w = new World(lvl);
  const pl = player(9, 3);
  w.use(pl);
  for (let t = 0; t < 1.5; t += 0.1) w.update(0.1, pl);
  pl.x = 11; // dans l'encadrement
  for (let t = 0; t < 10; t += 0.1) w.update(0.1, pl);
  assert.ok(cellAt(lvl, 5, 1).ceil > 2);
});

test('porte rouge : refusée sans clé, ouverte après avoir ramassé la clé', () => {
  const lvl = parseLevel(def); const w = new World(lvl);
  const pl = player(9, 7);
  assert.match(w.use(pl), /rouge/i);
  for (let t = 0; t < 1.5; t += 0.1) w.update(0.1, pl);
  assert.equal(cellAt(lvl, 5, 3).ceil, cellAt(lvl, 5, 3).floor);
  // passer sur la clé (3, 7)
  pl.x = 3.2; pl.z = 7;
  const events = w.update(0.1, pl);
  assert.ok(pl.keys.has('red'));
  assert.ok(events.some(e => e.type === 'key'));
  pl.x = 9; pl.z = 7;
  assert.equal(w.use(pl), null);
  for (let t = 0; t < 1.5; t += 0.1) w.update(0.1, pl);
  assert.ok(cellAt(lvl, 5, 3).ceil > 2);
});

test('grille : E ne l\'ouvre pas, l\'interrupteur oui', () => {
  const lvl = parseLevel(def); const w = new World(lvl);
  const pl = player(9, 9);
  assert.ok(w.use(pl));               // message « s'ouvre ailleurs »
  pl.x = 3; pl.z = 10.5; pl.yaw = 0;   // devant l'interrupteur (vers -z)
  assert.equal(w.use(pl), null);
  for (let t = 0; t < 1.5; t += 0.1) w.update(0.1, pl);
  assert.ok(cellAt(lvl, 5, 4).ceil > 2);
  for (let t = 0; t < 10; t += 0.1) w.update(0.1, pl);
  assert.ok(cellAt(lvl, 5, 4).ceil > 2, 'une grille ouverte par interrupteur reste ouverte');
});

test('ascenseur : E dessus le fait monter, puis redescendre', () => {
  const lvl = parseLevel(def); const w = new World(lvl);
  const pl = player(5, 11);
  assert.equal(cellAt(lvl, 2, 5).floor, 0);
  w.use(pl);
  for (let t = 0; t < 3; t += 0.1) w.update(0.1, pl);
  assert.equal(cellAt(lvl, 2, 5).floor, 2.4);
  w.use(pl);
  for (let t = 0; t < 3; t += 0.1) w.update(0.1, pl);
  assert.equal(cellAt(lvl, 2, 5).floor, 0);
});

test('T77 : portes essayées notées sur la carte, tant qu\'elles restent fermées ; jamais un passage secret', () => {
  const l = parseLevel({ ...def, rows: def.rows.map((r, j) => j === 5 ? '#.L..S...#' : r), legend: { ...def.legend, S: { door: { secret: true } } } }), w = new World(l);
  assert.deepEqual(w.triedDoors(), [], 'rien avant d\'avoir essayé');
  const rouge = player(9, 7), grille = player(9, 9), simple = player(9, 5);
  w.use(rouge); w.use(grille); w.use(simple); w.use(player(9, 11));
  assert.deepEqual(w.triedDoors().map(d => d.key), ['red', null]);
  assert.deepEqual(w.triedDoors(new Set(['red'])).map(d => d.key), [null], 'carte trouvée : plus rien à noter');
  w.act({ open: 'gate', unlock: true }, grille);
  assert.deepEqual(w.triedDoors(new Set(['red'])), []);
});
