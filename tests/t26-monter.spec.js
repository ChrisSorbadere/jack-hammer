// T26 — monter sur les objets : en sautant sur une barrière de chantier, puis redescendre ; une voiture trop haute reste un obstacle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T26 — sauter sur un objet bas, y rester, en redescendre', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(400);
    // la barrière de chantier de la rue : son dessus est un sol
    const bar = await J(() => { const l = window.__jh.level; const bx = l.boxes.filter(b => b.top !== undefined).find(b => b.minX < 22 && b.maxX > 22 && b.minZ < 18 && b.maxZ > 18); return bx && { top: bx.top, minX: bx.minX, maxX: bx.maxX, minZ: bx.minZ, maxZ: bx.maxZ }; });
    assert.ok(bar && bar.top > 0.6 && bar.top < 1.35, JSON.stringify(bar));
    const z = (bar.minZ + bar.maxZ) / 2;
    await J(z => { const p = window.__jh.player; p.x = 19; p.z = z; p.y = 0; p.yaw = -Math.PI / 2; p.pitch = 0; }, z);
    await pg.waitForTimeout(200);
    // sans sauter : bloqué devant
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(700); await pg.keyboard.up('KeyW');
    assert.ok(await J(() => window.__jh.player.y) < 0.3, 'sans sauter, on reste au sol');
    // en sautant : dessus
    const g = await J(() => window.__jh.player.y);
    await J(([x, z]) => { const p = window.__jh.player; p.x = x - 1.2; p.z = z; }, [bar.minX, z]);
    await pg.keyboard.down('KeyW'); await pg.keyboard.down('Space'); await pg.waitForTimeout(200); await pg.keyboard.up('Space');
    await pg.waitForTimeout(120); await pg.keyboard.up('KeyW');
    await pg.waitForTimeout(600);
    const on = await J(() => { const p = window.__jh.player; return { x: p.x, y: p.y }; });
    assert.ok(Math.abs(on.y - bar.top) < 0.05, `debout sur la barrière : ${JSON.stringify(on)} (sol ${g})`);
    await pg.screenshot({ path: 'tests/out-t26-sur-barriere.png' });
    // on continue tout droit : on retombe de l'autre côté
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(700); await pg.keyboard.up('KeyW');
    await pg.waitForTimeout(400);
    assert.ok(await J(() => window.__jh.player.y) < 0.3, 'redescendu');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
