import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from '../lib/addons/utils/SkeletonUtils.js';
import { furnitureMaterial, boxUV, DETAIL_MEAN, textureMode } from './textures.js';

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

const loader = new GLTFLoader();
const cache = new Map();

// Charge un modèle glTF (mis en cache) et renvoie une copie mise à l'échelle :
// hauteur = height mètres, posée au sol (y = 0), centrée en x/z.
// options : tint (couleur multipliée), glow (couleur de l'émissif).
// Les animations éventuelles sont dans group.userData.clips.
export async function loadModel(path, height, options = {}) {
  if (!cache.has(path)) cache.set(path, loader.loadAsync(path));
  const gltf = await cache.get(path);
  const obj = cloneSkinned(gltf.scene);
  if (options.rotY) obj.rotation.y = options.rotY;   // orientation (canon vers -Z)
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
