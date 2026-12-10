import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const Q = 'assets/scifi/quadshell.json';
const DEF = {
  id: 'essai-robots', name: 'Essai robots', cell: 2,
  rows: ['################', '#..............#', '#..............#', '#..............#', '#..............#', '#..............#', '################'],
  legend: { '.': { floor: 0, ceil: Infinity } },
  start: [1, 3, -Math.PI / 2],
  props: [
    ['bouclier', Q, 1.5, 12, 7, -Math.PI / 2, 0.7, { anim: 'Idle', tint: 0xa8bcd8, enemy: { health: 80, type: 'shield' } }],
    ['kamikaze', Q, 0.6, 26, 3, 0, 0.7, { anim: 'Look', tint: 0xffc840, enemy: { health: 15, type: 'kamikaze' } }],
    ['blesse', Q, 1.5, 24, 11, 0, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }],
    ['reparateur', 'assets/scifi/drone.json', 0.9, 20, 11, 0, 0.8, { anim: 'Idle', fly: 2, tint: 0x80ffa0, enemy: { health: 35, type: 'medic' } }],
    ['chef', 'assets/scifi/trilobite.json', 3.8, 26, 10, 0, 0.7, { anim: 'Idle', enemy: { health: 650, type: 'boss1' } }],
  ],
};

test('T35 — bouclier, kamikaze, réparateur, mini-boss et sa barre de vie', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, pitch = 0) => J(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0; p.vx = p.vz = 0; }, [x, z, yaw, pitch]);
  const E = n => J(n => { const e = window.__jh.enemies.find(e => e.name === n); return { dead: e.dead, health: e.health, state: e.state }; }, n);
  const click = async () => { await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up(); await pg.waitForTimeout(420); };
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    // tous passifs d'abord ; on garde leur type de côté
    await J(() => { for (const e of window.__jh.enemies) { e._t = e.type; e.type = null; } });
    await pg.mouse.move(640, 360);
    await pg.keyboard.press('Digit4');
    // bouclier de face (le soldat regarde vers -X, Jack est à l'ouest) : le tir au corps est arrêté
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'bouclier'); e.obj.rotation.y = -Math.PI / 2; e.type = { ...e._t, sight: 0 }; });   // aveugle : ne bouge pas
    await tp(6, 7, -Math.PI / 2, -0.17);              // visée au corps, sous la tête
    await pg.waitForTimeout(300);
    await click();
    assert.equal((await E('bouclier')).health, 80, 'bouclier : tir arrêté');
    await pg.screenshot({ path: 'tests/out-t35-bouclier.png' });
    // de dos : touché
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'bouclier'); e.type = null; });
    await tp(18, 7, Math.PI / 2, -0.17);
    await pg.waitForTimeout(300);
    await click();
    assert.ok((await E('bouclier')).health < 80, 'de dos : touché');
    // réparateur : soigne le soldat blessé
    await J(() => { const j = window.__jh, m = j.enemies.find(e => e.name === 'reparateur'), w = j.enemies.find(e => e.name === 'blesse'); w.health = 20; w.type = { ...w._t, sight: 0 }; m.type = m._t; m.wake(j.player); });
    await tp(4, 3, -Math.PI / 2);
    await pg.waitForTimeout(3000);
    assert.ok((await E('blesse')).health > 40, 'soldat soigné');
    // kamikaze : fonce, explose, compte comme détruit
    await J(() => { const j = window.__jh, k = j.enemies.find(e => e.name === 'kamikaze'); k.type = k._t; k.wake(j.player); });
    await tp(16, 3, -Math.PI / 2);
    await pg.waitForFunction(() => window.__jh.enemies.find(e => e.name === 'kamikaze').dead, null, { timeout: 8000 });
    // mini-boss : barre de vie quand il est réveillé, butin assuré à sa destruction
    await J(() => { const j = window.__jh, c = j.enemies.find(e => e.name === 'chef'); c.type = { ...c._t, sight: 0 }; c.wake(j.player); });
    await tp(20, 10, -Math.PI / 2, 0.05);
    await pg.waitForTimeout(400);
    assert.ok(await pg.isVisible('#boss'));
    assert.equal(await pg.textContent('#boss b'), 'Chef de patrouille');
    await pg.screenshot({ path: 'tests/out-t35-chef.png' });
    const before = await J(() => window.__jh.pickups.length);
    await J(() => { window.__jh.enemies.find(e => e.name === 'chef').health = 5; });
    await click();
    assert.ok((await E('chef')).dead, 'chef détruit');
    await pg.waitForTimeout(600);
    assert.ok(await J(() => window.__jh.pickups.length) - before >= 2, 'trousse et roquettes (en plus du butin habituel)');
    assert.ok(await pg.isHidden('#boss'));
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
