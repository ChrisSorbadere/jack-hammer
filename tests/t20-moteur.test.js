// T20 — ce que le combat final ajoute au moteur : déclencheur à la phase du chef, chef protégé par des générateurs,
// type du commandant (final), lampe hexagonale, épilogue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Triggers } from '../js/triggers.js';
import { Enemy, TYPES, guardOn } from '../js/enemies.js';
import { LAMPES } from '../js/habillage.js';
import { ENDING } from '../js/story.js';
import { killEvents } from '../js/voice.js';

test('déclencheur « phase » : seulement quand un chef en vie atteint la phase demandée', () => {
  const t = new Triggers([{ id: 'p2', when: { phase: 2 }, do: [{ spawn: 'a' }] }, { id: 'p3', when: { phase: 3 }, do: [{ spawn: 'b' }] }]);
  const boss = { type: { boss: 'Chef' }, dead: false, hidden: false, phase: 1 }, petit = { type: { speed: 1 }, dead: false, phase: 3 };
  const ctx = { player: { x: 0, z: 0 }, enemies: [boss, petit] };
  assert.deepEqual(t.update(0.1, ctx), []);
  boss.phase = 2;
  assert.deepEqual(t.update(0.1, ctx), [{ spawn: 'a' }]);
  boss.phase = 3; boss.hidden = true;
  assert.deepEqual(t.update(0.1, ctx), [], 'chef caché : rien');
  boss.hidden = false;
  assert.deepEqual(t.update(0.1, ctx), [{ spawn: 'b' }]);
  boss.dead = true;
  assert.deepEqual(new Triggers([{ when: { phase: 2 }, do: [{ say: 'x' }] }]).update(0.1, ctx), [], 'chef détruit : rien');
});

test('chef protégé : aucun dégât tant qu\'un générateur tient, puis dégâts normaux', () => {
  const sw = [{ id: 'g1', on: true }, { id: 'g2', on: false }];
  assert.equal(guardOn({ guard: ['g1', 'g2'] }, sw), true);
  assert.equal(guardOn({ guard: ['g1'] }, sw), false);
  assert.equal(guardOn({}, sw), false);
  assert.equal(guardOn({ guard: ['inconnu'] }, sw), true, 'un générateur absent protège encore (faute de niveau visible)');
  const e = { guarded: true, health: 100, dead: false, flash: 0 };
  assert.equal(Enemy.prototype.hit.call(e, 60), 'hit');
  assert.equal(e.health, 100); assert.ok(e.justGuarded);
  assert.equal(Enemy.prototype.freeze.call({ guarded: true, type: { boss: 'x' } }, 5), false, 'pas de gel sous le bouclier');
});

test('commandant : chef final, plus coriace que le garde du commandant', () => {
  const C = TYPES.commandant, G = TYPES.boss4;
  assert.ok(C.boss && C.final);
  assert.equal(C.kind, 'brute');
  assert.ok(C.volley >= G.volley && C.damage >= G.damage && C.sight >= G.sight);
  assert.deepEqual(killEvents(C), ['finalDown']);
  assert.ok(LAMPES.hexa?.d && LAMPES.hexa.seg === 6);
  assert.ok(ENDING.title && ENDING.text.length > 40);
});
