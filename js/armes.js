// Armes de Jack (T66) : pistolet, rayon réducteur, canon cryogénique, mitrailleuse, lance-roquettes, fusil à pompe,
// construits par code d'après les planches de Chris (aucun fichier à charger).
//   const a = creerArme('pistol', { mains, env, teinte }) ; a.racine : canon vers -Z, origine en haut de la poignée ;
//   a.maj(dt, { tir, recul, pompe }) à chaque image ; a.bouche : point de sortie du canon.
// Chaque arme est décrite dans les pixels de la vue de profil de sa planche (x, y vers le bas), largeurs comprises ;
// `ech` = mètres par pixel. `cote` -1 : côté gauche de l'arme, celui que Jack voit.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/addons/geometries/RoundedBoxGeometry.js';
import { tour, alea, semer, toile, fusionner, mainGantee, MAINS } from './atelier.js';

// --- Textures communes (dessinées une seule fois) ---
let tex = null;
const ETIQUETTES = { danger: [0, 0, 256, 96], eclair: [256, 0, 96, 96], trefle: [352, 0, 96, 96], bandes: [0, 96, 512, 64], cadran: [0, 160, 128, 128], jauge: [128, 160, 160, 80], chiffres: [288, 160, 160, 80], viseur: [128, 240, 144, 144], rouge: [272, 240, 96, 48], trous: [272, 288, 224, 64] };
function textures() {
  if (tex) return tex;
  semer(11);
  const N = 512, eclats = [], traits = [], taches = [];
  for (let i = 0; i < 90; i++) eclats.push([alea() * N, alea() * N, 0.6 + alea() ** 3 * 5]);
  for (let i = 0; i < 130; i++) traits.push([alea() * N, alea() * N, (alea() - 0.5) * 90, (alea() - 0.5) * 24, 0.4 + alea() * 0.9]);
  for (let i = 0; i < 140; i++) taches.push([alea() * N, alea() * N, 14 + alea() * 70, 8 + alea() * 34, alea()]);
  const usure = (x, plein, trait) => {
    x.fillStyle = plein; for (const [a, b, r] of eclats) { x.beginPath(); x.ellipse(a, b, r * 1.5, r, a, 0, 7); x.fill(); }
    x.strokeStyle = trait; for (const [a, b, dx, dy, l] of traits) { x.lineWidth = l; x.beginPath(); x.moveTo(a, b); x.lineTo(a + dx, b + dy); x.stroke(); }
  };
  const grain = toile(N, N, x => {
    x.fillStyle = '#c4c4c4'; x.fillRect(0, 0, N, N);
    for (const [a, b, w, h, k] of taches) { x.fillStyle = k < 0.55 ? `rgba(40,34,28,${0.05 + k * 0.12})` : `rgba(255,255,255,${(k - 0.5) * 0.12})`; x.beginPath(); x.ellipse(a, b, w, h, a, 0, 7); x.fill(); }
    usure(x, 'rgba(255,255,255,.75)', 'rgba(255,255,255,.4)');
  });
  const relief = toile(N, N, x => {                       // G : rugosité, B : métal
    x.fillStyle = 'rgb(255,190,235)'; x.fillRect(0, 0, N, N);
    for (const [a, b, w, h, k] of taches) { x.fillStyle = `rgba(255,${k < 0.5 ? 130 : 250},235,.22)`; x.beginPath(); x.ellipse(a, b, w, h, a, 0, 7); x.fill(); }
    usure(x, 'rgb(255,110,255)', 'rgba(255,120,255,.7)');
  }, false);
  const quadrille = toile(64, 64, x => {
    x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#e8e8e8';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.save(); x.translate(i * 16 + 8, j * 16 + 8); x.rotate(Math.PI / 4); x.fillRect(-4, -4, 8, 8); x.restore(); }
  });
  quadrille.repeat.set(9, 9);
  const fluide = toile(128, 128, x => {                   // liquide lumineux : bulles et volutes
    x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 26; i++) { const a = alea() * 128, b = alea() * 128, r = 8 + alea() * 26, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    x.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(alea() * 128, alea() * 128, 0.5 + alea() * 1.6, 0, 7); x.fill(); }
  });
  const planche = toile(512, 384, x => {
    x.clearRect(0, 0, 512, 384);
    const cadre = (n, fond, r = 6) => { const [a, b, w, h] = ETIQUETTES[n]; x.fillStyle = fond; x.beginPath(); x.roundRect(a + 1, b + 1, w - 2, h - 2, r); x.fill(); return [a, b, w, h]; };
    const J = '#e0a21a', NOIR = '#17171a';
    const triangle = (a, b, t) => { x.fillStyle = NOIR; x.beginPath(); x.moveTo(a, b - t); x.lineTo(a + t, b + t * 0.8); x.lineTo(a - t, b + t * 0.8); x.closePath(); x.fill(); x.fillStyle = J; x.beginPath(); x.moveTo(a, b - t * 0.7); x.lineTo(a + t * 0.74, b + t * 0.64); x.lineTo(a - t * 0.74, b + t * 0.64); x.closePath(); x.fill(); };
    const eclair = (a, b, t) => { x.fillStyle = NOIR; x.beginPath(); for (const [p, q] of [[0.1, -0.5], [-0.25, 0.12], [0, 0.12], [-0.1, 0.55], [0.26, -0.06], [0.02, -0.06]]) x.lineTo(a + p * t, b + q * t); x.fill(); };
    x.textAlign = 'center'; x.textBaseline = 'middle';
    cadre('danger', J); triangle(46, 50, 32); eclair(46, 56, 42); x.fillStyle = NOIR; x.font = '900 40px Impact, "Arial Narrow Bold", sans-serif'; x.fillText('ATTENTION', 162, 34, 160); x.font = '700 26px Impact, "Arial Narrow Bold", sans-serif'; x.fillText('SOUFFLE ARRIÈRE', 162, 70, 160);
    triangle(304, 52, 44); eclair(304, 60, 58);
    triangle(400, 52, 44); x.fillStyle = NOIR; for (let i = 0; i < 3; i++) { const f = i * 2.0944 - 1.5708; x.beginPath(); x.moveTo(400, 62); x.arc(400, 62, 18, f - 0.52, f + 0.52); x.fill(); } x.fillStyle = J; x.beginPath(); x.arc(400, 62, 5, 0, 7); x.fill();
    { const [a, b, w, h] = ETIQUETTES.bandes; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.fillStyle = NOIR; x.fillRect(a, b, w, h); x.fillStyle = J; for (let i = -2; i < 12; i++) { x.beginPath(); x.moveTo(i * 56, b + h); x.lineTo(i * 56 + 28, b + h); x.lineTo(i * 56 + 76, b); x.lineTo(i * 56 + 48, b); x.fill(); } x.restore(); }
    { x.fillStyle = '#8a6a30'; x.beginPath(); x.arc(64, 224, 62, 0, 7); x.fill(); x.fillStyle = '#ece6d2'; x.beginPath(); x.arc(64, 224, 51, 0, 7); x.fill(); x.strokeStyle = NOIR; x.lineWidth = 4; for (let i = 0; i <= 8; i++) { const f = 2.4 + i * 0.56; x.beginPath(); x.moveTo(64 + Math.cos(f) * 36, 224 + Math.sin(f) * 36); x.lineTo(64 + Math.cos(f) * 46, 224 + Math.sin(f) * 46); x.stroke(); } x.strokeStyle = '#c02818'; x.lineWidth = 9; x.beginPath(); x.arc(64, 224, 41, 0.0, 0.72); x.stroke(); x.strokeStyle = NOIR; x.lineWidth = 6; x.beginPath(); x.moveTo(56, 236); x.lineTo(88, 196); x.stroke(); }
    { const [a, b, w, h] = cadre('jauge', '#061820'); x.fillStyle = '#5fe0ff'; for (let i = 0; i < 8; i++) x.fillRect(a + 12 + i * 17.5, b + 14, 11, h - 28); }
    { const [a, b, w, h] = cadre('chiffres', '#04140a'); x.fillStyle = '#5dff7a'; x.font = '700 58px ui-monospace, "DejaVu Sans Mono", monospace'; x.fillText('088', a + w / 2, b + h / 2 + 3); }
    { const [a, b, w, h] = cadre('viseur', '#04242a'); x.strokeStyle = '#59e6e0'; x.lineWidth = 3; for (const r of [20, 42]) { x.beginPath(); x.arc(a + w / 2, b + h / 2, r, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(a + w / 2, b + 12); x.lineTo(a + w / 2, b + h - 12); x.moveTo(a + 12, b + h / 2); x.lineTo(a + w - 12, b + h / 2); x.stroke(); x.fillStyle = '#ff6a4a'; x.fillRect(a + 92, b + 44, 11, 11); }
    { const [a, b, w, h] = cadre('rouge', '#5a0f0a'); x.fillStyle = '#ff4a30'; for (let i = 0; i < 4; i++) x.fillRect(a + 10 + i * 20, b + 10, 13, h - 20); }
    { const [a, b, w, h] = cadre('trous', '#26282b'); x.fillStyle = '#0a0a0b'; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { x.beginPath(); x.arc(a + 22 + i * 36, b + 18 + j * 28, 8, 0, 7); x.fill(); } }
  });
  planche.wrapS = planche.wrapT = THREE.ClampToEdgeWrapping;
  return tex = { grain, relief, quadrille, fluide, planche };
}

function materiaux(env, teinte) {
  const t = textures(), mats = {};
  const M = (nom, color, metalness, roughness, plus = {}) => {
    const m = mats[nom] = new THREE.MeshStandardMaterial({ color, metalness, roughness, map: t.grain, roughnessMap: t.relief, metalnessMap: t.relief, envMap: env, envMapIntensity: 0.95 * teinte, ...plus });
    m.color.multiplyScalar(teinte * 1.25); m.userData.grain = true;
  };
  M('sombre', 0x50565e, 0.8, 0.55); M('acier', 0x8b9199, 0.95, 0.5); M('clair', 0xc3c8ce, 1, 0.36); M('polymere', 0x303337, 0.1, 0.85);
  M('kaki', 0x6d7050, 0.35, 0.75); M('laiton', 0xcf9a3c, 1, 0.34); M('cuivre', 0x9a5f3c, 0.95, 0.5); M('brun', 0x54392a, 0.05, 0.85);
  M('rouge', 0xa5281c, 0.2, 0.6); M('balle', 0xb4633a, 1, 0.4); M('grip', 0x3a3d41, 0, 0.9, { map: t.quadrille, roughnessMap: null, metalnessMap: null });
  for (const [n, c] of Object.entries(MAINS)) { const m = mats[n] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, envMap: env, envMapIntensity: 0.9 * teinte }); m.color.multiplyScalar(teinte); }
  const B = (nom, color, plus = {}) => { mats[nom] = new THREE.MeshBasicMaterial({ color, ...plus }); };
  B('noir', 0x050506); B('point', 0xdfe8d8);
  B('vert', 0x49ff52, { map: t.fluide }); B('bleu', 0x5cc4ff, { map: t.fluide }); mats.vert.userData.grain = mats.bleu.userData.grain = true;
  // étiquettes : éclairées comme le reste (`ecran` : allumé tout seul)
  mats.etiquette = new THREE.MeshStandardMaterial({ map: t.planche, roughness: 0.6, transparent: true, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  mats.etiquette.color.setScalar(teinte * 1.1);
  B('ecran', 0xffffff, { map: t.planche, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  mats.verre = new THREE.MeshStandardMaterial({ color: 0x1a1d20, metalness: 0, roughness: 0.08, transparent: true, opacity: 0.16, depthWrite: false, envMap: env, envMapIntensity: 1.3 });
  return mats;
}

// Établi : pièces placées en pixels de la planche. ox, oy : origine (haut de la poignée) ; sens : 1 si le canon est à droite
function etabli(mat, { ox, oy, sens, ech, fin }) {
  const racine = new THREE.Group(), pieces = {}; racine.scale.setScalar(ech);
  const A = px => (px - ox) * sens, Y = py => oy - py, seg = n => Math.max(6, Math.round(n * (fin ? 1 : 0.5)));
  const pose = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat[m]); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
  const e = {
    racine, pieces, pose, A, Y, seg,
    piece(nom) { const g = new THREE.Group(); g.name = nom; racine.add(g); return pieces[nom] = g; },
    // pavé entre deux abscisses et deux hauteurs ; l : largeur ; o.x : décalage latéral ; o.r : arrondi ; o.i : inclinaison
    pave(p, m, x0, x1, y0, y1, l, { x = 0, r = 3, i = 0 } = {}) {
      const long = Math.abs(x1 - x0), haut = Math.abs(y1 - y0);
      return pose(p, new RoundedBoxGeometry(l, haut, long, 1, Math.min(r, l * 0.45, haut * 0.45, long * 0.45)), m, x, Y((y0 + y1) / 2), -A((x0 + x1) / 2), i);
    },
    // pièce ronde autour de l'axe du canon : [[abscisse, rayon], …], fermée sur l'axe (ou `creux` : contour complet)
    rond(p, m, prof, { y, x = 0, n = 28, creux = false } = {}) {
      let c = prof.map(([px, r]) => [r, A(px)]);
      if (!creux) c = [[0, c[0][1]], ...c, [0, c.at(-1)[1]]];
      let aire = 0; c.forEach(([r, a], k) => { const [r2, a2] = c[(k + 1) % c.length]; aire += r * a2 - r2 * a; });
      if (aire < 0) c.reverse();
      return pose(p, tour(c, 0, Math.PI * 2, seg(n)), m, x, Y(y), 0, -Math.PI / 2);
    },
    // silhouette découpée dans une plaque d'épaisseur l
    plaque(p, m, pts, l, { x = 0, trous = [], b = 2.5 } = {}) {
      const V = q => q.map(([a, c]) => new THREE.Vector2(A(a), Y(c))), f = new THREE.Shape(V(pts));
      for (const t of trous) f.holes.push(new THREE.Path(V(t)));
      const g = new THREE.ExtrudeGeometry(f, { depth: l - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 6 });
      g.translate(0, 0, -(l - 2 * b) / 2);
      return pose(p, g, m, x, 0, 0, 0, Math.PI / 2);
    },
    // tube souple passant par des points [abscisse, hauteur, côté]
    tige(p, m, pts, r, n = 24) { return pose(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([a, c, x = 0]) => new THREE.Vector3(x, Y(c), -A(a))), false, 'catmullrom', 0.3), seg(n), r, seg(10)), m); },
    vis(p, a, c, x, r = 4, m = 'acier') { for (const s of x === 0 ? [0] : [1, -1]) { pose(p, new THREE.CylinderGeometry(r, r, 3, seg(12)), m, s * x, Y(c), -A(a), 0, 0, Math.PI / 2); } },
    // étiquette : face 'gauche', 'dessus' ou 'arriere' ; l × h en pixels
    etiquette(p, nom, a, c, x, l, h, face = 'gauche', { ecran = false, i = 0 } = {}) {
      const g = new THREE.PlaneGeometry(l, h), [u, v, w, k] = ETIQUETTES[nom], uv = g.attributes.uv;
      for (let q = 0; q < 4; q++) uv.setXY(q, (u + uv.getX(q) * w) / 512, 1 - (v + (1 - uv.getY(q)) * k) / 384);
      const o = pose(p, g, ecran ? 'ecran' : 'etiquette', x, Y(c), -A(a));
      if (face === 'gauche') o.rotation.y = -Math.PI / 2; else if (face === 'droite') o.rotation.y = Math.PI / 2; else if (face === 'dessus') { o.rotation.order = 'YXZ'; o.rotation.y = -Math.PI / 2; o.rotation.x = -Math.PI / 2; } else o.rotation.x = -i;
      return o;
    },
    rail(p, x0, x1, y, l, pas = 9) { e.pave(p, 'sombre', x0, x1, y - 4, y + 6, l, { r: 1 }); for (let a = Math.min(x0, x1) + pas / 2; a < Math.max(x0, x1) - pas / 3; a += pas) e.pave(p, 'sombre', a, a + pas * 0.55, y - 9, y - 3, l * 1.05, { r: 1 }); },
    // main droite sur une poignée (centre, inclinaison du haut vers l'avant) ; main gauche : sur poignée avant, ou sous un garde-main
    main(p, a, c, { cote = 1, incline = 0, R = 0.02, dessous = false, index = false, x = 0 } = {}) {
      const g = mainGantee(mat, { cote, R, index, pouce: dessous ? 0.052 : 0.046, bras: dessous ? [0.35, 0, 1.0] : [0.15, 0, -cote * 0.3] }), b = new THREE.Matrix4();
      if (dessous) b.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-0.77, -0.64, 0), new THREE.Vector3(-0.64, 0.77, 0));
      else b.makeBasis(new THREE.Vector3(0, -cote, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-cote, 0, 0));
      const h = new THREE.Group(); g.setRotationFromMatrix(b); h.add(g); h.rotation.x = incline; h.scale.setScalar(1 / ech); h.position.set(x, Y(c), -A(a)); p.add(h);
      return h;
    },
  };
  return e;
}

// Poignée-pistolet : du haut (x0..x1, y) vers le bas, décalée de `d` vers l'arrière
function poignee(e, p, m, x0, x1, y0, y1, d, l, grip = 'grip') {
  e.plaque(p, m, [[x0, y0], [x1, y0], [x1 + d * 0.55, (y0 + y1) / 2], [x1 + d, y1 - 6], [x0 + d, y1], [x0 + d * 0.5, (y0 + y1) / 2]], l, { b: 4 });
  if (grip) for (const c of [-1, 1]) e.plaque(p, grip, [[x0 + d * 0.12 + 5, y0 + 14], [x1 + d * 0.12 - 5, y0 + 14], [x1 + d * 0.9 - 6, y1 - 16], [x0 + d * 0.9 + 6, y1 - 14]], 4, { x: c * (l / 2 + 0.5), b: 1.2 });
}
// Pontet et détente
function pontet(e, p, m, x0, x1, y0, y1, l, det) {
  e.tige(p, m, [[x0, y0], [x0, y1 - 8], [x0 + (x1 - x0) * 0.25, y1], [x0 + (x1 - x0) * 0.75, y1], [x1, y1 - 8], [x1, y0]], l, 20);
  e.tige(p, 'clair', [[det, y0], [det + 3, (y0 + y1) / 2 - 4], [det - 1, y1 - 12]], l * 0.8, 8);
}

const ARMES = {
  pistol: {
    ox: 265, oy: 235, sens: 1, ech: 0.00043,
    construire(e, mains) {
      const c = e.piece('corps'), g = e.piece('glissiere');
      // glissière : fenêtre d'éjection ouverte sur la chambre
      const L = 58;
      e.plaque(g, 'sombre', [[143, 196], [150, 150], [160, 140], [322, 140], [322, 172], [403, 172], [403, 140], [628, 140], [637, 150], [637, 196]], L, { b: 5 });
      for (let k = 0; k < 9; k++) for (const s of [-1, 1]) e.plaque(g, 'polymere', [[212 + k * 11, 150], [216 + k * 11, 150], [206 + k * 11, 192], [202 + k * 11, 192]], 2, { x: s * L / 2, b: 0 });
      for (let k = 0; k < 6; k++) for (const s of [-1, 1]) e.plaque(g, 'polymere', [[512 + k * 9, 148], [516 + k * 9, 148], [524 + k * 9, 182], [520 + k * 9, 182]], 2, { x: s * L / 2, b: 0 });
      e.pave(g, 'polymere', 166, 214, 126, 142, 46); for (const s of [-1, 1]) { e.pave(g, 'polymere', 166, 184, 114, 128, 16, { x: s * 14 }); e.pose(g, new THREE.CircleGeometry(3.2, 10), 'point', s * 14, e.Y(121), -e.A(165.5)); }
      e.plaque(g, 'polymere', [[592, 142], [598, 124], [614, 124], [624, 142]], 12, { b: 1 });
      e.vis(g, 184, 166, L / 2 + 2, 13, 'polymere'); e.pave(g, 'polymere', 184, 214, 161, 171, 5, { x: -L / 2 - 4 });
      // carcasse, canon, tige
      e.rond(c, 'clair', [[300, 21], [640, 21]], { y: 166 }); e.rond(c, 'acier', [[632, 24], [642, 22]], { y: 168 }); e.rond(c, 'noir', [[641, 12], [643, 12]], { y: 168 });
      e.pave(c, 'clair', 324, 401, 149, 176, 42);
      e.plaque(c, 'sombre', [[120, 212], [150, 196], [632, 196], [632, 230], [440, 236], [405, 240], [280, 240], [150, 246], [96, 238], [84, 222], [96, 218]], 48, { b: 4 });
      e.plaque(c, 'polymere', [[150, 160], [142, 150], [122, 152], [120, 166], [134, 172], [138, 200], [156, 200]], 16, { b: 2 });       // chien
      e.vis(c, 361, 214, 25, 8, 'laiton');
      pontet(e, c, 'sombre', 284, 404, 236, 318, 7, 334);
      e.plaque(c, 'sombre', [[150, 236], [272, 236], [262, 300], [240, 400], [232, 458], [96, 448], [104, 380], [146, 300]], 46, { b: 6 });
      for (const s of [-1, 1]) { e.plaque(c, 'grip', [[176, 228], [262, 226], [250, 300], [222, 440], [112, 432], [122, 380], [158, 300]], 9, { x: s * 26, b: 3 }); }
      e.vis(c, 216, 250, 31, 8); e.vis(c, 162, 418, 31, 8);
      e.pave(c, 'polymere', 104, 234, 456, 476, 52, { i: 0.06 });
      // lampe sous le canon
      e.pave(c, 'polymere', 432, 548, 236, 304, 46, { r: 8 }); e.pave(c, 'polymere', 406, 434, 268, 288, 20);
      e.rond(c, 'polymere', [[546, 27], [566, 27], [568, 30], [596, 30]], { y: 276 }); e.rond(c, 'laiton', [[574, 31], [579, 31]], { y: 276 }); e.rond(c, 'clair', [[590, 24], [597, 24]], { y: 276 });
      e.vis(c, 512, 250, 23, 8); e.pave(c, 'sombre', 460, 530, 274, 286, 50, { r: 4 });
      if (mains) e.main(c, 192, 344, { incline: -0.25, R: 0.024, index: true });
      return { bouche: [650, 168], maj: (dt, o) => { g.position.z = Math.min(1, o.recul * 2.2) * 62; } };
    },
  },

  shrinker: {
    ox: 262, oy: 236, sens: 1, ech: 0.00125,
    construire(e, mains) {
      const c = e.piece('corps'), b = e.piece('bobine'), k = e.piece('cristal'), AX = 183;
      // carter à pans coupés
      e.plaque(c, 'acier', [[244, 160], [266, 136], [392, 136], [410, 154], [410, 214], [392, 238], [270, 240], [244, 214]], 84, { b: 12 });
      e.plaque(c, 'sombre', [[272, 124], [386, 124], [394, 138], [264, 138]], 52, { b: 3 }); for (let i = 0; i < 9; i++) e.pave(c, 'polymere', 290 + i * 10, 295 + i * 10, 118, 126, 34, { r: 1 });
      for (const s of [-24, 24]) e.etiquette(c, 'bandes', 330, 135.6, s * 1.32, 112, 13, 'dessus');
      e.etiquette(c, 'bandes', 330, 150, -42.6, 120, 13); e.etiquette(c, 'trefle', 392, 184, -42.6, 24, 24); e.etiquette(c, 'chiffres', 352, 182, -46, 44, 22, 'gauche', { ecran: true }); e.pave(c, 'sombre', 326, 378, 168, 196, 4, { x: -43 });
      e.pose(c, new THREE.CylinderGeometry(22, 24, 8, e.seg(28)), 'laiton', -44, e.Y(186), -e.A(282), 0, 0, Math.PI / 2); e.etiquette(c, 'cadran', 282, 186, -48.4, 40, 40);
      for (const [a, y] of [[256, 158], [400, 158], [400, 226], [262, 226]]) e.vis(c, a, y, 42, 4);
      // câbles de cuivre
      for (const d of [0, 16]) e.tige(c, 'cuivre', [[318 + d, 200, -42], [320 + d, 206, -52], [330 + d, 222, -52], [352 + d, 224, -44]], 3.6);
      e.tige(c, 'rouge', [[268, 208, -42], [284, 222, -48], [322, 230, -44]], 3.4);
      e.pave(c, 'sombre', 332, 408, 208, 242, 74, { r: 6 }); e.rond(c, 'acier', [[336, 15], [340, 18], [402, 18], [406, 15]], { y: 262 }); for (const a of [346, 392]) e.rond(c, 'laiton', [[a, 19], [a + 7, 19]], { y: 262 });
      // cellule d'énergie, à l'arrière
      e.rond(c, 'sombre', [[104, 30], [108, 38], [130, 38], [134, 34]], { y: AX }); e.rond(c, 'laiton', [[126, 39], [133, 39]], { y: AX }); e.rond(c, 'laiton', [[204, 39], [212, 39]], { y: AX });
      e.rond(c, 'sombre', [[202, 34], [206, 38], [232, 38], [238, 30], [248, 30]], { y: AX }); e.rond(c, 'vert', [[133, 30], [204, 30]], { y: AX }); e.rond(c, 'verre', [[133, 34], [204, 34]], { y: AX });
      e.etiquette(c, 'trefle', 168, 182, -35, 34, 34); for (const f of [0.6, 2.54, 3.9, 5.5]) e.tige(c, 'sombre', [[130, AX - Math.sin(f) * 36, Math.cos(f) * 36], [206, AX - Math.sin(f) * 36, Math.cos(f) * 36]], 3.4, 4);
      e.tige(c, 'brun', [[136, 148], [140, 136], [198, 136], [202, 148]], 5);
      // voyant
      e.pose(c, new THREE.CylinderGeometry(11, 13, 12, e.seg(16)), 'laiton', 0, e.Y(150), -e.A(246), 0.45); e.pose(c, new THREE.CapsuleGeometry(9, 14, 4, e.seg(14)), 'vert', 0, e.Y(136), -e.A(240), 0.45);
      // crosse, poignée, pontet
      e.plaque(c, 'polymere', [[76, 158], [104, 158], [106, 240], [96, 258], [78, 258]], 44, { b: 6 }); e.plaque(c, 'sombre', [[100, 218], [150, 218], [128, 250], [100, 250]], 26, { trous: [[[108, 226], [134, 226], [120, 242], [108, 242]]], b: 2 });
      poignee(e, c, 'sombre', 216, 268, 230, 342, -24, 34, 'brun'); e.tige(c, 'sombre', [[282, 238], [330, 246], [316, 300], [300, 334], [240, 340], [206, 334]], 7); e.tige(c, 'clair', [[292, 240], [296, 254], [290, 268]], 4.5, 8);
      // bobine sous verre
      e.rond(c, 'sombre', [[410, 30], [414, 40], [438, 40], [442, 34]], { y: AX }); e.rond(c, 'sombre', [[546, 34], [550, 40], [574, 40], [580, 28], [584, 20]], { y: AX });
      class Spire extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const f = t * Math.PI * 18; return o.set(Math.cos(f) * 19, e.Y(AX) + Math.sin(f) * 19, -e.A(446 + t * 98)); } }
      e.pose(b, new THREE.TubeGeometry(new Spire(), e.seg(150), 4.2, e.seg(8)), 'vert'); e.rond(b, 'vert', [[440, 6], [550, 6]], { y: AX, n: 10 }); e.rond(c, 'verre', [[440, 31], [550, 31]], { y: AX });
      for (const f of [0.78, 2.36, 3.93, 5.5]) e.tige(c, 'acier', [[436, AX - Math.sin(f) * 35, Math.cos(f) * 35], [554, AX - Math.sin(f) * 35, Math.cos(f) * 35]], 3.6, 4);
      for (const a of [426, 562]) for (let q = 0; q < 6; q++) { const f = q * Math.PI / 3; e.pose(c, new THREE.BoxGeometry(10, 8, 18), 'acier', Math.cos(f) * 40, e.Y(AX) + Math.sin(f) * 40, -e.A(a), 0, 0, f - Math.PI / 2); }
      // garde-main, col de cuivre, parabole
      e.pave(c, 'brun', 436, 540, 228, 256, 36, { r: 9 }); for (let i = 0; i < 7; i++) e.pave(c, 'polymere', 446 + i * 13, 452 + i * 13, 230, 258, 38, { r: 2 }); e.pave(c, 'laiton', 424, 438, 226, 256, 34); e.pave(c, 'laiton', 538, 552, 226, 256, 34); e.tige(c, 'cuivre', [[552, 242], [580, 242], [596, 232], [597, 200]], 4.5);
      for (let i = 0; i < 6; i++) e.rond(c, 'cuivre', [[584 + i * 6, 19], [586 + i * 6, 22], [589 + i * 6, 19]], { y: AX, n: 20 });
      e.rond(c, 'sombre', [[618, 20], [622, 27], [632, 27]], { y: AX });
      e.rond(c, 'clair', [[630, 14], [640, 34], [655, 50], [676, 62], [680, 62], [680, 59], [660, 46], [645, 30], [640, 8]], { y: AX, creux: true, n: 36 });
      for (let q = 0; q < 4; q++) { const f = q * Math.PI / 2; e.tige(c, 'laiton', [[628, AX - Math.sin(f) * 28, Math.cos(f) * 28], [646, AX - Math.sin(f) * 46, Math.cos(f) * 46], [668, AX - Math.sin(f) * 62, Math.cos(f) * 62], [680, AX - Math.sin(f) * 65, Math.cos(f) * 65]], 3, 10); }
      e.rond(k, 'laiton', [[640, 10], [672, 9]], { y: AX }); const cr = e.pose(k, new THREE.OctahedronGeometry(15, 0), 'vert', 0, e.Y(AX), -e.A(690)); cr.scale.z = 1.7;
      if (mains) { e.main(c, 232, 282, { incline: -0.22, R: 0.021, index: true }); e.main(c, 488, 243, { cote: -1, dessous: true, R: 0.022 }); }
      let t = 0, force = 0;
      return { bouche: [712, AX], maj(dt, o, mat) {
        t += dt; force = Math.max(o.recul > 0.3 ? 1 : 0, force - dt * 2.5);
        mat.vert.color.setRGB(0.1, 1, 0.12).multiplyScalar(0.62 + 0.1 * Math.sin(t * 3) + 0.8 * force);
      } };
    },
  },

  cryo: {
    ox: 252, oy: 256, sens: 1, ech: 0.0013,
    construire(e, mains) {
      const c = e.piece('corps'), f = e.piece('reservoir'), AX = 210;
      e.plaque(c, 'acier', [[190, 182], [214, 182], [240, 158], [340, 158], [368, 186], [372, 244], [340, 262], [214, 258], [190, 236]], 78, { b: 9 });
      e.pave(c, 'sombre', 252, 336, 150, 162, 58, { r: 4 });
      e.plaque(c, 'sombre', [[206, 190], [236, 160], [240, 168], [212, 198]], 56, { b: 2 }); const ec = e.etiquette(c, 'jauge', 219, 174, 0, 40, 26, 'arriere', { ecran: true, i: 0.82 }); ec.position.z += 4; ec.position.y += 4;
      e.etiquette(c, 'jauge', 324, 210, -44, 44, 22, 'gauche', { ecran: true }); e.pave(c, 'sombre', 298, 350, 196, 224, 5, { x: -41 }); e.etiquette(c, 'eclair', 234, 212, -39.6, 26, 26);
      const cadran = (a, x) => { e.pose(c, new THREE.CylinderGeometry(15, 16, 10, e.seg(24)), 'laiton', x, e.Y(147), -e.A(a)); const d = e.etiquette(c, 'cadran', a, 141.4, x, 27, 27, 'dessus'); d.rotation.y = 0; };
      cadran(268, -14); cadran(302, 14);
      e.pose(c, new THREE.CylinderGeometry(17, 18, 8, e.seg(24)), 'laiton', -42, e.Y(178), -e.A(306), 0, 0, Math.PI / 2); e.etiquette(c, 'cadran', 306, 178, -46.4, 30, 30);
      // vannes rouges de part et d'autre
      for (const s of [-1, 1]) { e.tige(c, 'cuivre', [[262, 232, s * 38], [262, 232, s * 52], [262, 206, s * 54], [280, 192, s * 48], [286, 190, s * 38]], 4); e.pose(c, new THREE.TorusGeometry(10, 2.8, e.seg(8), e.seg(20)), 'rouge', s * 58, e.Y(232), -e.A(262), 0, Math.PI / 2); e.pose(c, new THREE.CylinderGeometry(3, 3, 12, 8), 'acier', s * 55, e.Y(232), -e.A(262), 0, 0, Math.PI / 2); }
      for (const [a, y] of [[204, 198], [204, 236], [356, 200], [350, 248]]) e.vis(c, a, y, 39, 4);
      // corps du canon et tubes de liquide
      e.rond(c, 'sombre', [[366, 34], [372, 42], [394, 42], [398, 37]], { y: AX }); e.rond(c, 'acier', [[396, 36], [542, 36], [546, 41], [558, 41], [562, 30], [568, 26]], { y: AX });
      for (let q = 0; q < 6; q++) for (const s of [-1, 1]) e.plaque(c, 'noir', [[464 + q * 13, 232], [469 + q * 13, 232], [477 + q * 13, 222], [472 + q * 13, 222]], 1.5, { x: s * 34.6, b: 0 });
      for (const r of [0.25, 1.1, 2.04, 2.9]) {
        const p = R => [AX - Math.sin(r) * R, Math.cos(r) * R];
        e.tige(c, 'cuivre', [[378, ...p(36)], [380, ...p(50)], [392, ...p(57)], [414, ...p(57)]], 7.5, 12); e.tige(c, 'cuivre', [[496, ...p(57)], [524, ...p(57)], [538, ...p(50)], [540, ...p(36)]], 7.5, 12);
        e.tige(c, 'bleu', [[412, ...p(57)], [498, ...p(57)]], 7, 4); e.tige(c, 'verre', [[412, ...p(57)], [498, ...p(57)]], 9, 4);
        for (const a of [410, 494]) e.rond(c, 'laiton', [[a, 10], [a + 7, 10]], { y: p(57)[0], x: p(57)[1], n: 16 });
      }
      // buse
      e.rond(c, 'clair', [[566, 28], [572, 33], [600, 31], [624, 25], [628, 25], [628, 16], [600, 14]], { y: AX, creux: true }); e.rond(c, 'bleu', [[606, 14], [608, 14]], { y: AX });
      for (let q = 0; q < 8; q++) { const g = q * Math.PI / 4; e.pose(c, new THREE.BoxGeometry(6, 5, 34), 'sombre', Math.cos(g) * 31, e.Y(AX) + Math.sin(g) * 31, -e.A(597), 0, 0, g - Math.PI / 2); }
      e.tige(c, 'sombre', [[540, 256], [574, 268], [604, 262], [622, 242]], 4); e.rond(c, 'laiton', [[616, 6], [634, 5]], { y: 240, n: 12 });
      // garde-main et poignée avant
      e.pave(c, 'polymere', 412, 532, 246, 270, 38, { r: 6 }); for (let q = 0; q < 6; q++) e.pave(c, 'sombre', 420 + q * 11, 426 + q * 11, 250, 272, 40, { r: 1 }); poignee(e, c, 'polymere', 492, 530, 264, 346, -8, 30);
      // réservoir incliné
      f.position.set(0, e.Y(248), -e.A(338)); f.rotation.x = -0.3;
      const R = (m, pr, n = 28) => e.pose(f, tour([[0, pr[0][1]], ...pr, [0, pr.at(-1)[1]]], 0, Math.PI * 2, e.seg(n)), m);
      R('sombre', [[14, -20], [16, -4], [16, 14], [12, 18]]); R('bleu', [[18, -108], [28, -102], [32, -88], [32, -40], [27, -26], [14, -18]]); R('verre', [[20, -113], [32, -106], [37, -90], [37, -38], [31, -23], [15, -15]]);
      for (const y of [-92, -42]) R('sombre', [[38.5, y], [38.5, y + 8]]); e.pose(f, new THREE.BoxGeometry(5, 26, 14), 'acier', -39, -46, 0); e.pose(f, new THREE.CylinderGeometry(15, 15, 86, e.seg(18)), 'sombre', 0, 6, 0, 0, 0, Math.PI / 2);
      // poignée, pontet, crosse
      poignee(e, c, 'sombre', 212, 252, 250, 344, -18, 34, null); e.etiquette(c, 'bandes', 224, 298, -17.6, 72, 20).rotateZ(1.35);
      e.tige(c, 'sombre', [[264, 256], [318, 262], [306, 300], [280, 342], [196, 344], [128, 312], [104, 292]], 7.5, 32); e.tige(c, 'clair', [[272, 258], [276, 272], [270, 284]], 4.5, 8);
      e.rond(c, 'sombre', [[168, 20], [172, 25], [180, 25], [182, 21], [188, 21], [190, 26], [196, 26]], { y: AX }); e.pave(c, 'polymere', 94, 170, 186, 206, 46, { r: 8 });
      e.plaque(c, 'acier', [[84, 192], [172, 198], [172, 226], [124, 290], [84, 292]], 34, { trous: [[[104, 222], [148, 222], [112, 272], [104, 272]]], b: 3 }); e.plaque(c, 'polymere', [[70, 186], [88, 184], [88, 294], [72, 292]], 44, { b: 5 });
      if (mains) { e.main(c, 222, 296, { incline: -0.2, R: 0.021, index: true }); e.main(c, 508, 304, { cote: -1, incline: -0.08, R: 0.021 }); }
      let t = 0, force = 0;
      return { bouche: [632, AX], maj(dt, o, mat) { t += dt; force += ((o.tir ? 1 : 0) - force) * Math.min(1, dt * 8); mat.bleu.color.setRGB(0.22, 0.62, 1).multiplyScalar(0.72 + 0.08 * Math.sin(t * 2.4) + force * (0.4 + 0.12 * Math.sin(t * 40))); } };
    },
  },

  machinegun: {
    ox: 258, oy: 250, sens: 1, ech: 0.00135,
    construire(e, mains) {
      const c = e.piece('corps'), r = e.piece('canons'), AX = 206;
      e.plaque(c, 'sombre', [[206, 176], [222, 170], [392, 170], [400, 180], [400, 240], [388, 250], [218, 250], [206, 240]], 74, { b: 6 });
      e.pave(c, 'acier', 196, 214, 182, 236, 60, { r: 4 }); e.rail(c, 262, 388, 164, 36);
      for (const s of [-1, 1]) { e.pave(c, 'noir', 238, 306, 200, 208, 3, { x: s * 36.6, r: 1 }); e.plaque(c, 'acier', [[312, 178], [392, 178], [392, 246], [312, 246]], 5, { x: s * 38, trous: [[[320, 186], [384, 186], [384, 240], [320, 240]]], b: 1 }); e.pave(c, 'noir', 320, 384, 186, 240, 3, { x: s * 36.4, r: 1 }); }
      e.pose(c, new THREE.CylinderGeometry(5.5, 5.5, 34, e.seg(12)), 'clair', -52, e.Y(204), -e.A(290), 0, 0, Math.PI / 2);
      for (const [a, y] of [[222, 184], [222, 236], [300, 236], [300, 184], [394, 244]]) e.vis(c, a, y, 37, 4); e.vis(c, 250, 236, 38, 9); e.pave(c, 'acier', 250, 270, 233, 239, 4, { x: -41 });
      // bande de cartouches, de la caisse à la chambre (côté gauche)
      const cart = (a0, y, x, incl = 0) => { const g = new THREE.Group(); g.position.set(x, e.Y(y), 0); g.rotation.z = incl; c.add(g); const q = (m, pr) => { const o = e.rond(g, m, pr, { y: 250, n: 12 }); o.position.y = 0; }; q('laiton', [[a0, 5.4], [a0 + 3, 5.4], [a0 + 4, 4.6], [a0 + 6, 5.4], [a0 + 32, 5.4], [a0 + 37, 3.8], [a0 + 41, 3.8]]); q('balle', [[a0 + 40, 3.6], [a0 + 48, 3], [a0 + 57, 0.6]]); };
      for (let i = 0; i < 6; i++) cart(324, 190 + i * 11.5, -40 - Math.sin(i / 5 * 2.2) * 9);
      // caisse de munitions
      e.pave(c, 'kaki', 316, 388, 256, 338, 104, { r: 7, x: -10 }); e.pave(c, 'kaki', 310, 394, 250, 268, 110, { r: 4, x: -10 }); e.etiquette(c, 'bandes', 352, 318, -62.6, 52, 9); e.pave(c, 'sombre', 336, 368, 270, 298, 5, { x: -63 }); e.pave(c, 'acier', 340, 364, 262, 280, 5, { x: -66, r: 2 });
      for (const a of [322, 382]) e.pave(c, 'kaki', a - 3, a + 3, 272, 330, 108, { x: -10, r: 2 });
      // poignée de transport, organes de visée
      e.tige(c, 'sombre', [[408, 196, 24], [410, 166, 24], [408, 138, 14], [398, 132, 0], [390, 132, 0]], 6, 20); e.tige(c, 'brun', [[344, 132], [400, 132]], 9.5, 6); for (const a of [342, 400]) e.rond(c, 'sombre', [[a, 11], [a + 4, 11]], { y: 132, n: 16 });
      e.pave(c, 'sombre', 232, 266, 156, 170, 30); for (const s of [-1, 1]) e.pave(c, 'sombre', 236, 246, 132, 158, 6, { x: s * 10, r: 2 });
      // manchon ajouré
      e.rond(c, 'sombre', [[398, 36], [402, 44], [420, 44], [424, 41]], { y: AX }); e.rond(c, 'acier', [[422, 41], [534, 41], [534, 36], [422, 36]], { y: AX, creux: true, n: 36 }); e.rond(c, 'sombre', [[530, 43], [546, 43], [546, 34], [530, 34]], { y: AX, creux: true, n: 36 });
      for (let i = 0; i < 6; i++) for (let q = 0; q < 12; q++) { const f = (q + (i % 2) / 2) * Math.PI / 6, o = e.pose(c, new THREE.CircleGeometry(5.6, e.seg(12)), 'noir', Math.cos(f) * 41.5, e.Y(AX) + Math.sin(f) * 41.5, -e.A(434 + i * 17.5)); o.rotation.set(-f, Math.PI / 2, 0, 'ZYX'); o.lookAt(Math.cos(f) * 1e3, e.Y(AX) + Math.sin(f) * 1e3, o.position.z); }
      e.pave(c, 'kaki', 430, 528, 230, 256, 52, { r: 8 }); for (let i = 0; i < 6; i++) e.pave(c, 'polymere', 440 + i * 14, 447 + i * 14, 236, 258, 54, { r: 2 });
      // faisceau de six canons
      r.position.set(0, e.Y(AX), 0);
      const T = (m, pr, x = 0, y = 0, n = 14) => { const o = e.rond(r, m, pr, { y: 250, n }); o.position.set(x, y, 0); };
      for (let q = 0; q < 6; q++) { const f = q * Math.PI / 3, x = Math.cos(f) * 20, y = Math.sin(f) * 20; T('acier', [[424, 7.4], [656, 7.4], [656, 4.4], [650, 4.4]], x, y); T('noir', [[650.5, 5], [651.5, 5]], x, y, 10); }
      T('sombre', [[424, 9], [640, 9]]); for (const [a, b2] of [[548, 556], [604, 612], [636, 645]]) T('sombre', [[a, 30], [b2, 30]], 0, 0, 30);
      e.plaque(c, 'sombre', [[536, 166], [540, 150], [548, 140], [550, 166]], 6, { b: 1 });
      // poignée, pontet, crosse
      poignee(e, c, 'sombre', 226, 268, 246, 334, -22, 36); pontet(e, c, 'sombre', 270, 308, 248, 282, 5, 290);
      e.rond(c, 'sombre', [[180, 17], [200, 17]], { y: 206 }); e.pave(c, 'kaki', 96, 170, 176, 200, 46, { r: 9 });
      e.plaque(c, 'kaki', [[82, 184], [190, 188], [190, 226], [150, 238], [116, 284], [82, 286]], 36, { trous: [[[100, 224], [146, 224], [108, 268], [100, 268]]], b: 3 }); e.plaque(c, 'polymere', [[60, 180], [84, 176], [84, 290], [66, 288]], 46, { b: 5 });
      if (mains) { e.main(c, 238, 290, { incline: -0.24, R: 0.022, index: true }); e.main(c, 478, 243, { cote: -1, dessous: true, R: 0.031 }); }
      let v = 0;
      return { bouche: [660, AX], maj(dt, o) { v += ((o.tir ? 26 : 0) - v) * Math.min(1, dt * (o.tir ? 9 : 2.2)); if (v < 0.05) v = 0; r.rotation.z -= v * dt; } };
    },
  },

  rocket: {
    ox: 352, oy: 256, sens: -1, ech: 0.00145,
    construire(e, mains) {
      const c = e.piece('corps'), AX = 207;
      e.rond(c, 'kaki', [[112, 36], [582, 36]], { y: AX, n: 40 });
      e.rond(c, 'sombre', [[72, 38], [76, 44], [112, 44], [116, 38], [116, 30], [72, 30]], { y: AX, n: 40, creux: true }); e.rond(c, 'noir', [[74, 31], [76, 31]], { y: AX }); e.rond(c, 'rouge', [[70, 3], [82, 14], [100, 22], [120, 24]], { y: AX, n: 20 });
      e.rond(c, 'laiton', [[118, 37], [123, 37]], { y: AX, n: 40 });
      for (const a of [266, 360, 416, 536]) { e.rond(c, 'sombre', [[a, 41], [a + 14, 41]], { y: AX, n: 40 }); e.pave(c, 'sombre', a - 1, a + 15, 160, 172, 26, { r: 2 }); e.pave(c, 'sombre', a - 1, a + 15, 242, 254, 30, { r: 2 }); }
      // bandes de danger : anneau peint juste avant la tuyère
      const an = new THREE.CylinderGeometry(37.2, 37.2, 24, e.seg(40), 1, true), uv = an.attributes.uv, [bu, bv, bw, bh] = ETIQUETTES.bandes;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (bu + (uv.getX(i) * 0.98 + 0.01) * bw) / 512, 1 - (bv + (1 - uv.getY(i)) * bh * 0.94 + 2) / 384);
      e.pose(c, an, 'etiquette', 0, e.Y(AX), -e.A(566), Math.PI / 2);
      e.rond(c, 'sombre', [[578, 38], [584, 38], [586, 28], [598, 28], [622, 40], [634, 45], [638, 45], [638, 41], [620, 33], [600, 22], [590, 20]], { y: AX, n: 40, creux: true }); e.rond(c, 'noir', [[596, 23], [597, 23]], { y: AX });
      // côté gauche : grille, voyant rouge, étiquettes
      e.pave(c, 'polymere', 160, 266, 192, 222, 14, { x: -38, r: 4 }); e.etiquette(c, 'trous', 214, 207, -45.4, 88, 24); e.pave(c, 'acier', 272, 340, 194, 220, 12, { x: -38, r: 4 }); e.etiquette(c, 'rouge', 298, 206, -44.6, 30, 13, 'gauche', { ecran: true }); e.pave(c, 'clair', 318, 332, 200, 212, 6, { x: -45, r: 2 });
      e.etiquette(c, 'eclair', 392, 206, -36.9, 27, 27); e.pave(c, 'kaki', 446, 526, 192, 220, 8, { x: -35, r: 2 }); e.etiquette(c, 'danger', 486, 206, -39.4, 62, 23);
      e.pave(c, 'polymere', 160, 266, 192, 222, 14, { x: 38, r: 4 });
      // dessus : rail et bossage
      e.plaque(c, 'sombre', [[404, 172], [420, 158], [546, 158], [560, 172]], 40, { b: 3 }); for (let i = 0; i < 10; i++) e.pave(c, 'polymere', 434 + i * 10, 440 + i * 10, 152, 160, 28, { r: 1 }); e.pave(c, 'sombre', 126, 256, 164, 174, 22, { r: 3 });
      // lunette et écran de visée tourné vers Jack
      e.pave(c, 'sombre', 296, 346, 158, 174, 34); e.pave(c, 'sombre', 304, 338, 148, 162, 22);
      e.rond(c, 'kaki', [[262, 18], [276, 18], [280, 21], [330, 21], [334, 16], [346, 16]], { y: 134 }); e.rond(c, 'polymere', [[258, 19], [270, 19]], { y: 134 }); e.rond(c, 'polymere', [[344, 17], [350, 19], [368, 19], [368, 14], [360, 14]], { y: 134, creux: true }); e.etiquette(c, 'viseur', 361, 134, 0, 21, 21, 'arriere', { ecran: true }); e.pose(c, new THREE.CylinderGeometry(8, 8, 10, e.seg(16)), 'sombre', 0, e.Y(112), -e.A(306));
      { const g = new THREE.Group(); g.position.set(-46, e.Y(142), -e.A(338)); g.rotation.set(-0.15, -0.12, 0); c.add(g); e.pose(g, new RoundedBoxGeometry(46, 40, 8, 1, 3), 'sombre'); const o = e.etiquette(g, 'viseur', 352, 256, 0, 36, 31, 'arriere', { ecran: true }); o.position.set(0, 0, 4.4); e.pose(c, new THREE.CylinderGeometry(4, 4, 30, 10), 'acier', -30, e.Y(148), -e.A(332), 0, 0, Math.PI / 2); }
      // dessous : rail, poignées, pontet, cadre d'épaule
      e.pave(c, 'sombre', 128, 276, 248, 258, 22, { r: 3 }); e.plaque(c, 'sombre', [[126, 250], [140, 250], [136, 276], [128, 276]], 16, { b: 2 }); poignee(e, c, 'brun', 172, 210, 262, 344, 0, 30, null); for (let i = 0; i < 5; i++) e.pave(c, 'polymere', 171, 211, 276 + i * 13, 281 + i * 13, 32, { r: 2 });
      e.plaque(c, 'kaki', [[264, 244], [384, 244], [378, 270], [336, 274], [320, 262], [270, 262]], 44, { b: 4 }); e.vis(c, 330, 252, 24, 7); e.pave(c, 'rouge', 322, 340, 249, 255, 4, { x: -26 }); pontet(e, c, 'kaki', 270, 326, 258, 292, 5, 298); poignee(e, c, 'kaki', 332, 374, 262, 350, 12, 34, 'brun');
      e.plaque(c, 'kaki', [[414, 246], [552, 246], [552, 318], [540, 328], [448, 328], [436, 312], [420, 268]], 30, { trous: [[[440, 264], [530, 264], [530, 306], [458, 306], [446, 290]]], b: 4 });
      if (mains) { e.main(c, 361, 308, { incline: -0.14, R: 0.022, index: true }); e.main(c, 191, 302, { cote: -1, R: 0.021 }); }
      return { bouche: [66, AX], maj() {} };
    },
  },

  shotgun: {
    ox: 965, oy: 210, sens: -1, ech: 0.00092,
    construire(e, mains) {
      const c = e.piece('corps'), p = e.piece('pompe'), AX = 152;
      // canon, tube magasin, colliers
      e.rond(c, 'sombre', [[78, 14], [728, 14], [728, 9], [78, 9]], { y: AX, creux: true, n: 24 }); e.rond(c, 'noir', [[84, 10], [86, 10]], { y: AX, n: 16 }); e.rond(c, 'sombre', [[104, 13], [728, 13]], { y: 190, n: 24 });
      e.rond(c, 'polymere', [[92, 14], [96, 17], [120, 17], [124, 14]], { y: 190 }); for (const a of [128, 248]) { e.rond(c, 'sombre', [[a, 17], [a + 22, 17]], { y: AX, n: 22 }); e.rond(c, 'sombre', [[a, 16.5], [a + 22, 16.5]], { y: 190, n: 22 }); e.pave(c, 'sombre', a + 2, a + 20, 158, 184, 12, { r: 2 }); }
      e.plaque(c, 'sombre', [[96, 140], [102, 122], [122, 124], [148, 140]], 10, { b: 1 }); e.pose(c, new THREE.SphereGeometry(3.4, 10, 8), 'laiton', 0, e.Y(121), -e.A(110));
      // bouclier thermique ajouré
      e.pose(c, tour([[19, 0], [21, 0], [21, 364], [19, 364]], -Math.PI * 0.68, Math.PI * 1.36, e.seg(40)), 'acier', 0, e.Y(AX), -e.A(712), 0, 0, 0).rotation.set(-Math.PI / 2, 0, 0, 'XYZ');
      for (let i = 0; i < 13; i++) for (const f of [0.35, 1.0, 1.57, 2.14, 2.79]) { const o = e.pose(c, new THREE.CapsuleGeometry(2.7, 11, 1, 6), 'noir', Math.cos(f) * 19.6, e.Y(AX) + Math.sin(f) * 19.6, -e.A(364 + i * 27)); o.rotation.x = Math.PI / 2; }
      // boîte de culasse
      e.plaque(c, 'sombre', [[724, 130], [916, 130], [960, 140], [1018, 158], [1018, 204], [950, 212], [726, 212]], 56, { b: 6 }); e.rail(c, 728, 890, 122, 28); e.pave(c, 'noir', 748, 850, 134, 160, 3, { x: 27.6, r: 1 }); e.pave(c, 'clair', 752, 846, 137, 157, 3, { x: 28, r: 1 });
      e.pave(c, 'polymere', 866, 910, 112, 122, 32); for (const s of [-1, 1]) e.plaque(c, 'polymere', [[884, 114], [890, 102], [906, 102], [910, 114]], 6, { x: s * 11, b: 1 }); e.pose(c, new THREE.TorusGeometry(6, 2, 8, 16), 'polymere', 0, e.Y(108), -e.A(898));
      e.vis(c, 980, 165, 28, 11, 'polymere'); e.vis(c, 980, 165, 29.5, 6, 'clair'); e.vis(c, 936, 194, 28, 4); e.vis(c, 740, 198, 28, 4);
      // porte-cartouches, côté gauche
      e.pave(c, 'polymere', 756, 924, 150, 184, 6, { x: -30, r: 2 }); for (const a of [759, 921]) e.vis(c, a, 160, 32, 3.4);
      for (let i = 0; i < 6; i++) { const a = 778 + i * 25.4, T = (m, y0, y1, r) => e.pose(c, new THREE.CylinderGeometry(r, r, y1 - y0, e.seg(18)), m, -42, e.Y((y0 + y1) / 2), -e.A(a)); T('laiton', 139, 156, 9.6); T('laiton', 137, 140, 10.8); T('rouge', 156, 192, 9.2); e.pave(c, 'polymere', a - 11.6, a + 11.6, 154, 182, 23, { x: -41, r: 4 }); }
      // poignée, pontet, crosse à trou
      e.plaque(c, 'polymere', [[938, 206], [1016, 200], [1020, 214], [944, 226]], 40, { b: 4 }); poignee(e, c, 'polymere', 946, 992, 214, 322, 34, 38); pontet(e, c, 'sombre', 868, 940, 210, 246, 5, 912);
      e.rond(c, 'sombre', [[1014, 20], [1020, 24], [1028, 24], [1032, 18], [1090, 18]], { y: 182 }); e.pave(c, 'polymere', 1060, 1226, 158, 186, 48, { r: 10 });
      e.plaque(c, 'polymere', [[1052, 176], [1232, 172], [1232, 290], [1206, 290], [1150, 236], [1092, 232], [1052, 206]], 34, { trous: [[[1130, 212], [1206, 204], [1206, 268], [1160, 226]]], b: 3 }); e.plaque(c, 'polymere', [[1228, 160], [1258, 160], [1262, 190], [1256, 298], [1228, 298]], 48, { b: 6 });
      // pompe mobile, sur le tube
      e.pave(p, 'polymere', 394, 604, 162, 218, 54, { r: 12 }); for (let i = 0; i < 11; i++) e.pave(p, 'grip', 424 + i * 14, 432 + i * 14, 172, 221, 58, { r: 3 }); e.rond(p, 'sombre', [[384, 17], [396, 19]], { y: 190 }); for (const s of [-1, 1]) e.pave(p, 'acier', 600, 726, 184, 190, 4, { x: s * 17, r: 1 });
      if (mains) { e.main(c, 984, 262, { incline: -0.28, R: 0.02, index: true }); e.main(p, 520, 192, { cote: -1, dessous: true, R: 0.026 }); }
      return { bouche: [74, AX], maj(dt, o) { p.position.z = o.pompe * 88; } };
    },
  },
};
export const NOMS_ARMES = Object.keys(ARMES);

export function creerArme(nom, { mains = false, env = null, teinte = 1 } = {}) {
  const d = ARMES[nom], mat = materiaux(env, teinte), e = etabli(mat, { ...d, fin: mains });
  const { bouche, maj } = d.construire(e, mains);
  for (const p of Object.values(e.pieces)) fusionner(p, null, 5 * d.ech);
  e.racine.updateMatrixWorld(true);
  const b = new THREE.Vector3(0, e.Y(bouche[1]), -e.A(bouche[0])).multiplyScalar(d.ech);
  return { racine: e.racine, pieces: e.pieces, bouche: b, maj: (dt, o) => maj(dt, o, mat) };
}

// Munitions à ramasser : cellules vertes du réducteur, bonbonne bleue du canon cryogénique
export function creerMunition(nom, { env = null } = {}) {
  const mat = materiaux(env, 1), g = new THREE.Group(), p = new THREE.Group(); g.add(p);
  const R = (m, pr, x = 0, z = 0) => { const o = new THREE.Mesh(tour([[0, pr[0][1]], ...pr, [0, pr.at(-1)[1]]], 0, Math.PI * 2, 18), mat[m]); o.position.set(x, 0, z); p.add(o); };
  if (nom === 'shrinkcells') for (const [x, z] of [[-0.1, 0], [0.1, 0.02], [0, -0.13]]) {
    R('sombre', [[0.07, 0], [0.075, 0.01], [0.075, 0.05], [0.066, 0.06]], x, z); R('laiton', [[0.077, 0.045], [0.077, 0.057]], x, z); R('vert', [[0.06, 0.055], [0.06, 0.205]], x, z);
    R('laiton', [[0.077, 0.203], [0.077, 0.215]], x, z); R('sombre', [[0.066, 0.2], [0.075, 0.21], [0.075, 0.25], [0.05, 0.27], [0.02, 0.29]], x, z);
  } else {
    R('sombre', [[0.1, 0], [0.12, 0.01], [0.12, 0.04], [0.11, 0.05]]); R('bleu', [[0.1, 0.045], [0.112, 0.07], [0.112, 0.32], [0.085, 0.39], [0.04, 0.42]]);
    for (const y of [0.09, 0.29]) R('sombre', [[0.119, y], [0.119, y + 0.03]]); R('laiton', [[0.045, 0.4], [0.045, 0.44], [0.025, 0.45], [0.025, 0.5], [0.04, 0.505], [0.04, 0.525]]);
    const v = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 18), mat.rouge); v.position.y = 0.54; v.rotation.x = Math.PI / 2; p.add(v);
  }
  fusionner(p, null, 5);
  return g;
}
