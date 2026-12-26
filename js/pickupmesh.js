import * as THREE from 'three';
import { loadModel } from './assets.js';
import { creerMarteau } from './marteau.js';
import { creerArme, creerMunition } from './armes.js';

let reflets = null;
export function setReflets(t) { reflets = t; }        // T65 : reflets des métaux du marteau-piqueur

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
};

// T34 : charge télécommandée (pain d'explosif, fils, voyant), détonateur, mine laser
const M = c => new THREE.MeshLambertMaterial({ color: c });
function part(g, geo, mat, x, y, z, rx = 0, ry = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); g.add(m); return m; }
export function buildCharge(s = 1) {
  const g = new THREE.Group();
  part(g, new THREE.BoxGeometry(0.2 * s, 0.07 * s, 0.13 * s), M(0xc8b896), 0, 0.035 * s, 0);               // pain d'explosif
  part(g, new THREE.BoxGeometry(0.205 * s, 0.075 * s, 0.025 * s), M(0x2a2a2a), 0, 0.035 * s, 0.02 * s);   // bande adhésive
  part(g, new THREE.BoxGeometry(0.07 * s, 0.03 * s, 0.05 * s), M(0x30343a), -0.04 * s, 0.085 * s, -0.02 * s);   // boîtier
  const led = part(g, new THREE.SphereGeometry(0.012 * s, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a }), -0.02 * s, 0.105 * s, -0.02 * s);
  led.name = 'led';
  for (const [c, x] of [[0xd02020, 0.01], [0x2050d0, 0.03]]) part(g, new THREE.CylinderGeometry(0.005 * s, 0.005 * s, 0.09 * s, 5), M(c), x * s, 0.08 * s, -0.02 * s, 0, 0).rotation.z = Math.PI / 2.4;
  return g;
}
export function buildDetonator() {
  const g = new THREE.Group();
  part(g, new THREE.BoxGeometry(0.06, 0.11, 0.035), M(0x2e3236), 0, 0, 0);
  part(g, new THREE.CylinderGeometry(0.018, 0.018, 0.015, 12), new THREE.MeshLambertMaterial({ color: 0xd02018, emissive: 0x400000 }), 0, 0.06, 0);
  part(g, new THREE.CylinderGeometry(0.004, 0.004, 0.14, 6), M(0x9a9a92), 0.022, 0.12, 0.008);      // antenne
  part(g, new THREE.BoxGeometry(0.03, 0.012, 0.004), new THREE.MeshBasicMaterial({ color: 0x40ff60 }), 0, 0.02, 0.019);   // petit écran
  return g;
}
export function buildMine(s = 1) {
  const g = new THREE.Group();
  part(g, new THREE.CylinderGeometry(0.1 * s, 0.11 * s, 0.05 * s, 16), M(0x4a4f55), 0, 0, 0, Math.PI / 2);      // corps plaqué au mur (axe Z)
  part(g, new THREE.BoxGeometry(0.12 * s, 0.04 * s, 0.03 * s), M(0x2a2d31), 0, 0.075 * s, 0.01 * s);
  part(g, new THREE.CylinderGeometry(0.025 * s, 0.025 * s, 0.03 * s, 10), new THREE.MeshBasicMaterial({ color: 0xff3020 }), 0, 0, 0.035 * s, Math.PI / 2);   // lentille
  return g;
}

// Équipements du décor vivant (T32), en volumes simples : bouche d'incendie rouge, fontaine à eau
export function buildFixture(kind) {
  const g = new THREE.Group();
  const L = c => new THREE.MeshLambertMaterial({ color: c });
  if (kind === 'hydrant') {
    const red = L(0xb5251c), dark = L(0x5a1410), metal = L(0x9a9a92);
    const add = (geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m; };
    add(new THREE.CylinderGeometry(0.17, 0.19, 0.06, 14), dark, 0, 0.03, 0);                   // socle
    add(new THREE.CylinderGeometry(0.12, 0.13, 0.5, 14), red, 0, 0.31, 0);                    // fût
    add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 14), red, 0, 0.56, 0);                   // collerette
    const cap = new THREE.Group(); cap.name = 'cap';
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), red); dome.position.y = 0.58; cap.add(dome);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.06, 5), metal); nut.position.y = 0.72; cap.add(nut);
    g.add(cap);
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.045, 0.05, 0.12, 10), red, s * 0.15, 0.4, 0, 0, Math.PI / 2);   // sorties latérales
    add(new THREE.CylinderGeometry(0.065, 0.07, 0.1, 10), red, 0, 0.36, 0.15, Math.PI / 2);   // grosse sortie avant
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 5), metal, 0, 0.36, 0.21, Math.PI / 2);
  } else if (kind === 'turret') {                              // T41 : tourelle sur trépied, tête orientable (« head »)
    const steel = L(0x4a4f56), dark = L(0x23262a), olive = L(0x4b5a30);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.8, 6), steel); leg.position.set(Math.sin(a) * 0.28, 0.37, Math.cos(a) * 0.28); leg.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); g.add(leg); }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 10), dark); post.position.y = 0.8; g.add(post);
    const head = new THREE.Group(); head.name = 'head'; head.position.y = 1.0; g.add(head);
    const tilt = new THREE.Group(); head.add(tilt);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.6), olive); tilt.add(body);
    for (const x of [-0.07, 0.07]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.9, 10), dark); b.rotation.x = Math.PI / 2; b.position.set(x, 0.02, -0.7); tilt.add(b); }
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.25), olive); box.position.set(0.27, -0.02, 0); tilt.add(box);      // caisse de bandes
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 0.04), steel); shield.position.set(0, 0.08, -0.3); tilt.add(shield);  // bouclier
    for (const x of [-0.25, 0.25]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.25, 8), dark); h.rotation.x = Math.PI / 2; h.position.set(x, -0.05, 0.38); tilt.add(h); }
  } else if (kind === 'fountain') {
    const steel = L(0xb8bcc2), base = L(0x6d7178), dark = L(0x3a3d42);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    add(new THREE.BoxGeometry(0.34, 0.86, 0.3), base, 0, 0.43, -0.02);                        // colonne
    add(new THREE.BoxGeometry(0.46, 0.08, 0.42), steel, 0, 0.9, 0.02);                        // vasque
    add(new THREE.BoxGeometry(0.36, 0.02, 0.3), dark, 0, 0.94, 0.03);                         // fond de la vasque
    add(new THREE.CylinderGeometry(0.015, 0.02, 0.08, 8), steel, 0.06, 0.98, -0.02);          // bec
    add(new THREE.BoxGeometry(0.06, 0.04, 0.05), dark, 0.16, 0.72, 0.14);                     // bouton
  }
  return g;
}

// T65, T66 : armes et munitions construites par code, une fois par type puis copiées (géométries et matériaux partagés)
const ARMES_SOL = {
  drill: () => { const m = creerMarteau({ env: reflets }).racine; m.rotation.z = 0.5; m.scale.setScalar(0.85); return [m, 0.42]; },
  ...Object.fromEntries(['machinegun', 'rocket', 'shrinker', 'cryo'].map(n => [n, () => { const m = creerArme(n, { env: reflets }).racine; m.rotation.z = 0.25; return [m, 0.32]; }])),
  ...Object.fromEntries(['shrinkcells', 'cryotank'].map(n => [n, () => [creerMunition(n, { env: reflets }), 0.04]])),
};
const moules = {};
function armeSol(type) {
  if (!moules[type]) { const [m, y] = ARMES_SOL[type](); m.position.y = y; moules[type] = m; }
  return moules[type].clone();
}

export async function pickupMesh(type) {
  const g = new THREE.Group();
  if (ARMES_SOL[type]) g.add(armeSol(type));
  else if (MODELS[type]) {
    const [path, h, opt] = MODELS[type];
    const m = await loadModel(path, h, opt);
    g.add(m);
  } else if (type === 'health' || type === 'medkit') {
    crossTex ??= crossTexture();
    const s = type === 'medkit' ? 0.55 : 0.34;
    const mat = new THREE.MeshLambertMaterial({ map: crossTex, emissive: 0x401010 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.6, s * 0.8), mat);
    box.position.y = s * 0.3;
    g.add(box);
  } else if (type === 'map') {                                 // T39 : tablette avec un plan lumineux
    part(g, new THREE.BoxGeometry(0.3, 0.02, 0.22), M(0x22262c), 0, 0.12, 0, -0.5);
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 48;
    const c = cv.getContext('2d'); c.fillStyle = '#06210f'; c.fillRect(0, 0, 64, 48); c.strokeStyle = '#4dff88'; c.lineWidth = 2;
    c.strokeRect(6, 6, 52, 36); c.beginPath(); c.moveTo(26, 6); c.lineTo(26, 30); c.moveTo(26, 22); c.lineTo(58, 22); c.moveTo(40, 22); c.lineTo(40, 42); c.stroke();
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    part(g, new THREE.PlaneGeometry(0.26, 0.18), new THREE.MeshBasicMaterial({ map: tx }), 0, 0.132, 0.006, -0.5 - Math.PI / 2);
  } else if (type === 'nightvision') {                         // T37 : lunettes de vision nocturne
    const body = M(0x2a2e26), lens = new THREE.MeshLambertMaterial({ color: 0x40ff60, emissive: 0x106a20 });
    for (const x of [-0.07, 0.07]) { part(g, new THREE.CylinderGeometry(0.045, 0.05, 0.12, 12), body, x, 0.2, 0, Math.PI / 2); part(g, new THREE.CylinderGeometry(0.038, 0.038, 0.01, 12), lens, x, 0.2, 0.062, Math.PI / 2); }
    part(g, new THREE.BoxGeometry(0.16, 0.05, 0.08), body, 0, 0.24, -0.03);
    part(g, new THREE.TorusGeometry(0.13, 0.012, 6, 20, Math.PI), M(0x111111), 0, 0.22, -0.08, 0, 0).rotation.x = Math.PI / 2;
  } else if (type === 'boots') {                               // bottes étanches jaunes
    const rub = M(0xd8b020), sole = M(0x222222);
    for (const x of [-0.08, 0.08]) { part(g, new THREE.BoxGeometry(0.11, 0.28, 0.12), rub, x, 0.17, -0.03); part(g, new THREE.BoxGeometry(0.11, 0.08, 0.24), rub, x, 0.06, 0.03); part(g, new THREE.BoxGeometry(0.12, 0.025, 0.25), sole, x, 0.012, 0.03); }
  } else if (type === 'holo') {                                // projecteur de leurre
    part(g, new THREE.CylinderGeometry(0.09, 0.11, 0.08, 14), M(0x3a3f48), 0, 0.06, 0);
    part(g, new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshBasicMaterial({ color: 0x60c0ff, transparent: true, opacity: 0.8 }), 0, 0.16, 0);
  } else if (type === 'stim') {                                // seringue de stimulant
    part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.2, 10), new THREE.MeshLambertMaterial({ color: 0xff4030, emissive: 0x501008 }), 0, 0.18, 0);
    part(g, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), M(0xdddddd), 0, 0.29, 0);
    part(g, new THREE.CylinderGeometry(0.004, 0.004, 0.08, 6), M(0xcccccc), 0, 0.04, 0);
  } else if (type === 'charges') {
    for (const [x, y] of [[-0.12, 0], [0.12, 0], [0, 0.1]]) { const m = buildCharge(1.4); m.position.set(x, 0.05 + y, 0); g.add(m); }
  } else if (type === 'mines') {
    for (const x of [-0.12, 0.12]) { const m = buildMine(1.6); m.position.set(x, 0.22, 0); m.rotation.y = x * 4; g.add(m); }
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
  } else if (type === 'shard') {                               // T42 : éclat d'armure bleu, translucide
    const mat = new THREE.MeshLambertMaterial({ color: 0x8fc8ff, emissive: 0x2a5aa0, transparent: true, opacity: 0.85 });
    part(g, new THREE.OctahedronGeometry(0.12), mat, 0, 0.2, 0).scale.y = 1.5;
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
