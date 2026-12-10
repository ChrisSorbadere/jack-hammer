// T37 — ustensiles et inventaire
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Inventory, ITEMS, TOXIC } from '../js/items.js';
import { applyPickup } from '../js/pickups.js';
import { newStats } from '../js/stats.js';
import { Weapons } from '../js/weapons.js';
import { parseLevel } from '../js/level.js';
import { defaultBindings } from '../js/bindings.js';

test('inventaire : ramasser, choisir, faire défiler', () => {
  const inv = new Inventory();
  assert.deepEqual(inv.list(), []);
  assert.equal(inv.give('holo'), 1);
  assert.equal(inv.selected, 'holo');
  inv.give('nightvision'); inv.give('stim');
  assert.deepEqual(inv.list(), ['nightvision', 'holo', 'stim']);
  assert.equal(inv.cycle(1), 'stim');
  assert.equal(inv.cycle(1), 'nightvision');
  assert.equal(inv.cycle(-1), 'stim');
  inv.give('holo'); inv.give('holo'); assert.equal(inv.give('holo'), 0, 'au plus 3');
});

test('vision nocturne : s\'allume, s\'use, s\'éteint d\'elle-même à vide', () => {
  const inv = new Inventory(); inv.give('nightvision');
  assert.ok(inv.use('nightvision').on);
  inv.update(10);
  assert.ok(Math.abs(inv.have.nightvision - (100 - ITEMS.nightvision.drain * 10)) < 1e-6);
  const r = inv.update(100);
  assert.ok(!inv.on.nightvision && r.ended.includes('nightvision'));
  assert.deepEqual(inv.list(), []);
});

test('sol toxique : dégâts sans bottes ; les bottes protègent et s\'usent seulement là', () => {
  const inv = new Inventory();
  assert.ok(Math.abs(inv.update(1, { toxic: true }).damage - TOXIC.dps) < 1e-9);
  inv.give('boots');
  const r = inv.update(1, { toxic: true });
  assert.equal(r.damage, 0); assert.ok(r.bootsUsed);
  const left = inv.have.boots;
  inv.update(5, { toxic: false });
  assert.equal(inv.have.boots, left, 'pas d\'usure hors du sol toxique');
  assert.equal(inv.use('boots').why, 'auto');
});

test('leurre et stimulant : un par un, durée limitée', () => {
  const inv = new Inventory(); inv.give('stim'); inv.give('stim');
  assert.ok(inv.use('stim').ok); assert.ok(inv.stim);
  assert.equal(inv.use('stim').why, 'busy', 'un seul à la fois');
  const r = inv.update(ITEMS.stim.time + 0.1);
  assert.ok(!inv.stim && r.ended.includes('stim'));
  assert.equal(inv.have.stim, 1);
  assert.equal(inv.use('holo').why, 'none');
});

test('ramassage, sauvegarde, sol toxique dans la légende, touches', () => {
  const p = { items: new Inventory() }, s = newStats(), w = new Weapons();
  assert.ok(applyPickup('boots', s, w, p).taken);
  assert.ok(!applyPickup('boots', s, w, p).taken, 'déjà pleines');
  const inv2 = new Inventory(); inv2.load(JSON.parse(JSON.stringify(p.items.save())));
  assert.equal(inv2.have.boots, 100);
  const lvl = parseLevel({ cell: 2, rows: ['###', '#t#', '###'], legend: { t: { floor: 0, hazard: 'toxic' } } });
  assert.equal(lvl.cells[4].hazard, 'toxic');
  const b = defaultBindings();
  for (const a of ['nightvision', 'holo', 'stim', 'invPrev', 'invNext', 'invUse']) assert.ok(b[a][0], a);
  const all = Object.values(b).flat().filter(Boolean);
  assert.equal(new Set(all).size, all.length, 'pas de touche en double');
});
