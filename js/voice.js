// Répliques de Jack (en anglais, sous-titrées). Les fichiers audio, générés par Chris,
// s'appellent assets/voice/<id>.mp3 et sont listés dans assets/voice/index.json ; sans fichier, sous-titre seul.
export const LINES = {
  start: [
    { id: 'start-1', text: 'Alright, tin cans. Daddy\'s home.' },
    { id: 'start-2', text: 'Nice city. Shame about the robots.' },
    { id: 'start-3', text: 'Let\'s make some scrap metal.' },
  ],
  kill: [
    { id: 'kill-1', text: 'Recycled.' },
    { id: 'kill-2', text: 'Should\'ve stayed in the factory.' },
    { id: 'kill-3', text: 'Error 404: robot not found.' },
    { id: 'kill-4', text: 'Your warranty just expired.' },
    { id: 'kill-5', text: 'Unplugged.' },
    { id: 'kill-6', text: 'Next!' },
    { id: 'kill-7', text: 'Beep boop. You lose.' },
    { id: 'kill-8', text: 'Have a nice reboot.' },
  ],
  big: [
    { id: 'big-1', text: 'The bigger they are, the louder they crash.' },
    { id: 'big-2', text: 'Who\'s the heavy metal now?' },
  ],
  blast: [
    { id: 'blast-1', text: 'Fireworks!' },
    { id: 'blast-2', text: 'Now that\'s what I call a chain reaction.' },
  ],
  secret: [
    { id: 'secret-1', text: 'Ooh, what\'s back here?' },
    { id: 'secret-2', text: 'Nobody hides stuff from Jack Hammer.' },
    { id: 'secret-3', text: 'Finders keepers.' },
  ],
  weapon: [
    { id: 'weapon-1', text: 'Oh, I like this one.' },
    { id: 'weapon-2', text: 'Come to papa.' },
    { id: 'weapon-3', text: 'Now we\'re talking.' },
  ],
  lowHealth: [
    { id: 'low-1', text: 'Okay, that one hurt.' },
    { id: 'low-2', text: 'I need a doctor. Or a bigger gun.' },
    { id: 'low-3', text: 'Just a flesh wound. Mostly.' },
  ],
  jetpack: [
    { id: 'jet-1', text: 'Up, up and away!' },
    { id: 'jet-2', text: 'Look ma, no stairs!' },
  ],
  ambush: [
    { id: 'ambush-1', text: 'Surprise party? For me?' },
    { id: 'ambush-2', text: 'Oh, come on!' },
  ],
  exit: [
    { id: 'exit-1', text: 'Another day, another scrapyard.' },
    { id: 'exit-2', text: 'That was the warm-up, right?' },
    { id: 'exit-3', text: 'Somebody call a recycling truck.' },
  ],
  // T32 : décor vivant (humour « déjanté, vantard », choix de Chris du 10/12)
  toilet: [
    { id: 'toilet-1', text: 'Ahh. Even heroes gotta go.' },
    { id: 'toilet-2', text: 'Flushed with success!' },
    { id: 'toilet-3', text: 'That\'s one load the robots won\'t get.' },
  ],
  drink: [
    { id: 'drink-1', text: 'Tap water. The breakfast of champions.' },
    { id: 'drink-2', text: 'Hydrated and dangerous.' },
  ],
  soda: [
    { id: 'soda-1', text: 'Sugar, caffeine, and pure awesome.' },
    { id: 'soda-2', text: 'Ahh. Robot-free since 1987.' },
  ],
  arcade: [
    { id: 'arcade-1', text: 'High score? Please. I AM the high score.' },
    { id: 'arcade-2', text: 'No time to play. Real robots to scrap.' },
    { id: 'arcade-3', text: 'Insert coin. Insert Jack.' },
  ],
  washer: [{ id: 'washer-1', text: 'Nope. This vest stays dirty. It\'s lucky.' }],
  tv: [
    { id: 'tv-1', text: 'Nothing on. Just like always.' },
    { id: 'tv-2', text: 'Breaking news: Jack Hammer is awesome.' },
  ],
  mirror: [
    { id: 'mirror-1', text: 'Damn, I\'m good-looking.' },
    { id: 'mirror-2', text: 'Who\'s the handsome devil? Oh. It\'s me.' },
  ],
  glass: [
    { id: 'glass-1', text: 'Oops. Put it on my tab.' },
    { id: 'glass-2', text: 'Who needs windows anyway?' },
  ],
  lights: [
    { id: 'lights-1', text: 'Lights out, tin cans.' },
    { id: 'lights-2', text: 'Mood lighting.' },
  ],
  hydrant: [
    { id: 'hydrant-1', text: 'Free shower! Don\'t mind if I do.' },
    { id: 'hydrant-2', text: 'Ahh. City water. Tastes like victory.' },
  ],
  // T40
  leaderDown: [{ id: 'leader-1', text: 'Your boss is scrap. Run, tin cans!' }, { id: 'leader-2', text: 'Who\'s in charge now? Me.' }],
  arenaClear: [{ id: 'arena-1', text: 'Next! Oh. That was everyone.' }, { id: 'arena-2', text: 'Is that all you got?' }],
  // T42 : exécution d'un robot sonné
  execution: [
    { id: 'exec-1', text: 'Hold still. This won\'t hurt. Much.' },
    { id: 'exec-2', text: 'Batteries not included.' },
    { id: 'exec-3', text: 'Thanks for the snack, tin can.' },
    { id: 'exec-4', text: 'Out of warranty. Out of luck.' },
  ],
  // T44 : robots qui s'entretuent
  infight: [
    { id: 'infight-1', text: 'Ha! Robot civil war!' },
    { id: 'infight-2', text: 'That\'s it, scrap each other. I\'ll wait.' },
    { id: 'infight-3', text: 'Friendly fire? Not so friendly.' },
  ],
  // T38
  shrinkHit: [{ id: 'shrink-1', text: 'Honey, I shrunk the robot!' }, { id: 'shrink-2', text: 'Who\'s the little guy now?' }],
  squish: [{ id: 'squish-1', text: 'Squish!' }, { id: 'squish-2', text: 'Watch your step. Oh wait, I didn\'t.' }],
  shrunk: [{ id: 'shrunk-1', text: 'Hey! Not cool! NOT COOL!' }, { id: 'shrunk-2', text: 'Note to self: mirrors bounce stuff.' }],
  freeze: [{ id: 'freeze-1', text: 'Chill out.' }, { id: 'freeze-2', text: 'Ice to meet you.' }],
  death: [
    { id: 'death-1', text: 'Damn. Those tin cans got lucky.' },
    { id: 'death-2', text: 'I\'ll be back. With a bigger gun.' },
    { id: 'death-3', text: 'Note to self: dodge the glowing balls.' },
  ],
  // T67 : 44 répliques de plus (26/12)
  spaceStart: [{ id: 'start-4', text: 'A spaceport. Guess I\'m flying economy today.' }],
  shipStart: [{ id: 'start-5', text: 'Nice ship. I\'ll take it.' }],
  bossStart: [{ id: 'start-6', text: 'Let\'s meet the manager.' }],
  bossSeen: [{ id: 'boss-1', text: 'Oh great. The deluxe model.' }, { id: 'boss-2', text: 'Big guy. Bigger scrap pile.' }],
  bossDown: [{ id: 'boss-3', text: 'Boss fight? More like boss bite!' }],
  finalSeen: [{ id: 'final-1', text: 'You picked the wrong planet, pal.' }],
  finalDown: [{ id: 'final-2', text: 'Invasion cancelled. Nobody touches my city.' }],
  minePlaced: [{ id: 'mine-1', text: 'Step right up, tin cans.' }],
  mineKill: [{ id: 'mine-2', text: 'Watch where you\'re walking!' }],
  grenade: [{ id: 'grenade-1', text: 'Catch!' }, { id: 'grenade-2', text: 'Special delivery!' }],
  detonate: [{ id: 'charge-1', text: 'Boom. Remote control.' }],
  turretOn: [{ id: 'turret-1', text: 'Oh, this is gonna be fun.' }],
  turretHot: [{ id: 'turret-2', text: 'Too hot! Come on, cool down!' }],
  blackout: [{ id: 'torch-1', text: 'Who turned off the lights? Fine. I brought my own.' }],
  dark: [{ id: 'dark-1', text: 'Can\'t see a damn thing in here.' }],
  nightvision: [{ id: 'nv-1', text: 'Night vision. Now I can see you.' }],
  stim: [{ id: 'stim-1', text: 'Oh yeah. That\'s the good stuff.' }],
  holo: [{ id: 'holo-1', text: 'Meet my handsome twin. Shoot him.' }],
  boots: [{ id: 'boots-1', text: 'Nice boots. Sludge-proof and stylish.' }],
  toxic: [{ id: 'toxic-1', text: 'Ugh. This stuff\'s eating my socks.' }],
  key: [{ id: 'key-1', text: 'Access granted.' }, { id: 'key-2', text: 'Who needs a password?' }],
  locked: [{ id: 'locked-1', text: 'Locked. Of course it is.' }, { id: 'locked-2', text: 'Need a key. Or a rocket.' }],
  noAmmo: [{ id: 'ammo-1', text: 'Out of ammo! Bad timing!' }, { id: 'ammo-2', text: 'Uh, anyone got spare bullets?' }],
  headKill: [{ id: 'head-1', text: 'Headshot. Still got it.' }, { id: 'head-2', text: 'Right between the optics.' }],
  upgrade: [{ id: 'upgrade-1', text: 'Upgrades! Santa came early.' }, { id: 'upgrade-2', text: 'More power. I like more power.' }],
  rankS: [{ id: 'rank-s', text: 'Perfect! Somebody frame this!' }],
  rankD: [{ id: 'rank-d', text: 'Uh. Let\'s not tell anyone about that one.' }],
  styleMax: [{ id: 'style-1', text: 'Can\'t touch this!' }],
  teleport: [{ id: 'teleport-1', text: 'Whoa. My stomach\'s still back there.' }],
  swim: [{ id: 'swim-1', text: 'Here goes nothing.' }],
  train: [{ id: 'train-1', text: 'Mind the gap, tin cans!' }],
  map: [{ id: 'map-1', text: 'A map. Now we\'re organized.' }],
  lost: [{ id: 'lost-1', text: 'I\'ve been here before. Haven\'t I?' }],
  slide: [{ id: 'slide-1', text: 'Wheee!' }],
  ladder: [{ id: 'ladder-1', text: 'Cardio. Great.' }],
  idle: [{ id: 'idle-1', text: 'Hello? Robots to kill here.' }, { id: 'idle-2', text: 'I could be on a beach right now.' }],
};
// Réplique de départ propre à un niveau (sinon « start ») ; un niveau peut choisir la sienne avec `startVoice`
const STARTS = { spatioport: 'spaceStart', vaisseau: 'shipStart' };
export const startEvent = def => def?.startVoice ?? STARTS[def?.id] ?? 'start';
// Réplique de fin de niveau selon le rang
export const endEvent = letter => letter === 'S' ? 'rankS' : letter === 'D' ? 'rankD' : 'exit';
// Réplique d'un robot détruit : la plus précise d'abord, puis l'ordinaire (null : aucune)
export function killEvents(type, how = {}, inBarrel = false) {
  if (type?.boss) return [type.final ? 'finalDown' : 'bossDown'];
  if (how.by === 'execution') return [];
  const base = inBarrel ? 'blast' : type?.kind === 'brute' ? 'big' : 'kill';
  return how.by === 'mine' ? ['mineKill', base] : how.head ? ['headKill', base] : [base];
}
// probabilité qu'un événement déclenche une réplique ; « always » : passe même pendant la pause entre répliques ;
// gap : secondes au moins entre deux répliques du même événement (gestes répétés)
const RULES = {
  start: { chance: 1 }, kill: { chance: 0.3 }, big: { chance: 0.9 }, blast: { chance: 0.6 }, secret: { chance: 0.8 },
  weapon: { chance: 1 }, lowHealth: { chance: 1 }, jetpack: { chance: 0.5 }, ambush: { chance: 1 },
  exit: { chance: 1, always: true }, death: { chance: 1, always: true },
  // objets utilisés avec E : la réplique passe toujours ; casse : de temps en temps
  toilet: { chance: 1, always: true }, drink: { chance: 0.7, always: true }, soda: { chance: 0.8, always: true },
  arcade: { chance: 1, always: true }, washer: { chance: 1, always: true }, tv: { chance: 0.8, always: true },
  leaderDown: { chance: 1, always: true }, execution: { chance: 0.7, always: true }, infight: { chance: 0.6 }, arenaClear: { chance: 1, always: true },
  shrinkHit: { chance: 0.6 }, squish: { chance: 1, always: true }, shrunk: { chance: 1, always: true }, freeze: { chance: 0.5 },
  mirror: { chance: 1, always: true }, hydrant: { chance: 1, always: true }, glass: { chance: 0.35 }, lights: { chance: 0.35 },
  // T67
  spaceStart: { chance: 1, always: true }, shipStart: { chance: 1, always: true }, bossStart: { chance: 1, always: true },
  bossSeen: { chance: 1, always: true }, bossDown: { chance: 1, always: true }, finalSeen: { chance: 1, always: true }, finalDown: { chance: 1, always: true },
  minePlaced: { chance: 0.5, gap: 40 }, mineKill: { chance: 0.7, gap: 20 }, grenade: { chance: 0.35, gap: 20 }, detonate: { chance: 0.6, gap: 30 },
  turretOn: { chance: 1, always: true, gap: 60 }, turretHot: { chance: 0.8, gap: 30 }, blackout: { chance: 1, always: true, gap: 120 }, dark: { chance: 0.8, gap: 240 },
  nightvision: { chance: 0.8, gap: 90 }, stim: { chance: 0.9, gap: 20 }, holo: { chance: 1, gap: 20 }, boots: { chance: 1, gap: 300 }, toxic: { chance: 0.8, gap: 45 },
  key: { chance: 0.8 }, locked: { chance: 0.6, gap: 25 }, noAmmo: { chance: 0.8, gap: 25 }, headKill: { chance: 0.35, gap: 20 },
  upgrade: { chance: 1, always: true }, rankS: { chance: 1, always: true }, rankD: { chance: 1, always: true }, styleMax: { chance: 1, always: true, gap: 60 },
  teleport: { chance: 0.7, gap: 60 }, swim: { chance: 0.8, gap: 180 }, train: { chance: 1, gap: 300 }, map: { chance: 1, always: true },
  lost: { chance: 1 }, slide: { chance: 0.2, gap: 60 }, ladder: { chance: 0.4, gap: 120 }, idle: { chance: 1 },
};

export class VoicePicker {
  constructor({ rng = Math.random, cooldown = 6, memory = 6 } = {}) {
    this.rng = rng; this.cooldown = cooldown; this.memory = memory;
    this.last = -Infinity; this.recent = []; this.lastOf = {};
  }
  pick(event, now) {
    const lines = LINES[event], rule = RULES[event];
    if (!lines || !rule) return null;
    if (!rule.always && now - this.last < this.cooldown) return null;
    if (rule.gap && now - (this.lastOf[event] ?? -Infinity) < rule.gap) return null;
    if (this.rng() >= rule.chance) return null;
    const fresh = lines.filter(l => !this.recent.includes(l.id));
    const pool = fresh.length ? fresh : lines;
    const line = pool[Math.floor(this.rng() * pool.length)];
    this.last = this.lastOf[event] = now;
    this.recent = [...this.recent, line.id].slice(-this.memory);
    return line;
  }
}

// T67 : Jack s'impatiente (immobile) ou se croit perdu (il marche sans rien trouver de neuf).
export const NUDGE = { idle: 45, idleAgain: 90, lost: 180, cell: 6 };
export class Nudge {
  constructor() { this.still = 0; this.again = NUDGE.idle; this.wander = 0; this.seen = new Set(); this.x = this.z = this.yaw = null; }
  progress() { this.wander = 0; }                       // robot détruit, objet, clé, secret…
  update(dt, { x, z, yaw = 0, acting = false }) {
    const moved = Math.hypot(x - (this.x ?? x), z - (this.z ?? z)) > 0.001;
    const active = moved || acting || yaw !== (this.yaw ?? yaw);
    this.x = x; this.z = z; this.yaw = yaw;
    const k = Math.floor(x / NUDGE.cell) + ',' + Math.floor(z / NUDGE.cell);
    if (!this.seen.has(k)) { this.seen.add(k); this.wander = 0; }
    if (moved && (this.wander += dt) >= NUDGE.lost) { this.wander = 0; return 'lost'; }
    if (active) { this.still = 0; this.again = NUDGE.idle; return null; }
    if ((this.still += dt) < this.again) return null;
    this.still = 0; this.again = NUDGE.idleAgain; return 'idle';
  }
}
