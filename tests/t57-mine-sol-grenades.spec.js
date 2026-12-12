import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// T57 — mine posée au sol (proximité) ; grenades en main (touche 0), lancer dosé
const DEF = {
  id: 'essai-t57', name: 'Essai T57', cell: 2,
  rows: ['############', '#..........#', '#..........#', '#..........#', '############'],
  start: [1, 2, -Math.PI / 2],
  pickups: [{ type: 'mines', x: 5, z: 3 }],
  props: [['cible', 'assets/scifi/quadshell.json', 1.5, 20, 7, 0, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }]],
};

test('T57 — mine au sol qui saute au passage d\'un robot ; grenades en main, clic bref = près, appui long = loin', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, pitch = 0) => J(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0; p.vx = p.vz = 0; }, [x, z, yaw, pitch]);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.mouse.move(640, 360);
    // mine : ramassée puis posée par terre devant soi
    await tp(5, 3, 0);
    await pg.waitForTimeout(500);
    assert.equal(await J(() => window.__jh.weapons.current), 'mine');
    await tp(14, 5, -Math.PI / 2, -1.0);              // regard vers le sol, devant
    await pg.waitForTimeout(300);
    await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up(); await pg.waitForTimeout(300);
    const m = await J(() => window.__jh.mines.list[0]);
    assert.ok(m?.floor, 'mine posée au sol');
    assert.ok(m.x > 14 && m.x < 17.5 && Math.abs(m.y) < 0.1, JSON.stringify(m));
    await pg.waitForTimeout(1800);                     // armement ; Jack reste à côté : sa propre mine ne saute pas
    assert.equal(await J(() => window.__jh.mines.list.length), 1);
    await pg.screenshot({ path: 'tests/out-t57-mine-sol.png' });
    await J(m => { const e = window.__jh.enemies[0]; e.x = m.x + 0.8; e.z = m.z + 0.5; }, m);
    await pg.waitForTimeout(600);
    assert.equal(await J(() => window.__jh.mines.list.length), 0, 'mine déclenchée');
    assert.ok(await J(() => window.__jh.enemies[0].dead), 'robot détruit');
    // grenades en main : touche 0
    await tp(3, 5, -Math.PI / 2, 0.15);
    await pg.keyboard.press('Digit0');
    await pg.waitForTimeout(500);
    assert.equal(await J(() => window.__jh.weapons.current), 'grenade');
    assert.match(await pg.getAttribute('#st-gren', 'class'), /current/);
    const speed = () => J(() => { const g = window.__jh.grenades.list.at(-1); return Math.hypot(g.vx, g.vz); });
    await pg.mouse.down(); await pg.waitForTimeout(50); await pg.mouse.up(); await pg.waitForTimeout(100);
    assert.equal(await J(() => window.__jh.grenades.list.length), 1, 'clic bref : une grenade');
    const near = await speed();
    await pg.waitForTimeout(900);
    await pg.mouse.down(); await pg.waitForTimeout(1100); await pg.mouse.up(); await pg.waitForTimeout(100);
    const far = await speed();
    assert.ok(far > near * 1.6, `appui long plus loin : ${near.toFixed(1)} → ${far.toFixed(1)}`);
    assert.equal(await J(() => window.__jh.weapons.grenades), 0);
    await pg.waitForTimeout(1200);
    assert.notEqual(await J(() => window.__jh.weapons.current), 'grenade', 'plus de grenades : on reprend une arme');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
