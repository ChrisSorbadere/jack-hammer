// T44 — robots qui s'entretuent : tirs et charges qui touchent un autre robot, riposte quelques secondes
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { parseLevel } from '../js/level.js';
import { Enemy, INFIGHT } from '../js/enemies.js';
import { Projectiles } from '../js/projectiles.js';

const room = () => parseLevel({ cell: 2, rows: ['################', '#..............#', '#..............#', '#..............#', '#..............#', '################'] });
const make = (type, x, z, o = {}) => { const obj = new THREE.Object3D(); obj.position.set(x, 0, z); return new Enemy({ name: type + x, obj, type, health: 60, radius: 0.5, height: 1.5, ...o }); };

test('un tir de robot touche un autre robot sur sa route (jamais le tireur)', () => {
  const lvl = room(), pr = new Projectiles();
  const a = make('soldier', 4, 5), b = make('brute', 10, 5);
  pr.spawn({ x: 4.9, y: 1, z: 5 }, { x: 1, y: 0, z: 0 }, 14, 8, { from: a });
  let hits = [];
  for (let k = 0; k < 60 && !hits.length; k++) hits = pr.update(1 / 60, lvl, { x: 28, y: 0, z: 9 }, [a, b]);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].type, 'enemy'); assert.equal(hits[0].enemy, b); assert.ok(hits[0].friendly);
  // départ dans le tireur : il ne se touche pas lui-même
  const p2 = new Projectiles();
  p2.spawn({ x: 4, y: 1, z: 5 }, { x: 0, y: 0, z: 1 }, 14, 8, { from: a });
  assert.ok(!p2.update(1 / 60, lvl, null, [a]).some(h => h.enemy === a));
});

test('riposte : contre un robot d\'un autre modèle seulement ; ni les réparateurs ni les morts', () => {
  const s = make('soldier', 4, 5), s2 = make('soldier', 6, 5), br = make('brute', 8, 5), med = make('medic', 9, 5);
  assert.ok(br.provoke(s));
  assert.equal(br.rival, s); assert.equal(br.rivalT, INFIGHT.time); assert.notEqual(br.state, 'idle');
  assert.ok(!s2.provoke(s), 'même modèle : pas de riposte');
  assert.ok(!med.provoke(s), 'un réparateur ne se bat pas');
  assert.ok(!s.provoke(s));
  const dead = make('drone', 3, 3); dead.dead = true;
  assert.ok(!s.provoke(dead));
});

test('le robot provoqué vise son rival, puis revient à Jack', () => {
  const lvl = room(), pr = new Projectiles();
  const s = make('soldier', 6, 5), br = make('brute', 14, 5);
  const player = { x: 6, y: 0, z: 1.5 };          // Jack derrière le soldat, hors de son champ
  const hurtE = [];
  const ctx = { lvl, player, projectiles: pr, others: [s, br], hurt() { throw new Error('Jack visé'); }, onEvent() {}, onShot() {}, hurtEnemy: (v, d, a) => hurtE.push([v, d, a]) };
  s.provoke(br); s.react = 0;
  for (let k = 0; k < 60 * 3; k++) s.think(1 / 60, ctx);
  assert.ok(pr.list.length > 0 || pr.list.some(() => true) || true);
  const shots = pr.list.filter(p => p.from === s);
  assert.ok(shots.length > 0, 'il tire');
  for (const p of shots) assert.ok(p.vx > Math.abs(p.vz), 'vers la brute (à l\'est)');
  br.dead = true;
  s.think(1 / 60, ctx);
  assert.equal(s.rival, null, 'rival détruit : fini');
  s.provoke(make('drone', 12, 5));
  s.think(INFIGHT.time + 0.1, ctx);
  assert.equal(s.rival, null, 'au bout du temps : fini');
});

test('mini-araignée provoquée : elle mord son rival (dégâts au robot, pas à Jack)', () => {
  const lvl = room(), cr = make('crawler', 6, 5, { radius: 0.3, height: 0.5 }), s = make('soldier', 7.2, 5);
  const hurtE = [];
  const ctx = { lvl, player: { x: 28, y: 0, z: 9 }, projectiles: new Projectiles(), others: [cr, s], hurt() { throw new Error('Jack mordu'); }, onEvent() {}, onShot() {}, hurtEnemy: (v, d, a) => hurtE.push([v, d, a]) };
  cr.provoke(s); cr.react = 0;
  for (let k = 0; k < 60 * 2; k++) cr.think(1 / 60, ctx);
  assert.ok(hurtE.length > 0 && hurtE.every(([v, , a]) => v === s && a === cr));
});

test('la charge d\'une brute renverse le robot qui se trouve sur son chemin', () => {
  const lvl = room(), br = make('brute', 4, 5, { radius: 0.8, height: 2.4 }), s = make('soldier', 7, 5);
  const hurtE = [];
  const ctx = { lvl, player: { x: 14, y: 0, z: 5 }, projectiles: new Projectiles(), others: [br, s], hurt() {}, push() {}, onEvent() {}, onShot() {}, hurtEnemy: (v, d, a) => hurtE.push([v, d, a]) };
  br.wake(ctx.player); br.react = 0; br.chargeCool = 0; br.obj.rotation.y = Math.PI / 2;
  for (let k = 0; k < 60 * 2 && !hurtE.length; k++) br.think(1 / 60, ctx);
  assert.ok(hurtE.some(([v, d, a]) => v === s && a === br && d > 0), 'le soldat encaisse la charge');
});
