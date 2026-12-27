// Jeux de textures : « réalistes » (Poly Haven, CC0, assets/textures/*.jpg) ou « dessinées » (Kenney, assets/urban/Textures).
// Les niveaux nomment les textures Kenney ; en mode réaliste, chaque nom est remplacé par son équivalent.
// Un niveau peut aussi nommer directement une texture réaliste : « xxx.jpg ».
export const REAL = {
  'asphalt.png': 'asphalt_02', 'concrete.png': 'concrete_floor_02', 'tiles.png': 'floor_tiles_06', 'planks.png': 'brown_planks_03',
  'metal.png': 'metal_plate', 'metal_wall.png': 'corrugated_iron_02', 'wall.png': 'red_brick_03', 'wall_lines.png': 'brick_wall_02',
  'wall_garage.png': 'painted_concrete', 'roof_plates.png': 'concrete_wall_008', 'rock.png': 'rock_wall_08', 'roof.png': 'grey_roof_tiles',
};
// textures de mur : motif carré de 2 m (les murs sont étirés sur 3,2 m de haut en mode dessiné)
const WALLS = new Set(['red_brick_03', 'brick_wall_02', 'painted_concrete', 'corrugated_iron_02', 'rock_wall_08', 'mossy_brick', 'dirty_concrete', 'green_metal_rust',
  'painted_plaster_wall', 'plastered_wall_02', 'worn_plaster_wall', 'grey_plaster', 'wooden_panels', 'marble_tiles', 'painted_brick',
  'blue_metal_plate', 'rust_coarse_01', 'rusty_metal_sheet', 'coque_mur', 'coque_mur_bleu']);   // T18 : spatioport ; T19 : vaisseau   // T60 : murs d'intérieur

export function textureMode(storage = globalThis.localStorage) {
  try { return storage?.getItem('jh-tex') === 'kenney' ? 'kenney' : 'real'; } catch { return 'real'; }
}
// Renvoie { url, repeatY } pour un nom de texture du niveau
export function resolveTexture(name, mode) {
  if (name.endsWith('.jpg')) { const n = name.slice(0, -4); return { url: 'assets/textures/' + name, repeatY: WALLS.has(n) ? 1.6 : 1 }; }
  const r = mode === 'real' && REAL[name];
  if (r) return { url: 'assets/textures/' + r + '.jpg', repeatY: WALLS.has(r) ? 1.6 : 1 };
  return { url: 'assets/urban/Textures/' + name, repeatY: 1 };
}

// T74 : images trop fines pour ce qu'on en voit → envoyées à la carte en demi-taille (quatre fois moins de mémoire).
// Décor mural : au-dessus de 3 m, ou plus de 800 points par mètre ; plafonds : plus de 400 ; sols : plus de 800.
// size(tex) : hauteur en points si connue (512 pour les images de décor). Une image utilisée aussi de près et en grand reste entière.
export const FINE = { high: 3, wall: 800, ceil: 400, px: 512 };
export function halfDecor(decals = [], flats = []) {
  const keep = new Set(), all = new Set();
  for (const d of decals) { all.add(d.tex); if (d.y - d.h / 2 < FINE.high && FINE.px / Math.max(d.w, d.h) < FINE.wall) keep.add(d.tex); }
  for (const f of flats) { all.add(f.tex); if (FINE.px / Math.max(f.w, f.h) < (f.on === 'ceil' ? FINE.ceil : FINE.wall)) keep.add(f.tex); }
  return new Set([...all].filter(t => !keep.has(t)));
}
// Portes et plateaux d'ascenseur en mode réaliste (la grille à barreaux garde son image transparente)
export const WORLD_REAL = { door: 'wooden_garage_door', red: 'painted_metal_shutter', lift: 'metal_grate_rusty' };

// T28 — meubles Kenney plus réalistes : chaque matière nommée reçoit une texture Poly Haven (CC0).
// Bois : vraie texture de bois. Métal, tissu : grain en niveaux de gris (moyenne ≈ 0,8) qui garde la couleur d'origine.
// tile : taille du motif en mètres.
const FURNITURE = {
  wood: { url: 'assets/textures/wood_oak.jpg', tile: 0.9, keepColor: false },
  woodDark: { url: 'assets/textures/wood_dark.jpg', tile: 0.9, keepColor: false },
  metal: { url: 'assets/textures/detail_metal.jpg', tile: 1.2, keepColor: true },
  // tissus : les roses et saumons de Kenney font « jouet » → teintes de vrai mobilier (anthracite, gris foncé, écru)
  carpet: { url: 'assets/textures/detail_fabric.jpg', tile: 0.35, keepColor: false, color: 0x5a5e68 },
  carpetDarker: { url: 'assets/textures/detail_fabric.jpg', tile: 0.35, keepColor: false, color: 0x3c3f46 },
  carpetWhite: { url: 'assets/textures/detail_fabric.jpg', tile: 0.35, keepColor: false, color: 0xd9d3c7 },
  // arbres et buissons du kit nature (18/12) : écorce Poly Haven, feuillage en grain de feuilles sur un vert plus naturel
  woodBark: { url: 'assets/textures/bark_brown_02.jpg', tile: 1.2, keepColor: false },
  leafsGreen: { url: 'assets/textures/detail_leaves.jpg', tile: 0.6, keepColor: false, color: 0x4f6b34 },
  grass: { url: 'assets/textures/detail_leaves.jpg', tile: 0.5, keepColor: false, color: 0x4a6a32 },
};
export const DETAIL_MEAN = 0.8;
export function furnitureMaterial(name) {
  if (!name) return null;
  if (FURNITURE[name]) return FURNITURE[name];
  if (/^metal/.test(name)) return FURNITURE.metal;
  return null;
}
// Coordonnées de texture projetées sur la face dominante (les modèles Kenney n'ont pas de coordonnées utilisables) ;
// scale : mètres par unité du modèle ; tile : taille du motif (m)
export function boxUV(pos, nor, scale, tile) {
  const uv = new Array(pos.length / 3 * 2), k = scale / tile;
  for (let v = 0; v < pos.length / 3; v++) {
    const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
    const [ax, ay, az] = [Math.abs(nor[v * 3]), Math.abs(nor[v * 3 + 1]), Math.abs(nor[v * 3 + 2])];
    const [u, w] = ay >= ax && ay >= az ? [x, z] : az >= ax ? [x, y] : [z, y];
    uv[v * 2] = u * k; uv[v * 2 + 1] = w * k;
  }
  return uv;
}

// Voitures Kenney (assets/cars) : la palette colormap.png est une grille de 8 × 4 dégradés. Chaque case est une sorte de
// surface : vitres (les deux dégradés bleu clair), caoutchouc (pneus, joints), métal (jantes, chromes) ou carrosserie.
const CAR_GRID = [
  ['glass', 'paint', 'paint', 'paint', 'paint', 'paint', 'paint', 'paint'],
  ['paint', 'paint', 'paint', 'paint', 'paint', 'paint', 'paint', 'paint'],
  ['paint', 'rubber', 'rubber', 'metal', 'rubber', 'metal', 'paint', 'paint'],
  ['glass', 'paint', 'paint', 'paint', 'paint', 'paint', 'paint', 'paint'],
];
export function carPart(u, v) {
  if (!(u >= 0 && u < 1 && v >= 0 && v < 1)) return 'paint';
  return CAR_GRID[Math.floor(v * 4)][Math.floor(u * 8)];
}
