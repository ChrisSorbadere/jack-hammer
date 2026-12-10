import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T30-T31 — pistolet, tir dans la tête, impacts et taches, coup de crosse, grenade, arme vide', async () => {
  const b = await start();
  const pg = b.page;
  const tp = (x, z, yaw, pitch = 0) => pg.evaluate(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0.2; }, [x, z, yaw, pitch]);
  const enemy = n => pg.evaluate(n => { const e = window.__jh.enemies.find(e => e.name === n); return { dead: e.dead, health: e.health, y: e.y, height: e.height, x: e.x, z: e.z }; }, n);
  // vise un point du robot à la fraction f de sa hauteur
  const aimAt = async (n, f) => {
    const e = await enemy(n);
    await pg.evaluate(([e, f]) => {
      const p = window.__jh.player, eye = p.y + 1.6, d = Math.hypot(e.x - p.x, e.z - p.z);
      p.pitch = Math.atan2(e.y + e.height * f - eye, d);
    }, [e, f]);
  };
  const click = async () => { await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up(); await pg.waitForTimeout(400); };
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.evaluate(() => { for (const e of window.__jh.enemies) e.type = null; });   // robots passifs
    await pg.click('#btn-new');
    await pg.mouse.move(640, 360);
    // barre d'état : 4 armes, pistolet à l'infini, 2 grenades
    assert.equal(await pg.locator('#arms li').count(), 6);
    assert.match(await pg.textContent('#arms li:nth-child(4)'), /4.*Pistolet.*∞/s);
    assert.equal(await pg.textContent('#st-gren b'), '2');
    // pistolet en main (touche 4)
    await pg.keyboard.press('Digit4');
    await pg.waitForTimeout(400);
    assert.equal(await pg.textContent('#st-ammo .lab'), 'Pistolet');
    assert.equal(await pg.textContent('#st-ammo b'), '∞');
    await pg.screenshot({ path: 'tests/out-t30-pistolet.png' });
    // soldat (60 PV) : un tir au corps = 11, un tir dans la tête = 22
    await tp(21, 18, -Math.PI / 2);
    await aimAt('soldat', 0.35); await click();
    assert.equal((await enemy('soldat')).health, 49, 'tir au corps');
    await aimAt('soldat', 0.88); await click();
    assert.equal((await enemy('soldat')).health, 27, 'tir dans la tête : dégâts doublés');
    assert.match(await pg.getAttribute('#hitmark', 'class'), /head/);
    // impact persistant au sol
    await pg.evaluate(() => { window.__jh.player.pitch = -0.9; });
    await click();
    assert.ok((await pg.evaluate(() => window.__jh.fx.counts().holes)) >= 1, 'impact au sol');
    // coup de crosse (V) sur la mini-araignée
    await tp(13, 21.1, Math.PI, -0.2);
    await pg.waitForTimeout(200);
    await pg.keyboard.press('KeyV');
    await pg.waitForTimeout(80);
    await pg.screenshot({ path: 'tests/out-t30-crosse.png' });
    await pg.waitForTimeout(400);
    assert.ok((await enemy('rampant')).dead, 'rampant détruit à la crosse');
    assert.ok((await pg.evaluate(() => window.__jh.fx.counts().oil)) >= 1, 'flaque d\'huile');
    // grenade (G) lancée vers le soldat : elle vole, puis explose
    await tp(21, 18, -Math.PI / 2, -0.25);
    await pg.waitForTimeout(200);
    await pg.keyboard.press('KeyG');
    await pg.waitForTimeout(100);
    assert.equal(await pg.evaluate(() => window.__jh.grenades.list.length), 1, 'grenade en vol');
    assert.equal(await pg.textContent('#st-gren b'), '1');
    await pg.screenshot({ path: 'tests/out-t30-grenade.png' });
    await pg.waitForTimeout(2600);
    assert.equal(await pg.evaluate(() => window.__jh.grenades.list.length), 0, 'grenade explosée');
    assert.ok((await enemy('soldat')).dead, 'soldat détruit par la grenade');
    assert.ok((await pg.evaluate(() => window.__jh.fx.counts().scorch)) >= 1, 'brûlure au sol');
    // fusil vide : le pistolet prend le relais
    await pg.keyboard.press('Digit1');
    await pg.waitForTimeout(400);
    await pg.evaluate(() => { window.__jh.weapons.ammo.shotgun = 0; });
    await click();
    assert.match(await pg.textContent('#msg'), /munitions/);
    assert.equal(await pg.evaluate(() => window.__jh.weapons.current), 'pistol');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
