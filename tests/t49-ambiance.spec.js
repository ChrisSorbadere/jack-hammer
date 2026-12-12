import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// une salle fermée (zone « salle », écho de parking, inquiétante), quatre plafonniers dont un qui grésille ;
// en avançant, panne de courant de 6 s
const DEF = {
  id: 'essai-ambiance', name: 'Essai ambiance', cell: 2,
  rows: ['############', '#..........#', '#..........#', '#..........#', '#..........#', '############'],
  legend: { '.': { floor: 0, ceil: 3, zone: 'salle' } },
  zones: { salle: { fog: [0x15171b, 14, 60], hemi: [0xe8ecf4, 0x34322c, 0.8], moon: 0, ambience: 'in', reverb: 'parking', eerie: true } },
  start: [1, 2, -Math.PI / 2],
  lights: [
    { x: 6, y: 2.8, z: 4, color: 0xfff0d8, intensity: 40, distance: 14 },
    { x: 14, y: 2.8, z: 4, color: 0xfff0d8, intensity: 40, distance: 14, flicker: true },
    { x: 6, y: 2.8, z: 8, color: 0xfff0d8, intensity: 40, distance: 14 },
    { x: 14, y: 2.8, z: 8, color: 0xfff0d8, intensity: 40, distance: 14 },
  ],
  triggers: [{ when: { enter: [6, 1, 7, 4] }, do: [{ power: false, zone: 'salle', time: 6 }] }],
};

test('T49 — grésillement, panne de courant (secours rouge, conseil), lampe torche, sons inquiétants, écho', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await pg.mouse.move(640, 360);
    // la lampe qui grésille varie, les autres non
    const levels = new Set(), steady = new Set();
    for (let k = 0; k < 40; k++) {
      const r = await J(() => window.__jh.lights.userData.pool.filter(p => p.userData.src).map(p => [p.userData.src.flick, Math.round(p.intensity)]));
      for (const [f, i] of r) (f ? levels : steady).add(i);
      await pg.waitForTimeout(100);
    }
    assert.ok(levels.size >= 2, 'grésille : ' + [...levels]);
    assert.equal(steady.size, 1, 'stables : ' + [...steady]);
    await pg.screenshot({ path: 'tests/out-t49-allume.png' });
    // panne : toutes les lampes de la zone à 0, conseil de la lampe torche
    await J(() => { const p = window.__jh.player; p.x = 13; p.z = 5; });
    await pg.waitForFunction(() => window.__jh.power.isOff('salle'), null, { timeout: 3000 });
    await pg.waitForTimeout(800);
    assert.equal(await J(() => window.__jh.lights.userData.pool.filter(p => p.intensity > 0).length), 0);
    assert.match(await pg.textContent('#msg'), /touche L/);
    await pg.screenshot({ path: 'tests/out-t49-panne.png' });
    await pg.keyboard.press('KeyL');
    await pg.waitForTimeout(300);
    assert.ok(await J(() => window.__jh.getTorch() && window.__jh.torch.intensity > 0), 'lampe torche allumée');
    await pg.screenshot({ path: 'tests/out-t49-torche.png' });
    // sons inquiétants (zone inquiétante + panne) et écho de parking
    await pg.waitForFunction(() => window.__jh.getEerie(), null, { timeout: 6000 });
    // le courant revient tout seul
    await pg.waitForFunction(() => !window.__jh.power.isOff('salle'), null, { timeout: 8000 });
    await pg.keyboard.press('KeyL');
    await pg.waitForTimeout(200);
    assert.equal(await J(() => window.__jh.torch.intensity), 0);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
