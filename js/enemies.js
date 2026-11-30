import * as THREE from 'three';
import { cellAt } from './level.js';

// Ennemi (T6 : cible qui encaisse et meurt ; l'intelligence arrive en T7).
// clips : animations du modèle ; on utilise Idle, Hit, et TurnOff/Death pour la mort.
export class Enemy {
  constructor({ name, obj, clips, health = 60, radius = 0.6, height = 1.5, fly = 0, idle = 'Idle', box = null }) {
    Object.assign(this, { name, obj, health, maxHealth: health, radius, height, fly, box });
    this.x = obj.position.x; this.z = obj.position.z;
    this.y = obj.position.y;           // pied (ou bas du drone)
    this.dead = false;
    this.flash = 0;
    this.vy = 0;
    this.mixer = new THREE.AnimationMixer(obj);
    const find = re => clips.find(c => re.test(c.name));
    this.clips = { idle: clips.find(c => c.name === idle) || find(/idle/i) || clips[0], hit: find(/^hit/i), death: find(/death|turnoff/i) };
    if (this.clips.idle) { this.idleAction = this.mixer.clipAction(this.clips.idle).play(); this.mixer.setTime(Math.random() * this.clips.idle.duration); }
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
