import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const Q = 'assets/scifi/quadshell.json';
const bot = (name, x, z, hp = 60) => [name, Q, 1.5, x, z, 0, 0.7, { anim: 'Idle', enemy: { health: hp, type: 'soldier' } }];
const DEF = {
  id: 'essai-ameliorations', name: 'Essai améliorations', cell: 2, par: 600,
  rows: ['##############', '#............#', '#............#', '#...........E#', '##############'], legend: { E: { floor: 0, exit: true } },
  start: [1, 2, -Math.PI / 2],
  props: [bot('a', 12, 5), bot('b', 15, 5), bot('c', 18, 5), bot('loin', 20, 3, 200)],
};

test('T48 — rang de fin de niveau → améliorations ; double canon, rafale perforante, roquette téléguidée', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const aim = (x, z, yaw, pitch) => J(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0; p.vx = p.vz = 0; }, [x, z, yaw, pitch]);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => { for (const e of window.__jh.enemies) e.type = { ...e.type, sight: 0, speed: 0 }; });
    await pg.mouse.move(640, 360);
    // sans amélioration : R ne fait rien qu'un conseil
    await pg.keyboard.press('KeyR');
    await pg.waitForTimeout(200);
    assert.match(await pg.textContent('#msg'), /fin de niveau/);
    // rafale perforante : trois soldats alignés, une seule rafale
    await J(() => { const w = window.__jh.weapons; w.upgrades.add('mgPierce'); w.give('machinegun', 100); for (const e of window.__jh.enemies) if (e.name !== 'loin') { e.health = 12; e.staggerUsed = true; } });
    await pg.keyboard.press('Digit2');
    await aim(3, 5, -Math.PI / 2, -0.06);
    await pg.waitForTimeout(500);
    await pg.keyboard.press('KeyR');
    await pg.waitForTimeout(400);
    const dead = await J(() => window.__jh.enemies.filter(e => e.dead).map(e => e.name).sort());
    assert.deepEqual(dead, ['a', 'b', 'c'], 'trois robots traversés');
    assert.equal(await J(() => window.__jh.weapons.ammo.machinegun), 97);
    // roquette téléguidée : tirée droit devant, elle tourne vers le point visé
    await J(() => { const w = window.__jh.weapons; w.upgrades.add('rocketGuided'); w.give('rocket', 5); });
    await pg.keyboard.press('Digit3');
    await aim(3, 5, -Math.PI / 2, 0);
    await pg.waitForTimeout(500);
    await pg.keyboard.press('KeyR');
    await pg.waitForTimeout(150);
    // on vise ensuite le robot éloigné, à côté de la trajectoire
    await J(() => { const p = window.__jh.player; const e = window.__jh.enemies.find(e => e.name === 'loin'); p.yaw = Math.atan2(-(e.x - p.x), -(e.z - p.z)); p.pitch = -0.07; });
    await pg.waitForFunction(() => window.__jh.enemies.find(e => e.name === 'loin').health < 200 || window.__jh.enemies.find(e => e.name === 'loin').dead, null, { timeout: 4000 });
    // fin de niveau : rang et améliorations
    await J(() => { window.__jh.weapons.upgrades.clear(); const p = window.__jh.player; p.x = 25; p.z = 7; });
    await pg.waitForFunction(() => window.__jh.state === 'victory' || window.__jh.state === 'summary', null, { timeout: 5000 });
    const sel = await J(() => window.__jh.state === 'victory' ? '#victory' : '#summary');
    const rank = await pg.getAttribute(sel + ' .rank', 'data-rank');
    const n = { S: 3, A: 2, B: 1, C: 1, D: 0 }[rank];
    assert.equal(await J(() => window.__jh.weapons.upgrades.size), n, 'rang ' + rank);
    if (n) assert.match(await pg.textContent(sel + ' .ups'), /double canon/);
    await pg.waitForTimeout(800);
    await pg.screenshot({ path: 'tests/out-t48-bilan.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
