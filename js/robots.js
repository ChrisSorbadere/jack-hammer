// T56 — robots animés de Quaternius (CC0, voir assets/robots/License.txt), prêts pour les niveaux 3 et suivants.
// Dans un niveau : props: [ robot('mechStan', 'garde-1', X(10), X(12), S, { squad: 'a', leader: true }), … ]
//   more : tout ce qui va dans `enemy` (health, type, group, hidden, squad, leader, skill…), plus h (hauteur) et fly (vol) si besoin.
// Mechs (1 à 4 sur la planche de Chris) : soldats lourds qui tirent ; l'un d'eux peut devenir mini-boss (type 'bossMech').
// Cyber (5 à 10) : marcheur au corps à corps, tireur, réparateur volant, drone armé, écraseur, lourd armé.
export const ROBOTS = {
  mechGeorge:  { path: 'assets/robots/mech-george.json',   h: 2.5, type: 'mech',         health: 120 },
  mechLeela:   { path: 'assets/robots/mech-leela.json',    h: 2.1, type: 'mech',         health: 100 },
  mechMike:    { path: 'assets/robots/mech-mike.json',     h: 2.3, type: 'mech',         health: 110 },
  mechStan:    { path: 'assets/robots/mech-stan.json',     h: 2.4, type: 'mech',         health: 110 },
  cyberWalker: { path: 'assets/robots/cyber-walker.json',  h: 1.2, type: 'cyberWalker',  health: 40 },
  cyberGunner: { path: 'assets/robots/cyber-gunner.json',  h: 1.5, type: 'cyberGunner',  health: 60 },
  cyberMedic:  { path: 'assets/robots/cyber-flyer.json',   h: 0.9, type: 'cyberMedic',   health: 35, fly: 1.6 },
  cyberDrone:  { path: 'assets/robots/cyber-drone.json',   h: 1.0, type: 'cyberDrone',   health: 35, fly: 1.7 },
  cyberCrusher:{ path: 'assets/robots/cyber-crusher.json', h: 1.9, type: 'cyberCrusher', health: 160 },
  cyberHeavy:  { path: 'assets/robots/cyber-heavy.json',   h: 2.2, type: 'cyberHeavy',   health: 220 },
};

export function robot(id, name, x, z, rot = 0, more = {}) {
  const r = ROBOTS[id];
  if (!r) throw new Error('robot inconnu : ' + id);
  const { h = r.h, fly = r.fly ?? 0, ...enemy } = more;
  return [name, r.path, h, x, z, rot, 0.7, { anim: 'Idle', flat: true, ...(fly ? { fly } : {}), enemy: { health: r.health, type: r.type, ...enemy } }];
}
