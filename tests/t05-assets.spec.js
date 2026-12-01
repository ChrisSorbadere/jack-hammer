import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T5 — modèles Kenney chargés (arme en main, alien, décor) sans 404', async () => {
  const b = await start();
  try {
    await b.page.goto(b.url + '?test&god');
    await b.page.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 20000 });
    const names = await b.page.evaluate(() => window.__jh.loadedModels());
    for (const n of ['viewmodel', 'drone', 'soldat', 'rampant', 'brute', 'boss', 'dumpster', 'barrier', 'truck'])
      assert.ok(names.includes(n), `${n} manquant (${names})`);
    await b.page.evaluate(() => { for (const e of window.__jh.enemies) e.type = null; });   // robots passifs pour ce test
    await b.page.click('#btn-new');
    await b.page.evaluate(() => { const p = window.__jh.player; p.x = 5; p.z = 19; p.yaw = -1.9; p.pitch = 0.05; });
    await b.page.waitForTimeout(800);
    await b.page.screenshot({ path: 'tests/out-t05-modeles.png' });
    // On ne traverse ni le camion (34, 19) ni la barrière (22, 18)
    for (const [x, z] of [[34, 19], [22, 18]]) {
      await b.page.evaluate(([x, z]) => { const p = window.__jh.player; p.x = x; p.z = z + 4; p.yaw = 0; p.pitch = 0; }, [x, z]);
      await b.page.keyboard.down('KeyW'); await b.page.waitForTimeout(1500); await b.page.keyboard.up('KeyW');
      const pz = await b.page.evaluate(() => window.__jh.player.z);
      assert.ok(pz > z + 0.3, `traverse l'objet en (${x},${z}) : z=${pz}`);
    }
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('Qualité graphique : réglable et mémorisée', async () => {
  const b = await start();
  try {
    await b.page.goto(b.url + '?test&god');
    await b.page.waitForFunction(() => window.__jh);
    assert.match(await b.page.textContent('#btn-quality'), /Moyenne/);
    // passer en Haute (ou en sortir) active ou coupe le lissage des contours : la page se recharge
    await Promise.all([b.page.waitForEvent('load'), b.page.click('#btn-quality')]);
    await b.page.waitForFunction(() => window.__jh);
    assert.match(await b.page.textContent('#btn-quality'), /Haute/);
    await b.page.reload();
    await b.page.waitForFunction(() => window.__jh);
    assert.match(await b.page.textContent('#btn-quality'), /Haute/);
    await Promise.all([b.page.waitForEvent('load'), b.page.click('#btn-quality')]);
    await b.page.waitForFunction(() => window.__jh);
    assert.match(await b.page.textContent('#btn-quality'), /Basse/);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
