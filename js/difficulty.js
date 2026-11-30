// Difficulté : dégâts subis par le joueur, résistance et réflexes des robots, robots présents.
// Dans un niveau, un robot peut n'apparaître qu'à partir d'une difficulté : enemy: { skill: 'normal' | 'brutal' }.
export const DIFFICULTIES = {
  easy: { id: 'easy', label: 'Facile', rank: 0, damage: 0.5, health: 0.75, reaction: 1.4, fire: 1.3 },
  normal: { id: 'normal', label: 'Normal', rank: 1, damage: 1, health: 1, reaction: 1, fire: 1 },
  brutal: { id: 'brutal', label: 'Brutal', rank: 2, damage: 1.6, health: 1.3, reaction: 0.65, fire: 0.75 },
};
export const difficulty = id => DIFFICULTIES[id] ?? DIFFICULTIES.normal;
export const keepEnemy = (enemy, id) => difficulty(enemy.skill ?? 'easy').rank <= difficulty(id).rank;
export const enemyHealth = (h, id) => Math.round(h * difficulty(id).health);
