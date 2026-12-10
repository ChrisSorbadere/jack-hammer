// Bilan à médailles et objectif facultatif (T33, lot 4 de docs/IDEES.md). Logique pure (testée).
//   def.par : temps de référence du niveau (secondes) ; def.bonus : objectif facultatif { text, kind, … }
//     kind 'hydrants' : ouvrir toutes les bouches d'incendie · 'barrels' : faire sauter toutes les caisses explosives
//     kind 'lights' : casser toutes les lumières visibles · 'trigger' (id) : un déclencheur du niveau est passé
//     kind 'group' (group) : tous les robots d'un groupe détruits
export const MEDALS = [
  { id: 'robots', name: 'Exterminateur', desc: 'Tous les robots détruits' },
  { id: 'secrets', name: 'Fouineur', desc: 'Tous les secrets trouvés' },
  { id: 'time', name: 'Express', desc: 'Plus rapide que le temps de référence' },
  { id: 'bonus', name: 'Zèle', desc: 'Objectif facultatif accompli' },
];

// g : { def, barrels, fixtures, targets, triggers, enemies, broken }
export function bonusDone(bonus, g) {
  if (!bonus) return false;
  switch (bonus.kind) {
    case 'hydrants': {
      const all = (g.def.fixtures || []).map((f, k) => [f, k]).filter(([f]) => f.kind === 'hydrant');
      return all.length > 0 && all.every(([, k]) => g.broken?.fixtures?.has(k));
    }
    case 'barrels': return (g.barrels || []).length > 0 && g.barrels.every(b => b.dead);
    case 'lights': {
      const lights = (g.targets || []).filter(t => t.kind === 'light');
      return lights.length > 0 && lights.every(t => t.dead);
    }
    case 'trigger': return !!g.triggers?.list?.find(t => t.id === bonus.id)?.done;
    case 'group': {
      const grp = (g.enemies || []).filter(e => e.group === bonus.group);
      return grp.length > 0 && grp.every(e => e.dead);
    }
    default: return false;
  }
}

// Médailles gagnées (ids) ; une médaille sans objet (aucun robot, aucun secret, pas de temps de référence) n'est pas proposée
export function available(r) {
  return MEDALS.filter(m => m.id === 'robots' ? r.total > 0 : m.id === 'secrets' ? r.secretsTotal > 0 : m.id === 'time' ? r.par > 0 : !!r.bonus);
}
export function earned(r) {
  return available(r).filter(m =>
    m.id === 'robots' ? r.kills >= r.total
    : m.id === 'secrets' ? r.secretsFound >= r.secretsTotal
    : m.id === 'time' ? r.time <= r.par
    : r.bonusDone).map(m => m.id);
}

// Meilleurs résultats par niveau (stockage local) : { [id]: { medals: [...], best: secondes } } ; renvoie aussi ce qui est nouveau
export function record(all, id, got, time) {
  const before = all[id] ?? { medals: [], best: null };
  const medals = [...new Set([...before.medals, ...got])];
  const best = before.best == null ? time : Math.min(before.best, time);
  return { all: { ...all, [id]: { medals, best } }, fresh: got.filter(m => !before.medals.includes(m)), bestTime: before.best != null && time < before.best };
}
const KEY = 'jh-medals';
export function loadRecords(storage = globalThis.localStorage) {
  try { const d = JSON.parse(storage?.getItem(KEY) ?? '{}'); return d && typeof d === 'object' ? d : {}; } catch { return {}; }
}
export function saveRecords(all, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify(all)); } catch { /* stockage indisponible */ }
}
