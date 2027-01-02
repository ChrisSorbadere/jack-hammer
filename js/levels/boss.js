// T20 — Boss : « Le commandant » — cœur du vaisseau-mère : quai des navettes, laboratoires, quartiers du commandant, salle du trône.
// ⚠️ Solution et secrets : docs/spoilers/niveau-5.md (ne pas décrire à Chris).
// Grille 64 × 48 cases de 2 m, dessinée par rectangles (fill) sur un fond de murs ; i = colonne, j = ligne (nord = haut).
// Tout est fermé : chaque case a un plafond, le jetpack ne permet aucun survol.
import { robot } from '../robots.js';

const W = 64, H = 48;
const X = i => i * 2 + 1;                 // centre d'une case (en mètres)

// --- Légende (garde-fou : une lettre ne peut être définie qu'une fois) ---
const legend = {};
const add = (ch, spec) => { if (legend[ch]) throw new Error('lettre de légende en double : ' + ch); legend[ch] = spec; };

// Murs pleins (textures coque_* de tools/make-citadelle.py)
add('R', { solid: true, top: 14, wallTex: 'coque_noir.jpg' });                // coque
add('A', { solid: true, top: 8, wallTex: 'coque_quai.jpg' });                 // quai et hall
add('P', { solid: true, top: 8, wallTex: 'coque_quai.jpg' });                 // piliers du hall
add('L', { solid: true, top: 9, wallTex: 'coque_labo.jpg' });                 // laboratoires
add('Q', { solid: true, top: 7, wallTex: 'coque_ivoire.jpg' });               // quartiers
add('I', { solid: true, top: 7, wallTex: 'coque_ivoire.jpg' });               // piliers de la salle des gardes
add('N', { solid: true, top: 14, wallTex: 'coque_noir.jpg' });                // noyau
add('|', { solid: true, top: 14, wallTex: 'coque_noir.jpg' });                // piliers de la salle du trône
add('%', { solid: true, top: 7, wallTex: 'crack:coque_ivoire.jpg', breakable: { floor: 0, ceil: 2.8 } });

// Arrivée : quai des navettes
add('q', { zone: 'arrivee', floor: 0, ceil: 6, floorTex: 'metal_plate.jpg' });                              // quai
add('v', { zone: 'arrivee', floor: -1, ceil: 6, floorTex: 'metal_grate_rusty.jpg' });                       // voie
add('h', { zone: 'arrivee', floor: 0, ceil: 7, floorTex: 'concrete_tiles.jpg' });                           // hall
add('f', { zone: 'arrivee', fake: true, floor: 0, top: 8, wallTex: 'coque_quai.jpg', floorTex: 'metal_plate.jpg' });
add('F', { zone: 'arrivee', floor: 0, ceil: 2.6, floorTex: 'metal_plate.jpg', secret: true });              // planque
add('w', { furnish: 'lobby', furnishProps: false, innerWall: 'grey_plaster.jpg', zone: 'arrivee', floor: 0, ceil: 3.2, floorTex: 'rubber_tiles.jpg' });   // salle d'attente
add('j', { zone: 'arrivee', floor: 0, ceil: 2.6, door: { secret: true } });
add('S', { furnish: 'storage', zone: 'arrivee', floor: 0, ceil: 2.6, floorTex: 'planks.png', secret: true });   // placard
add('t', { furnish: 'bathroom', furnishProps: false, innerWall: 'marble_tiles.jpg', zone: 'arrivee', floor: 0, ceil: 3.0, floorTex: 'large_floor_tiles_02.jpg' });   // toilettes
add('c', { furnish: 'office', furnishProps: false, innerWall: 'grey_plaster.jpg', zone: 'arrivee', floor: 0, ceil: 3.2, floorTex: 'rubber_tiles.jpg' });   // poste de contrôle
add('d', { zone: 'arrivee', floor: 0, ceil: 2.8, door: {} });
add('D', { zone: 'arrivee', floor: 0, ceil: 2.8, door: { id: 'porte-poste', locked: true } });
add('k', { zone: 'arrivee', floor: 0, ceil: 3.6, floorTex: 'metal_plate_02.jpg' });                         // couloirs

// Laboratoires
add('G', { zone: 'labos', floor: 0, ceil: 3.2, door: { id: 'porte-labos', locked: true, timed: 12 } });
add('a', { zone: 'labos', floor: 0, ceil: 4, floorTex: 'square_tiles.jpg' });                              // antichambre
add('l', { zone: 'labos', floor: 0, ceil: 3.6, floorTex: 'square_tiles.jpg' });                            // couloir
add('u', { zone: 'labos', floor: 0, ceil: 8, floorTex: 'floor_tiles_08.jpg' });                            // salle des cuves
add('r', { furnish: 'kitchen', furnishProps: false, innerWall: 'painted_brick.jpg', zone: 'labos', floor: 0, ceil: 3.0, floorTex: 'worn_tile_floor.jpg' });   // salle de repos
add('~', { zone: 'labos', floor: 0, ceil: 0.8, floorTex: 'metal.png', ceilTex: 'metal.png', wallTex: 'metal_wall.png' });   // conduit
add('C', { furnish: 'storage', zone: 'labos', floor: 0, ceil: 2.8, floorTex: 'metal_plate.jpg', secret: true });   // réserve
add('g', { zone: 'labos', floor: 0, ceil: 7, floorTex: 'gravel_floor_02.jpg' });                           // serre
add('X', { zone: 'labos', floor: 0, ceil: 3.0, door: { id: 'porte-coffre', locked: true } });
add('x', { zone: 'labos', floor: 0, ceil: 4, floorTex: 'toxic_sludge.jpg', hazard: 'toxic' });             // coffre des spécimens
add('m', { furnish: 'bathroom', furnishProps: false, innerWall: 'marble_tiles.jpg', zone: 'labos', floor: 0, ceil: 3.0, floorTex: 'large_floor_tiles_02.jpg' });   // vestiaire
add('e', { zone: 'labos', floor: 0, ceil: 2.8, door: {} });

// Quartiers du commandant
add('Y', { zone: 'quartiers', floor: 0, ceil: 3.2, door: { key: 'yellow' } });
add('H', { zone: 'quartiers', floor: 0, ceil: 6, floorTex: 'marble_01.jpg' });                             // salle des gardes
add('o', { zone: 'quartiers', floor: 0, ceil: 3.6, floorTex: 'marble_tiles.jpg' });                        // couloirs
add('M', { furnish: 'living', furnishProps: false, innerWall: 'coque_ivoire.jpg', zone: 'quartiers', floor: 0, ceil: 3.4, floorTex: 'marble_tiles.jpg' });   // salle à manger
add('B', { furnish: 'living', furnishProps: false, innerWall: 'coque_ivoire.jpg', zone: 'quartiers', floor: 0, ceil: 3.6, floorTex: 'marble_01.jpg' });   // bibliothèque
add('^', { zone: 'quartiers', floor: 0, ceil: 2.6, door: { id: 'armurerie', locked: true } });
add('V', { zone: 'quartiers', floor: 0, ceil: 2.8, floorTex: 'metal_plate_02.jpg', secret: true });         // armurerie
add('K', { furnish: 'living', furnishProps: false, innerWall: 'coque_ivoire.jpg', zone: 'quartiers', floor: 0, ceil: 3.2, floorTex: 'marble_01.jpg' });   // chambre
add('W', { furnish: 'bathroom', furnishProps: false, innerWall: 'marble_tiles.jpg', zone: 'quartiers', floor: 0, ceil: 3.0, floorTex: 'marble_tiles.jpg' });   // salle de bain
add('O', { furnish: 'office', furnishProps: false, innerWall: 'coque_ivoire.jpg', zone: 'quartiers', floor: 0, ceil: 3.2, floorTex: 'marble_01.jpg' });   // cabinet de travail
add('T', { zone: 'quartiers', floor: 0, ceil: 2.8, floorTex: 'planks.png', secret: true });                 // cave
add('z', { zone: 'quartiers', floor: 0, ceil: 2.8, door: {} });

// Noyau : salle du trône
add('!', { zone: 'noyau', floor: 0, ceil: 4, door: { id: 'porte-rouge', key: 'red' } });
add('y', { zone: 'noyau', floor: 0, ceil: 5, floorTex: 'coque_sol_noir.jpg' });                             // vestibule
add('=', { zone: 'noyau', floor: 0, ceil: 14, floorTex: 'coque_sol_noir.jpg' });                            // salle du trône
add('s', { zone: 'noyau', floor: 0.4, ceil: 14, floorTex: 'coque_sol_noir.jpg', stepTex: 'coque_noir.jpg' });   // marches
add(':', { zone: 'noyau', floor: 0.8, ceil: 14, floorTex: 'marble_01.jpg', stepTex: 'coque_noir.jpg' });   // estrade du trône
add('_', { zone: 'noyau', floor: 3.2, ceil: 14, floorTex: 'metal_grate_rusty.jpg', stepTex: 'coque_noir.jpg' });   // balcons
add('>', { zone: 'noyau', floor: 0, ceil: 3.0, door: { id: 'sas-capsule', locked: true } });
add('$', { zone: 'noyau', floor: 0, ceil: 3.0, floorTex: 'metal.png', exit: true });                         // capsule de sauvetage
add('Z', { zone: 'noyau', floor: 0, ceil: 3.0, floorTex: 'metal_plate.jpg', secret: true });                 // nid

// --- Plan ---
const grid = Array.from({ length: H }, () => Array(W).fill('R'));
const fill = (ch, i0, j0, i1 = i0, j1 = j0) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j][i] = ch; };

fill('Q', 1, 1, 28, 25);        // quartiers
fill('N', 29, 1, 62, 25);       // noyau
fill('A', 1, 26, 30, 46);       // arrivée
fill('L', 31, 26, 62, 46);      // laboratoires

// --- Arrivée ---
fill('q', 4, 41, 24, 44); fill('v', 4, 45, 24, 45);                         // quai et voie
fill('h', 3, 31, 24, 39); fill('h', 8, 40, 19, 40);                         // hall
for (const [i, j] of [[8, 33], [8, 37], [19, 33], [19, 37]]) fill('P', i, j);
fill('f', 3, 42); fill('F', 1, 41, 2, 43);                                  // faux mur → planque
fill('w', 3, 27, 9, 29); fill('d', 6, 30);                                  // salle d'attente
fill('j', 10, 28); fill('S', 11, 27, 11, 29);                               // mur coulissant → placard
fill('t', 13, 28, 15, 29); fill('d', 14, 30);                               // toilettes
fill('c', 19, 28, 23, 29); fill('D', 21, 30);                               // poste de contrôle
fill('k', 25, 35, 30, 36); fill('k', 26, 26, 27, 34);                       // couloirs
fill('Y', 26, 25, 27, 25);                                                  // porte jaune

// --- Laboratoires ---
fill('G', 31, 35, 31, 36);                                                  // porte temporisée
fill('a', 32, 33, 35, 38);                                                  // antichambre
fill('l', 36, 35, 59, 36);                                                  // couloir
fill('u', 38, 27, 47, 33); fill('e', 42, 34);                               // salle des cuves
fill('r', 50, 31, 53, 33); fill('e', 51, 34);                               // salle de repos
fill('~', 54, 32, 55, 32); fill('C', 56, 30, 58, 33);                       // conduit → réserve
fill('g', 37, 38, 45, 45); fill('e', 41, 37);                               // serre
fill('x', 48, 38, 53, 44); fill('X', 50, 37);                               // coffre des spécimens
fill('m', 56, 38, 58, 39); fill('e', 57, 37);                               // vestiaire

// --- Quartiers ---
fill('H', 19, 17, 27, 24);                                                  // salle des gardes
for (const [i, j] of [[21, 19], [25, 19], [21, 22], [25, 22]]) fill('I', i, j);
fill('o', 3, 19, 18, 20);                                                   // couloir bas
fill('M', 3, 14, 8, 17); fill('z', 6, 18);                                  // salle à manger
fill('B', 13, 14, 17, 17); fill('z', 15, 18);                               // bibliothèque
fill('V', 10, 14, 11, 16); fill('^', 12, 15);                               // armurerie (interrupteur caché)
fill('o', 20, 10, 21, 16);                                                  // passage
fill('o', 3, 10, 27, 11);                                                   // couloir haut
fill('K', 3, 4, 7, 8); fill('z', 5, 9);                                     // chambre
fill('W', 9, 5, 10, 7); fill('z', 8, 6);                                    // salle de bain
fill('O', 13, 6, 16, 8); fill('z', 14, 9);                                  // cabinet de travail
fill('%', 17, 7); fill('T', 18, 4, 20, 7);                                  // mur fissuré → cave
fill('!', 28, 10, 28, 11);                                                  // porte rouge

// --- Noyau ---
fill('y', 29, 9, 32, 12); fill('y', 33, 10, 33, 11);                        // vestibule
fill('=', 34, 3, 60, 22);                                                   // salle du trône
for (const [i, j] of [[39, 8], [39, 16], [55, 8], [55, 16]]) fill('|', i, j, i + 1, j + 1);
fill(':', 45, 3, 49, 5); fill('s', 45, 6, 49, 6);                           // estrade du trône
fill('_', 34, 18, 37, 22); fill('_', 57, 3, 60, 6);                         // balcons
fill('>', 46, 23, 48, 23); fill('$', 45, 24, 49, 24);                       // capsule de sauvetage
fill('Z', 30, 18, 32, 22);                                                  // nid

const rows = grid.map(r => r.join(''));

// --- Décalques (images de Chris, assets/decor) ---
// murs : nord z = 2·j0 (rot 0), sud z = 2·(j1+1) (π), ouest x = 2·i0 (π/2), est x = 2·(i1+1) (-π/2) ; y : hauteur au-dessus du sol de la pièce
const RATIO = { int_hublot: 1.0, int_ecran: 1.523, int_aeration: 1.004, int_armoire: 0.609, int_extincteur: 0.461, int_exit: 1.689, int_verriere: 1.0,
  si_gants: 0.641, si_incendie: 0.641, si_machine: 0.641, si_secours: 0.641, bu_tableauelec: 0.947, bu_cables: 3.057, bu_ecran: 1.506,
  eq_interphone: 0.564, eq_alarme: 1.0, eq_thermostat: 1.373, eq_sechemains: 1.137, us_rouille: 0.979, us_fissure: 0.975, pa_personnel: 2.094,
  pa_glissant: 1.506, tab_abstrait: 1.0, tab_abstrait2: 1.0, tab_foret: 1.207, tab_montagne: 1.266, tab_pont: 1.969, tab_portrait_femme: 0.828,
  tab_portrait_homme: 0.84, tab_photo_ville: 1.209, tab_planning: 1.35, tab_liege: 1.332, tap_chasse: 1.105, tap_chateau: 0.996, tap_tapis: 0.633,
  tap_kilim: 1.955, horloge: 1.006, barometre: 0.393, diplome: 1.203, et_livres: 2.646, et_archives: 1.865, et_bain: 3.251 };
const LIT = new Set(['int_exit', 'int_ecran', 'bu_ecran']);
const decals = [];
const deco = (tex, x, z, rot, y, h) => decals.push({ x, z, y, w: +(h * RATIO[tex]).toFixed(3), h, rot, tex: tex + '.webp', inner: true, ...(LIT.has(tex) ? { lit: true } : {}) });
const [Nw, Sw, Ww, Ew] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

// Arrivée — quai (x 8-50, z 82-90), voie (z 90-92, sol -1), hall (x 6-50, z 62-80)
deco('bu_ecran', 12, 82, Nw, 2.6, 0.8); deco('si_secours', 45, 82, Nw, 1.6, 0.9); deco('eq_alarme', 8, 88, Ww, 2.4, 0.4);
deco('int_aeration', 20, 92, Sw, 1.0, 0.8); deco('us_rouille', 36, 92, Sw, 1.4, 1.0);
deco('int_ecran', 20, 62, Nw, 3.0, 1.0); deco('int_ecran', 36, 62, Nw, 3.0, 1.0); deco('si_incendie', 6, 70, Ww, 1.7, 1.0); deco('int_hublot', 6, 76, Ww, 2.5, 1.2);
deco('bu_tableauelec', 50, 66, Ew, 1.6, 1.0); deco('eq_interphone', 50, 77, Ew, 1.5, 0.5);
deco('us_fissure', 2, 85, Ww, 1.2, 0.8);                                                                          // planque
deco('int_hublot', 10, 54, Nw, 1.7, 0.9); deco('bu_ecran', 16, 54, Nw, 1.8, 0.6); deco('eq_thermostat', 6, 57, Ww, 1.5, 0.25);   // salle d'attente
deco('eq_sechemains', 26, 58, Ww, 1.2, 0.4);                                                                       // toilettes
deco('int_ecran', 40, 56, Nw, 1.9, 0.6); deco('bu_cables', 48, 58, Ew, 2.4, 0.25);                                  // poste
deco('int_exit', 58, 74, Sw, 2.4, 0.35); deco('si_gants', 52, 60, Ww, 1.6, 0.8); deco('eq_alarme', 56, 64, Ew, 2.4, 0.35);   // couloirs
// Laboratoires — antichambre (x 64-72, z 66-78), couloir (x 72-120, z 70-74), cuves (x 76-96, z 54-68)
deco('pa_personnel', 68, 66, Nw, 2.4, 0.4); deco('si_machine', 68, 78, Sw, 1.6, 0.9); deco('eq_interphone', 64, 77, Ww, 1.5, 0.5);
deco('int_aeration', 94, 70, Nw, 2.6, 0.5); deco('pa_glissant', 92, 74, Sw, 1.5, 0.5); deco('eq_alarme', 120, 72, Ew, 2.2, 0.4); deco('int_extincteur', 112, 70, Nw, 0.8, 0.6);
deco('bu_ecran', 80, 54, Nw, 2.2, 0.9); deco('bu_tableauelec', 93, 54, Nw, 1.6, 1.0); deco('int_ecran', 96, 60, Ew, 2.2, 1.0); deco('us_rouille', 76, 62, Ww, 1.4, 1.0);
// salle de repos (x 100-108, z 62-68), réserve (x 112-118, z 60-68), serre (x 74-92, z 76-92), coffre (x 96-108, z 76-90), vestiaire (x 112-118, z 76-80)
deco('eq_thermostat', 100, 65, Ww, 1.5, 0.25);
deco('us_fissure', 118, 64, Ew, 1.2, 0.8);
deco('int_verriere', 78, 76, Nw, 4.5, 1.6); deco('bu_cables', 74, 84, Ww, 3.0, 0.3); deco('int_aeration', 78, 92, Sw, 4.0, 0.8);
deco('eq_alarme', 104, 76, Nw, 2.8, 0.5); deco('us_rouille', 108, 84, Ew, 1.4, 1.0);
deco('eq_sechemains', 112, 78, Ww, 1.2, 0.4);
// Quartiers (butin du commandant : les images de la Terre restent) — salle des gardes (x 38-56, z 34-50)
deco('tap_chasse', 56, 42, Ew, 2.8, 1.6); deco('tab_portrait_homme', 38, 46, Ww, 2.4, 1.2); deco('tap_chateau', 50, 34, Nw, 2.8, 1.6); deco('int_exit', 46, 50, Sw, 2.6, 0.4);
// couloir bas (x 6-38, z 38-42), salle à manger (x 6-18, z 28-36), bibliothèque (x 26-36, z 28-36), armurerie (x 20-24, z 28-34)
deco('tab_foret', 20, 42, Sw, 1.7, 0.8); deco('tab_montagne', 22, 38, Nw, 1.7, 0.7); deco('horloge', 6, 40, Ww, 2.3, 0.5);
deco('tab_abstrait', 12, 28, Nw, 1.8, 1.0); deco('tab_portrait_femme', 18, 31, Ew, 1.8, 0.9); deco('barometre', 6, 32, Ww, 1.7, 0.6);
deco('et_livres', 32, 28, Nw, 1.6, 0.6); deco('tab_pont', 36, 31, Ew, 1.9, 0.6); deco('diplome', 35, 36, Sw, 1.7, 0.4);
deco('int_armoire', 20, 31, Ww, 1.0, 1.3);
// passage (x 40-44, z 20-34), couloir haut (x 6-56, z 20-24), chambre (x 6-16, z 8-18), salle de bain (x 18-22, z 10-16), cabinet (x 26-34, z 12-18), cave (x 36-42, z 8-16)
deco('tab_abstrait2', 44, 28, Ew, 1.7, 0.8);
deco('tap_tapis', 18, 24, Sw, 1.6, 1.2); deco('tab_liege', 36, 20, Nw, 1.7, 0.7); deco('int_exit', 50, 20, Nw, 2.6, 0.35);
deco('tap_kilim', 11, 8, Nw, 1.8, 0.7); deco('tab_photo_ville', 6, 13, Ww, 1.7, 0.8);
deco('et_bain', 20, 10, Nw, 1.9, 0.3);
deco('tab_planning', 29, 12, Nw, 1.7, 0.8); deco('int_ecran', 26, 15, Ww, 1.8, 0.6);
deco('et_archives', 39, 8, Nw, 1.5, 0.6);
// Noyau — vestibule (x 58-66, z 18-26), salle du trône (x 68-122, z 6-46), estrade (x 90-100, z 6-12, sol 0,8), balcons (sol 3,2), capsule, nid
deco('bu_ecran', 62, 18, Nw, 2.2, 0.7); deco('eq_alarme', 62, 26, Sw, 2.6, 0.5);
deco('int_ecran', 80, 6, Nw, 5.0, 2.0); deco('int_ecran', 108, 6, Nw, 5.0, 2.0); deco('bu_tableauelec', 68, 14, Ww, 2.0, 1.2); deco('int_aeration', 122, 38, Ew, 3.0, 1.2);
deco('eq_alarme', 80, 46, Sw, 3.0, 0.6); deco('int_exit', 95, 46, Sw, 3.8, 0.5);
deco('bu_cables', 92, 6, Nw, 1.5, 0.3);
deco('int_hublot', 68, 41, Ww, 1.6, 0.8); deco('int_hublot', 122, 9, Ew, 1.6, 0.8);
deco('int_hublot', 91, 50, Sw, 1.6, 0.7);
deco('int_aeration', 66, 40, Ew, 2.0, 0.5);

// --- Robots ---
const quad = (name, i, j, rot, enemy, extra = {}) => [name, 'assets/scifi/quadshell.json', enemy.type === 'crawler' ? 0.7 : 1.5, X(i), X(j), rot, 0.7,
  { anim: enemy.type === 'crawler' ? 'Look' : 'Idle', ...(enemy.type === 'crawler' ? { tint: 0xff7060, glow: 0xff3020 } : {}), ...extra, enemy }];
const soldier = (name, i, j, rot, more = {}) => quad(name, i, j, rot, { health: 60, type: 'soldier', ...more });
const crawler = (name, i, j, rot, more = {}) => quad('rampant-' + name, i, j, rot, { health: 20, type: 'crawler', ...more });   // « rampant » : éclats rouges
const kamikaze = (name, i, j, rot, more = {}) => [name, 'assets/scifi/quadshell.json', 0.6, X(i), X(j), rot, 0.7, { anim: 'Look', tint: 0xffc840, glow: 0xff8a00, enemy: { health: 15, type: 'kamikaze', ...more } }];
const shield = (name, i, j, rot, more = {}) => quad(name, i, j, rot, { health: 80, type: 'shield', ...more }, { tint: 0xa8bcd8 });
const drone = (name, i, j, fly, more = {}) => [name, 'assets/scifi/drone.json', 0.9, X(i), X(j), 0, 0.8, { anim: 'Idle', fly, enemy: { health: 30, type: 'drone', ...more } }];
const R = (id, name, i, j, rot, more = {}) => robot(id, name, X(i), X(j), rot, more);   // robots animés Quaternius (T56)
const E = -Math.PI / 2, Wd = Math.PI / 2, S = Math.PI, N = 0;   // orientations (vers l'est, l'ouest, le sud, le nord)
const sentinel = (name, i, j, fly) => drone('sentinelle-' + name, i, j, fly, { group: 'sentinelles', health: 40 });   // objectif facultatif

const robots = [
  // arrivée : escouade du quai (condition du poste de contrôle)
  R('mechStan', 'quai-chef', 14, 35, S, { squad: 'quai', leader: true, group: 'quai', health: 130 }),
  R('cyberGunner', 'quai-tireur', 10, 32, S, { squad: 'quai', group: 'quai' }),
  soldier('quai-soldat', 21, 38, Wd, { squad: 'quai', group: 'quai' }),
  crawler('quai', 22, 42, Wd),
  kamikaze('attente', 8, 28, Wd, { skill: 'normal' }),
  shield('couloir-bouclier', 27, 30, S),
  sentinel('quai', 4, 35, 3.5),

  // laboratoires
  soldier('labo-soldat', 48, 35, Wd),
  R('cyberMedic', 'labo-reparateur', 56, 36, Wd),
  R('mechLeela', 'cuves-chef', 44, 30, S, { squad: 'cuves', leader: true }),
  R('cyberGunner', 'cuves-tireur', 40, 29, E, { squad: 'cuves' }),
  R('cyberWalker', 'clone1', 39, 32, E, { group: 'clones', hidden: true }),
  R('cyberWalker', 'clone2', 46, 28, S, { group: 'clones', hidden: true }),
  crawler('clone3', 42, 31, S, { group: 'clones', hidden: true }),
  crawler('clone4', 45, 32, Wd, { group: 'clones', hidden: true }),
  R('cyberWalker', 'repos', 52, 32, Wd, { skill: 'normal' }),
  R('cyberCrusher', 'serre-ecraseur', 41, 42, N),
  sentinel('serre', 43, 40, 4.0),
  kamikaze('serre1', 38, 44, E, { group: 'serre', hidden: true }),
  kamikaze('serre2', 44, 39, Wd, { group: 'serre', hidden: true }),
  R('cyberWalker', 'serre3', 39, 39, S, { group: 'serre', hidden: true }),
  kamikaze('coffre1', 49, 41, N, { group: 'coffre', hidden: true }),
  crawler('coffre2', 52, 40, Wd, { group: 'coffre', hidden: true }),
  crawler('vestiaire', 57, 39, N, { skill: 'brutal' }),

  // quartiers : les gardes
  R('mechMike', 'garde-chef', 23, 20, S, { squad: 'gardes', leader: true, health: 130 }),
  shield('garde-bouclier', 20, 18, E, { squad: 'gardes' }),
  R('cyberGunner', 'garde-tireur', 26, 18, Wd, { squad: 'gardes' }),
  soldier('couloir-soldat', 10, 19, E),
  R('cyberHeavy', 'salle-lourd', 5, 16, E, { skill: 'normal' }),
  R('cyberMedic', 'biblio-reparateur', 16, 16, Wd),
  crawler('biblio', 14, 15, S),
  R('cyberGunner', 'haut-tireur', 12, 10, E),
  sentinel('quartiers', 24, 11, 2.4),
  kamikaze('chambre', 4, 6, E, { skill: 'brutal' }),
  R('cyberWalker', 'cabinet1', 8, 10, E, { group: 'cabinet', hidden: true }),
  kamikaze('cabinet2', 18, 11, Wd, { group: 'cabinet', hidden: true }),
  soldier('cabinet3', 21, 14, N, { group: 'cabinet', hidden: true }),

  // noyau
  sentinel('noyau', 31, 11, 2.8),
  R('mechGeorge', 'commandant', 47, 9, S, { type: 'commandant', health: 2400, h: 5.0, group: 'commandant', hidden: true, guard: ['gen-1', 'gen-2', 'gen-3'] }),
  R('mechStan', 'escorte1', 41, 12, S, { squad: 'escorte', leader: true, group: 'escorte', hidden: true }),
  R('mechLeela', 'escorte2', 53, 12, S, { squad: 'escorte', group: 'escorte', hidden: true }),
  R('cyberGunner', 'renfort1a', 36, 5, E, { group: 'renfort1', hidden: true }),
  soldier('renfort1b', 58, 20, Wd, { group: 'renfort1', hidden: true }),
  kamikaze('renfort1c', 47, 20, N, { group: 'renfort1', hidden: true }),
  kamikaze('renfort1d', 35, 14, E, { group: 'renfort1', hidden: true }),
  R('cyberDrone', 'renfort2a', 44, 15, S, { group: 'renfort2', hidden: true }),
  shield('renfort2b', 52, 20, N, { group: 'renfort2', hidden: true }),
  crawler('renfort2c', 40, 21, N, { group: 'renfort2', hidden: true }),
  crawler('renfort2d', 59, 12, Wd, { group: 'renfort2', hidden: true }),
];

// --- Décor : [nom, modèle, hauteur, x, z, rotation, réduction de la boîte, options] ---
const F = 'assets/furniture/', U = 'assets/urban/', A = 'assets/arcade/', SP = 'assets/space/', PR = 'assets/props/', NA = 'assets/nature/';
let n = 0;
const P = (path, h, x, z, rot = 0, shrink = 0.9, opt) => ['deco' + (n++), path, h, x, z, rot, shrink, ...(opt ? [opt] : [])];
const screen = color => ({ use: { screen: true, glow: color } });
const soda = { use: { heal: 10, max: 3, say: 'Vending machine on a spaceship. Some things are universal.', empty: 'Plus rien dans la machine.' } };
const sink = { use: { heal: 5, max: 2, say: 'Cold water. Best thing on this ship.', empty: 'Plus d\'eau.' } };
const fridge = { use: { heal: 10, max: 2, say: 'Lab fridge. I\'m not reading the labels.', empty: 'Le frigo est vide.' } };
const coffee = { use: { heal: 5, max: 2, say: 'They brew coffee for the prisoners. How thoughtful.', empty: 'Plus de café.' } };
const desk = (x, z, color, rot = 0) => [
  P(F + 'desk.json', 0.78, x, z, rot), P(F + 'computerScreen.json', 0.45, x - Math.sin(rot) * 0.2, z - Math.cos(rot) * 0.2, rot, 0.9, { fly: 0.78, ...screen(color) }),
  P(F + 'chairDesk.json', 1.0, x + Math.sin(rot) * 0.9, z + Math.cos(rot) * 0.9, rot + Math.PI, 0.8)];
const decor = [
  // quai : une rame à quai sur la voie ; hall : bancs, plantes, caisses (abris de l'escouade), distributeur
  P(SP + 'monorail_trainFront.json', 2.2, 13, 91, -Math.PI / 2, 0.9), P(SP + 'monorail_trainPassenger.json', 2.2, 16, 91, -Math.PI / 2, 0.9),
  P(SP + 'monorail_trainEnd.json', 2.2, 18.8, 91, -Math.PI / 2, 0.9),
  P(U + 'detail-bench.json', 0.8, X(6), 82.6, Math.PI), P(U + 'detail-bench.json', 0.8, X(22), 82.6, Math.PI), P(F + 'trashcan.json', 0.6, 9, 82.6),
  P(PR + 'crate.json', 1.2, X(12), X(33), 0.2, 0.95), P(PR + 'crate.json', 1.2, X(16), X(37), -0.3, 0.95), P(PR + 'crate.json', 1.0, X(5), X(38), 0.4),
  P(F + 'pottedPlant.json', 1.4, 6.6, 62.6), P(F + 'pottedPlant.json', 1.4, 49.4, 79.4), P(A + 'vending-machine.json', 1.9, 49.4, X(32), -Math.PI / 2, 0.9, soda),
  // salle d'attente : banquettes, table basse, télé, plante
  P(F + 'loungeSofa.json', 0.85, X(4), 59.4, Math.PI), P(F + 'loungeSofa.json', 0.85, X(8), 59.4, Math.PI), P(F + 'tableCoffee.json', 0.5, X(6), X(28)),
  P(F + 'televisionModern.json', 0.8, X(6), 54.6, 0, 0.9, screen(0x60c0ff)), P(F + 'pottedPlant.json', 1.4, 19.4, 54.6),
  // placard (secret)
  P(F + 'cardboardBoxClosed.json', 0.6, X(11), X(27)),
  // toilettes : WC, lavabos sous le miroir
  P(F + 'toilet.json', 0.8, 31.4, X(29), Math.PI, 0.9, { use: { heal: 5, max: 2, say: 'Even the commander\'s ship has a toilet. Priorities.', empty: 'Ça suffit comme ça.' } }),
  P(F + 'bathroomSink.json', 0.9, 28.2, 56.4, 0, 0.9, sink), P(F + 'bathroomSink.json', 0.9, 29.8, 56.4, 0),
  // poste de contrôle : pupitres, machine à café
  ...desk(X(19) + 0.2, 57.2, 0x40ff80), ...desk(X(23) - 0.2, 57.2, 0xffa040),
  P(F + 'kitchenCabinet.json', 0.9, 47.4, X(29), -Math.PI / 2, 0.9), P(F + 'kitchenCoffeeMachine.json', 0.4, 47.4, X(29), -Math.PI / 2, 0.9, { fly: 0.9, ...coffee }),
  // planque (secret)
  P(PR + 'crate.json', 1.0, X(1), X(41)), P(F + 'lampRoundFloor.json', 1.4, X(2) + 0.3, X(43) + 0.3),

  // antichambre des labos : caisses ; salle des cuves : cuves de clonage et pupitres
  P(PR + 'crate.json', 1.0, X(33), X(38), 0.2), P(F + 'cardboardBoxClosed.json', 0.6, X(35), X(33)),
  ...[[39, 28], [42, 28], [45, 28], [39, 31], [42, 31], [45, 31]].map(([i, j]) => P(SP + 'machine_barrelLarge.json', 2.3, X(i) + 1, X(j) + 1, 0, 0.85)),
  ...desk(X(47), X(32) + 0.4, 0x40ff80, Math.PI),
  P(F + 'table.json', 0.8, X(40), X(33) - 0.2),                                    // paillasse
  // salle de repos : frigo, plan de travail, micro-ondes, machine à café, table
  P(F + 'kitchenFridgeLarge.json', 2.0, X(50), 62.6, 0, 0.9, fridge), P(F + 'kitchenCabinet.json', 0.9, X(51), 62.6, 0, 0.9),
  P(F + 'kitchenMicrowave.json', 0.35, X(51), 62.6, 0, 0.9, { fly: 0.9 }), P(F + 'kitchenCabinet.json', 0.9, X(52), 62.6, 0, 0.9),
  P(F + 'kitchenCoffeeMachine.json', 0.4, X(52), 62.6, 0, 0.9, { fly: 0.9, ...coffee }),
  P(F + 'table.json', 0.8, X(52), X(33)), P(F + 'chair.json', 0.9, X(51), X(33), Math.PI / 2), P(F + 'chair.json', 0.9, X(53), X(33), -Math.PI / 2),
  // réserve (secret)
  P(PR + 'crate.json', 1.0, X(58), X(30)), P(F + 'lampRoundFloor.json', 1.4, X(56) + 0.3, X(33) + 0.3),
  // serre : arbres et buissons terriens en observation
  P(NA + 'tree_oak.json', 5.0, X(39), X(41), 0.3, 0.5), P(NA + 'tree_default.json', 4.6, X(43), X(43), 1.1, 0.5), P(NA + 'tree_detailed.json', 4.2, X(44), X(41), 2.0, 0.5),
  P(NA + 'plant_bushLarge.json', 1.2, X(44), X(45), 0), P(NA + 'plant_bushDetailed.json', 1.0, X(37), X(45), 0.6), P(NA + 'plant_bushDetailed.json', 1.0, X(45), X(38), 1.6),
  P(F + 'pottedPlant.json', 1.4, X(41) - 1.2, 76.6), P(F + 'table.json', 0.8, X(42), X(45)),
  // coffre : caisses de spécimens
  P(PR + 'crate.json', 1.0, X(53), X(38), 0.3), P(F + 'cardboardBoxOpen.json', 0.6, X(48), X(44)), P(SP + 'machine_wireless.json', 1.4, X(48), X(38), 0, 0.85),
  // vestiaire : douche, lavabo, banc
  P(F + 'shower.json', 2.2, X(58), X(38), -Math.PI / 2, 0.9), P(F + 'bathroomSink.json', 0.9, X(56), 76.4, 0, 0.9, sink),
  P(F + 'bench.json', 0.5, X(57), 79.4, Math.PI, 0.9),

  // salle des gardes : caisses (abris), bancs
  P(PR + 'crate.json', 1.2, X(23), X(18), 0.2, 0.95), P(PR + 'crate.json', 1.2, X(20), X(23), -0.2, 0.95), P(PR + 'crate.json', 1.2, X(26), X(23), 0.4, 0.95),
  P(F + 'bench.json', 0.5, X(23), X(24) + 0.5, Math.PI, 0.9),
  // salle à manger : grande table dressée, buffet, lampadaire
  P(F + 'tableCloth.json', 0.8, X(5) + 1, X(16), 0), P(F + 'chairCushion.json', 1.0, X(5), X(15), 0, 0.8), P(F + 'chairCushion.json', 1.0, X(7), X(15), 0, 0.8),
  P(F + 'chairCushion.json', 1.0, X(5), X(17) - 0.3, Math.PI, 0.8), P(F + 'chairCushion.json', 1.0, X(7), X(17) - 0.3, Math.PI, 0.8),
  P(F + 'kitchenCabinet.json', 0.9, 17.4, X(15), -Math.PI / 2, 0.9), P(F + 'lampRoundFloor.json', 1.4, 17.4, X(17)),
  // bibliothèque : rayonnages de livres pillés, fauteuils, boîte à musique
  P(F + 'bookcaseOpen.json', 2.0, X(14), 28.6, 0, 0.9), P(F + 'bookcaseOpen.json', 2.0, X(16) + 0.4, 28.6, 0, 0.9), P(F + 'bookcaseClosedWide.json', 2.0, 35.4, X(16) - 0.4, -Math.PI / 2),
  P(F + 'loungeChair.json', 0.9, X(14), X(16), Math.PI / 2), P(F + 'loungeChair.json', 0.9, X(16), X(17), Math.PI), P(F + 'sideTable.json', 0.6, X(15), X(17)),
  P(F + 'speaker.json', 1.0, 35.4, X(17) + 0.3, -Math.PI / 2, 0.9, { use: { sound: 'musicbox', say: 'The commander reads human books and winds music boxes. Sweet. Still gonna blow him up.' } }),
  // armurerie (secret)
  P(PR + 'crate.json', 1.0, X(10), X(14)), P(F + 'bookcaseClosed.json', 1.6, X(11), 33.5, Math.PI, 0.9),
  // chambre : lit double, chevets, portemanteau, télé
  P(F + 'bedDouble.json', 0.7, X(4), X(6), Math.PI / 2, 0.9), P(F + 'cabinetBedDrawerTable.json', 0.6, X(3), X(4), Math.PI / 2), P(F + 'cabinetBedDrawerTable.json', 0.6, X(3), X(8), Math.PI / 2),
P(F + 'sideTable.json', 0.6, X(6), X(4)),   P(F + 'coatRackStanding.json', 1.8, 15.4, 8.6), P(F + 'televisionVintage.json', 0.6, 15.4, X(6) + 1.5, -Math.PI / 2, 0.9, screen(0x80c0ff)),
  // salle de bain : baignoire, lavabo, WC
  P(F + 'bathtub.json', 0.6, X(9) + 0.5, 15.4, 0, 0.9), P(F + 'bathroomSink.json', 0.9, 18.6, X(5), Math.PI / 2, 0.9, sink),
  // cabinet de travail : bureau, bibliothèque
  ...desk(X(14) + 0.5, X(6) + 0.3, 0xff6040), P(F + 'bookcaseClosed.json', 1.6, X(16), 12.6, 0, 0.9),
  // cave (secret)
  P(PR + 'crate.json', 1.0, X(20), X(4)), P(SP + 'barrels.json', 1.0, X(18), X(4), 0, 0.85),

  // salle du trône : le trône sur l'estrade, générateurs, caisses (abris)
  P(F + 'chairModernCushion.json', 3.0, X(47), X(4), 0, 0.8),
  P(SP + 'machine_generatorLarge.json', 2.2, X(35), X(13), 0, 0.85), P(SP + 'machine_generatorLarge.json', 2.2, X(59), X(12), 0, 0.85),
  P(PR + 'crate.json', 1.2, X(44), X(12), 0.3, 0.95), P(PR + 'crate.json', 1.2, X(51), X(18), -0.4, 0.95), P(PR + 'crate.json', 1.2, X(36), X(8), 0.1, 0.95),
  P(PR + 'crate.json', 1.2, X(58), X(15), 0.2, 0.95),
  // nid (secret)
  P(PR + 'crate.json', 1.0, X(32), X(18)), P(F + 'lampRoundFloor.json', 1.4, X(30) + 0.3, X(22) + 0.3),
];

// --- Lumières (y : hauteur absolue, sous le plafond) ---
const lights = [
  // arrivée
  ...[6, 14, 22].map(i => ({ x: X(i), y: 5.6, z: X(42), color: 0xe8f0e0, intensity: 24, distance: 16 })),                 // quai
  { x: X(8), y: 6.6, z: X(35), color: 0xe8f0e8, intensity: 30, distance: 18 }, { x: X(19), y: 6.6, z: X(35), color: 0xe8f0e8, intensity: 30, distance: 18 },
  { x: X(6), y: 2.9, z: X(28), color: 0xfff0d8, intensity: 14, distance: 10 },        // attente
  { x: X(14), y: 2.7, z: X(28), color: 0xf0f8ff, intensity: 10, distance: 7 },        // toilettes
  { x: X(21), y: 2.9, z: X(28), color: 0xd8e8ff, intensity: 12, distance: 9 },        // poste
  { x: X(27), y: 3.3, z: X(30), color: 0xd8e4ff, intensity: 12, distance: 10 }, { x: X(29), y: 3.3, z: X(35), color: 0xd8e4ff, intensity: 10, distance: 8 },
  { x: X(1), y: 2.2, z: X(42), color: 0xffa040, intensity: 6, distance: 5 },          // planque
  { x: X(11), y: 2.2, z: X(28), color: 0xffa040, intensity: 5, distance: 4 },         // placard
  // labos
  { x: X(33), y: 3.7, z: X(35), color: 0xf0fff8, intensity: 16, distance: 11 },       // antichambre
  ...[40, 48, 56].map(i => ({ x: X(i), y: 3.3, z: X(35), color: 0xf0fff8, intensity: 14, distance: 11 })),                 // couloir
  { x: X(42), y: 7.4, z: X(30), color: 0x80ffc0, intensity: 40, distance: 20 },       // cuves
  { x: X(51), y: 2.7, z: X(32), color: 0xfff0d8, intensity: 12, distance: 8 },        // repos
  { x: X(57), y: 2.5, z: X(31), color: 0x90b0ff, intensity: 8, distance: 7 },         // réserve
  { x: X(41), y: 6.5, z: X(41), color: 0xfff4c0, intensity: 36, distance: 18 },       // serre
  { x: X(50), y: 3.6, z: X(41), color: 0x80ff60, intensity: 18, distance: 12 },       // coffre
  { x: X(57), y: 2.7, z: X(38), color: 0xf0f8ff, intensity: 8, distance: 6 },         // vestiaire
  // quartiers
  { x: X(23), y: 5.6, z: X(18), color: 0xffe0b0, intensity: 26, distance: 16 }, { x: X(23), y: 5.6, z: X(23), color: 0xffe0b0, intensity: 22, distance: 14 },
  ...[6, 13].map(i => ({ x: X(i), y: 3.3, z: X(19), color: 0xffe8c0, intensity: 12, distance: 9 })),                       // couloir bas
  ...[5, 14, 24].map(i => ({ x: X(i), y: 3.3, z: X(10), color: 0xffe8c0, intensity: 12, distance: 9 })),                   // couloir haut
  { x: X(20), y: 3.3, z: X(14), color: 0xffe8c0, intensity: 10, distance: 8 },        // passage
  { x: X(5), y: 3.1, z: X(15), color: 0xffc880, intensity: 16, distance: 10 },        // salle à manger
  { x: X(15), y: 3.3, z: X(15), color: 0xffd8a0, intensity: 16, distance: 10 },       // bibliothèque
  { x: X(10), y: 2.5, z: X(15), color: 0xff6040, intensity: 6, distance: 5 },         // armurerie
  { x: X(5), y: 2.9, z: X(6), color: 0xffc080, intensity: 14, distance: 9 },          // chambre
  { x: X(9), y: 2.7, z: X(6), color: 0xf0f8ff, intensity: 8, distance: 6 },          // salle de bain
  { x: X(14), y: 2.9, z: X(7), color: 0xe8f0ff, intensity: 12, distance: 8 },         // cabinet
  { x: X(19), y: 2.5, z: X(5), color: 0xffa040, intensity: 6, distance: 6 },          // cave
  // noyau
  { x: X(31), y: 4.6, z: X(10), color: 0xff8070, intensity: 14, distance: 10 },       // vestibule
  { x: X(47), y: 13.2, z: X(6), color: 0xffb0a0, intensity: 70, distance: 30 },       // trône
  { x: X(40), y: 13.2, z: X(16), color: 0xd0d8ff, intensity: 60, distance: 28 }, { x: X(55), y: 13.2, z: X(16), color: 0xd0d8ff, intensity: 60, distance: 28 },
  { x: X(47), y: 2.7, z: X(24), color: 0x80ff80, intensity: 10, distance: 8 },        // capsule
  { x: X(31), y: 2.7, z: X(20), color: 0x90b0ff, intensity: 8, distance: 7 },         // nid
];

export default {
  id: 'boss',
  final: true,                                        // T20 : fin de la campagne (écran de victoire et épilogue)
  startVoice: 'bossStart',                            // T67 : « Let's meet the manager. »
  habillage: 'vaisseau', butin: ['quartiers'], lamp: 'hexa', doorLook: { tex: 'coque_porte_noir.jpg' }, plinthTex: 'coque_sol.jpg',   // T78
  name: 'Le commandant',
  music: 'boss',                                      // T59
  par: 16 * 60,
  bonus: { kind: 'group', group: 'sentinelles', text: 'Abattre les quatre drones-sentinelles' },
  cell: 2,
  wallTop: 14,
  zones: {
    arrivee: { wallTex: 'coque_quai.jpg', fog: [0x10130f, 10, 46], hemi: [0xc8d8cc, 0x181c1a, 0.75], moon: 0, ambience: 'hangar', reverb: 'hall' },
    labos: { wallTex: 'coque_labo.jpg', fog: [0x121616, 10, 44], hemi: [0xe0f0ec, 0x1c2020, 0.9], moon: 0, ambience: 'controle', reverb: null },
    quartiers: { wallTex: 'coque_ivoire.jpg', fog: [0x14120e, 8, 40], hemi: [0xf0e0c0, 0x1e1a14, 0.8], moon: 0, ambience: 'bureaux', reverb: null, eerie: true },
    noyau: { wallTex: 'coque_noir.jpg', fog: [0x0c0a0c, 14, 60], hemi: [0xe8dce4, 0x201a1c, 0.95], moon: 0, ambience: 'arene', reverb: 'hall' },
  },
  legend,
  start: [12, 43, 0],
  rows,
  decals,
  keys: [
    { color: 'yellow', x: X(52), z: X(43) },              // au fond du coffre des spécimens
    { color: 'red', x: X(16), z: X(6) },                  // cabinet de travail
  ],
  pickups: [
    // arrivée
    { type: 'shells', x: X(6), z: X(43) }, { type: 'health', x: X(23), z: X(44) }, { type: 'bullets', x: X(4), z: X(32) },
    { type: 'armor', x: X(23), z: X(31) }, { type: 'grenades', x: X(12), z: X(39) }, { type: 'health', x: X(17), z: X(31) },
    { type: 'boots', x: X(4), z: X(27) }, { type: 'health', x: X(9), z: X(29) },                      // salle d'attente
    { type: 'rocket', x: X(22), z: X(29) }, { type: 'rockets', x: X(19), z: X(29) },                  // poste
    { type: 'medkit', x: X(15), z: X(28) },                                                          // toilettes
    { type: 'shells', x: X(26), z: X(33) }, { type: 'bullets', x: X(29), z: X(36) },
    { type: 'armor', x: X(1), z: X(42) }, { type: 'grenades', x: X(2), z: X(41) }, { type: 'medkit', x: X(2), z: X(42) },   // planque
    { type: 'rockets', x: X(11), z: X(28) }, { type: 'stim', x: X(11), z: X(29) },                   // placard
    // labos
    { type: 'health', x: X(32), z: X(37) }, { type: 'shells', x: X(34), z: X(34) }, { type: 'bullets', x: X(44), z: X(36) },
    { type: 'armor', x: X(38), z: X(33) }, { type: 'rockets', x: X(47), z: X(27) }, { type: 'nightvision', x: X(38), z: X(27) },   // cuves
    { type: 'map', x: X(50), z: X(33) }, { type: 'health', x: X(53), z: X(31) },                    // repos
    { type: 'drill', x: X(57), z: X(32) }, { type: 'holo', x: X(58), z: X(33) }, { type: 'medkit', x: X(56), z: X(31) },   // réserve
    { type: 'shells', x: X(37), z: X(39) }, { type: 'health', x: X(45), z: X(44) }, { type: 'bullets', x: X(40), z: X(45) },   // serre
    { type: 'armor', x: X(49), z: X(43) }, { type: 'rockets', x: X(53), z: X(41) },                   // coffre
    { type: 'medkit', x: X(58), z: X(39) }, { type: 'shells', x: X(59), z: X(36) },
    // quartiers
    { type: 'health', x: X(19), z: X(24) }, { type: 'shells', x: X(27), z: X(17) }, { type: 'bullets', x: X(3), z: X(20) },
    { type: 'armor', x: X(18), z: X(20) }, { type: 'medkit', x: X(8), z: X(14) }, { type: 'rockets', x: X(13), z: X(17) },
    { type: 'health', x: X(3), z: X(11) }, { type: 'shells', x: X(26), z: X(11) }, { type: 'bullets', x: X(21), z: X(15) },
    { type: 'armor', x: X(7), z: X(4) }, { type: 'health', x: X(10), z: X(5) },
    { type: 'rockets', x: X(13), z: X(8) },
    { type: 'cryo', x: X(10), z: X(16) }, { type: 'cryotank', x: X(11), z: X(15) }, { type: 'charges', x: X(11), z: X(16) },   // armurerie
    { type: 'armor', x: X(19), z: X(6) }, { type: 'mines', x: X(18), z: X(7) }, { type: 'medkit', x: X(20), z: X(6) },   // cave
    // noyau
    { type: 'medkit', x: X(29), z: X(9) }, { type: 'armor', x: X(29), z: X(12) }, { type: 'rockets', x: X(32), z: X(12) }, { type: 'shells', x: X(32), z: X(9) },
    { type: 'health', x: X(34), z: X(21) }, { type: 'rockets', x: X(35), z: X(20) }, { type: 'armor', x: X(60), z: X(4) }, { type: 'shells', x: X(58), z: X(5) },   // balcons
    { type: 'health', x: X(60), z: X(21) }, { type: 'bullets', x: X(34), z: X(4) }, { type: 'health', x: X(60), z: X(9) }, { type: 'grenades', x: X(38), z: X(14) },
    { type: 'rockets', x: X(30), z: X(21) }, { type: 'armor', x: X(31), z: X(22) }, { type: 'medkit', x: X(32), z: X(21) },   // nid
  ],
  switches: [
    { id: 'aiguillage', x: X(21), z: 56.25, target: 'porte-labos' },  // poste de contrôle, mur nord
    { id: 'retour', x: 64.25, z: 69, target: 'porte-labos' },         // antichambre des labos, mur ouest
    { id: 'purge-1', x: X(43), z: 54.25 },                            // salle des cuves, mur nord
    { id: 'purge-2', x: X(41), z: 91.75 },                            // serre, mur sud
    { id: 'cible-serre', x: 91.75, z: X(39), y: 6.0, shootable: true, hidden: true },   // tout en haut du mur est de la serre
    { x: 26.25, z: 35, hidden: true, target: 'armurerie' },           // bibliothèque, mur ouest
    { id: 'gen-1', x: X(47), z: 6.25, y: 6.0, shootable: true },      // salle du trône : au-dessus du trône
    { id: 'gen-2', x: 68.25, z: X(13), y: 5.0, shootable: true },     // mur ouest
    { id: 'gen-3', x: 121.75, z: X(12), y: 5.0, shootable: true },    // mur est
  ],
  mirrors: [
    { x: 29, z: 56.02, y: 1.55, w: 3, h: 1.2, rot: 0 },               // toilettes du quai
    { x: 115, z: 79.98, y: 1.55, w: 2.4, h: 1.1, rot: Math.PI },      // vestiaire des labos
    { x: 21.98, z: 13, y: 1.55, w: 1.6, h: 1.1, rot: -Math.PI / 2 },  // salle de bain du commandant
  ],
  fixtures: [
    { kind: 'turret', x: X(34), z: X(36), rot: -Math.PI / 2 },        // antichambre des labos, tournée vers le couloir
  ],
  ladders: [
    { x: X(36), z: 36, rot: Math.PI, top: 3.2 },                       // balcon sud-ouest
    { x: X(58), z: 14, rot: 0, top: 3.2 },                             // balcon nord-est
  ],
  teleports: [
    { id: 'nid', x: X(4), z: X(17), to: [X(31), X(19), Math.PI], oneWay: false, active: false },
  ],
  arenas: [{ id: 'trone', area: [34, 3, 60, 22], doors: ['porte-rouge', 'sas-capsule'], waves: ['commandant'], pause: 1, clearSay: 'La capsule de sauvetage se déverrouille.' }],
  barrels: [
    { x: X(10), z: X(38) }, { x: X(18), z: X(32) }, { x: X(18) + 0.8, z: X(32) + 0.4 },
    { x: X(39), z: X(33) }, { x: X(38), z: X(42) }, { x: X(36), z: X(36) - 0.6 },
    { x: X(20), z: X(24) }, { x: X(26), z: X(17) + 0.3 }, { x: X(12), z: X(11) },
    { x: X(37), z: X(6) }, { x: X(57), z: X(20) }, { x: X(42), z: X(20) }, { x: X(53), z: X(10) }, { x: X(36), z: X(17) },
  ],
  triggers: [
    // arrivée : l'escouade du quai détruite ouvre le poste ; l'aiguillage ouvre la porte des labos quelques secondes
    { when: { killed: 'quai' }, delay: 0.6, do: [{ open: 'porte-poste', unlock: true }, { say: 'Le poste de contrôle se déverrouille.' }] },
    { when: { switches: ['aiguillage'] }, do: [{ say: 'Aiguillage : la porte des laboratoires s\'ouvre. Pas pour longtemps.' }] },
    // labos : les cuves se vident ; deux purges ouvrent le coffre ; la carte jaune réveille la serre
    { when: { enter: [38, 27, 47, 33] }, delay: 0.6, do: [{ spawn: 'clones' }, { say: 'Les cuves se vident…' }, { shake: 0.15 }] },
    { when: { switches: ['purge-1'] }, do: [{ say: 'Purge des cuves : 1 sur 2.' }] },
    { when: { switches: ['purge-2'] }, do: [{ say: 'Purge de la serre : 1 sur 2.' }] },
    { id: 'purge', when: { switches: ['purge-1', 'purge-2'] }, delay: 0.5, do: [{ open: 'porte-coffre', unlock: true }, { spawn: 'coffre' }, { say: 'Purge terminée : le coffre des spécimens s\'ouvre.' }] },
    { when: { key: 'yellow' }, delay: 0.6, do: [{ spawn: 'serre' }, { say: 'Quelque chose bouge dans la serre.' }] },
    { when: { switches: ['cible-serre'] }, do: [{ teleport: 'nid', on: true }, { say: 'Quelque chose s\'est allumé quelque part…' }] },
    // quartiers : plus de retour ; la carte rouge coupe la lumière
    { when: { enter: [19, 17, 27, 22] }, do: [{ collapse: [[26, 26], [27, 26]], tex: 'rock.png' }, { say: 'Le passage s\'effondre derrière toi !' }, { shake: 0.3 }] },
    { when: { key: 'red' }, delay: 0.5, do: [{ spawn: 'cabinet' }, { power: false, zone: 'quartiers', time: 8 }, { say: 'Alerte dans les quartiers. Et plus de lumière.' }] },
    // noyau : l'escorte, les générateurs du bouclier, les renforts à chaque phase, la fin
    { when: { enter: [34, 3, 60, 22] }, delay: 1.5, do: [{ spawn: 'escorte' }, { say: 'Le commandant n\'est pas venu seul.' }] },
    { when: { switches: ['gen-1'] }, do: [{ say: 'Générateur détruit.' }] },
    { when: { switches: ['gen-2'] }, do: [{ say: 'Générateur détruit.' }] },
    { when: { switches: ['gen-3'] }, do: [{ say: 'Générateur détruit.' }] },
    { id: 'bouclier', when: { switches: ['gen-1', 'gen-2', 'gen-3'] }, delay: 0.3, do: [{ say: 'Le bouclier du commandant tombe !' }, { shake: 0.4 }] },
    { when: { phase: 2 }, do: [{ spawn: 'renfort1' }, { say: 'Le commandant appelle sa garde !' }] },
    { when: { phase: 3 }, do: [{ spawn: 'renfort2' }, { power: false, zone: 'noyau', time: 6 }, { say: 'Les lumières du noyau faiblissent…' }] },
    { id: 'chute', when: { killed: 'commandant' }, delay: 0.8, do: [{ shake: 0.6 }, { say: 'Le vaisseau se disloque ! Vite, la capsule de sauvetage !' }] },
    { when: { after: 'chute' }, delay: 5, do: [{ shake: 0.5 }, { sound: 'explosion' }] },
  ],
  lights,
  props: [...robots, ...decor],
};
