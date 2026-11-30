import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T9 — objets, mitrailleuse, lance-roquettes (explosion), changement d\'arme', async () => {
  const b = await start();
  const pg = b.page;
  const tp = (x, z, yaw = 0, pitch = 0) => pg.evaluate(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 5; p.vy = 0; }, [x, z, yaw, pitch]);
  const J = f => pg.evaluate(f);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });   // robots passifs pour ce test
    await pg.click('#btn-new');
    // cartouches
    await J(() => { window.__jh.weapons.ammo.shotgun = 10; });
    await tp(10, 21); await pg.waitForTimeout(1200);
    assert.equal(await J(() => window.__jh.weapons.ammo.shotgun), 18);
    // soin refusé quand la santé est pleine, accepté sinon
    await tp(30, 15); await pg.waitForTimeout(1200);
    assert.equal(await J(() => window.__jh.pickups.find(p => p.x === 30).taken), false);
    await J(() => { window.__jh.stats.health = 50; });
    await pg.waitForTimeout(300);
    assert.equal(await J(() => window.__jh.stats.health), 65);
    // mitrailleuse (dans le local)
    await tp(46, 3.2); await pg.waitForTimeout(1200);
    assert.equal(await J(() => window.__jh.weapons.current), 'machinegun');
    assert.equal(await pg.textContent('#st-ammo .lab'), 'Mitrailleuse');
    // changement d'arme : 1, puis molette
    await pg.keyboard.press('Digit1'); await pg.waitForTimeout(100);
    assert.equal(await J(() => window.__jh.weapons.current), 'shotgun');
    await pg.mouse.move(640, 360); await pg.mouse.wheel(0, 100); await pg.waitForTimeout(100);
    assert.equal(await J(() => window.__jh.weapons.current), 'machinegun');
    // rafale sur le soldat
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'soldat'); const p = window.__jh.player; p.x = e.x - 6; p.z = e.z; p.y = 0; p.yaw = -Math.PI / 2; p.pitch = -0.08; });
    await pg.waitForTimeout(500);
    await pg.mouse.down(); await pg.waitForTimeout(250); await pg.screenshot({ path: 'tests/out-t09-mitrailleuse.png' }); await pg.waitForTimeout(2000); await pg.mouse.up();
    assert.ok(await J(() => window.__jh.enemies.find(e => e.name === 'soldat').dead), 'soldat abattu à la mitrailleuse');
    // lance-roquettes (armurerie) puis la brute
    await tp(43, 27);
    await pg.waitForFunction(() => window.__jh.weapons.current === 'rocket', null, { timeout: 5000 });
    await tp(45, 27);
    await pg.waitForFunction(() => window.__jh.weapons.ammo.rocket === 9, null, { timeout: 5000 });
    await J(() => { const p = window.__jh.player; p.x = 42; p.z = 26; p.y = 0.2; p.yaw = 0; p.pitch = -0.05; window.__jh.world.doors.find(d => d.id === 'armurerie').target = 1; });
    await pg.waitForTimeout(1200);
    await J(() => { const p = window.__jh.player; p.x = 42; p.z = 25; });
    for (let k = 0; k < 2; k++) {
      await pg.mouse.down(); await pg.waitForTimeout(80); await pg.mouse.up();
      await pg.waitForTimeout(250);
      if (k === 0) await pg.screenshot({ path: 'tests/out-t09-roquette.png' });
      await pg.waitForTimeout(1000);
    }
    assert.ok(await J(() => window.__jh.enemies.find(e => e.name === 'brute').dead), 'brute détruite par les roquettes');
    assert.equal(await J(() => window.__jh.weapons.ammo.rocket), 7);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
