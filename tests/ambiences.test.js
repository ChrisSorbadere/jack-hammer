import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { AMBIENCES } from '../js/sfx.js';
import { LEVELS } from '../js/levels/index.js';

test('chaque ambiance a son fichier ; les zones n\'utilisent que des ambiances connues', () => {
  for (const k of Object.keys(AMBIENCES)) assert.ok(existsSync(new URL(`../assets/sfx/amb_${k}.mp3`, import.meta.url)), k);
  for (const lvl of LEVELS) for (const [z, t] of Object.entries(lvl.zones ?? {})) if (t.ambience) assert.ok(t.ambience in AMBIENCES, lvl.id + ' / ' + z);
});
