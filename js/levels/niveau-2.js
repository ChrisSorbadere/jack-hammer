// Niveau 2 — Métro et souterrains : station, tunnels, égouts, centrale électrique.
// ⚠️ Solution et secrets : docs/spoilers/niveau-2.md (ne pas décrire à Chris).
// Grille 76 × 56 cases de 2 m, dessinée par rectangles (fill) sur un fond de murs ; i = colonne, j = ligne (nord = haut).
// Tout est sous terre : chaque case a un plafond (le jetpack ne permet aucun survol).
const W = 76, H = 56;
const X = i => i * 2 + 1;                 // centre d'une case (en mètres)

// --- Légende (garde-fou : une lettre ne peut être définie qu'une fois) ---
const legend = {};
const add = (ch, spec) => { if (legend[ch]) throw new Error('lettre de légende en double : ' + ch); legend[ch] = spec; };

// Murs pleins (la hauteur « top » ne sert qu'aux tests de décalques : tout est couvert)
add('#', { solid: true, top: 12, wallTex: 'floor_tiles_08.jpg' });                // station : faïence
add('O', { solid: true, top: 12, wallTex: 'marble_01.jpg' });                         // piliers de la station
add('C', { solid: true, top: 12, wallTex: 'dirty_concrete.jpg' });                // tunnels : béton sale
add('E', { solid: true, top: 12, wallTex: 'mossy_brick.jpg' });                   // égouts : brique moussue
add('K', { solid: true, top: 12, wallTex: 'green_metal_rust.jpg' });              // centrale : tôle verte rouillée
add('H', { solid: true, top: 12, wallTex: 'metal_grate_rusty.jpg' });             // grilles (cage, collecteur)
add('L', { solid: true, top: 12, wallTex: 'tunnel_rush.jpg' });                   // rame : paroi nord (le tunnel défile)
add('J', { solid: true, top: 12, wallTex: 'tunnel_rush_b.jpg' });                 // rame : paroi sud
add('M', { solid: true, top: 12, wallTex: 'painted_metal_shutter.jpg' });         // caisse de la rame, vue du quai
add('%', { solid: true, top: 12, wallTex: 'crack:dirty_concrete.jpg', breakable: { floor: -4.4, ceil: -1.6 } });

// Station (sol 0 : salle des billets et commerces ; -3,2 : quais ; -4,4 : voies)
add('h', { zone: 'station', floor: 0, ceil: 4.6, floorTex: 'square_tiles.jpg' });                     // salle des billets
add('c', { furnish: 'bar', innerWall: 'wooden_panels.jpg', zone: 'station', floor: 0, ceil: 3.2, floorTex: 'checkered_pavement_tiles.jpg' });                            // café-bar « Le Terminus »
add('f', { zone: 'station', fake: true, floor: 0, top: 12, wallTex: 'floor_tiles_08.jpg', floorTex: 'planks.png' });
add('z', { furnish: 'storage', zone: 'station', floor: 0, ceil: 2.6, floorTex: 'planks.png', secret: true });              // planque derrière le bar
add('w', { furnish: 'bathroom', innerWall: 'marble_tiles.jpg', zone: 'station', floor: 0, ceil: 3.0, floorTex: 'large_floor_tiles_02.jpg' });              // toilettes
add('g', { furnish: 'office', innerWall: 'plastered_wall_02.jpg', zone: 'station', floor: 0, ceil: 3.0, floorTex: 'dirty_carpet.jpg' });                      // guichet
add('P', { zone: 'station', floor: 0, ceil: 2.8, door: { id: 'porte-guichet', locked: true } });
add('d', { zone: 'station', floor: 0, ceil: 2.8, door: {} });
add('r', { furnish: 'storage', innerWall: 'grey_plaster.jpg', zone: 'station', floor: 0, ceil: 3.0, floorTex: 'concrete.png' });                          // réserve du relais
add('v', { zone: 'station', floor: 0, ceil: 0.8, floorTex: 'metal.png', ceilTex: 'metal.png', wallTex: 'metal_wall.png' });   // conduit
add('k', { furnish: 'shop', innerWall: 'painted_plaster_wall.jpg', zone: 'station', floor: 0, ceil: 3.2, floorTex: 'large_floor_tiles_02.jpg' });              // relais presse-supérette
add('e', { zone: 'station', floor: 0, ceil: 3.0, floorTex: 'square_tiles.jpg' });                      // couloir de correspondance
add('G', { zone: 'station', floor: 0, ceil: 2.8, door: { id: 'grille-quais', locked: true } });
const STAIRS = ['1', '2', '3', '4', '5', '6', '7', '8'];                                               // escalier : -0,4 → -3,2
STAIRS.forEach((ch, k) => add(ch, { zone: 'station', floor: -0.4 - 0.4 * k, ceil: 2.8 - 0.4 * k, floorTex: 'square_tiles.jpg', stepTex: 'floor_tiles_08.jpg' }));
add('n', { zone: 'station', floor: -3.2, ceil: 2.6, floorTex: 'square_tiles.jpg', stepTex: 'concrete.png' });   // quais
add('t', { zone: 'station', floor: -4.4, ceil: 2.6, floorTex: 'gravel_floor_02.jpg' });                // voies
add('=', { zone: 'station', floor: -3.2, ceil: 2.6, floorTex: 'planks.png', stepTex: 'planks.png' });  // passage planchéié sur les voies
add('m', { zone: 'station', floor: -3.2, ceil: -0.4, floorTex: 'dirty_carpet.jpg' });                  // poste de manœuvre
add('D', { zone: 'station', floor: -3.2, ceil: -0.6, door: {} });
add('Z', { zone: 'station', floor: 0, ceil: 3.0, floorTex: 'planks.png', secret: true });              // consigne oubliée (téléporteur)
// La rame (moment fort) : un couloir dont les parois défilent ; on la quitte de l'autre côté, à la station fantôme
add('i', { zone: 'rame', floor: -3.2, ceil: -0.6, floorTex: 'metal.png', ceilTex: 'metal.png' });
add('A', { zone: 'rame', floor: -3.2, ceil: -0.8, door: { id: 'porte-rame', locked: true } });
add('>', { zone: 'rame', floor: -3.2, ceil: -0.8, door: { id: 'sortie-rame', locked: true } });

// Tunnels (voies à -4,4)
add('F', { zone: 'tunnels', floor: -3.2, ceil: 1.0, floorTex: 'tiles.png', stepTex: 'concrete.png' });          // quai de la station fantôme
add('T', { zone: 'tunnels', floor: -4.4, ceil: 1.0, floorTex: 'gravel_floor_02.jpg' });                         // voies de la station fantôme
const GHOST = ['(', ')', '['];                                                                                // marches : -3,6 → -4,4
GHOST.forEach((ch, k) => add(ch, { zone: 'tunnels', floor: -3.6 - 0.4 * k, ceil: 1.0, floorTex: 'concrete.png', stepTex: 'concrete.png' }));
add('u', { zone: 'tunnels', floor: -4.4, ceil: -0.4, floorTex: 'gravel_floor_02.jpg' });                        // tunnels
add('S', { zone: 'tunnels', floor: -4.4, ceil: -1.4, door: { id: 'porte-service', locked: true } });
add('a', { zone: 'tunnels', floor: -4.4, ceil: -1.4, floorTex: 'concrete_floor_worn_001.jpg' });                // poste d'aiguillage
add('b', { zone: 'tunnels', floor: -4.4, ceil: -1.6, door: {} });
add('Y', { zone: 'tunnels', floor: -4.4, ceil: -1.0, floorTex: 'tiles.png', secret: true });                    // station oubliée (mur fissuré)
add('p', { zone: 'tunnels', floor: -4.4, ceil: 2.0, floorTex: 'concrete_floor_worn_001.jpg' });                 // dépôt d'entretien
add('q', { zone: 'tunnels', floor: -1.2, ceil: 2.0, floorTex: 'metal.png', stepTex: 'metal_wall.png' });        // passerelle du dépôt
add('!', { zone: 'tunnels', floor: -4.4, ceil: -1.6, door: { id: 'cage', locked: true } });
add('o', { furnish: 'living', innerWall: 'worn_plaster_wall.jpg', zone: 'tunnels', floor: -4.4, ceil: -1.6, floorTex: 'laminate_floor_02.jpg' });                      // salle de repos des agents
add('j', { zone: 'tunnels', floor: -4.4, ceil: -1.6, door: { secret: true } });
add('&', { furnish: 'storage', zone: 'tunnels', floor: -4.4, ceil: -1.6, floorTex: 'planks.png', secret: true });                    // abri antiaérien
add('_', { zone: 'tunnels', floor: -4.4, ceil: -1.4, floorTex: 'concrete.png' });                               // galerie technique
add('B', { zone: 'tunnels', floor: -4.4, ceil: -1.6, door: { key: 'blue' } });

// Égouts (banquettes à -5,6 ; eau au ras des banquettes)
const SEWER = ['{', '}', '|'];                                                                                // marches : -4,8 → -5,6
SEWER.forEach((ch, k) => add(ch, { zone: 'egouts', floor: -4.8 - 0.4 * k, ceil: -1.8 - 0.4 * k, floorTex: 'concrete.png', stepTex: 'mossy_brick.jpg' }));
add('l', { furnish: 'storage', innerWall: 'worn_plaster_wall.jpg', zone: 'egouts', floor: -5.6, ceil: -1.6, floorTex: 'large_floor_tiles_02.jpg' });                    // vestiaire des égoutiers
add('~', { zone: 'egouts', floor: -5.6, ceil: -4.8, floorTex: 'metal.png', ceilTex: 'metal.png', wallTex: 'metal_wall.png' });   // conduit vers la cache
add('^', { zone: 'egouts', floor: -5.6, ceil: -3.4, floorTex: 'planks.png', secret: true });                     // cache des égoutiers
add('y', { zone: 'egouts', floor: -3.6, ceil: -0.6, floorTex: 'metal.png', stepTex: 'mossy_brick.jpg' });       // station de pompage
add('s', { zone: 'egouts', floor: -5.6, ceil: -2.0, floorTex: 'concrete_pavers.jpg' });                         // banquettes
add('U', { zone: 'egouts', floor: -7.4, water: 1.8, ceil: -2.0, floorTex: 'mossy_brick.jpg' });                 // collecteur
add('V', { zone: 'egouts', floor: -5.6, ceil: -2.6, door: { id: 'grille-collecteur', locked: true } });
add('W', { zone: 'egouts', floor: -8.6, water: 3.0, ceil: -2.0, floorTex: 'mossy_brick.jpg' });   // chambre de trop-plein
add('N', { zone: 'egouts', floor: -8.6, water: 3.0, ceil: -6.4, floorTex: 'mossy_brick.jpg' });                 // passage noyé
add('Q', { zone: 'egouts', floor: -8.6, water: 3.0, ceil: -3.0, floorTex: 'rock.png' });                         // grotte (partie noyée)
add('R', { zone: 'egouts', floor: -5.6, ceil: -3.4, floorTex: 'rock.png', secret: true });                      // grotte (rive)
add('x', { zone: 'egouts', floor: -5.6, ceil: -1.6, floorTex: 'toxic_sludge.jpg', hazard: 'toxic' });            // bassin de décantation
add('X', { zone: 'egouts', floor: -5.6, ceil: -2.6, door: { key: 'red' } });
add('+', { zone: 'egouts', floor: -5.6, ceil: -2.6, door: {} });

// Centrale électrique
add('-', { zone: 'centrale', floor: -5.6, ceil: -2.4, floorTex: 'metal.png' });   // couloirs
add('I', { zone: 'centrale', floor: -5.6, ceil: -2.6, door: {} });
add('*', { furnish: 'bar', innerWall: 'plastered_wall_02.jpg', zone: 'centrale', floor: -5.6, ceil: -2.4, floorTex: 'worn_tile_floor.jpg' });                                 // cantine
add('@', { zone: 'centrale', floor: -5.6, ceil: -2.4, floorTex: 'metal.png' });                                 // salle de refroidissement
add('/', { furnish: 'office', zone: 'centrale', floor: -5.6, ceil: -2.0, floorTex: 'dirty_carpet.jpg' });                          // salle de contrôle
add('`', { zone: 'centrale', floor: -6.0, ceil: 4.0, floorTex: 'concrete_floor_worn_001.jpg', stepTex: 'metal_wall.png' });   // salle des turbines
add(':', { zone: 'centrale', floor: -2.8, ceil: 4.0, floorTex: 'metal.png', stepTex: 'metal_wall.png' });        // mezzanine
add('?', { zone: 'centrale', floor: -5.6, ceil: -2.6, door: { id: 'entree-turbines', locked: true } });
add(']', { zone: 'centrale', floor: -6.0, ceil: -3.4, door: { id: 'sortie-turbines', locked: true } });
add('$', { zone: 'centrale', floor: -6.0, ceil: -3.0, floorTex: 'metal.png', exit: true });                     // monte-charge vers la surface
add(';', { zone: 'centrale', floor: -5.6, ceil: -2.6, door: { id: 'placard-transfo', locked: true } });
add(',', { zone: 'centrale', floor: -5.6, ceil: -2.4, floorTex: 'metal.png', secret: true });                   // local des transformateurs

// --- Plan ---
const grid = Array.from({ length: H }, () => Array(W).fill('C'));
const fill = (ch, i0, j0, i1 = i0, j1 = j0) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j][i] = ch; };

// blocs de murs par zone (la face d'un mur prend la texture de la case pleine qui la porte)
fill('K', 1, 1, 27, 33);        // centrale
fill('E', 28, 1, 56, 27);       // égouts
fill('#', 1, 34, 58, 54);       // station
fill('#', 28, 28, 51, 33);
fill('C', 52, 22, 56, 32);      // abords de la station fantôme
fill('#', 52, 33, 58, 33);

// --- Station ---
fill('h', 2, 45, 21, 53);                                                   // salle des billets
for (const i of [6, 11, 16]) for (const j of [47, 51]) fill('O', i, j);
fill('c', 2, 39, 8, 43); fill('d', 5, 44);                                  // café-bar
fill('f', 4, 38); fill('z', 3, 35, 6, 37);                                  // planque derrière un faux mur
fill('w', 10, 39, 14, 43); fill('d', 12, 44);                               // toilettes
fill('g', 16, 39, 21, 43); fill('P', 19, 44);                               // guichet (fermé de l'intérieur)
fill('r', 23, 40, 27, 45); fill('d', 25, 46);                               // réserve du relais
fill('v', 22, 41);                                                          // conduit réserve → guichet
fill('k', 23, 47, 29, 50); fill('d', 22, 48);                               // relais presse-supérette
fill('Z', 23, 36, 28, 38);                                                  // consigne oubliée
fill('e', 22, 52, 31, 53); fill('G', 32, 52, 32, 53); fill('e', 33, 52, 35, 53);   // couloir, grille, palier
STAIRS.forEach((ch, k) => fill(ch, 33, 51 - k, 35, 51 - k));               // escalier vers les quais
fill('n', 32, 34, 57, 35);                                                  // quai nord
fill('t', 33, 36, 57, 39);                                                  // voies
fill('=', 32, 36, 32, 39);                                                  // passage planchéié
fill('n', 32, 40, 57, 43);                                                  // quai sud
for (const i of [40, 48]) fill('O', i, 42);                                 // piliers du quai sud
fill('m', 32, 30, 34, 32); fill('D', 33, 33);                               // poste de manœuvre
// la rame
fill('L', 36, 29, 50, 29); fill('i', 36, 30, 50, 31); fill('J', 36, 32, 50, 32); fill('M', 35, 33, 51, 33);
fill('#', 35, 29, 35, 32); fill('C', 51, 28, 51, 29); fill('#', 51, 32);
fill('A', 43, 32, 43, 33); fill('>', 51, 30, 51, 31);

// --- Tunnels ---
fill('F', 52, 28, 60, 31);                                                  // quai de la station fantôme
GHOST.forEach((ch, k) => fill(ch, 61 + k, 28, 61 + k, 31));
fill('T', 52, 24, 64, 27);                                                  // voies de la station fantôme
fill('u', 65, 2, 66, 53);                                                   // tunnel principal (nord-sud)
fill('u', 59, 37, 64, 38); fill('S', 58, 37, 58, 38);                       // tunnel de service vers les quais
fill('a', 68, 3, 73, 8); fill('b', 67, 5);                                  // poste d'aiguillage
fill('%', 67, 18); fill('Y', 68, 15, 73, 21);                               // station oubliée derrière un mur fissuré
fill('p', 67, 34, 67, 36); fill('p', 68, 30, 74, 42);                       // dépôt d'entretien
fill('q', 73, 30, 74, 36);                                                  // passerelle
fill('H', 72, 34); fill('H', 72, 36); fill('H', 71, 34); fill('H', 71, 36); fill('!', 71, 35);   // cage de l'échelle
fill('b', 70, 43, 70, 44); fill('o', 68, 45, 74, 51);                       // salle de repos
fill('j', 64, 47); fill('&', 59, 45, 63, 50);                               // abri antiaérien (mur coulissant)
fill('_', 57, 11, 64, 12); fill('B', 56, 11, 56, 12);                       // galerie technique, porte bleue

// --- Égouts ---
SEWER.forEach((ch, k) => fill(ch, 55 - k, 11, 55 - k, 12));
fill('l', 46, 8, 52, 13);                                                   // vestiaire
fill('~', 45, 10); fill('^', 42, 9, 44, 11);                                // conduit et cache
fill('y', 44, 3, 51, 7);                                                    // station de pompage
fill('+', 49, 14);                                                          // porte du vestiaire vers les banquettes
fill('s', 30, 15, 52, 16); fill('U', 30, 17, 52, 18); fill('s', 30, 19, 52, 20);   // banquettes et collecteur
fill('V', 35, 15, 35, 16); fill('H', 35, 17, 35, 20);                       // grille du collecteur
fill('W', 37, 21, 41, 25);                                                  // chambre de trop-plein
fill('N', 35, 24, 36, 24); fill('Q', 33, 23, 34, 25); fill('R', 30, 23, 32, 25);   // passage noyé, grotte
fill('s', 31, 11, 32, 14);                                                  // passage vers le bassin
fill('x', 28, 3, 37, 10);                                                   // bassin de décantation
fill('X', 27, 4, 27, 5);                                                    // porte rouge

// --- Centrale ---
fill('-', 19, 4, 26, 5); fill('-', 17, 4, 18, 30);                          // couloirs
fill('*', 20, 8, 26, 14); fill('I', 19, 11);                                // cantine
fill('@', 20, 16, 26, 18); fill('I', 19, 17);                               // salle de refroidissement
fill('/', 20, 21, 26, 26); fill('I', 19, 23);                               // salle de contrôle
fill('`', 2, 2, 15, 20); fill(':', 2, 2, 15, 3);                            // salle des turbines et mezzanine
fill('?', 16, 12, 16, 13);
fill(']', 8, 21); fill('$', 6, 22, 10, 24);                                 // sortie
fill(';', 19, 29); fill(',', 20, 28, 26, 32);                               // local des transformateurs

const rows = grid.map(r => r.join(''));

// --- Décalques : affiches, enseignes, décoration intérieure (images de Chris, assets/decor) ---
// x, z sur la face du mur ; y : centre au-dessus du sol de la pièce ; murs : nord z = 2·j0 (rot 0), sud z = 2·(j1+1) (π),
// ouest x = 2·i0 (π/2), est x = 2·(i1+1) (-π/2). Rapport largeur / hauteur de chaque image (mesuré sur les fichiers).
const RATIO = { aff_burger3: 0.764, aff_chat: 0.445, mt_lignes: 0.641, mt_marche: 0.641, mt_rats: 0.641, mt_ticket: 0.641, mt_tension: 0.641, mt_musee: 0.641, mt_objets: 0.641, mt_eau: 0.641, mt_jazz: 0.641, mt_voie: 0.641, si_incendie: 0.641, si_secours: 0.641, si_machine: 0.641, si_gants: 0.641, mt_graf1: 3.012, mt_graf2: 1.152, mt_graf3: 3.012, mt_graf4: 1.152,
  aff_burger2: 0.599, aff_chat2: 0.766, aff_curfew2: 0.638, aff_curfew3: 0.766, aff_defense2: 0.766, aff_energie: 0.659,
  aff_invasion: 0.656, aff_resistance: 0.667, aff_securite: 0.656, aff_solidarite: 0.661, aff_spatial: 0.664, aff_steel2: 0.635, aff_steel3: 0.764,
  aff_ville: 0.661, aff_volt2: 0.635, aff_volt3: 0.762, aff_voyage: 0.664, aff_vr: 0.661, ens_metro2: 4.741, ens_cafe2: 4.83, ens_superette3: 3.71,
  graf_jack: 3.094, graf_jack2: 1.16, graf_robots: 3.141, graf_robots2: 1.23,
  barometre: 0.393, horloge: 1.006, horloge_bois: 1.006, int_aeration: 1.004, int_armoire: 0.609, int_cloison: 1.057, int_ecran: 1.523,
  int_exit: 1.689, int_extincteur: 0.461, int_guichet: 0.918, int_hublot: 1.0, int_radiateur: 1.104, int_verriere: 1.0,
  pos_anatomie: 0.785, pos_arcade: 0.734, pos_calendrier: 0.648, pos_carte: 1.244, pos_concert: 0.754, pos_evacuation: 1.332, pos_film: 0.74,
  pos_groupe: 0.76, pos_menu: 0.736, pos_securite: 0.723, pos_success: 0.92, pos_voyage: 0.752,
  tab_abstrait2: 1, tab_foret: 1.207, tab_liege: 1.332, tab_liege2: 1, tab_montagne: 1.266, tab_photo_ville: 1.209, tab_planning: 1.35,
  tab_pont: 1.969, tab_portrait_homme: 0.84, tab_tableau_blanc: 1.35, tap_kilim: 1.955,
  mag_bar_pille: 1.027, mag_bouteilles: 1.162, mag_chips: 0.734, mag_comptoir_cafe: 1.352, mag_conserves: 0.92, mag_flechettes: 1.402,
  mag_frigo_boissons: 0.857, mag_frigo_pille: 0.74, mag_happy_hour: 0.746, mag_journaux: 0.861, mag_mur_impacts: 1.047, mag_neon_cocktails: 1.779,
  mag_promos: 1.373, mag_rayon_pille: 1.023, mag_tireuses: 1.545, mag_tv_pille: 0.982, miroir_bar: 0.742 };
const LIT = new Set(['int_exit', 'mag_neon_cocktails', 'mag_frigo_boissons', 'mag_bouteilles', 'ens_metro2', 'ens_superette3', 'ens_cafe2']);
const decals = [];
// décor intérieur (testé : jamais derrière un meuble ni sur un interrupteur ou un miroir)
const deco = (tex, x, z, rot, y, h) => decals.push({ x, z, y, w: +(h * RATIO[tex]).toFixed(3), h, rot, tex: tex + '.webp', inner: true, ...(LIT.has(tex) ? { lit: true } : {}) });
// affiches, enseignes, graffitis (grands murs des salles publiques)
const flat = (tex, x, z, rot, y, h) => decals.push({ x, z, y, w: +(h * RATIO[tex]).toFixed(3), h, rot, tex: tex + '.webp', ...(LIT.has(tex) ? { lit: true } : {}) });
const [Nw, Sw, Ww, Ew] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

// Station — salle des billets (x 4-44, z 90-108, 4,6 m sous plafond)
flat('ens_metro2', 31.5, 90, Nw, 3.6, 0.95);
flat('mt_lignes', 7, 108, Sw, 1.6, 1.8); flat('mt_musee', 9, 108, Sw, 1.6, 1.8); flat('aff_curfew3', 21, 108, Sw, 1.6, 1.5);
flat('aff_invasion', 27, 108, Sw, 1.6, 1.8); flat('aff_resistance', 28.6, 108, Sw, 1.6, 1.8); flat('aff_volt3', 37, 108, Sw, 1.6, 1.5);
flat('mt_graf1', 14.5, 108, Sw, 1.3, 1.1);
flat('mt_marche', 4, 94, Ww, 1.6, 1.8); flat('mt_ticket', 4, 104, Ww, 1.6, 1.8);
deco('horloge', 22, 90, Nw, 3.3, 0.9); deco('int_guichet', 34.5, 90, Nw, 1.5, 1.6); deco('pos_carte', 44, 101, Ew, 1.7, 1.2);
deco('int_extincteur', 44, 93, Ew, 0.8, 0.6); deco('int_exit', 7, 90, Nw, 2.9, 0.35);
// café-bar (x 4-18, z 78-88) : bar le long du mur est
deco('mag_neon_cocktails', 11, 78, Nw, 2.4, 0.7); deco('miroir_bar', 15.5, 78, Nw, 1.7, 1.3); deco('mag_happy_hour', 4, 82, Ww, 1.6, 1.0);
deco('mag_flechettes', 4, 86, Ww, 1.6, 0.8); deco('mag_tireuses', 18, 81.5, Ew, 2.3, 0.6); deco('mag_bouteilles', 18, 85.3, Ew, 2.3, 0.75);
flat('ens_cafe2', 11, 90, Nw, 3.3, 0.45);
// planque derrière le bar (x 6-14, z 70-76)
deco('pos_concert', 10, 70, Nw, 1.5, 0.9); deco('tab_liege2', 6, 73, Ww, 1.5, 0.7);
// toilettes (x 20-30, z 78-88) : miroir au nord, cabines à l'ouest
deco('int_aeration', 30, 82, Ew, 2.4, 0.45); deco('pos_film', 27.5, 88, Sw, 1.6, 0.9);
// guichet (x 32-44, z 78-88)
deco('tab_planning', 38, 78, Nw, 1.7, 0.8); deco('pos_securite', 44, 79.5, Ew, 1.6, 0.9); deco('horloge', 41.5, 78, Nw, 2.5, 0.4);
deco('pos_calendrier', 34, 88, Sw, 1.6, 0.7);
// réserve (x 46-56, z 80-92) et relais presse-supérette (x 46-60, z 94-102)
deco('mag_rayon_pille', 51, 80, Nw, 1.0, 1.9); deco('pos_evacuation', 56, 86, Ew, 1.6, 0.6);
deco('mag_journaux', 48.2, 102, Sw, 1.0, 1.9); deco('mag_chips', 51.2, 102, Sw, 1.0, 1.9); deco('mag_conserves', 54.3, 102, Sw, 1.0, 1.9);
deco('mag_frigo_boissons', 60, 98.5, Ew, 0.95, 1.85); deco('mag_promos', 56, 94, Nw, 2.5, 0.65);
flat('ens_superette3', 44, 97, Ew, 3.6, 0.85);
// consigne oubliée (x 46-58, z 72-78)
deco('pos_voyage', 52, 72, Nw, 1.5, 1.0); deco('int_armoire', 58, 75, Ew, 1.1, 1.3);
// couloir de correspondance (x 44-64, z 104-108)
flat('aff_steel3', 48, 104, Nw, 1.5, 1.5); flat('mt_jazz', 54, 104, Nw, 1.5, 1.6); flat('mt_objets', 60, 104, Nw, 1.5, 1.6);
flat('mt_graf3', 54, 108, Sw, 1.3, 1.0);
// quais (x 64-116, z 68-88 ; quai nord z 68-72, voies z 72-80, quai sud z 80-88)
flat('aff_chat2', 76, 88, Sw, 1.6, 1.5); flat('aff_burger3', 80, 88, Sw, 1.6, 1.7); flat('mt_voie', 92, 88, Sw, 1.6, 1.5);
flat('mt_rats', 104, 88, Sw, 1.6, 1.7); flat('aff_chat', 108, 88, Sw, 1.6, 1.7); flat('mt_graf2', 112, 88, Sw, 1.3, 1.4);
flat('ens_metro2', 90, 88, Sw, 3.4, 0.85);
deco('int_exit', 74, 88, Sw, 3.2, 0.4); deco('horloge', 64, 84, Ww, 3.2, 0.9); deco('pos_carte', 116, 84, Ew, 1.7, 1.2);
flat('aff_curfew2', 110, 68, Nw, 1.6, 1.7); flat('graf_jack2', 113, 68, Nw, 1.3, 1.2);
// poste de manœuvre (x 64-70, z 60-66) ; la rame (x 72-102, z 60-64) : plan de ligne sur la cloison du bout
deco('tab_tableau_blanc', 70, 63, Ew, 1.6, 0.8); deco('pos_success', 64, 63, Ww, 1.6, 0.8);
deco('pos_carte', 72, 62, Ww, 1.3, 0.7);

// Tunnels — station fantôme (x 104-122, z 56-64), poste d'aiguillage (x 136-148, z 6-18), dépôt (x 136-150, z 60-86),
// salle de repos (x 136-150, z 90-104), abri (x 118-128, z 90-102), station oubliée (x 136-148, z 30-44)
flat('mt_tension', 110, 64, Sw, 1.6, 1.8); flat('si_machine', 116, 64, Sw, 1.6, 1.8); flat('graf_robots', 106, 64, Sw, 1.3, 1.0);
deco('int_exit', 120, 64, Sw, 2.8, 0.35);
deco('tab_planning', 142, 6, Nw, 1.6, 0.9); deco('si_machine', 136, 15, Ww, 1.6, 0.9); deco('int_ecran', 148, 7.5, Ew, 1.8, 0.7);
deco('si_secours', 136, 64, Ww, 1.8, 0.8); deco('int_extincteur', 136, 78, Ww, 0.8, 0.6); deco('pos_anatomie', 145, 86, Sw, 1.8, 1.1);
deco('int_armoire', 150, 82, Ew, 1.1, 1.3);
deco('tab_photo_ville', 143, 90, Nw, 1.6, 0.8); deco('tap_kilim', 150, 97, Ew, 1.6, 0.7); deco('pos_calendrier', 137.5, 104, Sw, 1.5, 0.7);
deco('horloge_bois', 145, 104, Sw, 2.1, 0.45);
deco('pos_groupe', 123, 90, Nw, 1.5, 0.9); deco('barometre', 118, 96, Ww, 1.5, 0.8);
deco('tab_portrait_homme', 142, 30, Nw, 1.6, 1.0); deco('pos_voyage', 148, 38, Ew, 1.6, 1.0);
// tunnel principal (x 130-134) : plans d'évacuation, extincteurs, graffitis ; passerelle du dépôt (x 146-150, z 60-74)
deco('pos_evacuation', 130, 15, Ww, 1.7, 0.7); deco('int_extincteur', 134, 100, Ew, 0.8, 0.6); deco('int_exit', 134, 58, Ew, 2.9, 0.35);
flat('mt_graf4', 130, 84, Ww, 1.3, 1.3); flat('mt_eau', 134, 26, Ew, 1.6, 1.4);
deco('int_armoire', 150, 66, Ew, 1.2, 1.3);
// galerie technique (x 114-130, z 22-26)
deco('int_extincteur', 122, 22, Nw, 0.8, 0.6);

// Égouts — vestiaire (x 92-106, z 16-28), cache (x 84-90, z 18-24), station de pompage (x 88-104, z 6-16), banquettes,
// bassin de décantation (x 56-76, z 6-22)
deco('pos_anatomie', 92, 17.6, Ww, 1.6, 0.9); deco('tab_liege', 101, 28, Sw, 1.6, 0.6); deco('pos_calendrier', 94, 28, Sw, 1.5, 0.7);
deco('int_radiateur', 92, 25.5, Ww, 0.6, 0.7);
deco('pos_arcade', 87, 18, Nw, 1.2, 0.8);
deco('int_ecran', 100, 6, Nw, 1.7, 0.7); deco('pos_securite', 88, 10, Ww, 1.6, 0.8);
deco('int_aeration', 70, 30, Nw, 2.2, 0.6); deco('si_incendie', 106, 32, Ew, 1.8, 0.6);
deco('int_exit', 56, 14, Ww, 2.6, 0.35); deco('si_gants', 66, 6, Nw, 1.6, 0.9);

// Centrale — couloirs, cantine (x 40-54, z 16-30), refroidissement (x 40-54, z 32-38), contrôle (x 40-54, z 42-54),
// salle des turbines (x 4-32, z 4-42 ; mezzanine z 4-8), local des transformateurs (x 40-54, z 56-66), sortie (x 12-22, z 44-50)
deco('si_incendie', 34, 18, Ww, 1.6, 0.9); deco('int_extincteur', 34, 40, Ww, 0.8, 0.6); deco('pos_evacuation', 38, 54, Ew, 1.6, 0.6);
deco('pos_menu', 47, 16, Nw, 1.6, 1.0); deco('tab_foret', 54, 21, Ew, 1.6, 0.8); deco('horloge', 44, 30, Sw, 2.2, 0.45);
deco('int_hublot', 54, 35, Ew, 1.5, 0.9);
deco('int_verriere', 40, 51, Ww, 1.5, 1.4); deco('tab_tableau_blanc', 47, 54, Sw, 1.6, 0.9); deco('int_ecran', 54, 46, Ew, 1.8, 0.8);
deco('int_exit', 17, 42, Sw, 3.0, 0.5); deco('si_gants', 32, 36, Ew, 1.8, 0.8); deco('int_aeration', 4, 14, Ww, 3.5, 0.9);
deco('tab_montagne', 47, 56, Nw, 1.5, 0.8);
deco('int_exit', 13, 44, Nw, 2.0, 0.4); deco('si_secours', 24, 4, Nw, 1.6, 0.9);
flat('graf_robots2', 60, 49, Ww, 1.2, 1.0);   // grotte (secret)

// --- Robots ---
const quad = (name, i, j, rot, enemy, extra = {}) => [name, 'assets/scifi/quadshell.json', enemy.type === 'crawler' ? 0.7 : 1.5, X(i), X(j), rot, 0.7,
  { anim: enemy.type === 'crawler' ? 'Look' : 'Idle', ...(enemy.type === 'crawler' ? { tint: 0xff7060, glow: 0xff3020 } : {}), ...extra, enemy }];
const soldier = (name, i, j, rot, more = {}) => quad(name, i, j, rot, { health: 60, type: 'soldier', ...more });
const crawler = (name, i, j, rot, more = {}) => quad('rampant-' + name, i, j, rot, { health: 20, type: 'crawler', ...more });   // « rampant » : éclats rouges
const drone = (name, i, j, fly, more = {}) => [name, 'assets/scifi/drone.json', 1.0, X(i), X(j), 0, 0.8, { anim: 'Idle', fly, enemy: { health: 30, type: 'drone', ...more } }];
const brute = (name, i, j, rot, h = 2.6, more = {}) => [name, 'assets/scifi/trilobite.json', h, X(i), X(j), rot, 0.7, { anim: 'Idle', enemy: { health: 220, type: 'brute', ...more } }];
const kamikaze = (name, i, j, rot, more = {}) => [name, 'assets/scifi/quadshell.json', 0.6, X(i), X(j), rot, 0.7, { anim: 'Look', tint: 0xffc840, glow: 0xff8a00, enemy: { health: 15, type: 'kamikaze', ...more } }];
const shield = (name, i, j, rot, more = {}) => quad(name, i, j, rot, { health: 80, type: 'shield', ...more }, { tint: 0xa8bcd8 });
const medic = (name, i, j, fly, more = {}) => [name, 'assets/scifi/drone.json', 0.9, X(i), X(j), 0, 0.8, { anim: 'Idle', fly, tint: 0x80ffa0, glow: 0x20ff60, enemy: { health: 35, type: 'medic', ...more } }];
const E = -Math.PI / 2, Wd = Math.PI / 2, S = Math.PI, N = 0;   // orientations (vers l'est, l'ouest, le sud, le nord)

const robots = [
  // station : salle des billets, café, toilettes, relais, couloir
  soldier('hall-soldat1', 14, 46, S),
  soldier('hall-soldat2', 19, 52, Wd),
  drone('hall-drone', 10, 49, 2.6),
  crawler('hall-rampant1', 8, 53, Wd),
  kamikaze('hall-kamikaze', 20, 49, Wd, { skill: 'normal' }),
  crawler('cafe-rampant', 3, 40, E),
  soldier('cafe-soldat', 7, 41, S, { skill: 'brutal' }),
  crawler('wc-rampant', 11, 41, S),
  crawler('relais1', 24, 49, Wd, { group: 'relais', hidden: true }),
  crawler('relais2', 28, 48, Wd, { group: 'relais', hidden: true }),
  crawler('relais3', 27, 50, N, { group: 'relais', hidden: true }),
  kamikaze('reserve-kamikaze', 26, 42, S),
  soldier('couloir-soldat', 29, 52, Wd, { skill: 'brutal' }),
  // quais : une escouade avec son chef (des caisses pour se mettre à couvert), et une embuscade dans le noir
  soldier('quai-chef', 44, 41, Wd, { squad: 'quais', leader: true, health: 90 }),
  soldier('quai-soldat1', 50, 40, Wd, { squad: 'quais' }),
  soldier('quai-soldat2', 38, 35, S, { squad: 'quais' }),
  shield('quai-bouclier', 54, 42, Wd, { squad: 'quais' }),
  medic('quai-reparateur', 47, 41, 2.6),
  crawler('quais1', 36, 37, Wd, { group: 'quais', hidden: true }),
  crawler('quais2', 42, 38, Wd, { group: 'quais', hidden: true }),
  crawler('quais3', 52, 37, Wd, { group: 'quais', hidden: true }),
  soldier('poste-soldat', 33, 31, S, { skill: 'normal' }),
  // dans la rame, pendant le trajet
  kamikaze('rame1', 38, 30, E, { group: 'rame', hidden: true }),
  kamikaze('rame2', 49, 31, Wd, { group: 'rame', hidden: true }),
  crawler('rame3', 46, 30, Wd, { group: 'rame', hidden: true }),

  // tunnels : station fantôme, tunnel principal, poste d'aiguillage, dépôt, salle de repos
  soldier('fantome-soldat', 58, 29, Wd),
  drone('fantome1', 58, 26, 2.4, { group: 'fantome', hidden: true }),
  drone('fantome2', 62, 25, 2.4, { group: 'fantome', hidden: true }),
  crawler('fantome3', 55, 25, E, { group: 'fantome', hidden: true }),
  soldier('tunnel-soldat1', 65, 19, S),
  soldier('tunnel-soldat2', 66, 45, N),
  crawler('tunnel-rampant1', 65, 9, S),
  brute('tunnel-brute', 65, 51, N),
  drone('tunnel-drone', 66, 31, 2.2),
  shield('tunnel-bouclier', 66, 40, N, { skill: 'normal' }),
  soldier('aiguillage-soldat', 72, 4, Wd),
  crawler('aiguillage-rampant', 69, 7, E),
  soldier('depot-chef', 69, 38, E, { squad: 'depot', leader: true, health: 90 }),
  soldier('depot-soldat1', 71, 31, S, { squad: 'depot' }),
  soldier('depot-soldat2', 70, 41, N, { squad: 'depot' }),
  medic('depot-reparateur', 69, 33, 3.4),
  crawler('atelier1', 68, 31, E, { group: 'atelier', hidden: true }),
  crawler('atelier2', 70, 32, S, { group: 'atelier', hidden: true }),
  kamikaze('atelier3', 69, 40, N, { group: 'atelier', hidden: true }),
  crawler('repos-rampant', 73, 50, Wd),
  soldier('repos-soldat', 69, 46, S, { skill: 'brutal' }),
  crawler('oubliee-rampant', 70, 17, Wd),
  soldier('galerie-soldat', 59, 11, E),

  // égouts
  crawler('vestiaire1', 47, 12, E),
  soldier('pompe-soldat', 49, 4, S),
  medic('pompe-reparateur', 46, 5, 1.8),
  soldier('egout-chef', 44, 16, Wd, { squad: 'egouts', leader: true, health: 90 }),
  soldier('egout-soldat1', 39, 15, E, { squad: 'egouts' }),
  shield('egout-bouclier', 48, 19, Wd, { squad: 'egouts' }),
  soldier('egout-soldat2', 37, 20, E, { squad: 'egouts' }),
  drone('egout-drone1', 42, 17, 2.4),
  drone('egout-drone2', 50, 18, 2.4, { skill: 'brutal' }),
  crawler('nid1', 40, 19, Wd, { group: 'nid', hidden: true }),
  crawler('nid2', 44, 20, Wd, { group: 'nid', hidden: true }),
  crawler('nid3', 36, 19, E, { group: 'nid', hidden: true }),
  kamikaze('egout-kamikaze1', 31, 15, E),
  brute('bassin-brute', 33, 6, S, 2.8),
  soldier('bassin-soldat', 29, 9, E),
  crawler('bassin-rampant', 36, 4, Wd),

  // centrale
  soldier('couloir-soldat1', 18, 8, S),
  soldier('couloir-soldat2', 17, 27, N),
  drone('couloir-drone', 18, 16, 1.4),
  crawler('cantine-rampant1', 22, 12, E),
  soldier('cantine-soldat', 24, 13, Wd, { skill: 'normal' }),
  crawler('froid-rampant', 23, 17, Wd),
  soldier('controle-chef', 23, 24, Wd, { squad: 'controle', leader: true, health: 90 }),
  soldier('controle-soldat', 21, 22, S, { squad: 'controle' }),
  shield('controle-bouclier', 25, 25, Wd, { squad: 'controle' }),
];
// arène de la salle des turbines : trois vagues, le mini-boss dans la dernière
const wave = (g, list) => list.map(([name, i, j, type, more = {}]) => {
  const e = { group: g, hidden: true, ...more };
  if (type === 'boss2') return [name, 'assets/scifi/trilobite.json', 4.0, X(i), X(j), S, 0.7, { anim: 'Idle', tint: 0xc09030, glow: 0xffc020, enemy: { health: 800, type, ...e } }];
  if (type === 'kamikaze') return kamikaze(name, i, j, S, e);
  if (type === 'medic') return medic(name, i, j, 3.0, e);
  if (type === 'shield') return shield(name, i, j, S, e);
  if (type === 'crawler') return crawler(name, i, j, S, e);
  return soldier(name, i, j, S, e);
});
robots.push(
  ...wave('turbines1', [['t1-soldat1', 5, 10, 'soldier'], ['t1-soldat2', 12, 16, 'soldier'], ['t1-rampant1', 8, 18, 'crawler'], ['t1-rampant2', 4, 15, 'crawler']]),
  ...wave('turbines2', [['t2-bouclier1', 6, 12, 'shield', { squad: 't2', leader: true }], ['t2-bouclier2', 13, 12, 'shield', { squad: 't2' }],
    ['t2-reparateur', 9, 14, 'medic'], ['t2-kamikaze1', 3, 18, 'kamikaze'], ['t2-kamikaze2', 14, 18, 'kamikaze']]),
  ...wave('turbines3', [['contremaitre', 9, 9, 'boss2'], ['t3-soldat1', 4, 3, 'soldier', { squad: 't3' }], ['t3-soldat2', 13, 3, 'soldier', { squad: 't3' }]]),
);

// --- Décor : [nom, modèle, hauteur, x, z, rotation, réduction de la boîte, options] ---
const F = 'assets/furniture/', U = 'assets/urban/', A = 'assets/arcade/', MK = 'assets/market/', SP = 'assets/space/', PR = 'assets/props/';
let n = 0;
const P = (path, h, x, z, rot = 0, shrink = 0.9, opt) => ['deco' + (n++), path, h, x, z, rot, shrink, ...(opt ? [opt] : [])];
const screen = color => ({ use: { screen: true, glow: color } });
const soda = { use: { heal: 10, max: 3, say: 'Mmm, robot-free soda.', empty: 'Plus rien dans la machine.' } };
const sink = { use: { heal: 5, max: 2, say: 'Refreshing.', empty: 'Plus d\'eau.' } };
const fridge = { use: { heal: 10, max: 2, say: 'Cold beer. Hero fuel.', empty: 'Le frigo est vide.' } };
const desk = (x, z, color, rot = 0) => [
  P(F + 'desk.json', 0.78, x, z, rot), P(F + 'computerScreen.json', 0.45, x - Math.sin(rot) * 0.2, z - Math.cos(rot) * 0.2, rot, 0.9, { fly: 0.78, ...screen(color) }),
  P(F + 'chairDesk.json', 1.0, x + Math.sin(rot) * 0.9, z + Math.cos(rot) * 0.9, rot + Math.PI, 0.8)];
const decor = [
  // salle des billets : distributeurs, bancs, pince à peluches, plantes, poubelles
  P(A + 'vending-machine.json', 1.9, 11, 107.4, Math.PI, 0.9, soda),
  P(A + 'claw-machine.json', 1.8, 40.6, 107.2, Math.PI, 0.9, screen(0xff60c0)),
  P(U + 'detail-bench.json', 0.8, 16.5, 90.6, Math.PI), P(U + 'detail-bench.json', 0.8, 28.5, 90.6, Math.PI),
  P(F + 'pottedPlant.json', 1.4, 4.5, 90.5), P(F + 'pottedPlant.json', 1.4, 43.4, 107.4), P(F + 'pottedPlant.json', 1.4, 4.5, 107.4),
  P(F + 'trashcan.json', 0.6, X(6) + 1.3, X(47)), P(F + 'trashcan.json', 0.6, X(16) - 1.3, X(51)),
  P(PR + 'crate.json', 1.0, X(17), X(49), 0.3), P(PR + 'crate.json', 1.0, X(12), X(53), -0.2),
  // café-bar : comptoir, tabourets, tables, frigo, enceinte
  P(F + 'kitchenBar.json', 1.1, 16.7, X(40), -Math.PI / 2), P(F + 'kitchenBar.json', 1.1, 16.7, X(41), -Math.PI / 2), P(F + 'kitchenBar.json', 1.1, 16.7, X(42), -Math.PI / 2),
  P(F + 'stoolBar.json', 0.8, 15.2, X(40)), P(F + 'stoolBar.json', 0.8, 15.2, X(42)),
  P(F + 'table.json', 0.8, X(3), X(40)), P(F + 'chair.json', 0.9, X(3), X(41) - 0.6, Math.PI), P(F + 'chair.json', 0.9, X(4), X(40), -Math.PI / 2),
  P(F + 'table.json', 0.8, X(5), X(42)), P(F + 'chair.json', 0.9, X(5), X(43) - 0.5, Math.PI), P(F + 'chair.json', 0.9, X(4), X(42), Math.PI / 2),
  P(F + 'kitchenFridgeLarge.json', 2.0, 17.3, X(39) - 0.3, -Math.PI / 2, 0.9, fridge),
  P(F + 'speaker.json', 1.0, 4.4, X(39) - 0.4, Math.PI / 2, 0.9, { use: { sound: 'musicbox', say: 'A music box down here? Weird.' } }),
  // planque
  P(F + 'cardboardBoxClosed.json', 0.6, X(5), X(37)), P(F + 'cardboardBoxOpen.json', 0.6, X(6), X(36)), P(F + 'lampRoundFloor.json', 1.4, X(3) - 0.4, X(37) + 0.3),
  // toilettes : WC contre le mur ouest, lavabos sous le miroir
  P(F + 'toilet.json', 0.8, 20.6, X(41), 0, 0.9, { use: { heal: 5, max: 2, say: 'Not my proudest drink.', empty: 'Ça suffit comme ça.' } }),
  P(F + 'toilet.json', 0.8, 20.6, X(43), 0),
  P(F + 'bathroomSink.json', 0.9, 24.2, 78.4, 0, 0.9, sink), P(F + 'bathroomSink.json', 0.9, 25.8, 78.4, 0),
  P(F + 'trashcan.json', 0.6, 29.4, 87.4),
  // guichet
  ...desk(35, 80, 0x50a0e0), ...desk(41, 80, 0x60c080),
  P(F + 'coatRackStanding.json', 1.8, 43.4, 86.6), P(F + 'cabinetTelevisionDoors.json', 0.6, 33, 87.3, Math.PI),
  // réserve : cartons, caisses, rayonnage pillé
  P(F + 'cardboardBoxClosed.json', 0.6, X(23), X(44)), P(F + 'cardboardBoxClosed.json', 0.6, X(24), X(45), 0.5), P(F + 'cardboardBoxOpen.json', 0.6, X(27), X(44)),
  P(PR + 'crate.json', 1.0, X(27), X(41)), P(MK + 'shelf-boxes.json', 1.8, X(24), 85.5, Math.PI / 2, 0.85),
  // relais presse-supérette
  P(MK + 'shelf-boxes.json', 1.8, X(25), X(48) + 0.3, 0, 0.85), P(MK + 'shelf-bags.json', 1.8, X(27), X(48) + 0.3, 0, 0.85),
  P(MK + 'cash-register.json', 1.1, 47.4, X(47), Math.PI / 2, 0.85), P(MK + 'freezers-standing.json', 2.0, 58.6, 95.4, -Math.PI / 2, 0.85),
  P(MK + 'display-fruit.json', 1.0, 58.6, 100.6, -Math.PI / 2, 0.85), P(MK + 'shopping-cart.json', 1.0, 49.5, 99.5, 0.6, 0.8),
  // couloir de correspondance
  P(U + 'detail-bench.json', 0.8, 47, 104.6, Math.PI), P(F + 'trashcan.json', 0.6, 62.5, 107.4),
  // quais : bancs, distributeur, caisses (abris de l'escouade), poubelles
  P(U + 'detail-bench.json', 0.8, 84, 87.4, 0), P(U + 'detail-bench.json', 0.8, 112, 87.4, 0),
  P(A + 'vending-machine.json', 1.9, 97, 87.4, Math.PI, 0.9, soda),
  P(PR + 'crate.json', 1.2, X(42), X(41), 0.2, 0.95), P(PR + 'crate.json', 1.2, X(52), X(40) + 0.3, -0.3, 0.95),
  P(PR + 'crate.json', 1.2, X(37), X(42), 0.1, 0.95), P(PR + 'crate.json', 1.2, X(46), X(34) + 0.2, 0.4, 0.95),
  P(F + 'trashcan.json', 0.6, X(45), X(43) + 0.4), P(F + 'trashcan.json', 0.6, X(55), X(35)),
  // poste de manœuvre
  ...desk(66, 63.4, 0xff9040, Math.PI), P(SP + 'machine_wireless.json', 1.6, 69.2, 60.8),

  // station fantôme : bancs, distributeur éventré, caisses
  P(U + 'detail-bench.json', 0.8, 108, 63.4, 0), P(U + 'detail-bench.json', 0.8, 118, 63.4, 0),
  P(PR + 'crate.json', 1.0, X(54), X(28), 0.4), P(F + 'cardboardBoxOpen.json', 0.6, X(59), X(30)),
  P(U + 'detail-barrier-strong-damaged.json', 1.0, X(56), X(27), 0, 0.9),
  // poste d'aiguillage
  ...desk(140, 8, 0x40ff80), ...desk(144, 8, 0x40ff80), P(SP + 'machine_wireless.json', 1.8, 147, 16.8),
  P(F + 'chairDesk.json', 1.0, 138, 16.2, 0.6, 0.8),
  // dépôt d'entretien : machines, palettes, caisses basses (rien qui serve de marchepied vers la passerelle)
  P(SP + 'machine_generatorLarge.json', 2.2, X(69), X(30)), P(SP + 'machine_generator.json', 1.8, X(68) + 0.3, X(42)),
  P(U + 'pallet.json', 0.3, X(70), X(36)), P(PR + 'crate.json', 1.0, X(70), X(36), 0.3),
  P(U + 'truck-flat.json', 1.6, X(69) + 0.4, X(39) - 0.5, Math.PI / 2, 0.9),
  // salle de repos des agents
  P(F + 'loungeSofa.json', 0.85, X(71), X(51) + 0.4, Math.PI), P(F + 'loungeChair.json', 0.9, X(69), X(50), Math.PI / 2),
  P(F + 'televisionModern.json', 0.8, X(71), X(48) - 0.3, 0, 0.9, { fly: 0.6, ...screen(0x60c0ff) }), P(F + 'cabinetTelevision.json', 0.6, X(71), X(48) - 0.3, 0),
  P(F + 'table.json', 0.8, X(73), X(46)), P(F + 'chair.json', 0.9, X(73), X(47) - 0.6, Math.PI), P(F + 'chair.json', 0.9, X(72) + 0.4, X(46), Math.PI / 2),
  P(F + 'kitchenFridgeLarge.json', 2.0, 149.6, X(49), -Math.PI / 2, 0.9, fridge), P(F + 'kitchenSink.json', 1.0, 149.6, X(50) + 0.2, -Math.PI / 2, 0.9, sink),
  P(A + 'vending-machine.json', 1.9, 136.4, X(47), Math.PI / 2, 0.9, soda), P(F + 'coatRackStanding.json', 1.8, 136.5, 90.6),
  // abri antiaérien (secret)
  P(F + 'table.json', 0.8, X(61), X(48)), P(F + 'chair.json', 0.9, X(61), X(49) - 0.4, Math.PI), P(F + 'lampRoundFloor.json', 1.4, X(63), X(45) - 0.4),
  P(F + 'cardboardBoxClosed.json', 0.6, X(59), X(50)), P(F + 'books.json', 0.25, X(61), X(48), 0, 0.5, { fly: 0.8 }),
  P(F + 'speaker.json', 1.0, X(59) - 0.4, X(46), Math.PI / 2, 0.9, { use: { sound: 'musicbox', say: 'Somebody waited out a war here.' } }),
  // station oubliée (secret)
  P(U + 'detail-bench.json', 0.8, X(70), 30.6, Math.PI), P(PR + 'crate.json', 1.0, X(72), X(20)),
  // galerie technique
  P(SP + 'pipe_straight.json', 0.8, X(60), 22.5, Math.PI / 2, 0.5),

  // vestiaire des égoutiers : casiers, banc, lavabo, lave-linge, table
  P(F + 'bookcaseClosedWide.json', 2.0, 105.5, X(8) + 0.4, -Math.PI / 2), P(F + 'bookcaseClosedWide.json', 2.0, 105.5, X(9) + 0.6, -Math.PI / 2),
  P(F + 'bathroomSink.json', 0.9, 103.4, 27.6, Math.PI, 0.9, sink), P(F + 'washer.json', 1.0, 96.4, 27.5, Math.PI),
  P(U + 'detail-bench.json', 0.8, X(48), X(11), Math.PI / 2), P(F + 'table.json', 0.8, X(50), X(12)), P(F + 'chair.json', 0.9, X(50), X(12) + 0.7, Math.PI),
  P(F + 'coatRackStanding.json', 1.8, 92.5, 27.5), P(F + 'trashcan.json', 0.6, 105.5, 27.4),
  // cache (secret) et station de pompage
  P(F + 'cardboardBoxOpen.json', 0.6, X(42), X(11)),
  P(SP + 'machine_generatorLarge.json', 2.2, X(45), X(4)), P(SP + 'machine_barrelLarge.json', 2.0, X(50) + 0.4, X(3) + 0.3, 0, 0.85),
  P(SP + 'machine_generator.json', 1.6, X(47) + 0.5, X(4)),
  // banquettes : caisses (abris), tuyaux
  P(PR + 'crate.json', 1.2, X(41), X(15), 0.2, 0.95), P(PR + 'crate.json', 1.2, X(46), X(20), -0.2, 0.95), P(PR + 'crate.json', 1.2, X(39), X(20), 0.1, 0.95),
  P(SP + 'pipe_straight.json', 0.8, X(48), X(15) - 0.4, Math.PI / 2, 0.5),
  // bassin de décantation
  P(PR + 'crate.json', 1.0, X(30), X(4)), P(SP + 'machine_barrel.json', 1.4, X(36), X(9), 0, 0.85),

  // cantine de la centrale
  ...[[21, 10], [21, 13], [24, 11]].flatMap(([i, j]) => [P(F + 'table.json', 0.8, X(i), X(j)), P(F + 'chair.json', 0.9, X(i), X(j) + 0.7, Math.PI), P(F + 'chair.json', 0.9, X(i), X(j) - 0.7, 0)]),
  P(A + 'vending-machine.json', 1.9, 53.6, X(13), -Math.PI / 2, 0.9, soda),
  P(F + 'kitchenFridgeLarge.json', 2.0, 53.6, X(9) - 0.4, -Math.PI / 2, 0.9, fridge), P(F + 'kitchenStove.json', 1.0, 53.6, X(10) + 0.2, -Math.PI / 2),
  P(F + 'kitchenSink.json', 1.0, 53.6, X(11) + 0.3, -Math.PI / 2, 0.9, sink), P(F + 'trashcan.json', 0.6, 40.5, 29.4),
  // salle de refroidissement
  P(SP + 'machine_barrelLarge.json', 2.0, X(21), X(17), 0, 0.85), P(SP + 'machine_barrelLarge.json', 2.0, X(23), X(17), 0, 0.85),
  // salle de contrôle : pupitres, écrans, caisses (abris de l'escouade)
  ...desk(43, 43, 0x40ff80), ...desk(47, 43, 0xffa040), ...desk(51, 43, 0x40ff80),
  P(SP + 'machine_wireless.json', 1.8, 53.2, X(26), -Math.PI / 2), P(PR + 'crate.json', 1.2, X(22), X(25), 0.2, 0.95), P(PR + 'crate.json', 1.2, X(24), X(22) + 0.4, -0.2, 0.95),
  // salle des turbines : quatre turbines, caisses, palettes
  P(SP + 'machine_generatorLarge.json', 3.5, X(5), X(8), 0, 0.85), P(SP + 'machine_generatorLarge.json', 3.5, X(12), X(8), 0, 0.85),
  P(SP + 'machine_generatorLarge.json', 3.5, X(5), X(15), 0, 0.85), P(SP + 'machine_generatorLarge.json', 3.5, X(12), X(15), 0, 0.85),
  P(PR + 'crate.json', 1.2, X(9), X(12), 0.3, 0.95), P(PR + 'crate.json', 1.2, X(3), X(19), 0, 0.95), P(PR + 'crate.json', 1.2, X(14), X(19), 0.5, 0.95),
  P(U + 'pallet.json', 0.3, X(9), X(18)),
  // local des transformateurs (secret)
  P(SP + 'machine_generator.json', 1.8, X(21), X(29)), P(SP + 'machine_generator.json', 1.8, X(25), X(29)), P(PR + 'crate.json', 1.0, X(23), X(31)),
];

// --- Lumières (y : hauteur absolue, sous le plafond) ---
const lights = [
  // station
  { x: X(8), y: 4.2, z: X(49), color: 0xf4f0e0, intensity: 45, distance: 22 },
  { x: X(18), y: 4.2, z: X(49), color: 0xf4f0e0, intensity: 40, distance: 20 },
  { x: X(5), y: 2.8, z: X(41), color: 0xff9050, intensity: 24, distance: 12 },        // café
  { x: X(12), y: 2.6, z: X(41), color: 0xe8f4ff, intensity: 18, distance: 10 },        // toilettes
  { x: X(18), y: 2.6, z: X(41), color: 0xd8e8ff, intensity: 18, distance: 10 },        // guichet
  { x: X(25), y: 2.6, z: X(42), color: 0xffd8a0, intensity: 14, distance: 9 },         // réserve
  { x: X(26), y: 2.8, z: X(48), color: 0xf0fff0, intensity: 24, distance: 12 },        // relais
  { x: X(26), y: 2.6, z: X(37), color: 0xffb060, intensity: 14, distance: 9 },         // consigne
  { x: X(27), y: 2.6, z: X(52), color: 0xe0e8ff, intensity: 18, distance: 12 },        // couloir
  { x: X(34), y: 0.5, z: X(48), color: 0xe0e8ff, intensity: 18, distance: 12 },        // escalier
  { x: X(38), y: 2.0, z: X(41), color: 0xd8f0ff, intensity: 40, distance: 22 },        // quais
  { x: X(50), y: 2.0, z: X(41), color: 0xd8f0ff, intensity: 40, distance: 22 },
  { x: X(44), y: 2.0, z: X(35), color: 0xd8f0ff, intensity: 30, distance: 18 },
  { x: X(33), y: -0.8, z: X(31), color: 0xffa040, intensity: 14, distance: 8 },        // poste de manœuvre
  { x: X(39), y: -1.0, z: X(30) + 1, color: 0xf0f4ff, intensity: 16, distance: 10 },   // rame
  { x: X(47), y: -1.0, z: X(30) + 1, color: 0xf0f4ff, intensity: 16, distance: 10 },
  // tunnels (la station fantôme et les tunnels sont dans le noir tant que le courant n'est pas rétabli)
  { x: X(56), y: 0.6, z: X(29), color: 0xa0c0ff, intensity: 24, distance: 16 },
  { x: X(62), y: 0.4, z: X(26), color: 0xffd080, intensity: 18, distance: 14 },
  { x: X(65) + 1, y: -0.8, z: X(10), color: 0xffb050, intensity: 16, distance: 14 },
  { x: X(65) + 1, y: -0.8, z: X(20), color: 0xff6040, intensity: 14, distance: 12 },
  { x: X(65) + 1, y: -0.8, z: X(38), color: 0xffb050, intensity: 16, distance: 14 },
  { x: X(65) + 1, y: -0.8, z: X(48), color: 0xff6040, intensity: 14, distance: 12 },
  { x: X(70), y: -1.8, z: X(5), color: 0x60ff90, intensity: 18, distance: 10 },        // aiguillage
  { x: X(70), y: 1.6, z: X(33), color: 0xfff0d0, intensity: 40, distance: 22 },        // dépôt
  { x: X(71), y: 1.6, z: X(40), color: 0xfff0d0, intensity: 35, distance: 20 },
  { x: X(71), y: -2.0, z: X(48), color: 0xffd8a0, intensity: 20, distance: 12 },       // salle de repos
  { x: X(61), y: -2.0, z: X(47), color: 0xffa050, intensity: 12, distance: 9 },        // abri
  { x: X(70), y: -1.4, z: X(18), color: 0x90b0ff, intensity: 12, distance: 10 },       // station oubliée
  { x: X(60), y: -1.8, z: X(11) + 1, color: 0xffe0a0, intensity: 14, distance: 10 },   // galerie
  // égouts
  { x: X(49), y: -2.0, z: X(10), color: 0xe0ffe0, intensity: 20, distance: 12 },       // vestiaire
  { x: X(47), y: -1.0, z: X(5), color: 0xffc060, intensity: 18, distance: 12 },        // pompage
  { x: X(46), y: -2.4, z: X(17) + 1, color: 0x90ffb0, intensity: 22, distance: 16 },   // collecteur
  { x: X(36), y: -2.4, z: X(17) + 1, color: 0x90ffb0, intensity: 20, distance: 16 },
  { x: X(39), y: -2.4, z: X(23), color: 0x60d0ff, intensity: 16, distance: 12 },       // trop-plein
  { x: X(31), y: -3.8, z: X(24), color: 0x4080c0, intensity: 10, distance: 8 },        // grotte
  { x: X(32), y: -2.0, z: X(6), color: 0x80ff40, intensity: 20, distance: 16 },        // bassin
  { x: X(43), y: -3.8, z: X(10), color: 0xffa040, intensity: 8, distance: 6 },         // cache
  // centrale
  { x: X(18), y: -2.8, z: X(8), color: 0xfff0d0, intensity: 16, distance: 12 },
  { x: X(18), y: -2.8, z: X(22), color: 0xfff0d0, intensity: 16, distance: 12 },
  { x: X(22), y: -2.8, z: X(4) + 1, color: 0xfff0d0, intensity: 14, distance: 10 },
  { x: X(23), y: -2.8, z: X(11), color: 0xfff4e0, intensity: 24, distance: 12 },       // cantine
  { x: X(23), y: -2.8, z: X(17), color: 0x80c0ff, intensity: 16, distance: 10 },       // refroidissement
  { x: X(23), y: -2.4, z: X(23), color: 0xc0ffd0, intensity: 24, distance: 12 },       // contrôle
  { x: X(6), y: 3.0, z: X(11), color: 0xffe0a0, intensity: 55, distance: 28 },         // turbines
  { x: X(12), y: 3.0, z: X(15), color: 0xffe0a0, intensity: 55, distance: 28 },
  { x: X(8), y: -3.4, z: X(23), color: 0x80ff80, intensity: 18, distance: 10 },        // sortie
  { x: X(23), y: -2.8, z: X(30), color: 0xff8040, intensity: 14, distance: 10 },       // transformateurs
];

export default {
  id: 'metro',
  lamp: 'tube',   // T78
  name: 'Métro et souterrains',
  music: 'metro',                                    // T59 : musique du niveau (assets/music)
  par: 18 * 60,                                     // temps de référence (T33), à ajuster selon les parties de Chris
  bonus: { kind: 'trigger', id: 'sirenes', text: 'Faire taire les trois sirènes d\'alarme des robots' },
  cell: 2,
  wallTop: 12,
  flicker: 0.22,                                    // T49 : un peu plus de lampes qui grésillent que d'habitude
  zones: {
    station: { wallTex: 'floor_tiles_08.jpg', fog: [0x14161a, 16, 70], hemi: [0xe0e4ec, 0x2a2622, 0.75], moon: 0.05, ambience: 'metro', reverb: 'hall' },
    rame: { wallTex: 'metal_wall.png', fog: [0x101216, 10, 40], hemi: [0xe8ecf4, 0x202024, 0.7], moon: 0, ambience: 'metro', reverb: null },
    tunnels: { wallTex: 'dirty_concrete.jpg', fog: [0x0a0b0d, 5, 36], hemi: [0x8090a8, 0x101012, 0.4], moon: 0, ambience: 'tunnel', reverb: 'tunnel', eerie: true },
    egouts: { wallTex: 'mossy_brick.jpg', fog: [0x0b120c, 5, 34], hemi: [0x90b098, 0x0e140e, 0.45], moon: 0, ambience: 'egouts', reverb: 'tunnel', eerie: true },
    centrale: { wallTex: 'green_metal_rust.jpg', fog: [0x101410, 10, 56], hemi: [0xd0d8c0, 0x1c1e18, 0.6], moon: 0, ambience: 'centrale', reverb: 'hall' },
  },
  legend,
  start: [3, 49, -Math.PI / 2],
  rows,
  decals,
  keys: [
    { color: 'blue', x: X(74), z: X(31) },                 // au bout de la passerelle du dépôt
    { color: 'red', x: X(39), z: X(24) },                  // au fond de la chambre de trop-plein
  ],
  pickups: [
    // station
    { type: 'shells', x: X(3), z: X(46) }, { type: 'health', x: X(20), z: X(53) }, { type: 'bullets', x: X(9), z: X(46) },
    { type: 'shells', x: X(7), z: X(43) }, { type: 'health', x: X(13), z: X(43) },
    { type: 'charges', x: X(17), z: X(42) },                                                          // T34 : au guichet
    { type: 'medkit', x: X(21), z: X(40) }, { type: 'shells', x: X(26), z: X(44) }, { type: 'grenades', x: X(23), z: X(42) },
    { type: 'health', x: X(28), z: X(50) }, { type: 'machinegun', x: X(29), z: X(53) },
    { type: 'armor', x: X(4), z: X(36) }, { type: 'cryo', x: X(5), z: X(35) }, { type: 'cryotank', x: X(3), z: X(35) },   // planque
    { type: 'rockets', x: X(24), z: X(37) }, { type: 'medkit', x: X(28), z: X(36) }, { type: 'stim', x: X(27), z: X(38) },   // consigne
    { type: 'bullets', x: X(34), z: X(46) }, { type: 'health', x: X(33), z: X(43) }, { type: 'shells', x: X(56), z: X(43) },
    { type: 'armor', x: X(57), z: X(34) }, { type: 'bullets', x: X(32), z: X(31) }, { type: 'medkit', x: X(43), z: X(40) },
    // tunnels
    { type: 'nightvision', x: X(53), z: X(30) },                                                      // T37 : la station fantôme est dans le noir
    { type: 'shells', x: X(60), z: X(29) }, { type: 'health', x: X(62), z: X(24) },
    { type: 'bullets', x: X(66), z: X(3) }, { type: 'mines', x: X(73), z: X(7) },                     // T34
    { type: 'health', x: X(65), z: X(28) }, { type: 'shells', x: X(66), z: X(46) }, { type: 'medkit', x: X(65), z: X(53) },
    { type: 'rocket', x: X(68), z: X(41) }, { type: 'rockets', x: X(74), z: X(41) }, { type: 'armor', x: X(73), z: X(33) },   // dépôt
    { type: 'map', x: X(73), z: X(49) },                                                              // T39 : plan du secteur
    { type: 'health', x: X(68), z: X(45) }, { type: 'bullets', x: X(74), z: X(45) },
    { type: 'medkit', x: X(60), z: X(46) }, { type: 'rockets', x: X(62), z: X(50) }, { type: 'armor', x: X(63), z: X(46) },   // abri
    { type: 'holo', x: X(72), z: X(16) }, { type: 'shrinkcells', x: X(68), z: X(20) }, { type: 'medkit', x: X(73), z: X(21) },   // station oubliée
    { type: 'shells', x: X(63), z: X(12) }, { type: 'grenades', x: X(64), z: X(38) },
    // égouts
    { type: 'boots', x: X(51), z: X(13) },                                                            // T37 : avant le bassin toxique
    { type: 'health', x: X(47), z: X(9) }, { type: 'shells', x: X(52), z: X(10) },
    { type: 'armor', x: X(43), z: X(9) }, { type: 'rockets', x: X(44), z: X(11) }, { type: 'medkit', x: X(42), z: X(10) },   // cache
    { type: 'bullets', x: X(45), z: X(5) }, { type: 'medkit', x: X(51), z: X(6) },
    { type: 'shells', x: X(51), z: X(16) }, { type: 'health', x: X(30), z: X(19) }, { type: 'bullets', x: X(52), z: X(20) },
    { type: 'medkit', x: X(31), z: X(24) }, { type: 'armor', x: X(30), z: X(25) }, { type: 'rockets', x: X(32), z: X(23) },   // grotte
    { type: 'health', x: X(30), z: X(16) }, { type: 'shells', x: X(32), z: X(13) },
    { type: 'medkit', x: X(28), z: X(10) }, { type: 'bullets', x: X(37), z: X(3) },
    // centrale
    { type: 'health', x: X(17), z: X(5) }, { type: 'shells', x: X(26), z: X(5) },
    { type: 'medkit', x: X(20), z: X(14) }, { type: 'bullets', x: X(26), z: X(8) },
    { type: 'armor', x: X(26), z: X(16) }, { type: 'grenades', x: X(20), z: X(26) }, { type: 'shells', x: X(26), z: X(26) },
    { type: 'health', x: X(18), z: X(29) }, { type: 'rockets', x: X(17), z: X(18) },
    { type: 'armor', x: X(22), z: X(32) }, { type: 'medkit', x: X(26), z: X(28) }, { type: 'rockets', x: X(20), z: X(30) }, { type: 'mines', x: X(24), z: X(32) },   // transformateurs
    { type: 'medkit', x: X(2), z: X(20) }, { type: 'bullets', x: X(15), z: X(20) }, { type: 'rockets', x: X(2), z: X(3) }, { type: 'shells', x: X(15), z: X(2) },
  ],
  switches: [
    { id: 'guichet', x: 32.25, z: X(41) },                         // guichet, mur ouest : la grille des quais
    { x: X(18), z: 87.75, target: 'porte-guichet' },              // guichet : ressortir par la porte
    { id: 'horloge', x: X(16), z: 107.75, y: 4.0, shootable: true, hidden: true },   // haut du mur sud de la salle des billets
    { id: 'manoeuvre', x: X(33), z: 60.25 },                       // poste de manœuvre : les portes de la rame
    { id: 'sirene-quais', x: X(50), z: 87.75, y: 4.6, shootable: true },
    { id: 'raccourci', x: X(61), z: 74.25, target: 'porte-service' },
    { id: 'aiguillage', x: 147.75, z: X(5) },                      // poste d'aiguillage : le courant des tunnels
    { id: 'sirene-depot', x: 136.25, z: X(31), y: 5.0, shootable: true },
    { id: 'pompe', x: X(47), z: 6.25 },                            // station de pompage
    { id: 'vanne', x: X(46), z: 41.75 },                           // banquette sud du collecteur
    { id: 'refroidissement', x: 53.75, z: X(18) },
    { id: 'turbines', x: X(24), z: 42.25 },                        // salle de contrôle, mur nord
    { id: 'sirene-turbines', x: 4.25, z: X(15), y: 7.0, shootable: true },
    { id: 'transfo', x: X(17), z: 61.75, hidden: true, target: 'placard-transfo' },   // bout du couloir de la centrale
  ],
  mirrors: [{ x: 25, z: 78.02, y: 1.55, w: 3, h: 1.2, rot: 0 }],
  fixtures: [
    { kind: 'fountain', x: 102.5, z: 87.5, rot: Math.PI },        // quai sud
    { kind: 'fountain', x: 40.3, z: X(10), rot: Math.PI / 2 },   // cantine de la centrale
    { kind: 'turret', x: X(8), z: 7.0, rot: Math.PI },             // mezzanine de la salle des turbines
  ],
  ladders: [
    { x: 146, z: X(35), rot: -Math.PI / 2, top: -1.2 },             // dépôt : vers la passerelle (dans la cage)
    { x: X(48), z: 16, rot: 0, top: -3.6 },                         // vestiaire → station de pompage
    { x: X(12), z: 8, rot: 0, top: -2.8 },                          // salle des turbines → mezzanine
  ],
  teleports: [{ id: 'consigne', x: X(14), z: X(43), to: [X(26), X(37), Math.PI / 2], oneWay: false, active: false }],
  trains: [{ id: 'rame', zone: 'rame', speed: 16, on: false }],
  arenas: [{ id: 'turbines', area: [2, 2, 15, 20], doors: ['entree-turbines', 'sortie-turbines'], waves: ['turbines1', 'turbines2', 'turbines3'], pause: 3 }],
  barrels: [
    { x: X(20), z: X(46) }, { x: X(20) + 0.9, z: X(46) + 0.5 },
    { x: X(55), z: X(40) }, { x: X(55) + 0.6, z: X(41) - 0.2 }, { x: X(35), z: X(34) + 0.3 },
    { x: X(57), z: X(26) }, { x: X(66), z: X(34) }, { x: X(65), z: X(43) }, { x: X(72), z: X(42) }, { x: X(73), z: X(42) - 0.4 },
    { x: X(47), z: X(15) }, { x: X(33), z: X(19) + 0.2 }, { x: X(29), z: X(6) }, { x: X(30), z: X(7) - 0.3 },
    { x: X(17), z: X(12) }, { x: X(26), z: X(21) }, { x: X(3), z: X(10) }, { x: X(14), z: X(10) }, { x: X(10), z: X(20) },
  ],
  triggers: [
    // station
    { when: { enter: [23, 47, 29, 50] }, delay: 0.4, do: [{ spawn: 'relais' }] },
    { when: { switches: ['guichet'] }, do: [{ open: 'grille-quais' }, { say: 'La grille des quais se lève.' }] },
    { when: { switches: ['horloge'] }, do: [{ teleport: 'consigne', on: true }, { say: 'Quelque chose s\'est allumé quelque part…' }] },
    { id: 'quais', when: { enter: [32, 34, 57, 43] }, do: [{ power: false, zone: 'station', time: 7 }, { spawn: 'quais' }] },
    { when: { switches: ['manoeuvre'] }, do: [{ open: 'porte-rame', unlock: true }, { say: 'La rame est sous tension : les portes s\'ouvrent.' }] },
    // la rame : départ, trajet, arrivée à la station fantôme (les deux portes se rouvrent à l'arrivée)
    { id: 'depart', when: { enter: [37, 30, 49, 31] }, do: [{ close: 'porte-rame', lock: true }, { train: 'rame', on: true }, { power: false, zone: 'tunnels' },
      { say: 'Attention à la fermeture des portes !' }] },
    { when: { after: 'depart' }, delay: 4, do: [{ spawn: 'rame' }] },
    { when: { after: 'depart' }, delay: 16, do: [{ train: 'rame', on: false }, { open: 'sortie-rame', unlock: true }, { open: 'porte-rame', unlock: true },
      { say: 'Terminus. Tout le monde descend.' }, { shake: 0.2 }] },
    { when: { enter: [52, 28, 60, 31], after: 'depart' }, delay: 0.5, do: [{ spawn: 'fantome' }] },
    // tunnels
    { when: { switches: ['aiguillage'] }, do: [{ power: true, zone: 'tunnels' }, { open: 'cage', unlock: true }, { say: 'Courant rétabli. Une cage s\'est ouverte dans le dépôt.' }] },
    { when: { key: 'blue' }, delay: 0.6, do: [{ spawn: 'atelier' }] },
    // égouts
    { when: { switches: ['pompe', 'vanne'] }, do: [{ open: 'grille-collecteur' }, { say: 'La grille du collecteur se lève.' }] },
    { when: { key: 'red' }, delay: 1.0, do: [{ spawn: 'nid' }, { say: 'Quelque chose remonte des égouts…' }] },
    // centrale
    { when: { enter: [20, 21, 26, 26] }, delay: 0.3, do: [{ power: false, zone: 'centrale', time: 10 }] },
    { when: { switches: ['turbines', 'refroidissement'] }, do: [{ open: 'entree-turbines' }, { say: 'Salle des turbines déverrouillée.' }] },
    // objectif facultatif : les trois sirènes
    { when: { switches: ['sirene-quais'] }, do: [{ say: 'Une sirène de moins.' }] },
    { when: { switches: ['sirene-depot'] }, do: [{ say: 'Une sirène de moins.' }] },
    { when: { switches: ['sirene-turbines'] }, do: [{ say: 'Une sirène de moins.' }] },
    { id: 'sirenes', when: { switches: ['sirene-quais', 'sirene-depot', 'sirene-turbines'] }, delay: 0.5, do: [{ say: 'Les trois sirènes sont muettes !' }, { sound: 'secret' }] },
  ],
  lights,
  props: [...robots, ...decor],
};
