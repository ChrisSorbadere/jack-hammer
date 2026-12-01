import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ResolutionScaler } from '../js/perf.js';

test('baisse la résolution si les images/s sont trop basses', () => {
  const s = new ResolutionScaler({ min: 0.5, max: 1 });
  s.update(30);
  assert.ok(s.ratio < 1);
  for (let i = 0; i < 20; i++) s.update(20);
  assert.equal(s.ratio, 0.5);
});

test('remonte prudemment (après 3 mesures bonnes) sans dépasser le max', () => {
  const s = new ResolutionScaler({ min: 0.5, max: 1 });
  s.update(30); const low = s.ratio;
  s.update(60); s.update(60);
  assert.equal(s.ratio, low);
  s.update(60);
  assert.ok(s.ratio > low);
  for (let i = 0; i < 30; i++) s.update(60);
  assert.equal(s.ratio, 1);
});

test('ne bouge pas dans la zone correcte', () => {
  const s = new ResolutionScaler({ min: 0.5, max: 1 });
  for (let i = 0; i < 10; i++) s.update(53);
  assert.equal(s.ratio, 1);
});

test('setRange recadre le ratio', () => {
  const s = new ResolutionScaler({ min: 0.5, max: 1 });
  s.setRange(0.4, 0.6);
  assert.equal(s.ratio, 0.6);
});

test('résolution : automatique selon la qualité, ou fixée par le joueur', async () => {
  const { resolutionRange } = await import('../js/perf.js');
  assert.deepEqual(resolutionRange({ min: 0.4, max: 0.6 }, 0, 1), [0.4, 0.6], 'auto');
  assert.deepEqual(resolutionRange({ min: 0.4, max: 0.6 }, 0.75, 1), [0.75, 0.75], 'fixée');
  assert.deepEqual(resolutionRange({ min: 0.7, max: 2 }, 0, 1), [0.7, 1], 'plafonnée par l\'écran');
  assert.deepEqual(resolutionRange({ min: 0.7, max: 2 }, 1, 2), [2, 2], '100 % = pleine définition de l\'écran');
});

test('lissage des contours : automatique (seulement en Haute), forcé ou coupé', async () => {
  const { wantAntialias } = await import('../js/perf.js');
  assert.equal(wantAntialias('auto', 0), false);
  assert.equal(wantAntialias('auto', 1), false);
  assert.equal(wantAntialias('auto', 2), true);
  assert.equal(wantAntialias('on', 0), true);
  assert.equal(wantAntialias('off', 2), false);
  assert.equal(wantAntialias(null, 2), true, 'valeur absente = automatique');
});
