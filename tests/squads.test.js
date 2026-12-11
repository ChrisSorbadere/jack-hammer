// T40 — groupes intelligents : chef et sous-fifres, mise à couvert, arènes à vagues
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { parseLevel } from '../js/level.js';
import { Enemy, findCover } from '../js/enemies.js';
import { Projectiles } from '../js/projectiles.js';
import { Arenas } from '../js/arenas.js';

const room = () => parseLevel({ cell: 2, rows: ['############', '#..........#', '#..........#', '#..........#', '#..........#', '############'] });
const make = (type, x, z, o = {}) => { const obj = new THREE.Object3D(); obj.position.set(x, 0, z); return new Enemy({ name: type, obj, type, health: 60, radius: 0.5, height: 1.5, ...o }); };
const ctx = (lvl, player, others) => ({ lvl, player, projectiles: new Projectiles(), others, hurt() {}, onEvent() {}, onShot() {} });

test('abri : derrière la caisse, à l\'opposé du joueur ; rien si aucun objet assez haut', () => {
  const lvl = room();
  lvl.boxes.push({ minX: 10, maxX: 11, minZ: 4, maxZ: 6, minY: 0, maxY: 1.2, blocksRay: true });
  const c = findCover(lvl, { x: 8, z: 5, y: 0, radius: 0.5 }, { x: 3, z: 5 });
  assert.ok(c && c.x > 11.2 && Math.abs(c.z - 5) < 0.3, JSON.stringify(c));
  const low = room(); low.boxes.push({ minX: 10, maxX: 11, minZ: 4, maxZ: 6, minY: 0, maxY: 0.5, blocksRay: true });
  assert.equal(findCover(low, { x: 8, z: 5, y: 0, radius: 0.5 }, { x: 3, z: 5 }), null);
});

test('soldat touché : il court se mettre à couvert, puis ressort', () => {
  const lvl = room();
  lvl.boxes.push({ minX: 12, maxX: 13, minZ: 4, maxZ: 6, minY: 0, maxY: 1.2, blocksRay: true });
  const e = make('soldier', 10, 5), player = { x: 3, y: 0, z: 5 }, c = ctx(lvl, player, [e]);
  e.wake(player);
  e.think(1 / 60, c);
  e.health = 30;
  for (let k = 0; k < 120; k++) e.think(1 / 60, c);
  assert.ok(e.cover || e.x > 12.5, 'va se cacher');
  for (let k = 0; k < 60 * 6; k++) e.think(1 / 60, c);
  assert.ok(!e.cover, 'ressort');
  assert.ok(e.coverCool > 0);
});

test('panique : sous-fifres qui fuient sans tirer', () => {
  const lvl = room(), e = make('soldier', 10, 5, { squad: 's' }), player = { x: 6, y: 0, z: 5 };
  let shots = 0;
  const c = { ...ctx(lvl, player, [e]), onShot: () => shots++ };
  e.wake(player); e.panic = 3;
  for (let k = 0; k < 120; k++) e.think(1 / 60, c);
  assert.ok(e.x > 11, 'il s\'éloigne'); assert.equal(shots, 0);
});

test('arène : verrouillage à l\'entrée, vagues successives, puis libération', () => {
  const ar = new Arenas([{ id: 'a', area: [2, 2, 5, 5], doors: ['p'], waves: ['v1', 'v2'], pause: 1 }]);
  const en = [{ group: 'v1', dead: false }, { group: 'v2', dead: false }];
  const out = (dt, p) => ar.update(dt, p, en).map(e => e.type + (e.n ?? ''));
  assert.deepEqual(out(1, { x: 1, z: 1 }), [], 'dehors');
  assert.deepEqual(out(0.1, { x: 6, z: 6 }), ['start']);
  assert.deepEqual(out(1, { x: 6, z: 6 }), ['wave1']);
  assert.deepEqual(out(5, { x: 6, z: 6 }), [], 'vague 1 en cours');
  en[0].dead = true;
  assert.deepEqual(out(0.5, { x: 6, z: 6 }), [], 'courte pause');
  assert.deepEqual(out(0.6, { x: 6, z: 6 }), ['wave2']);
  en[1].dead = true;
  out(1.1, { x: 6, z: 6 });
  assert.equal(ar.list[0].state, 'done');
  const b = new Arenas([{ id: 'a', area: [2, 2, 5, 5], doors: [], waves: ['v1'] }]);
  b.load(JSON.parse(JSON.stringify(ar.save())));
  assert.equal(b.list[0].state, 'done');
});
