// T78 — À chaque lieu son habillage (décision de Chris du 27/12, après l'audit) : forme des lampes, portes, murs, sols, plafonds et
// images propres à un niveau. Appliqué APRÈS enrich() : la disposition, les meubles et leurs rangs (sauvegardes) ne bougent pas.
import { cellAt } from './level.js';

// largeur / hauteur des images de remplacement
const RATIO = { int_hublot: 1, int_ecran: 1.523, int_aeration: 1.004, bu_tableauelec: 0.947, bu_cables: 3.057, us_rouille: 0.979, bu_ecran: 1.506, eq_interphone: 0.564, eq_alarme: 1, int_armoire: 0.609 };
const LUIT = new Set(['int_ecran', 'int_hublot', 'bu_ecran']);

export const HABILLAGES = {
  vaisseau: {
    // textures coque_* : dessinées par tools/make-coque.py (panneaux clairs : la lumière porte, contrairement aux tôles sombres)
    innerWall: { grey_plaster: 'coque_mur', painted_plaster_wall: 'coque_mur', plastered_wall_02: 'coque_mur', marble_tiles: 'coque_mur', wooden_panels: 'coque_mur_bleu', painted_brick: 'coque_mur' },
    floorTex: { checkered_pavement_tiles: 'coque_sol', worn_tile_floor: 'coque_sol', large_floor_tiles_02: 'coque_sol', dirty_carpet: 'coque_sol', laminate_floor_02: 'coque_sol', herringbone_parquet: 'coque_sol', terrazzo_tiles: 'coque_sol', rubber_tiles: 'coque_sol' },
    wallTex: { metal_plate_02: 'coque_mur' },
    ceil: { soute: 'coque_plafond.jpg', couloirs: 'coque_plafond.jpg', machines: 'coque_plafond.jpg', pont: 'coque_plafond.jpg',
      arrivee: 'coque_plafond.jpg', labos: 'coque_plafond.jpg', quartiers: 'coque_plafond.jpg', noyau: 'coque_plafond_noir.jpg' },   // T20 : zones du boss
    // images de la Terre : remplacées partout, sauf dans la soute où les robots entassent leur butin (les affiches de la ville, elles, partent aussi)
    terre: /^(aff_|pos_(voyage|film|concert|groupe|arcade|success|calendrier|menu|anatomie|evacuation|carte)|tab_|tap_|horloge|barometre|diplome|graf_|mag_|us_papierpeint|us_humidite|et_livres|bu_(organigramme|graphique|reunion)|int_cloison)/,
    butin: 'soute', toujours: /^(aff_|graf_)/,
    grandes: ['int_hublot', 'bu_ecran', 'us_rouille', 'int_ecran'], petites: ['bu_tableauelec', 'int_ecran', 'int_aeration', 'bu_cables', 'eq_interphone', 'int_hublot'],
    flats: { 'pl_neon.webp': 'pl_grille.webp', 'pl_dalle.webp': 'pl_grille.webp' },
    props: { ceilingFan: 'lampSquareCeiling' },
  },
};
const base = t => t.replace(/\.(webp|jpg|png)$/, '');

export function habiller(def, lvl) {
  const S = HABILLAGES[def.habillage];
  if (!S || def.habille) return def;
  for (const s of Object.values(def.legend)) for (const k of ['innerWall', 'floorTex', 'wallTex']) {
    const to = s[k] && S[k][base(s[k])];
    if (to) s[k] = to + '.jpg';
  }
  for (const [z, t] of Object.entries(S.ceil)) if (def.zones[z]) { def.zones[z].ceilTex ??= t; const w = S.wallTex[base(def.zones[z].wallTex ?? '')]; if (w) def.zones[z].wallTex = w + '.jpg'; }
  let n = 0;
  const butin = [].concat(def.butin ?? S.butin);          // T20 : un niveau peut garder les images de la Terre ailleurs (le butin du commandant)
  def.decals = def.decals.map(d => {
    const nom = base(d.tex), zone = cellAt(lvl, Math.floor((d.x + Math.sin(d.rot) * 0.5) / lvl.cell), Math.floor((d.z + Math.cos(d.rot) * 0.5) / lvl.cell)).zone;
    if (!S.terre.test(nom) || (butin.includes(zone) && !S.toujours.test(nom))) return d;
    const liste = d.h >= 1.2 ? S.grandes : S.petites, tex = liste[n++ % liste.length], r = RATIO[tex];
    const h = +Math.min(d.h, d.w / r, 1.3).toFixed(3);       // jamais plus grande que celle qu'elle remplace
    return { ...d, tex: tex + '.webp', h, w: +(h * r).toFixed(3), lit: LUIT.has(tex) };
  });
  def.flats = (def.flats ?? []).map(f => S.flats[f.tex] ? { ...f, tex: S.flats[f.tex], w: 0.6, h: 0.6 } : f);
  def.props = def.props.map(p => { const m = p[1].split('/').pop().replace('.json', ''), to = !p[7]?.enemy && S.props[m]; return to ? [p[0], p[1].replace(m, to), ...p.slice(2)] : p; });
  def.habille = true;
  return def;
}

// Plafonniers : une forme par niveau (`lamp` dans le niveau ; « dalle » par défaut). [longueur, largeur] en mètres ; rond : diamètre
export const LAMPES = { dalle: { l: 0.8, w: 0.8 }, tube: { l: 1.7, w: 0.2 }, disque: { d: 0.95 }, bande: { l: 1.8, w: 0.34, double: true }, hexa: { d: 1.0, seg: 6 } };   // hexa : T20
// une lampe longue se met dans le sens où elle a de la place : vrai = le long de X
export function lampAlongX(lvl, x, z, long) {
  const c = lvl.cell, libre = (a, b) => !cellAt(lvl, Math.floor(a / c), Math.floor(b / c)).solid, m = long / 2 + 0.1;
  return libre(x - m, z) && libre(x + m, z) ? true : !(libre(x, z - m) && libre(x, z + m));
}
