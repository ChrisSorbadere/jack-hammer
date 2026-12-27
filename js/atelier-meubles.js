// T80 — Atelier des meubles construits par code : matières partagées, assemblage (une fusion par matière), barres et coussins.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../lib/addons/geometries/RoundedBoxGeometry.js';

export const V = (...a) => new THREE.Vector3(...a);
// grain de cuir ou de tissu : petits plis clairs et sombres
function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#d8d8d8'; q.fillRect(0, 0, 128, 128);
  let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { q.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.05 + r() * 0.12})`; q.beginPath(); q.arc(r() * 128, r() * 128, 1.5 + r() * 3, r() * 6, r() * 6 + 2); q.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(5, 5); return t;
}
let mats = null;
export function matieres(base = 'assets/textures/') {
  if (mats) return mats;
  const tex = (f, t) => { const x = new THREE.TextureLoader().load(base + f); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; x.repeat.set(1 / t, 1 / t); return x; };
  // reflet d'intérieur dessiné : plafond clair, murs, sol sombre, deux fenêtres (petite image, pas de reflet calculé)
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 128);
  d.addColorStop(0, '#d9dde0'); d.addColorStop(0.4, '#8d9296'); d.addColorStop(0.52, '#4d4f52'); d.addColorStop(1, '#1d1c1c');
  g.fillStyle = d; g.fillRect(0, 0, 256, 128); g.filter = 'blur(5px)'; g.fillStyle = '#fff';
  for (const x of [22, 96, 150, 214]) g.fillRect(x, 30, 16, 34);
  const env = new THREE.CanvasTexture(c); env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace;
  // inox brossé : fines rayures horizontales
  const b = document.createElement('canvas'); b.width = b.height = 256; const k = b.getContext('2d');
  k.fillStyle = '#c3c6c8'; k.fillRect(0, 0, 256, 256);
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { k.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,46,52'},${0.03 + r() * 0.06})`; k.fillRect(r() * 256 - 60, r() * 256, 60 + r() * 200, 1); }
  const inox = new THREE.CanvasTexture(b); inox.wrapS = inox.wrapT = THREE.RepeatWrapping; inox.colorSpace = THREE.SRGBColorSpace; inox.repeat.set(2, 2); inox.anisotropy = 4;
  const gr = document.createElement('canvas'); gr.width = gr.height = 256; const q = gr.getContext('2d');
  q.fillStyle = '#34332f'; q.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { q.fillStyle = ['#57544c', '#1c1c1b', '#7d7565', '#45443f', '#a39a86'][Math.min(4, r() * r() * 7 | 0)]; const t = 0.6 + r() * 2; q.fillRect(r() * 256, r() * 256, t, t); }
  const granit = new THREE.CanvasTexture(gr); granit.wrapS = granit.wrapT = THREE.RepeatWrapping; granit.colorSpace = THREE.SRGBColorSpace; granit.repeat.set(1.776, 1.776); granit.anisotropy = 4;
  const L = o => new THREE.MeshLambertMaterial({ shadowSide: THREE.DoubleSide, ...o });
  return mats = {
    inox: L({ map: inox, color: 0xb4b8bc, envMap: env, combine: THREE.MixOperation, reflectivity: 0.3 }),
    chrome: L({ color: 0xc9cdd0, envMap: env, combine: THREE.MixOperation, reflectivity: 0.6 }),
    laiton: L({ color: 0xc08a35, envMap: env, combine: THREE.MultiplyOperation, reflectivity: 0.45, emissive: 0x2a1a04 }),
    divers: L({ vertexColors: true }),                                              // plastique, aliments : une couleur par pièce, un seul dessin
    lueur: L({ vertexColors: true, emissive: 0x59636a }),                           // intérieur éclairé du frigo
    verre: L({ color: 0xbfe0e6, transparent: true, opacity: 0.28, depthWrite: false, envMap: env, combine: THREE.MixOperation, reflectivity: 0.3 }),
    chene: L({ map: tex('wood_oak.jpg', 0.9), color: 0xc2b3a1 }),
    cheneClair: L({ map: tex('wood_oak.jpg', 0.9), color: 0xe4d5c2 }),
    noir: L({ map: tex('wood_dark.jpg', 0.9), color: 0x8a7a70 }),
    // une seule matière pour plusieurs teintes (couleur par pièce) : moins de dessins
    bois: L({ vertexColors: true, map: tex('wood_oak.jpg', 0.9) }), chromes: L({ vertexColors: true, envMap: env, combine: THREE.MixOperation, reflectivity: 0.5 }), garni: L({ vertexColors: true, map: grain() }),
    tole: L({ color: 0xaeb9c4, envMap: env, combine: THREE.MixOperation, reflectivity: 0.12 }), sombre: L({ color: 0x2a3038 }),
    granit: L({ map: granit, envMap: env, combine: THREE.AddOperation, reflectivity: 0.16 }),
  };
}

// Établi : on empile des géométries par matière, puis une seule fusion par matière.
export class Etabli {
  constructor() { this.lots = new Map(); }
  add(m, g, x = 0, y = 0, z = 0, coul = 0xffffff, rot = null) {
    if (m.m) { coul = m.c; m = m.m; }                               // teinte(matière, couleur)
    g = g.index ? g.toNonIndexed() : g;
    if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
    g.translate(x, y, z); g.clearGroups();
    const n = g.attributes.position.count, p = g.attributes.position, q = g.attributes.normal, uv = new Float32Array(n * 2), c = new Float32Array(n * 3), k = new THREE.Color(coul);
    for (let i = 0; i < n; i++) {      // texture plaquée selon la face, fil du bois vertical sur les montants
      const ax = Math.abs(q.getX(i)), ay = Math.abs(q.getY(i)), az = Math.abs(q.getZ(i));
      const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : az >= ax ? [p.getX(i), p.getY(i)] : [p.getZ(i), p.getY(i)];
      uv[i * 2] = u; uv[i * 2 + 1] = v; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (!this.lots.has(m)) this.lots.set(m, []);
    this.lots.get(m).push(g); return this;
  }
  boite(m, l, h, p, x, y, z, coul, r = 0, seg = 1) { return this.add(m, r ? new RoundedBoxGeometry(l, h, p, seg, r) : new THREE.BoxGeometry(l, h, p), x, y, z, coul); }
  tube(m, r, h, x, y, z, coul, rot, seg = 10, r2 = r) { return this.add(m, new THREE.CylinderGeometry(r2, r, h, seg), x, y, z, coul, rot); }
  tour(m, prof, x, y, z, coul, seg = 8) { return this.add(m, new THREE.LatheGeometry(prof.map(a => new THREE.Vector2(...a)), seg), x, y, z, coul); }
  groupe(nom) {
    const g = new THREE.Group(); g.name = nom;
    for (const [m, l] of this.lots) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = o.receiveShadow = m !== mats.verre; g.add(o); }
    return g;
  }
}
// barre droite entre deux points, section carrée adoucie ou ronde
export function barre(e, m, a, b, w, d = w, coul, rond = 0, bout = 1, ouvert = false) {
  const u = b.clone().sub(a), h = u.length(), g = rond ? new THREE.CylinderGeometry(w / 2 * bout, w / 2, h, rond, 1, ouvert) : new THREE.CylinderGeometry(w * 0.7071 * bout, w * 0.7071, h, 4, 1, ouvert).rotateY(Math.PI / 4).scale(1, 1, d / w);
  let n = g; if (!rond) { n = g.toNonIndexed(); n.computeVertexNormals(); }
  n.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), u.normalize())); return e.add(m, n, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, coul);
}
// coussin : boîte arrondie bombée
export function coussin(e, m, coul, l, h, p, x, y, z, rot, bombe = 0.012, r = 0.018) {
  const o = new Etabli(); o.boite(m, l, h, p, 0, 0, 0, undefined, r, 3); const g = o.lots.get(m)[0], q = g.attributes.position;
  for (let i = 0; i < q.count; i++) if (q.getY(i) > 0) q.setY(i, q.getY(i) + bombe * Math.cos(q.getX(i) / l * 3) * Math.cos(q.getZ(i) / p * 3));
  return e.add(m, g, x, y, z, coul, rot);
}


export function montrerInterieur(obj, oui) { obj.traverse(o => { if (o.userData.interieur) o.visible = oui; }); }
