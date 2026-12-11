// T46 — robots qui parlent : phrases, délais, qui parle
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chatter, CHATTER, GAP, canTalk, speaker } from '../js/chatter.js';

const bot = (kind, x = 0, o = {}) => ({ type: { kind }, x, z: 0, state: 'chase', ...o });

test('une phrase, puis silence ; chaque sorte a son délai', () => {
  const c = new Chatter(() => 0);
  const s = bot('shooter');
  assert.ok(CHATTER.spot.lines.includes(c.say('spot', s, 5)));
  assert.equal(c.say('grenade', s, 5), null, 'silence entre deux phrases');
  c.update(GAP + 0.01);
  assert.ok(c.say('grenade', s, 5));
  c.update(GAP + 0.01);
  assert.equal(c.say('spot', s, 5), null, 'repérage : délai propre');
  c.update(CHATTER.spot.cool);
  assert.ok(c.say('spot', s, 5));
});

test('jamais deux fois la même phrase de suite ; trop loin : rien', () => {
  const c = new Chatter(() => 0), s = bot('shooter');
  const a = c.say('traitor', s); c.update(10);
  const b = c.say('traitor', s);
  assert.notEqual(a, b);
  c.update(10);
  assert.equal(c.say('traitor', s, 40), null);
});

test('qui parle : robots armés en alerte, le plus proche ; pas les araignées ni les kamikazes', () => {
  assert.ok(!canTalk(bot('melee'))); assert.ok(!canTalk(bot('kamikaze')));
  assert.ok(!canTalk(bot('shooter', 0, { dead: true }))); assert.ok(!canTalk(bot('shooter', 0, { frozen: 2 })));
  assert.ok(canTalk(bot('flyer'))); assert.ok(canTalk(bot('brute')));
  const near = bot('shooter', 4), far = bot('brute', 9), idle = bot('shooter', 1, { state: 'idle' }), spider = bot('melee', 2);
  assert.equal(speaker([far, near, idle, spider], { x: 0, z: 0 }), near);
  assert.equal(speaker([far, near], { x: 0, z: 0 }, near), far);
  assert.equal(speaker([idle], { x: 0, z: 0 }), null);
});
