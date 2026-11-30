import { cellAt } from './level.js';

// Éléments animés du niveau : portes (le plafond de la case descend jusqu'au sol, comme dans les
// jeux des années 90), ascenseurs (le sol monte), clés de couleur, interrupteurs.
// Logique pure : le rendu lit door.open / lift.pos.
export const KEY_NAMES = { red: 'rouge', blue: 'bleue', yellow: 'jaune' };
const DOOR_SPEED = 1.4;     // ouverture complète en ~0,7 s
const LIFT_TIME = 2.0;      // trajet complet d'un ascenseur
const DOOR_DELAY = 4;       // une porte ordinaire se referme après 4 s
const BODY = 0.4;           // demi-largeur du joueur pour « est dans l'encadrement »

function groups(lvl, pick) {
  const seen = new Set(), out = [];
  for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) {
    const c = cellAt(lvl, i, j);
    if (!pick(c) || seen.has(i + ',' + j)) continue;
    const cells = [], stack = [[i, j]];
    seen.add(i + ',' + j);
    while (stack.length) {
      const [a, b] = stack.pop();
      cells.push({ i: a, j: b, cell: cellAt(lvl, a, b) });
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = cellAt(lvl, a + di, b + dj), k = (a + di) + ',' + (b + dj);
        if (!seen.has(k) && pick(n) && n.ch === c.ch) { seen.add(k); stack.push([a + di, b + dj]); }
      }
    }
    out.push(cells);
  }
  return out;
}

export class World {
  constructor(lvl) {
    this.lvl = lvl;
    const def = lvl.def || {};
    this.doors = groups(lvl, c => c.door).map(cells => {
      const d = cells[0].cell.door;
      return { cells, key: d.key || null, id: d.id || null, locked: !!d.locked, secret: !!d.secret, open: 0, target: 0, timer: 0, held: false };
    });
    this.lifts = groups(lvl, c => c.lift).map(cells => {
      const l = cells[0].cell.lift;
      return { cells, id: l.id || null, locked: !!l.locked, low: l.low, high: l.high, pos: 0, target: 0 };
    });
    this.keys = (def.keys || []).map(k => ({ ...k, taken: false }));
    this.secrets = groups(lvl, c => c.secret).map(cells => ({ cells, found: false }));
    this.switches = (def.switches || []).map(s => ({ ...s, on: false }));
    this.apply();
  }

  apply() {
    for (const d of this.doors) for (const { cell } of d.cells) cell.ceil = cell.floor + d.open * (cell.baseCeil - cell.floor);
    for (const l of this.lifts) for (const { cell } of l.cells) cell.floor = l.low + l.pos * (l.high - l.low);
  }

  playerIn(cells, p) {
    const c = this.lvl.cell;
    return cells.some(({ i, j }) => p.x + BODY > i * c && p.x - BODY < (i + 1) * c && p.z + BODY > j * c && p.z - BODY < (j + 1) * c);
  }

  trigger(id) {
    for (const d of this.doors) if (d.id === id) { d.target = 1; d.held = true; }
    for (const l of this.lifts) if (l.id === id) l.target = 1 - l.target;
  }

  // Touche E : renvoie un message à afficher, ou null
  use(p) {
    this.lastUsed = null;
    const c = this.lvl.cell;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    // ascenseur sous les pieds
    const under = cellAt(this.lvl, Math.floor(p.x / c), Math.floor(p.z / c));
    const lift0 = this.lifts.find(l => l.cells.some(x => x.cell === under));
    for (let t = 0.3; t <= 2.4; t += 0.15) {
      const x = p.x + fx * t, z = p.z + fz * t;
      const sw = this.switches.find(s => Math.hypot(s.x - x, s.z - z) < 0.6);
      if (sw) { sw.on = !sw.on; this.trigger(sw.target); this.lastUsed = 'switch'; return null; }
      const cell = cellAt(this.lvl, Math.floor(x / c), Math.floor(z / c));
      const door = this.doors.find(d => d.cells.some(e => e.cell === cell));
      if (door) {
        if (door.locked) return 'Cette porte s\'ouvre ailleurs.';
        if (door.key && !p.keys.has(door.key)) return `Il faut la carte ${KEY_NAMES[door.key] || door.key}.`;
        if (door.secret) { door.target = 1; door.held = true; this.lastUsed = 'secret'; return null; }
        door.target = door.open > 0.5 && door.target === 1 ? 0 : 1;
        door.timer = 0;
        return null;
      }
      const lift = this.lifts.find(l => l.cells.some(e => e.cell === cell));
      if (lift && !lift.locked) { lift.target = 1 - lift.target; return null; }
      if (cell.solid) break;
    }
    if (lift0 && !lift0.locked) { lift0.target = 1 - lift0.target; return null; }
    return null;
  }

  // Avance le temps ; renvoie les événements (clé ramassée, porte qui bouge…)
  update(dt, p) {
    const events = [];
    for (const d of this.doors) {
      const inside = this.playerIn(d.cells, p);
      if (d.target === 0 && inside && d.open > 0) d.target = 1;          // ne pas écraser le joueur
      const before = d.open;
      d.open = d.target ? Math.min(1, d.open + DOOR_SPEED * dt) : Math.max(0, d.open - DOOR_SPEED * dt);
      if ((before === 0 && d.open > 0) || (before === 1 && d.open < 1)) events.push({ type: 'door', door: d });
      if (d.open === 1 && !d.held) {
        d.timer += dt;
        if (d.timer >= DOOR_DELAY && !inside) { d.target = 0; d.timer = 0; }
      }
    }
    for (const l of this.lifts) {
      const before = l.pos;
      l.pos = l.target ? Math.min(1, l.pos + dt / LIFT_TIME) : Math.max(0, l.pos - dt / LIFT_TIME);
      if (before !== l.pos && (before === 0 || before === 1)) events.push({ type: 'lift', lift: l });
    }
    for (const k of this.keys) {
      if (k.taken) continue;
      if (Math.hypot(k.x - p.x, k.z - p.z) < 0.9 && Math.abs((k.y ?? p.y) - p.y) < 1.5) {
        k.taken = true; p.keys.add(k.color);
        events.push({ type: 'key', color: k.color, key: k });
      }
    }
    for (const s of this.secrets) {
      if (s.found || !this.playerIn(s.cells, p)) continue;
      s.found = true;
      events.push({ type: 'secret', found: this.secrets.filter(x => x.found).length, total: this.secrets.length });
    }
    this.apply();
    return events;
  }

  // Explosion : ouvre les murs fissurés dont la case est à moins de radius ; renvoie les cases ouvertes
  breakAt(p, radius) {
    const c = this.lvl.cell, out = [];
    for (let j = 0; j < this.lvl.height; j++) for (let i = 0; i < this.lvl.width; i++) {
      const cell = cellAt(this.lvl, i, j);
      if (!cell.solid || !cell.breakable) continue;
      const dx = Math.max(i * c - p.x, 0, p.x - (i + 1) * c), dz = Math.max(j * c - p.z, 0, p.z - (j + 1) * c);
      if (Math.hypot(dx, dz) > radius) continue;
      const b = cell.breakable;
      cell.solid = false;
      cell.floor = cell.baseFloor = b.floor ?? 0;
      cell.ceil = cell.baseCeil = b.ceil ?? cell.floor + 3.2;
      cell.breakable = null;
      out.push({ i, j, x: (i + 0.5) * c, z: (j + 0.5) * c });
    }
    return out;
  }
}
