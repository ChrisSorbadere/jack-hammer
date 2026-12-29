// T90 (signalé par Chris le 29/12) : un drone enfoncé dans un mur donnait une hauteur invalide, que l'aide à la visée recopiait dans le regard de Jack → écran noir
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../lib/three.module.js';
import { parseLevel } from '../js/level.js';
import { moveCircle } from '../js/physics.js';
import { Enemy, TYPES } from '../js/enemies.js';
import { cible, aide } from '../js/tactile.js';
import { Player } from '../js/player.js';
import { noter, lire, enTexte, MAX } from '../js/incidents.js';

const lvl = parseLevel(['#######', '#..#..#', '#P.#..#', '#..#..#', '#######'], 2);
const drone = (x, z) => { const obj = new THREE.Object3D(); obj.position.set(x, 1.4, z); return new Enemy({ name: 'd', obj, type: TYPES.drone ?? Object.values(TYPES).find(t => t.kind === 'flyer'), health: 30, radius: 0.36, height: 1, fly: 1.4 }); };

test('un corps entré d\'un cheveu dans un mur ne le traverse pas, et peut en ressortir', () => {
  for (const [dx, dz, x, z] of [[0.06, 0, 5.65, 5], [-0.06, 0, 8.35, 5], [0, -0.06, 3, 2.35], [0, 0.06, 3, 7.65]]) for (const e of [0, 1e-6, 1e-4, 0.01]) {
    let p = { x: x + Math.sign(dx) * e, z: z + Math.sign(dz) * e }; const d0 = { ...p };
    for (let k = 0; k < 60; k++) p = moveCircle(lvl, p, dx, dz, 0.35, 0);
    assert.ok(Math.abs(p.x - d0.x) < 0.02 && Math.abs(p.z - d0.z) < 0.02, `traverse (${dx}, ${dz}, ${e}) → ${p.x}, ${p.z}`);
    for (let k = 0; k < 10; k++) p = moveCircle(lvl, p, -dx, -dz, 0.35, 0);
    assert.ok(Math.hypot(p.x - d0.x, p.z - d0.z) > 0.4, 'ressort');
  }
});
test('deux drones qui se bousculent contre un mur n\'y entrent pas', () => {
  const a = drone(5.63, 5), b = drone(5.4, 5);
  for (let k = 0; k < 30; k++) { b.x = a.x - 0.2; a.separate([b], lvl); }
  assert.ok(a.x < 5.7, 'x = ' + a.x);
});
test('drone au milieu d\'un mur : hauteur toujours valide', () => {
  const e = drone(7, 5); for (let k = 0; k < 100; k++) e.hover(1 / 60, lvl);
  assert.ok(Number.isFinite(e.y)); e.y = NaN; e.hover(1 / 60, lvl); assert.ok(Number.isFinite(e.y));
});
test('l\'aide à la visée ignore un robot invalide ; un regard invalide est réparé', () => {
  const e = { x: 3, y: NaN, z: 3, height: 1, radius: 0.4 }, bon = { x: 3, y: 0, z: 3, height: 1.5, radius: 0.5 }, o = { x: 3, y: 1.6, z: 7 };
  assert.equal(cible(o, 0, -0.2, [e], lvl, 1), null); assert.equal(cible(o, 0, -0.2, [e, bon], lvl, 1)?.e, bon);
  assert.deepEqual(Object.values(aide(null, 1, 0.1, true)).every(Number.isFinite), true);
  const p = new Player(lvl.start), rien = { consumeMouse: () => [NaN, NaN], action: () => false };
  p.yaw = 1; p.update(1 / 60, rien, lvl); p.pitch = NaN; p.yaw = NaN; p.update(1 / 60, rien, lvl);
  assert.equal(p.yaw, 1); assert.equal(p.pitch, 0); assert.ok([p.x, p.y, p.z].every(Number.isFinite));
});
test('journal des incidents : 10 au plus, répétitions regroupées, abîmé ou plein sans erreur', () => {
  const m = new Map(), s = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  for (let k = 0; k < 15; k++) noter(s, 'erreur ' + k, { niveau: 'x' }); noter(s, 'erreur 14');
  assert.equal(lire(s).length, MAX); assert.equal(lire(s).at(-1).n, 2); assert.match(enTexte(lire(s)), /erreur 14/);
  m.set('jh-incidents', '{'); assert.deepEqual(lire(s), []); noter({ getItem: () => null, setItem() { throw new Error('plein'); } }, 'x');
});
