// Déclencheurs d'un niveau (énigmes et surprises). Logique pure.
//   def.triggers = [{ id?, when: { … }, delay?, do: [actions], repeat? }]
//   Conditions (toutes doivent être vraies) :
//     enter: [i0, j0, i1, j1]   le joueur est dans ce rectangle de cases (bornes incluses)
//     switches: ['a', 'b']      tous ces interrupteurs (par id) sont allumés
//     killed: 'groupe'          tous les robots de ce groupe sont morts (groupe non vide)
//     pickup: 'jetpack'         objet de ce type ramassé
//     key: 'red'                carte possédée
//     after: 'id'               un autre déclencheur s'est déjà produit
//     phase: 2                  T20 : un chef (type.boss) en vie est à cette phase ou au-delà (2 à 2/3 de sa vie, 3 à 1/3)
//   Actions : renvoyées telles quelles ; le monde exécute open/close/lift/collapse (World.act),
//   le jeu exécute spawn/wake/say/sound/shake.
export class Triggers {
  constructor(defs = [], cell = 2) {
    this.cell = cell;
    this.picked = new Set();
    this.list = defs.map((t, k) => ({ id: t.id ?? 't' + k, when: t.when || {}, actions: t.do || [], delay: t.delay || 0,
      repeat: !!t.repeat, done: false, wait: -1, was: false }));
  }
  pickup(type) { this.picked.add(type); }

  check(w, { player, world, enemies = [] }) {
    if (w.enter) {
      const i = Math.floor(player.x / this.cell), j = Math.floor(player.z / this.cell), [i0, j0, i1, j1] = w.enter;
      if (i < i0 || i > i1 || j < j0 || j > j1) return false;
    }
    if (w.switches && !w.switches.every(id => world?.switches.find(s => s.id === id)?.on)) return false;
    if (w.killed) {
      const g = enemies.filter(e => e.group === w.killed);
      if (!g.length || !g.every(e => e.dead)) return false;
    }
    if (w.pickup && !this.picked.has(w.pickup)) return false;
    if (w.key && !player.keys?.has(w.key)) return false;
    if (w.after && !this.list.find(t => t.id === w.after)?.done) return false;
    if (w.phase && !enemies.some(e => !e.dead && !e.hidden && e.type?.boss && (e.phase ?? 1) >= w.phase)) return false;
    return true;
  }

  update(dt, ctx) {
    const out = [];
    for (const t of this.list) {
      if (t.wait >= 0) {
        t.wait -= dt;
        if (t.wait <= 0) { t.wait = -1; t.done = true; out.push(...t.actions); }
        continue;
      }
      if (t.done && !t.repeat) continue;
      const ok = this.check(t.when, ctx);
      const fire = ok && !t.was;
      t.was = ok;
      if (!fire) continue;
      if (t.delay > 0) t.wait = t.delay;
      else { t.done = true; out.push(...t.actions); }
    }
    return out;
  }
}
