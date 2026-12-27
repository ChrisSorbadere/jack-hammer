import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { resources, release } from '../js/liberer.js';

test('T70 : libère ce que le nouveau niveau n\'utilise pas, garde le reste', () => {
  const libres = [], suivi = (x, n) => { x.addEventListener('dispose', () => libres.push(n)); return x; };
  const commune = suivi(new THREE.Texture(), 'commune'), vieille = suivi(new THREE.Texture(), 'vieille'), uni = suivi(new THREE.Texture(), 'uniforme');
  const geo = suivi(new THREE.BoxGeometry(), 'geo'), geo2 = suivi(new THREE.BoxGeometry(), 'geo2');
  const a = new THREE.Group(), b = new THREE.Group(), scene = new THREE.Scene();
  a.add(new THREE.Mesh(geo, [new THREE.MeshBasicMaterial({ map: commune }), new THREE.MeshBasicMaterial({ map: vieille })]));
  a.add(new THREE.Mesh(geo2, new THREE.ShaderMaterial({ uniforms: { t: { value: uni } } })));
  a.children[1].visible = false;                          // caché derrière un mur : libéré aussi
  b.add(new THREE.Mesh(geo2, new THREE.MeshBasicMaterial({ map: commune })));
  scene.add(b);
  const n = release(resources(a), scene);
  assert.deepEqual(libres.sort(), ['geo', 'uniforme', 'vieille']);
  assert.equal(n.textures, 2); assert.equal(n.materials, 3);
});
