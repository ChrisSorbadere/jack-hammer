import * as THREE from 'three';
import { cellAt } from './level.js';
import { lineOfSight, findPath, steerToward } from './ai.js';
import { groundAt, moveCircle } from './physics.js';
import { checkStagger } from './feeding.js';
import { PHASES, bossPhase } from './story.js';

const STAG_TINT = new THREE.Color();
// T42 : halo orangé autour d'un robot sonné (une texture partagée, chaque robot a son matériau pour l'opacité)
let haloTex = null;
// T58 : yeux toujours allumés (lisibles dans le noir) — ambre au repos, rouge en chasse ; l'œil d'annonce (T45) prend le relais pendant la visée
export const GLOW = { idle: 0xffa020, hunt: 0xff2a18, idleOpacity: 0.8, huntOpacity: 1, size: 0.5 };
export function glowOf(e) {
  if (e.dead || !e.type || e.frozen > 0 || e.tiny > 0 || e.aimT != null) return { on: false };
  const hunt = e.state !== 'idle';
  return { on: true, color: hunt ? GLOW.hunt : GLOW.idle, opacity: hunt ? GLOW.huntOpacity : GLOW.idleOpacity };
}
// T45 : lueur de l'œil avant un tir (même texture que le halo, teinte rouge)
function eyeMaterial() {
  const m = haloMaterial(); m.color.set(0xff3a28); return m;
}
function haloMaterial() {
  if (!haloTex && typeof document !== 'undefined') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,190,80,0.9)'); r.addColorStop(0.45, 'rgba(255,120,20,0.35)'); r.addColorStop(1, 'rgba(255,90,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    haloTex = new THREE.CanvasTexture(cv);
  }
  return new THREE.SpriteMaterial({ map: haloTex, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
}

// Comportements par type.
//   shooter : se tient à distance et tire (soldat)
//   flyer   : vole, tourne autour du joueur et tire vite (drone)
//   melee   : fonce et mord, en groupe (mini-araignée)
//   brute   : lent, salve de 3 tirs, et charge quand il est à mi-distance (grand marcheur)
//   T35 : kamikaze (fonce, clignote, explose), bouclier (soldat protégé de face), réparateur (drone qui soigne ses alliés),
//         chef de patrouille (mini-boss : brute plus grosse, plus rapide, salve de 5)
export const TYPES = {
  // head : à partir de quelle fraction de la hauteur un tir compte comme « dans la tête » (T30)
  soldier: { kind: 'shooter', head: 0.68, speed: 2.4, sight: 30, fov: 0.2, attackRange: 18, reaction: 0.7, fireRate: 1.7,
    projSpeed: 14, damage: 8, spread: 0.035, anims: { walk: 'Walk', attack: 'Attack', idle: 'Idle' } },
  drone: { kind: 'flyer', speed: 4, sight: 32, fov: 0, attackRange: 22, reaction: 0.5, fireRate: 1.1,
    projSpeed: 18, damage: 5, spread: 0.05, keepAway: 8, anims: { walk: 'Idle', attack: 'Attack', idle: 'Idle' } },
  crawler: { kind: 'melee', speed: 5.2, sight: 22, fov: -0.2, reaction: 0.3, biteRate: 0.7, damage: 6, reach: 0.7,
    anims: { walk: 'Run', attack: 'Attack', idle: 'Idle' } },
  brute: { kind: 'brute', head: 0.74, speed: 1.5, sight: 30, fov: 0.1, attackRange: 20, reaction: 1.0, fireRate: 3.0,
    projSpeed: 12, damage: 10, spread: 0.02, volley: 3, chargeMin: 5, chargeMax: 14, chargeSpeed: 7.5,
    chargeTime: 1.8, chargeCool: 6, chargeDamage: 25, anims: { walk: 'Walk', run: 'Run', attack: 'Attack', idle: 'Idle' } },
  kamikaze: { kind: 'kamikaze', speed: 6.4, sight: 24, fov: -0.3, reaction: 0.25, fuseRange: 1.7, fuse: 0.7,
    anims: { walk: 'Run', attack: 'Attack', idle: 'Idle' } },
  shield: { kind: 'shooter', head: 0.68, shield: 0.85, speed: 1.8, sight: 28, fov: 0.2, attackRange: 16, reaction: 0.8, fireRate: 1.9,
    projSpeed: 14, damage: 8, spread: 0.035, anims: { walk: 'Walk', attack: 'Attack', idle: 'Idle' } },
  medic: { kind: 'medic', speed: 3.6, sight: 26, fov: 0, reaction: 0.4, healRate: 14, healRange: 7, keepAway: 9, scan: 18,
    anims: { walk: 'Idle', attack: 'Attack', idle: 'Idle' } },
  boss1: { kind: 'brute', head: 0.74, boss: 'Chef de patrouille', speed: 2.0, sight: 34, fov: 0.1, attackRange: 24, reaction: 0.7, fireRate: 2.3,
    projSpeed: 14, damage: 11, spread: 0.03, volley: 5, chargeMin: 4, chargeMax: 16, chargeSpeed: 9, chargeTime: 1.8, chargeCool: 4.5, chargeDamage: 30,
    anims: { walk: 'Walk', run: 'Run', attack: 'Attack', idle: 'Idle' } },
  // T56 : robots Quaternius (js/robots.js) — mêmes comportements, leurs propres animations
  mech: { kind: 'shooter', head: 0.8, speed: 2.2, sight: 30, fov: 0.2, attackRange: 18, reaction: 0.7, fireRate: 1.5,
    projSpeed: 15, damage: 9, spread: 0.03, anims: { walk: 'Walk', run: 'Run', attack: 'Shoot', idle: 'Idle' } },
  bossMech: { kind: 'brute', head: 0.8, boss: 'Mech de combat', speed: 2.1, sight: 34, fov: 0.1, attackRange: 24, reaction: 0.7, fireRate: 2.2,
    projSpeed: 15, damage: 11, spread: 0.03, volley: 5, chargeMin: 4, chargeMax: 16, chargeSpeed: 8.5, chargeTime: 1.8, chargeCool: 4.5, chargeDamage: 30,
    anims: { walk: 'Walk', run: 'Run', attack: 'Shoot', idle: 'Idle' } },
  cyberWalker: { kind: 'melee', speed: 4.2, sight: 22, fov: -0.2, reaction: 0.35, biteRate: 0.8, damage: 8, reach: 0.9,
    anims: { walk: 'Run', attack: 'Attack', idle: 'Idle' } },
  cyberGunner: { kind: 'shooter', head: 0.62, speed: 2.4, sight: 30, fov: 0.2, attackRange: 18, reaction: 0.7, fireRate: 1.7,
    projSpeed: 14, damage: 8, spread: 0.035, anims: { walk: 'Walk', attack: 'Shoot', idle: 'Idle' } },
  cyberMedic: { kind: 'medic', speed: 3.6, sight: 26, fov: 0, reaction: 0.4, healRate: 14, healRange: 7, keepAway: 9, scan: 18,
    anims: { walk: 'Walk', attack: 'Attack', idle: 'Idle' } },
  cyberDrone: { kind: 'flyer', speed: 4, sight: 32, fov: 0, attackRange: 22, reaction: 0.5, fireRate: 1.1,
    projSpeed: 18, damage: 5, spread: 0.05, keepAway: 8, anims: { walk: 'Walk', attack: 'Shoot', idle: 'Idle' } },
  cyberCrusher: { kind: 'melee', speed: 2.8, sight: 24, fov: -0.1, reaction: 0.5, biteRate: 1.1, damage: 16, reach: 1.3,
    anims: { walk: 'Walk', attack: 'Attack', idle: 'Idle' } },
  cyberHeavy: { kind: 'brute', head: 0.7, speed: 1.5, sight: 30, fov: 0.1, attackRange: 20, reaction: 1.0, fireRate: 3.0,
    projSpeed: 12, damage: 10, spread: 0.02, volley: 3, chargeMin: 5, chargeMax: 14, chargeSpeed: 7.5,
    chargeTime: 1.8, chargeCool: 6, chargeDamage: 25, anims: { walk: 'Walk', run: 'Run', attack: 'Shoot', idle: 'Idle' } },
  // T17 : mini-boss du niveau 2 — plus lent que le chef de patrouille, mais salves plus longues et charge plus lourde
  boss2: { kind: 'brute', head: 0.74, boss: 'Contremaître de la centrale', speed: 1.8, sight: 36, fov: 0.1, attackRange: 26, reaction: 0.6, fireRate: 2.0,
    projSpeed: 15, damage: 12, spread: 0.03, volley: 6, chargeMin: 4, chargeMax: 18, chargeSpeed: 9.5, chargeTime: 2.0, chargeCool: 4, chargeDamage: 34,
    anims: { walk: 'Walk', run: 'Run', attack: 'Attack', idle: 'Idle' } },
  // T19 : mini-boss du niveau 4 (sur un mech Quaternius) — le plus coriace : salves longues, charge rapide, voit loin
  boss4: { kind: 'brute', head: 0.8, boss: 'Garde du commandant', speed: 2.2, sight: 38, fov: 0.1, attackRange: 26, reaction: 0.55, fireRate: 1.9,
    projSpeed: 16, damage: 12, spread: 0.028, volley: 6, chargeMin: 4, chargeMax: 18, chargeSpeed: 9.5, chargeTime: 2.0, chargeCool: 4, chargeDamage: 34,
    anims: { walk: 'Walk', run: 'Run', attack: 'Shoot', idle: 'Idle' } },
  // T20 : le commandant de l'invasion (chef final, sur un mech géant) — salves très larges, charge écrasante, voit tout le noyau
  commandant: { kind: 'brute', head: 0.8, boss: 'Commandant de l\'invasion', final: true, speed: 1.9, sight: 46, fov: 0.1, attackRange: 30, reaction: 0.5,
    fireRate: 1.8, projSpeed: 17, damage: 13, spread: 0.03, volley: 7, chargeMin: 5, chargeMax: 20, chargeSpeed: 10, chargeTime: 2.0, chargeCool: 5,
    chargeDamage: 40, anims: { walk: 'Walk', run: 'Run', attack: 'Shoot', idle: 'Idle' } },
};
// T20 : robot protégé par des générateurs (enemy.guard = ids d'interrupteurs) : vrai tant que l'un d'eux n'est pas allumé (abattu)
export const guardOn = (e, switches = []) => !!e.guard?.length && e.guard.some(id => !switches.find(s => s.id === id)?.on);
// T44 : robots qui s'entretuent — un robot touché par un autre (d'un autre modèle) se retourne contre lui quelques secondes
export const INFIGHT = { time: 6, mult: 1.5 };
// T45 : combat lisible — annonce avant chaque tir (l'œil s'allume, un bip monte), sursaut sous les coups, robot estropié
export const WINDUP = { shooter: 0.4, flyer: 0.3, brute: 0.55 };
export const FLINCH = { min: 8, minBig: 30, time: 0.3, timeBig: 0.2, cool: 0.7, coolBig: 1.6 };
export const CRIPPLE = { legs: 0.3, health: 0.5, speed: 0.4, lean: 0.22 };
// Explosion d'un kamikaze (faite par le jeu : événement 'explode')
export const KAMIKAZE_BLAST = { damage: 45, radius: 3.6 };

// T35 : bouclier frontal — le tir venant de face (cône de ±55°) et sous la tête est arrêté
export function shieldBlocks(e, from, point) {
  if (!e.type?.shield || e.dead) return false;
  if (point && e.head != null && point.y >= e.y + e.height * e.head) return false;
  const dx = from.x - e.x, dz = from.z - e.z, d = Math.hypot(dx, dz) || 1, h = e.heading;
  return (Math.sin(h) * dx + Math.cos(h) * dz) / d > Math.cos(55 * Math.PI / 180);
}

// T40 : abri — derrière un objet solide (assez haut pour cacher un robot), à l'opposé du joueur, à moins de 10 m.
// Renvoie { x, z } ou null.
export function findCover(lvl, e, player, reach = 10) {
  let best = null, bestD = Infinity;
  for (const b of lvl.boxes || []) {
    if (!b.blocksRay || b.maxY - b.minY < 0.9) continue;
    const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
    const dEnemy = Math.hypot(cx - e.x, cz - e.z);
    if (dEnemy > reach) continue;
    const ax = cx - player.x, az = cz - player.z, a = Math.hypot(ax, az) || 1;
    const half = Math.max(b.maxX - b.minX, b.maxZ - b.minZ) / 2;
    const x = cx + ax / a * (half + e.radius + 0.35), z = cz + az / a * (half + e.radius + 0.35);
    const cell = cellAt(lvl, Math.floor(x / lvl.cell), Math.floor(z / lvl.cell));
    if (cell.solid || cell.fake || Math.abs(cell.floor - e.y) > 0.6) continue;
    if (lvl.boxes.some(o => o !== b && o.blocksRay && x > o.minX - e.radius && x < o.maxX + e.radius && z > o.minZ - e.radius && z < o.maxZ + e.radius)) continue;
    if (dEnemy < bestD) { bestD = dEnemy; best = { x, z }; }
  }
  return best;
}

export class Enemy {
  constructor({ name, obj, clips = [], health = 60, radius = 0.6, height = 1.5, fly = 0, idle = 'Idle', box = null, type = null, yawOffset = 0, group = null, hidden = false, squad = null, leader = false, guard = null }) {
    Object.assign(this, { name, obj, health, maxHealth: health, radius, height, fly, box, yawOffset, group, hidden, squad, leader, guard });   // T20 : guard   // T40 : escouade, chef
    if (hidden) obj.visible = false;
    this.type = type && TYPES[type] ? { id: type, ...TYPES[type] } : null;
    this.head = this.type?.head ?? null;     // gardé même si le robot est rendu passif (tests)
    this.state = 'idle';
    this.cool = 0; this.react = 0; this.pathT = 0; this.path = null; this.lastSeen = null;
    this.charge = null; this.chargeCool = 2; this.stun = 0; this.orbit = Math.random() < 0.5 ? 1 : -1; this.t = Math.random() * 10;
    if (box) this.boxHalf = { x: (box.maxX - box.minX) / 2, z: (box.maxZ - box.minZ) / 2 };
    this.x = obj.position.x; this.z = obj.position.z;
    this.y = obj.position.y;           // pied (ou bas du drone)
    this.dead = false;
    this.flash = 0;
    this.vy = 0;
    this.mixer = new THREE.AnimationMixer(obj);
    this.mixer.addEventListener('finished', e => { if (e.action === this.hitAction) e.action.stop(); });
    this.allClips = clips;
    const find = re => clips.find(c => re.test(c.name));
    this.clips = { idle: clips.find(c => c.name === idle) || find(/idle/i) || clips[0], hit: find(/^hit/i), death: find(/death|turnoff/i) };
    if (this.clips.idle) { this.current = this.mixer.clipAction(this.clips.idle).play(); this.mixer.setTime(Math.random() * this.clips.idle.duration); }
    if (this.clips.hit) this.hitAction = this.mixer.clipAction(this.clips.hit).setLoop(THREE.LoopOnce, 1);
    this.mats = [];
    obj.traverse(o => { if (o.isMesh) this.mats.push(o.material); });
    this.baseColors = this.mats.map(m => m.color.clone());
  }

  // Renvoie 'hit' ou 'kill'
  hit(damage) {
    if (this.dead) return null;
    // T38 : gelé, il vole en éclats au moindre coup ; réduit, un rien l'achève
    if ((this.frozen > 0 || this.tiny > 0) && damage > 0) { this.shattered = this.frozen > 0; this.health = 0; this.die(); return 'kill'; }
    if (this.phaseShield > 0) { this.flash = 0.05; return 'hit'; }   // T63 : bouclier de colère du mini-boss
    if (this.guarded) { this.flash = 0.05; this.justGuarded = true; return 'hit'; }   // T20 : bouclier des générateurs
    this.health -= damage;
    this.flash = 0.12;
    if (this.health <= 0) { this.die(); return 'kill'; }
    this.nextPhase();
    if (this.hitAction && !this.charge) this.hitAction.reset().play();
    if (checkStagger(this)) this.justStaggered = true;          // T42 : il chancelle (à exécuter)
    else this.flinchFrom(damage);                                // T45 : sursaut
    return 'hit';
  }

  // T63 : mini-boss — nouvelle tactique à 2/3 puis à 1/3 de sa vie (plus rapide, tire plus vite, réagit plus tôt ; bouclier bref)
  nextPhase() {
    if (!this.type?.boss) return;
    const ph = bossPhase(this.health, this.maxHealth);
    if (ph <= (this.phase ?? 1)) return;
    const P = PHASES[ph], T = this.type;
    this.type = { ...T, speed: T.speed * P.speed, reaction: T.reaction * P.reaction,
      ...(T.fireRate ? { fireRate: T.fireRate * P.fire } : {}), ...(T.biteRate ? { biteRate: T.biteRate * P.fire } : {}) };
    this.phase = ph; this.justPhased = ph; this.phaseShield = P.shield;
  }

  // T38 : rayon réducteur — rétréci pendant t secondes (les chefs y résistent)
  shrinkMe(t = 10) {
    if (this.dead || this.type?.boss) return false;
    this.tiny = t; this.charge = null; this.fuseT = null;
    return true;
  }
  // T38 : canon cryogénique — le froid s'accumule ; à 1, le robot est gelé (8 s ; 3 s pour un chef)
  freeze(amount) {
    if (this.dead || this.guarded) return false;
    if (this.frozen > 0) return false;
    this.frost = Math.min(1, (this.frost ?? 0) + amount * (this.type?.boss ? 0.25 : 1));
    if (this.frost < 1) return false;
    this.frozen = this.type?.boss ? 3 : 8; this.frost = 0; this.charge = null; this.fuseT = null;
    return true;
  }

  // Animation en boucle (fondu enchaîné)
  anim(name) {
    const clip = this.allClips.find(c => c.name === name);
    if (!clip) return;
    const a = this.mixer.clipAction(clip);
    if (a === this.current) return;
    a.reset().setLoop(THREE.LoopRepeat, Infinity).play();
    if (this.current) a.crossFadeFrom(this.current, 0.2, false);
    this.current = a;
  }

  // Robot caché qui surgit (déclencheur) : visible, solide, et à l'attaque
  reveal(lvl, target) {
    if (!this.hidden || this.dead) return;
    this.hidden = false;
    this.obj.visible = true;
    if (this.box && !lvl.boxes.includes(this.box)) lvl.boxes.push(this.box);
    this.wake(target);
  }

  // T45 : sursaut — un coup assez fort interrompt son action (les brutes ne bronchent que pour les gros coups)
  flinchFrom(damage) {
    const T = this.type;
    if (!T || this.dead || T.kind === 'medic') return false;
    const big = T.kind === 'brute';
    if (damage < (big ? FLINCH.minBig : FLINCH.min) || this.flinchCool > 0 || this.charge) return false;
    this.flinch = big ? FLINCH.timeBig : FLINCH.time; this.flinchCool = big ? FLINCH.coolBig : FLINCH.cool;
    this.aimT = null;
    return true;
  }
  // T45 : recul (dx, dz : direction du coup ; force en m/s, moindre pour les gros)
  knock(dx, dz, force) {
    if (!this.type || this.dead || this.fly) return;
    const d = Math.hypot(dx, dz) || 1, f = force / Math.max(1, this.radius * 1.6);
    this.kb = { x: (this.kb?.x ?? 0) + dx / d * f, z: (this.kb?.z ?? 0) + dz / d * f };
  }
  // T45 : touché aux pattes alors qu'il est mal en point — il perd une patte et se traîne (renvoie vrai si c'est arrivé)
  cripple(pointY) {
    const T = this.type;
    if (!T || this.dead || this.crippled || T.boss || this.fly || !['shooter', 'brute'].includes(T.kind)) return false;
    if (pointY > this.y + this.height * CRIPPLE.legs || this.health > this.maxHealth * CRIPPLE.health) return false;
    this.crippled = true; this.lean = CRIPPLE.lean * (Math.random() < 0.5 ? -1 : 1);
    this.type = { ...T, speed: T.speed * CRIPPLE.speed, chargeMax: 0 };
    this.cover = null; this.charge = null;
    return true;
  }
  // T45 : annonce avant le tir — renvoie vrai quand le tir peut partir
  aimReady(dt, ctx) {
    this.aimLast = this.t;
    if (this.aimT == null) { this.aimT = this.type.windup ?? WINDUP[this.type.kind] ?? 0.4; ctx.onEvent?.(this, 'windup'); return false; }
    if ((this.aimT -= dt) > 0) return false;
    this.aimT = null;
    return true;
  }

  // T44 : touché par un autre robot — riposte s'il est d'un autre modèle (renvoie vrai si la querelle commence)
  provoke(attacker) {
    if (!this.type || this.dead || this.hidden || this.type.kind === 'medic') return false;
    if (!attacker || attacker === this || attacker.dead || !attacker.type || attacker.type.id === this.type.id) return false;
    const fresh = this.rival !== attacker;
    this.rival = attacker; this.rivalT = INFIGHT.time;
    this.state = this.state === 'idle' ? 'chase' : this.state; this.react = Math.min(this.react, this.type.reaction);
    this.cover = null; this.path = null;
    return fresh;
  }

  wake(target) {
    if (!this.type || this.dead || this.hidden) return;
    if (this.state === 'idle') { this.state = 'chase'; this.react = this.type.reaction; }
    if (target) this.lastSeen = { x: target.x, z: target.z };
  }

  face(x, z, dt, rate = 6) {
    const want = Math.atan2(x - this.x, z - this.z) + this.yawOffset;
    let d = want - this.obj.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.obj.rotation.y += Math.max(-rate * dt, Math.min(rate * dt, d));
    return Math.abs(d);
  }
  get heading() { return this.obj.rotation.y - this.yawOffset; }

  // Déplacement vers goal (direct ; sinon chemin sur la grille), gère la boîte de collision et l'altitude
  moveTo(goal, speed, dt, ctx, { direct = false, faceGoal = true } = {}) {
    const { lvl } = ctx;
    let g = goal;
    if (!direct) {
      this.pathT -= dt;
      if (this.pathT <= 0 || !this.path) { this.path = findPath(lvl, this, goal, { y: this.y - this.fly }); this.pathT = 0.6; }
      while (this.path?.length && Math.hypot(this.path[0].x - this.x, this.path[0].z - this.z) < 0.5) this.path.shift();
      if (this.path?.length) g = this.path[0];
    }
    if (faceGoal) this.face(g.x, g.z, dt);
    const own = this.box ? lvl.boxes.indexOf(this.box) : -1;
    if (own >= 0) lvl.boxes.splice(own, 1);          // ne pas se cogner à sa propre boîte
    const before = { x: this.x, z: this.z };
    const body = { x: this.x, z: this.z, y: this.fly ? this.y : this.y };
    const p = steerToward(lvl, body, g, speed * dt, Math.min(this.radius, 0.9));
    this.x = p.x; this.z = p.z;
    this.separate(ctx.others, lvl);
    const ground = groundAt(lvl, this.x, this.z, 0.3);
    if (Number.isFinite(ground)) this.y = this.fly ? Math.max(this.y, ground + 0.6) : ground;       // T90 : dans un mur, il n'y a pas de sol (−Infinity)
    this.syncBox(lvl);
    return Math.hypot(this.x - before.x, this.z - before.z);
  }

  syncBox(lvl) {
    this.obj.position.set(this.x, this.y, this.z);
    if (this.box) {
      Object.assign(this.box, { minX: this.x - this.boxHalf.x, maxX: this.x + this.boxHalf.x, minZ: this.z - this.boxHalf.z, maxZ: this.z + this.boxHalf.z });
      if (!lvl.boxes.includes(this.box)) lvl.boxes.push(this.box);
    }
  }

  // Écarte les ennemis qui se chevauchent (essaims)
  separate(others = [], lvl = null) {
    for (const o of others) {
      if (o === this || o.dead || o.hidden || !!o.fly !== !!this.fly) continue;
      const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz), min = (this.radius + o.radius) * 0.8;
      if (!(d > 1e-4 && d < min)) continue;
      const k = (min - d) * 0.5 / d, p = lvl ? moveCircle(lvl, this, dx * k, dz * k, Math.min(this.radius, 0.9), this.y) : { x: this.x + dx * k, z: this.z + dz * k };   // T90 : jamais poussé dans un mur
      this.x = p.x; this.z = p.z;
    }
  }

  // Tire n projectiles vers la cible, en éventail
  shoot(ctx, target, n = 1, fan = 0) {
    const T = this.type, fy = this.heading;
    const o = { x: this.x + Math.sin(fy) * (this.radius + 0.3), y: this.y + this.height * 0.6, z: this.z + Math.cos(fy) * (this.radius + 0.3) };
    const ax = target.x - o.x, ay = target.y - o.y, az = target.z - o.z;
    const base = Math.atan2(ax, az), horiz = Math.hypot(ax, az), pitch = Math.atan2(ay, horiz);
    for (let k = 0; k < n; k++) {
      const yaw = base + (n > 1 ? (k / (n - 1) - 0.5) * fan : 0) + (Math.random() - 0.5) * T.spread * 2;
      const pt = pitch + (Math.random() - 0.5) * T.spread;
      ctx.projectiles.spawn(o, { x: Math.sin(yaw) * Math.cos(pt), y: Math.sin(pt), z: Math.cos(yaw) * Math.cos(pt) }, T.projSpeed, T.damage, { from: this });
    }
    ctx.onShot?.(this, o);
  }

  // Intelligence : ctx = { lvl, player, projectiles, others, onShot(enemy), hurt(dmg, from), push(dx, dz, force), onEvent(e, name) }
  think(dt, ctx) {
    const T = this.type;
    if (!T || this.dead || this.hidden) return;
    this.t += dt;
    // T38 : gelé (immobile) ; le froid retombe peu à peu
    if (this.frozen > 0) { this.frozen = Math.max(0, this.frozen - dt); return; }
    if (this.frost > 0) this.frost = Math.max(0, this.frost - dt * 0.25);
    // T45 : annonce interrompue (cible perdue, coup encaissé…) : l'œil s'éteint
    if (this.aimT != null && this.t - this.aimLast > 0.15) this.aimT = null;
    // T45 : recul sous un coup, puis bref sursaut sans agir
    if (this.kb) {
      const sp = Math.hypot(this.kb.x, this.kb.z);
      if (sp > 0.2 && !this.fly) this.moveTo({ x: this.x + this.kb.x, z: this.z + this.kb.z }, sp, dt, ctx, { direct: true, faceGoal: false });
      this.kb.x *= Math.exp(-9 * dt); this.kb.z *= Math.exp(-9 * dt);
      if (sp < 0.2) this.kb = null;
    }
    if (this.flinch > 0) { this.flinch -= dt; this.flinchCool = Math.max(0, (this.flinchCool ?? 0) - dt); return; }
    this.flinchCool = Math.max(0, (this.flinchCool ?? 0) - dt);
    // T42 : sonné — il chancelle sur place sans attaquer
    if (this.stagger > 0) { this.stagger = Math.max(0, this.stagger - dt); this.anim(T.anims.idle); return; }
    // T38 : réduit — il fuit, sans attaquer, puis reprend sa taille
    if (this.tiny > 0) {
      this.tiny = Math.max(0, this.tiny - dt);
      const p = ctx.player, dx = this.x - p.x, dz = this.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (d < 10) { this.anim(T.anims.walk); this.moveTo({ x: this.x + dx / d * 2, z: this.z + dz / d * 2 }, T.speed * 0.6, dt, ctx, { direct: true }); }
      return;
    }
    // T40 : panique (leur chef vient de tomber) — ils détalent sans tirer
    if (this.panic > 0) {
      this.panic = Math.max(0, this.panic - dt);
      const p = ctx.player, dx = this.x - p.x, dz = this.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (this.fly) this.hover(dt, ctx.lvl);
      this.anim(T.anims.run ?? T.anims.walk);
      this.moveTo({ x: this.x + dx / d * 3, z: this.z + dz / d * 3 }, T.speed * 1.3, dt, ctx, { direct: true });
      return;
    }
    // T44 : querelle — le rival remplace Jack comme cible ; ses coups blessent le rival
    if (this.rival) {
      if (this.rival.dead || this.rival.hidden || (this.rivalT -= dt) <= 0) { this.rival = null; this.lastSeen = null; }
      else {
        const r = this.rival, me = this;
        ctx = { ...ctx, player: r, hurt: d => ctx.hurtEnemy?.(r, d * INFIGHT.mult, me), push() {} };
      }
    }
    const { lvl, player } = ctx;
    const eye = { x: this.x, y: this.y + this.height * 0.6, z: this.z };
    const target = { x: player.x, y: player.y + 1.2, z: player.z };
    const dx = player.x - this.x, dz = player.z - this.z, dist = Math.hypot(dx, dz);
    let sees = false;
    if (dist < T.sight) {
      const fy = this.heading;
      const facing = (Math.sin(fy) * dx + Math.cos(fy) * dz) / (dist || 1);
      if ((this.state !== 'idle' || facing > T.fov) && lineOfSight(lvl, eye, target)) sees = true;
    }
    if (sees) { if (this.state === 'idle' && !this.rival) ctx.onEvent?.(this, 'spot'); this.wake(player); }   // T46 : « Cible repérée »
    this.cool = Math.max(0, this.cool - dt);
    this.chargeCool = Math.max(0, this.chargeCool - dt);
    if (this.fly) this.hover(dt, lvl);
    if (this.state === 'idle') { this.anim(T.anims.idle); return; }
    this.react = Math.max(0, this.react - dt);
    if (this.stun > 0) { this.stun -= dt; this.anim(T.anims.idle); return; }
    const behaviour = { shooter: this.shooter, flyer: this.flyer, melee: this.melee, brute: this.bruteThink, kamikaze: this.kamikaze, medic: this.medic }[T.kind];
    behaviour.call(this, dt, ctx, { sees, dist, target });
  }

  // Poursuite commune quand on ne voit pas le joueur : dernière position connue, puis abandon
  search(dt, ctx, speed) {
    const goal = this.lastSeen;
    if (!goal) { this.state = 'idle'; return; }
    if (Math.hypot(goal.x - this.x, goal.z - this.z) < 1) { this.lastSeen = null; this.state = 'idle'; if (!this.rival) ctx.onEvent?.(this, 'lost'); return; }
    this.anim(this.type.anims.walk);
    this.moveTo(goal, speed, dt, ctx);
  }

  shooter(dt, ctx, { sees, dist, target }) {
    const T = this.type, { player } = ctx;
    // T40 : mise à couvert — touché sérieusement, il file derrière l'objet le plus proche, s'y tient, puis ressort
    this.coverCool = Math.max(0, (this.coverCool ?? 0) - dt);
    if (this.cover) {
      const c = this.cover;
      if (c.t > 0) {
        if (Math.hypot(c.x - this.x, c.z - this.z) > 0.4) { this.anim(T.anims.run ?? T.anims.walk); this.moveTo(c, T.speed * 1.4, dt, ctx, { direct: true }); c.t -= dt * 0.5; }
        else { this.anim(T.anims.idle); this.face(player.x, player.z, dt); c.t -= dt; }
        return;
      }
      this.cover = null; this.coverCool = 7;
    } else if (sees && this.coverCool === 0 && this.health < this.maxHealth * 0.6 && this.health > 0 && this.lastHealth > this.health) {
      const c = findCover(ctx.lvl, this, player);
      if (c) { this.cover = { ...c, t: 2.6 }; this.lastHealth = this.health; ctx.onEvent?.(this, 'cover'); return; }
      this.coverCool = 3;
    }
    this.lastHealth = this.health;
    if (sees && dist < T.attackRange) {
      const off = this.face(player.x, player.z, dt);
      if (this.react === 0 && this.cool === 0 && off < 0.25) {
        if (!this.aimReady(dt, ctx)) return;
        this.cool = T.fireRate * (0.85 + Math.random() * 0.3);
        this.anim(T.anims.attack);
        this.shoot(ctx, target);
      } else if (this.cool < T.fireRate - 0.6) this.anim(T.anims.idle);
      return;
    }
    if (sees) {
      if (dist < this.radius + 0.9) { this.anim(T.anims.idle); return; }
      this.anim(T.anims.walk);
      this.moveTo({ x: player.x, z: player.z }, T.speed, dt, ctx, { direct: true });
      return;
    }
    this.search(dt, ctx, T.speed);
  }

  hover(dt, lvl) {
    const ground = groundAt(lvl, this.x, this.z, 0.3);
    const cell = cellAt(lvl, Math.floor(this.x / lvl.cell), Math.floor(this.z / lvl.cell));
    const want = Math.min(ground + this.fly, cell.ceil - this.height - 0.3) + Math.sin(this.t * 2.1) * 0.15;
    if (!Number.isFinite(this.y)) this.y = Number.isFinite(want) ? want : cell.floor + this.fly;
    if (Number.isFinite(want)) this.y += (want - this.y) * Math.min(1, dt * 3);
    this.obj.position.y = this.y;
  }

  flyer(dt, ctx, { sees, dist, target }) {
    const T = this.type, { player } = ctx;
    if (sees) {
      // tourne autour du joueur en gardant ses distances, sans cesser de le viser
      const ang = Math.atan2(this.x - player.x, this.z - player.z) + this.orbit * 0.6;
      const r = T.keepAway + Math.sin(this.t * 0.7) * 2;
      const goal = { x: player.x + Math.sin(ang) * r, z: player.z + Math.cos(ang) * r };
      const moved = this.moveTo(goal, T.speed, dt, ctx, { direct: true, faceGoal: false });
      if (moved < T.speed * dt * 0.2) this.orbit = -this.orbit;     // bloqué : change de sens
      const off = this.face(player.x, player.z, dt, 8);
      if (dist < T.attackRange && this.react === 0 && this.cool === 0 && off < 0.3 && this.aimReady(dt, ctx)) {
        this.cool = T.fireRate * (0.8 + Math.random() * 0.4);
        this.shoot(ctx, target);
      }
      return;
    }
    this.search(dt, ctx, T.speed);
  }

  melee(dt, ctx, { sees, dist }) {
    const T = this.type, { player } = ctx;
    if (!sees && !this.lastSeen) { this.state = 'idle'; return; }
    if (dist < this.radius + T.reach + 0.4) {
      this.face(player.x, player.z, dt, 10);
      this.anim(T.anims.attack);
      if (this.cool === 0 && this.react === 0 && Math.abs(player.y - this.y) < 1.2) {
        this.cool = T.biteRate;
        ctx.hurt?.(T.damage, this);
        ctx.onEvent?.(this, 'bite');
      }
      return;
    }
    this.anim(T.anims.walk);
    const goal = sees ? { x: player.x, z: player.z } : this.lastSeen;
    this.moveTo(goal, T.speed, dt, ctx, { direct: sees });
    if (!sees && Math.hypot(goal.x - this.x, goal.z - this.z) < 1) { this.lastSeen = null; this.state = 'idle'; }
  }

  // Kamikaze : fonce droit sur le joueur ; tout près, la mèche s'allume (bips, clignotement), puis il explose
  kamikaze(dt, ctx, { sees, dist }) {
    const T = this.type, { player } = ctx;
    if (this.fuseT != null) {
      this.fuseT -= dt;
      this.flash = Math.floor(this.fuseT * 10) % 2 ? 0.05 : 0;
      if (this.fuseT <= 0) { this.fuseT = null; ctx.onEvent?.(this, 'explode'); }
      return;
    }
    if (!sees && !this.lastSeen) { this.state = 'idle'; return; }
    if (sees && dist < this.radius + T.fuseRange && Math.abs(player.y - this.y) < 1.5) {
      this.fuseT = T.fuse; this.anim(T.anims.attack); ctx.onEvent?.(this, 'fuse');
      return;
    }
    this.anim(T.anims.walk);
    const goal = sees ? { x: player.x, z: player.z } : this.lastSeen;
    this.moveTo(goal, T.speed, dt, ctx, { direct: sees });
    if (!sees && Math.hypot(goal.x - this.x, goal.z - this.z) < 1) { this.lastSeen = null; this.state = 'idle'; }
  }

  // Réparateur : vole vers l'allié le plus abîmé et le soigne (rayon vert) en restant loin du joueur ; ne tire jamais
  medic(dt, ctx, { sees, dist }) {
    const T = this.type, { player, others = [] } = ctx;
    let best = null, worst = 1;
    for (const o of others) {
      if (o === this || o.dead || o.hidden || !o.type || o.type.kind === 'medic') continue;
      const ratio = o.health / o.maxHealth;
      if (ratio < worst && Math.hypot(o.x - this.x, o.z - this.z) < T.scan) { worst = ratio; best = o; }
    }
    this.healing = null;
    let goal = null;
    if (best) {
      const d = Math.hypot(best.x - this.x, best.z - this.z);
      if (d < T.healRange) {
        this.healing = best;
        best.health = Math.min(best.maxHealth, best.health + T.healRate * dt);
        if ((this.healSound = (this.healSound ?? 0) - dt) <= 0) { this.healSound = 0.8; ctx.onEvent?.(this, 'heal'); }
      }
      // garde l'allié à portée, du côté opposé au joueur
      const ax = best.x - player.x, az = best.z - player.z, a = Math.hypot(ax, az) || 1;
      goal = { x: best.x + ax / a * 3, z: best.z + az / a * 3 };
    } else if (sees && dist < T.keepAway) {
      goal = { x: this.x - (player.x - this.x) / (dist || 1) * 4, z: this.z - (player.z - this.z) / (dist || 1) * 4 };   // s'éloigne
    }
    if (goal) this.moveTo(goal, T.speed, dt, ctx, { direct: true, faceGoal: !this.healing });
    if (this.healing) this.face(this.healing.x, this.healing.z, dt, 8);
    else if (sees) this.face(player.x, player.z, dt, 4);
  }

  bruteThink(dt, ctx, { sees, dist, target }) {
    const T = this.type, { player, lvl } = ctx;
    if (this.charge) {
      // charge en ligne droite ; s'arrête sur le joueur (dégâts + recul) ou contre un obstacle (étourdi)
      this.charge.t -= dt;
      this.anim(T.anims.run || T.anims.walk);
      const goal = { x: this.x + this.charge.dx * 5, z: this.z + this.charge.dz * 5 };
      const moved = this.moveTo(goal, T.chargeSpeed, dt, ctx, { direct: true });
      // T44 : un robot sur le chemin de la charge la prend de plein fouet
      const bump = (ctx.others || []).find(o => o !== this && o !== player && !o.dead && !o.hidden && !o.fly && !o.isBarrel && Math.hypot(o.x - this.x, o.z - this.z) < this.radius + o.radius + 0.35);
      if (bump && !this.charge.hit?.includes(bump)) {
        (this.charge.hit ??= []).push(bump);
        ctx.hurtEnemy?.(bump, T.chargeDamage * INFIGHT.mult, this);
        ctx.onEvent?.(this, 'slam');
      }
      if (dist < this.radius + 1.0 && Math.abs(player.y - this.y) < 1.5) {
        ctx.hurt?.(T.chargeDamage, this);
        ctx.push?.(this.charge.dx, this.charge.dz, 9);
        ctx.onEvent?.(this, 'slam');
        this.charge = null; this.chargeCool = T.chargeCool; this.stun = 0.6;
      } else if (moved < T.chargeSpeed * dt * 0.3) {
        ctx.onEvent?.(this, 'crash');
        this.charge = null; this.chargeCool = T.chargeCool; this.stun = 1.2;
      } else if (this.charge.t <= 0) { this.charge = null; this.chargeCool = T.chargeCool; }
      return;
    }
    if (sees) {
      const off = this.face(player.x, player.z, dt, 2.5);
      if (this.react === 0 && this.chargeCool === 0 && dist > T.chargeMin && dist < T.chargeMax && off < 0.2) {
        this.charge = { dx: (player.x - this.x) / dist, dz: (player.z - this.z) / dist, t: T.chargeTime };
        ctx.onEvent?.(this, 'charge');
        return;
      }
      if (dist < T.attackRange && this.react === 0 && this.cool === 0 && off < 0.3) {
        if (!this.aimReady(dt, ctx)) return;
        this.cool = T.fireRate;
        this.anim(T.anims.attack);
        this.shoot(ctx, target, T.volley, 0.35);
        return;
      }
      if (this.cool < T.fireRate - 0.8) {
        this.anim(T.anims.walk);
        if (dist > this.radius + 1.5) this.moveTo({ x: player.x, z: player.z }, T.speed, dt, ctx, { direct: true });
      }
      return;
    }
    this.search(dt, ctx, T.speed);
  }

  die() {
    this.dead = true;
    this.aimT = null; if (this.eye) this.eye.visible = false;
    this.deadT = 0;
    this.charge = null;
    // les petits robots (mini-araignées, drone) volent en éclats ; les gros s'effondrent
    this.gib = ['melee', 'flyer', 'kamikaze', 'medic'].includes(this.type?.kind) || this.height < 1;
    this.healing = null;
    if (this.clips.death) {
      this.mixer.stopAllAction();
      const a = this.mixer.clipAction(this.clips.death);
      a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play();
    } else {
      this.mixer.timeScale = 0.2;                 // drone : il s'arrête et tombe
    }
    for (const m of this.mats) if (m.emissive) m.emissive.multiplyScalar(0.15);
  }

  update(dt, lvl) {
    if (this.phaseShield > 0) this.phaseShield = Math.max(0, this.phaseShield - dt);
    this.mixer.update(this.frozen > 0 ? 0 : dt);
    // T38 : taille (réduit à 30 %) et teinte de givre
    this.baseScale ??= this.obj.scale.x;
    const k = this.tiny > 0 ? 0.3 : 1;
    this.sizeK = (this.sizeK ?? 1) + (k - (this.sizeK ?? 1)) * Math.min(1, dt * 6);
    if (Math.abs(this.obj.scale.x - this.baseScale * this.sizeK) > 1e-4) {
      this.obj.scale.setScalar(this.baseScale * this.sizeK);
      this.fullH ??= this.height; this.fullR ??= this.radius;
      this.height = this.fullH * this.sizeK; this.radius = Math.max(0.15, this.fullR * this.sizeK);
    }
    const icy = this.frozen > 0 && !this.dead;
    if (icy !== !!this.icy) { this.icy = icy; this.mats.forEach((m, j) => { m.color.copy(this.baseColors[j]); if (icy) m.color.multiply(new THREE.Color(0.55, 0.85, 1.5)); }); }
    if (this.flash > 0) {
      this.flash -= dt;
      const on = this.flash > 0;
      this.mats.forEach((m, k) => { m.color.copy(this.baseColors[k]); if (on) m.color.multiply(new THREE.Color(1.6, 0.4, 0.4)); });
    }
    // T42 : sonné — il luit (pulsation orangée) et vacille
    const stag = this.stagger > 0 && !this.dead;
    if (stag || this.stagShown) {
      this.stagT = (this.stagT ?? 0) + dt;
      if (stag && !(this.flash > 0)) {
        const k = 0.5 + 0.5 * Math.sin(this.stagT * 11);
        STAG_TINT.setRGB(1.3 + 0.6 * k, 0.9 + 0.3 * k, 0.3);
        if (!this.halo) { this.halo = new THREE.Sprite(haloMaterial()); this.halo.renderOrder = 5; this.obj.add(this.halo); }
        const s = this.obj.scale.x || 1;
        this.halo.visible = true; this.halo.position.set(0, this.height * 0.55 / s, 0);
        this.halo.scale.setScalar(this.height * (1.5 + 0.3 * k) / s); this.halo.material.opacity = 0.35 + 0.4 * k;
        this.baseEmissive ??= this.mats.map(m => m.emissive?.clone());
        this.mats.forEach((m, j) => { m.color.copy(this.baseColors[j]).multiply(STAG_TINT); m.emissive?.setRGB(0.35 + 0.45 * k, 0.12 + 0.18 * k, 0.0); });
        this.obj.rotation.z = (this.lean ?? 0) + Math.sin(this.stagT * 7) * 0.07;
      } else if (!stag) {
        this.mats.forEach((m, j) => { m.color.copy(this.baseColors[j]); if (this.baseEmissive?.[j]) m.emissive.copy(this.baseEmissive[j]).multiplyScalar(this.dead ? 0.15 : 1); });
        this.obj.rotation.z = this.lean ?? 0;
        if (this.halo) this.halo.visible = false;
      }
      this.stagShown = stag;
    }
    // T58 : yeux allumés en permanence (enfant du robot : masqué avec lui derrière les murs)
    const gl = glowOf(this);
    if (gl.on || this.glow?.visible) {
      if (!this.glow && gl.on) { this.glow = new THREE.Sprite(haloMaterial()); this.glow.renderOrder = 6; this.obj.add(this.glow); }
      this.glow.visible = gl.on;
      if (gl.on) {
        const s = this.obj.scale.x || 1, f = -(this.yawOffset ?? 0);
        this.glow.position.set(Math.sin(f) * this.radius * 1.15 / s, this.height * 0.62 / s, Math.cos(f) * this.radius * 1.15 / s);
        this.glow.scale.setScalar(GLOW.size * Math.max(0.7, this.height / 1.5) / s);
        this.glow.material.color.setHex(gl.color); this.glow.material.opacity = gl.opacity;
      }
    }
    // T45 : l'œil s'allume pendant l'annonce du tir
    const aiming = this.aimT != null && !!this.type && !this.dead && !this.frozen;   // (robot rendu passif en cours d'annonce : rien)
    if (aiming || this.eye?.visible) {
      if (!this.eye) { this.eye = new THREE.Sprite(eyeMaterial()); this.eye.renderOrder = 6; }
      if (this.eye.parent !== this.obj.parent && this.obj.parent) this.obj.parent.add(this.eye);
      this.eye.visible = aiming;
      if (aiming) {
        const w = this.type.windup ?? WINDUP[this.type.kind] ?? 0.4, k = 1 - Math.max(0, this.aimT) / w, f = this.heading;
        this.eye.position.set(this.x + Math.sin(f) * this.radius * 0.95, this.y + this.height * 0.62, this.z + Math.cos(f) * this.radius * 0.95);
        this.eye.scale.setScalar((0.35 + 0.6 * k) * Math.max(0.7, this.height / 1.5));
        this.eye.material.opacity = 0.4 + 0.6 * k;
      }
    }
    // T63 : bouclier de colère (phase 3 du mini-boss) : halo bleu, les coups ne passent pas
    if (this.phaseShield > 0 || this.guarded || this.shieldHalo?.visible) {
      if (!this.shieldHalo) { this.shieldHalo = new THREE.Sprite(haloMaterial()); this.shieldHalo.material.color.set(0x5aa8ff); this.shieldHalo.renderOrder = 5; this.obj.add(this.shieldHalo); }
      const s = this.obj.scale.x || 1;
      this.shieldHalo.visible = (this.phaseShield > 0 || !!this.guarded) && !this.dead && !this.hidden;
      this.shieldHalo.position.set(0, this.height * 0.55 / s, 0);
      this.shieldHalo.scale.setScalar(this.height * 2.1 / s);
      this.shieldHalo.material.opacity = 0.45 + 0.25 * Math.sin((this.guarded ? this.t * 3 : this.phaseShield) * 18);
    }
    // T45 : robot estropié — il penche et boite en avançant
    if (this.crippled && !this.dead && !(this.stagger > 0)) {
      this.limpT = (this.limpT ?? 0) + dt;
      this.obj.rotation.z = this.lean + Math.sin(this.limpT * 6) * 0.05;
    }
    if (this.dead && !this.fly && !this.gib && this.deadT < 3) {
      // l'animation de mort ignore le relief : on recale le corps pour que rien ne passe sous le sol
      this.deadT += dt;
      this._box ??= new THREE.Box3();
      this._box.setFromObject(this.obj);
      const ground = groundAt(lvl, this.x, this.z, Math.min(this.radius, 1.2) * 0.9);
      this.obj.position.y += ground - this._box.min.y;     // posé exactement sur la marche la plus haute
    }
    if (this.dead && this.fly) {
      const floor = cellAt(lvl, Math.floor(this.obj.position.x / lvl.cell), Math.floor(this.obj.position.z / lvl.cell)).floor;
      this.vy -= 14 * dt;
      this.obj.position.y = Math.max(floor, this.obj.position.y + this.vy * dt);
      this.obj.rotation.z = Math.min(1.2, this.obj.rotation.z + dt * 3);
    }
    this.y = this.obj.position.y;
  }
}
