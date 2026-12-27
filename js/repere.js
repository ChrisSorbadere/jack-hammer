// T71 : d'où vient le coup ? Un arc rouge autour du viseur, du côté du tireur, pendant une seconde. Logique pure (testée).
export const HIT = { time: 1, max: 4, merge: 0.35 };
// angle par rapport au regard : 0 = devant, π/2 = à droite, ±π = derrière, −π/2 = à gauche ; null si l'origine est sur Jack
export function hitAngle(p, from) {
  const dx = from.x - p.x, dz = from.z - p.z;
  if (Math.hypot(dx, dz) < 0.05) return null;
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
  return Math.atan2(dx * c - dz * s, -dx * s - dz * c);
}
export class HitMarks {
  constructor() { this.list = []; }
  // un deuxième coup du même côté ravive l'arc au lieu d'en ajouter un ; quatre arcs au plus
  add(p, from) {
    const a = from && hitAngle(p, from);
    if (a == null) return null;
    const near = this.list.find(m => { const d = Math.abs(hitAngle(p, m) - a); return Math.min(d, 2 * Math.PI - d) < HIT.merge; });
    const m = near ?? {};
    Object.assign(m, { x: from.x, z: from.z, t: HIT.time });
    if (!near) { this.list.push(m); if (this.list.length > HIT.max) this.list.shift(); }
    return m;
  }
  // arcs à dessiner : ils tournent avec le regard et s'effacent sur la fin
  update(dt, p) {
    for (const m of this.list) m.t -= dt;
    this.list = this.list.filter(m => m.t > 0);
    return this.list.map(m => ({ angle: hitAngle(p, m) ?? 0, alpha: Math.min(1, m.t / 0.4) }));
  }
}
