// T75 : la silhouette du vaisseau au-dessus de la ville. Une seule image dessinée, loin derrière les immeubles, qui suit la caméra
// comme le ciel (on ne s'en approche jamais). `skyShip: { yaw, pitch }` dans un niveau ; coût : un appel de dessin.
import * as THREE from 'three';
export const SHIP = { dist: 88, w: 120, h: 58 };
// position par rapport à la caméra : yaw comme le joueur (0 = vers −Z), pitch au-dessus de l'horizon
export function shipOffset({ yaw = 0, pitch = 0.36 }, d = SHIP.dist) {
  return { x: -Math.sin(yaw) * Math.cos(pitch) * d, y: Math.sin(pitch) * d, z: -Math.cos(yaw) * Math.cos(pitch) * d };
}
function draw() {
  const W = 1024, H = 495, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  g.save(); g.translate(W / 2, H / 2); g.scale(1, H / W);                         // lueur en ellipse, nulle au bord de l'image
  const halo = g.createRadialGradient(0, 0, 30, 0, 0, W / 2); halo.addColorStop(0, 'rgba(120,190,255,.34)'); halo.addColorStop(0.5, 'rgba(120,130,225,.10)'); halo.addColorStop(1, 'rgba(90,90,180,0)');
  g.fillStyle = halo; g.fillRect(-W / 2, -W / 2, W, W); g.restore(); g.translate(0, 60);
  const coque = [[30, 188], [150, 158], [300, 140], [380, 104], [470, 92], [500, 58], [560, 58], [590, 94], [700, 110], [760, 140], [900, 160], [1000, 186], [905, 214], [760, 232], [640, 262], [400, 262], [270, 236], [130, 214]];
  const trace = () => { g.beginPath(); coque.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); };
  const c = g.createLinearGradient(0, 58, 0, 262); c.addColorStop(0, '#2a2f45'); c.addColorStop(0.55, '#161926'); c.addColorStop(1, '#0b0c14');
  trace(); g.fillStyle = c; g.fill(); g.save(); trace(); g.clip();
  g.strokeStyle = 'rgba(130,150,200,.16)'; g.lineWidth = 2;
  for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(0, 112 + k * 17); g.lineTo(W, 120 + k * 15); g.stroke(); }
  for (let k = 0; k < 34; k++) { const x = r() * W; g.beginPath(); g.moveTo(x, 90 + r() * 60); g.lineTo(x + (r() - 0.5) * 30, 262); g.stroke(); }
  g.fillStyle = 'rgba(4,5,10,.55)'; g.fillRect(0, 206, W, 70);
  for (let k = 0; k < 190; k++) { g.fillStyle = r() < 0.8 ? 'rgba(255,214,150,.9)' : 'rgba(150,220,255,.95)'; g.fillRect(80 + r() * 860, 128 + Math.floor(r() * 6) * 14, 3 + r() * 5, 2.5); }
  g.restore();
  g.strokeStyle = 'rgba(170,190,235,.45)'; g.lineWidth = 2.5; g.beginPath(); coque.slice(0, 12).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke();
  for (const [x, w] of [[430, 34], [520, 48], [612, 34]]) {                       // faisceaux et réacteurs, dessous
    const f = g.createLinearGradient(0, 255, 0, 400); f.addColorStop(0, 'rgba(150,225,255,.6)'); f.addColorStop(0.5, 'rgba(130,210,255,.16)'); f.addColorStop(1, 'rgba(120,200,255,0)');
    g.fillStyle = f; g.beginPath(); g.moveTo(x - w / 2, 258); g.lineTo(x + w / 2, 258); g.lineTo(x + w * 1.1, 400); g.lineTo(x - w * 1.1, 400); g.fill();
    g.fillStyle = '#dff6ff'; g.beginPath(); g.ellipse(x, 258, w / 2, 5, 0, 0, 7); g.fill();
  }
  for (const [x, y] of [[34, 188], [996, 186], [530, 56]]) { const q = g.createRadialGradient(x, y, 0, x, y, 16); q.addColorStop(0, 'rgba(255,90,70,1)'); q.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = q; g.fillRect(x - 16, y - 16, 32, 32); }
  return cv;
}
export function buildShip(def) {
  if (!def) return null;
  const t = new THREE.CanvasTexture(draw()); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SHIP.w, SHIP.h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  m.name = 'vaisseau-ciel'; m.renderOrder = -5; m.frustumCulled = true; m.userData.off = shipOffset(def);
  return m;
}
export function shipFrame(m, camera) {
  const o = m.userData.off;
  m.position.set(camera.position.x + o.x, camera.position.y + o.y, camera.position.z + o.z);
  m.lookAt(camera.position);
}
