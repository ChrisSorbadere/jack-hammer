import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T75 — intro dans la rue, vaisseau dans le ciel, bouton « Chargement… »', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god&level=centre-ville&intro', { waitUntil: 'domcontentloaded' });
    assert.equal(await pg.textContent('#btn-new'), 'Chargement…'); assert.ok(await pg.isDisabled('#btn-new'));
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    assert.equal(await pg.textContent('#btn-new'), 'Nouvelle partie');
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new'); await pg.waitForTimeout(700);
    assert.equal(await J(() => window.__jh.state), 'intro');
    for (let k = 0; k < 6; k++) {                          // jamais dans un mur, jamais hors du décor
      const q = await J(() => { const j = window.__jh, c = j.camera.position, L = j.level, cell = L.cells[Math.floor(c.z / L.cell) * L.width + Math.floor(c.x / L.cell)]; return { solide: cell?.solid ?? true, y: c.y, vaisseau: !!j.scene.getObjectByName('vaisseau-ciel') }; });
      assert.equal(q.solide, false); assert.ok(q.vaisseau);
      if (k < 5) await pg.screenshot({ path: `tests/out-t75-${k}.png` });
      if (await J(() => window.__jh.state) !== 'intro') break;
      await pg.waitForTimeout(2300);
    }
    if (await J(() => window.__jh.state) === 'intro') await pg.keyboard.press('Space');
    await pg.waitForFunction(() => window.__jh.state === 'playing', null, { timeout: 20000 });
    await pg.waitForTimeout(600); await J(() => { window.__jh.player.pitch = 0.3; }); await pg.waitForTimeout(500);
    await pg.screenshot({ path: 'tests/out-t75-jeu.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
