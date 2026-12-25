import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const DEF = {
  id: 'essai-marteau', name: 'Essai marteau', cell: 2,
  rows: ['##########', '#........#', '#........#', '#........#', '####X#####', '##########'],
  legend: { X: { solid: true, breakable: { floor: 0 } } },
  start: [4, 2, Math.PI], props: [], pickups: [{ type: 'drill', x: 13, z: 3 }],
};

test('T65 — marteau-piqueur en main : burin vers l\'avant et visible, il frappe quand on fore ; objet à ramasser visible', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, pitch) => J(([x, z, yaw, pitch]) => { const p = window.__jh.player; Object.assign(p, { x, z, yaw, pitch, y: 0, vx: 0, vz: 0 }); }, [x, z, yaw, pitch]);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await pg.mouse.move(640, 360);
    await tp(8.5, 4.5, -2.1 + Math.PI / 2, -0.35);
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: 'tests/out-t65-objet.png' });
    await pg.keyboard.type('jhstuff');
    await pg.keyboard.press('Digit9');
    await tp(9, 7, Math.PI, -0.1);
    await pg.waitForTimeout(700);
    await pg.screenshot({ path: 'tests/out-t65-repos.png' });
    const m = await J(() => {
      const { THREE, vm, renderer } = window.__jh, g = vm.models.drill; g.updateMatrixWorld(true);
      const bout = vm.marteau.pieces.burin.localToWorld(new THREE.Vector3(0, -0.64, 0)), poignee = vm.marteau.pieces.poignee.localToWorld(new THREE.Vector3(0, 0.3, 0));
      const e = bout.clone().project(vm.camera);
      let tri = 0, maillages = 0; g.traverse(o => { if (o.isMesh) { maillages++; tri += o.geometry.attributes.position.count / 3; } });
      return { visible: g.visible, bout: bout.z, poignee: poignee.z, ex: e.x, ey: e.y, tri, maillages };
    });
    assert.ok(m.visible);
    assert.ok(m.bout < m.poignee - 0.5, 'le burin est devant, la poignée vers Jack');
    assert.ok(Math.abs(m.ex) < 0.35 && Math.abs(m.ey) < 0.6, 'la pointe est à l\'écran, près du viseur');
    assert.ok(m.tri < 40000 && m.maillages <= 24, 'modèle léger');
    await pg.mouse.down();
    const course = await J(() => new Promise(r => { const ys = []; const f = () => { ys.push(window.__jh.vm.marteau.pieces.burin.position.y); ys.length < 25 ? requestAnimationFrame(f) : r(Math.max(...ys) - Math.min(...ys)); }; f(); }));
    await pg.screenshot({ path: 'tests/out-t65-fore.png' });
    await pg.waitForFunction(() => !window.__jh.level.cells[4 * 10 + 4].solid, null, { timeout: 20000 });
    await pg.mouse.up();
    assert.ok(course > 0.005, 'le burin frappe');
    await pg.waitForTimeout(1500);
    assert.ok(await J(() => Math.abs(window.__jh.vm.marteau.pieces.burin.position.y) < 0.001), 'au repos, il ne bouge plus');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
