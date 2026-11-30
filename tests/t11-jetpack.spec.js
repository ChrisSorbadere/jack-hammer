import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T11 — ramasser le jetpack, voler jusqu\'au toit, panne sèche', async () => {
  const b = await start();
  const pg = b.page;
  const J = f => pg.evaluate(f);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    assert.ok(await pg.isHidden('#st-jet'), 'jauge cachée tant qu\'on n\'a pas de jetpack');
    await pg.keyboard.press('KeyJ'); await pg.waitForTimeout(100);
    assert.match(await pg.textContent('#msg'), /pas de jetpack/);
    // jetpack sur la mezzanine
    await J(() => { const p = window.__jh.player; p.x = 10; p.z = 3; p.y = 4; p.vy = 0; });
    await pg.waitForTimeout(1200);
    assert.ok(await pg.isVisible('#st-jet'));
    assert.equal(await pg.textContent('#st-jet b'), '100 %');
    // dans la rue : on décolle et on monte sur le toit du bâtiment bas (sol 3,2 m)
    await J(() => { const p = window.__jh.player; p.x = 24; p.z = 22.6; p.y = 0.2; p.vy = 0; p.yaw = Math.PI; p.pitch = 0; });
    await pg.waitForTimeout(400);
    await pg.keyboard.press('KeyJ');
    await pg.keyboard.down('Space'); await pg.waitForTimeout(1500);
    assert.ok(await J(() => window.__jh.player.y) > 3.5, 'en vol');
    await pg.screenshot({ path: 'tests/out-t11-vol.png' });
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1200); await pg.keyboard.up('KeyW');
    await pg.keyboard.up('Space');
    await pg.keyboard.down('KeyC');
    await pg.waitForFunction(() => window.__jh.player.y < 3.3, null, { timeout: 10000 });
    await pg.waitForTimeout(300); await pg.keyboard.up('KeyC');
    const p = await J(() => ({ y: window.__jh.player.y, z: window.__jh.player.z, fuel: window.__jh.player.jetpack.fuel }));
    assert.ok(p.z > 24 && Math.abs(p.y - 3.2) < 0.05, `posé sur le toit : y=${p.y} z=${p.z}`);
    assert.ok(p.fuel < 100);
    // panne sèche
    await J(() => { window.__jh.player.jetpack.fuel = 0.5; });
    await pg.waitForTimeout(800);
    assert.equal(await J(() => window.__jh.player.jetpack.active), false);
    assert.match(await pg.textContent('#msg'), /à sec/);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
