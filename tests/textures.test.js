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
