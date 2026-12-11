import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const Q = 'assets/scifi/quadshell.json';
const DEF = {
  id: 'essai-paroles', name: 'Essai paroles', cell: 2,
  rows: ['############', '#..........#', '#..........#', '#..........#', '############'],
  start: [1, 2, -Math.PI / 2],
  props: [['soldat', Q, 1.5, 18, 5, 0, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }]],
};

test('T46 — le robot crie en voyant Jack, puis à la grenade (sous-titre bleu)', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const until = async (kind, ms) => { for (let t = 0; t < ms; t += 100) { if ((await J(() => window.__jh.getChat()))?.kind === kind) return; await pg.waitForTimeout(100); } assert.fail('pas de « ' + kind + ' »'); };
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(async def => { window.__jh.chatter.rng = () => 0; await window.__jh.loadLevel(def); }, DEF);
    await J(() => { const j = window.__jh, e = j.enemies[0]; e.obj.rotation.y = Math.atan2(3 - e.x, 5 - e.z) + e.yawOffset; });
    await pg.mouse.move(640, 360);
    await until('spot', 6000);
    assert.ok(await pg.locator('#robotsub.show').isVisible());
    assert.match(await pg.textContent('#robotsub'), /Cible repérée/);
    await pg.screenshot({ path: 'tests/out-t46-repere.png' });
    await pg.waitForTimeout(2400);
    await pg.keyboard.press('KeyG');
    await until('grenade', 3000);
    assert.match(await pg.textContent('#robotsub'), /Grenade/);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
