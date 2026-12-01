import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel, cellAt } from '../js/level.js';
import { World } from '../js/world.js';
import { raycastLevel } from '../js/combat.js';
import { moveCircle } from '../js/physics.js';
import { snapshot, restore } from '../js/save.js';

const def = {
  cell: 2,
  rows: ['########', '#......#', '#..F...#', '#......#', '########'],
  legend: { F: { fake: true, wallTex: 'wall.png' } },
  teleports: [
    { id: 'a', x: 3, z: 3, to: [11, 7, Math.PI], oneWay: false },
    { id: 'b', x: 11, z: 3, to: [3, 7, 0], active: false },
  ],
  switches: [{ id: 'cible', x: 13.75, z: 5, shootable: true, hidden: true }],
};
const P = (x, z) => ({ x, z, y: 0, yaw: 0, keys: new Set() });

test('téléporteur : on arrive sur l\'autre plot sans repartir aussitôt ; retour possible ensuite', () => {
  const w = new World(parseLevel(def)), p = P(3, 3);
  let ev = w.update(0.1, p).filter(e => e.type === 'teleport');
  assert.equal(ev.length, 1);
  assert.deepEqual(ev[0].to, { x: 11, z: 7, yaw: Math.PI });
  p.x = 11; p.z = 7;                                      // le jeu déplace le joueur
  assert.equal(w.update(0.1, p).filter(e => e.type === 'teleport').length, 0, 'pas de ping-pong');
  p.x = 13; w.update(0.1, p);                             // il sort du plot…
  p.x = 11; ev = w.update(0.1, p).filter(e => e.type === 'teleport');   // …et revient dessus
  assert.deepEqual(ev[0]?.to, { x: 3, z: 3, yaw: 0 }, 'aller-retour');
});

test('téléporteur inactif jusqu\'à ce qu\'un déclencheur l\'allume', () => {
  const w = new World(parseLevel(def)), p = P(11, 3);
  assert.equal(w.update(0.1, p).filter(e => e.type === 'teleport').length, 0);
  w.act({ teleport: 'b', on: true }, p);
  p.x = 13; w.update(0.1, p); p.x = 11;
  assert.equal(w.update(0.1, p).filter(e => e.type === 'teleport').length, 1);
});

test('faux mur : on le traverse, mais il cache ce qu\'il y a derrière', () => {
  const l = parseLevel(def);
  assert.equal(cellAt(l, 3, 2).solid, false);
  assert.equal(cellAt(l, 3, 2).fake, true);
  const p = moveCircle(l, { x: 7, z: 3 }, 0, 3, 0.3, 0);
  assert.ok(p.z > 5.9, 'traversé : z=' + p.z);
  const h = raycastLevel(l, { x: 7, y: 1.5, z: 2.5 }, { x: 0, y: 0, z: 1 }, 10);
  assert.ok(h && Math.abs(h.dist - 1.5) < 0.2, 'la vue s\'arrête sur le faux mur');
});

test('interrupteur caché à abattre : un tir près de lui l\'actionne', () => {
  const w = new World(parseLevel(def));
  assert.equal(w.shootSwitch({ x: 10, y: 1.2, z: 5 }), false, 'trop loin');
  assert.equal(w.shootSwitch({ x: 13.8, y: 1.3, z: 5.1 }), true);
  assert.equal(w.switches[0].on, true);
  assert.equal(w.shootSwitch({ x: 13.8, y: 1.3, z: 5.1 }), false, 'reste allumé (plusieurs plombs)');
  assert.equal(w.switches[0].on, true);
  assert.match(w.use({ ...P(12.6, 5), yaw: -Math.PI / 2 }) ?? '', /tirer/i, 'E dessus : indice');
});

test('sauvegarde : téléporteurs allumés conservés', () => {
  const g = () => { const level = parseLevel(def); return { def, level, world: new World(level), player: { ...P(3, 7), pitch: 0, jetpack: { owned: false, fuel: 0 } },
    stats: { health: 100, armor: 0 }, weapons: { owned: new Set(['shotgun']), ammo: {}, current: 'shotgun' }, triggers: { list: [], picked: new Set(), pickup() {} }, enemies: [], pickups: [], barrels: [] }; };
  const a = g(); a.world.act({ teleport: 'b', on: true });
  const d = JSON.parse(JSON.stringify(snapshot(a)));
  const b = g(); restore(b, d);
  assert.equal(b.world.teleports.find(t => t.id === 'b').active, true);
});
