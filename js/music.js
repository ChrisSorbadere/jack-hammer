import { sfx } from './sfx.js';

// Musique : fichiers MP3 fournis par Chris, assets/music/<nom>.mp3, listés dans assets/music/index.json.
// Écran titre : « title » ; chaque niveau peut déclarer def.music. Sans fichier : silence.
let names = null, el = null, current = null, duck = 1;
const ready = fetch('assets/music/index.json').then(r => r.ok ? r.json() : []).then(a => { names = new Set(Array.isArray(a) ? a : []); }).catch(() => { names = new Set(); });

function level() { return sfx.music * duck * 0.6; }
export async function playMusic(name) {
  await ready;
  if (name === current) { if (el?.paused) el.play().catch(() => {}); return; }
  current = name;
  if (el) { el.pause(); el = null; }
  if (!name || !names.has(name)) return;
  el = new Audio('assets/music/' + name + '.mp3');
  el.loop = true;
  el.volume = level();
  el.play().catch(() => {});             // refusé tant que le joueur n'a pas cliqué : on réessaie au prochain appel
}
// En pause : musique plus douce ; volume réglé dans les options
export function musicDuck(on) { duck = on ? 0.4 : 1; if (el) el.volume = level(); }
export function musicVolume() { if (el) el.volume = level(); }
export function musicPlaying() { return current; }
