// T57 — mines posées au sol (proximité) et grenades en arme (touche 0, lancer dosé)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mines, MINE } from '../js/mines.js';
import { Weapons, WEAPONS, throwPower, ORDER } from '../js/weapons.js';
import { parseLevel } from '../js/level.js';

const lvl = parseLevel({ cell: 2, rows: ['#####', '#...#', '#...#', '#####'] });
const body = (x, z, y = 0, h = 1.8) => ({ x, z, y, radius: 0.4, height: h });

test('mine au sol : armée après un délai, saute quand un robot passe à côté, pas pour un drone haut perché', () => {
  const m = new Mines();
  const mine = m.place(lvl, { x: 5, y: 0, z: 3 }, { x: 0, y: 1, z: 0 });
  assert.equal(mine.floor, true);
  assert.equal(mine.len, 0, 'pas de rayon');
  assert.deepEqual(m.update(0.1, [body(5.3, 3)]), [], 'pas encore armée');
  m.update(MINE.arm, []);
  assert.deepEqual(m.update(0.05, [body(5, 3 + MINE.prox + 0.6)]), [], 'trop loin');
  assert.deepEqual(m.update(0.05, [body(5, 3, 3, 1)]), [], 'drone au-dessus');
  assert.deepEqual(m.update(0.05, [{ ...body(5, 3), jack: true }]), [], 'Jack ne déclenche pas sa propre mine au sol');
  m.update(0.01, [body(5, 3 + MINE.prox - 0.1)]);
  assert.equal(m.update(MINE.delay + 0.01, []).length, 1, 'explosion');
});

test('mine au mur : inchangée (rayon laser)', () => {
  const m = new Mines();
  const mine = m.place(lvl, { x: 2, y: 1, z: 3 }, { x: 1, y: 0, z: 0 });
  assert.ok(!mine.floor && mine.len > 2);
});

test('grenades en arme : touche 0, munitions = grenades, pas dans la sauvegarde des munitions', () => {
  const w = new Weapons();
  assert.equal(WEAPONS.grenade.slot, 0);
  assert.ok(!ORDER.includes('grenade'), 'hors de la molette (on y va avec 0)');
  assert.ok(w.select('grenade'));
  assert.equal(w.current, 'grenade');
  assert.equal(w.ammo.grenade, 2);
  assert.ok(!('grenade' in JSON.parse(JSON.stringify(w.ammo))), 'déjà sauvegardées à part (grenades)');
  w.grenades = 0;
  assert.ok(w.empty);
  w.select('shotgun');
  assert.equal(w.select('grenade'), false, 'plus de grenades : on ne la prend pas en main');
  w.grenades = 3;
  assert.ok(w.select('grenade'));
});

test('lancer dosé : un clic bref lance près, un appui long plus loin (plafonné)', () => {
  assert.ok(throwPower(0) < 0.75);
  assert.ok(throwPower(0.5) > throwPower(0.1));
  assert.equal(throwPower(1), throwPower(5));
  assert.ok(throwPower(1) > 1.2 && throwPower(1) < 1.5);
});
