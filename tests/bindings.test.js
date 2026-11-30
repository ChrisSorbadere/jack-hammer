import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, defaultBindings, assign, actionsFor, keyLabel, loadBindings, saveBindings } from '../js/bindings.js';

test('chaque action a deux emplacements et des touches par défaut', () => {
  const b = defaultBindings();
  for (const a of ACTIONS) assert.equal(b[a.id].length, 2, a.id);
  assert.deepEqual(b.forward, ['KeyW', 'ArrowUp']);
  assert.deepEqual(b.use, ['KeyE', null]);
});

test('assigner une touche libre', () => {
  const b = defaultBindings();
  const r = assign(b, 'jump', 1, 'KeyJ');
  assert.deepEqual(b.jump, ['Space', 'KeyJ']);
  assert.equal(r.removedFrom, null);
});

test('une touche déjà prise est retirée de l\'autre action', () => {
  const b = defaultBindings();
  const r = assign(b, 'use', 0, 'Space');
  assert.deepEqual(b.use, ['Space', null]);
  assert.deepEqual(b.jump, [null, null]);
  assert.equal(r.removedFrom, 'jump');
});

test('Échap est réservée, null efface', () => {
  const b = defaultBindings();
  assert.throws(() => assign(b, 'use', 0, 'Escape'));
  assign(b, 'use', 0, null);
  assert.deepEqual(b.use, [null, null]);
});

test('actionsFor retrouve les actions d\'une touche', () => {
  const b = defaultBindings();
  assert.deepEqual(actionsFor(b, 'KeyE'), ['use']);
  assert.deepEqual(actionsFor(b, 'KeyZ'), []);
});

test('libellés : disposition du clavier si connue, sinon nom lisible', () => {
  const azerty = new Map([['KeyW', 'z'], ['KeyA', 'q']]);
  assert.equal(keyLabel('KeyW', azerty), 'Z');
  assert.equal(keyLabel('KeyW'), 'W');
  assert.equal(keyLabel('Space'), 'Espace');
  assert.equal(keyLabel('ShiftLeft'), 'Maj gauche');
  assert.equal(keyLabel('ArrowUp'), '↑');
  assert.equal(keyLabel('Mouse0'), 'Clic gauche');
  assert.equal(keyLabel('Digit1'), '1');
  assert.equal(keyLabel(null), '—');
});

test('sauvegarde et rechargement, données abîmées ignorées', () => {
  const store = new Map();
  const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const b = defaultBindings(); assign(b, 'jump', 0, 'KeyJ');
  saveBindings(b, storage);
  assert.deepEqual(loadBindings(storage).jump, ['KeyJ', null]);
  store.set('jh-keys', '{pas du json');
  assert.deepEqual(loadBindings(storage), defaultBindings());
  store.set('jh-keys', JSON.stringify({ jump: ['KeyJ', 5], bidon: ['KeyX', null] }));
  const l = loadBindings(storage);
  assert.deepEqual(l.jump, ['KeyJ', null]);
  assert.equal(l.bidon, undefined);
  assert.deepEqual(l.forward, ['KeyW', 'ArrowUp']);
});
