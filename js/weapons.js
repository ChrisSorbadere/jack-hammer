// Armes du joueur : possession, cadence, munitions. Les effets sont appliqués par le jeu.
export const WEAPONS = {
  shotgun: { name: 'Fusil à pompe', slot: 1, kind: 'hitscan', pellets: 8, spread: 0.075, damage: 9, range: 45, cooldown: 0.9, startAmmo: 24, maxAmmo: 50 },
  machinegun: { name: 'Mitrailleuse', slot: 2, kind: 'hitscan', pellets: 1, spread: 0.028, damage: 7, range: 60, cooldown: 0.09, startAmmo: 0, maxAmmo: 250 },
  rocket: { name: 'Lance-roquettes', slot: 3, kind: 'rocket', speed: 22, damage: 130, radius: 4.5, cooldown: 0.95, startAmmo: 0, maxAmmo: 20 },
};
export const ORDER = ['shotgun', 'machinegun', 'rocket'];
export const KICK = { damage: 30, range: 1.7, cooldown: 0.55, knockback: 3 };

export class Weapons {
  constructor() {
    this.current = 'shotgun';
    this.owned = new Set(['shotgun']);
    this.ammo = Object.fromEntries(ORDER.map(id => [id, WEAPONS[id].startAmmo]));
    this.cool = 0;
    this.kickCool = 0;
    this.switchT = 0;       // > 0 : arme en train d'être changée (pas de tir)
  }
  get spec() { return WEAPONS[this.current]; }
  get empty() { return (this.ammo[this.current] ?? 0) <= 0; }
  update(dt) {
    this.cool = Math.max(0, this.cool - dt);
    this.kickCool = Math.max(0, this.kickCool - dt);
    this.switchT = Math.max(0, this.switchT - dt);
  }
  give(id, ammo = 0) {
    const isNew = !this.owned.has(id);
    this.owned.add(id);
    this.addAmmo(id, ammo);
    return isNew;
  }
  addAmmo(id, n) {
    const before = this.ammo[id];
    this.ammo[id] = Math.min(WEAPONS[id].maxAmmo, this.ammo[id] + n);
    return this.ammo[id] - before;
  }
  select(id) {
    if (!this.owned.has(id)) return false;
    if (id !== this.current) { this.current = id; this.switchT = 0.3; this.cool = Math.max(this.cool, 0.3); }
    return true;
  }
  // Arme suivante (dir = 1) ou précédente (-1) parmi celles possédées et chargées
  cycle(dir) {
    const k = ORDER.indexOf(this.current);
    for (let n = 1; n < ORDER.length; n++) {
      const id = ORDER[(k + dir * n + ORDER.length * 3) % ORDER.length];
      if (this.owned.has(id) && this.ammo[id] > 0) { this.select(id); return id; }
    }
    return this.current;
  }
  tryFire() {
    if (this.cool > 0 || this.switchT > 0 || this.empty) return false;
    this.ammo[this.current]--;
    this.cool = this.spec.cooldown;
    return true;
  }
  tryKick() {
    if (this.kickCool > 0) return false;
    this.kickCool = KICK.cooldown;
    return true;
  }
}
