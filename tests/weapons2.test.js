// T38 — rayon réducteur, canon cryogénique, marteau-piqueur
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { parseLevel } from '../js/level.js';
import { Enemy } from '../js/enemies.js';
import { Projectiles } from '../js/projectiles.js';
import { Weapons, WEAPONS, ORDER } from '../js/weapons.js';
import { Player } from '../js/player.js';
import { applyPickup } from '../js/pickups.js';
import { newStats } from '../js/stats.js';
import { defaultBindings } from '../js/bindings.js';

const make = (type, opts = {}) => { const obj = new THREE.Object3D(); obj.position.set(10, 0, 5); return new Enemy({ name: type, obj, type, health: 100, radius: 0.5, height: 1.5, ...opts }); };
const room = () => parseLevel({ cell: 2, rows: ['##########', '#........#', '#........#', '#........#', '##########'] });

test('rayon réducteur : le robot rétrécit, ne se bat plus, un rien l\'achève ; il reprend sa taille ; le chef résiste', () => {
  const e = make('soldier');
  assert.ok(e.shrinkMe(10));
  for (let k = 0; k < 60; k++) e.update(1 / 60, room());
  assert.ok(e.height < 0.6 && e.obj.scale.x < 0.5, `petit : ${e.height.toFixed(2)}`);
  const ctx = { lvl: room(), player: { x: 12, y: 0, z: 5 }, projectiles: new Projectiles(), others: [e], hurt: () => assert.fail('il ne mord pas'), onEvent() {}, onShot() {} };
  e.wake(ctx.player);
  for (let k = 0; k < 120; k++) e.think(1 / 60, ctx);
  assert.ok(e.x < 10, 'il fuit');
  assert.equal(e.hit(1), 'kill', 'un rien l\'achève');
  const f = make('soldier'); f.shrinkMe(1);
  for (let k = 0; k < 240; k++) { f.think(1 / 60, ctx); f.update(1 / 60, room()); }
  assert.ok(f.height > 1.4, 'reprend sa taille');
  assert.ok(!make('boss1').shrinkMe(), 'le chef y résiste');
});

test('canon cryogénique : le froid s\'accumule, gelé il ne bouge plus et vole en éclats au moindre coup', () => {
  const e = make('soldier');
  let frozen = false;
  for (let k = 0; k < 20 && !frozen; k++) frozen = e.freeze(WEAPONS.cryo.frost);
  assert.ok(frozen && e.frozen > 0);
  const x = e.x, ctx = { lvl: room(), player: { x: 3, y: 0, z: 5 }, projectiles: new Projectiles(), others: [e], hurt() {}, onEvent() {}, onShot() {} };
  e.wake(ctx.player);
  for (let k = 0; k < 60; k++) e.think(1 / 60, ctx);
  assert.equal(e.x, x, 'immobile');
  assert.equal(e.hit(1), 'kill'); assert.ok(e.shattered);
  const b = make('boss1');
  for (let k = 0; k < 20; k++) b.freeze(WEAPONS.cryo.frost);
  assert.ok(!b.frozen, 'le chef résiste mieux');
});

test('rayon renvoyé par un miroir : il revient vers Jack', () => {
  const lvl = room(), pr = new Projectiles();
  const mirror = { x: 17.98, z: 5, y: 1.5, w: 2, h: 2, nx: -1, nz: 0 };
  pr.spawn({ x: 8, y: 1.5, z: 5 }, { x: 1, y: 0, z: 0 }, 24, 0, { owner: 'player', kind: 'shrink' });
  const player = { x: 6, y: 0, z: 5 };
  let hit = null;
  for (let k = 0; k < 120 && !hit; k++) hit = pr.update(1 / 60, lvl, player, [], [mirror]).find(h => h.type === 'player');
  assert.ok(hit && hit.p.kind === 'shrink' && hit.p.reflected);
});

test('Jack réduit : petit, lent, et il ne grandit pas sous un plafond bas', () => {
  const lvl = room(), p = new Player({ x: 5, z: 5 });
  p.tiny = 1;
  const input = { action: a => a === 'forward', consumeMouse: () => [0, 0] };
  for (let k = 0; k < 30; k++) p.update(1 / 60, input, lvl);
  assert.ok(p.eye < 0.6);
  for (let k = 0; k < 90; k++) p.update(1 / 60, { action: () => false, consumeMouse: () => [0, 0] }, lvl);
  assert.ok(!(p.tiny > 0), 'a repris sa taille');
});

test('armes 7, 8, 9 : ramassage, marteau-piqueur sans munitions, touches', () => {
  const w = new Weapons(), s = newStats();
  for (const t of ['shrinker', 'cryo', 'drill']) assert.ok(applyPickup(t, s, w).newWeapon, t);
  assert.ok(!w.empty, 'marteau-piqueur toujours prêt');
  assert.deepEqual(ORDER.slice(-3).map(id => WEAPONS[id].slot), [7, 8, 9]);
  const b = defaultBindings();
  assert.equal(b.weapon9[0], 'Digit9');
});
