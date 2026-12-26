// T18 — Niveau 3 « Spatioport » : chargement, énigmes et déclencheurs dans l'ordre de la solution (éboulement, ascenseur de la tour,
// sol toxique), arène du pas de tir et sortie ; mesure relative des images/s (rendu logiciel) face à la rue d'essai.
// ⚠️ Ce test suit la solution (docs/spoilers/niveau-3.md) : ne pas le montrer à Chris.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const fpsOf = pg => pg.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2500) requestAnimationFrame(f); else res(n / 2.5); }; requestAnimationFrame(f); }));

test('T18 — niveau 3 : parcours complet de la solution', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, y, yaw = 0, pitch = 0) => J(([x, z, y, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.y = y; p.vy = 0; p.yaw = yaw; p.pitch = pitch; }, [x, z, y, yaw, pitch]);
  const door = id => J(id => window.__jh.world.doors.find(d => d.id === id).open, id);
  const opened = id => pg.waitForFunction(id => window.__jh.world.doors.find(d => d.id === id).open > 0.5, id, { timeout: 4000 });
  const press = async () => { await pg.waitForTimeout(150); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(150); };
  const spawned = g => pg.waitForFunction(g => window.__jh.enemies.filter(e => e.group === g).every(e => !e.hidden), g, { timeout: 4000 });
  try {
    await pg.goto(b.url + '?test&god&level=spatioport');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 90000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(500);
    const st = await J(() => { const { player: p, level } = window.__jh; return { id: level.def.id, x: p.x, z: p.z, yaw: p.yaw }; });
    assert.deepEqual(st, { id: 'spatioport', x: 13, z: 107, yaw: 0 });
    await pg.screenshot({ path: 'tests/out-t18-depart.png' });
    // 1. hangars : porte temporisée de l'atelier, interrupteur de l'atelier ; la grue (surcharge) ; le portail s'ouvre
    await tp(7.2, 101, 0, Math.PI / 2); await press();
    await opened('porte-atelier');
    await tp(17, 67.6, 0, 0); await press();
    assert.equal(await door('portail-terminal'), 0, 'un seul interrupteur ne suffit pas');
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.id === 'porte-atelier').open < 0.5, null, { timeout: 12000 });
    await tp(77, 109, 4, -Math.PI / 2); await press();
    await spawned('surcharge');
    assert.ok(await J(() => window.__jh.power.isOff('hangars')), 'surcharge : panne dans les hangars');
    await opened('portail-terminal');
    // 2. terminal : embuscade aux comptoirs ; la porte jaune refuse
    await tp(60, 52, 0, 0);
    await spawned('comptoirs');
    // 3. entrepôts : l'éboulement derrière Jack ; le rideau du fret ; les douanes ouvrent la chambre froide
    await tp(101, 77, 0, Math.PI);
    await spawned('rayonnages');
    await pg.waitForFunction(() => window.__jh.world.changes.length >= 3, null, { timeout: 3000 });
    await tp(83.5, 87, 0, Math.PI / 2); await press();
    await opened('rideau-fret');
    await tp(141, 73, 0, -Math.PI / 2);
    await pg.waitForFunction(() => window.__jh.player.items.owns('boots'), null, { timeout: 3000 });
    await tp(140.4, 77, 0, -Math.PI / 2); await press();
    await opened('chambre-froide');
    await tp(135, 100, 0, -Math.PI / 2);
    await spawned('froid');
    assert.ok(await J(() => window.__jh.power.isOff('entrepots')), 'panne dans la chambre froide');
    await tp(147, 109, 0, 0);
    await pg.waitForFunction(() => window.__jh.player.keys.has('yellow'), null, { timeout: 3000 });
    await spawned('givre');
    // secret : la cible de l'entrepôt allume le téléporteur des douanes
    await J(() => { window.__jh.world.switches.find(s => s.id === 'cible-saisies').on = true; });
    await pg.waitForFunction(() => window.__jh.world.teleports.filter(t => t.id === 'saisies').every(t => t.active), null, { timeout: 3000 });
    // 4. la tour : porte jaune, ascenseur, vigie (porte d'embarquement) et armurerie cachée
    await tp(25.5, 27, 0, Math.PI / 2); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.key === 'yellow').open > 0.5, null, { timeout: 3000 });
    await tp(14, 21, 0, 0); await press();
    await pg.waitForFunction(() => window.__jh.world.lifts.find(l => l.id === 'ascenseur-tour').pos > 0.99, null, { timeout: 12000 });
    assert.ok(await J(() => window.__jh.player.y > 11), 'Jack est monté avec l\'ascenseur');
    await tp(17, 5.6, 12, 0); await press();
    await opened('porte-embarquement');
    await tp(11.6, 11, 12, Math.PI / 2); await press();
    await opened('armurerie');
    // 5. quais : renforts dans le dos, carte rouge dans le dépôt de carburant (bottes)
    await tp(120, 44, 0, -Math.PI / 2);
    await spawned('renforts');
    await tp(153, 57, 0, 0);
    await pg.waitForFunction(() => window.__jh.player.keys.has('red'), null, { timeout: 3000 });
    await spawned('carburant');
    // 6. porte rouge → pas de tir : trois vagues, le Mech de combat dans la dernière ; le sas s'ouvre
    await tp(124, 33, 0, 0); await press();
    await opened('porte-pas-de-tir');
    await tp(112, 24, 0, 0);
    await pg.waitForFunction(() => window.__jh.arenas.list[0].state === 'fight', null, { timeout: 4000 });
    assert.equal(await door('sas-navette'), 0);
    for (let k = 0; k < 40; k++) {
      const left = await J(() => { const live = window.__jh.enemies.filter(e => /^tir/.test(e.group ?? '') && !e.hidden && !e.dead); for (const e of live) window.__jh.kill(e.name); return window.__jh.enemies.filter(e => /^tir/.test(e.group ?? '') && !e.dead).length; });
      if (!left) break;
      await pg.waitForTimeout(700);
    }
    assert.ok(await J(() => window.__jh.enemies.some(e => e.name === 'mech-de-combat' && e.dead)), 'mini-boss détruit');
    await opened('sas-navette');
    // 7. sortie : bilan, puis le niveau 4 (T19)
    await tp(127, 9, 0, 0);
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(900); await pg.keyboard.up('KeyW');
    await pg.waitForSelector('#summary:not([hidden])', { timeout: 5000 });
    assert.match(await pg.textContent('#summary .tally'), /Secrets trouvés\s*\d+ \/ 7/);
    await pg.click('#btn-continue');
    await pg.waitForFunction(() => window.__jh.level?.def.id === 'vaisseau' && window.__jh.state === 'playing', null, { timeout: 60000 });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('T18 — niveau 3 : images/s comparables à la rue d\'essai (mesure relative, rendu logiciel)', async () => {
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
    await open('?test&god&level=spatioport');
    const views = [[13, 107, 0, 0], [70, 100, Math.PI / 2, 0], [60, 56, 0, 0], [86, 44, Math.PI / 2, 0], [100, 98, -0.6, 0], [130, 52, 0.4, 0], [150, 46, 1.2, 0], [16, 16, 0, 12]];
    const out = [];
    for (const [x, z, yaw, y] of views) {
      await J(([x, z, yaw, y]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.y = y; }, [x, z, yaw, y]);
      await pg.waitForTimeout(700);
      out.push(await fpsOf(pg));
    }
    const worst = Math.min(...out);
    console.log(`# images/s — rue d'essai ${ref.toFixed(1)} ; niveau 3 : ${out.map(f => f.toFixed(1)).join(' / ')} (pire ${Math.round(worst / ref * 100)} %)`);
    assert.ok(worst > ref * 0.5, 'le niveau 3 ne doit pas être deux fois plus lent que la rue d\'essai');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
