// Collisions cercle / grille, axe par axe, par petits pas (pas d'effet tunnel).
export function isSolid(lvl, x, z) {
  const i = Math.floor(x / lvl.cell), j = Math.floor(z / lvl.cell);
  if (i < 0 || j < 0 || i >= lvl.width || j >= lvl.height) return true;
  return lvl.solid[j * lvl.width + i];
}

function blocked(lvl, x, z, r) {
  return isSolid(lvl, x - r, z - r) || isSolid(lvl, x + r, z - r) ||
         isSolid(lvl, x - r, z + r) || isSolid(lvl, x + r, z + r);
}

function slideAxis(lvl, x, z, d, r, axis) {
  if (d === 0) return axis === 'x' ? x : z;
  const nx = axis === 'x' ? x + d : x, nz = axis === 'z' ? z + d : z;
  if (!blocked(lvl, nx, nz, r)) return axis === 'x' ? nx : nz;
  const c = lvl.cell, eps = 1e-6;
  if (axis === 'x') return d > 0 ? Math.floor((x + r) / c + 1) * c - r - eps : Math.ceil((x - r) / c - 1) * c + r + eps;
  return d > 0 ? Math.floor((z + r) / c + 1) * c - r - eps : Math.ceil((z - r) / c - 1) * c + r + eps;
}

export function moveCircle(lvl, pos, dx, dz, r) {
  const maxStep = r * 0.9;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / maxStep));
  let x = pos.x, z = pos.z;
  for (let s = 0; s < steps; s++) {
    const nx = slideAxis(lvl, x, z, dx / steps, r, 'x');
    const nz = slideAxis(lvl, nx, z, dz / steps, r, 'z');
    x = nx; z = nz;
  }
  return { x, z };
}
