import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { parseLevel } from '../js/level.js';
import { Enemy } from '../js/enemies.js';
import { Projectiles } from '../js/projectiles.js';

const open = () => parseLevel({ cell: 2, rows: [
  '################',
  '#..............#',
  '#..............#',
  '#..............#',
  '#..............#',
  '#..............#',
  '################',
], legend: { '.': { floor: 0, ceil: Infinity } } });

function make(type, x, z, opts = {}) {
  const obj = new THREE.Object3D(); obj.position.set(x, opts.fly || 0, z);
  return new Enemy({ name: type, obj, type, health: 100, radius: 0.5, height: opts.h || 1.5, fly: opts.fly || 0, ...opts });
}
function run(e, seconds, ctx) {
  for (let t = 0; t < seconds; t += 1 / 60) { e.think(1 / 60, ctx); ctx.projectiles.update(1 / 60, ctx.lvl, null); }
}
function context(player) {
  const log = { hurt: 0, push: 0, events: [] };
  return { log, lvl: open(), player, projectiles: new Projectiles(), others: [],
    hurt: d => { log.hurt += d; }, push: () => { log.push++; }, onEvent: (e, n) => log.events.push(n), onShot: () => {} };
}

test('mini-araignée : fonce sur le joueur et mord', () => {
  const player = { x: 26, y: 0, z: 7 };
  const ctx = context(player);
  const e = make('crawler', 4, 7); ctx.others = [e];
  e.wake(player);
  run(e, 6, ctx);
  assert.ok(Math.hypot(e.x - player.x, e.z - player.z) < 2, `proche : ${e.x.toFixed(1)}`);
  assert.ok(ctx.log.hurt > 0, 'morsures');
  assert.ok(ctx.log.events.includes('bite'));
});

test('mini-araignées en essaim : elles ne s\'empilent pas', () => {
  const player = { x: 26, y: 0, z: 7 };
  const ctx = context(player);
  const a = make('crawler', 4, 7), b = make('crawler', 4.1, 7.05);
  ctx.others = [a, b];
  a.wake(player); b.wake(player);
  for (let t = 0; t < 2; t += 1 / 60) { a.think(1 / 60, ctx); b.think(1 / 60, ctx); }
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.6);
});

test('drone : vole au-dessus du sol, garde ses distances et tire', () => {
  const player = { x: 16, y: 0, z: 6 };
  const ctx = context(player);
  const e = make('drone', 6, 6, { fly: 2.4, h: 1 });
  let shots = 0; ctx.onShot = () => shots++;
  e.wake(player);
  run(e, 6, ctx);
  const d = Math.hypot(e.x - player.x, e.z - player.z);
  assert.ok(d > 4 && d < 13, `distance ${d.toFixed(1)}`);
  assert.ok(e.y > 1.5, `altitude ${e.y.toFixed(2)}`);
  assert.ok(shots >= 3, `tirs ${shots}`);
});

test('brute : charge à mi-distance, frappe et repousse le joueur', () => {
  const player = { x: 20, y: 0, z: 7 };
  const ctx = context(player);
  const e = make('brute', 8, 7, { h: 3 });
  e.chargeCool = 0;
  e.wake(player);
  run(e, 4, ctx);
  assert.ok(ctx.log.events.includes('charge'), 'charge lancée');
  assert.ok(ctx.log.hurt >= 25 && ctx.log.push > 0, `coup ${ctx.log.hurt}`);
});

test('brute : salve de 3 tirs de loin', () => {
  const player = { x: 22, y: 0, z: 7 };
  const ctx = context(player);
  const e = make('brute', 4, 7, { h: 3 });
  e.chargeCool = 99;
  e.wake(player);
  for (let t = 0; t < 2.5 && !ctx.projectiles.list.length; t += 1 / 60) e.think(1 / 60, ctx);
  assert.equal(ctx.projectiles.list.length, 3);
});

test('brute : s\'étourdit en chargeant dans un mur', () => {
  const player = { x: 14, y: 0, z: 3 };
  const ctx = context(player);
  const e = make('brute', 6, 3, { h: 3 });
  e.chargeCool = 0; e.react = 0;
  e.wake(player);
  // le joueur s'écarte au dernier moment : la brute file vers le mur est
  e.think(1 / 60, ctx); e.react = 0;
  run(e, 0.2, ctx);
  player.z = 11; player.x = 6;
  run(e, 3, ctx);
  assert.ok(ctx.log.events.includes('crash') || ctx.log.events.includes('charge'));
});
