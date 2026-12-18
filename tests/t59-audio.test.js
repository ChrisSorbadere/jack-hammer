// T59 — lot audio de Chris (18/12) : musiques en couches calme / combat, ambiances de ville, vrais bruitages
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { layersFor, combatState } from '../js/music.js';
import { AMBIENCES } from '../js/sfx.js';
import { LEVELS } from '../js/levels/index.js';

const list = new Set(JSON.parse(readFileSync(new URL('../assets/music/index.json', import.meta.url))));

test('chaque musique listée a son fichier ; chaque niveau de la campagne a une musique qui existe', () => {
  for (const n of list) assert.ok(existsSync(new URL(`../assets/music/${n}.mp3`, import.meta.url)), n);
  for (const n of ['title', 'victory', 'ville', 'metro', 'spatioport', 'vaisseau', 'boss']) assert.ok(list.has(n), n);
  for (const l of LEVELS) if (l.id !== 'rue-essai') assert.ok(list.has(l.music), `${l.id} : musique « ${l.music} »`);
});
test('couches : version calme jouée avec la pleine quand elle existe ; la victoire ne boucle pas', () => {
  assert.deepEqual(layersFor('ville', list), { full: 'ville', calm: 'ville_calme', loop: true });
  assert.deepEqual(layersFor('boss', list), { full: 'boss', calm: null, loop: true });
  assert.equal(layersFor('victory', list).loop, false);
  assert.equal(layersFor('inconnue', list), null);
  assert.equal(layersFor(null, list), null);
});
test('combat : un robot en chasse proche lance la version pleine ; on y reste 5 s après le dernier', () => {
  const p = { x: 0, z: 0 };
  const idle = [{ x: 5, z: 0, state: 'idle', dead: false }];
  const hunt = [{ x: 5, z: 0, state: 'chase', dead: false }];
  let s = combatState(idle, p, null, 0.1); assert.equal(s.on, false);
  s = combatState(hunt, p, s, 0.1); assert.equal(s.on, true);
  s = combatState(idle, p, s, 4); assert.equal(s.on, true, 'encore en combat');
  s = combatState(idle, p, s, 1.5); assert.equal(s.on, false);
  assert.equal(combatState([{ x: 80, z: 0, state: 'chase' }], p, null, 0.1).on, false, 'trop loin');
  assert.equal(combatState([{ x: 5, z: 0, state: 'chase', dead: true }], p, null, 0.1).on, false, 'mort');
});
test('ambiances de ville du 18/12 disponibles, chacune avec son fichier', () => {
  for (const k of ['out', 'in', 'chantier', 'toits', 'rue_combat', 'ruelle', 'place', 'commerce', 'bar', 'nuit']) {
    assert.ok(k in AMBIENCES, k);
    assert.ok(existsSync(new URL(`../assets/sfx/amb_${k}.mp3`, import.meta.url)), k);
  }
});
test('les 22 bruitages autrefois synthétisés ont un fichier et une entrée dans la banque', () => {
  const src = readFileSync(new URL('../js/sfx.js', import.meta.url), 'utf8');
  for (const n of ['flush', 'water', 'glass', 'can', 'bleep', 'buzz', 'powerdown', 'powerup', 'torch', 'heal', 'creak', 'clank', 'groan', 'drip', 'steps', 'windup', 'beep', 'shrink', 'freeze', 'drill', 'zap', 'death']) {
    assert.ok(existsSync(new URL(`../assets/sfx/${n}.mp3`, import.meta.url)), n);
    assert.match(src, new RegExp(`\\n  ${n}: \\{ files: \\['${n}'\\]`), n);
  }
});
