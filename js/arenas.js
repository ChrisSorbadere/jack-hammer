// Arènes à vagues (T40, lot 11 de docs/IDEES.md). Logique pure (testée).
//   def.arenas : [{ id, area: [i0, j0, i1, j1] (cases, bornes comprises), doors: ['idPorte', …] (fermées et verrouillées
//   pendant le combat), waves: ['groupe1', 'groupe2', …] (robots cachés `enemy: { hidden, group }`), pause: 2 }]
// update() renvoie des événements : { type: 'start' | 'wave' | 'clear', arena, group?, n? } que le jeu exécute.
export class Arenas {
  constructor(defs = [], cell = 2) {
    this.cell = cell;
    this.list = defs.map(a => ({ ...a, state: 'wait', wave: -1, t: 0 }));
  }
  inside(a, p) {
    const [i0, j0, i1, j1] = a.area, c = this.cell;
    return p.x >= i0 * c && p.x < (i1 + 1) * c && p.z >= j0 * c && p.z < (j1 + 1) * c;
  }
  update(dt, player, enemies) {
    const out = [];
    for (const a of this.list) {
      if (a.state === 'done') continue;
      if (a.state === 'wait') {
        if (!this.inside(a, player)) continue;
        a.state = 'fight'; a.t = 0.8;
        out.push({ type: 'start', arena: a });
        continue;
      }
      // combat : vague suivante quand la précédente est détruite (après une courte pause)
      const cur = a.waves[a.wave];
      const alive = cur ? enemies.some(e => e.group === cur && !e.dead) : false;
      if (alive) continue;
      if ((a.t -= dt) > 0) continue;
      if (a.wave + 1 < a.waves.length) {
        a.wave++; a.t = a.pause ?? 2;
        out.push({ type: 'wave', arena: a, group: a.waves[a.wave], n: a.wave + 1 });
      } else {
        a.state = 'done';
        out.push({ type: 'clear', arena: a });
      }
    }
    return out;
  }
  save() { return this.list.map(a => ({ id: a.id, state: a.state, wave: a.wave })); }
  // au chargement : une arène en plein combat reprend à la vague en cours
  load(d = []) {
    for (const s of d) { const a = this.list.find(x => x.id === s.id); if (a) { a.state = s.state; a.wave = s.wave; a.t = 1; } }
  }
}
