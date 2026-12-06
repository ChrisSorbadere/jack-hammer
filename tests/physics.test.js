import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveCircle, isSolid } from '../js/physics.js';
import { parseLevel } from '../js/level.js';

const map = [
  '#####',
  '#...#',
  '#.P.#',
  '#...#',
  '#####',
];
const lvl = parseLevel(map, 2);

test('parseLevel trouve le départ au centre de sa case', () => {
  assert.deepEqual(lvl.start, { x: 5, z: 5 });
  assert.equal(lvl.width, 5);
  assert.equal(lvl.height, 5);
});

test('isSolid : murs et hors carte sont solides', () => {
  assert.equal(isSolid(lvl, 0, 0), true);
  assert.equal(isSolid(lvl, 5, 5), false);
  assert.equal(isSolid(lvl, -1, 5), true);
  assert.equal(isSolid(lvl, 100, 5), true);
});

test('déplacement libre dans une case vide', () => {
  const p = moveCircle(lvl, { x: 5, z: 5 }, 0.5, 0, 0.35);
  assert.ok(Math.abs(p.x - 5.5) < 1e-9);
  assert.equal(p.z, 5);
});

test('on bute contre un mur sans le traverser', () => {
  const p = moveCircle(lvl, { x: 5, z: 5 }, 10, 0, 0.35);
  assert.ok(p.x <= 8 - 0.35 + 1e-9, `x=${p.x}`);
  assert.ok(p.x > 7);
});

test('glissement le long d\'un mur en diagonale', () => {
  const p = moveCircle(lvl, { x: 7.5, z: 5 }, 1, 1, 0.35);
  assert.ok(p.x <= 8 - 0.35 + 1e-9);
  assert.ok(Math.abs(p.z - 6) < 1e-9, `z=${p.z}`);
});

test('un grand déplacement ne traverse pas un mur (pas de tunnel)', () => {
  const thin = parseLevel(['#######', '#P.#..#', '#######'], 2);
  const p = moveCircle(thin, thin.start, 20, 0, 0.35);
  assert.ok(p.x < 6, `x=${p.x}`);
});

test('un obstacle (boîte) bloque le joueur', () => {
  const l = parseLevel(map, 2);
  l.boxes.push({ minX: 6, maxX: 7, minZ: 4, maxZ: 6 });
  const p = moveCircle(l, { x: 5, z: 5 }, 3, 0, 0.35);
  assert.ok(p.x <= 6 - 0.35 + 1e-6, `x=${p.x}`);
  assert.ok(p.x > 5.5, `x=${p.x}`);
});

test('on glisse le long d\'un obstacle', () => {
  const l = parseLevel(map, 2);
  l.boxes.push({ minX: 6, maxX: 7, minZ: 4, maxZ: 6 });
  const p = moveCircle(l, { x: 5.6, z: 5 }, 0.5, 0.5, 0.35);
  assert.ok(Math.abs(p.z - 5.5) < 1e-6, `z=${p.z}`);
});

// T26 : monter sur les objets (le haut de la boîte d'un objet « top » devient un sol)
import { groundAt } from '../js/physics.js';
import { Player } from '../js/player.js';
const room = ['#########', '#.......#', '#.......#', '#.......#', '#########'];
const withBox = top => { const l = parseLevel(room, 2); l.boxes.push({ minX: 8, maxX: 10, minZ: 2, maxZ: 8, minY: 0, maxY: top, top }); return l; };
const input = keys => ({ consumeMouse: () => [0, 0], action: a => keys.includes(a) });
const run = (l, p, keys, t) => { for (let k = 0; k < t * 60; k++) p.update(1 / 60, input(keys), l); return p; };

test('monter sur les objets : le dessus d\'un objet est un sol, à partir de la hauteur atteinte', () => {
  const l = withBox(1.0);
  assert.equal(groundAt(l, 9, 5, 0.35), 0, 'sans hauteur : le sol de la case (placement des objets)');
  assert.equal(groundAt(l, 9, 5, 0.35, 1.0), 1.0, 'debout dessus');
  assert.equal(groundAt(l, 9, 5, 0.35, 0), 0, 'trop haut pour y monter depuis le sol');
  assert.ok(moveCircle(l, { x: 6, z: 5 }, 3, 0, 0.35, 0).x < 8, 'à pied : il bloque');
  assert.ok(moveCircle(l, { x: 6, z: 5 }, 3, 0, 0.35, 0.6).x > 8.5, 'en l\'air, assez haut : on passe au-dessus');
});

test('monter sur les objets : marche sur un objet bas, saut sur un bureau, puis on redescend', () => {
  const low = withBox(0.4);
  const p = new Player({ x: 6, z: 5 }); p.yaw = -Math.PI / 2;                // vers l'est
  run(low, p, ['forward'], 0.8);
  assert.ok(p.x > 8.5 && Math.abs(p.y - 0.4) < 0.01, `sur l'objet bas : x=${p.x} y=${p.y}`);
  const desk = withBox(0.8);
  const q = new Player({ x: 6, z: 5 }); q.yaw = -Math.PI / 2;
  run(desk, q, ['forward'], 0.5);
  assert.ok(q.x < 8, 'sans sauter, le bureau bloque');
  run(desk, q, ['forward', 'jump'], 0.25); run(desk, q, ['forward'], 0.1); run(desk, q, [], 0.5);
  assert.ok(q.x > 8.3 && Math.abs(q.y - 0.8) < 0.01, `sur le bureau : x=${q.x} y=${q.y}`);
  run(desk, q, ['forward'], 1.0);
  assert.ok(q.x > 10.5 && q.y < 0.01, `redescendu de l'autre côté : x=${q.x} y=${q.y}`);
  const car = withBox(1.6);
  const r = new Player({ x: 6, z: 5 }); r.yaw = -Math.PI / 2;
  run(car, r, ['forward', 'jump'], 0.6);
  assert.ok(r.x < 8, 'trop haut même en sautant (1,6 m)');
});
