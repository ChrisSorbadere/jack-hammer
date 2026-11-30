import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../js/level.js';
import { lineOfSight, findPath, steerToward } from '../js/ai.js';
import { Projectiles } from '../js/projectiles.js';

const lvl = parseLevel({ cell: 2, rows: [
  '##########',
  '#........#',
  '#.######.#',
  '#........#',
  '##########',
] });

test('lineOfSight : bloquée par un mur, libre dans un couloir', () => {
  assert.equal(lineOfSight(lvl, { x: 3, y: 1.5, z: 3 }, { x: 17, y: 1.5, z: 3 }), true);
  assert.equal(lineOfSight(lvl, { x: 9, y: 1.5, z: 3 }, { x: 9, y: 1.5, z: 7 }), false);
});

test('findPath : contourne le mur central', () => {
  const path = findPath(lvl, { x: 9, z: 7 }, { x: 9, z: 3 }, { y: 0 });
  assert.ok(path && path.length > 2, 'chemin trouvé');
  const last = path[path.length - 1];
  assert.deepEqual([Math.floor(last.x / 2), Math.floor(last.z / 2)], [4, 1]);
  // chaque étape est voisine de la précédente
  for (let k = 1; k < path.length; k++)
    assert.ok(Math.abs(path[k].x - path[k - 1].x) + Math.abs(path[k].z - path[k - 1].z) <= 2.01);
  assert.equal(findPath(lvl, { x: 3, z: 7 }, { x: 0.5, z: 0.5 }, { y: 0 }), null, 'cible dans un mur');
});

test('steerToward : avance vers la cible et contourne un obstacle simple', () => {
  const p = steerToward(lvl, { x: 3, z: 3, y: 0 }, { x: 15, z: 3 }, 1.0, 0.4);
  assert.ok(p.x > 3.9 && Math.abs(p.z - 3) < 0.01);
});

test('Projectiles : touchent le joueur, s\'arrêtent sur un mur', () => {
  const pr = new Projectiles();
  const player = { x: 9, y: 0, z: 3 };
  pr.spawn({ x: 3, y: 1.2, z: 3 }, { x: 1, y: 0, z: 0 }, 20, 8);
  let hits = [];
  for (let t = 0; t < 1; t += 1 / 60) hits.push(...pr.update(1 / 60, lvl, player));
  assert.equal(hits.filter(h => h.type === 'player').length, 1);
  assert.equal(hits[0].damage, 8);
  assert.equal(pr.list.length, 0);
  pr.spawn({ x: 3, y: 1.2, z: 3 }, { x: 0, y: 0, z: 1 }, 20, 8);
  hits = [];
  for (let t = 0; t < 1; t += 1 / 60) hits.push(...pr.update(1 / 60, lvl, player));
  assert.equal(hits.filter(h => h.type === 'wall').length, 1);
  assert.equal(pr.list.length, 0);
});

test('Projectiles du joueur : touchent un ennemi, pas le joueur', () => {
  const pr = new Projectiles();
  const player = { x: 3, y: 0, z: 3 };
  const enemy = { x: 12, z: 3, y: 0, radius: 0.5, height: 1.5, dead: false };
  pr.spawn({ x: 3.5, y: 1.2, z: 3 }, { x: 1, y: 0, z: 0 }, 20, 0, { owner: 'player', kind: 'rocket' });
  const hits = [];
  for (let t = 0; t < 1; t += 1 / 60) hits.push(...pr.update(1 / 60, lvl, player, [enemy]));
  assert.equal(hits.length, 1);
  assert.equal(hits[0].type, 'enemy');
  assert.equal(hits[0].enemy, enemy);
  assert.equal(hits[0].p.kind, 'rocket');
});
