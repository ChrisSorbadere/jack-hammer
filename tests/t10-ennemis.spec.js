import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T10 — drone, essaim de mini-araignées et brute en action', async () => {
  const b = await start();
  const pg = b.page;
  const E = n => pg.evaluate(n => { const e = window.__jh.enemies.find(e => e.name === n); return { state: e.state, x: e.x, y: e.y, z: e.z, dead: e.dead }; }, n);
  try {
    await pg.goto(b.url + '?test');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    // seuls les types testés restent actifs ; santé confortable
    await pg.evaluate(() => { for (const e of window.__jh.enemies) { e._type = e.type; if (!['drone', 'rampant', 'rampant2'].includes(e.name)) e.type = null; } window.__jh.stats.health = 100; window.__jh.stats.armor = 100; });
    // Le joueur se place sur le trottoir sud, près des mini-araignées et sous le drone
    await pg.evaluate(() => { const p = window.__jh.player; p.x = 20; p.z = 22.5; p.y = 0.2; p.yaw = Math.PI / 2; p.pitch = 0.1; });
    const d0 = await E('drone');
    await pg.waitForFunction(() => ['rampant', 'rampant2'].every(n => window.__jh.enemies.find(e => e.name === n).state !== 'idle'), null, { timeout: 8000 });
    await pg.waitForTimeout(2500);
    await pg.screenshot({ path: 'tests/out-t10-essaim.png' });
    const r = await E('rampant');
    assert.ok(Math.hypot(r.x - 20, r.z - 22.5) < 2.5, `le rampant est au contact (${r.x.toFixed(1)}, ${r.z.toFixed(1)})`);
    const d1 = await E('drone');
    assert.ok(d1.state !== 'idle' && d1.y > 1.5, 'le drone vole et attaque');
    assert.ok(Math.hypot(d1.x - d0.x, d1.z - d0.z) > 0.5, 'le drone se déplace');
    assert.ok(await pg.evaluate(() => window.__jh.stats.health + window.__jh.stats.armor) < 200, 'le joueur encaisse');
    // La brute charge
    await pg.evaluate(() => { for (const e of window.__jh.enemies) { e.type = e.name === 'brute' ? e._type : null; if (e.name === 'brute') e.chargeCool = 0; } });
    const bru0 = await E('brute');   // joueur sur le trottoir sud, pas dans le camion (31,7-36,3 ; 17,8-20,2)
    await pg.evaluate(() => { const p = window.__jh.player; p.x = 32; p.z = 22.5; p.y = 0.2; p.yaw = Math.PI / 2; window.__jh.stats.health = 100; window.__jh.stats.armor = 0; });
    await pg.waitForTimeout(4000);
    const bru1 = await E('brute');
    assert.ok(Math.hypot(bru1.x - bru0.x, bru1.z - bru0.z) > 2, `la brute avance/charge (${bru0.x.toFixed(1)} → ${bru1.x.toFixed(1)})`);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
