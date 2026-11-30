import * as THREE from 'three';

// Effets visuels : impacts sur les murs (pool), étincelles (particules), éclair du canon.
function radialTexture(inner, outer) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createFx(scene) {
  // Impacts : 80 petits disques sombres réutilisés
  const decalMat = new THREE.MeshBasicMaterial({ map: radialTexture('rgba(10,8,6,0.95)', 'rgba(10,8,6,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const decalGeo = new THREE.PlaneGeometry(0.16, 0.16);
  const decals = [];
  let decalIdx = 0;
  for (let k = 0; k < 80; k++) { const m = new THREE.Mesh(decalGeo, decalMat); m.visible = false; scene.add(m); decals.push(m); }
  const tmpN = new THREE.Vector3();
  function decal(p, n) {
    const m = decals[decalIdx++ % decals.length];
    tmpN.set(n.x, n.y, n.z);
    if (tmpN.lengthSq() < 0.5) return;
    m.position.set(p.x + n.x * 0.012, p.y + n.y * 0.012, p.z + n.z * 0.012);
    m.lookAt(m.position.x + n.x, m.position.y + n.y, m.position.z + n.z);
    m.rotation.z = Math.random() * 6.28;
    m.scale.setScalar(0.7 + Math.random() * 0.6);
    m.visible = true;
  }

  // Étincelles : 300 particules
  const N = 300;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3), life = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  points.frustumCulled = false;
  scene.add(points);
  let pIdx = 0;
  const c = new THREE.Color();
  function sparks(p, n, count, color, speed = 3) {
    c.set(color);
    for (let k = 0; k < count; k++) {
      const i = pIdx++ % N;
      pos.set([p.x, p.y, p.z], i * 3);
      const nx = n ? n.x : 0, ny = n ? n.y : 0, nz = n ? n.z : 0;
      vel.set([(Math.random() - 0.5 + nx) * speed, (Math.random() * 0.8 + ny * 0.5) * speed, (Math.random() - 0.5 + nz) * speed], i * 3);
      col.set([c.r, c.g, c.b], i * 3);
      life[i] = 0.25 + Math.random() * 0.3;
    }
  }

  // Lumière du tir : toujours présente (intensité 0 au repos) pour éviter de recompiler les shaders
  const flashLight = new THREE.PointLight(0xffc070, 0, 9, 2);
  scene.add(flashLight);
  let flashT = 0;
  function muzzle(p) { flashLight.position.set(p.x, p.y, p.z); flashT = 0.06; flashPower = 25; flashLight.distance = 9; }
  function blast(p) { flashLight.position.set(p.x, p.y + 0.5, p.z); flashT = 0.18; flashPower = 120; flashLight.distance = 16; }
  let flashPower = 25;

  // Débris de robots : petites pièces qui rebondissent puis disparaissent
  const debrisGeo = new THREE.BoxGeometry(1, 1, 1);
  const debris = [];
  let dIdx = 0;
  for (let k = 0; k < 48; k++) {
    const m = new THREE.Mesh(debrisGeo, new THREE.MeshLambertMaterial({ color: 0x555a60 }));
    m.visible = false; scene.add(m);
    debris.push({ m, vx: 0, vy: 0, vz: 0, life: 0, spin: 0 });
  }
  let floorAt = () => 0;
  function setFloor(fn) { floorAt = fn; }
  function burst(p, count, colors, size = 0.12, speed = 5) {
    for (let k = 0; k < count; k++) {
      const d = debris[dIdx++ % debris.length];
      d.m.visible = true;
      d.m.position.set(p.x, p.y, p.z);
      const s = size * (0.5 + Math.random());
      d.m.scale.set(s * (0.6 + Math.random()), s * (0.4 + Math.random() * 0.6), s * (0.6 + Math.random()));
      d.m.material.color.setHex(colors[k % colors.length]);
      const a = Math.random() * Math.PI * 2, up = Math.random();
      d.vx = Math.cos(a) * speed * (0.4 + Math.random()); d.vz = Math.sin(a) * speed * (0.4 + Math.random()); d.vy = speed * (0.5 + up);
      d.spin = (Math.random() - 0.5) * 20;
      d.life = 2.5 + Math.random();
    }
  }

  function update(dt) {
    for (const d of debris) {
      if (d.life <= 0) continue;
      d.life -= dt;
      d.vy -= 15 * dt;
      const m = d.m;
      m.position.x += d.vx * dt; m.position.y += d.vy * dt; m.position.z += d.vz * dt;
      const f = floorAt(m.position.x, m.position.z) + m.scale.y / 2;
      if (m.position.y < f) { m.position.y = f; d.vy = -d.vy * 0.35; d.vx *= 0.6; d.vz *= 0.6; d.spin *= 0.6; }
      m.rotation.x += d.spin * dt; m.rotation.z += d.spin * 0.7 * dt;
      if (d.life < 0.5) m.scale.multiplyScalar(0.94);
      if (d.life <= 0) m.visible = false;
    }
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      vel[i * 3 + 1] -= 9 * dt;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (life[i] <= 0) pos[i * 3 + 1] = -999;
      else { const f = Math.min(1, life[i] * 4); col[i * 3] *= 0.97 + 0.03 * f; }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    flashLight.intensity = flashT > 0 ? flashPower * (flashPower > 25 ? Math.min(1, flashT / 0.12) : 1) : 0;      // allumée au moins une image, même à faible cadence
    flashT = Math.max(0, flashT - dt);
  }
  for (let i = 0; i < N; i++) pos[i * 3 + 1] = -999;
  return { decal, sparks, muzzle, blast, burst, setFloor, update, flashSprite: radialTexture('rgba(255,240,180,1)', 'rgba(255,140,30,0)') };
}
