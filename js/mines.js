import { raycastLevel } from './combat.js';

// Mines laser (T34) : posées sur un mur, un rayon rouge part droit devant ; tout ce qui le coupe (robot ou Jack)
// la fait sauter, une fois armée. Logique pure (testée) ; l'explosion est faite par le jeu.
export const MINE = { damage: 120, radius: 4.2, arm: 1.5, reach: 1.8, maxBeam: 30, delay: 0.12,
  floorReach: 3, prox: 1.5 };   // T57 : mine posée au sol, sans rayon : saute quand un corps passe à moins de prox m

export class Mines {
  constructor() { this.list = []; }
  // p : point touché sur le mur, n : normale du mur (horizontale) ; la longueur du rayon s'arrête au premier obstacle
  place(lvl, p, n, beamY = null) {
    if (Math.abs(n.y ?? 0) > 0.5) {                     // T57 : au sol
      const m = { x: p.x, y: p.y + 0.02, z: p.z, nx: 0, nz: 1, len: 0, floor: true, arm: MINE.arm, fuse: -1 };
      this.list.push(m);
      return m;
    }
    const o = { x: p.x + n.x * 0.06, y: beamY ?? p.y, z: p.z + n.z * 0.06 };
    const hit = raycastLevel(lvl, o, { x: n.x, y: 0, z: n.z }, MINE.maxBeam);
    const m = { x: o.x, y: o.y, z: o.z, nx: n.x, nz: n.z, len: hit ? hit.dist : MINE.maxBeam, arm: MINE.arm, fuse: -1 };
    this.list.push(m);
    return m;
  }
  // Le rayon coupe-t-il ce corps (cylindre { x, z, y, radius, height }) ?
  static crosses(m, e) {
    if (m.floor) return !e.jack && e.y < m.y + 1.2 && e.y + e.height > m.y - 0.3 && Math.hypot(e.x - m.x, e.z - m.z) - e.radius < MINE.prox;
    if (m.y < e.y || m.y > e.y + e.height) return false;
    const dx = e.x - m.x, dz = e.z - m.z, t = dx * m.nx + dz * m.nz;
    if (t < 0 || t > m.len + e.radius) return false;
    return Math.abs(dx * m.nz - dz * m.nx) < e.radius;
  }
  // bodies : robots et joueur ; renvoie les mines qui explosent maintenant
  update(dt, bodies) {
    const out = [];
    this.list = this.list.filter(m => {
      if (m.arm > 0) { m.arm -= dt; return true; }
      if (m.fuse < 0 && bodies.some(b => !b.dead && !b.hidden && Mines.crosses(m, b))) m.fuse = MINE.delay;
      if (m.fuse >= 0 && (m.fuse -= dt) < 0) { out.push(m); return false; }
      return true;
    });
    return out;
  }
  // une explosion proche fait sauter les mines voisines (réaction en chaîne)
  trigger(p, radius) {
    for (const m of this.list) if (m.fuse < 0 && Math.hypot(m.x - p.x, m.y - p.y, m.z - p.z) < radius) { m.arm = 0; m.fuse = MINE.delay * 2; }
  }
}
