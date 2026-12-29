// Sauvegarde libre : instantané de la partie (joueur, armes, monde, robots, objets) en JSON,
// et emplacements dans le stockage local (5 emplacements + sauvegarde rapide).
export const SLOTS = [1, 2, 3, 4, 5, 'quick', 'auto'];      // auto (T69) : écrite par le jeu, jamais mêlée à F5
const PREFIX = 'jh-save-';
const key = o => o.type + '@' + o.x + ',' + o.z;

export function snapshot(g) {
  const { player: p, stats, weapons: w, world } = g;
  return {
    v: 1,
    level: g.def.id ?? g.def.name,
    difficulty: g.difficulty ?? 'normal',
    time: g.time ?? 0, kills: g.kills ?? 0,
    player: { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, keys: [...p.keys], jetpack: { owned: p.jetpack.owned, fuel: p.jetpack.fuel }, items: p.items?.save() },
    stats: { health: stats.health, armor: stats.armor },
    weapons: { owned: [...w.owned], ammo: { ...w.ammo }, current: w.current, grenades: w.grenades, detonator: !!w.detonator, upgrades: [...(w.upgrades ?? [])] },
    world: {
      doors: world.doors.map(d => ({ open: d.open, target: d.target, locked: d.locked, held: d.held, tried: !!d.tried })),
      lifts: world.lifts.map(l => ({ pos: l.pos, target: l.target })),
      keys: world.keys.map(k => k.taken),
      switches: world.switches.map(s => s.on),
      secrets: world.secrets.map(s => s.found),
      teleports: world.teleports.map(t => t.active),
      changes: world.changes.slice(),
    },
    triggers: { done: g.triggers.list.filter(t => t.done).map(t => t.id), picked: [...g.triggers.picked] },
    enemies: g.enemies.map(e => ({ name: e.name, dead: e.dead, health: e.health, x: e.x, z: e.z, y: e.y, hidden: !!e.hidden, awake: e.state !== 'idle' })),
    pickups: g.pickups.filter(o => o.taken).map(key),
    barrels: g.barrels.filter(b => b.dead).map(b => b.x + ',' + b.z),
    drops: g.pickups.filter(o => o.dropped && !o.taken).map(o => ({ type: o.type, x: o.x, z: o.z })),   // butin lâché, pas encore ramassé
    stashes: (g.usables ?? []).filter(u => u.searched).map(u => u.x + ',' + u.z),                       // cachettes déjà fouillées
    notes: [...(g.notesRead ?? [])],                                                                     // T69 : notes lues
    automap: g.automap?.save(),
    style: g.style?.save(),
    power: g.power?.save(),                                                                              // T49 : pannes de courant                                                                              // T43 : points de style du niveau
    carry: g.carry ?? null,                                                                               // T68 : équipement de l'entrée du niveau
    returnAfter: g.returnAfter ?? null,                                                                   // T41 : après un niveau secret
    arenas: g.arenas?.save(),                                                                            // T40                                                                          // T39
    // T34 : charges et mines posées
    explosives: g.charges ? { charges: g.charges.list.map(c => ({ x: c.x, y: c.y, z: c.z })), mines: g.mines.list.map(m => ({ x: m.x, y: m.y, z: m.z, nx: m.nx, nz: m.nz, len: m.len })) } : undefined,
    broken: g.broken ? Object.fromEntries(Object.entries(g.broken).map(([k, v]) => [k, [...v]])) : undefined,   // T32 : vitres, lumières, miroirs, bouches d'incendie
  };
}

// Applique un instantané à une partie fraîchement chargée du même niveau.
// hooks.killEnemy(e) : retire un robot mort ; hooks.wakeEnemy(e) : robot en alerte ; hooks.revealEnemy(e) ;
// hooks.spawnPickup(type, x, z) : butin lâché ; hooks.searched(u) : cachette déjà fouillée (carton ouvert)
// hooks.broken(kind, index) : vitre, lumière, miroir ou bouche d'incendie déjà cassé (T32)
export function restore(g, d, hooks = {}) {
  const { player: p, stats, weapons: w, world } = g;
  Object.assign(p, { x: d.player.x, y: d.player.y, z: d.player.z, yaw: d.player.yaw, pitch: d.player.pitch ?? 0, vy: 0 });   // T90 : une sauvegarde faite écran noir a un regard vide
  p.keys = new Set(d.player.keys);
  p.jetpack = { owned: d.player.jetpack.owned, active: false, fuel: d.player.jetpack.fuel };
  if (d.player.items && p.items) p.items.load(d.player.items);
  stats.health = d.stats.health; stats.armor = d.stats.armor;
  w.owned = new Set([...d.weapons.owned, 'pistol']);          // pistolet : toujours en poche (anciennes sauvegardes aussi)
  Object.assign(w.ammo, d.weapons.ammo);
  if (Number.isFinite(d.weapons.grenades)) w.grenades = d.weapons.grenades;
  w.detonator = !!d.weapons.detonator;
  if (w.upgrades) w.upgrades = new Set(d.weapons.upgrades ?? []);             // T48
  w.current = w.owned.has(d.weapons.current) ? d.weapons.current : 'shotgun';
  d.world.doors.forEach((s, k) => { const x = world.doors[k]; if (x) Object.assign(x, s, { timer: 0 }); });
  d.world.lifts.forEach((s, k) => { const x = world.lifts[k]; if (x) Object.assign(x, s); });
  d.world.keys.forEach((t, k) => { if (world.keys[k]) world.keys[k].taken = t; });
  d.world.switches.forEach((on, k) => { if (world.switches[k]) world.switches[k].on = on; });
  d.world.secrets.forEach((f, k) => { if (world.secrets[k]) world.secrets[k].found = f; });
  (d.world.teleports || []).forEach((a, k) => { if (world.teleports[k]) world.teleports[k].active = a; });
  world.replay(d.world.changes);
  for (const t of g.triggers.list) if (d.triggers.done.includes(t.id)) { t.done = true; t.was = true; }
  for (const x of d.triggers.picked) g.triggers.pickup(x);
  for (const s of d.enemies) {
    const e = g.enemies.find(e => e.name === s.name);
    if (!e) continue;
    if (s.dead) { hooks.killEnemy?.(e); continue; }
    e.health = s.health; e.x = s.x; e.z = s.z; e.y = s.y ?? e.y;
    e.obj.position.x = s.x; e.obj.position.z = s.z;
    if (e.hidden && !s.hidden) hooks.revealEnemy?.(e);
    if (s.awake) hooks.wakeEnemy?.(e);
  }
  for (const o of g.pickups) if (d.pickups.includes(key(o))) { o.taken = true; if (o.mesh) o.mesh.visible = false; }
  for (const o of d.drops ?? []) hooks.spawnPickup?.(o.type, o.x, o.z);
  for (const u of g.usables ?? []) if ((d.stashes ?? []).includes(u.x + ',' + u.z)) { u.searched = true; hooks.searched?.(u); }
  if (d.automap && g.automap) g.automap.load(d.automap);
  if (d.style && g.style) g.style.load(d.style);
  if (d.power && g.power) g.power.load(d.power);
  g.returnAfter = d.returnAfter ?? null;
  if (d.arenas && g.arenas) g.arenas.load(d.arenas);
  if (d.explosives && g.charges) {
    g.charges.list = d.explosives.charges.map(c => ({ ...c, vx: 0, vy: 0, vz: 0, t: Infinity, spin: 0, rest: true }));
    g.mines.list = d.explosives.mines.map(m => ({ ...m, arm: 0.5, fuse: -1 }));
  }
  for (const [kind, list] of Object.entries(d.broken ?? {})) for (const k of list) hooks.broken?.(kind, k);
  for (const b of g.barrels) if (d.barrels.includes(b.x + ',' + b.z)) { b.dead = true; if (b.obj) b.obj.visible = false; }
  g.time = d.time; g.kills = d.kills; g.difficulty = d.difficulty;
}

// T69 : quand sauvegarder tout seul — à chaque changement de zone, dès que la situation est calme (jamais en danger).
export class AutoSave {
  constructor(gap = 20) { this.gap = gap; this.wait = 0; this.zone = undefined; this.due = false; }
  update(dt, zone, calm) {
    this.wait = Math.max(0, this.wait - dt);
    if (zone != null && zone !== this.zone) { if (this.zone !== undefined) this.due = true; this.zone = zone; }
    if (!this.due || this.wait > 0 || !calm()) return false;
    this.due = false; this.wait = this.gap; return true;
  }
}

// T68 : équipement à l'entrée du niveau, pour « Recommencer ». Une sauvegarde d'avant la v0.86.0 ne le contient pas :
// hors du premier niveau, on garde alors les armes de la sauvegarde plutôt que de tout perdre.
export function carryOf(d, first = 'centre-ville') {
  if (d.carry !== undefined) return d.carry;
  if (d.level === first) return null;
  const w = d.weapons, p = d.player;
  return { health: 100, armor: d.stats.armor, owned: [...w.owned], ammo: { ...w.ammo }, current: w.current, grenades: w.grenades, upgrades: [...(w.upgrades ?? [])],
    jetpack: { owned: p.jetpack.owned, fuel: p.jetpack.fuel }, items: p.items ?? {}, returnAfter: d.returnAfter ?? null };
}

export class SaveSlots {
  constructor(storage = globalThis.localStorage) { this.storage = storage; }
  read(slot) {
    try {
      const o = JSON.parse(this.storage?.getItem(PREFIX + slot) ?? 'null');
      return o && typeof o === 'object' && o.data?.player && o.data?.level ? o.data : null;
    } catch { return null; }
  }
  info(slot) {
    try {
      const o = JSON.parse(this.storage?.getItem(PREFIX + slot) ?? 'null');
      if (o?.data?.player) return { slot, empty: false, label: o.label, date: o.date, health: o.data.stats?.health };
    } catch { /* abîmée */ }
    return { slot, empty: true };
  }
  list() { return SLOTS.map(s => this.info(s)); }
  write(slot, data, label, date = Date.now()) {
    try { this.storage.setItem(PREFIX + slot, JSON.stringify({ label, date, data })); return true; }
    catch { return false; }                               // stockage plein ou bloqué : au jeu de prévenir
  }
  latest() {
    const all = this.list().filter(x => !x.empty).sort((a, b) => b.date - a.date);
    return all[0] ?? null;
  }
}
