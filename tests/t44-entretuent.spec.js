import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const Q = 'assets/scifi/quadshell.json';
// Jack à l'ouest, une brute au milieu (tournée vers l'est), un soldat à l'est qui tire sur Jack… à travers la brute
const DEF = {
  id: 'essai-querelle', name: 'Essai querelle', cell: 2,
  rows: ['##############', '#............#', '#............#', '#............#', '##############'],
  start: [1, 2, -Math.PI / 2],
  props: [
    ['brute', Q, 2.4, 10, 5, 0, 1.0, { anim: 'Idle', enemy: { health: 300, type: 'brute' } }],
    ['soldat', Q, 1.5, 20, 5, 0, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }],
  ],
};

test('T44 — le tir d\'un soldat touche la brute, qui se retourne contre lui', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => {
      const j = window.__jh, face = (e, x, z) => { e.obj.rotation.y = Math.atan2(x - e.x, z - e.z) + e.yawOffset; };
      const br = j.enemies.find(e => e.name === 'brute'), so = j.enemies.find(e => e.name === 'soldat');
      face(br, 30, 5); face(so, 0, 5);
      so.type = { ...so.type, spread: 0 };
      so.wake(j.player);
    });
    await pg.waitForFunction(() => window.__jh.enemies.find(e => e.name === 'brute').rival, null, { timeout: 8000 });
    assert.equal(await J(() => window.__jh.enemies.find(e => e.name === 'brute').rival.name), 'soldat');
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: 'tests/out-t44-querelle.png' });
    // la brute s'en prend au soldat
    await pg.waitForFunction(() => { const s = window.__jh.enemies.find(e => e.name === 'soldat'); return s.dead || s.health < 60; }, null, { timeout: 8000 });
    assert.ok(await J(() => window.__jh.enemies.find(e => e.name === 'brute').health < 300), 'la brute a encaissé le tir ami');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
