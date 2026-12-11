// T41 — moments forts : tourelle, eau et plongée, rame de métro, niveau secret
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Turret, TURRET } from '../js/turret.js';
import { waterAt, Breath, WATER } from '../js/water.js';
import { parseLevel } from '../js/level.js';

test('tourelle : visée limitée à son arc, elle chauffe et se bloque, puis refroidit', () => {
  const t = new Turret({ x: 5, z: 5, rot: 0 });
  assert.equal(t.clampYaw(0.5), 0.5);
  assert.ok(Math.abs(t.clampYaw(2.5) - TURRET.arc) < 1e-9);
  assert.ok(Math.abs(t.clampYaw(-2.5) + TURRET.arc) < 1e-9);
  let shots = 0;
  for (let k = 0; k < 600 && !t.overheated; k++) { if (t.tryFire()) shots++; t.update(1 / 60, true); }
  assert.ok(t.overheated && shots > 10, `surchauffe après ${shots} tirs`);
  assert.ok(!t.tryFire(), 'bloquée');
  for (let k = 0; k < 60 * TURRET.lock + 2; k++) t.update(1 / 60);
  assert.ok(!t.overheated && t.tryFire(), 'de nouveau prête');
});

test('eau : surface selon la profondeur ; air qui se vide, noyade, et retour à la surface', () => {
  const lvl = parseLevel({ cell: 2, rows: ['####', '#~.#', '####'], legend: { '~': { floor: -2, water: 2.4 } } });
  assert.ok(Math.abs(waterAt(lvl, 3, 3) - 0.4) < 1e-9);
  assert.equal(waterAt(lvl, 5, 3), null);
  const b = new Breath();
  let dmg = 0;
  for (let k = 0; k < (WATER.air + 2) * 10; k++) dmg += b.update(0.1, true).damage;
  assert.ok(Math.abs(dmg - WATER.drown * 2) < 0.2, `noyade : ${dmg}`);
  assert.ok(b.update(0.1, false).gasp, 'reprend son souffle');
  assert.equal(b.ratio, 1);
});

import { Player } from '../js/player.js';
const inp = held => ({ action: a => held.includes(a), consumeMouse: () => [0, 0] });
const run = (p, lvl, s, held) => { for (let t = 0; t < s; t += 1 / 60) p.update(1 / 60, inp(held), lvl); };
test('nage : on flotte à la surface, on plonge, on remonte et on sort de l\'eau en sautant', () => {
  const lvl = parseLevel({ cell: 2, rows: ['######', '#~~~.#', '#~~~.#', '######'], legend: { '~': { floor: -2.4, water: 2.4, ceil: 4 }, '.': { floor: 0, ceil: 4 } } });
  const p = new Player({ x: 3, z: 3 });
  run(p, lvl, 2, []);
  assert.ok(p.swimming && !p.underwater, `flotte (y ${p.y.toFixed(2)})`);
  run(p, lvl, 1.5, ['descend']);
  assert.ok(p.underwater && p.y < -1.5, `plongé (y ${p.y.toFixed(2)})`);
  run(p, lvl, 2, ['jump']);
  assert.ok(!p.underwater, 'remonté');
  run(p, lvl, 0.2, []);
  run(p, lvl, 1.2, ['jump', 'right']);
  assert.ok(p.x > 8 && p.y >= -0.01 && !p.swimming, `sorti de l'eau (x ${p.x.toFixed(2)}, y ${p.y.toFixed(2)})`);
});

import { followUp, levelById, LEVELS, CAMPAIGN } from '../js/levels/index.js';
import { loadForTest, reachable, has } from './reach.js';
test('niveau secret : la sortie secrète du niveau 1 y mène ; ensuite, la campagne reprend', () => {
  const n1 = levelById('centre-ville'), s1 = levelById('entrepot-secret');
  assert.ok(s1 && s1.secret && !CAMPAIGN.includes(s1.id));
  assert.equal(followUp(n1, { secretExit: 'entrepot-secret' }), s1);
  assert.equal(followUp(s1, { returnAfter: 'centre-ville' }), followUp(n1));
  const lvl1 = parseLevel(n1);
  assert.ok(lvl1.cells.some(c => c.secretExit === 'entrepot-secret'), 'sortie secrète au niveau 1');
  for (let j = 0; j < lvl1.height; j++) for (let i = 0; i < lvl1.width; i++) {
    if (!lvl1.cells[j * lvl1.width + i].secretExit) continue;
    assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => lvl1.cells[(j + b) * lvl1.width + i + a].secret), 'au fond d\'une zone secrète');
  }
});

test('niveau secret : tout est accessible (bassin, grotte, mezzanine, sortie)', () => {
  const t = loadForTest(levelById('entrepot-secret'));
  const [si, sj] = levelById('entrepot-secret').start;
  const r = reachable(t, { x: si * 2 + 1, z: sj * 2 + 1 }, { open: new Set(['entree-entrepot', 'sortie-entrepot']), swim: true });
  for (const [i, j, what] of [[10, 2, 'bassin'], [24, 3, 'mezzanine (échelle)'], [21, 20, 'sortie'], [2, 15, 'réserve secrète'], [11, 12, 'grotte (sous l\'eau)']])
    assert.ok(has(r, t.lvl, i * 2 + 1, j * 2 + 1), what);
});
