import * as THREE from 'three';
import { loadModel } from './assets.js';
import { ResolutionScaler } from './perf.js';
import { parseLevel } from './level.js';
import { buildLevelMesh } from './levelmesh.js';
import { groundAt } from './physics.js';
import { World, KEY_NAMES } from './world.js';
import { createWorldMeshes } from './worldmesh.js';
import { setupControlsScreen } from './controls-ui.js';
import LEVEL_DEF from './levels/test-street.js';
import { Input } from './input.js';
import { Player, PLAYER } from './player.js';

export const VERSION = '0.4.1';
const TEST_MODE = new URLSearchParams(location.search).has('test');

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.autoClear = false;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x1c2236, 25, 90);
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 300);

// Ciel de nuit urbaine : dégradé dessiné sur un canevas
{
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#05060d'); gr.addColorStop(0.42, '#1a2140'); gr.addColorStop(0.5, '#5a3a4a'); gr.addColorStop(0.56, '#1c2236'); gr.addColorStop(1, '#1c2236');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const sky = new THREE.CanvasTexture(cv);
  sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace;
  scene.background = sky;
}

const texLoader = new THREE.TextureLoader();
const texCache = new Map();
function tex(name, rx = 1, ry = 1) {
  const key = name + rx + 'x' + ry;
  if (texCache.has(key)) return texCache.get(key);
  const t = texLoader.load('assets/urban/Textures/' + name);
  texCache.set(key, t);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}

function buildLevel(lvl) {
  const group = buildLevelMesh(lvl, name => tex(name));
  group.add(new THREE.HemisphereLight(0x8fa6d8, 0x2a2420, 0.75));
  const moon = new THREE.DirectionalLight(0xaabbe0, 0.6);
  moon.position.set(lvl.width * lvl.cell * 0.3, 40, -20);
  moon.target.position.set(lvl.width * lvl.cell / 2, 0, lvl.height * lvl.cell / 2);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 120 });
  group.add(moon, moon.target);
  for (const l of lvl.def.lights || []) {
    const pl = new THREE.PointLight(l.color, l.intensity, l.distance, 1.6);
    pl.position.set(l.x, l.y, l.z);
    group.add(pl);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: l.color }));
    bulb.position.copy(pl.position); group.add(bulb);
  }
  return group;
}

const level = parseLevel(LEVEL_DEF);
if (LEVEL_DEF.start) level.start = { x: (LEVEL_DEF.start[0] + 0.5) * level.cell, z: (LEVEL_DEF.start[1] + 0.5) * level.cell };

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
const world = new World(level);
const worldMeshes = createWorldMeshes(world, name => tex(name));
scene.add(worldMeshes.group);

// --- Modèles Kenney (sonde T5) ---
const vmScene = new THREE.Scene();
const vmCamera = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
vmScene.add(new THREE.HemisphereLight(0xffffff, 0x404050, 1.6));
const vmSun = new THREE.DirectionalLight(0xffffff, 1.5); vmSun.position.set(1, 2, 1); vmScene.add(vmSun);
const loaded = [];
const mixers = [];
let viewmodel = null;
// Objets du niveau : [nom, fichier, hauteur, x, z, rotation, réduction de la boîte de collision]
const PROPS = LEVEL_DEF.props || [];
function addCollider(obj, shrink) {
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj);
  const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
  const hx = (b.max.x - b.min.x) / 2 * shrink, hz = (b.max.z - b.min.z) / 2 * shrink;
  level.boxes.push({ minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz });
}
const assetsReady = Promise.all([
  ...PROPS.map(async ([name, path, h, x, z, rot, shrink, opt = {}]) => {
    const m = await loadModel(path, h, opt);
    m.position.set(x, groundAt(level, x, z, 0.01) + (opt.fly || 0), z); m.rotation.y = rot; m.name = name;
    scene.add(m); loaded.push(name);
    if (!opt.fly) addCollider(m, shrink);
    const clip = m.userData.clips.find(c => c.name === opt.anim) || m.userData.clips[0];
    if (clip) {
      const mixer = new THREE.AnimationMixer(m);
      mixer.clipAction(clip).play();
      mixer.setTime(Math.random() * clip.duration);
      mixers.push(mixer);
    }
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
player.keys = new Set();
player.y = groundAt(level, player.x, player.z, 0.35);

// --- États de l'interface ---
const ui = {
  title: document.getElementById('title'),
  pause: document.getElementById('pause'),
  controls: document.getElementById('controls'),
  hud: document.getElementById('hud'),
  msg: document.getElementById('msg'),
  keys: document.getElementById('keys'),
};
let msgTimer = 0;
function say(text) {
  ui.msg.textContent = text;
  ui.msg.classList.add('show');
  msgTimer = 2.5;
}
function refreshKeys() {
  ui.keys.replaceChildren(...[...player.keys].map(k => {
    const el = document.createElement('span');
    el.className = 'key key-' + k; el.title = 'Carte ' + (KEY_NAMES[k] || k);
    return el;
  }));
}
let state = 'title';
function setState(s) {
  state = s;
  ui.title.hidden = s !== 'title';
  ui.pause.hidden = s !== 'paused';
  ui.controls.hidden = s !== 'controls';
  ui.hud.hidden = s !== 'playing';
}
function play() {
  setState('playing');
  if (!TEST_MODE) input.lock();
}
document.getElementById('btn-new').addEventListener('click', play);
document.getElementById('btn-resume').addEventListener('click', play);
document.getElementById('btn-quit').addEventListener('click', () => setState('title'));
input.active = () => state === 'playing';
input.onAction = a => {
  if (state !== 'playing') return;
  if (a === 'use') { const m = world.use(player); if (m) say(m); }
};
let controlsFrom = 'title';
const controlsScreen = setupControlsScreen({ input, player, onBack: () => setState(controlsFrom) });
for (const [id, from] of [['btn-keys', 'title'], ['btn-keys-pause', 'paused']])
  document.getElementById(id).addEventListener('click', () => { controlsFrom = from; controlsScreen.render(); setState('controls'); });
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
    while (acc >= STEP) {
      player.update(STEP, input, level);
      for (const ev of world.update(STEP, player)) {
        if (ev.type === 'key') { say('Carte ' + (KEY_NAMES[ev.color] || ev.color) + ' ramassée.'); refreshKeys(); }
      }
      acc -= STEP;
    }
    if (msgTimer > 0 && (msgTimer -= dt) <= 0) ui.msg.classList.remove('show');
  } else { acc = 0; input.consumeMouse(); }
  for (const m of mixers) m.update(dt);
  worldMeshes.update(now / 1000);
  camera.position.set(player.x, player.y + PLAYER.eye + (player.stepOffset || 0), player.z);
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

window.__jh = { THREE, player, level, world, renderer, scene, camera, get state() { return state; }, assetsReady: false, loadedModels: () => [...loaded] };
assetsReady.then(() => { window.__jh.assetsReady = true; }).catch(e => console.error('Modèles : ' + e.message));

if ('serviceWorker' in navigator && !TEST_MODE && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  // Nouvelle version installée → rechargement automatique (une fois), hors partie en cours
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded || state === 'playing') return;
    reloaded = true; location.reload();
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}
