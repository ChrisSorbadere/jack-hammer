import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T21 — sortie du niveau : bilan / victoire ; crédits', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-credits');
    assert.match(await pg.textContent('#credits'), /Quaternius/);
    await pg.screenshot({ path: 'tests/out-t21-credits.png' });
    await pg.click('#btn-credits-back');
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(300);
    await J(() => { const j = window.__jh; j.world.secrets[0].found = true; });
    // dalle de sortie au fond de l'arène (case 38,1)
    await J(() => { const p = window.__jh.player; p.x = 74; p.z = 3; p.y = 0.2; p.yaw = -Math.PI / 2; });
    await pg.keyboard.down('KeyD'); await pg.waitForTimeout(50); await pg.keyboard.up('KeyD');
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1200); await pg.keyboard.up('KeyW');
    await pg.waitForSelector('#victory:not([hidden])', { timeout: 5000 });
    const tally = await pg.textContent('#victory .tally');
    assert.match(tally, /Robots détruits\s*0 \/ 13/);
    assert.match(tally, /Secrets trouvés\s*1 \/ 3/);
    await pg.screenshot({ path: 'tests/out-t21-victoire.png' });
    await pg.click('#btn-victory-menu');
    assert.equal(await pg.isVisible('#title'), true);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
