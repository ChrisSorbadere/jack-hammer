// T63 — pluie sur la ville (idée 9 de Chris, 18/12) : zones `weather: 'rain'` du niveau, seulement à ciel ouvert.
// Une seule géométrie de traits (un appel de dessin) qui suit Jack ; éclairs de temps en temps (lumière + tonnerre).
import * as THREE from 'three';

// Pleut-il sur cette case ? (zone pluvieuse et ciel au-dessus)
export function rainy(def, cell) {
  return !!cell && !cell.solid && cell.baseCeil === Infinity && def?.zones?.[cell.zone]?.weather === 'rain';
}
// Prochain éclair : entre 12 et 35 s ; flash en deux temps (0 → 1 → 0,3 → 0,8 → 0 en 0,45 s)
export function nextLightning(r = Math.random()) { return 12 + r * 23; }
export function flashAt(t) {
  if (t < 0 || t > 0.45) return 0;
  if (t < 0.06) return t / 0.06;
  if (t < 0.15) return 1 - (t - 0.06) / 0.09 * 0.7;
  if (t < 0.2) return 0.3 + (t - 0.15) / 0.05 * 0.5;
  return 0.8 * (1 - (t - 0.2) / 0.25);
}

export const RAIN = { drops: 900, box: 26, height: 14, speed: 15, length: 0.55 };

export class Rain {
  constructor(parent) {
    const n = RAIN.drops;
    this.pos = new Float32Array(n * 6);
    this.seed = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      this.seed[k * 3] = (Math.random() - 0.5) * RAIN.box;
      this.seed[k * 3 + 1] = Math.random() * RAIN.height;
      this.seed[k * 3 + 2] = (Math.random() - 0.5) * RAIN.box;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, RAIN.height / 2, 0), RAIN.box);
    this.mat = new THREE.LineBasicMaterial({ color: 0xaab8cc, transparent: true, opacity: 0, depthWrite: false });
    this.mesh = new THREE.LineSegments(g, this.mat);
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2;
    parent.add(this.mesh);
    this.k = 0; this.t = 0;
  }
  // on : il pleut là où est Jack ; x, y, z : position de Jack ; wind : inclinaison
  update(dt, on, x, y, z) {
    this.k += ((on ? 1 : 0) - this.k) * Math.min(1, dt * 1.5);
    this.mesh.visible = this.k > 0.02;
    if (!this.mesh.visible) return;
    this.mat.opacity = 0.32 * this.k;
    this.t += dt;
    const n = RAIN.drops, fall = this.t * RAIN.speed, H = RAIN.height, B = RAIN.box, L = RAIN.length;
    this.mesh.position.set(x, y - 3, z);
    for (let k = 0; k < n; k++) {
      // chaque goutte garde sa colonne dans le monde (elle ne glisse pas quand Jack avance)
      let lx = this.seed[k * 3] - (x % B), lz = this.seed[k * 3 + 2] - (z % B);
      lx -= B * Math.round(lx / B); lz -= B * Math.round(lz / B);
      const ly = H - ((this.seed[k * 3 + 1] + fall) % H);
      const o = k * 6;
      this.pos[o] = lx; this.pos[o + 1] = ly; this.pos[o + 2] = lz;
      this.pos[o + 3] = lx + 0.04; this.pos[o + 4] = ly - L; this.pos[o + 5] = lz + 0.02;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}
