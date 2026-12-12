import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';
import { robot, ROBOTS } from '../js/robots.js';

// T56 — les dix nouveaux robots (et le mini-boss « Mech de combat ») chargent, s'animent, attaquent et meurent
const ids = Object.keys(ROBOTS);
const DEF = {
  id: 'essai-robots-2', name: 'Essai robots Quaternius', cell: 2,
  rows: ['######################', ...Array(9).fill('#....................#'), '######################'],
  legend: { '.': { floor: 0, ceil: Infinity } },
  start: [10, 1, Math.PI],
  props: [
    ...ids.map((id, k) => robot(id, id, 3.5 + k * 3.8, 11, Math.PI)),
    robot('mechGeorge', 'chef', 22, 18, Math.PI, { type: 'bossMech', health: 700, h: 3.4 }),
  ],
};

test('T56 — robots Quaternius : chargés, animés, ils attaquent et meurent ; mini-boss avec barre de vie', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => { for (const e of window.__jh.enemies) { e._t = e.type; e.type = null; } });   // passifs pour la photo
    await J(() => { const p = window.__jh.player; p.x = 22; p.z = 2.5; p.yaw = Math.PI; p.pitch = -0.05; });
    await pg.waitForTimeout(800);
    const info = await J(() => window.__jh.enemies.map(e => ({ n: e.name, clips: e.allClips.length, anim: e.current?.getClip().name, h: +e.height.toFixed(2) })));
    assert.equal(info.length, 11);
    for (const r of info) { assert.ok(r.clips >= 5 && !!r.anim, JSON.stringify(r)); assert.ok(r.h > 0.5, JSON.stringify(r)); }
    await pg.screenshot({ path: 'tests/out-t56-robots.png' });
    // on les réveille : ils bougent ou tirent (animation de marche, de course ou d'attaque)
    await J(() => { const j = window.__jh; for (const e of j.enemies) { e.type = e._t; if (e.name !== 'chef') e.wake(j.player); } });
    await pg.waitForTimeout(3500);
    const st = await J(() => window.__jh.enemies.filter(e => e.name !== 'chef').map(e => [e.state, e.current?.getClip().name]));
    assert.ok(st.every(([s]) => s !== 'idle'), 'tous réveillés : ' + JSON.stringify(st));
    assert.ok(st.filter(([, a]) => ['Walk', 'Run', 'Shoot', 'Attack'].includes(a)).length >= 4, 'animations de combat : ' + JSON.stringify(st));
    // mini-boss : barre de vie
    await J(() => { const j = window.__jh; j.enemies.find(e => e.name === 'chef').wake(j.player); });
    await pg.waitForTimeout(600);
    assert.ok(await pg.isVisible('#boss'), 'barre du mini-boss');
    await pg.screenshot({ path: 'tests/out-t56-combat.png' });
    // tous détruits
    await J(() => { for (const e of window.__jh.enemies) window.__jh.kill(e.name); });
    await pg.waitForTimeout(1500);
    assert.equal(await J(() => window.__jh.enemies.filter(e => !e.dead).length), 0);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
