// T80 — frigos et comptoirs détaillés : mêmes boîtes que les anciens modèles, intérieur dessiné seulement ouvert, anciens modèles en Basse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

test('T80 — meubles détaillés : encombrement identique, coût maîtrisé, changement de qualité en pleine partie', async () => {
  const b = await start(), pg = b.page, J = (f, a) => pg.evaluate(f, a);
  try {
    await pg.addInitScript(() => localStorage.setItem('jh-aa', 'off'));   // sinon passer en Haute recharge la page (lissage)
    await pg.goto(b.url + '?test&god&level=centre-ville');
    await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    const ecarts = await J(async () => {
      const T = await import('three'), { loadModel } = await import('./js/assets.js'), { meuble, MEUBLES } = await import('./js/meubles.js'), out = [];
      for (const [path, d] of Object.entries(MEUBLES)) for (const style of [null, 'vaisseau']) {
        const boite = m => { m.updateMatrixWorld(true); const x = new T.Box3().setFromObject(m); return [...x.min.toArray(), ...x.max.toArray()]; };
        const a = boite(await loadModel(path, d.h)), m = meuble(path, d.h, { style }), n = boite(m);
        let tri = 0, dessins = 0;
        m.traverseVisible(o => { if (o.isMesh) { dessins++; tri += o.geometry.attributes.position.count / 3; } });
        out.push({ path, ecart: Math.max(...a.map((v, i) => Math.abs(v - n[i]))), tri, dessins });
      }
      return out;
    });
    for (const e of ecarts) { assert.ok(e.ecart < 0.012, JSON.stringify(e)); assert.ok(e.tri < 5000 && e.dessins <= 12, JSON.stringify(e)); }
    await J(() => { for (const e of window.__jh.enemies) e.type = null; });
    await pg.click('#btn-new'); await pg.waitForTimeout(500);
    const compte = () => J(() => { let fins = 0, ouverts = 0, portes = 0; window.__jh.scene.traverse(o => { if (o.name === 'caisse') fins++; if (o.userData.interieur && o.visible) ouverts++; if (/^door(Left|Right)$/.test(o.name) && Math.abs(o.rotation.y) > 1.5) portes++; }); return { fins, ouverts, portes }; });
    assert.ok((await compte()).fins >= 4); assert.equal((await compte()).ouverts, 0);
    await J(() => { const p = window.__jh.player; p.x = 91.2; p.z = 67; p.y = 0.2; p.yaw = -Math.PI / 2; p.pitch = -0.1; });
    await pg.waitForTimeout(300); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(900);
    assert.deepEqual([(await compte()).ouverts, (await compte()).portes], [3, 2], 'contenu et deux balconnets visibles');
    await pg.screenshot({ path: 'tests/out-t80-frigo.png' });
    await J(() => { document.getElementById('btn-quality').click(); document.getElementById('btn-quality').click(); });   // Moyenne → Haute → Basse
    await pg.waitForTimeout(800);
    assert.deepEqual(await compte(), { fins: 0, ouverts: 0, portes: 2 }, 'anciens modèles, portes restées ouvertes');
    await J(() => document.getElementById('btn-quality').click());
    await pg.waitForTimeout(800);
    const c = await compte();
    assert.ok(c.fins >= 4); assert.deepEqual([c.ouverts, c.portes], [3, 2]);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
