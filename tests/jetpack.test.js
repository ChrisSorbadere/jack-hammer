import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../js/level.js';
import { Player, JET } from '../js/player.js';
import { newStats } from '../js/stats.js';
import { Weapons } from '../js/weapons.js';
import { applyPickup } from '../js/pickups.js';

const lvl = parseLevel({ cell: 2, rows: ['#######', '#.....#', '#..l..#', '#.....#', '#######'],
  legend: { '.': { floor: 0, ceil: Infinity }, l: { floor: 0, ceil: 3.0 } } });
const input = held => ({ action: a => held.includes(a), consumeMouse: () => [0, 0] });
const run = (p, s, held) => { for (let t = 0; t < s; t += 1 / 60) p.update(1 / 60, input(held), lvl); };

test('sans jetpack : on retombe', () => {
  const p = new Player({ x: 3, z: 3 });
  p.y = 3; run(p, 1, []);
  assert.equal(p.y, 0);
});

test('jetpack : monte avec Sauter, plane, descend, consomme du carburant', () => {
  const p = new Player({ x: 3, z: 3 });
  p.jetpack = { owned: true, active: true, fuel: 100 };
  run(p, 1, ['jump']);
  assert.ok(p.y > 2.5, `monte : ${p.y}`);
  const y = p.y; run(p, 1, []);
  assert.ok(Math.abs(p.y - y) < 0.4, `plane : ${p.y}`);
  run(p, 0.5, ['descend']);
  assert.ok(p.y < y - 1, 'descend');
  assert.ok(p.jetpack.fuel < 100 - JET.drain * 2.3, `carburant ${p.jetpack.fuel}`);
});

test('jetpack : plafond infranchissable, altitude maximale en plein air', () => {
  const p = new Player({ x: 7, z: 5 });          // case 'l' (plafond 3 m)
  p.jetpack = { owned: true, active: true, fuel: 100 };
  run(p, 2, ['jump']);
  assert.ok(p.y + 1.8 <= 3.0 + 1e-6, `sous le plafond : ${p.y}`);
  const q = new Player({ x: 3, z: 3 });
  q.jetpack = { owned: true, active: true, fuel: 100 };
  run(q, 8, ['jump']);
  assert.ok(q.y <= JET.maxAltitude + 1e-6, `altitude ${q.y}`);
});

test('panne sèche : le jetpack s\'éteint et on tombe', () => {
  const p = new Player({ x: 3, z: 3 });
  p.jetpack = { owned: true, active: true, fuel: 1 };
  run(p, 0.6, ['jump']);
  assert.equal(p.jetpack.active, false);
  run(p, 2, []);
  assert.equal(p.y, 0);
});

test('ramasser le jetpack et du carburant', () => {
  const s = newStats(), w = new Weapons(), pl = new Player({ x: 0, z: 0 });
  assert.ok(applyPickup('jetpack', s, w, pl).taken);
  assert.deepEqual(pl.jetpack, { owned: true, active: false, fuel: 100 });
  assert.equal(applyPickup('fuel', s, w, pl).taken, false, 'réservoir plein');
  pl.jetpack.fuel = 30;
  applyPickup('fuel', s, w, pl);
  assert.equal(pl.jetpack.fuel, 80);
});
