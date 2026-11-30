import * as THREE from 'three';
import { loadModel } from './assets.js';
import { ResolutionScaler } from './perf.js';
import { parseLevel } from './level.js';
import { buildLevelMesh } from './levelmesh.js';
import { groundAt } from './physics.js';
import { World, KEY_NAMES } from './world.js';
import { createWorldMeshes } from './worldmesh.js';
import { setupControlsScreen } from './controls-ui.js';
import { Enemy } from './enemies.js';
import { Weapons, WEAPONS, KICK } from './weapons.js';
import { hitscan, spreadDirs, aimDir } from './combat.js';
import { createFx } from './fx.js';
import { Projectiles } from './projectiles.js';
import { play as sound, unlockAudio } from './sfx.js';
import LEVEL_DEF from './levels/test-street.js';
import { Input } from './input.js';
import { Player, PLAYER } from './player.js';

export const VERSION = '0.6.0';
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
const vmFlash = new THREE.PointLight(0xffc070, 0, 3, 2); vmFlash.position.set(0.2, -0.1, -0.9); vmScene.add(vmFlash);
const loaded = [];
const VM_REST = new THREE.Vector3(0.3, -0.3, -0.62);
const muzzleSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, blending: THREE.AdditiveBlending, depthTest: false, transparent: true }));
muzzleSprite.scale.setScalar(0.35); muzzleSprite.visible = false;
// Jambe pour le coup de pied (pantalon + botte), dans la scène de l'arme
const leg = new THREE.Group();
{
  const cloth = new THREE.MeshLambertMaterial({ color: 0x3b4a6b }), boot = new THREE.MeshLambertMaterial({ color: 0x2a221c });
  const shin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.55), cloth); shin.position.z = 0.15;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.2, 0.3), boot); foot.position.set(0, 0.02, -0.22);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.32), new THREE.MeshLambertMaterial({ color: 0x111111 })); sole.position.set(0, -0.1, -0.22);
  leg.add(shin, foot, sole); leg.visible = false;
}
const mixers = [];
let viewmodel = null;
// Objets du niveau : [nom, fichier, hauteur, x, z, rotation, réduction de la boîte de collision]
const PROPS = LEVEL_DEF.props || [];
function addCollider(obj, shrink) {
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj);
  const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
  const hx = (b.max.x - b.min.x) / 2 * shrink, hz = (b.max.z - b.min.z) / 2 * shrink;
  const box = { minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz };
  level.boxes.push(box);
  return box;
}
const enemies = [];
const fx = createFx(scene);
const projectiles = new Projectiles();
// Boules de plasma : sphère lumineuse + halo additif (pool réutilisé)
const plasmaGeo = new THREE.SphereGeometry(0.11, 10, 8);
const plasmaMat = new THREE.MeshBasicMaterial({ color: 0x9dfcff });
const plasmaPool = [];
function plasmaMesh(k) {
  while (plasmaPool.length <= k) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(plasmaGeo, plasmaMat));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: fx.flashSprite, color: 0x40e0ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.setScalar(0.7); g.add(halo);
    scene.add(g); plasmaPool.push(g);
  }
  return plasmaPool[k];
}
const assetsReady = Promise.all([
  ...PROPS.map(async ([name, path, h, x, z, rot, shrink, opt = {}]) => {
    const m = await loadModel(path, h, opt);
    m.position.set(x, groundAt(level, x, z, 0.01) + (opt.fly || 0), z); m.rotation.y = rot; m.name = name;
    scene.add(m); loaded.push(name);
    const box = opt.fly ? null : addCollider(m, shrink);
    if (opt.enemy) {
      const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      enemies.push(new Enemy({ name, obj: m, clips: m.userData.clips, idle: opt.anim, health: opt.enemy.health,
        radius: Math.max(0.3, Math.min(size.x, size.z) * 0.5 * shrink), height: size.y, fly: opt.fly || 0, box,
        type: opt.enemy.type, yawOffset: opt.enemy.yawOffset ?? 0 }));
      return;
    }
    const clip = m.userData.clips.find(c => c.name === opt.anim) || m.userData.clips[0];
    if (clip) {
      const mixer = new THREE.AnimationMixer(m);
      mixer.clipAction(clip).play();
      mixer.setTime(Math.random() * clip.duration);
      mixers.push(mixer);
    }
  }),
  loadModel('assets/blaster/blaster-h.json', 0.2).then(m => {
    viewmodel = m; m.name = 'viewmodel';
    m.position.copy(VM_REST);
    vmScene.add(m); loaded.push('viewmodel');
    m.add(muzzleSprite);
    muzzleSprite.position.set(0, 0.13, -0.75);
  }),
]).then(async () => {
  applyQuality();
  // pré-compilation des shaders : évite un à-coup au premier tir
  try { await renderer.compileAsync(scene, camera); await renderer.compileAsync(vmScene, vmCamera); } catch {}
  return true;
});
vmScene.add(leg);
muzzleSprite.material.map = fx.flashSprite;
const input = new Input(canvas);
const weapons = new Weapons();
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
  ammo: document.getElementById('ammo'),
  health: document.getElementById('health'),
  hurt: document.getElementById('hurt'),
};
player.health = 100;
function refreshHealth() {
  ui.health.textContent = 'Santé ' + Math.max(0, Math.ceil(player.health));
  ui.health.classList.toggle('low', player.health <= 25);
}
function hurt(damage) {
  player.health -= damage;
  sound('hurt');
  ui.hurt.classList.remove('flash'); void ui.hurt.offsetWidth; ui.hurt.classList.add('flash');
  shake = Math.max(shake, 0.1);
  if (player.health <= 0) {   // l'écran de mort arrive en T8
    player.health = 100;
    say('Touché à mort… (écran de mort en T8)');
  }
  refreshHealth();
}
function refreshAmmo() {
  ui.ammo.textContent = `${WEAPONS[weapons.current].name} · ${weapons.ammo[weapons.current]}`;
  ui.ammo.classList.toggle('low', weapons.ammo[weapons.current] <= 5);
}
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
document.getElementById('btn-new').addEventListener('click', () => { unlockAudio(); refreshAmmo(); refreshHealth(); play(); });
document.getElementById('btn-resume').addEventListener('click', () => { unlockAudio(); play(); });
document.getElementById('btn-quit').addEventListener('click', () => setState('title'));
input.active = () => state === 'playing';
input.onAction = a => {
  if (state !== 'playing') return;
  if (a === 'use') { const m = world.use(player); if (m) say(m); }
  if (a === 'kick') kick();
  if (a === 'fire' && weapons.empty) { sound('empty'); say('Plus de cartouches !'); }
};

// --- Combat ---
let recoil = 0, kickT = -1, shake = 0, flashFrames = 0;
const eye = () => ({ x: player.x, y: player.y + PLAYER.eye, z: player.z });
function shoot() {
  const spec = WEAPONS[weapons.current], o = eye();
  sound('shotgun');
  recoil = 1; shake = 0.12; flashFrames = 2;
  const md = aimDir(player.yaw, player.pitch);
  fx.muzzle({ x: o.x + md.x * 0.8, y: o.y + md.y * 0.8 - 0.1, z: o.z + md.z * 0.8 });
  let touched = 0;
  for (const d of spreadDirs(player.yaw, player.pitch, spec.pellets, spec.spread)) {
    const h = hitscan(level, enemies, o, d, spec.range);
    if (!h) continue;
    if (h.enemy) {
      const r = h.enemy.hit(spec.damage);
      fx.sparks(h.point, null, 5, 0x8fd0ff, 3);
      if (r === 'kill') onKill(h.enemy);
      touched++;
    } else {
      fx.decal(h.point, h.normal);
      fx.sparks(h.point, h.normal, 2, 0xffc080, 2);
    }
  }
  if (touched) sound('robotHit');
  // le bruit du tir réveille les robots proches
  for (const e of enemies) if (Math.hypot(e.x - player.x, e.z - player.z) < 25) e.wake(player);
  refreshAmmo();
}
function onKill(e) {
  sound('robotDeath');
  fx.sparks({ x: e.x, y: e.y + e.height * 0.5, z: e.z }, null, 40, 0xffa040, 5);
  if (e.box) level.boxes.splice(level.boxes.indexOf(e.box), 1);
}
function kick() {
  if (!weapons.tryKick()) return;
  kickT = 0;
  sound('kick');
  const o = eye(), f = aimDir(player.yaw, 0);
  let hitSomething = false;
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = e.x - o.x, dz = e.z - o.z, dist = Math.hypot(dx, dz) - e.radius;
    if (dist > KICK.range || (dx * f.x + dz * f.z) / Math.hypot(dx, dz) < 0.6) continue;
    if (e.y > player.y + 1.2 || e.y + e.height < player.y + 0.2) continue;
    const r = e.hit(KICK.damage);
    e.wake(player);
    fx.sparks({ x: e.x - f.x * e.radius, y: player.y + 0.8, z: e.z - f.z * e.radius }, null, 8, 0xffffff, 2.5);
    if (r === 'kill') onKill(e);
    hitSomething = true;
  }
  if (!hitSomething) {
    const h = hitscan(level, [], { x: o.x, y: player.y + 0.7, z: o.z }, f, KICK.range + 0.35);
    if (h) { hitSomething = true; fx.sparks(h.point, h.normal, 4, 0xbbbbbb, 1.5); }
  }
  if (hitSomething) { sound('kickHit'); shake = 0.08; }
}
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
      weapons.update(STEP);
      if (input.action('fire') && weapons.tryFire()) shoot();
      for (const e of enemies) {
        const was = e.state;
        e.think(STEP, { lvl: level, player, projectiles, onShot: () => sound('enemyShot') });
        if (was === 'idle' && e.state !== 'idle') sound('alert');
      }
      for (const h of projectiles.update(STEP, level, player)) {
        fx.sparks(h, null, 10, 0x60e8ff, 2.5);
        if (h.type === 'player') hurt(h.damage); else sound('plasmaHit');
      }
      for (const ev of world.update(STEP, player)) {
        if (ev.type === 'key') { say('Carte ' + (KEY_NAMES[ev.color] || ev.color) + ' ramassée.'); refreshKeys(); }
      }
      acc -= STEP;
    }
    if (msgTimer > 0 && (msgTimer -= dt) <= 0) ui.msg.classList.remove('show');
  } else { acc = 0; input.consumeMouse(); }
  for (const m of mixers) m.update(dt);
  for (const e of enemies) e.update(state === 'playing' ? dt : 0, level);
  fx.update(state === 'playing' ? dt : 0);
  projectiles.list.forEach((p, k) => { const m = plasmaMesh(k); m.visible = true; m.position.set(p.x, p.y, p.z); });
  for (let k = projectiles.list.length; k < plasmaPool.length; k++) plasmaPool[k].visible = false;
  worldMeshes.update(now / 1000);
  camera.position.set(player.x, player.y + PLAYER.eye + (player.stepOffset || 0), player.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  if (shake > 0) {
    shake = Math.max(0, shake - dt);
    camera.rotation.x += (Math.random() - 0.3) * shake * 0.25;
    camera.rotation.y += (Math.random() - 0.5) * shake * 0.15;
  }
  renderer.clear();
  renderer.render(scene, camera);
  if (viewmodel && state === 'playing') {
    const moving = Math.min(1, Math.hypot(player.vx || 0, player.vz || 0) / 5);
    // recul puis mouvement de pompe
    const sinceShot = WEAPONS.shotgun.cooldown - weapons.cool;
    recoil = Math.max(0, recoil - dt * 5);
    const pump = weapons.cool > 0 && sinceShot > 0.3 && sinceShot < 0.75 ? Math.sin((sinceShot - 0.3) / 0.45 * Math.PI) : 0;
    viewmodel.position.set(VM_REST.x, VM_REST.y + Math.sin(now / 130) * 0.012 * moving - pump * 0.06, VM_REST.z + recoil * 0.14 + pump * 0.05);
    viewmodel.rotation.set(recoil * 0.35 - pump * 0.15, 0, pump * 0.2);
    const flashOn = flashFrames > 0;
    flashFrames = Math.max(0, flashFrames - 1);
    muzzleSprite.visible = flashOn; muzzleSprite.material.rotation = Math.random() * 6.28;
    vmFlash.intensity = flashOn ? 6 : 0;
    // coup de pied : la jambe surgit du bas de l'écran
    if (kickT >= 0) {
      kickT += dt;
      const k = Math.sin(Math.min(1, kickT / 0.4) * Math.PI);
      leg.visible = kickT < 0.4;
      leg.position.set(0.0, -0.8 + k * 0.52, -0.45 - k * 0.3);
      leg.rotation.set(-0.5 + k * 0.6, 0, 0);
      if (kickT >= 0.4) kickT = -1;
    }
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

window.__jh = { THREE, player, level, world, enemies, weapons, leg, projectiles, renderer, scene, camera, get state() { return state; }, assetsReady: false, loadedModels: () => [...loaded] };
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
