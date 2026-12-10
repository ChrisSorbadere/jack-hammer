import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newStats } from '../js/stats.js';
import { Weapons, WEAPONS } from '../js/weapons.js';
import { applyPickup, PICKUPS } from '../js/pickups.js';
import { explosionDamage } from '../js/combat.js';

test('armes : on démarre avec le fusil et le pistolet ; ramasser une arme l\'ajoute avec des munitions', () => {
  const w = new Weapons();
  assert.deepEqual([...w.owned], ['shotgun', 'pistol']);
  assert.equal(w.select('machinegun'), false);
  const s = newStats();
  const r = applyPickup('machinegun', s, w);
  assert.ok(r.taken);
  assert.ok(w.owned.has('machinegun'));
  assert.equal(w.ammo.machinegun, PICKUPS.machinegun.ammo);
  assert.equal(w.current, 'machinegun', 'nouvelle arme prise en main');
});

test('changer d\'arme : numéro, suivante / précédente, armes vides sautées', () => {
  const w = new Weapons();
  w.give('machinegun', 50); w.give('rocket', 0);
  assert.ok(w.select('shotgun'));
  assert.equal(w.cycle(1), 'machinegun');
  assert.equal(w.cycle(1), 'pistol', 'le lance-roquettes vide est sauté');
  assert.equal(w.cycle(1), 'shotgun');
  assert.equal(w.cycle(-1), 'pistol');
  assert.equal(w.cycle(-1), 'machinegun');
  assert.equal(w.select('rocket'), true, 'on peut choisir une arme vide au numéro');
});

test('cadences propres à chaque arme', () => {
  const w = new Weapons(); w.give('machinegun', 100);
  w.select('machinegun'); w.update(1);
  assert.ok(w.tryFire()); assert.ok(!w.tryFire());
  w.update(WEAPONS.machinegun.cooldown + 0.001);
  assert.ok(w.tryFire());
  assert.equal(w.ammo.machinegun, 98);
});

test('soins : refusés si santé pleine, plafonnés', () => {
  const s = newStats(), w = new Weapons();
  assert.equal(applyPickup('medkit', s, w).taken, false);
  s.health = 80;
  assert.ok(applyPickup('medkit', s, w).taken);
  assert.equal(s.health, 100);
  s.health = 50;
  applyPickup('health', s, w);
  assert.equal(s.health, 50 + PICKUPS.health.amount);
});

test('armure et munitions : plafonds', () => {
  const s = newStats(), w = new Weapons();
  applyPickup('armor', s, w); applyPickup('armor', s, w); applyPickup('armor', s, w);
  assert.equal(s.armor, 100);
  assert.equal(applyPickup('armor', s, w).taken, false);
  w.ammo.shotgun = WEAPONS.shotgun.maxAmmo;
  assert.equal(applyPickup('shells', s, w).taken, false);
  w.ammo.shotgun = 10;
  applyPickup('shells', s, w);
  assert.equal(w.ammo.shotgun, 10 + PICKUPS.shells.amount);
  // munitions d'une arme pas encore trouvée : gardées pour plus tard
  assert.ok(applyPickup('rockets', s, w).taken);
  assert.equal(w.ammo.rocket, PICKUPS.rockets.amount);
});

test('explosion : dégâts décroissants avec la distance, nuls hors rayon', () => {
  assert.equal(explosionDamage(0, 4, 100), 100);
  assert.equal(explosionDamage(2, 4, 100), 50);
  assert.equal(explosionDamage(4.5, 4, 100), 0);
});
