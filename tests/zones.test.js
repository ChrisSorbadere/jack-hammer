import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLevel, cellAt } from '../js/level.js';
import { themeFor, zoneAt, blend, lerpColor, brighten, DEFAULT_THEME } from '../js/zones.js';

const def = {
  cell: 2,
  rows: ['#####', '#aab#', '#####'],
  zones: {
    rue: { floorTex: 'asphalt.png', fog: [0x203050, 30, 120], ambience: 'out' },
    usine: { floorTex: 'metal.png', wallTex: 'metal_wall.png', fog: [0x402010, 8, 40], hemi: [0xffa060, 0x201008, 0.5] },
  },
  legend: { a: { floor: 0, zone: 'rue' }, b: { floor: 0, zone: 'usine', floorTex: 'tiles.png' } },
};

test('zone : textures par défaut de la zone, la légende garde la priorité', () => {
  const l = parseLevel(def);
  assert.equal(cellAt(l, 1, 1).floorTex, 'asphalt.png');
  assert.equal(cellAt(l, 1, 1).zone, 'rue');
  assert.equal(cellAt(l, 3, 1).floorTex, 'tiles.png');
  assert.equal(cellAt(l, 3, 1).wallTex, 'metal_wall.png');
});

test('zone du joueur et thème (valeurs par défaut complétées)', () => {
  const l = parseLevel(def);
  assert.equal(zoneAt(l, 3, 3), 'rue');
  assert.equal(zoneAt(l, 7, 3), 'usine');
  assert.equal(zoneAt(l, 1, 1), null);
  const t = themeFor(def, 'usine');
  assert.deepEqual(t.fog, [0x402010, 8, 40]);
  assert.equal(t.moon, DEFAULT_THEME.moon);
  assert.deepEqual(themeFor(def, null), DEFAULT_THEME);
});

test('transition douce entre deux thèmes', () => {
  assert.equal(lerpColor(0x000000, 0xff8040, 0.5), 0x804020);
  const a = themeFor(def, 'rue'), b = themeFor(def, 'usine');
  const m = blend(a, b, 0.5);
  assert.equal(m.fog[1], 19);
  assert.equal(m.fog[2], 80);
  assert.equal(blend(a, b, 0.4).ambience, 'out', 'le son change à mi-chemin');
  assert.equal(blend(a, b, 0.6).ambience, null);
  assert.deepEqual(blend(a, b, 1), b);
});

test('T73 : plafonds éclaircis dedans, pas dehors ; réglage du joueur ; salles inquiétantes plus sombres', () => {
  const lum = c => ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255);
  const t = { fog: [0, 5, 40], hemi: [0xc0c0c0, 0x101010, 0.5], moon: 0, ambience: 'in' };
  const a = brighten(t, {}, 1), e = brighten(t, { eerie: true }, 1), max = brighten(t, {}, 2);
  assert.ok(lum(a.hemi[1]) > 3 * lum(t.hemi[1])); assert.ok(a.hemi[2] > 0.5);
  assert.ok(lum(e.hemi[1]) < lum(a.hemi[1]) && lum(e.hemi[1]) > lum(t.hemi[1]));
  assert.ok(lum(max.hemi[1]) > lum(a.hemi[1])); assert.equal(max.hemi[0], t.hemi[0]);
  assert.deepEqual(brighten(t, {}, 0), t, 'à 0 : comme avant');
  assert.equal(brighten({ ...t, ambience: 'out' }, {}, 1).hemi[1], 0x101010);
  assert.equal(brighten(t, { weather: 'rain' }, 1).hemi[1], 0x101010);
  assert.equal(t.hemi[1], 0x101010, 'le thème d\'origine ne change pas');
});
