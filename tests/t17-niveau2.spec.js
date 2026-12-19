// T17 — Niveau 2 « Métro et souterrains » : chargement, énigmes et déclencheurs dans l'ordre de la solution (rame comprise),
// arène et sortie ; mesure relative des images/s (rendu logiciel) face à la rue d'essai.
// ⚠️ Ce test suit la solution (docs/spoilers/niveau-2.md) : ne pas le montrer à Chris.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const fpsOf = pg => pg.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2500) requestAnimationFrame(f); else res(n / 2.5); }; requestAnimationFrame(f); }));

test('T17 — niveau 2 : parcours complet de la solution', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, y, yaw = 0, pitch = 0) => J(([x, z, y, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.y = y; p.vy = 0; p.yaw = yaw; p.pitch = pitch; }, [x, z, y, yaw, pitch]);
  const door = id => J(id => window.__jh.world.doors.find(d => d.id === id).open, id);
  const opened = id => pg.waitForFunction(id => window.__jh.world.doors.find(d => d.id === id).open > 0.5, id, { timeout: 4000 });
  const press = async () => { await pg.waitForTimeout(150); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(150); };
  const spawned = g => pg.waitForFunction(g => window.__jh.enemies.filter(e => e.group === g).every(e => !e.hidden), g, { timeout: 4000 });
  try {
    await pg.goto(b.url + '?test&god&level=metro');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 90000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(500);
    const st = await J(() => { const { player: p, level } = window.__jh; return { id: level.def.id, x: p.x, z: p.z, yaw: p.yaw }; });
    assert.deepEqual(st, { id: 'metro', x: 7, z: 99, yaw: -Math.PI / 2 });
    await pg.screenshot({ path: 'tests/out-t17-depart.png' });
    // 1. station : le relais (embuscade), le guichet (par le conduit) lève la grille des quais
    await tp(52, 98, 0, -Math.PI / 2);
    await spawned('relais');
    assert.equal(await door('grille-quais'), 0);
    await tp(33.5, 83, 0, Math.PI / 2); await press();
    await opened('grille-quais');
    // 2. quais : panne et embuscade ; le poste de manœuvre ouvre la rame
    await tp(70, 84, -3.2, -Math.PI / 2);
    await spawned('quais');
    assert.ok(await J(() => window.__jh.power.isOff('station')), 'panne de courant sur les quais');
    assert.equal(await door('porte-rame'), 0);
    await tp(67, 61.5, -3.2, 0); await press();
    await opened('porte-rame');
    // 3. la rame : les portes se ferment, les parois défilent ; à l'arrivée, la station fantôme
    await tp(87, 63, -3.2, -Math.PI / 2);
    await pg.waitForFunction(() => window.__jh.trains[0].on, null, { timeout: 3000 });
    const off0 = await J(() => window.__jh.texOffset('tunnel_rush.jpg'));
    await pg.waitForTimeout(800);
    assert.notEqual(await J(() => window.__jh.texOffset('tunnel_rush.jpg')), off0, 'les parois défilent');
    await pg.screenshot({ path: 'tests/out-t17-rame.png' });
    await spawned('rame');
    await J(() => { for (const e of window.__jh.enemies) if (e.group === 'rame') window.__jh.kill(e.name); });
    await pg.waitForFunction(() => !window.__jh.trains[0].on, null, { timeout: 18000 });
    await opened('sortie-rame');
    assert.ok(await J(() => window.__jh.power.isOff('tunnels')), 'tunnels dans le noir');
    await tp(108, 60, -3.2, -Math.PI / 2);
    await spawned('fantome');
    // 4. tunnels : l'aiguillage rend le courant et ouvre la cage ; la carte bleue sur la passerelle (embuscade)
    await tp(146.5, 11, -4.4, -Math.PI / 2); await press();
    await opened('cage');
    assert.ok(!(await J(() => window.__jh.power.isOff('tunnels'))), 'courant rétabli');
    await tp(149, 63, -1.2, 0);
    await pg.waitForFunction(() => window.__jh.player.keys.has('blue'), null, { timeout: 3000 });
    await spawned('atelier');
    // 5. porte bleue → égouts : bottes, pompe et vanne lèvent la grille du collecteur ; carte rouge au fond de l'eau
    await tp(115, 23, -4.4, Math.PI / 2); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.key === 'blue').open > 0.5, null, { timeout: 3000 });
    await tp(103, 27, -5.6, 0);
    await pg.waitForFunction(() => window.__jh.player.items.owns('boots'), null, { timeout: 3000 });
    await tp(95, 7.5, -3.6, 0); await press();
    assert.equal(await door('grille-collecteur'), 0, 'une seule vanne ne suffit pas');
    await tp(93, 40.5, -5.6, Math.PI); await press();
    await opened('grille-collecteur');
    await tp(79, 49, -8.6, 0);
    await pg.waitForFunction(() => window.__jh.player.keys.has('red'), null, { timeout: 3000 });
    await spawned('nid');
    // 6. porte rouge → centrale : refroidissement et contrôle (panne) ouvrent la salle des turbines ; local caché
    await tp(58, 10, -5.6, Math.PI / 2); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.key === 'red').open > 0.5, null, { timeout: 3000 });
    await tp(52.5, 37, -5.6, -Math.PI / 2); await press();
    assert.equal(await door('entree-turbines'), 0, 'un seul interrupteur ne suffit pas');
    await tp(49, 43.5, -5.6, 0); await press();
    await opened('entree-turbines');
    assert.ok(await J(() => window.__jh.power.isOff('centrale')), 'panne dans la salle de contrôle');
    await tp(35, 60.5, -5.6, Math.PI); await press();
    await opened('placard-transfo');
    // 7. salle des turbines : trois vagues, le contremaître dans la dernière ; la sortie s'ouvre
    await tp(24, 25, -6, Math.PI / 2);
    await pg.waitForFunction(() => window.__jh.arenas.list[0].state === 'fight', null, { timeout: 4000 });
    for (let k = 0; k < 40; k++) {
      const left = await J(() => { const live = window.__jh.enemies.filter(e => /^turbines/.test(e.group ?? '') && !e.hidden && !e.dead); for (const e of live) window.__jh.kill(e.name); return window.__jh.enemies.filter(e => /^turbines/.test(e.group ?? '') && !e.dead).length; });
      if (!left) break;
      await pg.waitForTimeout(700);
    }
    assert.ok(await J(() => window.__jh.enemies.some(e => e.name === 'contremaitre' && e.dead)), 'mini-boss détruit');
    await opened('sortie-turbines');
    // objectif facultatif : les trois sirènes
    await J(() => { for (const s of window.__jh.world.switches) if (/^sirene/.test(s.id ?? '')) s.on = true; });
    await pg.waitForFunction(() => window.__jh.triggers.list.find(t => t.id === 'sirenes').done, null, { timeout: 3000 });
    // 8. sortie : bilan, puis le niveau 3 (T18)
    await tp(17, 41, -6, Math.PI);
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(900); await pg.keyboard.up('KeyW');
    await pg.waitForSelector('#summary:not([hidden])', { timeout: 5000 });
    assert.match(await pg.textContent('#summary .tally'), /Secrets trouvés\s*\d+ \/ 7/);
    await pg.click('#btn-continue');
    await pg.waitForFunction(() => window.__jh.level?.def.id === 'spatioport' && window.__jh.state === 'playing', null, { timeout: 60000 });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('T17 — niveau 2 : images/s comparables à la rue d\'essai (mesure relative, rendu logiciel)', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const open = async q => {
    await pg.goto(b.url + q);
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 90000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(1200);
  };
  try {
    await open('?test&god');
    const ref = await fpsOf(pg);
    await open('?test&god&level=metro');
    const views = [[7, 99, -Math.PI / 2, 0], [70, 84, -Math.PI / 2, -3.2], [106, 60, -Math.PI / 2, -3.2], [138, 80, -2.3, -4.4], [104, 32, Math.PI / 2, -5.6], [30, 30, 1.2, -6]];
    const out = [];
    for (const [x, z, yaw, y] of views) {
      await J(([x, z, yaw, y]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.y = y; }, [x, z, yaw, y]);
      await pg.waitForTimeout(700);
      out.push(await fpsOf(pg));
    }
    const worst = Math.min(...out);
    console.log(`# images/s — rue d'essai ${ref.toFixed(1)} ; niveau 2 : ${out.map(f => f.toFixed(1)).join(' / ')} (pire ${Math.round(worst / ref * 100)} %)`);
    assert.ok(worst > ref * 0.5, 'le niveau 2 ne doit pas être deux fois plus lent que la rue d\'essai');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
