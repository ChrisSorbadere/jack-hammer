// Niveau 4 — Vaisseau-mère : soute, couloirs de l'équipage, salle des machines, pont de commandement et arène.
// ⚠️ Solution et secrets : docs/spoilers/niveau-4.md (ne pas décrire à Chris).
// Grille 80 × 60 cases de 2 m, dessinée par rectangles (fill) sur un fond de murs ; i = colonne, j = ligne (nord = haut).
// Tout est fermé (un vaisseau) : chaque case a un plafond, le jetpack ne permet aucun survol.
import { robot } from '../robots.js';

const W = 80, H = 60;
const X = i => i * 2 + 1;                 // centre d'une case (en mètres)

// --- Légende (garde-fou : une lettre ne peut être définie qu'une fois) ---
const legend = {};
const add = (ch, spec) => { if (legend[ch]) throw new Error('lettre de légende en double : ' + ch); legend[ch] = spec; };

// Murs pleins
add('R', { solid: true, top: 14, wallTex: 'metal_plate_03.jpg' });            // coque
add('B', { solid: true, top: 12, wallTex: 'rust_coarse_01.jpg' });            // soute
add('#', { solid: true, top: 12, wallTex: 'metal_plate_02.jpg' });            // couloirs de l'équipage
add('M', { solid: true, top: 14, wallTex: 'rusty_metal_sheet.jpg' });         // machines
add('Y', { solid: true, top: 16, wallTex: 'blue_metal_plate.jpg' });          // pont
add('K', { solid: true, top: 10, wallTex: 'painted_metal_shutter.jpg' });     // conteneurs empilés
add('Q', { solid: true, top: 10, wallTex: 'corrugated_iron_02.jpg' });        // conteneurs empilés (autre série)
add('O', { solid: true, top: 12, wallTex: 'green_metal_rust.jpg' });          // cœur du réacteur
add('|', { solid: true, top: 14, wallTex: 'metal_plate_02.jpg' });            // piliers de l'arène
add('%', { solid: true, top: 14, wallTex: 'crack:rusty_metal_sheet.jpg', breakable: { floor: 0, ceil: 3.0 } });

// Soute
add('a', { zone: 'soute', floor: 0, ceil: 10, floorTex: 'hangar_concrete_floor.jpg' });                      // soute
add('p', { zone: 'soute', floor: 3.6, ceil: 10, floorTex: 'metal_grate_rusty.jpg', stepTex: 'rust_coarse_01.jpg' });   // passerelle
add('b', { furnish: 'office', innerWall: 'grey_plaster.jpg', zone: 'soute', floor: 3.6, ceil: 6.4, floorTex: 'rubber_tiles.jpg' });   // poste du quartier-maître
add('e', { zone: 'soute', floor: 3.6, ceil: 6.0, door: { id: 'porte-poste', locked: true } });
add('t', { furnish: 'storage', furnishProps: false, zone: 'soute', floor: 0, ceil: 5, floorTex: 'concrete_tiles.jpg' });   // salle de tri (butin)
add('f', { zone: 'soute', fake: true, floor: 0, top: 10, wallTex: 'painted_metal_shutter.jpg', floorTex: 'planks.png' });
add('F', { zone: 'soute', floor: 0, ceil: 2.6, floorTex: 'planks.png', secret: true });                     // planque du docker
add('G', { zone: 'soute', floor: 0, ceil: 3.2, door: { id: 'sas-soute', locked: true } });
add('y', { zone: 'soute', floor: 0, ceil: 3.2, floorTex: 'metal_plate.jpg' });                              // sas
add('H', { zone: 'soute', floor: 0, ceil: 3.2, door: { id: 'sas-interieur', locked: true } });

// Couloirs de l'équipage
add('c', { zone: 'couloirs', floor: 0, ceil: 3.6, floorTex: 'rubber_tiles.jpg' });                           // coursives
add('d', { zone: 'couloirs', floor: 0, ceil: 2.8, door: {} });
add('n', { furnish: 'cafe', innerWall: 'painted_plaster_wall.jpg', zone: 'couloirs', floor: 0, ceil: 3.4, floorTex: 'checkered_pavement_tiles.jpg' });   // cantine
add('u', { furnish: 'kitchen', innerWall: 'marble_tiles.jpg', zone: 'couloirs', floor: 0, ceil: 3.0, floorTex: 'worn_tile_floor.jpg' });   // cuisine
add('j', { zone: 'couloirs', floor: 0, ceil: 2.6, door: { secret: true } });
add('S', { furnish: 'storage', zone: 'couloirs', floor: 0, ceil: 2.6, floorTex: 'planks.png', secret: true });   // garde-manger
add('w', { furnish: 'bathroom', innerWall: 'marble_tiles.jpg', zone: 'couloirs', floor: 0, ceil: 3.0, floorTex: 'large_floor_tiles_02.jpg' });   // toilettes
add('g', { furnish: 'office', innerWall: 'grey_plaster.jpg', zone: 'couloirs', floor: 0, ceil: 3.2, floorTex: 'rubber_tiles.jpg' });   // poste de garde
add('Z', { zone: 'couloirs', floor: 0, ceil: 2.8, door: { id: 'cellules', locked: true } });
add('z', { zone: 'couloirs', floor: 0, ceil: 3.0, floorTex: 'dirty_concrete.jpg', wallTex: 'metal_grate_rusty.jpg' });   // bloc des cellules
add('m', { furnish: 'bathroom', furnishProps: false, innerWall: 'plastered_wall_02.jpg', zone: 'couloirs', floor: 0, ceil: 3.2, floorTex: 'square_tiles.jpg' });   // infirmerie
add('l', { furnish: 'living', innerWall: 'wooden_panels.jpg', zone: 'couloirs', floor: 0, ceil: 3.2, floorTex: 'dirty_carpet.jpg' });   // salle de loisirs
add('r', { furnish: 'living', furnishProps: false, innerWall: 'painted_plaster_wall.jpg', zone: 'couloirs', floor: 0, ceil: 3.0, floorTex: 'laminate_floor_02.jpg' });   // dortoir
add('~', { zone: 'couloirs', floor: 0, ceil: 0.8, floorTex: 'metal.png', ceilTex: 'metal.png', wallTex: 'metal_wall.png' });   // conduit
add('C', { zone: 'couloirs', floor: 0, ceil: 2.6, floorTex: 'metal_plate.jpg', secret: true });              // capsule cachée
add('X', { zone: 'machines', floor: 0, ceil: 3.0, door: { key: 'blue' } });

// Machines
add('k', { zone: 'machines', floor: 0, ceil: 3.6, floorTex: 'metal_grate_rusty.jpg' });                     // couloirs d'accès
add('h', { zone: 'machines', floor: 0, ceil: 12, floorTex: 'metal_plate.jpg' });                            // salle du réacteur
add('W', { zone: 'machines', floor: -2.6, water: 2.6, ceil: 12, floorTex: 'green_metal_rust.jpg' });        // bassin de refroidissement
add('N', { zone: 'machines', floor: -2.6, water: 2.6, ceil: -0.8, floorTex: 'green_metal_rust.jpg' });      // tunnel noyé
add('x', { zone: 'machines', floor: -2.6, water: 2.6, ceil: 4, floorTex: 'green_metal_rust.jpg' });         // chambre noyée
add('A', { zone: 'machines', floor: -2.6, water: 2.6, ceil: -0.8, floorTex: 'green_metal_rust.jpg', secret: true });   // alcôve noyée
add('s', { furnish: 'storage', zone: 'machines', floor: 0, ceil: 3.4, floorTex: 'concrete_floor_worn_001.jpg' });   // salle des pompes
add('U', { zone: 'machines', floor: 0, ceil: 2.8, door: { id: 'porte-pompes', locked: true } });
add('T', { zone: 'machines', floor: 0, ceil: 5, floorTex: 'toxic_sludge.jpg', hazard: 'toxic' });           // fuite de plasma
add('o', { furnish: 'office', innerWall: 'grey_plaster.jpg', zone: 'machines', floor: 0, ceil: 3.4, floorTex: 'rubber_tiles.jpg' });   // salle de contrôle
add('q', { furnish: 'kitchen', innerWall: 'painted_brick.jpg', zone: 'machines', floor: 0, ceil: 3.0, floorTex: 'worn_tile_floor.jpg' });   // salle de pause
add('E', { furnish: 'storage', zone: 'machines', floor: 0, ceil: 3.0, floorTex: 'planks.png', secret: true });   // réserve des mécaniciens
add('9', { furnish: 'storage', zone: 'machines', floor: 0, ceil: 3.0, floorTex: 'metal_plate.jpg', secret: true });   // capsule de sauvetage
add('+', { zone: 'machines', floor: 0, ceil: 2.8, door: {} });

// Pont de commandement et arène
add('J', { zone: 'pont', floor: 0, ceil: 3.4, door: { id: 'porte-pont', locked: true } });
add('L', { zone: 'pont', floor: 0, ceil: 3.4, door: { id: 'porte-ouest', locked: true } });
add('v', { zone: 'pont', floor: 0, ceil: 4.5, floorTex: 'terrazzo_tiles.jpg' });                             // coursive du pont
add('-', { zone: 'pont', floor: 0, ceil: 2.8, door: {} });
add('6', { furnish: 'office', innerWall: 'grey_plaster.jpg', zone: 'pont', floor: 0, ceil: 3.4, floorTex: 'laminate_floor_02.jpg' });   // salle des cartes
add('i', { furnish: 'living', innerWall: 'wooden_panels.jpg', zone: 'pont', floor: 0, ceil: 3.4, floorTex: 'herringbone_parquet.jpg' });   // salon du commandant
add('^', { zone: 'pont', floor: 0, ceil: 2.8, door: { id: 'armurerie', locked: true } });
add('V', { zone: 'pont', floor: 0, ceil: 2.8, floorTex: 'metal_plate_02.jpg', secret: true });               // armurerie du commandant
add('7', { zone: 'pont', floor: 0, ceil: 10, floorTex: 'marble_01.jpg' });                                   // salle des trophées
add('8', { zone: 'pont', floor: 4.4, ceil: 10, floorTex: 'metal_plate.jpg', stepTex: 'blue_metal_plate.jpg' });   // galerie
add('!', { zone: 'pont', floor: 0, ceil: 4, door: { id: 'porte-rouge', key: 'red' } });
add('=', { zone: 'pont', floor: 0, ceil: 14, floorTex: 'hangar_concrete_floor.jpg' });                       // arène
add(':', { zone: 'pont', floor: 2.4, ceil: 14, floorTex: 'metal_plate.jpg', stepTex: 'metal_plate_02.jpg' });   // plate-forme de l'arène
add('>', { zone: 'pont', floor: 0, ceil: 3.0, door: { id: 'sas-sortie', locked: true } });
add('$', { zone: 'pont', floor: 0, ceil: 3.0, floorTex: 'metal.png', exit: true });                          // sas de sortie

// --- Plan ---
const grid = Array.from({ length: H }, () => Array(W).fill('R'));
const fill = (ch, i0, j0, i1 = i0, j1 = j0) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j][i] = ch; };

// blocs de murs par zone (la face d'un mur prend la texture de la case pleine qui la porte)
fill('#', 1, 1, 40, 30);        // couloirs
fill('B', 1, 31, 40, 58);       // soute
fill('Y', 41, 1, 78, 29);       // pont
fill('M', 41, 30, 78, 58);      // machines

// --- Soute ---
fill('a', 3, 38, 26, 56);                                   // soute
fill('K', 3, 41, 5, 43); fill('Q', 8, 41, 9, 47); fill('K', 12, 41, 17, 42); fill('K', 12, 45, 13, 52);   // conteneurs
fill('Q', 16, 46, 21, 47); fill('Q', 17, 51, 21, 52); fill('K', 23, 51, 26, 56);
fill('F', 24, 53, 26, 55); fill('f', 23, 54);               // faux mur → planque du docker
fill('p', 3, 36, 12, 37);                                   // passerelle (échelle au sud)
fill('b', 3, 32, 9, 34); fill('e', 6, 35);                  // poste du quartier-maître
fill('t', 29, 41, 37, 55); fill('a', 27, 47, 28, 49);       // salle de tri
fill('a', 19, 36, 23, 37); fill('G', 20, 35, 22, 35); fill('y', 20, 32, 22, 34); fill('H', 20, 31, 22, 31);   // sas

// --- Couloirs ---
fill('c', 3, 28, 40, 30); fill('c', 18, 7, 20, 27); fill('c', 18, 4, 40, 6);   // coursives sud, centrale, nord
fill('z', 3, 2, 15, 4); for (const i of [6, 9, 12]) fill('#', i, 2, i, 3);    // bloc des cellules
fill('Z', 12, 5);
fill('g', 9, 6, 16, 12); fill('d', 17, 9);                  // poste de garde
fill('u', 4, 14, 9, 17); fill('d', 6, 18);                  // cuisine
fill('j', 3, 15); fill('S', 1, 13, 2, 16);                  // mur coulissant → garde-manger
fill('w', 11, 14, 16, 17); fill('d', 17, 16);               // toilettes
fill('n', 3, 19, 12, 26); fill('d', 8, 27);                 // cantine
fill('m', 22, 19, 30, 26); fill('d', 26, 27);               // infirmerie
fill('l', 32, 19, 39, 26); fill('d', 35, 27);               // salle de loisirs
fill('r', 22, 8, 30, 16); fill('d', 21, 12);                // dortoir
fill('~', 31, 11, 32, 11); fill('C', 33, 9, 38, 14);        // conduit → capsule cachée
fill('X', 41, 28, 41, 30);                                  // porte bleue
fill('L', 41, 4, 41, 6);                                    // porte ouest du pont

// --- Machines ---
fill('k', 42, 28, 44, 38);                                  // couloir d'accès
fill('h', 45, 36, 70, 49);                                  // salle du réacteur
fill('O', 55, 40, 59, 44);                                  // cœur du réacteur
fill('W', 46, 50, 58, 55);                                  // bassin de refroidissement
fill('A', 44, 53, 45, 53);                                  // alcôve noyée
fill('N', 59, 53, 60, 53); fill('x', 61, 51, 64, 55);       // tunnel noyé, chambre noyée
fill('s', 65, 51, 70, 56); fill('U', 68, 50);               // salle des pompes
fill('T', 72, 36, 77, 48); fill('+', 71, 42);               // fuite de plasma
fill('o', 49, 31, 55, 34); fill('+', 52, 35);               // salle de contrôle
fill('q', 57, 31, 62, 34); fill('+', 59, 35);               // salle de pause
fill('%', 63, 32); fill('E', 64, 31, 68, 34);               // mur fissuré → réserve des mécaniciens
fill('9', 73, 51, 77, 56);                                  // capsule de sauvetage (téléporteur)
fill('k', 46, 30, 47, 35); fill('J', 46, 29, 47, 29);       // vers le pont

// --- Pont ---
fill('v', 46, 4, 49, 28);                                   // coursive du pont
fill('v', 42, 4, 45, 6);                                    // passage ouest
fill('6', 51, 13, 58, 19); fill('-', 50, 16);               // salle des cartes
fill('i', 51, 22, 58, 28); fill('-', 50, 25);               // salon du commandant
fill('^', 59, 25); fill('V', 60, 23, 62, 27);               // armurerie (interrupteur caché)
fill('7', 51, 4, 62, 10); fill('v', 50, 6, 50, 8);          // salle des trophées
fill('8', 51, 2, 62, 3);                                    // galerie
fill('!', 63, 7, 63, 8);                                    // porte rouge
fill('=', 64, 3, 77, 27);                                   // arène
for (const [i, j] of [[67, 9], [74, 9], [67, 17], [74, 17]]) fill('|', i, j, i + 1, j + 1);   // piliers
fill(':', 74, 23, 77, 27);                                  // plate-forme
fill('>', 70, 2, 72, 2); fill('$', 69, 1, 73, 1);           // sas de sortie

const rows = grid.map(r => r.join(''));

// --- Décalques (images de Chris, assets/decor) ---
// murs : nord z = 2·j0 (rot 0), sud z = 2·(j1+1) (π), ouest x = 2·i0 (π/2), est x = 2·(i1+1) (-π/2) ; y : hauteur au-dessus du sol de la pièce
const RATIO = { aff_burger2: 0.599, aff_chat2: 0.766, aff_curfew2: 0.638, aff_curfew3: 0.766, aff_defense2: 0.766, aff_energie: 0.659,
  aff_invasion: 0.656, aff_resistance: 0.667, aff_securite: 0.656, aff_solidarite: 0.661, aff_spatial: 0.664, aff_steel2: 0.635, aff_steel3: 0.764,
  aff_ville: 0.661, aff_volt2: 0.635, aff_volt3: 0.762, aff_voyage: 0.664, aff_vr: 0.661,
  graf_jack: 3.094, graf_jack2: 1.16, graf_robots: 3.141, graf_robots2: 1.23,
  barometre: 0.393, horloge: 1.006, horloge_bois: 1.006, int_aeration: 1.004, int_armoire: 0.609, int_cloison: 1.057, int_ecran: 1.523,
  int_exit: 1.689, int_extincteur: 0.461, int_guichet: 0.918, int_hublot: 1.0, int_radiateur: 1.104, int_verriere: 1.0,
  pos_anatomie: 0.785, pos_arcade: 0.734, pos_calendrier: 0.648, pos_carte: 1.244, pos_concert: 0.754, pos_evacuation: 1.332, pos_film: 0.74,
  pos_groupe: 0.76, pos_menu: 0.736, pos_securite: 0.723, pos_success: 0.92, pos_voyage: 0.752,
  tab_abstrait2: 1, tab_foret: 1.207, tab_liege: 1.332, tab_liege2: 1, tab_montagne: 1.266, tab_photo_ville: 1.209, tab_planning: 1.35,
  tab_pont: 1.969, tab_portrait_homme: 0.84, tab_tableau_blanc: 1.35, tap_kilim: 1.955,
  mag_bouteilles: 1.162, mag_chips: 0.734, mag_conserves: 0.92, mag_flechettes: 1.402, mag_frigo_boissons: 0.857, mag_happy_hour: 0.746,
  mag_journaux: 0.861, mag_mur_impacts: 1.047, mag_neon_cocktails: 1.779, mag_promos: 1.373, mag_rayon_pille: 1.023, mag_tireuses: 1.545, miroir_bar: 0.742 };
const LIT = new Set(['int_exit', 'mag_neon_cocktails', 'mag_frigo_boissons', 'mag_bouteilles', 'int_ecran']);
const decals = [];
const deco = (tex, x, z, rot, y, h) => decals.push({ x, z, y, w: +(h * RATIO[tex]).toFixed(3), h, rot, tex: tex + '.webp', inner: true, ...(LIT.has(tex) ? { lit: true } : {}) });
const flat = (tex, x, z, rot, y, h) => decals.push({ x, z, y, w: +(h * RATIO[tex]).toFixed(3), h, rot, tex: tex + '.webp', ...(LIT.has(tex) ? { lit: true } : {}) });
const [Nw, Sw, Ww, Ew] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

// Soute (x 6-54, z 76-114, 10 m sous plafond) : affiches arrachées aux villes, consignes humaines collées par les robots
flat('aff_invasion', 6, 100, Ww, 2.4, 2.2); flat('aff_curfew3', 6, 110, Ww, 2.0, 1.8); flat('graf_robots', 26, 114, Sw, 1.6, 1.4);
deco('pos_evacuation', 10, 114, Sw, 1.8, 0.9); deco('int_extincteur', 54, 80, Ew, 0.8, 0.6); flat('aff_steel3', 54, 101, Ew, 2.2, 2.0);
flat('aff_ville', 31, 86, Nw, 2.2, 2.0); flat('aff_defense2', 44, 94, Ww, 2.2, 1.8); deco('int_exit', 50, 76, Nw, 2.6, 0.4);
flat('graf_jack', 26, 82, Sw, 1.4, 1.1); deco('pos_securite', 32, 94, Ew, 1.7, 0.9);
// passerelle (x 6-26, z 72-76) et poste du quartier-maître (x 6-20, z 64-70, sol 3,6 m)
deco('int_extincteur', 20, 72, Nw, 0.8, 0.6); deco('pos_securite', 8.6, 72, Nw, 1.6, 0.8);
deco('tab_planning', 15, 64, Nw, 1.6, 0.8); deco('int_ecran', 20, 66, Ew, 1.6, 0.7); deco('pos_calendrier', 6, 66.6, Ww, 1.5, 0.7);
// salle de tri (x 58-76, z 82-112)
deco('mag_promos', 66, 82, Nw, 2.6, 0.7); deco('pos_arcade', 76, 96, Ew, 1.7, 1.0); deco('tab_photo_ville', 58, 88, Ww, 1.7, 0.9);
deco('pos_voyage', 58, 106, Ww, 1.7, 1.0); deco('mag_mur_impacts', 72, 112, Sw, 1.6, 1.1); deco('int_aeration', 76, 104, Ew, 3.6, 0.8);
// planque du docker (x 48-54, z 106-112)
deco('pos_film', 51, 106, Nw, 1.4, 0.8);
// sas (x 40-46, z 64-70)
deco('int_exit', 40, 66, Ww, 2.4, 0.35); deco('pos_evacuation', 46, 67, Ew, 1.7, 0.6);

// Couloirs — coursive sud (x 6-82, z 56-62), centrale (x 36-42, z 14-56), nord (x 36-82, z 8-14)
flat('aff_resistance', 30, 62, Sw, 1.6, 1.4); flat('aff_solidarite', 62, 62, Sw, 1.6, 1.4); deco('int_exit', 6, 59, Ww, 2.4, 0.4);
deco('pos_evacuation', 46, 56, Nw, 1.8, 0.6); deco('int_extincteur', 80, 62, Sw, 0.8, 0.5); flat('graf_robots2', 76, 56, Nw, 1.3, 1.1);
deco('pos_securite', 36, 40, Ww, 1.7, 0.8); deco('int_hublot', 42, 22, Ew, 1.7, 0.8); flat('aff_securite', 42, 46, Ew, 1.6, 1.4);
deco('int_hublot', 56, 8, Nw, 1.7, 0.9); deco('int_hublot', 66, 8, Nw, 1.7, 0.9); flat('aff_spatial', 74, 14, Sw, 1.6, 1.4);
deco('int_exit', 60, 14, Sw, 2.6, 0.4);
// bloc des cellules (x 6-32, z 4-10), poste de garde (x 18-34, z 12-26)
deco('mag_mur_impacts', 10, 10, Sw, 1.4, 0.9); deco('pos_securite', 30, 10, Sw, 1.6, 0.8); deco('int_cloison', 15, 4, Nw, 1.3, 1.1);
deco('tab_liege', 28, 12, Nw, 1.7, 0.8); deco('pos_carte', 18, 20, Ww, 1.7, 0.9); deco('horloge', 26, 26, Sw, 2.4, 0.45);
// cuisine (x 8-20, z 28-36), garde-manger (x 2-6, z 26-34), toilettes (x 22-34, z 28-36)
deco('pos_calendrier', 8, 33.4, Ww, 1.6, 0.7); deco('int_extincteur', 20, 30, Ew, 0.8, 0.5);
deco('mag_conserves', 2, 29, Ww, 1.0, 1.8);
deco('pos_film', 22, 32, Ww, 1.6, 0.8); deco('int_aeration', 34, 30, Ew, 2.3, 0.45);
// cantine (x 6-26, z 38-54)
deco('pos_menu', 20, 38, Nw, 1.7, 1.0); deco('tab_photo_ville', 6, 46, Ww, 1.7, 0.9); deco('horloge_bois', 26, 44, Ew, 2.3, 0.5); deco('mag_happy_hour', 26, 50, Ew, 1.6, 0.9);
// infirmerie (x 44-62, z 38-54), salle de loisirs (x 64-80, z 38-54)
deco('pos_anatomie', 50, 38, Nw, 1.7, 1.0); deco('int_armoire', 62, 44, Ew, 1.1, 1.3); deco('pos_securite', 44, 48, Ww, 1.6, 0.8);
deco('pos_concert', 68, 38, Nw, 1.7, 1.0); deco('pos_groupe', 80, 44, Ew, 1.6, 0.9); deco('mag_flechettes', 64, 46, Ww, 1.6, 0.8);
// dortoir (x 44-62, z 16-34), capsule cachée (x 66-78, z 18-30)
deco('tab_foret', 52, 16, Nw, 1.7, 0.8); deco('tab_montagne', 62, 30, Ew, 1.6, 0.7); deco('pos_voyage', 44, 30, Ww, 1.6, 0.8);
deco('int_hublot', 72, 18, Nw, 1.5, 0.8); deco('pos_success', 78, 24, Ew, 1.5, 0.8);

// Machines — couloir d'accès (x 84-90, z 56-78), salle du réacteur (x 90-142, z 72-100, 12 m)
deco('int_exit', 84, 64, Ww, 2.4, 0.4); deco('pos_evacuation', 90, 62, Ew, 1.6, 0.6);
flat('aff_energie', 99, 72, Nw, 3.0, 2.4); flat('aff_volt3', 142, 90, Ew, 2.6, 2.2); deco('int_ecran', 128, 72, Nw, 2.6, 1.0);
deco('pos_securite', 90, 84, Ww, 1.8, 1.0); deco('int_extincteur', 142, 78, Ew, 0.8, 0.6); flat('aff_volt2', 142, 96, Ew, 2.2, 1.6);
// bassin (x 92-118, z 100-112, sol -2,6 m), chambre noyée (x 122-130, z 102-112), salle des pompes (x 130-142, z 102-114)
deco('pos_securite', 104, 112, Sw, 4.4, 0.9); deco('int_aeration', 126, 102, Nw, 4.4, 0.6);
deco('tab_planning', 134, 114, Sw, 1.7, 0.8); deco('int_armoire', 142, 106, Ew, 1.1, 1.3);
// fuite de plasma (x 144-156, z 72-98)
deco('pos_evacuation', 150, 72, Nw, 2.4, 0.9); deco('pos_securite', 156, 92, Ew, 1.8, 1.0);
// salle de contrôle (x 98-112, z 62-70), salle de pause (x 114-126, z 62-70), réserve (x 128-138, z 62-70)
deco('int_ecran', 101, 62, Nw, 1.9, 0.8); deco('tab_tableau_blanc', 112, 65, Ew, 1.7, 0.9);
deco('pos_calendrier', 117, 62, Nw, 1.6, 0.7); deco('tab_liege2', 114, 66, Ww, 1.6, 0.8);
deco('pos_groupe', 136, 62, Nw, 1.5, 0.8);
// capsule de sauvetage (x 146-156, z 102-114)
deco('int_hublot', 150, 102, Nw, 1.6, 0.8); deco('pos_voyage', 156, 110, Ew, 1.5, 0.8);

// Pont — coursive (x 92-100, z 8-58), passage ouest (x 84-92, z 8-14)
deco('int_hublot', 92, 34, Ww, 1.9, 1.0); deco('int_hublot', 92, 44, Ww, 1.9, 1.0); flat('aff_spatial', 100, 38, Ew, 2.2, 1.8);
deco('pos_securite', 100, 54, Ew, 1.8, 0.9); deco('int_exit', 86, 14, Sw, 2.6, 0.4);
// salle des cartes (x 102-118, z 26-40)
deco('pos_carte', 107, 26, Nw, 1.7, 1.2); deco('tab_tableau_blanc', 118, 32, Ew, 1.7, 0.9); deco('int_ecran', 110, 40, Sw, 1.9, 0.8);
// salon du commandant (x 102-118, z 44-58)
deco('tab_portrait_homme', 108, 44, Nw, 1.7, 1.0); deco('tap_kilim', 110, 58, Sw, 1.6, 0.7); deco('tab_pont', 102, 47, Ww, 1.8, 0.6);
// armurerie (x 120-126, z 46-56)
deco('int_armoire', 126, 50, Ew, 1.0, 1.3);
// salle des trophées (x 102-126, z 8-22, 10 m), galerie (z 4-8, sol 4,4 m)
flat('aff_voyage', 112, 22, Sw, 2.2, 2.0); flat('aff_vr', 122, 22, Sw, 2.2, 2.0); deco('tab_abstrait2', 126, 11, Ew, 2.0, 1.2);
deco('tab_photo_ville', 112, 4, Nw, 1.6, 1.0); deco('pos_film', 120, 4, Nw, 1.5, 0.9);
// arène (x 128-156, z 6-56, 14 m)
flat('aff_invasion', 128, 30, Ww, 4.0, 3.0); flat('aff_defense2', 156, 32, Ew, 4.0, 3.0); flat('graf_robots', 142, 56, Sw, 2.0, 1.6);
deco('int_exit', 143, 6, Nw, 3.6, 0.5); flat('graf_jack2', 156, 14, Ew, 1.8, 1.4); deco('pos_securite', 132, 6, Nw, 2.0, 1.0); deco('pos_securite', 156, 50, Ew, 1.6, 0.9);   // plate-forme

// --- Robots ---
const quad = (name, i, j, rot, enemy, extra = {}) => [name, 'assets/scifi/quadshell.json', enemy.type === 'crawler' ? 0.7 : 1.5, X(i), X(j), rot, 0.7,
  { anim: enemy.type === 'crawler' ? 'Look' : 'Idle', ...(enemy.type === 'crawler' ? { tint: 0xff7060, glow: 0xff3020 } : {}), ...extra, enemy }];
const soldier = (name, i, j, rot, more = {}) => quad(name, i, j, rot, { health: 60, type: 'soldier', ...more });
const crawler = (name, i, j, rot, more = {}) => quad('rampant-' + name, i, j, rot, { health: 20, type: 'crawler', ...more });   // « rampant » : éclats rouges
const kamikaze = (name, i, j, rot, more = {}) => [name, 'assets/scifi/quadshell.json', 0.6, X(i), X(j), rot, 0.7, { anim: 'Look', tint: 0xffc840, glow: 0xff8a00, enemy: { health: 15, type: 'kamikaze', ...more } }];
const shield = (name, i, j, rot, more = {}) => quad(name, i, j, rot, { health: 80, type: 'shield', ...more }, { tint: 0xa8bcd8 });
const medic = (name, i, j, fly, more = {}) => [name, 'assets/scifi/drone.json', 0.9, X(i), X(j), 0, 0.8, { anim: 'Idle', fly, tint: 0x80ffa0, glow: 0x20ff60, enemy: { health: 35, type: 'medic', ...more } }];
const drone = (name, i, j, fly, more = {}) => [name, 'assets/scifi/drone.json', 0.9, X(i), X(j), 0, 0.8, { anim: 'Idle', fly, enemy: { health: 30, type: 'drone', ...more } }];
const brute = (name, i, j, rot, h = 2.6, more = {}) => [name, 'assets/scifi/trilobite.json', h, X(i), X(j), rot, 0.7, { anim: 'Idle', enemy: { health: 220, type: 'brute', ...more } }];
const R = (id, name, i, j, rot, more = {}) => robot(id, name, X(i), X(j), rot, more);   // robots animés Quaternius (T56)
const E = -Math.PI / 2, Wd = Math.PI / 2, S = Math.PI, N = 0;   // orientations (vers l'est, l'ouest, le sud, le nord)

const robots = [
  // soute
  crawler('soute1', 10, 39, S),
  crawler('soute2', 15, 49, E),
  R('cyberWalker', 'soute-marcheur', 22, 44, Wd),
  soldier('soute-soldat', 25, 39, S),
  R('cyberGunner', 'soute-tireur', 6, 49, E),
  brute('soute-brute', 20, 55, Wd, 2.4, { skill: 'brutal' }),
  soldier('tri-soldat', 34, 44, S),
  shield('tri-bouclier', 31, 52, N),
  R('cyberWalker', 'tri1', 36, 53, Wd, { group: 'tri', hidden: true }),
  crawler('tri2', 30, 42, S, { group: 'tri', hidden: true }),
  crawler('conteneurs1', 10, 52, N, { group: 'conteneurs', hidden: true }),
  kamikaze('conteneurs2', 18, 49, N, { group: 'conteneurs', hidden: true }),
  R('cyberWalker', 'conteneurs3', 24, 47, N, { group: 'conteneurs', hidden: true }),
  soldier('poste-soldat', 8, 33, Wd, { skill: 'normal' }),

  // couloirs
  crawler('accueil1', 30, 29, Wd, { group: 'accueil', hidden: true }),
  crawler('accueil2', 12, 29, E, { group: 'accueil', hidden: true }),
  R('cyberGunner', 'coursive-tireur', 38, 29, Wd),
  shield('cantine-bouclier', 10, 22, S),
  crawler('cantine', 5, 24, E),
  R('cyberWalker', 'cuisine-marcheur', 8, 16, Wd),
  crawler('toilettes', 15, 15, Wd),
  R('cyberMedic', 'infirmerie-reparateur', 26, 22, S),
  soldier('infirmerie-soldat', 24, 24, E),
  R('cyberGunner', 'loisirs-tireur', 36, 21, S, { skill: 'normal' }),
  kamikaze('dortoir1', 28, 10, Wd, { skill: 'normal' }),
  kamikaze('dortoir2', 24, 14, E, { skill: 'brutal' }),
  R('mechLeela', 'geole-chef', 12, 9, E, { squad: 'geole', leader: true, group: 'geoliers', health: 130 }),
  R('cyberGunner', 'geole-tireur', 14, 11, E, { squad: 'geole', group: 'geoliers' }),
  soldier('geole-soldat', 10, 7, E, { squad: 'geole', group: 'geoliers' }),
  R('cyberWalker', 'evades1', 7, 4, E, { group: 'evades', hidden: true }),
  R('cyberWalker', 'evades2', 13, 4, Wd, { group: 'evades', hidden: true }),
  crawler('evades3', 10, 4, S, { group: 'evades', hidden: true }),
  soldier('nord-soldat', 30, 5, Wd),
  drone('nord-drone', 36, 5, 2.0),

  // machines
  crawler('acces', 43, 31, S),
  R('mechStan', 'machines-chef', 50, 44, E, { squad: 'machines', leader: true, health: 140 }),
  R('cyberGunner', 'machines-tireur', 63, 38, Wd, { squad: 'machines' }),
  shield('machines-bouclier', 62, 46, Wd, { squad: 'machines' }),
  R('cyberMedic', 'machines-reparateur', 52, 38, S),
  R('cyberCrusher', 'bassin-ecraseur', 66, 48, Wd),
  soldier('controle-soldat', 54, 32, Wd),
  R('cyberWalker', 'pause-marcheur', 61, 33, Wd),
  R('cyberHeavy', 'fuite-lourd', 75, 40, Wd),
  kamikaze('fuite1', 73, 46, N, { group: 'fuite', hidden: true }),
  kamikaze('fuite2', 76, 37, S, { group: 'fuite', hidden: true }),
  crawler('pompes', 69, 55, Wd),
  R('cyberWalker', 'surchauffe1', 48, 40, E, { group: 'surchauffe', hidden: true }),
  R('cyberWalker', 'surchauffe2', 64, 42, Wd, { group: 'surchauffe', hidden: true }),
  kamikaze('surchauffe3', 52, 48, N, { group: 'surchauffe', hidden: true }),

  // pont
  R('mechGeorge', 'pont-chef', 48, 18, S, { squad: 'pont', leader: true, health: 150 }),
  R('cyberGunner', 'pont-tireur', 47, 12, S, { squad: 'pont' }),
  soldier('pont-soldat', 48, 22, N, { squad: 'pont' }),
  shield('cartes-bouclier', 55, 15, S),
  R('cyberWalker', 'salon-marcheur', 56, 26, Wd),
  R('cyberHeavy', 'trophees-lourd', 58, 8, Wd, { skill: 'normal' }),
  drone('trophees-drone', 54, 7, 3.0),
  kamikaze('trophees1', 53, 9, N, { group: 'trophees', hidden: true }),
  kamikaze('trophees2', 60, 6, S, { group: 'trophees', hidden: true }),
  crawler('trophees3', 57, 10, N, { group: 'trophees', hidden: true }),
];
// arène : trois vagues, le Garde du commandant dans la dernière
const wave = (g, list) => list.map(([name, i, j, type, more = {}]) => {
  const e = { group: g, hidden: true, ...more };
  if (type === 'boss4') return R('mechMike', name, i, j, S, { type, health: 1000, h: 3.5, ...e });
  if (type === 'kamikaze') return kamikaze(name, i, j, S, e);
  if (type === 'shield') return shield(name, i, j, S, e);
  if (type === 'crawler') return crawler(name, i, j, S, e);
  return R(type, name, i, j, S, e);
});
robots.push(
  ...wave('a1', [['a1-tireur1', 66, 5, 'cyberGunner'], ['a1-tireur2', 76, 12, 'cyberGunner'], ['a1-marcheur1', 70, 14, 'cyberWalker'],
    ['a1-marcheur2', 71, 22, 'cyberWalker'], ['a1-rampant1', 65, 20, 'crawler'], ['a1-rampant2', 72, 6, 'crawler']]),
  ...wave('a2', [['a2-bouclier1', 70, 7, 'shield', { squad: 'a2', leader: true }], ['a2-bouclier2', 72, 20, 'shield', { squad: 'a2' }],
    ['a2-reparateur', 71, 12, 'cyberMedic'], ['a2-drone', 66, 14, 'cyberDrone'], ['a2-kamikaze1', 65, 25, 'kamikaze'], ['a2-kamikaze2', 77, 5, 'kamikaze']]),
  ...wave('a3', [['garde-du-commandant', 71, 13, 'boss4'], ['a3-mech1', 66, 6, 'mechStan', { squad: 'a3' }], ['a3-mech2', 76, 20, 'mechLeela', { squad: 'a3' }]]),
);

// --- Décor : [nom, modèle, hauteur, x, z, rotation, réduction de la boîte, options] ---
const F = 'assets/furniture/', U = 'assets/urban/', A = 'assets/arcade/', MK = 'assets/market/', SP = 'assets/space/', PR = 'assets/props/', CR = 'assets/cars/';
let n = 0;
const P = (path, h, x, z, rot = 0, shrink = 0.9, opt) => ['deco' + (n++), path, h, x, z, rot, shrink, ...(opt ? [opt] : [])];
const screen = color => ({ use: { screen: true, glow: color } });
const soda = { use: { heal: 10, max: 3, say: 'Alien vending machine. Still takes quarters.', empty: 'Plus rien dans la machine.' } };
const sink = { use: { heal: 5, max: 2, say: 'Recycled water. Don\'t ask.', empty: 'Plus d\'eau.' } };
const fridge = { use: { heal: 10, max: 2, say: 'Robots don\'t drink. More for me.', empty: 'Le frigo est vide.' } };
const coffee = { use: { heal: 5, max: 2, say: 'Space coffee. Tastes like jet fuel.', empty: 'Plus de café.' } };
const stolen = { use: { heal: 10, max: 3, say: 'So that\'s where the spaceport coffee machine went.', empty: 'Plus de café. Même volé.' } };
const desk = (x, z, color, rot = 0) => [
  P(F + 'desk.json', 0.78, x, z, rot), P(F + 'computerScreen.json', 0.45, x - Math.sin(rot) * 0.2, z - Math.cos(rot) * 0.2, rot, 0.9, { fly: 0.78, ...screen(color) }),
  P(F + 'chairDesk.json', 1.0, x + Math.sin(rot) * 0.9, z + Math.cos(rot) * 0.9, rot + Math.PI, 0.8)];
const decor = [
  // soute : caisses, fûts, palettes, un chariot ; rien de haut sous la passerelle
  P(PR + 'crate.json', 1.2, X(4), X(46), 0.2, 0.95), P(PR + 'crate.json', 1.2, X(15), X(44), -0.3, 0.95), P(PR + 'crate.json', 1.2, X(19), X(49), 0.1, 0.95),
  P(PR + 'crate.json', 1.0, X(25), X(42), 0.4), P(PR + 'crate.json', 1.2, X(10), X(50), -0.2, 0.95), P(PR + 'crate.json', 1.0, X(7), X(55), 0.3),
  P(SP + 'machine_barrelLarge.json', 2.0, X(25), X(49), 0, 0.85), P(U + 'pallet.json', 0.3, X(14), X(55)), P(U + 'pallet.json', 0.3, X(22), X(41)),
  P(U + 'truck-flat.json', 1.6, X(16), X(38), Math.PI / 2, 0.9), P(SP + 'rocket_fuelA.json', 1.0, X(3), X(51), 0, 0.85),
  // planque du docker (secret)
  P(F + 'cardboardBoxOpen.json', 0.6, X(26), X(53)), P(F + 'lampRoundFloor.json', 1.4, X(26) + 0.3, X(55) + 0.3),
  // poste du quartier-maître : bureau, écrans, machine à café
  ...desk(X(4), X(32) + 0.2, 0x40ff80), P(F + 'kitchenCabinet.json', 0.9, X(9), 64.6, 0, 0.9), P(F + 'kitchenCoffeeMachine.json', 0.4, X(9), 64.6, 0, 0.9, { fly: 0.9, ...coffee }),
  P(SP + 'machine_wireless.json', 1.4, X(9), X(34), 0, 0.85),
  // salle de tri : le butin des humains (canapé, arcade, distributeur, flipper, rayonnages, caddie), tapis roulants
  P(F + 'loungeSofa.json', 0.85, X(32), X(46), Math.PI / 2), P(F + 'tableCoffee.json', 0.5, X(33), X(46)),
  P(A + 'arcade-machine.json', 1.8, 75.4, X(42), -Math.PI / 2, 0.9, screen(0xff60c0)), P(A + 'vending-machine.json', 1.9, 75.4, X(50), -Math.PI / 2, 0.9, soda),
  P(A + 'pinball.json', 1.3, X(35), 110.6, 0, 0.9), P(MK + 'shelf-boxes.json', 1.8, X(30), 82.6, 0, 0.85), P(MK + 'shopping-cart.json', 1.0, X(36), X(47), 0.6, 0.8),
  P(SP + 'pipe_straight.json', 0.8, X(31), X(49), Math.PI / 2, 0.5), P(SP + 'pipe_straight.json', 0.8, X(34), X(49), Math.PI / 2, 0.5),
  P(F + 'televisionVintage.json', 0.6, X(29), X(54), Math.PI / 2, 0.9, screen(0x80c0ff)), P(F + 'cardboardBoxClosed.json', 0.6, X(37), X(54)),
  // sas : banc
  P(U + 'detail-bench.json', 0.8, 41, X(33), -Math.PI / 2),

  // coursives : poubelles, plantes
  P(F + 'trashcan.json', 0.6, 7, 61.4), P(F + 'pottedPlant.json', 1.4, 81.4, 56.6), P(F + 'trashcan.json', 0.6, 41.4, 15),
  // cantine : comptoir, tables, distributeur
  P(F + 'kitchenBar.json', 1.1, X(11), X(20), -Math.PI / 2), P(F + 'kitchenBar.json', 1.1, X(11), X(21), -Math.PI / 2),
  ...[[5, 21], [8, 21], [5, 25], [8, 25]].flatMap(([i, j]) => [P(F + 'tableRound.json', 0.8, X(i), X(j)), P(F + 'chair.json', 0.9, X(i), X(j) + 0.7, Math.PI), P(F + 'chair.json', 0.9, X(i), X(j) - 0.7, 0)]),
  P(A + 'vending-machine.json', 1.9, 25.4, X(24), -Math.PI / 2, 0.9, soda),
  // cuisine : frigo, plan de travail
  P(F + 'kitchenFridgeLarge.json', 2.0, X(9), 28.6, 0, 0.9, fridge), P(F + 'kitchenStove.json', 0.9, X(7), 28.6, 0, 0.9),
  // garde-manger (secret)
  P(F + 'cardboardBoxClosed.json', 0.6, X(1), X(13)), P(F + 'cardboardBoxOpen.json', 0.6, X(2), X(14)),
  // toilettes : WC, lavabos sous le miroir
  P(F + 'toilet.json', 0.8, 33.4, X(16), Math.PI, 0.9, { use: { heal: 5, max: 2, say: 'Even aliens need a toilet. Apparently.', empty: 'Ça suffit comme ça.' } }),
  P(F + 'bathroomSink.json', 0.9, 26.2, 28.4, 0, 0.9, sink), P(F + 'bathroomSink.json', 0.9, 27.8, 28.4, 0),
  // poste de garde : bureaux, casiers
  ...desk(X(10), X(11), 0x50a0e0), ...desk(X(15), X(7), 0xff6040, Math.PI),
  P(F + 'bookcaseClosedWide.json', 2.0, 33.4, X(11), -Math.PI / 2),
  // bloc des cellules : lits de camp
  P(F + 'bedSingle.json', 0.6, X(7), X(2), 0, 0.85), P(F + 'bedSingle.json', 0.6, X(11), X(2), 0, 0.85),
  // infirmerie : lits, lavabo, armoire
  P(F + 'bedSingle.json', 0.6, X(23), X(20), 0, 0.85), P(F + 'bedSingle.json', 0.6, X(26), X(20), 0, 0.85), P(F + 'bedSingle.json', 0.6, X(23), X(25), Math.PI, 0.85),
  P(F + 'bathroomSink.json', 0.9, 61.6, X(24), -Math.PI / 2, 0.9, sink), P(F + 'table.json', 0.8, X(29), X(23)), P(F + 'chair.json', 0.9, X(28), X(23), Math.PI / 2),
  // salle de loisirs : arcade, flipper, canapé, télé
  P(A + 'arcade-machine.json', 1.8, X(33), 38.6, 0, 0.9, screen(0x60ff90)), P(A + 'pinball.json', 1.3, X(37), 39, 0, 0.9),
  P(F + 'loungeSofa.json', 0.85, X(35), X(25) + 0.4, Math.PI), P(F + 'televisionModern.json', 0.8, X(35), 39, 0, 0.9, { fly: 1.0, ...screen(0x60c0ff) }),
  P(F + 'speaker.json', 1.0, 79.4, X(25), -Math.PI / 2, 0.9, { use: { sound: 'musicbox', say: 'Somebody up here likes music boxes.' } }),
  // dortoir : lits superposés, casiers
  ...[23, 26, 29].flatMap(i => [P(F + 'bedBunk.json', 1.6, X(i), X(9), 0, 0.85), P(F + 'bedBunk.json', 1.6, X(i), X(15), Math.PI, 0.85)]),
  P(F + 'table.json', 0.8, X(26), X(12)), P(F + 'chair.json', 0.9, X(25), X(12), Math.PI / 2),
  // capsule cachée (secret)
  P(PR + 'crate.json', 1.0, X(37), X(10)), P(F + 'lampRoundFloor.json', 1.4, X(33) + 0.3, X(14) + 0.3),

  // couloir d'accès et salle du réacteur : caisses (abris de l'escouade), générateurs, conduites ; rien de haut au bord du bassin
  P(PR + 'crate.json', 1.2, X(49), X(39), 0.2, 0.95), P(PR + 'crate.json', 1.2, X(61), X(40), -0.3, 0.95), P(PR + 'crate.json', 1.2, X(53), X(46), 0.1, 0.95),
  P(PR + 'crate.json', 1.2, X(66), X(45), 0.3, 0.95), P(SP + 'machine_generator.json', 1.6, X(47), X(37), 0, 0.85), P(SP + 'machine_generatorLarge.json', 2.2, X(68), X(37), 0, 0.85),
  P(SP + 'pipe_straight.json', 0.8, X(46), X(46), 0, 0.5), P(SP + 'machine_wireless.json', 1.6, X(69), X(46), 0, 0.85),
  // salle des pompes
  P(SP + 'machine_generator.json', 1.6, X(66), X(52), 0, 0.85), P(SP + 'pipe_straight.json', 0.8, X(70), X(54), 0, 0.5),
  // fuite de plasma : cuves
  P(SP + 'machine_barrelLarge.json', 2.4, X(76), X(44), 0, 0.85), P(SP + 'machine_barrelLarge.json', 2.4, X(73), X(38), 0, 0.85),
  // salle de contrôle : pupitres
  ...desk(X(51), X(32) + 0.2, 0x40ff80), ...desk(X(53) + 0.4, X(32) + 0.2, 0xffa040),
  // salle de pause : la machine à café du spatioport, frigo, table
  P(F + 'kitchenCabinet.json', 0.9, X(58), 62.6, 0, 0.9), P(F + 'kitchenCoffeeMachine.json', 0.4, X(58), 62.6, 0, 0.9, { fly: 0.9, ...stolen }),
  P(F + 'kitchenFridgeLarge.json', 2.0, X(62), 62.6, 0, 0.9, fridge),
  P(F + 'table.json', 0.8, X(60), X(33)), P(F + 'chair.json', 0.9, X(60), X(34) - 0.2, Math.PI), P(F + 'chair.json', 0.9, X(59), X(33), Math.PI / 2),
  // réserve des mécaniciens (secret), capsule de sauvetage (secret)
  P(PR + 'crate.json', 1.0, X(67), X(31)), P(F + 'cardboardBoxClosed.json', 0.6, X(64), X(34)),
  P(F + 'loungeChair.json', 0.9, X(76), X(52), -Math.PI / 2), P(F + 'cardboardBoxOpen.json', 0.6, X(77), X(56)),

  // coursive du pont : plantes, bancs
  P(F + 'pottedPlant.json', 1.4, 92.6, 26.6), P(F + 'pottedPlant.json', 1.4, 99.4, 57.4), P(U + 'detail-bench.json', 0.8, 99.2, X(10), -Math.PI / 2),
  // salle des cartes : pupitres, radar
  ...desk(X(52), X(13) + 0.2, 0x50a0e0), ...desk(X(57), X(13) + 0.2, 0x60c080), P(SP + 'satelliteDish.json', 1.2, X(55), X(18), 0.4, 0.85),
  P(F + 'tableRound.json', 0.8, X(52), X(18)),
  // salon du commandant : canapé, bibliothèque, boîte à musique, fauteuils
  P(F + 'loungeSofaLong.json', 0.85, X(54), X(28) + 0.4, Math.PI), P(F + 'tableCoffeeGlass.json', 0.5, X(54), X(26)),
  P(F + 'bookcaseClosedWide.json', 2.0, X(57), 44.6, 0), P(F + 'loungeChair.json', 0.9, X(52), X(25), -Math.PI / 2),
  P(F + 'speaker.json', 1.0, X(51) - 0.4, 44.6, 0, 0.9, { use: { sound: 'musicbox', say: 'The commander collects music boxes. Creepy.' } }),
  P(F + 'sideTable.json', 0.6, X(58), X(28)),
  // armurerie (secret)
  P(PR + 'crate.json', 1.0, X(60), X(23)), P(F + 'bookcaseClosed.json', 1.6, X(62), 46.5, 0, 0.9),
  // salle des trophées : le butin exposé (voiture, bornes, caddie) ; rien de haut sous la galerie
  P(CR + 'sedan.json', 1.5, X(57) - 0.7, X(7) + 0.3, Math.PI / 2, 0.85), P(A + 'claw-machine.json', 1.8, X(52), 21.4, Math.PI, 0.9),
  P(A + 'arcade-machine.json', 1.8, X(61), 21.4, Math.PI, 0.9, screen(0xffc040)), P(MK + 'display-fruit.json', 1.0, X(54), X(9), 0, 0.85),
  // arène : caisses (abris)
  P(PR + 'crate.json', 1.2, X(66), X(12), 0.3, 0.95), P(PR + 'crate.json', 1.2, X(72), X(25), -0.4, 0.95), P(PR + 'crate.json', 1.2, X(70), X(9), 0.1, 0.95),
  P(PR + 'crate.json', 1.2, X(76), X(16), 0.2, 0.95),
];

// --- Lumières (y : hauteur absolue, sous le plafond) ---
const lights = [
  // soute (sombre)
  { x: X(8), y: 9.2, z: X(49), color: 0xffb070, intensity: 40, distance: 24 },
  { x: X(20), y: 9.2, z: X(44), color: 0xffb070, intensity: 40, distance: 24 },
  { x: X(18), y: 9.2, z: X(55), color: 0xff9050, intensity: 30, distance: 20 },
  { x: X(6), y: 6.0, z: X(33), color: 0xd8e8ff, intensity: 16, distance: 10 },        // poste
  { x: X(33), y: 4.4, z: X(45), color: 0xfff0d0, intensity: 24, distance: 14 },       // tri
  { x: X(33), y: 4.4, z: X(52), color: 0xfff0d0, intensity: 20, distance: 12 },
  { x: X(25), y: 2.2, z: X(54), color: 0xffa040, intensity: 8, distance: 6 },         // planque
  { x: X(21), y: 2.8, z: X(33), color: 0x80ff80, intensity: 10, distance: 8 },        // sas
  // couloirs
  ...[5, 13, 21, 29, 37].map(i => ({ x: X(i), y: 3.2, z: X(29), color: 0xd8e4ff, intensity: 18, distance: 13 })),   // coursive sud
  ...[10, 18, 25].map(j => ({ x: X(19), y: 3.2, z: X(j), color: 0xd8e4ff, intensity: 16, distance: 12 })),         // coursive centrale
  ...[24, 31, 38].map(i => ({ x: X(i), y: 3.2, z: X(5), color: 0xd8e4ff, intensity: 16, distance: 12 })),          // coursive nord
  { x: X(9), y: 2.6, z: X(3), color: 0xff6040, intensity: 10, distance: 9 },          // cellules
  { x: X(12), y: 2.8, z: X(9), color: 0xe8f0ff, intensity: 16, distance: 10 },        // poste de garde
  { x: X(7), y: 2.6, z: X(15), color: 0xffffff, intensity: 12, distance: 8 },         // cuisine
  { x: X(1), y: 2.2, z: X(14), color: 0xffa040, intensity: 6, distance: 5 },          // garde-manger
  { x: X(13), y: 2.6, z: X(15), color: 0xe8f4ff, intensity: 12, distance: 8 },        // toilettes
  { x: X(7), y: 3.0, z: X(22), color: 0xffd0a0, intensity: 20, distance: 12 },        // cantine
  { x: X(26), y: 2.8, z: X(22), color: 0xf0fff8, intensity: 18, distance: 11 },       // infirmerie
  { x: X(35), y: 2.8, z: X(22), color: 0xff90d0, intensity: 16, distance: 10 },       // loisirs
  { x: X(26), y: 2.6, z: X(12), color: 0xffd8a0, intensity: 14, distance: 10 },       // dortoir
  { x: X(35), y: 2.2, z: X(11), color: 0x90b0ff, intensity: 8, distance: 7 },         // capsule cachée
  // machines
  { x: X(43), y: 3.2, z: X(33), color: 0xffe0a0, intensity: 12, distance: 10 },
  { x: X(57), y: 9.0, z: X(42), color: 0x60ff90, intensity: 60, distance: 26 },       // cœur du réacteur
  { x: X(48), y: 9.0, z: X(40), color: 0xfff0d0, intensity: 40, distance: 22 },
  { x: X(66), y: 9.0, z: X(46), color: 0xfff0d0, intensity: 40, distance: 22 },
  { x: X(52), y: 6.0, z: X(53), color: 0x60c0ff, intensity: 30, distance: 18 },       // bassin
  { x: X(63), y: 3.0, z: X(53), color: 0x60c0ff, intensity: 10, distance: 8 },        // chambre noyée
  { x: X(67), y: 3.0, z: X(53), color: 0xffd8a0, intensity: 14, distance: 10 },       // pompes
  { x: X(75), y: 4.4, z: X(42), color: 0x80ff60, intensity: 24, distance: 16 },       // fuite de plasma
  { x: X(52), y: 3.0, z: X(33), color: 0xd8e8ff, intensity: 16, distance: 10 },       // contrôle
  { x: X(60), y: 2.6, z: X(33), color: 0xffd8a0, intensity: 14, distance: 9 },        // pause
  { x: X(66), y: 2.6, z: X(33), color: 0xffa040, intensity: 8, distance: 7 },         // réserve
  { x: X(75), y: 2.6, z: X(54), color: 0x90b0ff, intensity: 10, distance: 8 },        // capsule de sauvetage
  // pont
  { x: X(48), y: 4.0, z: X(8), color: 0xe0e8ff, intensity: 18, distance: 14 },
  { x: X(48), y: 4.0, z: X(20), color: 0xe0e8ff, intensity: 18, distance: 14 },
  { x: X(54), y: 3.0, z: X(16), color: 0xd8e8ff, intensity: 16, distance: 10 },       // cartes
  { x: X(54), y: 3.0, z: X(25), color: 0xffc080, intensity: 18, distance: 11 },       // salon
  { x: X(61), y: 2.4, z: X(25), color: 0xff6040, intensity: 8, distance: 6 },         // armurerie
  { x: X(56), y: 9.0, z: X(7), color: 0xf4f0e0, intensity: 45, distance: 22 },        // trophées
  { x: X(68), y: 13, z: X(10), color: 0xd0e0ff, intensity: 80, distance: 32 },        // arène
  { x: X(73), y: 13, z: X(21), color: 0xd0e0ff, intensity: 80, distance: 32 },
  { x: X(71), y: 2.6, z: X(1), color: 0x80ff80, intensity: 12, distance: 8 },         // sas de sortie
];

export default {
  id: 'vaisseau',
  habillage: 'vaisseau', lamp: 'bande', doorLook: { tex: 'coque_porte.jpg' }, plinthTex: 'coque_sol.jpg',   // T78
  name: 'Vaisseau-mère',
  music: 'vaisseau',                                  // T59 : musique du niveau (assets/music)
  par: 22 * 60,                                       // temps de référence (T33), à ajuster selon les parties de Chris
  bonus: { kind: 'trigger', id: 'stase', text: 'Ouvrir les trois capsules de stase des prisonniers' },
  cell: 2,
  wallTop: 14,
  zones: {
    soute: { wallTex: 'rust_coarse_01.jpg', fog: [0x0e0c0a, 6, 40], hemi: [0xa89880, 0x161210, 0.45], moon: 0, ambience: 'hangar', reverb: 'hall', eerie: true },
    couloirs: { wallTex: 'metal_plate_02.jpg', fog: [0x101318, 10, 44], hemi: [0xc8d4e8, 0x1a1c22, 0.8], moon: 0, ambience: 'vaisseau', reverb: null },
    machines: { wallTex: 'rusty_metal_sheet.jpg', fog: [0x10120e, 10, 50], hemi: [0xc8d0b8, 0x181a14, 0.55], moon: 0, ambience: 'centrale', reverb: 'hall' },
    pont: { wallTex: 'blue_metal_plate.jpg', fog: [0x12141c, 14, 54], hemi: [0xd8e0f4, 0x1e2028, 0.7], moon: 0, ambience: 'arene', reverb: 'hall' },
  },
  legend,
  start: [4, 55, 0],
  rows,
  decals,
  keys: [
    { color: 'blue', x: X(4), z: X(2) },                  // première cellule du bloc
    { color: 'red', x: X(61), z: X(2) },                  // au bout de la galerie des trophées
  ],
  pickups: [
    // soute
    { type: 'shells', x: X(4), z: X(50) }, { type: 'health', x: X(10), z: X(55) }, { type: 'bullets', x: X(15), z: X(39) },
    { type: 'armor', x: X(25), z: X(40) }, { type: 'charges', x: X(22), z: X(49) }, { type: 'grenades', x: X(11), z: X(44) },
    { type: 'health', x: X(18), z: X(44) }, { type: 'medkit', x: X(7), z: X(33) },                    // poste
    { type: 'drill', x: X(36), z: X(42) }, { type: 'nightvision', x: X(30), z: X(54) }, { type: 'shells', x: X(34), z: X(51) },   // tri
    { type: 'holo', x: X(25), z: X(54) }, { type: 'armor', x: X(26), z: X(54) }, { type: 'rockets', x: X(24), z: X(55) },   // planque
    // couloirs
    { type: 'health', x: X(5), z: X(29) }, { type: 'shells', x: X(39), z: X(29) }, { type: 'bullets', x: X(19), z: X(8) },
    { type: 'armor', x: X(39), z: X(5) }, { type: 'medkit', x: X(4), z: X(26) }, { type: 'shells', x: X(12), z: X(25) },
    { type: 'health', x: X(5), z: X(15) }, { type: 'health', x: X(12), z: X(16) },
    { type: 'boots', x: X(29), z: X(20) }, { type: 'medkit', x: X(23), z: X(23) }, { type: 'stim', x: X(28), z: X(25) },   // infirmerie
    { type: 'rocket', x: X(38), z: X(25) }, { type: 'rockets', x: X(33), z: X(21) },                 // loisirs
    { type: 'shells', x: X(9), z: X(8) }, { type: 'armor', x: X(16), z: X(12) }, { type: 'health', x: X(8), z: X(2) },
    { type: 'medkit', x: X(1), z: X(14) }, { type: 'armor', x: X(2), z: X(16) }, { type: 'grenades', x: X(1), z: X(16) },   // garde-manger
    { type: 'shrinker', x: X(34), z: X(10) }, { type: 'shrinkcells', x: X(38), z: X(13) }, { type: 'medkit', x: X(35), z: X(13) },   // capsule cachée
    { type: 'bullets', x: X(28), z: X(15) },
    // machines
    { type: 'shells', x: X(43), z: X(35) }, { type: 'health', x: X(46), z: X(38) }, { type: 'bullets', x: X(70), z: X(38) },
    { type: 'armor', x: X(70), z: X(49) }, { type: 'rockets', x: X(45), z: X(48) },
    { type: 'map', x: X(53), z: X(33) }, { type: 'mines', x: X(55), z: X(34) },                     // contrôle
    { type: 'health', x: X(57), z: X(32) }, { type: 'medkit', x: X(62), z: X(34) },                 // pause
    { type: 'armor', x: X(65), z: X(32) }, { type: 'rockets', x: X(68), z: X(34) }, { type: 'medkit', x: X(66), z: X(33) },   // réserve
    { type: 'shells', x: X(74), z: X(47) }, { type: 'health', x: X(77), z: X(37) },
    { type: 'medkit', x: X(67), z: X(55) }, { type: 'bullets', x: X(70), z: X(52) },
    { type: 'stim', x: X(74), z: X(52) }, { type: 'armor', x: X(76), z: X(55) }, { type: 'grenades', x: X(77), z: X(53) },   // capsule de sauvetage
    { type: 'medkit', x: X(44), z: X(53) }, { type: 'armor', x: X(45), z: X(53) },                  // alcôve noyée
    // pont
    { type: 'health', x: X(47), z: X(27) }, { type: 'shells', x: X(49), z: X(5) }, { type: 'bullets', x: X(46), z: X(14) },
    { type: 'armor', x: X(57), z: X(18) }, { type: 'medkit', x: X(52), z: X(27) },
    { type: 'cryo', x: X(61), z: X(24) }, { type: 'cryotank', x: X(62), z: X(26) }, { type: 'armor', x: X(60), z: X(27) },   // armurerie
    { type: 'shells', x: X(52), z: X(5) }, { type: 'health', x: X(62), z: X(9) }, { type: 'rockets', x: X(52), z: X(2) },
    { type: 'medkit', x: X(65), z: X(4) }, { type: 'armor', x: X(77), z: X(3) }, { type: 'rockets', x: X(64), z: X(27) },
    { type: 'health', x: X(77), z: X(14) }, { type: 'bullets', x: X(70), z: X(20) }, { type: 'armor', x: X(76), z: X(26) },
  ],
  switches: [
    { id: 'tri', x: 75.75, z: X(44) },                                // salle de tri, mur est
    { id: 'quartier-maitre', x: X(5), z: 64.25 },                     // poste du quartier-maître, mur nord
    { id: 'stase-1', x: X(33), z: 111.75 },                           // salle de tri, mur sud
    { id: 'stase-2', x: X(14), z: 4.25 },                             // dernière cellule, mur nord
    { id: 'stab-1', x: X(52), z: 62.25 },                             // salle de contrôle, mur nord
    { id: 'stase-3', x: 98.25, z: X(33) },                            // salle de contrôle, mur ouest
    { id: 'stab-2', x: 155.75, z: X(40) },                            // fuite de plasma, mur est
    { id: 'stab-3', x: 141.75, z: X(54) },                            // salle des pompes, mur est
    { id: 'cible-capsule', x: X(66), z: 72.25, y: 9.5, shootable: true, hidden: true },   // tout en haut du mur nord de la salle du réacteur
    { id: 'raccourci', x: X(43), z: 8.25, target: 'porte-ouest' },    // passage ouest du pont, mur nord
    { id: 'navigation', x: X(55), z: 26.25 },                         // salle des cartes, mur nord
    { x: 117.75, z: X(27), hidden: true, target: 'armurerie' },       // salon du commandant, mur est
  ],
  mirrors: [
    { x: 27, z: 28.02, y: 1.55, w: 3, h: 1.2, rot: 0 },               // toilettes de l'équipage
  ],
  fixtures: [
    { kind: 'fountain', x: 6.4, z: X(23), rot: Math.PI / 2 },         // cantine
  ],
  ladders: [
    { x: X(10), z: 76, rot: 0, top: 3.6 },                            // soute → passerelle
    { x: X(75), z: 46, rot: Math.PI, top: 2.4 },                      // arène → plate-forme
  ],
  teleports: [
    { id: 'capsule', x: X(50), z: X(34), to: [X(74), X(54), -Math.PI / 2], oneWay: false, active: false },
    { id: 'galerie', x: X(56), z: X(9), to: [X(56), X(3), -Math.PI / 2], oneWay: false, active: false },
    { id: 'arene-tp', x: X(65), z: X(25), to: [X(76), X(4), Math.PI], oneWay: false },
  ],
  arenas: [{ id: 'arene', area: [64, 3, 77, 27], doors: ['porte-rouge', 'sas-sortie'], waves: ['a1', 'a2', 'a3'], pause: 3 }],
  barrels: [
    { x: X(11), z: X(39) }, { x: X(11) + 0.8, z: X(39) + 0.5 }, { x: X(22), z: X(54) }, { x: X(6), z: X(45) },
    { x: X(36), z: X(45) }, { x: X(30), z: X(48) },
    { x: X(38), z: X(30) - 0.6 }, { x: X(13), z: X(10) },
    { x: X(48), z: X(47) }, { x: X(48) + 0.8, z: X(47) - 0.4 }, { x: X(64), z: X(39) }, { x: X(74), z: X(41) },
    { x: X(49), z: X(10) }, { x: X(68), z: X(6) }, { x: X(75), z: X(13) }, { x: X(66), z: X(21) },
  ],
  triggers: [
    // soute : la salle de tri déverrouille le poste ; le poste ouvre le sas (panne et embuscade)
    { when: { enter: [29, 41, 37, 55] }, delay: 0.5, do: [{ spawn: 'tri' }] },
    { when: { switches: ['tri'] }, do: [{ open: 'porte-poste', unlock: true }, { say: 'Un verrou claque, quelque part en hauteur.' }] },
    { when: { switches: ['quartier-maitre'] }, do: [{ open: 'sas-soute' }, { power: false, zone: 'soute', time: 8 }, { spawn: 'conteneurs' }, { say: 'Le sas s\'ouvre… et la lumière s\'éteint.' }] },
    // sas : décontamination
    { id: 'sas', when: { enter: [20, 32, 22, 34] }, do: [{ close: 'sas-soute', lock: true }, { say: 'Sas : décontamination en cours…' }, { shake: 0.1 }] },
    { when: { after: 'sas' }, delay: 3, do: [{ open: 'sas-interieur' }, { spawn: 'accueil' }, { say: 'Décontamination terminée. Bienvenue à bord.' }] },
    // couloirs : les geôliers détruits ouvrent les cellules ; la carte bleue réveille les « évadés »
    { when: { killed: 'geoliers' }, delay: 0.6, do: [{ open: 'cellules' }, { say: 'Les cellules se déverrouillent.' }] },
    { when: { key: 'blue' }, delay: 0.8, do: [{ spawn: 'evades' }, { say: 'Les cellules n\'étaient pas vides…' }] },
    // machines : l'accès s'effondre derrière Jack ; trois stabilisateurs à couper
    { when: { enter: [46, 36, 70, 49] }, do: [{ collapse: [[42, 32], [43, 32], [44, 32]], tex: 'rock.png' }, { say: 'Le couloir s\'effondre derrière toi !' }, { shake: 0.3 }] },
    { when: { switches: ['stab-1'] }, do: [{ say: 'Stabilisateur 1 coupé.' }] },
    { when: { switches: ['stab-2'] }, do: [{ spawn: 'fuite' }, { say: 'Stabilisateur 2 coupé.' }] },
    { when: { switches: ['stab-3'] }, do: [{ open: 'porte-pompes', unlock: true }, { say: 'Stabilisateur 3 coupé. La porte des pompes s\'ouvre.' }] },
    { when: { switches: ['stab-1', 'stab-2', 'stab-3'] }, delay: 0.8, do: [{ power: false, zone: 'machines', time: 8 }, { spawn: 'surchauffe' }, { open: 'porte-pont' },
      { say: 'Surchauffe du réacteur ! La porte du pont cède.' }, { shake: 0.4 }] },
    { when: { switches: ['cible-capsule'] }, do: [{ teleport: 'capsule', on: true }, { say: 'Quelque chose s\'est allumé quelque part…' }] },
    // pont : la navigation allume le téléporteur de la galerie ; la carte rouge réveille les trophées
    { when: { switches: ['navigation'] }, do: [{ teleport: 'galerie', on: true }, { say: 'Un plot de téléportation s\'allume.' }] },
    { when: { key: 'red' }, delay: 0.6, do: [{ spawn: 'trophees' }, { say: 'Les trophées se défendent.' }] },
    // objectif facultatif : les trois capsules de stase
    { id: 'stase', when: { switches: ['stase-1', 'stase-2', 'stase-3'] }, do: [{ say: 'Les trois capsules de stase sont ouvertes.' }] },
    { when: { switches: ['stase-1'] }, do: [{ say: 'Une capsule de stase s\'ouvre. Elle est vide… pour l\'instant.' }] },
  ],
  lights,
  props: [...robots, ...decor],
};
