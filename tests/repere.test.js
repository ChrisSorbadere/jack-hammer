import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hitAngle, HitMarks, HIT } from '../js/repere.js';
const pres = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b);

test('T71 : devant, droite, gauche, derrière, quel que soit le regard', () => {
  const p = { x: 5, z: 5, yaw: 0 };                       // yaw 0 : regarde vers −Z
  pres(hitAngle(p, { x: 5, z: 0 }), 0); pres(hitAngle(p, { x: 9, z: 5 }), Math.PI / 2);
  pres(hitAngle(p, { x: 1, z: 5 }), -Math.PI / 2); pres(Math.abs(hitAngle(p, { x: 5, z: 9 })), Math.PI);
  pres(hitAngle({ ...p, yaw: Math.PI / 2 }, { x: 0, z: 5 }), 0);   // tourné à gauche : regarde vers −X
  pres(hitAngle({ ...p, yaw: Math.PI / 2 }, { x: 5, z: 0 }), Math.PI / 2);
  assert.equal(hitAngle(p, { x: 5, z: 5 }), null);
});
test('T71 : même côté = un seul arc, quatre au plus, effacé après une seconde', () => {
  const p = { x: 0, z: 0, yaw: 0 }, h = new HitMarks();
  h.add(p, { x: 5, z: 0 }); h.add(p, { x: 6, z: 0.3 });
  assert.equal(h.list.length, 1);
  for (const [x, z] of [[-5, 0], [0, 5], [0, -5], [4, 4], [-4, -4]]) h.add(p, { x, z });
  assert.equal(h.list.length, HIT.max);
  assert.equal(h.add(p, null), null, 'poison, noyade : pas d\'arc');
  assert.equal(h.update(0.5, p).length, 4); assert.equal(h.update(0.6, p).length, 0);
});
