// T33 — bilan à médailles et objectif facultatif
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEDALS, bonusDone, available, earned, record, loadRecords, saveRecords } from '../js/medals.js';
import { summary } from '../js/summary.js';
import { LEVELS, CAMPAIGN, levelById } from '../js/levels/index.js';

const R = { kills: 10, total: 10, secretsFound: 2, secretsTotal: 3, time: 500, par: 600, bonus: { kind: 'barrels' }, bonusDone: true };

test('médailles : robots, secrets, temps, objectif facultatif', () => {
  assert.deepEqual(MEDALS.map(m => m.id), ['robots', 'secrets', 'time', 'bonus']);
  assert.deepEqual(earned(R), ['robots', 'time', 'bonus']);
  assert.deepEqual(earned({ ...R, kills: 9, time: 601, bonusDone: false, secretsFound: 3 }), ['secrets']);
});

test('médailles sans objet : pas proposées', () => {
  assert.deepEqual(available({ ...R, total: 0, par: 0, bonus: null }).map(m => m.id), ['secrets']);
  assert.deepEqual(earned({ ...R, total: 0, kills: 0, secretsTotal: 0, par: 0, bonus: null }), []);
});

test('objectif facultatif : bouches d\'incendie, caisses, lumières, déclencheur, groupe', () => {
  const def = { fixtures: [{ kind: 'hydrant' }, { kind: 'fountain' }, { kind: 'hydrant' }] };
  const g = { def, broken: { fixtures: new Set([0]) }, barrels: [{ dead: true }, { dead: false }], targets: [{ kind: 'light', dead: true }, { kind: 'hydrant', dead: false }],
    triggers: { list: [{ id: 'a', done: true }, { id: 'b', done: false }] }, enemies: [{ group: 'g', dead: true }, { group: 'g', dead: false }, { group: 'h', dead: true }] };
  assert.equal(bonusDone({ kind: 'hydrants' }, g), false);
  g.broken.fixtures.add(2);
  assert.equal(bonusDone({ kind: 'hydrants' }, g), true, 'la fontaine ne compte pas');
  assert.equal(bonusDone({ kind: 'barrels' }, g), false);
  g.barrels[1].dead = true;
  assert.equal(bonusDone({ kind: 'barrels' }, g), true);
  assert.equal(bonusDone({ kind: 'lights' }, g), true);
  assert.equal(bonusDone({ kind: 'trigger', id: 'a' }, g), true);
  assert.equal(bonusDone({ kind: 'trigger', id: 'b' }, g), false);
  assert.equal(bonusDone({ kind: 'group', group: 'h' }, g), true);
  assert.equal(bonusDone({ kind: 'group', group: 'g' }, g), false);
  assert.equal(bonusDone(null, g), false);
  assert.equal(bonusDone({ kind: 'barrels' }, { ...g, barrels: [] }), false, 'pas de caisse : pas d\'objectif atteint');
});

test('records : médailles cumulées d\'une partie à l\'autre, meilleur temps, nouveautés', () => {
  let r = record({}, 'n1', ['robots'], 700);
  assert.deepEqual(r.fresh, ['robots']); assert.equal(r.bestTime, false);
  r = record(r.all, 'n1', ['secrets', 'robots'], 650);
  assert.deepEqual(r.all.n1, { medals: ['robots', 'secrets'], best: 650 });
  assert.deepEqual(r.fresh, ['secrets']); assert.equal(r.bestTime, true);
  const mem = new Map(), st = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  saveRecords(r.all, st);
  assert.deepEqual(loadRecords(st), r.all);
  assert.deepEqual(loadRecords({ getItem: () => '{abîmé' }), {});
});

test('bilan : temps de référence affiché', () => {
  assert.deepEqual(summary({ time: 125, kills: 7, total: 9, secretsFound: 1, secretsTotal: 3, par: 600 })[0], ['Temps', '2:05 (réf. 10:00)']);
});

test('chaque niveau de la campagne a un temps de référence et un objectif facultatif', () => {
  for (const id of CAMPAIGN) {
    const d = levelById(id);
    assert.ok(d.par > 0, id + ' : par');
    assert.ok(d.bonus?.text && d.bonus?.kind, id + ' : objectif');
  }
  for (const d of LEVELS) if (d.bonus?.kind === 'hydrants') assert.ok((d.fixtures || []).some(f => f.kind === 'hydrant'));
});
