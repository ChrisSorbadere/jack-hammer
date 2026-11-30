import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newStats, applyDamage, ARMOR_ABSORB } from '../js/stats.js';

test('nouvelle partie : 100 de santé, pas d\'armure', () => {
  assert.deepEqual(newStats(), { health: 100, armor: 0, maxHealth: 100 });
});

test('sans armure, la santé encaisse tout', () => {
  const s = newStats();
  const r = applyDamage(s, 30);
  assert.equal(s.health, 70); assert.equal(r.dead, false);
});

test('l\'armure absorbe une part des dégâts puis s\'épuise', () => {
  const s = { ...newStats(), armor: 10 };
  applyDamage(s, 20);                       // armure prend 20 × ARMOR_ABSORB, limité à 10
  const absorbed = Math.min(10, Math.round(20 * ARMOR_ABSORB));
  assert.equal(s.armor, 10 - absorbed);
  assert.equal(s.health, 100 - (20 - absorbed));
  applyDamage(s, 20);
  assert.equal(s.armor, 0);
});

test('mort à 0, jamais négatif', () => {
  const s = newStats();
  const r = applyDamage(s, 250);
  assert.equal(s.health, 0); assert.equal(r.dead, true);
  assert.equal(applyDamage(s, 10).dead, true);
});
