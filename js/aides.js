// T72 : la touche s'affiche au premier usage utile (« E : ouvrir » devant la première porte). Logique pure (testée).
// Une aide disparaît pour de bon dès que Jack a fait le geste, ou après trois affichages. Mémorisé d'une partie à l'autre.
export const AIDES = {
  base: { actions: ['forward', 'run', 'jump'], text: ['avancer', 'courir', 'sauter'], time: 7 },
  look: { actions: ['look'], text: ['glisser pour regarder partout, en haut et en bas'], time: 9, tactile: true },   // T83 : au doigt seulement
  door: { actions: ['use'], text: ['ouvrir'] },
  switch: { actions: ['use'], text: ['actionner'] },
  lift: { actions: ['use'], text: ['ascenseur'] },
  object: { actions: ['use'], text: ['utiliser'] },
  low: { actions: ['descend'], text: ['se baisser (garder appuyé)'] },
  kick: { actions: ['kick'], text: ['coup de pied'] },
  grenade: { actions: ['grenade'], text: ['lancer une grenade'], time: 5 },
  charges: { actions: ['weapon5'], text: ['prendre les charges'], time: 5 },
  mines: { actions: ['weapon6'], text: ['prendre les mines'], time: 5 },
  nightvision: { actions: ['nightvision'], text: ['vision nocturne'], time: 5 },
  holo: { actions: ['holo'], text: ['envoyer le leurre'], time: 5 },
  stim: { actions: ['stim'], text: ['prendre le stimulant'], time: 5 },
  map: { actions: ['map'], text: ['voir la carte'], time: 5 },
};
const KEY = 'jh-aides', SHOWS = 3, STAY = 2.5;
export class Aides {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage; this.n = {}; this.id = null; this.t = 0; this.queue = [];
    try { const o = JSON.parse(storage?.getItem(KEY) ?? '{}'); if (o && typeof o === 'object') this.n = o; } catch { /* abîmé : on recommence */ }
  }
  known(id) { return (this.n[id] ?? 0) >= SHOWS; }
  save() { try { this.storage?.setItem(KEY, JSON.stringify(this.n)); } catch { /* stockage indisponible */ } }
  // événement ponctuel (objet ramassé, début de partie) : affiché dès que la place est libre
  offer(id) { if (!this.known(id) && this.id !== id && !this.queue.includes(id)) this.queue.push(id); }
  // near : aide liée à ce que Jack a devant lui (ou null) ; done(action) : la touche est-elle enfoncée ? Renvoie l'aide à afficher ou null
  update(dt, near, done) {
    if (this.id && AIDES[this.id].actions.some(done)) { this.n[this.id] = SHOWS; this.save(); this.id = null; }
    if (this.id && (this.t -= dt) <= 0 && !(near === this.id)) this.id = null;
    if (!this.id) {
      const id = near && !this.known(near) ? near : this.queue.shift();
      if (id && !this.known(id)) { this.id = id; this.t = AIDES[id].time ?? STAY; this.n[id] = (this.n[id] ?? 0) + 1; this.save(); }
    }
    return this.id;
  }
}
