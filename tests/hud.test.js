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

import { weaponGauges, threat } from '../js/hud.js';
test('T62 — jauges d\'armes : réserve sur maximum, armes à munitions infinies pleines, améliorations repérées', () => {
  const w = { ammo: { shotgun: 25, rocket: 0, machinegun: 250 }, upgrades: new Set(['shotgunDouble', 'grenadeBelt']), specOf: id => ({ maxAmmo: { shotgun: 50, rocket: 20, machinegun: 250 }[id] ?? 0 }) };
  const g = weaponGauges(w);
  assert.equal(g.shotgun.fill, 0.5); assert.equal(g.rocket.fill, 0); assert.equal(g.machinegun.fill, 1);
  assert.equal(g.pistol.fill, 1, 'pistolet : infini');
  assert.equal(g.shotgun.upgraded, true); assert.equal(g.rocket.upgraded, false);
});
test('T62 — menace : robots en chasse et proches ; chef = danger', () => {
  const p = { x: 0, z: 0 };
  assert.deepEqual(threat([], p), { n: 0, boss: false, level: 0 });
  const r = (x, state, more) => ({ x, z: 0, state, dead: false, type: {}, ...more });
  assert.equal(threat([r(5, 'chase'), r(6, 'idle')], p).level, 1);
  assert.equal(threat([r(5, 'chase'), r(6, 'chase'), r(7, 'attack')], p).level, 2);
  assert.equal(threat([r(5, 'chase', { type: { boss: 'Chef' } })], p).level, 2);
  assert.equal(threat([r(80, 'chase'), r(5, 'chase', { dead: true }), r(5, 'chase', { hidden: true })], p).n, 0);
});
