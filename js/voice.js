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
