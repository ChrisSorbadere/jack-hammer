// T47 — décor cassable partout : quels objets, quelle cible
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { propBreak, propTarget, PROP_CHIPS } from '../js/breakables.js';
import { hitscan } from '../js/combat.js';
import { parseLevel } from '../js/level.js';

test('écrans, plantes, chaises, cartons, fruits, livres, lampes ; pas les meubles lourds', () => {
  const k = p => propBreak('assets/furniture/' + p)?.kind ?? null;
  assert.equal(k('computerScreen.json'), 'screen'); assert.equal(k('laptop.json'), 'screen'); assert.equal(k('televisionModern.json'), 'screen');
  assert.equal(k('pottedPlant.json'), 'plant'); assert.equal(k('plantSmall1.json'), 'plant');
  assert.equal(k('chair.json'), 'chair'); assert.equal(k('chairDesk.json'), 'chair'); assert.equal(k('stoolBar.json'), 'chair');
  assert.equal(k('cardboardBoxClosed.json'), 'box'); assert.equal(k('books.json'), 'books'); assert.equal(k('lampRoundFloor.json'), 'lamp');
  assert.equal(propBreak('assets/market/display-fruit.json').kind, 'fruit');
  for (const p of ['desk.json', 'loungeChair.json', 'kitchenFridge.json', 'bookcaseOpen.json', 'table.json', 'toilet.json']) assert.equal(k(p), null, p);
  for (const [, s] of Object.entries(PROP_CHIPS)) assert.ok(s.length >= 2);
});

test('la cible entoure l\'objet : un tir de face ou en biais la touche avant la boîte de collision', () => {
  const lvl = parseLevel({ cell: 2, rows: ['######', '#....#', '#....#', '######'] });
  const box = { minX: 4.6, maxX: 5.4, minZ: 2.8, maxZ: 3.2, minY: 0, maxY: 0.9, blocksRay: true };
  lvl.boxes.push(box);
  const t = propTarget({ kind: 'chair', health: 20 }, box, 3);
  assert.equal(t.idx, 3); assert.equal(t.prop, 'chair'); assert.equal(t.kind, 'prop');
  for (const [o, d] of [[{ x: 2.5, y: 0.5, z: 3 }, { x: 1, y: 0, z: 0 }], [{ x: 2.6, y: 0.5, z: 2.2 }, { x: 0.949, y: 0, z: 0.316 }]]) {
    const h = hitscan(lvl, [t], o, d, 20);
    assert.equal(h?.enemy, t);
  }
  assert.equal(t.hit(10), null); assert.equal(t.hit(10), 'break');
});
