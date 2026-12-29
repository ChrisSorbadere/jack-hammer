// T90 — Journal des incidents (logique pure, testée) : les 10 derniers, gardés sur l'appareil, à copier depuis les Options.
export const CLE = 'jh-incidents', MAX = 10;
export function lire(storage) { try { const l = JSON.parse(storage.getItem(CLE) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
// Le même incident répété (à chaque image, par exemple) ne prend qu'une ligne : n = nombre de fois
export function noter(storage, quoi, contexte = {}, date = new Date().toISOString()) {
  const l = lire(storage), d = l.at(-1), texte = String(quoi).slice(0, 600);
  if (d && d.quoi === texte) { d.n = (d.n ?? 1) + 1; d.fin = date; } else l.push({ date, quoi: texte, ...contexte });
  try { storage.setItem(CLE, JSON.stringify(l.slice(-MAX))); } catch { /* mémoire pleine : tant pis pour le journal */ }
}
export const enTexte = l => l.map(x => Object.entries(x).map(([k, v]) => `${k} : ${typeof v === 'object' ? JSON.stringify(v) : v}`).join('\n')).join('\n\n');
