// T48 — améliorations d'armes débloquées en fin de niveau selon le rang
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UPGRADES, award, specWith, altOf, extraGrenades, steer, ALT, RANK_POINTS } from '../js/upgrades.js';
import { WEAPONS } from '../js/weapons.js';

test('le rang donne 3, 2, 1, 1 ou 0 améliorations, dans l\'ordre, sans doublon', () => {
  const owned = new Set();
  assert.deepEqual(award(owned, 'S').map(u => u.id), UPGRADES.slice(0, 3).map(u => u.id));
  assert.equal(award(owned, 'D').length, 0);
  assert.equal(award(owned, 'B').length, 1);
  assert.equal(owned.size, 4);
  for (let k = 0; k < 10; k++) award(owned, 'S');
  assert.equal(owned.size, UPGRADES.length, 'tout débloqué, puis plus rien');
  assert.equal(award(owned, 'S').length, 0);
  assert.deepEqual(Object.keys(RANK_POINTS).sort(), ['A', 'B', 'C', 'D', 'S']);
});

test('réglages améliorés, tirs secondaires, grenades', () => {
  const none = new Set(), all = new Set(UPGRADES.map(u => u.id));
  assert.equal(specWith(WEAPONS.shotgun, 'shotgun', none).maxAmmo, 50);
  assert.equal(specWith(WEAPONS.shotgun, 'shotgun', all).maxAmmo, 75);
  assert.ok(specWith(WEAPONS.pistol, 'pistol', all).cooldown < WEAPONS.pistol.cooldown);
  assert.equal(specWith(WEAPONS.pistol, 'pistol', all).name, 'Pistolet', 'le reste ne bouge pas');
  assert.equal(altOf('shotgun', none), null);
  assert.equal(altOf('shotgun', all), 'double'); assert.equal(altOf('machinegun', all), 'pierce'); assert.equal(altOf('rocket', all), 'guided');
  assert.equal(altOf('pistol', all), null);
  for (const a of Object.values(ALT)) assert.ok(WEAPONS[a.weapon]);
  for (const u of UPGRADES) assert.ok(u.weapon === null || WEAPONS[u.weapon], u.id);
  assert.equal(extraGrenades(all), 2); assert.equal(extraGrenades(none), 0);
});

test('roquette téléguidée : tourne vers la cible sans changer de vitesse, à vitesse angulaire bornée', () => {
  let v = { x: 15, y: 0, z: 0 };
  const from = { x: 0, y: 1, z: 0 }, to = { x: 0, y: 1, z: 10 };
  v = steer(v, from, to, ALT.guided.turn, 1 / 60);
  assert.ok(Math.abs(Math.hypot(v.x, v.y, v.z) - 15) < 1e-9);
  assert.ok(v.z > 0 && Math.atan2(v.z, v.x) <= ALT.guided.turn / 60 + 1e-9);
  for (let k = 0; k < 120; k++) v = steer(v, from, to, ALT.guided.turn, 1 / 60);
  assert.ok(v.z > 14.9, 'aligné sur la cible');
});

test('arme : tir secondaire seulement amélioré, coût et cadence ; réserve et grenades agrandies', async () => {
  const { Weapons } = await import('../js/weapons.js');
  const w = new Weapons();
  assert.equal(w.tryAlt(), null, 'pas encore débloqué');
  w.upgrades.add('shotgunDouble');
  const n = w.ammo.shotgun;
  assert.equal(w.tryAlt(), 'double');
  assert.equal(w.ammo.shotgun, n - 2);
  assert.equal(w.tryAlt(), null, 'cadence');
  w.cool = 0; w.ammo.shotgun = 1;
  assert.equal(w.tryAlt(), null, 'une seule cartouche : pas de double canon');
  w.addAmmo('shotgun', 100); assert.equal(w.ammo.shotgun, 50);
  w.upgrades.add('shotgunMag'); w.addAmmo('shotgun', 100); assert.equal(w.ammo.shotgun, 75);
  w.addGrenades(20); assert.equal(w.grenades, 8);
  w.upgrades.add('grenadeBelt'); w.addGrenades(20); assert.equal(w.grenades, 10);
  assert.equal(w.spec.cooldown, 0.75);
});
