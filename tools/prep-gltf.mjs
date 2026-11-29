// Prépare un .gltf (+ .bin) pour le jeu : tampon intégré, seules les textures couleur
// et émissive gardées (rendu Lambert). Écrit <sortie>.json.
// Usage : node tools/prep-gltf.mjs entree.gltf sortie.json baseColor.png [emissive.png]
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
const [src, out, baseColor, emissive] = process.argv.slice(2);
const g = JSON.parse(readFileSync(src, 'utf8'));
for (const b of g.buffers) if (b.uri && !b.uri.startsWith('data:'))
  b.uri = 'data:application/octet-stream;base64,' + readFileSync(join(dirname(src), b.uri)).toString('base64');
g.images = [{ uri: baseColor, mimeType: 'image/png' }];
if (emissive) g.images.push({ uri: emissive, mimeType: 'image/png' });
g.textures = g.images.map((_, k) => ({ sampler: 0, source: k }));
for (const m of g.materials) {
  m.pbrMetallicRoughness = { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 1 };
  delete m.normalTexture; delete m.occlusionTexture;
  if (emissive) { m.emissiveTexture = { index: 1 }; m.emissiveFactor = [1, 1, 1]; }
}
writeFileSync(out, JSON.stringify(g));
