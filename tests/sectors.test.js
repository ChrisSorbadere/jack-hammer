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
