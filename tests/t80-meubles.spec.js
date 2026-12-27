// T80, T81, T82 — frigos, comptoirs, chaises, fauteuils, bureaux et autos détaillés : mêmes boîtes que les anciens modèles, intérieur dessiné seulement ouvert, anciens modèles en Basse.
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
      for (const [path, d] of Object.entries(MEUBLES)) if (!d.auto) for (const style of [null, 'vaisseau']) {
        const boite = m => { m.updateMatrixWorld(true); const x = new T.Box3().setFromObject(m); return [...x.min.toArray(), ...x.max.toArray()]; };
        const a = boite(await loadModel(path, d.h)), m = meuble(path, d.h, { style }), n = boite(m);
        let tri = 0, dessins = 0;
        m.traverseVisible(o => { if (o.isMesh) { dessins++; tri += o.geometry.attributes.position.count / 3; } });
        out.push({ path, ecart: Math.max(...a.map((v, i) => Math.abs(v - n[i]))), tri, dessins });
      }
      return out;
    });
    for (const e of ecarts) { assert.ok(e.ecart < 0.015, JSON.stringify(e)); assert.ok(e.tri < 5000 && e.dessins <= 12, JSON.stringify(e)); }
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

test('T82 — autos : à leur place (ni dans un mur, ni dans un objet), légères de loin et en qualité Basse', async () => {
  const b = await start(), pg = b.page;
  try {
    await pg.addInitScript(() => localStorage.setItem('jh-aa', 'off'));
    for (const id of ['centre-ville', 'vaisseau']) {
      await pg.goto(b.url + '?test&god&level=' + id);
      await pg.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
      const r = await pg.evaluate(async () => {
        const T = await import('three'), { cellAt } = await import('./js/level.js'), { meuble } = await import('./js/meubles.js'), j = window.__jh, out = [], c = j.level.cell;
        const tri = o => { let n = 0; o.traverseVisible(m => { if (m.isMesh) n += m.geometry.attributes.position.count / 3; }); return n; };
        const autos = []; j.scene.traverse(o => { if (o.isLOD) autos.push(o); });
        for (const o of autos) {
          const m = o.parent, B = new T.Box3().setFromObject(m), ici = j.level.boxes.find(q => Math.abs((q.minX + q.maxX) / 2 - (B.min.x + B.max.x) / 2) < 0.01 && Math.abs((q.minZ + q.maxZ) / 2 - (B.min.z + B.max.z) / 2) < 0.01);
          // vrai contour (rectangle tourné, sans les rétroviseurs), pas la boîte droite
          const pts = [], s = o.scale.x; for (let u = -1; u <= 1; u += 0.1) for (let v = -1; v <= 1; v += 0.25) pts.push(new T.Vector3(v * 0.83, 0, u * 1.9).applyMatrix4(o.matrixWorld));
          const mur = pts.filter(p => cellAt(j.level, Math.floor(p.x / c), Math.floor(p.z / c)).solid).length, sols = new Set(pts.map(p => cellAt(j.level, Math.floor(p.x / c), Math.floor(p.z / c)).floor));
          const choc = j.level.boxes.filter(q => q !== ici && pts.some(p => p.x > q.minX && p.x < q.maxX && p.z > q.minZ && p.z < q.maxZ)).length;
          out.push({ mur, choc, sols: [...sols], boite: !!ici, x: Math.round(m.position.x), z: Math.round(m.position.z), pres: tri(o.levels[0].object), loin: tri(o.levels[1].object) });
        }
        return { out, basse: tri(meuble('assets/cars/sedan.json', 1.4, { quality: 0 })) };
      });
      assert.ok(r.out.length >= 1 && r.basse < 2600);
      for (const a of r.out) { assert.ok(a.boite && a.mur === 0 && a.choc === 0 && a.sols.length === 1, id + ' ' + JSON.stringify(a)); assert.ok(a.pres < 12000 && a.loin < 2600, JSON.stringify(a)); }
    }
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});
