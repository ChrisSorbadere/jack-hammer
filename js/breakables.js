// Décor vivant (T32) : ce qui se casse sous les tirs, les coups et les explosions. Logique pure (testée).
//   - vitres et enseignes au néon (décalques de fenêtres, vitrines, devantures, hublots, miroirs encadrés) : fêlure en étoile ;
//   - lumières (têtes de lampadaires, plafonniers) : éteintes pour de bon ;
//   - équipements posés par le niveau (def.fixtures) : bouche d'incendie (jet d'eau où l'on boit), fontaine à boire.

// Décalques en verre (les fenêtres déjà condamnées ou brisées ne comptent pas) ; enseignes = néons
const GLASS = /^(w_|w2_|vitrine_|front_|shop_|int_fen_|int_verriere|int_hublot|int_guichet|int_ecran|miroir)/;
const NEON = /^ens_/;
export function glassKind(tex = '') {
  const n = tex.replace(/\.\w+$/, '');
  if (/^w_(boarded|broken)$/.test(n)) return null;
  if (NEON.test(n)) return 'neon';
  if (GLASS.test(n)) return 'glass';
  return null;
}

// Décalque en verre touché au point p (sur la face du mur) ; floorAt(x, z) → hauteur du sol. Renvoie son indice ou -1.
export function glassAt(decals = [], p, floorAt = () => 0, depth = 0.25) {
  for (let k = 0; k < decals.length; k++) {
    const d = decals[k];
    if (!glassKind(d.tex)) continue;
    const nx = Math.sin(d.rot ?? 0), nz = Math.cos(d.rot ?? 0);
    const dx = p.x - d.x, dz = p.z - d.z;
    if (Math.abs(dx * nx + dz * nz) > depth) continue;                 // pas sur ce mur
    if (Math.abs(dx * nz - dz * nx) > (d.w ?? 1) / 2) continue;        // à côté
    if (Math.abs(p.y - (floorAt(d.x, d.z) + d.y)) > (d.h ?? 1) / 2) continue;   // au-dessus ou au-dessous
    return k;
  }
  return -1;
}

// Équipements du niveau : def.fixtures = [{ kind: 'hydrant' | 'fountain', x, z, rot }]
export const FIXTURES = {
  hydrant: { radius: 0.22, height: 0.8, health: 25, label: 'Bouche d\'incendie' },
  fountain: { radius: 0.25, height: 1.1, health: Infinity, label: 'Fontaine à eau' },
  turret: { radius: 0.45, height: 1.5, health: Infinity, label: 'Tourelle' },          // T41 : pilotable (E)
};
// Cible pour les tirs : un cylindre comme les robots (combat.js hitscan)
export class Target {
  constructor({ kind, x, z, y = 0, radius, height, health = 1, idx = 0 }) {
    Object.assign(this, { kind, x, z, y, radius, height, health, idx });
    this.dead = false; this.isTarget = true;
  }
  // Renvoie 'break' quand l'objet cède, sinon null
  hit(damage) {
    if (this.dead) return null;
    this.health -= damage;
    if (this.health > 0) return null;
    this.dead = true;
    return 'break';
  }
}
export function fixtureTarget(f, idx, floor = 0) {
  const F = FIXTURES[f.kind];
  if (!F) return null;
  return new Target({ kind: f.kind, x: f.x, z: f.z, y: floor, radius: F.radius, height: F.height, health: F.health, idx });
}
// Lumière : la tête du lampadaire (bulb) ou le plafonnier (ceiling) ; une balle suffit
export function lightTarget(l, kind, idx, ceil) {
  if (kind === 'bulb') return new Target({ kind: 'light', x: l.x, z: l.z, y: l.y - 0.2, radius: 0.22, height: 0.4, idx });
  if (kind === 'ceiling') return new Target({ kind: 'light', x: l.x, z: l.z, y: ceil - 0.12, radius: 0.42, height: 0.12, idx });
  return null;
}

// Cibles dans le souffle d'une explosion (lumières, bouches d'incendie)
export function inBlast(targets, p, radius) {
  return targets.filter(t => !t.dead && Number.isFinite(t.health)
    && Math.hypot(t.x - p.x, t.z - p.z) - t.radius < radius && p.y > t.y - radius && p.y < t.y + t.height + radius);
}
