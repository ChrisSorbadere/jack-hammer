// Jeux de textures : « réalistes » (Poly Haven, CC0, assets/textures/*.jpg) ou « dessinées » (Kenney, assets/urban/Textures).
// Les niveaux nomment les textures Kenney ; en mode réaliste, chaque nom est remplacé par son équivalent.
// Un niveau peut aussi nommer directement une texture réaliste : « xxx.jpg ».
export const REAL = {
  'asphalt.png': 'asphalt_02', 'concrete.png': 'concrete_floor_02', 'tiles.png': 'floor_tiles_06', 'planks.png': 'brown_planks_03',
  'metal.png': 'metal_plate', 'metal_wall.png': 'corrugated_iron_02', 'wall.png': 'red_brick_03', 'wall_lines.png': 'brick_wall_02',
  'wall_garage.png': 'painted_concrete', 'roof_plates.png': 'concrete_wall_008', 'rock.png': 'rock_wall_08', 'roof.png': 'grey_roof_tiles',
};
// textures de mur : motif carré de 2 m (les murs sont étirés sur 3,2 m de haut en mode dessiné)
const WALLS = new Set(['red_brick_03', 'brick_wall_02', 'painted_concrete', 'corrugated_iron_02', 'rock_wall_08']);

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

// Portes et plateaux d'ascenseur en mode réaliste (la grille à barreaux garde son image transparente)
export const WORLD_REAL = { door: 'wooden_garage_door', red: 'painted_metal_shutter', lift: 'metal_grate_rusty' };
