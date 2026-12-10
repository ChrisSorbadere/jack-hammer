// Ustensiles (T37, lot 8 de docs/IDEES.md) : inventaire de Jack. Logique pure (testée).
//   vision nocturne : charge en %, s'use quand elle est allumée ; bottes étanches : charge en %, s'usent seulement
//   sur un sol toxique (elles s'enfilent d'elles-mêmes) ; leurre holographique et stimulant : à l'unité.
export const ITEMS = {
  nightvision: { name: 'Vision nocturne', short: 'Vision', kind: 'charge', drain: 4, give: 100, max: 100 },
  boots: { name: 'Bottes étanches', short: 'Bottes', kind: 'charge', drain: 6, give: 100, max: 100 },
  holo: { name: 'Leurre holographique', short: 'Leurre', kind: 'count', give: 1, max: 3, time: 10 },
  stim: { name: 'Stimulant', short: 'Stimulant', kind: 'count', give: 1, max: 3, time: 12 },
};
export const ITEM_ORDER = ['nightvision', 'boots', 'holo', 'stim'];
// effet du stimulant : vitesse et force des coups
export const STIM = { speed: 1.45, melee: 2 };
// sol toxique (légende hazard: 'toxic') : dégâts par seconde sans bottes
export const TOXIC = { dps: 10 };

export class Inventory {
  constructor() {
    this.have = {};            // id → charge (%) ou nombre
    this.selected = null;
    this.on = { nightvision: false };
    this.timers = { holo: 0, stim: 0 };
  }
  owns(id) { return (this.have[id] ?? 0) > 0; }
  list() { return ITEM_ORDER.filter(id => this.owns(id)); }
  // ramasser : renvoie la quantité ajoutée (0 : plein, l'objet reste au sol)
  give(id) {
    const I = ITEMS[id];
    if (!I) return 0;
    const before = this.have[id] ?? 0;
    this.have[id] = Math.min(I.max, before + I.give);
    if (!this.selected || !this.owns(this.selected)) this.selected = id;
    return this.have[id] - before;
  }
  cycle(dir) {
    const l = this.list();
    if (!l.length) return null;
    const k = l.indexOf(this.selected);
    this.selected = l[(k + dir + l.length) % l.length];
    return this.selected;
  }
  // utiliser : renvoie { ok, id, on? } ou { ok: false, why }
  use(id = this.selected) {
    const I = ITEMS[id];
    if (!I || !this.owns(id)) return { ok: false, why: 'none' };
    if (id === 'nightvision') { this.on.nightvision = !this.on.nightvision; return { ok: true, id, on: this.on.nightvision }; }
    if (id === 'boots') return { ok: false, why: 'auto' };
    if (this.timers[id] > 0) return { ok: false, why: 'busy' };
    this.have[id]--;
    this.timers[id] = I.time;
    if (!this.owns(this.selected)) this.selected = this.list()[0] ?? null;
    return { ok: true, id };
  }
  get stim() { return this.timers.stim > 0; }
  get holo() { return this.timers.holo > 0; }
  // ctx.toxic : Jack marche sur un sol toxique ; renvoie { damage, ended: [ids terminés], bootsUsed }
  update(dt, { toxic = false } = {}) {
    const out = { damage: 0, ended: [], bootsUsed: false };
    if (this.on.nightvision) {
      this.have.nightvision = Math.max(0, this.have.nightvision - ITEMS.nightvision.drain * dt);
      if (this.have.nightvision <= 0) { this.on.nightvision = false; out.ended.push('nightvision'); }
    }
    if (toxic) {
      if (this.owns('boots')) { this.have.boots = Math.max(0, this.have.boots - ITEMS.boots.drain * dt); out.bootsUsed = true; if (!this.owns('boots')) out.ended.push('boots'); }
      else out.damage = TOXIC.dps * dt;
    }
    for (const id of ['holo', 'stim']) if (this.timers[id] > 0 && (this.timers[id] -= dt) <= 0) { this.timers[id] = 0; out.ended.push(id); }
    if (this.selected && !this.owns(this.selected)) this.selected = this.list()[0] ?? null;
    return out;
  }
  save() { return { have: { ...this.have }, selected: this.selected }; }
  load(d) { if (!d) return; this.have = { ...d.have }; this.selected = d.selected ?? this.list()[0] ?? null; }
}
