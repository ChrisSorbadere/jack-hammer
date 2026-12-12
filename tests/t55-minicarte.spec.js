import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const DEF = {
  id: 'essai-minicarte', name: 'Essai mini-carte', cell: 2,
  rows: ['###############', '#.....#.......#', '#.....D.......#', '#.....#.......#', '###.###########', '#.....#.......#', '#.....#....E..#', '###############'],
  legend: { D: { door: { id: 'p', key: 'red' } }, E: { floor: 0, exit: true } },
  start: [2, 2, Math.PI / 2],
  keys: [{ color: 'red', x: 3, z: 11 }],
};

test('T55 — mini-carte : visible en jeu, tourne avec Jack, cachée avec la grande carte, option mémorisée', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  // pixel au-dessus du centre de la mini-carte (devant Jack)
  const ahead = () => J(() => { const c = document.getElementById('minimap'), g = c.getContext('2d'); const W = c.width; return [...g.getImageData(W / 2, W * 0.35, 1, 1).data].slice(0, 3); });
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await pg.waitForTimeout(600);
    assert.ok(await pg.isVisible('#minimap'), 'visible en jeu');
    // regard vers un mur proche, puis vers la salle : ce qu'on voit devant change
    await J(() => { const p = window.__jh.player; p.x = 3; p.z = 3; p.yaw = 0; });           // devant = -z : le mur du haut
    await pg.waitForTimeout(300);
    const a = await ahead();
    await J(() => { window.__jh.player.yaw = Math.PI; });                                     // devant = +z : la pièce et le couloir
    await pg.waitForTimeout(300);
    const c = await ahead();
    assert.notDeepEqual(a, c, `la mini-carte tourne : ${a} / ${c}`);
    await pg.screenshot({ path: 'tests/out-t55-minicarte.png' });
    await pg.keyboard.press('Tab');
    await pg.waitForTimeout(300);
    assert.ok(await pg.isHidden('#minimap'), 'cachée quand la grande carte est ouverte');
    await pg.keyboard.press('Tab');
    await pg.waitForTimeout(300);
    assert.ok(await pg.isVisible('#minimap'));
    // option désactivée : cachée, et mémorisée
    await J(() => { const box = document.getElementById('opt-minimap'); box.checked = false; box.dispatchEvent(new Event('change')); });
    await pg.waitForTimeout(200);
    assert.ok(await pg.isHidden('#minimap'), 'option désactivée');
    assert.equal(await J(() => localStorage.getItem('jh-minimap')), '0');
    await J(() => { const box = document.getElementById('opt-minimap'); box.checked = true; box.dispatchEvent(new Event('change')); });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
