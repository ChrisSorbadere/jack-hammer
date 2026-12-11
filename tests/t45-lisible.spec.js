import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const Q = 'assets/scifi/quadshell.json';
const DEF = {
  id: 'essai-lisible', name: 'Essai lisible', cell: 2,
  rows: ['##########', '#........#', '#........#', '#........#', '##########'],
  start: [1, 2, -Math.PI / 2],
  props: [['soldat', Q, 1.5, 9, 5, 0, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }]],
};

test('T45 — l\'œil s\'allume avant le tir ; tir dans les pattes : estropié et repoussé', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const so = f => J(f);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => { const j = window.__jh, e = j.enemies[0]; e.obj.rotation.y = Math.atan2(3 - e.x, 5 - e.z) + e.yawOffset; e.wake(j.player); });
    await pg.mouse.move(640, 360);
    await pg.waitForFunction(() => window.__jh.enemies[0].aimT != null && window.__jh.enemies[0].aimT < 0.15, null, { timeout: 6000, polling: 16 });
    const ev = await so(() => { const e = window.__jh.enemies[0]; return { proj: window.__jh.projectiles?.list?.length, col: e.eye?.material.color.getHexString(), a: e.aimT, v: e.eye?.visible, p: !!e.eye?.parent, pos: e.eye?.position.toArray(), s: e.eye?.scale.x, o: e.eye?.material.opacity }; });
    assert.ok(ev.v, 'œil allumé ' + JSON.stringify(ev));
    await pg.screenshot({ path: 'tests/out-t45-oeil.png' });
    // robot mal en point : balle de pistolet dans les pattes
    await pg.keyboard.press('Digit4');
    await so(() => { const e = window.__jh.enemies[0]; e.health = 40; e.staggerUsed = true; e.type = { ...e.type, sight: 0, speed: 0 }; e.state = 'idle'; });
    await J(() => { const p = window.__jh.player; p.x = 5.5; p.z = 5; p.yaw = -Math.PI / 2; p.pitch = -0.42; p.y = 0; });
    await pg.waitForTimeout(300);
    const x0 = await so(() => window.__jh.enemies[0].x);
    await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up();
    await pg.waitForTimeout(500);
    const r = await so(() => { const e = window.__jh.enemies[0]; return { dead: e.dead, crippled: !!e.crippled, x: e.x, lean: e.obj.rotation.z, hp: e.health }; });
    assert.ok(!r.dead, 'encore debout (sur trois pattes)');
    assert.ok(r.crippled, 'estropié ' + JSON.stringify(r));
    assert.ok(Math.abs(r.lean) > 0.1, 'il penche');
    assert.ok(r.x > x0 + 0.03, `repoussé (${x0.toFixed(2)} → ${r.x.toFixed(2)})`);
    await pg.screenshot({ path: 'tests/out-t45-estropie.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
