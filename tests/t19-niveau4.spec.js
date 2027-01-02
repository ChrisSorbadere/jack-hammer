// T19 — Niveau 4 « Vaisseau-mère » : chargement, énigmes et déclencheurs dans l'ordre de la solution (salle de tri, poste, sas,
// geôliers, carte bleue, éboulement, trois stabilisateurs dont un à la nage, téléporteur de la galerie), arène, sortie et passage au combat final ;
// mesure relative des images/s (rendu logiciel) face à la rue d'essai.
// ⚠️ Ce test suit la solution (docs/spoilers/niveau-4.md) : ne pas le montrer à Chris.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const fpsOf = pg => pg.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2500) requestAnimationFrame(f); else res(n / 2.5); }; requestAnimationFrame(f); }));
const E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI, N = 0;   // regard vers l'est, l'ouest, le sud, le nord

test('T19 — niveau 4 : parcours complet de la solution', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, y, yaw = 0, pitch = 0) => J(([x, z, y, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.y = y; p.vy = 0; p.yaw = yaw; p.pitch = pitch; }, [x, z, y, yaw, pitch]);
  const door = id => J(id => window.__jh.world.doors.find(d => d.id === id).open, id);
  const opened = id => pg.waitForFunction(id => window.__jh.world.doors.find(d => d.id === id).open > 0.5, id, { timeout: 5000 });
  const press = async () => { await pg.waitForTimeout(150); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(150); };
  const isOn = id => J(id => window.__jh.world.switches.find(s => s.id === id).on, id);
  const spawned = g => pg.waitForFunction(g => window.__jh.enemies.filter(e => e.group === g).every(e => !e.hidden), g, { timeout: 5000 });
  try {
    await pg.goto(b.url + '?test&god&level=vaisseau');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 90000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(500);
    const st = await J(() => { const { player: p, level } = window.__jh; return { id: level.def.id, x: p.x, z: p.z, yaw: p.yaw }; });
    assert.deepEqual(st, { id: 'vaisseau', x: 9, z: 111, yaw: 0 });
    // 1. soute : la salle de tri (embuscade, interrupteur du poste), le poste du quartier-maître (sas, panne, embuscade)
    await tp(66, 100, 0, E);
    await spawned('tri');
    assert.equal(await door('porte-poste'), 0);
    await tp(74.2, 89, 0, E); await press();
    await opened('porte-poste');
    await tp(67, 110.2, 0, S); await press();
    assert.ok(await isOn('stase-1'), 'capsule de stase 1');
    await tp(11, 65.8, 3.6, N); await press();
    await opened('sas-soute');
    await spawned('conteneurs');
    assert.ok(await J(() => window.__jh.power.isOff('soute')), 'panne dans la soute');
    // 2. sas : la porte se referme derrière Jack, la porte intérieure s'ouvre 3 s plus tard
    await tp(43, 67, 0, N);
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.id === 'sas-soute').locked, null, { timeout: 3000 });
    await opened('sas-interieur');
    await spawned('accueil');
    // 3. couloirs : les geôliers détruits ouvrent les cellules ; la carte bleue réveille les évadés ; les bottes
    assert.equal(await door('cellules'), 0);
    await J(() => { for (const n of ['geole-chef', 'geole-tireur', 'geole-soldat']) window.__jh.kill(n); });
    await opened('cellules');
    await tp(9, 5, 0, N);
    await pg.waitForFunction(() => window.__jh.player.keys.has('blue'), null, { timeout: 3000 });
    await spawned('evades');
    await tp(29, 5.8, 0, N); await press();
    assert.ok(await isOn('stase-2'), 'capsule de stase 2');
    await tp(59, 41, 0, N);
    await pg.waitForFunction(() => window.__jh.player.items.owns('boots'), null, { timeout: 3000 });
    // 4. porte bleue → salle du réacteur : éboulement ; trois stabilisateurs
    await tp(80.8, 59, 0, E); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.key === 'blue').open > 0.5, null, { timeout: 3000 });
    await tp(100, 80, 0, E);
    await pg.waitForFunction(() => window.__jh.world.changes.length >= 3, null, { timeout: 3000 });
    await tp(105, 63.8, 0, N); await press();
    assert.ok(await isOn('stab-1'));
    await tp(99.8, 67, 0, W); await press();
    assert.ok(await isOn('stase-3'), 'capsule de stase 3');
    await pg.waitForFunction(() => window.__jh.triggers.list.find(t => t.id === 'stase').done, null, { timeout: 3000 });
    await tp(154.2, 81, 0, E); await press();
    await spawned('fuite');
    assert.equal(await door('porte-pont'), 0, 'deux stabilisateurs ne suffisent pas');
    // le troisième, à la nage : bassin, tunnel noyé, chambre noyée, salle des pompes
    await tp(110, 106, -2.6, E);
    await pg.waitForTimeout(400);
    assert.ok(await J(() => window.__jh.player.y < 0), 'Jack est dans le bassin');
    await tp(140.2, 109, 0, E); await press();
    await opened('porte-pompes');
    await opened('porte-pont');
    await spawned('surchauffe');
    assert.ok(await J(() => window.__jh.power.isOff('machines')), 'surchauffe : panne dans les machines');
    // secret : la cible du réacteur allume le téléporteur de la salle de contrôle
    await J(() => { window.__jh.world.switches.find(s => s.id === 'cible-capsule').on = true; });
    await pg.waitForFunction(() => window.__jh.world.teleports.filter(t => t.id === 'capsule').every(t => t.active), null, { timeout: 3000 });
    // 5. pont : la porte ouest (raccourci), l'armurerie cachée, la navigation et le téléporteur de la galerie
    await tp(87, 9.8, 0, N); await press();
    await opened('porte-ouest');
    await tp(116.2, 55, 0, E); await press();
    await opened('armurerie');
    await tp(111, 27.8, 0, N); await press();
    await pg.waitForFunction(() => window.__jh.world.teleports.filter(t => t.id === 'galerie').every(t => t.active), null, { timeout: 3000 });
    await tp(113, 21, 0, N);
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(500); await pg.keyboard.up('KeyW');
    await pg.waitForFunction(() => window.__jh.player.z < 8 && window.__jh.player.y > 4, null, { timeout: 4000 });
    await tp(122.6, 5, 4.4, E);
    await pg.waitForFunction(() => window.__jh.player.keys.has('red'), null, { timeout: 3000 });
    await spawned('trophees');
    // 6. porte rouge → arène : trois vagues, le Garde du commandant dans la dernière ; le sas s'ouvre
    await tp(124.2, 15, 0, E); await press();
    await opened('porte-rouge');
    await tp(140, 40, 0, N);
    await pg.waitForFunction(() => window.__jh.arenas.list[0].state === 'fight', null, { timeout: 4000 });
    assert.equal(await door('sas-sortie'), 0);
    for (let k = 0; k < 40; k++) {
      const left = await J(() => { const live = window.__jh.enemies.filter(e => /^a\d/.test(e.group ?? '') && !e.hidden && !e.dead); for (const e of live) window.__jh.kill(e.name); return window.__jh.enemies.filter(e => /^a\d/.test(e.group ?? '') && !e.dead).length; });
      if (!left) break;
      await pg.waitForTimeout(700);
    }
    assert.ok(await J(() => window.__jh.enemies.some(e => e.name === 'garde-du-commandant' && e.dead)), 'mini-boss détruit');
    await opened('sas-sortie');
    // 7. sortie : bilan, puis le combat final (T20)
    await tp(143, 7, 0, N);
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(900); await pg.keyboard.up('KeyW');
    await pg.waitForSelector('#summary:not([hidden])', { timeout: 5000 });
    assert.match(await pg.textContent('#summary .tally'), /Secrets trouvés\s*\d+ \/ 7/);
    await pg.click('#btn-continue');
    await pg.waitForFunction(() => window.__jh.level?.def.id === 'boss' && window.__jh.state === 'playing', null, { timeout: 60000 });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('T19 — niveau 4 : images/s comparables à la rue d\'essai (mesure relative, rendu logiciel)', async () => {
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
    await open('?test&god&level=vaisseau');
    const views = [[9, 111, 0, 0], [40, 100, 0.8, 0], [66, 100, 0, 0], [40, 59, Math.PI / 2, 0], [92, 80, -1.3, 0], [138, 98, 0.8, 0], [97, 52, 0, 0], [104, 14, -Math.PI / 2, 0], [136, 52, 0, 0]];
    const out = [];
    for (const [x, z, yaw, y] of views) {
      await J(([x, z, yaw, y]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.y = y; }, [x, z, yaw, y]);
      await pg.waitForTimeout(700);
      out.push(await fpsOf(pg));
    }
    const worst = Math.min(...out);
    console.log(`# images/s — rue d'essai ${ref.toFixed(1)} ; niveau 4 : ${out.map(f => f.toFixed(1)).join(' / ')} (pire ${Math.round(worst / ref * 100)} %)`);
    assert.ok(worst > ref * 0.5, 'le niveau 4 ne doit pas être deux fois plus lent que la rue d\'essai');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
