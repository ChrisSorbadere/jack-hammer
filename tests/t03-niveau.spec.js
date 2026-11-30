import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T3 — monter l\'escalier extérieur jusqu\'au toit, entrer dans le hall, monter à la mezzanine', async () => {
  const b = await start();
  const P = () => b.page.evaluate(() => { const p = window.__jh.player; return { x: p.x, y: p.y, z: p.z }; });
  const walk = async (yaw, ms, x, z) => {
    await b.page.evaluate(([yaw, x, z]) => { const p = window.__jh.player; if (x !== undefined) { p.x = x; p.z = z; p.y = 5; p.vy = 0; } p.yaw = yaw; }, [yaw, x, z]);
    await b.page.keyboard.down('KeyW'); await b.page.waitForTimeout(ms); await b.page.keyboard.up('KeyW');
    await b.page.waitForTimeout(300);
    return P();
  };
  try {
    await b.page.goto(b.url + '?test&god');
    await b.page.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 20000 });
    await b.page.evaluate(() => { for (const e of window.__jh.enemies) e.type = null; });   // robots passifs pour ce test
    await b.page.click('#btn-new');
    // Escalier extérieur : départ sur le trottoir (5,12) → vers +x
    let p = await walk(-Math.PI / 2, 8000, 11, 25);   // large : le rendu logiciel peut ralentir le temps de jeu
    assert.ok(p.y > 3.1 && p.y < 3.3, `toit : y=${p.y} x=${p.x}`);
    await b.page.evaluate(() => { const p = window.__jh.player; p.yaw = Math.PI / 2 + 0.5; p.pitch = -0.15; });
    await b.page.waitForTimeout(500);
    await b.page.screenshot({ path: 'tests/out-t03-toit.png' });
    // Porte du hall (11-12, 6) : depuis la rue (23, 17) vers -z
    await b.page.evaluate(() => { const p = window.__jh.player; p.x = 23; p.z = 15; p.y = 0; p.yaw = 0; });
    await b.page.keyboard.press('KeyE'); await b.page.waitForTimeout(800);
    p = await walk(0, 2500);
    assert.ok(p.z < 12, `entrée dans le hall : z=${p.z}`);
    // Escalier intérieur : depuis (18.5, 7) vers -x, monte jusqu'à 3,2 puis la mezzanine (vers -z)
    p = await walk(Math.PI / 2, 5000, 18.5, 7);
    assert.ok(p.y > 3.1, `haut de l'escalier : y=${p.y} x=${p.x}`);
    p = await walk(0, 800);
    assert.ok(p.z < 6 && p.y > 3.1, `mezzanine : y=${p.y} z=${p.z}`);
    await b.page.evaluate(() => { const p = window.__jh.player; p.yaw = -2.2; p.pitch = -0.3; });
    await b.page.waitForTimeout(500);
    await b.page.screenshot({ path: 'tests/out-t03-hall.png' });
    // Vue de la rue
    await b.page.evaluate(() => { const p = window.__jh.player; p.x = 7; p.z = 19; p.y = 0; p.yaw = -1.7; p.pitch = 0.12; });
    await b.page.waitForTimeout(600);
    await b.page.screenshot({ path: 'tests/out-t03-rue.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
