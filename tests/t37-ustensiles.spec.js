import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const DEF = {
  id: 'essai-ustensiles', name: 'Essai ustensiles', cell: 2,
  rows: ['##########', '#........#', '#..ttt...#', '#........#', '##########'],
  legend: { t: { floor: 0, hazard: 'toxic', floorTex: 'toxic_sludge.jpg' } },
  start: [1, 1, -Math.PI / 2],
  pickups: [{ type: 'nightvision', x: 3, z: 3 }, { type: 'stim', x: 5, z: 3 }, { type: 'holo', x: 7, z: 3 }],
  props: [['robot', 'assets/scifi/quadshell.json', 1.5, 16, 7, Math.PI / 2, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }]],
};

test('T37 — ustensiles : inventaire, vision nocturne, stimulant, leurre, sol toxique et bottes', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw) => J(([x, z, yaw]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = 0; p.y = 0; p.vx = p.vz = 0; }, [x, z, yaw]);
  try {
    await pg.goto(b.url + '?test');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => { const e = window.__jh.enemies[0]; e._t = e.type; e.type = null; });
    for (const x of [3, 5, 7]) { await tp(x, 3, -Math.PI / 2); await pg.waitForTimeout(250); }
    await pg.waitForTimeout(300);
    assert.equal(await pg.locator('#inv li').count(), 3, 'trois objets dans l\'inventaire');
    // vision nocturne (N)
    await pg.keyboard.press('KeyN');
    await pg.waitForTimeout(300);
    assert.ok(await J(() => document.body.classList.contains('nv')));
    await pg.screenshot({ path: 'tests/out-t37-vision.png' });
    await pg.keyboard.press('KeyN');
    // stimulant (X) : plus rapide
    await pg.keyboard.press('KeyX');
    await pg.waitForTimeout(100);
    assert.ok(await J(() => window.__jh.player.speedMul > 1.3));
    // leurre (H) : le robot vise l'hologramme, pas Jack
    await J(() => { const e = window.__jh.enemies[0]; e.type = e._t; });
    await pg.keyboard.press('KeyH');
    await pg.waitForTimeout(200);
    assert.ok(await J(() => !!window.__jh.getDecoy()));
    await pg.screenshot({ path: 'tests/out-t37-leurre.png' });
    // sol toxique : sans bottes, on se brûle les pieds
    await J(() => { window.__jh.stats.health = 100; window.__jh.enemies[0].type = null; });
    await tp(9, 5, 0);
    await pg.waitForTimeout(1500);
    const h1 = await J(() => window.__jh.stats.health);
    assert.ok(h1 < 95, `brûlé : ${h1}`);
    // avec des bottes : protégé, elles s'usent
    await J(() => window.__jh.player.items.give('boots'));
    const h2 = await J(() => window.__jh.stats.health);
    await pg.waitForTimeout(1500);
    assert.equal(await J(() => window.__jh.stats.health), h2, 'protégé par les bottes');
    assert.ok(await J(() => window.__jh.player.items.have.boots < 100));
    await pg.screenshot({ path: 'tests/out-t37-toxique.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
