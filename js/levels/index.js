// Liste des niveaux du jeu, dans l'ordre de la campagne. Un niveau non terminé n'y figure pas.
import street from './test-street.js';

export const LEVELS = [street];
export const levelById = id => LEVELS.find(l => (l.id ?? l.name) === id) ?? null;
