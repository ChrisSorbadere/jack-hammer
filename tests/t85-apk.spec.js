// T85 : version Android (Capacitor simulé) et parties à emporter
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { start } from './browser.js';

const RACINE = new URL('..', import.meta.url).pathname;
// Android simulé : les appels aux modules natifs sont notés dans window.__natif
const ANDROID = () => {
  const n = window.__natif = { appels: [], ecoute: {} }, note = (k, r) => async a => { n.appels.push([k, a]); return r; };
  const P = {
    App: { addListener: (e, f) => { n.ecoute[e] = f; }, getInfo: async () => ({ build: '7' }), exitApp: note('exitApp') },
    LiveUpdate: { ready: note('ready'), downloadBundle: note('downloadBundle'), setNextBundle: note('setNextBundle'), reload: note('reload') },
    Filesystem: { writeFile: note('writeFile', { uri: 'file:///x.json' }) }, Share: { share: note('share') },
  };
  window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: k => k in P, registerPlugin: k => P[k] };
};
async function ouvrir({ version = '9.9.9', natif = 1, android = true, ...o } = {}) {
  const b = await start({ mobile: true, ...o });
  if (android) await b.page.addInitScript(ANDROID);
  await b.page.route('https://raw.githubusercontent.com/**', r => r.fulfill({ json: { version, natif }, headers: { 'access-control-allow-origin': '*' } }));
  await b.page.goto(b.url + '?test&god'); await b.page.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
  b.noms = () => b.page.evaluate(() => window.__natif.appels.map(a => a[0]));
  return b;
}
const appel = (b, nom, ms = 15000) => b.page.waitForFunction(n => window.__natif.appels.some(a => a[0] === n), nom, { timeout: ms });

test('APK : rien touché → la mise à jour s\'applique toute seule', async () => {
  const b = await ouvrir();
  try {
    await appel(b, 'reload');
    const a = await b.page.evaluate(() => window.__natif.appels);
    assert.deepEqual(a.map(x => x[0]), ['ready', 'downloadBundle', 'setNextBundle', 'reload']);
    assert.match(a[1][1].url, /releases\/download\/maj-v9\.9\.9\/jack-hammer-maj-9\.9\.9\.zip$/);
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('APK : écran touché → bandeau, jamais pendant l\'action ; retour d\'Android ; pas de nouvelle recherche avant une heure', async () => {
  const b = await ouvrir();
  try {
    const p = b.page;
    await p.touchscreen.tap(400, 5);
    await appel(b, 'setNextBundle');
    await p.waitForSelector('#bandeau-maj:not([hidden])');
    assert.ok(!(await b.noms()).includes('reload'));
    assert.match(await p.textContent('#bandeau-maj'), /9\.9\.9 prête/);
    const retour = () => p.evaluate(() => window.__natif.ecoute.backButton());
    await p.evaluate(() => document.getElementById('btn-keys').click()); await p.waitForSelector('#controls:not([hidden])');
    assert.ok(await p.isVisible('#btn-maj')); assert.ok(!(await p.isVisible('#bandeau-maj')));
    await p.screenshot({ path: 'tests/out-t85-options.png' });
    await p.evaluate(() => document.getElementById('btn-maj').scrollIntoView({ block: 'center' })); await p.screenshot({ path: 'tests/out-t85-parties.png' });
    await retour(); await p.waitForSelector('#title:not([hidden])'); await p.screenshot({ path: 'tests/out-t85-bandeau.png' });
    await p.evaluate(() => { document.getElementById('btn-new').click(); document.querySelector('[data-diff="normal"]').click(); });
    await p.waitForFunction(() => !document.getElementById('hud').hidden, null, { timeout: 60000 });
    assert.ok(!(await p.isVisible('#bandeau-maj')));
    await retour(); await p.waitForSelector('#pause:not([hidden])'); assert.ok(await p.isVisible('#bandeau-maj'));
    await retour(); await p.waitForSelector('#pause', { state: 'hidden' });
    await retour(); await p.evaluate(() => { window.__natif.appels.length = 0; window.__natif.ecoute.appStateChange({ isActive: true }); });
    await p.waitForTimeout(2500); assert.deepEqual(await b.noms(), []);
    await p.evaluate(() => document.getElementById('bandeau-maj').click()); await appel(b, 'reload');
    assert.ok(await p.evaluate(() => localStorage.getItem('jh-save-auto')));      // partie en pause gardée
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
});

test('APK : bouton « Rechercher une mise à jour » (déjà à jour, nouvel APK demandé, hors ligne) ; quitter ; export par partage', async () => {
  for (const [o, attendu] of [[{ version: '0.0.1' }, /dernière version/], [{ natif: 99 }, /nouvel APK/]]) {
    const b = await ouvrir(o);
    try {
      const p = b.page, notice = re => p.waitForFunction(s => new RegExp(s).test(document.getElementById('maj-notice').textContent), re.source);
      await p.touchscreen.tap(400, 5); await p.waitForTimeout(5000);
      await p.evaluate(() => document.getElementById('btn-maj').click()); await notice(attendu);
      assert.ok(!(await b.noms()).includes('downloadBundle'));
      await p.evaluate(() => document.getElementById('btn-export').click()); await appel(b, 'share');
      await p.context().setOffline(true); await p.evaluate(() => document.getElementById('btn-maj').click()); await notice(/Pas de connexion/);
      await p.evaluate(() => window.__natif.ecoute.backButton()); await appel(b, 'exitApp');
      await p.evaluate(() => { window.__natif.appels.length = 0; }); await p.tap('#btn-sortir'); await appel(b, 'exitApp');
    } finally { await b.close(); }
  }
});

test('Site : exporter, puis importer sur un autre appareil ; aucun bouton de l\'APK', async () => {
  const b = await ouvrir({ android: false });
  try {
    const p = b.page, options = () => p.evaluate(() => document.getElementById('btn-keys').click());
    await p.evaluate(() => { localStorage.setItem('jh-save-1', '{"essai":1}'); localStorage.setItem('jh-volume', '{"music":0.2}'); }); await options();
    assert.ok(!(await p.isVisible('#btn-maj'))); assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('btn-sortir')).display), 'none');
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#btn-export')]), f = await d.path();
    assert.match(d.suggestedFilename(), /^jack-hammer-parties-\d{4}-\d\d-\d\d\.json$/);
    await p.evaluate(() => localStorage.setItem('jh-save-1', 'autre'));
    await p.setInputFiles('#import-fichier', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
    await p.waitForFunction(() => /ne contient pas/.test(document.getElementById('maj-notice').textContent));
    await p.setInputFiles('#import-fichier', f); await p.waitForSelector('#btn-import-oui:not([hidden])');
    assert.equal(await p.evaluate(() => localStorage.getItem('jh-save-1')), 'autre');            // rien avant la confirmation
    await Promise.all([p.waitForNavigation(), p.click('#btn-import-oui')]);
    assert.equal(await p.evaluate(() => localStorage.getItem('jh-save-1')), '{"essai":1}');
  } finally { await b.close(); }
});

test('Dossier de l\'APK : complet, sans service worker, le jeu démarre', { skip: !existsSync(RACINE + 'apk/node_modules') && 'npm ci dans apk/ pour ce test' }, async () => {
  execFileSync('node', [RACINE + 'apk/prepare.mjs']);
  const b = await start({ mobile: true, dossier: 'apk/www/' });
  try {
    const p = b.page, dehors = []; p.on('request', r => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) dehors.push(r.url()); });
    await p.addInitScript(() => { window.CapacitorCustomPlatform = { name: 'android', plugins: {} }; });      // vrai capacitor.js, sans modules
    await p.goto(b.url); await p.waitForFunction(() => window.__jh?.assetsReady, null, { timeout: 60000 });
    assert.ok(await p.evaluate(() => document.body.classList.contains('apk') && window.Capacitor.isNativePlatform()));
    assert.equal(await p.evaluate(() => navigator.serviceWorker.getRegistrations().then(l => l.length)), 0);
    await p.waitForTimeout(5000);
    assert.deepEqual(b.errors, []); assert.deepEqual(dehors, []);
  } finally { await b.close(); }
});
