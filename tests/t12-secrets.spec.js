import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T12 — conduit (accroupi), mur coulissant, mur fissuré à la roquette, secrets', async () => {
  const b = await start();
  const pg = b.page;
  const J = f => pg.evaluate(f);
  const tp = (x, z, yaw) => pg.evaluate(([x, z, yaw]) => { const p = window.__jh.player; p.x = x; p.z = z; p.y = 0.2; p.vy = 0; p.yaw = yaw; p.pitch = 0; }, [x, z, yaw]);
  const P = () => J(() => ({ x: window.__jh.player.x, z: window.__jh.player.z, crouch: window.__jh.player.crouch }));
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    // conduit (5,13)→(4,13) : debout on bute, accroupi on passe dans la pièce secrète
    await tp(11.5, 27, Math.PI / 2);
    await pg.waitForTimeout(300);
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1200); await pg.keyboard.up('KeyW');
    assert.ok((await P()).x > 9.6, 'debout : bloqué devant le conduit');
    await pg.keyboard.down('KeyC'); await pg.keyboard.down('KeyW'); await pg.waitForTimeout(3500);
    await pg.keyboard.up('KeyW'); await pg.keyboard.up('KeyC');
    const p = await P();
    assert.ok(p.x < 8, `accroupi : passé (${p.x})`);
    await pg.waitForTimeout(300);
    assert.equal(await J(() => window.__jh.world.secrets.filter(s => s.found).length), 1, 'premier secret');
    assert.equal(await J(() => window.__jh.stats.armor), 50, 'armure de la pièce secrète');
    // mur coulissant (3,12) : depuis le trottoir, E
    await tp(7, 23, Math.PI);
    await pg.waitForTimeout(300);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(1200);
    assert.ok(await J(() => window.__jh.world.doors.find(d => d.secret).open) === 1, 'mur coulissant ouvert');
    // mur fissuré (24,12) : roquette depuis le trottoir
    await J(() => { const w = window.__jh.weapons; w.give('rocket', 3); w.select('rocket'); w.switchT = 0; w.cool = 0; });
    await tp(49, 18.5, Math.PI);
    await J(() => { window.__jh.player.pitch = -0.12; });
    await pg.waitForTimeout(400);
    await pg.mouse.move(640, 360); await pg.mouse.down(); await pg.waitForTimeout(80); await pg.mouse.up();
    await pg.waitForTimeout(1500);
    await pg.screenshot({ path: 'tests/out-t12-mur.png' });
    assert.equal(await J(() => window.__jh.level.cells[12 * window.__jh.level.width + 24].solid), false, 'mur fissuré détruit');
    await tp(49, 23, Math.PI);
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1500); await pg.keyboard.up('KeyW');
    await pg.waitForTimeout(300);
    assert.equal(await J(() => window.__jh.world.secrets.filter(s => s.found).length), 2, 'second secret');
    assert.ok((await P()).z > 26, 'dans la niche secrète');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
