// Grands niveaux : découpage en secteurs et économies de calcul. Logique pure.
//  - géométrie fusionnée par secteur de 16 × 16 cases : Three.js ne dessine que les secteurs dans le champ de vision ;
//  - réserve fixe de lumières ponctuelles (le coût par pixel dépend du nombre de lumières, et en changer
//    oblige à recompiler les shaders) : on y place les lumières du niveau les plus proches du joueur ;
//  - robots lointains au repos « endormis » : ni réflexion ni animation.
import { cellAt } from './level.js';

export const CHUNK = 16;
export const SLEEP_DIST = 50;

export function chunkOf(i, j, size = CHUNK) { return Math.floor(i / size) + ',' + Math.floor(j / size); }

export class LightPool {
  constructor(lights, n, margin = 4) {
    this.lights = lights; this.margin = margin;
    this.slots = new Array(n).fill(null);
  }
  // Renvoie, case par case, la lumière à afficher (ou null)
  update(p) {
    const near = this.lights
      .map(l => ({ l, d: Math.hypot(l.x - p.x, l.z - p.z) }))
      .filter(o => !o.l.broken && o.d < (o.l.distance || 20) + this.margin)     // lumière cassée (T32) : éteinte
      .sort((a, b) => a.d - b.d)
      .slice(0, this.slots.length)
      .map(o => o.l);
    const want = new Set(near);
    this.slots = this.slots.map(l => (l && want.has(l) ? l : null));
    for (const l of near) {
      if (this.slots.includes(l)) continue;
      const k = this.slots.indexOf(null);
      if (k >= 0) this.slots[k] = l;
    }
    return this.slots;
  }
}

export function asleep(e, p, dist = SLEEP_DIST) {
  return e.state === 'idle' && Math.hypot(e.x - p.x, e.z - p.z) > dist;
}

// Miroirs : un miroir redessine la scène ; on ne le calcule que de près (marge de 1 m pour éviter le clignotement)
export const MIRROR_RANGE = 10;
export function mirrorActive(m, p, wasOn) {
  return Math.hypot(p.x - m.x, p.z - m.z) < MIRROR_RANGE + (wasOn ? 1 : 0);
}

// Masquage par les murs (occlusion) : Three.js dessine tout ce qui est dans le champ de vision, même derrière une
// cloison. On teste donc, sur la grille, si l'œil voit au moins un point de chaque objet (centre, haut, côtés) ;
// sinon l'objet (meuble, robot, caisse, objet à ramasser) n'est pas dessiné. Tolérant : en cas de doute, on dessine.
const SEE_STEP = 0.5;
export function seesPoint(lvl, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dz);
  const n = Math.ceil(d / SEE_STEP), c = lvl.cell;
  const bi = Math.floor(b.x / c), bj = Math.floor(b.z / c);
  for (let k = 1; k < n; k++) {
    const t = k / n, x = a.x + dx * t, z = a.z + dz * t, y = a.y + dy * t;
    const i = Math.floor(x / c), j = Math.floor(z / c);
    if (i === bi && j === bj) return true;
    const cell = cellAt(lvl, i, j);
    if (cell.solid || cell.fake) { if (y < (cell.top ?? Infinity)) return false; continue; }
    if (cell.ceil - cell.floor < 0.3) return false;                 // porte fermée
    if (y < cell.floor - 0.05 || y > cell.ceil + 0.05) return false;
  }
  return true;
}

export const CULL_NEAR = 6;
export class Culler {
  constructor() { this.items = []; this.next = 0; }
  // holder : objet dont on bascule .visible ; src : objet qui porte la position (suivie s'il bouge) ; r, h : demi-largeur, hauteur
  add(holder, src, r, h) { this.items.push({ holder, src, r, h }); }
  // budget : nombre d'objets testés par appel (à tour de rôle)
  update(lvl, eye, budget = 60) {
    const N = this.items.length;
    for (let k = 0; k < Math.min(budget, N); k++) {
      const it = this.items[this.next];
      this.next = (this.next + 1) % N;
      it.holder.visible = this.sees(lvl, eye, it);
    }
  }
  sees(lvl, eye, { src, r, h }) {
    const { x, y, z } = src.position;
    if (Math.hypot(x - eye.x, z - eye.z) < CULL_NEAR) return true;
    const pts = [[x, y + h * 0.5, z], [x, y + h * 0.95, z], [x - r, y + h * 0.7, z - r], [x + r, y + h * 0.7, z - r], [x - r, y + h * 0.7, z + r], [x + r, y + h * 0.7, z + r]];
    return pts.some(([px, py, pz]) => seesPoint(lvl, eye, { x: px, y: py, z: pz }));
  }
}

// Ce qu'on dessine à l'emplacement d'une lumière : un plafonnier collé au plafond à l'intérieur ; dehors, rien
// (lumière d'ambiance), sauf une ampoule si la lumière est dans un lampadaire (bulb: true) ; bulb: false : rien.
export function bulbKind(light, cell) {
  if (light.bulb === false) return null;
  if (Number.isFinite(cell.ceil)) return 'ceiling';
  return light.bulb ? 'bulb' : null;
}
