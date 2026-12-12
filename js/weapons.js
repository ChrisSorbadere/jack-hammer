// Armes du joueur : possession, cadence, munitions. Les effets sont appliqués par le jeu.
import { specWith, altOf, extraGrenades, ALT } from './upgrades.js';
export const WEAPONS = {
  shotgun: { name: 'Fusil à pompe', slot: 1, kind: 'hitscan', pellets: 8, spread: 0.075, damage: 9, range: 45, cooldown: 0.9, startAmmo: 24, maxAmmo: 50 },
  machinegun: { name: 'Mitrailleuse', slot: 2, kind: 'hitscan', pellets: 1, spread: 0.028, damage: 7, range: 60, cooldown: 0.09, startAmmo: 0, maxAmmo: 250 },
  rocket: { name: 'Lance-roquettes', slot: 3, kind: 'rocket', speed: 22, damage: 130, radius: 4.5, cooldown: 0.95, startAmmo: 0, maxAmmo: 20 },
  // T31 : arme de secours, toujours en poche, munitions infinies
  // T34 : armes à idées
  charge: { name: 'Charges télécommandées', slot: 5, kind: 'charge', cooldown: 0.6, startAmmo: 0, maxAmmo: 10 },
  mine: { name: 'Mines laser', slot: 6, kind: 'mine', cooldown: 0.8, startAmmo: 0, maxAmmo: 6 },
  // T38 : armes à idées (2)
  shrinker: { name: 'Rayon réducteur', slot: 7, kind: 'shrink', speed: 24, cooldown: 0.75, startAmmo: 0, maxAmmo: 30 },
  cryo: { name: 'Canon cryogénique', slot: 8, kind: 'cryo', range: 12, spread: 0.03, frost: 0.085, cooldown: 0.07, startAmmo: 0, maxAmmo: 200 },
  drill: { name: 'Marteau-piqueur', slot: 9, kind: 'drill', range: 1.7, damage: 9, cooldown: 0.08, startAmmo: 0, maxAmmo: 0, infinite: true },
  // T57 : grenades en arme (touche 0) : munitions = grenades ; clic maintenu = lancer plus loin
  grenade: { name: 'Grenades', slot: 0, kind: 'grenade', cooldown: 0.8, startAmmo: 0, maxAmmo: 0 },
  pistol: { name: 'Pistolet', slot: 4, kind: 'hitscan', pellets: 1, spread: 0.01, damage: 11, range: 60, cooldown: 0.3, startAmmo: 0, maxAmmo: 0, infinite: true },
};
export const ORDER = ['shotgun', 'machinegun', 'rocket', 'pistol', 'charge', 'mine', 'shrinker', 'cryo', 'drill'];
export const KICK = { damage: 30, range: 1.7, cooldown: 0.55, knockback: 3 };
// T31 : coup de crosse avec l'arme en main (sans en changer)
export const MELEE = { damage: 40, range: 1.6, cooldown: 0.6, time: 0.35 };
export const MAX_GRENADES = 8;
// T57 : force du lancer selon la durée d'appui (s) : bref = près, 1 s = loin
export const throwPower = hold => 0.6 + 0.75 * Math.min(1, Math.max(0, hold));
// T38 : temps de forage pour percer un mur fissuré au marteau-piqueur (secondes cumulées)
export const DRILL_WALL = 2.5;
// T30 : recul de la vue (radians, la vue redescend toute seule) et tremblement par arme
export const PUNCH = { grenade: 0.01, shotgun: 0.045, machinegun: 0.012, rocket: 0.06, pistol: 0.02, charge: 0.01, mine: 0.01, shrinker: 0.03, cryo: 0.004, drill: 0.006 };
export const SHAKE = { grenade: 0.02, shotgun: 0.12, machinegun: 0.04, rocket: 0.16, pistol: 0.03, charge: 0.02, mine: 0.02, shrinker: 0.04, cryo: 0.01, drill: 0.05 };
// arme reprise d'office quand celle en main est vide (jamais le lance-roquettes)
const FALLBACK = ['machinegun', 'shotgun', 'pistol'];

export class Weapons {
  constructor() {
    this.current = 'shotgun';
    this.owned = new Set(['shotgun', 'pistol']);
    this.ammo = Object.fromEntries(ORDER.map(id => [id, WEAPONS[id].startAmmo]));
    this.grenades = 2;
    // T57 : munitions de l'arme « grenade » = le compteur de grenades (non énumérable : sauvegardé à part, comme avant)
    Object.defineProperty(this.ammo, 'grenade', { get: () => this.grenades, set: v => { this.grenades = v; }, enumerable: false });
    this.detonator = false;   // T34 : charges posées, le détonateur en main (tirer = tout faire sauter)
    this.cool = 0;
    this.kickCool = 0;
    this.meleeCool = 0;
    this.meleeT = 0;        // > 0 : coup de crosse en cours (pas de tir)
    this.throwCool = 0;
    this.switchT = 0;       // > 0 : arme en train d'être changée (pas de tir)
    this.upgrades = new Set();   // T48 : améliorations débloquées (upgrades.js)
  }
  // T48 : réglages de l'arme, améliorations comprises
  specOf(id) { return specWith(WEAPONS[id], id, this.upgrades); }
  get spec() { return this.specOf(this.current); }
  get maxGrenades() { return MAX_GRENADES + extraGrenades(this.upgrades); }
  get alt() { return altOf(this.current, this.upgrades); }
  get empty() { return !(this.current === 'charge' && this.detonator) && !this.hasAmmo(this.current); }
  hasAmmo(id) { return !!WEAPONS[id].infinite || (this.ammo[id] ?? 0) > 0; }
  update(dt) {
    this.cool = Math.max(0, this.cool - dt);
    this.kickCool = Math.max(0, this.kickCool - dt);
    this.switchT = Math.max(0, this.switchT - dt);
    this.meleeCool = Math.max(0, this.meleeCool - dt);
    this.meleeT = Math.max(0, this.meleeT - dt);
    this.throwCool = Math.max(0, this.throwCool - dt);
  }
  give(id, ammo = 0) {
    const isNew = !this.owned.has(id);
    this.owned.add(id);
    this.addAmmo(id, ammo);
    return isNew;
  }
  addAmmo(id, n) {
    if (WEAPONS[id].infinite) return 0;
    const before = this.ammo[id];
    this.ammo[id] = Math.min(this.specOf(id).maxAmmo, this.ammo[id] + n);
    return this.ammo[id] - before;
  }
  select(id) {
    if (id === 'grenade' ? this.grenades <= 0 : !this.owned.has(id)) return false;
    // charges : appuyer de nouveau sur 5 reprend une charge en main pour en poser d'autres (le détonateur attend)
    if (id === 'charge' && this.current === 'charge' && this.detonator && this.ammo.charge > 0) { this.detonator = false; this.switchT = 0.3; return true; }
    if (id !== this.current) { this.current = id; this.switchT = 0.3; this.cool = Math.max(this.cool, 0.3); }
    return true;
  }
  // Arme suivante (dir = 1) ou précédente (-1) parmi celles possédées et chargées
  cycle(dir) {
    const k = ORDER.indexOf(this.current);
    for (let n = 1; n < ORDER.length; n++) {
      const id = ORDER[(k + dir * n + ORDER.length * 3) % ORDER.length];
      if (this.owned.has(id) && this.hasAmmo(id)) { this.select(id); return id; }
    }
    return this.current;
  }
  // Arme vide : on reprend la meilleure arme chargée (le pistolet en dernier recours)
  fallback() {
    const id = FALLBACK.find(id => id !== this.current && this.owned.has(id) && this.hasAmmo(id));
    if (id) this.select(id);
    return id ?? null;
  }
  // Charges, détonateur en main : renvoie vrai quand on peut appuyer (le jeu fait tout sauter)
  tryDetonate() {
    if (this.current !== 'charge' || !this.detonator || this.cool > 0 || this.switchT > 0) return false;
    this.detonator = false; this.cool = 0.4;
    return true;
  }
  tryFire() {
    if (this.current === 'charge' && this.detonator) return false;
    if (this.cool > 0 || this.switchT > 0 || this.meleeT > 0 || this.empty) return false;
    if (this.current === 'charge') this.detonator = true;
    if (!this.spec.infinite) this.ammo[this.current]--;
    this.cool = this.spec.cooldown;
    return true;
  }
  // T48 : tir secondaire (arme améliorée) — renvoie son nom ('double', 'pierce', 'guided') quand il part, sinon null
  tryAlt() {
    const a = this.alt;
    if (!a || this.cool > 0 || this.switchT > 0 || this.meleeT > 0) return null;
    const A = ALT[a];
    if ((this.ammo[this.current] ?? 0) < A.ammo) return null;
    this.ammo[this.current] -= A.ammo;
    this.cool = A.cooldown;
    return a;
  }
  tryMelee() {
    if (this.meleeCool > 0 || this.switchT > 0) return false;
    this.meleeCool = MELEE.cooldown; this.meleeT = MELEE.time;
    this.cool = Math.max(this.cool, MELEE.time);
    return true;
  }
  addGrenades(n) {
    const before = this.grenades;
    this.grenades = Math.min(this.maxGrenades, this.grenades + n);
    return this.grenades - before;
  }
  tryThrow(cooldown = 0.8) {
    if (this.throwCool > 0 || this.grenades <= 0 || this.meleeT > 0) return false;
    this.grenades--;
    this.throwCool = cooldown;
    this.cool = Math.max(this.cool, 0.3);
    return true;
  }
  tryKick() {
    if (this.kickCool > 0) return false;
    this.kickCool = KICK.cooldown;
    return true;
  }
}
