import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const DEF = {
  id: 'essai-carte', name: 'Essai carte', cell: 2,
  rows: ['###############', '#.....#.......#', '#.....D.......#', '#.....#.......#', '###.###########', '#.....#.......#', '#.....#....E..#', '###############'],
  legend: { D: { door: { id: 'p' } }, E: { floor: 0, exit: true } },
  start: [2, 2, Math.PI / 2],
  keys: [{ color: 'red', x: 3, z: 11 }],
  pickups: [{ type: 'map', x: 9, z: 3 }],
};

test('T39 — carte automatique : se dessine en explorant, Tab l\'affiche, le plan révèle tout', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await pg.waitForTimeout(500);
    const r0 = await J(() => window.__jh.automap.ratio);
    assert.ok(r0 > 0.05 && r0 < 0.5, `début : ${r0.toFixed(2)}`);
    // on descend dans la pièce du bas : la carte s'agrandit
    await J(() => { const p = window.__jh.player; p.x = 5; p.z = 11; });
    await pg.waitForTimeout(500);
    assert.ok(await J(() => window.__jh.automap.ratio) > r0);
    await pg.keyboard.press('Tab');
    await pg.waitForTimeout(400);
    assert.ok(await pg.isVisible('#automap'));
    await pg.screenshot({ path: 'tests/out-t39-carte.png' });
    // plan du secteur : tout le niveau
    await J(() => { const p = window.__jh.player; p.x = 9; p.z = 3; });
    await pg.waitForTimeout(600);
    assert.equal(await J(() => window.__jh.automap.ratio), 1);
    await pg.screenshot({ path: 'tests/out-t39-plan.png' });
    await pg.keyboard.press('Tab');
    await pg.waitForTimeout(200);
    assert.ok(await pg.isHidden('#automap'));
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
