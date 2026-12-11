// T42 — combat qui se nourrit de lui-même : robot sonné, exécution, butin selon la façon de tuer
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Enemy } from '../js/enemies.js';
import { parseLevel } from '../js/level.js';
import { Projectiles } from '../js/projectiles.js';
import { STAGGER, canStagger, checkStagger, canExecute, executionHeal, killBonus, DRILL_LOOT } from '../js/feeding.js';
import { rollLoot } from '../js/loot.js';
import { applyPickup } from '../js/pickups.js';

const make = (type, o = {}) => { const obj = new THREE.Object3D(); return new Enemy({ name: type, obj, type, health: 100, radius: 0.5, height: 1.5, ...o }); };

test('sous 20 % de vie, le soldat chancelle (une seule fois) ; pas les chefs ni les drones', () => {
  const e = make('soldier');
  e.hit(70);
  assert.ok(!(e.stagger > 0), 'encore solide à 30 %');
  e.hit(15);
  assert.equal(e.stagger, STAGGER.time);
  assert.ok(e.justStaggered);
  assert.ok(canExecute(e, 'kick') && canExecute(e, 'melee') && !canExecute(e, 'drill'));
  e.stagger = 0; e.health = 100; e.hit(90);
  assert.ok(!(e.stagger > 0), 'une seule fois par robot');
  for (const t of ['boss1', 'drone', 'kamikaze', 'medic']) { const b = make(t); b.hit(85); assert.ok(!(b.stagger > 0), t); }
  assert.ok(!canStagger(make(null)));
});

test('sonné, il ne fait rien pendant quelques secondes puis reprend', () => {
  const lvl = parseLevel({ cell: 2, rows: ['########', '#......#', '#......#', '########'] });
  const e = make('soldier'); e.x = 9; e.z = 3; e.obj.position.set(9, 0, 3);
  const player = { x: 3, y: 0, z: 3 };
  let shots = 0;
  const ctx = { lvl, player, projectiles: new Projectiles(), others: [e], hurt() {}, onEvent() {}, onShot: () => shots++ };
  e.wake(player); e.react = 0;
  e.health = 15; checkStagger(e);
  for (let k = 0; k < 60 * 3; k++) e.think(1 / 60, ctx);
  assert.equal(shots, 0, 'pas de tir quand il est sonné');
  for (let k = 0; k < 60 * 4; k++) e.think(1 / 60, ctx);
  assert.equal(e.stagger, 0);
  assert.ok(shots > 0, 'il reprend le combat');
});

test('exécution : santé selon le gabarit ; butin bonus du marteau-piqueur et du robot brisé', () => {
  assert.ok(executionHeal(make('brute')) > executionHeal(make('soldier')));
  assert.ok(executionHeal(make('soldier')) > executionHeal(make('crawler')));
  const owned = new Set(['shotgun', 'pistol']);
  const roll = spec => rollLoot(spec, { owned, jetpack: false });
  const ammo = killBonus('drill', roll);
  assert.equal(ammo.length, 2);
  for (const t of ammo) assert.ok(['shells', 'grenades'].includes(t), t);     // seulement des munitions utiles
  assert.deepEqual(killBonus('shatter', roll), ['shard', 'shard', 'shard']);
  assert.deepEqual(killBonus('shotgun', roll), []);
  assert.ok(DRILL_LOOT.table.length > 3);
  const stats = { health: 50, maxHealth: 100, armor: 95 };
  assert.ok(applyPickup('shard', stats, null).taken);
  assert.equal(stats.armor, 100);
  assert.ok(!applyPickup('shard', stats, null).taken, 'armure pleine : reste au sol');
});
