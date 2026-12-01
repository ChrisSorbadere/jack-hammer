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
    const p = { x: o.x, y: o.y, z: o.z, vx: d.x * speed, vy: d.y * speed, vz: d.z * speed, damage, life: opts.life ?? 4, kind: opts.kind ?? 'plasma', owner: opts.owner ?? 'enemy' };
    this.list.push(p);
    return p;
  }
  // Renvoie les impacts : { type: 'player' | 'enemy' | 'wall', damage, x, y, z, p, enemy }
  update(dt, lvl, player, enemies = []) {
    const hits = [];
    const c = lvl.cell;
    this.list = this.list.filter(p => {
      p.life -= dt;
      if (p.life <= 0) return false;
      const n = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy, p.vz) * dt / 0.1));
      for (let k = 0; k < n; k++) {
        p.x += p.vx * dt / n; p.y += p.vy * dt / n; p.z += p.vz * dt / n;
        if (p.owner === 'player') {
          const e = enemies.find(e => !e.dead && !e.hidden && Math.hypot(p.x - e.x, p.z - e.z) < e.radius + 0.1 && p.y >= e.y && p.y <= e.y + e.height);
          if (e) { hits.push({ type: 'enemy', enemy: e, damage: p.damage, x: p.x, y: p.y, z: p.z, p }); return false; }
        } else if (player && Math.hypot(p.x - player.x, p.z - player.z) < PLAYER_R && p.y >= player.y && p.y <= player.y + PLAYER_H) {
          hits.push({ type: 'player', damage: p.damage, x: p.x, y: p.y, z: p.z, p });
          return false;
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
