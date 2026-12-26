// Atelier (T66) : outils communs aux armes construites par code (marteau.js, armes.js).
import * as THREE from 'three';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../lib/addons/geometries/RoundedBoxGeometry.js';

// Pièce de révolution à arêtes nettes. profil : contour fermé [rayon, y], sens direct. p0/dp : angle (0 = vers +Z).
export function tour(profil, p0 = 0, dp = Math.PI * 2, seg = 40, cote = 0) {
  const pos = [], nor = [], uv = [], idx = [], n = Math.max(3, Math.round(seg * dp / (Math.PI * 2)));
  const ys = profil.map(p => p[1]), y0 = Math.min(...ys), h = Math.max(...ys) - y0 || 1;
  for (let i = 0; i < profil.length; i++) {
    const [r1, a] = profil[i], [r2, b] = profil[(i + 1) % profil.length];
    if (r1 < 1e-6 && r2 < 1e-6) continue;
    const l = Math.hypot(r2 - r1, b - a) || 1, nr = (b - a) / l, ny = -(r2 - r1) / l, base = pos.length / 3;
    if (cote && (nr < -0.3) !== (cote < 0)) continue;       // cote 1 : dehors seulement, -1 : alésage seulement
    for (let k = 0; k <= n; k++) {
      const f = p0 + dp * k / n, s = Math.sin(f), c = Math.cos(f);
      pos.push(r1 * s, a, r1 * c, r2 * s, b, r2 * c);
      nor.push(nr * s, ny, nr * c, nr * s, ny, nr * c);
      uv.push(f / (Math.PI * 2), (a - y0) / h, f / (Math.PI * 2), (b - y0) / h);
      if (k < n) { const q = base + k * 2; idx.push(q, q + 2, q + 3, q, q + 3, q + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// Hasard reproductible : même usure à chaque chargement
let graine = 7;
export const semer = n => { graine = n; };
export const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;

export function toile(w, h, dessin, couleur = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dessin(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (couleur) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Coordonnées de texture d'après la position et l'orientation de chaque face
function plaquer(g, k) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
    if (x >= y && x >= z) uv.setXY(i, p.getZ(i) * k, p.getY(i) * k);
    else if (y >= z) uv.setXY(i, p.getZ(i) * k, p.getX(i) * k);
    else uv.setXY(i, p.getX(i) * k, p.getY(i) * k);
  }
}

// Un seul maillage par matériau dans chaque pièce (moins d'appels de dessin) ; `sauf` : sous-groupe mobile, laissé à part
// `uv` (textures par mètre) : textures plaquées selon la face, même grain partout, pour les matériaux marqués userData.grain
export function fusionner(piece, sauf = null, uv = 0) {
  piece.updateMatrixWorld(true);
  const inverse = piece.matrixWorld.clone().invert(), lots = new Map(), aRetirer = [];
  const visite = o => {
    if (o === sauf) return;
    if (o.isMesh) {
      const ma = Array.isArray(o.material) ? o.material[0] : o.material;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.clearGroups(); g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
      if (!lots.has(ma)) lots.set(ma, []);
      lots.get(ma).push(g); o.geometry.dispose();
    }
    o.children.forEach(visite);
  };
  piece.children.forEach(o => { if (o !== sauf) { visite(o); aRetirer.push(o); } });
  piece.remove(...aRetirer);
  for (const [ma, gs] of lots) {
    const g = mergeGeometries(gs);
    if (uv && ma.userData.grain) plaquer(g, uv);
    piece.add(new THREE.Mesh(g, ma));
  }
}

// Main gantée refermée sur un manchon d'axe X (rayon R) : phalanges côté -Z puis -Y, bouts nus côté +Z, bras vers +Y.
//   cote : 1 = main droite, -1 = main gauche ; bras : inclinaison de l'avant-bras ; index : tendu vers la détente
export const MAINS = { gant: 0x1c1d20, gantClair: 0x34363b, peau: 0xc98a62 };
export function mainGantee(mat, { cote: s = 1, R = 0.02, bras: inclinaison = [0.3, 0, -s * 0.32], index = false, pouce: lp = 0.052 } = {}) {
  const m = new THREE.Group(), d = R - 0.02;
  const pose = (p, geo, ma, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, ma); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
  const boite = (w, h, p, r) => new RoundedBoxGeometry(w, h, p, 3, r);
  for (let i = 0; i < 4; i++) {
    const x = s * (-0.034 + i * 0.0225), r = 0.031 + d - (i === 3 ? 0.002 : 0), t = i === 3 ? 0.0095 : 0.0112;
    pose(m, new THREE.SphereGeometry(t * 1.18, 10, 8), mat.gantClair, x, Math.sin(0.35) * r * 1.08, -Math.cos(0.35) * r * 1.08);
    if (index && i === 0) {
      pose(m, new THREE.CapsuleGeometry(t, 0.04, 4, 10), mat.gant, x - s * 0.004, -0.018, -r * 0.95);
      pose(m, new THREE.CapsuleGeometry(t * 0.88, 0.028, 4, 10), mat.peau, x - s * 0.004, -0.052, -r * 0.6, -0.9);
      continue;
    }
    const arc = (debut, long, ma, ep) => { const g = new THREE.Group(); g.position.x = x; g.rotation.y = Math.PI / 2; m.add(g); pose(g, new THREE.TorusGeometry(r, ep, 8, 12, long), ma, 0, 0, 0, 0, 0, debut); };
    arc(0.5, -2.5, mat.gant, t); arc(-2.0, -1.25, mat.peau, t * 0.9);
    const f = -3.25; pose(m, new THREE.SphereGeometry(t * 0.9, 10, 8), mat.peau, x, Math.sin(f) * r, -Math.cos(f) * r);
  }
  pose(m, boite(0.092, 0.062, 0.034, 0.015), mat.gant, 0, 0.042 + d, -0.016 - d * 0.4, -0.35);
  pose(m, boite(0.05, 0.03, 0.01, 0.004), mat.gantClair, 0, 0.046 + d, -0.035 - d * 0.4, -0.35);
  const pouce = new THREE.Group(); pouce.position.x = -s * lp; pouce.rotation.y = Math.PI / 2; m.add(pouce);
  pose(pouce, new THREE.TorusGeometry(0.031 + d, 0.0125, 10, 16, 1.7), mat.gant, 0, 0, 0, 0, 0, 1.2);
  pose(m, new THREE.SphereGeometry(0.0115, 12, 10), mat.peau, -s * lp, Math.sin(2.9) * (0.031 + d), -Math.cos(2.9) * (0.031 + d));
  const bras = new THREE.Group(); bras.position.set(0, 0.065 + d, -0.008); bras.rotation.set(...inclinaison); m.add(bras);
  pose(bras, tour([[0, -0.015], [0.033, -0.015], [0.034, 0.05], [0, 0.05]], 0, 6.2832, 28), mat.gant).scale.z = 0.78;
  pose(bras, tour([[0, 0.02], [0.037, 0.02], [0.037, 0.043], [0, 0.043]], 0, 6.2832, 28), mat.gantClair).scale.z = 0.78;
  const av = new THREE.LatheGeometry([[0.029, 0.045], [0.031, 0.08], [0.039, 0.14], [0.047, 0.2], [0.05, 0.27], [0.048, 0.36], [0.05, 0.5]].map(p => new THREE.Vector2(...p)), 28);
  pose(bras, av, mat.peau).scale.z = 0.86;
  return m;
}
