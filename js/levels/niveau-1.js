// Niveau 1 — Centre-ville envahi : rue, parking souterrain, immeuble de bureaux, toits.
// ⚠️ Solution et secrets : docs/spoilers/niveau-1.md (ne pas décrire à Chris).
// Grille 72 × 56 cases de 2 m, dessinée par rectangles (fill) sur un fond de murs ; i = colonne, j = ligne.
const W = 72, H = 56;
const X = i => i * 2 + 1;                 // centre d'une case (en mètres)

// --- Légende (garde-fou : une lettre ne peut être définie qu'une fois) ---
const legend = {};
const add = (ch, spec) => { if (legend[ch]) throw new Error('lettre de légende en double : ' + ch); legend[ch] = spec; };

// Murs pleins
add('#', { solid: true, top: 9.6, wallTex: 'wall.png' });                       // immeubles de briques
add('B', { solid: true, top: 13, wallTex: 'wall_lines.png' });                  // façade de l'immeuble de bureaux
add('I', { solid: true, top: 13, wallTex: 'beige_wall_001.jpg' });              // cloisons des bureaux
add('C', { solid: true, top: 9.6, wallTex: 'wall_garage.png' });                // béton du parking
add('H', { solid: true, top: 12, wallTex: 'wall_lines.png' });                  // bâtiments des toits
add(':', { solid: true, top: 10.9, wallTex: 'roof_plates.png' });               // parapet bas (on voit la rue par-dessus)
add('%', { solid: true, top: 12, wallTex: 'crack:wall_lines.png', breakable: { floor: 9.8, ceil: 12.6 } });

// Rue
add('a', { zone: 'rue', floor: 0, ceil: Infinity, floorTex: 'asphalt.png' });
add('_', { zone: 'rue', floor: 0.2, ceil: Infinity, floorTex: 'concrete_pavers.jpg' });
add('k', { zone: 'rue', floor: 0.2, ceil: Infinity, floorTex: 'concrete.png' });
add('G', { zone: 'rue', floor: 0.2, ceil: 3.4, top: 9.6, door: { id: 'grille-parking', locked: true } });
add('d', { zone: 'rue', floor: 0.2, ceil: 2.8, top: 9.6, door: {} });
add('u', { furnish: 'shop', innerWall: 'painted_plaster_wall.jpg', zone: 'rue', floor: 0.2, ceil: 3.4, floorTex: 'large_floor_tiles_02.jpg', ceilTex: 'roof_plates.png' });   // supérette
add('r', { furnish: 'storage', innerWall: 'grey_plaster.jpg', zone: 'rue', floor: 0.2, ceil: 3.0, floorTex: 'concrete.png', ceilTex: 'roof_plates.png' });              // réserve
add('c', { furnish: 'cafe', innerWall: 'plastered_wall_02.jpg', zone: 'rue', floor: 0.2, ceil: 3.4, floorTex: 'checkered_pavement_tiles.jpg', ceilTex: 'roof_plates.png' });                // café
add('q', { furnish: 'kitchen', furnishProps: false, innerWall: 'marble_tiles.jpg', zone: 'rue', floor: 0.2, ceil: 3.0, floorTex: 'tiles.png', ceilTex: 'roof_plates.png' });                // cuisine
add('j', { zone: 'rue', floor: 0.2, ceil: 2.8, top: 9.6, wallTex: 'wall.png', door: { secret: true } });
add('z', { zone: 'rue', floor: 0.2, ceil: 2.8, floorTex: 'planks.png', ceilTex: 'roof_plates.png', secret: true });
add('l', { zone: 'rue', floor: 5.6, ceil: Infinity, floorTex: 'metal.png', stepTex: 'wall.png', secret: true });
add('Y', { zone: 'rue', floor: 0.2, ceil: 3.0, top: 9.6, door: { key: 'yellow' } });
add('X', { zone: 'rue', floor: -1.4, ceil: 1.6, floorTex: 'tiles.png', ceilTex: 'roof_plates.png', exit: true });
const METRO = ['1', '2', '3', '4'];        // escalier de la station : -0,2 → -1,4
METRO.forEach((ch, k) => add(ch, { zone: 'rue', floor: -0.2 - 0.4 * k, ceil: 2.8 - 0.4 * k, floorTex: 'tiles.png', ceilTex: 'roof_plates.png', stepTex: 'tiles.png' }));

// Parking souterrain
add('p', { zone: 'parking', floor: -3.2, ceil: -0.2, floorTex: 'concrete_floor_worn_001.jpg', ceilTex: 'roof_plates.png' });
const RAMP = ['5', '6', '7', '8', '9', '0', '(', ')'];   // rampe : -0,2 (ligne 38) → -3,0 (ligne 31)
RAMP.forEach((ch, k) => add(ch, { zone: 'parking', floor: -0.2 - 0.4 * k, ceil: 3.0 - 0.4 * k, floorTex: 'concrete.png', ceilTex: 'roof_plates.png', stepTex: 'concrete.png' }));
add('i', { furnish: 'living', innerWall: 'worn_plaster_wall.jpg', zone: 'parking', floor: -3.0, ceil: -0.6, floorTex: 'tiles.png', ceilTex: 'roof_plates.png' });          // loge du gardien
add('Q', { zone: 'parking', floor: -3.2, ceil: -1.0, door: {} });
add('!', { zone: 'parking', floor: -3.2, ceil: -1.0, door: { id: 'placard-loge', locked: true } });
add('?', { zone: 'parking', floor: -3.0, ceil: -0.8, floorTex: 'planks.png', ceilTex: 'roof_plates.png', secret: true });
add('=', { zone: 'parking', floor: -3.2, ceil: -1.0, door: { id: 'porte-archives', locked: true, timed: 6 } });
add('[', { zone: 'parking', floor: -2.8, ceil: 0.2, floorTex: 'concrete.png', stepTex: 'concrete.png' });
add('N', { furnish: 'storage', innerWall: 'grey_plaster.jpg', zone: 'parking', floor: -2.4, ceil: 0.2, floorTex: 'concrete.png', ceilTex: 'roof_plates.png' });         // archives
add('&', { zone: 'parking', floor: -3.2, ceil: -0.6, door: { key: 'blue' } });

// Bureaux (rez-de-chaussée)
const STAIRS = ['<', '>', '{', '}', '|', '~', '@', ';'];   // escalier de service : -2,8 → 0,0
STAIRS.forEach((ch, k) => add(ch, { zone: 'bureaux', floor: -2.8 + 0.4 * k, ceil: 0.2 + 0.4 * k, floorTex: 'concrete.png', ceilTex: 'roof_plates.png', stepTex: 'concrete.png' }));
add('e', { innerWall: 'worn_plaster_wall.jpg', zone: 'bureaux', floor: 0.2, ceil: 3.0, floorTex: 'concrete_floor_worn_001.jpg' });     // couloir de service
add('h', { furnish: 'lobby', innerWall: 'painted_plaster_wall.jpg', zone: 'bureaux', floor: 0.2, ceil: 6.6, floorTex: 'marble_01.jpg' });                   // hall d'accueil
add('E', { zone: 'bureaux', floor: 0.2, ceil: 3.4, top: 13, door: { id: 'entree', locked: true } });
add('D', { zone: 'bureaux', floor: 0.2, ceil: 2.8, door: {} });
add('g', { furnish: 'office', innerWall: 'plastered_wall_02.jpg', zone: 'bureaux', floor: 0.2, ceil: 3.0, floorTex: 'dirty_carpet.jpg' });                // sécurité
add('w', { furnish: 'bathroom', innerWall: 'marble_tiles.jpg', zone: 'bureaux', floor: 0.2, ceil: 3.0, floorTex: 'large_floor_tiles_02.jpg' });        // toilettes
add('f', { zone: 'bureaux', fake: true, floor: 0.2, top: 13, wallTex: 'beige_wall_001.jpg', floorTex: 'large_floor_tiles_02.jpg' });
add('Z', { zone: 'bureaux', floor: 0.2, ceil: 2.8, floorTex: 'planks.png', secret: true });
add('n', { furnish: 'office', innerWall: 'painted_plaster_wall.jpg', zone: 'bureaux', floor: 0.2, ceil: 3.6, floorTex: 'dirty_carpet.jpg' });                // open space
add('S', { zone: 'bureaux', floor: 0.2, ceil: 2.8, door: { id: 'serveurs', locked: true } });
add('s', { zone: 'bureaux', floor: 0.2, ceil: 3.0, floorTex: 'metal.png' });                       // salle des serveurs
add('t', { furnish: 'bar', innerWall: 'plastered_wall_02.jpg', zone: 'bureaux', floor: 0.2, ceil: 3.0, floorTex: 'terrazzo_tiles.jpg' });                       // cafétéria
add('v', { zone: 'bureaux', floor: 0.2, ceil: 1.4, floorTex: 'metal.png', ceilTex: 'metal.png' }); // conduit (accroupi)
add('x', { zone: 'bureaux', floor: 0.2, ceil: 1.4, floorTex: 'metal.png', ceilTex: 'metal.png', secret: true });
add('y', { zone: 'bureaux', floor: 0.2, ceil: 3.2, floorTex: 'marble_01.jpg' });                   // hall des ascenseurs
add('L', { zone: 'bureaux', lift: { id: 'ascenseur', low: 0.2, high: 6.6 }, ceil: 9.6, floorTex: 'metal.png' });
add('P', { zone: 'bureaux', floor: 0.2, ceil: 3.0, door: { id: 'porte-ascenseur', locked: true } });
// Bureaux (étage de direction)
add('U', { zone: 'bureaux', floor: 6.6, ceil: 9.6, floorTex: 'laminate_floor_02.jpg' });
add('b', { zone: 'bureaux', floor: 6.6, ceil: 9.6, floorTex: 'dirty_carpet.jpg' });
add('o', { zone: 'bureaux', floor: 6.6, ceil: 9.4, floorTex: 'concrete.png' });
add('T', { zone: 'bureaux', floor: 6.6, ceil: 9.0, door: {} });
add('R', { zone: 'bureaux', floor: 6.6, ceil: 9.0, door: { key: 'red' } });

// Toits
const ROOFSTEPS = ['*', '-', '/', ',', '.', '`', 'm'];   // escalier extérieur : 7,0 → 9,4
ROOFSTEPS.forEach((ch, k) => add(ch, { zone: 'toits', floor: 7.0 + 0.4 * k, ceil: Infinity, floorTex: 'concrete.png', stepTex: 'concrete.png' }));
add('W', { zone: 'toits', floor: 9.8, ceil: Infinity, floorTex: 'planks.png', stepTex: 'wall_garage.png' });      // toit-terrasse
add('F', { zone: 'toits', floor: 10.2, ceil: Infinity, floorTex: 'concrete.png', stepTex: 'concrete.png' });
add('V', { zone: 'toits', floor: 10.6, ceil: Infinity, floorTex: 'concrete.png', stepTex: 'concrete.png' });
add('J', { zone: 'toits', floor: 11.0, ceil: Infinity, floorTex: 'roof.png', stepTex: 'wall_garage.png' });       // toit du milieu
add('^', { zone: 'toits', floor: 14.6, ceil: Infinity, floorTex: 'metal.png', stepTex: 'metal_wall.png' });       // château d'eau
add('K', { zone: 'toits', floor: 9.8, ceil: Infinity, floorTex: 'concrete.png', stepTex: 'wall_garage.png' });    // toit du chantier
add('$', { zone: 'toits', floor: 9.8, ceil: 12.6, floorTex: 'planks.png', ceilTex: 'roof_plates.png', secret: true });
// T41 : sortie secrète (trappe au fond de la réserve de la cabane) vers le niveau secret
add('¤', { zone: 'toits', floor: 9.8, ceil: 12.6, floorTex: 'metal.png', ceilTex: 'roof_plates.png', exit: 'entrepot-secret' });   // pas « secret » : ce n'est pas un secret de plus
add(']', { zone: 'toits', floor: 9.8, ceil: 12.4, door: { id: 'barriere', locked: true } });
add('M', { zone: 'rue', lift: { id: 'monte-charge', low: 0.2, high: 9.8, locked: true }, ceil: Infinity, floorTex: 'metal.png', stepTex: 'metal_wall.png' });

// --- Plan ---
const grid = Array.from({ length: H }, () => Array(W).fill('#'));
const fill = (ch, i0, j0, i1 = i0, j1 = j0) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j][i] = ch; };

// blocs de départ : parking, bureaux, toits (bord de carte relevé autour des toits)
fill('C', 1, 1, 20, 38);
fill('I', 21, 1, 46, 38);
fill('B', 47, 0, 47, 38);
fill('H', 48, 0, 71, 39);

// Rue
fill('B', 21, 39, 47, 39);
fill(':', 48, 39, 70, 39);
fill('_', 1, 40, 70, 41);
fill('a', 1, 42, 70, 46);
fill('_', 1, 47, 70, 48);
fill('G', 8, 39, 10, 39);
fill('E', 33, 39, 34, 39);
fill('M', 66, 39, 67, 39);
// supérette et sa réserve
fill('u', 4, 50, 13, 54); fill('d', 8, 49, 9, 49);
fill('r', 15, 50, 18, 54); fill('d', 14, 52);
// café et sa cuisine
fill('c', 20, 50, 27, 54); fill('d', 23, 49, 24, 49);
fill('q', 29, 50, 31, 54); fill('d', 28, 52);
// ruelle, cour, réserve secrète
fill('k', 33, 49, 34, 54); fill('k', 35, 52, 46, 54);
fill('j', 47, 53); fill('z', 48, 52, 50, 54);
// corniche de l'enseigne
fill('l', 52, 49, 55, 50);
// station de métro (sortie)
fill('Y', 60, 49, 61, 49);
METRO.forEach((ch, k) => fill(ch, 59, 50 + k, 62, 50 + k));
fill('X', 59, 54, 62, 54);

// Parking : rampe, grande salle et piliers, loge, placard, archives
RAMP.forEach((ch, k) => fill(ch, 8, 38 - k, 10, 38 - k));
fill('p', 1, 6, 19, 30);
for (const i of [4, 9, 14]) for (const j of [15, 20, 25]) fill('C', i, j);
fill('C', 13, 6, 13, 10); fill('i', 14, 6, 19, 10); fill('Q', 13, 8);
fill('C', 13, 11, 19, 14); fill('?', 15, 12, 18, 13); fill('!', 16, 11);
fill('N', 1, 1, 12, 3); fill('[', 2, 4, 5, 4); fill('=', 3, 5, 4, 5);
fill('&', 20, 20, 20, 21);

// Bureaux, rez-de-chaussée
STAIRS.forEach((ch, k) => fill(ch, 21 + k, 20, 21 + k, 21));
fill('e', 29, 13, 30, 29);
fill('g', 22, 12, 27, 18); fill('D', 28, 15);
fill('w', 22, 23, 27, 28); fill('D', 28, 25);
fill('f', 24, 29); fill('Z', 22, 30, 26, 33);
fill('h', 28, 30, 40, 38);
fill('D', 34, 29, 35, 29);
fill('n', 32, 16, 43, 28); fill('D', 31, 22);
fill('t', 42, 30, 46, 38); fill('D', 41, 34);
fill('v', 45, 15, 45, 29); fill('x', 46, 20, 46, 22);
fill('s', 40, 12, 46, 14); fill('S', 42, 15);
fill('y', 32, 12, 38, 14); fill('D', 35, 15); fill('D', 31, 13);
fill('L', 34, 10, 35, 10); fill('P', 34, 11, 35, 11);
// Bureaux, étage de direction
fill('U', 23, 6, 46, 9);
fill('b', 23, 1, 30, 4); fill('T', 26, 5);
fill('o', 32, 1, 38, 4); fill('T', 35, 5);
fill('b', 40, 1, 46, 4); fill('T', 43, 5);
fill('R', 47, 6, 47, 7);

// Toits
ROOFSTEPS.forEach((ch, k) => fill(ch, 48 + k, 6, 48 + k, 7));
fill('W', 55, 1, 70, 13); fill('W', 49, 1, 54, 4); fill('W', 49, 9, 54, 13);
fill('F', 58, 14, 59, 14); fill('V', 58, 15, 59, 15);
fill('J', 49, 16, 70, 25); fill('^', 64, 18, 67, 21);
fill('V', 60, 26, 61, 26); fill('F', 60, 27, 61, 27);
fill('K', 49, 28, 70, 37);
fill(':', 48, 38, 70, 38); fill(']', 66, 38, 67, 38);
fill('H', 49, 33, 54, 37); fill('$', 50, 34, 53, 36); fill('%', 54, 35); fill('¤', 50, 34);

const rows = grid.map(r => r.join(''));

// --- Décalques : fenêtres et vitrines des façades (assets/decor, tools/make-windows.py) ---
const decals = [];
// Fenêtres de Chris (ChatGPT, fond vert découpé par tools/cut-green.py) : un style par immeuble.
// Immeubles en brique : fenêtres anciennes à petits carreaux (quelques-unes condamnées, brisées, à rideau métallique) ;
// bureaux : grandes baies éclairées ou éteintes. Rapport largeur / hauteur de chaque image.
const WIN_ASPECT = { w_sash: 0.572, w_lit: 0.674, w_boarded: 0.607, w_broken: 0.734, w_shutter: 0.736, w_office: 0.828, w_office_dark: 0.828,
  w2_lit1: 0.672, w2_dark1: 0.672, w2_lit2: 0.672, w2_dark2: 0.688, w2_lit3: 0.688, w2_dark3: 0.688,
  // 3e série de Chris (12/12) : fenêtres abîmées, baies de bureaux, fenêtres en brique
  w_broken2: 0.861, w_boarded2: 0.859, w_shutter2: 0.857, w_cracked: 0.846, w_burnt: 0.844, w_curtain: 0.748,
  w3_city1: 0.961, w3_blinds1: 0.961, w3_city2: 0.959, w3_blinds2: 0.961, w3_city3: 0.961, w3_office: 0.959,
  w4_lit1: 0.756, w4_dark1: 0.754, w4_lit2: 0.756, w4_dark2: 0.744, w4_lit3: 0.742, w4_dark3: 0.742 };
const WIN_LIT = new Set(['w_lit', 'w_office', 'w2_lit1', 'w2_lit2', 'w2_lit3', 'w4_lit1', 'w4_lit2', 'w4_lit3']);
const STYLE = {
  '#': { h: 1.75, list: ['w_sash', 'w4_lit1', 'w2_dark1', 'w_shutter', 'w2_lit1', 'w4_dark2', 'w_boarded', 'w2_lit2', 'w_cracked', 'w2_dark2', 'w4_lit2', 'w_broken',
    'w_sash', 'w4_dark1', 'w_lit', 'w_curtain', 'w2_lit3', 'w4_lit3', 'w2_dark3', 'w_shutter2', 'w4_dark3'] },
  ':': { h: 1.75, list: ['w2_dark1', 'w_shutter', 'w4_lit2', 'w2_lit2', 'w_burnt', 'w_broken2', 'w_sash', 'w4_dark1', 'w_boarded2', 'w2_dark3', 'w_lit', 'w4_lit1', 'w2_lit1'] },
  'B': { h: 1.9, list: ['w_office', 'w3_city1', 'w_office_dark', 'w3_blinds1', 'w3_city2', 'w_office', 'w3_office', 'w_office_dark', 'w3_city3', 'w3_blinds2'] },
};
const ROWS = { '#': [4.75, 7.55], 'B': [4.75, 7.6, 10.45], ':': [4.75, 7.55] };
const hash = (a, b, c) => Math.floor(Math.abs(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453));   // tirage fixe, sans motif répété
const winDecal = (style, n, x, z, y, rot) => {
  const S = STYLE[style], t = S.list[n % S.list.length];
  decals.push({ x, z, y, w: S.h * WIN_ASPECT[t], h: S.h, rot, tex: t + '.webp', lit: WIN_LIT.has(t) });
};
// une fenêtre toutes les 2 cases le long d'une façade pleine (j : ligne du mur ; z : face côté rue ; rot : orientation)
function facade(j, z, rot, skip = () => false) {
  for (let i = 1; i < W - 1; i += 2) {
    const ch = grid[j][i];
    if (!ROWS[ch] || skip(i)) continue;
    ROWS[ch].forEach((y, k) => winDecal(ch, hash(i, k, j), X(i), z, y, rot));
  }
}
facade(39, 80, 0);                                         // façade nord de l'avenue
facade(49, 98, Math.PI, i => i >= 50 && i <= 57);          // façade sud
// vitrines éclairées de la supérette et du café, de part et d'autre de leur porte
// vitrines de la supérette et du café (images de Chris), de part et d'autre de leur porte
decals.push({ x: X(5) + 1, z: 98, y: 1.35, w: 2.0, h: 2.5, rot: Math.PI, tex: 'vitrine_epicerie.webp', lit: true });
decals.push({ x: X(11) + 1, z: 98, y: 1.35, w: 2.3, h: 2.36, rot: Math.PI, tex: 'vitrine_epicerie2.webp', lit: true });       // 2e série (12/12)
for (const dx of [-0.54, 0.54]) decals.push({ x: X(20) + 1 + dx, z: 98, y: 1.35, w: 1.07, h: 2.5, rot: Math.PI, tex: 'vitrine_cafe.webp', lit: true });
decals.push({ x: X(26) + 1, z: 98, y: 1.35, w: 2.15, h: 2.17, rot: Math.PI, tex: 'vitrine_cafe2.webp', lit: true });
// rez-de-chaussée : devantures de commerces fermés ou pillés, portes d'immeuble, rideaux, grilles ; climatiseurs entre les fenêtres
const SHOP = { shop_pharmacie: 1.453, shop_boulangerie: 1.494, shop_bar: 1.436, shop_electro: 1.469, shop_laverie: 1.514, shop_louer: 1.434,
  // 2e série de Chris (12/12), plus nette : vues de face presque carrées
  shop_pharmacie2: 0.986, shop_boulangerie2: 0.988, shop_bar2: 0.986, shop_electro2: 0.984, shop_laverie2: 0.986, shop_louer2: 0.984 };
const SHOP_LIT = new Set(['shop_bar', 'shop_laverie', 'shop_bar2', 'shop_laverie2', 'shop_pharmacie2']);
const shop = (name, x, z, rot) => decals.push({ x, z, y: 1.7, w: 3.4 * SHOP[name], h: 3.4, rot, tex: name + '.webp', lit: SHOP_LIT.has(name) });
shop('shop_pharmacie2', 5.6, 98, Math.PI); shop('shop_laverie', 34, 98, Math.PI); shop('shop_boulangerie2', 63, 98, Math.PI);
shop('shop_electro', 99.5, 98, Math.PI); shop('shop_bar2', 138.5, 98, Math.PI); shop('shop_louer', 89, 80, 0);
const flat = (tex, x, z, rot, y, w, h) => decals.push({ x, z, y, w, h, rot, tex: tex + '.webp' });
flat('porte_immeuble', 24, 80, 0, 1.3, 2.1, 2.6); flat('porte_immeuble', 110, 80, 0, 1.3, 2.1, 2.6);
flat('rideau', 58, 80, 0, 1.3, 2.08, 2.6); flat('rideau', 128.5, 80, 0, 1.3, 2.08, 2.6); flat('rideau', 117.5, 98, Math.PI, 1.3, 2.08, 2.6);
for (const x of [47, 61]) flat('grille', x, 80, 0, 0.5, 0.55, 0.55);
for (const x of [26.5, 113]) flat('grille', x, 98, Math.PI, 0.5, 0.55, 0.55);
for (const x of [9, 29, 37, 101, 113, 121]) flat('clim', x, 80, 0, 6.15, 0.98, 0.75);
for (const x of [9, 21, 37, 57, 77, 89, 133]) flat('clim', x, 98, Math.PI, 6.15, 0.98, 0.75);
// l'immeuble de bureaux vu depuis les toits (mur est, tourné vers +X)
for (let j = 1; j <= 37; j += 2) if (grid[j][47] === 'B' && grid[j][48] !== 'H' && grid[j][48] !== ':') winDecal('B', hash(j, 9, 47), 96, X(j), 1.7, Math.PI / 2);

// Affiches (images de Chris, ChatGPT ; découpées par tools/cut-posters.py) : étroites (Volt, Steel…) ou larges (Invasion…)
const NARROW = new Set(['aff_volt', 'aff_steel', 'aff_curfew', 'aff_burger', 'aff_chat', 'aff_defense']);
// 2e et 3e séries de Chris (12/12) : rapport largeur / hauteur propre à chaque image
const POSTER_ASPECT = { aff_burger2: 0.599, aff_curfew2: 0.638, aff_steel2: 0.637, aff_volt2: 0.635,
  aff_volt3: 0.762, aff_steel3: 0.764, aff_curfew3: 0.766, aff_burger3: 0.764, aff_chat2: 0.766, aff_defense2: 0.766 };
function poster(name, x, z, rot, y = 1.55) {
  if (POSTER_ASPECT[name]) { const h = POSTER_ASPECT[name] > 0.7 ? 1.5 : 1.75; decals.push({ x, z, y, w: +(h * POSTER_ASPECT[name]).toFixed(3), h, rot, tex: name + '.webp' }); return; }
  const narrow = NARROW.has(name);
  decals.push({ x, z, y, w: narrow ? 0.85 : 1.2, h: narrow ? 1.9 : 1.8, rot, tex: name + '.webp' });
}
// façade nord (tournée vers +Z, z = 80)
[['aff_chat2', 7], ['aff_volt', 12.3], ['aff_steel', 13.4], ['aff_invasion', 27], ['aff_resistance', 28.4], ['aff_burger2', 40.2], ['aff_vr', 93.2],
 ['aff_defense', 52], ['aff_securite', 53.4], ['aff_curfew3', 78], ['aff_energie', 104], ['aff_ville', 105.5], ['aff_solidarite', 116],
 ['aff_volt2', 118.5]].forEach(([n, x]) => poster(n, x, 80, 0));
// façade sud (tournée vers -Z, z = 98) : hors portes, vitrines, ruelle et corniche
[['aff_resistance', 75], ['aff_invasion', 76.4], ['aff_solidarite', 82],
 ['aff_steel2', 95.5], ['aff_voyage', 129.6], ['aff_spatial', 131.1]].forEach(([n, x]) => poster(n, x, 98, Math.PI));
// à l'intérieur : hall des bureaux, café, parking, escalier du métro
poster('aff_defense2', X(30), 78, Math.PI); poster('aff_securite', X(38), 78, Math.PI);
poster('aff_volt3', 40, X(51), Math.PI / 2);
poster('aff_curfew2', X(4), 62, Math.PI); poster('aff_invasion', X(14), 62, Math.PI);
poster('aff_voyage', 126, X(52), -Math.PI / 2);
// Enseignes (néon et rétroéclairage : éclairées) et graffitis — images de Chris
// 2e série d'enseignes (12/12, photos) : rapport largeur / hauteur 3,71 (supérette), 4,83 (café), 4,73 (métro)
decals.push({ x: 18, z: 98, y: 3.2, w: 4.2, h: 1.13, rot: Math.PI, tex: 'ens_superette3.webp', lit: true });
decals.push({ x: 48, z: 98, y: 3.3, w: 4.4, h: 0.91, rot: Math.PI, tex: 'ens_cafe2.webp' });
decals.push({ x: 122, z: 98, y: 3.35, w: 4.2, h: 0.89, rot: Math.PI, tex: 'ens_metro2.webp', lit: true });
decals.push({ x: 33, z: 80, y: 1.35, w: 3.5, h: 1.13, rot: 0, tex: 'graf_jack.webp' });
decals.push({ x: 87, z: 98, y: 1.35, w: 2.3, h: 1.87, rot: Math.PI, tex: 'graf_robots2.webp' });
decals.push({ x: 35, z: 62, y: 1.3, w: 2.1, h: 1.81, rot: Math.PI, tex: 'graf_jack2.webp' });

// Décoration intérieure (planches Gemini de Chris, 06/12, tools/cut-green.py) : tableaux, posters, tapisseries, horloges,
// fenêtres intérieures, extincteurs… inner: true → vérifié par le test (jamais derrière un meuble ni sur un interrupteur).
// Rapport largeur / hauteur de chaque image ; murs : nord z = 2·j0 (rot 0), sud z = 2·(j1+1) (π), ouest x = 2·i0 (π/2), est x = 2·(i1+1) (-π/2).
const INNER = { barometre: 0.393, barometre_rond: 1, diplome: 1.203, diplome2: 0.771, horloge: 1.006, horloge_bois: 1.006, int_aeration: 1.004,
  int_armoire: 0.609, int_cloison: 1.057, int_exit: 1.689, int_extincteur: 0.461, int_fen_store: 0.898, int_fen_ville: 0.963,
  pos_calendrier: 0.648, pos_carte: 1.244, pos_concert: 0.754, pos_evacuation: 1.332, pos_groupe: 0.76, pos_menu: 0.736, pos_securite: 0.723,
  pos_success: 0.92, tab_abstrait: 1, tab_abstrait2: 1, tab_foret: 1.207, tab_liege: 1.332, tab_liege2: 1, tab_montagne: 1.266,
  tab_photo_ville: 1.209, tab_planning: 1.35, tab_pont: 1.969, tab_portrait_femme: 0.828, tab_portrait_homme: 0.84, tab_tableau_blanc: 1.35,
  tap_chasse: 1.105, tap_chateau: 0.996, tap_kilim: 1.955, tap_tapis: 0.633 };
// Intérieurs des commerces et des bars (planches Gemini de Chris, 12/12 ; mag_*, miroir_bar) : laverie, électronique, boulangerie,
// supérette, café, pharmacie, bar, et versions saccagées (mag_*_pille, mag_mur_impacts)
Object.assign(INNER, { mag_ardoise_pains: 0.797, mag_ardoise_plat: 0.779, mag_armoire_flacons: 0.846, mag_bar_pille: 1.027, mag_bouteilles: 1.162, mag_casques:
  1.037, mag_chips: 0.734, mag_comptoir_cafe: 1.352, mag_conserves: 0.92, mag_cremes: 0.865, mag_croix_pharma: 1.0, mag_electro_pille: 0.99,
  mag_farine: 1.002, mag_ferme_pille: 0.756, mag_flechettes: 1.402, mag_four_pain: 1.0, mag_frigo_boissons: 0.857, mag_frigo_pille: 0.74,
  mag_happy_hour: 0.746, mag_horloge_bistrot: 0.998, mag_journaux: 0.861, mag_lavelinge: 1.787, mag_laverie_mode: 1.17, mag_medicaments:
  0.951, mag_menager: 0.891, mag_mur_impacts: 1.047, mag_neon_cocktails: 1.779, mag_pains: 1.039, mag_passe_plat: 1.49, mag_prevention: 0.717,
  mag_promos: 1.373, mag_rayon_pille: 1.023, mag_sechelinge: 0.834, mag_tasses: 1.439, mag_tireuses: 1.545, mag_tiroirs: 1.076, mag_tv_mur:
  1.008, mag_tv_pille: 0.982, mag_viennoiseries: 1.123, mag_vitrine_cafe: 1.447, mag_vitrine_gateaux: 1.465, miroir_bar: 0.742 });
const LIT_INNER = new Set(['int_exit', 'mag_neon_cocktails', 'mag_croix_pharma', 'mag_frigo_boissons', 'mag_bouteilles', 'mag_tv_mur']);
const deco = (tex, x, z, rot, y, h) => decals.push({ x, z, y, w: +(h * INNER[tex]).toFixed(3), h, rot, tex: tex + '.webp', inner: true, ...(LIT_INNER.has(tex) ? { lit: true } : {}) });
const [Nw, Sw, Ww, Ew] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];   // mur nord, sud, ouest, est (orientation du décalque)
// supérette (x 8-28, z 100-110) et sa réserve (x 30-38)
deco('int_exit', 18, 100, Nw, 2.85, 0.3); deco('int_extincteur', 14, 100, Nw, 0.8, 0.6); deco('horloge', 14, 110, Sw, 2.4, 0.5);
deco('int_armoire', 30, 108.5, Ww, 1.4, 1.2); deco('int_aeration', 35, 100, Nw, 2.3, 0.5); deco('pos_securite', 38, 107.5, Ew, 1.5, 1.0);
// supérette : rayonnages et frigo contre le mur sud, panneau de promotions au-dessus de la caisse (12/12)
deco('mag_conserves', 10.2, 110, Sw, 1.0, 2.0); deco('mag_menager', 17.4, 110, Sw, 1.0, 2.0); deco('mag_chips', 20.9, 110, Sw, 1.0, 2.0);
deco('mag_frigo_boissons', 27, 110, Sw, 0.95, 1.9); deco('mag_promos', 24.5, 100, Nw, 2.6, 0.75);
// café (x 40-56) et cuisine (x 58-64)
deco('pos_menu', 40, 107.5, Ww, 1.6, 1.1); deco('tab_photo_ville', 47, 110, Sw, 1.7, 0.8); deco('horloge_bois', 51.5, 110, Sw, 2.3, 0.5);
deco('tab_montagne', 43, 100, Nw, 1.7, 0.8); deco('pos_groupe', 52.3, 100, Nw, 1.6, 0.9);
deco('int_extincteur', 59.5, 110, Sw, 0.8, 0.6); deco('pos_calendrier', 61.6, 110, Sw, 1.6, 0.7);
// café : étagère de tasses, ardoise du jour, horloge de bistrot ; passe-plat dans la cuisine (12/12)
deco('mag_tasses', 44, 110, Sw, 1.9, 0.9); deco('mag_ardoise_plat', 49.3, 110, Sw, 1.55, 1.0);
deco('mag_horloge_bistrot', 56, 102.6, Ew, 2.35, 0.6); deco('mag_passe_plat', 58, 108.4, Ww, 1.5, 1.0);   // 18/12 : plus au-dessus ni à côté de la porte de la cuisine
// 18/12 (retours de Chris) : un vrai coin bar derrière le comptoir, et une vraie cuisine
deco('miroir_bar', 56, 108.6, Ew, 1.65, 1.15);
decals.push({ x: 56, z: 107.1, y: 1.7, w: 0.96, h: 0.5, rot: Ew, tex: 'et_cuisine.webp', inner: true });           // étagère de bocaux derrière le comptoir
decals.push({ x: 60.2, z: 100, y: 1.75, w: 0.9, h: 0.6, rot: Nw, tex: 'cu_casseroles.webp', inner: true });
decals.push({ x: 61.6, z: 100, y: 1.55, w: 0.34, h: 0.32, rot: Nw, tex: 'cu_couteaux.webp', inner: true });
decals.push({ x: 58, z: 101.6, y: 1.5, w: 0.31, h: 0.42, rot: Ww, tex: 'cu_hygiene.webp', inner: true });
decals.push({ x: 60.4, z: 110, y: 1.45, w: 0.7, h: 0.6, rot: Sw, tex: 'cu_planches.webp', inner: true });
// parking : loge du gardien (x 28-40, z 12-22), archives (x 2-26, z 2-8), mur est de la grande salle
deco('tab_liege', 28, 20, Ww, 1.4, 0.7); deco('pos_calendrier', 37.5, 22, Sw, 1.4, 0.7); deco('horloge', 37, 12, Nw, 1.8, 0.4);
deco('pos_carte', 11, 2, Nw, 1.5, 0.8); deco('pos_evacuation', 20, 8, Sw, 1.5, 0.6);
deco('int_armoire', 40, 56, Ew, 1.0, 1.2); deco('int_extincteur', 40, 45.5, Ew, 0.8, 0.6);
// bureaux : hall (x 56-82, z 60-78, 6,4 m sous plafond)
deco('tab_portrait_homme', 64.5, 60, Nw, 2.6, 1.6); deco('tab_pont', 77, 60, Nw, 2.3, 0.8); deco('tap_chasse', 56, 66, Ww, 3.0, 2.2);
deco('tab_abstrait', 82, 74, Ew, 2.2, 1.3); deco('horloge', 82, 69, Ew, 3.4, 0.7);
// sécurité (x 44-56, z 24-38), toilettes (x 44-56, z 46-58)
deco('tab_liege2', 46, 24, Nw, 1.6, 0.8); deco('pos_evacuation', 44, 35.5, Ww, 1.6, 0.65); deco('tab_planning', 48, 38, Sw, 1.6, 0.9);
deco('int_aeration', 54, 58, Sw, 2.3, 0.45);
// open space (x 64-88, z 32-58)
deco('pos_success', 67, 32, Nw, 1.6, 1.0); deco('tab_tableau_blanc', 76, 32, Nw, 1.6, 1.0); deco('horloge_bois', 80.5, 32, Nw, 2.6, 0.45);
deco('tab_planning', 76, 58, Sw, 1.6, 0.9); deco('pos_carte', 82, 58, Sw, 1.6, 0.9);
deco('tab_liege', 64, 38, Ww, 1.6, 0.8); deco('int_cloison', 64, 52, Ww, 1.6, 1.3);
// cafétéria (x 84-94, z 60-78 ; le mur sud est la façade : vraies fenêtres sur la ville)
deco('tab_foret', 88, 60, Nw, 1.6, 0.75); deco('int_fen_ville', 86.5, 78, Sw, 1.5, 1.3); deco('int_fen_store', 90.6, 78, Sw, 1.5, 1.3);
// salle des serveurs (x 80-94, z 24-30), hall des ascenseurs (x 64-78)
deco('int_armoire', 82.5, 30, Sw, 1.0, 1.2); deco('int_aeration', 90, 24, Nw, 2.2, 0.5);
deco('tab_portrait_femme', 67, 24, Nw, 1.7, 0.9); deco('tab_montagne', 75, 24, Nw, 1.7, 0.8);
// étage : salon (x 46-94, z 12-20), réunion (x 46-62, z 2-10), archives (x 64-78), directeur (x 80-94)
deco('tab_pont', 59, 12, Nw, 2.1, 0.7); deco('tap_chateau', 64, 12, Nw, 1.7, 1.6); deco('tab_abstrait2', 78, 12, Nw, 1.6, 1.0);
deco('tab_foret', 53, 20, Sw, 1.8, 0.9); deco('barometre', 60, 20, Sw, 1.6, 0.9); deco('tap_kilim', 76, 20, Sw, 1.6, 0.6);
deco('tab_abstrait', 84, 20, Sw, 1.6, 1.0); deco('diplome', 90, 20, Sw, 1.6, 0.6);
deco('tab_tableau_blanc', 54, 2, Nw, 1.6, 1.0); deco('pos_success', 46, 6, Ww, 1.6, 0.9); deco('horloge', 62, 6, Ew, 2.1, 0.45);
deco('pos_carte', 64, 6, Ww, 1.5, 0.9); deco('int_aeration', 66, 10, Sw, 2.1, 0.45);
deco('tab_portrait_homme', 89, 2, Nw, 1.9, 1.2); deco('diplome', 83.5, 2, Nw, 1.6, 0.6); deco('diplome2', 85, 2, Nw, 1.6, 0.6);
deco('barometre_rond', 94, 3, Ew, 1.6, 0.55); deco('tap_tapis', 83, 10, Sw, 1.6, 1.2);

// --- Robots ---
const quad = (name, i, j, rot, enemy, extra = {}) => [name, 'assets/scifi/quadshell.json', enemy.type === 'crawler' ? 0.7 : 1.5, X(i), X(j), rot, 0.7,
  { anim: enemy.type === 'crawler' ? 'Look' : 'Idle', ...(enemy.type === 'crawler' ? { tint: 0xff7060, glow: 0xff3020 } : {}), ...extra, enemy }];
const soldier = (name, i, j, rot, more = {}) => quad(name, i, j, rot, { health: 60, type: 'soldier', ...more });
const crawler = (name, i, j, rot, more = {}) => quad('rampant-' + name, i, j, rot, { health: 20, type: 'crawler', ...more });   // « rampant » : éclats rouges
const drone = (name, i, j, fly, more = {}) => [name, 'assets/scifi/drone.json', 1.0, X(i), X(j), 0, 0.8, { anim: 'Idle', fly, enemy: { health: 30, type: 'drone', ...more } }];
const brute = (name, i, j, rot, h = 2.6, more = {}) => [name, 'assets/scifi/trilobite.json', h, X(i), X(j), rot, 0.7, { anim: 'Idle', enemy: { health: 220, type: 'brute', ...more } }];
// T35 : kamikaze (petit, jaune, clignote), soldat à bouclier, réparateur (drone vert)
const kamikaze = (name, i, j, rot, more = {}) => [name, 'assets/scifi/quadshell.json', 0.6, X(i), X(j), rot, 0.7, { anim: 'Look', tint: 0xffc840, glow: 0xff8a00, enemy: { health: 15, type: 'kamikaze', ...more } }];
const shield = (name, i, j, rot, more = {}) => quad(name, i, j, rot, { health: 80, type: 'shield', ...more }, { tint: 0xa8bcd8 });
const medic = (name, i, j, fly, more = {}) => [name, 'assets/scifi/drone.json', 0.9, X(i), X(j), 0, 0.8, { anim: 'Idle', fly, tint: 0x80ffa0, glow: 0x20ff60, enemy: { health: 35, type: 'medic', ...more } }];
const E = -Math.PI / 2, Wd = Math.PI / 2, S = Math.PI, N = 0;   // orientations (vers l'est, l'ouest, le sud, le nord)

const robots = [
  // rue
  soldier('rue-soldat1', 18, 41, Wd),
  soldier('rue-soldat2', 44, 47, Wd),
  drone('rue-drone', 30, 44, 2.4),
  crawler('rue-rampant1', 12, 45, Wd),
  crawler('rue-rampant2', 13, 46, Wd),
  crawler('rue-rampant3', 38, 53, Wd, { skill: 'normal' }),
  crawler('rue-rampant4', 42, 53, Wd),
  soldier('rue-soldat3', 56, 43, Wd, { skill: 'brutal' }),
  crawler('superette1', 6, 51, S, { group: 'superette', hidden: true }),
  crawler('superette2', 12, 53, N, { group: 'superette', hidden: true }),
  crawler('superette3', 11, 51, S, { group: 'superette', hidden: true }),
  // T35 : mini-boss du niveau (chef de patrouille), qui surgit avec le dernier groupe
  [ 'final-brute', 'assets/scifi/trilobite.json', 3.8, X(58), X(44), Wd, 0.7, { anim: 'Idle', tint: 0xb05040, glow: 0xff3010, enemy: { health: 650, type: 'boss1', group: 'final', hidden: true } }],
  kamikaze('rue-kamikaze', 26, 45, Wd),
  medic('rue-reparateur', 46, 44, 2.6),
  crawler('final1', 63, 46, Wd, { group: 'final', hidden: true }),
  crawler('final2', 64, 42, Wd, { group: 'final', hidden: true }),
  // parking
  soldier('parking-soldat1', 5, 17, S),
  soldier('parking-soldat2', 12, 23, Wd),
  soldier('parking-soldat3', 17, 28, N),
  crawler('parking-rampant1', 3, 26, E),
  crawler('parking-rampant2', 6, 27, E),
  brute('parking-brute', 10, 17, S, 2.6, { skill: 'normal' }),
  shield('parking-bouclier', 15, 24, N),
  kamikaze('parking-kamikaze', 9, 26, E, { skill: 'normal' }),
  drone('parking-drone', 7, 20, 1.3, { skill: 'brutal' }),
  crawler('parking-cache1', 6, 8, S, { group: 'parking', hidden: true }),
  crawler('parking-cache2', 11, 7, S, { group: 'parking', hidden: true }),
  crawler('parking-cache3', 8, 12, N, { group: 'parking', hidden: true }),
  soldier('parking-cache4', 2, 28, N, { group: 'parking', hidden: true }),
  // bureaux
  soldier('hall-soldat', 37, 33, S),
  drone('hall-drone', 31, 35, 3.0),
  soldier('securite-soldat', 24, 16, E),
  // T40 : escouade de l'open space, avec son chef (s'il tombe, les autres paniquent)
  soldier('open-soldat1', 35, 20, S, { group: 'openspace', squad: 'open', leader: true, health: 90 }),
  soldier('open-soldat2', 40, 25, Wd, { group: 'openspace', squad: 'open' }),
  soldier('open-soldat3', 38, 18, S, { group: 'openspace', squad: 'open' }),
  crawler('open-rampant1', 36, 28, N, { group: 'openspace' }),
  crawler('open-rampant2', 42, 19, Wd, { group: 'openspace' }),
  soldier('open-soldat4', 33, 17, S, { skill: 'brutal', squad: 'open' }),
  shield('open-bouclier', 39, 22, Wd, { skill: 'normal' }),
  crawler('cafet-rampant', 44, 36, N),
  crawler('wc-rampant', 23, 27, E),
  brute('reunion-brute', 29, 3, S),
  soldier('archives-soldat', 36, 3, S),
  soldier('direction-soldat', 45, 4, S),
  soldier('direction-cache1', 25, 8, E, { group: 'direction', hidden: true }),
  soldier('direction-cache2', 45, 9, Wd, { group: 'direction', hidden: true }),
  drone('direction-cache3', 36, 7, 1.4, { group: 'direction', hidden: true }),
  // toits
  drone('toit-drone1', 60, 5, 2.4),
  drone('toit-drone2', 62, 23, 2.4),
  drone('toit-drone3', 56, 32, 2.4),
  soldier('toit-soldat1', 52, 20, E),
  soldier('toit-soldat2', 66, 10, Wd),
  soldier('toit-soldat3', 68, 31, Wd, { skill: 'normal' }),
  crawler('toit-rampant', 58, 30, N),
  medic('toit-reparateur', 58, 12, 2.4),
  kamikaze('toit-kamikaze', 60, 28, N, { skill: 'normal' }),
  brute('toit-brute', 64, 35, Wd, 3.0, { skill: 'brutal' }),
  drone('toit-cache1', 60, 19, 3.0, { group: 'toits', hidden: true }),
  drone('toit-cache2', 68, 24, 3.0, { group: 'toits', hidden: true }),
  crawler('chantier1', 52, 30, E, { group: 'chantier', hidden: true }),
  crawler('chantier2', 57, 36, N, { group: 'chantier', hidden: true }),
];

// --- Décor : [nom, modèle, hauteur, x, z, rotation, réduction de la boîte, options] ---
const F = 'assets/furniture/', U = 'assets/urban/', A = 'assets/arcade/', MK = 'assets/market/', CAR = 'assets/cars/', SP = 'assets/space/';
let n = 0;
const P = (path, h, x, z, rot = 0, shrink = 0.9, opt) => ['deco' + (n++), path, h, x, z, rot, shrink, ...(opt ? [opt] : [])];
const screen = color => ({ use: { screen: true, glow: color } });
const decor = [
  // rue : barricade du départ, voitures abandonnées, mobilier urbain
  P(U + 'detail-barrier-strong-type-a.json', 1.0, 2.6, X(43), Math.PI / 2),
  P(U + 'detail-barrier-strong-damaged.json', 1.0, 2.6, X(45), Math.PI / 2),
  P(CAR + 'police.json', 1.4, X(3), X(46.6), 0.3, 0.85),
  P(CAR + 'taxi.json', 1.4, X(24), X(43), 1.4, 0.85),
  P(CAR + 'sedan.json', 1.4, X(48), X(45), -1.8, 0.85),
  P(U + 'truck-green.json', 3.0, X(66), X(44), Math.PI / 2, 0.95),
  P(CAR + 'cone.json', 0.6, X(6), X(42)), P(CAR + 'cone.json', 0.6, X(7), X(43)), P(CAR + 'cone.json', 0.6, X(64), X(41)),
  P(U + 'detail-dumpster-closed.json', 1.4, X(40), X(54) - 0.3, 0, 1),
  P(U + 'detail-dumpster-open.json', 1.4, X(36), X(52) + 0.2, Math.PI, 1),
  P(U + 'detail-bench.json', 0.8, X(16), X(40) - 0.5, Math.PI),
  P(U + 'detail-bench.json', 0.8, X(52), X(48) + 0.4, 0),
  P(U + 'detail-awning-wide.json', 0.45, X(23.5), X(48) + 0.8, 0, 0.1, { fly: 2.85 }),
  // 18/12 : vrais arbres en volume (kit nature Kenney) à la place des « petits arbres » en plans croisés
  P('assets/nature/tree_oak.json', 4.6, X(28), X(40), 0.4, 0.25), P('assets/nature/plant_bushDetailed.json', 0.8, X(28) + 1.1, X(40) + 0.3, 1.1, 0.5),
  P('assets/nature/tree_default.json', 4.4, X(50), X(40), 2.1, 0.25), P('assets/nature/plant_bushLarge.json', 0.75, X(50) - 1.1, X(40) - 0.2, 0.3, 0.5),
  // supérette : rayons, congélateurs, caisse, chariot, fruits
  P(MK + 'shelf-boxes.json', 1.8, X(6), X(52.5), 0, 0.85),
  P(MK + 'shelf-bags.json', 1.8, X(8), X(52.5), 0, 0.85),
  P(MK + 'shelf-boxes.json', 1.8, X(10), X(52.5), 0, 0.85),
  P(MK + 'freezers-standing.json', 2.0, X(4) - 0.4, X(51), Math.PI / 2, 0.85),
  P(MK + 'freezers-standing.json', 2.0, X(4) - 0.4, X(53), Math.PI / 2, 0.85),
  P(MK + 'cash-register.json', 1.1, X(12), X(50), Math.PI, 0.85),
  P(MK + 'display-fruit.json', 1.0, X(12), X(54) - 0.3, 0, 0.85),
  P(MK + 'shopping-cart.json', 1.0, X(5), X(50), 0.6, 0.8),
  P(F + 'cardboardBoxClosed.json', 0.6, X(16), X(54) - 0.2), P(F + 'cardboardBoxClosed.json', 0.6, X(17), X(54) - 0.2, 0.4),
  P('assets/props/crate.json', 1.0, X(15) - 0.3, X(50) - 0.2),
  // café : tables, chaises, comptoir, distributeur ; cuisine
  P(F + 'table.json', 0.8, X(21), X(51)), P(F + 'chair.json', 0.9, X(21), X(52) - 0.6, Math.PI),
  P(F + 'table.json', 0.8, X(24), X(51)), P(F + 'chair.json', 0.9, X(24), X(52) - 0.6, Math.PI),
  P(F + 'table.json', 0.8, X(21), X(54) - 0.6), P(F + 'chair.json', 0.9, X(22), X(54) - 0.6, -Math.PI / 2),
  P(F + 'kitchenBar.json', 1.1, X(26), X(53), -Math.PI / 2),
  // 18/12 : comptoir prolongé (trois éléments), machine à café dessus, une table ronde de plus
  P(F + 'kitchenBar.json', 1.1, X(26), X(53) - 1.13, -Math.PI / 2), P(F + 'kitchenBar.json', 1.1, X(26), X(53) + 1.13, -Math.PI / 2),   // éléments jointifs (1,13 m)
  P(F + 'kitchenBarEnd.json', 1.1, X(26), X(53) + 1.83, -Math.PI / 2),
  P(F + 'kitchenCoffeeMachine.json', 0.38, X(26) + 0.1, X(53) + 0.3, -Math.PI / 2, 0.9, { fly: 1.1 }),
  P(F + 'tableRound.json', 0.75, X(23) + 0.5, X(53) + 0.5), P(F + 'chair.json', 0.9, X(23) - 0.4, X(53) + 0.5, Math.PI / 2),
  P(F + 'chair.json', 0.9, X(24) + 0.4, X(53) + 0.5, -Math.PI / 2),
  P(F + 'stoolBar.json', 0.8, X(25), X(52)), P(F + 'stoolBar.json', 0.8, X(25), X(54)),
  P(A + 'vending-machine.json', 1.9, X(27) + 0.3, X(50) + 0.2, -Math.PI / 2, 0.9, { use: { heal: 10, max: 3, say: 'Mmm, robot-free soda.', empty: 'Plus rien dans la machine.' } }),
  P(F + 'kitchenStove.json', 1.0, X(31) + 0.3, X(52), -Math.PI / 2),
  P(F + 'kitchenFridgeLarge.json', 2.0, X(31) + 0.3, X(54), -Math.PI / 2),
  P(F + 'kitchenSink.json', 1.0, X(29), X(50) - 0.3, 0, 0.9, { use: { heal: 5, max: 2, say: 'Refreshing.', empty: 'Plus d\'eau.' } }),
  P(F + 'kitchenCabinet.json', 1.0, X(30), X(50) - 0.3, 0),
  // 18/12 : plan de travail le long du mur est, de part et d'autre des plaques
  P(F + 'kitchenCabinetDrawer.json', 1.0, X(31) + 0.3, X(53) - 0.1, -Math.PI / 2),   // (pas devant l'interrupteur du mur est, z 103)
  P(F + 'kitchenMicrowave.json', 0.32, X(31) + 0.35, X(53) - 0.1, -Math.PI / 2, 0.9, { fly: 1.0 }),
  // corniche secrète : une enseigne
  P(U + 'detail-cables-type-a.json', 1.0, X(55), X(50), 0, 0.2),
  // station de métro

  // parking : voitures, cônes, caisses
  P(CAR + 'sedan.json', 1.4, X(2), X(9), 0, 0.85), P(CAR + 'suv.json', 1.6, X(2), X(12), 0, 0.85),
  P(CAR + 'van.json', 1.9, X(2), X(18), 0, 0.85), P(CAR + 'hatchback-sports.json', 1.3, X(2), X(23), 0, 0.85),
  P(CAR + 'taxi.json', 1.4, X(7), X(13), Math.PI, 0.85), P(CAR + 'sedan.json', 1.4, X(11), X(13), Math.PI, 0.85),
  P(CAR + 'suv.json', 1.6, X(7), X(23), 0, 0.85), P(CAR + 'police.json', 1.4, X(12), X(19), Math.PI, 0.85),
  P(CAR + 'van.json', 1.9, X(18), X(17), Math.PI, 0.85), P(CAR + 'hatchback-sports.json', 1.3, X(18), X(24), Math.PI, 0.85),
  P(CAR + 'cone.json', 0.6, X(8), X(29)), P(CAR + 'cone.json', 0.6, X(10), X(29)),
  // loge du gardien
  P(F + 'desk.json', 0.78, X(16), X(9) + 0.4, Math.PI), P(F + 'computerScreen.json', 0.45, X(16), X(9) + 0.6, Math.PI, 0.9, { fly: 0.78, ...screen(0x3060a0) }),
  P(F + 'chairDesk.json', 1.0, X(16), X(8), 0, 0.8),
  P(F + 'televisionModern.json', 0.7, X(19), X(7), -Math.PI / 2, 0.9, { fly: 0.6, ...screen(0x40a0ff) }),
  P(F + 'cabinetTelevision.json', 0.6, X(19), X(7), -Math.PI / 2),
  P(F + 'kitchenFridgeLarge.json', 2.0, X(14) - 0.3, X(6) - 0.2, Math.PI / 2),
  P(F + 'loungeChair.json', 0.9, X(17) + 0.5, X(6) + 0.2, 0),
  P(F + 'trashcan.json', 0.6, X(14) - 0.4, X(10) + 0.4),
  // archives du parking
  P(F + 'bookcaseClosedWide.json', 2.0, X(8), X(1) - 0.5, 0), P(F + 'bookcaseClosedWide.json', 2.0, X(11), X(1) - 0.5, 0),
  P(F + 'cardboardBoxClosed.json', 0.6, X(6), X(3)), P(F + 'cardboardBoxClosed.json', 0.6, X(7), X(3), 0.5),
  // placard
  P(F + 'cardboardBoxClosed.json', 0.6, X(15), X(13)),

  // bureaux : hall
  P(F + 'desk.json', 0.95, X(31), X(36), Math.PI / 2), P(F + 'desk.json', 0.95, X(31), X(37), Math.PI / 2),
  P(F + 'computerScreen.json', 0.45, X(31), X(36), Math.PI / 2, 0.9, { fly: 0.95, ...screen(0x50a0e0) }),
  P(F + 'loungeSofa.json', 0.85, X(38), X(31) - 0.4, 0), P(F + 'loungeChair.json', 0.9, X(40), X(32), -Math.PI / 2),
  P(F + 'pottedPlant.json', 1.4, X(28) - 0.3, X(38) + 0.3), P(F + 'pottedPlant.json', 1.4, X(40) + 0.3, X(38) + 0.3),
  P(F + 'pottedPlant.json', 1.4, X(32), X(30) - 0.3), P(F + 'rugRectangle.json', 0.05, X(34.5), X(34), 0, 0.01),
  // sécurité
  P(F + 'desk.json', 0.78, X(25), X(13), 0), P(F + 'computerScreen.json', 0.45, X(25), X(13) - 0.2, 0, 0.9, { fly: 0.78, ...screen(0x30a050) }),
  P(F + 'computerScreen.json', 0.45, X(26), X(13) - 0.2, 0, 0.9, { fly: 0.78, ...screen(0x30a050) }),
  P(F + 'chairDesk.json', 1.0, X(25), X(14), Math.PI, 0.8), P(F + 'coatRackStanding.json', 1.8, X(27) + 0.4, X(18) + 0.4),
  // toilettes
  P(F + 'toilet.json', 0.8, X(22) - 0.2, X(24), 0, 0.9, { use: { heal: 5, max: 2, say: 'Not my proudest drink.', empty: 'Ça suffit comme ça.' } }),
  P(F + 'toilet.json', 0.8, X(22) - 0.2, X(26), 0),
  P(F + 'bathroomSink.json', 0.9, X(25), X(23) - 0.4, 0, 0.9, { use: { heal: 5, max: 2, say: 'Refreshing.', empty: 'Plus d\'eau.' } }),
  P(F + 'bathroomSink.json', 0.9, X(26), X(23) - 0.4, 0),
  P(F + 'bathroomCabinet.json', 0.9, X(27) + 0.4, X(26), -Math.PI / 2),
  P(F + 'trashcan.json', 0.6, X(27) + 0.4, X(28) + 0.4),
  // local secret derrière le faux mur
  P(F + 'cardboardBoxClosed.json', 0.6, X(26), X(30)), P(F + 'lampSquareCeiling.json', 0.3, X(24), X(31), 0, 0.1, { fly: 2.4 }),
  // open space : postes de travail
  ...[[34, 18], [37, 18], [40, 18], [34, 22], [37, 22], [40, 22], [34, 26], [37, 26], [40, 26]].flatMap(([i, j], k) => [
    P(F + 'desk.json', 0.78, X(i), X(j)), P(F + 'computerScreen.json', 0.45, X(i), X(j) - 0.2, 0, 0.9, { fly: 0.78, ...screen([0x3060a0, 0x60a040, 0xa06030][k % 3]) }),
    P(F + 'chairDesk.json', 1.0, X(i), X(j) + 0.9, Math.PI, 0.8),
  ]),
  P(F + 'pottedPlant.json', 1.4, X(32) - 0.3, X(16) - 0.3), P(F + 'pottedPlant.json', 1.4, X(43) + 0.3, X(28) + 0.3),
  P(F + 'bookcaseOpen.json', 2.0, X(43) + 0.4, X(22), -Math.PI / 2),
  // salle des serveurs
  P(SP + 'machine_generator.json', 1.8, X(40), X(12) - 0.3), P(SP + 'machine_generator.json', 1.8, X(41), X(12) - 0.3),
  P(SP + 'machine_wireless.json', 1.8, X(46), X(13)),
  // cafétéria
  P(F + 'kitchenCabinet.json', 1.0, X(46) + 0.3, X(31), -Math.PI / 2), P(F + 'kitchenFridgeLarge.json', 2.0, X(46) + 0.3, X(33), -Math.PI / 2),
  P(A + 'vending-machine.json', 1.9, X(46) + 0.3, X(37), -Math.PI / 2, 0.9, { use: { heal: 10, max: 3, say: 'Mmm, robot-free soda.', empty: 'Plus rien dans la machine.' } }),
  P(F + 'table.json', 0.8, X(43), X(34)), P(F + 'chair.json', 0.9, X(43), X(35), Math.PI), P(F + 'chair.json', 0.9, X(44), X(34) - 0.2, -Math.PI / 2),
  P(F + 'table.json', 0.8, X(43), X(37)), P(F + 'chair.json', 0.9, X(42), X(37), Math.PI / 2),
  // hall des ascenseurs
  P(F + 'pottedPlant.json', 1.4, X(32) - 0.3, X(12) - 0.3), P(F + 'pottedPlant.json', 1.4, X(38) + 0.3, X(12) - 0.3),
  // étage : salon, réunion, archives, directeur
  P(F + 'loungeSofa.json', 0.85, X(26), X(9) + 0.4, Math.PI), P(F + 'loungeChair.json', 0.9, X(24), X(8), Math.PI / 2),
  P(F + 'televisionModern.json', 0.8, X(29), X(6) - 0.3, 0, 0.9, { fly: 0.6, ...screen(0x80a0ff) }), P(F + 'cabinetTelevision.json', 0.6, X(29), X(6) - 0.3, 0),
  P(F + 'pottedPlant.json', 1.4, X(46) + 0.3, X(9) + 0.3), P(F + 'speaker.json', 1.0, X(23) - 0.3, X(9) + 0.3, 0, 0.9, { use: { sound: 'musicbox', say: 'A music box. Robots got no soul.' } }),
  P(F + 'table.json', 0.8, X(26), X(2)), P(F + 'table.json', 0.8, X(27), X(2)),
  P(F + 'chair.json', 0.9, X(25), X(1), Math.PI / 4), P(F + 'chair.json', 0.9, X(28), X(3), -3 * Math.PI / 4),
  P(F + 'bookcaseClosedWide.json', 2.0, X(33), X(1) - 0.5), P(F + 'bookcaseClosedWide.json', 2.0, X(37), X(1) - 0.5),
  P(F + 'bookcaseOpen.json', 2.0, X(38) + 0.4, X(3), -Math.PI / 2),
  P(F + 'desk.json', 0.8, X(44), X(1) + 0.3, Math.PI), P(F + 'laptop.json', 0.25, X(44) - 0.4, X(1) + 0.3, Math.PI, 0.9, { fly: 0.8, ...screen(0xc0c0ff) }),
  P(F + 'chairDesk.json', 1.0, X(44), X(2) + 0.2, Math.PI, 0.8), P(F + 'bookcaseOpen.json', 2.0, X(40) - 0.4, X(2), Math.PI / 2),
  P(F + 'pottedPlant.json', 1.4, X(46) + 0.3, X(4) + 0.3), P(F + 'kitchenFridgeSmall.json', 0.9, X(46) + 0.4, X(2), -Math.PI / 2),

  // toits : bar-terrasse, climatiseurs, château d'eau, chantier
  P(F + 'kitchenBar.json', 1.1, X(60), X(2), 0), P(F + 'kitchenBar.json', 1.1, X(61), X(2), 0),
  P(F + 'stoolBar.json', 0.8, X(60), X(3)), P(F + 'stoolBar.json', 0.8, X(61), X(3)),
  P(F + 'table.json', 0.8, X(57), X(6)), P(F + 'chair.json', 0.9, X(57), X(7), Math.PI), P(F + 'chair.json', 0.9, X(56), X(6), Math.PI / 2),
  P(F + 'table.json', 0.8, X(65), X(6)), P(F + 'chair.json', 0.9, X(65), X(7), Math.PI),
  P(F + 'loungeSofa.json', 0.85, X(68), X(2) - 0.4, 0), P(F + 'televisionModern.json', 0.8, X(68), X(5), Math.PI, 0.9, { fly: 0.6, ...screen(0x60c0ff) }),
  P(F + 'cabinetTelevision.json', 0.6, X(68), X(5), Math.PI), P(F + 'plantSmall1.json', 0.6, X(63), X(1)), P(F + 'pottedPlant.json', 1.4, X(55), X(1)),
  P(F + 'kitchenFridgeLarge.json', 2.0, X(70) + 0.3, X(2), -Math.PI / 2, 0.9, { use: { heal: 10, max: 2, say: 'Cold beer. Hero fuel.', empty: 'Le frigo est vide.' } }),
  P(SP + 'machine_generatorLarge.json', 2.2, X(52), X(23)), P(SP + 'machine_generator.json', 1.6, X(56), X(18)),
  P(SP + 'machine_barrelLarge.json', 2.0, X(66), X(23), 0, 0.85),
  P(SP + 'chimney_detailed.json', 2.5, X(70), X(18)),
  P(U + 'scaffolding-structure.json', 3.0, X(69), X(30), 0, 0.3),
  P(U + 'pallet.json', 0.3, X(62), X(34)), P(U + 'planks.json', 0.4, X(63), X(36)),
  P(U + 'detail-bricks-type-a.json', 0.6, X(58), X(34)),
];

// Lampadaires : le poteau et sa lumière, placée dans la tête (ampoule visible). Têtes mesurées sur les modèles Kenney,
// en fraction de la hauteur, vers -Z du modèle avant rotation.
const LAMP = { single: { file: U + 'detail-light-single.json', heads: [-0.121], y: 0.93 }, double: { file: U + 'detail-light-double.json', heads: [-0.214, 0.214], y: 0.93 } };
const lampLights = [];
function lamp(kind, x, z, rot, h = 4.5, color = 0xffc080, floor = 0.2) {
  const L = LAMP[kind];
  decor.push(P(L.file, h, x, z, rot, 0.3));
  for (const o of L.heads) lampLights.push({ x: x + o * h * Math.sin(rot), y: floor + L.y * h, z: z + o * h * Math.cos(rot), color, intensity: 42, distance: 20, bulb: true });
}
// trottoir sud (tête vers la rue = nord) et trottoir nord (tête vers le sud)
for (const i of [14, 29, 46, 57]) lamp('single', X(i), X(48) + 0.6, 0);
for (const i of [4, 22, 42, 62]) lamp('single', X(i), X(40) - 0.6, Math.PI);
lamp('double', X(63) + 0.5, X(48) + 0.6, Math.PI / 2, 4.0, 0xd8ffe0);   // devant la station de métro

export default {
  id: 'centre-ville',
  name: 'Centre-ville envahi',
  music: 'ville',                                    // T59 : musique du niveau (assets/music)
  par: 15 * 60,                                     // temps de référence (T33), à ajuster selon les parties de Chris
  bonus: { kind: 'hydrants', text: 'Faire jaillir l\'eau de toutes les bouches d\'incendie de la rue' },
  cell: 2,
  wallTop: 13,
  zones: {
    rue: { fog: [0x2a2433, 28, 100], hemi: [0xc8b0c8, 0x2a2420, 0.8], moon: 0.55, ambience: 'out', weather: 'rain' },   // T63 : pluie
    parking: { fog: [0x0b0d10, 6, 40], hemi: [0xa0a8b0, 0x18181a, 0.5], moon: 0.1, ambience: 'metro', reverb: 'parking', eerie: true },   // T49 : écho, sons inquiétants
    bureaux: { wallTex: 'beige_wall_001.jpg', ceilTex: 'roof_plates.png', fog: [0x15171b, 14, 60], hemi: [0xe8ecf4, 0x34322c, 0.8], moon: 0.2, ambience: 'in' },
    toits: { fog: [0x352b40, 35, 120], hemi: [0xb8c0e8, 0x2a2430, 0.9], moon: 0.7, ambience: 'toits', weather: 'rain' },
  },
  legend,
  start: [3, 44, -Math.PI / 2],
  skyShip: { yaw: -Math.PI / 2, pitch: 0.42 },          // T75 : le vaisseau dans le ciel, au bout de la rue
  rows,
  decals,
  keys: [
    { color: 'blue', x: X(10), z: X(2) },
    { color: 'red', x: X(42), z: X(3) },
    { color: 'yellow', x: 132, z: 40 },
  ],
  pickups: [
    // rue
    { type: 'shells', x: X(5), z: X(40) }, { type: 'health', x: X(1), z: X(40) },
    { type: 'health', x: X(13), z: X(54) }, { type: 'shells', x: X(4), z: X(54) },
    { type: 'shells', x: X(17), z: X(52) }, { type: 'health', x: X(20), z: X(53) }, { type: 'medkit', x: X(30), z: X(51) },
    { type: 'shells', x: X(45), z: X(53) },
    { type: 'armor', x: X(49), z: X(53) }, { type: 'medkit', x: X(48), z: X(54) },                 // réserve secrète
    { type: 'rockets', x: X(53), z: X(50) }, { type: 'armor', x: X(55), z: X(49) },                 // corniche secrète
    { type: 'stim', x: X(36), z: X(47) },                                                            // T37
    { type: 'shrinker', x: 49, z: 51 },                                                              // T38 : dans les toilettes (et leur miroir)
    { type: 'medkit', x: X(62), z: X(40) }, { type: 'rockets', x: X(69), z: X(47) }, { type: 'health', x: X(60), z: X(53) },
    // parking
    { type: 'charges', x: X(17), z: X(29) },                                                         // T34
    { type: 'nightvision', x: X(10), z: X(25) },                                                     // T37 : le parking est sombre
    { type: 'machinegun', x: X(1), z: X(29) }, { type: 'bullets', x: X(19), z: X(29) }, { type: 'health', x: X(1), z: X(7) },
    { type: 'shells', x: X(16), z: X(21) }, { type: 'medkit', x: X(18), z: X(9) },
    { type: 'shells', x: X(16), z: X(12) }, { type: 'bullets', x: X(17), z: X(13) }, { type: 'medkit', x: X(18), z: X(12) },   // placard
    { type: 'bullets', x: X(4), z: X(1) }, { type: 'health', x: X(5), z: X(2) },
    // bureaux
    { type: 'shells', x: X(29), z: X(17) }, { type: 'armor', x: X(23), z: X(17) },
    { type: 'mines', x: X(40), z: X(36) },                                                           // T34
    { type: 'holo', x: X(32), z: X(33) },                                                            // T37
    { type: 'map', x: X(25), z: X(15) },                                                             // T39 : plan du secteur (salle de sécurité)
    { type: 'health', x: X(29), z: X(37) }, { type: 'bullets', x: X(39), z: X(36) },
    { type: 'shells', x: X(43), z: X(27) }, { type: 'bullets', x: X(32), z: X(28) }, { type: 'health', x: X(27), z: X(27) },
    { type: 'armor', x: X(23), z: X(31) }, { type: 'bullets', x: X(25), z: X(32) }, { type: 'medkit', x: X(22), z: X(33) },  // faux mur
    { type: 'fuel', x: X(46), z: X(21) }, { type: 'rockets', x: X(46), z: X(20) }, { type: 'health', x: X(46), z: X(22) },  // conduit
    { type: 'shells', x: X(44), z: X(13) },
    { type: 'rocket', x: X(34), z: X(3) }, { type: 'rockets', x: X(37), z: X(2) },
    { type: 'medkit', x: X(29), z: X(4) }, { type: 'armor', x: X(23), z: X(4) },
    { type: 'bullets', x: X(41), z: X(4) }, { type: 'shells', x: X(30), z: X(8) },
    // toits
    { type: 'jetpack', x: X(62), z: X(4) },
    { type: 'fuel', x: X(52), z: X(11) }, { type: 'fuel', x: X(55), z: X(24) }, { type: 'fuel', x: X(69), z: X(17) },
    { type: 'rockets', x: X(69), z: X(9) }, { type: 'health', x: X(50), z: X(17) }, { type: 'medkit', x: X(70), z: X(28) },
    { type: 'bullets', x: X(50), z: X(30) }, { type: 'shells', x: X(68), z: X(36) }, { type: 'armor', x: X(64), z: X(18) },
    { type: 'rockets', x: X(51), z: X(35) }, { type: 'medkit', x: X(52), z: X(34) }, { type: 'armor', x: X(53), z: X(36) }, { type: 'fuel', x: X(50), z: X(36) },  // cabane
  ],
  switches: [
    { id: 'grille', x: 37.75, z: X(51) },                           // réserve de la supérette, mur est
    { id: 'courant-rue', x: 63.75, z: X(51) },                      // cuisine du café, mur est
    { id: 'cible', x: X(25) + 1, z: 97.75, y: 5, shootable: true, hidden: true },   // haut de la façade du café
    { x: X(16), z: 12.25, target: 'porte-archives' },               // loge, mur nord
    { id: 'loge-cache', x: 39.75, z: X(9), hidden: true, target: 'placard-loge' },
    { x: 2.25, z: X(3), target: 'porte-archives' },                 // archives, côté intérieur
    { x: X(36), z: 77.75, target: 'entree' },                       // hall : ouvre l'entrée principale
    { id: 'securite', x: 44.25, z: X(15) },
    { id: 'serveurs', x: X(43), z: 24.25 },
  ],
  mirrors: [{ x: X(25) + 1, z: 46.02, y: 1.5, w: 3, h: 1.3, rot: 0 }],
  // T32 : bouches d'incendie au bord des trottoirs, fontaine à eau dans le hall des bureaux
  fixtures: [{ kind: 'hydrant', x: 27, z: 83.4 }, { kind: 'hydrant', x: 107, z: 83.4 }, { kind: 'hydrant', x: 77, z: 94.6, rot: Math.PI },
    { kind: 'fountain', x: 56.3, z: 72, rot: Math.PI / 2 }],
  teleports: [{ id: 'enseigne', x: X(30), z: X(53), to: [X(53), X(50), 0], active: false }],
  barrels: [
    { x: X(65), z: X(41) }, { x: X(64) + 0.3, z: X(41) + 0.9 }, { x: X(37), z: X(54) - 0.2 },
    { x: X(5) + 0.6, z: X(20) }, { x: X(5) + 1.3, z: X(21) - 0.4 }, { x: X(16), z: X(26) }, { x: X(17) - 0.2, z: X(27) - 0.4 },
    { x: X(43), z: X(17) }, { x: X(36), z: X(13) - 0.6 },
    { x: X(54), z: X(20) }, { x: X(54) + 0.9, z: X(20) + 0.5 }, { x: X(61), z: X(32) }, { x: X(61) + 0.4, z: X(33) - 0.2 }, { x: X(68), z: X(12) },
  ],
  triggers: [
    { when: { switches: ['grille', 'courant-rue'] }, do: [{ open: 'grille-parking' }, { say: 'La grille du parking se lève.' }] },
    { when: { enter: [4, 50, 13, 54] }, do: [{ spawn: 'superette' }] },
    { when: { key: 'blue' }, delay: 0.6, do: [{ spawn: 'parking' }] },
    { when: { enter: [28, 30, 40, 38] }, delay: 0.3, do: [{ collapse: [[27, 20], [28, 20], [27, 21], [28, 21]], tex: 'rock.png' }, { say: 'Ça s\'effondre derrière toi !' }] },
    { when: { killed: 'openspace' }, delay: 0.8, do: [{ open: 'serveurs' }, { say: 'Le verrou de la salle des serveurs a sauté.' }] },
    { when: { switches: ['serveurs', 'securite'] }, do: [{ open: 'porte-ascenseur' }, { say: 'Courant rétabli : l\'ascenseur fonctionne.' }] },
    { when: { key: 'red' }, delay: 0.5, do: [{ spawn: 'direction' }] },
    { when: { enter: [49, 28, 70, 37] }, do: [{ spawn: 'chantier' }] },
    { id: 'jaune', when: { key: 'yellow' }, do: [{ lift: 'monte-charge', to: 1 }, { spawn: 'toits' }, { say: 'Le monte-charge du chantier arrive !' }] },
    { when: { key: 'yellow' }, delay: 2.2, do: [{ open: 'barriere' }] },
    { when: { enter: [66, 39, 67, 39], after: 'jaune' }, delay: 0.6, do: [{ lift: 'monte-charge', to: 0 }] },
    { when: { key: 'yellow', enter: [50, 40, 70, 48] }, do: [{ spawn: 'final' }] },
    { when: { switches: ['cible'] }, do: [{ teleport: 'enseigne', on: true }, { say: 'Quelque chose s\'est allumé quelque part…' }] },
  ],
  lights: [
    ...lampLights,
    { x: 18, y: 3.2, z: 96.8, color: 0x3a9cff, intensity: 14, distance: 9 },      // lueur du néon de la supérette
    { x: 48, y: 4.3, z: 96.4, color: 0xffc890, intensity: 16, distance: 7 },      // spot sur l'enseigne du café
    // rue (lampadaires, vitrines)
    { x: X(3), y: 3, z: X(44), color: 0x6080ff, intensity: 30, distance: 14 },
    { x: X(9), y: 2.6, z: X(52), color: 0xf0f4ff, intensity: 25, distance: 14 },
    { x: X(24), y: 3, z: X(52), color: 0xffb070, intensity: 35, distance: 14 },
    { x: X(40), y: 3, z: X(53), color: 0xff9050, intensity: 25, distance: 12 },
    { x: X(61), y: 2, z: X(52), color: 0x60ff90, intensity: 25, distance: 12 },
    // parking (néons)
    { x: X(5), y: -0.8, z: X(10), color: 0xd8f0ff, intensity: 30, distance: 16 },
    { x: X(15), y: -0.8, z: X(18), color: 0xd8f0ff, intensity: 30, distance: 16 },
    { x: X(5), y: -0.8, z: X(25), color: 0xd8f0ff, intensity: 30, distance: 16 },
    { x: X(16), y: -1.0, z: X(8), color: 0xffd080, intensity: 20, distance: 10 },
    { x: X(6), y: -0.6, z: X(2), color: 0xff6040, intensity: 18, distance: 10 },
    // bureaux
    { x: X(34), y: 5.5, z: X(34), color: 0xfff0d8, intensity: 60, distance: 24 },
    { x: X(36), y: 3, z: X(20), color: 0xe0f0ff, intensity: 35, distance: 16 },
    { x: X(38), y: 3, z: X(26), color: 0xe0f0ff, intensity: 30, distance: 16 },
    { x: X(25), y: 2.5, z: X(15), color: 0x80ff90, intensity: 20, distance: 10 },
    { x: X(25), y: 2.5, z: X(26), color: 0xf0f8ff, intensity: 20, distance: 10 },
    { x: X(43), y: 2.5, z: X(13), color: 0x40a0ff, intensity: 25, distance: 10 },
    { x: X(44), y: 2.5, z: X(34), color: 0xffe0b0, intensity: 22, distance: 12 },
    { x: X(35), y: 9, z: X(8), color: 0xfff0d8, intensity: 35, distance: 18 },
    { x: X(43), y: 9, z: X(2), color: 0xffd8a0, intensity: 25, distance: 12 },
    { x: X(27), y: 9, z: X(2), color: 0xffd8a0, intensity: 25, distance: 12 },
    // toits
    { x: X(61), y: 12.5, z: X(4), color: 0xff70c0, intensity: 40, distance: 18 },
    { x: X(66), y: 17, z: X(20), color: 0xffe080, intensity: 40, distance: 18 },
    { x: X(58), y: 12.5, z: X(33), color: 0xffa040, intensity: 35, distance: 18 },
  ],
  props: [...robots, ...decor],
};
