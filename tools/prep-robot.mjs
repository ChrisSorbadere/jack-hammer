// Prépare un robot animé (.glb Quaternius) pour le jeu : glTF JSON (.json, tampon intégré),
// animations renommées (« CharacterArmature|Run » → « Run », « Dead » → « Death ») et triées (seules celles listées),
// lumières retirées, texture ramenée à 1024 px au plus, données inutiles supprimées.
// Outils (hors du dépôt) : npm i --no-save @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions
//   puis lancer ce script depuis le dossier où ils sont installés (Pillow pour la texture : python3 -c "import PIL").
// Usage : node prep-robot.mjs entree.glb sortie.json Idle,Walk,Run,Shoot,Death
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup } from '@gltf-transform/functions';
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const [src, out, keepList] = process.argv.slice(2);
const keep = new Set(keepList.split(','));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const root = doc.getRoot();

for (const a of root.listAnimations()) {
  let n = a.getName().replace(/^.*\|/, '');
  if (n === 'Dead') n = 'Death';
  if (n === 'HitRecieve_1') n = 'HitReact';
  if (!keep.has(n)) { a.dispose(); continue; }
  a.setName(n);
}
for (const ext of root.listExtensionsUsed()) if (/lights_punctual|materials_unlit/.test(ext.extensionName)) ext.dispose();
for (const t of root.listTextures()) {
  const dir = mkdtempSync(join(tmpdir(), 'rob-'));
  const f = join(dir, 'tex'), g = join(dir, 'out');
  writeFileSync(f, t.getImage());
  // sans transparence : JPEG (bien plus léger) ; sinon PNG
  const kind = execFileSync('python3', ['-I', '-c', `from PIL import Image
im = Image.open(${JSON.stringify(f)}); im.thumbnail((1024, 1024))
alpha = im.mode in ('RGBA', 'LA') and im.getchannel('A').getextrema()[0] < 255
(im if alpha else im.convert('RGB')).save(${JSON.stringify(g)}, 'PNG' if alpha else 'JPEG', quality=88)
print('png' if alpha else 'jpeg')`]).toString().trim();
  t.setImage(readFileSync(g)).setMimeType('image/' + kind);
}
await doc.transform(dedup(), prune());
const { json, resources } = await io.writeJSON(doc, { format: 'gltf' });
if (json.buffers.length !== 1) throw new Error('un seul tampon attendu');
json.buffers[0].uri = 'data:application/octet-stream;base64,' + Buffer.from(resources[json.buffers[0].uri]).toString('base64');
for (const img of json.images ?? []) {
  if (img.uri && resources[img.uri]) img.uri = `data:${img.mimeType ?? 'image/png'};base64,` + Buffer.from(resources[img.uri]).toString('base64');
}
writeFileSync(out, JSON.stringify(json));
console.log(out, (JSON.stringify(json).length / 1024 | 0) + ' Ko', json.animations.map(a => a.name).join(' '));
