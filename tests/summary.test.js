import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, summary } from '../js/summary.js';
import { nextLevel, CAMPAIGN, levelById } from '../js/levels/index.js';
import { parseLevel } from '../js/level.js';
import { World } from '../js/world.js';

test('temps au format m:ss', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(75.4), '1:15');
  assert.equal(formatTime(3725), '62:05');
});

test('bilan de niveau', () => {
  assert.deepEqual(summary({ time: 125, kills: 7, total: 9, secretsFound: 1, secretsTotal: 3 }),
    [['Temps', '2:05'], ['Robots détruits', '7 / 9'], ['Secrets trouvés', '1 / 3']]);
});

test('campagne : niveau suivant, puis fin', () => {
  assert.ok(CAMPAIGN.length >= 1);
  for (const id of CAMPAIGN) assert.ok(levelById(id), id);
  assert.equal(nextLevel(CAMPAIGN[CAMPAIGN.length - 1]), null);
  if (CAMPAIGN.length > 1) assert.equal(nextLevel(CAMPAIGN[0]).id, CAMPAIGN[1]);
});

test('sortie : entrer dans une case de sortie termine le niveau (une fois)', () => {
  const l = parseLevel({ cell: 2, rows: ['#####', '#..E#', '#####'], legend: { E: { floor: 0, exit: true } } });
  const w = new World(l), p = { x: 3, z: 3, y: 0, keys: new Set() };
  assert.equal(w.update(0.1, p).filter(e => e.type === 'exit').length, 0);
  p.x = 7;
  assert.equal(w.update(0.1, p).filter(e => e.type === 'exit').length, 1);
  assert.equal(w.update(0.1, p).filter(e => e.type === 'exit').length, 0);
});
