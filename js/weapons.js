// Armes du joueur : cadence, munitions. Les effets (dégâts, rayons) sont appliqués par le jeu.
export const WEAPONS = {
  shotgun: { name: 'Fusil à pompe', pellets: 8, spread: 0.075, damage: 9, range: 45, cooldown: 0.9, startAmmo: 24, maxAmmo: 50 },
};
export const KICK = { damage: 30, range: 1.7, cooldown: 0.55, knockback: 3 };

export class Weapons {
  constructor() {
    this.current = 'shotgun';
    this.ammo = { shotgun: WEAPONS.shotgun.startAmmo };
    this.cool = 0;
    this.kickCool = 0;
  }
  get spec() { return WEAPONS[this.current]; }
  get empty() { return (this.ammo[this.current] ?? 0) <= 0; }
  update(dt) { this.cool = Math.max(0, this.cool - dt); this.kickCool = Math.max(0, this.kickCool - dt); }
  tryFire() {
    if (this.cool > 0 || this.empty) return false;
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
