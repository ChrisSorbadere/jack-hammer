// T80 — Meubles construits par code (essai validé par Chris le 26/12) : frigos et comptoirs, aux dimensions exactes des anciens modèles
// (collisions, disposition et sauvegardes ne bougent pas). Utilisés en qualité Moyenne et Haute ; en Basse, le jeu garde les anciens modèles.
// Une seule géométrie et un seul jeu de matières par meuble, partagés entre toutes les copies.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../lib/addons/geometries/RoundedBoxGeometry.js';

export const FRIGO = { l: 1.13, h: 2.0, p: 0.88 }, COMPTOIR = { l: 1.126, h: 1.1, p: 0.55 }, PETIT = { l: 0.644, h: 0.9, p: 0.438 }, BOUT = { l: 0.266, h: 1.1, p: 0.55 };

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
    tole: L({ color: 0xaeb9c4, envMap: env, combine: THREE.MixOperation, reflectivity: 0.12 }), sombre: L({ color: 0x2a3038 }),
    granit: L({ map: granit, envMap: env, combine: THREE.AddOperation, reflectivity: 0.16 }),
  };
}

// Établi : on empile des géométries par matière, puis une seule fusion par matière.
class Etabli {
  constructor() { this.lots = new Map(); }
  add(m, g, x = 0, y = 0, z = 0, coul = 0xffffff, rot = null) {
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
const bouteille = (e, m, x, y, z, h, r, coul, bouchon, etiquette) => {
  e.tour(m, [[0, 0], [r, 0], [r, h * 0.56], [r * 0.38, h * 0.76], [r * 0.38, h * 0.95]], x, y, z, coul);
  e.tube(m, r * 0.46, h * 0.07, x, y + h * 0.965, z, bouchon, null, 6);
  if (etiquette) e.tour(m, [[r * 1.03, h * 0.16], [r * 1.03, h * 0.42]], x, y, z, etiquette);
};

// ce qu'on ne voit que porte ouverte (montrerInterieur) : pas dessiné le reste du temps
function interieur(e, nom) { const g = e.groupe(nom); g.userData.interieur = true; g.visible = false; return g; }
export function montrerInterieur(obj, oui) { obj.traverse(o => { if (o.userData.interieur) o.visible = oui; }); }

export function frigo() {
  const M = matieres(), { l, h, p } = FRIGO, g = new THREE.Group(), pied = 0.1, ep = 0.045, porteP = 0.075;
  const zf = p / 2 - porteP - 0.078, zb = -p / 2, prof = zf - zb, zc = (zf + zb) / 2, xs = -l / 2 + 0.42 * l;   // xs : cloison congélateur / frigo
  const c = new Etabli(), B = 0xe9eef0, G = 0x2b2e31;
  // caisse creuse
  for (const s of [-1, 1]) c.boite(M.inox, ep, h - pied - 0.03, prof, s * (l - ep) / 2, pied + (h - pied - 0.03) / 2, zc);
  c.boite(M.inox, l, ep, prof, 0, h - 0.03 - ep / 2, zc).boite(M.inox, l, ep, prof, 0, pied + ep / 2, zc).boite(M.divers, l - 0.012, h - pied - 0.042, 0.03, 0, pied + (h - pied - 0.03) / 2, zb + 0.02, G);
  for (const s of [-1, 1]) c.boite(M.divers, 0.13, 0.03, 0.1, s * (l / 2 - 0.09), h - 0.015, zf - 0.03, G, 0.008);     // capots de charnière
  c.boite(M.divers, l - 0.04, pied - 0.025, prof - 0.06, 0, 0.025 + (pied - 0.025) / 2, zc, 0x17181a);
  for (let i = 0; i < 5; i++) c.boite(M.divers, l - 0.14, 0.006, 0.012, 0, 0.038 + i * 0.013, zf - 0.028, 0x4a4e52);     // grille d'aération
  for (const x of [-1, 1]) c.tube(M.divers, 0.025, 0.03, x * (l / 2 - 0.08), 0.015, zf - 0.09, 0x101112, null, 10);
  // cuves claires
  const y0 = pied + ep, y1 = h - 0.03 - ep, hi = y1 - y0, zi = zb + 0.05;
  const cuve = (a, b) => {
    const w = b - a, x = (a + b) / 2, e = 0.008, d = zf - zi;
    c.boite(M.lueur, w, hi, e, x, y0 + hi / 2, zi, B).boite(M.lueur, w, e, d, x, y0, zi + d / 2, B).boite(M.lueur, w, e, d, x, y1, zi + d / 2, B);
    for (const q of [a, b]) c.boite(M.lueur, e, hi, d, q, y0 + hi / 2, zi + d / 2, B);
  };
  const A = [-l / 2 + ep, xs - 0.02], F = [xs + 0.02, l / 2 - ep];
  cuve(...A); cuve(...F);
  c.boite(M.inox, 0.05, hi, 0.02, xs, y0 + hi / 2, zf - 0.01);
  const xa = (A[0] + A[1]) / 2, wa = A[1] - A[0] - 0.02, xb = (F[0] + F[1]) / 2, wb = F[1] - F[0] - 0.02, zt = zi + 0.27;
  const k = new Etabli();                                      // contenu : dessiné seulement quand une porte s'ouvre
  // congélateur : clayettes, tiroirs givrés, boîtes
  for (const [i, y] of [0.32, 0.64].entries()) {
    k.boite(M.lueur, wa, 0.27, 0.5, xa, y0 + 0.03 + i * 0.31 + 0.135, zt - 0.01, 0xb9cdd6, 0.015);
    k.boite(M.lueur, wa * 0.5, 0.03, 0.015, xa, y0 + 0.24 + i * 0.31, zt + 0.245, 0x7f98a5, 0.006);
  }
  for (const y of [0.68, 1.0, 1.32]) k.boite(M.lueur, wa, 0.012, 0.5, xa, y0 + y, zt, 0xc3d3da);
  [[0.09, 0xb4452f, 0.2, 0.09], [-0.1, 0x3d6d94, 0.16, 0.14]].forEach(([x, cl, w, q]) => k.boite(M.lueur, w, q, 0.26, xa + x, y0 + 0.686 + q / 2, zt + 0.06, cl));
  [[-0.06, 0xd7b44a, 0.24, 0.07], [-0.06, 0x7e3b52, 0.24, 0.07]].forEach(([x, cl, w, q], i) => k.boite(M.lueur, w, q, 0.26, xa + x, y0 + 1.006 + q / 2 + i * 0.072, zt + 0.05, cl));
  k.tube(M.lueur, 0.075, 0.13, xa, y0 + 1.39, zt + 0.08, 0xefe4cd, null, 14, 0.085).tube(M.lueur, 0.09, 0.02, xa, y0 + 1.465, zt + 0.08, 0x8b2f2a, null, 14);
  // frigo : étagères en verre, bac à légumes, nourriture
  const et = [0.36, 0.68, 1.0, 1.34];
  for (const y of et) k.boite(M.verre, wb, 0.01, 0.48, xb, y0 + y, zt).boite(M.chrome, wb, 0.018, 0.012, xb, y0 + y, zt + 0.245);
  k.boite(M.verre, wb, 0.24, 0.46, xb, y0 + 0.15, zt).boite(M.lueur, wb, 0.025, 0.02, xb, y0 + 0.275, zt + 0.235, 0xdfe7ea);
  for (let i = 0; i < 6; i++) k.add(M.lueur, new THREE.IcosahedronGeometry(0.05, 1), xb - 0.2 + i * 0.078, y0 + 0.07 + (i % 2) * 0.03, zt + 0.05 + (i % 3) * 0.04, [0xb3271e, 0xe08a25, 0x6d9a35][i % 3]);
  const Y = i => y0 + et[i] + 0.006, z1 = zt + 0.1;
  k.boite(M.lueur, 0.2, 0.075, 0.13, xb - 0.14, Y(0) + 0.04, z1, 0xe5b93c).boite(M.lueur, 0.24, 0.06, 0.17, xb + 0.13, Y(0) + 0.032, z1, 0xd9d2bf, 0.012).boite(M.lueur, 0.22, 0.012, 0.15, xb + 0.13, Y(0) + 0.066, z1, 0x3f6f9e);
  [[-0.2, 0xa8322a], [-0.1, 0x7b4a86], [0, 0xc98a2c]].forEach(([x, cl]) => k.tube(M.lueur, 0.04, 0.1, xb + x, Y(1) + 0.05, z1, cl, null, 12).tube(M.lueur, 0.041, 0.018, xb + x, Y(1) + 0.109, z1, 0xd8d3c4, null, 12));
  k.boite(M.lueur, 0.085, 0.17, 0.085, xb + 0.15, Y(1) + 0.085, z1, 0xf2f4f5).boite(M.lueur, 0.087, 0.06, 0.087, xb + 0.15, Y(1) + 0.08, z1, 0x2f6fb0).boite(M.lueur, 0.085, 0.035, 0.012, xb + 0.15, Y(1) + 0.187, z1, 0xf2f4f5);
  for (let i = 0; i < 6; i++) { const x = xb - 0.21 + (i % 3) * 0.075, z = z1 + 0.04 - (i / 3 | 0) * 0.08; k.tube(M.lueur, 0.031, 0.115, x, Y(2) + 0.058, z, [0xb02a24, 0xc7cbd0, 0x2a5f97][i % 3], null, 10).tube(M.lueur, 0.026, 0.008, x, Y(2) + 0.119, z, 0xd5d9dc, null, 10); }
  k.tour(M.lueur, [[0, 0], [0.07, 0], [0.115, 0.075], [0.108, 0.075], [0.06, 0.012]], xb + 0.13, Y(2), z1, 0x3b6a7c, 14);
  for (const [x, z] of [[-0.03, 0], [0.035, 0.02], [0, -0.04]]) k.add(M.lueur, new THREE.IcosahedronGeometry(0.036, 1), xb + 0.13 + x, Y(2) + 0.068, z1 + z, 0xe8772a);
  k.boite(M.lueur, 0.3, 0.09, 0.2, xb - 0.07, Y(3) + 0.045, z1, 0xc9a06a).boite(M.lueur, 0.3, 0.012, 0.04, xb - 0.07, Y(3) + 0.09, z1, 0xb23a2e);
  k.boite(M.lueur, wb * 0.6, 0.016, 0.05, xb, y1 - 0.02, zt + 0.12, 0xffffff);                                            // réglette
  g.add(c.groupe('caisse'), interieur(k, 'contenu'));

  // portes : origine sur la charnière, comme l'ancien modèle (elles s'ouvrent en jeu)
  const porte = (nom, x0, x1, cote) => {
    const e = new Etabli(), w = x1 - x0 - 0.008, H = h - pied - 0.035, x = -cote * w / 2, zp = porteP / 2 + 0.018;
    e.boite(M.inox, w, H, porteP, x, 0, zp, undefined, 0.016, 2);
    e.boite(M.divers, w - 0.03, H - 0.03, 0.02, x, 0, 0.012, 0x26282b);                                                    // joint
    e.boite(M.lueur, w - 0.09, H - 0.09, 0.03, x, 0, -0.002, B, 0.01);
    const xp = -cote * (w - 0.055), zh = porteP + 0.062;                                                                      // poignée
    e.tube(M.chrome, 0.0135, 0.95, xp, 0.05, zh, undefined, null, 12);
    for (const y of [0.45, -0.35]) e.tube(M.chrome, 0.011, 0.05, xp, y, zh - 0.025, undefined, [Math.PI / 2, 0, 0], 10);
    for (const y of [0.527, -0.427]) e.tube(M.chrome, 0.016, 0.012, xp, y, zh, undefined, null, 12);
    const v = new Etabli();
    const wr = w - 0.13;                                                                                                       // balconnets
    [-0.62, -0.2, 0.24, 0.6].forEach((y, i) => {
      v.boite(M.lueur, wr, 0.012, 0.1, x, y, -0.062, 0xdde5e8).boite(M.verre, wr, 0.085, 0.008, x, y + 0.045, -0.11).boite(M.chrome, wr, 0.01, 0.01, x, y + 0.088, -0.11);
      const n = cote > 0 ? 4 : 2;
      for (let j = 0; j < n; j++) {
        const xx = x - wr / 2 + wr * (j + 0.5) / n, t = (i * 3 + j) % 5;
        if (cote < 0) v.boite(M.lueur, wr / n * 0.8, 0.12, 0.05, xx, y + 0.066, -0.06, [0x5f8f4a, 0xc4552f, 0x3b6ea5, 0xd9c25a, 0x8d5a86][t]);
        else bouteille(v, M.lueur, xx, y + 0.006, -0.06, i === 3 ? 0.16 : 0.25, 0.034, [0x4d2a12, 0x2f5a34, 0xb12a22, 0xd7a62e, 0xf0eee6][t], [0xd0b060, 0xc8ccd0, 0xffffff, 0x9d2a20, 0x2f6fb0][t], [0xe9ddb8, 0xe8e8e0, 0xf5e9c8, 0xb3321f, 0x3a7ab8][t]);
      }
    });
    if (cote < 0) {                                                                                                          // distributeur d'eau et de glaçons
      const f = porteP + 0.018;
      e.boite(M.divers, 0.25, 0.4, 0.012, x - 0.015, 0.2, f, 0x1a1c1f, 0.005).boite(M.divers, 0.2, 0.22, 0.004, x - 0.015, 0.14, f + 0.007, 0x07080a);
      e.boite(M.lueur, 0.16, 0.045, 0.004, x - 0.015, 0.335, f + 0.007, 0x5fc4e8);
      for (let i = 0; i < 3; i++) e.boite(M.divers, 0.035, 0.014, 0.004, x - 0.065 + i * 0.05, 0.283, f + 0.007, 0x8d9499);
      e.boite(M.divers, 0.05, 0.05, 0.03, x - 0.015, 0.225, f + 0.018, 0x3a3e42, 0.006).boite(M.chrome, 0.2, 0.012, 0.045, x - 0.015, 0.03, f + 0.024);
    } else {                                                                                                                  // mot et aimants
      const f = porteP + 0.02;
      e.boite(M.divers, 0.13, 0.17, 0.002, x + 0.03, 0.42, f, 0xf1ead2).boite(M.divers, 0.1, 0.1, 0.002, x + 0.16, 0.35, f, 0xf0d24a);
      for (let i = 0; i < 5; i++) e.boite(M.divers, 0.09 - (i % 2) * 0.03, 0.004, 0.001, x + 0.02 - (i % 2) * 0.012, 0.465 - i * 0.024, f + 0.0015, 0x55606e);
      e.tube(M.divers, 0.014, 0.01, x + 0.03, 0.495, f + 0.004, 0xb3271e, [Math.PI / 2, 0, 0], 12).tube(M.divers, 0.014, 0.01, x + 0.16, 0.388, f + 0.004, 0x2a6aa8, [Math.PI / 2, 0, 0], 12);
      e.boite(M.chrome, 0.11, 0.022, 0.004, x, 0.8, f);
    }
    const o = e.groupe(nom); o.position.set(cote > 0 ? x1 : x0, pied + H / 2 + 0.005, zf); o.add(interieur(v, 'balconnets')); g.add(o);
  };
  porte('doorLeft', -l / 2, xs, -1); porte('doorRight', xs, l / 2, 1);
  return g;
}

// à bord du vaisseau : le même comptoir en métal clair, sans bois ni laiton
function boiserie(style) {
  const M = matieres();
  return style === 'vaisseau' ? { ...M, chene: M.inox, cheneClair: M.tole, noir: M.sombre, laiton: M.chrome } : M;
}
export function comptoir(style) {
  const M = boiserie(style), { l, h, p } = COMPTOIR, e = new Etabli(), top = 0.05, socle = 0.11, corps = p - 0.13, Z = corps / 2, hc = h - top - socle, yc = socle + hc / 2;
  e.boite(M.divers, l, socle + 0.06, corps - 0.1, 0, socle / 2 + 0.03, 0, 0x1b1a1a);
  e.boite(M.noir, l, hc, corps - 0.03, 0, yc, 0);
  // plateau de granit à nez arrondi, continu d'un élément à l'autre
  const prof = new THREE.Shape(), a = p / 2, r = 0.018;
  prof.moveTo(-a + r, 0); prof.lineTo(a - r, 0); prof.absarc(a - r, r, r, -Math.PI / 2, 0); prof.lineTo(a, top - r); prof.absarc(a - r, top - r, r, 0, Math.PI / 2);
  prof.lineTo(-a + r, top); prof.absarc(-a + r, top - r, r, Math.PI / 2, Math.PI); prof.lineTo(-a, r); prof.absarc(-a + r, r, r, Math.PI, Math.PI * 1.5);
  const pl = new THREE.ExtrudeGeometry(prof, { depth: l, bevelEnabled: false, curveSegments: 3 }); pl.translate(0, 0, -l / 2);
  e.add(M.granit, pl, 0, h - top, 0, undefined, [0, Math.PI / 2, 0]);
  for (const s of [-1, 1]) e.boite(M.noir, l, 0.035, 0.03, 0, h - top - 0.0175, s * (Z + 0.012)).boite(M.laiton, l, 0.008, 0.012, 0, h - top - 0.042, s * (Z + 0.008));   // corniche, filet
  // face client : trois panneaux moulurés entre des montants (demi-montants aux bouts : jointif)
  const cadre = (x, y, w, H, z, s, m, m2) => {
    const b = 0.018;
    for (const q of [-1, 1]) e.boite(m, b, H, 0.022, x + q * (w - b) / 2, y, z).boite(m, w, b, 0.022, x, y + q * (H - b) / 2, z);
    e.boite(m2, w - 0.09, H - 0.09, 0.016, x, y, z - s * 0.002, undefined, 0.007);
  };
  const m = 0.075, w = l / 3, ha = hc - 0.05;
  e.boite(M.chene, l, 0.1, 0.026, 0, socle + 0.05, Z).boite(M.chene, l, 0.075, 0.026, 0, h - top - 0.085, Z);
  for (let i = 0; i <= 3; i++) { const b = i % 3 ? m : m / 2; e.boite(M.chene, b, ha, 0.03, -l / 2 + i * w + (i === 0 ? b / 2 : i === 3 ? -b / 2 : 0), socle + ha / 2, Z + 0.002); }
  const y0 = socle + 0.1, y1 = h - top - 0.1225;
  for (let i = 0; i < 3; i++) cadre(-l / 2 + (i + 0.5) * w, (y0 + y1) / 2, w - m, y1 - y0, Z + 0.002, 1, M.cheneClair, M.chene);
  // repose-pied en laiton sur deux consoles
  const zr = Z + 0.045, yr = 0.2;
  e.tube(M.laiton, 0.019, l, 0, yr, zr, undefined, [0, 0, Math.PI / 2], 12);
  for (const x of [-l / 4, l / 4]) {
    e.tube(M.laiton, 0.012, 0.04, x, yr, zr - 0.022, undefined, [Math.PI / 2, 0, 0], 10).tube(M.laiton, 0.034, 0.01, x, yr, Z + 0.018, undefined, [Math.PI / 2, 0, 0], 12);
    e.tube(M.laiton, 0.022, 0.03, x, yr, zr, undefined, [0, 0, Math.PI / 2], 12);
  }
  // côté service : trois tiroirs et trois portes
  for (let i = 0; i < 3; i++) {
    const x = -l / 2 + (i + 0.5) * w, zt = -Z - 0.002;
    e.boite(M.chene, w - 0.02, 0.17, 0.024, x, h - top - 0.14, zt, undefined, 0.006).boite(M.chene, w - 0.02, hc - 0.25, 0.024, x, socle + (hc - 0.25) / 2 + 0.01, zt);
    cadre(x, socle + (hc - 0.25) / 2 + 0.01, w - 0.07, hc - 0.31, zt - 0.012, -1, M.cheneClair, M.chene);
    e.tube(M.laiton, 0.007, 0.12, x, h - top - 0.14, zt - 0.04, undefined, [0, 0, Math.PI / 2], 6);
    for (const q of [-1, 1]) e.tube(M.laiton, 0.006, 0.03, x + q * 0.05, h - top - 0.14, zt - 0.025, undefined, [Math.PI / 2, 0, 0], 5);
    e.add(M.laiton, new THREE.SphereGeometry(0.014, 7, 5), x + (i === 1 ? -1 : 1) * (w / 2 - 0.05), socle + hc * 0.5, zt - 0.03);
  }
  return e.groupe('comptoir');
}

// Bout arrondi du comptoir : le côté plat (-X) touche le dernier élément
export function boutComptoir(style) {
  const M = boiserie(style), { l, h, p } = BOUT, e = new Etabli(), top = 0.05, socle = 0.11, corps = p - 0.13;
  const demi = (m, rx, rz, y, H, coul) => {
    const f = new THREE.Shape(); f.moveTo(0, -rz); f.absellipse(0, 0, rx, rz, -Math.PI / 2, Math.PI / 2); f.lineTo(0, -rz);
    e.add(m, new THREE.ExtrudeGeometry(f, { depth: H, bevelEnabled: false, curveSegments: 14 }), -l / 2, y + H, 0, coul, [Math.PI / 2, 0, 0]);
  };
  const Z = corps / 2, rx = l - 0.06;
  demi(M.divers, rx - 0.05, Z - 0.05, 0, socle + 0.02, 0x1b1a1a); demi(M.chene, rx, Z, socle, 0.1); demi(M.cheneClair, rx - 0.014, Z - 0.014, socle + 0.1, h - top - socle - 0.22);
  demi(M.chene, rx, Z, h - top - 0.12, 0.075); demi(M.laiton, rx + 0.004, Z + 0.012, h - top - 0.046, 0.008); demi(M.noir, rx + 0.012, Z + 0.024, h - top - 0.035, 0.035);
  demi(M.granit, l, p / 2, h - top, top);
  for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i * Math.PI / 4; e.boite(M.chene, 0.05, h - top - socle - 0.2, 0.02, -l / 2 + Math.cos(a) * (rx - 0.008) + (i % 4 ? 0 : 0.025), socle + 0.1 + (h - top - socle - 0.22) / 2, Math.sin(a) * (Z - 0.008), undefined); }
  return e.groupe('comptoir-bout');
}

// Petit frigo de bureau, une porte
export function petitFrigo() {
  const M = matieres(), { l, h, p } = PETIT, g = new THREE.Group(), c = new Etabli(), k = new Etabli(), e = new Etabli(), v = new Etabli();
  const ep = 0.035, porteP = 0.05, zf = p / 2 - porteP - 0.045, zb = -p / 2, prof = zf - zb, zc = (zf + zb) / 2, y0 = 0.05, H = h - y0, B = 0xe9eef0;
  for (const s of [-1, 1]) { c.boite(M.inox, ep, H, prof, s * (l - ep) / 2, y0 + H / 2, zc); for (const z of [zb + 0.05, zf - 0.05]) c.tube(M.divers, 0.018, y0, s * (l / 2 - 0.05), y0 / 2, z, 0x101112, null, 8); }
  c.boite(M.inox, l, ep, prof, 0, h - ep / 2, zc).boite(M.inox, l, ep, prof, 0, y0 + ep / 2, zc).boite(M.lueur, l - 2 * ep, H - 2 * ep, 0.02, 0, y0 + H / 2, zb + 0.012, B);
  for (const s of [-1, 1]) c.boite(M.lueur, 0.006, H - 2 * ep, prof - 0.02, s * (l / 2 - ep - 0.002), y0 + H / 2, zc, B);
  c.boite(M.lueur, l - 2 * ep, 0.006, prof - 0.02, 0, y0 + ep + 0.003, zc, B);
  const w = l - 2 * ep - 0.02;
  for (const y of [0.3, 0.56]) k.boite(M.verre, w, 0.008, prof - 0.06, 0, y, zc).boite(M.chrome, w, 0.014, 0.01, 0, y, zf - 0.03);
  for (let i = 0; i < 7; i++) k.tube(M.lueur, 0.031, 0.115, -w / 2 + 0.06 + i * 0.075, 0.365, zc + (i % 2) * 0.06, [0xb02a24, 0xc7cbd0, 0x2a5f97][i % 3], null, 10);
  for (let i = 0; i < 4; i++) bouteille(k, M.lueur, -w / 2 + 0.07 + i * 0.1, y0 + ep + 0.006, zc, 0.19, 0.032, [0x2f5a34, 0x4d2a12][i % 2], 0xd0b060, 0xe9ddb8);
  k.boite(M.lueur, 0.18, 0.06, 0.14, 0.08, 0.6, zc, 0xd9d2bf, 0.01).boite(M.lueur, 0.1, 0.13, 0.08, -0.16, 0.63, zc, 0x2f6fb0);
  g.add(c.groupe('caisse'), interieur(k, 'contenu'));
  const L = l - 0.006, x = L / 2, Hp = H - 0.01;             // charnière à gauche, comme l'ancien modèle
  e.boite(M.inox, L, Hp, porteP, x, 0, porteP / 2 + 0.012, undefined, 0.012, 2).boite(M.divers, L - 0.03, Hp - 0.03, 0.014, x, 0, 0.007, 0x26282b).boite(M.lueur, L - 0.07, Hp - 0.07, 0.02, x, 0, -0.002, B);
  e.boite(M.chrome, 0.02, 0.26, 0.014, L - 0.05, 0.2, porteP + 0.036, undefined, 0.005).boite(M.chrome, 0.014, 0.014, 0.03, L - 0.05, 0.3, porteP + 0.02).boite(M.chrome, 0.014, 0.014, 0.03, L - 0.05, 0.1, porteP + 0.02);
  e.boite(M.chrome, 0.09, 0.018, 0.004, 0.09, 0.36, porteP + 0.013).boite(M.divers, 0.09, 0.09, 0.002, 0.3, 0.22, porteP + 0.013, 0xf0d24a).boite(M.divers, 0.06, 0.004, 0.001, 0.3, 0.235, porteP + 0.0145, 0x55606e).boite(M.divers, 0.05, 0.004, 0.001, 0.295, 0.215, porteP + 0.0145, 0x55606e);
  for (const y of [-0.28, 0.02]) v.boite(M.lueur, L - 0.12, 0.01, 0.07, x, y, -0.045, 0xdde5e8).boite(M.verre, L - 0.12, 0.06, 0.006, x, y + 0.03, -0.08);
  for (let i = 0; i < 4; i++) v.boite(M.lueur, 0.08, 0.1, 0.045, x - 0.18 + i * 0.12, 0.076, -0.043, [0x5f8f4a, 0xc4552f, 0xd9c25a, 0x8d5a86][i]);
  const d = e.groupe('doorFridge'); d.position.set(-l / 2 + 0.003, y0 + H / 2, zf); d.add(interieur(v, 'balconnets')); g.add(d);
  return g;
}

export const MEUBLES = {
  'assets/furniture/kitchenFridgeLarge.json': { build: frigo, ...FRIGO },
  'assets/furniture/kitchenFridgeSmall.json': { build: petitFrigo, ...PETIT },
  'assets/furniture/kitchenBar.json': { build: comptoir, ...COMPTOIR, styles: true },
  'assets/furniture/kitchenBarEnd.json': { build: boutComptoir, ...BOUT, styles: true },
};
const modeles = new Map();
// Même contrat que loadModel (groupe posé au sol, centré, hauteur demandée) ; null si ce meuble n'a pas de version détaillée
export function meuble(path, height, { style = null, tint, flat } = {}) {
  const D = MEUBLES[path];
  if (!D || tint || flat) return null;
  const cle = D.styles && style === 'vaisseau' ? path + '|vaisseau' : path;
  if (!modeles.has(cle)) modeles.set(cle, D.build(D.styles ? style : undefined));
  const wrap = new THREE.Group(), o = modeles.get(cle).clone();
  o.scale.setScalar(height / D.h); wrap.add(o); wrap.userData.clips = [];
  return wrap;
}
