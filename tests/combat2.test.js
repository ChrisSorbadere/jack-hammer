// T30 (sensation de tir) et T31 (pistolet, coup de crosse, grenades) : logique pure
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../js/level.js';
import { isHeadshot, steadySurface, HEADSHOT } from '../js/combat.js';
import { Weapons, WEAPONS, MELEE, MAX_GRENADES, PUNCH, SHAKE, ORDER } from '../js/weapons.js';
import { Grenades, GRENADE } from '../js/grenades.js';
import { applyPickup } from '../js/pickups.js';
import { newStats } from '../js/stats.js';
import { weaponSlots } from '../js/hud.js';
import { defaultBindings } from '../js/bindings.js';
import { ROBOT_LOOT, STASH_LOOT } from '../js/loot.js';

test('T30 — tir dans la tête : seulement dans la partie haute d\'un robot qui en a une', () => {
  const e = { x: 0, z: 0, y: 1, height: 2, head: 0.7 };
  assert.ok(isHeadshot(e, { y: 2.5 }));
  assert.ok(!isHeadshot(e, { y: 2.2 }));
  assert.ok(!isHeadshot({ ...e, head: null }, { y: 2.9 }), 'mini-araignée, drone : pas de tête');
  assert.equal(HEADSHOT, 2);
});

test('T30 — recul et tremblement définis pour chaque arme', () => {
  for (const id of ORDER) { assert.ok(PUNCH[id] > 0, id); assert.ok(SHAKE[id] > 0, id); }
  assert.ok(PUNCH.rocket > PUNCH.shotgun && PUNCH.shotgun > PUNCH.machinegun);
});

test('T30 — impacts persistants seulement sur ce qui ne bouge pas', () => {
  const lvl = parseLevel({ cell: 2, rows: ['######', '#.DLC#', '#....#', '######'],
    legend: { D: { door: { id: 'd' } }, L: { lift: { id: 'l', low: 0, high: 2 } }, C: { breakable: { floor: 0 } } } });
  assert.ok(steadySurface(lvl, { x: 3, y: 1, z: 5 }, { x: 0, y: 1, z: 0 }), 'sol ordinaire');
  assert.ok(steadySurface(lvl, { x: 2.05, y: 1, z: 5 }, { x: 1, y: 0, z: 0 }), 'mur plein');
  assert.ok(!steadySurface(lvl, { x: 5, y: 0, z: 3 }, { x: 0, y: 1, z: 0 }), 'porte');
  assert.ok(!steadySurface(lvl, { x: 7, y: 0, z: 3 }, { x: 0, y: 1, z: 0 }), 'ascenseur');
  assert.ok(!steadySurface(lvl, { x: 8.95, y: 1, z: 3.5 }, { x: -1, y: 0, z: 0 }), 'mur fissuré (point sur le bord)');
});

test('T31 — pistolet : toujours en poche, munitions infinies, case 4', () => {
  const w = new Weapons();
  assert.ok(w.owned.has('pistol'));
  assert.equal(w.current, 'shotgun', 'on commence toujours au fusil à pompe');
  assert.ok(w.select('pistol'));
  w.update(1);
  for (let k = 0; k < 50; k++) { assert.ok(w.tryFire(), 'tir ' + k); w.update(WEAPONS.pistol.cooldown); }
  assert.ok(!w.empty);
  assert.equal(w.addAmmo('pistol', 10), 0);
  const slots = weaponSlots(w);
  assert.deepEqual(slots.map(s => s.slot), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(slots.find(s => s.id === 'pistol').ammo, '∞');
  assert.ok(JSON.stringify(w.ammo).length > 0 && !JSON.stringify(w.ammo).includes('null'), 'sauvegardable en JSON');
});

test('T31 — arme vide : la meilleure arme chargée prend le relais, le pistolet en dernier', () => {
  const w = new Weapons();
  w.ammo.shotgun = 0;
  assert.equal(w.fallback(), 'pistol');
  w.give('machinegun', 30); w.give('rocket', 3); w.select('rocket'); w.ammo.rocket = 0;
  assert.equal(w.fallback(), 'machinegun', 'jamais les roquettes d\'office');
  w.ammo.machinegun = 0; w.select('machinegun'); w.ammo.shotgun = 4;
  assert.equal(w.fallback(), 'shotgun');
});

test('T31 — coup de crosse : pas de tir pendant le coup, délai entre deux coups', () => {
  const w = new Weapons();
  assert.ok(w.tryMelee());
  assert.ok(!w.tryFire(), 'pas de tir pendant le coup');
  assert.ok(!w.tryMelee());
  w.update(MELEE.cooldown);
  assert.ok(w.tryMelee());
  assert.ok(MELEE.damage > 30, 'plus fort que le coup de pied');
});

test('T31 — grenades : stock limité, délai entre deux lancers, ramassage', () => {
  const w = new Weapons(), s = newStats();
  assert.equal(w.grenades, 2);
  assert.ok(w.tryThrow(GRENADE.cooldown));
  assert.ok(!w.tryThrow(GRENADE.cooldown), 'délai');
  w.update(GRENADE.cooldown);
  assert.ok(w.tryThrow(GRENADE.cooldown));
  w.update(GRENADE.cooldown);
  assert.ok(!w.tryThrow(GRENADE.cooldown), 'plus de grenade');
  assert.ok(applyPickup('grenades', s, w).taken);
  assert.equal(w.grenades, 2);
  w.grenades = MAX_GRENADES;
  assert.ok(!applyPickup('grenades', s, w).taken, 'stock plein : reste au sol');
});

test('T31 — touches : crosse, grenade et pistolet, sans conflit', () => {
  const b = defaultBindings();
  assert.deepEqual(b.melee, ['KeyV', null]);
  assert.equal(b.grenade[0], 'KeyG');
  assert.equal(b.weapon4[0], 'Digit4');
  const all = Object.values(b).flat().filter(Boolean);
  assert.equal(new Set(all).size, all.length);
});

test('T31 — butin : des grenades chez les soldats, les brutes et dans les cachettes', () => {
  for (const spec of [ROBOT_LOOT.shooter, ROBOT_LOOT.brute, STASH_LOOT]) assert.ok(spec.table.some(([t]) => t === 'grenades'));
});

// Grenade dans une pièce de 5 × 3 cases (10 × 6 m), plafond à 3,2 m
const room = () => parseLevel({ cell: 2, rows: ['#######', '#.....#', '#.....#', '#.....#', '#######'] });
const run = (gs, lvl, t, enemies = []) => { const all = { blasts: [], bounces: 0 }; for (let k = 0; k < t * 60; k++) { const r = gs.update(1 / 60, lvl, enemies); all.blasts.push(...r.blasts); all.bounces += r.bounces; } return all; };

test('T31 — grenade : arc, rebond sur le mur, reste dans la pièce, explose à la fin de la mèche', () => {
  const lvl = room(), gs = new Grenades();
  const g = gs.throw({ x: 4, y: 1.5, z: 5 }, { x: 1, y: 0, z: 0 });
  const r = run(gs, lvl, GRENADE.fuse - 0.05);
  assert.equal(r.blasts.length, 0, 'pas encore');
  assert.ok(r.bounces >= 1, 'a rebondi');
  assert.ok(g.x > 2 && g.x < 12 && g.z > 2 && g.z < 8, `dans la pièce (${g.x.toFixed(2)}, ${g.z.toFixed(2)})`);
  assert.ok(Math.abs(g.y - GRENADE.r) < 0.02, `posée au sol (${g.y})`);
  const r2 = run(gs, lvl, 0.1);
  assert.equal(r2.blasts.length, 1);
  assert.equal(gs.list.length, 0);
});

test('T31 — grenade : explose au contact d\'un robot', () => {
  const lvl = room(), gs = new Grenades();
  const e = { x: 8, z: 5, y: 0, radius: 0.5, height: 1.8, dead: false };
  gs.throw({ x: 4, y: 1.2, z: 5 }, { x: 1, y: -0.1, z: 0 });
  const r = run(gs, lvl, 0.6, [e]);
  assert.equal(r.blasts.length, 1);
  assert.ok(Math.abs(r.blasts[0].x - 8) < 0.7);
});

test('T31 — grenade : ne traverse pas une marche haute ni un objet du décor', () => {
  const lvl = parseLevel({ cell: 2, rows: ['#######', '#..7..#', '#..7..#', '#..7..#', '#######'] });   // muret de 2,8 m
  const gs = new Grenades();
  const g = gs.throw({ x: 3, y: 1.0, z: 5 }, { x: 1, y: -0.2, z: 0 });
  run(gs, lvl, GRENADE.fuse - 0.1);
  assert.ok(g.x < 6, `arrêtée par le muret (${g.x.toFixed(2)})`);
  const lvl2 = room();
  lvl2.boxes.push({ minX: 7, maxX: 8, minZ: 2, maxZ: 8, minY: 0, maxY: 3, blocksRay: true });
  const gs2 = new Grenades(), g2 = gs2.throw({ x: 3, y: 1.0, z: 5 }, { x: 1, y: -0.2, z: 0 });
  run(gs2, lvl2, GRENADE.fuse - 0.1);
  assert.ok(g2.x < 7, `arrêtée par l'objet (${g2.x.toFixed(2)})`);
});
