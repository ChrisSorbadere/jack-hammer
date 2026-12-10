// T25 — barre d'état façon années 90 : santé, armure, munitions, visage de Jack, armes, cartes, jetpack, compteurs du niveau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T25 — barre d\'état complète, visage qui s\'abîme', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const fire = async () => { await J(() => { const w = window.__jh.weapons; w.cool = 0; w.switchT = 0; }); await pg.mouse.move(640, 360); await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up(); await pg.waitForTimeout(200); };
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(400);
    await pg.waitForSelector('#face img');
    assert.match(await pg.getAttribute('#face img', 'src'), /face-1\.jpg$/, 'portrait de Chris, état 1');
    assert.equal(await pg.locator('#arms li').count(), 9);
    assert.match(await pg.textContent('#arms li.current'), /1\s*Fusil\s*24/);
    assert.equal(await pg.locator('#arms li.owned').count(), 2, 'fusil et pistolet');
    assert.equal(await pg.locator('#keys .keyslot').count(), 3);
    assert.equal(await pg.textContent('#t-kills'), '0 / 13');
    assert.equal(await pg.textContent('#t-secrets'), '0 / 3');
    assert.ok(await pg.isHidden('#st-jet'));
    await pg.screenshot({ path: 'tests/out-t25-barre-depart.png' });
    // Jack amoché, tout l'équipement : armes, cartes, jetpack
    await J(() => { const j = window.__jh; j.stats.health = 20; j.stats.armor = 35; j.weapons.give('machinegun', 60); j.weapons.give('rocket', 5);
      j.player.keys.add('red'); j.player.keys.add('yellow'); j.player.jetpack.owned = true; j.player.jetpack.fuel = 60; j.world.secrets[0].found = true; });
    await fire();
    assert.match(await pg.getAttribute('#face img', 'src'), /face-4\.jpg$/);
    assert.equal(await pg.locator('#arms li.owned').count(), 4);
    assert.equal(await pg.locator('#keys .key').count(), 2);
    assert.ok(await pg.isVisible('#keys .key-red'));
    assert.ok(await pg.isVisible('#st-jet'));
    assert.equal(await pg.textContent('#st-health b'), '20');
    assert.ok(await J(() => document.getElementById('st-health').classList.contains('low')));
    await pg.screenshot({ path: 'tests/out-t25-barre-amoche.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
