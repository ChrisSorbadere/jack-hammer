import { test } from 'node:test';
import assert from 'node:assert/strict';
import { halfDecor } from '../js/textures.js';

test('T74 : demi-taille seulement pour ce qui est haut, ou bien plus fin que nécessaire', () => {
  const h = halfDecor([
    { tex: 'fenetre-haute', y: 6, w: 1.5, h: 1.8 }, { tex: 'affiche', y: 1.5, w: 0.9, h: 1.3 }, { tex: 'interrupteur', y: 1.2, w: 0.2, h: 0.3 },
    { tex: 'mixte', y: 7, w: 1, h: 1 }, { tex: 'mixte', y: 1.5, w: 1, h: 1 }],
  [{ tex: 'dalle', w: 1.2, h: 1.2, on: 'ceil' }, { tex: 'tapis', w: 2, h: 2, on: 'floor' }]);
  assert.deepEqual([...h].sort(), ['dalle', 'fenetre-haute', 'interrupteur']);
});
