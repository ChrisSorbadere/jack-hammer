import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T14 — choix de la difficulté : nombre de robots et dégâts subis', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const run = async diff => {
    await pg.click('#btn-new');
    assert.equal(await pg.isVisible('#difficulty'), true);
    await pg.click(`#difficulty [data-diff="${diff}"]`);
    await pg.waitForFunction(() => window.__jh.state === 'playing', null, { timeout: 30000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await J(() => { const j = window.__jh, p = j.player; j.projectiles.spawn({ x: p.x + 3, y: p.y + 1.2, z: p.z }, { x: -1, y: 0, z: 0 }, 20, 10); });
    await pg.waitForFunction(() => window.__jh.stats.health < 100, null, { timeout: 5000 });
    const r = await J(() => ({ robots: window.__jh.enemies.length, health: window.__jh.stats.health, soldat: window.__jh.enemies.find(e => e.name === 'soldat').maxHealth }));
    await pg.keyboard.press('Escape');
    await pg.click('#btn-quit'); await pg.click('#btn-quit-nosave');
    return r;
  };
  try {
    await pg.goto(b.url + '?test&choose');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await pg.screenshot({ path: 'tests/out-t14-difficulte.png' });
    await pg.click('#btn-diff-back');
    const easy = await run('easy'), brutal = await run('brutal'), normal = await run('normal');
    assert.equal(easy.health, 95);
    assert.equal(normal.health, 90);
    assert.equal(brutal.health, 84);
    assert.ok(brutal.robots - easy.robots >= 4, `robots : ${easy.robots} / ${normal.robots} / ${brutal.robots}`);
    assert.ok(easy.robots < normal.robots && normal.robots < brutal.robots);
    assert.ok(brutal.soldat > easy.soldat);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
