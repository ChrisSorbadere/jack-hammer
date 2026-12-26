import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';
import { LINES } from '../js/voice.js';

test('T67 — les nouvelles répliques sortent au bon moment, avec leur son', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  const voix = [];
  pg.on('request', r => { const m = r.url().match(/assets\/voice\/(.+)\.mp3/); if (m) voix.push(m[1]); });
  const dit = async (ev, quoi) => {
    await pg.waitForFunction(t => t.includes(document.getElementById('subtitle').textContent), LINES[ev].map(l => l.text), { timeout: 8000 }).catch(() => {});
    const sub = await pg.textContent('#subtitle');
    assert.ok(LINES[ev].some(l => l.text === sub), quoi + ' : ' + sub);
    await J(() => { window.__jh.voice.last = -Infinity; });
  };
  try {
    await pg.goto(b.url + '?test&god&level=spatioport');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    await J(() => { for (const e of window.__jh.enemies) e.type = null; window.__jh.voice.rng = () => 0; });
    await pg.click('#btn-new');
    await dit('spaceStart', 'départ du niveau 3');
    await J(() => { const j = window.__jh; j.weapons.grenades = 3; });
    await pg.keyboard.press('KeyG');
    await dit('grenade', 'lancer de grenade');
    await J(() => { window.__jh.player.items.have.nightvision = 100; });
    await pg.keyboard.press('KeyN');
    await dit('nightvision', 'vision nocturne allumée');
    await J(() => { const j = window.__jh; j.voice.rng = () => 0; for (const k of Object.keys(j.weapons.ammo)) j.weapons.ammo[k] = 0; });
    await pg.mouse.click(400, 300);
    await dit('noAmmo', 'plus de munitions');
    await pg.waitForTimeout(500);
    for (const id of ['start-4', 'grenade-1', 'ammo-1']) assert.ok(voix.includes(id), id + ' joué : ' + voix);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
