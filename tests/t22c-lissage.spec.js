import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T22c — lissage des contours : coupé par défaut hors qualité Haute, réglable dans les options', async () => {
  const b = await start();
  const pg = b.page;
  const aa = () => pg.evaluate(() => window.__jh.renderer.getContext().getContextAttributes().antialias);
  const ready = () => pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
  try {
    await pg.goto(b.url + '?test');
    await ready();
    await pg.evaluate(() => { localStorage.removeItem('jh-aa'); localStorage.removeItem('jh-quality'); });
    await pg.reload(); await ready();
    assert.equal(await aa(), false, 'Moyenne : pas de lissage');
    await pg.click('#btn-keys');
    await Promise.all([pg.waitForEvent('load'), pg.selectOption('#aa', 'on')]);   // depuis le titre : rechargement immédiat
    await ready();
    assert.equal(await aa(), true, 'forcé');
    await pg.evaluate(() => localStorage.setItem('jh-aa', 'auto'));
    await pg.reload(); await ready();
    assert.equal(await aa(), false);
    await Promise.all([pg.waitForEvent('load'), pg.click('#btn-quality')]);    // Moyenne → Haute : le lissage revient
    await ready();
    assert.equal(await pg.evaluate(() => localStorage.getItem('jh-quality')), '2');
    assert.equal(await aa(), true, 'Haute : lissage');
    await pg.evaluate(() => { localStorage.removeItem('jh-aa'); localStorage.removeItem('jh-quality'); });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
