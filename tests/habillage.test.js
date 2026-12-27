import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelById, CAMPAIGN } from '../js/levels/index.js';
import { LAMPES } from '../js/habillage.js';

test('T78 : plus de décor d\'immeuble terrien à bord du vaisseau', () => {
  const d = levelById('vaisseau');
  assert.ok(d.habille);
  assert.ok(!d.decals.some(x => /^(aff_|graf_)/.test(x.tex)), 'affiches de la ville et graffitis');
  assert.ok(!d.props.some(p => /ceilingFan/.test(p[1])));
  for (const s of Object.values(d.legend)) for (const k of ['innerWall', 'floorTex']) assert.ok(!/plaster|wooden|herringbone|laminate|checkered|carpet/.test(s[k] ?? ''), s[k]);
});
test('T78 : une forme de lampe différente par niveau de la campagne', () => {
  const f = CAMPAIGN.map(id => levelById(id).lamp ?? 'dalle');
  assert.equal(new Set(f).size, f.length); for (const x of f) assert.ok(LAMPES[x], x);
});
