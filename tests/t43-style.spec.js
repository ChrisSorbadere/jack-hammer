import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const Q = 'assets/scifi/quadshell.json';
const bot = (name, x, z) => [name, Q, 1.5, x, z, Math.PI / 2, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }];
const DEF = {
  id: 'essai-style', name: 'Essai style', cell: 2, par: 600,
  rows: ['############', '#..........#', '#.........E#', '############'], legend: { E: { floor: 0, exit: true } },
  start: [1, 1, -Math.PI / 2],
  props: [bot('a', 10, 3), bot('b', 12, 3), bot('c', 14, 5)],
};

test('T43 — jauge de style (mots, lettre), sauvegardée ; rang au bilan et record', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => { for (const e of window.__jh.enemies) e.type = { ...e.type, sight: 0, speed: 0 }; });
    await pg.mouse.move(640, 360);
    assert.ok(await pg.locator('#style').isHidden(), 'rien avant le premier robot');
    // deux robots à la suite : un doublé
    await J(() => { window.__jh.kill('a'); window.__jh.kill('b'); });
    await pg.waitForTimeout(200);
    assert.ok(await pg.locator('#style').isVisible());
    assert.match(await pg.textContent('#style ol'), /Doublé/);
    assert.match(await pg.textContent('#style .rk b'), /^[CB]$/);
    await pg.screenshot({ path: 'tests/out-t43-jauge.png' });
    // un tir dans la tête au pistolet
    await pg.keyboard.press('Digit4');
    await J(() => { const p = window.__jh.player; p.x = 9; p.z = 5; p.yaw = -Math.PI / 2; p.pitch = -0.08; p.y = 0; });
    await pg.waitForTimeout(500);
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'c'); e.health = 1; e.staggerUsed = true; });
    await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up();
    await pg.waitForTimeout(300);
    assert.ok(await J(() => window.__jh.enemies.find(e => e.name === 'c').dead), 'abattu');
    assert.match(await pg.textContent('#style ol'), /Dans le mille|Variété|Triplé|Robot détruit/);
    const total = await J(() => window.__jh.style.total);
    assert.ok(total >= 300, String(total));
    // la jauge retombe toute seule
    await pg.waitForTimeout(9000);
    assert.ok(await pg.locator('#style').isHidden(), 'jauge retombée');
    // bilan : rang et record
    await J(() => { const p = window.__jh.player; p.x = 21; p.z = 5; });
    await pg.waitForFunction(() => window.__jh.state === 'victory' || window.__jh.state === 'summary', null, { timeout: 5000 });
    const sel = await J(() => window.__jh.state === 'victory' ? '#victory' : '#summary');
    const rank = await pg.getAttribute(sel + ' .rank', 'data-rank');
    assert.match(rank, /^[SABCD]$/);
    assert.match(await pg.textContent(sel + ' .rank'), /style : [\d\s ]+ points/);
    assert.equal(await J(() => JSON.parse(localStorage.getItem('jh-ranks'))['essai-style']), rank);
    await pg.waitForTimeout(900);
    await pg.screenshot({ path: 'tests/out-t43-rang.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
