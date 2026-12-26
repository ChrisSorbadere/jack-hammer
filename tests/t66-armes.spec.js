import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const SOL = ['machinegun', 'rocket', 'shrinker', 'cryo', 'shrinkcells', 'cryotank'];
const DEF = {
  id: 'essai-arsenal', name: 'Essai arsenal', cell: 2,
  rows: ['##########', '#........#', '#........#', '#........#', '#........#', '##########'],
  legend: {}, start: [1, 2, -Math.PI / 2], props: [], pickups: SOL.map((type, i) => ({ type, x: 5 + i * 2, z: 3 })),
};
const TOUCHES = { shotgun: 1, machinegun: 2, rocket: 3, pistol: 4, shrinker: 7, cryo: 8 };
// pièce mobile observée pendant le tir : position ou rotation qui doit varier
const MOBILE = { shotgun: 'v.pieces.pompe.position.z', pistol: 'v.pieces.glissiere.position.z', machinegun: 'v.pieces.canons.rotation.z' };

test('T66 — six armes : canon vers l\'avant, à l\'écran, légères ; pièces mobiles ; objets à ramasser visibles', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    const sol = await J(() => window.__jh.pickups.map(p => { let n = 0, t = 0; p.mesh.traverse(o => { if (o.isMesh) { n++; t += o.geometry.attributes.position.count / 3; } }); return [p.type, n, t]; }));
    assert.equal(sol.length, SOL.length); for (const [type, n, t] of sol) assert.ok(n > 0 && n <= 20 && t < 20000, `${type} : ${n} maillages, ${t} triangles`);
    await pg.mouse.move(640, 360);
    await pg.keyboard.type('jhstuff');
    await J(() => Object.assign(window.__jh.player, { x: 14, z: 6, yaw: -Math.PI / 2, pitch: 0 }));
    for (const [id, touche] of Object.entries(TOUCHES)) {
      await pg.keyboard.press('Digit' + touche);
      await pg.waitForFunction(id => window.__jh.vm.id === id, id, { timeout: 5000 });
      await pg.waitForTimeout(600);
      const m = await J(id => {
        const { THREE, vm } = window.__jh, g = vm.models[id], a = vm.armes[id]; g.updateMatrixWorld(true);
        const bout = a.racine.parent.localToWorld(a.bouche.clone().applyEuler(a.racine.rotation)), e = bout.clone().project(vm.camera);
        let tri = 0, n = 0; g.traverse(o => { if (o.isMesh) { n++; tri += o.geometry.attributes.position.count / 3; } });
        return { visible: g.visible, avant: bout.z - g.position.z, ex: e.x, ey: e.y, tri, n };
      }, id);
      assert.ok(m.visible && m.avant < -0.12, id + ' : canon vers l\'avant ' + JSON.stringify(m));
      assert.ok(m.ex > -0.1 && m.ex < 0.5 && m.ey > -0.6 && m.ey < 0.35, id + ' : bout du canon à l\'écran ' + JSON.stringify(m));
      assert.ok(m.tri < 32000 && m.n <= 25, id + ' : modèle léger ' + JSON.stringify(m));
      if (MOBILE[id]) {
        await pg.mouse.down();
        const course = await J(([id, quoi]) => new Promise(r => { const v = window.__jh.vm.armes[id], lire = new Function('v', 'return ' + quoi), ys = [], f = () => { ys.push(lire(v)); ys.length < 25 ? requestAnimationFrame(f) : r(Math.max(...ys) - Math.min(...ys)); }; f(); }), [id, MOBILE[id]]);
        await pg.mouse.up();
        assert.ok(course > 0.5, `${id} : la pièce mobile bouge (${course})`);
      }
    }
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
