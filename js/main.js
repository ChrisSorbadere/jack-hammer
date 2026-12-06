import * as THREE from 'three';
import { loadModel } from './assets.js';
import { ResolutionScaler, resolutionRange, wantAntialias } from './perf.js';
import { removeBox, parseLevel } from './level.js';
import { buildLevelMesh } from './levelmesh.js';
import { groundAt } from './physics.js';
import { World, KEY_NAMES } from './world.js';
import { createWorldMeshes } from './worldmesh.js';
import { setupControlsScreen } from './controls-ui.js';
import { Enemy } from './enemies.js';
import { Weapons, WEAPONS, KICK, ORDER } from './weapons.js';
import { applyPickup, PICKUPS } from './pickups.js';
import { ROBOT_LOOT, STASH_LOOT, FRIDGE_LOOT, rollLoot, isStash } from './loot.js';
import { faceState, faceSVG, weaponSlots, tally } from './hud.js';
import { buildDecals } from './decals.js';
import { Triggers } from './triggers.js';
import { Barrel, BARREL_BLAST } from './barrels.js';
import { LightPool, asleep, Culler, bulbKind } from './sectors.js';
import { buildMirrors } from './mirrors.js';
import { findUsable, useProp } from './usables.js';
import { themeFor, zoneAt, blend } from './zones.js';
import { pickupMesh } from './pickupmesh.js';
import { lineOfSight } from './ai.js';
import { hitscan, spreadDirs, aimDir, explosionDamage } from './combat.js';
import { createFx } from './fx.js';
import { Projectiles } from './projectiles.js';
import { play as sound, unlockAudio, jetLoop, ambience, playVoice } from './sfx.js';
import { VoicePicker } from './voice.js';
import { playMusic, musicDuck } from './music.js';
import { cellAt } from './level.js';
import { newStats, applyDamage } from './stats.js';
import { CAMPAIGN, levelById, nextLevel } from './levels/index.js';
import { summary } from './summary.js';
import { resolveTexture, textureMode } from './textures.js';
const TEX_MODE = textureMode();
import { snapshot, restore, SaveSlots } from './save.js';
import { difficulty, keepEnemy, enemyHealth } from './difficulty.js';
// premier niveau : celui de la campagne ; en test automatique, la rue d'essai (ou ?level=id)
const LEVEL_DEF = levelById(new URLSearchParams(location.search).get('level') ?? '') ?? (new URLSearchParams(location.search).has('test') ? levelById('rue-essai') : null) ?? levelById(CAMPAIGN[0]);
import { Input } from './input.js';
import { Player, PLAYER } from './player.js';

export const VERSION = '0.45.0';
const TEST_MODE = new URLSearchParams(location.search).has('test');
const GOD_MODE = TEST_MODE && new URLSearchParams(location.search).has('god');   // tests : le joueur ne prend pas de dégâts

const canvas = document.getElementById('view');
// Lissage des contours : fixé à la création du rendu (changer de réglage recharge la page)
const store = k => { try { return localStorage.getItem(k); } catch { return null; } };
const AA_SETTING = store('jh-aa') ?? 'auto';
const AA = wantAntialias(AA_SETTING, store('jh-quality') === null ? 1 : +store('jh-quality'));
const renderer = new THREE.WebGLRenderer({ canvas, antialias: AA });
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
// « crack:wall.png » : la texture du mur, zébrée de fissures (mur cassable)
function crackedTexture(base) {
  const R = 512;
  const cv = document.createElement('canvas'); cv.width = cv.height = R;
  const t = new THREE.CanvasTexture(cv);
  const img = new Image();
  img.onload = () => {
    const g = cv.getContext('2d');
    g.drawImage(img, 0, 0, R, R);
    g.scale(R / 128, R / 128);
    g.strokeStyle = 'rgba(15,10,8,0.9)'; g.lineWidth = 2.5; g.lineCap = 'round';
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 5; k++) {
      let x = 64 + (rnd() - 0.5) * 20, y = 70 + (rnd() - 0.5) * 20;
      g.beginPath(); g.moveTo(x, y);
      for (let n = 0; n < 6; n++) { x += (rnd() - 0.5) * 34; y += (rnd() - 0.5) * 34; g.lineTo(x, y); }
      g.stroke();
    }
    t.needsUpdate = true;
  };
  img.src = resolveTexture(base, TEX_MODE).url;
  return t;
}
// décalques (fenêtres, vitrines, affiches) : assets/decor/<nom>
function decorTex(name) {
  const key = 'decor:' + name;
  if (texCache.has(key)) return texCache.get(key);
  const t = texLoader.load('assets/decor/' + name);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texCache.set(key, t);
  return t;
}
function tex(name, rx = 1, ry = 1) {
  const key = name + rx + 'x' + ry;
  if (texCache.has(key)) return texCache.get(key);
  const res = resolveTexture(name.startsWith('crack:') ? name.slice(6) : name, TEX_MODE);
  const t = name.startsWith('crack:') ? crackedTexture(name.slice(6)) : texLoader.load(res.url);
  texCache.set(key, t);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry * res.repeatY);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();   // sols nets même vus de loin
  return t;
}

// Lumières du niveau (à part de la géométrie, qui peut être reconstruite quand un mur saute)
const LIGHT_POOL = 6;
function placeLights(lights, p) {
  const { pool, picker } = lights.userData;
  picker.update(p).forEach((l, k) => {
    const pl = pool[k];
    if (!l) { pl.intensity = 0; return; }
    pl.position.set(l.x, l.y, l.z); pl.color.setHex(l.color); pl.intensity = l.intensity; pl.distance = l.distance;
  });
}
// Thème de la zone courante (brouillard, lumière d'ambiance) ; la distance de vue suit le brouillard
function applyTheme(g) {
  const t = g.theme, { hemi, moon } = g.lights.userData;
  scene.fog.color.setHex(t.fog[0]); scene.fog.near = t.fog[1]; scene.fog.far = t.fog[2];
  hemi.color.setHex(t.hemi[0]); hemi.groundColor.setHex(t.hemi[1]); hemi.intensity = t.hemi[2];
  moon.intensity = t.moon;
  const far = t.fog[2] + 15;
  if (Math.abs(camera.far - far) > 1) { camera.far = far; camera.updateProjectionMatrix(); }
}
function buildLights(lvl) {
  const group = new THREE.Group();
  const hemi = new THREE.HemisphereLight(0x8fa6d8, 0x2a2420, 0.75);
  group.add(hemi);
  const moon = new THREE.DirectionalLight(0xaabbe0, 0.6);
  moon.position.set(lvl.width * lvl.cell * 0.3, 40, -20);
  moon.target.position.set(lvl.width * lvl.cell / 2, 0, lvl.height * lvl.cell / 2);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 120 });
  group.add(moon, moon.target);
  // réserve fixe de lumières ponctuelles, placées près du joueur (voir sectors.js)
  const pool = [];
  for (let k = 0; k < LIGHT_POOL; k++) {
    const pl = new THREE.PointLight(0xffffff, 0, 10, 1.6);
    group.add(pl); pool.push(pl);
  }
  group.userData.pool = pool;
  group.userData.hemi = hemi; group.userData.moon = moon;
  group.userData.picker = new LightPool(lvl.def.lights || [], LIGHT_POOL);
  for (const l of lvl.def.lights || []) {
    const cell = cellAt(lvl, Math.floor(l.x / lvl.cell), Math.floor(l.z / lvl.cell));
    const kind = bulbKind(l, cell);
    const glow = new THREE.Color(l.color).lerp(new THREE.Color(0xffffff), 0.55);
    if (kind === 'ceiling') {          // plafonnier : dalle lumineuse sous le plafond, dans son cadre
      const lamp = new THREE.Group();
      lamp.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.8), new THREE.MeshLambertMaterial({ color: 0x9a9ea6 })));
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.02, 0.66), new THREE.MeshBasicMaterial({ color: glow }));
      panel.position.y = -0.03; lamp.add(panel);
      lamp.position.set(l.x, cell.baseCeil - 0.03, l.z); group.add(lamp);
    } else if (kind === 'bulb') {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: glow }));
      bulb.position.set(l.x, l.y, l.z); group.add(bulb);
    }
  }
  return group;
}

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
// Résolution fixe choisie dans les options (0 = automatique)
let fixedRes = 0;
try { const r = +localStorage.getItem('jh-res'); if ([0.5, 0.6, 0.75, 1].includes(r)) fixedRes = r; } catch {}
function applyQuality() {
  const q = QUALITIES[quality];
  scaler.setRange(...resolutionRange(q, fixedRes, devicePixelRatio));
  renderer.setPixelRatio(scaler.ratio);
  renderer.shadowMap.enabled = q.shadows;
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  qualityBtn.textContent = 'Qualité : ' + q.name;
  resize?.();
}
const texBtn = document.getElementById('btn-tex');
texBtn.textContent = 'Textures : ' + (TEX_MODE === 'real' ? 'réalistes' : 'dessinées');
texBtn.addEventListener('click', () => {
  try { localStorage.setItem('jh-tex', TEX_MODE === 'real' ? 'kenney' : 'real'); } catch {}
  location.reload();
});
const resSel = document.getElementById('res');
resSel.value = String(fixedRes);
resSel.addEventListener('change', () => {
  fixedRes = +resSel.value;
  try { localStorage.setItem('jh-res', fixedRes); } catch {}
  applyQuality();
});
qualityBtn.addEventListener('click', () => {
  quality = (quality + 1) % 3;
  try { localStorage.setItem('jh-quality', quality); } catch {}
  if (wantAntialias(AA_SETTING, quality) !== AA) { location.reload(); return; }   // le lissage change : nouveau rendu
  applyQuality();
});
const aaSel = document.getElementById('aa'), aaNote = document.getElementById('aa-note');
aaSel.value = AA_SETTING;
aaSel.addEventListener('change', () => {
  try { localStorage.setItem('jh-aa', aaSel.value); } catch {}
  if (wantAntialias(aaSel.value, quality) === AA) { aaNote.hidden = true; return; }
  if (state === 'controls' && controlsFrom === 'title') location.reload();
  else aaNote.hidden = false;                         // en pleine partie : au prochain lancement
});

// --- Arme en main (scène à part, dessinée par-dessus) ---
const vmScene = new THREE.Scene();
const vmCamera = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
vmScene.add(new THREE.HemisphereLight(0xffffff, 0x404050, 1.6));
const vmSun = new THREE.DirectionalLight(0xffffff, 1.5); vmSun.position.set(1, 2, 1); vmScene.add(vmSun);
const vmFlash = new THREE.PointLight(0xffc070, 0, 3, 2); vmFlash.position.set(0.2, -0.1, -0.9); vmScene.add(vmFlash);
// Armes en main : modèle, taille, position de repos, bout du canon, recul
const VMS = {
  shotgun: { path: 'assets/guns/ithaca.json', h: 0.17, rest: [0.22, -0.27, -0.5], muzzle: [0, 0.1, -1.0], recoil: 1 },
  machinegun: { path: 'assets/guns/rifle.json', h: 0.17, rest: [0.27, -0.31, -0.48], muzzle: [0, 0.1, -0.6], recoil: 0.3 },
  rocket: { path: 'assets/guns/rpg.json', h: 0.13, rotY: -Math.PI / 2, rest: [0.3, -0.27, -0.38], muzzle: [0, 0.05, -0.85], recoil: 1.4 },
};
const vmModels = {};
const VM_REST = new THREE.Vector3(0.3, -0.3, -0.62);
const muzzleSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, blending: THREE.AdditiveBlending, depthTest: false, transparent: true }));
muzzleSprite.scale.setScalar(0.35); muzzleSprite.visible = false;
// Jambe pour le coup de pied (pantalon + botte)
const leg = new THREE.Group();
{
  const cloth = new THREE.MeshLambertMaterial({ color: 0x3b4a6b }), boot = new THREE.MeshLambertMaterial({ color: 0x2a221c });
  const shin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.55), cloth); shin.position.z = 0.15;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.2, 0.3), boot); foot.position.set(0, 0.02, -0.22);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.32), new THREE.MeshLambertMaterial({ color: 0x111111 })); sole.position.set(0, -0.1, -0.22);
  leg.add(shin, foot, sole); leg.visible = false;
}
vmScene.add(leg);
let viewmodel = null, vmId = null;
const loaded = [];
function showViewmodel(id) {
  if (vmId === id || !vmModels[id]) return;
  for (const [k, m] of Object.entries(vmModels)) m.visible = k === id;
  viewmodel = vmModels[id]; vmId = id;
  VM_REST.fromArray(VMS[id].rest);
  viewmodel.add(muzzleSprite);
  muzzleSprite.position.fromArray(VMS[id].muzzle);
}
// Roquettes en vol (pool) : corps + flamme
const rocketPool = [];
function rocketMesh(k) {
  while (rocketPool.length <= k) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), new THREE.MeshLambertMaterial({ color: 0x8a9a6a }));
    body.rotation.x = Math.PI / 2; g.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 8), new THREE.MeshLambertMaterial({ color: 0xc04030 }));
    tip.rotation.x = -Math.PI / 2; tip.position.z = -0.29; g.add(tip);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, color: 0xffa040, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    flame.scale.setScalar(0.5); flame.position.z = 0.3; g.add(flame);
    g.userData.flame = flame;
    scene.add(g); rocketPool.push(g);
  }
  return rocketPool[k];
}

// Effets partagés entre niveaux
const fx = createFx(scene);
muzzleSprite.material.map = fx.flashSprite;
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

// --- Partie en cours : tout ce qui dépend du niveau (recréé à chaque (re)chargement) ---
const input = new Input(canvas);
let G = null;                 // { def, level, world, worldMeshes, enemies, projectiles, mixers, group }
let player = null, weapons = null, stats = null;
let cullAll = false;          // masquage : tout retester à la prochaine image (téléporteur, chargement)

// blocksRay : objet du décor qui arrête la vue et les tirs (pas les robots ni les caisses explosives, visés à part)
function addCollider(level, obj, shrink, blocksRay = false) {
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj);
  const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
  const hx = (b.max.x - b.min.x) / 2 * shrink, hz = (b.max.z - b.min.z) / 2 * shrink;
  const box = { minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz, minY: b.min.y, maxY: b.min.y + (b.max.y - b.min.y) * shrink, blocksRay };
  level.boxes.push(box);
  return box;
}

// carry : santé, armure, armes et jetpack conservés d'un niveau au suivant
async function loadLevel(def, diff = 'normal', carry = null) {
  const D = difficulty(diff);
  if (G) {
    scene.remove(G.group);
    G.levelMesh.traverse(o => { o.geometry?.dispose(); });
    G.mirrors.dispose();
  }
  const level = parseLevel(def);
  if (def.start) level.start = { x: (def.start[0] + 0.5) * level.cell, z: (def.start[1] + 0.5) * level.cell };
  const group = new THREE.Group();
  const levelMesh = buildLevelMesh(level, name => tex(name));
  const lights = buildLights(level);
  const decalGroup = buildDecals(def.decals, level.cell, decorTex, (x, z) => groundAt(level, x, z, 0.01));
  group.add(levelMesh, lights, decalGroup);
  const world = new World(level);
  const worldMeshes = createWorldMeshes(world, name => tex(name), TEX_MODE === 'real');
  group.add(worldMeshes.group);
  const g = { def, level, world, worldMeshes, enemies: [], projectiles: new Projectiles(), mixers: [], group, levelMesh, pickups: [],
    triggers: new Triggers(def.triggers, level.cell), barrels: [], blasts: [], lights, lightT: 0, time: 0, kills: 0, difficulty: D.id, usables: [],
    culler: new Culler() };
  // masquage par les murs : chaque objet est rangé dans un support qu'on cache quand l'œil ne le voit pas
  const cullable = (m, r, h) => {
    const holder = new THREE.Group();
    holder.add(m); group.add(holder);
    if (r === undefined) { const sz = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); r = Math.max(sz.x, sz.z) / 2; h = sz.y; }
    g.culler.add(holder, m, r, Math.max(0.3, h));
  };
  g.cullable = cullable;
  // décoration intérieure : chaque décalque masqué derrière les murs, comme les meubles
  for (const m of [...decalGroup.children]) if (m.userData.cull) {
    const holder = new THREE.Group(), c = m.userData.cull;
    holder.add(m); group.add(holder);
    g.culler.add(holder, c, c.r, Math.max(0.3, c.h));
  }
  placeLights(lights, { x: level.start.x, z: level.start.z });
  g.mirrors = buildMirrors(def.mirrors, (x, z) => groundAt(level, x, z, 0.01), quality >= 1 ? 512 : 256);
  group.add(g.mirrors.group);
  g.theme = themeFor(def, zoneAt(level, level.start.x, level.start.z));
  applyTheme(g);
  await Promise.all((def.barrels || []).map(async ({ x, z }) => {
    const m = await loadModel('assets/props/barrel1.json', 1.1, {});
    m.position.set(x, groundAt(level, x, z, 0.01), z); m.rotation.y = Math.random() * 6;
    cullable(m, 0.5, 1.1);
    const box = addCollider(level, m, 0.9); box.top = box.maxY;
    g.barrels.push(new Barrel({ x, z, y: m.position.y, obj: m, box }));
  }));
  await Promise.all((def.pickups || []).map(async ({ type, x, z }) => {
    const mesh = await pickupMesh(type);
    const y = groundAt(level, x, z, 0.01);
    mesh.position.set(x, y, z);
    cullable(mesh, 0.4, 0.8);
    g.pickups.push({ type, x, z, y, mesh, taken: false, phase: Math.random() * 6 });
  }));
  await Promise.all((def.props || []).map(async ([name, path, h, x, z, rot, shrink, opt = {}]) => {
    if (opt.enemy && !keepEnemy(opt.enemy, D.id)) return;     // robot réservé aux difficultés plus élevées
    const m = await loadModel(path, h, opt);
    m.position.set(x, groundAt(level, x, z, 0.01) + (opt.fly || 0), z); m.rotation.y = rot; m.name = name;
    m.updateMatrixWorld(true);
    cullable(m);
    if (!loaded.includes(name)) loaded.push(name);
    const box = opt.fly ? null : addCollider(level, m, shrink, !opt.enemy);
    if (box && !opt.enemy) box.top = box.maxY;          // T26 : on peut monter dessus (en sautant s'il le faut)
    // meubles à portes (frigos, placards, meuble télé) : E les ouvre ; pivot sur la charnière de chaque porte (T27)
    const doors = [];
    if (!opt.enemy) m.traverse(o => { if (o !== m && /^door/i.test(o.name)) doors.push(o); });
    if (doors.length) g.usables.push({ x, z, obj: m, use: { doors: true, loot: /fridge/i.test(path) ? 'fridge' : 'stash', ...opt.use }, uses: 0, last: -99,
      on: false, searched: false, path, h, rot, opt, t: 0, doorNodes: doors.map(o => ({ o, angle: hingeSide(o) * 1.75 })) });
    else if (opt.use) g.usables.push({ x, z, obj: m, use: opt.use, uses: 0, last: -99, on: false });
    else if (!opt.enemy && isStash(path)) g.usables.push({ x, z, obj: m, use: { stash: true }, uses: 0, last: -99, searched: false, path, h, rot, opt });
    if (opt.enemy) {
      const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      g.enemies.push(new Enemy({ name, obj: m, clips: m.userData.clips, idle: opt.anim, health: enemyHealth(opt.enemy.health, D.id),
        radius: Math.max(0.3, Math.min(size.x, size.z) * 0.5 * shrink), height: size.y, fly: opt.fly || 0, box,
        type: opt.enemy.type, yawOffset: opt.enemy.yawOffset ?? 0, group: opt.enemy.group, hidden: !!opt.enemy.hidden }));
      if (opt.enemy.hidden) removeBox(level, box);
      const T = g.enemies[g.enemies.length - 1].type;
      if (T) { T.reaction *= D.reaction; for (const k of ['fireRate', 'biteRate']) if (T[k]) T[k] *= D.fire; }
      return;
    }
    const clip = m.userData.clips.find(c => c.name === opt.anim) || m.userData.clips[0];
    if (clip) {
      const mixer = new THREE.AnimationMixer(m);
      mixer.clipAction(clip).play();
      mixer.setTime(Math.random() * clip.duration);
      g.mixers.push(mixer);
    }
  }));
  scene.add(group);
  fx.setFloor((x, z) => groundAt(level, x, z, 0.05));
  g.fresh = true;
  G = g;
  // joueur neuf au point de départ
  player = new Player(level.start);
  player.yaw = def.start?.[2] ?? 0;     // orientation de départ (3e valeur de def.start)
  player.keys = new Set();
  player.y = groundAt(level, player.x, player.z, 0.35);
  controlsScreen?.applyMouse(player);
  weapons = new Weapons();
  stats = newStats();
  if (carry) {
    stats.health = carry.health; stats.armor = carry.armor;
    weapons.owned = new Set(carry.owned); Object.assign(weapons.ammo, carry.ammo); weapons.current = carry.current;
    player.jetpack = { owned: carry.jetpack.owned, active: false, fuel: carry.jetpack.fuel };
  }
  g.total = g.enemies.length;
  showViewmodel(weapons.current);
  deathT = -1; recoil = 0; kickT = -1; shake = 0;
  refreshHud();
  Object.assign(window.__jh, { player, level, world, enemies: g.enemies, weapons, projectiles: g.projectiles, stats, pickups: g.pickups, triggers: g.triggers, barrels: g.barrels });
  return g;
}

// --- Interface ---
const ui = {
  title: document.getElementById('title'),
  pause: document.getElementById('pause'),
  controls: document.getElementById('controls'),
  dead: document.getElementById('dead'),
  slots: document.getElementById('slots'),
  summary: document.getElementById('summary'),
  victory: document.getElementById('victory'),
  credits: document.getElementById('credits'),
  difficulty: document.getElementById('difficulty'),
  hud: document.getElementById('hud'),
  msg: document.getElementById('msg'),
  keys: document.getElementById('keys'),
  health: document.querySelector('#st-health b'),
  healthBox: document.getElementById('st-health'),
  armor: document.querySelector('#st-armor b'),
  armorBox: document.getElementById('st-armor'),
  ammo: document.querySelector('#st-ammo b'),
  ammoBox: document.getElementById('st-ammo'),
  weapon: document.querySelector('#st-ammo .lab'),
  jet: document.getElementById('st-jet'),
  jetVal: document.querySelector('#st-jet b'),
  hurt: document.getElementById('hurt'),
  face: document.getElementById('face'),
  arms: document.getElementById('arms'),
  tKills: document.getElementById('t-kills'),
  tSecrets: document.getElementById('t-secrets'),
  loading: document.getElementById('loading'),
};
function refreshHud() {
  if (!stats) return;
  ui.health.textContent = Math.ceil(stats.health);
  ui.healthBox.classList.toggle('low', stats.health <= 25);
  ui.armor.textContent = Math.ceil(stats.armor);
  ui.armorBox.classList.toggle('none', stats.armor <= 0);
  ui.weapon.textContent = WEAPONS[weapons.current].name;
  ui.ammo.textContent = weapons.ammo[weapons.current];
  ui.ammoBox.classList.toggle('low', weapons.ammo[weapons.current] <= 5);
  refreshJet();
  refreshKeys();
  refreshFace();
  refreshArms();
  refreshTally();
}
function refreshJet() {
  const j = player.jetpack;
  ui.jet.hidden = !j.owned;
  ui.jetVal.textContent = Math.ceil(j.fuel) + ' %';
  ui.jet.style.setProperty('--fuel', Math.max(0, Math.min(100, j.fuel)) + '%');
  ui.jet.classList.toggle('on', j.active);
}
// Barre d'état : visage de Jack (portraits de Chris s'ils sont listés dans assets/hud/index.json, sinon dessin provisoire)
let faceImgs = null, faceShown = 0;
fetch('assets/hud/index.json').then(r => r.ok ? r.json() : null).then(d => {
  if (d?.faces?.length === 5) { faceImgs = d.faces.map(f => 'assets/hud/' + f); faceShown = 0; refreshFace(); }
}).catch(() => {});
function refreshFace() {
  const st = faceState(deathT >= 0 ? 0 : stats.health);
  if (st === faceShown) return;
  faceShown = st;
  ui.face.innerHTML = faceImgs ? `<img src="${faceImgs[st - 1]}" alt="">` : faceSVG(st);
}
function ouch() { ui.face.classList.remove('ouch'); void ui.face.offsetWidth; ui.face.classList.add('ouch'); }
const ARM_NAMES = { shotgun: 'Fusil', machinegun: 'Mitrailleuse', rocket: 'Roquettes' };
function refreshArms() {
  ui.arms.innerHTML = weaponSlots(weapons).map(w => `<li class="${w.owned ? 'owned' : ''}${w.current ? ' current' : ''}"><span>${w.slot}</span><span>${ARM_NAMES[w.id]}</span><b>${w.owned ? w.ammo : '–'}</b></li>`).join('');
}
function refreshTally() {
  const t = tally(G);
  ui.tKills.textContent = `${t.kills} / ${t.total}`;
  ui.tSecrets.textContent = `${t.secrets} / ${t.secretsTotal}`;
}
let msgTimer = 0;
// Répliques de Jack : sous-titre (anglais) + voix si le fichier existe
const voice = new VoicePicker();
let subT = 0;
const subEl = document.getElementById('subtitle');
function speak(event) {
  const line = voice.pick(event, performance.now() / 1000);
  if (!line) return null;
  subEl.textContent = line.text; subEl.classList.add('show'); subT = 3;
  playVoice(line.id).then(d => { if (d) subT = Math.max(subT, d + 0.4); });
  return line;
}
function say(text, time = 2.5) {
  ui.msg.textContent = text;
  ui.msg.classList.add('show');
  msgTimer = time;
}
function refreshKeys() {
  // trois emplacements : la carte allumée quand on l'a, un creux sinon
  ui.keys.replaceChildren(...['red', 'blue', 'yellow'].map(k => {
    const el = document.createElement('span');
    const has = player?.keys?.has(k);
    el.className = has ? 'key key-' + k : 'keyslot';
    el.title = (has ? 'Carte ' : 'Pas de carte ') + (KEY_NAMES[k] || k);
    return el;
  }));
}
function hurt(damage) {
  if (state !== 'playing' || GOD_MODE) return;
  const before = stats.health;
  const r = applyDamage(stats, damage * difficulty(G.difficulty).damage);
  if (!r.dead && before >= 25 && stats.health < 25) speak('lowHealth');
  sound('hurt');
  ui.hurt.classList.remove('flash'); void ui.hurt.offsetWidth; ui.hurt.classList.add('flash');
  shake = Math.max(shake, 0.1);
  ouch();
  refreshHud();
  if (r.dead) die();
}

let state = 'title';
function setState(s) {
  state = s;
  ui.title.hidden = s !== 'title';
  ui.pause.hidden = s !== 'paused';
  ui.controls.hidden = s !== 'controls';
  ui.dead.hidden = s !== 'deadmenu';
  ui.slots.hidden = s !== 'slots';
  ui.summary.hidden = s !== 'summary';
  ui.victory.hidden = s !== 'victory';
  ui.credits.hidden = s !== 'credits';
  ui.difficulty.hidden = s !== 'difficulty';
  if (s === 'deadmenu') document.getElementById('btn-dead-last').hidden = !saves.latest();
  if (s === 'title') playMusic('title');
  else if (s === 'victory') playMusic('victory');
  else if (s === 'playing') playMusic(G?.def.music ?? null);
  musicDuck(s !== 'playing' && s !== 'title' && s !== 'victory' && !(s === 'controls' && controlsFrom === 'title'));
  ui.hud.hidden = !(s === 'playing' || s === 'dying');
  document.body.classList.toggle('dying', s === 'dying' || s === 'deadmenu');
}
function play() {
  setState('playing');
  if (!TEST_MODE) input.lock();
}
let busy = false;
async function startLevel(diff = G?.difficulty ?? 'normal') {
  if (busy) return;
  if (G?.fresh && G.difficulty === diff) { G.fresh = false; play(); speak('start'); return; }   // niveau déjà prêt et jamais joué
  busy = true;
  ui.loading.hidden = false;
  try { await loadLevel(LEVEL_DEF, diff); } finally { ui.loading.hidden = true; busy = false; }
  play();
  speak('start');
}

// Mort : la caméra tombe, puis l'écran de mort
let deathT = -1;
// Répliques de Jack (en anglais, comme prévu au cahier des charges)
const DEATH_LINES = ['Damn. Those tin cans got lucky.', "I'll be back. With a bigger gun.", 'Note to self: dodge the glowing balls.'];
function die() {
  setState('dying');
  deathT = 0;
  refreshFace();
  sound('death');
  if (document.pointerLockElement) document.exitPointerLock();
  ui.dead.querySelector('.tagline').textContent = speak('death')?.text ?? DEATH_LINES[0];
}

// Nouvelle partie : choix de la difficulté (en test automatique, Normal directement sauf avec ?choose)
document.getElementById('btn-new').addEventListener('click', () => {
  if (TEST_MODE && !new URLSearchParams(location.search).has('choose')) { unlockAudio(); startLevel('normal'); return; }
  setState('difficulty');
  document.querySelector('#difficulty [data-diff="normal"]').focus();
});
document.querySelectorAll('#difficulty [data-diff]').forEach(b => b.addEventListener('click', () => { unlockAudio(); startLevel(b.dataset.diff); }));
document.getElementById('btn-diff-back').addEventListener('click', () => setState('title'));
document.getElementById('btn-resume').addEventListener('click', () => { unlockAudio(); play(); });
document.getElementById('btn-quit').addEventListener('click', () => setState('title'));
document.getElementById('btn-retry').addEventListener('click', () => { unlockAudio(); startLevel(); });
document.getElementById('btn-dead-menu').addEventListener('click', () => setState('title'));
input.active = () => state === 'playing';
input.onAction = a => {
  if (state !== 'playing') return;
  if (a === 'use') {
    const u = findUsable(G.usables, player);
    if (u) { useThing(u); return; }
    const m = G.world.use(player);
    if (m) { say(m); sound('empty'); }
    if (G.world.lastUsed === 'switch') sound('use');
    if (G.world.lastUsed === 'secret') sound('slide');
  }
  if (a === 'kick') kick();
  if (a === 'quicksave') { saveTo('quick'); say('Sauvegarde rapide.'); }
  if (a === 'quickload') { const d = saves.read('quick'); if (d) loadSave(d); else say('Pas de sauvegarde rapide.'); }
  if (a === 'jetpack') {
    const r = player.toggleJetpack();
    if (r === 'none') say('Tu n\'as pas de jetpack.');
    else if (r === 'empty') say('Jetpack à sec !');
    else { sound(r === 'on' ? 'jetOn' : 'jetOff'); if (r === 'on') speak('jetpack'); }
    refreshJet();
  }
  if (a === 'fire' && weapons.empty) { sound('empty'); say(weapons.current === 'rocket' ? 'Plus de roquettes !' : 'Plus de munitions !'); }
  const slot = { weapon1: 'shotgun', weapon2: 'machinegun', weapon3: 'rocket' }[a];
  if (slot) {
    if (weapons.select(slot)) { sound('switch'); refreshHud(); } else say('Tu n\'as pas encore cette arme.');
  }
  if (a === 'nextWeapon' || a === 'prevWeapon') {
    const before = weapons.current;
    if (weapons.cycle(a === 'nextWeapon' ? 1 : -1) !== before) { sound('switch'); refreshHud(); }
  }
};

// Objet du décor utilisé (distributeur, lavabo, écran…)
function useThing(u) {
  const r = useProp(u, stats, performance.now() / 1000);
  if (!r) return;
  if (r.doors) {
    sound(r.opened ? 'door' : 'doorClose', { volume: 0.6 });
    if (r.healed > 0) refreshHud();
    if (r.first) {
      const type = rollLoot(u.use.loot === 'fridge' ? FRIDGE_LOOT : STASH_LOOT, lootCtx());
      if (type) { spawnPickup(type, ...lootSpot(u)); say('Trouvé : ' + PICKUPS[type].label.toLowerCase() + ' !'); }
      else if (!r.say) say('Vide.');
    }
    if (r.say) say(r.say + (r.healed > 0 ? ` (+${r.healed} santé)` : ''));
    return;
  }
  if (r.stash) {                                    // poubelle, carton, benne : fouillée
    openStash(u);
    const type = rollLoot(STASH_LOOT, lootCtx());
    sound('use');
    if (!type) { say('Rien d\'intéressant.'); return; }
    spawnPickup(type, ...lootSpot(u));
    say('Trouvé : ' + PICKUPS[type].label.toLowerCase() + ' !');
    return;
  }
  if (r.screen) {
    sound('switch');
    u.obj.traverse(o => {
      if (!o.isMesh) return;
      o.userData.emissive0 ??= o.material.emissive.getHex();
      o.material.emissive.setHex(u.on ? (u.use.glow ?? 0x4070a0) : o.userData.emissive0);
    });
    return;
  }
  if (r.sound) { sound(r.sound); if (r.say) say(r.say); return; }
  if (r.healed > 0) { sound(u.use.sound ?? 'pickup'); refreshHud(); }
  else sound('empty');
  if (r.say) say(r.say + (r.healed > 0 ? ` (+${r.healed} santé)` : ''));
}

// --- Fin de niveau ---
const WIN_LINES = ['Another day, another scrapyard.', 'That was the warm-up, right?', 'Somebody call a recycling truck.'];
function fillTally(el) {
  el.replaceChildren();
  const rows = summary({ time: G.time, kills: G.kills, total: G.total, secretsFound: G.world.secrets.filter(s => s.found).length, secretsTotal: G.world.secrets.length });
  for (const [k, v] of rows) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    el.append(dt, dd);
  }
}
function finishLevel() {
  if (state !== 'playing') return;
  if (document.pointerLockElement) document.exitPointerLock();
  sound('secret');
  const next = nextLevel(G.def.id);
  if (!next) { speak('exit'); sound('fireworks'); fillTally(ui.victory.querySelector('.tally')); setState('victory'); return; }
  ui.summary.querySelector('#summary-title').textContent = G.def.name + ' : terminé';
  ui.summary.querySelector('.tagline').textContent = '« ' + (speak('exit')?.text ?? WIN_LINES[0]) + ' »';
  fillTally(ui.summary.querySelector('.tally'));
  setState('summary');
}
document.getElementById('btn-continue').addEventListener('click', async () => {
  const next = nextLevel(G.def.id);
  if (!next || busy) return;
  const carry = { health: stats.health, armor: stats.armor, owned: [...weapons.owned], ammo: { ...weapons.ammo }, current: weapons.current,
    jetpack: { owned: player.jetpack.owned, fuel: player.jetpack.fuel } };
  busy = true; ui.loading.hidden = false;
  try { await loadLevel(next, G.difficulty, carry); } finally { ui.loading.hidden = true; busy = false; }
  G.fresh = false;
  saveTo('quick');            // sauvegarde automatique au début de chaque niveau
  play();
  say(G.def.name, 3);
  speak('start');
});
document.getElementById('btn-victory-menu').addEventListener('click', () => setState('title'));
document.getElementById('btn-credits').addEventListener('click', () => setState('credits'));
document.getElementById('btn-credits-back').addEventListener('click', () => setState('title'));

// --- Sauvegarde ---
const saves = new SaveSlots();
const SLOT_NAMES = { quick: 'Sauvegarde rapide' };
function saveTo(slot) {
  saves.write(slot, snapshot({ ...G, player, stats, weapons }), G.def.name);
}
async function loadSave(d) {
  const def = levelById(d.level);
  if (!def || busy) return false;
  busy = true;
  ui.loading.hidden = false;
  try {
    await loadLevel(def, d.difficulty);
    restore({ ...G, player, stats, weapons, enemies: G.enemies }, d, {
      killEnemy: e => { e.dead = true; e.health = 0; e.obj.visible = false; removeBox(G.level, e.box); },
      revealEnemy: e => e.reveal(G.level, player),
      spawnPickup: (t, x, z) => spawnPickup(t, x, z),
      searched: u => openStash(u),
      wakeEnemy: e => e.wake(player),
    });
    G.time = d.time; G.kills = d.kills; G.difficulty = d.difficulty;
    for (const e of G.enemies) if (!e.dead && !e.hidden) e.syncBox(G.level);
    G.fresh = false;
    if (G.world.changes.length) rebuildLevelMesh();
    G.world.apply();
    G.worldMeshes.update?.(0);
    showViewmodel(weapons.current);
    refreshHud(); refreshKeys(); refreshJet();
    placeLights(G.lights, player);
    G.theme = themeFor(G.def, zoneAt(G.level, player.x, player.z)); applyTheme(G);
  } finally { ui.loading.hidden = true; busy = false; }
  play();
  say('Partie chargée.');
  cullAll = true;
  return true;
}
let slotsMode = 'load', slotsFrom = 'title';
function openSlots(mode, from) {
  slotsMode = mode; slotsFrom = from;
  document.getElementById('slots-title').textContent = mode === 'save' ? 'Sauvegarder' : 'Charger';
  const list = document.getElementById('slot-list');
  list.replaceChildren();
  for (const x of saves.list()) {
    if (mode === 'save' && x.slot === 'quick') continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.slot = x.slot;
    const name = document.createElement('span');
    name.textContent = (SLOT_NAMES[x.slot] ?? 'Emplacement ' + x.slot) + (x.empty ? ' — vide' : ' — ' + x.label);
    btn.append(name);
    if (!x.empty) {
      const when = document.createElement('span');
      when.className = 'when';
      when.textContent = new Date(x.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) + ' · santé ' + Math.ceil(x.health ?? 0);
      btn.append(when);
    }
    btn.disabled = mode === 'load' && x.empty;
    btn.addEventListener('click', async () => {
      if (mode === 'save') { saveTo(x.slot); setState(slotsFrom); say('Partie sauvegardée.'); }
      else { unlockAudio(); const d = saves.read(x.slot); if (d) await loadSave(d); }
    });
    list.append(btn);
  }
  setState('slots');
}
document.getElementById('btn-load').addEventListener('click', () => openSlots('load', 'title'));
document.getElementById('btn-load-pause').addEventListener('click', () => openSlots('load', 'paused'));
document.getElementById('btn-load-dead').addEventListener('click', () => openSlots('load', 'deadmenu'));
document.getElementById('btn-save').addEventListener('click', () => openSlots('save', 'paused'));
document.getElementById('btn-slots-back').addEventListener('click', () => setState(slotsFrom));
document.getElementById('btn-dead-last').addEventListener('click', () => { unlockAudio(); const l = saves.latest(); if (l) loadSave(saves.read(l.slot)); });

// --- Combat ---
let recoil = 0, kickT = -1, shake = 0, flashFrames = 0;
const eye = () => ({ x: player.x, y: player.y + (player.eye ?? PLAYER.eye), z: player.z });
function shoot() {
  const id = weapons.current, spec = WEAPONS[id], o = eye();
  sound(id === 'shotgun' ? 'shotgun' : id === 'machinegun' ? 'mg' : 'rocket');
  recoil = VMS[id].recoil; shake = id === 'machinegun' ? 0.04 : 0.12; flashFrames = 2;
  const md = aimDir(player.yaw, player.pitch);
  fx.muzzle({ x: o.x + md.x * 0.8, y: o.y + md.y * 0.8 - 0.1, z: o.z + md.z * 0.8 });
  for (const e of G.enemies) if (Math.hypot(e.x - player.x, e.z - player.z) < 25) e.wake(player);
  if (spec.kind === 'rocket') {
    // la roquette part légèrement à droite et sous l'œil, vers le point visé
    const r = { x: o.x + md.x * 0.5 + Math.cos(player.yaw) * 0.15, y: o.y - 0.15 + md.y * 0.5, z: o.z + md.z * 0.5 - Math.sin(player.yaw) * 0.15 };
    G.projectiles.spawn(r, md, spec.speed, spec.damage, { owner: 'player', kind: 'rocket', life: 5 });
    refreshHud();
    return;
  }
  let touched = 0, wallHit = false;
  const targets = G.enemies.concat(G.barrels);
  for (const d of spreadDirs(player.yaw, player.pitch, spec.pellets, spec.spread)) {
    const h = hitscan(G.level, targets, o, d, spec.range);
    if (!h) continue;
    if (h.enemy?.isBarrel) {
      if (h.enemy.hit(spec.damage) === 'kill') blastBarrel(h.enemy, 0.05);
      fx.sparks(h.point, null, 4, 0xffc080, 2);
      wallHit = true;
    } else if (h.enemy) {
      const r = h.enemy.hit(spec.damage);
      fx.sparks(h.point, null, 5, 0x8fd0ff, 3);
      if (r === 'kill') onKill(h.enemy);
      touched++;
    } else {
      fx.decal(h.point, h.normal);
      fx.sparks(h.point, h.normal, 2, 0xffc080, 2);
      wallHit = true;
      if (G.world.shootSwitch(h.point)) sound('switch');     // interrupteur à abattre
    }
  }
  if (touched) sound('robotHit');
  if (wallHit) sound('wall', { delay: 0.05 });
  refreshHud();
}
// Caisse détruite : elle explose un court instant après (réaction en chaîne)
function blastBarrel(b, delay = BARREL_BLAST.chain) {
  if (G.blasts.some(x => x.b === b)) return;
  G.blasts.push({ b, t: delay });
}
function explode(p, spec = WEAPONS.rocket, selfFactor = 0.5) {
  sound('explosion');
  if (G.world.shootSwitch(p, 1.5)) sound('switch');
  fx.sparks(p, null, 70, 0xffa030, 7);
  fx.sparks(p, null, 30, 0xffe0a0, 4);
  fx.blast(p);
  for (const b of G.barrels) {
    if (b.dead) continue;
    const c = { x: b.x, y: b.y + b.height / 2, z: b.z };
    const dmg = explosionDamage(Math.max(0, Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) - b.radius), spec.radius, spec.damage);
    if (dmg > 0 && lineOfSight(G.level, p, c) && b.hit(dmg) === 'kill') blastBarrel(b);
  }
  for (const e of G.enemies) {
    if (e.dead || e.hidden) continue;
    const c = { x: e.x, y: e.y + e.height / 2, z: e.z };
    const d = Math.max(0, Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) - e.radius);
    const dmg = explosionDamage(d, spec.radius, spec.damage);
    if (dmg > 0 && lineOfSight(G.level, p, c)) {
      if (e.hit(dmg) === 'kill') onKill(e);
      e.wake(player);
    }
  }
  // murs fissurés soufflés par l'explosion
  const broken = G.world.breakAt(p, 2.2);
  if (broken.length) {
    rebuildLevelMesh();
    sound('crash');
    for (const b of broken) fx.burst({ x: b.x, y: groundAt(G.level, b.x, b.z, 0.1) + 1.4, z: b.z }, 14, [0x7a4a38, 0x9a9590, 0x5a3a2a], 0.22, 5);
  }
  const me = { x: player.x, y: player.y + 1, z: player.z };
  const dp = Math.hypot(me.x - p.x, me.y - p.y, me.z - p.z);
  shake = Math.max(shake, Math.max(0, 0.35 - dp * 0.02));
  const self = explosionDamage(Math.max(0, dp - 0.4), spec.radius, spec.damage * selfFactor);
  if (self > 0 && lineOfSight(G.level, p, me)) hurt(self);
}
// volume selon la distance (sons des robots)
function hearing(e) { return Math.max(0.15, Math.min(1, 12 / (Math.hypot(e.x - player.x, e.z - player.z) + 2))); }
function rebuildLevelMesh() {
  const old = G.levelMesh;
  G.levelMesh = buildLevelMesh(G.level, name => tex(name));
  G.group.add(G.levelMesh);
  G.group.remove(old);
  old.traverse(o => o.geometry?.dispose());
}
// Butin et cachettes
// où tombe ce qu'on trouve : aux pieds de Jack, un peu vers la cachette (jamais coincé dans un meuble ou un mur voisin)
function lootSpot(u) {
  const dx = u.x - player.x, dz = u.z - player.z, d = Math.hypot(dx, dz) || 1;
  return [player.x + dx / d * 0.3, player.z + dz / d * 0.3];
}
const lootCtx = () => ({ owned: weapons.owned, jetpack: player.jetpack.owned });
async function spawnPickup(type, x, z) {
  const g = G, mesh = await pickupMesh(type);
  if (G !== g) return;                               // niveau changé entre-temps
  const y = groundAt(g.level, x, z, 0.01);
  mesh.position.set(x, y, z);
  g.cullable(mesh, 0.4, 0.8);
  g.pickups.push({ type, x, z, y, mesh, taken: false, phase: Math.random() * 6, dropped: true });
  fx.sparks({ x, y: y + 0.4, z }, null, 12, 0xffe080, 2);
}
// côté de la charnière d'une porte : la pièce s'étend vers +x (charnière à gauche) ou vers -x (à droite)
function hingeSide(o) {
  let mesh = o.isMesh ? o : null;
  o.traverse(c => { if (!mesh && c.isMesh) mesh = c; });
  if (!mesh) return -1;
  mesh.geometry.computeBoundingBox();
  const b = mesh.geometry.boundingBox;
  return b.max.x <= Math.abs(b.min.x) ? 1 : -1;
}
function animateDoors(dt) {
  for (const u of G.usables) {
    if (!u.doorNodes) continue;
    const target = u.on ? 1 : 0;
    if (u.t === target) continue;
    u.t = Math.max(0, Math.min(1, u.t + (target ? 1 : -1) * dt * 3));
    const e = u.t * u.t * (3 - 2 * u.t);
    for (const d of u.doorNodes) d.o.rotation.y = d.angle * e;
  }
}
// carton qui s'ouvre, benne dont le couvercle se soulève
const OPENED = { 'cardboardBoxClosed.json': 'cardboardBoxOpen.json', 'detail-dumpster-closed.json': 'detail-dumpster-open.json' };
async function openStash(u) {
  const file = u.path.split('/').pop(), alt = OPENED[file];
  if (!alt) return;
  const g = G, m = await loadModel(u.path.replace(file, alt), u.h, u.opt);
  if (G !== g || !u.obj.parent) return;
  m.position.copy(u.obj.position); m.rotation.y = u.rot;
  const holder = u.obj.parent;
  holder.remove(u.obj); holder.add(m);
  u.obj = m;
}
function dropLoot(e) {
  const type = e.type && rollLoot(ROBOT_LOOT[e.type.kind], lootCtx());
  if (!type) return;
  // devant la carcasse, côté joueur (les gros robots restent des obstacles)
  const dx = player.x - e.x, dz = player.z - e.z, d = Math.hypot(dx, dz) || 1, off = e.gib ? 0 : e.radius + 0.4;
  let x = e.x + dx / d * off, z = e.z + dz / d * off;
  if (cellAt(G.level, Math.floor(x / G.level.cell), Math.floor(z / G.level.cell)).solid) { x = e.x; z = e.z; }
  spawnPickup(type, x, z);
}
function onKill(e) {
  G.kills++;
  refreshTally();
  dropLoot(e);
  speak(G.inBarrel ? 'blast' : e.type?.kind === 'brute' ? 'big' : 'kill');
  sound('robotDeath', { volume: hearing(e) });
  fx.sparks({ x: e.x, y: e.y + e.height * 0.5, z: e.z }, null, 40, 0xffa040, 5);
  if (e.gib) {
    const c = { x: e.x, y: e.y + e.height * 0.5, z: e.z };
    fx.burst(c, e.height < 1 ? 10 : 14, e.name.startsWith('rampant') ? [0x8a2a20, 0x3a3d42, 0xc04030] : [0x8d939b, 0x3a3d42, 0xd0d4da], e.height < 1 ? 0.1 : 0.16, 4.5);
    e.obj.visible = false;
  }
  // les carcasses du soldat et de la brute restent des obstacles ; les petits robots explosent
  if (e.gib) removeBox(G.level, e.box);
}
function kick() {
  if (!weapons.tryKick()) return;
  kickT = 0;
  sound('kick');
  const o = eye(), f = aimDir(player.yaw, 0);
  let hitSomething = false;
  for (const e of G.enemies) {
    if (e.dead || e.hidden) continue;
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
    const h = hitscan(G.level, [], { x: o.x, y: player.y + 0.7, z: o.z }, f, KICK.range + 0.35);
    if (h) { hitSomething = true; fx.sparks(h.point, h.normal, 4, 0xbbbbbb, 1.5); }
  }
  if (hitSomething) { sound('kickHit'); shake = 0.08; }
}

let controlsFrom = 'title';
const controlsScreen = setupControlsScreen({ input, getPlayer: () => player, onBack: () => setState(controlsFrom) });
for (const [id, from] of [['btn-keys', 'title'], ['btn-keys-pause', 'paused']])
  document.getElementById(id).addEventListener('click', () => { controlsFrom = from; controlsScreen.render(); setState('controls'); });
input.onLockChange = locked => { if (!locked && state === 'playing' && !TEST_MODE) setState('paused'); };
addEventListener('keydown', e => {
  if (e.code === 'Escape' && TEST_MODE && state === 'playing') setState('paused');
});
document.querySelectorAll('.version').forEach(el => el.textContent = 'v' + VERSION);

const BAR_H = 96;   // hauteur de la barre d'état (--bar-h dans style.css)
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = vmCamera.aspect = innerWidth / innerHeight;
  // l'arme tenue remonte au-dessus de la barre d'état (comme dans les jeux des années 90)
  vmCamera.setViewOffset(innerWidth, innerHeight, 0, BAR_H * 0.75, innerWidth, innerHeight);
  camera.updateProjectionMatrix(); vmCamera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize(); applyQuality();

// Boucle à pas fixe (60 Hz) pour une physique stable
const STEP = 1 / 60;
let acc = 0, last = performance.now(), fpsT = 0, frames = 0;
const fpsEl = document.getElementById('fps');
const ENEMY_SOUNDS = { bite: 'bite', charge: 'roar', slam: 'kickHit', crash: 'crash' };
let thinkCtx = null, jetT = 0, stepT = 0;
function step() {
  const { level, world, enemies, projectiles } = G;
  if (thinkCtx?.lvl !== level || thinkCtx.player !== player) thinkCtx = {
    lvl: level, player, projectiles, others: enemies,
    onShot: e => sound({ flyer: 'droneShot', brute: 'bruteShot' }[e.type.kind] || 'enemyShot', { volume: hearing(e) }),
    hurt: d => hurt(d),
    push: (dx, dz, f) => player.push(dx, dz, f),
    onEvent: (e, name) => { sound(ENEMY_SOUNDS[name], { volume: hearing(e) }); if (name === 'slam' || name === 'crash') shake = Math.max(shake, 0.25); },
  };
  // bruits de pas
  const spd = Math.hypot(player.vx || 0, player.vz || 0);
  if (player.onGround && spd > 1.5 && !player.jetpack.active) {
    stepT -= STEP * spd / 5;
    if (stepT <= 0) { stepT = 0.42; sound('step'); }
  } else stepT = 0.05;
  const jetWas = player.jetpack.active;
  player.update(STEP, input, level);
  if (jetWas && !player.jetpack.active) { sound('jetOff'); say('Jetpack à sec !'); }
  weapons.update(STEP);
  if (input.action('fire') && weapons.tryFire()) shoot();
  for (const e of enemies) {
    if (asleep(e, player)) continue;           // robot lointain au repos : endormi
    const was = e.state;
    e.think(STEP, thinkCtx);
    if (state !== 'playing') return;
    if (was === 'idle' && e.state !== 'idle') sound('alert', { volume: hearing(e) });
  }
  for (const h of projectiles.update(STEP, level, player, G.barrels.length ? enemies.concat(G.barrels) : enemies)) {
    if (h.p.kind === 'rocket') { explode(h); if (state !== 'playing') return; continue; }
    fx.sparks(h, null, 10, 0x60e8ff, 2.5);
    if (h.type === 'player') hurt(h.damage); else sound('plasmaHit');
    if (state !== 'playing') return;
  }
  for (const pk of G.pickups) {
    if (pk.taken || Math.hypot(pk.x - player.x, pk.z - player.z) > 0.9 || Math.abs(pk.y - player.y) > 1.5) continue;
    const r = applyPickup(pk.type, stats, weapons, player);
    if (!r.taken) continue;
    pk.taken = true; pk.mesh.visible = false;
    G.triggers.pickup(pk.type);
    sound(r.newWeapon ? 'weapon' : 'pickup');
    if (r.newWeapon) speak('weapon');
    say(r.message);
    refreshHud();
  }
  G.time += STEP;
  for (const ev of world.update(STEP, player)) {
    if (ev.type === 'secret') { sound('secret'); say(`Secret trouvé ! (${ev.found}/${ev.total})`, 3); speak('secret'); refreshTally(); }
    if (ev.type === 'key') { sound('key'); say('Carte ' + (KEY_NAMES[ev.color] || ev.color) + ' ramassée.'); refreshKeys(); }
    if (ev.type === 'door') sound(ev.door.target ? 'door' : 'doorClose');
    if (ev.type === 'lift') sound('door');
    if (ev.type === 'exit') { finishLevel(); return; }
    if (ev.type === 'teleport') {
      fx.sparks({ x: player.x, y: player.y + 1, z: player.z }, null, 30, 0x60e8ff, 4);
      player.x = ev.to.x; player.z = ev.to.z; player.yaw = ev.to.yaw; player.vy = 0;
      player.y = groundAt(level, player.x, player.z, 0.3);
      cullAll = true;
      fx.sparks({ x: player.x, y: player.y + 1, z: player.z }, null, 30, 0x60e8ff, 4);
      sound('teleport');
      const fl = document.getElementById('tpflash'); fl.classList.remove('flash'); void fl.offsetWidth; fl.classList.add('flash');
    }
    if (ev.type === 'tick') sound('switch', { volume: 0.5 });
    if (ev.type === 'collapse') {
      rebuildLevelMesh();
      sound('crash'); sound('explosion', { volume: 0.4 });
      shake = Math.max(shake, 0.35);
      for (const b of ev.cells) fx.burst({ x: b.x, y: groundAt(level, b.x, b.z, 0.1) + 2, z: b.z }, 18, [0x6a6258, 0x8a8278, 0x4a4038], 0.25, 4);
    }
  }
  for (const a of G.triggers.update(STEP, { player, world, enemies })) runAction(a);
  for (const x of G.blasts) x.t -= STEP;
  for (const x of G.blasts.filter(x => x.t <= 0)) {
    G.blasts.splice(G.blasts.indexOf(x), 1);
    const b = x.b;
    b.obj.visible = false;
    removeBox(level, b.box);
    G.inBarrel = true;
    explode({ x: b.x, y: b.y + 0.6, z: b.z }, BARREL_BLAST, 0.6);
    G.inBarrel = false;
    fx.burst({ x: b.x, y: b.y + 0.6, z: b.z }, 12, [0xb03020, 0x5a3a2a, 0x3a3d42], 0.15, 6);
    if (state !== 'playing') return;
  }
}
// Actions des déclencheurs côté jeu (le monde gère portes, ascenseurs, éboulements)
function runAction(a) {
  G.world.act(a, player);
  if (a.spawn && G.enemies.some(e => e.group === a.spawn && e.hidden)) speak('ambush');
  if (a.spawn) for (const e of G.enemies) if (e.group === a.spawn && e.hidden) {
    e.reveal(G.level, player);
    fx.sparks({ x: e.x, y: e.y + e.height * 0.5, z: e.z }, null, 30, 0x60e8ff, 4);
  }
  if (a.wake) for (const e of G.enemies) if (e.group === a.wake) e.wake(player);
  if (a.say) say(a.say, 3);
  if (a.exit) finishLevel();
  if (a.sound) sound(a.sound);
  if (a.shake) shake = Math.max(shake, a.shake);
}
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const live = state === 'playing' || state === 'dying' || state === 'deadmenu';
  if (state === 'playing') {
    acc += dt;
    while (acc >= STEP && state === 'playing') { step(); acc -= STEP; }
    if (msgTimer > 0 && (msgTimer -= dt) <= 0) ui.msg.classList.remove('show');
    if (subT > 0 && (subT -= dt) <= 0) subEl.classList.remove('show');
    // jetpack : flammes sous les pieds, souffle, jauge
    if (player.jetpack.active) {
      fx.sparks({ x: player.x - Math.sin(player.yaw) * -0.25, y: player.y + 0.6, z: player.z - Math.cos(player.yaw) * -0.25 }, { x: 0, y: -1.5, z: 0 }, 2, 0xffa030, 2.5);
      jetT += dt; if (jetT > 0.25) { jetT = 0; refreshJet(); }
    }
  } else { acc = 0; input.consumeMouse(); }
  jetLoop(state === 'playing' && !!player?.jetpack.active, input.action('jump') ? 1.4 : 1);
  if (G && player) {
    const c = cellAt(G.level, Math.floor(player.x / G.level.cell), Math.floor(player.z / G.level.cell));
    ambience(state === 'playing' || state === 'paused' ? (G.theme.ambience ?? (c.ceil === Infinity ? 'out' : 'in')) : null, dt);
  }
  if (state === 'dying') {
    deathT += dt;
    if (deathT > 1.4) { setState('deadmenu'); }
  }
  if (G) {
    const gdt = live ? dt : 0;
    for (const m of G.mixers) m.update(dt);
    animateDoors(dt);
    for (const e of G.enemies) if (!asleep(e, player)) e.update(gdt, G.level);
    if ((G.lightT -= dt) <= 0) { G.lightT = 0.15; placeLights(G.lights, player); }
    G.culler.update(G.level, { x: player.x, y: player.y + (player.eye ?? PLAYER.eye), z: player.z }, G.fresh || cullAll ? Infinity : 60);
    cullAll = false;
    G.mirrors.update(player, camera);
    G.theme = blend(G.theme, themeFor(G.def, zoneAt(G.level, player.x, player.z)), 1 - Math.exp(-dt * 1.5));
    applyTheme(G);
    fx.update(gdt);
    if (state === 'dying' || state === 'deadmenu') {   // les tirs en vol finissent leur course
      for (const h of G.projectiles.update(gdt, G.level, null)) fx.sparks(h, null, 6, 0x60e8ff, 2);
    }
    let np = 0, nr = 0;
    for (const p of G.projectiles.list) {
      if (p.kind === 'rocket') {
        const m = rocketMesh(nr++);
        m.visible = true; m.position.set(p.x, p.y, p.z);
        m.lookAt(p.x - p.vx, p.y - p.vy, p.z - p.vz);
        m.userData.flame.material.map = fx.flashSprite;
        m.userData.flame.scale.setScalar(0.4 + Math.random() * 0.25);
        if (live && Math.random() < 0.7) fx.sparks({ x: p.x - p.vx * 0.02, y: p.y - p.vy * 0.02, z: p.z - p.vz * 0.02 }, null, 1, 0x777777, 0.4);
      } else { const m = plasmaMesh(np++); m.visible = true; m.position.set(p.x, p.y, p.z); }
    }
    for (let k = np; k < plasmaPool.length; k++) plasmaPool[k].visible = false;
    for (let k = nr; k < rocketPool.length; k++) rocketPool[k].visible = false;
    for (const pk of G.pickups) if (!pk.taken) {
      pk.mesh.rotation.y = now / 700 + pk.phase;
      pk.mesh.position.y = pk.y + 0.15 + Math.sin(now / 400 + pk.phase) * 0.06;
    }
    G.worldMeshes.update(now / 1000);
    // caméra : à la mort, elle s'affaisse au sol en basculant
    const fall = deathT >= 0 ? Math.min(1, deathT / 0.9) : 0;
    const ease = 1 - (1 - fall) ** 3;
    camera.position.set(player.x, player.y + ((player.eye ?? PLAYER.eye) - 1.3 * ease) + (player.stepOffset || 0), player.z);
    camera.rotation.set(player.pitch + ease * 0.5, player.yaw, ease * 0.9, 'YXZ');
    if (shake > 0) {
      shake = Math.max(0, shake - dt);
      camera.rotation.x += (Math.random() - 0.3) * shake * 0.25;
      camera.rotation.y += (Math.random() - 0.5) * shake * 0.15;
    }
  }
  renderer.clear();
  renderer.render(scene, camera);
  if (state === 'playing') showViewmodel(weapons.current);
  if (viewmodel && state === 'playing') {
    const moving = Math.min(1, Math.hypot(player.vx || 0, player.vz || 0) / 5);
    // recul ; mouvement de pompe (fusil) ; arme qui descend/remonte au changement
    const sinceShot = WEAPONS[vmId].cooldown - weapons.cool;
    recoil = Math.max(0, recoil - dt * (vmId === 'machinegun' ? 12 : 5));
    const pump = vmId === 'shotgun' && weapons.cool > 0 && sinceShot > 0.3 && sinceShot < 0.75 ? Math.sin((sinceShot - 0.3) / 0.45 * Math.PI) : 0;
    const lower = weapons.switchT > 0 ? Math.sin(weapons.switchT / 0.3 * Math.PI) * 0.35 : 0;
    const jitter = vmId === 'machinegun' && recoil > 0.05 ? (Math.random() - 0.5) * 0.01 : 0;
    viewmodel.position.set(VM_REST.x + jitter, VM_REST.y + Math.sin(now / 130) * 0.012 * moving - pump * 0.06 - lower, VM_REST.z + recoil * 0.14 + pump * 0.05);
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

window.__jh = { THREE, leg, renderer, scene, camera, get state() { return state; }, assetsReady: false, loadedModels: () => [...loaded] };
if (TEST_MODE) window.__jh.loadLevel = async def => { await loadLevel(def); play(); };

// Chargement initial : niveau en fond de l'écran titre + arme en main
const assetsReady = Promise.all([
  loadLevel(LEVEL_DEF),
  ...Object.entries(VMS).map(([id, v]) => loadModel(v.path, v.h, { rotY: v.rotY }).then(m => {
    m.name = 'viewmodel-' + id; m.visible = false;
    vmScene.add(m); vmModels[id] = m;
    if (id === 'shotgun') { loaded.push('viewmodel'); showViewmodel('shotgun'); }
  })),
]).then(async () => {
  applyQuality();
  // pré-compilation des shaders : évite un à-coup au premier tir
  try { await renderer.compileAsync(scene, camera); await renderer.compileAsync(vmScene, vmCamera); } catch {}
  return true;
});
let gameLoaded = false;
assetsReady.then(() => { window.__jh.assetsReady = true; gameLoaded = true; }).catch(e => console.error('Modèles : ' + e.message));
// « Nouvelle partie » attend la fin du chargement initial
document.getElementById('btn-new').addEventListener('click', e => { if (!gameLoaded) e.stopImmediatePropagation(); }, true);
requestAnimationFrame(frame);
setState('title');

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
