import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T7 — le soldat repère le joueur, tire des projectiles, poursuit, et meurt', async () => {
  const b = await start();
  const pg = b.page;
  const tp = (x, z, yaw, pitch = 0) => pg.evaluate(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0.2; }, [x, z, yaw, pitch]);
  const sold = () => pg.evaluate(() => { const e = window.__jh.enemies.find(e => e.name === 'soldat'); return { state: e.state, x: e.x, z: e.z, dead: e.dead }; });
  try {
    await pg.goto(b.url + '?test');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.evaluate(() => { for (const e of window.__jh.enemies) if (e.name !== 'soldat') e.type = null; });
    await pg.click('#btn-new');
    await tp(16, 18, -Math.PI / 2);
    await pg.waitForFunction(() => window.__jh.enemies.find(e => e.name === 'soldat').state !== 'idle', null, { timeout: 8000 });
    await pg.waitForFunction(() => window.__jh.projectiles.list.length > 0, null, { timeout: 8000 });
    await pg.waitForTimeout(200);
    await pg.screenshot({ path: 'tests/out-t07-tir.png' });
    await pg.waitForFunction(() => window.__jh.stats.health < 100, null, { timeout: 15000 });
    assert.ok(+(await pg.textContent('#st-health b')) < 100);
    // Le joueur disparaît dans le hall (porte fermée) : le soldat va voir où il l'a vu
    const before = await sold();
    await tp(30, 8, Math.PI / 2);
    await pg.waitForTimeout(4000);
    const after = await sold();
    assert.ok(Math.hypot(after.x - before.x, after.z - before.z) > 1, `le soldat poursuit (${before.x.toFixed(1)},${before.z.toFixed(1)} → ${after.x.toFixed(1)},${after.z.toFixed(1)})`);
    // On l'abat
    await pg.evaluate(() => { const e = window.__jh.enemies.find(e => e.name === 'soldat'); const p = window.__jh.player;
      p.x = e.x - 4; p.z = e.z; p.yaw = -Math.PI / 2; p.pitch = -0.12; window.__jh.stats.health = 100; });
    await pg.mouse.move(640, 360); await pg.mouse.down(); await pg.waitForTimeout(2600); await pg.mouse.up();
    assert.ok((await sold()).dead, 'soldat abattu');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
