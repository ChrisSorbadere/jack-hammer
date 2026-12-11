// Répliques de Jack (en anglais, sous-titrées). Les fichiers audio, générés par Chris sur ElevenLabs,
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
};
// probabilité qu'un événement déclenche une réplique ; « always » : passe même pendant la pause entre répliques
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
};

export class VoicePicker {
  constructor({ rng = Math.random, cooldown = 6, memory = 6 } = {}) {
    this.rng = rng; this.cooldown = cooldown; this.memory = memory;
    this.last = -Infinity; this.recent = [];
  }
  pick(event, now) {
    const lines = LINES[event], rule = RULES[event];
    if (!lines || !rule) return null;
    if (!rule.always && now - this.last < this.cooldown) return null;
    if (this.rng() >= rule.chance) return null;
    const fresh = lines.filter(l => !this.recent.includes(l.id));
    const pool = fresh.length ? fresh : lines;
    const line = pool[Math.floor(this.rng() * pool.length)];
    this.last = now;
    this.recent = [...this.recent, line.id].slice(-this.memory);
    return line;
  }
}
