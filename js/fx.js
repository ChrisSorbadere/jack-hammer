import * as THREE from 'three';

// Effets visuels : impacts sur les murs et taches au sol (instances), étincelles (particules), éclair du canon.
// Impact de balle : trou noir, bord brûlé, éclats clairs autour
function holeTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(5,4,3,1)'); gr.addColorStop(0.28, 'rgba(12,10,8,0.95)'); gr.addColorStop(0.5, 'rgba(30,24,18,0.45)'); gr.addColorStop(1, 'rgba(30,24,18,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(200,190,170,0.35)'; g.lineWidth = 1.2;
  for (let k = 0; k < 7; k++) {
    const a = Math.random() * 6.28, r0 = 9 + Math.random() * 3, r1 = r0 + 5 + Math.random() * 9;
    g.beginPath(); g.moveTo(32 + Math.cos(a) * r0, 32 + Math.sin(a) * r0); g.lineTo(32 + Math.cos(a) * r1, 32 + Math.sin(a) * r1); g.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Fêlure en étoile : impact blanc, rayons et cercles brisés
export function crackTexture(size = 256, bg = null) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d'), c = size / 2;
  if (bg) { const b = g.createLinearGradient(0, 0, size, size); b.addColorStop(0, bg[0]); b.addColorStop(1, bg[1]); g.fillStyle = b; g.fillRect(0, 0, size, size); }
  g.strokeStyle = 'rgba(235,245,250,0.85)'; g.lineCap = 'round';
  const rays = 11 + Math.floor(Math.random() * 5), ends = [];
  for (let k = 0; k < rays; k++) {
    const a = k / rays * 6.283 + Math.random() * 0.3, len = c * (0.55 + Math.random() * 0.42);
    g.lineWidth = 1.2 + Math.random() * 1.2;
    g.beginPath(); g.moveTo(c, c);
    let x = c, y = c;
    for (let s = 1; s <= 4; s++) { const r = len * s / 4, b = a + (Math.random() - 0.5) * 0.25; x = c + Math.cos(b) * r; y = c + Math.sin(b) * r; g.lineTo(x, y); }
    g.stroke(); ends.push(a);
  }
  for (const r of [0.14, 0.3, 0.5]) {                                  // cercles brisés entre les rayons
    g.lineWidth = 1;
    for (let k = 0; k < rays; k++) if (Math.random() < 0.7) {
      const a0 = ends[k], a1 = ends[(k + 1) % rays] + (k + 1 === rays ? 6.283 : 0), R = c * r * (0.85 + Math.random() * 0.3);
      g.beginPath(); g.moveTo(c + Math.cos(a0) * R, c + Math.sin(a0) * R); g.lineTo(c + Math.cos(a1) * R, c + Math.sin(a1) * R); g.stroke();
    }
  }
  const gr = g.createRadialGradient(c, c, 0, c, c, c * 0.12);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Tache irrégulière (huile, brûlure) : plusieurs disques flous superposés
function blotTexture(rgb, alpha) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  for (let k = 0; k < 14; k++) {
    const a = Math.random() * 6.28, d = k ? Math.random() * 34 : 0, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = k ? 10 + Math.random() * 22 : 38;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgb + alpha * (k ? 0.6 : 1) + ')'); gr.addColorStop(1, rgb + '0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function radialTexture(inner, outer) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createFx(scene) {
  // Impacts (T30) : jusqu'à 240 petits disques sombres qui restent jusqu'à la fin du niveau (les plus anciens sont
  // réutilisés) ; taches au sol (huile des robots, brûlures d'explosion). Un seul appel de dessin par sorte (instances).
  const dummy = new THREE.Object3D(), tmpN = new THREE.Vector3();
  function pool(mat, size, max) {
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size), mat, max);
    m.count = 0; m.frustumCulled = false; m.renderOrder = 1;
    scene.add(m);
    return { m, max, n: 0 };
  }
  function put(P, p, n, scale, lift) {
    tmpN.set(n.x, n.y, n.z);
    if (tmpN.lengthSq() < 0.5) return;
    dummy.position.set(p.x + n.x * lift, p.y + n.y * lift, p.z + n.z * lift);
    dummy.lookAt(dummy.position.x + n.x, dummy.position.y + n.y, dummy.position.z + n.z);
    dummy.rotateZ(Math.random() * 6.28);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    P.m.setMatrixAt(P.n % P.max, dummy.matrix);
    P.n++;
    P.m.count = Math.min(P.n, P.max);
    P.m.instanceMatrix.needsUpdate = true;
  }
  const mat = map => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const holes = pool(mat(holeTexture()), 0.16, 240);
  const cracks = pool(mat(crackTexture()), 1, 60);
  const oil = pool(mat(blotTexture('rgba(14,12,10,', 0.85)), 1.2, 40);
  const scorch = pool(mat(blotTexture('rgba(6,5,4,', 0.9)), 2.6, 30);
  function decal(p, n) { put(holes, p, n, 0.7 + Math.random() * 0.6, 0.012); }
  const UP = { x: 0, y: 1, z: 0 };
  function stain(p, kind = 'oil', size = 1) { put(kind === 'oil' ? oil : scorch, p, UP, size * (0.8 + Math.random() * 0.4), 0.015 + Math.random() * 0.004); }
  function clear() { for (const P of [holes, oil, scorch, cracks]) { P.n = 0; P.m.count = 0; } }
  // T32 : vitre fêlée en étoile (taille en mètres)
  function crack(p, n, size = 0.7) { put(cracks, p, n, size * (0.9 + Math.random() * 0.2), 0.03); }

  // Étincelles : 500 particules
  const N = 500;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3), life = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // particules rondes et douces (T32 : plus de petits carrés)
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.09, map: radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  points.frustumCulled = false;
  points.renderOrder = 10;   // après les décalques et les vitres : l'eau d'une bouche d'incendie passe DEVANT une affiche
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

  // T32 : jet d'eau étroit (bouche d'incendie) : gouttes qui montent presque droit puis retombent
  function jet(p, count, color, up = 5.5, spread = 0.35) {
    c.set(color);
    for (let k = 0; k < count; k++) {
      const i = pIdx++ % N;
      pos.set([p.x + (Math.random() - 0.5) * 0.06, p.y, p.z + (Math.random() - 0.5) * 0.06], i * 3);
      vel.set([(Math.random() - 0.5) * spread, up * (0.8 + Math.random() * 0.3), (Math.random() - 0.5) * spread], i * 3);
      col.set([c.r, c.g, c.b], i * 3);
      life[i] = 1.1 + Math.random() * 0.3;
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
  return { decal, stain, crack, jet, clear, counts: () => ({ holes: holes.m.count, oil: oil.m.count, scorch: scorch.m.count, cracks: cracks.m.count }), sparks, muzzle, blast, burst, setFloor, update, flashSprite: radialTexture('rgba(255,240,180,1)', 'rgba(255,140,30,0)') };
}
