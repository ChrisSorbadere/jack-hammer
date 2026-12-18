// T58 — yeux des robots visibles (combat dans le noir, demande de Chris du 18/12)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { glowOf, GLOW } from '../js/enemies.js';

const robot = more => ({ dead: false, type: { kind: 'shooter' }, state: 'idle', frozen: 0, tiny: 0, aimT: null, ...more });

test('un robot vivant a toujours les yeux allumés : ambre au repos, rouge quand il chasse', () => {
  assert.deepEqual(glowOf(robot()), { on: true, color: GLOW.idle, opacity: GLOW.idleOpacity });
  assert.deepEqual(glowOf(robot({ state: 'chase' })), { on: true, color: GLOW.hunt, opacity: GLOW.huntOpacity });
});
test('yeux éteints : mort, gelé, rétréci, passif (type null), ou pendant l\'annonce de tir (l\'œil d\'annonce prend le relais)', () => {
  for (const r of [robot({ dead: true }), robot({ frozen: 3 }), robot({ tiny: 2 }), robot({ type: null }), robot({ aimT: 0.2 })])
    assert.equal(glowOf(r).on, false);
});
test('lueur assez forte pour se voir dans le noir, sans éblouir', () => {
  assert.ok(GLOW.idleOpacity >= 0.4 && GLOW.huntOpacity > GLOW.idleOpacity && GLOW.huntOpacity <= 1);
  assert.ok(GLOW.size >= 0.25 && GLOW.size <= 0.6);
});
