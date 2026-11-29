// Parse un niveau décrit en texte. '#' = mur, '.' = sol, 'P' = départ du joueur.
export function parseLevel(rows, cell = 2) {
  const height = rows.length;
  const width = Math.max(...rows.map(r => r.length));
  const solid = [];
  let start = { x: cell * 1.5, z: cell * 1.5 };
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const c = rows[j][i] ?? '#';
      solid.push(c === '#');
      if (c === 'P') start = { x: (i + 0.5) * cell, z: (j + 0.5) * cell };
    }
  }
  return { width, height, cell, solid, start, rows, boxes: [] };
}
