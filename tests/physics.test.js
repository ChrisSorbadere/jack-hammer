import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveCircle, isSolid } from '../js/physics.js';
import { parseLevel } from '../js/level.js';

const map = [
  '#####',
  '#...#',
  '#.P.#',
  '#...#',
  '#####',
];
const lvl = parseLevel(map, 2);

test('parseLevel trouve le départ au centre de sa case', () => {
  assert.deepEqual(lvl.start, { x: 5, z: 5 });
  assert.equal(lvl.width, 5);
  assert.equal(lvl.height, 5);
});

test('isSolid : murs et hors carte sont solides', () => {
  assert.equal(isSolid(lvl, 0, 0), true);
  assert.equal(isSolid(lvl, 5, 5), false);
  assert.equal(isSolid(lvl, -1, 5), true);
  assert.equal(isSolid(lvl, 100, 5), true);
});

test('déplacement libre dans une case vide', () => {
  const p = moveCircle(lvl, { x: 5, z: 5 }, 0.5, 0, 0.35);
  assert.ok(Math.abs(p.x - 5.5) < 1e-9);
  assert.equal(p.z, 5);
});

test('on bute contre un mur sans le traverser', () => {
  const p = moveCircle(lvl, { x: 5, z: 5 }, 10, 0, 0.35);
  assert.ok(p.x <= 8 - 0.35 + 1e-9, `x=${p.x}`);
  assert.ok(p.x > 7);
});

test('glissement le long d\'un mur en diagonale', () => {
  const p = moveCircle(lvl, { x: 7.5, z: 5 }, 1, 1, 0.35);
  assert.ok(p.x <= 8 - 0.35 + 1e-9);
  assert.ok(Math.abs(p.z - 6) < 1e-9, `z=${p.z}`);
});

test('un grand déplacement ne traverse pas un mur (pas de tunnel)', () => {
  const thin = parseLevel(['#######', '#P.#..#', '#######'], 2);
  const p = moveCircle(thin, thin.start, 20, 0, 0.35);
  assert.ok(p.x < 6, `x=${p.x}`);
});

test('un obstacle (boîte) bloque le joueur', () => {
  const l = parseLevel(map, 2);
  l.boxes.push({ minX: 6, maxX: 7, minZ: 4, maxZ: 6 });
  const p = moveCircle(l, { x: 5, z: 5 }, 3, 0, 0.35);
  assert.ok(p.x <= 6 - 0.35 + 1e-6, `x=${p.x}`);
  assert.ok(p.x > 5.5, `x=${p.x}`);
});

test('on glisse le long d\'un obstacle', () => {
  const l = parseLevel(map, 2);
  l.boxes.push({ minX: 6, maxX: 7, minZ: 4, maxZ: 6 });
  const p = moveCircle(l, { x: 5.6, z: 5 }, 0.5, 0.5, 0.35);
  assert.ok(Math.abs(p.z - 5.5) < 1e-6, `z=${p.z}`);
});
