import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// couloir vers le nord : salle, conduit bas (0,7 m), salle ; à l'est, une plateforme à 3 m avec son échelle
const DEF = {
  id: 'essai-mouvement', name: 'Essai mouvement', cell: 2,
  rows: ['#########', '#...#hhh#', '#...#ooo#', '#vvv#ooo#', '#...#...#', '#...#...#', '#.......#', '#########'],
  legend: { v: { floor: 0, ceil: 0.7 }, h: { floor: 3, ceil: 6.5 }, o: { floor: 0, ceil: 6.5 } },   // devant l'échelle : haut plafond
  start: [2, 5, 0],
  ladders: [{ x: 13, z: 4, rot: 0, top: 3 }],
};

test('T36 — glissade, ramper dans un conduit, monter à l\'échelle', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw) => J(([x, z, yaw]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = 0; p.y = 0; p.vx = p.vz = 0; }, [x, z, yaw]);
  const P = () => J(() => { const p = window.__jh.player; return { x: p.x, y: p.y, z: p.z, sliding: !!p.sliding, prone: !!p.prone }; });
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await pg.waitForTimeout(300);
    // glissade dans le couloir du bas (vers l'est)
    await tp(3, 13, -Math.PI / 2);
    await pg.keyboard.down('ShiftLeft'); await pg.keyboard.down('KeyW');
    await pg.waitForTimeout(150);
    await pg.keyboard.press('KeyC');
    await pg.waitForTimeout(120);
    const s = await P();
    await pg.keyboard.up('KeyW'); await pg.keyboard.up('ShiftLeft');
    assert.ok(s.sliding, 'glissade');
    await pg.screenshot({ path: 'tests/out-t36-glissade.png' });
    // conduit : accroupi, à plat ventre, on passe de la salle du bas à celle du haut
    await tp(3, 9.5, 0);
    await pg.waitForTimeout(200);
    await pg.keyboard.down('KeyC'); await pg.keyboard.down('KeyW');
    await pg.waitForTimeout(2600);
    const c = await P();
    await pg.screenshot({ path: 'tests/out-t36-conduit.png' });
    await pg.keyboard.up('KeyW'); await pg.keyboard.up('KeyC');
    assert.ok(c.z < 6, `passé le conduit (z ${c.z.toFixed(2)})`);
    // échelle : Avancer face à elle jusqu'à la plateforme
    await tp(13, 4.6, 0);
    await pg.waitForTimeout(200);
    await pg.keyboard.down('KeyW');
    await pg.waitForTimeout(2200);
    await pg.keyboard.up('KeyW');
    const l = await P();
    assert.ok(l.y > 2.9 && l.z < 4, `sur la plateforme (y ${l.y.toFixed(2)}, z ${l.z.toFixed(2)})`);
    await pg.screenshot({ path: 'tests/out-t36-echelle.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
