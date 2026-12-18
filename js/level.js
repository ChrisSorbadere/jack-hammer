// Niveau décrit en texte.
//   '#' mur plein · '.' sol (hauteur 0) · '1'..'9' sol surélevé de n × 0,4 m · 'P' départ
//   Toute autre lettre : définie dans def.legend → { floor, ceil, solid, top, floorTex, ceilTex, wallTex,
//     door: { key, id, locked, secret }, lift: { id, low, high }, secret, breakable: { floor, ceil } }
//   ceil = Infinity : extérieur (ciel). top : hauteur d'un mur plein (bâtiment).
export const DEFAULT_CEIL = 3.2;

const BASE = {
  '#': { solid: true },
  '.': { floor: 0 },
  'P': { floor: 0 },
};

export function parseLevel(def, cellSize = 2) {
  if (Array.isArray(def)) def = { rows: def, cell: cellSize };
  const rows = def.rows, cell = def.cell ?? 2;
  const ceilH = def.ceilHeight ?? DEFAULT_CEIL;
  const height = rows.length;
  const width = Math.max(...rows.map(r => r.length));
  const cells = [];
  let start = { x: cell * 1.5, z: cell * 1.5 };
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const ch = rows[j][i] ?? '#';
      let spec = def.legend?.[ch] ?? BASE[ch];
      if (!spec && ch >= '1' && ch <= '9') spec = { floor: (ch - '0') * 0.4 };
      if (!spec) spec = { floor: 0 };
      const zone = (spec.zone && def.zones?.[spec.zone]) || {};
      const floor = spec.lift ? spec.lift.low : (spec.floor ?? 0);
      const ceil = spec.ceil ?? (spec.lift ? spec.lift.high : floor) + ceilH;
      cells.push({
        ch,
        solid: !!spec.solid,
        floor,
        ceil,
        baseFloor: floor,       // valeurs du décor fixe (porte ouverte, ascenseur en bas)
        baseCeil: ceil,
        door: spec.door ? { ...spec.door } : null,
        secret: !!spec.secret,
        exit: !!spec.exit,
        secretExit: typeof spec.exit === 'string' ? spec.exit : null,   // T41 : sortie secrète vers ce niveau
        water: spec.water ?? 0,                                 // T41 : profondeur d'eau au-dessus du sol
        hazard: spec.hazard ?? null,                            // T37 : sol toxique ('toxic') : il faut des bottes étanches
        fake: !!spec.fake,                                      // faux mur : a l'air plein, se traverse                                      // sortie du niveau                                  // zone secrète (compteur)
        breakable: spec.breakable ? { ...spec.breakable } : null,  // mur fissuré : sol/plafond une fois détruit
        lift: spec.lift ? { ...spec.lift } : null,
        top: spec.top ?? def.wallTop ?? ceilH,
        floorTex: spec.floorTex ?? zone.floorTex ?? def.floorTex,
        ceilTex: spec.ceilTex ?? zone.ceilTex ?? def.ceilTex,
        wallTex: spec.wallTex ?? zone.wallTex ?? def.wallTex,
        stepTex: spec.stepTex ?? zone.stepTex,
        innerWall: spec.innerWall ?? null,                      // T60 : texture des murs vus depuis cette pièce (sauf murs fissurés)
        plinth: spec.plinth ?? zone.plinth ?? def.plinth ?? true,   // T60 : plinthe au pied des murs intérieurs
        zone: spec.zone ?? null,
      });
      if (ch === 'P') start = { x: (i + 0.5) * cell, z: (j + 0.5) * cell };
    }
  }
  return { width, height, cell, cells, start, rows, boxes: [], def,
    get solid() { return cells.map(c => c.solid); } };
}

const OUTSIDE = { solid: true, floor: 0, ceil: 0, top: 0 };
export function cellAt(lvl, i, j) {
  if (i < 0 || j < 0 || i >= lvl.width || j >= lvl.height) return OUTSIDE;
  return lvl.cells[j * lvl.width + i];
}

// Retire un obstacle s'il est présent (jamais un autre : indexOf → -1 supprimerait le dernier de la liste)
export function removeBox(lvl, box) {
  const k = box ? lvl.boxes.indexOf(box) : -1;
  if (k >= 0) lvl.boxes.splice(k, 1);
}
