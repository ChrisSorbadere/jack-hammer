import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decalQuad, groupDecals, cullSpot } from '../js/decals.js';

test('décalque : un rectangle plaqué sur le mur, décollé de 2 cm, tourné vers la rue', () => {
  // mur nord de la rue (face à +Z) : centre x 10, z 80, à 4,6 m du sol (sol 0,2), 1,4 × 1,6 m
  const q = decalQuad({ x: 10, z: 80, y: 4.6, w: 1.4, h: 1.6, rot: 0 }, 0.2);
  const r = v => v.map(n => +n.toFixed(3));
  assert.deepEqual(q.map(r), [[9.3, 4, 80.02], [10.7, 4, 80.02], [10.7, 5.6, 80.02], [9.3, 5.6, 80.02]]);
  assert.deepEqual(r(q.normal), [0, 0, 1]);
  // façade sud (tournée vers -Z) : le côté gauche vu de la rue est à l'est
  const s = decalQuad({ x: 10, z: 98, y: 1.5, w: 2, h: 1, rot: Math.PI }, 0);
  assert.deepEqual(s.map(r)[0], [11, 1, 97.98]);
});

test('décalques regroupés par texture et par secteur (peu d\'appels de dessin)', () => {
  const g = groupDecals([{ x: 4, z: 4, tex: 'a' }, { x: 8, z: 6, tex: 'a' }, { x: 40, z: 4, tex: 'a' }, { x: 5, z: 5, tex: 'b', lit: true }], 2);
  assert.deepEqual([...g.keys()].sort(), ['0,0|a', '0,0|lit:b', '1,0|a']);
  assert.equal(g.get('0,0|a').length, 2);
});

test('décoration intérieure (inner) : un maillage par décalque, masqué derrière les murs', () => {
  const g = groupDecals([{ x: 4, z: 4, tex: 'a' }, { x: 5, z: 4, tex: 'a', inner: true }, { x: 6, z: 4, tex: 'a', inner: true }], 2);
  assert.deepEqual([...g.keys()].sort(), ['0,0|a', '0,0|a|1', '0,0|a|2']);
  assert.ok([...g.values()].every(l => l.length === 1));
  // point de repère pour le masquage : 15 cm devant le mur, au bas du décalque
  assert.deepEqual(cullSpot({ x: 10, z: 80, y: 1.6, w: 1, h: 0.8, rot: 0 }, 0.2), { position: { x: 10, y: 1.4, z: 80.15 }, r: 0.5, h: 0.8 });
});
