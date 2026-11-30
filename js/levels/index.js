// Niveaux du jeu. LEVELS : tous les niveaux (par id). CAMPAIGN : ordre de la campagne (niveaux terminés seulement).
// La rue d'essai sert aux tests automatiques (?test) et reste dans la campagne tant que le niveau 1 n'existe pas.
import street from './test-street.js';

export const LEVELS = [street];
export const CAMPAIGN = ['rue-essai'];
export const levelById = id => LEVELS.find(l => (l.id ?? l.name) === id) ?? null;
export function nextLevel(id) {
  const k = CAMPAIGN.indexOf(id);
  return k >= 0 && k + 1 < CAMPAIGN.length ? levelById(CAMPAIGN[k + 1]) : null;
}
