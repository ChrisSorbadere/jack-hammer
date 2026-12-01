import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../js/level.js';
import { raycastLevel, hitscan } from '../js/combat.js';
import { lineOfSight } from '../js/ai.js';
import { Projectiles } from '../js/projectiles.js';

// Rue vide de 20 m ; un « camion » au milieu (x 9-11, z 2-6, hauteur 0-2,5 m) et une barrière basse (x 4-5, hauteur 1 m)
function rue() {
  const l = parseLevel({ cell: 2, rows: ['############', '#..........#', '#..........#', '#..........#', '############'], legend: {} });
  l.boxes.push({ minX: 9, maxX: 11, minZ: 2, maxZ: 6, minY: 0, maxY: 2.5, blocksRay: true });
  l.boxes.push({ minX: 4, maxX: 5, minZ: 2, maxZ: 6, minY: 0, maxY: 1, blocksRay: true });
  l.boxes.push({ minX: 15, maxX: 16, minZ: 2, maxZ: 6 });          // robot : n'arrête pas les tirs (cylindre à part)
  return l;
}

test('un objet haut bloque la vue et les tirs ; on voit et on tire par-dessus un objet bas', () => {
  const l = rue();
  assert.equal(lineOfSight(l, { x: 7, y: 1.6, z: 4 }, { x: 13, y: 1.6, z: 4 }), false, 'camion entre les deux');
  assert.equal(lineOfSight(l, { x: 7, y: 3, z: 4 }, { x: 13, y: 3, z: 4 }), true, 'au-dessus du camion');
  assert.equal(lineOfSight(l, { x: 2.5, y: 1.6, z: 4 }, { x: 7, y: 1.6, z: 4 }), true, 'par-dessus la barrière');
  assert.equal(lineOfSight(l, { x: 2.5, y: 0.5, z: 4 }, { x: 7, y: 0.5, z: 4 }), false, 'accroupi derrière la barrière');
  const h = raycastLevel(l, { x: 7, y: 1.6, z: 4 }, { x: 1, y: 0, z: 0 }, 20);
  assert.ok(Math.abs(h.dist - 2) < 0.01, 'impact sur la face du camion');
  assert.deepEqual(h.normal, { x: -1, y: 0, z: 0 });
  assert.equal(lineOfSight(l, { x: 13, y: 1.6, z: 4 }, { x: 17, y: 1.6, z: 4 }), true, 'les boîtes des robots ne cachent rien');
});

test('hitscan : un robot derrière le camion est protégé', () => {
  const l = rue(), robot = { x: 13, z: 4, y: 0, radius: 0.5, height: 1.8, dead: false };
  assert.equal(hitscan(l, [robot], { x: 7, y: 1.4, z: 4 }, { x: 1, y: 0, z: 0 }, 30).enemy, null);
  robot.x = 8;
  assert.equal(hitscan(l, [robot], { x: 7, y: 1.4, z: 4 }, { x: 1, y: 0, z: 0 }, 30).enemy, robot);
});

test('projectiles : le plasma s\'écrase sur le camion', () => {
  const l = rue(), pr = new Projectiles();
  pr.spawn({ x: 13, y: 1.4, z: 4 }, { x: -1, y: 0, z: 0 }, 20, 10);
  let hits = [];
  for (let k = 0; k < 30 && !hits.length; k++) hits = pr.update(1 / 60, l, { x: 7, y: 0, z: 4 });
  assert.equal(hits[0]?.type, 'wall');
  assert.ok(hits[0].x > 10.5);
});
