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
    case 'robotDeath': tone(t, 0.7, 400, 40, 0.35, 'sawtooth'); noise(t, 0.5, 1200, 0.5); break;
  }
}
