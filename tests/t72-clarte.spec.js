import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T72 — objectif principal dans la pause, touche au premier usage, réglages avant les commandes', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  const aide = () => J(() => { const e = document.getElementById('aide'); return e.hidden ? null : e.textContent.replace(/\s+/g, ' ').trim(); });
  try {
    await pg.goto(b.url + '?test&god&level=centre-ville'); await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    assert.match(await pg.textContent('#help-keys'), /E : ouvrir/);
    await pg.click('#btn-new'); await pg.waitForFunction(() => !document.getElementById('aide').hidden, null, { timeout: 20000 });   // après le briefing
    assert.match(await aide(), /avancer.*courir.*sauter/);
    await pg.screenshot({ path: 'tests/out-t72-aide.png' });
    // devant une porte ordinaire : « E ouvrir » ; après l'avoir ouverte, plus d'aide
    await pg.keyboard.press('Space'); await pg.waitForTimeout(200);
    await J(() => {
      const j = window.__jh, L = j.level, c = L.cell, libre = (i, k) => { const q = L.cells[k * L.width + i]; return q && !q.solid && !q.door; };
      for (const d of j.world.doors) {
        if (d.secret || d.locked || d.key) continue;
        const { i, j: k } = d.cells[0];
        for (const [di, dk, yaw] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) if (libre(i + di, k + dk)) {
          j.player.x = (i + di + 0.5) * c; j.player.z = (k + dk + 0.5) * c; j.player.y = L.cells[(k + dk) * L.width + i + di].floor; j.player.yaw = yaw; return;
        }
      }
    });
    await pg.waitForFunction(() => /ouvrir/.test(document.getElementById('aide').textContent) && !document.getElementById('aide').hidden, null, { timeout: 15000 });
    await pg.screenshot({ path: 'tests/out-t72-porte.png' });
    await pg.keyboard.down('KeyE'); await pg.waitForTimeout(250); await pg.keyboard.up('KeyE');
    assert.ok(!/ouvrir/.test(await aide() ?? ''));
    await pg.keyboard.press('Escape');
    assert.match(await pg.textContent('#pause-main'), /Centre-ville envahi.*Traverser la ville/);
    assert.match(await pg.textContent('#pause-goal'), /facultatif/);
    await pg.screenshot({ path: 'tests/out-t72-pause.png' });
    await pg.click('#btn-keys-pause');
    const y = await J(() => ['#sens', '#vol-sfx', '#controls table'].map(s => document.querySelector(s).getBoundingClientRect().top));
    assert.ok(y[0] < y[2] && y[1] < y[2], 'réglages au-dessus des commandes'); assert.ok(y[0] < 720, 'sensibilité visible sans défiler');
    await pg.screenshot({ path: 'tests/out-t72-options.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
