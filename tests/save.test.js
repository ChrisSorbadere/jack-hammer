import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel, cellAt } from '../js/level.js';
import { World } from '../js/world.js';
import { Weapons } from '../js/weapons.js';
import { Triggers } from '../js/triggers.js';
import { newStats } from '../js/stats.js';
import { snapshot, restore, SaveSlots, carryOf, AutoSave } from '../js/save.js';

const def = {
  id: 'essai', name: 'Essai', cell: 2,
  rows: ['#######', '#..D.X#', '#..#..#', '#######'],
  legend: { D: { floor: 0, ceil: 3, door: {} }, X: { solid: true, breakable: { floor: 0, ceil: 3 } } },
  keys: [{ color: 'red', x: 3, z: 3 }],
  switches: [{ id: 's', x: 2.5, z: 5 }],
  triggers: [{ id: 'a', when: { switches: ['s'] }, do: [{ say: 'x' }] }],
};
function game() {
  const level = parseLevel(def), world = new World(level);
  const player = { x: 3, z: 3, y: 0, yaw: 1, pitch: 0.1, keys: new Set(), jetpack: { owned: false, active: false, fuel: 0 } };
  const enemy = (name, x) => ({ name, x, z: 3, y: 0, health: 60, dead: false, hidden: false, state: 'idle', obj: { position: { x, z: 3, y: 0 }, visible: true } });
  return { def, level, world, player, stats: newStats(), weapons: new Weapons(), triggers: new Triggers(def.triggers, 2),
    enemies: [enemy('a', 9), enemy('b', 11)], pickups: [{ type: 'shells', x: 5, z: 5, taken: false, mesh: { visible: true } }], barrels: [{ x: 8, z: 5, dead: false, obj: { visible: true } }],
    difficulty: 'normal', time: 12.5, kills: 0 };
}

test('instantané puis restauration : même endroit, santé, armes, monde', () => {
  const g = game();
  g.player.x = 7.5; g.player.keys.add('red'); g.player.jetpack = { owned: true, active: true, fuel: 42 };
  g.stats.health = 37; g.stats.armor = 20;
  g.weapons.give('rocket', 5); g.weapons.select('rocket'); g.weapons.ammo.shotgun = 3;
  g.world.doors[0].open = 1; g.world.doors[0].target = 1; g.world.keys[0].taken = true; g.world.switches[0].on = true;
  g.world.breakAt({ x: 11, z: 3 }, 1);
  g.triggers.update(0.1, { player: g.player, world: g.world, enemies: [] });
  g.enemies[0].dead = true; g.enemies[1].health = 15; g.enemies[1].x = 10; g.enemies[1].state = 'chase';
  g.pickups[0].taken = true; g.barrels[0].dead = true;
  const data = JSON.parse(JSON.stringify(snapshot(g)));
  assert.equal(data.level, 'essai');

  const h = game(), calls = [];
  restore(h, data, { killEnemy: e => calls.push('kill ' + e.name), wakeEnemy: e => calls.push('wake ' + e.name) });
  assert.equal(h.player.x, 7.5);
  assert.equal(h.player.yaw, 1);
  assert.ok(h.player.keys.has('red'));
  assert.deepEqual(h.player.jetpack, { owned: true, active: false, fuel: 42 });
  assert.deepEqual([h.stats.health, h.stats.armor], [37, 20]);
  assert.equal(h.weapons.current, 'rocket');
  assert.ok(h.weapons.owned.has('rocket'));
  assert.equal(h.weapons.ammo.shotgun, 3);
  assert.equal(h.world.doors[0].open, 1);
  assert.equal(h.world.keys[0].taken, true);
  assert.equal(h.world.switches[0].on, true);
  assert.equal(cellAt(h.level, 5, 1).solid, false, 'mur cassé rejoué');
  assert.equal(h.triggers.list[0].done, true, 'déclencheur déjà passé');
  assert.deepEqual(calls, ['kill a', 'wake b']);
  assert.equal(h.enemies[1].health, 15);
  assert.equal(h.enemies[1].obj.position.x, 10);
  assert.equal(h.pickups[0].taken, true);
  assert.equal(h.pickups[0].mesh.visible, false);
  assert.equal(h.barrels[0].dead, true);
  assert.equal(h.time, 12.5);
});

test('emplacements : 5 + rapide + automatique, le plus récent, données abîmées ignorées', () => {
  const mem = new Map();
  const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) };
  const s = new SaveSlots(storage);
  assert.equal(s.list().length, 7);
  assert.equal(s.latest(), null);
  s.write(2, { level: 'essai', player: {}, stats: { health: 50 } }, 'Rue', 1000);
  s.write('quick', { level: 'essai', player: {}, stats: { health: 80 } }, 'Rue', 2000);
  assert.equal(s.list().find(x => x.slot === 2).label, 'Rue');
  assert.equal(s.latest().slot, 'quick');
  assert.equal(s.read(2).stats.health, 50);
  mem.set('jh-save-3', '{abîmé');
  assert.equal(s.read(3), null);
  assert.equal(s.list().find(x => x.slot === 3).empty, true);
});

test('T31 — grenades sauvegardées ; une ancienne sauvegarde (sans pistolet ni grenades) reçoit le pistolet', () => {
  const g = game();
  g.weapons.grenades = 5; g.weapons.select('pistol');
  const data = JSON.parse(JSON.stringify(snapshot(g)));
  const h = game();
  restore(h, data);
  assert.equal(h.weapons.grenades, 5);
  assert.equal(h.weapons.current, 'pistol');
  const old = JSON.parse(JSON.stringify(snapshot(game())));
  old.weapons = { owned: ['shotgun'], ammo: { shotgun: 10, machinegun: 0, rocket: 0 }, current: 'shotgun' };
  const k = game(); k.weapons.owned = new Set(['shotgun']);
  restore(k, old);
  assert.ok(k.weapons.owned.has('pistol'));
  assert.equal(k.weapons.grenades, 2);
});

test('T32 — décor cassé sauvegardé puis rejoué au chargement', () => {
  const g = game();
  g.broken = { glass: new Set([3]), lights: new Set([0, 2]), fixtures: new Set(), mirrors: new Set([0]) };
  const data = JSON.parse(JSON.stringify(snapshot(g)));
  const calls = [];
  restore(game(), data, { broken: (kind, k) => calls.push(kind + k) });
  assert.deepEqual(calls.sort(), ['glass3', 'lights0', 'lights2', 'mirrors0']);
});

test('T34 — charges et mines posées sauvegardées, détonateur en main', async () => {
  const { Grenades } = await import('../js/grenades.js');
  const { Mines } = await import('../js/mines.js');
  const g = game(); g.charges = new Grenades({ contact: false }); g.mines = new Mines();
  g.charges.list.push({ x: 3, y: 0.09, z: 3, vx: 0, vy: 0, vz: 0, t: Infinity, spin: 0, rest: true });
  g.mines.list.push({ x: 5, y: 1, z: 2.06, nx: 0, nz: 1, len: 3, arm: 0, fuse: -1 });
  g.weapons.give('charge', 2); g.weapons.select('charge'); g.weapons.detonator = true;
  const data = JSON.parse(JSON.stringify(snapshot(g)));
  const h = game(); h.charges = new Grenades({ contact: false }); h.mines = new Mines();
  restore(h, data);
  assert.equal(h.charges.list.length, 1); assert.equal(h.charges.list[0].t, Infinity);
  assert.deepEqual([h.mines.list[0].len, h.mines.list[0].fuse], [3, -1]);
  assert.ok(h.weapons.detonator);
});

test('T68 : équipement de l\'entrée — lu dans la sauvegarde, déduit des anciennes', () => {
  const vieux = { level: 'metro', stats: { health: 4, armor: 10 }, weapons: { owned: ['shotgun', 'machinegun'], ammo: { machinegun: 9 }, current: 'machinegun', grenades: 1 }, player: { jetpack: { owned: true, fuel: 50 } } };
  const c = carryOf(vieux);
  assert.deepEqual(c.owned, ['shotgun', 'machinegun']); assert.equal(c.health, 100);
  assert.equal(carryOf({ ...vieux, level: 'centre-ville' }), null, 'premier niveau : équipement de base');
  assert.equal(carryOf({ ...vieux, carry: null }), null);
  assert.deepEqual(carryOf({ ...vieux, carry: { health: 30 } }), { health: 30 });
});

test('T69 : sauvegarde automatique au changement de zone, seulement au calme ; stockage plein signalé', () => {
  const a = new AutoSave(20), oui = () => true, non = () => false;
  assert.equal(a.update(1, 'rue', oui), false, 'première zone : déjà sauvegardée au départ');
  assert.equal(a.update(1, 'toits', non), false, 'danger : on attend');
  assert.equal(a.update(1, 'toits', oui), true, 'dès que c\'est calme');
  assert.equal(a.update(1, 'rue', oui), false, 'pas deux de suite');
  assert.equal(a.update(20, 'rue', oui), true);
  assert.equal(a.update(99, 'rue', oui), false);
  const s = new SaveSlots({ getItem: () => null, setItem: () => { throw new Error('plein'); } });
  assert.equal(s.write('auto', {}, 'x'), false);
});
