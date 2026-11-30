import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T4 — porte (E), porte rouge + carte, interrupteur → grille, ascenseur', async () => {
  const b = await start();
  const pg = b.page;
  const tp = (x, z, yaw, y = 5) => pg.evaluate(([x, z, yaw, y]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.y = y; p.vy = 0; p.pitch = 0; }, [x, z, yaw, y]);
  const P = () => pg.evaluate(() => { const p = window.__jh.player; return { x: p.x, y: p.y, z: p.z }; });
  const walk = async ms => { await pg.keyboard.down('KeyW'); await pg.waitForTimeout(ms); await pg.keyboard.up('KeyW'); };
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.evaluate(() => { for (const e of window.__jh.enemies) e.type = null; });   // robots passifs pour ce test
    await pg.click('#btn-new');
    // 1. Porte du hall : fermée → bloque ; E → s'ouvre
    await tp(23, 17, 0); await pg.waitForTimeout(800);
    await walk(1500);
    assert.ok((await P()).z > 14.2, 'la porte fermée doit bloquer');
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: 'tests/out-t04-porte.png' });
    await pg.waitForTimeout(800);
    await walk(1500);
    assert.ok((await P()).z < 12, 'on entre dans le hall');
    // 2. Porte rouge sans carte
    await tp(36, 5, -Math.PI / 2, 0.2); await pg.waitForTimeout(300);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(200);
    assert.match(await pg.textContent('#msg'), /rouge/);
    // 3. Carte sur le toit
    await tp(28.5, 25, 0, 4); await pg.waitForTimeout(1200);
    assert.ok(await pg.isVisible('#keys .key-red'), 'carte rouge dans le HUD');
    // 4. Porte rouge avec la carte
    await tp(36, 5, -Math.PI / 2, 0.2); await pg.waitForTimeout(300);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(1200);
    await walk(3000);
    const pv = await P();
    assert.ok(pv.x > 40, `entrée dans le local : x=${pv.x} msg=${await pg.textContent('#msg')}`);
    // 5. Interrupteur → grille de l'armurerie
    await tp(48.3, 4, -Math.PI / 2, 0.2); await pg.waitForTimeout(300);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(1500);
    const gate = await pg.evaluate(() => window.__jh.world.doors.find(d => d.id === 'armurerie').open);
    assert.equal(gate, 1);
    // 6. Ascenseur du hall
    await tp(19, 7, Math.PI, 0.2); await pg.waitForTimeout(400);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(3500);
    const y = (await P()).y;
    assert.ok(y > 3.1, `ascenseur en haut : y=${y}`);
    await tp(23, 19, Math.PI, 0); await pg.evaluate(() => { window.__jh.player.pitch = 0.05; window.__jh.player.yaw = 2.7; });
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: 'tests/out-t04-grille.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
