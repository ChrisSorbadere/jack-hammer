// T43 — jauge de style et rang de fin de niveau
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StyleMeter, POINTS, WORDS, levelRank, betterRank, recordRank, GAUGE } from '../js/style.js';

test('chaque manière de tuer rapporte et s\'affiche', () => {
  const s = new StyleMeter();
  assert.deepEqual(s.kill({ by: 'shotgun' }), { points: POINTS.kill, words: [] });
  s.update(10);
  const r = s.kill({ by: 'execution', head: false });
  assert.equal(r.points, POINTS.kill + POINTS.execution);
  assert.ok(r.words.includes(WORDS.execution));
  s.update(10);
  for (const [tags, k] of [[{ by: 'pistol', head: true }, 'head'], [{ by: 'barrel' }, 'barrel'], [{ by: 'crush' }, 'crush'], [{ by: 'kick', shatter: true }, 'shatter'],
    [{ by: 'drill' }, 'drill'], [{ by: 'mine' }, 'trap'], [{ by: 'infight' }, 'infight'], [{ by: 'rocket', boss: true }, 'boss'], [{ by: 'machinegun', air: true }, 'air']]) {
    s.update(10);
    assert.ok(s.kill(tags).words.includes(WORDS[k]), k);
  }
});

test('enchaînement, variété ; la même arme répétée rapporte moins', () => {
  const s = new StyleMeter();
  s.kill({ by: 'shotgun' }); s.update(1);
  const two = s.kill({ by: 'shotgun' });
  assert.ok(two.words.includes('Doublé !'));
  s.update(1);
  const three = s.kill({ by: 'shotgun' });
  assert.ok(three.words.includes('Triplé !'));
  assert.ok(three.points < POINTS.kill + 2 * POINTS.chain, 'même arme trois fois : moins');
  s.update(5);
  const v = s.kill({ by: 'rocket' });
  assert.ok(v.words.includes(WORDS.variety));
  assert.ok(!v.words.includes('Quadruplé !'));
});

test('la jauge monte, retombe avec le temps et quand Jack encaisse', () => {
  const s = new StyleMeter();
  assert.equal(s.letter, 'D');
  for (let k = 0; k < 6; k++) { s.kill({ by: ['shotgun', 'rocket', 'kick', 'pistol', 'grenade', 'drill'][k], head: true }); s.update(0.5); }
  assert.equal(s.letter, 'S');
  assert.ok(s.fill >= 0 && s.fill <= 1);
  s.hurt(30);
  assert.ok(s.level < GAUGE.length - 1 || s.gauge < 1200);
  for (let k = 0; k < 60 * 20; k++) s.update(1 / 60);
  assert.equal(s.gauge, 0);
  assert.equal(s.letter, 'D');
  const t = s.total, n = new StyleMeter(); n.load(s.save());
  assert.equal(n.total, t);
});

test('rang de fin de niveau : S pour un sans-faute stylé, D pour un passage éclair sans rien', () => {
  const base = { kills: 20, total: 20, secretsFound: 6, secretsTotal: 6, time: 500, par: 600 };
  assert.equal(levelRank({ ...base, style: 20 * 300 }).letter, 'S');
  assert.equal(levelRank({ ...base, style: 20 * 100 }).letter, 'A');
  assert.equal(levelRank({ kills: 2, total: 20, secretsFound: 0, secretsTotal: 6, time: 1800, par: 600, style: 200 }).letter, 'D');
  assert.ok(['B', 'C'].includes(levelRank({ kills: 14, total: 20, secretsFound: 2, secretsTotal: 6, time: 800, par: 600, style: 14 * 150 }).letter));
  assert.equal(levelRank({ kills: 0, total: 0, secretsFound: 0, secretsTotal: 0, time: 10, par: 0, style: 0 }).letter, 'S');
});

test('meilleur rang gardé par niveau', () => {
  assert.equal(betterRank('A', 'B'), 'A');
  assert.equal(betterRank('C', 'S'), 'S');
  let r = recordRank({}, 'n1', 'B');
  assert.ok(r.fresh); assert.equal(r.all.n1, 'B');
  r = recordRank(r.all, 'n1', 'C');
  assert.ok(!r.fresh); assert.equal(r.all.n1, 'B');
  r = recordRank(r.all, 'n1', 'S');
  assert.ok(r.fresh); assert.equal(r.all.n1, 'S');
});
