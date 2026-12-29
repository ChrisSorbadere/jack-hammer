// T90 : écran noir du niveau 1 (téléphone), erreurs qui figeaient le jeu, affichage 3D coupé
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

async function jeu(o = { mobile: true }) {
  const b = await start(o), p = b.page;
  await p.goto(b.url + '?test&god&level=centre-ville'); await p.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 90000 });
  await p.evaluate(() => document.getElementById('btn-new').click()); await p.waitForFunction(() => window.__jh.state === 'playing');
  return b;
}
const journal = p => p.evaluate(() => JSON.parse(localStorage.getItem('jh-incidents') ?? '[]'));

test('T90 — un robot à la hauteur invalide ne rend plus l\'écran noir ; même en visant dessus', async () => {
  const b = await jeu(), p = b.page;
  try {
    const r = await p.evaluate(async () => {
      const j = window.__jh, P = j.player, e = j.enemies.find(e => e.fly && !e.dead);
      e.hidden = false; e.obj.visible = true; e.state = 'chase'; let mauvais = 0;
      dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
      for (let k = 0; k < 25; k++) { e.y = NaN; e.x = P.x - Math.sin(P.yaw) * 4; e.z = P.z - Math.cos(P.yaw) * 4; await new Promise(r => setTimeout(r, 60)); if (![P.pitch, P.yaw, ...j.camera.position.toArray(), j.camera.rotation.x].every(Number.isFinite)) mauvais++; }
      dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); return mauvais;
    });
    assert.equal(r, 0); assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('T90 — une erreur dans une image est notée et le jeu continue ; répétée, il se met en pause ; journal à copier', async () => {
  const b = await jeu(), p = b.page;
  try {
    assert.equal((await journal(p)).length, 0);
    const casse = n => p.evaluate(n => { const P = window.__jh.player, o = P.update; let k = n; P.update = function (...a) { if (k-- > 0) throw new Error('essai T90'); P.update = o; return o.apply(this, a); }; }, n);
    await casse(1); await p.waitForFunction(() => localStorage.getItem('jh-incidents')); 
    const x = await p.evaluate(() => window.__jh.player.x); await p.keyboard.down('KeyW'); await p.waitForTimeout(700); await p.keyboard.up('KeyW');
    assert.equal(await p.evaluate(() => window.__jh.state), 'playing'); assert.ok(Math.abs(await p.evaluate(() => window.__jh.player.x) - x) > 0.3, 'Jack avance encore');
    await casse(1000); await p.waitForFunction(() => window.__jh.state === 'paused', null, { timeout: 30000 });
    const l = await journal(p); assert.match(l[0].quoi, /essai T90/); assert.equal(l[0].niveau, 'centre-ville');
    await p.evaluate(() => document.getElementById('btn-keys-pause').click()); assert.ok(await p.isVisible('#btn-incidents'));
    assert.ok(b.errors.every(e => /essai T90/.test(e)));
  } finally { await b.close(); }
});

test('T90 — affichage 3D coupé puis rendu : pause, sauvegarde, message, reprise', async () => {
  const b = await jeu(), p = b.page;
  try {
    await p.evaluate(() => { localStorage.removeItem('jh-save-auto'); window.__ext = window.__jh.renderer.getContext().getExtension('WEBGL_lose_context'); window.__ext.loseContext(); });
    await p.waitForSelector('#coupure:not([hidden])'); assert.equal(await p.evaluate(() => window.__jh.state), 'paused'); assert.ok(await p.evaluate(() => localStorage.getItem('jh-save-auto')));
    await p.screenshot({ path: 'tests/out-t90-coupure.png' });
    await p.evaluate(() => window.__ext.restoreContext()); await p.waitForSelector('#coupure', { state: 'hidden' });
    await p.evaluate(() => document.getElementById('btn-resume').click()); await p.waitForTimeout(1500);
    const clair = await p.evaluate(() => { const j = window.__jh, R = j.renderer, g = R.getContext(); R.render(j.scene, j.camera); const w = g.drawingBufferWidth, h = g.drawingBufferHeight, d = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, d); let s = 0; for (let k = 0; k < d.length; k += 4) s += Math.max(d[k], d[k + 1], d[k + 2]); return s / (w * h); });
    assert.ok(clair > 15, 'image revenue : ' + clair); await p.screenshot({ path: 'tests/out-t90-reprise.png' });
    assert.match((await journal(p))[0].quoi, /3D/);
  } finally { await b.close(); }
});
