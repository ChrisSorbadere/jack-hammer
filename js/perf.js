// Résolution adaptative : baisse vite si les images/s chutent, remonte prudemment.
export class ResolutionScaler {
  constructor({ min = 0.5, max = 1, low = 50, high = 57 } = {}) {
    this.min = min; this.max = max; this.low = low; this.high = high;
    this.ratio = max; this.good = 0;
  }
  setRange(min, max) { this.min = min; this.max = max; this.ratio = Math.min(max, Math.max(min, this.ratio)); this.good = 0; }
  update(fps) {
    if (fps < this.low) {
      this.ratio = Math.max(this.min, this.ratio * (fps < 35 ? 0.8 : 0.9));
      this.good = 0;
    } else if (fps >= this.high) {
      if (++this.good >= 3) { this.ratio = Math.min(this.max, this.ratio * 1.08); this.good = 0; }
    } else this.good = 0;
    return this.ratio;
  }
}

// Plage de résolution (rapport de pixels) : automatique selon la qualité, ou fixée (fraction de la définition de l'écran)
export function resolutionRange(q, fixed, dpr) {
  if (fixed > 0) { const r = fixed * dpr; return [r, r]; }
  return [Math.min(q.min, dpr), Math.min(dpr, q.max)];
}

// Lissage des contours (MSAA) : très coûteux sur les puces Intel anciennes ; par défaut seulement en qualité Haute (indice 2)
export function wantAntialias(setting, quality) {
  if (setting === 'on') return true;
  if (setting === 'off') return false;
  return quality >= 2;
}
