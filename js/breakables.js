// Décor vivant (T32) : ce qui se casse sous les tirs, les coups et les explosions. Logique pure (testée).
//   - vitres et enseignes au néon (décalques de fenêtres, vitrines, devantures, hublots, miroirs encadrés) : fêlure en étoile ;
//   - lumières (têtes de lampadaires, plafonniers) : éteintes pour de bon ;
//   - équipements posés par le niveau (def.fixtures) : bouche d'incendie (jet d'eau où l'on boit), fontaine à boire.

// Décalques en verre (les fenêtres déjà condamnées ou brisées ne comptent pas) ; enseignes = néons
const GLASS = /^(w_|w2_|w3_|w4_|vitrine_|front_|shop_|int_fen_|int_verriere|int_hublot|int_guichet|int_ecran|miroir|mag_vitrine|mag_frigo_boissons|mag_armoire_flacons|mag_tv_mur)/;
const NEON = /^(ens_|mag_neon|mag_croix)/;
export function glassKind(tex = '') {
  const n = tex.replace(/\.\w+$/, '');
  if (/^w_(boarded|broken|burnt)\d*$/.test(n)) return null;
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

// T47 — Décor cassable partout (lot 19 de docs/IDEES-2.md) : écrans, plantes, chaises, cartons, fruits, livres, lampes.
//   Un tir ou un coup suffit (ou quelques-uns) : éclats, et l'objet reste abîmé jusqu'à la fin du niveau (sauvegardé).
//   Les boîtes de collision ne changent pas (un objet qui sert de marchepied le reste).
export const PROP_BREAK = [
  [/computerScreen|laptop|televisionModern/, { kind: 'screen', health: 10 }],
  [/speaker/, { kind: 'screen', health: 14 }],
  [/pottedPlant|plantSmall/, { kind: 'plant', health: 8 }],
  [/chairDesk|chairRounded|chair\.|stoolBar/, { kind: 'chair', health: 22 }],
  [/cardboardBox/, { kind: 'box', health: 12 }],
  [/display-fruit/, { kind: 'fruit', health: 15 }],
  [/books/, { kind: 'books', health: 6 }],
  [/lampRoundFloor/, { kind: 'lamp', health: 10 }],
];
export function propBreak(path = '') {
  const file = path.split('/').pop();
  for (const [re, spec] of PROP_BREAK) if (re.test(file)) return spec;
  return null;
}
// Cible d'un objet cassable, d'après sa boîte (b : { minX, maxX, minY, maxY, minZ, maxZ })
// (le cercle entoure la boîte : le tir touche l'objet avant sa boîte de collision)
export function propTarget(spec, b, idx) {
  const t = new Target({ kind: 'prop', x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2, y: b.minY,
    radius: Math.max(0.15, Math.min(0.75, Math.hypot(b.maxX - b.minX, b.maxZ - b.minZ) / 2)), height: Math.max(0.15, b.maxY - b.minY), health: spec.health, idx });
  t.prop = spec.kind;
  return t;
}
// Couleurs des éclats selon la matière
export const PROP_CHIPS = {
  screen: [0x1a1d22, 0x9ab6c8, 0xdfeef5], plant: [0x3f7a2e, 0x5a9a3a, 0x6b4a2e], chair: [0x6b4a2e, 0x8a8a8a, 0x3a3a3a],
  box: [0xb08a5a, 0x8a6a40, 0xd8c8a0], fruit: [0xd8302a, 0xf0a020, 0xf0d040, 0x6ab030], books: [0xf2efe6, 0xb03028, 0x2a4a8a], lamp: [0xf0ead8, 0x8a8a8a],
};
