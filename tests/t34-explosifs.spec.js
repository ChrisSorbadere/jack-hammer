import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// Couloir d'essai : deux robots passifs, des murs pour la mine
const DEF = {
  id: 'essai-explosifs', name: 'Essai explosifs', cell: 2,
  rows: ['############', '#..........#', '#..........#', '#..........#', '############'],
  start: [1, 2, -Math.PI / 2],
  pickups: [{ type: 'charges', x: 5, z: 5 }, { type: 'mines', x: 5, z: 3 }],
  props: [
    ['cible1', 'assets/scifi/quadshell.json', 0.7, 15, 5, 0, 0.7, { anim: 'Idle', tint: 0xff7060, enemy: { health: 20, type: 'crawler' } }],
    ['cible2', 'assets/scifi/quadshell.json', 1.5, 20.5, 7, 0, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }],
  ],
};

test('T34 — charges télécommandées (lancer, détonateur) et mine laser', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, pitch = 0) => J(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0; p.vx = p.vz = 0; }, [x, z, yaw, pitch]);
  const click = async () => { await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up(); await pg.waitForTimeout(500); };
  const enemy = n => J(n => window.__jh.enemies.find(e => e.name === n).dead, n);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.mouse.move(640, 360);
    // ramasser les charges : arme 5 en main
    await tp(5, 5, -Math.PI / 2);
    await pg.waitForTimeout(500);
    assert.equal(await J(() => window.__jh.weapons.current), 'charge');
    assert.equal(await pg.textContent('#arms li:nth-child(5)'), '5Charges3');
    // lancer une charge vers la mini-araignée : elle roule et attend
    await tp(11, 5, -Math.PI / 2, -0.1);
    await pg.waitForTimeout(300);
    await click();
    assert.equal(await J(() => window.__jh.charges.list.length), 1);
    assert.equal(await pg.textContent('#st-ammo .lab'), 'Détonateur');
    await pg.waitForTimeout(1500);
    assert.ok(!(await enemy('cible1')), 'rien ne saute sans le détonateur');
    await pg.screenshot({ path: 'tests/out-t34-detonateur.png' });
    // détonateur
    await click();
    await pg.waitForTimeout(500);
    assert.equal(await J(() => window.__jh.charges.list.length), 0);
    assert.ok(await enemy('cible1'), 'mini-araignée soufflée');
    // mine laser : ramassée, posée sur le mur nord, le rayon coupe la route du soldat
    await tp(5, 3, 0);
    await pg.waitForTimeout(500);
    assert.equal(await J(() => window.__jh.weapons.current), 'mine');
    await tp(18, 2.9, 0, -0.6);                       // rayon à mi-hauteur du soldat
    await pg.waitForTimeout(400);
    await click();
    assert.equal(await J(() => window.__jh.mines.list.length), 1, 'mine posée');
    await tp(14, 8, -Math.PI / 2);                     // on s'écarte du rayon
    await pg.waitForTimeout(1800);                     // armement
    await pg.screenshot({ path: 'tests/out-t34-mine.png' });
    assert.equal(await J(() => window.__jh.mines.list.length), 1, 'armée, rien ne la coupe');
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'cible2'); e.z = 3.4; e.x = 18.2; });   // le soldat entre dans le rayon, près de la mine
    await pg.waitForTimeout(600);
    assert.equal(await J(() => window.__jh.mines.list.length), 0, 'mine déclenchée');
    assert.ok(await enemy('cible2'), 'soldat détruit');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
