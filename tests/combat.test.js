import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../js/level.js';
import { raycastLevel, rayCylinder, hitscan, aimDir, spreadDirs } from '../js/combat.js';
import { Weapons } from '../js/weapons.js';

const lvl = parseLevel({ cell: 2, rows: ['#######', '#.....#', '#..3..#', '#.....#', '#######'] });

test('aimDir : yaw 0 / pitch 0 → -Z ; pitch > 0 vers le haut', () => {
  const d = aimDir(0, 0);
  assert.ok(Math.abs(d.x) < 1e-9 && Math.abs(d.y) < 1e-9 && Math.abs(d.z + 1) < 1e-9);
  assert.ok(aimDir(0, 0.5).y > 0.4);
});

test('raycastLevel : touche le mur, le sol, le bloc surélevé', () => {
  const w = raycastLevel(lvl, { x: 3, y: 1.6, z: 5 }, { x: 1, y: 0, z: 0 }, 50);
  assert.ok(Math.abs(w.dist - 9) < 0.06, `mur à ${w.dist}`);
  const f = raycastLevel(lvl, { x: 3, y: 1.6, z: 5 }, aimDir(0, -Math.PI / 2 + 0.001), 50);
  assert.ok(Math.abs(f.dist - 1.6) < 0.06, `sol à ${f.dist}`);
  // bloc '3' (sol 1,2 m) en x 6-8, z 4-6 : un tir bas le touche
  const b = raycastLevel(lvl, { x: 3, y: 0.5, z: 5 }, { x: 1, y: 0, z: 0 }, 50);
  assert.ok(Math.abs(b.dist - 3) < 0.06, `marche à ${b.dist}`);
  assert.equal(raycastLevel(lvl, { x: 3, y: 1.6, z: 5 }, { x: 1, y: 0, z: 0 }, 2), null);
});

test('rayCylinder : touche un ennemi devant, pas à côté ni au-dessus', () => {
  const e = { x: 8, z: 5, y: 0, radius: 0.5, height: 1.8 };
  const o = { x: 3, y: 1.0, z: 5 };
  assert.ok(Math.abs(rayCylinder(o, { x: 1, y: 0, z: 0 }, e) - 4.5) < 1e-6);
  assert.equal(rayCylinder(o, { x: 0, y: 0, z: 1 }, e), null);
  assert.equal(rayCylinder({ x: 3, y: 2.5, z: 5 }, { x: 1, y: 0, z: 0 }, e), null);
});

test('hitscan : l\'ennemi le plus proche, le mur protège', () => {
  const near = { x: 6, z: 5, y: 0, radius: 0.5, height: 1.8, dead: false };
  const far = { x: 10, z: 5, y: 0, radius: 0.5, height: 1.8, dead: false };
  const h = hitscan(lvl, [far, near], { x: 3, y: 1.6, z: 5 }, { x: 1, y: 0, z: 0 }, 50);
  assert.equal(h.enemy, near);
  near.dead = true;
  const h2 = hitscan(lvl, [far, near], { x: 3, y: 0.5, z: 5 }, { x: 1, y: 0, z: 0 }, 50);
  assert.equal(h2.enemy, null, 'la marche arrête le tir avant le second ennemi');
  assert.ok(h2.point);
});

test('spreadDirs : n directions autour de la visée', () => {
  let s = 1; const rng = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ds = spreadDirs(0, 0, 8, 0.07, rng);
  assert.equal(ds.length, 8);
  for (const d of ds) { assert.ok(d.z < -0.99); assert.ok(Math.abs(Math.hypot(d.x, d.y, d.z) - 1) < 1e-9); }
});

test('Weapons : cadence du fusil, munitions, coup de pied indépendant', () => {
  const w = new Weapons();
  assert.equal(w.current, 'shotgun');
  assert.equal(w.ammo.shotgun, 24);
  assert.ok(w.tryFire());
  assert.equal(w.ammo.shotgun, 23);
  assert.ok(!w.tryFire(), 'trop tôt');
  w.update(1.0);
  assert.ok(w.tryFire());
  assert.ok(w.tryKick());
  assert.ok(!w.tryKick());
  w.update(0.6);
  assert.ok(w.tryKick());
  w.ammo.shotgun = 0; w.update(2);
  assert.ok(!w.tryFire(), 'plus de munitions');
  assert.equal(w.empty, true);
});
