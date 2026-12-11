// Tourelle pilotable (T41, lot 12 de docs/IDEES.md). Logique pure (testée).
//   def.fixtures : { kind: 'turret', x, z, rot } ; E pour s'y installer ou en descendre (Sauter aussi).
//   Mitrailleuse lourde, munitions infinies, mais elle chauffe : à 100 %, 2,5 s de refroidissement forcé.
export const TURRET = { damage: 14, spread: 0.02, range: 70, cooldown: 0.09, heatPerShot: 0.055, cool: 0.45, lock: 2.5, arc: 1.2, eye: 1.05 };

export class Turret {
  constructor(f) { Object.assign(this, { x: f.x, z: f.z, rot: f.rot ?? 0 }); this.heat = 0; this.locked = 0; this.cd = 0; this.user = null; }
  // angle de visée permis : ±arc autour de l'orientation de la tourelle
  clampYaw(yaw) {
    let d = yaw - this.rot;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return this.rot + Math.max(-TURRET.arc, Math.min(TURRET.arc, d));
  }
  tryFire() {
    if (this.cd > 0 || this.locked > 0) return false;
    this.cd = TURRET.cooldown;
    this.heat = Math.min(1, this.heat + TURRET.heatPerShot);
    if (this.heat >= 1) this.locked = TURRET.lock;
    return true;
  }
  update(dt, firing = false) {
    this.cd = Math.max(0, this.cd - dt);
    if (this.locked > 0) { this.locked = Math.max(0, this.locked - dt); this.heat = Math.max(0, this.heat - dt / TURRET.lock); return; }
    if (!firing) this.heat = Math.max(0, this.heat - TURRET.cool * dt);
  }
  get overheated() { return this.locked > 0; }
}
