// T16b — niveau 1 : la carte jaune s'obtient en jouant (touches réelles), avec l'équipement trouvé dans le niveau.
// ⚠️ Solution du niveau : voir docs/spoilers/niveau-1.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T16b — niveau 1 : ramasser l\'équipement sur le toit, puis atteindre la carte jaune en vol', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const hold = async (keys, ms) => { for (const k of keys) await pg.keyboard.down(k); await pg.waitForTimeout(ms); for (const k of keys) await pg.keyboard.up(k); };
  try {
    await pg.goto(b.url + '?test&god&level=centre-ville');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(400);
    // sur le toit-terrasse, à côté de l'objet posé près du bar : on le ramasse en marchant dessus
    await J(() => { const p = window.__jh.player; Object.assign(p, { x: 125, z: 12, y: 9.8, yaw: 0, pitch: 0, vy: 0 }); });
    await hold(['KeyW'], 700);
    await pg.waitForFunction(() => window.__jh.player.jetpack.owned, null, { timeout: 3000 });
    // vers le toit du milieu, face au château d'eau (à l'est)
    await J(() => { const p = window.__jh.player; Object.assign(p, { x: 118, z: 40, y: 11, yaw: -Math.PI / 2, pitch: 0, vy: 0 }); });
    await pg.waitForTimeout(300);
    assert.equal(await J(() => window.__jh.player.keys.has('yellow')), false);
    await pg.keyboard.press('KeyJ');                       // allumer le jetpack
    await hold(['Space'], 1300);                             // monter
    await hold(['KeyW'], 2800);                              // avancer en vol stationnaire jusqu'au-dessus de la plate-forme
    await pg.keyboard.press('KeyJ');                       // couper : on se pose
    await pg.waitForTimeout(800);
    const p = await J(() => { const p = window.__jh.player; return { x: p.x, y: p.y, z: p.z, fuel: p.jetpack.fuel }; });
    assert.ok(await J(() => window.__jh.player.keys.has('yellow')), 'carte jaune obtenue : ' + JSON.stringify(p));
    assert.ok(p.y > 14, 'posé sur la plate-forme');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
