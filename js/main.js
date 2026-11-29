import * as THREE from '../lib/three.module.js';
import { parseLevel } from './level.js';
import { Input } from './input.js';
import { Player, PLAYER } from './player.js';

export const VERSION = '0.1.0';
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
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1f2e);
scene.fog = new THREE.Fog(0x1b1f2e, 12, 40);
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 200);

function buildLevel(lvl) {
  const group = new THREE.Group();
  const c = lvl.cell, W = lvl.width * c, H = lvl.height * c, wallH = 3.2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({ color: 0x4a4f5c, roughness: 0.9, flatShading: true }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, H / 2); floor.receiveShadow = true;
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({ color: 0x2a2d38, roughness: 1 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(W / 2, wallH, H / 2);
  group.add(floor, ceil);

  // Grille au sol pour percevoir le mouvement
  const grid = new THREE.GridHelper(Math.max(W, H), Math.max(lvl.width, lvl.height), 0xf2a33a, 0x3a3f4c);
  grid.position.set(Math.max(W, H) / 2, 0.01, Math.max(W, H) / 2);
  grid.material.opacity = 0.35; grid.material.transparent = true;
  group.add(grid);

  const cells = [];
  for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++)
    if (lvl.solid[j * lvl.width + i]) cells.push([i, j]);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true });
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(c, wallH, c), wallMat, cells.length);
  const m = new THREE.Matrix4(), col = new THREE.Color();
  cells.forEach(([i, j], k) => {
    m.makeTranslation((i + 0.5) * c, wallH / 2, (j + 0.5) * c);
    walls.setMatrixAt(k, m);
    const edge = i === 0 || j === 0 || i === lvl.width - 1 || j === lvl.height - 1;
    walls.setColorAt(k, col.set(edge ? ((i + j) % 2 ? 0x6b7389 : 0x626a80) : 0xc0643a));
  });
  walls.castShadow = walls.receiveShadow = true;
  group.add(walls);

  // Quelques caisses décoratives
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.7, flatShading: true });
  [[3.5, 25], [27, 4], [26.5, 27]].forEach(([x, z]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
    b.position.set(x, 0.45, z); b.rotation.y = x; b.castShadow = b.receiveShadow = true;
    group.add(b);
  });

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
scene.add(buildLevel(level));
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
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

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
  renderer.render(scene, camera);
  frames++; fpsT += dt;
  if (fpsT >= 0.5) { fpsEl.textContent = Math.round(frames / fpsT) + ' i/s'; frames = 0; fpsT = 0; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setState('title');

window.__jh = { player, level, get state() { return state; } };

if ('serviceWorker' in navigator && !TEST_MODE && location.protocol === 'https:')
  navigator.serviceWorker.register('./sw.js').catch(() => {});
