import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// bassin (eau de 2,4 m), tourelle face à un robot, couloir de rame (parois qui défilent), sortie secrète vers l'entrepôt
const DEF = {
  id: 'essai-moments', name: 'Essai moments', cell: 2,
  rows: ['##################', '#....~~~~#.......#', '#....~~~~#.......#', '#.........r......#', '#LLLLLLLLL#####S##', '#rrrrrrrrr#######', '#RRRRRRRRR#######', '##################'].map(r => r.padEnd(18, '#')),
  legend: {
    '~': { floor: -2.4, water: 2.4, ceil: 4 },
    'r': { zone: 'rame', floor: 0, ceil: 3, floorTex: 'metal.png' },
    'L': { solid: true, top: 4, wallTex: 'tunnel_rush.jpg' }, 'R': { solid: true, top: 4, wallTex: 'tunnel_rush_b.jpg' },
    'S': { floor: 0, ceil: 3, exit: 'entrepot-secret' },
  },
  zones: { rame: { ambience: 'metro' } },
  start: [1, 2, -Math.PI / 2],
  trains: [{ id: 'rame', zone: 'rame', speed: 14 }],
  fixtures: [{ kind: 'turret', x: 23, z: 5, rot: -Math.PI / 2 }],
  props: [['cible', 'assets/scifi/quadshell.json', 1.5, 32, 5, 0, 0.7, { anim: 'Idle', enemy: { health: 300, type: 'soldier' } }]],
};

test('T41 — nage et plongée, tourelle, rame qui défile, sortie secrète vers le niveau secret', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, pitch = 0, y = 0) => J(([x, z, yaw, pitch, y]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = y; p.vx = p.vz = p.vy = 0; }, [x, z, yaw, pitch, y]);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => { for (const e of window.__jh.enemies) e.type = { ...e.type, sight: 0, speed: 0 }; });
    await pg.mouse.move(640, 360);
    // bassin : on plonge, l'air baisse
    await tp(13, 3, 0, 0, 0);
    await pg.waitForTimeout(600);
    assert.ok(await J(() => window.__jh.player.swimming), 'nage');
    await pg.keyboard.down('KeyC'); await pg.waitForTimeout(1500);
    assert.ok(await J(() => window.__jh.player.underwater), 'sous l\'eau');
    assert.ok(await J(() => window.__jh.breath.ratio < 1));
    assert.ok(await pg.isVisible('#air'));
    await pg.screenshot({ path: 'tests/out-t41-plongee.png' });
    await pg.keyboard.up('KeyC');
    // tourelle : E pour monter, on tire sur le robot, Sauter pour descendre
    await tp(21.8, 5, -Math.PI / 2, 0, 0);            // derrière la tourelle, face au robot
    await pg.waitForTimeout(300);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(300);
    assert.ok(await J(() => !!window.__jh.getMounted()), 'aux commandes');
    assert.equal(await pg.textContent('#st-ammo .lab'), 'Tourelle');
    await J(() => { window.__jh.player.pitch = -0.04; });
    await pg.mouse.down(); await pg.waitForTimeout(900); await pg.mouse.up();
    assert.ok(await J(() => window.__jh.enemies[0].health < 300), 'robot touché');
    await pg.screenshot({ path: 'tests/out-t41-tourelle.png' });
    await pg.keyboard.press('Space');
    await pg.waitForTimeout(200);
    assert.ok(await J(() => !window.__jh.getMounted()), 'descendu');
    // rame : les parois défilent
    await tp(9, 11, -Math.PI / 2);
    const o1 = await J(() => window.__jh.THREE && [...document.querySelectorAll('canvas')].length);
    const off = () => J(() => window.__jh.texOffset('tunnel_rush.jpg'));
    const a = await off(); await pg.waitForTimeout(500); const c = await off();
    assert.ok(o1 && a !== c, `défile (${a} → ${c})`);
    await pg.screenshot({ path: 'tests/out-t41-rame.png' });
    // sortie secrète → bilan → niveau secret
    await tp(31, 9, 0);
    await pg.waitForFunction(() => window.__jh.state === 'summary', null, { timeout: 5000 });
    assert.match(await pg.textContent('#summary-title'), /sortie secrète/);
    await pg.click('#btn-continue');
    await pg.waitForFunction(() => window.__jh.def?.id === 'entrepot-secret', null, { timeout: 60000 });
    await pg.waitForTimeout(800);
    await pg.screenshot({ path: 'tests/out-t41-entrepot.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
