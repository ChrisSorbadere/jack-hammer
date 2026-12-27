// Thèmes de zone : brouillard, lumière d'ambiance, son. Les cases déclarent leur zone (légende : zone: 'nom'),
// le niveau décrit ses zones dans def.zones. Transition douce quand le joueur passe d'une zone à l'autre.
//   def.zones.nom = { floorTex, ceilTex, wallTex,              textures par défaut des cases de la zone
//                     fog: [couleur, début, fin], hemi: [ciel, sol, intensité], moon: intensité, ambience: 'out' | 'in' }
import { cellAt } from './level.js';

export const DEFAULT_THEME = { fog: [0x1c2236, 25, 90], hemi: [0x8fa6d8, 0x2a2420, 0.75], moon: 0.6, ambience: null };

export function themeFor(def, name) {
  const z = (name && def?.zones?.[name]) || {};
  return {
    fog: z.fog ?? def?.fog ?? DEFAULT_THEME.fog,
    hemi: z.hemi ?? def?.hemi ?? DEFAULT_THEME.hemi,
    moon: z.moon ?? def?.moon ?? DEFAULT_THEME.moon,
    ambience: z.ambience ?? DEFAULT_THEME.ambience,
  };
}

// T73 : les plafonds ne reçoivent que la couleur « sol » de la lumière d'ambiance ; trop sombre, elle les rend noirs.
// On la rapproche de la couleur « ciel », et on relève les ambiances les plus faibles (dedans seulement ; moitié moins dans les salles inquiétantes, qui restent sombres).
// k : réglage « Luminosité des intérieurs » du joueur (0 : comme avant, 1 : conseillé, 2 : au plus clair).
export const LUMI = { part: 0.5, eerie: 0.6, full: 1.05, up: 0.7, key: 'jh-lumi' };
export function brighten(theme, zone = {}, k = 1) {
  if (!zone || zone.weather || ['out', 'toits'].includes(theme.ambience)) return theme;
  const w = Math.max(0, Math.min(2, k)) * (zone.eerie ? LUMI.eerie : 1), [sky, ground, i] = theme.hemi;
  return { ...theme, hemi: [sky, lerpColor(ground, sky, Math.min(1, LUMI.part * w)), i + Math.max(0, LUMI.full - i) * LUMI.up * w] };
}

export function zoneAt(lvl, x, z) {
  return cellAt(lvl, Math.floor(x / lvl.cell), Math.floor(z / lvl.cell)).zone ?? null;
}

export function lerpColor(a, b, k) {
  let out = 0;
  for (const s of [16, 8, 0]) out |= Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s;
  return out;
}
const lerp = (a, b, k) => a + (b - a) * k;

export function blend(a, b, k) {
  if (k >= 1) return b;
  return {
    fog: [lerpColor(a.fog[0], b.fog[0], k), lerp(a.fog[1], b.fog[1], k), lerp(a.fog[2], b.fog[2], k)],
    hemi: [lerpColor(a.hemi[0], b.hemi[0], k), lerpColor(a.hemi[1], b.hemi[1], k), lerp(a.hemi[2], b.hemi[2], k)],
    moon: lerp(a.moon, b.moon, k),
    ambience: k < 0.5 ? a.ambience : b.ambience,
  };
}
