// Lot 2 (essai) : chaise, fauteuil de bureau, bureau et petite voiture, construits par code.
import * as THREE from 'three';
import { matieres, Etabli } from './meubles.js';
export const CHAISE = { l: 0.383, h: 0.9, p: 0.383 }, FAUTEUIL = { l: 0.551, h: 1, p: 0.517 }, BUREAU = { l: 1.49, h: 0.78, p: 0.796 }, AUTO = { l: 1.66, h: 1.46, p: 3.72 };
const V = (...a) => new THREE.Vector3(...a);

let plus = null;
function matieres2() {
  if (plus) return plus;
  const M = matieres(), L = o => new THREE.MeshLambertMaterial(o), c = document.createElement('canvas'); c.width = 512; c.height = 256;
  // reflet de rue : ciel, façades, lampadaires, chaussée sombre
  const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 256); [[0, '#5f7596'], [0.3, '#a9b4c4'], [0.47, '#e2d3c0'], [0.5, '#4a4240'], [0.56, '#1c1b1d'], [1, '#0c0c0e']].forEach(a => d.addColorStop(...a));
  g.fillStyle = d; g.fillRect(0, 0, 512, 256); g.filter = 'blur(3px)';
  for (let k = 0; k < 16; k++) { const x = k * 33, h = 16 + (k * 37) % 30; g.fillStyle = k % 2 ? '#3a3c46' : '#54505a'; g.fillRect(x, 128 - h, 26, h); g.fillStyle = '#ffe3b0'; g.fillRect(x + 6, 128 - h + 6, 4, 4); }
  const env = new THREE.CanvasTexture(c); env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace;
  const cuir = document.createElement('canvas'); cuir.width = cuir.height = 128; const q = cuir.getContext('2d'); q.fillStyle = '#d8d8d8'; q.fillRect(0, 0, 128, 128);
  let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { q.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.05 + r() * 0.12})`; q.beginPath(); q.arc(r() * 128, r() * 128, 1.5 + r() * 3, r() * 6, r() * 6 + 2); q.stroke(); }
  const tc = new THREE.CanvasTexture(cuir); tc.wrapS = tc.wrapT = THREE.RepeatWrapping; tc.colorSpace = THREE.SRGBColorSpace; tc.repeat.set(5, 5);
  const peinture = color => L({ color, envMap: env, combine: THREE.MixOperation, reflectivity: 0.2 });
  return plus = { ...M, env, peinture, cuir: L({ map: tc, color: 0x7a2a22 }), tissu: L({ map: tc, color: 0x3a3f47 }), acier: L({ color: 0x25282c, envMap: env, combine: THREE.MixOperation, reflectivity: 0.12 }),
    vitre: L({ color: 0x10161c, transparent: true, opacity: 0.72, envMap: env, combine: THREE.MixOperation, reflectivity: 0.35, side: THREE.DoubleSide }),
    phare: L({ color: 0xe9f1f6, envMap: env, combine: THREE.MixOperation, reflectivity: 0.35, emissive: 0x3a3f42 }), feu: L({ vertexColors: true, envMap: env, combine: THREE.MixOperation, reflectivity: 0.15, emissive: 0x2a0503 }),
    pneu: L({ color: 0x19191b }), jante: L({ color: 0xb9bec4, envMap: env, combine: THREE.MixOperation, reflectivity: 0.35 }) };
}
// barre droite entre deux points, section carrée adoucie ou ronde
function barre(e, m, a, b, w, d = w, coul, rond = 0, bout = 1, ouvert = false) {
  const u = b.clone().sub(a), h = u.length(), g = rond ? new THREE.CylinderGeometry(w / 2 * bout, w / 2, h, rond, 1, ouvert) : new THREE.CylinderGeometry(w * 0.7071 * bout, w * 0.7071, h, 4, 1, ouvert).rotateY(Math.PI / 4).scale(1, 1, d / w);
  let n = g; if (!rond) { n = g.toNonIndexed(); n.computeVertexNormals(); }
  n.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), u.normalize())); return e.add(m, n, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, coul);
}
// coussin : boîte arrondie bombée
function coussin(e, m, l, h, p, x, y, z, rot, bombe = 0.012, r = 0.018) {
  const o = new Etabli(); o.boite(m, l, h, p, 0, 0, 0, undefined, r, 3); const g = o.lots.get(m)[0], q = g.attributes.position;
  for (let i = 0; i < q.count; i++) if (q.getY(i) > 0) q.setY(i, q.getY(i) + bombe * Math.cos(q.getX(i) / l * 3) * Math.cos(q.getZ(i) / p * 3));
  return e.add(m, g, x, y, z, undefined, rot);
}

export function chaise() {
  const M = matieres2(), { l, h, p } = CHAISE, e = new Etabli(), a = l / 2, b = p / 2, ya = 0.44;
  // pieds arrière cintrés, d'un seul tenant avec le dossier ; pieds avant fuselés
  for (const s of [-1, 1]) {
    const P = [V(s * (a - 0.02), 0, -b + 0.014), V(s * (a - 0.026), 0.24, -b + 0.04), V(s * (a - 0.028), ya, -b + 0.046), V(s * (a - 0.03), 0.66, -b + 0.034), V(s * (a - 0.034), h - 0.012, -b + 0.015)];
    for (let i = 0; i < 4; i++) barre(e, M.chene, P[i], P[i + 1].clone().lerp(P[i], -0.03), 0.03, 0.028);
    barre(e, M.chene, V(s * (a - 0.024), ya - 0.03, b - 0.026), V(s * (a - 0.017), 0, b - 0.017), 0.034, 0.034, undefined, 0, 0.72);
    barre(e, M.chene, V(s * (a - 0.03), ya - 0.05, -b + 0.05), V(s * (a - 0.03), ya - 0.05, b - 0.03), 0.018, 0.05); barre(e, M.chene, V(s * (a - 0.026), 0.17, -b + 0.04), V(s * (a - 0.024), 0.17, b - 0.024), 0.018, 0.018, undefined, 8);
  }
  for (const [z, y] of [[b - 0.03, ya - 0.05], [-b + 0.05, ya - 0.05]]) e.boite(M.chene, l - 0.06, 0.05, 0.018, 0, y, z);
  barre(e, M.chene, V(-a + 0.03, 0.17, 0), V(a - 0.03, 0.17, 0), 0.018, 0.018, undefined, 8);
  e.boite(M.chene, l - 0.012, 0.02, p - 0.05, 0, ya - 0.016, 0.02, undefined, 0.007); coussin(e, M.cuir, l - 0.026, 0.034, p - 0.062, 0, ya + 0.004, 0.02, null, 0.014, 0.014);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) e.add(M.laiton, new THREE.SphereGeometry(0.0042, 5, 3), s * (l / 2 - 0.012), ya - 0.001, -0.13 + i * 0.036);
  // traverses de dossier cintrées
  const courbe = (y, H, z, creux, ep) => {
    const f = new THREE.BoxGeometry(l - 0.05, H, ep, 10, 1, 1), q = f.attributes.position; for (let i = 0; i < q.count; i++) { const t = q.getX(i) / (l / 2); q.setZ(i, q.getZ(i) - creux * (1 - t * t)); if (y > 0.8 && q.getY(i) > 0) q.setY(i, q.getY(i) + 0.012 * (1 - t * t)); }
    f.computeVertexNormals(); e.add(M.chene, f, 0, y, z);
  };
  courbe(h - 0.054, 0.084, -b + 0.026, 0.01, 0.02); courbe(0.7, 0.036, -b + 0.036, 0.008, 0.016); courbe(0.6, 0.036, -b + 0.042, 0.006, 0.016);
  return e.groupe('chaise');
}

export function fauteuil() {
  const M = matieres2(), { l, h, p } = FAUTEUIL, e = new Etabli();
  for (let i = 0; i < 5; i++) {                                     // piètement étoile et roulettes doubles
    const t = i * Math.PI * 2 / 5 + Math.PI / 2, R = 0.225, x = Math.sin(t), z = Math.cos(t);
    barre(e, M.chrome, V(x * 0.03, 0.115, z * 0.03), V(x * R, 0.075, z * R), 0.042, 0.03, undefined, 0, 0.7);
    for (const s of [-1, 1]) e.tube(M.divers, 0.027, 0.018, x * R + z * s * 0.013, 0.027, z * R - x * s * 0.013, 0x17181a, [Math.PI / 2, 0, 0].map((v, k) => k === 0 ? 0 : k === 2 ? Math.PI / 2 : t), 12);
    e.tube(M.divers, 0.008, 0.03, x * R, 0.058, z * R, 0x2b2e31, null, 6);
  }
  e.tube(M.chrome, 0.03, 0.07, 0, 0.13, 0, undefined, null, 14).tube(M.divers, 0.026, 0.14, 0, 0.21, 0, 0x1a1b1d, null, 14).tube(M.chrome, 0.014, 0.17, 0, 0.33, 0, undefined, null, 12);
  e.boite(M.divers, 0.2, 0.035, 0.24, 0, 0.405, 0, 0x1d1f22, 0.01); barre(e, M.divers, V(0.08, 0.4, 0.05), V(0.2, 0.395, 0.05), 0.012, 0.012, 0x2b2e31, 6);
  e.boite(M.divers, 0.45, 0.026, 0.43, 0, 0.432, 0.03, 0x17181a, 0.012); coussin(e, M.tissu, 0.46, 0.066, 0.445, 0, 0.47, 0.035, null, 0.018, 0.03);
  barre(e, M.divers, V(0, 0.415, -0.1), V(0, 0.44, -0.225), 0.06, 0.018, 0x1d1f22); barre(e, M.divers, V(0, 0.435, -0.222), V(0, 0.75, -0.235), 0.06, 0.018, 0x1d1f22);
  const dos = (m, L, H, P, z, r, creux) => { const o = new Etabli(); o.boite(m, L, H, P, 0, 0, 0, undefined, r, 3); const g = o.lots.get(m)[0], q = g.attributes.position; for (let i = 0; i < q.count; i++) { const X = q.getX(i) / L, Y = q.getY(i) / H; q.setZ(i, q.getZ(i) + creux * (4 * X * X) - 0.05 * Y * Y + 0.018 * Math.cos(Y * 7)); q.setX(i, q.getX(i) * (1 - 0.18 * Math.max(0, Y))); } g.computeVertexNormals(); e.add(m, g, 0, 0.765, z); };
  dos(M.tissu, 0.42, 0.45, 0.05, -0.2, 0.024, 0.03); dos(M.acier, 0.4, 0.43, 0.014, -0.232, 0.006, 0.03);
  for (const s of [-1, 1]) { const x = s * (l / 2 - 0.03); barre(e, M.divers, V(s * 0.17, 0.425, 0.02), V(x, 0.44, 0.02), 0.045, 0.014, 0x1d1f22); barre(e, M.divers, V(x, 0.432, 0.02), V(x, 0.655, 0.02), 0.045, 0.018, 0x1d1f22); e.boite(M.divers, 0.06, 0.028, 0.25, x, 0.668, 0.03, 0x222427, 0.013, 2); }
  return e.groupe('fauteuil');
}

export function bureau() {
  const M = matieres2(), { l, h, p } = BUREAU, e = new Etabli(), a = l / 2, b = p / 2, t = 0.034, ht = h - t;
  e.boite(M.cheneClair, l, t, p, 0, h - t / 2, 0, undefined, 0.008, 2);
  { const u = e.lots.get(M.cheneClair)[0].attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); }      // fil du bois dans la longueur
  e.boite(M.noir, l - 0.03, 0.012, p - 0.03, 0, ht - 0.006, 0);
  // piètement en acier noir : deux cadres et une poutre
  for (const x of [a - 0.05]) { for (const z of [-b + 0.06, b - 0.06]) e.boite(M.acier, 0.04, ht - 0.02, 0.04, x, (ht - 0.012) / 2, z, undefined, 0.005); e.boite(M.acier, 0.04, 0.03, p - 0.14, x, 0.06, 0, undefined, 0.005).boite(M.acier, 0.04, 0.03, p - 0.14, x, ht - 0.03, 0); for (const z of [-b + 0.06, b - 0.06]) e.tube(M.divers, 0.026, 0.012, x, 0.006, z, 0x0f1011, null, 12); }
  e.boite(M.acier, l - 0.5, 0.03, 0.04, 0.2, ht - 0.03, -b + 0.08); e.boite(M.chene, l - 0.52, 0.36, 0.016, 0.2, ht - 0.2, -b + 0.05);
  // caisson à trois tiroirs, face vers l'utilisateur (+Z)
  const cx = -a + 0.24, cl = 0.42, cp = p - 0.1, ch = ht - 0.05;
  e.boite(M.noir, cl - 0.03, 0.05, cp - 0.05, cx, 0.025, 0).boite(M.chene, cl, ch, cp - 0.02, cx, 0.045 + ch / 2 - 0.01, -0.01);
  let y = 0.055; for (const H of [0.29, 0.18, 0.155]) {
    e.boite(M.cheneClair, cl - 0.012, H - 0.01, 0.02, cx, y + H / 2, cp / 2 - 0.008, undefined, 0.005).boite(M.acier, 0.16, 0.012, 0.012, cx, y + H - 0.05, cp / 2 + 0.026, undefined, 0.004);
    for (const s of [-1, 1]) e.boite(M.acier, 0.012, 0.012, 0.026, cx + s * 0.07, y + H - 0.05, cp / 2 + 0.013); y += H;
  }
  e.tube(M.laiton, 0.009, 0.005, cx + 0.16, y - 0.05, cp / 2 + 0.004, undefined, [Math.PI / 2, 0, 0], 10);
  e.tube(M.divers, 0.032, 0.004, a - 0.2, h - 0.0015, -b + 0.1, 0x1a1b1d, null, 16);                               // passe-câbles
  return e.groupe('bureau');
}

// ---------- Voiture : carrosserie tendue sur des sections, de l'arrière (-Z) à l'avant (+Z) ----------
const courbe = pts => z => {         // interpolation lisse sans dépassement (pentes monotones)
  const n = pts.length; if (z <= pts[0][0]) return pts[0][1]; if (z >= pts[n - 1][0]) return pts[n - 1][1];
  let i = 0; while (pts[i + 1][0] < z) i++;
  const s = k => (pts[k + 1][1] - pts[k][1]) / (pts[k + 1][0] - pts[k][0]), m = k => k <= 0 ? s(0) : k >= n - 1 ? s(n - 2) : s(k - 1) * s(k) <= 0 ? 0 : 2 / (1 / s(k - 1) + 1 / s(k));
  const H = pts[i + 1][0] - pts[i][0], t = (z - pts[i][0]) / H, a = t * t, c = a * t;
  return (2 * c - 3 * a + 1) * pts[i][1] + (c - 2 * a + t) * H * m(i) + (3 * a - 2 * c) * pts[i + 1][1] + (c - a) * H * m(i + 1);
};
export function auto(couleur = 0xa3161c) {
  const M = matieres2(), e = new Etabli(), paint = M.peinture(couleur), R = 0.3, A = 0.365, ZW = [-1.2, 1.16], zp = -0.24;
  const haut = courbe([[-1.86, 0.84], [-1.83, 0.93], [-1.76, 0.97], [-1.7, 1.0], [-1.38, 1.36], [-1.3, 1.395], [-0.9, 1.435], [-0.3, 1.46], [0.1, 1.435], [0.27, 1.395], [0.98, 0.945], [1.05, 0.925], [1.4, 0.87], [1.66, 0.79], [1.8, 0.7], [1.86, 0.6]]);
  const epaule = courbe([[-1.86, 0.8], [-1.7, 0.9], [-1.2, 0.915], [-0.3, 0.89], [0.6, 0.865], [1.1, 0.835], [1.55, 0.765], [1.78, 0.67], [1.86, 0.585]]);
  const demi = courbe([[-1.86, 0.63], [-1.82, 0.7], [-1.72, 0.757], [-1.5, 0.79], [-1.1, 0.812], [0, 0.815], [1.1, 0.812], [1.45, 0.785], [1.66, 0.735], [1.79, 0.655], [1.86, 0.56]]);
  const bas = z => { let y = 0.235; for (const w of ZW) { const d = Math.abs(z - w); if (d < A) y = Math.max(y, R + Math.sqrt(A * A - d * d)); } return y; };
  const cab = z => z > 0.62 ? Math.max(0, (haut(z) - 0.945) / 0.45) : z < -0.9 ? Math.max(0, (haut(z) - 0.98) / 0.4) : 1;                       // 0 capot, 1 toit
  const flanc = (z, y) => { const h = demi(z), t = (y - 0.6) / 0.38; return h * (1 - 0.045 * t * t) + (y > 0.72 ? 0 : 0.004) + 0.012 * Math.exp(-((y - 0.74) ** 2) / 0.0012); };
  const bord = z => { const f = Math.min(1, cab(z)), ys = epaule(z), x0 = flanc(z, ys) - 0.05, y = haut(z); return [x0 + (0.565 - x0) * Math.pow(f, 0.9), f > 0 ? Math.max(ys + 0.006, y - 0.045 - 0.02 * (1 - f)) : ys + (y - ys) * 0.35]; };
  // colonnes : resserrées aux arcs de roue, aux montants et aux extrémités
  const Z = new Set([-1.86, -1.85, -1.83, -1.79, -1.74, -1.7, -1.66, -1.42, -1.38, -1.34, -1.3, -1.06, -0.98, -0.6, zp - 0.05, zp + 0.05, 0, 0.27, 0.32, 0.45, 0.62, 0.78, 0.9, 0.95, 0.98, 1.03, 1.55, 1.63, 1.7, 1.76, 1.8, 1.83, 1.85, 1.86]);
  for (const w of ZW) { for (let i = 0; i <= 14; i++) Z.add(+(w - A * Math.cos(i * Math.PI / 14)).toFixed(4)); Z.add(w - A - 0.001); Z.add(w + A + 0.001); }
  const col = [...Z].sort((a, b) => a - b);
  // une nappe = grille colonnes × rangs ; chaque carreau va à une matière selon « tri »
  const nappe = (rangs, pt, tri) => {
    const pos = [], idx = new Map(); for (const z of col) for (let j = 0; j < rangs.length; j++) pos.push(...pt(z, rangs[j]));
    const n = rangs.length, all = [];
    for (let i = 0; i < col.length - 1; i++) for (let j = 0; j < n - 1; j++) {
      const m = tri((col[i] + col[i + 1]) / 2, (rangs[j] + rangs[j + 1]) / 2, col[i], col[i + 1]); const q = [i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j], f = [q[0], q[2], q[1], i * n + j, i * n + j + 1, (i + 1) * n + j + 1];
      all.push(...f); if (!m) continue; if (!idx.has(m)) idx.set(m, []); idx.get(m).push(...f);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(all); g.computeVertexNormals();
    for (const [m, I] of idx) for (const s of [1, -1]) {
      const k = new THREE.BufferGeometry(), P = g.attributes.position.clone(), N = g.attributes.normal.clone(); let J = I;
      if (s < 0) { for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } J = []; for (let i = 0; i < I.length; i += 3) J.push(I[i], I[i + 2], I[i + 1]); }
      k.setAttribute('position', P); k.setAttribute('normal', N); k.setIndex(J); e.add(m, k);
    }
  };
  nappe([0, 0.12, 0.3, 0.48, 0.62, 0.72, 0.8, 0.9, 1], (z, t) => { const y0 = bas(z), y1 = Math.max(y0 + 0.02, epaule(z)), y = y0 + (y1 - y0) * t; return [flanc(z, y), y, z]; }, () => paint);
  const dansVitre = z => (z > zp + 0.05 && z < 0.78) || (z < zp - 0.05 && z > -1.06);
  const bande = (z, t) => { const ys = epaule(z), x0 = flanc(z, ys), [x1, y1] = bord(z); return [x0 + (x1 - x0) * t + (cab(z) > 0 ? 0.012 * Math.sin(Math.PI * t) : 0), ys + (y1 - ys) * t, z]; };
  nappe([0, 0.09, 0.5, 0.9, 1], bande, (z, t) => t > 0.09 && t < 0.9 && dansVitre(z) ? M.vitre : (t < 0.09 && z > -1.06 && z < 0.78 ? M.acier : cab(z) > 0.05 && z > zp - 0.05 && z < zp + 0.05 ? M.acier : paint));
  nappe([0, 0.07, 0.25, 0.5, 0.75, 1], (z, t) => { const [x, y] = bord(z), Y = haut(z); return [x * (1 - t), y + (Y - y) * (1 - (1 - t) ** 2.6), z]; }, (z, t) => t > 0.07 && ((z > 0.27 && z < 0.95) || (z < -1.38 && z > -1.7)) ? M.vitre : paint);
  // faces avant et arrière : la dernière section est fermée par une plaque légèrement bombée
  for (const s of [1, -1]) {
    const z = s * 1.86, h = demi(z), y0 = 0.235, y1 = haut(z), g = new THREE.PlaneGeometry(2 * h, y1 - y0, 10, 5), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const Y = q.getY(i) + (y0 + y1) / 2, T = (Y - y0) / (y1 - y0), x = q.getX(i) / h; const yy = Math.min(Y, T > 0.99 ? epaule(z) + (haut(z) - epaule(z)) * (1 - x * x) : Y); q.setXYZ(i, x * flanc(z, yy), yy, 0.0); }
    if (s < 0) g.rotateY(Math.PI); g.computeVertexNormals(); e.add(paint, g, 0, 0, z);
  }
  // soubassement, passages de roue, bas de caisse et élargisseurs en plastique noir
  const N = 0x17181a; e.boite(M.divers, 1.42, 0.1, 1.6, 0, 0.25, -0.02, N).boite(M.divers, 1.1, 0.3, 3.6, 0, 0.36, 0, N);
  for (const w of ZW) for (const s of [-1, 1]) {
    const arc = new THREE.CylinderGeometry(A + 0.004, A + 0.004, 0.3, 18, 1, true, -Math.PI * 0.03, Math.PI * 1.06), I = arc.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
    arc.attributes.normal.array.forEach((v, i, a) => a[i] = -v); arc.rotateZ(Math.PI / 2);
    const o = new THREE.TorusGeometry(A + 0.008, 0.02, 6, 20, Math.PI + 0.2); o.rotateZ(-0.1); o.rotateY(Math.PI / 2); o.scale(1.1, 1, 1);
    e.add(M.divers, arc, s * 0.64, R, w, N); e.add(M.divers, new THREE.CircleGeometry(A + 0.004, 18), s * 0.495, R, w, N, [0, s * Math.PI / 2, 0]); e.add(M.divers, o, s * (demi(w) - 0.008), R, w, 0x202225);
    // roue : pneu, jante à cinq doubles branches, disque, écrous
    const x = s * 0.71, B = [0, 0, -s * Math.PI / 2];
    e.add(M.pneu, new THREE.LatheGeometry([[0.2, -0.09], [0.27, -0.092], [0.292, -0.075], [R, -0.05], [R, 0.05], [0.292, 0.075], [0.27, 0.092], [0.2, 0.09]].map(v => new THREE.Vector2(...v)), 22), x, R, w, undefined, B);
    e.add(M.jante, new THREE.LatheGeometry([[0.185, 0], [0.19, 0.06], [0.205, 0.088], [0.212, 0.09], [0.2, 0.075]].map(v => new THREE.Vector2(...v)), 22), x, R, w, undefined, B);
    e.tube(M.divers, 0.19, 0.02, x + s * 0.005, R, w, 0x0e0f10, [0, 0, Math.PI / 2], 20).tube(M.chrome, 0.12, 0.012, x + s * 0.022, R, w, undefined, [0, 0, Math.PI / 2], 20).tube(M.jante, 0.045, 0.05, x + s * 0.052, R, w, undefined, [0, 0, Math.PI / 2], 14).tube(M.acier, 0.024, 0.006, x + s * 0.079, R, w, undefined, [0, 0, Math.PI / 2], 12);
    for (let i = 0; i < 5; i++) for (const d of [-0.16, 0.16]) { const t = i * Math.PI * 2 / 5, c = (r, u, dx) => V(x + s * dx, R + r * Math.cos(t + u), w + r * Math.sin(t + u)); barre(e, M.jante, c(0.035, d * 1.6, 0.062), c(0.198, d, 0.07), 0.022, 0.022); }
  }
  for (const s of [-1, 1]) e.boite(M.divers, 0.05, 0.07, 1.62, s * 0.79, 0.245, -0.02, 0x202225, 0.012);
  // habitacle
  e.boite(M.divers, 1.4, 0.04, 2.2, 0, 0.52, -0.35, 0x222326); for (const [x, z] of [[-0.34, 0], [0.34, 0]]) { e.boite(M.tissu, 0.46, 0.16, 0.48, x, 0.62, z, undefined, 0.05).boite(M.tissu, 0.46, 0.56, 0.13, x, 0.93, z - 0.26, undefined, 0.05).boite(M.tissu, 0.25, 0.15, 0.09, x, 1.26, z - 0.28, undefined, 0.035); }
  e.boite(M.tissu, 1.2, 0.18, 0.46, 0, 0.62, -0.82, undefined, 0.05).boite(M.tissu, 1.2, 0.5, 0.13, 0, 0.92, -1.06, undefined, 0.05).boite(M.divers, 1.36, 0.2, 0.34, 0, 0.83, 0.72, 0x1c1d20, 0.05, 2);
  e.add(M.divers, new THREE.TorusGeometry(0.165, 0.014, 6, 20), 0.34, 0.96, 0.45, 0x101112, [-0.4, 0, 0]);
  // joints de porte, capot, hayon : fines bandes posées sur la tôle
  const joint = (pts, w = 0.006) => { for (let i = 0; i < pts.length - 1; i++) for (const s of [-1, 1]) { const a = pts[i].clone(), b = pts[i + 1].clone(); a.x *= s; b.x *= s; barre(e, M.divers, a, b, w, w, 0x08090a, 0, 1, true); } };
  const cote = (z, y) => V(flanc(z, y) - 0.0008, y, z), ligne = (f, n = 8) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  joint(ligne(t => cote(0.74 + 0.03 * Math.sin(t * 3), 0.3 + t * (epaule(0.74) - 0.31)))); joint(ligne(t => cote(zp, 0.3 + t * (epaule(zp) - 0.31)))); joint(ligne(t => cote(zp - (0.80 - 0.18 * (1 - t)) * 0.82 - 0.06, 0.48 + t * (epaule(-0.9) - 0.49)))); joint([[0.74, 0.3], [0.3, 0.3], [zp, 0.3], [-0.55, 0.3], [-0.8, 0.34], [-0.91, 0.48]].map(a => cote(...a)));
  const dessus = (z, t) => { const [x, y] = bord(z), Y = haut(z); return V(x * (1 - t), y + (Y - y) * (1 - (1 - t) ** 2.6), z); };
  joint(ligne(t => dessus(1.02 + t * 0.66, 0.03), 10)); joint(ligne(t => dessus(1.68 + 0.03 * t, 0.03 + t * 0.97), 8)); 
  // poignées, rétroviseurs, trappe, essuie-glaces, antenne
  for (const s of [-1, 1]) {
    for (const z of [zp + 0.1, zp - 0.56]) e.boite(M.chrome, 0.022, 0.022, 0.15, s * (flanc(z, 0.79) + 0.012), 0.79, z, undefined);
    barre(e, M.divers, V(s * 0.74, 0.9, 0.7), V(s * 0.86, 0.95, 0.68), 0.035, 0.03, N); e.boite(paint, 0.17, 0.12, 0.1, s * 0.92, 0.97, 0.68, undefined, 0.04, 2).boite(M.chrome, 0.135, 0.088, 0.006, s * 0.92, 0.97, 0.629);
    const f = z => dessus(z, 0.5 + s * 0.12); barre(e, M.divers, V(s * 0.12 - 0.28, haut(0.96) + 0.004, 0.965), V(s * 0.24 - 0.02, haut(0.8) + 0.012, 0.8), 0.012, 0.012, 0x0c0d0e);
  }
  barre(e, M.divers, V(0, 1.4, -1.2), V(0, 1.55, -1.42), 0.008, 0.008, N, 5);
  // avant : phares, calandre, bouclier, antibrouillards, plaque
  const av = (y, x) => { let z = 1.86; while (z > 1.3 && (haut(z) < y || demi(z) < x)) z -= 0.005; return z; };
  for (const s of [-1, 1]) {
    const ry = s * 0.52; e.boite(M.divers, 0.33, 0.15, 0.1, s * 0.545, 0.655, 1.765, 0x101113, 0.045, 2); const der = e.lots.get(M.divers).at(-1); der.translate(-s * 0.545, 0, -1.765); der.rotateY(ry); der.translate(s * 0.545, 0, 1.765);
    for (const [dx, r] of [[-0.065, 0.052], [0.062, 0.045]]) { const c = V(dx * s, 0, 0.052).applyAxisAngle(V(0, 1, 0), ry); e.add(M.phare, new THREE.SphereGeometry(r, 14, 8).scale(1, 1, 0.5), s * 0.545 + c.x, 0.655, 1.765 + c.z, undefined, [0, ry, 0]).add(M.chrome, new THREE.TorusGeometry(r + 0.004, 0.006, 5, 18), s * 0.545 + c.x, 0.655, 1.765 + c.z, undefined, [0, ry, 0]); }
    e.boite(M.feu, 0.1, 0.022, 0.03, s * 0.59, 0.545, 1.79, 0xe88a1c, 0.008); e.lots.get(M.feu).at(-1).translate(0, 0, 0);
    e.tube(M.divers, 0.055, 0.04, s * 0.5, 0.385, 1.85, 0x0e0f10, [Math.PI / 2, 0, 0], 16).tube(M.phare, 0.036, 0.046, s * 0.5, 0.385, 1.852, undefined, [Math.PI / 2, 0, 0], 14);
    // arrière : feux hauts, réflecteurs, échappement
    e.boite(M.feu, 0.17, 0.27, 0.13, s * 0.612, 0.785, -1.83, 0xc0160f, 0.035, 2).boite(M.feu, 0.1, 0.05, 0.02, s * 0.612, 0.775, -1.892, 0xf1ece4, 0.012).boite(M.feu, 0.1, 0.04, 0.02, s * 0.612, 0.70, -1.892, 0xe88a1c, 0.012).boite(M.feu, 0.16, 0.03, 0.02, s * 0.5, 0.4, -1.88, 0xb0140f, 0.008);
  }
  e.boite(M.divers, 0.66, 0.12, 0.05, 0, 0.625, 1.85, 0x0c0d0e, 0.03, 2); for (const y of [0.595, 0.625, 0.655]) e.boite(M.chrome, 0.58, 0.008, 0.012, 0, y, 1.876, undefined, 0.003);
  e.tube(M.chrome, 0.038, 0.014, 0, 0.625, 1.884, undefined, [Math.PI / 2, 0, 0], 18);
  e.boite(M.divers, 1.2, 0.16, 0.1, 0, 0.31, 1.835, 0x202225, 0.045, 2).boite(M.divers, 0.62, 0.075, 0.03, 0, 0.315, 1.88, 0x08090a, 0.02, 2); e.boite(paint, 1.24, 0.12, 0.11, 0, 0.48, 1.835, undefined, 0.05, 2);
  e.boite(M.divers, 0.46, 0.1, 0.012, 0, 0.475, 1.897, 0xe9e6da, 0.004).boite(M.divers, 0.035, 0.1, 0.0125, -0.212, 0.475, 1.8975, 0x1f4fa0);
  for (let i = 0; i < 6; i++) if (i !== 2) e.boite(M.divers, 0.034, 0.056, 0.004, -0.125 + i * 0.06, 0.475, 1.903, 0x151515);
  e.boite(paint, 1.34, 0.17, 0.11, 0, 0.49, -1.84, undefined, 0.05, 2).boite(M.divers, 1.3, 0.15, 0.1, 0, 0.32, -1.84, 0x202225, 0.045, 2).boite(M.divers, 0.46, 0.1, 0.012, 0, 0.67, -1.866, 0xe7c23a, 0.004).boite(M.chrome, 0.5, 0.02, 0.03, 0, 0.745, -1.872, undefined, 0.008);
  for (let i = 0; i < 6; i++) if (i !== 2) e.boite(M.divers, 0.034, 0.056, 0.004, -0.15 + i * 0.06, 0.67, -1.872, 0x151515);
  e.tube(M.chrome, 0.028, 0.1, -0.42, 0.27, -1.87, undefined, [Math.PI / 2, 0, 0], 14).tube(M.divers, 0.022, 0.102, -0.42, 0.27, -1.871, 0x050505, [Math.PI / 2, 0, 0], 12);
  barre(e, M.divers, V(-0.02, 1.02, -1.685), V(0.26, 1.13, -1.6), 0.012, 0.012, 0x0c0d0e); e.boite(paint, 1.02, 0.022, 0.16, 0, 1.372, -1.42, undefined, 0.009);
  const g = e.groupe('auto'); for (const o of g.children) if (o.material === M.vitre) { o.castShadow = false; o.renderOrder = 1; } return g;
}
export function compter(o) { let t = 0, n = 0; o.traverseVisible(m => { if (m.isMesh) { n++; t += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; } }); return { triangles: Math.round(t), dessins: n }; }
