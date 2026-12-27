import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T77 — une porte rouge essayée est notée sur la carte, et l\'est encore après une sauvegarde', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  const notees = () => J(() => window.__jh.world.triedDoors(window.__jh.player.keys).map(d => d.key));
  try {
    await pg.goto(b.url + '?test&god'); await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; }); await pg.click('#btn-new'); await pg.waitForTimeout(300);
    assert.deepEqual(await notees(), []);
    await J(() => { const j = window.__jh, L = j.level, c = L.cell, d = j.world.doors.find(d => d.key === 'red'), { i, j: k } = d.cells[0];
      for (const [di, dk, yaw] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) { const q = L.cells[(k + dk) * L.width + i + di]; if (q && !q.solid && !q.door) { Object.assign(j.player, { x: (i + di + 0.5) * c, z: (k + dk + 0.5) * c, y: q.floor, yaw }); return; } } });
    await pg.waitForTimeout(400); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(200);
    assert.deepEqual(await notees(), ['red']);
    await pg.keyboard.press('Tab'); await pg.waitForTimeout(500); await pg.screenshot({ path: 'tests/out-t77-carte.png' }); await pg.keyboard.press('Tab');
    await pg.keyboard.press('F5'); await pg.keyboard.press('F9'); await pg.waitForTimeout(500);
    await pg.waitForFunction(() => window.__jh.state === 'playing', null, { timeout: 30000 });
    assert.deepEqual(await notees(), ['red']);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
