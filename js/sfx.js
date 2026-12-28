// Sons du jeu : enregistrements libres de droits (assets/sfx, voir LICENCES.txt),
// avec repli sur des sons synthétisés tant qu'un fichier n'est pas chargé.
import { REVERBS } from './mood.js';
let ctx = null, master = null, noiseBuf = null;
let bus = null;                 // T49 : bruitages (avec écho possible) ; voix, ambiances et jetpack vont directement à master
const verbs = {};               // T49 : réverbérations créées à la demande (type → gain d'écho)
// Volumes (0-1) : effets, musique, répliques ; mémorisés
export const sfx = { volume: 0.7, music: 0.6, voice: 0.9 };
try { const v = JSON.parse(localStorage.getItem('jh-volume') || '{}'); for (const k of ['volume', 'music', 'voice']) if (v[k] >= 0 && v[k] <= 1) sfx[k] = v[k]; } catch {}
export function setVolume(kind, value) {
  sfx[kind === 'sfx' ? 'volume' : kind] = Math.min(1, Math.max(0, +value));
  if (master) master.gain.value = sfx.volume;
  try { localStorage.setItem('jh-volume', JSON.stringify(sfx)); } catch {}
}

// nom → fichiers (une variante est tirée au hasard), volume, variation de hauteur
const BANK = {
  shotgun: { files: ['shotgun', 'shotgun2'], gain: 0.9, pitch: 0.04 },
  mg: { files: ['rifle', 'rifle2'], gain: 0.55, pitch: 0.06 },
  rocket: { files: ['rocket'], gain: 0.8 },
  pistol: { files: ['rifle', 'rifle2'], gain: 0.5, rate: 1.18, pitch: 0.05 },
  swing: { files: ['kick'], gain: 0.4, rate: 1.25, pitch: 0.1 },                 // coup de crosse, lancer de grenade
  bounce: { files: ['wall', 'wall2', 'wall3'], gain: 0.45, rate: 0.62, pitch: 0.12 },   // grenade qui rebondit
  headshot: { files: ['kickhit'], gain: 0.7, rate: 1.5, pitch: 0.05 },
  explosion: { files: ['explosion', 'explosion2'], gain: 1.0, pitch: 0.08 },
  robotDeath: { files: ['robotdeath', 'robotdeath2'], gain: 0.8, pitch: 0.1 },
  enemyShot: { files: ['plasma', 'plasma2', 'plasma3'], gain: 0.45, pitch: 0.08 },
  droneShot: { files: ['droneshot', 'droneshot2'], gain: 0.35, pitch: 0.1 },
  bruteShot: { files: ['bruteshot', 'bruteshot2'], gain: 0.6, pitch: 0.05 },
  plasmaHit: { files: ['plasmahit', 'plasmahit2'], gain: 0.35, pitch: 0.1 },
  alert: { files: ['alert'], gain: 0.4, pitch: 0.1 },
  door: { files: ['door'], gain: 0.55 },
  doorClose: { files: ['doorclose'], gain: 0.5 },
  jetOn: { files: ['jeton'], gain: 0.45 },
  jetOff: { files: ['jeton'], gain: 0.3, rate: 0.7 },
  roar: { files: ['roar'], gain: 0.7 },
  bite: { files: ['bite'], gain: 0.5, pitch: 0.15 },
  robotHit: { files: ['robothit', 'robothit2', 'robothit3'], gain: 0.5, pitch: 0.1 },
  kickHit: { files: ['kickhit'], gain: 0.8, pitch: 0.06 },
  hurt: { files: ['hurt'], gain: 0.7, pitch: 0.08 },
  kick: { files: ['kick'], gain: 0.5, pitch: 0.1 },
  wall: { files: ['wall', 'wall2', 'wall3'], gain: 0.25, pitch: 0.15 },
  crash: { files: ['crash'], gain: 0.9 },
  weapon: { files: ['weapon'], gain: 0.6 },
  pump: { files: ['pump'], gain: 0.35, rate: 1.3 },
  step: { files: ['step', 'step2', 'step3', 'step4'], gain: 0.22, pitch: 0.08 },
  pickup: { files: ['pickup'], gain: 0.5 },
  key: { files: ['key'], gain: 0.6 },
  switch: { files: ['switch'], gain: 0.5 },
  empty: { files: ['empty'], gain: 0.5 },
  use: { files: ['use'], gain: 0.5 },
  secret: { files: ['secret'], gain: 0.6 },
  teleport: { files: ['jeton'], gain: 0.6, rate: 1.9 },
  slide: { files: ['slide'], gain: 0.5, rate: 0.8 },
  flyby: { files: ['flyby0', 'flyby2', 'flyby4'], gain: 0.4, pitch: 0.1 },
  musicbox: { files: ['musicbox_windup'], gain: 0.5, then: 'melody', after: 1.5 },     // boîte à musique : on la remonte, puis un air
  melody: { files: ['musicbox_a', 'musicbox_b', 'musicbox_c'], gain: 0.6 },
  fireworks: { files: ['fireworks'], gain: 0.7 },
  // T59 : vrais sons du lot de Chris (18/12) à la place des sons synthétisés (volume égalisé à −16 LUFS, mono)
  flush: { files: ['flush'], gain: 0.6 },
  water: { files: ['water'], gain: 0.5, pitch: 0.05 },
  glass: { files: ['glass'], gain: 0.7, pitch: 0.08 },
  can: { files: ['can'], gain: 0.5 },
  bleep: { files: ['bleep'], gain: 0.35 },
  buzz: { files: ['buzz'], gain: 0.22, pitch: 0.1 },
  powerdown: { files: ['powerdown'], gain: 0.6 },
  powerup: { files: ['powerup'], gain: 0.55 },
  torch: { files: ['torch'], gain: 0.45 },
  heal: { files: ['heal'], gain: 0.5 },
  creak: { files: ['creak'], gain: 0.4, pitch: 0.12 },
  clank: { files: ['clank'], gain: 0.4, pitch: 0.12 },
  groan: { files: ['groan'], gain: 0.45, pitch: 0.08 },
  drip: { files: ['drip'], gain: 0.4, pitch: 0.15 },
  steps: { files: ['steps'], gain: 0.4, pitch: 0.08 },
  windup: { files: ['windup'], gain: 0.5, pitch: 0.05 },
  beep: { files: ['beep'], gain: 0.5 },
  shrink: { files: ['shrink'], gain: 0.6 },
  freeze: { files: ['freeze'], gain: 0.6, pitch: 0.06 },
  drill: { files: ['drill'], gain: 0.55, pitch: 0.06 },
  zap: { files: ['zap'], gain: 0.5, pitch: 0.1 },
  death: { files: ['death'], gain: 0.8 },
};
const buffers = new Map();     // fichier → AudioBuffer

function ac() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = sfx.volume; master.connect(ctx.destination);
    bus = ctx.createGain(); bus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    loadAll();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
export function unlockAudio() { ac(); }
// T83 : appli passée à l'arrière-plan sur téléphone → plus un son (reprend au retour)
export function silence(on) { if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {}); }
export function audioContext() { return ac(); }   // T59 : partagé avec la musique

// T49 : écho (tunnels, parking, grands halls) — réponse impulsionnelle calculée (bruit qui décroît), fondu entre les lieux
function impulse(time) {
  const n = Math.floor(ctx.sampleRate * time), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) { const k = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 2.6) * (i < 40 ? i / 40 : 1); }
  }
  return b;
}
let verbNow = null;
export function reverb(kind) {
  if (!ctx || kind === verbNow) return;
  verbNow = kind;
  if (kind && REVERBS[kind] && !verbs[kind]) {
    const cv = ctx.createConvolver(); cv.buffer = impulse(REVERBS[kind].time);
    const g = ctx.createGain(); g.gain.value = 0;
    bus.connect(cv).connect(g).connect(master);
    verbs[kind] = g;
  }
  for (const [k, g] of Object.entries(verbs)) g.gain.setTargetAtTime(k === kind ? REVERBS[k].wet : 0, ctx.currentTime, 0.35);
}
export const reverbNow = () => verbNow;

async function loadAll() {
  const files = new Set([...Object.values(BANK).flatMap(b => b.files), 'jetloop']);   // T59 : ambiances chargées à la demande (mémoire)
  await Promise.all([...files].map(async f => {
    try {
      const r = await fetch('assets/sfx/' + f + '.mp3');
      if (!r.ok) return;
      buffers.set(f, await ctx.decodeAudioData(await r.arrayBuffer()));
    } catch { /* on garde le son synthétisé */ }
  }));
}

function noise(t, dur, freq, gain, type = 'lowpass') {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(bus);
  s.start(t, Math.random() * 0.5); s.stop(t + dur);
}
function tone(t, dur, f0, f1, gain, type = 'sine') {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur);
}

// Joue un son ; volume (0-1) et délai facultatifs
export function play(name, { volume = 1, delay = 0 } = {}) {
  if (!ac()) return;
  master.gain.value = sfx.volume;
  const b = BANK[name];
  const file = b && b.files[Math.floor(Math.random() * b.files.length)];
  const buf = file && buffers.get(file);
  if (buf) {
    const s = ctx.createBufferSource(); s.buffer = buf;
    s.playbackRate.value = (b.rate || 1) * (1 + (Math.random() - 0.5) * 2 * (b.pitch || 0));
    const g = ctx.createGain(); g.gain.value = (b.gain ?? 1) * volume;
    s.connect(g).connect(bus);
    s.start(ctx.currentTime + delay);
    if (name === 'shotgun') play('pump', { delay: 0.42 });
    if (b.then) play(b.then, { volume, delay: delay + b.after });
    return;
  }
  synth(name, ctx.currentTime + delay);
}

function synth(name, t) {
  switch (name) {
    case 'shotgun': noise(t, 0.45, 2200, 0.9); tone(t, 0.25, 110, 40, 0.9); break;
    case 'mg': noise(t, 0.09, 3000, 0.45); tone(t, 0.06, 160, 60, 0.4); break;
    case 'pistol': noise(t, 0.08, 3600, 0.4); tone(t, 0.05, 200, 80, 0.35); break;
    case 'headshot': tone(t, 0.1, 520, 140, 0.5, 'square'); break;
    // T32 : décor vivant (sons synthétisés en attendant de vrais enregistrements)
    case 'flush': noise(t, 1.4, 700, 0.45); noise(t + 0.2, 1.0, 1800, 0.2, 'bandpass'); break;
    case 'water': noise(t, 0.7, 1500, 0.35, 'bandpass'); noise(t, 0.5, 600, 0.2); break;
    case 'can': tone(t, 0.08, 900, 700, 0.3, 'triangle'); noise(t + 0.1, 0.35, 5000, 0.25, 'bandpass'); break;
    case 'bleep': for (let k = 0; k < 4; k++) tone(t + k * 0.09, 0.08, [660, 880, 990, 1320][k], [660, 880, 990, 1320][k], 0.18, 'square'); break;
    case 'rumble': tone(t, 1.0, 55, 50, 0.4, 'sawtooth'); break;
    case 'glass': noise(t, 0.35, 6500, 0.55, 'highpass'); for (let k = 0; k < 5; k++) tone(t + 0.04 + k * 0.05, 0.12, 2500 + k * 700, 1800 + k * 500, 0.12, 'triangle'); break;
    case 'shrink': tone(t, 0.35, 300, 2400, 0.25, 'sawtooth'); tone(t + 0.05, 0.3, 600, 3200, 0.12, 'square'); break;   // T38
    case 'freeze': noise(t, 0.25, 7000, 0.3, 'highpass'); tone(t, 0.2, 2600, 1800, 0.08, 'triangle'); break;
    case 'drill': for (let k = 0; k < 4; k++) { tone(t + k * 0.04, 0.035, 90, 70, 0.5, 'square'); noise(t + k * 0.04, 0.03, 1800, 0.35); } break;
    case 'beep': for (let k = 0; k < 5; k++) tone(t + k * 0.13, 0.06, 1800, 1800, 0.25, 'square'); break;   // mèche du kamikaze
    case 'windup': tone(t, 0.32, 420, 1500, 0.13, 'sine'); tone(t, 0.32, 425, 1510, 0.06, 'square'); break;   // T45 : un robot va tirer
    // T46 : voix des robots — déclic radio, puis babil électronique (si pas de synthèse vocale)
    case 'chirp': noise(t, 0.05, 2500, 0.25, 'bandpass'); tone(t + 0.02, 0.05, 1900, 1400, 0.1, 'square'); break;
    case 'babble': { let u = t + 0.06; for (let k = 0; k < 9; k++) { const f = 260 + Math.random() * 520, d = 0.05 + Math.random() * 0.07; tone(u, d, f, f * (0.75 + Math.random() * 0.6), 0.14, k % 2 ? 'square' : 'sawtooth'); u += d + 0.015; } break; }
    // T49 : sons inquiétants (salles calmes, pannes) et néon qui grésille
    case 'creak': tone(t, 1.3, 95, 70, 0.07, 'sawtooth'); tone(t + 0.15, 1.0, 190, 150, 0.03, 'sawtooth'); noise(t, 1.2, 400, 0.03, 'bandpass'); break;
    case 'drip': tone(t, 0.09, 1800, 700, 0.12, 'sine'); tone(t + 0.6 + Math.random() * 0.5, 0.08, 1700, 650, 0.07, 'sine'); break;
    case 'clank': noise(t, 0.5, 600, 0.22); tone(t, 0.7, 140, 90, 0.08, 'triangle'); noise(t + 0.25, 0.4, 500, 0.1); break;
    case 'groan': tone(t, 2.2, 55, 42, 0.12, 'sawtooth'); tone(t + 0.3, 1.8, 82, 60, 0.05, 'square'); break;
    case 'steps': for (let k = 0; k < 4; k++) noise(t + k * 0.42, 0.12, 260, 0.12); break;
    case 'buzz': tone(t, 0.18, 120, 118, 0.05, 'sawtooth'); noise(t, 0.12, 3200, 0.04, 'highpass'); break;
    case 'powerdown': tone(t, 1.6, 220, 30, 0.2, 'sawtooth'); noise(t, 0.4, 900, 0.25); break;
    case 'powerup': tone(t, 1.2, 40, 240, 0.14, 'sawtooth'); tone(t + 0.9, 0.2, 900, 900, 0.06, 'square'); break;
    case 'torch': noise(t, 0.04, 3000, 0.25, 'highpass'); tone(t, 0.04, 2400, 1800, 0.08, 'square'); break;
    case 'heal': tone(t, 0.5, 500, 900, 0.12, 'sine'); tone(t + 0.1, 0.4, 750, 1200, 0.08, 'triangle'); break;
    case 'thunder': noise(t, 0.3, 1400, 0.5); for (let k = 0; k < 5; k++) noise(t + 0.05 + k * 0.42, 0.85, 260 - k * 30, 1.0 - k * 0.17); break;   // T63 : tonnerre (grondement en vagues)
    case 'zap': tone(t, 0.25, 1800, 120, 0.25, 'sawtooth'); noise(t, 0.2, 4000, 0.2, 'bandpass'); break;
    case 'rocket': noise(t, 0.6, 900, 0.5); break;
    case 'explosion': noise(t, 1.1, 500, 1.0); tone(t, 0.8, 90, 25, 0.9); break;
    case 'empty': noise(t, 0.04, 4000, 0.3, 'bandpass'); break;
    case 'kick': tone(t, 0.16, 140, 45, 0.8); break;
    case 'kickHit': tone(t, 0.12, 260, 70, 0.6, 'square'); break;
    case 'enemyShot': case 'droneShot': case 'bruteShot': tone(t, 0.22, 1400, 180, 0.22, 'sawtooth'); break;
    case 'hurt': tone(t, 0.25, 220, 90, 0.5, 'triangle'); break;
    case 'robotDeath': tone(t, 0.7, 400, 40, 0.35, 'sawtooth'); noise(t, 0.5, 1200, 0.5); break;
    case 'death': tone(t, 1.2, 300, 50, 0.5, 'sawtooth'); tone(t, 1.0, 180, 30, 0.4, 'triangle'); noise(t, 0.6, 600, 0.3); break;
    case 'pickup': case 'key': tone(t, 0.07, 700, 900, 0.25, 'square'); tone(t + 0.07, 0.1, 1100, 1400, 0.25, 'square'); break;
    case 'step': break;
    default: noise(t, 0.08, 2000, 0.2, 'bandpass');
  }
}

// Ambiances en boucle (assets/sfx/amb_<nom>.mp3, fabriquées avec tools/make-loop.py) et leur volume.
// Une zone de niveau choisit la sienne (zones.<zone>.ambience) ; sinon « out » dehors, « in » dedans.
// Fondu de l'une à l'autre ; dehors, de temps en temps, un vaisseau passe au-dessus de la ville.
export const AMBIENCES = { out: 0.26, in: 0.18, chantier: 0.22, metro: 0.24, toits: 0.24,
  bureaux: 0.22, parking: 0.24, hangar: 0.24, controle: 0.2, vaisseau: 0.24, arene: 0.26, tunnel: 0.24, egouts: 0.24, centrale: 0.24,   // 12/12 : générées par Chris (Muse)
  rue_combat: 0.26, ruelle: 0.22, place: 0.24, commerce: 0.18, bar: 0.18, nuit: 0.24 };   // 18/12 : lot de Chris (out, in, chantier, toits refaites)
// T59 : une ambiance n'est téléchargée et décodée qu'à sa première utilisation (90 s en stéréo ≈ 35 Mo décodés chacune),
// et sa boucle s'arrête quand elle est restée muette un moment.
const amb = {};
const ambLoading = new Set();
let flybyT = 20;
function loadAmbience(k) {
  if (ambLoading.has(k) || buffers.has('amb_' + k)) return;
  ambLoading.add(k);
  fetch('assets/sfx/amb_' + k + '.mp3').then(r => r.ok ? r.arrayBuffer() : null)
    .then(b => b && ctx.decodeAudioData(b)).then(buf => { if (buf) buffers.set('amb_' + k, buf); })
    .catch(() => {}).finally(() => ambLoading.delete(k));
}
export function ambience(where, dt) {   // where : un nom d'AMBIENCES, ou null (silence)
  if (!ctx) return;
  if (where && AMBIENCES[where] != null) loadAmbience(where);
  for (const k of Object.keys(amb).concat(where && !amb[where] ? [where] : [])) {
    if (!amb[k]) {
      const buf = buffers.get('amb_' + k);
      if (!buf) continue;
      const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
      const g = ctx.createGain(); g.gain.value = 0;
      s.connect(g).connect(master); s.start();
      amb[k] = { g, s, quiet: 0 };
    }
    const a = amb[k];
    a.g.gain.setTargetAtTime(where === k ? AMBIENCES[k] : 0, ctx.currentTime, 0.6);
    a.quiet = where === k ? 0 : a.quiet + (dt || 0);
    if (a.quiet > 8) { try { a.s.stop(); } catch {} a.s.disconnect(); delete amb[k]; }   // muette depuis 8 s : on libère la boucle
  }
  if ((where === 'out' || where === 'nuit' || where === 'place') && (flybyT -= dt) <= 0) { flybyT = 25 + Math.random() * 30; play('flyby'); }
}
export const ambiencesLoaded = () => Object.keys(amb);

// Souffle continu du jetpack (boucle enregistrée, sinon bruit filtré)
let jetSrc = null, jetGain = null;
export function jetLoop(on, level = 1) {
  if (!ac()) return;
  if (!jetSrc) {
    const buf = buffers.get('jetloop');
    if (!buf && !on) return;
    jetSrc = ctx.createBufferSource(); jetSrc.buffer = buf || noiseBuf; jetSrc.loop = true;
    jetGain = ctx.createGain(); jetGain.gain.value = 0;
    if (buf) jetSrc.connect(jetGain);
    else { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; jetSrc.connect(f).connect(jetGain); }
    jetGain.connect(master); jetSrc.start();
  }
  jetGain.gain.setTargetAtTime(on ? 0.35 * level : 0, ctx.currentTime, 0.08);
  jetSrc.playbackRate.value = level > 1 ? 1.15 : 1;
}

// T63 : bruit de pluie (souffle filtré, sans fichier) ; level 0..1
let rainSrc = null, rainGain = null;
export function rainLoop(level) {
  if (!ctx || (!rainSrc && level <= 0.01)) return;
  if (!rainSrc) {
    rainSrc = ctx.createBufferSource(); rainSrc.buffer = noiseBuf; rainSrc.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
    rainGain = ctx.createGain(); rainGain.gain.value = 0;
    rainSrc.connect(hp).connect(lp).connect(rainGain).connect(master); rainSrc.start();
  }
  rainGain.gain.setTargetAtTime(0.16 * level, ctx.currentTime, 0.4);
}

// --- Répliques (voir voice.js) : fichiers listés dans assets/voice/index.json ---
let voiceIds = null, voiceGain = null, voiceSrc = null;
const voiceBufs = new Map();
fetch('assets/voice/index.json').then(r => r.ok ? r.json() : []).then(a => { voiceIds = new Set(Array.isArray(a) ? a : []); }).catch(() => { voiceIds = new Set(); });
export function hasVoice(id) { return !!voiceIds?.has(id); }
// Joue la réplique si son fichier existe ; renvoie une promesse de sa durée (s), ou null
export async function playVoice(id) {
  if (!hasVoice(id) || !ac()) return null;
  try {
    if (!voiceBufs.has(id)) {
      const r = await fetch('assets/voice/' + id + '.mp3');
      if (!r.ok) return null;
      voiceBufs.set(id, await ctx.decodeAudioData(await r.arrayBuffer()));
    }
    if (!voiceGain) { voiceGain = ctx.createGain(); voiceGain.connect(ctx.destination); }
    voiceGain.gain.value = sfx.voice;
    try { voiceSrc?.stop(); } catch {}
    voiceSrc = ctx.createBufferSource(); voiceSrc.buffer = voiceBufs.get(id);
    voiceSrc.connect(voiceGain); voiceSrc.start();
    return voiceSrc.buffer.duration;
  } catch { return null; }
}
