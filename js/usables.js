// Objets du décor qu'on peut utiliser avec E (à la Duke Nukem) : distributeur de boissons, lavabo, toilettes
// (un peu de santé), écrans qu'on allume… Logique pure.
//   props : [..., { use: { heal, max, say, screen, sound } }] ; sound sans heal : objet qui joue un son (boîte à musique)
const REACH = 2.2, COOLDOWN = 1;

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
  if (u.use.screen) { u.on = !u.on; return { screen: true }; }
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
  return null;
}

function heal(u, stats) {
  if (u.use.max && u.uses >= u.use.max) return { healed: 0, say: u.use.empty ?? 'C\'est vide.' };
  u.uses++;
  const before = stats.health;
  stats.health = Math.min(100, stats.health + u.use.heal);
  return { healed: stats.health - before, say: u.use.say };
}
