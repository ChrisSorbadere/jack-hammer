import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('Commandes : réassigner « Avancer » sur I, conflit, mémorisation, retour aux valeurs par défaut', async () => {
  const b = await start();
  const pg = b.page;
  const z = () => pg.evaluate(() => window.__jh.player.z);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-keys');
    assert.ok(await pg.isVisible('#controls'));
    const fwd = '.bind[data-action="forward"][data-slot="0"]';
    await pg.click(fwd);
    assert.match(await pg.textContent(fwd), /Appuie/);
    await pg.keyboard.press('KeyI');
    assert.equal(await pg.textContent(fwd), 'I');
    // conflit : Espace (Sauter) sur Utiliser
    await pg.click('.bind[data-action="use"][data-slot="1"]');
    await pg.keyboard.press('Space');
    assert.match(await pg.textContent('#controls .notice'), /Sauter/);
    assert.equal(await pg.textContent('.bind[data-action="jump"][data-slot="0"]'), '—');
    // Échap annule
    await pg.click('.bind[data-action="jump"][data-slot="0"]');
    await pg.keyboard.press('Escape');
    assert.equal(await pg.textContent('.bind[data-action="jump"][data-slot="0"]'), '—');
    // sensibilité
    await pg.fill('#sens', '2');
    assert.match(await pg.textContent('#sens-out'), /2,00/);
    await pg.screenshot({ path: 'tests/out-commandes.png' });
    // en jeu : I fait avancer
    await pg.click('#btn-keys-back');
    await pg.click('#btn-new');
    const z0 = await z();
    await pg.keyboard.down('KeyI'); await pg.waitForTimeout(500); await pg.keyboard.up('KeyI');
    assert.ok(await z() < z0 - 0.3, 'I fait avancer');
    // mémorisé après rechargement
    await pg.reload(); await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-keys');
    assert.equal(await pg.textContent(fwd), 'I');
    assert.equal(await pg.evaluate(() => window.__jh.player.sensitivity.toFixed(4)), (0.0022 * 2).toFixed(4));
    // par défaut
    await pg.click('#btn-keys-reset');
    assert.equal(await pg.textContent('.bind[data-action="jump"][data-slot="0"]'), 'Espace');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
