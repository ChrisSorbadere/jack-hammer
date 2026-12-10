import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// Petite salle d'essai : plafonnier, fenêtre (décalque), miroir, bouche d'incendie, fontaine, WC
const DEF = {
  id: 'essai-decor', name: 'Essai décor', cell: 2,
  rows: ['##########', '#........#', '#........#', '#........#', '#........#', '##########'],
  start: [1, 2, 0],
  lights: [{ x: 9, y: 3, z: 5, color: 0xffffff, intensity: 30, distance: 12 }],
  decals: [{ x: 7, z: 2, y: 1.6, w: 1.6, h: 1.2, rot: 0, tex: 'w_lit.webp' }],
  mirrors: [{ x: 13, z: 2.02, y: 1.5, w: 1.6, h: 1.2, rot: 0 }],
  fixtures: [{ kind: 'hydrant', x: 5, z: 9 }, { kind: 'fountain', x: 2.3, z: 6, rot: Math.PI / 2 }],
  props: [['wc', 'assets/furniture/toilet.json', 0.8, 16.8, 9.4, -Math.PI / 2, 0.9]],
};

test('T32 — décor vivant : lampe, vitre et miroir qui cassent, bouche d\'incendie, fontaine, toilettes', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, pitch = 0) => J(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0; p.vx = p.vz = 0; }, [x, z, yaw, pitch]);
  const shot = async () => { await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up(); await pg.waitForTimeout(450); };
  const broken = () => J(() => Object.fromEntries(Object.entries(window.__jh.broken).map(([k, v]) => [k, [...v]])));
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await pg.waitForTimeout(500);
    await pg.mouse.move(640, 360);
    await pg.keyboard.press('Digit4');
    // plafonnier : une balle l'éteint
    await tp(9, 8, 0, Math.atan2(3.1 - 1.6, 3));
    await pg.waitForTimeout(400);
    await shot();
    assert.deepEqual((await broken()).lights, [0], 'plafonnier cassé');
    assert.equal(await J(() => window.__jh.lightsOn()), 0, 'plus aucune lumière allumée');
    // fenêtre : fêlure
    await tp(7, 6, 0, 0);
    await pg.waitForTimeout(300);
    await shot();
    assert.deepEqual((await broken()).glass, [0], 'vitre fêlée');
    assert.equal(await J(() => window.__jh.fx.counts().cracks), 1);
    // miroir : brisé, plus de reflet
    await tp(13, 6, 0, 0);
    await pg.waitForTimeout(600);
    await shot();
    assert.deepEqual((await broken()).mirrors, [0], 'miroir brisé');
    await pg.screenshot({ path: 'tests/out-t32-miroir.png' });
    // bouche d'incendie : un coup de pied l'ouvre ; on y boit
    await J(() => { window.__jh.stats.health = 50; });
    await tp(5, 7.6, Math.PI, -0.3);
    await pg.waitForTimeout(300);
    await pg.keyboard.press('KeyF');
    await pg.waitForTimeout(400);
    assert.deepEqual((await broken()).fixtures, [0], 'bouche d\'incendie ouverte');
    await pg.screenshot({ path: 'tests/out-t32-bouche.png' });
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(300);
    assert.equal(await J(() => window.__jh.stats.health), 55, 'on boit au jet');
    // fontaine
    await tp(4, 6, Math.PI / 2, -0.2);
    await pg.waitForTimeout(1100);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(300);
    assert.equal(await J(() => window.__jh.stats.health), 60, 'fontaine');
    // toilettes : réplique de Jack
    await tp(15.2, 9.4, -Math.PI / 2, -0.2);
    await pg.waitForTimeout(1100);
    await pg.keyboard.press('KeyE');
    await pg.waitForTimeout(300);
    assert.match(await pg.textContent('#subtitle'), /go|Flushed|load/);
    assert.equal(await J(() => window.__jh.stats.health), 65);
    await pg.screenshot({ path: 'tests/out-t32-wc.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
