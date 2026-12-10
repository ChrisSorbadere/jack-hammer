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

// Grenade à main (T31) : lancée par Jack, et par paire en objet à ramasser
export function buildGrenade(s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.075 * s, 12, 10), new THREE.MeshLambertMaterial({ color: 0x4b5a30 }));
  body.scale.y = 1.25; g.add(body);
  const metal = new THREE.MeshLambertMaterial({ color: 0x9a9a90 });
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.028 * s, 0.032 * s, 0.05 * s, 10), metal); fuse.position.y = 0.11 * s; g.add(fuse);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.02 * s, 0.12 * s, 0.012 * s), metal); lever.position.set(0, 0.06 * s, 0.07 * s); lever.rotation.x = 0.25; g.add(lever);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022 * s, 0.004 * s, 6, 14), metal); ring.position.set(0.035 * s, 0.13 * s, 0); g.add(ring);
  return g;
}

const MODELS = {
  shells: ['assets/props/ammo_small.json', 0.3, { tint: 0xffb090 }],
  bullets: ['assets/props/ammo.json', 0.38, {}],
  rockets: ['assets/props/grenade.json', 0.36, { tint: 0xb0ffb0 }],
  health: ['assets/props/healthpack_tube.json', 0.42, {}],
  medkit: ['assets/props/healthpack.json', 0.55, {}],
  machinegun: ['assets/guns/rifle.json', 0.28, {}],
  rocket: ['assets/guns/rpg.json', 0.22, { rotY: -Math.PI / 2 }],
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
  } else if (type === 'grenades') {
    for (const x of [-0.08, 0.08]) { const m = buildGrenade(1.3); m.position.set(x, 0.12, 0); m.rotation.y = x * 8; g.add(m); }
  } else if (type === 'jetpack') {
    const metal = new THREE.MeshLambertMaterial({ color: 0xb8bcc6 }), red = new THREE.MeshLambertMaterial({ color: 0xc83a2a, emissive: 0x300800 });
    for (const x of [-0.13, 0.13]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 12), red); tank.position.set(x, 0.4, 0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), red); cap.position.set(x, 0.65, 0);
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.12, 10), metal); noz.position.set(x, 0.1, 0);
      g.add(tank, cap, noz);
    }
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.06), metal); plate.position.set(0, 0.42, -0.13);
    g.add(plate);
  } else if (type === 'fuel') {
    const can = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.16), new THREE.MeshLambertMaterial({ color: 0xd8a020, emissive: 0x302000 }));
    can.position.y = 0.22;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 8), new THREE.MeshLambertMaterial({ color: 0x333333 }));
    spout.position.set(0.09, 0.47, 0); spout.rotation.z = -0.5;
    g.add(can, spout);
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
