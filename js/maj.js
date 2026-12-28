// T85 — Version Android (APK) : mises à jour sans réinstaller, bouton retour ; et parties à emporter (site et APK).
// Le jeu est entièrement dans l'APK et se joue sans connexion ; Internet ne sert qu'à chercher une mise à jour.
// Mise à jour : paquet léger (code + fichiers d'assets/ nouveaux ou modifiés) publié par .github/workflows/maj-apk.yml ;
// les autres fichiers sont lus dans l'APK (MainActivity.java). Voir docs/APK.md.
import { exporter, lireExport, importer, aDesParties, choisirMaj } from './partage.js';

const DEPOT = 'ChrisSorbadere/jack-hammer', HEURE = 3600000, ESSAI = 'jh-maj-essai';
const Cap = globalThis.Capacitor;
export const NATIF = !!Cap?.isNativePlatform?.();
const plugins = {};
const plugin = n => NATIF && Cap.isPluginAvailable(n) ? plugins[n] ??= Cap.registerPlugin(n) : null;

export function creerMaj({ version, getState, onRetour, avantRedemarrage }) {
  const $ = id => document.getElementById(id), notice = $('maj-notice'), bandeau = $('bandeau-maj');
  const dire = t => { notice.textContent = t; };
  const essai = v => { try { if (v === undefined) return localStorage.getItem(ESSAI); if (v) localStorage.setItem(ESSAI, v); else localStorage.removeItem(ESSAI); } catch { return null; } };

  // --- parties à emporter ---
  $('btn-export').addEventListener('click', async () => {
    const texte = exporter(localStorage, version), nom = `jack-hammer-parties-${new Date().toISOString().slice(0, 10)}.json`;
    try {
      const F = plugin('Filesystem'), S = plugin('Share');
      if (F && S) {
        const { uri } = await F.writeFile({ path: nom, data: texte, directory: 'CACHE', encoding: 'utf8' });
        await S.share({ title: 'Parties de Jack Hammer', files: [uri] });
        return dire('Choisis où garder le fichier (Drive, Fichiers…).');
      }
      if (NATIF) { await navigator.clipboard.writeText(texte); return dire('Parties copiées : colle-les dans une note.'); }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texte], { type: 'application/json' })); a.download = nom; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      dire('Fichier enregistré dans les téléchargements : ' + nom);
    } catch (e) { dire(/cancel/i.test(e?.message ?? '') ? 'Export annulé.' : 'Export impossible : ' + (e?.message ?? e)); }
  });
  const fichier = $('import-fichier'), oui = $('btn-import-oui');
  let lu = null;
  const appliquer = () => { if (importer(localStorage, lu)) location.reload(); else dire('Import impossible : mémoire pleine. Rien n\'a changé.'); };
  $('btn-import').addEventListener('click', () => { oui.hidden = true; fichier.value = ''; fichier.click(); });
  fichier.addEventListener('change', async () => {
    const f = fichier.files[0];
    if (!f) return;
    lu = lireExport(await f.text().catch(() => ''));
    if (!lu) return dire('Ce fichier ne contient pas de parties de Jack Hammer.');
    if (!aDesParties(localStorage)) return appliquer();
    dire('Les parties et réglages de cet appareil seront remplacés par ceux du fichier.'); oui.hidden = false; oui.focus();
  });
  oui.addEventListener('click', appliquer);
  if (!NATIF) return { ecran() {} };

  // --- APK : bouton retour ---
  document.body.classList.add('apk');
  const App = plugin('App'), LU = plugin('LiveUpdate');
  App?.addListener('backButton', () => { if (onRetour() === 'quitter') App.exitApp(); });

  document.getElementById('btn-sortir').addEventListener('click', () => App?.exitApp());

  // --- APK : mises à jour ---
  if (essai() === version) essai(null);
  LU?.ready().catch(() => {});                   // le jeu a démarré : sans cet appel, retour automatique à la version précédente
  const bouton = $('btn-maj');
  let touche = false, derniere = 0, enCours = null, pret = null, clic = null;
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { touche = true; }, { capture: true, passive: true });
  const montrer = () => { bandeau.hidden = !clic || !['title', 'paused'].includes(getState()); };   // jamais pendant l'action
  const annoncer = (texte, f) => { bandeau.textContent = texte; clic = f; montrer(); };
  bandeau.addEventListener('click', () => clic?.());
  const redemarrer = () => { avantRedemarrage(); essai(pret); LU.reload(); };

  async function chercher() {
    const r = await fetch(`https://raw.githubusercontent.com/${DEPOT}/main/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) throw new Error('GitHub ne répond pas (' + r.status + ')');
    const pub = await r.json(), build = +(await App.getInfo()).build || 0;
    return { type: choisirMaj(pub, version, build), version: pub.version };
  }
  async function preparer(v) {
    if (pret === v) return;
    try { await LU.downloadBundle({ url: `https://github.com/${DEPOT}/releases/download/maj-v${v}/jack-hammer-maj-${v}.zip`, bundleId: v }); }
    catch (e) { if (!/exist/i.test(e?.message ?? '')) throw new Error('paquet pas encore prêt ou connexion coupée, réessaie dans quelques minutes'); }
    await LU.setNextBundle({ bundleId: v });
    pret = v;
  }
  // un seul passage à la fois ; auto : appliquée tout de suite si rien n'a été touché, sinon bandeau
  async function passer(auto) {
    const r = await chercher();
    if (r.type === 'aucune') return auto ? 'aucune' : dire(`Tu as la dernière version (${version}).`);
    if (r.type === 'apk') {
      annoncer(`Version ${r.version} : nouvel APK à installer. Exporte d'abord tes parties (Options). Télécharger`, () => { location.href = `https://github.com/${DEPOT}/releases/latest`; });
      return auto ? 'apk' : dire('Cette version demande un nouvel APK. Exporte d\'abord tes parties : elles seraient perdues si tu désinstalles.');
    }
    if (auto && essai() === r.version) return 'refusee';       // déjà essayée, elle n'a pas démarré : seulement par le bouton
    if (!auto) dire('Téléchargement de la version ' + r.version + '…');
    await preparer(r.version);
    if (auto && !touche && getState() === 'title') { redemarrer(); return 'appliquee'; }
    annoncer(`Version ${r.version} prête · Redémarrer`, redemarrer);
    if (!auto) dire(`Version ${r.version} prête : elle s'appliquera au prochain lancement, ou tout de suite avec « Redémarrer » sur l'écran précédent.`);
    return 'bandeau';
  }
  async function auto(force) {
    if (!LU || !App || enCours || !navigator.onLine || (!force && Date.now() - derniere < HEURE)) return 'ignoree';
    derniere = Date.now();
    try { return await (enCours = passer(true)); } catch { derniere = 0; return 'erreur'; } finally { enCours = null; }
  }
  bouton.addEventListener('click', async () => {
    if (!LU || !App) return dire('Mise à jour indisponible dans cette version.');
    if (!navigator.onLine) return dire('Pas de connexion : le jeu marche sans, réessaie en ligne.');
    if (enCours) return dire('Recherche déjà en cours…');
    bouton.disabled = true; dire('Recherche…');
    try { await (enCours = passer(false)); } catch (e) { dire('Recherche impossible : ' + e.message + '.'); } finally { enCours = null; bouton.disabled = false; }
  });
  App?.addListener('appStateChange', e => { if (e?.isActive) { touche = false; setTimeout(() => auto(), 1500); } });
  addEventListener('online', () => auto());
  setTimeout(() => auto(true), 4000);
  return { ecran: montrer, auto };
}
