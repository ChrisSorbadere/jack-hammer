import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T12g — miroir : reflet de près, vitre sombre de loin', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const state = () => J(() => { let r = null, plain = null; window.__jh.scene.traverse(o => { if (o.isMesh && o.constructor.name === 'Reflector') r = o.visible; }); return r; });
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(300);
    assert.equal(await state(), false, 'loin : pas de reflet calculé');
    await J(() => { const p = window.__jh.player; p.x = 44; p.z = 5.5; p.y = 0.2; p.yaw = 0.2; p.pitch = 0; });
    await pg.waitForTimeout(800);
    assert.equal(await state(), true, 'près : reflet');
    await pg.screenshot({ path: 'tests/out-t12g-miroir.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
