import { sfx, audioContext } from './sfx.js';

// Musique : fichiers MP3 de Chris, assets/music/<nom>.mp3, listés dans assets/music/index.json.
// Écran titre : « title » ; victoire : « victory » ; chaque niveau peut déclarer def.music.
// T59 : lecture Web Audio (boucle sans blanc à la couture) ; si « <nom>_calme » existe, les deux versions tournent
// ensemble, calées, et l'on passe en fondu de la calme (exploration) à la pleine (combat). Sans fichier : silence.
let names = null, current = null, duck = 1, token = 0, combat = false, now = null;
const ready = fetch('assets/music/index.json').then(r => r.ok ? r.json() : []).then(a => { names = new Set(Array.isArray(a) ? a : []); }).catch(() => { names = new Set(); });
const cache = new Map();                 // nom → AudioBuffer (gardé : quelques morceaux de 30 s)

// Couches à jouer pour un morceau (logique pure, testée)
export function layersFor(name, list) {
  if (!name || !list.has(name)) return null;
  const calm = list.has(name + '_calme') ? name + '_calme' : null;
  return { full: name, calm, loop: name !== 'victory' };
}
// Combat en cours : un robot vivant en chasse à moins de `range` m ; on reste « en combat » `hold` s après
export function combatState(enemies, player, prev, dt, { range = 35, hold = 5 } = {}) {
  const hot = enemies.some(e => !e.dead && e.state && e.state !== 'idle' && Math.hypot(e.x - player.x, e.z - player.z) < range);
  const t = hot ? hold : Math.max(0, (prev?.t ?? 0) - dt);
  return { on: t > 0, t };
}

function level() { return sfx.music * duck * 0.6; }
function mix(fade = 1.2) {
  if (!now) return;
  const c = now.ctx, t = c.currentTime;
  now.master.gain.setTargetAtTime(level(), t, 0.15);
  if (now.calmGain) {
    now.fullGain.gain.setTargetAtTime(combat ? 1 : 0, t, fade);
    now.calmGain.gain.setTargetAtTime(combat ? 0 : 1, t, fade);
  }
}
async function buffer(c, name) {
  if (cache.has(name)) return cache.get(name);
  const b = await fetch('assets/music/' + name + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(a => a && c.decodeAudioData(a)).catch(() => null);
  if (b) cache.set(name, b);
  return b;
}
function stop() {
  if (!now) return;
  const n = now; now = null;
  n.master.gain.setTargetAtTime(0, n.ctx.currentTime, 0.25);
  setTimeout(() => { for (const s of n.sources) { try { s.stop(); } catch {} s.disconnect(); } n.master.disconnect(); }, 1200);
}
export async function playMusic(name) {
  await ready;
  if (name === current) { audioContext(); return; }
  current = name;
  const my = ++token;
  stop();
  const L = layersFor(name, names);
  const c = audioContext();
  if (!L || !c) return;
  const [full, calm] = await Promise.all([buffer(c, L.full), L.calm ? buffer(c, L.calm) : null]);
  if (my !== token || !full) return;      // un autre morceau a été demandé entre-temps
  const master = c.createGain(); master.gain.value = 0; master.connect(c.destination);
  const at = c.currentTime + 0.05, sources = [];
  const layer = (buf, g0) => {
    const s = c.createBufferSource(); s.buffer = buf; s.loop = L.loop;
    const g = c.createGain(); g.gain.value = g0;
    s.connect(g).connect(master); s.start(at); sources.push(s);
    return g;
  };
  const fullGain = layer(full, calm ? (combat ? 1 : 0) : 1);
  const calmGain = calm ? layer(calm, combat ? 0 : 1) : null;
  now = { ctx: c, master, fullGain, calmGain, sources };
  mix();
}
// Appelé à chaque image en jeu : bascule exploration / combat
export function musicCombat(on) { if (on === combat) return; combat = on; mix(on ? 0.6 : 2.5); }
// En pause : musique plus douce ; volume réglé dans les options
export function musicDuck(on) { duck = on ? 0.4 : 1; mix(); }
export function musicVolume() { mix(); }
export function musicPlaying() { return current; }
export function musicLayers() { return now ? { calm: !!now.calmGain, combat } : null; }
