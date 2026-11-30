// Bruitages synthétisés (Web Audio) : aucun fichier à charger.
let ctx = null, master = null, noiseBuf = null;
export const sfx = { volume: 0.6 };

function ac() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = sfx.volume; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
export function unlockAudio() { ac(); }

function noise(t, dur, freq, gain, type = 'lowpass') {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.5); s.stop(t + dur);
}
function tone(t, dur, f0, f1, gain, type = 'sine') {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur);
}

// Souffle continu du jetpack
let jetSrc = null, jetGain = null;
export function jetLoop(on, level = 1) {
  if (!ac()) return;
  if (!jetSrc) {
    jetSrc = ctx.createBufferSource(); jetSrc.buffer = noiseBuf; jetSrc.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    jetGain = ctx.createGain(); jetGain.gain.value = 0;
    jetSrc.connect(f).connect(jetGain).connect(master); jetSrc.start();
  }
  jetGain.gain.setTargetAtTime(on ? 0.22 * level : 0, ctx.currentTime, 0.08);
}

export function play(name) {
  if (!ac()) return;
  const t = ctx.currentTime;
  master.gain.value = sfx.volume;
  switch (name) {
    case 'shotgun':
      noise(t, 0.45, 2200, 0.9); noise(t, 0.12, 6000, 0.5, 'highpass'); tone(t, 0.25, 110, 40, 0.9);
      // pompe
      noise(t + 0.38, 0.05, 3000, 0.35, 'bandpass'); noise(t + 0.52, 0.06, 2000, 0.4, 'bandpass');
      break;
    case 'empty': noise(t, 0.04, 4000, 0.3, 'bandpass'); break;
    case 'kick': tone(t, 0.16, 140, 45, 0.8); noise(t, 0.08, 900, 0.4); break;
    case 'kickHit': tone(t, 0.12, 260, 70, 0.6, 'square'); noise(t, 0.1, 2500, 0.5, 'bandpass'); break;
    case 'wall': noise(t, 0.05, 3500, 0.12, 'bandpass'); break;
    case 'robotHit': tone(t, 0.08, 900, 500, 0.18, 'square'); break;
    case 'enemyShot': tone(t, 0.22, 1400, 180, 0.22, 'sawtooth'); noise(t, 0.1, 5000, 0.15, 'highpass'); break;
    case 'alert': tone(t, 0.08, 600, 900, 0.18, 'square'); tone(t + 0.1, 0.1, 900, 1300, 0.18, 'square'); break;
    case 'hurt': tone(t, 0.25, 220, 90, 0.5, 'triangle'); noise(t, 0.12, 800, 0.4); break;
    case 'plasmaHit': noise(t, 0.15, 1800, 0.25, 'bandpass'); break;
    case 'death': tone(t, 1.2, 300, 50, 0.5, 'sawtooth'); tone(t, 1.0, 180, 30, 0.4, 'triangle'); noise(t, 0.6, 600, 0.3); break;
    case 'mg': noise(t, 0.09, 3000, 0.45); tone(t, 0.06, 160, 60, 0.4); break;
    case 'rocket': noise(t, 0.6, 900, 0.5); tone(t, 0.5, 90, 200, 0.25, 'sawtooth'); break;
    case 'explosion': noise(t, 1.1, 500, 1.0); noise(t, 0.3, 3000, 0.5); tone(t, 0.8, 90, 25, 0.9); break;
    case 'pickup': tone(t, 0.07, 700, 900, 0.25, 'square'); tone(t + 0.07, 0.1, 1100, 1400, 0.25, 'square'); break;
    case 'weapon': noise(t, 0.05, 2500, 0.3, 'bandpass'); noise(t + 0.12, 0.06, 1800, 0.35, 'bandpass'); tone(t + 0.12, 0.08, 300, 200, 0.2, 'square'); break;
    case 'switch': noise(t, 0.05, 2200, 0.25, 'bandpass'); break;
    case 'bite': tone(t, 0.06, 1800, 900, 0.2, 'square'); noise(t, 0.05, 4000, 0.2, 'highpass'); break;
    case 'roar': tone(t, 0.6, 70, 140, 0.5, 'sawtooth'); noise(t, 0.6, 400, 0.4); break;
    case 'crash': noise(t, 0.4, 700, 0.8); tone(t, 0.3, 120, 40, 0.7); break;
    case 'jetOn': noise(t, 0.3, 1500, 0.4); tone(t, 0.25, 200, 500, 0.15, 'sawtooth'); break;
    case 'jetOff': tone(t, 0.25, 500, 150, 0.15, 'sawtooth'); break;
    case 'robotDeath': tone(t, 0.7, 400, 40, 0.35, 'sawtooth'); noise(t, 0.5, 1200, 0.5); break;
  }
}
