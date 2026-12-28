import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AIDES, Aides } from '../js/aides.js';
import { ACTIONS } from '../js/bindings.js';
const memoire = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const rien = () => false;

test('T72 : chaque aide cite une commande qui existe', () => {
  for (const [id, a] of Object.entries(AIDES)) { assert.equal(a.actions.length, a.text.length, id); for (const x of a.actions) assert.ok(a.tactile || ACTIONS.some(y => y.id === x), id + ' : ' + x); }
});
test('T72 : l\'aide reste devant la porte, disparaît une fois le geste fait, et ne revient plus', () => {
  const s = memoire(), a = new Aides(s);
  assert.equal(a.update(0.1, 'door', rien), 'door');
  assert.equal(a.update(9, 'door', rien), 'door', 'toujours devant');
  assert.equal(a.update(0.1, 'door', x => x === 'use'), null);
  assert.equal(new Aides(s).update(0.1, 'door', rien), null, 'mémorisé');
});
test('T72 : trois affichages au plus ; les objets ramassés attendent leur tour', () => {
  const a = new Aides(memoire());
  for (let k = 0; k < 3; k++) { assert.equal(a.update(0.1, 'kick', rien), 'kick'); a.update(5, null, rien); }
  assert.equal(a.update(0.1, 'kick', rien), null);
  a.offer('holo'); a.offer('stim'); a.offer('holo');
  assert.equal(a.update(0.1, null, rien), 'holo');
  assert.equal(a.update(6, null, rien), 'stim');
});
