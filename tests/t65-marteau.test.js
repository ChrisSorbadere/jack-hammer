import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coup, COUPS } from '../js/marteau.js';

test('T65 — un coup de marteau-piqueur : le burin saute à l\'impact puis revient, le corps recule puis retombe', () => {
  assert.equal(coup(0).choc, 1);
  assert.ok(coup(0.99).choc < 0.01, 'burin revenu avant le coup suivant');
  assert.ok(coup(0).recul < 0.01 && coup(0.62).recul > 0.99 && coup(1).recul < 0.01, 'recul continu d\'un coup à l\'autre');
  assert.ok(COUPS >= 10 && COUPS <= 25);
});

test('T65 — les fichiers du marteau-piqueur sont dans le cache hors ligne', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of ['./js/marteau.js', './lib/addons/geometries/RoundedBoxGeometry.js', './lib/addons/environments/RoomEnvironment.js']) assert.ok(sw.includes(`'${f}'`), f);
});
