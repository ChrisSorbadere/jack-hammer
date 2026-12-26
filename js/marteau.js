// Marteau-piqueur de Jack (T65) : modèle construit pièce par pièce (mètres, axe Y, burin vers le bas), sans fichier.
//   const m = creerMarteau({ mains, env }) ; m.racine à ajouter à la scène ; m.maj(dt, enMarche) à chaque image.
//   mains : avec les mains gantées de Jack et le tuyau d'air (arme en main) ; sinon l'objet seul (à ramasser).
//   teinte : assombrit le tout (l'éclairage des armes en main est très fort) ;
//   env : reflets (sans eux, les métaux sortent noirs) ; les pièces d'un même matériau sont fusionnées.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/addons/geometries/RoundedBoxGeometry.js';
import { tour, alea, semer, toile, fusionner, mainGantee, MAINS } from './atelier.js';

// Peinture jaune usée : la même usure pilote la couleur, la rugosité et le métal
function peinture(marquage) {
  const W = 1024, H = 512, eclats = [], rayures = [];
  for (let i = 0; i < 150; i++) {
    const bord = alea() < 0.6;
    eclats.push([alea() * W, bord ? (alea() < 0.5 ? alea() ** 2 * 60 : H - alea() ** 2 * 60) : alea() * H, 1 + alea() ** 3 * 9]);
  }
  for (let i = 0; i < 70; i++) rayures.push([alea() * W, alea() * H, (alea() - 0.5) * 90, (alea() - 0.5) * 60, 0.5 + alea() * 1.3]);
  const usure = (x, teinte, traits) => {
    x.fillStyle = teinte;
    for (const [a, b, r] of eclats) {
      x.beginPath();
      for (let k = 0; k < 7; k++) { const f = k / 7 * 6.283, q = r * (0.6 + ((a * 13 + k * 37) % 10) / 14); x.lineTo(a + Math.cos(f) * q * 1.3, b + Math.sin(f) * q); }
      x.fill();
    }
    x.strokeStyle = traits;
    for (const [a, b, dx, dy, l] of rayures) { x.lineWidth = l; x.beginPath(); x.moveTo(a, b); x.lineTo(a + dx, b + dy); x.stroke(); }
  };
  const map = toile(W, H, (x) => {
    x.fillStyle = '#f0ab0c'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${alea() < 0.5 ? '90,50,0' : '255,215,90'},${alea() * 0.05})`; x.beginPath(); x.ellipse(alea() * W, alea() * H, 20 + alea() * 90, 8 + alea() * 40, 0, 0, 7); x.fill(); }
    if (marquage) {
      // bande de danger en bas
      x.save(); x.beginPath(); x.rect(0, H - 92, W, 58); x.clip(); x.fillStyle = '#17171a'; x.fillRect(0, H - 92, W, 58); x.fillStyle = '#f0ab0c';
      for (let i = -2; i < W / 64 + 2; i++) { x.beginPath(); x.moveTo(i * 64, H - 34); x.lineTo(i * 64 + 32, H - 34); x.lineTo(i * 64 + 78, H - 92); x.lineTo(i * 64 + 46, H - 92); x.fill(); }
      x.restore();
      x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const c of [0, W]) {
        x.fillStyle = '#17171a'; x.font = '900 58px Impact, "Arial Narrow Bold", sans-serif'; x.fillText('JACK', c, 165); x.fillText('HAMMER', c, 220);
        x.font = '700 19px Impact, "Arial Narrow Bold", sans-serif'; x.fillText('ROBOTS, DÉGAGEZ', c, 266);
      }
    }
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(40,22,0,.4)'); g.addColorStop(0.1, 'rgba(40,22,0,0)'); g.addColorStop(0.85, 'rgba(40,22,0,0)'); g.addColorStop(1, 'rgba(40,22,0,.55)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    usure(x, '#77736d', 'rgba(92,72,40,.65)');
  });
  // G = rugosité, B = métal
  const orm = toile(W, H, (x) => {
    x.fillStyle = 'rgb(255,105,0)'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(255,${150 + alea() * 80 | 0},0,.14)`; x.beginPath(); x.ellipse(alea() * W, alea() * H, 30 + alea() * 80, 10 + alea() * 40, 0, 0, 7); x.fill(); }
    usure(x, 'rgb(255,110,230)', 'rgb(255,130,120)');
  }, false);
  return new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 });
}

function materiaux(env, teinte) {
  const brosse = toile(256, 256, (x) => {
    x.fillStyle = 'rgb(255,120,255)'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,${60 + alea() * 160 | 0},255,.3)`; x.fillRect(0, alea() * 256, 256, 1); }
  }, false);
  const M = (color, metalness, roughness, plus) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...plus });
  const mats = {
    jaune: peinture(true), jauneUni: peinture(false),
    fonte: M(0x34373c, 0.75, 0.5), acier: M(0xb9bec6, 1, 0.75, { roughnessMap: brosse }), poli: M(0xe4e8ee, 1, 0.16),
    burin: M(0x7d7a78, 1, 0.8, { roughnessMap: brosse }), pointe: M(0xd4d2cc, 1, 0.3),
    gomme: M(0x17181a, 0, 0.82), laiton: M(0xc9963a, 1, 0.3), 
    gant: M(MAINS.gant, 0, 0.7), gantClair: M(MAINS.gantClair, 0, 0.6), peau: M(MAINS.peau, 0, 0.6),
  };
  for (const m of Object.values(mats)) { m.envMap = env; m.envMapIntensity = 0.9 * teinte; m.color.multiplyScalar(teinte); }
  return mats;
}

export const COUPS = 13;              // coups par seconde
// Un coup, phase 0..1 (0 = impact) : le burin saute puis revient, le corps recule puis retombe
export function coup(phase) {
  return { choc: Math.exp(-phase * 9), recul: phase < 0.62 ? Math.sin(phase / 0.62 * Math.PI / 2) : 1 - ((phase - 0.62) / 0.38) ** 2 };
}

export function creerMarteau({ mains = false, env = null, teinte = 1 } = {}) {
  semer(7);
  const mat = materiaux(env, teinte), racine = new THREE.Group(), corps = new THREE.Group(), pieces = {};
  racine.add(corps);
  const piece = nom => { const g = new THREE.Group(); g.name = nom; corps.add(g); return pieces[nom] = g; };
  const pose = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
  const boite = (w, h, d, r = 0.004) => new RoundedBoxGeometry(w, h, d, 3, r);
  const carter = (p, profil, m) => pose(p, tour(profil, 0, Math.PI * 2, 40, 1), m);     // l'alésage, caché, n'est pas construit
  const vis = (p, x, y, z, r = 0.009, h = 0.009) => { pose(p, new THREE.CylinderGeometry(r, r, h, 6), mat.acier, x, y, z); pose(p, new THREE.CylinderGeometry(r * 1.45, r * 1.45, 0.003, 16), mat.acier, x, y - h / 2, z); };

  // 1. Poignée en T, manchons nervurés, gâchette
  const poignee = piece('poignee');
  pose(poignee, boite(0.105, 0.06, 0.078, 0.014), mat.jauneUni, 0, 0.298, 0);
  pose(poignee, tour([[0, 0.262], [0.05, 0.262], [0.044, 0.278], [0, 0.278]]), mat.fonte);
  for (const s of [-1, 1]) {
    pose(poignee, tour([[0, 0], [0.023, 0], [0.017, 0.035], [0, 0.035]], 0, 6.2832, 24), mat.fonte, s * 0.05, 0.302, 0, 0, 0, -s * Math.PI / 2);
    const nerv = [[0, 0], [0.0215, 0], [0.0225, 0.004]];
    for (let i = 0; i < 9; i++) { const y = 0.01 + i * 0.0125; nerv.push([0.0195, y], [0.0195, y + 0.004], [0.0215, y + 0.0055], [0.0215, y + 0.011]); }
    nerv.push([0.0265, 0.126], [0.0265, 0.134], [0.022, 0.139], [0, 0.139]);
    pose(poignee, tour(nerv, 0, 6.2832, 24), mat.gomme, s * 0.075, 0.302, 0, 0, 0, -s * Math.PI / 2);
  }
  for (const x of [-0.034, 0.034]) for (const z of [-0.022, 0.022]) vis(poignee, x, 0.332, z, 0.0065, 0.007);
  const gachette = new THREE.Group(); gachette.position.set(0.05, 0.272, 0); poignee.add(gachette);
  pose(gachette, boite(0.125, 0.006, 0.02, 0.0025), mat.acier, 0.066, 0, 0);
  pose(gachette, new THREE.CylinderGeometry(0.006, 0.006, 0.03, 12), mat.laiton, 0, 0, 0, Math.PI / 2);

  // 2. Culasse arrière avec arrivée d'air
  const culasse = piece('culasse');
  carter(culasse, [[0.034, 0.18], [0.066, 0.18], [0.07, 0.184], [0.07, 0.206], [0.064, 0.214], [0.056, 0.25], [0.05, 0.256], [0.014, 0.256], [0.014, 0.236], [0.034, 0.224]], mat.fonte);
  for (let i = 0; i < 6; i++) { const f = i * Math.PI / 3; vis(culasse, Math.sin(f) * 0.061, 0.217, Math.cos(f) * 0.061, 0.006, 0.008); }
  pose(culasse, tour([[0, 0], [0.018, 0], [0.018, 0.018], [0.0135, 0.02], [0.0135, 0.038], [0.017, 0.04], [0.017, 0.054], [0, 0.054]], 0, 6.2832, 20), mat.laiton, -0.055, 0.232, 0, 0, 0, Math.PI / 2);

  // 4. Cylindre, silencieux, tirants
  const cylindre = piece('cylindre');
  carter(cylindre, [[0.034, -0.13], [0.064, -0.13], [0.069, -0.125], [0.069, -0.106], [0.0645, -0.1], [0.0645, 0.148], [0.069, 0.154], [0.069, 0.174], [0.064, 0.179], [0.034, 0.179]], mat.jaune);
  // silencieux d'échappement à ailettes, à l'arrière
  pose(cylindre, boite(0.07, 0.15, 0.034, 0.01), mat.fonte, 0, 0.03, -0.072);
  for (let i = 0; i < 6; i++) pose(cylindre, boite(0.058, 0.008, 0.012, 0.003), mat.acier, 0, -0.025 + i * 0.022, -0.088);
  for (const s of [-1, 1]) {
    pose(cylindre, new THREE.CylinderGeometry(0.0065, 0.0065, 0.36, 12), mat.acier, s * 0.083, 0.015, 0);
    for (const y of [0.164, -0.116]) pose(cylindre, boite(0.034, 0.024, 0.034, 0.005), mat.fonte, s * 0.08, y, 0);
    vis(cylindre, s * 0.083, 0.186, 0, 0.011, 0.012);
    class Helice extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const f = t * Math.PI * 12; return o.set(Math.cos(f) * 0.012, (t - 0.5) * 0.045, Math.sin(f) * 0.012); } }
    pose(cylindre, new THREE.TubeGeometry(new Helice(), 60, 0.0024, 4), mat.poli, s * 0.083, -0.153, 0);
    vis(cylindre, s * 0.083, -0.182, 0, 0.011, 0.012);
  }

  // 6. Nez et verrou du burin
  const nez = piece('nez');
  carter(nez, [[0.0205, -0.3], [0.036, -0.3], [0.041, -0.294], [0.043, -0.24], [0.062, -0.176], [0.068, -0.17], [0.068, -0.14], [0.063, -0.134], [0.034, -0.134], [0.034, -0.17], [0.0205, -0.18]], mat.jauneUni);
  for (const s of [-1, 1]) pose(nez, boite(0.03, 0.03, 0.03, 0.005), mat.fonte, s * 0.072, -0.156, 0);
  pose(nez, boite(0.02, 0.075, 0.03, 0.006), mat.fonte, 0, -0.268, -0.046, 0.08);
  pose(nez, new THREE.CylinderGeometry(0.007, 0.007, 0.056, 12), mat.laiton, 0, -0.25, -0.05, 0, 0, Math.PI / 2);
  pose(nez, new THREE.TorusGeometry(0.041, 0.0055, 10, 32), mat.acier, 0, -0.297, 0, Math.PI / 2);

  // 7. Burin : queue hexagonale, collerette, fût, tranchant plat
  const burin = piece('burin');
  pose(burin, new THREE.CylinderGeometry(0.0195, 0.0195, 0.16, 6), mat.burin, 0, -0.232, 0);
  pose(burin, tour([[0, -0.336], [0.026, -0.336], [0.034, -0.329], [0.034, -0.318], [0.026, -0.311], [0, -0.311]]), mat.burin);
  pose(burin, tour([[0, -0.54], [0.0165, -0.54], [0.0195, -0.36], [0.026, -0.336], [0, -0.336]]), mat.burin);
  const lame = new THREE.CylinderGeometry(0.0165, 0.0165, 0.1, 24, 8), v = lame.attributes.position;
  for (let i = 0; i < v.count; i++) { const t = (0.05 - v.getY(i)) / 0.1; v.setX(i, v.getX(i) * (1 + t * 0.95)); v.setZ(i, v.getZ(i) * (1 - t * 0.92)); }
  lame.computeVertexNormals();
  pose(burin, lame, [mat.pointe, mat.pointe, mat.pointe], 0, -0.59, 0);

  // Tuyau d'air
  if (mains) {
    const trajet = [[-0.105, 0.232, 0], [-0.17, 0.24, 0.01], [-0.23, 0.3, 0.06], [-0.26, 0.45, 0.2], [-0.27, 0.6, 0.45]];
    pose(culasse, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trajet.map(p => new THREE.Vector3(...p))), 40, 0.0125, 10), mat.gomme);
  }

  // Mains gantées sur les manchons
  if (mains) for (const c of [-1, 1]) { const m = mainGantee(mat, { cote: c }); m.position.set(c * 0.137, 0.302, 0); poignee.add(m); }

  for (const p of [...Object.values(pieces), gachette]) fusionner(p, p === poignee ? gachette : null);

  let phase = 0, force = 0;
  return {
    racine, pieces, gachette,
    maj(dt, enMarche) {
      force += ((enMarche ? 1 : 0) - force) * Math.min(1, dt * 14);
      if (force < 0.01) force = 0;
      phase = (phase + dt * COUPS) % 1;
      const c = coup(phase);
      burin.position.y = -0.022 * c.choc * force;
      corps.position.y = 0.012 * c.recul * force;
      gachette.rotation.z = 0.16 * Math.min(1, force * 3);
      return force;
    },
  };
}
