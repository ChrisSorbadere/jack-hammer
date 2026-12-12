// T49 — ambiance et frissons : grésillements, pannes, sons inquiétants, écho
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flickers, flickerLevel, FLICKER_SHARE, Power, blackout, nextEerie, EERIE, reverbFor, REVERBS, hash01 } from '../js/mood.js';
import { DEFAULT_THEME } from '../js/zones.js';

test('une part stable des lampes intérieures grésille ; jamais les lampadaires sauf demande', () => {
  const lamps = Array.from({ length: 400 }, () => ({ kind: 'ceiling' }));
  const n = lamps.filter((l, k) => flickers(l, k)).length;
  assert.ok(Math.abs(n / 400 - FLICKER_SHARE) < 0.06, String(n));
  assert.deepEqual(lamps.map((l, k) => flickers(l, k)), lamps.map((l, k) => flickers(l, k)), 'mêmes lampes à chaque fois');
  assert.equal(lamps.filter((l, k) => flickers({ kind: 'street' }, k)).length, 0);
  assert.ok(flickers({ kind: 'street', flicker: true }, 0)); assert.ok(!flickers({ kind: 'ceiling', flicker: false }, 0));
  assert.equal(lamps.filter((l, k) => flickers(l, k, 0)).length, 0, 'def.flicker = 0 : aucune');
  for (let k = 0; k < 50; k++) { const h = hash01(k); assert.ok(h >= 0 && h < 1); }
});

test('grésillement : surtout allumée, avec des rafales de ratés', () => {
  let low = 0, on = 0;
  for (let t = 0; t < 60; t += 1 / 60) { const v = flickerLevel(t, 3); assert.ok(v >= 0 && v <= 1); if (v < 0.2) low++; if (v > 0.8) on++; }
  assert.ok(on > 3000 && low > 20, `${on} / ${low}`);
});

test('panne de courant : par zone ou partout, temporaire ou non, sauvegardée', () => {
  const p = new Power();
  assert.ok(!p.isOff('bureaux'));
  assert.ok(p.act({ power: false, zone: 'bureaux', time: 5 }));
  assert.ok(p.isOff('bureaux') && !p.isOff('rue'));
  const q = new Power(); q.load(p.save());
  assert.ok(q.isOff('bureaux'));
  assert.deepEqual(p.update(3), []);
  assert.deepEqual(p.update(2.5), ['bureaux']);
  assert.ok(!p.isOff('bureaux'));
  p.act({ power: false });
  assert.ok(p.isOff('rue') && p.isOff(null));
  assert.ok(p.act({ power: true }));
  assert.ok(!p.act({ say: 'x' }));
  const b = blackout(DEFAULT_THEME);
  assert.ok(b.hemi[2] < DEFAULT_THEME.hemi[2] * 0.5); assert.ok(b.eerie);
});

test('sons inquiétants et écho', () => {
  const s = nextEerie(() => 0.5);
  assert.ok(EERIE.includes(s.sound)); assert.ok(s.wait >= 6 && s.wait <= 15);
  assert.equal(reverbFor({}, 'metro'), 'tunnel');
  assert.equal(reverbFor({ reverb: 'parking' }, 'metro'), 'parking');
  assert.equal(reverbFor({ reverb: null }, 'metro'), null);
  assert.equal(reverbFor({}, 'out'), null);
  for (const r of Object.values(REVERBS)) assert.ok(r.time > 0.5 && r.wet > 0 && r.wet < 1);
});
