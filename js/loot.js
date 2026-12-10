// Butin : ce que lâchent les robots détruits et ce que cachent poubelles, cartons et bennes. Logique pure.
//   spec = { chance, table: [[type d'objet, poids], …] } ; ctx = { owned: armes possédées, jetpack: possédé ? }
export const ROBOT_LOOT = {
  melee: { chance: 0.3, table: [['health', 2], ['shells', 1]] },                                   // mini-araignée
  shooter: { chance: 0.6, table: [['shells', 3], ['bullets', 3], ['health', 2], ['armor', 1], ['grenades', 1]] },    // soldat
  flyer: { chance: 0.45, table: [['bullets', 2], ['fuel', 2], ['health', 1]] },                     // drone
  kamikaze: { chance: 0.25, table: [['health', 1]] },
  medic: { chance: 0.8, table: [['health', 2], ['medkit', 1], ['fuel', 1]] },                     // réparateur : du matériel de soin
  brute: { chance: 1, table: [['rockets', 2], ['armor', 2], ['medkit', 2], ['grenades', 2], ['charges', 1], ['mines', 1], ['shrinkcells', 1], ['cryotank', 1]] },
};
export const FRIDGE_LOOT = { chance: 0.7, table: [['health', 5], ['medkit', 1]] };                     // frigo : à manger, à boire
export const STASH_LOOT = { chance: 0.55, table: [['health', 4], ['shells', 3], ['bullets', 3], ['armor', 1], ['rockets', 1], ['fuel', 1], ['medkit', 1], ['grenades', 1], ['charges', 1], ['mines', 1], ['stim', 1], ['holo', 1], ['shrinkcells', 1], ['cryotank', 1]] };

const STASH = /trashcan|cardboardBox|dumpster/;
export const isStash = path => STASH.test(path);

// un objet utile : des munitions pour une arme qu'on a, du carburant si on a le jetpack
function useful(type, ctx) {
  if (type === 'bullets') return ctx.owned.has('machinegun');
  if (type === 'rockets') return ctx.owned.has('rocket');
  if (type === 'fuel') return !!ctx.jetpack;
  if (type === 'charges') return ctx.owned.has('charge');        // munitions des armes à idées : seulement une fois l'arme trouvée
  if (type === 'mines') return ctx.owned.has('mine');
  if (type === 'shrinkcells') return ctx.owned.has('shrinker');
  if (type === 'cryotank') return ctx.owned.has('cryo');
  return true;
}

export function rollLoot(spec, ctx, rng = Math.random) {
  if (!spec || rng() >= spec.chance) return null;
  const table = spec.table.filter(([t]) => useful(t, ctx));
  const total = table.reduce((n, [, w]) => n + w, 0);
  let r = rng() * total;
  for (const [t, w] of table) if ((r -= w) < 0) return t;
  return table.at(-1)?.[0] ?? null;
}
