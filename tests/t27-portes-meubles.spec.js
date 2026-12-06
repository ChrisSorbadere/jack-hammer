// T27 — meubles à portes : le frigo de la cafétéria s'ouvre avec E (portes qui pivotent), révèle parfois son contenu, se referme.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T27 — ouvrir un frigo, trouver quelque chose, le refermer', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god&level=centre-ville');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(500);
    // le frigo de la cafétéria (mur est), vu de face
    await J(() => { const p = window.__jh.player; p.x = 91.2; p.z = 67; p.y = 0.2; p.yaw = -Math.PI / 2; p.pitch = -0.1; window.__rnd = Math.random; Math.random = () => 0; });
    await pg.waitForTimeout(300);
    const angle = () => J(() => { let a = 0; window.__jh.scene.traverse(o => { if (/^door/i.test(o.name) && Math.abs(o.getWorldPosition(new window.__jh.THREE.Vector3()).z - 67) < 1.5 && o.getWorldPosition(new window.__jh.THREE.Vector3()).x > 92) a = Math.max(a, Math.abs(o.rotation.y)); }); return a; });
    assert.equal(await angle(), 0, 'fermé au départ');
    await pg.keyboard.press('KeyE');
    await J(() => { Math.random = window.__rnd; });
    await pg.waitForTimeout(700);
    assert.ok(await angle() > 1.5, 'portes ouvertes');
    assert.match(await pg.textContent('#msg'), /Trouvé : trousse/);
    assert.ok(await J(() => window.__jh.pickups.some(p => p.dropped && p.type === 'health')));
    await pg.screenshot({ path: 'tests/out-t27-frigo.png' });
    await pg.waitForTimeout(800);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(700);
    assert.equal(await angle(), 0, 'refermé');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
