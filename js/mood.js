// T49 — Ambiance et frissons (lot 21 de docs/IDEES-2.md, inspiré de Cultic). Logique pure (testée).
//   - lumières qui grésillent : une part des lampes intérieures a des ratés (rafales de clignotements, puis calme) ;
//   - pannes de courant déclenchées : action { power: false, zone, time } (zone omise : tout le niveau), { power: true, zone } ;
//     zone sans courant : ses lampes s'éteignent, lumière d'ambiance rouge sombre (secours), sons inquiétants ;
//   - salles calmes et inquiétantes : zone { eerie: true } — grincements, gouttes, coups lointains, de temps en temps ;
//   - écho : zone { reverb: 'tunnel' | 'parking' | 'hall' } (par défaut 'tunnel' pour l'ambiance métro) ;
//   - lampe torche : toujours en poche (touche L), une seule lumière, réglée dans main.js.

export const FLICKER_SHARE = 0.14;        // part des lampes intérieures qui grésillent (def.flicker pour changer)
// tirage stable d'après l'indice de la lampe (les mêmes lampes grésillent à chaque partie)
export const hash01 = k => { let x = Math.imul((k + 1) ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };

// Cette lampe grésille-t-elle ? l.flicker (vrai / faux) l'impose ; les lampadaires de rue jamais par défaut
export function flickers(l, k, share = FLICKER_SHARE) {
  if (l.flicker != null) return !!l.flicker;
  if (l.kind === 'street' || l.kind === 'lamp') return false;
  return hash01(k) < share;
}
// Intensité relative (0 à 1) d'une lampe qui grésille au temps t : calme, puis une rafale de ratés toutes les 4 à 10 s
export function flickerLevel(t, seed) {
  const period = 4 + hash01(seed * 7 + 3) * 6, phase = ((t + hash01(seed) * period) % period + period) % period;
  if (phase > 0.9) return 0.93 + 0.07 * Math.sin(t * 31 + seed);                 // petit bourdonnement
  const s = Math.sin(t * 57 + seed * 13) + Math.sin(t * 23 + seed * 5);
  return s > 0.4 ? 1 : s > -0.6 ? 0.08 : 0.5;
}

// Courant : ensemble des zones coupées ('*' : tout le niveau)
export class Power {
  constructor() { this.off = new Set(); this.timers = new Map(); }
  // action d'un déclencheur ; renvoie vrai si quelque chose a changé
  act(a) {
    if (a.power == null) return false;
    const z = a.zone ?? '*';
    if (a.power === false) { const had = this.off.has(z); this.off.add(z); if (a.time) this.timers.set(z, a.time); else this.timers.delete(z); return !had; }
    this.timers.delete(z);
    return this.off.delete(z);
  }
  update(dt) {
    const back = [];
    for (const [z, t] of this.timers) if (t - dt <= 0) { this.timers.delete(z); this.off.delete(z); back.push(z); } else this.timers.set(z, t - dt);
    return back;                         // zones où le courant revient
  }
  isOff(zone) { return this.off.has('*') || (zone != null && this.off.has(zone)); }
  save() { return { off: [...this.off], timers: [...this.timers] }; }
  load(d) { this.off = new Set(d?.off ?? []); this.timers = new Map(d?.timers ?? []); }
}

// Thème d'une zone sans courant : lumière de secours rouge, très sombre ; brouillard plus serré
export function blackout(theme) {
  return { ...theme, hemi: [0x6a1c16, 0x140a08, Math.min(theme.hemi[2], 0.8) * 0.28], fog: [0x050404, Math.min(theme.fog[1], 4), Math.min(theme.fog[2], 30)], moon: Math.min(theme.moon, 0.05), eerie: true };
}

// Sons inquiétants : tirage du prochain (sorte, délai) ; rng injectable pour les tests
export const EERIE = ['creak', 'drip', 'clank', 'groan', 'steps'];
export function nextEerie(rng = Math.random) {
  return { sound: EERIE[Math.floor(rng() * EERIE.length)], wait: 6 + rng() * 9 };
}

// Écho : réglages des réverbérations (durée, niveau de l'écho)
export const REVERBS = { tunnel: { time: 2.8, wet: 0.42 }, parking: { time: 1.9, wet: 0.34 }, hall: { time: 1.2, wet: 0.2 } };
export function reverbFor(zone, ambience) {
  if (zone?.reverb !== undefined) return zone.reverb in REVERBS ? zone.reverb : null;
  return ambience === 'metro' ? 'tunnel' : null;
}
