// Niveaux du jeu. LEVELS : tous les niveaux (par id). CAMPAIGN : ordre de la campagne (niveaux terminés seulement).
// La rue d'essai sert aux tests automatiques (?test) ; elle n'est plus dans la campagne depuis le niveau 1.
import street from './test-street.js';
import niveau1 from './niveau-1.js';
import secret1 from './secret-1.js';
import niveau2 from './niveau-2.js';
import niveau3 from './niveau-3.js';
import niveau4 from './niveau-4.js';
import boss from './boss.js';
import { parseLevel } from '../level.js';
import { enrich } from '../furnish.js';
import { habiller } from '../habillage.js';

export const LEVELS = [street, niveau1, secret1, niveau2, niveau3, niveau4, boss];
// T60 : meubles le long des murs et petits objets sur les surfaces (sauf la rue d'essai des tests)
for (const l of LEVELS) if (l !== street) { const p = parseLevel(l); enrich(l, p); habiller(l, p); }   // T78 : habillage propre au lieu, après les meubles
export const CAMPAIGN = ['centre-ville', 'metro', 'spatioport', 'vaisseau', 'boss'];
export const levelById = id => LEVELS.find(l => (l.id ?? l.name) === id) ?? null;
export function nextLevel(id) {
  const k = CAMPAIGN.indexOf(id);
  return k >= 0 && k + 1 < CAMPAIGN.length ? levelById(CAMPAIGN[k + 1]) : null;
}

// T41 : niveau suivant, sorties secrètes comprises. Par une sortie secrète, on va au niveau secret ; à la fin d'un niveau
// secret, la campagne reprend après le niveau d'où l'on venait (returnAfter, sinon def.after).
export function followUp(def, { secretExit = null, returnAfter = null } = {}) {
  if (secretExit) return levelById(secretExit);
  if (def.secret) return nextLevel(returnAfter ?? def.after);
  return nextLevel(def.id);
}
