import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jackView, reflectPoint } from '../js/jack.js';

// Jack regarde vers le nord (yaw 0 → -Z) ; sa droite est à l'est (+X)
const at = (x, z) => jackView(0, { x: 0, z: 0 }, { x, z });

test('reflet de Jack : la vue dépend d\'où on le regarde', () => {
  assert.deepEqual(at(0, -5).view, 'front', 'regardé de face');
  assert.deepEqual(at(0, 5).view, 'back', 'de dos');
  assert.deepEqual(at(5, 0), { view: 'side', flip: false, faceYaw: Math.PI / 2 }, 'de sa droite : profil droit');
  assert.equal(at(-5, 0).view, 'side'); assert.equal(at(-5, 0).flip, true, 'de sa gauche : profil retourné');
  assert.equal(at(4, -4).view, 'q34'); assert.equal(at(4, -4).flip, false);
  assert.equal(at(-4, -4).view, 'q34'); assert.equal(at(-4, -4).flip, true);
  // tourné vers l'est (yaw -π/2), regardé depuis l'est : de face
  assert.equal(jackView(-Math.PI / 2, { x: 0, z: 0 }, { x: 5, z: 0 }).view, 'front');
});

test('œil réfléchi dans le plan du miroir', () => {
  // miroir au nord (z = 2), tourné vers +Z (rot 0) : l'œil à z = 5 se réfléchit à z = -1
  const e = reflectPoint({ x: 3, z: 5 }, { x: 0, z: 2, rot: 0 });
  assert.ok(Math.abs(e.x - 3) < 1e-9 && Math.abs(e.z + 1) < 1e-9);
  const f = reflectPoint({ x: 5, z: 0 }, { x: 2, z: 0, rot: Math.PI / 2 });   // miroir tourné vers +X
  assert.ok(Math.abs(f.x + 1) < 1e-9 && Math.abs(f.z) < 1e-9);
});
