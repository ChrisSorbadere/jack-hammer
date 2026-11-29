import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const cache = new Map();

// Charge un modèle GLB (mis en cache) et renvoie une copie mise à l'échelle :
// hauteur = height mètres, posée au sol (y = 0), centrée en x/z.
export async function loadModel(path, height) {
  if (!cache.has(path)) cache.set(path, loader.loadAsync(path).then(g => g.scene));
  const src = await cache.get(path);
  const obj = src.clone(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const s = height / (size.y || 1);
  obj.scale.setScalar(s);
  const wrap = new THREE.Group();
  obj.position.set(-(box.min.x + size.x / 2) * s, -box.min.y * s, -(box.min.z + size.z / 2) * s);
  wrap.add(obj);
  obj.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    // Lambert : nettement moins coûteux que le rendu PBR, rendu quasi identique pour ce style
    const m = o.material;
    o.material = new THREE.MeshLambertMaterial({ map: m.map, color: m.color, vertexColors: m.vertexColors,
      transparent: m.transparent, opacity: m.opacity, side: m.side });
  });
  return wrap;
}
