import * as THREE from 'three';
import { loadModel } from './assets.js';
import { ResolutionScaler } from './perf.js';
import { parseLevel } from './level.js';
import { Input } from './input.js';
import { Player, PLAYER } from './player.js';

export const VERSION = '0.2.2';
const TEST_MODE = new URLSearchParams(location.search).has('test');

const TEST_ROOM = [
  '################',
  '#..............#',
  '#.P............#',
  '#......##......#',
  '#......##......#',
  '#..............#',
  '#..#........#..#',
  '#..............#',
  '#.....####.....#',
  '#.....#..#.....#',
  '#.....#........#',
  '#..............#',
  '#..#........#..#',
  '#..............#',
  '#..............#',
  '################',
];

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.autoClear = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1f2e);
scene.fog = new THREE.Fog(0x1b1f2e, 12, 40);
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);

const texLoader = new THREE.TextureLoader();
function tex(name, rx = 1, ry = 1) {
  const t = texLoader.load('assets/urban/Textures/' + name);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}

function buildLevel(lvl) {
  const group = new THREE.Group();
  const c = lvl.cell, W = lvl.width * c, H = lvl.height * c, wallH = 3.2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H),
    new THREE.MeshLambertMaterial({ map: tex('concrete.png', lvl.width, lvl.height) }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, H / 2); floor.receiveShadow = true;
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, H),
    new THREE.MeshLambertMaterial({ map: tex('roof_plates.png', lvl.width, lvl.height), color: 0x8a8f9c }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(W / 2, wallH, H / 2);
  group.add(floor, ceil);

  const outer = [], inner = [];
  for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) {
    if (!lvl.solid[j * lvl.width + i]) continue;
    (i === 0 || j === 0 || i === lvl.width - 1 || j === lvl.height - 1 ? outer : inner).push([i, j]);
  }
  const geo = new THREE.BoxGeometry(c, wallH, c);
  const m = new THREE.Matrix4();
  for (const [cells, map] of [[outer, tex('wall.png')], [inner, tex('metal_wall.png')]]) {
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map }), cells.length);
    cells.forEach(([i, j], k) => { m.makeTranslation((i + 0.5) * c, wallH / 2, (j + 0.5) * c); mesh.setMatrixAt(k, m); });
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }

  scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x302820, 0.9));
  const lamps = [[8, 8, 0xffd9a0], [24, 8, 0x9fd0ff], [16, 24, 0xffa070]];
  lamps.forEach(([x, z, color], k) => {
    const l = new THREE.PointLight(color, 40, 22, 1.6);
    l.position.set(x, wallH - 0.3, z);
    if (k === 0) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); }
    group.add(l);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ color }));
    bulb.position.copy(l.position); group.add(bulb);
  });
  return group;
}

const level = parseLevel(TEST_ROOM, 2);

// --- Qualité graphique (Basse / Moyenne / Haute), mémorisée ---
// La résolution s'adapte entre min et max pour viser 60 images/s.
const QUALITIES = [
  { name: 'Basse', min: 0.4, max: 0.6, shadows: false },
  { name: 'Moyenne', min: 0.5, max: 1, shadows: false },
  { name: 'Haute', min: 0.7, max: 2, shadows: true },
];
const scaler = new ResolutionScaler();
let quality = 1;
try { const q = +localStorage.getItem('jh-quality'); if (q >= 0 && q < 3 && localStorage.getItem('jh-quality') !== null) quality = q; } catch {}
const qualityBtn = document.getElementById('btn-quality');
function applyQuality() {
  const q = QUALITIES[quality];
  scaler.setRange(q.min, Math.min(devicePixelRatio, q.max));
  renderer.setPixelRatio(scaler.ratio);
  renderer.shadowMap.enabled = q.shadows;
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  qualityBtn.textContent = 'Qualité : ' + q.name;
  resize?.();
}
qualityBtn.addEventListener('click', () => {
  quality = (quality + 1) % 3;
  try { localStorage.setItem('jh-quality', quality); } catch {}
  applyQuality();
});
scene.add(buildLevel(level));

// --- Modèles Kenney (sonde T5) ---
const vmScene = new THREE.Scene();
const vmCamera = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
vmScene.add(new THREE.HemisphereLight(0xffffff, 0x404050, 1.6));
const vmSun = new THREE.DirectionalLight(0xffffff, 1.5); vmSun.position.set(1, 2, 1); vmScene.add(vmSun);
const loaded = [];
let viewmodel = null;
// [nom, fichier, hauteur, x, z, rotation, réduction de la boîte de collision]
const PROPS = [
  ['alien', 'assets/space/alien.json', 1.9, 12, 11, 0, 0.6],
  ['dumpster', 'assets/urban/detail-dumpster-closed.json', 1.4, 9, 15, 0, 1],
  ['barrier', 'assets/urban/detail-barrier-strong-type-a.json', 1.0, 15, 7, Math.PI / 2, 1],
  ['truck', 'assets/urban/truck-green.json', 3.0, 23, 22, Math.PI / 2, 0.95],
];
function addCollider(obj, shrink) {
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj);
  const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
  const hx = (b.max.x - b.min.x) / 2 * shrink, hz = (b.max.z - b.min.z) / 2 * shrink;
  level.boxes.push({ minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz });
}
const assetsReady = Promise.all([
  ...PROPS.map(async ([name, path, h, x, z, rot, shrink]) => {
    const m = await loadModel(path, h);
    m.position.set(x, 0, z); m.rotation.y = rot; m.name = name;
    scene.add(m); loaded.push(name);
    addCollider(m, shrink);
  }),
  loadModel('assets/blaster/blaster-c.json', 0.24).then(m => {
    viewmodel = m; m.name = 'viewmodel';
    m.position.set(0.26, -0.3, -0.62);
    m.rotation.y = 0;
    vmScene.add(m); loaded.push('viewmodel');
  }),
]).then(() => { applyQuality(); return true; });
const input = new Input(canvas);
const player = new Player(level.start);

// --- États de l'interface ---
const ui = {
  title: document.getElementById('title'),
  pause: document.getElementById('pause'),
  hud: document.getElementById('hud'),
};
let state = 'title';
function setState(s) {
  state = s;
  ui.title.hidden = s !== 'title';
  ui.pause.hidden = s !== 'paused';
  ui.hud.hidden = s !== 'playing';
}
function play() {
  setState('playing');
  if (!TEST_MODE) input.lock();
}
document.getElementById('btn-new').addEventListener('click', play);
document.getElementById('btn-resume').addEventListener('click', play);
document.getElementById('btn-quit').addEventListener('click', () => setState('title'));
input.onLockChange = locked => { if (!locked && state === 'playing' && !TEST_MODE) setState('paused'); };
addEventListener('keydown', e => {
  if (e.code === 'Escape' && TEST_MODE && state === 'playing') setState('paused');
});
document.querySelectorAll('.version').forEach(el => el.textContent = 'v' + VERSION);

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = vmCamera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix(); vmCamera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize(); applyQuality();

// Boucle à pas fixe (60 Hz) pour une physique stable
const STEP = 1 / 60;
let acc = 0, last = performance.now(), fpsT = 0, frames = 0;
const fpsEl = document.getElementById('fps');
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (state === 'playing') {
    acc += dt;
    while (acc >= STEP) { player.update(STEP, input, level); acc -= STEP; }
  } else { acc = 0; input.consumeMouse(); }
  camera.position.set(player.x, player.y + PLAYER.eye, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  renderer.clear();
  renderer.render(scene, camera);
  if (viewmodel && state === 'playing') {
    const moving = Math.hypot(player.vx || 0, player.vz || 0);
    viewmodel.position.y = -0.3 + Math.sin(now / 130) * 0.012 * Math.min(1, moving);
    renderer.clearDepth();
    renderer.render(vmScene, vmCamera);
  }
  frames++; fpsT += dt;
  if (fpsT >= 0.5) {
    const fps = frames / fpsT;
    if (state === 'playing') {
      const before = scaler.ratio;
      if (scaler.update(fps) !== before) renderer.setPixelRatio(scaler.ratio);
    }
    fpsEl.textContent = Math.round(fps) + ' i/s · ' + Math.round(scaler.ratio * 100) + ' %';
    frames = 0; fpsT = 0;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setState('title');

window.__jh = { THREE, player, level, renderer, scene, camera, get state() { return state; }, assetsReady: false, loadedModels: () => [...loaded] };
assetsReady.then(() => { window.__jh.assetsReady = true; }).catch(e => console.error('Modèles : ' + e.message));

if ('serviceWorker' in navigator && !TEST_MODE && location.protocol === 'https:')
  navigator.serviceWorker.register('./sw.js').catch(() => {});
