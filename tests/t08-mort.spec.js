import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T8 — barre d\'état, armure, mort, écran de mort, recommencer', async () => {
  const b = await start();
  const pg = b.page;
  try {
    await pg.goto(b.url + '?test');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.evaluate(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    assert.equal(await pg.textContent('#st-health b'), '100');
    assert.equal(await pg.textContent('#st-armor b'), '0');
    // armure : 50 points, puis un tir de plasma (on en fait apparaître un sur le joueur)
    await pg.evaluate(() => { window.__jh.stats.armor = 50; });
    await pg.evaluate(() => { const p = window.__jh.player; window.__jh.projectiles.spawn({ x: p.x + 3, y: p.y + 1.2, z: p.z }, { x: -1, y: 0, z: 0 }, 20, 10); });
    await pg.waitForFunction(() => window.__jh.stats.health < 100, null, { timeout: 5000 });
    const s1 = await pg.evaluate(() => ({ ...window.__jh.stats }));
    assert.equal(s1.armor, 44); assert.equal(s1.health, 96);
    assert.equal(await pg.textContent('#st-armor b'), '44');
    // mort
    await pg.evaluate(() => { window.__jh.stats.armor = 0; window.__jh.stats.health = 5; const p = window.__jh.player;
      window.__jh.projectiles.spawn({ x: p.x + 3, y: p.y + 1.2, z: p.z }, { x: -1, y: 0, z: 0 }, 20, 10); });
    await pg.waitForFunction(() => window.__jh.state === 'dying', null, { timeout: 5000 });
    await pg.waitForTimeout(500);
    await pg.screenshot({ path: 'tests/out-t08-chute.png' });
    await pg.waitForSelector('#dead:not([hidden])', { timeout: 5000 });
    await pg.screenshot({ path: 'tests/out-t08-mort.png' });
    assert.match(await pg.textContent('#dead h2'), /mort/);
    // ouvrir une porte avant de recommencer pour vérifier la remise à zéro
    const oldPlayer = await pg.evaluate(() => { window.__jh.world.doors[0].open = 1; return window.__jh.player.x; });
    await pg.click('#btn-retry');
    await pg.waitForFunction(() => window.__jh.state === 'playing', null, { timeout: 15000 });
    const r = await pg.evaluate(() => ({ h: window.__jh.stats.health, door: window.__jh.world.doors[0].open, ammo: window.__jh.weapons.ammo.shotgun,
      alive: window.__jh.enemies.every(e => !e.dead), x: window.__jh.player.x }));
    assert.deepEqual(r, { h: 100, door: 0, ammo: 24, alive: true, x: r.x });
    assert.equal(await pg.textContent('#st-health b'), '100');
    assert.ok(await pg.isHidden('#dead'));
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
