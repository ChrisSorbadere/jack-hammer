import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T69 — sauvegarde automatique à part, « Continuer », confirmation avant de quitter, notes gardées', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  const pret = () => pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
  const joue = () => pg.waitForFunction(() => window.__jh.state === 'playing', null, { timeout: 60000 });
  const calme = () => J(() => { for (const e of window.__jh.enemies) e.type = null; });
  const lit = slot => J(s => JSON.parse(localStorage.getItem('jh-save-' + s))?.data ?? null, slot);
  try {
    await pg.goto(b.url + '?test&god&level=centre-ville'); await pret();
    assert.equal(await pg.isVisible('#btn-last'), false, 'aucune partie : pas de « Continuer »');
    await calme(); await pg.click('#btn-new'); await joue();
    // dès le niveau 1, une sauvegarde automatique, dans son emplacement
    assert.equal((await lit('auto')).level, 'centre-ville');
    assert.equal(await lit('quick'), null);
    // une note lue, gardée par F5 et rendue par F9
    await J(() => { window.__jh.readNote(0); }); await pg.waitForTimeout(400); await pg.keyboard.press('KeyE'); await joue();
    await pg.keyboard.press('F5');
    assert.match(await pg.textContent('#t-notes'), /^1 \/ /);
    await pg.keyboard.press('F9'); await pg.waitForTimeout(300); await joue(); await calme();
    assert.match(await pg.textContent('#t-notes'), /^1 \/ /, 'notes lues après F9');
    // changement de zone, au calme : sauvegarde automatique ; en danger : elle attend
    const f5 = await lit('quick');
    const ailleurs = () => J(() => {
      const j = window.__jh, L = j.level, c = L.cell, z0 = j.zoneAt(j.player.x, j.player.z);
      for (let n = 0; n < L.cells.length; n++) {
        const i = n % L.width, k = (n / L.width) | 0, q = L.cells[n], x = (i + 0.5) * c, z = (k + 0.5) * c, zn = j.zoneAt(x, z);
        if (q.solid || q.exit || q.water || zn == null || zn === z0 || q.ceil < q.floor + 2 || q.hazard || L.boxes.some(o => x > o.minX - 0.6 && x < o.maxX + 0.6 && z > o.minZ - 0.6 && z < o.maxZ + 0.6)) continue;
        j.player.x = x; j.player.z = z; j.player.y = q.floor; return zn;
      }
    });
    await J(() => { window.__jh.stats.health = 10; window.__jh.autosave.wait = 0; });
    assert.ok(await ailleurs()); await pg.waitForTimeout(800);
    assert.notEqual((await lit('auto')).stats.health, 10, 'jamais presque mort');
    await J(() => { window.__jh.stats.health = 64; });
    await pg.waitForFunction(() => JSON.parse(localStorage.getItem('jh-save-auto')).data.stats.health === 64, null, { timeout: 8000 });
    assert.deepEqual(await lit('quick'), f5, 'F5 intacte');
    // quitter : confirmation
    await pg.keyboard.press('Escape'); await pg.click('#btn-quit');
    assert.equal(await pg.isVisible('#quit'), true);
    await pg.screenshot({ path: 'tests/out-t69-quitter.png' });
    await pg.click('#btn-quit-cancel'); assert.equal(await pg.isVisible('#pause'), true);
    await J(() => { window.__jh.stats.health = 57; });
    await pg.click('#btn-quit'); await pg.click('#btn-quit-save');
    assert.equal(await pg.isVisible('#title'), true);
    // le lendemain : « Continuer »
    await pg.reload(); await pret();
    assert.match(await pg.textContent('#btn-last'), /Continuer/);
    await pg.screenshot({ path: 'tests/out-t69-titre.png' });
    await pg.click('#btn-last'); await joue(); await calme();
    assert.equal(await J(() => window.__jh.stats.health), 57);
    assert.match(await pg.textContent('#t-notes'), /^1 \/ /);
    // niveau suivant : automatique, sans toucher à F5
    await J(() => window.__jh.finish()); await pg.click('#btn-continue'); await joue(); await calme();
    assert.equal((await lit('auto')).level, 'metro');
    assert.deepEqual(await lit('quick'), f5, 'F5 toujours intacte');
    // stockage plein : un message, pas de plantage
    await J(() => { Storage.prototype.setItem = () => { throw new DOMException('plein', 'QuotaExceededError'); }; });
    await pg.keyboard.press('F5');
    await pg.waitForFunction(() => /impossible/.test(document.getElementById('msg').textContent), null, { timeout: 5000 });   // T76 : les messages se suivent
    // mise à jour du jeu pendant la pause : elle attend l'écran titre
    await J(() => { window.__jh.marque = 1; });
    await pg.keyboard.press('Escape'); await J(() => window.__jh.updateReady());
    await pg.waitForTimeout(800);
    assert.equal(await J(() => window.__jh.marque), 1, 'pas de rechargement en pause');
    await pg.click('#btn-quit'); await pg.click('#btn-quit-nosave');
    await pg.waitForFunction(() => window.__jh && !window.__jh.marque, null, { timeout: 60000 });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
