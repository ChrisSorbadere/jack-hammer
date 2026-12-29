import { moveCircle, groundAt, ceilAt, HEAD } from './physics.js';
import { waterAt, WATER } from './water.js';

// accroupi, le passage droit devant est-il trop bas (ouverture de conduit) ?
function crouchBlocked(lvl, p, sin, cos, f) {
  if (f <= 0) return false;
  const ax = p.x - sin * 0.6, az = p.z - cos * 0.6;
  const c = ceilAt(lvl, ax, az, 0.05) - Math.max(p.y, groundAt(lvl, ax, az, 0.05));
  return c < PLAYER.crouchHeight && c >= PLAYER.crawlHeight;
}

export const PLAYER = { radius: 0.35, eye: 1.6, walk: 5, run: 8.5, jump: 5.2, gravity: 16, crouchHeight: 1.0, crouchEye: 0.8,
  // T36 : ramper (conduits bas : dès 0,65 m), glissade (en courant, touche S'accroupir), échelles
  crawlHeight: 0.62, crawlEye: 0.45, slideSpeed: 11, slideTime: 0.7, slideCool: 0.6, climb: 3.2 };
// Échelle (def.ladders : [{ x, z, rot, top }]) : x, z sur la face du mur ; rot : orientation (0 = tournée vers +Z) ;
// top : hauteur du sol auquel elle mène. Renvoie l'échelle à portée (devant, à moins de 0,8 m) ou null.
export function ladderAt(lvl, p) {
  for (const l of lvl.def?.ladders || []) {
    const nx = Math.sin(l.rot ?? 0), nz = Math.cos(l.rot ?? 0), dx = p.x - l.x, dz = p.z - l.z;
    const front = dx * nx + dz * nz, side = dx * nz - dz * nx;
    if (front > -0.05 && front < 0.8 && Math.abs(side) < 0.55 && p.y < l.top + 0.2) return l;
  }
  return null;
}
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
    if (Number.isFinite(mx)) this.yaw -= mx * this.sensitivity;
    if (Number.isFinite(my)) this.pitch -= my * this.sensitivity * (this.invertY ? -1 : 1);
    // T90 : un regard invalide (NaN) rend l'écran noir pour toujours : on reprend le dernier bon
    if (!Number.isFinite(this.yaw)) this.yaw = this.bonYaw ?? 0;
    if (!Number.isFinite(this.pitch)) this.pitch = 0;
    this.bonYaw = this.yaw;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));

    let f = 0, s = 0;
    if (input.action('forward')) f += 1;
    if (input.action('back')) f -= 1;
    if (input.action('right')) s += 1;
    if (input.action('left')) s -= 1;
    if (input.axis) { f = Math.max(-1, Math.min(1, f + input.axis.f)); s = Math.max(-1, Math.min(1, s + input.axis.s)); }   // T83 : joystick, vitesse dosée
    if (input.action('turnLeft')) this.yaw += 2.5 * dt;
    if (input.action('turnRight')) this.yaw -= 2.5 * dt;
    // accroupi : touche « Descendre » au sol (en vol, elle sert au jetpack) ; on ne se relève que s'il y a la place
    const crouchKey = input.action('descend') && !this.jetpack.active;
    const pressed = crouchKey && !this.crouchWas; this.crouchWas = crouchKey;
    const room = ceilAt(lvl, this.x, this.z, PLAYER.radius) - this.y;
    this.slideCool = Math.max(0, (this.slideCool ?? 0) - dt);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // T36 : glissade — en courant vers l'avant, un appui sur S'accroupir lance Jack au ras du sol
    if (pressed && this.onGround && input.action('run') && f > 0 && !this.slide && this.slideCool === 0) {
      this.slide = { t: PLAYER.slideTime, dx: -sin, dz: -cos };
      this.onSlide?.();
    }
    if (crouchKey || this.slide) this.crouch = true;
    else if (this.crouch && room >= HEAD) this.crouch = false;
    // ramper : accroupi et sous un plafond plus bas que 1 m (ou face à une ouverture basse), on se met à plat ventre
    if (!this.crouch) this.prone = false;
    else if (this.prone && room >= PLAYER.crouchHeight && !crouchBlocked(lvl, this, sin, cos, f)) this.prone = false;
    else if (!this.prone && (room < PLAYER.crouchHeight || crouchBlocked(lvl, this, sin, cos, f))) this.prone = true;
    // T38 : réduit par son propre rayon (renvoyé par un miroir) : minuscule pendant quelques secondes
    if (this.tiny > 0) { this.tiny -= dt; if (this.tiny <= 0 && room < HEAD) this.tiny = 0.1; }
    const tiny = this.tiny > 0;
    const head = tiny ? 0.5 : this.prone ? PLAYER.crawlHeight : this.crouch ? PLAYER.crouchHeight : HEAD;
    const targetEye = tiny ? 0.32 : this.prone ? PLAYER.crawlEye : this.crouch ? PLAYER.crouchEye : PLAYER.eye;
    this.eye = (this.eye ?? PLAYER.eye) + (targetEye - (this.eye ?? PLAYER.eye)) * Math.min(1, dt * 12);
    const len = Math.max(1, Math.hypot(f, s));
    const speed = (this.prone ? PLAYER.walk * 0.35 : this.crouch ? PLAYER.walk * 0.5 : input.action('run') ? PLAYER.run : PLAYER.walk) * (this.speedMul ?? 1) * (this.tiny > 0 ? 0.7 : 1) * (this.swimming ? WATER.slow : 1);   // T37 : stimulant ; T38 : réduit ; T41 : nage
    // Avant = -Z quand yaw = 0 (convention Three.js)
    let dx = ((-sin * f) + (cos * s)) / len * speed * dt;
    let dz = ((-cos * f) - (sin * s)) / len * speed * dt;
    if (this.slide) {
      const k = this.slide.t / PLAYER.slideTime;
      dx = this.slide.dx * PLAYER.slideSpeed * (0.35 + 0.65 * k) * dt; dz = this.slide.dz * PLAYER.slideSpeed * (0.35 + 0.65 * k) * dt;
      if ((this.slide.t -= dt) <= 0 || !this.onGround) { this.slide = null; this.slideCool = PLAYER.slideCool; }
    }
    this.sliding = !!this.slide;
    // recul (coup de la brute, explosion) : vitesse qui s'amortit
    this.pushX = (this.pushX || 0) * Math.max(0, 1 - dt * 5); this.pushZ = (this.pushZ || 0) * Math.max(0, 1 - dt * 5);
    const p = moveCircle(lvl, this, dx + this.pushX * dt, dz + this.pushZ * dt, PLAYER.radius, this.y, head);
    if (this.slide && Math.hypot(p.x - this.x, p.z - this.z) < Math.hypot(dx, dz) * 0.3) { this.slide = null; this.slideCool = PLAYER.slideCool; }   // contre un mur
    this.vx = (p.x - this.x) / dt; this.vz = (p.z - this.z) / dt;
    this.x = p.x; this.z = p.z;

    const ground = groundAt(lvl, this.x, this.z, PLAYER.radius, this.y);
    if (this.y < ground) { this.stepOffset = (this.stepOffset || 0) - (ground - this.y); this.y = ground; }  // marche montée
    const j = this.jetpack;
    // T36 : échelle — face à elle, Avancer fait monter, Reculer descendre ; Sauter s'en décroche
    const ladder = !j.active && ladderAt(lvl, this);
    this.onLadder = !!ladder && (f !== 0 || !this.onGround) && !input.action('jump');
    if (this.onLadder) {
      this.vy = f * PLAYER.climb;
      this.y = Math.max(ground, Math.min(ladder.top + 0.05, ceilAt(lvl, this.x, this.z, PLAYER.radius) - head, this.y + this.vy * dt));
      // en haut : un petit élan vers la plateforme
      if (this.y >= ladder.top - 0.02 && f > 0) {
        const q = moveCircle(lvl, this, -Math.sin(ladder.rot ?? 0) * 0.08, -Math.cos(ladder.rot ?? 0) * 0.08, PLAYER.radius, this.y, head);
        this.x = q.x; this.z = q.z;
      }
      this.onGround = this.y <= ground;
      this.stepOffset = (this.stepOffset || 0) * Math.max(0, 1 - dt * 14);
      return;
    }
    if (j.active) {
      // vol : Sauter = monter, Descendre = descendre, sinon vol stationnaire
      const want = input.action('jump') ? JET.climb : input.action('descend') ? -JET.sink : 0;
      this.vy += (want - this.vy) * Math.min(1, dt * 12);
      j.fuel = Math.max(0, j.fuel - JET.drain * dt);
      if (j.fuel <= 0) j.active = false;
      this.y += this.vy * dt;
      if (this.y > ground + JET.maxAltitude) { this.y = ground + JET.maxAltitude; this.vy = Math.min(this.vy, 0); }
    } else if (this.swimming) {
      // T41 : nage — Sauter remonte, Descendre plonge ; à la surface, Sauter fait sortir de l'eau
      const surf = waterAt(lvl, this.x, this.z);
      if (input.action('jump') && surf != null && this.y > surf - 1.35) this.vy = PLAYER.jump * 0.95;
      else {
        const want = input.action('jump') ? WATER.vertical : input.action('descend') ? -WATER.vertical : 0.6;   // sans rien : on remonte doucement
        this.vy += (want - this.vy) * Math.min(1, dt * 6);
      }
      this.y += this.vy * dt;
    } else {
      if (input.action('jump') && this.onGround) { this.vy = PLAYER.jump; this.onGround = false; }
      this.vy -= PLAYER.gravity * dt;
      this.y += this.vy * dt;
    }
    // T41 : dans l'eau dès que la poitrine est immergée ; sous l'eau quand les yeux le sont
    const surf = waterAt(lvl, this.x, this.z);
    this.swimming = surf != null && this.y < surf - 0.9 && !j.active;
    this.underwater = surf != null && this.y + (this.eye ?? PLAYER.eye) < surf;
    if (this.swimming && this.vy > 0 && this.y > surf - 1.0 && !input.action('jump')) { this.y = surf - 1.0; this.vy = 0; }   // flotte à la surface
    if (this.y <= ground) { this.y = ground; this.vy = 0; this.onGround = true; }
    else if (this.y > ground + 0.05) this.onGround = false;
    const ceil = ceilAt(lvl, this.x, this.z, PLAYER.radius);
    if (this.y + head > ceil) { this.y = Math.max(ground, ceil - head); this.vy = Math.min(this.vy, 0); }
    // lissage de la caméra quand on monte une marche
    this.stepOffset = (this.stepOffset || 0) * Math.max(0, 1 - dt * 14);
  }
}
