import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTIES, difficulty, keepEnemy, enemyHealth } from '../js/difficulty.js';

test('trois niveaux de difficulté, Normal par défaut', () => {
  assert.deepEqual(Object.keys(DIFFICULTIES), ['easy', 'normal', 'brutal']);
  assert.equal(difficulty('inconnu').id, 'normal');
  assert.equal(difficulty('brutal').label, 'Brutal');
});

test('Facile et Brutal diffèrent nettement : dégâts subis et nombre de robots', () => {
  const e = difficulty('easy'), b = difficulty('brutal');
  assert.ok(b.damage / e.damage >= 3);
  const robots = [{}, { skill: 'normal' }, { skill: 'brutal' }, { skill: 'brutal' }, {}];
  assert.equal(robots.filter(r => keepEnemy(r, 'easy')).length, 2);
  assert.equal(robots.filter(r => keepEnemy(r, 'normal')).length, 3);
  assert.equal(robots.filter(r => keepEnemy(r, 'brutal')).length, 5);
  assert.ok(enemyHealth(60, 'brutal') > enemyHealth(60, 'easy'));
  assert.equal(enemyHealth(60, 'normal'), 60);
});
