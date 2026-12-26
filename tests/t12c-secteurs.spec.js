import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// Niveau factice de 4 zones (96 × 48 cases, 72 pièces, 72 lumières, 24 robots) pour mesurer les secteurs.
function bigLevel() {
  const W = 96, H = 48, rows = [];
  for (let j = 0; j < H; j++) {
    let r = '';
    for (let i = 0; i < W; i++) {
      const zone = 'abcd'[(i < 48 ? 0 : 1) + (j < 24 ? 0 : 2)];
      const border = i === 0 || j === 0 || i === W - 1 || j === H - 1;
      const wall = i % 8 === 0 || j % 8 === 0;
      const door = (i % 8 === 0 && j % 8 === 4) || (j % 8 === 0 && i % 8 === 4);
      r += border || (wall && !door) ? '#' : zone;
    }
    rows.push(r);
  }
  const lights = [], props = [];
  for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++)
    lights.push({ x: (i * 8 + 4) * 2, y: 2.8, z: (j * 8 + 4) * 2, color: [0xffe0b0, 0xb0d0ff, 0xffb070, 0xd0ffd0][(i + j) % 4], intensity: 40, distance: 16 });
  for (let k = 0; k < 24; k++) {
    const i = (k * 5) % 12, j = (k * 7) % 6;
    props.push(['robot' + k, 'assets/scifi/quadshell.json', 1.5, (i * 8 + 3) * 2, (j * 8 + 3) * 2, 0, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }]);
  }
  return {
    name: 'Mesure', cell: 2, start: [4, 4], lights, props,
    legend: {
      '#': { solid: true, top: 6, wallTex: 'wall.png' },
      a: { floor: 0, ceil: Infinity, floorTex: 'asphalt.png' },
      b: { floor: 0, ceil: 3.2, floorTex: 'tiles.png', wallTex: 'wall_lines.png' },
      c: { floor: 0, ceil: 4, floorTex: 'metal.png', wallTex: 'metal_wall.png' },
      d: { floor: 0, ceil: 3.2, floorTex: 'planks.png', wallTex: 'wall_garage.png' },
    },
    rows,
  };
}

test('T12c — secteurs : géométrie découpée, lumières en réserve, robots lointains endormis', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await J(def => window.__jh.loadLevel(def), bigLevel());
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.waitForTimeout(1500);
    const info = await J(() => {
      const { scene, renderer } = window.__jh;
      const level = [];
      scene.traverse(o => { if (o.name?.startsWith('level:')) level.push(o); });
      const total = level.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
      const lights = [];
      scene.traverse(o => { if (o.isPointLight && o.parent?.userData.pool) lights.push(o.intensity); });
// renderer.info ne donne que le dernier rendu (l'arme en main) : on compte les maillages du niveau réellement dessinés (T66)
      let drawn = 0;
      for (const m of level) m.onBeforeRender = () => { drawn += m.geometry.attributes.position.count / 3; };
      renderer.render(scene, window.__jh.camera);
      for (const m of level) delete m.onBeforeRender;
      return { sectors: new Set(level.map(m => m.name.split('|')[0])).size, total, drawn,
        lights: lights.length, lit: lights.filter(i => i > 0).length, sleeping: window.__jh.enemies.filter(e => Math.hypot(e.x - window.__jh.player.x, e.z - window.__jh.player.z) > 50).length };
    });
    assert.equal(info.sectors, 18, '6 × 3 secteurs');
    assert.ok(info.drawn < info.total * 0.6, `secteurs hors champ non dessinés (${info.drawn}/${info.total} triangles)`);
    assert.equal(info.lights, 6, 'réserve de 6 lumières');
    assert.ok(info.lit >= 1 && info.lit <= 6);
    assert.ok(info.sleeping > 10, 'robots lointains');
    // en traversant le niveau, les lumières suivent le joueur
    await J(() => { const p = window.__jh.player; p.x = 180; p.z = 88; });
    await pg.waitForTimeout(600);
    const far = await J(() => { const out = []; window.__jh.scene.traverse(o => { if (o.isPointLight && o.parent?.userData.pool && o.intensity > 0) out.push(Math.hypot(o.position.x - 180, o.position.z - 88)); }); return out; });
    assert.ok(far.length >= 1 && far.every(d => d < 25), 'lumières proches du joueur : ' + far.map(Math.round));
    // mesure relative (logiciel, sans carte graphique) : notée dans PLAN.md, pas de seuil strict
    const fps = await J(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(n / 3); }; requestAnimationFrame(f); }));
    console.log('# images/s (niveau 4 zones, rendu logiciel) :', fps.toFixed(1), '— triangles dessinés', info.drawn, '/', info.total);
    await pg.screenshot({ path: 'tests/out-t12c-secteurs.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
