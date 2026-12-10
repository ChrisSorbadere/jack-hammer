// T36 — glissade, ramper dans les conduits, échelles
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel } from '../js/level.js';
import { Player, PLAYER, ladderAt } from '../js/player.js';

const input = held => ({ action: a => held.includes(a), consumeMouse: () => [0, 0] });
const run = (p, lvl, s, held) => { for (let t = 0; t < s; t += 1 / 60) p.update(1 / 60, input(held), lvl); };

// couloir vers -Z ; v : conduit de 0,7 m de haut ; h : plateforme à 3 m avec échelle
const LVL = () => parseLevel({ cell: 2, rows: ['#####', '#hhh#', '#vvv#', '#...#', '#...#', '#...#', '#####'],
  legend: { v: { floor: 0, ceil: 0.7 }, h: { floor: 3, ceil: 6.5 }, '.': { floor: 0, ceil: 4 } } });

test('glissade : en courant, S\'accroupir lance Jack plus vite et plus bas, puis il s\'arrête', () => {
  const lvl = parseLevel({ cell: 2, rows: ['###', '#.#', '#.#', '#.#', '#.#', '#.#', '#.#', '#.#', '#.#', '#.#', '#.#', '###'] });
  const p = new Player({ x: 3, z: 21 });
  run(p, lvl, 0.2, ['forward', 'run']);
  const z0 = p.z;
  run(p, lvl, 0.3, ['forward', 'run', 'descend']);
  assert.ok(p.sliding, 'glisse');
  assert.ok(z0 - p.z > PLAYER.run * 0.3 * 1.05, `plus vite qu'en courant : ${(z0 - p.z).toFixed(2)}`);
  assert.ok(p.crouch, 'au ras du sol');
  run(p, lvl, 0.6, ['forward', 'run', 'descend']);
  assert.ok(!p.sliding, 'la glissade s\'arrête');
  const q = new Player({ x: 3, z: 21 });
  run(q, lvl, 0.3, ['forward', 'descend']);
  assert.ok(!q.sliding, 'sans courir : simple accroupi');
});

test('conduit bas : accroupi, Jack se met à plat ventre et passe ; debout, impossible', () => {
  const lvl = LVL();
  const p = new Player({ x: 5, z: 7 });
  run(p, lvl, 1.5, ['forward']);
  assert.ok(p.z > 6, `debout : bloqué (${p.z.toFixed(2)})`);
  run(p, lvl, 2.5, ['forward', 'descend']);
  assert.ok(p.z < 5.5, `à plat ventre dans le conduit (${p.z.toFixed(2)})`);
  assert.ok(p.prone);
  assert.ok(p.eye < 0.6, 'les yeux au ras du sol');
});

test('échelle : Avancer pour monter jusqu\'à la plateforme ; Sauter pour s\'en décrocher', () => {
  const lvl = parseLevel({ cell: 2, rows: ['#####', '#hhh#', '#...#', '#...#', '#####'],
    legend: { h: { floor: 3, ceil: 6.5 }, '.': { floor: 0, ceil: 6.5 } }, ladders: [{ x: 5, z: 4, rot: 0, top: 3 }] });
  const p = new Player({ x: 5, z: 4.5 });
  assert.ok(ladderAt(lvl, p));
  assert.equal(ladderAt(lvl, { x: 8, z: 4.5, y: 0 }), null, 'à côté');
  run(p, lvl, 0.5, ['forward']);
  assert.ok(p.onLadder && p.y > 1, `monte : ${p.y.toFixed(2)}`);
  run(p, lvl, 1.5, ['forward']);
  assert.ok(p.y >= 3 - 0.01 && p.z < 4, `sur la plateforme : y ${p.y.toFixed(2)}, z ${p.z.toFixed(2)}`);
  const q = new Player({ x: 5, z: 4.5 });
  run(q, lvl, 0.4, ['forward']);
  run(q, lvl, 0.1, ['jump', 'back']);
  run(q, lvl, 1, ['back']);
  assert.ok(q.y < 0.1, 'décroché, retombé');
});

import { reachable, loadForTest, has } from './reach.js';
test('outil d\'accessibilité : conduits bas et échelles comptés', () => {
  const t = loadForTest({ cell: 2, rows: ['#######', '#hh#..#', '#..v..#', '#.....#', '#######'], legend: { v: { floor: 0, ceil: 0.7 }, h: { floor: 3, ceil: 6.5 } },
    ladders: [{ x: 3, z: 4, rot: 0, top: 3 }] });
  const r = reachable(t, { x: 9, z: 7 });
  assert.ok(has(r, t.lvl, 7, 5), 'conduit');
  assert.ok(has(r, t.lvl, 3, 3), 'plateforme par l\'échelle');
});

import { LEVELS } from '../js/levels/index.js';
import { cellAt } from '../js/level.js';
test('niveaux : chaque échelle mène à une plateforme, sous un plafond assez haut pour y grimper', () => {
  for (const def of LEVELS) {
    const lvl = parseLevel(def);
    for (const l of def.ladders || []) {
      const nx = Math.sin(l.rot ?? 0), nz = Math.cos(l.rot ?? 0), c = lvl.cell;
      const base = cellAt(lvl, Math.floor((l.x + nx * 0.5) / c), Math.floor((l.z + nz * 0.5) / c));
      const top = cellAt(lvl, Math.floor((l.x - nx * 0.5) / c), Math.floor((l.z - nz * 0.5) / c));
      assert.ok(!base.solid && Math.abs(top.floor - l.top) < 0.3, `${def.id} : échelle (${l.x}, ${l.z}) vers une plateforme à ${l.top} m`);
      assert.ok(base.ceil >= l.top + 1.8, `${def.id} : plafond trop bas devant l'échelle (${l.x}, ${l.z})`);
    }
  }
});
