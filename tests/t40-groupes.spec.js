import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const Q = 'assets/scifi/quadshell.json';
const bot = (name, x, z, more) => [name, Q, 1.5, x, z, 0, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier', ...more } }];
// à gauche : une escouade et son chef ; à droite : une arène fermée par la porte « grille »
const DEF = {
  id: 'essai-groupes', name: 'Essai groupes', cell: 2,
  rows: ['################', '#......#.......#', '#......G.......#', '#......#.......#', '#......#.......#', '################'],
  legend: { G: { door: { id: 'grille' } } },
  start: [1, 2, -Math.PI / 2],
  arenas: [{ id: 'arene', area: [9, 1, 14, 4], doors: ['grille'], waves: ['v1', 'v2'], pause: 1 }],
  props: [
    bot('chef', 10, 3, { squad: 'a', leader: true }), bot('sbire1', 11, 7, { squad: 'a' }), bot('sbire2', 9, 8, { squad: 'a' }),
    bot('vague1', 26, 4, { hidden: true, group: 'v1' }), bot('vague2a', 26, 8, { hidden: true, group: 'v2' }), bot('vague2b', 22, 8, { hidden: true, group: 'v2' }),
  ],
};

test('T40 — escouade (alerte commune, panique quand le chef tombe), apparitions, arène à vagues', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const E = n => J(n => { const e = window.__jh.enemies.find(e => e.name === n); return { dead: e.dead, hidden: e.hidden, state: e.state, panic: e.panic ?? 0 }; }, n);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await pg.waitForTimeout(300);
    // le chef repère Jack : toute l'escouade se réveille
    await J(() => { const j = window.__jh; j.enemies.find(e => e.name === 'chef').wake(j.player); });
    await pg.waitForTimeout(600);
    assert.notEqual((await E('sbire2')).state, 'idle', 'escouade alertée');
    // le chef tombe : les autres paniquent
    await J(() => window.__jh.kill('chef'));
    await pg.waitForTimeout(100);
    assert.ok((await E('sbire1')).panic > 0 && (await E('sbire2')).panic > 0, 'panique');
    // arène : on entre, la porte se ferme et se verrouille, vague 1 apparaît
    await J(() => { const p = window.__jh.player; p.x = 20; p.z = 5; });
    await pg.waitForTimeout(2200);
    assert.ok(!(await E('vague1')).hidden, 'vague 1 apparue');
    assert.ok(await J(() => window.__jh.world.doors.find(d => d.id === 'grille').locked), 'porte verrouillée');
    await pg.screenshot({ path: 'tests/out-t40-arene.png' });
    await J(() => window.__jh.kill('vague1'));
    await pg.waitForTimeout(1800);
    assert.ok(!(await E('vague2a')).hidden && !(await E('vague2b')).hidden, 'vague 2');
    await J(() => { window.__jh.kill('vague2a'); window.__jh.kill('vague2b'); });
    await pg.waitForTimeout(1500);
    assert.ok(!(await J(() => window.__jh.world.doors.find(d => d.id === 'grille').locked)), 'porte libérée');
    assert.match(await pg.textContent('#msg'), /nettoyée/);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
