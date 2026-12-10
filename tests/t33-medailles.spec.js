import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// Salle d'essai : une bouche d'incendie (objectif facultatif), une sortie ; pas de robot ni de secret
const DEF = {
  id: 'essai-medailles', name: 'Essai médailles', cell: 2, par: 600,
  bonus: { kind: 'hydrants', text: 'Ouvrir la bouche d\'incendie' },
  rows: ['########', '#......#', '#.....E#', '########'], legend: { E: { floor: 0, exit: true } },
  start: [1, 1, 0],
  fixtures: [{ kind: 'hydrant', x: 5, z: 5 }],
};

test('T33 — objectif facultatif annoncé, accompli, puis bilan à médailles gardées', async () => {
  const b = await start();
  const pg = b.page;
  const J = (f, a) => pg.evaluate(f, a);
  const tp = (x, z, yaw, pitch = 0) => J(([x, z, yaw, pitch]) => { const p = window.__jh.player; p.x = x; p.z = z; p.yaw = yaw; p.pitch = pitch; p.y = 0; p.vx = p.vz = 0; }, [x, z, yaw, pitch]);
  try {
    await pg.goto(b.url + '?test&god');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
    await pg.click('#btn-new');
    await J(def => window.__jh.loadLevel(def), DEF);
    await pg.waitForTimeout(400);
    // menu pause : l'objectif à faire
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(200);
    assert.match(await pg.textContent('#pause-goal'), /Objectif facultatif : Ouvrir la bouche/);
    await pg.click('#btn-resume');
    await pg.waitForTimeout(200);
    // coup de pied dans la bouche d'incendie : objectif accompli
    await tp(5, 3.4, Math.PI, -0.3);
    await pg.waitForTimeout(300);
    await pg.keyboard.press('KeyF');
    await pg.waitForTimeout(900);
    assert.match(await pg.textContent('#msg'), /Objectif facultatif accompli/);
    // sortie : bilan avec médailles (temps et objectif ; pas de robot ni de secret, donc pas proposées)
    await tp(13, 5, 0);
    await pg.waitForFunction(() => window.__jh.state === 'victory' || window.__jh.state === 'summary', null, { timeout: 5000 });
    const sel = await J(() => window.__jh.state === 'victory' ? '#victory' : '#summary');
    assert.deepEqual(await pg.$$eval(sel + ' .medals li', l => l.map(x => x.dataset.medal + (x.classList.contains('got') ? '+' : '-'))), ['time+', 'bonus+']);
    assert.equal(await pg.locator(sel + ' .medals .new').count(), 2, 'deux nouvelles médailles');
    assert.match(await pg.textContent(sel + ' .tally'), /réf\. 10:00/);
    await pg.waitForTimeout(1000);
    await pg.screenshot({ path: 'tests/out-t33-bilan.png' });
    const rec = await J(() => JSON.parse(localStorage.getItem('jh-medals')));
    assert.deepEqual(rec['essai-medailles'].medals.sort(), ['bonus', 'time']);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
