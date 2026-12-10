import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faceState, weaponSlots, tally, faceSVG, FACE_STATES } from '../js/hud.js';

test('visage : 5 états selon la santé, le dernier quand Jack est à terre', () => {
  assert.equal(FACE_STATES, 5);
  assert.equal(faceState(100), 1);
  assert.equal(faceState(75), 1);
  assert.equal(faceState(74), 2);
  assert.equal(faceState(50), 2);
  assert.equal(faceState(49), 3);
  assert.equal(faceState(25), 3);
  assert.equal(faceState(24), 4);
  assert.equal(faceState(1), 4);
  assert.equal(faceState(0), 5);
  assert.equal(faceState(-10), 5);
});

test('visage provisoire dessiné : de plus en plus abîmé', () => {
  const blood = s => (faceSVG(s).match(/class="blood"/g) || []).length;
  assert.match(faceSVG(1), /^<svg/);
  assert.equal(blood(1), 0);
  assert.ok(blood(3) > blood(2) && blood(4) > blood(3));
  assert.match(faceSVG(3), /class="crack"/, 'lunettes fêlées');
  assert.match(faceSVG(5), /class="closed"/, 'yeux fermés');
});

test('cases d\'armes : les 9 armes dans l\'ordre, munitions, arme en main', () => {
  const w = { owned: new Set(['shotgun', 'rocket']), ammo: { shotgun: 24, machinegun: 0, rocket: 5 }, current: 'rocket' };
  assert.deepEqual(weaponSlots(w), [
    { id: 'shotgun', slot: 1, ammo: 24, owned: true, current: false },
    { id: 'machinegun', slot: 2, ammo: 0, owned: false, current: false },
    { id: 'rocket', slot: 3, ammo: 5, owned: true, current: true },
    { id: 'pistol', slot: 4, ammo: '∞', owned: false, current: false },
    { id: 'charge', slot: 5, ammo: 0, owned: false, current: false },
    { id: 'mine', slot: 6, ammo: 0, owned: false, current: false },
    { id: 'shrinker', slot: 7, ammo: 0, owned: false, current: false },
    { id: 'cryo', slot: 8, ammo: 0, owned: false, current: false },
    { id: 'drill', slot: 9, ammo: '∞', owned: false, current: false },
  ]);
});

test('compteurs du niveau : robots détruits, secrets trouvés', () => {
  const g = { kills: 3, total: 50, world: { secrets: [{ found: true }, { found: false }, { found: false }] } };
  assert.deepEqual(tally(g), { kills: 3, total: 50, secrets: 1, secretsTotal: 3 });
  assert.deepEqual(tally(null), { kills: 0, total: 0, secrets: 0, secretsTotal: 0 });
});
