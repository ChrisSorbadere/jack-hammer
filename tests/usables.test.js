import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findUsable, useProp } from '../js/usables.js';

const P = (x, z, yaw) => ({ x, z, y: 0, yaw });
const distrib = () => ({ x: 0, z: -2, use: { heal: 10, max: 3, say: 'Ahh.' }, uses: 0, last: -99 });

test('objet utilisable : seulement devant soi et à portée', () => {
  const list = [distrib()];
  assert.equal(findUsable(list, P(0, 0, 0)), list[0], 'devant (yaw 0 = vers -Z)');
  assert.equal(findUsable(list, P(0, 0, Math.PI)), null, 'dans le dos');
  assert.equal(findUsable(list, P(0, 4, 0)), null, 'trop loin');
});

test('distributeur : +10 de santé, 3 fois au plus, pas au-delà de 100, pause entre deux', () => {
  const d = distrib(), stats = { health: 50 };
  assert.deepEqual(useProp(d, stats, 0), { healed: 10, say: 'Ahh.' });
  assert.equal(stats.health, 60);
  assert.equal(useProp(d, stats, 0.3), null, 'trop vite');
  useProp(d, stats, 2); useProp(d, stats, 4);
  assert.equal(stats.health, 80);
  assert.match(useProp(d, stats, 6).say, /vide/i, 'épuisé');
  const full = distrib(); const s2 = { health: 95 };
  useProp(full, s2, 0);
  assert.equal(s2.health, 100);
});

test('écran : s\'allume et s\'éteint', () => {
  const tv = { x: 0, z: -1.5, use: { screen: true }, uses: 0, last: -99, on: false };
  assert.deepEqual(useProp(tv, { health: 100 }, 0), { screen: true });
  assert.equal(tv.on, true);
  useProp(tv, { health: 100 }, 1);
  assert.equal(tv.on, false);
});

test('boîte à musique : joue son son à chaque usage (avec une pause), sans limite', () => {
  const box = { x: 0, z: -1.5, use: { sound: 'musicbox', say: 'Tinkle.' }, uses: 0, last: -99, on: false };
  assert.deepEqual(useProp(box, { health: 100 }, 0), { sound: 'musicbox', say: 'Tinkle.' });
  assert.equal(useProp(box, { health: 100 }, 0.5), null, 'trop vite');
  assert.deepEqual(useProp(box, { health: 100 }, 5), { sound: 'musicbox', say: 'Tinkle.' });
});

test('cachette (poubelle, carton) : on la fouille une fois', () => {
  const bin = { x: 0, z: -1.2, use: { stash: true }, uses: 0, last: -99, searched: false };
  assert.deepEqual(useProp(bin, { health: 100 }, 0), { stash: true });
  assert.equal(bin.searched, true);
  assert.match(useProp(bin, { health: 100 }, 5).say, /déjà fouillé/i);
});

test('meuble à portes (frigo, placard) : E ouvre puis ferme ; la 1re ouverture révèle le contenu', () => {
  const fridge = { x: 0, z: -1.2, use: { doors: true }, uses: 0, last: -99, on: false, searched: false };
  assert.deepEqual(useProp(fridge, { health: 100 }, 0), { doors: true, opened: true, first: true });
  assert.deepEqual(useProp(fridge, { health: 100 }, 2), { doors: true, opened: false });
  assert.deepEqual(useProp(fridge, { health: 100 }, 4), { doors: true, opened: true });
  // un frigo « bière fraîche » soigne quand on l'ouvre
  const bar = { x: 0, z: -1.2, use: { doors: true, heal: 10, max: 2, say: 'Cold.' }, uses: 0, last: -99, on: false, searched: false };
  const st = { health: 50 };
  assert.deepEqual(useProp(bar, st, 0), { doors: true, opened: true, first: true, healed: 10, say: 'Cold.' });
  assert.equal(st.health, 60);
  assert.deepEqual(useProp(bar, st, 2), { doors: true, opened: false });
});
