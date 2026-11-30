import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel, cellAt } from '../js/level.js';
import { moveCircle, groundAt, ceilAt, STEP_UP } from '../js/physics.js';

// Légende : '.' sol 0 / plafond 3,2 ; '1'..'9' sol surélevé de n × 0,4 (plafond = sol + 3,2) ; 's' extérieur (ciel) ; 'l' plafond bas 1,5
const def = {
  cell: 2,
  rows: [
    '########',
    '#P.1234#',
    '#....l.#',
    '#ss.s55#',
    '########',
  ],
  legend: {
    l: { floor: 0, ceil: 1.5 },
    s: { floor: 0, ceil: Infinity },
  },
};
const lvl = parseLevel(def);

test('hauteurs lues depuis la légende et les chiffres', () => {
  assert.equal(cellAt(lvl, 3, 1).floor, 0.4);
  assert.equal(cellAt(lvl, 6, 1).floor, 1.6);
  assert.equal(cellAt(lvl, 5, 2).ceil, 1.5);
  assert.equal(cellAt(lvl, 1, 3).ceil, Infinity);
  assert.equal(cellAt(lvl, 0, 0).solid, true);
  assert.equal(cellAt(lvl, 1, 1).ceil, 3.2);
  assert.deepEqual(lvl.start, { x: 3, z: 3 });
});

test('compatibilité : tableau de lignes simple', () => {
  const l = parseLevel(['###', '#P#', '###'], 2);
  assert.deepEqual(l.start, { x: 3, z: 3 });
  assert.equal(cellAt(l, 1, 1).floor, 0);
});

test('groundAt : prend le sol le plus haut sous le joueur', () => {
  assert.equal(groundAt(lvl, 5, 3, 0.35), 0);
  assert.equal(groundAt(lvl, 6.0, 3, 0.35), 0.4);  // à cheval sur 0 et 0,4
  assert.equal(groundAt(lvl, 7, 3, 0.35), 0.4);
});

test('une marche de 0,4 se monte, un rebord de 1,2 bloque', () => {
  assert.ok(STEP_UP >= 0.4 && STEP_UP < 0.8);
  const up = moveCircle(lvl, { x: 5, z: 3 }, 2, 0, 0.35, 0);
  assert.ok(up.x > 6.5, `marche : x=${up.x}`);
  const blocked = moveCircle(lvl, { x: 7, z: 7 }, 4, 0, 0.35, 0); // vers '55' (2,0 m)
  assert.ok(blocked.x <= 10 - 0.35 + 1e-6, `rebord : x=${blocked.x}`);
});

test('en hauteur (saut), on peut aller sur le rebord', () => {
  const p = moveCircle(lvl, { x: 9, z: 7 }, 1, 0, 0.35, 2.0);
  assert.ok(p.x > 9.9, `x=${p.x}`);
});

test('plafond trop bas : on ne passe pas', () => {
  const p = moveCircle(lvl, { x: 9, z: 4.5 }, 0, 2, 0.35, 0);
  // la case 'l' (5,2) va de x 10 à 12 : à x = 9 on n'y touche pas ; on teste depuis x = 11
  const q = moveCircle(lvl, { x: 11, z: 3 }, 0, 3, 0.35, 1.2); // debout sur la marche '3' (1,2 m)
  assert.ok(q.z <= 4 - 0.35 + 1e-6, `z=${q.z}`);
  assert.ok(p.z > 4.5);
  assert.equal(ceilAt(lvl, 11, 5, 0.35), 1.5);
});

test('removeBox : ne retire que l\'obstacle demandé, jamais le dernier par erreur', async () => {
  const { removeBox } = await import('../js/level.js');
  const a = { id: 'a' }, camion = { id: 'camion' };
  const lvl = { boxes: [a, camion] };
  removeBox(lvl, { id: 'absent' });
  removeBox(lvl, null);
  assert.deepEqual(lvl.boxes, [a, camion]);
  removeBox(lvl, a);
  assert.deepEqual(lvl.boxes, [camion]);
});
