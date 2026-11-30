import * as THREE from 'three';
import { cellAt } from './level.js';
import { lineOfSight, findPath, steerToward } from './ai.js';
import { groundAt } from './physics.js';

// Comportements par type (T7 : soldat ; les autres types arrivent en T10)
export const TYPES = {
  soldier: { speed: 2.4, sight: 30, fov: 0.2, attackRange: 18, reaction: 0.7, fireRate: 1.7,
    projSpeed: 14, damage: 8, spread: 0.035, anims: { walk: 'Walk', attack: 'Attack', idle: 'Idle' } },
};

// Ennemi (T6 : cible qui encaisse et meurt ; l'intelligence arrive en T7).
// clips : animations du modèle ; on utilise Idle, Hit, et TurnOff/Death pour la mort.
export class Enemy {
  constructor({ name, obj, clips, health = 60, radius = 0.6, height = 1.5, fly = 0, idle = 'Idle', box = null, type = null, yawOffset = 0 }) {
    Object.assign(this, { name, obj, health, maxHealth: health, radius, height, fly, box, yawOffset });
    this.type = type && TYPES[type] ? { id: type, ...TYPES[type] } : null;
    this.state = 'idle';
    this.cool = 0; this.react = 0; this.pathT = 0; this.path = null; this.lastSeen = null;
    if (box) this.boxHalf = { x: (box.maxX - box.minX) / 2, z: (box.maxZ - box.minZ) / 2 };
    this.x = obj.position.x; this.z = obj.position.z;
    this.y = obj.position.y;           // pied (ou bas du drone)
    this.dead = false;
    this.flash = 0;
    this.vy = 0;
    this.mixer = new THREE.AnimationMixer(obj);
    const find = re => clips.find(c => re.test(c.name));
    this.clips = { idle: clips.find(c => c.name === idle) || find(/idle/i) || clips[0], hit: find(/^hit/i), death: find(/death|turnoff/i) };
    if (this.clips.idle) { this.idleAction = this.mixer.clipAction(this.clips.idle).play(); this.mixer.setTime(Math.random() * this.clips.idle.duration); }
    this.allClips = clips;
    this.current = this.idleAction;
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
    if (this.clips.hit) {
      const a = this.mixer.clipAction(this.clips.hit);
      a.reset().setLoop(THREE.LoopOnce, 1).setEffectiveWeight(1).play();
      a.crossFadeFrom(this.idleAction, 0.05, false);
      setTimeout(() => { if (!this.dead) this.idleAction.reset().crossFadeFrom(a, 0.2, false).play(); }, this.clips.hit.duration * 1000 * 0.9);
    }
    return 'hit';
  }

  // Joue une animation en boucle (fondu enchaîné)
  anim(name) {
    const clip = this.allClips.find(c => c.name === name);
    if (!clip) return;
    const a = this.mixer.clipAction(clip);
    if (a === this.current) return;
    a.reset().setLoop(THREE.LoopRepeat, Infinity).play();
    if (this.current) a.crossFadeFrom(this.current, 0.2, false);
    this.current = a;
  }

  wake(target) {
    if (!this.type || this.dead) return;
    if (this.state === 'idle') { this.state = 'chase'; this.react = this.type.reaction; this.justWoke = true; }
    if (target) this.lastSeen = { x: target.x, z: target.z };
  }

  face(x, z, dt, rate = 6) {
    const want = Math.atan2(x - this.x, z - this.z) + this.yawOffset;
    let d = want - this.obj.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.obj.rotation.y += Math.max(-rate * dt, Math.min(rate * dt, d));
    return Math.abs(d);
  }

  // Intelligence : ctx = { lvl, player, projectiles, others, onShot(enemy) }
  think(dt, ctx) {
    const T = this.type;
    if (!T || this.dead) return;
    const { lvl, player } = ctx;
    const eye = { x: this.x, y: this.y + this.height * 0.6, z: this.z };
    const target = { x: player.x, y: player.y + 1.2, z: player.z };
    const dx = player.x - this.x, dz = player.z - this.z, dist = Math.hypot(dx, dz);
    let sees = false;
    if (dist < T.sight) {
      const fy = this.obj.rotation.y - this.yawOffset;
      const facing = (Math.sin(fy) * dx + Math.cos(fy) * dz) / (dist || 1);
      if ((this.state !== 'idle' || facing > T.fov) && lineOfSight(lvl, eye, target)) sees = true;
    }
    if (sees) this.wake(player);
    this.cool = Math.max(0, this.cool - dt);
    if (this.state === 'idle') { this.anim(T.anims.idle); return; }
    this.react = Math.max(0, this.react - dt);

    if (sees && dist < T.attackRange) {
      // à portée : s'arrête, se tourne et tire
      const off = this.face(player.x, player.z, dt);
      if (this.react === 0 && this.cool === 0 && off < 0.25) {
        this.cool = T.fireRate * (0.85 + Math.random() * 0.3);
        this.anim(T.anims.attack);
        const fy = this.obj.rotation.y - this.yawOffset;
        const o = { x: this.x + Math.sin(fy) * (this.radius + 0.3), y: eye.y, z: this.z + Math.cos(fy) * (this.radius + 0.3) };
        const ax = target.x - o.x, ay = target.y - o.y, az = target.z - o.z, ad = Math.hypot(ax, ay, az);
        const sp = T.spread;
        const d = { x: ax / ad + (Math.random() - 0.5) * sp * 2, y: ay / ad + (Math.random() - 0.5) * sp, z: az / ad + (Math.random() - 0.5) * sp * 2 };
        const n = Math.hypot(d.x, d.y, d.z);
        ctx.projectiles.spawn(o, { x: d.x / n, y: d.y / n, z: d.z / n }, T.projSpeed, T.damage);
        ctx.onShot?.(this, o);
      } else if (this.cool < T.fireRate - 0.6) this.anim(T.anims.idle);
      return;
    }

    // poursuite : direct si on voit le joueur, sinon chemin vers la dernière position connue
    let goal = sees ? { x: player.x, z: player.z } : this.lastSeen;
    if (!goal) { this.state = 'idle'; return; }
    if (!sees) {
      this.pathT -= dt;
      if (this.pathT <= 0 || !this.path) { this.path = findPath(lvl, this, goal, { y: this.y }); this.pathT = 0.6; }
      while (this.path?.length && Math.hypot(this.path[0].x - this.x, this.path[0].z - this.z) < 0.5) this.path.shift();
      if (this.path?.length) goal = this.path[0];
      else if (Math.hypot(goal.x - this.x, goal.z - this.z) < 1) { this.lastSeen = null; this.state = 'idle'; return; }
    }
    // ne pas entrer dans le joueur
    if (Math.hypot(player.x - this.x, player.z - this.z) < this.radius + 0.9) { this.anim(T.anims.idle); return; }
    this.anim(T.anims.walk);
    this.face(goal.x, goal.z, dt);
    const own = this.box ? lvl.boxes.indexOf(this.box) : -1;
    if (own >= 0) lvl.boxes.splice(own, 1);          // ne pas se cogner à sa propre boîte
    const p = steerToward(lvl, this, goal, T.speed * dt, Math.min(this.radius, 0.9));
    this.x = p.x; this.z = p.z;
    this.y = groundAt(lvl, this.x, this.z, 0.3) + this.fly;
    this.obj.position.set(this.x, this.y, this.z);
    if (this.box) {
      Object.assign(this.box, { minX: this.x - this.boxHalf.x, maxX: this.x + this.boxHalf.x, minZ: this.z - this.boxHalf.z, maxZ: this.z + this.boxHalf.z });
      lvl.boxes.push(this.box);
    }
  }

  die() {
    this.dead = true;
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
    if (this.dead && this.fly) {
      const floor = cellAt(lvl, Math.floor(this.obj.position.x / lvl.cell), Math.floor(this.obj.position.z / lvl.cell)).floor;
      this.vy -= 14 * dt;
      this.obj.position.y = Math.max(floor, this.obj.position.y + this.vy * dt);
      this.obj.rotation.z = Math.min(1.2, this.obj.rotation.z + dt * 3);
    }
    this.y = this.obj.position.y;
  }
}
