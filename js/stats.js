// Santé et armure du joueur. L'armure absorbe une part des dégâts tant qu'il en reste.
export const ARMOR_ABSORB = 0.6;

export function newStats() { return { health: 100, armor: 0, maxHealth: 100 }; }

export function applyDamage(s, damage) {
  if (s.health <= 0) return { dead: true, taken: 0 };
  const toArmor = Math.min(s.armor, Math.round(damage * ARMOR_ABSORB));
  s.armor -= toArmor;
  const taken = damage - toArmor;
  s.health = Math.max(0, s.health - taken);
  return { dead: s.health <= 0, taken, absorbed: toArmor };
}
