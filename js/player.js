import { moveCircle, groundAt, ceilAt, HEAD } from './physics.js';

export const PLAYER = { radius: 0.35, eye: 1.6, walk: 5, run: 8.5, jump: 5.2, gravity: 16 };

export class Player {
  constructor(start) {
    this.x = start.x; this.z = start.z;
    this.y = 0; this.vy = 0;
    this.yaw = 0; this.pitch = 0;
    this.onGround = true;
    this.sensitivity = 0.0022;
    this.invertY = false;
  }
  update(dt, input, lvl) {
    const [mx, my] = input.consumeMouse();
    this.yaw -= mx * this.sensitivity;
    this.pitch -= my * this.sensitivity * (this.invertY ? -1 : 1);
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));

    let f = 0, s = 0;
    if (input.down('KeyW') || input.down('ArrowUp')) f += 1;
    if (input.down('KeyS') || input.down('ArrowDown')) f -= 1;
    if (input.down('KeyD')) s += 1;
    if (input.down('KeyA')) s -= 1;
    if (input.down('ArrowLeft')) this.yaw += 2.5 * dt;
    if (input.down('ArrowRight')) this.yaw -= 2.5 * dt;
    const len = Math.hypot(f, s) || 1;
    const speed = (input.down('ShiftLeft') || input.down('ShiftRight')) ? PLAYER.run : PLAYER.walk;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // Avant = -Z quand yaw = 0 (convention Three.js)
    const dx = ((-sin * f) + (cos * s)) / len * speed * dt;
    const dz = ((-cos * f) - (sin * s)) / len * speed * dt;
    const p = moveCircle(lvl, this, dx, dz, PLAYER.radius, this.y);
    this.vx = (p.x - this.x) / dt; this.vz = (p.z - this.z) / dt;
    this.x = p.x; this.z = p.z;

    const ground = groundAt(lvl, this.x, this.z, PLAYER.radius);
    if (this.y < ground) { this.stepOffset = (this.stepOffset || 0) - (ground - this.y); this.y = ground; }  // marche montée
    if (input.down('Space') && this.onGround) { this.vy = PLAYER.jump; this.onGround = false; }
    this.vy -= PLAYER.gravity * dt;
    this.y += this.vy * dt;
    if (this.y <= ground) { this.y = ground; this.vy = 0; this.onGround = true; }
    else if (this.y > ground + 0.05) this.onGround = false;
    const ceil = ceilAt(lvl, this.x, this.z, PLAYER.radius);
    if (this.y + HEAD > ceil) { this.y = Math.max(ground, ceil - HEAD); this.vy = Math.min(this.vy, 0); }
    // lissage de la caméra quand on monte une marche
    this.stepOffset = (this.stepOffset || 0) * Math.max(0, 1 - dt * 14);
  }
}
