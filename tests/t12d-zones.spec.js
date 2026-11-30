import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T12d — thèmes de zone : brouillard et lumière changent en douceur, textures de sol par case', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, y = 0.2) => J(([x, z, yaw, y]) => { const p = window.__jh.player; p.x = x; p.z = z; p.y = y; p.vy = 0; p.yaw = yaw; p.pitch = 0; }, [x, z, yaw, y]);
  const fog = () => J(() => ({ far: window.__jh.scene.fog.far, cam: window.__jh.camera.far }));
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(500);
    assert.equal((await fog()).far, 90, 'rue');
    const tex = await J(() => { const s = new Set(); window.__jh.scene.traverse(o => { if (o.name?.startsWith('level:')) s.add(o.name.split('|')[1]); }); return [...s]; });
    for (const t of ['asphalt.png', 'tiles.png', 'planks.png', 'metal.png']) assert.ok(tex.includes(t), 'sol ' + t);
    await tp(30, 9, 0);
    await pg.waitForTimeout(300);
    const mid = (await fog()).far;
    assert.ok(mid < 90 && mid > 60, 'transition en cours : ' + mid);
    await pg.waitForTimeout(3500);
    assert.ok(Math.abs((await fog()).far - 60) < 1.5, 'hall');
    await pg.screenshot({ path: 'tests/out-t12d-hall.png' });
    await tp(70, 9, 0);
    await pg.waitForTimeout(4500);
    const f = await fog();
    assert.ok(Math.abs(f.far - 34) < 1.5, 'annexe');
    assert.ok(Math.abs(f.cam - 49) < 2, 'distance de vue = brouillard + 15 m');
    await pg.screenshot({ path: 'tests/out-t12d-annexe.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
