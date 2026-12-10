// Objets du décor qu'on peut utiliser avec E (à la Duke Nukem) : distributeur de boissons, lavabo, toilettes
// (un peu de santé), écrans qu'on allume… Logique pure.
//   props : [..., { use: { heal, max, say, screen, sound, voice, fun, hint } }] ; sound sans heal : objet qui joue un son (boîte à musique)
//   Sans opt.use, toilettes, lavabos, distributeurs, bornes d'arcade, écrans… ont un usage par défaut (defaultUse).
const REACH = 2.2, COOLDOWN = 1;

// T32 : usage par défaut selon le modèle (le niveau n'a plus à les décrire un par un ; opt.use du niveau l'emporte).
//   voice : réplique de Jack (voice.js) ; fun : objet pour le plaisir (son, écran qui s'allume) ; hint : petit message
const DEFAULTS = [
  [/toilet\.json$/, { heal: 5, max: 2, sound: 'flush', voice: 'toilet', empty: 'Ça suffit comme ça.' }],
  [/(bathroomSink|kitchenSink)\.json$/, { heal: 5, max: 2, sound: 'water', voice: 'drink', empty: 'Plus d\'eau.' }],
  [/vending-machine\.json$/, { heal: 10, max: 3, sound: 'can', voice: 'soda', empty: 'Plus rien dans la machine.' }],
  [/(arcade-machine|pinball|claw-machine)\.json$/, { fun: 'bleep', screen: true, glow: 0x40a0ff, voice: 'arcade' }],
  [/washer\.json$/, { fun: 'rumble', voice: 'washer' }],
  [/(computerScreen|television[^/]*)\.json$/, { fun: 'switch', screen: true, glow: 0x5080c0, voice: 'tv' }],
  [/bathroomMirror\.json$/, { fun: null, voice: 'mirror' }],
];
export function defaultUse(path = '') {
  for (const [re, use] of DEFAULTS) if (re.test(path)) return { ...use };
  return null;
}

export function findUsable(list, p) {
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
  let best = null, bestD = REACH;
  for (const u of list) {
    const dx = u.x - p.x, dz = u.z - p.z, d = Math.hypot(dx, dz);
    if (d > bestD || d < 1e-6 || (dx * fx + dz * fz) / d < 0.6) continue;
    best = u; bestD = d;
  }
  return best;
}

// Renvoie l'effet ({ healed, say } ou { screen }) ou null si rien ne se passe
export function useProp(u, stats, now) {
  if (now - u.last < COOLDOWN) return null;
  u.last = now;
  if (u.use.hint) return { say: u.use.hint };
  if (u.use.screen) { u.on = !u.on; return clean({ screen: true, fun: u.use.fun, voice: u.on ? u.use.voice : undefined }); }
  if (u.use.doors) {                                   // frigo, placard, meuble télé : portes qui s'ouvrent (T27)
    u.on = !u.on;
    const r = { doors: true, opened: u.on };
    if (u.on && !u.searched) { u.searched = true; r.first = true; }
    if (u.on && u.use.heal) Object.assign(r, heal(u, stats));
    return r;
  }
  if (u.use.stash) {                                   // poubelle, carton, benne : le contenu est tiré par le jeu (loot.js)
    if (u.searched) return { say: 'Déjà fouillé.' };
    u.searched = true;
    return { stash: true };
  }
  if (u.use.sound && !u.use.heal) return { sound: u.use.sound, say: u.use.say };   // objet sonore (boîte à musique…)
  if (u.use.heal) return heal(u, stats);
  if (u.use.voice) return clean({ fun: u.use.fun, voice: u.use.voice });        // objet pour le plaisir : un son, une réplique
  return null;
}

const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null));
function heal(u, stats) {
  if (u.use.max && u.uses >= u.use.max) return { healed: 0, say: u.use.empty ?? 'C\'est vide.' };
  u.uses++;
  const before = stats.health;
  stats.health = Math.min(100, stats.health + u.use.heal);
  return clean({ healed: stats.health - before, say: u.use.say, voice: u.use.voice });
}
