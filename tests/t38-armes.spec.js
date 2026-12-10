import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const Q = 'assets/scifi/quadshell.json';
const DEF = {
  id: 'essai-armes2', name: 'Essai armes 2', cell: 2,
  rows: ['##########', '#........#', '#........#', '#........#', '#...X....#', '##########'],
  legend: { X: { solid: true, breakable: { floor: 0 } } },
  start: [1, 2, -Math.PI / 2],
  mirrors: [{ x: 14, z: 2.02, y: 1.5, w: 3, h: 1.8, rot: 0 }],
  props: [
    ['petit', Q, 1.5, 12, 5, Math.PI / 2, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }],
    ['glace', Q, 1.5, 9, 3, Math.PI / 2, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }],
  ],
};

test('T38 — rayon réducteur (et son retour par le miroir), canon cryogénique, marteau-piqueur, code « jhstuff »', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, pitch = 0) => J(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0; p.vx = p.vz = 0; }, [x, z, yaw, pitch]);
  const E = n => J(n => { const e = window.__jh.enemies.find(e => e.name === n); return { dead: e.dead, tiny: e.tiny ?? 0, frozen: e.frozen ?? 0 }; }, n);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => { for (const e of window.__jh.enemies) e.type = { ...e.type, sight: 0, speed: 0, kind: 'shooter' }; });   // passifs et immobiles, mais sensibles aux armes
    await pg.mouse.move(640, 360);
    await pg.keyboard.type('jhstuff');
    await pg.waitForTimeout(200);
    assert.equal(await J(() => window.__jh.weapons.owned.size), 9, 'tout l\'arsenal');
    // rayon réducteur (7) sur « petit », puis on l'écrase
    await pg.keyboard.press('Digit7');
    await tp(4, 5, -Math.PI / 2, -0.15);
    await pg.waitForTimeout(500);
    await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up();
    await pg.waitForTimeout(900);
    assert.ok((await E('petit')).tiny > 0, 'réduit');
    await pg.screenshot({ path: 'tests/out-t38-reduit.png' });
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'petit'); window.__jh.player.x = e.x; window.__jh.player.z = e.z; });
    await pg.waitForTimeout(300);
    assert.ok((await E('petit')).dead, 'écrasé');
    // miroir : le rayon revient et réduit Jack
    await tp(14, 6, 0, 0);
    await pg.waitForTimeout(900);
    await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up();
    await pg.waitForTimeout(900);
    assert.ok(await J(() => window.__jh.player.tiny > 0), 'Jack réduit par son propre rayon');
    await J(() => { window.__jh.player.tiny = 0; });
    // canon cryogénique (8) sur « glace », puis un coup de pied : en éclats
    await pg.keyboard.press('Digit8');
    await tp(5, 3, -Math.PI / 2, -0.12);
    await pg.waitForTimeout(500);
    await pg.mouse.down(); await pg.waitForTimeout(1800); await pg.mouse.up();
    assert.ok((await E('glace')).frozen > 0, 'gelé');
    await pg.screenshot({ path: 'tests/out-t38-gel.png' });
    await tp(7.6, 3, -Math.PI / 2, -0.2);
    await pg.waitForTimeout(200);
    await pg.keyboard.press('KeyF');
    await pg.waitForTimeout(300);
    assert.ok((await E('glace')).dead, 'en éclats');
    // marteau-piqueur (9) contre le mur fissuré
    await pg.keyboard.press('Digit9');
    await tp(9, 7.3, Math.PI, -0.1);                  // face au mur fissuré (au sud)
    await pg.waitForTimeout(500);
    await pg.mouse.down(); await pg.waitForTimeout(3400); await pg.mouse.up();
    assert.equal(await J(() => window.__jh.level.cells[4 * 10 + 4].solid), false, 'mur percé');
    await pg.screenshot({ path: 'tests/out-t38-piqueur.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
