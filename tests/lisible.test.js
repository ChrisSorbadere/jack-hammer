// T45 — combat lisible et charnu : annonce avant le tir, sursaut, recul, robot estropié
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { parseLevel } from '../js/level.js';
import { Enemy, WINDUP, FLINCH, CRIPPLE } from '../js/enemies.js';
import { Projectiles } from '../js/projectiles.js';

const room = () => parseLevel({ cell: 2, rows: ['##########', '#........#', '#........#', '#........#', '##########'] });
const make = (type, x, z, o = {}) => { const obj = new THREE.Object3D(); obj.position.set(x, 0, z); return new Enemy({ name: type, obj, type, health: 100, radius: 0.5, height: 1.5, ...o }); };
const ctxFor = (lvl, player, events, shots) => ({ lvl, player, projectiles: new Projectiles(), others: [], hurt() {}, onEvent: (e, n) => events.push(n), onShot: () => shots.push(1) });

test('annonce : l\'œil s\'allume (événement windup) puis le tir part après le délai', () => {
  const lvl = room(), e = make('soldier', 14, 5), player = { x: 3, y: 0, z: 5 };
  e.obj.rotation.y = -Math.PI / 2; const events = [], shots = [];
  const ctx = ctxFor(lvl, player, events, shots);
  e.wake(player); e.react = 0;
  let t = 0;
  while (!shots.length && t < 3) { e.think(1 / 60, ctx); t += 1 / 60; }
  assert.ok(events.includes('windup'), 'annonce');
  assert.ok(t >= WINDUP.shooter - 0.02, `tir après l'annonce (${t.toFixed(2)} s)`);
});

test('sursaut : un coup interrompt l\'annonce ; la brute ne bronche que sous un gros coup', () => {
  const lvl = room(), e = make('soldier', 14, 5), player = { x: 3, y: 0, z: 5 };
  const events = [], shots = [], ctx = ctxFor(lvl, player, events, shots);
  e.wake(player); e.react = 0; e.obj.rotation.y = -Math.PI / 2;
  for (let k = 0; k < 10; k++) e.think(1 / 60, ctx);
  assert.ok(e.aimT != null, 'en train de viser');
  e.hit(10);
  assert.equal(e.aimT, null, 'annonce interrompue');
  assert.equal(e.flinch, FLINCH.time);
  const b = make('brute', 10, 5, { health: 300 });
  b.hit(15); assert.ok(!(b.flinch > 0));
  b.hit(40); assert.ok(b.flinch > 0);
  // pas de sursaut en boucle (mitrailleuse)
  const s = make('soldier', 10, 3); s.hit(9); s.flinch = 0; s.hit(9);
  assert.ok(!(s.flinch > 0), 'temps de récupération');
});

test('recul : le robot glisse dans le sens du coup, sans traverser le mur', () => {
  const lvl = room(), e = make('soldier', 10, 5), player = { x: 3, y: 0, z: 5 };
  const ctx = ctxFor(lvl, player, [], []);
  e.knock(1, 0, 5);
  for (let k = 0; k < 60; k++) e.think(1 / 60, ctx);
  assert.ok(e.x > 10.3, `reculé (${e.x.toFixed(2)})`);
  e.knock(1, 0, 60);
  for (let k = 0; k < 120; k++) e.think(1 / 60, ctx);
  assert.ok(e.x < 18 - e.radius + 0.01, 'reste dans la salle');
});

test('estropié : touché aux pattes sous 50 %, il penche et avance bien moins vite ; jamais les chefs', () => {
  const e = make('soldier', 10, 5);
  assert.ok(!e.cripple(0.2), 'trop en forme');
  e.health = 40;
  assert.ok(!e.cripple(1.2), 'touché au corps');
  const sp = e.type.speed;
  assert.ok(e.cripple(0.2));
  assert.ok(Math.abs(e.lean) === CRIPPLE.lean);
  assert.ok(Math.abs(e.type.speed - sp * CRIPPLE.speed) < 1e-9);
  assert.equal(e.type.id, 'soldier');
  assert.ok(!e.cripple(0.2), 'une seule fois');
  const boss = make('boss1', 5, 5, { health: 100 }); boss.health = 10;
  assert.ok(!boss.cripple(0.1));
  const br = make('brute', 5, 5); br.health = 20;
  assert.ok(br.cripple(0.3)); assert.equal(br.type.chargeMax, 0, 'plus de charge');
});
