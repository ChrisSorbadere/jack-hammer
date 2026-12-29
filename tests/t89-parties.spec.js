// T89 (signalé par Chris le 29/12) : sur son téléphone, les cases de « Charger » se chevauchaient et « Retour » sortait de l'écran
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './browser.js';

const mesure = p => p.evaluate(() => {
  const r = e => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom, nom: e.textContent, deborde: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 }; };
  return { cases: [...document.querySelectorAll('#slot-list button')].map(r), retour: r(document.getElementById('btn-slots-back')), titre: r(document.getElementById('slots-title')), h: innerHeight, w: innerWidth };
});
const verifie = (m, quoi) => {
  const tout = [...m.cases, m.retour, m.titre];
  tout.forEach((a, i) => tout.slice(i + 1).forEach(b => assert.ok(a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1, `${quoi} : « ${a.nom} » recouvre « ${b.nom} »`)));
  for (const a of tout) assert.ok(a.l >= 0 && a.r <= m.w && a.t >= 0 && a.b <= m.h, `${quoi} : « ${a.nom} » sort de l'écran`);
  for (const a of m.cases) assert.ok(!a.deborde, `${quoi} : texte coupé dans « ${a.nom} »`);
};
for (const [quoi, o, taille] of [['téléphone de Chris', { mobile: true }, { width: 600, height: 270 }], ['téléphone courant', { mobile: true }, { width: 844, height: 390 }], ['ordinateur', {}, { width: 1280, height: 800 }]]) {
  test('T89 — Charger et Sauvegarder lisibles : ' + quoi, async () => {
    const b = await start(o), p = b.page;
    try {
      await p.setViewportSize(taille); await p.goto(b.url + '?test&god'); await p.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
      const charger = () => p.evaluate(() => document.getElementById('btn-load').click()), retour = () => p.evaluate(() => document.getElementById('btn-slots-back').click());
      await charger(); assert.match(await p.textContent('#slot-list'), /Aucune partie/); await retour();
      const poser = l => p.evaluate(l => l.forEach(([s, h, nom], i) => localStorage.setItem('jh-save-' + s, JSON.stringify({ label: nom, date: 1.8e12 + i * 6e4, data: { player: {}, level: 'centre-ville', stats: { health: h } } }))), l);
      await poser([[1, 73, 'Centre-ville envahi'], ['auto', 83, 'Centre-ville envahi'], [2, 100, 'Centre-ville envahi']]);
      await charger(); let m = await mesure(p); verifie(m, 'trois parties');
      assert.deepEqual(m.cases.map(c => c.nom.split(' · ')[0]), ['Emplacement 2', 'Sauvegarde automatique', 'Emplacement 1']); assert.match(m.cases[0].nom, /\d\d\/\d\d à \d\d:\d\d · santé 100$/);
      if (taille.width === 600) await p.screenshot({ path: 'tests/out-t89-charger.png' });
      await retour(); await poser([1, 2, 3, 4, 5, 'quick', 'auto'].map(s => [s, 100, 'Centre-ville envahi']));
      await charger(); m = await mesure(p); assert.equal(m.cases.length, 7); verifie(m, 'sept parties');
      if (taille.width === 600) await p.screenshot({ path: 'tests/out-t89-sept.png' });
      await retour(); await p.evaluate(() => document.getElementById('btn-save').click()); m = await mesure(p);
      assert.equal(m.cases.length, 5); verifie(m, 'sauvegarder');
      if (taille.width !== 844) await p.screenshot({ path: `tests/out-t89-sauver-${taille.width}.png` });
      assert.deepEqual(b.errors, []);
    } finally { await b.close(); }
  });
}
