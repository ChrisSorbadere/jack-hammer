import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T71 — un arc rouge montre d\'où vient le coup, et tourne avec le regard', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  const tir = (dx, dz) => J(([dx, dz]) => { const j = window.__jh, p = j.player; j.stats.health = 100; j.projectiles.spawn({ x: p.x + dx, y: p.y + 1.2, z: p.z + dz }, { x: -dx, y: 0, z: -dz }, 12, 5); }, [dx, dz]);
  const arcs = () => J(() => [...document.querySelectorAll('#hits i')].filter(e => +e.style.opacity > 0).map(e => Math.round(parseFloat(e.style.transform.match(/rotate\((-?[\d.]+)rad/)[1]) * 180 / Math.PI)));
  try {
    await pg.goto(b.url + '?test'); await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new'); await J(() => { window.__jh.player.yaw = 0; });
    await tir(1, 0);
    await pg.waitForFunction(() => window.__jh.stats.health < 100, null, { timeout: 5000 }); await pg.waitForTimeout(120);
    let a = await arcs(); assert.equal(a.length, 1); assert.ok(Math.abs(a[0] - 90) < 6, 'à droite : ' + a);
    await pg.screenshot({ path: 'tests/out-t71-coup.png' });
    await J(() => { window.__jh.player.yaw = -Math.PI / 2; });                    // Jack se tourne vers le tireur
    await pg.waitForTimeout(150);
    a = await arcs(); if (a.length) assert.ok(Math.abs(a[0]) < 8, 'devant : ' + a);
    await pg.waitForTimeout(1300); assert.deepEqual(await arcs(), [], 'effacé');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
