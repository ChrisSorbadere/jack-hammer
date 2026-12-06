// Décalques : images plaquées à plat sur les murs (fenêtres, vitrines, affiches, enseignes).
//   def.decals = [{ x, z, y, w, h, rot, tex, lit }] — x, z : sur la face du mur ; y : centre au-dessus du sol ;
//   rot : orientation (0 = tourné vers +Z, comme les miroirs) ; tex : assets/decor/<tex> ; lit : éclairé de l'intérieur (la nuit).
// Regroupés par texture et par secteur de 16 × 16 cases : une géométrie fusionnée chacun, très peu d'appels de dessin.
import * as THREE from 'three';
import { chunkOf } from './sectors.js';

const LIFT = 0.02;   // décollé du mur (évite le scintillement)

// 4 coins (bas-gauche, bas-droit, haut-droit, haut-gauche vus de face) + normale
export function decalQuad(d, floor = 0) {
  const nx = Math.sin(d.rot ?? 0), nz = Math.cos(d.rot ?? 0);
  const rx = nz, rz = -nx;                                  // droite vue de face
  const cx = d.x + nx * LIFT, cz = d.z + nz * LIFT, cy = floor + d.y;
  const hw = (d.w ?? 1) / 2, hh = (d.h ?? 1) / 2;
  const q = [[cx - rx * hw, cy - hh, cz - rz * hw], [cx + rx * hw, cy - hh, cz + rz * hw], [cx + rx * hw, cy + hh, cz + rz * hw], [cx - rx * hw, cy + hh, cz - rz * hw]];
  q.normal = [nx, 0, nz];
  return q;
}

export function groupDecals(defs, cell) {
  const out = new Map();
  for (const d of defs) {
    const k = chunkOf(Math.floor(d.x / cell), Math.floor(d.z / cell)) + '|' + (d.lit ? 'lit:' : '') + d.tex;
    if (!out.has(k)) out.set(k, []);
    out.get(k).push(d);
  }
  return out;
}

// tex(nom) → THREE.Texture ; floorAt(x, z) → hauteur du sol
export function buildDecals(defs = [], cell, tex, floorAt) {
  const group = new THREE.Group();
  const mats = new Map();
  for (const [key, list] of groupDecals(defs, cell)) {
    const name = key.split('|')[1], lit = name.startsWith('lit:'), file = lit ? name.slice(4) : name;
    const pos = [], nor = [], uv = [];
    for (const d of list) {
      const q = decalQuad(d, floorAt(d.x + Math.sin(d.rot ?? 0) * 0.3, d.z + Math.cos(d.rot ?? 0) * 0.3) ?? 0);
      for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k]); nor.push(...q.normal); }
      uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    if (!mats.has(name)) {
      const map = tex(file);
      mats.set(name, new THREE.MeshLambertMaterial({ map, transparent: true, alphaTest: 0.1,
        ...(lit ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.55 } : {}) }));
    }
    const mesh = new THREE.Mesh(g, mats.get(name));
    mesh.name = 'decal:' + key;
    group.add(mesh);
  }
  return group;
}
