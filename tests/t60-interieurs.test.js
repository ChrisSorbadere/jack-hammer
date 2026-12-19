// T60 — intérieurs plus riches : textures de pièce, plinthes, mobilier, objets posés, images au sol et au plafond
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { parseLevel } from '../js/level.js';
import { buildLevelMesh, wallKey, PLINTH } from '../js/levelmesh.js';

const fakeTex = () => null;
const keys = g => new Set(g.children.map(m => m.name.split('|')[1]));

test('textures d\'intérieur du 18/12 présentes', () => {
  for (const n of ['painted_plaster_wall', 'plastered_wall_02', 'worn_plaster_wall', 'grey_plaster', 'wooden_panels', 'marble_tiles', 'painted_brick',
    'herringbone_parquet', 'wood_floor', 'checkered_pavement_tiles', 'terrazzo_tiles', 'rubber_tiles', 'worn_tile_floor'])
    assert.ok(existsSync(new URL(`../assets/textures/${n}.jpg`, import.meta.url)), n);
});
test('une pièce peut avoir ses propres murs ; un mur fissuré garde sa texture', () => {
  assert.equal(wallKey({ innerWall: 'wooden_panels.jpg' }, { wallTex: 'wall.png' }), 'wooden_panels.jpg');
  assert.equal(wallKey({ innerWall: 'wooden_panels.jpg' }, { wallTex: 'crack:wall.png' }), 'crack:wall.png');
  assert.equal(wallKey({}, { wallTex: 'wall.png' }), 'wall.png');
  const lvl = parseLevel({ cell: 2, rows: ['#####', '#bb.#', '#####'], legend: { b: { floor: 0, ceil: 3, innerWall: 'marble_tiles.jpg' } } });
  const k = keys(buildLevelMesh(lvl, fakeTex));
  assert.ok(k.has('marble_tiles.jpg'), 'murs de la pièce');
  assert.ok(k.has('wall.png'), 'la case voisine garde les murs du niveau');
});
test('plinthes : au pied des murs intérieurs, pas dehors, pas si la pièce les refuse', () => {
  const dedans = parseLevel({ cell: 2, rows: ['####', '#..#', '####'] });
  assert.ok(keys(buildLevelMesh(dedans, fakeTex)).has(PLINTH.tex));
  const dehors = parseLevel({ cell: 2, rows: ['####', '#oo#', '####'], legend: { o: { floor: 0, ceil: Infinity } } });
  assert.ok(!keys(buildLevelMesh(dehors, fakeTex)).has(PLINTH.tex));
  const sans = parseLevel({ cell: 2, rows: ['####', '#cc#', '####'], legend: { c: { floor: 0, ceil: 3, plinth: false } } });
  assert.ok(!keys(buildLevelMesh(sans, fakeTex)).has(PLINTH.tex));
  assert.ok(PLINTH.h <= 0.15 && PLINTH.gap > 0 && PLINTH.gap < 0.03);
});

import { furnish, clutter, hidesDecal, flatsFor, KITS, SURFACES } from '../js/furnish.js';
import { flatQuad } from '../js/decals.js';
import { LEVELS } from '../js/levels/index.js';

const ROOM = { id: 'essai', cell: 2, rows: ['########', '#mmmmmm#', '#mmmmmm#', '#mmmmmm#', '#mmmmmm#', '###d####', '#......#', '########'],
  legend: { m: { floor: 0, ceil: 3, furnish: 'office' }, d: { floor: 0, ceil: 2.6, door: {} } }, props: [], start: [1, 6, 0] };

test('meubles : contre un mur, tournés vers la pièce, jamais devant une porte, tirage stable', () => {
  const lvl = parseLevel(ROOM);
  const a = furnish(ROOM, lvl), b = furnish(ROOM, lvl);
  assert.deepEqual(a, b, 'déterministe');
  const meubles = a.filter(p => p[0].startsWith('meuble'));
  assert.ok(meubles.length >= 1 && meubles.length <= 4);
  for (const [, path, h, x, z, rot] of meubles) {
    const i = Math.floor(x / 2), j = Math.floor(z / 2);
    assert.equal(lvl.cells[j * lvl.width + i].ch, 'm', path);
    const fx = Math.sin(rot), fz = Math.cos(rot);                      // devant du meuble
    assert.ok(lvl.cells[Math.floor((z - fz * 1.2) / 2) * lvl.width + Math.floor((x - fx * 1.2) / 2)].solid, 'dos au mur : ' + path);
    assert.ok(!(j === 4 && i === 3), 'pas devant la porte');
    assert.ok(KITS.office.some(([m]) => path.endsWith(m + '.json')) && h < 3);
  }
  assert.ok(a.some(p => p[0].startsWith('tapis') && p[7].fly > 0), 'tapis au centre, sans collision');
});
test('petits objets : posés sur le dessus du meuble, pas s\'il y a déjà quelque chose', () => {
  const desk = ['bureau', 'assets/furniture/desk.json', 0.78, 5, 5, 0, 0.9];
  let all = [];
  for (let k = 0; k < 20; k++) all.push(...clutter({ id: 'e' + k }, [[...desk]]));
  assert.ok(all.length > 5, 'souvent quelque chose sur un bureau');
  for (const p of all) { assert.equal(p[7].fly, 0.78); assert.ok(Math.hypot(p[3] - 5, p[4] - 5) < 0.45); assert.ok(SURFACES['desk.json'].items.some(([m]) => p[1].endsWith(m + '.json'))); }
  const screen = ['ecran', 'assets/furniture/computerScreen.json', 0.45, 5.1, 5, 0, 0.9, { fly: 0.78 }];
  for (let k = 0; k < 10; k++) assert.equal(clutter({ id: 'e' + k }, [desk, screen]).length, 0);
});
test('un objet devant un décalque, plus haut que son bas, le cacherait', () => {
  const d = [{ x: 5, z: 0, y: 1.5, w: 1, h: 1, rot: 0 }];
  assert.ok(hidesDecal(d, 5, 0.5, 1.2));
  assert.ok(!hidesDecal(d, 5, 0.5, 0.8));
  assert.ok(!hidesDecal(d, 8, 0.5, 2));
});
test('images à plat : rien sans planche ; sinon au sol et au plafond des pièces meublées', () => {
  const lvl = parseLevel(ROOM);
  assert.equal(flatsFor(ROOM, lvl, new Set()).length, 0);
  const f = flatsFor(ROOM, lvl, new Set(['pl_neon.webp', 'so_papiers.webp', 'pl_grille.webp', 'pl_detecteur.webp']));
  assert.ok(f.some(x => x.on === 'ceil') && f.filter(x => x.on === 'floor').length <= 1);
  const up = flatQuad({ x: 0, z: 0, w: 2, h: 1, rot: 0, on: 'floor' }, 0.01), down = flatQuad({ x: 0, z: 0, w: 2, h: 1, rot: 0, on: 'ceil' }, 3);
  assert.deepEqual(up.normal, [0, 1, 0]); assert.deepEqual(down.normal, [0, -1, 0]);
  const cross = q => { const a = q[1].map((v, k) => v - q[0][k]), b = q[2].map((v, k) => v - q[0][k]); return a[2] * b[0] - a[0] * b[2]; };
  assert.ok(cross(up) > 0 && cross(down) < 0, 'faces tournées vers le joueur');
});
test('niveaux 1 et 2 enrichis, sans excès', () => {
  for (const id of ['centre-ville', 'metro']) {
    const l = LEVELS.find(x => x.id === id);
    assert.ok(l.enriched.meubles >= 20 && l.enriched.meubles <= 70, id + ' meubles ' + l.enriched.meubles);
    assert.ok(l.enriched.objets >= 4, id + ' objets');
  }
});
import { wallDecor, WALL_ITEMS, WALL_KITS, FLAT_READY } from '../js/furnish.js';
test('planches de Chris du 18/12 : 48 images découpées, toutes connues du jeu', () => {
  for (const n of Object.keys(WALL_ITEMS)) assert.ok(existsSync(new URL(`../assets/decor/${n}.webp`, import.meta.url)), n);
  for (const n of FLAT_READY) assert.ok(existsSync(new URL(`../assets/decor/${n}`, import.meta.url)), n);
  for (const k of Object.values(WALL_KITS)) for (const n of k) assert.ok(WALL_ITEMS[n], n);
});
test('éléments muraux : sur un mur plein de la pièce, tournés vers elle, sans se chevaucher', () => {
  const lvl = parseLevel(ROOM);
  const d = wallDecor({ ...ROOM, id: 'm1' }, lvl).concat(wallDecor({ ...ROOM, id: 'm2' }, lvl));
  assert.ok(d.length >= 1);
  for (const e of d) {
    const nx = Math.sin(e.rot), nz = Math.cos(e.rot);
    assert.ok(lvl.cells[Math.floor((e.z - nz * 0.3) / 2) * lvl.width + Math.floor((e.x - nx * 0.3) / 2)].solid, 'mur derrière ' + e.tex);
    assert.equal(lvl.cells[Math.floor((e.z + nz * 0.3) / 2) * lvl.width + Math.floor((e.x + nx * 0.3) / 2)].ch, 'm', 'pièce devant ' + e.tex);
    assert.ok(e.inner && e.y + e.h / 2 < 3);
  }
});
test('niveaux 1 et 2 : éléments muraux et images à plat en quantité raisonnable', () => {
  for (const id of ['centre-ville', 'metro']) {
    const l = LEVELS.find(x => x.id === id);
    assert.ok(l.enriched.murs >= 20 && l.enriched.murs <= 90, id + ' murs ' + l.enriched.murs);
    assert.ok(l.enriched.plats >= 10 && l.enriched.plats <= 140, id + ' plats ' + l.enriched.plats);
  }
});
import { overlaps, samePlane } from '../js/furnish.js';
import { parseLevel as parse2, cellAt as cellAt2 } from '../js/level.js';
test('18/12 — aucun décalque n\'en chevauche un autre sur le même mur (π et −π = même mur), dans aucun niveau', () => {
  assert.ok(samePlane({ x: 0, z: 0, rot: Math.PI }, { x: 1, z: 0, rot: -Math.PI }));
  for (const l of LEVELS) {
    const D = l.decals ?? [];
    for (let a = 0; a < D.length; a++) for (let b = a + 1; b < D.length; b++)
      assert.ok(!overlaps(D[a], D[b], -0.02), `${l.id} : ${D[a].tex} (${D[a].x}, ${D[a].z}) chevauche ${D[b].tex} (${D[b].x}, ${D[b].z})`);
  }
});
test('18/12 — aucun décalque intérieur ne déborde sur une porte', () => {
  for (const l of LEVELS) {
    const lvl = parse2(l);
    for (const d of (l.decals ?? []).filter(d => d.inner)) {
      const nx = Math.sin(d.rot), nz = Math.cos(d.rot), tx = nz, tz = -nx;
      for (const s of [-1, 1]) {                       // les deux bords, juste devant le mur
        const x = d.x + tx * s * (d.w / 2 - 0.05) + nx * 0.3, z = d.z + tz * s * (d.w / 2 - 0.05) + nz * 0.3;
        const c = cellAt2(lvl, Math.floor(x / lvl.cell), Math.floor(z / lvl.cell));
        const back = cellAt2(lvl, Math.floor((x - nx * 0.6) / lvl.cell), Math.floor((z - nz * 0.6) / lvl.cell));
        const lintel = back.door ? back.baseCeil - c.baseFloor : 0;            // au-dessus du linteau (EXIT…), c'est voulu
        assert.ok(!back.door || d.y - d.h / 2 >= lintel - 0.02, `${l.id} : ${d.tex} (${d.x}, ${d.z}) déborde sur une porte`);
        void c;
      }
    }
  }
});
test('18/12 — pas de panneau « Toilettes » ni de banc posés au hasard', () => {
  for (const k of Object.values(WALL_KITS)) assert.ok(!k.includes('pa_toilettes'));
  for (const kit of Object.values(KITS)) for (const [m] of kit) assert.ok(!/^bench/.test(m), m);
});
test('18/12 — aucun meuble posé devant un interrupteur', () => {
  for (const l of LEVELS) for (const sw of l.switches ?? []) for (const p of l.props ?? []) {
    if (p[7]?.enemy || p[7]?.fly || p[7]?.hidden) continue;
    if (l.id !== 'centre-ville' && !/^(meuble|tapis|note|objet)-/.test(p[0])) continue;   // ailleurs, le décor d'origine est voulu (caisse-marchepied…)
    assert.ok(Math.hypot(p[3] - sw.x, p[4] - sw.z) > 0.75, `${l.id} : ${p[1].split('/').pop()} (${p[3]}, ${p[4]}) devant l'interrupteur ${sw.id}`);
  }
});
