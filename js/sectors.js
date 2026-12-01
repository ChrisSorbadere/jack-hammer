// Grands niveaux : découpage en secteurs et économies de calcul. Logique pure.
//  - géométrie fusionnée par secteur de 16 × 16 cases : Three.js ne dessine que les secteurs dans le champ de vision ;
//  - réserve fixe de lumières ponctuelles (le coût par pixel dépend du nombre de lumières, et en changer
//    oblige à recompiler les shaders) : on y place les lumières du niveau les plus proches du joueur ;
//  - robots lointains au repos « endormis » : ni réflexion ni animation.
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
      .filter(o => o.d < (o.l.distance || 20) + this.margin)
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
