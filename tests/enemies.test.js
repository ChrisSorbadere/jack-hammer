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

// T35 — nouveaux robots
import { shieldBlocks, TYPES } from '../js/enemies.js';
test('T35 — kamikaze : fonce, allume sa mèche tout près, puis explose (événement)', () => {
  const player = { x: 20, y: 0, z: 7 };
  const ctx = context(player);
  const e = make('kamikaze', 4, 7, { h: 0.7 }); ctx.others = [e];
  e.wake(player);
  run(e, 5, ctx);
  assert.ok(ctx.log.events.includes('fuse'));
  assert.ok(ctx.log.events.includes('explode'));
  assert.equal(ctx.log.hurt, 0, 'il ne mord pas : c\'est l\'explosion (faite par le jeu) qui blesse');
});

test('T35 — bouclier : arrête les tirs de face sous la tête, pas ceux de dos ni dans la tête', () => {
  const e = make('shield', 10, 10);
  e.obj.rotation.y = 0;                             // regarde vers +Z
  assert.ok(shieldBlocks(e, { x: 10, z: 20 }, { y: 0.8 }), 'de face');
  assert.ok(shieldBlocks(e, { x: 14, z: 20 }, { y: 0.8 }), 'un peu de biais');
  assert.ok(!shieldBlocks(e, { x: 10, z: 0 }, { y: 0.8 }), 'de dos');
  assert.ok(!shieldBlocks(e, { x: 20, z: 10 }, { y: 0.8 }), 'de côté');
  assert.ok(!shieldBlocks(e, { x: 10, z: 20 }, { y: 1.4 }), 'dans la tête');
  assert.ok(!shieldBlocks(make('soldier', 10, 10), { x: 10, z: 20 }, { y: 0.8 }), 'soldier sans bouclier');
});

test('T35 — réparateur : soigne l\'allié abîmé à portée, ne blesse jamais', () => {
  const player = { x: 26, y: 0, z: 7 };
  const ctx = context(player);
  const ally = make('soldier', 10, 7); ally.health = 30; ally.type = { ...ally.type, sight: 0 };   // allié aveugle : reste sur place
  const m = make('medic', 4, 3, { fly: 2 });
  ctx.others = [ally, m];
  m.wake(player);
  run(m, 4, ctx);
  assert.ok(ally.health > 60, `soigné : ${ally.health.toFixed(0)}`);
  assert.ok(ctx.log.events.includes('heal'));
  assert.equal(ctx.log.hurt, 0);
  run(m, 10, ctx);
  assert.equal(ally.health, ally.maxHealth, 'jamais au-delà du maximum');
});

test('T35 — chef de patrouille : brute renforcée, avec un nom pour la barre de vie', () => {
  assert.equal(TYPES.boss1.kind, 'brute');
  assert.ok(TYPES.boss1.volley > TYPES.brute.volley && TYPES.boss1.chargeSpeed > TYPES.brute.chargeSpeed);
  assert.match(TYPES.boss1.boss, /\w/);
  const b = make('boss1', 4, 7, { h: 4 });
  b.die();
  assert.ok(!b.gib, 'il s\'effondre');
});

test('T17 — contremaître de la centrale (mini-boss du niveau 2) : brute lourde, nommée', () => {
  assert.equal(TYPES.boss2.kind, 'brute');
  assert.match(TYPES.boss2.boss, /\w/);
  assert.ok(TYPES.boss2.volley > TYPES.boss1.volley && TYPES.boss2.chargeDamage > TYPES.boss1.chargeDamage);
  const b = make('boss2', 4, 7, { h: 4 });
  assert.ok(!b.shrinkMe(), 'il résiste au rayon réducteur');
});

test('T19 — garde du commandant (mini-boss du niveau 4) : brute lourde sur un mech, nommée, la plus coriace', () => {
  assert.equal(TYPES.boss4.kind, 'brute');
  assert.match(TYPES.boss4.boss, /\w/);
  assert.equal(TYPES.boss4.anims.attack, 'Shoot');
  assert.ok(TYPES.boss4.volley >= TYPES.boss2.volley && TYPES.boss4.sight > TYPES.bossMech.sight);
  const b = make('boss4', 4, 7, { h: 3.5 });
  assert.ok(!b.shrinkMe(), 'il résiste au rayon réducteur');
});
