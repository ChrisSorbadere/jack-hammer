import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T22b — résolution fixe dans les options ; portes réalistes ; filtrage maximal', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => localStorage.removeItem('jh-res'));
    await pg.click('#btn-keys');
    await pg.selectOption('#res', '0.75');
    await pg.screenshot({ path: 'tests/out-t22b-options.png' });
    await pg.click('#btn-keys-back');
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(3500);                     // le réglage automatique aurait eu le temps de bouger
    assert.equal(await J(() => window.__jh.renderer.getPixelRatio()), 0.75 * await J(() => devicePixelRatio));
    assert.equal(await J(() => localStorage.getItem('jh-res')), '0.75');
    const info = await J(() => {
      const maps = [];
      window.__jh.scene.traverse(o => { if (o.material?.map?.image?.src) maps.push(o.material.map.image.src.split('/').pop()); });
      let aniso = 0;
      window.__jh.scene.traverse(o => { if (o.name?.startsWith('level:')) aniso = Math.max(aniso, o.material.map.anisotropy); });
      return { maps: [...new Set(maps)], aniso, max: window.__jh.renderer.capabilities.getMaxAnisotropy() };
    });
    for (const t of ['wooden_garage_door.jpg', 'painted_metal_shutter.jpg', 'metal_grate_rusty.jpg']) assert.ok(info.maps.includes(t), t + ' dans ' + info.maps);
    assert.equal(info.aniso, info.max);
    await J(() => { const p = window.__jh.player; p.x = 23; p.z = 19; p.y = 0; p.yaw = 0.15; p.pitch = 0.05; });   // devant la porte du hall (11,6)
    await pg.waitForTimeout(800);
    await pg.screenshot({ path: 'tests/out-t22b-porte.png' });
    await J(() => localStorage.removeItem('jh-res'));
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
