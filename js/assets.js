import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from '../lib/addons/utils/SkeletonUtils.js';
import { furnitureMaterial, boxUV, DETAIL_MEAN, textureMode, carPart } from './textures.js';

// T28 : matières réalistes des meubles (seulement en mode « textures réalistes »)
const REAL = textureMode() === 'real';
const texLoader = new THREE.TextureLoader();
const details = new Map();
function detailTex(url) {
  if (!details.has(url)) {
    const t = texLoader.load(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    details.set(url, t);
  }
  return details.get(url);
}
const v3 = new THREE.Vector3();

// Reflets des voitures : panorama de ciel du soir dessiné (pas de calcul de reflet en temps réel)
let skyEnv = null;
function sky() {
  if (skyEnv) return skyEnv;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#0a1230'); gr.addColorStop(0.42, '#3a3366'); gr.addColorStop(0.5, '#a06a6a'); gr.addColorStop(0.52, '#2a2228'); gr.addColorStop(1, '#0e0d10');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 14; k++) {                       // lampadaires et fenêtres éclairées au loin : des reflets qui brillent
    const x = (k * 97) % 512, y = 108 + (k * 13) % 18, r = 3 + (k % 3) * 2;
    const rg = g.createRadialGradient(x, y, 0, x, y, r * 3); rg.addColorStop(0, '#ffe2b0'); rg.addColorStop(1, 'rgba(255,200,140,0)');
    g.fillStyle = rg; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  }
  skyEnv = new THREE.CanvasTexture(cv);
  skyEnv.mapping = THREE.EquirectangularReflectionMapping; skyEnv.colorSpace = THREE.SRGBColorSpace;
  return skyEnv;
}
const CAR_ORDER = ['paint', 'glass', 'rubber', 'metal'];
// Regroupe les triangles d'une voiture par sorte de surface (une fois par géométrie, partagée entre les copies)
function splitCar(g) {
  if (g.userData.carParts) return;
  const uv = g.attributes.uv, idx = g.index ? Array.from(g.index.array) : [...Array(g.attributes.position.count).keys()];
  const buckets = CAR_ORDER.map(() => []);
  for (let t = 0; t < idx.length; t += 3) {
    let u = 0, v = 0;
    for (let k = 0; k < 3; k++) { u += uv.getX(idx[t + k]); v += uv.getY(idx[t + k]); }
    buckets[CAR_ORDER.indexOf(carPart(u / 3, v / 3))].push(idx[t], idx[t + 1], idx[t + 2]);
  }
  g.setIndex(buckets.flat());
  g.clearGroups();
  let start = 0;
  buckets.forEach((b, k) => { if (b.length) g.addGroup(start, b.length, k); start += b.length; });
  g.userData.carParts = true;
}
function carMaterials(m) {
  const env = sky();
  return [
    new THREE.MeshLambertMaterial({ map: m.map, color: 0xf4f4f4, envMap: env, combine: THREE.AddOperation, reflectivity: 0.35 }),  // carrosserie vernie : reflets ajoutés
    new THREE.MeshLambertMaterial({ color: 0x141a22, envMap: env, combine: THREE.MixOperation, reflectivity: 0.6 }),                // vitres
    new THREE.MeshLambertMaterial({ color: 0x1d1d20 }),                                                                              // caoutchouc
    new THREE.MeshLambertMaterial({ map: m.map, color: 0xffffff, envMap: env, combine: THREE.AddOperation, reflectivity: 0.55 }),  // chromes
  ];
}

const loader = new GLTFLoader();
const cache = new Map();

// T74 : les modèles d'un même kit partagent un fichier d'image, mais le chargeur en refait une texture par modèle (jusqu'à cinq
// fois 1024 × 1024 sur la carte) : une seule est gardée par fichier.
const shared = new Map();
function shareTextures(gltf) {
  const { json, associations, options } = gltf.parser, mats = new Set();
  gltf.scene.traverse(o => { for (const m of [].concat(o.material ?? [])) mats.add(m); });
  for (const m of mats) for (const k of ['map', 'emissiveMap', 'normalMap']) {
    const t = m[k], ti = t && associations.get(t)?.textures, uri = ti != null && json.images?.[json.textures[ti].source]?.uri;
    if (!uri || uri.startsWith('data:')) continue;          // image embarquée : propre à ce modèle
    const key = [new URL((options.path ?? '') + uri, location.href).href, t.colorSpace, t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.flipY, t.channel, t.offset.x, t.offset.y, t.repeat.x, t.repeat.y, t.rotation].join('|');
    if (!shared.has(key)) shared.set(key, t);
    m[k] = shared.get(key);
  }
  return gltf;
}

// Charge un modèle glTF (mis en cache) et renvoie une copie mise à l'échelle :
// hauteur = height mètres, posée au sol (y = 0), centrée en x/z.
// options : tint (couleur multipliée), glow (couleur de l'émissif).
// Les animations éventuelles sont dans group.userData.clips.
export async function loadModel(path, height, options = {}) {
  if (!cache.has(path)) cache.set(path, loader.loadAsync(path).then(shareTextures));
  const gltf = await cache.get(path);
  const obj = cloneSkinned(gltf.scene);
  if (options.rotY) obj.rotation.y = options.rotY;   // orientation (canon vers -Z)
  // T56 : boîte d'un modèle animé = maillage déformé par ses os ; il faut les matrices à jour, sinon une armature
  // mise à l'échelle (robots Quaternius « cyber », os ×100) donne une boîte 100 fois trop grande et un robot minuscule
  obj.updateMatrixWorld(true);
  obj.traverse(o => { if (o.isSkinnedMesh) o.computeBoundingBox(); });
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const s = height / (size.y || 1);
  obj.scale.setScalar(s);
  const wrap = new THREE.Group();
  obj.position.set(-(box.min.x + size.x / 2) * s, -box.min.y * s, -(box.min.z + size.z / 2) * s);
  wrap.add(obj);
  obj.updateMatrixWorld(true);
  obj.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    o.frustumCulled = !o.isSkinnedMesh;   // les maillages animés peuvent sortir de leur boîte d'origine
    // Lambert : nettement moins coûteux que le rendu PBR, rendu quasi identique pour ce style
    const m = o.material;
    const color = m.color.clone();
    if (options.tint) color.multiply(new THREE.Color(options.tint));
    o.material = new THREE.MeshLambertMaterial({ map: m.map, normalMap: m.normalMap, color, vertexColors: m.vertexColors,
      emissiveMap: m.emissiveMap, emissive: m.emissiveMap ? new THREE.Color(options.glow ?? 0xffffff) : m.emissive,
      transparent: m.transparent, opacity: m.opacity, side: m.side });
    if (REAL && m.map && /\/cars\//.test(path) && o.geometry.attributes.uv) { splitCar(o.geometry); o.material = carMaterials(m); return; }
    const fm = REAL && !m.map && !options.flat && furnitureMaterial(m.name);
    if (fm && o.geometry.attributes.normal) {
      const g = o.geometry;
      if (!g.userData.boxUV) {        // géométrie partagée entre les copies : coordonnées calculées une fois
        g.setAttribute('uv', new THREE.Float32BufferAttribute(boxUV(g.attributes.position.array, g.attributes.normal.array, o.getWorldScale(v3).x, fm.tile), 2));
        g.userData.boxUV = true;
      }
      o.material.map = detailTex(fm.url);
      o.material.color = fm.keepColor ? color.multiplyScalar(1 / DETAIL_MEAN) : fm.color ? new THREE.Color(fm.color).multiplyScalar(1 / DETAIL_MEAN) : new THREE.Color(0xf2f2f2);
    }
  });
  wrap.userData.clips = gltf.animations;
  return wrap;
}
