// T70 : libère la mémoire de la carte graphique au changement de niveau (textures, géométries, matériaux, os des robots).
// On ne libère que ce que le nouveau niveau et les objets permanents n'utilisent pas. Sans risque pour une ressource partagée
// oubliée : three.js la renvoie simplement à la carte la prochaine fois qu'elle est dessinée.
export function resources(root, out = { textures: new Set(), geometries: new Set(), materials: new Set(), skeletons: new Set(), instanced: new Set() }) {
  root?.traverse(o => {
    if (o.geometry) out.geometries.add(o.geometry);
    if (o.skeleton) out.skeletons.add(o.skeleton);
    if (o.isInstancedMesh) out.instanced.add(o);
    for (const m of [].concat(o.material ?? [], o.customDepthMaterial ?? [])) {
      out.materials.add(m);
      for (const v of Object.values(m)) if (v?.isTexture) out.textures.add(v);
      for (const u of Object.values(m.uniforms ?? {})) if (u?.value?.isTexture) out.textures.add(u.value);
    }
  });
  for (const t of [root?.background, root?.environment]) if (t?.isTexture) out.textures.add(t);
  return out;
}
// old : resources(ancien niveau) ; roots : tout ce qui reste à l'écran. Renvoie ce qui a été libéré (pour les tests).
export function release(old, ...roots) {
  const keep = roots.reduce((k, r) => resources(r, k), resources(null)), n = {};
  for (const kind of Object.keys(old)) {
    n[kind] = 0;
    for (const x of old[kind]) if (!keep[kind].has(x)) { x.dispose?.(); n[kind]++; }
  }
  return n;
}
