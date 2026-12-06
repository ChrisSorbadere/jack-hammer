import { moveCircle, groundAt, ceilAt, HEAD } from './physics.js';

export const PLAYER = { radius: 0.35, eye: 1.6, walk: 5, run: 8.5, jump: 5.2, gravity: 16, crouchHeight: 1.0, crouchEye: 0.8 };
// Jetpack : vitesse verticale, consommation (unités/s, réservoir de 100), altitude max au-dessus du sol
export const JET = { climb: 4.5, sink: 4, drain: 7, maxAltitude: 6.5 };

export class Player {
  constructor(start) {
    this.x = start.x; this.z = start.z;
    this.y = 0; this.vy = 0;
    this.yaw = 0; this.pitch = 0;
    this.onGround = true;
    this.sensitivity = 0.0022;
    this.invertY = false;
    this.jetpack = { owned: false, active: false, fuel: 0 };
  }
  toggleJetpack() {
    const j = this.jetpack;
    if (!j.owned) return 'none';
    if (!j.active && j.fuel <= 0) return 'empty';
    j.active = !j.active;
    if (j.active) this.vy = Math.max(this.vy, 0);
    return j.active ? 'on' : 'off';
  }
  push(dx, dz, force) { this.pushX = (this.pushX || 0) + dx * force; this.pushZ = (this.pushZ || 0) + dz * force; this.vy = Math.max(this.vy, 2.5); this.onGround = false; }
  update(dt, input, lvl) {
    const [mx, my] = input.consumeMouse();
    this.yaw -= mx * this.sensitivity;
    this.pitch -= my * this.sensitivity * (this.invertY ? -1 : 1);
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));

    let f = 0, s = 0;
    if (input.action('forward')) f += 1;
    if (input.action('back')) f -= 1;
    if (input.action('right')) s += 1;
    if (input.action('left')) s -= 1;
    if (input.action('turnLeft')) this.yaw += 2.5 * dt;
    if (input.action('turnRight')) this.yaw -= 2.5 * dt;
    // accroupi : touche « Descendre » au sol (en vol, elle sert au jetpack) ; on ne se relève que s'il y a la place
    const wantCrouch = input.action('descend') && !this.jetpack.active;
    if (wantCrouch) this.crouch = true;
    else if (this.crouch && ceilAt(lvl, this.x, this.z, PLAYER.radius) - this.y >= HEAD) this.crouch = false;
    const head = this.crouch ? PLAYER.crouchHeight : HEAD;
    const targetEye = this.crouch ? PLAYER.crouchEye : PLAYER.eye;
    this.eye = (this.eye ?? PLAYER.eye) + (targetEye - (this.eye ?? PLAYER.eye)) * Math.min(1, dt * 12);
    const len = Math.hypot(f, s) || 1;
    const speed = this.crouch ? PLAYER.walk * 0.5 : input.action('run') ? PLAYER.run : PLAYER.walk;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // Avant = -Z quand yaw = 0 (convention Three.js)
    const dx = ((-sin * f) + (cos * s)) / len * speed * dt;
    const dz = ((-cos * f) - (sin * s)) / len * speed * dt;
    // recul (coup de la brute, explosion) : vitesse qui s'amortit
    this.pushX = (this.pushX || 0) * Math.max(0, 1 - dt * 5); this.pushZ = (this.pushZ || 0) * Math.max(0, 1 - dt * 5);
    const p = moveCircle(lvl, this, dx + this.pushX * dt, dz + this.pushZ * dt, PLAYER.radius, this.y, head);
    this.vx = (p.x - this.x) / dt; this.vz = (p.z - this.z) / dt;
    this.x = p.x; this.z = p.z;

    const ground = groundAt(lvl, this.x, this.z, PLAYER.radius, this.y);
    if (this.y < ground) { this.stepOffset = (this.stepOffset || 0) - (ground - this.y); this.y = ground; }  // marche montée
    const j = this.jetpack;
    if (j.active) {
      // vol : Sauter = monter, Descendre = descendre, sinon vol stationnaire
      const want = input.action('jump') ? JET.climb : input.action('descend') ? -JET.sink : 0;
      this.vy += (want - this.vy) * Math.min(1, dt * 12);
      j.fuel = Math.max(0, j.fuel - JET.drain * dt);
      if (j.fuel <= 0) j.active = false;
      this.y += this.vy * dt;
      if (this.y > ground + JET.maxAltitude) { this.y = ground + JET.maxAltitude; this.vy = Math.min(this.vy, 0); }
    } else {
      if (input.action('jump') && this.onGround) { this.vy = PLAYER.jump; this.onGround = false; }
      this.vy -= PLAYER.gravity * dt;
      this.y += this.vy * dt;
    }
    if (this.y <= ground) { this.y = ground; this.vy = 0; this.onGround = true; }
    else if (this.y > ground + 0.05) this.onGround = false;
    const ceil = ceilAt(lvl, this.x, this.z, PLAYER.radius);
    if (this.y + head > ceil) { this.y = Math.max(ground, ceil - head); this.vy = Math.min(this.vy, 0); }
    // lissage de la caméra quand on monte une marche
    this.stepOffset = (this.stepOffset || 0) * Math.max(0, 1 - dt * 14);
  }
}
