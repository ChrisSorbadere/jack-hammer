import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T76 — barre lisible : armes possédées, équipement à la demande, compteurs en pause, compteur d\'images au choix, messages à la suite', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  try {
    for (const [w, h] of [[1920, 1080], [1280, 720]]) {
      await pg.setViewportSize({ width: w, height: h });
      await pg.goto(b.url + '?test&god'); await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 30000 });
      await J(() => { for (const e of window.__jh.enemies) e.type = null; });
      await pg.click('#btn-new'); await pg.waitForTimeout(300);
      assert.equal(await pg.locator('#arms li:visible').count(), 2);
      assert.equal(await pg.isVisible('#st-gear'), false); assert.equal(await pg.isVisible('#t-kills'), false);
      await pg.screenshot({ path: `tests/out-t76-${w}-debut.png` });
      // tout l'arsenal, l'arme au nom le plus long, tout l'équipement : rien n'est coupé
      await J(() => { const j = window.__jh; for (const id of ['machinegun', 'rocket', 'charge', 'mine', 'shrinker', 'cryo', 'drill']) j.weapons.give(id, 88); Object.assign(j.player.items.have, { nightvision: 100, boots: 100, holo: 2, stim: 2 }); j.weapons.select('cryo'); });
      await pg.keyboard.press('Digit7'); await pg.waitForTimeout(600); await pg.keyboard.press('Digit8'); await pg.waitForTimeout(700);
      assert.equal(await pg.locator('#arms li:visible').count(), 9); assert.ok(await pg.isVisible('#st-gear'));
      const coupe = await J(() => { const out = []; for (const e of document.querySelectorAll('#bar .lab, #st-inv, #st-gren, #arms li:not([hidden]) span, #inv li')) if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1) out.push(e.textContent); const bar = document.getElementById('bar'); if (bar.scrollWidth > innerWidth) out.push('barre trop large : ' + bar.scrollWidth); return out; });
      await pg.screenshot({ path: `tests/out-t76-${w}-plein.png` });
      assert.deepEqual(coupe, [], w + ' px');
      const px = await J(() => parseFloat(getComputedStyle(document.querySelector('#arms li.owned')).fontSize)); assert.ok(px >= 13, px + ' px');
    }
    // deux messages coup sur coup : le second attend, aucun n'est perdu
    const vus = await J(async () => { const j = window.__jh, vu = new Set(); j.say('Message un'); j.say('Message deux'); const t0 = performance.now(); while (performance.now() - t0 < 6000 && vu.size < 2) { const t = document.getElementById('msg').textContent; if (/^Message/.test(t)) vu.add(t); await new Promise(r => setTimeout(r, 50)); } return [...vu]; });
    assert.deepEqual(vus, ['Message un', 'Message deux']);
    await pg.keyboard.press('Escape');
    assert.ok(await pg.isVisible('#t-kills')); assert.match(await pg.textContent('#st-tally'), /Robots.*Secrets.*Notes/s);
    await pg.screenshot({ path: 'tests/out-t76-pause.png' });
    await pg.click('#btn-keys-pause'); await pg.uncheck('#opt-fps'); await pg.click('#btn-keys-back'); await pg.click('#btn-resume');
    assert.equal(await pg.isVisible('#fps'), false);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
