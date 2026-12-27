// T79 — chaque niveau a ses affiches et ses graffitis : pas de reprise à l'intérieur d'un niveau, ni entre le métro et le spatioport
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LEVELS } from '../js/levels/index.js';

const niveau = id => Object.values(LEVELS).find(l => l.id === id);
const compte = id => { const m = new Map(); for (const d of niveau(id).decals) m.set(d.tex, (m.get(d.tex) ?? 0) + 1); return m; };
// largeur / hauteur d'un fichier WebP (VP8, VP8L ou VP8X)
function rapport(nom) {
  const b = readFileSync(new URL('../assets/decor/' + nom, import.meta.url)), t = b.toString('latin1', 12, 16);
  if (t === 'VP8X') return (b.readUIntLE(24, 3) + 1) / (b.readUIntLE(27, 3) + 1);
  if (t === 'VP8L') { const v = b.readUInt32LE(21); return ((v & 0x3fff) + 1) / (((v >> 14) & 0x3fff) + 1); }
  return (b.readUInt16LE(26) & 0x3fff) / (b.readUInt16LE(28) & 0x3fff);
}

test('T79 — une affiche ou un graffiti ne revient jamais deux fois dans un niveau, une consigne trois fois au plus', () => {
  for (const id of ['metro', 'spatioport']) for (const [t, n] of compte(id)) {
    if (/^(aff|mt|sp|graf)_/.test(t)) assert.equal(n, 1, `${id} : ${t}`);
    if (/^(pos|si)_/.test(t)) assert.ok(n <= 3, `${id} : ${t} × ${n}`);
  }
});
test('T79 — le métro et le spatioport ne partagent aucune affiche ni aucun graffiti', () => {
  const a = compte('metro'), commun = [...compte('spatioport').keys()].filter(t => /^(aff|mt|sp|graf)_/.test(t) && a.has(t));
  assert.deepEqual(commun, []);
});
test('T79 — les nouvelles images existent et ne sont pas déformées', () => {
  for (const id of ['metro', 'spatioport']) for (const d of niveau(id).decals) if (/^(aff|mt|sp|si|graf)_/.test(d.tex)) {
    assert.ok(existsSync(new URL('../assets/decor/' + d.tex, import.meta.url)), d.tex);
    assert.ok(Math.abs(d.w / d.h / rapport(d.tex) - 1) < 0.03, `${id} : ${d.tex}`);
  }
});
