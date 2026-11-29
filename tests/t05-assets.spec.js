import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T5 — modèles Kenney chargés (arme en main, alien, décor) sans 404', async () => {
  const b = await start();
  try {
    await b.page.goto(b.url + '?test');
    await b.page.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 20000 });
    const names = await b.page.evaluate(() => window.__jh.loadedModels());
    for (const n of ['viewmodel', 'alien', 'dumpster', 'barrier', 'truck'])
      assert.ok(names.includes(n), `${n} manquant (${names})`);
    await b.page.click('#btn-new');
    await b.page.evaluate(() => { const p = window.__jh.player; p.x = 5; p.z = 5; p.yaw = -2.3; p.pitch = -0.05; });
    await b.page.waitForTimeout(800);
    await b.page.screenshot({ path: 'tests/out-t05-modeles.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('Qualité graphique : réglable et mémorisée', async () => {
  const b = await start();
  try {
    await b.page.goto(b.url + '?test');
    await b.page.waitForFunction(() => window.__jh);
    assert.match(await b.page.textContent('#btn-quality'), /Moyenne/);
    await b.page.click('#btn-quality');
    assert.match(await b.page.textContent('#btn-quality'), /Haute/);
    await b.page.reload();
    await b.page.waitForFunction(() => window.__jh);
    assert.match(await b.page.textContent('#btn-quality'), /Haute/);
    await b.page.click('#btn-quality');
    assert.match(await b.page.textContent('#btn-quality'), /Basse/);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
