import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROBOT_LOOT, STASH_LOOT, rollLoot, isStash } from '../js/loot.js';
import { snapshot, restore } from '../js/save.js';

const seq = (...v) => { let k = 0; return () => v[k++ % v.length]; };
const start = { owned: new Set(['shotgun']), jetpack: false };
const full = { owned: new Set(['shotgun', 'machinegun', 'rocket']), jetpack: true };

test('butin des robots : la brute lâche toujours quelque chose, la mini-araignée rarement', () => {
  assert.equal(ROBOT_LOOT.brute.chance, 1);
  assert.ok(ROBOT_LOOT.melee.chance < ROBOT_LOOT.shooter.chance);
  assert.equal(rollLoot(ROBOT_LOOT.melee, start, seq(0.99)), null, 'tirage raté');
  assert.notEqual(rollLoot(ROBOT_LOOT.brute, start, seq(0.99, 0.5)), null);
});

test('butin : seulement des objets utiles (pas de balles sans mitrailleuse, pas de carburant sans jetpack)', () => {
  const seen = new Set();
  for (let k = 0; k < 400; k++) seen.add(rollLoot(STASH_LOOT, start, seq(0, k / 400)));
  assert.ok(!seen.has('bullets') && !seen.has('rockets') && !seen.has('fuel'), [...seen].join());
  assert.ok(seen.has('shells') && seen.has('health'));
  const seen2 = new Set();
  for (let k = 0; k < 400; k++) seen2.add(rollLoot(STASH_LOOT, full, seq(0, k / 400)));
  for (const t of ['bullets', 'rockets', 'fuel', 'armor', 'medkit']) assert.ok(seen2.has(t), t);
});

test('cachettes : poubelles, cartons et bennes', () => {
  assert.equal(isStash('assets/furniture/trashcan.json'), true);
  assert.equal(isStash('assets/furniture/cardboardBoxClosed.json'), true);
  assert.equal(isStash('assets/urban/detail-dumpster-closed.json'), true);
  assert.equal(isStash('assets/furniture/desk.json'), false);
});

test('sauvegarde : objets lâchés non ramassés et cachettes fouillées', () => {
  const g = {
    def: { id: 'x' }, player: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, keys: new Set(), jetpack: { owned: false, fuel: 0 } },
    stats: { health: 100, armor: 0 }, weapons: { owned: new Set(['shotgun']), ammo: {}, current: 'shotgun' },
    world: { doors: [], lifts: [], keys: [], switches: [], secrets: [], teleports: [], changes: [], replay() {} },
    triggers: { list: [], picked: new Set(), pickup() {} }, enemies: [], barrels: [],
    pickups: [{ type: 'health', x: 1, z: 2, taken: false, dropped: true }, { type: 'shells', x: 3, z: 4, taken: true, dropped: true }],
    usables: [{ x: 5, z: 6, use: { stash: true }, searched: true }, { x: 7, z: 8, use: { stash: true }, searched: false }],
  };
  const d = JSON.parse(JSON.stringify(snapshot(g)));
  assert.deepEqual(d.drops, [{ type: 'health', x: 1, z: 2 }]);
  const g2 = { ...g, pickups: [], usables: g.usables.map(u => ({ ...u, searched: false })) };
  const spawned = [];
  restore(g2, d, { spawnPickup: (t, x, z) => spawned.push([t, x, z]) });
  assert.deepEqual(spawned, [['health', 1, 2]]);
  assert.deepEqual(g2.usables.map(u => u.searched), [true, false]);
});

test('frigo : souvent de quoi se soigner, rien d\'autre', async () => {
  const { FRIDGE_LOOT } = await import('../js/loot.js');
  assert.ok(FRIDGE_LOOT.chance >= 0.6);
  for (let k = 0; k < 50; k++) assert.ok(['health', 'medkit', null].includes(rollLoot(FRIDGE_LOOT, full, seq(0, k / 50))));
});
