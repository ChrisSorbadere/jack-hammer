// T20 — Boss « Le commandant » : chargement, énigmes et déclencheurs dans l'ordre de la solution (escouade du quai, aiguillage,
// purges, carte jaune, éboulement, carte rouge, armurerie), combat final (bouclier des générateurs, renforts aux phases 2 et 3),
// capsule de sauvetage et écran de victoire avec l'épilogue ; mesure relative des images/s (rendu logiciel) face à la rue d'essai.
// ⚠️ Ce test suit la solution (docs/spoilers/niveau-5.md) : ne pas le montrer à Chris.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const fpsOf = pg => pg.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2500) requestAnimationFrame(f); else res(n / 2.5); }; requestAnimationFrame(f); }));
const E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI, N = 0;   // regard vers l'est, l'ouest, le sud, le nord

test('T20 — combat final : parcours complet de la solution', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, y, yaw = 0, pitch = 0) => J(([x, z, y, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.y = y; p.vy = 0; p.yaw = yaw; p.pitch = pitch; }, [x, z, y, yaw, pitch]);
  const door = id => J(id => window.__jh.world.doors.find(d => d.id === id).open, id);
  const opened = id => pg.waitForFunction(id => window.__jh.world.doors.find(d => d.id === id).open > 0.5, id, { timeout: 5000 });
  const press = async () => { await pg.waitForTimeout(150); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(150); };
  const isOn = id => J(id => window.__jh.world.switches.find(s => s.id === id).on, id);
  const spawned = g => pg.waitForFunction(g => window.__jh.enemies.filter(e => e.group === g).every(e => !e.hidden), g, { timeout: 5000 });
  const boss = () => J(() => { const e = window.__jh.enemies.find(e => e.name === 'commandant'); return { hidden: e.hidden, dead: e.dead, guarded: !!e.guarded, health: e.health, max: e.maxHealth, phase: e.phase ?? 1 }; });
  try {
    await pg.goto(b.url + '?test&god&level=boss');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 90000 });
    // robots passifs ; le commandant garde son type (chef, phases) mais ne bouge ni ne voit
    await J(() => { for (const e of window.__jh.enemies) e.type = e.name === 'commandant' ? { ...e.type, sight: 0, speed: 0, fireRate: 99 } : null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(500);
    const st = await J(() => { const { player: p, level } = window.__jh; return { id: level.def.id, x: p.x, z: p.z, yaw: p.yaw }; });
    assert.deepEqual(st, { id: 'boss', x: 25, z: 87, yaw: 0 });
    // 1. arrivée : l'escouade du quai ouvre le poste ; l'aiguillage ouvre la porte des labos quelques secondes
    assert.equal(await door('porte-poste'), 0);
    await J(() => { for (const n of ['quai-chef', 'quai-tireur', 'quai-soldat']) window.__jh.kill(n); });
    await opened('porte-poste');
    assert.equal(await door('porte-labos'), 0);
    await tp(43, 57.5, 0, N); await press();
    await opened('porte-labos');
    assert.ok(await J(() => window.__jh.world.doors.find(d => d.id === 'porte-labos').timed === 12), 'porte temporisée');
    // 2. labos : les cuves se vident, deux purges ouvrent le coffre, la carte jaune réveille la serre
    await tp(87, 62, 0, N);
    await spawned('clones');
    await tp(87, 55.5, 0, N); await press();
    assert.ok(await isOn('purge-1'));
    assert.equal(await door('porte-coffre'), 0, 'une purge ne suffit pas');
    await tp(83, 90.5, 0, S); await press();
    assert.ok(await isOn('purge-2'));
    await opened('porte-coffre');
    await spawned('coffre');
    await tp(105, 87, 0, S);
    await pg.waitForFunction(() => window.__jh.player.keys.has('yellow'), null, { timeout: 3000 });
    await spawned('serre');
    // secret : la cible de la serre allume le téléporteur du nid
    await J(() => { window.__jh.world.switches.find(s => s.id === 'cible-serre').on = true; });
    await pg.waitForFunction(() => window.__jh.world.teleports.filter(t => t.id === 'nid').every(t => t.active), null, { timeout: 3000 });
    // 3. retour par la porte des labos (elle s'est refermée), puis la porte jaune
    await tp(65.5, 69, 0, W); await press();
    await opened('porte-labos');
    await tp(53, 53, 0, N); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.key === 'yellow').open > 0.5, null, { timeout: 3000 });
    // 4. quartiers : le passage s'effondre ; la carte rouge coupe la lumière ; l'armurerie cachée
    await tp(47, 42, 0, N);
    await pg.waitForFunction(() => window.__jh.world.changes.length >= 2, null, { timeout: 3000 });
    await tp(33, 13, 0, N);
    await pg.waitForFunction(() => window.__jh.player.keys.has('red'), null, { timeout: 3000 });
    await spawned('cabinet');
    assert.ok(await J(() => window.__jh.power.isOff('quartiers')), 'panne dans les quartiers');
    await tp(27.5, 35, 0, W); await press();
    await opened('armurerie');
    // 5. porte rouge → salle du trône : portes verrouillées, le commandant et son escorte
    await tp(55, 21, 0, E); await press();
    await opened('porte-rouge');
    await tp(80, 30, 0, N);
    await pg.waitForFunction(() => window.__jh.arenas.list[0].state === 'fight', null, { timeout: 4000 });
    await pg.waitForFunction(() => !window.__jh.enemies.find(e => e.name === 'commandant').hidden, null, { timeout: 4000 });
    await spawned('escorte');
    assert.equal(await door('sas-capsule'), 0);
    // le bouclier : tant qu'un générateur tient, rien ne passe
    await pg.waitForTimeout(300);
    let c = await boss();
    assert.ok(c.guarded, 'bouclier actif');
    await J(() => window.__jh.kill('commandant'));
    c = await boss();
    assert.ok(!c.dead && c.health === c.max, 'le bouclier absorbe tout');
    assert.ok(await J(() => document.getElementById('boss').classList.contains('garde')), 'barre du chef grisée');
    // un générateur abattu par une vraie explosion de roquette, les deux autres directement
    const g1 = await J(() => window.__jh.world.switches.find(s => s.id === 'gen-1'));
    assert.ok(await J(g => window.__jh.world.shootSwitch({ x: g.x, y: g.y, z: g.z + 0.2 }, 1.5), g1));
    await J(() => { for (const id of ['gen-2', 'gen-3']) window.__jh.world.switches.find(s => s.id === id).on = true; });
    await pg.waitForTimeout(300);
    assert.ok(!(await boss()).guarded, 'bouclier tombé');
    // phases : renforts à 2/3, renforts et panne à 1/3
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'commandant'); e.hit(e.maxHealth * 0.4); });
    await spawned('renfort1');
    await pg.waitForTimeout(2600);                            // bouclier de colère (phase 3) : pas encore
    await J(() => { const e = window.__jh.enemies.find(e => e.name === 'commandant'); e.hit(e.maxHealth * 0.35); });
    await spawned('renfort2');
    assert.ok(await J(() => window.__jh.power.isOff('noyau')), 'panne dans le noyau');
    await pg.waitForTimeout(2800);
    await J(() => window.__jh.kill('commandant'));
    assert.ok((await boss()).dead, 'commandant détruit');
    await opened('sas-capsule');
    // 6. capsule de sauvetage → écran de victoire, épilogue
    await tp(95, 44, 0, S);
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1200); await pg.keyboard.up('KeyW');
    await pg.waitForSelector('#victory:not([hidden])', { timeout: 5000 });
    assert.equal(await pg.textContent('#victory-title'), 'Invasion annulée');
    assert.ok(await pg.isVisible('#victory-epilogue'));
    assert.ok(!(await pg.isVisible('#victory-suite')));
    assert.match(await pg.textContent('#victory .tally'), /Secrets trouvés\s*\d+ \/ 6/);
    await pg.screenshot({ path: 'tests/out-t20-victoire.png' });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('T20 — combat final : images/s comparables à la rue d\'essai (mesure relative, rendu logiciel)', async () => {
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
    await open('?test&god&level=boss');
    const views = [[25, 87, 0, 0], [30, 70, -1.2, 0], [70, 72, -Math.PI / 2, 0], [86, 62, 0, 0], [82, 86, 0.6, 0], [47, 44, 0, 0], [20, 40, Math.PI / 2, 0], [72, 24, -Math.PI / 2, 0], [95, 40, 0, 0]];
    const out = [];
    for (const [x, z, yaw, y] of views) {
      await J(([x, z, yaw, y]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.y = y; }, [x, z, yaw, y]);
      await pg.waitForTimeout(700);
      out.push(await fpsOf(pg));
    }
    // la salle du trône en plein combat : le commandant et son escorte visibles
    await J(() => { for (const e of window.__jh.enemies) if (['commandant', 'escorte1', 'escorte2'].includes(e.name)) { e.hidden = false; e.obj.visible = true; } });
    await J(() => { const p = window.__jh.player; p.x = 95; p.z = 40; p.yaw = 0; p.y = 0; });
    await pg.waitForTimeout(700);
    out.push(await fpsOf(pg));
    const worst = Math.min(...out);
    console.log(`# images/s — rue d'essai ${ref.toFixed(1)} ; combat final : ${out.map(f => f.toFixed(1)).join(' / ')} (pire ${Math.round(worst / ref * 100)} %)`);
    assert.ok(worst > ref * 0.5, 'le combat final ne doit pas être deux fois plus lent que la rue d\'essai');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
