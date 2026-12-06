// Reflet de Jack dans les miroirs : 4 vues détourées (assets/jack/front, q34, side, back ; tools/make-jack.py),
// la bonne selon l'angle sous lequel le reflet le voit, retournée pour le côté gauche. Logique pure.
//   yaw : orientation de Jack (0 → -Z) ; p : sa position ; e : point de vue (œil réfléchi dans le miroir)
export function jackView(yaw, p, e) {
  const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 1;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);          // devant
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);           // sa droite
  const a = Math.atan2((dx * rx + dz * rz) / d, (dx * fx + dz * fz) / d) * 180 / Math.PI;   // > 0 : vu de sa droite
  const abs = Math.abs(a);
  const view = abs < 22.5 ? 'front' : abs < 67.5 ? 'q34' : abs < 135 ? 'side' : 'back';
  return { view, flip: (view === 'q34' || view === 'side') && a < 0, faceYaw: Math.atan2(dx, dz) };
}

// Point symétrique par rapport au plan d'un miroir { x, z, rot } (rot 0 : tourné vers +Z)
export function reflectPoint(p, m) {
  const nx = Math.sin(m.rot ?? 0), nz = Math.cos(m.rot ?? 0);
  const k = 2 * ((p.x - m.x) * nx + (p.z - m.z) * nz);
  return { x: p.x - k * nx, z: p.z - k * nz };
}
