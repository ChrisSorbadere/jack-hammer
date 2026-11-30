import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T6 — fusil à pompe (tir, munitions, ennemi détruit) et coup de pied', async () => {
  const b = await start();
  const pg = b.page;
  const tp = (x, z, yaw, pitch = 0) => pg.evaluate(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0.2; }, [x, z, yaw, pitch]);
  const enemy = n => pg.evaluate(n => { const e = window.__jh.enemies.find(e => e.name === n); return { dead: e.dead, health: e.health }; }, n);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.evaluate(() => { for (const e of window.__jh.enemies) e.type = null; });   // robots passifs pour ce test
    await pg.click('#btn-new');
    assert.equal(await pg.textContent('#st-ammo b'), '24');
    assert.equal(await pg.textContent('#st-ammo .lab'), 'Fusil à pompe');
    // Soldat en (27, 18) : on tire depuis (21, 18) vers +x, à hauteur de corps
    await tp(21, 18, -Math.PI / 2, -0.1);
    await pg.waitForTimeout(300);
    await pg.mouse.move(640, 360);
    await pg.mouse.down();
    await pg.waitForTimeout(150);
    await pg.screenshot({ path: 'tests/out-t06-tir.png' });
    await pg.waitForTimeout(2600);
    await pg.mouse.up();
    const s = await enemy('soldat');
    assert.ok(s.dead, `soldat détruit (vie ${s.health})`);
    const ammo = await pg.evaluate(() => window.__jh.weapons.ammo.shotgun);
    assert.ok(ammo < 24 && ammo >= 20, `munitions ${ammo}`);
    assert.equal(await pg.textContent('#st-ammo b'), String(ammo));
    // on peut maintenant passer là où était le soldat
    const box = await pg.evaluate(() => window.__jh.level.boxes.length);
    // Coup de pied sur le rampant (13, 22.6) depuis (13, 21.1) vers +z
    await tp(13, 21.1, Math.PI, -0.2);
    await pg.waitForTimeout(200);
    await pg.keyboard.press('KeyF');
    await pg.waitForTimeout(120);
    await pg.screenshot({ path: 'tests/out-t06-pied.png' });
    await pg.waitForTimeout(300);
    assert.ok((await enemy('rampant')).dead, 'rampant détruit au pied');
    assert.equal(await pg.evaluate(() => window.__jh.level.boxes.length), box - 1);
    // Plus de munitions : message
    await pg.evaluate(() => { window.__jh.weapons.ammo.shotgun = 0; });
    await pg.mouse.down(); await pg.waitForTimeout(100); await pg.mouse.up();
    assert.match(await pg.textContent('#msg'), /munitions/);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
