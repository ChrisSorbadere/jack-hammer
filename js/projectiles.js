import { cellAt } from './level.js';

// Point dans un objet solide du décor (camion, caisse…)
function inBox(lvl, p) {
  for (const b of lvl.boxes || []) if (b.blocksRay && p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ && p.y > b.minY && p.y < b.maxY) return true;
  return false;
}

// Projectiles ennemis (boules de plasma) : visibles et esquivables.
const PLAYER_R = 0.4, PLAYER_H = 1.8;
export class Projectiles {
  constructor() { this.list = []; }
  spawn(o, d, speed, damage, opts = {}) {
    const p = { x: o.x, y: o.y, z: o.z, vx: d.x * speed, vy: d.y * speed, vz: d.z * speed, damage, life: opts.life ?? 4, kind: opts.kind ?? 'plasma', owner: opts.owner ?? 'enemy', from: opts.from ?? null };   // T44 : from = robot tireur
    this.list.push(p);
    return p;
  }
  // Renvoie les impacts : { type: 'player' | 'enemy' | 'wall', damage, x, y, z, p, enemy }
  // mirrors (T38) : [{ x, z, y, w, h, nx, nz }] — un rayon réducteur de Jack y rebondit et peut revenir sur lui
  update(dt, lvl, player, enemies = [], mirrors = []) {
    const hits = [];
    const c = lvl.cell;
    this.list = this.list.filter(p => {
      p.life -= dt;
      if (p.life <= 0) return false;
      const n = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy, p.vz) * dt / 0.1));
      for (let k = 0; k < n; k++) {
        const ox = p.x, oz = p.z;
        p.x += p.vx * dt / n; p.y += p.vy * dt / n; p.z += p.vz * dt / n;
        if (p.kind === 'shrink') for (const m of mirrors) {
          const a = (ox - m.x) * m.nx + (oz - m.z) * m.nz, b = (p.x - m.x) * m.nx + (p.z - m.z) * m.nz;
          if (a <= 0 || b > 0) continue;                                     // traverse la face réfléchissante
          if (Math.abs((p.x - m.x) * m.nz - (p.z - m.z) * m.nx) > m.w / 2 || Math.abs(p.y - m.y) > m.h / 2) continue;
          const vn = p.vx * m.nx + p.vz * m.nz;
          p.vx -= 2 * vn * m.nx; p.vz -= 2 * vn * m.nz;
          p.x = ox; p.z = oz; p.owner = 'enemy'; p.reflected = true;         // il revient… vers Jack
        }
        if (p.owner === 'player') {
          const e = enemies.find(e => !e.dead && !e.hidden && Math.hypot(p.x - e.x, p.z - e.z) < e.radius + 0.1 && p.y >= e.y && p.y <= e.y + e.height);
          if (e) { hits.push({ type: 'enemy', enemy: e, damage: p.damage, x: p.x, y: p.y, z: p.z, p }); return false; }
        } else if (player && Math.hypot(p.x - player.x, p.z - player.z) < PLAYER_R && p.y >= player.y && p.y <= player.y + PLAYER_H) {
          hits.push({ type: 'player', damage: p.damage, x: p.x, y: p.y, z: p.z, p });
          return false;
        } else if (p.from) {
          // T44 : le tir d'un robot touche un autre robot sur sa route (ou une caisse)
          const e = enemies.find(e => e !== p.from && !e.dead && !e.hidden && Math.hypot(p.x - e.x, p.z - e.z) < e.radius + 0.05 && p.y >= e.y && p.y <= e.y + e.height);
          if (e) { hits.push({ type: 'enemy', enemy: e, damage: p.damage, x: p.x, y: p.y, z: p.z, p, friendly: true }); return false; }
        }
        const cell = cellAt(lvl, Math.floor(p.x / c), Math.floor(p.z / c));
        if (cell.solid || p.y <= cell.floor || p.y >= cell.ceil || inBox(lvl, p)) {
          hits.push({ type: 'wall', damage: 0, x: p.x - p.vx * dt / n, y: p.y - p.vy * dt / n, z: p.z - p.vz * dt / n, p });
          return false;
        }
      }
      return true;
    });
    return hits;
  }
}
