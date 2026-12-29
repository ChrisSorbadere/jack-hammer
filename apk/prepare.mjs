// Prépare le jeu pour l'APK (apk/www) ou pour une mise à jour légère (apk/paquet).
//   node apk/prepare.mjs             → apk/www (tout le jeu)
//   node apk/prepare.mjs --paquet    → apk/paquet : code + fichiers d'assets/ nouveaux ou modifiés depuis l'APK de référence
//   node apk/prepare.mjs --base      → apk/www et apk/base-assets.json (empreintes de l'APK de référence :
//                                      seulement quand « natif » augmente dans version.json, sinon des images manqueraient)
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const ICI = dirname(fileURLToPath(import.meta.url)), RACINE = dirname(ICI), option = process.argv[2];
const base = option === '--paquet' ? JSON.parse(readFileSync(join(ICI, 'base-assets.json'), 'utf8')) : null, SORTIE = join(ICI, base ? 'paquet' : 'www');
const fichiers = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? fichiers(join(d, e.name)) : [join(d, e.name)]);
rmSync(SORTIE, { recursive: true, force: true }); mkdirSync(SORTIE, { recursive: true });
for (const f of ['style.css', 'manifest.json', 'favicon.ico', 'version.json', 'js', 'lib', 'icons']) cpSync(join(RACINE, f), join(SORTIE, f), { recursive: true, filter: x => !/icons[\\/](.*-512|maskable.*|apple.*)\.png$/.test(x) });   // grandes icônes : pour le site seulement
const html = readFileSync(join(RACINE, 'index.html'), 'utf8'), tete = '<script src="./capacitor.js"></script>\n';
if (!html.includes('<script type="importmap">')) throw new Error('index.html : importmap introuvable');
writeFileSync(join(SORTIE, 'index.html'), html.replace('<script type="importmap">', tete + '<script type="importmap">'));
cpSync(join(ICI, 'node_modules/@capacitor/core/dist/capacitor.js'), join(SORTIE, 'capacitor.js'));
const empreintes = {}; let n = 0, octets = 0;
for (const f of fichiers(join(RACINE, 'assets'))) {
  const r = relative(RACINE, f).replaceAll('\\', '/'), b = readFileSync(f), h = createHash('sha256').update(b).digest('hex');
  empreintes[r] = h;
  if (base && base[r] === h) continue;
  mkdirSync(dirname(join(SORTIE, r)), { recursive: true }); writeFileSync(join(SORTIE, r), b); n++; octets += b.length;
}
if (option === '--base') writeFileSync(join(ICI, 'base-assets.json'), JSON.stringify(empreintes, null, 0).replaceAll(',', ',\n') + '\n');
console.log(`${relative(RACINE, SORTIE)} : ${n} fichiers d'assets (${(octets / 1e6).toFixed(1)} Mo)`);
