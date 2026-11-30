import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel, cellAt } from '../js/level.js';
import { moveCircle } from '../js/physics.js';
import { World } from '../js/world.js';
import { Player } from '../js/player.js';

// S : mur coulissant secret · X : mur fissuré · o : conduit bas · Z : zone secrète
const def = {
  cell: 2,
  rows: [
    '#########',
    '#....S.Z#',
    '#....####',
    '#....oZZ#',
    '#....X.Z#',
    '#########',
  ],
  legend: {
    S: { floor: 0, ceil: 3, door: { secret: true }, wallTex: 'wall.png' },
    X: { solid: true, breakable: { floor: 0, ceil: 3 }, wallTex: 'wall.png' },
    o: { floor: 0, ceil: 1.2 },
    Z: { floor: 0, ceil: 3, secret: true },
  },
};
const P = (x, z, yaw = -Math.PI / 2) => ({ x, z, y: 0, yaw, keys: new Set() });

test('parse : secret, mur cassable', () => {
  const l = parseLevel(def);
  assert.equal(cellAt(l, 7, 1).secret, true);
  assert.deepEqual(cellAt(l, 5, 4).breakable, { floor: 0, ceil: 3 });
  assert.equal(cellAt(l, 5, 4).solid, true);
});

test('mur coulissant : fermé il bloque, E l\'ouvre et il reste ouvert', () => {
  const l = parseLevel(def), w = new World(l);
  assert.ok(moveCircle(l, { x: 9, z: 3 }, 3, 0, 0.35, 0).x < 10);
  const p = P(9, 3);
  assert.equal(w.use(p), null);
  for (let t = 0; t < 12; t += 0.1) { p.x = 9; w.update(0.1, p); }
  assert.ok(cellAt(l, 5, 1).ceil > 2.5, 'reste ouvert');
  assert.ok(moveCircle(l, { x: 9, z: 3 }, 3, 0, 0.35, 0).x > 11);
});

test('zones secrètes : découvertes une seule fois, total compté', () => {
  const l = parseLevel(def), w = new World(l);
  assert.equal(w.secrets.length, 2);
  const p = P(15, 3);
  const ev = w.update(0.1, p);
  const s = ev.find(e => e.type === 'secret');
  assert.ok(s); assert.equal(s.found, 1); assert.equal(s.total, 2);
  assert.ok(!w.update(0.1, p).some(e => e.type === 'secret'));
});

test('mur fissuré : une explosion proche l\'ouvre, une lointaine non', () => {
  const l = parseLevel(def), w = new World(l);
  assert.deepEqual(w.breakAt({ x: 3, y: 1, z: 9 }, 2.5), []);
  const broken = w.breakAt({ x: 9.5, y: 1, z: 9 }, 2.5);
  assert.equal(broken.length, 1);
  const c = cellAt(l, 5, 4);
  assert.equal(c.solid, false); assert.equal(c.ceil, 3);
  assert.ok(moveCircle(l, { x: 9, z: 9 }, 3, 0, 0.35, 0).x > 11);
});

test('s\'accroupir : passer sous un conduit bas, impossible de se relever dessous', () => {
  const l = parseLevel(def);
  const held = new Set();
  const input = { action: a => held.has(a), consumeMouse: () => [0, 0] };
  const p = new Player({ x: 9, z: 7 }); p.yaw = -Math.PI / 2;
  held.add('forward');
  for (let t = 0; t < 1.5; t += 1 / 60) p.update(1 / 60, input, l);
  assert.ok(p.x < 10, `debout, bloqué : ${p.x}`);
  held.add('descend');
  for (let t = 0; t < 2; t += 1 / 60) p.update(1 / 60, input, l);
  assert.ok(p.x > 12, `accroupi, passé : ${p.x}`);
  p.x = 11; held.clear();
  for (let t = 0; t < 0.5; t += 1 / 60) p.update(1 / 60, input, l);
  assert.ok(p.crouch, 'reste accroupi sous le conduit');
});
