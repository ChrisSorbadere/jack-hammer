// T42 — Combat qui se nourrit de lui-même (lot 14 de docs/IDEES-2.md, inspiré de Doom Eternal). Logique pure (testée).
//   Robot à 20 % de vie : il chancelle et luit quelques secondes ; un coup de pied ou de crosse l'exécute
//   et la santé jaillit. Tué au marteau-piqueur : des munitions. Gelé puis brisé : des éclats d'armure.
export const STAGGER = { ratio: 0.2, time: 3.5, kinds: ['shooter', 'brute', 'melee'] };
// santé rendue par une exécution, selon le gabarit du robot
export const EXECUTION_HEAL = { melee: 10, shooter: 20, brute: 35 };
// butin garanti selon la façon de tuer (tables au format de loot.js, tirées plusieurs fois)
export const DRILL_LOOT = { chance: 1, table: [['shells', 3], ['bullets', 3], ['rockets', 1], ['grenades', 1], ['shrinkcells', 1], ['cryotank', 1], ['charges', 1], ['mines', 1]] };
export const SHATTER_LOOT = { chance: 1, table: [['shard', 1]] };
export const BONUS_DROPS = { drill: 2, shatter: 3 };

// Le robot peut-il chanceler ? (une seule fois par robot ; jamais les chefs, drones, kamikazes, réparateurs)
export function canStagger(e) {
  return !!e?.type && !e.dead && !e.type.boss && STAGGER.kinds.includes(e.type.kind) && !e.staggerUsed;
}
// Après un coup encaissé (vivant) : passe-t-il sous le seuil ? Si oui, il chancelle. Renvoie vrai au moment où ça commence.
export function checkStagger(e) {
  if (!canStagger(e) || e.health <= 0 || e.health > e.maxHealth * STAGGER.ratio) return false;
  e.stagger = STAGGER.time; e.staggerUsed = true;
  e.charge = null; e.cover = null; e.fuseT = null;
  return true;
}
export const isStaggered = e => !!e && !e.dead && e.stagger > 0;
export const canExecute = (e, how) => isStaggered(e) && (how === 'kick' || how === 'melee');
export const executionHeal = e => EXECUTION_HEAL[e?.type?.kind] ?? 15;

// Butin bonus selon la façon de tuer : liste d'objets à faire jaillir (roll : tirage du type, comme rollLoot)
export function killBonus(how, roll) {
  const spec = how === 'drill' ? DRILL_LOOT : how === 'shatter' ? SHATTER_LOOT : null;
  if (!spec) return [];
  const out = [];
  for (let k = 0; k < BONUS_DROPS[how]; k++) { const t = roll(spec); if (t) out.push(t); }
  return out;
}
