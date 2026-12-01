import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// Bug signalé par Chris : le robot derrière le camion tirait à travers.
test('T12e — le camion arrête les tirs dans les deux sens', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(300);
    // joueur à l'ouest du camion (31,7-36,3 en x ; 17,8-20,2 en z), soldat juste à l'est
    await J(() => {
      const j = window.__jh, p = j.player, s = j.enemies.find(e => e.name === 'soldat');
      p.x = 28; p.z = 19; p.y = 0; p.yaw = -Math.PI / 2; p.pitch = 0;
      s.x = 38.5; s.z = 19; s.obj.position.x = 38.5; s.obj.position.z = 19; s.syncBox(j.level);
      j.weapons.cool = 0;
    });
    await pg.waitForTimeout(200);
    const h0 = await J(() => window.__jh.enemies.find(e => e.name === 'soldat').health);
    await pg.mouse.move(640, 360); await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up();
    await pg.waitForTimeout(500);
    assert.equal(await J(() => window.__jh.enemies.find(e => e.name === 'soldat').health), h0, 'les plombs s\'arrêtent sur le camion');
    // plasma du soldat vers le joueur : s'écrase sur le camion
    await J(() => { const j = window.__jh; window.__p = j.projectiles.spawn({ x: 37.5, y: 1.3, z: 19 }, { x: -1, y: 0, z: 0 }, 18, 30); });
    await pg.waitForFunction(() => !window.__jh.projectiles.list.includes(window.__p), null, { timeout: 3000 });
    assert.ok(await J(() => window.__p.x) > 35.5, 'détruit contre le camion, pas sur le joueur (x=' + await J(() => window.__p.x) + ')');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
