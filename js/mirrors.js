import * as THREE from 'three';
import { Reflector } from '../lib/addons/objects/Reflector.js';
import { mirrorActive } from './sectors.js';
import { jackView, reflectPoint } from './jack.js';
import { crackTexture } from './fx.js';

// Jack n'a pas de corps pour la caméra du joueur : il vit dans un calque que seules les caméras des miroirs voient.
export const JACK_LAYER = 1;
const JACK_H = 1.86;
const views = {};
function jackMesh() {
  const loader = new THREE.TextureLoader();
  for (const v of ['front', 'q34', 'side', 'back']) {
    if (views[v]) continue;                              // T70 : chargées une seule fois, pas à chaque niveau
    const t = loader.load('assets/jack/' + v + '.png', tx => { views[v].aspect = tx.image.width / tx.image.height; });
    t.colorSpace = THREE.SRGBColorSpace;
    views[v] = { tex: t, aspect: 0.45 };
  }
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: views.front.tex, color: 0xc8c4bc, alphaTest: 0.5, side: THREE.DoubleSide }));
  mesh.layers.set(JACK_LAYER);
  mesh.visible = false;
  return mesh;
}

// Miroirs (comme dans les toilettes des jeux des années 90) : def.mirrors = [{ x, z, y, w, h, rot }]
// x, z : centre posé contre le mur ; rot : orientation (0 = regarde vers +Z) ; y : hauteur du centre au-dessus du sol.
// Reflet en basse définition, sans lissage, calculé seulement quand le joueur est à moins de 10 m ;
// de loin, une vitre sombre le remplace.
export function buildMirrors(defs = [], floorAt, size = 256) {
  const group = new THREE.Group();
  const list = defs.map(d => {
    const w = d.w ?? 1.6, h = d.h ?? 1.2;
    const geo = new THREE.PlaneGeometry(w, h);
    const refl = new Reflector(geo, { textureWidth: size, textureHeight: Math.round(size * h / w), color: 0xe4ecf0, multisample: 0, clipBias: 0.003 });
    const plain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x4a5560 }));
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.04), new THREE.MeshLambertMaterial({ color: 0x8a8f96 }));
    const y = floorAt(d.x, d.z) + (d.y ?? 1.6);
    for (const m of [refl, plain]) { m.position.set(d.x, y, d.z); m.rotation.y = d.rot ?? 0; m.translateZ(0.025); }
    frame.position.set(d.x, y, d.z); frame.rotation.y = d.rot ?? 0;
    refl.visible = false;
    group.add(frame, refl, plain);
    return { d, refl, plain, on: false, broken: false, y, w, h };
  });
  // T32 : miroir brisé par un tir — plus de reflet, glace grise fêlée
  let brokenMat = null;
  function shatter(k) {
    const m = list[k];
    if (!m || m.broken) return false;
    brokenMat ??= new THREE.MeshLambertMaterial({ map: crackTexture(512, ['#6f7a84', '#3e464e']) });
    m.broken = true; m.on = false; m.refl.visible = false; m.plain.visible = true; m.plain.material = brokenMat;
    return true;
  }
  // indice du miroir sous le point touché (sur le mur), ou -1
  function at(p) {
    return list.findIndex(m => {
      const nx = Math.sin(m.d.rot ?? 0), nz = Math.cos(m.d.rot ?? 0), dx = p.x - m.d.x, dz = p.z - m.d.z;
      return Math.abs(dx * nx + dz * nz) < 0.25 && Math.abs(dx * nz - dz * nx) <= m.w / 2 && Math.abs(p.y - m.y) <= m.h / 2;
    });
  }
  const jack = list.length ? jackMesh() : null;
  if (jack) group.add(jack);
  // p : joueur ; camera : caméra du joueur (ses copies réfléchies doivent voir le calque de Jack)
  function update(p, camera) {
    let near = null;
    for (const m of list) {
      if (m.broken) continue;
      m.on = mirrorActive(m.d, p, m.on);
      m.refl.visible = m.on; m.plain.visible = !m.on;
      if (m.on && camera) m.refl.getReflectionCamera(camera).layers.enable(JACK_LAYER);
      if (m.on && (!near || Math.hypot(m.d.x - p.x, m.d.z - p.z) < Math.hypot(near.d.x - p.x, near.d.z - p.z))) near = m;
    }
    if (!jack) return;
    jack.visible = !!near;
    if (!jack.visible) return;
    const e = reflectPoint(p, { x: near.d.x, z: near.d.z, rot: near.d.rot ?? 0 });
    const v = jackView(p.yaw, p, e), V = views[v.view];
    jack.material.map = V.tex;
    jack.position.set(p.x, p.y, p.z);
    jack.rotation.y = v.faceYaw;
    jack.scale.set(JACK_H * V.aspect * (v.flip ? -1 : 1), JACK_H, 1);
  }
  function dispose() { for (const m of list) m.refl.dispose(); }
  return { group, list, update, dispose, jack, at, shatter };
}
