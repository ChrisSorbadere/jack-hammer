import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T2 — avancer, tourner, sauter, buter contre un mur', async () => {
  const b = await start();
  const P = () => b.page.evaluate(() => { const p = window.__jh.player; return { x: p.x, y: p.y, z: p.z, yaw: p.yaw }; });
  try {
    await b.page.goto(b.url + '?test&god');
    await b.page.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await b.page.click('#btn-new');
    assert.equal(await b.page.evaluate(() => window.__jh.state), 'playing');
    const p0 = await P();
    // Avancer (W) : yaw = 0 → vers -Z
    await b.page.keyboard.down('KeyW'); await b.page.waitForTimeout(400); await b.page.keyboard.up('KeyW');
    const p1 = await P();
    assert.ok(p1.z < p0.z - 0.5, `z ${p0.z} → ${p1.z}`);
    // Continuer longtemps : bloqué par le mur du haut (bord intérieur à z = 2)
    await b.page.keyboard.down('KeyW'); await b.page.waitForTimeout(1500); await b.page.keyboard.up('KeyW');
    const p2 = await P();
    assert.ok(p2.z >= 2 + 0.3, `traverse le mur : z=${p2.z}`);
    // Saut
    await b.page.keyboard.down('Space'); await b.page.waitForTimeout(150);
    const pj = await P(); await b.page.keyboard.up('Space');
    assert.ok(pj.y > 0.2, `saut y=${pj.y}`);
    // Tourner (flèche droite)
    await b.page.keyboard.down('ArrowRight'); await b.page.waitForTimeout(300); await b.page.keyboard.up('ArrowRight');
    assert.ok((await P()).yaw < -0.3);
    await b.page.waitForTimeout(600);
    await b.page.screenshot({ path: 'tests/out-t02-jeu.png' });
    // Pause
    await b.page.keyboard.press('Escape');
    assert.ok(await b.page.isVisible('#pause'));
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
