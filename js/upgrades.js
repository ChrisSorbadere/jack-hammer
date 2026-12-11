// T48 — Améliorations d'armes (lot 20 de docs/IDEES-2.md, inspiré de Painkiller et Turbo Overkill). Logique pure (testée).
// Décision de Chris (11/12/2026) : elles se débloquent toutes seules en fin de niveau, selon le rang obtenu
// (S : 3, A : 2, B et C : 1, D : rien), dans un ordre fixe. Elles suivent Jack d'un niveau à l'autre et dans les sauvegardes.
//   - améliorations passives : chargeur (réserve) plus grand, cadence, dégâts ;
//   - tirs secondaires (touche R) : fusil à double canon, rafale perforante, roquette téléguidée.

export const RANK_POINTS = { S: 3, A: 2, B: 1, C: 1, D: 0 };

// mods : valeurs qui remplacent celles de WEAPONS ; alt : tir secondaire débloqué
export const UPGRADES = [
  { id: 'shotgunDouble', weapon: 'shotgun', label: 'Fusil à pompe : double canon (tir secondaire, R)', alt: 'double' },
  { id: 'pistolFast', weapon: 'pistol', label: 'Pistolet : cadence et dégâts en hausse', mods: { cooldown: 0.2, damage: 14 } },
  { id: 'mgPierce', weapon: 'machinegun', label: 'Mitrailleuse : rafale perforante (tir secondaire, R)', alt: 'pierce' },
  { id: 'shotgunMag', weapon: 'shotgun', label: 'Fusil à pompe : réserve de 75 cartouches, pompe plus vive', mods: { maxAmmo: 75, cooldown: 0.75 } },
  { id: 'rocketGuided', weapon: 'rocket', label: 'Lance-roquettes : roquette téléguidée (tir secondaire, R)', alt: 'guided' },
  { id: 'mgDrum', weapon: 'machinegun', label: 'Mitrailleuse : chargeur camembert (350 balles)', mods: { maxAmmo: 350 } },
  { id: 'rocketMag', weapon: 'rocket', label: 'Lance-roquettes : réserve de 30 roquettes', mods: { maxAmmo: 30 } },
  { id: 'cryoRange', weapon: 'cryo', label: 'Canon cryogénique : portée et froid accrus', mods: { range: 16, frost: 0.11 } },
  { id: 'grenadeBelt', weapon: null, label: 'Ceinture de grenades : 2 de plus', grenades: 2 },
];
export const byId = id => UPGRADES.find(u => u.id === id);

// Tirs secondaires : coût en munitions, cadence et réglages
export const ALT = {
  double: { weapon: 'shotgun', ammo: 2, cooldown: 1.35, pellets: 16, spread: 0.1 },
  pierce: { weapon: 'machinegun', ammo: 3, cooldown: 0.55, shots: 3, through: 3, damage: 12 },
  guided: { weapon: 'rocket', ammo: 1, cooldown: 1.2, speed: 15, turn: 3.2 },
};

// Fin de niveau : les améliorations suivantes (dans l'ordre), selon le rang. Renvoie la liste des nouvelles.
export function award(owned, rank) {
  const n = RANK_POINTS[rank] ?? 0, out = [];
  for (const u of UPGRADES) {
    if (out.length >= n) break;
    if (!owned.has(u.id)) { owned.add(u.id); out.push(u); }
  }
  return out;
}

// Réglages d'une arme avec ses améliorations
export function specWith(base, id, owned) {
  let s = base;
  for (const u of UPGRADES) if (u.weapon === id && u.mods && owned.has(u.id)) s = { ...s, ...u.mods };
  return s;
}
// Tir secondaire disponible pour cette arme ?
export function altOf(id, owned) {
  const u = UPGRADES.find(u => u.weapon === id && u.alt && owned.has(u.id));
  return u ? u.alt : null;
}
export const extraGrenades = owned => UPGRADES.reduce((n, u) => n + (u.grenades && owned.has(u.id) ? u.grenades : 0), 0);

// Roquette téléguidée : la vitesse v tourne vers la cible (au plus turn rad/s), norme conservée
export function steer(v, from, to, turn, dt) {
  const sp = Math.hypot(v.x, v.y, v.z) || 1;
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, dl = Math.hypot(dx, dy, dz) || 1;
  const cur = { x: v.x / sp, y: v.y / sp, z: v.z / sp }, want = { x: dx / dl, y: dy / dl, z: dz / dl };
  const dot = Math.max(-1, Math.min(1, cur.x * want.x + cur.y * want.y + cur.z * want.z)), ang = Math.acos(dot);
  const k = ang < 1e-6 ? 1 : Math.min(1, (turn * dt) / ang);
  const nx = cur.x + (want.x - cur.x) * k, ny = cur.y + (want.y - cur.y) * k, nz = cur.z + (want.z - cur.z) * k, nl = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / nl * sp, y: ny / nl * sp, z: nz / nl * sp };
}
