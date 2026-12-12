import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T12h — meubles : distributeur (santé), borne d\'arcade qui s\'allume', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(300);
    for (const n of ['bureau', 'distributeur', 'borne1', 'etagere', 'toilettes']) assert.ok((await J(() => window.__jh.loadedModels())).includes(n), n);
    // distributeur (18, 11.2), face au hall
    await J(() => { const j = window.__jh, p = j.player; p.x = 18; p.z = 9.4; p.y = 0.2; p.yaw = Math.PI; j.stats.health = 50; });
    await pg.waitForTimeout(200);
    await J(() => { window.__jh.voice.rng = () => 0; });          // réplique du distributeur : 80 % des fois en jeu, toujours ici
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(300);
    assert.equal(await J(() => window.__jh.stats.health), 60, '+10 santé');
    assert.match(await pg.textContent('#msg'), /\+10 santé/);
    assert.match(await pg.textContent('#subtitle'), /Sugar|Robot-free/, 'réplique de Jack (T32)');
    // borne d'arcade : E l'allume
    await J(() => { const p = window.__jh.player; p.x = 30; p.z = 9.4; p.yaw = Math.PI; });
    const glow = () => J(() => { let e = 0; window.__jh.scene.getObjectByName('borne1').traverse(o => { if (o.isMesh) e = Math.max(e, o.material.emissive.getHex()); }); return e; });
    const off = await glow();
    await pg.waitForTimeout(1100);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(200);
    assert.notEqual(await glow(), off, 'écran allumé');
    // le camion n'est pas le seul obstacle : on ne traverse pas le canapé
    assert.ok(await J(() => window.__jh.level.boxes.some(b => b.blocksRay && b.minX < 14 && b.maxX > 14 && b.minZ < 11 && b.maxZ > 11)));
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
