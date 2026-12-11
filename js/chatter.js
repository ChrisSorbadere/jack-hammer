// T46 — Robots qui parlent (lot 18 de docs/IDEES-2.md, inspiré de Selaco) : cris de combat sous-titrés.
// Logique pure (testée) : quelle phrase, quand, sans saturer (un seul robot à la fois, délais par sorte de phrase).
// La voix elle-même (synthèse vocale du navigateur, ou à défaut un babil électronique) est jouée par main.js.

export const CHATTER = {
  spot: { lines: ['Cible repérée.', 'Intrus détecté !', 'Humain en vue. Ouvrez le feu !', 'Contact ! Secteur avant !'], cool: 7, chance: 0.7 },
  grenade: { lines: ['Grenade !', 'Explosif ! Dispersez-vous !', 'À couvert, grenade !'], cool: 4, chance: 0.9 },
  retreat: { lines: ['Chef abattu ! Repli !', 'Plus d\'ordres ! On décroche !', 'Le chef est hors service ! Repli !'], cool: 5, chance: 1 },
  empty: { lines: ['Il est à sec ! À l\'attaque !', 'Il recharge ! Foncez !'], cool: 10, chance: 0.8 },
  alone: { lines: ['Il est seul ! Encerclez-le !', 'Un seul humain ! Écrasez-le !'], cool: 25, chance: 0.8 },
  cover: { lines: ['Je me mets à couvert !', 'Blindage endommagé ! Je décroche !', 'Couvrez-moi !'], cool: 6, chance: 0.6 },
  lost: { lines: ['Cible perdue.', 'Plus de signal. Retour en patrouille.', 'Il a disparu des capteurs.'], cool: 8, chance: 0.6 },
  traitor: { lines: ['Hé ! Tir ami !', 'Traître ! Tu vas le payer !', 'Erreur de cible, tas de boulons !'], cool: 5, chance: 0.8 },
  critical: { lines: ['Systèmes critiques !', 'Avarie ! Avarie !', 'Je… ne réponds… plus…'], cool: 6, chance: 0.6 },
  heal: { lines: ['Réparation en cours.', 'Unité réparée. Reprenez le combat.'], cool: 9, chance: 0.5 },
};
export const GAP = 2.2;            // silence minimal entre deux phrases de robots (s)
export const RANGE = 26;           // au-delà, on n'entend pas (m)
// qui parle : les robots armés ; les mini-araignées et kamikazes n'ont pas de voix
export const canTalk = e => !!e?.type && !e.dead && !e.hidden && !['melee', 'kamikaze'].includes(e.type.kind) && !(e.tiny > 0) && !(e.frozen > 0);

export class Chatter {
  constructor(rng = Math.random) { this.rng = rng; this.reset(); }
  reset() { this.t = 0; this.next = 0; this.last = {}; this.lastLine = {}; }
  update(dt) { this.t += dt; }
  // Le robot e veut dire une phrase de la sorte kind ; dist : sa distance à Jack. Renvoie la phrase, ou null.
  say(kind, e, dist = 0) {
    const c = CHATTER[kind];
    if (!c || !canTalk(e) || dist > RANGE) return null;
    if (this.t < this.next || this.t < (this.last[kind] ?? -Infinity) + c.cool) return null;
    if (this.rng() >= c.chance) return null;
    // jamais deux fois de suite la même phrase
    let k = Math.floor(this.rng() * c.lines.length);
    if (c.lines.length > 1 && k === this.lastLine[kind]) k = (k + 1) % c.lines.length;
    this.lastLine[kind] = k; this.last[kind] = this.t; this.next = this.t + GAP;
    return c.lines[k];
  }
}

// Parmi les robots, celui qui parle pour tous : le plus proche de Jack qui est en alerte (et pas celui qu'on exclut)
export function speaker(enemies, player, except = null, maxDist = RANGE) {
  let best = null, bd = maxDist;
  for (const e of enemies) {
    if (e === except || !canTalk(e) || e.state === 'idle') continue;
    const d = Math.hypot(e.x - player.x, e.z - player.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
