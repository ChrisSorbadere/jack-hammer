import { cellAt } from './level.js';

// Carte automatique (T39, lot 10 de docs/IDEES.md) : elle se dessine au fil de l'exploration. Logique pure (testée).
//   seen : cases vues (1) ou révélées par le plan du secteur (2) ; les faux murs et passages secrets restent dessinés en murs.
export const MAP = { rays: 96, reach: 18, step: 0.5 };

export class Automap {
  constructor(lvl) { this.lvl = lvl; this.seen = new Uint8Array(lvl.width * lvl.height); this.count = 0; }
  mark(i, j, v = 1) {
    if (i < 0 || j < 0 || i >= this.lvl.width || j >= this.lvl.height) return;
    const k = j * this.lvl.width + i;
    if (this.seen[k] !== 1) { if (!this.seen[k]) this.count++; this.seen[k] = v; }
  }
  has(i, j) { return i >= 0 && j >= 0 && i < this.lvl.width && j < this.lvl.height && this.seen[j * this.lvl.width + i] > 0; }
  // éventail de rayons au ras du sol depuis l'œil ; un mur, un faux mur ou une porte fermée les arrête (et se dessine)
  reveal(eye) {
    const lvl = this.lvl, c = lvl.cell;
    this.mark(Math.floor(eye.x / c), Math.floor(eye.z / c));
    for (let r = 0; r < MAP.rays; r++) {
      const a = r / MAP.rays * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
      for (let t = MAP.step; t <= MAP.reach; t += MAP.step) {
        const i = Math.floor((eye.x + dx * t) / c), j = Math.floor((eye.z + dz * t) / c);
        const cell = cellAt(lvl, i, j);
        this.mark(i, j);
        if (cell.solid || cell.fake || cell.ceil - cell.floor < 0.3) break;
      }
    }
  }
  // plan du secteur : tout le niveau, en plus pâle (ce qu'on n'a pas encore vu soi-même)
  revealAll() { for (let k = 0; k < this.seen.length; k++) if (!this.seen[k]) { this.seen[k] = 2; this.count++; } }
  get ratio() { return this.count / this.seen.length; }
  // sauvegarde : un chiffre par case (0 inconnue, 1 vue, 2 révélée)
  save() { return Array.from(this.seen).join(''); }
  load(s) {
    if (typeof s !== 'string' || s.length !== this.seen.length) return;
    this.count = 0;
    for (let k = 0; k < s.length; k++) { this.seen[k] = +s[k] || 0; if (this.seen[k]) this.count++; }
  }
}

// Ce qu'on dessine pour une case vue : 'wall' (mur, faux mur), 'door' (couleur de clé), 'floor' (avec sa hauteur), ou null
export function mapCell(lvl, map, i, j) {
  if (!map.has(i, j)) return null;
  const cell = cellAt(lvl, i, j);
  if (cell.solid || cell.fake) return { kind: 'wall', dim: map.seen[j * lvl.width + i] === 2 };
  if (cell.door && !cell.door.secret) return { kind: 'door', key: cell.door.key ?? null, dim: map.seen[j * lvl.width + i] === 2 };
  return { kind: 'floor', floor: cell.baseFloor, exit: cell.exit, hazard: cell.hazard, outside: !Number.isFinite(cell.ceil), dim: map.seen[j * lvl.width + i] === 2 };
}
