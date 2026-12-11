import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const F = 'assets/furniture/';
// une rangée d'objets face à Jack : écran, chaise, plante, carton, livres
const DEF = {
  id: 'essai-decor', name: 'Essai décor', cell: 2,
  rows: ['##########', '#........#', '#........#', '#........#', '#........#', '##########'],
  start: [1, 2, -Math.PI / 2],
  props: [
    ['ecran', F + 'computerScreen.json', 0.5, 9, 3, -Math.PI / 2, 1],
    ['chaise', F + 'chair.json', 0.9, 9, 5, -Math.PI / 2, 1],
    ['plante', F + 'pottedPlant.json', 1.0, 9, 7, 0, 1],
    ['carton', F + 'cardboardBoxClosed.json', 0.6, 9, 9, 0, 1],
  ],
};

test('T47 — écran grillé, chaise renversée, plante couchée, carton éventré (butin) ; tout reste cassé', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const shootAt = async (z, pitch) => {
    await J(([z, pitch]) => { const p = window.__jh.player; p.x = 4; p.z = z; p.yaw = -Math.PI / 2; p.pitch = pitch; p.y = 0; }, [z, pitch]);
    await pg.waitForTimeout(250);
    await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up();
    await pg.waitForTimeout(1100);
  };
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await pg.mouse.move(640, 360);
    const before = await J(() => window.__jh.pickups.length);
    // jusqu'à trois coups de fusil par objet (dispersion des plombs)
    for (const [k, z, pitch] of [[0, 3, -0.2], [1, 5, -0.25], [2, 7, -0.15], [3, 9, -0.28]])
      for (let n = 0; n < 3 && !(await J(k => window.__jh.broken.props.has(k), k)); n++) await shootAt(z, pitch);
    const broken = await J(() => [...window.__jh.broken.props].sort());
    assert.deepEqual(broken, [0, 1, 2, 3], 'les quatre objets cassés');
    const tilt = await J(() => { const o = window.__jh.scene.getObjectByName('chaise'); return Math.abs(o.quaternion.x) + Math.abs(o.quaternion.z); });
    assert.ok(tilt > 0.4, 'chaise renversée');
    assert.ok(await J(() => window.__jh.pickups.length) >= before, 'butin éventuel du carton');
    await J(() => { const p = window.__jh.player; p.x = 5; p.z = 6; p.yaw = -Math.PI / 2; p.pitch = -0.3; });
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: 'tests/out-t47-decor.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
