import { cellAt } from './level.js';

// Éléments animés du niveau : portes (le plafond de la case descend jusqu'au sol, comme dans les
// jeux des années 90), ascenseurs (le sol monte), clés de couleur, interrupteurs.
// Logique pure : le rendu lit door.open / lift.pos.
export const KEY_NAMES = { red: 'rouge', blue: 'bleue', yellow: 'jaune' };
const DOOR_SPEED = 1.4;     // ouverture complète en ~0,7 s
const LIFT_TIME = 2.0;      // trajet complet d'un ascenseur
const DOOR_DELAY = 4;       // une porte ordinaire se referme après 4 s
const ROCK_TOP = 9.6;       // hauteur d'un éboulement à ciel ouvert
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
      return { cells, key: d.key || null, id: d.id || null, locked: !!d.locked, secret: !!d.secret, timed: d.timed || 0, open: 0, target: 0, timer: 0, held: false, tick: 0 };
    });
    this.lifts = groups(lvl, c => c.lift).map(cells => {
      const l = cells[0].cell.lift;
      return { cells, id: l.id || null, locked: !!l.locked, low: l.low, high: l.high, pos: 0, target: 0 };
    });
    this.keys = (def.keys || []).map(k => ({ ...k, taken: false }));
    this.secrets = groups(lvl, c => c.secret).map(cells => ({ cells, found: false }));
    this.exits = groups(lvl, c => c.exit);
    this.exited = false;
    this.switches = (def.switches || []).map(s => ({ ...s, on: false }));
    // Téléporteurs : plot { id, x, z, to: [x, z, yaw], oneWay (défaut vrai), active (défaut vrai) } ;
    // un aller-retour crée le plot de retour à l'arrivée. Un plot ne renvoie personne tant qu'on n'en est pas sorti.
    this.teleports = [];
    for (const t of def.teleports || []) {
      const [tx, tz, yaw = 0] = t.to;
      this.teleports.push({ id: t.id ?? null, x: t.x, z: t.z, to: { x: tx, z: tz, yaw }, active: t.active !== false, armed: true, secret: !!t.secret });
      if (t.oneWay === false) this.teleports.push({ id: t.id ?? null, x: tx, z: tz, to: { x: t.x, z: t.z, yaw: t.backYaw ?? (yaw + Math.PI) % (2 * Math.PI) }, active: t.active !== false, armed: true, secret: !!t.secret });
    }
    this.pendingCollapse = [];
    this.changes = [];          // murs cassés et éboulements (rejoués au chargement d'une sauvegarde)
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

  // value : position voulue pour un ascenseur (appel) ; sinon bascule
  trigger(id, value) {
    for (const d of this.doors) if (d.id === id) { d.target = 1; d.held = !d.timed; d.timer = 0; }
    for (const l of this.lifts) if (l.id === id) l.target = value ?? 1 - l.target;
  }

  // Actions des déclencheurs (voir triggers.js)
  act(a, p) {
    if (a.open) for (const d of this.doors) if (d.id === a.open) { if (a.unlock) d.locked = false; d.target = 1; d.held = !d.timed; d.timer = 0; }
    if (a.close) for (const d of this.doors) if (d.id === a.close) { d.target = 0; d.held = false; d.timer = 0; d.closing = true; if (a.lock) d.locked = true; }
    if (a.lift) for (const l of this.lifts) if (l.id === a.lift) l.target = a.to ?? 1 - l.target;
    if (a.collapse) for (const [i, j] of a.collapse) this.pendingCollapse.push({ i, j, tex: a.tex });
    if (a.teleport) for (const t of this.teleports) if (t.id === a.teleport) t.active = a.on !== false;
  }

  // Touche E : renvoie un message à afficher, ou null
  // T72 : ce que E ferait devant Jack, pour l'aide à l'écran ; jamais un passage secret ni un interrupteur caché
  ahead(p) {
    const c = this.lvl.cell, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    for (let t = 0.3; t <= 2.4; t += 0.15) {
      const x = p.x + fx * t, z = p.z + fz * t, sw = this.switches.find(s => Math.hypot(s.x - x, s.z - z) < 0.6);
      if (sw) return sw.on || sw.shootable || sw.hidden ? null : 'switch';
      const cell = cellAt(this.lvl, Math.floor(x / c), Math.floor(z / c));
      const door = this.doors.find(d => d.cells.some(e => e.cell === cell));
      if (door) return door.secret || door.locked || door.open > 0.1 ? null : 'door';
      const lift = this.lifts.find(l => l.cells.some(e => e.cell === cell));
      if (lift && !lift.locked) return 'lift';
      if (cell.solid || cell.fake) return null;
      if (t < 1.6 && cell.ceil - cell.floor < 1.75 && cell.ceil - cell.floor > 0.6 && Math.abs(cell.floor - p.y) < 0.4) return 'low';
    }
    return null;
  }
  // T77 : portes essayées et encore fermées (milieu, couleur de carte ou null) — seulement ce que Jack a déjà vu
  triedDoors(keys = new Set()) {
    const c = this.lvl.cell, mid = (d, k) => (d.cells.reduce((t, e) => t + e[k], 0) / d.cells.length + 0.5) * c;
    return this.doors.filter(d => d.tried && d.open < 0.5 && (d.locked || (d.key && !keys.has(d.key)))).map(d => ({ x: mid(d, 'i'), z: mid(d, 'j'), key: d.locked ? null : d.key }));
  }
  use(p) {
    this.lastUsed = null; this.lastLocked = false;
    const c = this.lvl.cell;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    // ascenseur sous les pieds
    const under = cellAt(this.lvl, Math.floor(p.x / c), Math.floor(p.z / c));
    const lift0 = this.lifts.find(l => l.cells.some(x => x.cell === under));
    for (let t = 0.3; t <= 2.4; t += 0.15) {
      const x = p.x + fx * t, z = p.z + fz * t;
      const sw = this.switches.find(s => Math.hypot(s.x - x, s.z - z) < 0.6);
      if (sw?.shootable) return 'Ça ne se pousse pas… Il faudrait peut-être tirer dessus.';
      if (sw) { this.toggle(sw); this.lastUsed = 'switch'; return null; }
      const cell = cellAt(this.lvl, Math.floor(x / c), Math.floor(z / c));
      const door = this.doors.find(d => d.cells.some(e => e.cell === cell));
      if (door) {
        this.lastLocked = !!door.locked || !!(door.key && !p.keys.has(door.key));
        if (this.lastLocked && !door.secret) door.tried = true;               // T77 : notée sur la carte      // T67 : réplique de Jack
        if (door.locked) return 'Cette porte s\'ouvre ailleurs. Je la note sur la carte.';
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

  toggle(sw) { sw.on = !sw.on; if (sw.target) this.trigger(sw.target, sw.value); }

  // Interrupteur « à abattre » touché par un tir (point d'impact) : il s'allume et le reste ; renvoie vrai s'il vient de s'allumer
  shootSwitch(point, radius = 0.5) {
    const c = this.lvl.cell;
    const sw = this.switches.find(s => s.shootable && !s.on && Math.hypot(s.x - point.x, s.z - point.z) < radius
      && Math.abs(cellAt(this.lvl, Math.floor(s.x / c), Math.floor(s.z / c)).floor + (s.y ?? 1.25) - point.y) < 0.6 + radius / 2);
    if (!sw) return false;
    this.toggle(sw);
    return true;
  }

  // Avance le temps ; renvoie les événements (clé ramassée, porte qui bouge…)
  update(dt, p) {
    const events = [];
    for (const d of this.doors) {
      const inside = this.playerIn(d.cells, p);
      if (d.target === 0 && inside && d.open > 0) d.target = 1;          // ne pas écraser le joueur
      else if (d.closing && !inside) { d.target = 0; d.closing = false; }  // fermeture demandée : dès qu'il est passé
      const before = d.open;
      d.open = d.target ? Math.min(1, d.open + DOOR_SPEED * dt) : Math.max(0, d.open - DOOR_SPEED * dt);
      if ((before === 0 && d.open > 0) || (before === 1 && d.open < 1)) events.push({ type: 'door', door: d });
      if (d.open === 1 && !d.held && d.target) {
        d.timer += dt;
        if (d.timed && Math.floor(d.timer) !== Math.floor(d.timer - dt)) events.push({ type: 'tick', door: d });
        if (d.timer >= (d.timed || DOOR_DELAY) && !inside) { d.target = 0; d.timer = 0; }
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
    if (!this.exited) {
      const ex = this.exits.find(cells => this.playerIn(cells, p));
      if (ex) { this.exited = true; events.push({ type: 'exit', secret: ex[0].cell.secretExit ?? null }); }   // T41 : sortie secrète
    }
    for (const t of this.teleports) {
      const d = Math.hypot(p.x - t.x, p.z - t.z);
      if (d > 1.1) t.armed = true;
      if (!t.active || !t.armed || d > 0.7) continue;
      for (const u of this.teleports) if (Math.hypot(u.x - t.to.x, u.z - t.to.z) < 1.1) u.armed = false;   // pas de renvoi immédiat
      events.push({ type: 'teleport', to: { ...t.to }, from: { x: t.x, z: t.z } });
      break;
    }
    // éboulements : chaque case tombe dès que le joueur n'y est plus
    if (this.pendingCollapse.length) {
      const c = this.lvl.cell, fallen = [];
      this.pendingCollapse = this.pendingCollapse.filter(k => {
        if (this.playerIn([k], p)) return true;
        if (this.collapseCell(k)) fallen.push({ i: k.i, j: k.j, x: (k.i + 0.5) * c, z: (k.j + 0.5) * c });
        return false;
      });
      if (fallen.length) events.push({ type: 'collapse', cells: fallen });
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
      this.breakCell(i, j);
      out.push({ i, j, x: (i + 0.5) * c, z: (j + 0.5) * c });
    }
    return out;
  }

  breakCell(i, j) {
    const cell = cellAt(this.lvl, i, j), b = cell.breakable;
    if (!b) return;
    cell.solid = false;
    cell.floor = cell.baseFloor = b.floor ?? 0;
    cell.ceil = cell.baseCeil = b.ceil ?? cell.floor + 3.2;
    cell.breakable = null;
    this.changes.push({ type: 'break', i, j });
  }

  collapseCell({ i, j, tex }) {
    const cell = cellAt(this.lvl, i, j);
    if (cell.solid) return false;
    cell.top = Number.isFinite(cell.baseCeil) ? cell.baseCeil : ROCK_TOP;
    cell.solid = true; cell.door = null; cell.lift = null;
    if (tex) cell.wallTex = tex;
    for (const d of this.doors) d.cells = d.cells.filter(x => x.cell !== cell);
    for (const l of this.lifts) l.cells = l.cells.filter(x => x.cell !== cell);
    this.changes.push({ type: 'collapse', i, j, tex });
    return true;
  }

  // Rejoue les changements d'une sauvegarde
  replay(changes = []) {
    for (const k of changes) k.type === 'break' ? this.breakCell(k.i, k.j) : this.collapseCell(k);
    this.apply();
  }
}
