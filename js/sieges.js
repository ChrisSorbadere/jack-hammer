// T81 — Chaise, fauteuil de bureau et bureau construits par code, aux dimensions exactes des anciens modèles.
import * as THREE from 'three';
import { matieres, Etabli, barre, coussin, V } from './atelier-meubles.js';

export const CHAISE = { l: 0.383, h: 0.9, p: 0.383 }, FAUTEUIL = { l: 0.551, h: 1, p: 0.517 }, BUREAU = { l: 1.49, h: 0.78, p: 0.796 };
// teinte(matière, couleur) : la même matière avec une couleur par pièce (un seul dessin pour tout le bois, un autre pour tout le plastique)
const teinte = (m, c) => ({ m, c });
function bois(style) {
  const M = matieres(), v = style === 'vaisseau', b = v ? M.divers : M.bois;      // à bord du vaisseau : plastique clair et métal, pas de bois
  return { ...M, bois: b, brun: v ? 0x8d99a6 : 0xc2b3a1, CHENE: teinte(b, v ? 0x8d99a6 : 0xc2b3a1), CLAIR: teinte(b, v ? 0xb4bec8 : 0xe4d5c2), NOIR: teinte(M.divers, 0x1b1613), ACIER: teinte(M.divers, 0x25282c), LAITON: teinte(M.divers, 0xb98a3a) };
}

export function chaise(style) {
  const M = bois(style), { l, h, p } = CHAISE, e = new Etabli(), a = l / 2, b = p / 2, ya = 0.44;
  // pieds arrière cintrés, d'un seul tenant avec le dossier ; pieds avant fuselés
  for (const s of [-1, 1]) {
    const P = [V(s * (a - 0.02), 0, -b + 0.014), V(s * (a - 0.026), 0.24, -b + 0.04), V(s * (a - 0.028), ya, -b + 0.046), V(s * (a - 0.03), 0.66, -b + 0.034), V(s * (a - 0.034), h - 0.012, -b + 0.015)];
    for (let i = 0; i < 4; i++) barre(e, M.CHENE, P[i], P[i + 1].clone().lerp(P[i], -0.03), 0.03, 0.028);
    barre(e, M.CHENE, V(s * (a - 0.024), ya - 0.03, b - 0.026), V(s * (a - 0.017), 0, b - 0.017), 0.034, 0.034, undefined, 0, 0.72);
    barre(e, M.CHENE, V(s * (a - 0.03), ya - 0.05, -b + 0.05), V(s * (a - 0.03), ya - 0.05, b - 0.03), 0.018, 0.05); barre(e, M.CHENE, V(s * (a - 0.026), 0.17, -b + 0.04), V(s * (a - 0.024), 0.17, b - 0.024), 0.018, 0.018, undefined, 8);
  }
  for (const [z, y] of [[b - 0.03, ya - 0.05], [-b + 0.05, ya - 0.05]]) e.boite(M.CHENE, l - 0.06, 0.05, 0.018, 0, y, z);
  barre(e, M.CHENE, V(-a + 0.03, 0.17, 0), V(a - 0.03, 0.17, 0), 0.018, 0.018, undefined, 8);
  e.boite(M.CHENE, l - 0.012, 0.02, p - 0.05, 0, ya - 0.016, 0.02, undefined, 0.007); coussin(e, M.garni, 0x7a2a22, l - 0.026, 0.034, p - 0.062, 0, ya + 0.004, 0.02, null, 0.014, 0.014);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) e.add(M.garni, new THREE.OctahedronGeometry(0.0048), s * (l / 2 - 0.012), ya - 0.001, -0.13 + i * 0.036, 0xd8a24a);
  // traverses de dossier cintrées
  const courbe = (y, H, z, creux, ep) => {
    const f = new THREE.BoxGeometry(l - 0.05, H, ep, 10, 1, 1), q = f.attributes.position; for (let i = 0; i < q.count; i++) { const t = q.getX(i) / (l / 2); q.setZ(i, q.getZ(i) - creux * (1 - t * t)); if (y > 0.8 && q.getY(i) > 0) q.setY(i, q.getY(i) + 0.012 * (1 - t * t)); }
    f.computeVertexNormals(); e.add(M.bois, f, 0, y, z, M.brun);
  };
  courbe(h - 0.054, 0.084, -b + 0.026, 0.01, 0.02); courbe(0.7, 0.036, -b + 0.036, 0.008, 0.016); courbe(0.6, 0.036, -b + 0.042, 0.006, 0.016);
  return e.groupe('chaise');
}

export function fauteuil() {
  const M = { ...matieres(), ACIER: teinte(matieres().garni, 0x23262b) }, { l, h, p } = FAUTEUIL, e = new Etabli();
  for (let i = 0; i < 5; i++) {                                     // piètement étoile et roulettes doubles
    const t = i * Math.PI * 2 / 5 + Math.PI / 2, R = 0.225, x = Math.sin(t), z = Math.cos(t);
    barre(e, M.chrome, V(x * 0.03, 0.115, z * 0.03), V(x * R, 0.075, z * R), 0.042, 0.03, undefined, 0, 0.7);
    for (const s of [-1, 1]) e.tube(M.divers, 0.027, 0.018, x * R + z * s * 0.013, 0.027, z * R - x * s * 0.013, 0x17181a, [Math.PI / 2, 0, 0].map((v, k) => k === 0 ? 0 : k === 2 ? Math.PI / 2 : t), 12);
    e.tube(M.divers, 0.008, 0.03, x * R, 0.058, z * R, 0x2b2e31, null, 6);
  }
  e.tube(M.chrome, 0.03, 0.07, 0, 0.13, 0, undefined, null, 14).tube(M.divers, 0.026, 0.14, 0, 0.21, 0, 0x1a1b1d, null, 14).tube(M.chrome, 0.014, 0.17, 0, 0.33, 0, undefined, null, 12);
  e.boite(M.divers, 0.2, 0.035, 0.24, 0, 0.405, 0, 0x1d1f22, 0.01); barre(e, M.divers, V(0.08, 0.4, 0.05), V(0.2, 0.395, 0.05), 0.012, 0.012, 0x2b2e31, 6);
  e.boite(M.divers, 0.45, 0.026, 0.43, 0, 0.432, 0.03, 0x17181a, 0.012); coussin(e, M.garni, 0x3a3f47, 0.46, 0.066, 0.445, 0, 0.47, 0.035, null, 0.018, 0.03);
  barre(e, M.divers, V(0, 0.415, -0.1), V(0, 0.44, -0.225), 0.06, 0.018, 0x1d1f22); barre(e, M.divers, V(0, 0.435, -0.222), V(0, 0.75, -0.235), 0.06, 0.018, 0x1d1f22);
  const dos = (m, L, H, P, z, r, creux) => { const o = new Etabli(); o.boite(m, L, H, P, 0, 0, 0, undefined, r, 2); const g = o.lots.get(m.m ?? m)[0], q = g.attributes.position; for (let i = 0; i < q.count; i++) { const X = q.getX(i) / L, Y = q.getY(i) / H; q.setZ(i, q.getZ(i) + creux * (4 * X * X) - 0.05 * Y * Y + 0.018 * Math.cos(Y * 7)); q.setX(i, q.getX(i) * (1 - 0.18 * Math.max(0, Y))); } g.computeVertexNormals(); e.add(m, g, 0, 0.765, z); };
  dos(teinte(M.garni, 0x3a3f47), 0.42, 0.45, 0.05, -0.2, 0.024, 0.03); dos(M.ACIER, 0.4, 0.43, 0.014, -0.232, 0.006, 0.03);
  for (const s of [-1, 1]) { const x = s * (l / 2 - 0.03); barre(e, M.divers, V(s * 0.17, 0.425, 0.02), V(x, 0.44, 0.02), 0.045, 0.014, 0x1d1f22); barre(e, M.divers, V(x, 0.432, 0.02), V(x, 0.655, 0.02), 0.045, 0.018, 0x1d1f22); e.boite(M.divers, 0.06, 0.028, 0.25, x, 0.668, 0.03, 0x222427, 0.013, 2); }
  return e.groupe('fauteuil');
}

export function bureau(style) {
  const M = bois(style), { l, h, p } = BUREAU, e = new Etabli(), a = l / 2, b = p / 2, t = 0.034, ht = h - t;
  e.boite(M.CLAIR, l, t, p, 0, h - t / 2, 0, undefined, 0.008, 2);
  { const u = e.lots.get(M.bois)[0].attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); }      // fil du bois dans la longueur
  e.boite(M.NOIR, l - 0.03, 0.012, p - 0.03, 0, ht - 0.006, 0);
  // piètement en acier noir : deux cadres et une poutre
  for (const x of [a - 0.05]) { for (const z of [-b + 0.06, b - 0.06]) e.boite(M.ACIER, 0.04, ht - 0.02, 0.04, x, (ht - 0.012) / 2, z, undefined, 0.005); e.boite(M.ACIER, 0.04, 0.03, p - 0.14, x, 0.06, 0, undefined, 0.005).boite(M.ACIER, 0.04, 0.03, p - 0.14, x, ht - 0.03, 0); for (const z of [-b + 0.06, b - 0.06]) e.tube(M.divers, 0.026, 0.012, x, 0.006, z, 0x0f1011, null, 12); }
  e.boite(M.ACIER, l - 0.5, 0.03, 0.04, 0.2, ht - 0.03, -b + 0.08); e.boite(M.CHENE, l - 0.52, 0.36, 0.016, 0.2, ht - 0.2, -b + 0.05);
  // caisson à trois tiroirs, face vers l'utilisateur (+Z)
  const cx = -a + 0.24, cl = 0.42, cp = p - 0.1, ch = ht - 0.05;
  e.boite(M.NOIR, cl - 0.03, 0.05, cp - 0.05, cx, 0.025, 0).boite(M.CHENE, cl, ch, cp - 0.02, cx, 0.045 + ch / 2 - 0.01, -0.01);
  let y = 0.055; for (const H of [0.29, 0.18, 0.155]) {
    e.boite(M.CLAIR, cl - 0.012, H - 0.01, 0.02, cx, y + H / 2, cp / 2 - 0.008, undefined, 0.005).boite(M.ACIER, 0.16, 0.012, 0.012, cx, y + H - 0.05, cp / 2 + 0.026, undefined, 0.004);
    for (const s of [-1, 1]) e.boite(M.ACIER, 0.012, 0.012, 0.026, cx + s * 0.07, y + H - 0.05, cp / 2 + 0.013); y += H;
  }
  e.tube(M.LAITON, 0.009, 0.005, cx + 0.16, y - 0.05, cp / 2 + 0.004, undefined, [Math.PI / 2, 0, 0], 10);
  e.tube(M.divers, 0.032, 0.004, a - 0.2, h - 0.0015, -b + 0.1, 0x1a1b1d, null, 16);                               // passe-câbles
  return e.groupe('bureau');
}

