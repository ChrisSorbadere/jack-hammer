import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const Q = 'assets/scifi/quadshell.json';
const bot = (name, x, z) => [name, Q, 1.5, x, z, Math.PI / 2, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }];
const DEF = {
  id: 'essai-execution', name: 'Essai exécution', cell: 2,
  rows: ['############', '#..........#', '#..........#', '#..........#', '#..........#', '############'],
  start: [1, 2, -Math.PI / 2],
  props: [bot('sonne', 8, 3), bot('glace', 8, 7), bot('fore', 16, 5)],
};

test('T42 — robot sonné exécuté au pied (santé), brisé gelé (armure), tué au marteau-piqueur (munitions)', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, pitch = 0) => J(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0; p.vx = p.vz = 0; }, [x, z, yaw, pitch]);
  const dead = n => J(n => window.__jh.enemies.find(e => e.name === n).dead, n);
  const drops = () => J(() => window.__jh.pickups.filter(p => p.dropped).map(p => p.type));
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => { for (const e of window.__jh.enemies) e.type = { ...e.type, sight: 0, speed: 0 }; });
    await pg.mouse.move(640, 360);
    // sous 20 % : il chancelle et luit
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'sonne'); e.hit(50); });
    await pg.waitForTimeout(400);
    assert.ok(await J(() => window.__jh.enemies.find(e => e.name === 'sonne').stagger > 0), 'sonné');
    assert.match(await pg.textContent('#msg'), /exécuter/);
    await tp(2.5, 3, -Math.PI / 2, -0.05);
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: 'tests/out-t42-sonne.png' });
    await tp(6, 3, -Math.PI / 2, -0.1);
    await J(() => { window.__jh.stats.health = 50; });
    await pg.waitForTimeout(300);
    await pg.keyboard.press('KeyF');
    await pg.waitForTimeout(300);
    assert.ok(await dead('sonne'), 'exécuté');
    assert.equal(await J(() => window.__jh.stats.health), 70, '+20 santé');
    assert.match(await pg.textContent('#msg'), /Exécution/);
    // gelé puis brisé : éclats d'armure
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'glace'); e.frozen = 6; window.__jh.stats.armor = 0; });
    await tp(6, 7, -Math.PI / 2, -0.1);
    await pg.waitForTimeout(700);
    await pg.keyboard.press('KeyF');
    await pg.waitForTimeout(800);
    assert.ok(await dead('glace'));
    assert.equal((await drops()).filter(t => t === 'shard').length, 3, 'trois éclats');
    // marteau-piqueur : munitions
    await pg.keyboard.type('jhstuff');
    await pg.keyboard.press('Digit9');
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'fore'); e.staggerUsed = true; e.health = 4; });
    await tp(14.6, 5, -Math.PI / 2, -0.1);
    await pg.waitForTimeout(500);
    const before = (await drops()).length;
    await pg.mouse.down(); await pg.waitForTimeout(500); await pg.mouse.up();
    await pg.waitForTimeout(800);
    assert.ok(await dead('fore'), 'foré');
    assert.ok((await drops()).length - before >= 2, 'munitions jaillies');
    await pg.screenshot({ path: 'tests/out-t42-butin.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
