import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T12f — interrupteur caché à abattre, faux mur, placard secret et téléporteur', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, pitch = 0) => J(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.y = 0; p.vy = 0; p.yaw = yaw; p.pitch = pitch; }, [x, z, yaw, pitch]);
  const pad = () => J(() => window.__jh.world.teleports.find(t => t.id === 'placard').active);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(300);
    assert.equal(await pad(), false, 'téléporteur éteint au départ');
    // E sur la cible : un indice, rien ne bouge
    // tir sur la petite cible en haut du mur nord de la cour
    await tp(57, 8, 0, Math.atan2(2.4 + 0.1 - 1.6, 5.75));
    await J(() => { const w = window.__jh.weapons; w.cool = 0; w.switchT = 0; });
    await pg.waitForTimeout(300);
    await pg.mouse.move(640, 360); await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up();
    await pg.waitForFunction(() => window.__jh.world.teleports.find(t => t.id === 'placard').active, null, { timeout: 3000 });
    // le faux mur se traverse : on entre dans le placard (secret)
    await tp(55, 22, Math.PI);
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(900); await pg.keyboard.up('KeyW');
    assert.ok(await J(() => window.__jh.player.z) > 25.5, 'à travers le faux mur');
    assert.equal(await J(() => window.__jh.world.secrets.filter(s => s.found).length), 1, 'secret trouvé');
    await J(() => { const p = window.__jh.player; p.x = 52.8; p.z = 27; p.yaw = -Math.PI / 2; p.pitch = -0.25; });
    await pg.waitForTimeout(500);
    await pg.screenshot({ path: 'tests/out-t12f-placard.png' });
    // sur le plot : direction le toit
    await J(() => { const p = window.__jh.player; p.x = 56.5; p.z = 27; });
    await pg.waitForFunction(() => Math.abs(window.__jh.player.x - 22) < 0.5, null, { timeout: 3000 });
    assert.ok(Math.abs(await J(() => window.__jh.player.y) - 3.2) < 0.3, 'sur le toit');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
