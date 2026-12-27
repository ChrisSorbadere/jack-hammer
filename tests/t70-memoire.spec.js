import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

// Audit du 27/12 : les textures s'ajoutaient d'un niveau à l'autre (660 Mo au 4e niveau ; la carte de l'iMac en a 512).
test('T70 — la mémoire graphique ne s\'accumule plus d\'un niveau à l\'autre', async () => {
  const b = await start(), pg = b.page;
  await pg.addInitScript(() => {                          // taille des textures réellement envoyées à la carte (avec leurs réductions)
    const P = WebGL2RenderingContext.prototype, B = window.__tex = new Map(), cur = g => g.getParameter(g.TEXTURE_BINDING_2D);
    const s = P.texStorage2D, i = P.texImage2D, d = P.deleteTexture;
    P.texStorage2D = function (t, l, f, w, h) { const k = cur(this); if (t === this.TEXTURE_2D && k) B.set(k, w * h * 4 * (l > 1 ? 4 / 3 : 1)); return s.apply(this, arguments); };
    P.texImage2D = function (t, l, f, w, h) { const k = cur(this); if (t === this.TEXTURE_2D && l === 0 && k && arguments.length > 6) B.set(k, w * h * 4); return i.apply(this, arguments); };
    P.deleteTexture = function (t) { B.delete(t); return d.apply(this, arguments); };
  });
  try {
    await pg.goto(b.url + '?test&god&level=centre-ville');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 90000 });
    const visite = id => pg.evaluate(async id => {
      const j = window.__jh, m = await import('./js/levels/index.js');
      await j.loadLevel(m.levelById(id));
      for (const e of j.enemies) e.type = null;
      await new Promise(r => setTimeout(r, 2500));
      const T = new Set();                                // tout le niveau, pas seulement ce qu'on voit du départ
      j.scene.traverse(o => { for (const x of [].concat(o.material ?? [])) for (const v of Object.values(x)) if (v?.isTexture && v.image) T.add(v); });
      for (const t of T) j.renderer.initTexture(t);
      await new Promise(r => setTimeout(r, 600));
      return { mo: [...window.__tex.values()].reduce((a, x) => a + x, 0) / 1048576, geo: j.renderer.info.memory.geometries };
    }, id);
    const un = await visite('centre-ville'), r = {};
    assert.ok(un.mo < 400, 'T74, niveau 1 : ' + Math.round(un.mo) + ' Mo');
    await pg.screenshot({ path: 'tests/out-t70-avant.png' });
    for (const id of ['metro', 'spatioport', 'vaisseau']) r[id] = await visite(id);
    const retour = await visite('centre-ville');
    await pg.screenshot({ path: 'tests/out-t70-apres.png' });
    console.log('Mo de textures :', JSON.stringify({ 'centre-ville': Math.round(un.mo), ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v.mo)])), retour: Math.round(retour.mo) }));
    for (const [id, v] of Object.entries(r)) assert.ok(v.mo < 400, id + ' : ' + Math.round(v.mo) + ' Mo');
    assert.ok(Math.abs(retour.mo - un.mo) < un.mo * 0.05, `retour au niveau 1 : ${un.mo} puis ${retour.mo} Mo`);
    assert.ok(retour.geo < un.geo * 1.1, `géométries : ${un.geo} puis ${retour.geo}`);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
