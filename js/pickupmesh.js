import * as THREE from 'three';
import { loadModel } from './assets.js';

// Apparence des objets à ramasser : modèles Kenney quand il y en a, sinon formes simples.
function crossTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#d42020'; g.fillRect(24, 10, 16, 44); g.fillRect(10, 24, 44, 16);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let crossTex = null;

const MODELS = {
  shells: ['assets/blaster/clip-small.json', 0.32, { tint: 0xff6040 }],
  bullets: ['assets/blaster/clip-large.json', 0.42, { tint: 0xffd060 }],
  rockets: ['assets/blaster/grenade-b.json', 0.38, { tint: 0x80ff90 }],
  machinegun: ['assets/blaster/blaster-p.json', 0.35, {}],
  rocket: ['assets/blaster/blaster-l.json', 0.42, {}],
};

export async function pickupMesh(type) {
  const g = new THREE.Group();
  if (MODELS[type]) {
    const [path, h, opt] = MODELS[type];
    const m = await loadModel(path, h, opt);
    m.rotation.z = type === 'machinegun' || type === 'rocket' ? 0 : 0;
    g.add(m);
  } else if (type === 'health' || type === 'medkit') {
    crossTex ??= crossTexture();
    const s = type === 'medkit' ? 0.55 : 0.34;
    const mat = new THREE.MeshLambertMaterial({ map: crossTex, emissive: 0x401010 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.6, s * 0.8), mat);
    box.position.y = s * 0.3;
    g.add(box);
  } else if (type === 'armor') {
    const mat = new THREE.MeshLambertMaterial({ color: 0x2c5ba8, emissive: 0x0a1a40 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.18), mat); body.position.y = 0.3;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.2), mat);
    const strap2 = strap.clone();
    strap.position.set(-0.17, 0.62, 0); strap2.position.set(0.17, 0.62, 0);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.03), new THREE.MeshLambertMaterial({ color: 0x9fd0ff, emissive: 0x3070c0 }));
    plate.position.set(0, 0.32, 0.1);
    g.add(body, strap, strap2, plate);
  }
  return g;
}
