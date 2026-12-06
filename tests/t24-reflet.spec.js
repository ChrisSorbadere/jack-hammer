// T24 — reflet de Jack : visible seulement dans les miroirs (calque à part), vue choisie selon l'angle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T24 — Jack se voit dans le miroir des toilettes, de face puis de biais ; la caméra du joueur ne le voit pas', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const jack = () => J(() => { let o = null; window.__jh.scene.traverse(m => { if (m.isMesh && m.layers.mask === 2) o = m; });
    return o && { visible: o.visible, map: o.material.map?.image?.src?.split('/').pop(), x: o.position.x, z: o.position.z, sx: o.scale.x,
      seenByPlayer: window.__jh.camera.layers.test(o.layers) }; });
  try {
    await pg.goto(b.url + '?test&god&level=centre-ville');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(500);
    assert.equal((await jack()).visible, false, 'loin du miroir : pas de reflet calculé');
    // devant le miroir des toilettes (mur nord), face à lui
    await J(() => { const p = window.__jh.player; Object.assign(p, { x: 52, z: 48.2, y: 0.2, yaw: 0, pitch: 0 }); });
    await pg.waitForTimeout(600);
    let j = await jack();
    assert.equal(j.visible, true);
    assert.equal(j.seenByPlayer, false, 'invisible pour la caméra du joueur');
    assert.equal(j.map, 'front.png');
    assert.ok(Math.abs(j.x - 52) < 0.2 && Math.abs(j.z - 48.2) < 0.2, 'à la place du joueur');
    await pg.screenshot({ path: 'tests/out-t24-miroir.png' });
    // tourné de 90° (le miroir à sa gauche) : profil, retourné
    await J(() => { window.__jh.player.yaw = -Math.PI / 2; });         // tourné vers l'est : le miroir (nord) est à sa gauche
    await pg.waitForTimeout(300);
    j = await jack();
    assert.equal(j.map, 'side.png');
    assert.ok(j.sx < 0, 'profil gauche = profil droit retourné');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
