import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { REAL, resolveTexture, textureMode } from '../js/textures.js';

test('chaque texture réaliste existe ; les murs gardent des briques carrées', () => {
  for (const r of Object.values(REAL)) assert.ok(existsSync(new URL('../assets/textures/' + r + '.jpg', import.meta.url)), r);
  assert.deepEqual(resolveTexture('wall.png', 'real'), { url: 'assets/textures/red_brick_03.jpg', repeatY: 1.6 });
  assert.deepEqual(resolveTexture('tiles.png', 'real'), { url: 'assets/textures/floor_tiles_06.jpg', repeatY: 1 });
  assert.deepEqual(resolveTexture('wall.png', 'kenney'), { url: 'assets/urban/Textures/wall.png', repeatY: 1 });
  assert.equal(resolveTexture('signs.png', 'real').url, 'assets/urban/Textures/signs.png', 'sans équivalent : Kenney');
  assert.equal(resolveTexture('rock_wall_08.jpg', 'kenney').url, 'assets/textures/rock_wall_08.jpg');
});

test('mode mémorisé, réaliste par défaut', () => {
  assert.equal(textureMode({ getItem: () => null }), 'real');
  assert.equal(textureMode({ getItem: () => 'kenney' }), 'kenney');
});

test('portes et ascenseurs ont aussi leurs textures réalistes', async () => {
  const { WORLD_REAL } = await import('../js/textures.js');
  for (const k of ['door', 'red', 'lift']) assert.ok(existsSync(new URL('../assets/textures/' + WORLD_REAL[k] + '.jpg', import.meta.url)), k);
});

// T28 : matières réalistes sur les meubles Kenney (nom de matière → texture ; coordonnées projetées sur la face dominante)
import { furnitureMaterial, boxUV } from '../js/textures.js';
test('meubles : bois réel, métal et tissu en grain qui garde la couleur d\'origine', () => {
  assert.deepEqual(furnitureMaterial('wood'), { url: 'assets/textures/wood_oak.jpg', tile: 0.9, keepColor: false });
  assert.equal(furnitureMaterial('woodDark').url, 'assets/textures/wood_dark.jpg');
  for (const n of ['metal', 'metalDark', 'metalLight', 'metalMedium']) assert.deepEqual(furnitureMaterial(n), { url: 'assets/textures/detail_metal.jpg', tile: 1.2, keepColor: true });
  for (const n of ['carpet', 'carpetDarker', 'carpetWhite']) { const f = furnitureMaterial(n); assert.equal(f.url, 'assets/textures/detail_fabric.jpg'); assert.ok(f.color, 'tissu : teinte réaliste'); }
  for (const n of ['glass', 'plant', 'lamp', '_defaultMat', 'colormap', undefined]) assert.equal(furnitureMaterial(n), null);
});
test('coordonnées de texture : projection sur la face dominante, en mètres / taille du motif', () => {
  // un sommet sur le dessus (normale +y), un sur la face avant (+z), un sur le côté (+x) ; échelle 2, motif de 1 m
  const pos = [0.1, 0.5, 0.3, 0.2, 0.4, 0.5, 0.5, 0.25, 0.1], nor = [0, 1, 0, 0, 0, 1, 1, 0, 0];
  const uv = boxUV(pos, nor, 2, 1).map(v => +v.toFixed(3));
  assert.deepEqual(uv, [0.2, 0.6, 0.4, 0.8, 0.2, 0.5]);
});

import { carPart } from '../js/textures.js';
test('voitures : chaque case de la palette Kenney est une vitre, du caoutchouc, du métal ou de la carrosserie', () => {
  const at = (col, row) => carPart((col + 0.5) / 8, (row + 0.5) / 4);
  assert.equal(at(0, 0), 'glass', 'dégradé bleu clair : vitres');
  assert.equal(at(1, 2), 'rubber'); assert.equal(at(2, 2), 'rubber'); assert.equal(at(4, 2), 'rubber');
  assert.equal(at(3, 2), 'metal'); assert.equal(at(5, 2), 'metal', 'gris argenté : chromes');
  assert.equal(at(0, 3), 'glass', 'blanc bleuté : vitres des voitures');
  for (const [c, r] of [[4, 1], [6, 1], [1, 3], [6, 2]]) assert.equal(at(c, r), 'paint');
  assert.equal(carPart(1.2, -0.3), 'paint', 'hors palette : carrosserie');
});
