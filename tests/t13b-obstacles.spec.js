import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// Bug signalé par Chris : on traversait le camion. Charger une sauvegarde où des robots cachés sont morts
// supprimait le dernier obstacle de la liste (indexOf → -1 → splice(-1, 1)).
test('T13b — après un chargement, aucun décor ne perd sa collision', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const boxes = () => J(() => window.__jh.level.boxes.filter(b => !window.__jh.enemies.some(e => e.box === b) && !window.__jh.barrels.some(x => x.box === b)).map(b => [b.minX, b.minZ].map(v => v.toFixed(2)).join(',')).sort());
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => localStorage.clear());
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(300);
    await J(() => { for (const e of window.__jh.enemies) if (e.hidden) e.hit(999); });   // morts avant d'avoir surgi
    const before = await boxes();
    const counts = await J(() => ({ enemies: window.__jh.enemies.filter(e => !e.dead && !e.hidden && e.box).length, barrels: window.__jh.barrels.length }));
    await pg.keyboard.press('F5');
    await pg.keyboard.press('F9');
    await pg.waitForFunction(() => window.__jh.state === 'playing', null, { timeout: 30000 });
    await pg.waitForTimeout(500);
    assert.deepEqual(await boxes(), before, 'mêmes décors qu\'avant la sauvegarde');
    const total = await J(() => window.__jh.level.boxes.length);
    assert.equal(total, before.length + counts.enemies + counts.barrels, 'robots vivants et caisses compris');
    // et le camion bloque toujours
    await J(() => { const p = window.__jh.player; p.x = 28; p.z = 19; p.y = 0; p.yaw = -Math.PI / 2; });
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1500); await pg.keyboard.up('KeyW');
    assert.ok(await J(() => window.__jh.player.x) < 31.7, 'arrêté par le camion');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
