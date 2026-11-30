// Caisses explosives : cibles immobiles qui explosent quand on les détruit (tir, roquette, autre caisse).
export const BARREL_BLAST = { radius: 4, damage: 110, chain: 0.15 };
export class Barrel {
  constructor({ x, z, y = 0, obj = null, health = 25, radius = 0.45, height = 1.1, box = null }) {
    Object.assign(this, { x, z, y, obj, health, radius, height, box });
    this.isBarrel = true;
    this.dead = false;
  }
  hit(damage) {
    if (this.dead) return null;
    this.health -= damage;
    if (this.health <= 0) { this.dead = true; return 'kill'; }
    return 'hit';
  }
}
