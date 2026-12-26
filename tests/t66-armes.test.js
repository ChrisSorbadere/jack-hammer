import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NOMS_ARMES } from '../js/armes.js';
import { WEAPONS } from '../js/weapons.js';

const lire = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('T66 — les six armes des planches existent, dans l\'arsenal du jeu', () => {
  assert.deepEqual([...NOMS_ARMES].sort(), ['cryo', 'machinegun', 'pistol', 'rocket', 'shotgun', 'shrinker']);
  for (const n of NOMS_ARMES) assert.ok(WEAPONS[n], n);
});

test('T66 — modules dans le cache hors ligne ; plus aucun ancien modèle d\'arme chargé', () => {
  for (const f of ['./js/atelier.js', './js/armes.js']) assert.ok(lire('sw.js').includes(`'${f}'`), f);
  for (const f of ['js/main.js', 'js/pickupmesh.js']) assert.ok(!/assets\/(guns|blaster)\//.test(lire(f)), f);
});
