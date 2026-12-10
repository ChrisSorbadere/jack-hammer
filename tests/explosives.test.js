// T34 — charges télécommandées et mines laser : logique pure
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../js/level.js';
import { Grenades, CHARGE } from '../js/grenades.js';
import { Mines, MINE } from '../js/mines.js';
import { Weapons } from '../js/weapons.js';
import { applyPickup } from '../js/pickups.js';
import { rollLoot, STASH_LOOT } from '../js/loot.js';
import { newStats } from '../js/stats.js';
import { defaultBindings } from '../js/bindings.js';

const room = () => parseLevel({ cell: 2, rows: ['#######', '#.....#', '#.....#', '#.....#', '#######'] });
const run = (o, lvl, t, ...a) => { const out = []; for (let k = 0; k < t * 60; k++) { const r = o.update(1 / 60, lvl, ...a); out.push(...(r.blasts ?? r)); } return out; };

test('charges : roulent puis restent au sol, ne sautent ni seules ni au contact ; le détonateur les fait toutes sauter', () => {
  const lvl = room(), c = new Grenades({ contact: false });
  const e = { x: 6, z: 5, y: 0, radius: 0.5, height: 1.8, dead: false };
  c.throw({ x: 3, y: 1.4, z: 5 }, { x: 1, y: 0, z: 0 }, null, CHARGE);
  c.throw({ x: 3, y: 1.4, z: 4 }, { x: 1, y: 0, z: 0 }, null, CHARGE);
  assert.equal(run(c, lvl, 10, [e]).length, 0);
  assert.equal(c.list.length, 2);
  assert.ok(c.list.every(g => Math.abs(g.y - CHARGE.r) < 0.02), 'au sol');
  assert.equal(c.detonate().length, 2);
  assert.equal(c.list.length, 0);
});

test('arme « charges » : lancer, puis détonateur en main ; 5 de nouveau pour en reprendre une', () => {
  const w = new Weapons(), s = newStats();
  assert.ok(applyPickup('charges', s, w).newWeapon);
  assert.equal(w.current, 'charge'); assert.equal(w.ammo.charge, 3);
  w.update(1);
  assert.ok(w.tryFire()); assert.equal(w.ammo.charge, 2); assert.ok(w.detonator);
  w.update(1);
  assert.ok(!w.tryFire(), 'détonateur en main : pas de lancer');
  assert.ok(w.select('charge')); assert.ok(!w.detonator, 'charge reprise en main');
  w.update(1);
  assert.ok(w.tryFire()); assert.ok(w.detonator);
  w.update(1);
  assert.ok(w.tryDetonate()); assert.ok(!w.detonator);
  w.update(1); w.tryFire(); w.update(1); w.tryDetonate();
  assert.equal(w.ammo.charge, 0);
  assert.ok(w.empty);
});

test('mine : rayon jusqu\'au mur d\'en face ; coupée par un robot ou Jack, une fois armée', () => {
  const lvl = room(), ms = new Mines();
  const m = ms.place(lvl, { x: 2.01, y: 0.5, z: 5 }, { x: 1, y: 0, z: 0 });
  assert.ok(Math.abs(m.len - (12 - 2.07)) < 0.1, `rayon ${m.len}`);
  const robot = { x: 7, z: 5.3, y: 0, radius: 0.5, height: 1.5, dead: false };
  assert.equal(ms.update(0.5, [robot]).length, 0, 'pas encore armée');
  assert.equal(ms.update(MINE.arm, [robot]).length, 0);
  assert.equal(ms.update(MINE.delay + 0.01, [robot]).length, 1, 'explose juste après');
  const m2 = ms.place(lvl, { x: 2.01, y: 0.5, z: 5 }, { x: 1, y: 0, z: 0 });
  m2.arm = 0;
  assert.equal(ms.update(1, [{ x: 7, z: 6.5, y: 0, radius: 0.5, height: 1.5 }]).length, 0, 'à côté du rayon');
  assert.equal(ms.update(1, [{ x: 7, z: 5, y: 1, radius: 0.3, height: 1 }]).length, 0, 'au-dessus du rayon');
  assert.ok(!Mines.crosses(m2, { x: 1, z: 5, y: 0, radius: 0.3, height: 2 }), 'derrière la mine');
  ms.trigger({ x: 3, y: 0.5, z: 5 }, 3);
  assert.equal(ms.update(0.5, []).length, 1, 'une explosion proche la fait sauter');
});

test('mines et charges : ramassées comme armes, munitions dans le butin seulement une fois l\'arme trouvée', () => {
  const w = new Weapons(), s = newStats();
  const ctx = () => ({ owned: w.owned, jetpack: false });
  for (let k = 0; k < 200; k++) assert.ok(!['charges', 'mines'].includes(rollLoot(STASH_LOOT, ctx())));
  applyPickup('mines', s, w);
  assert.equal(w.ammo.mine, 2);
  let seen = false;
  for (let k = 0; k < 400 && !seen; k++) seen = rollLoot(STASH_LOOT, ctx()) === 'mines';
  assert.ok(seen);
  const b = defaultBindings();
  assert.equal(b.weapon5[0], 'Digit5'); assert.equal(b.weapon6[0], 'Digit6');
});
