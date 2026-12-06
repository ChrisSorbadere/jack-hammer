import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chunkOf, LightPool, asleep } from '../js/sectors.js';

test('secteurs : les cases sont regroupées par blocs de 16', () => {
  assert.equal(chunkOf(0, 0), '0,0');
  assert.equal(chunkOf(15, 15), '0,0');
  assert.equal(chunkOf(16, 3), '1,0');
  assert.equal(chunkOf(40, 33), '2,2');
});

test('réserve de lumières : les n plus proches, sans changer de case celles qui restent', () => {
  const L = [0, 10, 20, 30, 40, 50].map(x => ({ x, y: 3, z: 0, distance: 25 }));
  const pool = new LightPool(L, 3);
  let s = pool.update({ x: 0, z: 0 });
  assert.deepEqual(s.map(l => l && l.x).sort((a, b) => a - b), [0, 10, 20]);
  const before = s.slice();
  s = pool.update({ x: 24, z: 0 });               // 20 et 30 sont proches ; 20 garde sa place
  assert.deepEqual(s.map(l => l && l.x).sort((a, b) => a - b), [10, 20, 30]);
  assert.equal(s.indexOf(L[2]), before.indexOf(L[2]), 'pas de saut de case');
  assert.ok(s.includes(L[3]));
  s = pool.update({ x: 500, z: 0 });              // trop loin de tout : cases vides
  assert.deepEqual(s, [null, null, null]);
});

test('robots endormis : inactifs et loin seulement', () => {
  const p = { x: 0, z: 0 };
  assert.equal(asleep({ state: 'idle', x: 80, z: 0 }, p), true);
  assert.equal(asleep({ state: 'idle', x: 20, z: 0 }, p), false);
  assert.equal(asleep({ state: 'chase', x: 80, z: 0 }, p), false);
});

test('miroirs : calculés seulement quand le joueur est à moins de 10 m (avec une marge pour ne pas clignoter)', async () => {
  const { mirrorActive } = await import('../js/sectors.js');
  const m = { x: 0, z: 0 };
  assert.equal(mirrorActive(m, { x: 9, z: 0 }, false), true);
  assert.equal(mirrorActive(m, { x: 10.5, z: 0 }, false), false);
  assert.equal(mirrorActive(m, { x: 10.5, z: 0 }, true), true, 'marge');
  assert.equal(mirrorActive(m, { x: 11.5, z: 0 }, true), false);
});

// Masquage par les murs : un objet n'est dessiné que si l'œil voit au moins un de ses points (murs, plafonds, portes fermées)
import { parseLevel } from '../js/level.js';
import { seesPoint, Culler } from '../js/sectors.js';
const room = parseLevel({ cell: 2, legend: { s: { floor: 0, ceil: Infinity }, D: { floor: 0, ceil: 3, door: {} }, ':': { solid: true, top: 1.2 } }, rows: [
  '##########',
  '#........#',
  '#........#',
  '####D#####',
  '#........#',
  '#sss:sss.#',
  '##########',
] });

test('masquage : un mur cache, une porte ouverte laisse voir, un muret bas laisse voir par-dessus', () => {
  const eye = { x: 3, y: 1.6, z: 3 };
  assert.equal(seesPoint(room, eye, { x: 15, y: 1, z: 3 }), true, 'même pièce');
  assert.equal(seesPoint(room, eye, { x: 3, y: 1, z: 9 }), false, 'derrière le mur');
  // porte fermée (plafond au sol) puis ouverte
  const door = room.cells[3 * room.width + 4];
  door.ceil = door.floor;
  assert.equal(seesPoint(room, { x: 9, y: 1.6, z: 3 }, { x: 9, y: 1, z: 9 }), false, 'porte fermée');
  door.ceil = 3;
  assert.equal(seesPoint(room, { x: 9, y: 1.6, z: 3 }, { x: 9, y: 1, z: 9 }), true, 'porte ouverte');
  // muret de 1,2 m : on voit par-dessus de haut, pas à ras du sol
  assert.equal(seesPoint(room, { x: 3, y: 1.6, z: 11 }, { x: 13, y: 1.5, z: 11 }), true);
  assert.equal(seesPoint(room, { x: 3, y: 0.5, z: 11 }, { x: 13, y: 0.5, z: 11 }), false);
});

test('masquage : le culler cache les objets derrière les murs, montre ceux tout proches, suit ceux qui bougent', () => {
  const mk = (x, z) => ({ holder: { visible: true }, src: { position: { x, y: 0, z } } });
  const a = mk(15, 3), b = mk(3, 9), c = mk(4, 4.5), moving = mk(15, 9);
  const cull = new Culler();
  for (const o of [a, b, c, moving]) cull.add(o.holder, o.src, 0.4, 1);
  cull.update(room, { x: 3, y: 1.6, z: 3 }, Infinity);
  assert.deepEqual([a, b, c, moving].map(o => o.holder.visible), [true, false, true, false]);
  moving.src.position.z = 2.5;                  // le robot entre dans la pièce
  cull.update(room, { x: 3, y: 1.6, z: 3 }, Infinity);
  assert.equal(moving.holder.visible, true);
  // budget : quelques objets par appel, à tour de rôle
  const many = new Culler();
  const objs = Array.from({ length: 10 }, () => mk(3, 9));
  for (const o of objs) many.add(o.holder, o.src, 0.4, 1);
  many.update(room, { x: 3, y: 1.6, z: 3 }, 4);
  assert.equal(objs.filter(o => !o.holder.visible).length, 4);
  many.update(room, { x: 3, y: 1.6, z: 3 }, 4); many.update(room, { x: 3, y: 1.6, z: 3 }, 4);
  assert.equal(objs.filter(o => !o.holder.visible).length, 10);
});

import { bulbKind } from '../js/sectors.js';
test('lumières : plafonnier à l\'intérieur, rien dehors (sauf lampadaire), rien si bulb: false', () => {
  assert.equal(bulbKind({}, { ceil: 3 }), 'ceiling');
  assert.equal(bulbKind({}, { ceil: Infinity }), null, 'lumière d\'ambiance dehors : pas de boule qui flotte');
  assert.equal(bulbKind({ bulb: true }, { ceil: Infinity }), 'bulb', 'ampoule dans la tête d\'un lampadaire');
  assert.equal(bulbKind({ bulb: false }, { ceil: 3 }), null);
});
