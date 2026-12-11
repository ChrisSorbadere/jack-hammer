import { cellAt } from './level.js';

// Eau et plongée (T41, lot 12 de docs/IDEES.md). Logique pure (testée).
//   légende : { water: 2.4 } = profondeur d'eau au-dessus du sol de la case (bassin, égout inondé, réservoir).
export const WATER = { air: 15, drown: 6, gravity: 0.12, swim: 3, vertical: 2.6, slow: 0.6 };

// hauteur de la surface de l'eau au point (x, z), ou null
export function waterAt(lvl, x, z) {
  const c = cellAt(lvl, Math.floor(x / lvl.cell), Math.floor(z / lvl.cell));
  return c.water > 0 && !c.solid ? c.floor + c.water : null;
}

// Réserve d'air : se vide sous l'eau, se remplit d'un coup à la surface ; à vide, Jack se noie (dégâts par seconde)
export class Breath {
  constructor() { this.air = WATER.air; }
  update(dt, under) {
    if (!under) { const gasp = this.air < WATER.air * 0.3; this.air = WATER.air; return { damage: 0, gasp }; }
    this.air = Math.max(0, this.air - dt);
    return { damage: this.air === 0 ? WATER.drown * dt : 0, gasp: false };
  }
  get ratio() { return this.air / WATER.air; }
}
