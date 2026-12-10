import * as THREE from 'three';
import { cellAt } from './level.js';
import { lineOfSight, findPath, steerToward } from './ai.js';
import { groundAt } from './physics.js';

// Comportements par type.
//   shooter : se tient à distance et tire (soldat)
//   flyer   : vole, tourne autour du joueur et tire vite (drone)
//   melee   : fonce et mord, en groupe (mini-araignée)
//   brute   : lent, salve de 3 tirs, et charge quand il est à mi-distance (grand marcheur)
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
};

export class Enemy {
  constructor({ name, obj, clips = [], health = 60, radius = 0.6, height = 1.5, fly = 0, idle = 'Idle', box = null, type = null, yawOffset = 0, group = null, hidden = false }) {
    Object.assign(this, { name, obj, health, maxHealth: health, radius, height, fly, box, yawOffset, group, hidden });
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
    this.health -= damage;
    this.flash = 0.12;
    if (this.health <= 0) { this.die(); return 'kill'; }
    if (this.hitAction && !this.charge) this.hitAction.reset().play();
    return 'hit';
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
    this.separate(ctx.others);
    const ground = groundAt(lvl, this.x, this.z, 0.3);
    this.y = this.fly ? Math.max(this.y, ground + 0.6) : ground;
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
  separate(others = []) {
    for (const o of others) {
      if (o === this || o.dead || o.hidden || !!o.fly !== !!this.fly) continue;
      const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz), min = (this.radius + o.radius) * 0.8;
      if (d > 1e-4 && d < min) { this.x += dx / d * (min - d) * 0.5; this.z += dz / d * (min - d) * 0.5; }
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
      ctx.projectiles.spawn(o, { x: Math.sin(yaw) * Math.cos(pt), y: Math.sin(pt), z: Math.cos(yaw) * Math.cos(pt) }, T.projSpeed, T.damage);
    }
    ctx.onShot?.(this, o);
  }

  // Intelligence : ctx = { lvl, player, projectiles, others, onShot(enemy), hurt(dmg, from), push(dx, dz, force), onEvent(e, name) }
  think(dt, ctx) {
    const T = this.type;
    if (!T || this.dead || this.hidden) return;
    this.t += dt;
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
    if (sees) this.wake(player);
    this.cool = Math.max(0, this.cool - dt);
    this.chargeCool = Math.max(0, this.chargeCool - dt);
    if (this.fly) this.hover(dt, lvl);
    if (this.state === 'idle') { this.anim(T.anims.idle); return; }
    this.react = Math.max(0, this.react - dt);
    if (this.stun > 0) { this.stun -= dt; this.anim(T.anims.idle); return; }
    const behaviour = { shooter: this.shooter, flyer: this.flyer, melee: this.melee, brute: this.bruteThink }[T.kind];
    behaviour.call(this, dt, ctx, { sees, dist, target });
  }

  // Poursuite commune quand on ne voit pas le joueur : dernière position connue, puis abandon
  search(dt, ctx, speed) {
    const goal = this.lastSeen;
    if (!goal) { this.state = 'idle'; return; }
    if (Math.hypot(goal.x - this.x, goal.z - this.z) < 1) { this.lastSeen = null; this.state = 'idle'; return; }
    this.anim(this.type.anims.walk);
    this.moveTo(goal, speed, dt, ctx);
  }

  shooter(dt, ctx, { sees, dist, target }) {
    const T = this.type, { player } = ctx;
    if (sees && dist < T.attackRange) {
      const off = this.face(player.x, player.z, dt);
      if (this.react === 0 && this.cool === 0 && off < 0.25) {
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
    this.y += (want - this.y) * Math.min(1, dt * 3);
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
      if (dist < T.attackRange && this.react === 0 && this.cool === 0 && off < 0.3) {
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

  bruteThink(dt, ctx, { sees, dist, target }) {
    const T = this.type, { player, lvl } = ctx;
    if (this.charge) {
      // charge en ligne droite ; s'arrête sur le joueur (dégâts + recul) ou contre un obstacle (étourdi)
      this.charge.t -= dt;
      this.anim(T.anims.run || T.anims.walk);
      const goal = { x: this.x + this.charge.dx * 5, z: this.z + this.charge.dz * 5 };
      const moved = this.moveTo(goal, T.chargeSpeed, dt, ctx, { direct: true });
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
    this.deadT = 0;
    this.charge = null;
    // les petits robots (mini-araignées, drone) volent en éclats ; les gros s'effondrent
    this.gib = this.type?.kind === 'melee' || this.type?.kind === 'flyer' || this.height < 1;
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
    this.mixer.update(dt);
    if (this.flash > 0) {
      this.flash -= dt;
      const on = this.flash > 0;
      this.mats.forEach((m, k) => { m.color.copy(this.baseColors[k]); if (on) m.color.multiply(new THREE.Color(1.6, 0.4, 0.4)); });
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
