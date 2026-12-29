// T85 — Logique pure (testée) : parties à emporter (export / import) et choix d'une mise à jour de l'APK.
export const EXCLUES = ['jh-maj-essai', 'jh-incidents'];

/** Toutes les données du jeu (parties, réglages, médailles) en un texte. */
export function exporter(storage, version, date = new Date().toISOString()) {
  const data = {};
  for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k.startsWith('jh-') && !EXCLUES.includes(k)) data[k] = storage.getItem(k); }
  return JSON.stringify({ jeu: 'jack-hammer', format: 1, version, date, data });
}

/** Lit un fichier exporté ; null si ce n'en est pas un. Seules les clés du jeu, en texte, sont gardées. */
export function lireExport(texte) {
  let d; try { d = JSON.parse(texte); } catch { return null; }
  if (d?.jeu !== 'jack-hammer' || d.format !== 1 || !d.data || typeof d.data !== 'object' || Array.isArray(d.data)) return null;
  const data = Object.fromEntries(Object.entries(d.data).filter(([k, v]) => k.startsWith('jh-') && !EXCLUES.includes(k) && typeof v === 'string'));
  return Object.keys(data).length ? { version: String(d.version ?? ''), date: String(d.date ?? ''), data } : null;
}

/** Remplace les données du jeu par celles d'un export ; en cas d'échec (mémoire pleine), remet les anciennes. */
export function importer(storage, lu) {
  const clefs = () => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(k => k.startsWith('jh-') && !EXCLUES.includes(k));
  const avant = clefs().map(k => [k, storage.getItem(k)]);
  const poser = l => { for (const k of clefs()) storage.removeItem(k); for (const [k, v] of l) storage.setItem(k, v); };
  try { poser(Object.entries(lu.data)); return true; } catch { poser(avant); return false; }
}
export const aDesParties = storage => Array.from({ length: storage.length }, (_, i) => storage.key(i)).some(k => k.startsWith('jh-save-'));

export function plusRecente(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
/** pub = version.json ; ici = version du jeu ; build = numéro de l'APK installé → 'aucune' | 'paquet' | 'apk' */
export function choisirMaj(pub, ici, build) {
  if (!/^\d+\.\d+\.\d+$/.test(String(pub?.version))) throw new Error('version publiée illisible');
  if (build < (+pub.natif || 0)) return 'apk';
  return plusRecente(pub.version, ici) ? 'paquet' : 'aucune';
}
