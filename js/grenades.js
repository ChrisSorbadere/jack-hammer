import { cellAt } from './level.js';

// Grenades lancées par Jack (T31) : arc de chute, rebonds sur murs, sols, plafonds et objets du décor,
// explosion à la fin de la mèche ou au contact d'un robot. Logique pure (testée) ; l'explosion est faite par le jeu.
export const GRENADE = { damage: 110, radius: 4.2, speed: 13, lift: 3.2, fuse: 2.2, cooldown: 0.8, r: 0.09 };
const GRAVITY = 15, BOUNCE = 0.42, FRICTION = 0.72, SUB = 0.05;

function blocked(lvl, x, y, z) {
  const c = lvl.cell, cell = cellAt(lvl, Math.floor(x / c), Math.floor(z / c));
  if (cell.solid || cell.fake) return true;
  // tout objet solide (meuble, caisse, robot, bouche d'incendie) arrête une grenade ou une charge
  for (const b of lvl.boxes || []) if (Number.isFinite(b.maxY) && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && y > b.minY && y < b.maxY) return true;
  return false;
}

// Charges télécommandées (T34) : même vol et mêmes rebonds, sans mèche ni contact ; elles sautent au détonateur.
export const CHARGE = { damage: 140, radius: 4.8, speed: 6.5, lift: 2.2, fuse: Infinity, r: 0.09 };

export class Grenades {
  constructor({ contact = true } = {}) { this.list = []; this.contact = contact; }
  // détonateur : toutes les charges posées sautent (renvoyées dans l'ordre de pose)
  detonate() { const l = this.list; this.list = []; return l; }
  // o : point de départ, d : direction visée (unitaire), vel : vitesse du lanceur (facultatif)
  throw(o, d, vel = null, spec = GRENADE) {
    const g = { x: o.x, y: o.y, z: o.z, vx: d.x * spec.speed + (vel?.x ?? 0), vy: d.y * spec.speed + spec.lift, vz: d.z * spec.speed + (vel?.z ?? 0),
      t: spec.fuse, spin: 0, rest: false };
    this.list.push(g);
    return g;
  }
  // Renvoie { blasts: [grenades qui explosent], bounces: nombre de rebonds sonores }
  update(dt, lvl, enemies = []) {
    const out = { blasts: [], bounces: 0 };
    const r = GRENADE.r, c = lvl.cell;
    this.list = this.list.filter(g => {
      g.t -= dt;
      if (g.t <= 0) { out.blasts.push(g); return false; }
      if (!g.rest) g.vy -= GRAVITY * dt;
      const n = Math.max(1, Math.ceil(Math.hypot(g.vx, g.vy, g.vz) * dt / SUB));
      for (let k = 0; k < n; k++) {
        const h = dt / n;
        // contact d'un robot : explosion immédiate
        if (this.contact && enemies.some(e => !e.dead && !e.hidden && Math.hypot(g.x - e.x, g.z - e.z) < e.radius + r && g.y >= e.y && g.y <= e.y + e.height)) {
          out.blasts.push(g); return false;
        }
        const nx = g.x + g.vx * h, nz = g.z + g.vz * h;
        let ny = g.y + g.vy * h;
        const ci = Math.floor(g.x / c), cj = Math.floor(g.z / c), ni = Math.floor(nx / c), nj = Math.floor(nz / c);
        const here = cellAt(lvl, ci, cj), there = cellAt(lvl, ni, nj);
        // mur, marche trop haute ou objet du décor : rebond horizontal sur l'axe franchi
        const wall = blocked(lvl, nx, ny, nz) || (ni !== ci || nj !== cj) && (there.floor > ny - r + 1e-6 || there.ceil < ny + r);
        if (wall) {
          const hitX = blocked(lvl, nx, ny, g.z) || ni !== ci && (cellAt(lvl, ni, cj).floor > ny - r || cellAt(lvl, ni, cj).ceil < ny + r || cellAt(lvl, ni, cj).solid);
          const hitZ = blocked(lvl, g.x, ny, nz) || nj !== cj && (cellAt(lvl, ci, nj).floor > ny - r || cellAt(lvl, ci, nj).ceil < ny + r || cellAt(lvl, ci, nj).solid);
          if (hitX || !hitZ) g.vx = -g.vx * BOUNCE;
          if (hitZ || !hitX) g.vz = -g.vz * BOUNCE;
          g.vy *= FRICTION;
          if (Math.hypot(g.vx, g.vz) > 1) out.bounces++;
          continue;
        }
        g.x = nx; g.z = nz;
        if (ny - r <= here.floor && ny - r <= there.floor) {          // sol
          ny = there.floor + r;
          if (Math.abs(g.vy) > 1.5) { out.bounces++; g.vy = -g.vy * BOUNCE; } else { g.vy = 0; g.rest = true; }
          g.vx *= FRICTION; g.vz *= FRICTION;
        } else if (ny + r >= there.ceil) {                            // plafond
          ny = there.ceil - r; g.vy = -Math.abs(g.vy) * BOUNCE;
        } else g.rest = false;
        g.y = ny;
      }
      if (g.rest) { const f = Math.exp(-4 * dt); g.vx *= f; g.vz *= f; }
      g.spin += Math.hypot(g.vx, g.vz) * dt * 4;
      return true;
    });
    return out;
  }
}
