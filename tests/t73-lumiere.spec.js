import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T73 — réglage « Luminosité des intérieurs » : agit en jeu, mémorisé', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  const sol = () => J(() => { const h = window.__jh.lights.userData.hemi; return h.groundColor.r * h.intensity; });
  try {
    await pg.goto(b.url + '?test&god&level=vaisseau'); await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new'); await pg.waitForTimeout(1500);
    const un = await sol();
    await pg.keyboard.press('Escape'); await pg.click('#btn-keys-pause');
    await pg.fill('#lumi', '2'); assert.match(await pg.textContent('#lumi-out'), /200/);
    await pg.click('#btn-keys-back'); await pg.click('#btn-resume'); await pg.waitForTimeout(4500);
    assert.ok(await sol() > un * 1.3, un + ' → ' + await sol());
    await pg.reload(); await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    assert.equal(await pg.inputValue('#lumi'), '2');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
