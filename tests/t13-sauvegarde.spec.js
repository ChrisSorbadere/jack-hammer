import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T13 — sauvegarder, quitter, recharger (2 clics depuis le titre) ; sauvegarde rapide ; recharger après la mort', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(() => localStorage.clear());
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(300);
    // état particulier : position, santé, armes, carte, un robot mort, un mur cassé
    await J(() => {
      const j = window.__jh, p = j.player;
      p.x = 40; p.z = 18; p.yaw = 1.2;
      j.stats.health = 41; j.stats.armor = 12;
      j.weapons.give('rocket', 7); j.weapons.select('rocket'); j.weapons.ammo.shotgun = 5;
      p.keys.add('red'); j.world.keys[0].taken = true;
      j.enemies.find(e => e.name === 'soldat').hit(999);
      j.world.breakAt({ x: 49, z: 25 }, 1.5);
    });
    await pg.waitForTimeout(200);
    await pg.keyboard.press('Escape');
    await pg.click('#btn-save');
    assert.equal(await pg.isVisible('#slots'), true);
    await pg.click('#slot-list button[data-slot="2"]');
    assert.equal(await pg.isVisible('#pause'), true, 'retour à la pause');
    await pg.click('#btn-quit'); await pg.click('#btn-quit-nosave');
    // titre → Charger → emplacement 2
    await pg.click('#btn-load');
    await pg.screenshot({ path: 'tests/out-t13-charger.png' });
    assert.equal(await pg.locator('#slot-list button[data-slot="1"]').count(), 0, 'emplacement vide absent de « Charger » (T89)');
    assert.match(await pg.textContent('#slot-list button[data-slot="2"]'), /Rue d'essai/);
    await pg.click('#slot-list button[data-slot="2"]');
    await pg.waitForFunction(() => window.__jh.state === 'playing', null, { timeout: 30000 });
    await pg.waitForTimeout(300);
    const s = await J(() => {
      const j = window.__jh, p = j.player;
      return { x: p.x, z: p.z, yaw: p.yaw, h: j.stats.health, a: j.stats.armor, cur: j.weapons.current, r: j.weapons.ammo.rocket, sh: j.weapons.ammo.shotgun,
        red: p.keys.has('red'), soldat: j.enemies.find(e => e.name === 'soldat').dead, wall: j.level.cells[12 * j.level.width + 24].solid };
    });
    assert.deepEqual(s, { x: 40, z: 18, yaw: 1.2, h: 41, a: 12, cur: 'rocket', r: 7, sh: 5, red: true, soldat: true, wall: false });
    // sauvegarde rapide (F5), on bouge, chargement rapide (F9)
    await pg.keyboard.press('F5');
    await J(() => { window.__jh.player.x = 10; window.__jh.stats.health = 5; });
    await pg.keyboard.press('F9');
    await pg.waitForFunction(() => window.__jh.state === 'playing' && window.__jh.player.x === 40, null, { timeout: 30000 });
    assert.equal(await J(() => window.__jh.stats.health), 41);
    // mort → recharger la dernière sauvegarde
    await J(() => { const j = window.__jh, p = j.player; j.stats.health = 1; j.stats.armor = 0; j.projectiles.spawn({ x: p.x + 3, y: p.y + 1.2, z: p.z }, { x: -1, y: 0, z: 0 }, 20, 50); });
    await pg.waitForSelector('#dead:not([hidden])', { timeout: 10000 });
    assert.equal(await pg.isVisible('#btn-dead-last'), true);
    await pg.click('#btn-dead-last');
    await pg.waitForFunction(() => window.__jh.state === 'playing', null, { timeout: 30000 });
    assert.equal(await J(() => window.__jh.stats.health), 41);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
