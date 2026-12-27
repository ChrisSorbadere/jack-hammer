// Niveau 3 — Spatioport : hangars, terminal et tour de contrôle, entrepôts de fret, quais d'embarquement.
// ⚠️ Solution et secrets : docs/spoilers/niveau-3.md (ne pas décrire à Chris).
// Grille 80 × 60 cases de 2 m, dessinée par rectangles (fill) sur un fond de murs ; i = colonne, j = ligne (nord = haut).
// Tout est couvert (grands hangars, verrière du pas de tir) : chaque case a un plafond, le jetpack ne permet aucun survol.
import { robot } from '../robots.js';

const W = 80, H = 60;
const X = i => i * 2 + 1;                 // centre d'une case (en mètres)

// --- Légende (garde-fou : une lettre ne peut être définie qu'une fois) ---
const legend = {};
const add = (ch, spec) => { if (legend[ch]) throw new Error('lettre de légende en double : ' + ch); legend[ch] = spec; };

// Murs pleins
add('B', { solid: true, top: 12, wallTex: 'blue_metal_plate.jpg' });          // hangars : tôle bleue
add('#', { solid: true, top: 12, wallTex: 'beige_wall_001.jpg' });            // terminal
add('O', { solid: true, top: 12, wallTex: 'marble_01.jpg' });                 // piliers du hall
add('T', { solid: true, top: 16, wallTex: 'painted_concrete.jpg' });          // tour de contrôle
add('C', { solid: true, top: 12, wallTex: 'corrugated_iron_02.jpg' });        // entrepôts : tôle ondulée
add('R', { solid: true, top: 18, wallTex: 'metal_plate_02.jpg' });            // quais : tôles rivetées
add('%', { solid: true, top: 12, wallTex: 'crack:blue_metal_plate.jpg', breakable: { floor: 0, ceil: 3.2 } });
add('&', { solid: true, top: 12, wallTex: 'metal_grate_rusty.jpg' });                       // rayonnages grillagés de l'entrepôt

// Hangars (sol 0)
add('a', { zone: 'hangars', floor: 0, ceil: 10, floorTex: 'hangar_concrete_floor.jpg' });                    // hangar A
add('b', { zone: 'hangars', floor: 0, ceil: 10, floorTex: 'hangar_concrete_floor.jpg' });                    // hangar B
add('p', { zone: 'hangars', floor: 4, ceil: 10, floorTex: 'metal_plate.jpg', stepTex: 'metal_wall.png' });  // passerelle de la grue
add('L', { zone: 'hangars', lift: { id: 'nacelle', low: 0, high: 4 }, ceil: 10, floorTex: 'metal.png' });     // nacelle
add('k', { zone: 'hangars', floor: 0, ceil: 4, floorTex: 'concrete_floor_worn_001.jpg' });                    // couloir de service
add('w', { furnish: 'storage', innerWall: 'painted_brick.jpg', zone: 'hangars', floor: 0, ceil: 4, floorTex: 'concrete.png' });   // atelier
add('D', { zone: 'hangars', floor: 0, ceil: 3.2, door: { id: 'porte-atelier', locked: true, timed: 8 } });
add('l', { furnish: 'bar', innerWall: 'wooden_panels.jpg', zone: 'hangars', floor: 0, ceil: 3.2, floorTex: 'herringbone_parquet.jpg' });   // bar des pilotes
add('f', { zone: 'hangars', fake: true, floor: 0, top: 12, wallTex: 'wooden_panels.jpg', floorTex: 'planks.png' });
add('F', { furnish: 'storage', zone: 'hangars', floor: 0, ceil: 2.8, floorTex: 'planks.png', secret: true });   // réserve du contrebandier
add('v', { furnish: 'bathroom', innerWall: 'marble_tiles.jpg', zone: 'hangars', floor: 0, ceil: 3.0, floorTex: 'large_floor_tiles_02.jpg' });   // vestiaire des mécanos
add('d', { zone: 'hangars', floor: 0, ceil: 2.8, door: {} });
add('E', { zone: 'hangars', floor: 0, ceil: 3.2, floorTex: 'gravel_floor_02.jpg', secret: true });            // épave murée
add('G', { zone: 'hangars', floor: 0, ceil: 5, door: { id: 'portail-terminal', locked: true } });

// Terminal et tour de contrôle (zone « controle »)
add('h', { zone: 'controle', floor: 0, ceil: 9, floorTex: 'terrazzo_tiles.jpg' });                           // hall des départs
add('n', { furnish: 'cafe', innerWall: 'painted_plaster_wall.jpg', zone: 'controle', floor: 0, ceil: 3.4, floorTex: 'checkered_pavement_tiles.jpg' });   // restaurant
add('u', { furnish: 'kitchen', innerWall: 'marble_tiles.jpg', zone: 'controle', floor: 0, ceil: 3.0, floorTex: 'worn_tile_floor.jpg' });   // cuisine
add('t', { furnish: 'bathroom', innerWall: 'marble_tiles.jpg', zone: 'controle', floor: 0, ceil: 3.0, floorTex: 'large_floor_tiles_02.jpg' });   // toilettes
add('j', { zone: 'controle', floor: 0, ceil: 2.6, door: { secret: true } });
add('M', { furnish: 'storage', zone: 'controle', floor: 0, ceil: 3.0, floorTex: 'concrete.png', secret: true });   // local technique
add('s', { furnish: 'shop', innerWall: 'painted_plaster_wall.jpg', zone: 'controle', floor: 0, ceil: 3.4, floorTex: 'large_floor_tiles_02.jpg' });   // boutique hors taxes
add('r', { furnish: 'storage', innerWall: 'grey_plaster.jpg', zone: 'controle', floor: 0, ceil: 3.0, floorTex: 'concrete.png' });   // réserve
add('~', { zone: 'controle', floor: 0, ceil: 0.8, floorTex: 'metal.png', ceilTex: 'metal.png', wallTex: 'metal_wall.png' });   // conduit
add('S', { furnish: 'storage', zone: 'controle', floor: 0, ceil: 2.6, floorTex: 'planks.png', secret: true });   // cachette du bagagiste
add('i', { zone: 'controle', floor: 0, ceil: 3.5, floorTex: 'rubber_tiles.jpg' });                            // pied de la tour
add('Y', { zone: 'controle', floor: 0, ceil: 2.8, door: { key: 'yellow' } });
add('K', { zone: 'controle', lift: { id: 'ascenseur-tour', low: 0, high: 12 }, ceil: 15, floorTex: 'metal.png' });
add('x', { furnish: 'office', innerWall: 'grey_plaster.jpg', zone: 'controle', floor: 12, ceil: 15, floorTex: 'rubber_tiles.jpg' });   // vigie
add('^', { zone: 'controle', floor: 12, ceil: 14.6, door: { id: 'armurerie', locked: true } });
add('V', { zone: 'controle', floor: 12, ceil: 14.6, floorTex: 'metal_plate_02.jpg', secret: true });          // armurerie de la tour
add('e', { zone: 'controle', floor: 0, ceil: 2.8, door: {} });
add('1', { zone: 'controle', floor: 0, ceil: 4, floorTex: 'terrazzo_tiles.jpg' });                            // embrasures des portes du hall

// Entrepôts de fret
add('g', { zone: 'entrepots', floor: 0, ceil: 3.2, floorTex: 'rubber_tiles.jpg' });                           // couloir des bagages
add('m', { zone: 'entrepots', floor: 0, ceil: 8, floorTex: 'concrete_tiles.jpg' });                           // entrepôt
add('z', { zone: 'entrepots', floor: 3.2, ceil: 8, floorTex: 'metal_plate.jpg', stepTex: 'metal_wall.png' });  // mezzanine des rayonnages
add('H', { zone: 'entrepots', lift: { id: 'monte-charge', low: 0, high: 3.2 }, ceil: 8, floorTex: 'metal.png' });
add('Z', { zone: 'entrepots', floor: 0, ceil: 4, door: { id: 'rideau-fret', locked: true } });
add('o', { furnish: 'office', innerWall: 'grey_plaster.jpg', zone: 'entrepots', floor: 0, ceil: 3.2, floorTex: 'laminate_floor_02.jpg' });   // bureau des douanes
add('U', { furnish: 'storage', zone: 'entrepots', floor: 0, ceil: 3.0, floorTex: 'planks.png', secret: true });   // salle des saisies
add('c', { zone: 'entrepots', floor: 0, ceil: 3.6, floorTex: 'metal_plate_02.jpg' });                        // chambre froide
add('Q', { zone: 'entrepots', floor: 0, ceil: 2.8, door: { id: 'chambre-froide', locked: true } });
add('P', { furnish: 'living', innerWall: 'painted_brick.jpg', zone: 'entrepots', floor: 0, ceil: 3.2, floorTex: 'wood_floor.jpg' });   // salle de pause
add('+', { zone: 'entrepots', floor: 0, ceil: 2.8, door: {} });
add('2', { zone: 'entrepots', floor: 0, ceil: 3.0, floorTex: 'wood_floor.jpg' });                               // embrasure de la salle de pause

// Quais d'embarquement
add('q', { zone: 'quais', floor: 0, ceil: 3.2, floorTex: 'rubber_tiles.jpg' });                            // passerelle télescopique
add('J', { zone: 'quais', floor: 0, ceil: 3.0, door: { id: 'porte-embarquement', locked: true } });
add('y', { furnish: 'lobby', innerWall: 'painted_plaster_wall.jpg', zone: 'quais', floor: 0, ceil: 4.5, floorTex: 'large_floor_tiles_02.jpg' });   // salle d'embarquement
add('!', { zone: 'quais', floor: 0, ceil: 2.8, door: { secret: true } });
add('W', { furnish: 'living', innerWall: 'wooden_panels.jpg', zone: 'quais', floor: 0, ceil: 3.0, floorTex: 'herringbone_parquet.jpg', secret: true });   // salon VIP
add('N', { zone: 'quais', floor: 0, ceil: 6, floorTex: 'toxic_sludge.jpg', hazard: 'toxic' });               // dépôt de carburant (fuite)
add('-', { zone: 'quais', floor: 0, ceil: 2.8, door: {} });
add('A', { zone: 'quais', floor: 0, ceil: 4, door: { id: 'porte-pas-de-tir', key: 'red' } });
add('3', { zone: 'quais', floor: 0, ceil: 4.5, floorTex: 'large_floor_tiles_02.jpg' });                       // embrasure de la porte rouge
add('=', { zone: 'quais', floor: 0, ceil: 16, floorTex: 'hangar_concrete_floor.jpg' });                       // pas de tir
add(':', { zone: 'quais', floor: 2.8, ceil: 16, floorTex: 'metal_plate.jpg', stepTex: 'metal_wall.png' });   // poste de tir surélevé
add('>', { zone: 'quais', floor: 0, ceil: 3.0, door: { id: 'sas-navette', locked: true } });
add('$', { zone: 'quais', floor: 0, ceil: 3.0, floorTex: 'metal.png', exit: true });                          // sas de la navette

// --- Plan ---
const grid = Array.from({ length: H }, () => Array(W).fill('B'));
const fill = (ch, i0, j0, i1 = i0, j1 = j0) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j][i] = ch; };

// blocs de murs par zone (la face d'un mur prend la texture de la case pleine qui la porte)
fill('#', 1, 1, 46, 30);        // terminal
fill('T', 1, 1, 11, 10);        // tour
fill('R', 47, 1, 78, 31);       // quais
fill('C', 41, 32, 78, 58);      // entrepôts
fill('C', 40, 32, 40, 58);      // face ouest de l'entrepôt

// --- Hangars ---
fill('a', 3, 43, 18, 56);                                   // hangar A
fill('a', 19, 48, 21, 51);                                  // passage vers le hangar B
fill('b', 22, 43, 38, 55);                                  // hangar B
fill('p', 37, 45, 38, 55); fill('L', 37, 44, 38, 44);       // passerelle de la grue et sa nacelle
fill('%', 30, 56); fill('E', 28, 57, 33, 58);               // épave derrière la tôle fissurée
fill('k', 3, 40, 38, 41);                                   // couloir de service
fill('a', 9, 42, 12, 42); fill('b', 27, 42, 30, 42);        // ouvertures vers les hangars
fill('k', 36, 32, 38, 39); fill('G', 36, 31, 38, 31); fill('1', 36, 30, 38, 30);   // vers le portail du terminal
fill('w', 3, 33, 10, 38); fill('D', 6, 39);                 // atelier (porte temporisée)
fill('l', 13, 33, 19, 38); fill('d', 16, 39);               // bar des pilotes
fill('f', 20, 35); fill('F', 21, 34, 24, 36);               // faux mur → réserve du contrebandier
fill('v', 27, 33, 34, 38); fill('d', 31, 39);               // vestiaire des mécanos

// --- Terminal ---
fill('h', 13, 13, 44, 29);                                  // hall des départs
for (const i of [20, 28, 36]) for (const j of [18, 24]) fill('O', i, j);
fill('O', 27, 20, 30, 22);                                  // îlot central (panneaux des départs)
fill('n', 13, 3, 22, 10); fill('e', 17, 11); fill('1', 17, 12);   // restaurant
fill('u', 24, 3, 28, 8); fill('e', 23, 5);                  // cuisine
fill('t', 30, 5, 35, 10); fill('e', 32, 11); fill('1', 32, 12);   // toilettes
fill('j', 36, 8); fill('M', 37, 6, 40, 10);                 // mur coulissant → local technique
fill('s', 3, 21, 10, 28); fill('e', 11, 25); fill('1', 12, 25);   // boutique hors taxes
fill('r', 3, 17, 6, 19); fill('e', 5, 20);                  // réserve de la boutique
fill('~', 7, 18, 8, 18); fill('S', 9, 17, 10, 19);          // conduit → cachette du bagagiste
fill('i', 3, 11, 10, 14); fill('Y', 11, 13); fill('1', 12, 13);   // pied de la tour, porte jaune
fill('K', 6, 9, 7, 10);                                     // ascenseur de la tour
fill('x', 5, 2, 10, 8);                                     // vigie (12 m)
fill('^', 4, 4); fill('V', 2, 2, 3, 6);                     // armurerie (interrupteur caché)

// --- Entrepôts ---
fill('g', 40, 30, 42, 35);                                  // couloir des bagages
fill('m', 41, 36, 62, 50);                                  // entrepôt
fill('&', 45, 40, 56, 40); fill('&', 50, 44, 60, 44);       // rayonnages grillagés (allées)
fill('z', 41, 46, 46, 50); fill('H', 47, 50);               // mezzanine et monte-charge
fill('Z', 40, 40, 40, 41); fill('k', 39, 40, 39, 41);       // rideau vers le couloir des hangars
fill('o', 64, 36, 70, 42); fill('+', 63, 39);               // bureau des douanes
fill('U', 74, 36, 77, 42);                                  // salle des saisies (téléporteur)
fill('c', 64, 46, 74, 55); fill('Q', 63, 48);               // chambre froide
fill('P', 46, 53, 53, 57); fill('+', 49, 51); fill('2', 49, 52);   // salle de pause

// --- Quais ---
fill('1', 45, 20, 45, 22); fill('J', 46, 20, 46, 22); fill('q', 47, 20, 56, 22);   // porte d'embarquement, passerelle
fill('y', 57, 17, 66, 26);                                  // salle d'embarquement
fill('!', 59, 27); fill('W', 57, 28, 62, 30);               // mur coulissant → salon VIP
fill('-', 67, 21); fill('N', 68, 17, 77, 29);               // dépôt de carburant
fill('A', 61, 15, 62, 15); fill('3', 61, 16, 62, 16);       // porte rouge
fill('=', 49, 4, 77, 14);                                   // pas de tir
fill(':', 74, 4, 77, 6);                                    // poste de tir
fill('>', 62, 3, 64, 3); fill('$', 61, 1, 65, 2);           // sas de la navette

const rows = grid.map(r => r.join(''));

// --- Décalques (images de Chris, assets/decor) ---
// murs : nord z = 2·j0 (rot 0), sud z = 2·(j1+1) (π), ouest x = 2·i0 (π/2), est x = 2·(i1+1) (-π/2)
const RATIO = { aff_curfew: 0.448, aff_defense: 0.445, aff_volt: 0.443, aff_steel: 0.445, sp_lune: 0.641, sp_mars: 0.641, sp_saturne: 0.641, sp_europe: 0.641, sp_departs: 0.641, sp_bagages: 0.641, sp_casque: 0.641, sp_decollage: 0.641, sp_equipage: 0.641, sp_douane: 0.641, sp_hotel: 0.641, si_incendie: 0.641, si_secours: 0.641, si_machine: 0.641, si_gants: 0.641, sp_graf1: 3.012, sp_graf2: 1.152, sp_graf3: 3.012, sp_graf4: 1.152, sp_graf5: 3.012, sp_graf6: 1.152,
  aff_burger2: 0.599, aff_chat2: 0.766, aff_curfew2: 0.638, aff_curfew3: 0.766, aff_defense2: 0.766, aff_energie: 0.659,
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

// Hangar A (x 6-38, z 86-114, 10 m sous plafond) et hangar B (x 44-78, z 86-112)
flat('aff_spatial', 6, 92, Ww, 2.2, 2.4); flat('sp_lune', 6, 108, Ww, 2.2, 2.4); flat('sp_graf1', 22, 114, Sw, 1.6, 1.4);
flat('aff_defense2', 32, 114, Sw, 2.0, 2.0); deco('int_exit', 14, 114, Sw, 3.0, 0.5); deco('pos_evacuation', 38, 90, Ew, 1.8, 0.9);
deco('int_extincteur', 38, 108, Ew, 0.8, 0.6); flat('sp_decollage', 30, 86, Nw, 2.4, 2.2);
flat('aff_volt', 50, 112, Sw, 2.0, 2.0); flat('graf_jack', 68, 112, Sw, 1.5, 1.2); deco('pos_securite', 44, 92, Ww, 1.7, 1.0);
deco('int_extincteur', 44, 108, Ww, 0.8, 0.6); flat('sp_departs', 48, 86, Nw, 2.2, 2.0); deco('int_aeration', 70, 86, Nw, 6.0, 1.0);
// passerelle de la grue (x 74-78, z 88-112)
deco('int_armoire', 78, 102, Ew, 1.1, 1.3); deco('pos_success', 78, 92, Ew, 1.7, 0.9);
// couloir de service (x 6-78, z 80-84), vers le portail (x 72-78, z 64-80)
deco('si_secours', 30, 80, Nw, 1.7, 0.6); flat('aff_defense', 48, 84, Sw, 1.6, 1.4); deco('int_exit', 72, 72, Ww, 2.9, 0.4);
deco('int_extincteur', 78, 74, Ew, 0.8, 0.6); flat('sp_graf2', 58, 80, Nw, 1.4, 1.2);
// atelier (x 6-22, z 66-78)
deco('tab_planning', 14, 66, Nw, 1.8, 0.9); deco('pos_anatomie', 6, 72, Ww, 1.7, 1.0); deco('int_armoire', 22, 70, Ew, 1.1, 1.3);
// bar des pilotes (x 26-40, z 66-78)
deco('mag_neon_cocktails', 33, 66, Nw, 2.5, 0.6); deco('miroir_bar', 37.5, 66, Nw, 1.7, 1.2); deco('mag_flechettes', 26, 70, Ww, 1.6, 0.8);
deco('pos_concert', 40, 74.5, Ew, 1.6, 0.9); deco('mag_happy_hour', 26, 75, Ww, 1.6, 0.9);
// réserve du contrebandier (x 42-50, z 68-74)
deco('pos_voyage', 46, 68, Nw, 1.5, 0.9);
// vestiaire (x 54-70, z 66-78)
deco('pos_calendrier', 54, 74, Ww, 1.6, 0.8); deco('int_radiateur', 70, 70, Ew, 0.6, 0.7);
// épave murée (x 56-68, z 114-118)
deco('pos_film', 62, 118, Sw, 1.5, 0.9);

// Terminal — hall (x 26-90, z 26-60, 9 m sous plafond)
flat('sp_saturne', 40, 26, Nw, 3.0, 2.6); flat('sp_mars', 54, 26, Nw, 3.0, 2.6); flat('aff_vr', 80, 26, Nw, 3.0, 2.4);
flat('aff_curfew', 46, 60, Sw, 2.0, 2.0); flat('sp_douane', 58, 60, Sw, 2.0, 2.0); flat('sp_graf6', 66, 60, Sw, 1.5, 1.4);
flat('aff_securite', 26, 36, Ww, 2.0, 2.0); flat('aff_ville', 26, 44, Ww, 2.0, 2.0);
deco('horloge', 60, 26, Nw, 5.5, 1.4); deco('int_guichet', 90, 32, Ew, 1.6, 1.8); deco('int_exit', 92, 43, Ew, 3.6, 0.5); deco('int_extincteur', 72, 61, Ww, 0.8, 0.6);
deco('pos_carte', 90, 54, Ew, 1.8, 1.4);
flat('aff_solidarite', 62, 43, Ww, 2.2, 2.0); flat('aff_volt2', 54, 43, Ew, 2.2, 2.0); deco('int_ecran', 58, 40, Sw, 2.6, 1.2); deco('pos_groupe', 58, 46, Nw, 1.7, 1.0);   // îlot deco('int_extincteur', 26, 56, Ww, 0.8, 0.6);
// restaurant (x 26-46, z 6-22) et cuisine (x 48-58, z 6-18)
deco('pos_menu', 30, 6, Nw, 1.7, 1.0); deco('tab_photo_ville', 26, 12, Ww, 1.7, 0.9); deco('tab_pont', 46, 14, Ew, 1.8, 0.7);
deco('horloge_bois', 40, 6, Nw, 2.3, 0.5);
deco('int_extincteur', 58, 14, Ew, 0.8, 0.6); deco('pos_calendrier', 53, 6, Nw, 1.6, 0.7);
// toilettes (x 60-72, z 10-22) : miroir au nord ; local technique (x 74-82, z 12-22)
deco('int_aeration', 72, 12, Ew, 2.3, 0.45); deco('pos_film', 61.5, 22, Sw, 1.6, 0.8);
deco('pos_evacuation', 78, 12, Nw, 1.7, 0.6); deco('int_armoire', 82, 18, Ew, 1.1, 1.3);
// boutique hors taxes (x 6-22, z 42-58), réserve (x 6-14, z 34-40), cachette (x 18-22, z 34-40)
deco('mag_journaux', 7.4, 42, Nw, 1.0, 1.9); deco('mag_chips', 14, 42, Nw, 1.0, 1.9); deco('mag_conserves', 17.5, 42, Nw, 1.0, 1.9);
deco('mag_frigo_boissons', 6, 52, Ww, 0.95, 1.85); deco('mag_promos', 16, 58, Sw, 2.5, 0.6);
deco('mag_rayon_pille', 10, 34, Nw, 1.0, 1.9); deco('pos_groupe', 20, 34, Nw, 1.5, 0.8);
// pied de la tour (x 6-22, z 22-30), vigie (x 10-22, z 4-18, sol 12 m), armurerie (x 4-8, z 4-14)
deco('si_machine', 19, 22, Nw, 1.6, 0.9); deco('int_exit', 6, 26, Ww, 2.6, 0.35);
deco('int_ecran', 13.5, 4, Nw, 1.9, 0.8); deco('tab_tableau_blanc', 22, 10, Ew, 1.7, 0.9); deco('int_hublot', 22, 15, Ew, 1.6, 0.9);
deco('pos_carte', 10, 15.5, Ww, 1.7, 1.0);
deco('int_armoire', 4, 8, Ww, 1.1, 1.3);

// Entrepôts — couloir des bagages (x 80-86, z 60-72), entrepôt (x 82-126, z 72-102), mezzanine (x 82-94, z 92-102)
deco('int_exit', 86, 64, Ew, 2.3, 0.35);
flat('aff_steel2', 100, 72, Nw, 2.2, 2.0); flat('sp_graf3', 112, 102, Sw, 1.4, 1.2); flat('aff_steel', 126, 82, Ew, 2.0, 2.0);
deco('si_gants', 126, 90, Ew, 1.7, 1.0); deco('int_extincteur', 82, 76, Ww, 0.8, 0.6); deco('pos_evacuation', 120, 102, Sw, 1.8, 0.8);
deco('tab_planning', 82, 96, Ww, 1.8, 0.9);
deco('mag_conserves', 98, 80, Sw, 1.0, 1.9); deco('mag_rayon_pille', 101.2, 80, Sw, 1.0, 1.9); deco('mag_chips', 104, 82, Nw, 1.0, 1.9);
deco('mag_conserves', 108, 88, Sw, 1.0, 1.9); deco('mag_rayon_pille', 114, 90, Nw, 1.0, 1.9);   // faces des rayonnages
// bureau des douanes (x 128-142, z 72-86)
deco('tab_liege', 135, 72, Nw, 1.7, 0.8); deco('si_incendie', 142, 84.6, Ew, 1.6, 0.9); deco('horloge', 132, 86, Sw, 2.4, 0.45);
// salle des saisies (x 148-156, z 72-86)
deco('tab_portrait_homme', 152, 72, Nw, 1.6, 1.0); deco('tap_kilim', 156, 80, Ew, 1.6, 0.7);
// chambre froide (x 128-150, z 92-112)
deco('int_hublot', 140, 92, Nw, 1.7, 0.8); deco('pos_securite', 150, 107, Ew, 1.6, 0.9);
// salle de pause (x 92-108, z 106-116)
deco('tab_foret', 100, 116, Sw, 1.7, 0.8); deco('pos_arcade', 92, 111, Ww, 1.6, 0.9); deco('pos_calendrier', 108, 111, Ew, 1.6, 0.7);

// Quais — passerelle (x 94-114, z 40-46), salle d'embarquement (x 114-134, z 34-54), salon VIP (x 114-126, z 56-62),
// dépôt de carburant (x 136-156, z 34-60), pas de tir (x 98-156, z 8-30)
deco('pos_voyage', 104, 40, Nw, 1.7, 0.9); deco('int_hublot', 100, 46, Sw, 1.6, 0.9); deco('int_hublot', 108, 46, Sw, 1.6, 0.9);
flat('sp_hotel', 118, 34, Nw, 2.4, 2.0); flat('sp_europe', 128, 34, Nw, 2.4, 2.0); deco('int_guichet', 134, 48, Ew, 1.6, 1.6);
deco('int_ecran', 114, 38, Ww, 2.4, 0.8); deco('horloge', 132, 54, Sw, 3.0, 0.6); flat('sp_casque', 124, 54, Sw, 1.8, 1.6);
deco('tab_abstrait2', 123, 56, Nw, 1.6, 0.9); deco('tab_montagne', 126, 59, Ew, 1.6, 0.8);
deco('si_machine', 156, 46, Ew, 1.8, 1.0); deco('si_secours', 146, 34, Nw, 2.2, 0.9); flat('aff_energie', 140, 60, Sw, 2.2, 2.0);
flat('sp_bagages', 104, 8, Nw, 4.0, 3.0); flat('sp_equipage', 140, 8, Nw, 4.0, 3.0); flat('sp_graf4', 98, 20, Ww, 1.6, 1.4);
flat('aff_burger2', 110, 30, Sw, 3.0, 2.4); flat('sp_graf5', 140, 30, Sw, 1.8, 1.4); deco('int_exit', 127, 8, Nw, 3.6, 0.5);
deco('si_gants', 156, 22, Ew, 4.6, 1.0);
deco('si_incendie', 151, 8, Nw, 1.7, 0.9); deco('int_hublot', 125, 2, Nw, 1.6, 0.8); deco('pos_concert', 130, 2, Nw, 1.5, 0.8);   // poste de tir, sas

// --- Robots ---
const quad = (name, i, j, rot, enemy, extra = {}) => [name, 'assets/scifi/quadshell.json', enemy.type === 'crawler' ? 0.7 : 1.5, X(i), X(j), rot, 0.7,
  { anim: enemy.type === 'crawler' ? 'Look' : 'Idle', ...(enemy.type === 'crawler' ? { tint: 0xff7060, glow: 0xff3020 } : {}), ...extra, enemy }];
const soldier = (name, i, j, rot, more = {}) => quad(name, i, j, rot, { health: 60, type: 'soldier', ...more });
const crawler = (name, i, j, rot, more = {}) => quad('rampant-' + name, i, j, rot, { health: 20, type: 'crawler', ...more });   // « rampant » : éclats rouges
const kamikaze = (name, i, j, rot, more = {}) => [name, 'assets/scifi/quadshell.json', 0.6, X(i), X(j), rot, 0.7, { anim: 'Look', tint: 0xffc840, glow: 0xff8a00, enemy: { health: 15, type: 'kamikaze', ...more } }];
const shield = (name, i, j, rot, more = {}) => quad(name, i, j, rot, { health: 80, type: 'shield', ...more }, { tint: 0xa8bcd8 });
const medic = (name, i, j, fly, more = {}) => [name, 'assets/scifi/drone.json', 0.9, X(i), X(j), 0, 0.8, { anim: 'Idle', fly, tint: 0x80ffa0, glow: 0x20ff60, enemy: { health: 35, type: 'medic', ...more } }];
const brute = (name, i, j, rot, h = 2.6, more = {}) => [name, 'assets/scifi/trilobite.json', h, X(i), X(j), rot, 0.7, { anim: 'Idle', enemy: { health: 220, type: 'brute', ...more } }];
const R = (id, name, i, j, rot, more = {}) => robot(id, name, X(i), X(j), rot, more);   // robots animés Quaternius (T56)
const E = -Math.PI / 2, Wd = Math.PI / 2, S = Math.PI, N = 0;   // orientations (vers l'est, l'ouest, le sud, le nord)

const robots = [
  // hangars
  R('cyberGunner', 'hangarA-tireur', 12, 46, S),
  R('mechLeela', 'hangarA-mech', 16, 52, Wd),
  crawler('hangarA', 8, 47, S),
  R('cyberDrone', 'eclaireur-1', 5, 48, S, { group: 'eclaireurs' }),
  R('cyberWalker', 'couloir-marcheur', 25, 41, Wd),
  soldier('hangarB-soldat', 24, 50, E),
  R('cyberGunner', 'hangarB-tireur', 34, 47, Wd),
  kamikaze('hangarB-kamikaze', 28, 54, N, { skill: 'normal' }),
  R('mechStan', 'passerelle-mech', 38, 50, Wd, { skill: 'brutal' }),
  crawler('surcharge1', 24, 53, E, { group: 'surcharge', hidden: true }),
  crawler('surcharge2', 31, 45, Wd, { group: 'surcharge', hidden: true }),
  R('cyberWalker', 'surcharge3', 27, 47, N, { group: 'surcharge', hidden: true }),
  crawler('atelier', 5, 35, E),
  soldier('atelier-soldat', 9, 36, Wd, { skill: 'brutal' }),
  R('cyberGunner', 'bar-tireur', 14, 34, S),
  crawler('vestiaire', 29, 35, S),

  // terminal : une escouade avec son chef dans le hall (comptoirs et caisses pour se couvrir), une embuscade
  R('mechGeorge', 'hall-chef', 32, 23, S, { squad: 'hall', leader: true, health: 150 }),
  R('cyberGunner', 'hall-tireur1', 24, 16, S, { squad: 'hall' }),
  soldier('hall-soldat', 38, 26, Wd, { squad: 'hall' }),
  R('cyberMedic', 'hall-reparateur', 32, 19, S),
  R('cyberDrone', 'eclaireur-2', 22, 22, E, { group: 'eclaireurs' }),
  R('cyberWalker', 'comptoirs1', 18, 27, N, { group: 'comptoirs', hidden: true }),
  kamikaze('comptoirs2', 26, 28, N, { group: 'comptoirs', hidden: true }),
  crawler('comptoirs3', 41, 15, S, { group: 'comptoirs', hidden: true }),
  shield('restaurant-bouclier', 15, 8, S),
  crawler('restaurant', 22, 9, Wd),
  R('cyberWalker', 'cuisine-marcheur', 26, 5, Wd),
  crawler('toilettes', 33, 7, S),
  R('cyberGunner', 'boutique-tireur', 4, 23, E, { skill: 'normal' }),
  crawler('boutique', 9, 27, N),
  soldier('tour-garde', 5, 12, E),
  R('mechMike', 'vigie-chef', 8, 3, S, { squad: 'vigie', leader: true, health: 130 }),
  R('cyberGunner', 'vigie-tireur', 9, 7, Wd, { squad: 'vigie' }),

  // entrepôts
  crawler('bagages', 41, 33, S),
  R('mechStan', 'fret-chef', 52, 42, Wd, { squad: 'fret', leader: true, health: 140 }),
  soldier('fret-soldat', 48, 38, S, { squad: 'fret' }),
  shield('fret-bouclier', 56, 39, Wd, { squad: 'fret' }),
  medic('pause-reparateur', 50, 54, 2.2),
  R('cyberDrone', 'eclaireur-3', 50, 38, S, { group: 'eclaireurs' }),
  crawler('rayonnages1', 44, 40, E, { group: 'rayonnages', hidden: true }),
  crawler('rayonnages2', 53, 48, N, { group: 'rayonnages', hidden: true }),
  kamikaze('rayonnages4', 58, 49, Wd, { group: 'rayonnages', hidden: true }),
  soldier('mezzanine-soldat', 43, 47, E),
  soldier('douane-soldat', 66, 38, S),
  R('cyberWalker', 'douane-marcheur', 68, 41, Wd, { skill: 'brutal' }),
  R('cyberCrusher', 'froid-ecraseur', 71, 48, Wd),
  R('cyberWalker', 'froid1', 68, 50, Wd, { group: 'froid', hidden: true }),
  R('cyberWalker', 'froid2', 72, 53, Wd, { group: 'froid', hidden: true }),
  crawler('froid3', 66, 54, N, { group: 'froid', hidden: true }),
  kamikaze('givre1', 66, 47, E, { group: 'givre', hidden: true }),
  kamikaze('givre2', 70, 46, S, { group: 'givre', hidden: true }),
  crawler('pause', 51, 55, Wd),
  soldier('pause-soldat', 47, 56, E),

  // quais
  R('cyberWalker', 'passerelle-marcheur', 52, 21, Wd),
  R('mechLeela', 'embarquement-chef', 62, 22, Wd, { squad: 'embarquement', leader: true, health: 130 }),
  R('cyberGunner', 'embarquement-tireur1', 59, 19, Wd, { squad: 'embarquement' }),
  soldier('embarquement-soldat', 64, 25, Wd, { squad: 'embarquement' }),
  R('cyberMedic', 'embarquement-reparateur', 63, 20, Wd),
  R('cyberDrone', 'eclaireur-4', 65, 18, Wd, { group: 'eclaireurs' }),
  crawler('renforts1', 48, 21, E, { group: 'renforts', hidden: true }),
  crawler('renforts2', 51, 22, E, { group: 'renforts', hidden: true }),
  R('cyberHeavy', 'carburant-lourd', 71, 24, S),
  R('cyberDrone', 'eclaireur-5', 72, 25, Wd, { group: 'eclaireurs' }),
  kamikaze('carburant1', 69, 27, E, { group: 'carburant', hidden: true }),
  kamikaze('carburant2', 76, 18, S, { group: 'carburant', hidden: true }),
  kamikaze('carburant3', 68, 24, S, { group: 'carburant', hidden: true }),
  crawler('vip', 61, 29, Wd, { skill: 'normal' }),
];
// arène du pas de tir : trois vagues, le Mech de combat dans la dernière
const wave = (g, list) => list.map(([name, i, j, type, more = {}]) => {
  const e = { group: g, hidden: true, ...more };
  if (type === 'bossMech') return R('mechGeorge', name, i, j, S, { type, health: 900, h: 3.4, ...e });
  if (type === 'kamikaze') return kamikaze(name, i, j, S, e);
  if (type === 'shield') return shield(name, i, j, S, e);
  if (type === 'crawler') return crawler(name, i, j, S, e);
  return R(type, name, i, j, S, e);
});
robots.push(
  ...wave('tir1', [['t1-tireur1', 52, 6, 'cyberGunner'], ['t1-tireur2', 70, 8, 'cyberGunner'], ['t1-marcheur1', 56, 12, 'cyberWalker'],
    ['t1-marcheur2', 66, 12, 'cyberWalker'], ['t1-rampant1', 50, 10, 'crawler'], ['t1-rampant2', 72, 11, 'crawler']]),
  ...wave('tir2', [['t2-bouclier1', 55, 7, 'shield', { squad: 't2', leader: true }], ['t2-bouclier2', 68, 7, 'shield', { squad: 't2' }],
    ['t2-reparateur', 58, 6, 'cyberMedic'], ['t2-drone', 58, 10, 'cyberDrone'], ['t2-kamikaze1', 50, 13, 'kamikaze'], ['t2-kamikaze2', 73, 13, 'kamikaze']]),
  ...wave('tir3', [['mech-de-combat', 56, 9, 'bossMech'], ['t3-mech1', 52, 5, 'mechStan', { squad: 't3' }], ['t3-mech2', 71, 5, 'mechMike', { squad: 't3' }]]),
);

// --- Décor : [nom, modèle, hauteur, x, z, rotation, réduction de la boîte, options] ---
const F = 'assets/furniture/', U = 'assets/urban/', A = 'assets/arcade/', MK = 'assets/market/', SP = 'assets/space/', PR = 'assets/props/';
let n = 0;
const P = (path, h, x, z, rot = 0, shrink = 0.9, opt) => ['deco' + (n++), path, h, x, z, rot, shrink, ...(opt ? [opt] : [])];
const screen = color => ({ use: { screen: true, glow: color } });
const soda = { use: { heal: 10, max: 3, say: 'Mmm, robot-free soda.', empty: 'Plus rien dans la machine.' } };
const sink = { use: { heal: 5, max: 2, say: 'Refreshing.', empty: 'Plus d\'eau.' } };
const fridge = { use: { heal: 10, max: 2, say: 'Cold beer. Hero fuel.', empty: 'Le frigo est vide.' } };
const coffee = { use: { heal: 5, max: 2, say: 'Space coffee. Tastes like jet fuel.', empty: 'Plus de café.' } };
const desk = (x, z, color, rot = 0) => [
  P(F + 'desk.json', 0.78, x, z, rot), P(F + 'computerScreen.json', 0.45, x - Math.sin(rot) * 0.2, z - Math.cos(rot) * 0.2, rot, 0.9, { fly: 0.78, ...screen(color) }),
  P(F + 'chairDesk.json', 1.0, x + Math.sin(rot) * 0.9, z + Math.cos(rot) * 0.9, rot + Math.PI, 0.8)];
const decor = [
  // hangar A : un cargo en révision, caisses, fûts, tracteur
  P(SP + 'craft_cargoA.json', 3.0, 22, 100, 0.35, 0.85),
  P(PR + 'crate.json', 1.2, X(5), X(45), 0.2, 0.95), P(PR + 'crate.json', 1.2, X(14), X(47), -0.3, 0.95), P(PR + 'crate.json', 1.2, X(16), X(55), 0.1, 0.95),
  P(SP + 'machine_barrelLarge.json', 2.0, X(4), X(55), 0, 0.85), P(SP + 'machine_generator.json', 1.6, X(17), X(44), 0, 0.85),
  P(U + 'truck-flat.json', 1.6, X(9), X(45), 0, 0.9), P(U + 'pallet.json', 0.3, X(13), X(55)),
  P(SP + 'rocket_fuelA.json', 1.0, X(11), X(55), 0, 0.85),
  // hangar B : chasseur léger, cargo de mineur, établi ; rien de haut près de la passerelle
  P(SP + 'craft_speederA.json', 1.4, 52, 96, -0.4, 0.85), P(SP + 'craft_miner.json', 2.2, 64, 104, 0.6, 0.85),
  P(PR + 'crate.json', 1.2, X(24), X(45), 0, 0.95), P(PR + 'crate.json', 1.2, X(33), X(49), 0.4, 0.95),
  P(SP + 'machine_wireless.json', 1.6, X(23), X(55), 0, 0.85), P(U + 'pallet.json', 0.3, X(34), X(54)),
  // couloir de service
  P(F + 'trashcan.json', 0.6, 7, 83.4), P(U + 'detail-bench.json', 0.8, 40, 80.6, Math.PI), P(SP + 'pipe_straight.json', 0.8, X(20), 83.5, Math.PI / 2, 0.5),
  // atelier : établis, générateurs, casiers
  ...desk(X(7), X(34) + 0.2, 0xffa040), P(SP + 'machine_generator.json', 1.6, X(9), X(37), 0, 0.85),
  P(F + 'bookcaseClosedWide.json', 2.0, 21.4, X(36), -Math.PI / 2), P(PR + 'crate.json', 1.0, X(8), X(37)),
  // bar des pilotes : comptoir, tabourets, tables, frigo, enceinte, flipper
  P(F + 'kitchenBar.json', 1.1, X(17), 67.6, Math.PI), P(F + 'kitchenBar.json', 1.1, X(18), 67.6, Math.PI),
  P(F + 'stoolBar.json', 0.8, X(17), 69.2), P(F + 'stoolBar.json', 0.8, X(18), 69.2),
  P(F + 'table.json', 0.8, X(14), X(36)), P(F + 'chair.json', 0.9, X(14), X(37) - 0.6, Math.PI), P(F + 'chair.json', 0.9, X(15), X(36), -Math.PI / 2),
  P(F + 'kitchenFridgeLarge.json', 2.0, 39.4, X(33) - 0.2, -Math.PI / 2, 0.9, fridge),
  P(A + 'pinball.json', 1.3, 27, X(33), Math.PI / 2, 0.9),
  P(F + 'speaker.json', 1.0, 26.5, 77.4, Math.PI / 2, 0.9, { use: { sound: 'musicbox', say: 'Pilots and their music boxes.' } }),
  // réserve du contrebandier (secret)
  P(F + 'cardboardBoxClosed.json', 0.6, X(23), X(34)), P(F + 'cardboardBoxOpen.json', 0.6, X(24), X(36)), P(F + 'lampRoundFloor.json', 1.4, X(21) + 0.3, X(34) - 0.3),
  // vestiaire : casiers, lavabos, douche, banc
  P(F + 'bookcaseClosedWide.json', 2.0, 55.4, X(34), Math.PI / 2), P(F + 'bookcaseClosedWide.json', 2.0, 55.4, X(36), Math.PI / 2),
  P(F + 'bathroomSink.json', 0.9, 62, 66.4, 0, 0.9, sink), P(F + 'bathroomSink.json', 0.9, 64, 66.4, 0),
  P(F + 'shower.json', 2.0, X(34), X(37), -Math.PI / 2, 0.9), P(U + 'detail-bench.json', 0.8, X(30), X(37), Math.PI),
  // épave (secret)
  P(SP + 'craft_racer.json', 1.2, 62, 116, 1.4, 0.85), P(PR + 'crate.json', 1.0, X(28), X(57)),

  // hall des départs : comptoirs d'enregistrement, bancs, distributeurs, borne d'arcade, plantes, caisses (abris de l'escouade)
  P(F + 'kitchenBar.json', 1.1, X(38), X(16), -Math.PI / 2), P(F + 'kitchenBar.json', 1.1, X(38), X(17), -Math.PI / 2),
  P(F + 'kitchenBar.json', 1.1, X(38), X(22), -Math.PI / 2), P(F + 'kitchenBar.json', 1.1, X(38), X(23), -Math.PI / 2),
  P(F + 'computerScreen.json', 0.45, X(38) + 0.2, X(16), -Math.PI / 2, 0.9, { fly: 1.1, ...screen(0x50a0e0) }),
  P(F + 'computerScreen.json', 0.45, X(38) + 0.2, X(23), -Math.PI / 2, 0.9, { fly: 1.1, ...screen(0x50a0e0) }),
  P(U + 'detail-bench.json', 0.8, X(24), X(27), Math.PI / 2), P(U + 'detail-bench.json', 0.8, X(32), X(27), Math.PI / 2),
  P(U + 'detail-bench.json', 0.8, X(24), X(15), Math.PI / 2), P(U + 'detail-bench.json', 0.8, X(32), X(15), Math.PI / 2),
  P(A + 'vending-machine.json', 1.9, 51, 59.4, Math.PI, 0.9, soda), P(A + 'vending-machine.json', 1.9, 53, 59.4, Math.PI, 0.9, soda),
  P(A + 'arcade-machine.json', 1.8, 72, 59.4, Math.PI, 0.9, screen(0xff60c0)), P(A + 'claw-machine.json', 1.8, 74.2, 59.3, Math.PI, 0.9),
  P(F + 'pottedPlant.json', 1.4, 26.6, 26.6), P(F + 'pottedPlant.json', 1.4, 89.4, 26.6), P(F + 'pottedPlant.json', 1.4, 89.4, 59.4),
  P(PR + 'crate.json', 1.2, X(31), X(18), 0.3, 0.95), P(PR + 'crate.json', 1.2, X(26), X(23), -0.2, 0.95), P(PR + 'crate.json', 1.2, X(40), X(20), 0.1, 0.95),
  P(F + 'trashcan.json', 0.6, X(20) + 1.3, X(18)), P(F + 'trashcan.json', 0.6, X(36) - 1.3, X(24)),
  P(F + 'cardboardBoxClosed.json', 0.6, X(42), X(27)), P(F + 'cardboardBoxClosed.json', 0.6, X(43), X(27), 0.4),
  // restaurant : comptoir, tables ; cuisine : machine à café
  P(F + 'kitchenBar.json', 1.1, X(14), X(4), Math.PI / 2), P(F + 'kitchenBar.json', 1.1, X(14), X(5), Math.PI / 2),
  ...[[17, 5], [20, 5], [17, 8], [20, 8]].flatMap(([i, j]) => [P(F + 'tableRound.json', 0.8, X(i), X(j)), P(F + 'chair.json', 0.9, X(i), X(j) + 0.7, Math.PI), P(F + 'chair.json', 0.9, X(i), X(j) - 0.7, 0)]),
  P(F + 'kitchenCabinet.json', 0.9, 57.4, X(3), -Math.PI / 2, 0.9), P(F + 'kitchenCoffeeMachine.json', 0.4, 57.4, X(3), -Math.PI / 2, 0.9, { fly: 0.9, ...coffee }),
  // toilettes : WC à l'ouest, lavabos sous le miroir
  P(F + 'toilet.json', 0.8, 60.6, X(8), 0, 0.9, { use: { heal: 5, max: 2, say: 'Not my proudest drink.', empty: 'Ça suffit comme ça.' } }),
  P(F + 'toilet.json', 0.8, 60.6, X(10), 0),
  P(F + 'bathroomSink.json', 0.9, 65.2, 10.4, 0, 0.9, sink), P(F + 'bathroomSink.json', 0.9, 66.8, 10.4, 0),
  // local technique (secret)
  P(SP + 'machine_generator.json', 1.6, X(39), X(7), 0, 0.85), P(PR + 'crate.json', 1.0, X(38), X(10)),
  // boutique hors taxes
  P(MK + 'shelf-boxes.json', 1.8, X(6), X(25), 0, 0.85), P(MK + 'shelf-bags.json', 1.8, X(8), X(25), 0, 0.85),
  P(MK + 'cash-register.json', 1.1, X(9), X(22), Math.PI / 2, 0.85), P(MK + 'display-fruit.json', 1.0, X(4), X(28), 0, 0.85),
  P(MK + 'shopping-cart.json', 1.0, X(7), X(27), 0.6, 0.8),
  // réserve et cachette (secret)
  P(F + 'cardboardBoxClosed.json', 0.6, X(3), X(17)), P(F + 'cardboardBoxOpen.json', 0.6, X(4), X(19)),
  P(F + 'cardboardBoxClosed.json', 0.6, X(10), X(19)), P(F + 'lampRoundFloor.json', 1.4, 21.3, 37),
  // pied de la tour et vigie : pupitres, radar, antenne
  P(F + 'coatRackStanding.json', 1.8, 7, 29.4), P(U + 'detail-bench.json', 0.8, X(8), 29.4, Math.PI),
  ...desk(X(6), X(3), 0x40ff80), ...desk(X(10) - 0.6, X(3), 0xffa040), ...desk(X(9), X(6), 0x40ff80, -Math.PI / 2),
  P(SP + 'machine_wireless.json', 1.8, X(5) + 0.3, 4.8, 0, 0.85),
  // armurerie (secret)
  P(PR + 'crate.json', 1.0, X(3), X(6)), P(F + 'bookcaseClosed.json', 2.0, 6, 4.5, 0, 0.9),

  // couloir des bagages : chariot, valises
  P(F + 'cardboardBoxClosed.json', 0.6, X(42), X(33)), P(U + 'detail-barrier-type-a.json', 1.0, X(40), X(34), Math.PI / 2, 0.9),
  // entrepôt : rayonnages (allées), caisses, palettes, chariot élévateur ; rien de haut près de la mezzanine
  P(MK + 'shelf-boxes.json', 1.8, X(58), X(42) + 0.4, 0, 0.85),
  P(PR + 'crate.json', 1.2, X(49), X(47), 0.1, 0.95), P(PR + 'crate.json', 1.0, X(50), X(47), -0.4),
  P(PR + 'crate.json', 1.2, X(44), X(38), 0.2, 0.95), P(PR + 'crate.json', 1.2, X(46), X(41), -0.3, 0.95),
  P(PR + 'crate.json', 1.2, X(53), X(39), 0.2, 0.95), P(PR + 'crate.json', 1.2, X(57), X(46), -0.3, 0.95), P(PR + 'crate.json', 1.2, X(55), X(47), 0.1, 0.95),
  P(PR + 'crate.json', 1.2, X(60), X(41), 0.4, 0.95), P(U + 'pallet.json', 0.3, X(58), X(38)), P(PR + 'crate.json', 1.0, X(58), X(38), 0.3),
  P(PR + 'crate.json', 1.0, X(52), X(37), 0.5),
  // mezzanine : caisses basses
  P(PR + 'crate.json', 1.0, X(42), X(47)), P(F + 'cardboardBoxClosed.json', 0.6, X(44), X(49)),
  // bureau des douanes : bureaux, casiers, portemanteau, scanner
  ...desk(X(66), X(37), 0x50a0e0), ...desk(X(68) + 0.5, X(37), 0x60c080),
  P(F + 'bookcaseClosedWide.json', 2.0, 141.4, 80.5, -Math.PI / 2),
  P(SP + 'machine_wireless.json', 1.6, X(64) + 0.3, X(42), 0, 0.85),
  // salle des saisies (secret)
  P(PR + 'crate.json', 1.0, X(76), X(37)), P(F + 'cardboardBoxOpen.json', 0.6, X(77), X(41)), P(F + 'books.json', 0.25, X(74), X(36), 0, 0.5),
  // chambre froide : congélateurs, cartons, caisses
  P(MK + 'freezers-standing.json', 2.0, 130, 92.8, 0, 0.85), P(MK + 'freezers-standing.json', 2.0, 134.5, 92.8, 0, 0.85),
  P(MK + 'freezers-standing.json', 2.0, 149.2, X(50), -Math.PI / 2, 0.85), P(PR + 'crate.json', 1.0, X(68), X(53)), P(PR + 'crate.json', 1.0, X(71), X(51), 0.4),
  P(F + 'cardboardBoxClosed.json', 0.6, X(65), X(51)),
  // salle de pause des manutentionnaires
  P(F + 'kitchenFridgeLarge.json', 2.0, 107.4, X(54), -Math.PI / 2, 0.9, fridge), P(A + 'vending-machine.json', 1.9, 107.4, X(56), -Math.PI / 2, 0.9, soda),
  P(F + 'table.json', 0.8, X(48), X(55)), P(F + 'chair.json', 0.9, X(48), X(56) - 0.4, Math.PI), P(F + 'chair.json', 0.9, X(48), X(54) + 0.4, 0),
  P(F + 'kitchenCoffeeMachine.json', 0.4, X(48), X(55), 0, 0.9, { fly: 0.8, ...coffee }),

  // passerelle télescopique
  P(F + 'pottedPlant.json', 1.4, 113, 40.6),
  // salle d'embarquement : rangées de sièges, distributeurs, comptoir, écrans
  ...[58, 61, 64].flatMap(i => [P(U + 'detail-bench.json', 0.8, X(i), X(20), 0), P(U + 'detail-bench.json', 0.8, X(i), X(24), Math.PI)]),
  P(A + 'vending-machine.json', 1.9, 133.4, X(18), -Math.PI / 2, 0.9, soda), P(F + 'kitchenBar.json', 1.1, X(65), X(25), 0),
  P(F + 'televisionModern.json', 0.8, X(65), 34.6, 0, 0.9, { fly: 1.8, ...screen(0x60c0ff) }),
  P(PR + 'crate.json', 1.2, X(59), X(22), 0.3, 0.95), P(PR + 'crate.json', 1.2, X(63), X(22), -0.2, 0.95),
  // salon VIP (secret)
  P(F + 'loungeSofa.json', 0.85, X(59), X(30) + 0.4, Math.PI), P(F + 'tableCoffee.json', 0.5, X(59), X(29)),
  P(F + 'speaker.json', 1.0, 125.4, X(28), -Math.PI / 2, 0.9, { use: { sound: 'musicbox', say: 'VIP lounge. Very Impressive Pianola.' } }),
  // dépôt de carburant : cuves, conduites
  P(SP + 'machine_barrelLarge.json', 2.6, X(70), X(19), 0, 0.85), P(SP + 'machine_barrelLarge.json', 2.6, X(73), X(19), 0, 0.85),
  P(SP + 'machine_barrelLarge.json', 2.6, X(76), X(23), 0, 0.85), P(SP + 'pipe_straight.json', 0.8, X(72), X(27), 0, 0.5),
  // pas de tir : la navette, pièces de fusée, caisses (abris)
  P(SP + 'craft_cargoB.json', 3.6, X(63), 15, Math.PI, 0.8),
  P(SP + 'rocket_baseA.json', 2.4, X(52), X(5), 0, 0.85), P(SP + 'rocket_baseB.json', 2.4, X(70), X(12), 0.5, 0.85),
  P(PR + 'crate.json', 1.2, X(55), X(10), 0.3, 0.95), P(PR + 'crate.json', 1.2, X(68), X(9), -0.4, 0.95), P(PR + 'crate.json', 1.2, X(59), X(13), 0.1, 0.95),
  P(SP + 'satelliteDish.json', 1.6, X(50), X(13), 0.6, 0.85),
];

// --- Lumières (y : hauteur absolue, sous le plafond) ---
const lights = [
  // hangars
  { x: X(8), y: 9.2, z: X(48), color: 0xe8f0ff, intensity: 70, distance: 30 },
  { x: X(14), y: 9.2, z: X(53), color: 0xe8f0ff, intensity: 60, distance: 28 },
  { x: X(27), y: 9.2, z: X(49), color: 0xe8f0ff, intensity: 65, distance: 30 },
  { x: X(34), y: 9.2, z: X(52), color: 0xffd8a0, intensity: 45, distance: 24 },
  { x: X(12), y: 3.6, z: X(40) + 1, color: 0xfff0d0, intensity: 16, distance: 12 },
  { x: X(30), y: 3.6, z: X(40) + 1, color: 0xfff0d0, intensity: 16, distance: 12 },
  { x: X(37), y: 3.6, z: X(34), color: 0xfff0d0, intensity: 14, distance: 12 },
  { x: X(6), y: 3.6, z: X(35), color: 0xffb060, intensity: 20, distance: 12 },        // atelier
  { x: X(16), y: 2.8, z: X(35), color: 0xff9050, intensity: 22, distance: 12 },       // bar
  { x: X(30), y: 2.6, z: X(35), color: 0xe8f4ff, intensity: 18, distance: 10 },       // vestiaire
  { x: X(23), y: 2.4, z: X(35), color: 0xffa040, intensity: 10, distance: 8 },        // réserve secrète
  { x: X(30), y: 2.8, z: X(57) + 1, color: 0x90b0ff, intensity: 10, distance: 9 },    // épave
  // terminal
  { x: X(20), y: 8.2, z: X(21), color: 0xf4f0e0, intensity: 60, distance: 28 },
  { x: X(32), y: 8.2, z: X(21), color: 0xf4f0e0, intensity: 60, distance: 28 },
  { x: X(41), y: 8.2, z: X(21), color: 0xf4f0e0, intensity: 45, distance: 24 },
  { x: X(17), y: 3.0, z: X(6), color: 0xffd0a0, intensity: 24, distance: 13 },        // restaurant
  { x: X(26), y: 2.6, z: X(5), color: 0xffffff, intensity: 14, distance: 9 },         // cuisine
  { x: X(32), y: 2.6, z: X(7), color: 0xe8f4ff, intensity: 16, distance: 10 },        // toilettes
  { x: X(38), y: 2.6, z: X(8), color: 0xff8040, intensity: 10, distance: 8 },         // local technique
  { x: X(6), y: 3.0, z: X(24), color: 0xf0fff0, intensity: 24, distance: 12 },        // boutique
  { x: X(5), y: 2.6, z: X(18), color: 0xffd8a0, intensity: 10, distance: 8 },         // réserve
  { x: X(9), y: 2.2, z: X(18), color: 0xffa040, intensity: 8, distance: 6 },          // cachette
  { x: X(6), y: 3.0, z: X(12), color: 0xd8e8ff, intensity: 16, distance: 10 },        // pied de la tour
  { x: X(8), y: 14.4, z: X(5), color: 0xd8e8ff, intensity: 24, distance: 14 },        // vigie
  { x: X(2), y: 14.0, z: X(4), color: 0xff6040, intensity: 8, distance: 6 },          // armurerie
  // entrepôts
  { x: X(41), y: 2.8, z: X(32), color: 0xffe0a0, intensity: 12, distance: 10 },
  { x: X(46), y: 7.4, z: X(40), color: 0xfff0d0, intensity: 45, distance: 24 },
  { x: X(56), y: 7.4, z: X(43), color: 0xfff0d0, intensity: 45, distance: 24 },
  { x: X(44), y: 7.4, z: X(48), color: 0xffd8a0, intensity: 25, distance: 16 },
  { x: X(67), y: 2.8, z: X(39), color: 0xd8e8ff, intensity: 20, distance: 12 },       // douanes
  { x: X(75), y: 2.6, z: X(39), color: 0xffa040, intensity: 10, distance: 8 },        // saisies
  { x: X(68), y: 3.2, z: X(50), color: 0x90d0ff, intensity: 18, distance: 14 },       // chambre froide
  { x: X(50), y: 2.8, z: X(55), color: 0xffd8a0, intensity: 18, distance: 11 },       // salle de pause
  // quais
  { x: X(51), y: 2.8, z: X(21), color: 0xe0e8ff, intensity: 16, distance: 12 },
  { x: X(60), y: 4.0, z: X(21), color: 0xf4f0e0, intensity: 30, distance: 16 },
  { x: X(64), y: 4.0, z: X(24), color: 0xf4f0e0, intensity: 26, distance: 14 },
  { x: X(59), y: 2.6, z: X(29), color: 0xffb060, intensity: 12, distance: 9 },        // salon VIP
  { x: X(72), y: 5.4, z: X(22), color: 0x80ff60, intensity: 26, distance: 18 },       // carburant
  { x: X(56), y: 15, z: X(9), color: 0xd0e0ff, intensity: 90, distance: 36 },         // pas de tir
  { x: X(70), y: 15, z: X(9), color: 0xd0e0ff, intensity: 90, distance: 36 },
  { x: X(63), y: 2.6, z: X(1) + 1, color: 0x80ff80, intensity: 14, distance: 9 },     // sas
];

export default {
  id: 'spatioport',
  lamp: 'disque', doorLook: { tex: 'blue_metal_plate.jpg', color: 0xe8eef4 },   // T78
  name: 'Spatioport',
  music: 'spatioport',                                // T59 : musique du niveau (assets/music)
  par: 20 * 60,                                       // temps de référence (T33), à ajuster selon les parties de Chris
  bonus: { kind: 'group', group: 'eclaireurs', text: 'Abattre les cinq drones éclaireurs du spatioport' },
  cell: 2,
  wallTop: 12,
  zones: {
    hangars: { wallTex: 'blue_metal_plate.jpg', fog: [0x14181e, 14, 52], hemi: [0xdce4f0, 0x24262a, 0.75], moon: 0.05, ambience: 'hangar', reverb: 'hall' },
    controle: { wallTex: 'beige_wall_001.jpg', fog: [0x16161a, 14, 52], hemi: [0xf0ece4, 0x2a2622, 0.8], moon: 0.05, ambience: 'controle', reverb: 'hall' },
    entrepots: { wallTex: 'corrugated_iron_02.jpg', fog: [0x101214, 8, 42], hemi: [0xb8c0c8, 0x18181a, 0.55], moon: 0, ambience: 'parking', reverb: 'parking' },
    quais: { wallTex: 'metal_plate_02.jpg', fog: [0x12141a, 14, 54], hemi: [0xd8e0f0, 0x202228, 0.7], moon: 0.08, ambience: 'vaisseau', reverb: 'hall' },
  },
  legend,
  start: [6, 53, 0],
  rows,
  decals,
  keys: [
    { color: 'yellow', x: X(73), z: X(54) },              // au fond de la chambre froide
    { color: 'red', x: X(76), z: X(28) },                 // au fond du dépôt de carburant
  ],
  pickups: [
    // hangars
    { type: 'shells', x: X(4), z: X(46) }, { type: 'health', x: X(17), z: X(56) }, { type: 'bullets', x: X(12), z: X(44) },
    { type: 'armor', x: X(24), z: X(54) }, { type: 'shells', x: X(36), z: X(47) }, { type: 'rockets', x: X(38), z: X(55) },
    { type: 'drill', x: X(4), z: X(34) }, { type: 'medkit', x: X(10), z: X(38) },                    // atelier
    { type: 'charges', x: X(19), z: X(38) }, { type: 'health', x: X(15), z: X(33) },                  // bar des pilotes
    { type: 'holo', x: X(22), z: X(35) }, { type: 'armor', x: X(24), z: X(34) }, { type: 'rockets', x: X(21), z: X(36) },   // réserve secrète
    { type: 'medkit', x: X(28), z: X(38) }, { type: 'bullets', x: X(5), z: X(41) }, { type: 'grenades', x: X(37), z: X(33) },
    { type: 'stim', x: X(31), z: X(58) }, { type: 'medkit', x: X(33), z: X(57) }, { type: 'shrinkcells', x: X(29), z: X(58) },   // épave
    // terminal
    { type: 'health', x: X(14), z: X(14) }, { type: 'shells', x: X(43), z: X(14) }, { type: 'bullets', x: X(14), z: X(28) },
    { type: 'armor', x: X(44), z: X(28) }, { type: 'grenades', x: X(30), z: X(14) },
    { type: 'medkit', x: X(22), z: X(10) }, { type: 'shells', x: X(13), z: X(9) }, { type: 'health', x: X(27), z: X(7) },
    { type: 'health', x: X(35), z: X(6) }, { type: 'bullets', x: X(3), z: X(22) }, { type: 'shells', x: X(10), z: X(28) },
    { type: 'armor', x: X(38), z: X(6) }, { type: 'rockets', x: X(40), z: X(9) }, { type: 'medkit', x: X(37), z: X(10) },   // local technique
    { type: 'rocket', x: X(9), z: X(18) }, { type: 'medkit', x: X(10), z: X(17) },                    // cachette
    { type: 'health', x: X(4), z: X(14) }, { type: 'shells', x: X(10), z: X(7) }, { type: 'bullets', x: X(5), z: X(5) },
    { type: 'shrinker', x: X(2), z: X(5) }, { type: 'shrinkcells', x: X(3), z: X(3) }, { type: 'armor', x: X(2), z: X(3) },   // armurerie
    // entrepôts
    { type: 'health', x: X(41), z: X(30) }, { type: 'shells', x: X(42), z: X(37) },
    { type: 'rocket', x: X(62), z: X(50) }, { type: 'health', x: X(54), z: X(50) },
    { type: 'mines', x: X(43), z: X(50) }, { type: 'map', x: X(45), z: X(47) }, { type: 'armor', x: X(41), z: X(46) },   // mezzanine
    { type: 'boots', x: X(70), z: X(36) }, { type: 'nightvision', x: X(65), z: X(41) }, { type: 'shells', x: X(70), z: X(42) },   // douanes
    { type: 'medkit', x: X(77), z: X(36) }, { type: 'rockets', x: X(75), z: X(42) }, { type: 'armor', x: X(77), z: X(42) }, { type: 'grenades', x: X(74), z: X(41) },   // saisies
    { type: 'health', x: X(64), z: X(55) }, { type: 'shells', x: X(74), z: X(46) },
    { type: 'medkit', x: X(53), z: X(53) }, { type: 'bullets', x: X(46), z: X(57) },
    // quais
    { type: 'health', x: X(48), z: X(20) }, { type: 'shells', x: X(57), z: X(26) }, { type: 'bullets', x: X(66), z: X(17) },
    { type: 'armor', x: X(57), z: X(17) }, { type: 'medkit', x: X(66), z: X(26) },
    { type: 'medkit', x: X(57), z: X(28) }, { type: 'armor', x: X(62), z: X(28) }, { type: 'rockets', x: X(62), z: X(30) }, { type: 'charges', x: X(57), z: X(30) },   // salon VIP
    { type: 'health', x: X(68), z: X(29) }, { type: 'shells', x: X(77), z: X(17) },
    { type: 'medkit', x: X(49), z: X(4) }, { type: 'armor', x: X(77), z: X(14) }, { type: 'rockets', x: X(49), z: X(14) }, { type: 'bullets', x: X(77), z: X(4) },
  ],
  switches: [
    { x: 6.25, z: X(50), target: 'porte-atelier' },                  // hangar A, mur ouest : la porte de l'atelier (temporisée)
    { x: X(4), z: 77.75, target: 'porte-atelier' },                  // atelier : ressortir
    { id: 'atelier', x: X(8), z: 66.25 },                             // atelier, mur nord
    { id: 'grue', x: 77.75, z: X(54) },                               // bout de la passerelle de la grue
    { id: 'tour', x: X(8), z: 4.25 },                                 // vigie, mur nord
    { x: 10.25, z: X(5), hidden: true, target: 'armurerie' },         // vigie, mur ouest
    { id: 'rideau', x: 82.25, z: X(43) },                             // entrepôt, mur ouest
    { id: 'douane', x: 141.75, z: X(38) },                            // bureau des douanes, mur est
    { id: 'cible-saisies', x: X(58), z: 72.25, y: 6.6, shootable: true, hidden: true },   // tout en haut du mur nord de l'entrepôt
  ],
  mirrors: [
    { x: 63, z: 66.02, y: 1.55, w: 3, h: 1.2, rot: 0 },               // vestiaire des mécanos
    { x: 66, z: 10.02, y: 1.55, w: 3, h: 1.2, rot: 0 },               // toilettes du terminal
  ],
  fixtures: [
    { kind: 'fountain', x: 89.5, z: 38, rot: -Math.PI / 2 },          // hall des départs
    { kind: 'turret', x: X(75), z: X(5), rot: Math.PI * 0.75 },        // poste de tir surélevé
  ],
  ladders: [
    { x: X(75), z: 14, rot: 0, top: 2.8 },                            // pas de tir → poste de tir
  ],
  teleports: [{ id: 'saisies', x: X(69), z: X(41), to: [X(75), X(39), Math.PI / 2], oneWay: false, active: false }],
  arenas: [{ id: 'pas-de-tir', area: [49, 4, 77, 14], doors: ['porte-pas-de-tir', 'sas-navette'], waves: ['tir1', 'tir2', 'tir3'], pause: 3 }],
  barrels: [
    { x: X(15), z: X(45) }, { x: X(15) + 0.9, z: X(45) + 0.4 }, { x: X(26), z: X(52) }, { x: X(35), z: X(44) },
    { x: X(42), z: X(17) }, { x: X(42) + 0.8, z: X(17) + 0.5 }, { x: X(15), z: X(26) },
    { x: X(54), z: X(38) }, { x: X(60), z: X(45) }, { x: X(60) + 0.7, z: X(45) + 0.5 }, { x: X(72), z: X(54) - 0.6 },
    { x: X(58), z: X(25) }, { x: X(69), z: X(23) }, { x: X(75), z: X(26) }, { x: X(73), z: X(28) },
    { x: X(53), z: X(8) }, { x: X(73), z: X(10) }, { x: X(58), z: X(5) },
  ],
  triggers: [
    // hangars : la grue provoque une surcharge (panne et embuscade) ; grue + atelier = portail du terminal
    { when: { switches: ['grue'] }, do: [{ power: false, zone: 'hangars', time: 6 }, { spawn: 'surcharge' }, { say: 'Surcharge ! Le courant saute.' }] },
    { when: { switches: ['atelier'] }, do: [{ say: 'Un verrou cède quelque part.' }] },
    { when: { switches: ['grue', 'atelier'] }, delay: 0.5, do: [{ open: 'portail-terminal' }, { say: 'Le portail du terminal s\'ouvre.' }, { shake: 0.15 }] },
    // terminal
    { when: { enter: [13, 13, 44, 29] }, delay: 0.6, do: [{ spawn: 'comptoirs' }] },
    { when: { switches: ['tour'] }, do: [{ open: 'porte-embarquement' }, { say: 'Embarquement immédiat : la porte des quais s\'ouvre.' }] },
    // entrepôts : le couloir des bagages s'effondre derrière Jack
    { when: { enter: [41, 37, 62, 50] }, do: [{ collapse: [[40, 31], [41, 31], [42, 31]], tex: 'rock.png' }, { spawn: 'rayonnages' }, { say: 'Le plafond s\'effondre derrière toi !' }, { shake: 0.3 }] },
    { when: { switches: ['rideau'] }, do: [{ open: 'rideau-fret' }, { say: 'Le rideau du fret se lève.' }] },
    { when: { switches: ['douane'] }, do: [{ open: 'chambre-froide' }, { say: 'La chambre froide est déverrouillée.' }] },
    { when: { enter: [64, 46, 74, 55] }, delay: 0.4, do: [{ power: false, zone: 'entrepots', time: 9 }, { spawn: 'froid' }] },
    { when: { key: 'yellow' }, delay: 0.8, do: [{ spawn: 'givre' }] },
    { when: { switches: ['cible-saisies'] }, do: [{ teleport: 'saisies', on: true }, { say: 'Quelque chose s\'est allumé quelque part…' }] },
    // quais
    { when: { enter: [57, 17, 66, 26] }, delay: 1.0, do: [{ spawn: 'renforts' }] },
    { when: { key: 'red' }, delay: 0.6, do: [{ spawn: 'carburant' }, { say: 'Ça sent le kérosène… et pas que.' }] },
  ],
  lights,
  props: [...robots, ...decor],
};
