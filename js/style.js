// T43 — Jauge de style et rang de fin de niveau (lot 15 de docs/IDEES-2.md, inspiré d'Ultrakill). Logique pure (testée).
//   Chaque robot détruit rapporte des points selon la manière (tête, exécution, en l'air, caisse, écrasé, gelé…) ;
//   les enchaînements et la variété des armes en rapportent plus, répéter la même arme moins.
//   La jauge (D à S) monte avec les points récents, retombe avec le temps et quand Jack encaisse.
//   Au bilan : rang S à D (robots, secrets, temps, style), record par niveau.

export const POINTS = { kill: 100, head: 60, execution: 150, air: 70, barrel: 80, crush: 120, shatter: 100, drill: 90, trap: 90, infight: 120, boss: 300, variety: 80, chain: 60 };
export const WORDS = {
  head: 'Dans le mille !', execution: 'Brutal !', air: 'En plein vol !', barrel: 'Boum !', crush: 'Écrasé !', shatter: 'Brise-glace !',
  drill: 'Ferraille !', trap: 'Piégé !', infight: 'Tir ami !', boss: 'Chef abattu !', variety: 'Variété !',
};
const CHAIN_WORDS = ['', '', 'Doublé !', 'Triplé !', 'Carnage !'];
export const CHAIN_WINDOW = 2.5;         // secondes entre deux robots pour enchaîner
// façons de tuer qui comptent comme « arme » pour la variété (les autres : null)
const WEAPON_OF = { shotgun: 'shotgun', machinegun: 'machinegun', rocket: 'rocket', pistol: 'pistol', kick: 'kick', melee: 'melee', execution: 'kick',
  drill: 'drill', grenade: 'grenade', charge: 'charge', mine: 'mine', turret: 'turret', crush: 'shrinker', shrinker: 'shrinker', cryo: 'cryo', barrel: 'barrel' };

// Jauge : paliers de la lettre affichée (points récents)
export const GAUGE = [
  { letter: 'D', name: 'Dégourdi', min: 0 },
  { letter: 'C', name: 'Costaud', min: 150 },
  { letter: 'B', name: 'Brutal', min: 350 },
  { letter: 'A', name: 'Atomique', min: 600 },
  { letter: 'S', name: 'Sensationnel', min: 900 },
];
export const GAUGE_MAX = 1200;

export class StyleMeter {
  constructor() { this.total = 0; this.gauge = 0; this.lastKill = -Infinity; this.chain = 0; this.recent = []; this.t = 0; this.best = 0; }

  // tags : { by, head, air, shatter, boss } → { points, words }
  kill(tags = {}) {
    const words = [];
    let pts = POINTS.kill;
    const add = (k, label = true) => { pts += POINTS[k]; if (label && WORDS[k]) words.push(WORDS[k]); };
    if (tags.head) add('head');
    if (tags.by === 'execution') add('execution');
    if (tags.air) add('air');
    if (tags.by === 'barrel') add('barrel');
    if (tags.by === 'crush') add('crush');
    if (tags.shatter) add('shatter');
    if (tags.by === 'drill') add('drill');
    if (tags.by === 'mine' || tags.by === 'charge') add('trap');
    if (tags.by === 'infight' || tags.by === 'kamikaze') add('infight');
    if (tags.boss) add('boss');
    // enchaînement : plusieurs robots en peu de temps
    this.chain = this.t - this.lastKill <= CHAIN_WINDOW ? this.chain + 1 : 1;
    this.lastKill = this.t;
    if (this.chain >= 2) { pts += POINTS.chain * (this.chain - 1); words.push(CHAIN_WORDS[Math.min(this.chain, 4)]); }
    // variété : une arme différente des deux précédentes ; la même trois fois de suite rapporte moins
    const w = WEAPON_OF[tags.by] ?? null;
    if (w) {
      const r = this.recent;
      if (r.length >= 2 && !r.slice(-2).includes(w)) add('variety');
      else if (r.length >= 2 && r.slice(-2).every(x => x === w)) pts = Math.round(pts * 0.7);
      this.recent = [...r, w].slice(-4);
    }
    this.total += pts;
    this.gauge = Math.min(GAUGE_MAX, this.gauge + pts);
    this.best = Math.max(this.best, this.gauge);
    return { points: pts, words };
  }
  // Jack encaisse : la jauge baisse
  hurt(damage) { this.gauge = Math.max(0, this.gauge - damage * 6); }
  update(dt) {
    this.t += dt;
    if (this.gauge > 0) this.gauge = Math.max(0, this.gauge - dt * (40 + this.gauge * 0.15));
  }
  get level() { let k = 0; GAUGE.forEach((g, i) => { if (this.gauge >= g.min) k = i; }); return k; }
  get letter() { return GAUGE[this.level].letter; }
  // remplissage vers le palier suivant (0 à 1)
  get fill() {
    const k = this.level, lo = GAUGE[k].min, hi = GAUGE[k + 1]?.min ?? GAUGE_MAX;
    return Math.max(0, Math.min(1, (this.gauge - lo) / (hi - lo)));
  }
  save() { return { total: this.total, best: this.best }; }
  load(d) { this.total = d?.total ?? 0; this.best = d?.best ?? 0; }
}

// Rang de fin de niveau : r = { kills, total, secretsFound, secretsTotal, time, par, style }
export const RANKS = [['S', 0.9], ['A', 0.75], ['B', 0.58], ['C', 0.4], ['D', 0]];
export const STYLE_PAR = 260;          // points de style par robot pour un sans-faute
export function levelRank(r) {
  const kills = r.total > 0 ? Math.min(1, r.kills / r.total) : 1;
  const secrets = r.secretsTotal > 0 ? Math.min(1, r.secretsFound / r.secretsTotal) : 1;
  const time = r.par > 0 ? Math.min(1, r.par / Math.max(1, r.time)) : 1;
  const style = r.kills > 0 ? Math.min(1, (r.style ?? 0) / r.kills / STYLE_PAR) : r.total > 0 ? 0 : 1;
  const score = 0.35 * kills + 0.15 * secrets + 0.2 * time + 0.3 * style;
  return { letter: RANKS.find(([, min]) => score >= min - 1e-9)[0], score, parts: { kills, secrets, time, style } };
}
const ORDER = RANKS.map(([l]) => l);
export const betterRank = (a, b) => !b ? a : !a ? b : ORDER.indexOf(a) <= ORDER.indexOf(b) ? a : b;

// Records par niveau (stockage local) : { [id]: lettre } ; fresh : nouveau record
const KEY = 'jh-ranks';
export function recordRank(all, id, letter) {
  const before = all[id] ?? null, best = betterRank(letter, before);
  return { all: { ...all, [id]: best }, fresh: best === letter && before !== letter && betterRank(letter, before) !== before, before };
}
export function loadRanks(storage = globalThis.localStorage) {
  try { const d = JSON.parse(storage?.getItem(KEY) ?? '{}'); return d && typeof d === 'object' ? d : {}; } catch { return {}; }
}
export function saveRanks(all, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify(all)); } catch { /* stockage indisponible */ }
}
