// T39 — carte automatique
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../js/level.js';
import { Automap, mapCell } from '../js/automap.js';

// deux pièces séparées par un mur, reliées par une porte rouge ; un faux mur cache un placard
const L = () => parseLevel({ cell: 2, rows: ['#########', '#...#...#', '#...R...#', '#...#...#', '##F######', '##.######', '#########'],
  legend: { R: { door: { key: 'red', id: 'r' }, ceil: 0.1 }, F: { solid: false, fake: true } } });

test('la carte se dessine autour de Jack ; murs, faux murs et portes fermées arrêtent la vue', () => {
  const lvl = L(), m = new Automap(lvl);
  m.reveal({ x: 4, z: 5 });
  assert.ok(m.has(1, 1) && m.has(3, 3), 'la pièce');
  assert.ok(m.has(4, 1), 'le mur du fond');
  assert.ok(m.has(4, 2), 'la porte');
  assert.ok(!m.has(6, 2), 'derrière la porte fermée');
  assert.ok(!m.has(2, 5), 'derrière le faux mur');
  assert.deepEqual(mapCell(lvl, m, 4, 2), { kind: 'door', key: 'red', dim: false });
  assert.equal(mapCell(lvl, m, 2, 4).kind, 'wall', 'le faux mur reste un mur sur la carte');
  assert.equal(mapCell(lvl, m, 6, 2), null);
});

test('plan du secteur : tout le niveau, en pâle ; sauvegarde', () => {
  const lvl = L(), m = new Automap(lvl);
  m.reveal({ x: 4, z: 5 });
  const before = m.count;
  m.revealAll();
  assert.equal(m.ratio, 1);
  assert.ok(mapCell(lvl, m, 6, 2).dim && !mapCell(lvl, m, 2, 2).dim);
  assert.ok(m.count > before);
  const n = new Automap(lvl); n.load(m.save());
  assert.equal(n.count, m.count);
  assert.equal(mapCell(lvl, n, 6, 2).dim, true);
  n.load('abîmé');
  assert.equal(n.count, m.count, 'donnée invalide ignorée');
});

import { applyPickup } from '../js/pickups.js';
import { defaultBindings } from '../js/bindings.js';
test('plan du secteur à ramasser ; touche Tab ou M', () => {
  assert.ok(applyPickup('map', {}, {}, {}).map);
  assert.deepEqual(defaultBindings().map, ['Tab', 'KeyM']);
});
