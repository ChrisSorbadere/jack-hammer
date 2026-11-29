// Convertit des .glb en glTF JSON (.json, tampon intégré en base64).
// Usage : node tools/glb2json.mjs fichier.glb [...]  → écrit fichier.json à côté et supprime le .glb
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
for (const f of process.argv.slice(2)) {
  const b = readFileSync(f);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('pas un GLB : ' + f);
  let off = 12, json = null, bin = null;
  while (off < b.length) {
    const len = b.readUInt32LE(off), type = b.readUInt32LE(off + 4);
    const data = b.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8').trim());
    else if (type === 0x004e4942) bin = data;
    off += 8 + len;
  }
  if (bin && json.buffers?.length) json.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64');
  writeFileSync(f.replace(/\.glb$/, '.json'), JSON.stringify(json));
  unlinkSync(f);
}
