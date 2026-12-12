// T16 — Niveau 1 « Centre-ville envahi » : chargement, énigmes et déclencheurs dans l'ordre de la solution, sortie ;
// mesure relative des images/s (rendu logiciel) face à la rue d'essai. Solution : docs/spoilers/niveau-1.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const fpsOf = pg => pg.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2500) requestAnimationFrame(f); else res(n / 2.5); }; requestAnimationFrame(f); }));

test('T16 — niveau 1 : parcours complet de la solution', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, y, yaw = 0, pitch = 0) => J(([x, z, y, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.y = y; p.vy = 0; p.yaw = yaw; p.pitch = pitch; }, [x, z, y, yaw, pitch]);
  const door = id => J(id => window.__jh.world.doors.find(d => d.id === id).open, id);
  const press = async () => { await pg.waitForTimeout(150); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(150); };
  const spawned = g => J(g => window.__jh.enemies.filter(e => e.group === g).every(e => !e.hidden), g);
  try {
    await pg.goto(b.url + '?test&god&level=centre-ville');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(500);
    // départ : dans la rue, tourné vers l'est
    const st = await J(() => { const { player: p, level } = window.__jh; return { id: level.def.id, x: p.x, z: p.z, yaw: p.yaw }; });
    assert.deepEqual(st, { id: 'centre-ville', x: 7, z: 89, yaw: -Math.PI / 2 });
    await pg.screenshot({ path: 'tests/out-t16-depart.png' });
    // 1. les deux interrupteurs des commerces ouvrent la grille du parking
    await tp(35.5, 103, 0.2, -Math.PI / 2); await press();
    assert.equal(await door('grille-parking'), 0, 'un seul interrupteur ne suffit pas');
    await tp(61.5, 103, 0.2, -Math.PI / 2); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.id === 'grille-parking').open > 0.5, null, { timeout: 3000 });
    // la supérette : embuscade
    await tp(17, 101, 0.2, Math.PI);
    await pg.waitForFunction(() => window.__jh.enemies.filter(e => e.group === 'superette').every(e => !e.hidden), null, { timeout: 3000 });
    // la cible tout en haut de la façade du café allume le téléporteur de la cuisine → corniche (secret)
    await tp(52, 90, 0, Math.PI, Math.atan2(5.2 + 0.05 - 1.6, 97.75 - 90));
    await J(() => { const w = window.__jh.weapons; w.cool = 0; w.switchT = 0; });
    await pg.waitForTimeout(300);
    await pg.mouse.move(640, 360); await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up();
    await pg.waitForFunction(() => window.__jh.world.teleports.find(t => t.id === 'enseigne').active, null, { timeout: 3000 });
    await tp(61, 107, 0.2, 0);
    await pg.waitForFunction(() => window.__jh.player.y > 5, null, { timeout: 3000 });
    assert.ok(await J(() => window.__jh.world.secrets.some(s => s.found)), 'corniche secrète');
    // 2. parking : la loge ouvre la porte temporisée des archives, qui se referme seule
    await tp(33, 14.5, -3.0, 0); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.id === 'porte-archives').open > 0.5, null, { timeout: 3000 });
    // interrupteur caché de la loge : le placard (secret)
    await tp(37.5, 19, -3.0, -Math.PI / 2); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.id === 'placard-loge').open > 0.5, null, { timeout: 3000 });
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.id === 'porte-archives').open === 0, null, { timeout: 12000 });
    // 3. carte bleue (archives) : embuscade dans le parking
    await tp(21, 5, -2.4, 0);
    await pg.waitForFunction(() => window.__jh.player.keys.has('blue'), null, { timeout: 3000 });
    await pg.waitForFunction(() => window.__jh.enemies.filter(e => e.group === 'parking').every(e => !e.hidden), null, { timeout: 3000 });
    // 4. porte bleue → escalier → hall : éboulement derrière soi
    await tp(38.5, 41, -3.2, -Math.PI / 2); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.cells.some(c => c.i === 20 && c.j === 20)).open > 0.5, null, { timeout: 3000 });
    await tp(66, 66, 0.2, 0);
    await pg.waitForFunction(() => window.__jh.level.cells[20 * 72 + 28].solid, null, { timeout: 3000 });
    // l'interrupteur du hall ouvre l'entrée principale
    await tp(73, 75.5, 0.2, Math.PI); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.id === 'entree').open > 0.5, null, { timeout: 3000 });
    // 5. open space vidé → salle des serveurs ; les deux interrupteurs → porte de l'ascenseur
    assert.equal(await door('serveurs'), 0);
    await J(() => { for (const e of window.__jh.enemies) if (e.group === 'openspace') { e.dead = true; e.health = 0; } });
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.id === 'serveurs').open > 0.5, null, { timeout: 3000 });
    await tp(46.5, 31, 0.2, Math.PI / 2); await press();
    assert.equal(await door('porte-ascenseur'), 0, 'un seul interrupteur ne suffit pas');
    await tp(87, 26.5, 0.2, 0); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.id === 'porte-ascenseur').open > 0.5, null, { timeout: 3000 });
    // 6. ascenseur jusqu'à l'étage ; carte rouge : embuscade
    await tp(70, 21, 0.2, 0); await press();
    await pg.waitForFunction(() => window.__jh.player.y > 6.5, null, { timeout: 4000 });
    await tp(85, 7, 6.6, 0);
    await pg.waitForFunction(() => window.__jh.player.keys.has('red'), null, { timeout: 3000 });
    await pg.waitForFunction(() => window.__jh.enemies.filter(e => e.group === 'direction').every(e => !e.hidden), null, { timeout: 3000 });
    // 7. porte rouge → toits ; carte jaune au sommet du château d'eau : le monte-charge arrive
    await tp(92, 13, 6.6, -Math.PI / 2); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.key === 'red').open > 0.5, null, { timeout: 3000 });
    await tp(132, 40, 14.6, 0);
    await pg.waitForFunction(() => window.__jh.player.keys.has('yellow'), null, { timeout: 3000 });
    await pg.waitForFunction(() => window.__jh.world.lifts.find(l => l.id === 'monte-charge').pos === 1, null, { timeout: 4000 });
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.id === 'barriere').open > 0.5, null, { timeout: 4000 });
    // 8. sur le monte-charge : il redescend dans la rue ; embuscade finale
    await tp(134, 79, 9.8, Math.PI);
    await pg.waitForFunction(() => window.__jh.world.lifts.find(l => l.id === 'monte-charge').pos === 0, null, { timeout: 5000 });
    assert.ok(await J(() => window.__jh.player.y) < 1, 'descendu dans la rue');
    await tp(134, 84, 0.2, Math.PI);
    await pg.waitForFunction(() => window.__jh.enemies.filter(e => e.group === 'final').every(e => !e.hidden), null, { timeout: 3000 });
    // 9. porte jaune de la station de métro → sortie : bilan, puis le niveau 2 (T17)
    await tp(122, 96, 0.2, Math.PI); await press();
    await pg.waitForFunction(() => window.__jh.world.doors.find(d => d.key === 'yellow').open > 0.5, null, { timeout: 3000 });
    await tp(122, 107, -1.4, Math.PI);
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(500); await pg.keyboard.up('KeyW');
    await pg.waitForSelector('#summary:not([hidden])', { timeout: 5000 });
    assert.match(await pg.textContent('#summary .tally'), /Secrets trouvés\s*1 \/ 6/);
    await pg.click('#btn-continue');
    await pg.waitForFunction(() => window.__jh.level?.def.id === 'metro' && window.__jh.state === 'playing', null, { timeout: 60000 });
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('T16 — niveau 1 : images/s comparables à la rue d\'essai (mesure relative, rendu logiciel)', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const open = async q => {
    await pg.goto(b.url + q);
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new');
    await pg.waitForTimeout(1200);
  };
  try {
    await open('?test&god');
    const ref = await fpsOf(pg);
    await open('?test&god&level=centre-ville');
    const views = [[7, 89, -Math.PI / 2, 0.2], [60, 74, 0, 0.2], [20, 58, 0, -3.2], [70, 56, 0, 0.2], [112, 10, -Math.PI / 2, 9.8], [110, 64, -Math.PI / 2, 9.8]];
    const out = [];
    for (const [x, z, yaw, y] of views) {
      await J(([x, z, yaw, y]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.y = y; }, [x, z, yaw, y]);
      await pg.waitForTimeout(700);
      out.push(await fpsOf(pg));
    }
    const worst = Math.min(...out);
    console.log(`# images/s — rue d'essai ${ref.toFixed(1)} ; niveau 1 : ${out.map(f => f.toFixed(1)).join(' / ')} (pire ${Math.round(worst / ref * 100)} %)`);
    assert.ok(worst > ref * 0.5, 'le niveau 1 ne doit pas être deux fois plus lent que la rue d\'essai');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
