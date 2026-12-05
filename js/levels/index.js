// Niveaux du jeu. LEVELS : tous les niveaux (par id). CAMPAIGN : ordre de la campagne (niveaux terminés seulement).
// La rue d'essai sert aux tests automatiques (?test) ; elle n'est plus dans la campagne depuis le niveau 1.
import street from './test-street.js';
import niveau1 from './niveau-1.js';

export const LEVELS = [street, niveau1];
export const CAMPAIGN = ['centre-ville'];
export const levelById = id => LEVELS.find(l => (l.id ?? l.name) === id) ?? null;
export function nextLevel(id) {
  const k = CAMPAIGN.indexOf(id);
  return k >= 0 && k + 1 < CAMPAIGN.length ? levelById(CAMPAIGN[k + 1]) : null;
}
