import * as THREE from 'three';
import { loadModel } from './assets.js';
import { meuble, MEUBLES, montrerInterieur } from './meubles.js';
import { ResolutionScaler, resolutionRange, wantAntialias } from './perf.js';
import { removeBox, parseLevel } from './level.js';
import { buildLevelMesh } from './levelmesh.js';
import { groundAt } from './physics.js';
import { World, KEY_NAMES } from './world.js';
import { createWorldMeshes } from './worldmesh.js';
import { setupControlsScreen } from './controls-ui.js';
import { Enemy, shieldBlocks, KAMIKAZE_BLAST, INFIGHT, guardOn } from './enemies.js';
import { Weapons, WEAPONS, KICK, MELEE, PUNCH, SHAKE, ORDER, DRILL_WALL, throwPower } from './weapons.js';
import { Grenades, GRENADE, CHARGE } from './grenades.js';
import { Mines, MINE } from './mines.js';
import { Inventory, ITEMS, ITEM_ORDER, STIM } from './items.js';
import { Automap, mapCell } from './automap.js';
import { Arenas } from './arenas.js';
import { Turret, TURRET } from './turret.js';
import { waterAt, Breath, WATER } from './water.js';
import { applyPickup, PICKUPS } from './pickups.js';
import { ROBOT_LOOT, STASH_LOOT, FRIDGE_LOOT, rollLoot, isStash } from './loot.js';
import { canExecute, executionHeal, killBonus } from './feeding.js';
import { StyleMeter, GAUGE, levelRank, recordRank, loadRanks, saveRanks } from './style.js';
import { award, ALT, steer } from './upgrades.js';
import { faceState, faceSVG, weaponSlots, tally, weaponGauges, threat, THREAT_WORDS } from './hud.js';
import { buildDecals, buildFlats } from './decals.js';
import { Triggers } from './triggers.js';
import { Barrel, BARREL_BLAST } from './barrels.js';
import { LightPool, asleep, Culler, bulbKind } from './sectors.js';
import { buildMirrors } from './mirrors.js';
import { findUsable, useProp, defaultUse } from './usables.js';
import { glassKind, glassAt, fixtureTarget, lightTarget, inBlast, FIXTURES, propBreak, propTarget, PROP_CHIPS } from './breakables.js';
import { themeFor, zoneAt, blend, brighten, LUMI } from './zones.js';
import { pickupMesh, buildGrenade, buildFixture, buildCharge, buildDetonator, buildMine, setReflets } from './pickupmesh.js';
import { creerMarteau } from './marteau.js';
import { creerArme } from './armes.js';
import { RoomEnvironment } from '../lib/addons/environments/RoomEnvironment.js';
import { lineOfSight } from './ai.js';
import { hitscan, spreadDirs, aimDir, explosionDamage, isHeadshot, HEADSHOT, steadySurface, raycastLevel } from './combat.js';
import { createFx } from './fx.js';
import { Projectiles } from './projectiles.js';
import { play as sound, unlockAudio, silence, jetLoop, ambience, playVoice, sfx, reverb } from './sfx.js';
import { flickers, flickerLevel, FLICKER_SHARE, Power, blackout, nextEerie, reverbFor } from './mood.js';
import { Chatter, CHATTER, speaker } from './chatter.js';
import { VoicePicker, Nudge, startEvent, endEvent, killEvents } from './voice.js';
import { playMusic, musicDuck, musicCombat, combatState } from './music.js';
import { rainLoop } from './sfx.js';
import { cellAt } from './level.js';
import { newStats, applyDamage } from './stats.js';
import { CAMPAIGN, levelById, nextLevel, followUp } from './levels/index.js';
import { summary, formatTime } from './summary.js';
import { MEDALS, bonusDone, available, earned, record, loadRecords, saveRecords } from './medals.js';
import { resolveTexture, textureMode, REAL, halfDecor } from './textures.js';
const TEX_MODE = textureMode();
import { LAMPES, lampAlongX } from './habillage.js';
import { AIDES, Aides } from './aides.js';
import { HitMarks } from './repere.js';
import { resources, release } from './liberer.js';
import { snapshot, restore, carryOf, AutoSave, SaveSlots } from './save.js';
import { difficulty, keepEnemy, enemyHealth } from './difficulty.js';
// premier niveau : celui de la campagne ; en test automatique, la rue d'essai (ou ?level=id)
const LEVEL_DEF = levelById(new URLSearchParams(location.search).get('level') ?? '') ?? (new URLSearchParams(location.search).has('test') ? levelById('rue-essai') : null) ?? levelById(CAMPAIGN[0]);
import { Input } from './input.js';
import { creerTactile, MOBILE } from './tactile-ui.js';
import { creerMaj, NATIF } from './maj.js';
import { noter, lire as lireIncidents, enTexte } from './incidents.js';
import { BOUTONS, NETTETE, sauteImage, echelle } from './tactile.js';
import { Minimap, MINI, zoomStep } from './minimap.js';
import { INTRO, BRIEFINGS, NOTES, PHASES, ENDING, introPose } from './story.js';
import { buildShip, shipFrame } from './vaisseau-ciel.js';
import { Rain, rainy, nextLightning, flashAt } from './weather.js';
import { Player, PLAYER } from './player.js';

export const VERSION = '0.103.0';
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
// T74 : la même image en demi-taille (dessinée une fois sur un canevas, sans nouveau fichier à télécharger)
function halfTexture(url) {
  const cv = document.createElement('canvas'), t = new THREE.CanvasTexture(cv), img = new Image();
  cv.width = cv.height = 4;
  img.onload = () => {
    t.dispose(); cv.width = Math.max(1, img.width >> 1); cv.height = Math.max(1, img.height >> 1);
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, cv.width, cv.height); t.needsUpdate = true;
  };
  img.src = url;
  return t;
}
let halves = new Set();                                    // images de décor en demi-taille dans le niveau qui se charge
function decorTex(name) {
  const half = halves.has(name), key = 'decor:' + name + (half ? ':demi' : '');
  if (texCache.has(key)) return texCache.get(key);
  const t = half ? halfTexture('assets/decor/' + name) : texLoader.load('assets/decor/' + name);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texCache.set(key, t);
  return t;
}
function tex(name, rx = 1, ry = 1) {
  if (TEX_MODE === 'real' && REAL[name]) name = REAL[name] + '.jpg';           // T74 : une image, un seul exemplaire, quel que soit son nom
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
    pl.userData.src = l;                               // T49 : intensité réglée à chaque image (grésillement, panne)
    if (!l) { pl.intensity = 0; return; }
    pl.position.set(l.x, l.y, l.z); pl.color.setHex(l.color); pl.intensity = l.intensity * lampLevel(l); pl.distance = l.distance;
  });
}
// T49 : niveau d'une lampe (0 à 1) — coupée par une panne, ou qui grésille
function lampLevel(l) {
  if (G?.power?.isOff(l.zone)) return 0;
  return l.flick ? flickerLevel(G?.time ?? 0, l.idx) : 1;
}
const GLOW = new THREE.Color();
function lampsFrame() {
  for (const pl of G.lights.userData.pool) { const l = pl.userData.src; if (l) pl.intensity = l.intensity * lampLevel(l); }
  let buzz = null, bd = 7;
  for (const l of G.lights.userData.list) {
    if (l.broken || !l.glow || !(l.flick || G.power.off.size)) continue;
    const k = lampLevel(l), q = Math.round(k * 10) / 10;
    if (q !== l.glowK) { l.glowK = q; l.glow.material.color.copy(GLOW.copy(l.glowBase).multiplyScalar(Math.max(0.1, q))); }
    if (l.flick && k < 0.2) { const d = Math.hypot(l.x - player.x, l.z - player.z); if (d < bd) { bd = d; buzz = l; } }
  }
  if (buzz && (G.buzzT = (G.buzzT ?? 0) - 1 / 60) <= 0) { G.buzzT = 0.22; sound('buzz', { volume: 1 - bd / 7 }); }
}
// T49 : lampe torche — une seule lumière, toujours dans la scène (allumer ne recompile aucun matériau)
const TORCH = { intensity: 14, distance: 26, angle: 0.48, penumbra: 0.55 };
const rain = new Rain(scene);   // T63 : pluie (zones weather: 'rain')
let lightningT = nextLightning(), flashT = -1;
const torch = new THREE.SpotLight(0xfff2d8, 0, TORCH.distance, TORCH.angle, TORCH.penumbra, 1.2);
scene.add(torch, torch.target);
let torchOn = false;
function torchFrame() {
  const on = torchOn && (state === 'playing' || state === 'paused');
  torch.intensity = on ? TORCH.intensity : 0;
  if (!on) return;
  const d = aimDir(player.yaw, player.pitch);
  torch.position.set(camera.position.x + Math.cos(player.yaw) * 0.18, camera.position.y - 0.15, camera.position.z - Math.sin(player.yaw) * 0.18);
  torch.target.position.set(camera.position.x + d.x * 10, camera.position.y + d.y * 10, camera.position.z + d.z * 10);
  torch.target.updateMatrixWorld();
}
// Thème de la zone courante (brouillard, lumière d'ambiance) ; la distance de vue suit le brouillard
// T73 : luminosité des intérieurs, réglable dans les options
let lumi = 1;
try { const v = parseFloat(localStorage.getItem(LUMI.key)); if (v >= 0 && v <= 2) lumi = v; } catch {}
const themeIn = (def, zn) => brighten(themeFor(def, zn), def.zones?.[zn], lumi);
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
  // copies : une lumière cassée (T32) ne doit pas l'être encore au prochain chargement du niveau
  const list = (lvl.def.lights || []).map(l => ({ ...l }));
  group.userData.list = list;
  group.userData.picker = new LightPool(list, LIGHT_POOL);
  list.forEach((l, idx) => {
    const cell = cellAt(lvl, Math.floor(l.x / lvl.cell), Math.floor(l.z / lvl.cell));
    const kind = bulbKind(l, cell);
    l.kind = kind; l.ceil = cell.baseCeil;
    // T49 : zone (pannes de courant) et lampes qui grésillent (jamais dehors, sauf l.flicker)
    l.idx = idx; l.zone = cell.zone ?? null;
    l.flick = flickers({ ...l, kind: Number.isFinite(cell.ceil) ? kind : 'street' }, idx, lvl.def.flicker ?? FLICKER_SHARE);
    const glow = new THREE.Color(l.color).lerp(new THREE.Color(0xffffff), 0.55);
    l.glowBase = glow.clone();
    if (kind === 'ceiling') {          // plafonnier : dalle lumineuse sous le plafond, dans son cadre
      const lamp = new THREE.Group();
      const F = LAMPES[lvl.def.lamp] ?? LAMPES.dalle, cadre = new THREE.MeshLambertMaterial({ color: 0x9a9ea6 });   // T78 : une forme par niveau
      const long = F.l && lampAlongX(lvl, l.x, l.z, F.l), box = (a, h, b) => long ? new THREE.BoxGeometry(a, h, b) : new THREE.BoxGeometry(b, h, a);
      lamp.add(new THREE.Mesh(F.d ? new THREE.CylinderGeometry(F.d / 2, F.d / 2, 0.06, F.seg ?? 24) : box(F.l, 0.05, F.w), cadre));
      const panel = new THREE.Mesh(F.d ? new THREE.CylinderGeometry(F.d / 2 - 0.08, F.d / 2 - 0.08, 0.02, F.seg ?? 24) : box(F.l - 0.14, 0.02, F.double ? F.w - 0.12 : F.w * 0.8 - 0.02), new THREE.MeshBasicMaterial({ color: glow }));
      if (F.double) { const b = new THREE.Mesh(box(F.l - 0.1, 0.03, 0.05), cadre); b.position.y = -0.035; lamp.add(b); }
      panel.position.y = -0.03; lamp.add(panel); l.glow = panel;
      lamp.position.set(l.x, cell.baseCeil - 0.03, l.z); group.add(lamp);
    } else if (kind === 'bulb') {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: glow }));
      bulb.position.set(l.x, l.y, l.z); group.add(bulb); l.glow = bulb;
    }
  });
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
if (MOBILE) QUALITIES.forEach((q, k) => Object.assign(q, NETTETE[k]));   // T83 : téléphone
let quality = MOBILE ? 0 : 1;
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
  applyQuality(); changerMeubles();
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
// T65 : reflets pour les métaux du marteau-piqueur (petite image calculée une fois)
const reflets = (() => { const p = new THREE.PMREMGenerator(renderer), s = new RoomEnvironment(), t = p.fromScene(s, 0.03).texture; s.dispose(); p.dispose(); return t; })();
setReflets(reflets);                // le même pour l'objet à ramasser
let marteau = null, tirT = 0;       // marteau-piqueur en main (js/marteau.js) ; vient de tirer (s)
const armes = {};                   // T66 : armes de js/armes.js en main
// arme tenue : lacet et tangage (le canon converge vers le viseur) ; le bout du canon est mesuré sur le modèle
function enMain(id, lacet, tangage) {
  const a = armes[id] = creerArme(id, { mains: true, env: reflets, teinte: 0.55 });
  a.racine.rotation.set(tangage, lacet, 0, 'YXZ');
  VMS[id].muzzle = a.bouche.clone().applyEuler(a.racine.rotation).toArray();
  return new THREE.Group().add(a.racine);
}
// Armes en main : modèle, taille, position de repos, bout du canon, recul
const VMS = {
  shotgun: { build: () => enMain('shotgun', 0.1, 0.06), rest: [0.2, -0.24, -0.42], recoil: 1 },
  machinegun: { build: () => enMain('machinegun', 0.24, 0.05), rest: [0.27, -0.28, -0.52], recoil: 0.3 },
  rocket: { build: () => enMain('rocket', 0.1, 0.05), rest: [0.26, -0.27, -0.5], recoil: 1.4 },
  // T34 : charge en main, détonateur (une fois les charges posées), mine laser
  charge: { build: () => tilt(buildCharge(1), 0.5, -0.3), rest: [0.2, -0.22, -0.4], muzzle: [0, 0.05, -0.1], recoil: 0.3 },
  detonator: { build: () => tilt(buildDetonator(), 0.25, -0.25), rest: [0.18, -0.2, -0.36], muzzle: [0, 0.07, 0], recoil: 0.2 },
  mine: { build: () => tilt(buildMine(0.55), 0.2, -0.6), rest: [0.17, -0.17, -0.38], muzzle: [0, 0, -0.05], recoil: 0.3 },
  // T65 : marteau-piqueur (js/marteau.js) ; T66 : les autres armes à feu (js/armes.js)
  shrinker: { build: () => enMain('shrinker', 0.14, 0.05), rest: [0.23, -0.28, -0.5], recoil: 0.6 },
  cryo: { build: () => enMain('cryo', 0.2, 0.05), rest: [0.25, -0.28, -0.48], recoil: 0.1 },
  drill: { build: buildDrill, rest: [0.3, -0.34, -0.96], muzzle: [-0.26, 0.07, -0.58], recoil: 0.1 },
  pistol: { build: () => enMain('pistol', 0.1, 0.04), rest: [0.14, -0.15, -0.42], recoil: 0.6 },
  grenade: { build: () => tilt(buildGrenade(1.5), 0.25, -0.4), rest: [0.17, -0.2, -0.36], muzzle: [0, 0, -0.05], recoil: 0.4 },   // T57
};
// T36 : échelle de bas (y0) en haut (top), dépassant d'un mètre au-dessus de la plateforme
const ladderMat = new THREE.MeshLambertMaterial({ color: 0x8a8f96 });
function buildLadder(y0, top) {
  const g = new THREE.Group(), h = top + 1 - y0;
  for (const x of [-0.25, 0.25]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.05), ladderMat); r.position.set(x, y0 + h / 2, 0.03); g.add(r); }
  for (let y = y0 + 0.3; y < top + 0.95; y += 0.3) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), ladderMat); b.rotation.z = Math.PI / 2; b.position.set(0, y, 0.06); g.add(b); }
  return g;
}
// T65 : marteau-piqueur tenu à deux mains, burin vers le viseur
function buildDrill() {
  marteau = creerMarteau({ mains: true, env: reflets, teinte: 0.5 });
  marteau.racine.rotation.x = 1.68;
  const g = new THREE.Group(); g.rotation.y = 0.42; g.add(marteau.racine);
  return new THREE.Group().add(g);
}
function tilt(m, rx, ry) { m.rotation.set(rx, ry, 0); return new THREE.Group().add(m); }
// arme dessinée en main : la charge devient le détonateur une fois posée
const vmKey = () => weapons.current === 'charge' && weapons.detonator ? 'detonator' : weapons.current;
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
const shrinkMat = new THREE.MeshBasicMaterial({ color: 0xa8ffb0 });     // T38 : boule du rayon réducteur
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

// Grenades en vol (pool) : corps vert olive, tête et cuillère métalliques
const grenadePool = [];
function grenadeMesh(k) {
  while (grenadePool.length <= k) { const m = buildGrenade(); scene.add(m); grenadePool.push(m); }
  return grenadePool[k];
}
// T35 : bouclier d'énergie (hexagones bleus) et rayon de soin
let shieldTex = null;
function shieldMesh(e) {
  if (!shieldTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    c.strokeStyle = 'rgba(140,210,255,0.9)'; c.lineWidth = 2;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const cx = x * 18 + (y % 2) * 9 + 4, cy = y * 16 + 6;
      c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.lineTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); } c.closePath(); c.stroke();
    }
    const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(60,160,255,0.15)'); g.addColorStop(1, 'rgba(60,160,255,0.45)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    shieldTex = new THREE.CanvasTexture(cv); shieldTex.colorSpace = THREE.SRGBColorSpace;
  }
  const w = e.radius * 2.4, h = e.height * e.type.head * 0.95;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: shieldTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  m.userData.h = h;
  return m;
}
const healBeamMat = new THREE.MeshBasicMaterial({ color: 0x40ff70, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
const chargePool = [], minePool = [];
function chargeMesh(k) {
  while (chargePool.length <= k) { const m = buildCharge(1); scene.add(m); chargePool.push(m); }
  return chargePool[k];
}
const beamMat = new THREE.MeshBasicMaterial({ color: 0xff2010, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
const beamGeo = new THREE.BoxGeometry(0.012, 0.012, 1).translate(0, 0, 0.5);
function mineMesh(k) {
  while (minePool.length <= k) {
    const m = buildMine(1), beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.z = 0.05; m.add(beam); m.userData.beam = beam;
    scene.add(m); minePool.push(m);
  }
  return minePool[k];
}

// --- Partie en cours : tout ce qui dépend du niveau (recréé à chaque (re)chargement) ---
const input = new Input(canvas);
let gameLoaded = false;       // modèles et niveau de l'écran titre prêts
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
  const old = G && resources(G.group);                  // T70 : libéré à la fin du chargement, une fois connu ce qui resservira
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
  halves = halfDecor(def.decals, def.flats);
  const decalGroup = buildDecals(def.decals, level.cell, decorTex, (x, z) => groundAt(level, x, z, 0.01));
  const flatGroup = buildFlats(def.flats, level.cell, decorTex, (x, z) => {   // T60 : images au sol et au plafond
    const c = cellAt(level, Math.floor(x / level.cell), Math.floor(z / level.cell));
    return c && !c.solid ? { floor: c.baseFloor, ceil: c.baseCeil } : null;
  });
  group.add(levelMesh, lights, decalGroup, flatGroup);
  const world = new World(level);
  const worldMeshes = createWorldMeshes(world, name => tex(name), TEX_MODE === 'real');
  group.add(worldMeshes.group);
  fx.clear();                        // impacts et taches du niveau précédent
  msgQueue.length = 0;
  mapOpen = false; ui.map && (ui.map.hidden = true);
  const g = { def, level, world, worldMeshes, enemies: [], projectiles: new Projectiles(), grenades: new Grenades(), charges: new Grenades({ contact: false }), mines: new Mines(), delayed: [], mixers: [], group, levelMesh, pickups: [],
    triggers: new Triggers(def.triggers, level.cell), barrels: [], blasts: [], lights, lightT: 0, time: 0, kills: 0, difficulty: D.id, usables: [], style: new StyleMeter(), power: new Power(),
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
  g.theme = themeIn(def, zoneAt(level, level.start.x, level.start.z));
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
  const breakables = [];                                // T47 : objets cassables (indice = rang dans def.props, stable pour les sauvegardes)
  await Promise.all((def.props || []).map(async ([name, path, h, x, z, rot, shrink, opt = {}], idx) => {
    if (opt.enemy && !keepEnemy(opt.enemy, D.id)) return;     // robot réservé aux difficultés plus élevées
    const fin = opt.enemy ? null : meuble(path, h, { ...opt, style: def.habillage, quality, x, z });      // T80 : meuble détaillé (en Basse : anciens meubles)
    const m = fin || await loadModel(path, h, opt);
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
    else if (opt.use || (!opt.enemy && defaultUse(path))) g.usables.push({ x, z, obj: m, use: { ...defaultUse(path), ...opt.use }, uses: 0, last: -99, on: false });
    else if (!opt.enemy && isStash(path)) g.usables.push({ x, z, obj: m, use: { stash: true }, uses: 0, last: -99, searched: false, path, h, rot, opt });
    if (!opt.enemy && MEUBLES[path]) (g.meubles ??= []).push({ m, path, h, opt: { ...opt, style: def.habillage, x, z }, u: doors.length ? g.usables[g.usables.length - 1] : null });
    const pb = !opt.enemy && !doors.length && opt.use?.note == null && propBreak(path);   // T63 : une note ne se casse pas
    if (pb) {
      const bb = new THREE.Box3().setFromObject(m);
      breakables.push({ idx, m, spec: pb, usable: isStash(path) ? g.usables[g.usables.length - 1] : null,
        target: propTarget(pb, { minX: bb.min.x, maxX: bb.max.x, minY: bb.min.y, maxY: bb.max.y, minZ: bb.min.z, maxZ: bb.max.z }, idx) });
    }
    if (opt.enemy) {
      const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      g.enemies.push(new Enemy({ name, obj: m, clips: m.userData.clips, idle: opt.anim, health: enemyHealth(opt.enemy.health, D.id),
        radius: Math.max(0.3, Math.min(size.x, size.z) * 0.5 * shrink), height: size.y, fly: opt.fly || 0, box,
        type: opt.enemy.type, yawOffset: opt.enemy.yawOffset ?? 0, group: opt.enemy.group, hidden: !!opt.enemy.hidden,
        squad: opt.enemy.squad ?? null, leader: !!opt.enemy.leader, guard: opt.enemy.guard ?? null }));   // T20 : guard
      if (opt.enemy.hidden) removeBox(level, box);
      const en = g.enemies[g.enemies.length - 1], T = en.type;
      if (T) { T.reaction *= D.reaction; for (const k of ['fireRate', 'biteRate']) if (T[k]) T[k] *= D.fire; }
      // T35 : bouclier d'énergie devant le soldat (rangé avec lui : masqué derrière les murs) ; rayon vert du réparateur
      if (T?.shield) { en.shieldMesh = shieldMesh(en); m.parent.add(en.shieldMesh); }
      if (en.leader) { en.crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: 0xff3020 })); m.parent.add(en.crown); }   // T40 : chef
      if (T?.kind === 'medic') { en.beam = new THREE.Mesh(beamGeo, healBeamMat); en.beam.visible = false; group.add(en.beam); }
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
  // T32 : décor vivant — lumières à casser, bouches d'incendie et fontaines, miroirs où l'on s'admire
  g.broken = { glass: new Set(), lights: new Set(), fixtures: new Set(), mirrors: new Set(), props: new Set() };
  g.breakables = new Map(breakables.map(b => [b.idx, b]));
  g.automap = new Automap(level);                      // T39 : carte automatique
  g.arenas = new Arenas(def.arenas, level.cell);         // T40 : arènes à vagues
  // T41 : eau (surfaces translucides), souffle, rames de métro qui défilent, tourelle
  g.breath = new Breath(); g.nudge = new Nudge(); g.autosave = new AutoSave(); g.hits = new HitMarks(); g.zoneWas = null; g.mounted = null; g.secretExit = null; g.returnAfter = carry?.returnAfter ?? null;
  g.trains = (def.trains || []).map(t => ({ ...t, on: t.on !== false }));
  const wpos = [];
  for (let j = 0; j < level.height; j++) for (let i = 0; i < level.width; i++) {
    const c = level.cells[j * level.width + i];
    if (!(c.water > 0) || c.solid || c.ceil < c.floor + c.water) continue;
    const x0 = i * level.cell, z0 = j * level.cell, x1 = x0 + level.cell, z1 = z0 + level.cell, y = c.floor + c.water - 0.02;
    wpos.push(x0, y, z0, x1, y, z1, x1, y, z0, x0, y, z0, x0, y, z1, x1, y, z1);
  }
  if (wpos.length) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3)); geo.computeVertexNormals();
    const water = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x2a6a88, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    water.renderOrder = 2; group.add(water); g.waterMesh = water;
  }
  g.targets = [];
  lights.userData.list.forEach((l, k) => { const t = lightTarget(l, l.kind, k, l.ceil); if (t) g.targets.push(t); });
  for (const b of breakables) g.targets.push(b.target);
  g.fixtures = (def.fixtures || []).map((f, k) => {
    const y = groundAt(level, f.x, f.z, 0.01), m = buildFixture(f.kind);
    m.position.set(f.x, y, f.z); m.rotation.y = f.rot ?? 0; m.updateMatrixWorld(true);
    cullable(m, 0.4, FIXTURES[f.kind].height);
    const box = addCollider(level, m, 1, false); box.top = box.maxY;     // les tirs visent le cylindre de la cible, pas la boîte
    const t = fixtureTarget(f, k, y), fx0 = { f, mesh: m, target: t, jet: false };
    g.targets.push(t);
    const use = f.kind === 'fountain' ? { heal: 5, max: 4, sound: 'water', voice: 'drink', empty: 'Plus d\'eau.' }
      : f.kind === 'turret' ? {} : { hint: 'Fermée. Un bon coup de pied ?' };
    fx0.usable = { x: f.x, z: f.z, obj: m, use, uses: 0, last: -99, on: false };
    if (f.kind === 'turret') { fx0.turret = new Turret(f); fx0.turret.y = y; fx0.usable.turret = fx0; }   // T41
    g.usables.push(fx0.usable);
    return fx0;
  });
  // T36 : échelles (montants et barreaux en acier), rangées avec le décor et masquées derrière les murs
  for (const l of def.ladders || []) {
    const lad = buildLadder(groundAt(level, l.x + Math.sin(l.rot ?? 0) * 0.5, l.z + Math.cos(l.rot ?? 0) * 0.5, 0.05), l.top);
    lad.position.set(l.x + Math.sin(l.rot ?? 0) * 0.06, 0, l.z + Math.cos(l.rot ?? 0) * 0.06); lad.rotation.y = l.rot ?? 0;
    cullable(lad, 0.4, l.top + 1);
  }
  // miroir : E pour s'admirer, sauf s'il surplombe déjà un objet utilisable (lavabo…)
  (def.mirrors || []).forEach((d, k) => {
    const x = d.x + Math.sin(d.rot ?? 0) * 0.3, z = d.z + Math.cos(d.rot ?? 0) * 0.3;
    if (g.usables.some(u => Math.hypot(u.x - x, u.z - z) < 1.2)) return;
    g.usables.push({ x, z, mirror: k, use: { voice: 'mirror' }, uses: 0, last: -99, on: false });
  });
  g.ship = buildShip(def.skyShip); if (g.ship) group.add(g.ship);      // T75
  scene.add(group);
  if (old) release(old, scene, vmScene);                 // T70
  fx.setFloor((x, z) => groundAt(level, x, z, 0.05));
  g.fresh = true;
  G = g;
  // joueur neuf au point de départ
  player = new Player(level.start);
  player.yaw = def.start?.[2] ?? 0;     // orientation de départ (3e valeur de def.start)
  player.keys = new Set();
  player.items = new Inventory();                       // T37 : ustensiles
  G.decoy = null;
  player.y = groundAt(level, player.x, player.z, 0.35);
  controlsScreen?.applyMouse(player);
  weapons = new Weapons();
  stats = newStats();
  if (carry) {
    stats.health = carry.health; stats.armor = carry.armor;
    weapons.owned = new Set([...carry.owned, 'pistol']); Object.assign(weapons.ammo, carry.ammo); weapons.current = carry.current;
    if (Number.isFinite(carry.grenades)) weapons.grenades = carry.grenades;
    weapons.upgrades = new Set(carry.upgrades ?? []);          // T48
    player.jetpack = { owned: carry.jetpack.owned, active: false, fuel: carry.jetpack.fuel };
    player.items.load(carry.items);
  }
  g.carry = carry && structuredClone(carry);           // T68 : équipement de l'entrée, pour « Recommencer le niveau »
  g.total = g.enemies.length;
  showViewmodel(vmKey());
  deathT = -1; recoil = 0; kickT = -1; shake = 0; punch = 0; punchYaw = 0; throwT = -1;
  refreshHud();
  chatter.reset(); robotSubEl.classList.remove('show'); robotSubT = 0;      // T46 : les robots du niveau précédent se taisent
  Object.assign(window.__jh, { def, player, level, world, enemies: g.enemies, weapons, projectiles: g.projectiles, getDecoy: () => G.decoy, automap: g.automap, arenas: g.arenas, breath: g.breath, getMounted: () => G.mounted, style: g.style, chatter, voice, power: g.power, lights: g.lights, getTorch: () => torchOn, getEerie: () => G.lastEerie, torch, getChat: () => G.lastChat, trains: g.trains, grenades: g.grenades, charges: g.charges, mines: g.mines, targets: g.targets, broken: g.broken, mirrors: g.mirrors, stats, pickups: g.pickups, triggers: g.triggers, barrels: g.barrels });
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
  gren: document.querySelector('#st-gren b'),
  map: document.getElementById('automap'),
  mini: document.getElementById('minimap'),
  inv: document.getElementById('inv'),
  note: document.getElementById('note'), briefing: document.getElementById('briefing'), intro: document.getElementById('intro'), tNotes: document.getElementById('t-notes'),
  threat: document.getElementById('st-threat'), threatWord: document.querySelector('#st-threat b'), threatCount: document.querySelector('#st-threat small'),
  rank: document.getElementById('st-rank'), rankLetter: document.querySelector('#st-rank b'),
  air: document.getElementById('air'), airBar: document.querySelector('#air i i'),
  style: document.getElementById('style'), styleLetter: document.querySelector('#style .rk b'), styleName: document.querySelector('#style .rk span'), styleBar: document.querySelector('#style > i > i'), styleWords: document.querySelector('#style ol'),
  boss: document.getElementById('boss'), bossName: document.querySelector('#boss b'), bossBar: document.querySelector('#boss i i'),
  hitmark: document.getElementById('hitmark'),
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
  ui.weapon.textContent = vmKey() === 'detonator' ? 'Détonateur' : WEAPONS[weapons.current].name + (weapons.alt ? (tactile.on ? ' +' : ' +R') : '');   // T48 : tir secondaire disponible
  const inf = WEAPONS[weapons.current].infinite;
  ui.ammo.textContent = inf ? '∞' : weapons.ammo[weapons.current];
  ui.ammoBox.classList.toggle('low', !inf && weapons.ammo[weapons.current] <= 5);
  if (G?.mounted) {                                     // T41 : tourelle — chaleur du canon
    ui.weapon.textContent = 'Tourelle';
    ui.ammo.textContent = Math.round(G.mounted.turret.heat * 100) + ' %';
    ui.ammoBox.classList.toggle('low', G.mounted.turret.heat > 0.75);
  }
  ui.gren.textContent = weapons.grenades;
  ui.gren.parentElement.classList.toggle('current', weapons.current === 'grenade');   // T57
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
const ARM_NAMES = { shotgun: 'Fusil', machinegun: 'Mitraill.', rocket: 'Roquettes', pistol: 'Pistolet', charge: 'Charges', mine: 'Mines', shrinker: 'Réduct.', cryo: 'Cryo', drill: 'Piqueur' };
// T30 : marque de touche sur le viseur (blanche ; rouge dans la tête)
function hitMark(head) {
  const el = ui.hitmark;
  el.classList.remove('show', 'head'); void el.getBoundingClientRect();
  el.classList.add('show'); el.classList.toggle('head', !!head);
}
function refreshArms() {
  ui.arms.classList.toggle('peu', weapons.owned.size <= 6);           // T76 : armes possédées seulement, plus grandes s'il y en a peu
  const G8 = weaponGauges(weapons);   // T62 : jauge de réserve, étoile si l'arme est améliorée
  ui.arms.innerHTML = weaponSlots(weapons).map(w => `<li class="${w.owned ? 'owned' : ''}${w.current ? ' current' : ''}${w.owned && w.ammo === 0 ? ' empty' : ''}" style="--f:${Math.round(G8[w.id].fill * 100)}%"><span>${w.slot}</span><span>${ARM_NAMES[w.id]}${G8[w.id].upgraded ? '<i class="up" title="Améliorée">★</i>' : ''}</span><b>${w.owned ? w.ammo : '–'}</b></li>`).join('');
}
// T62 : voyant de menace (robots qui traquent Jack), rafraîchi quatre fois par seconde
let threatT = 0, threatShown = '';
function threatFrame(dt) {
  if ((threatT -= dt) > 0 || !G || !player) return;
  threatT = 0.25;
  const t = threat(G.enemies, player), key = t.level + ':' + t.n;
  if (key === threatShown) return;
  threatShown = key;
  ui.threat.dataset.level = t.level;
  ui.threatWord.textContent = THREAT_WORDS[t.level];
  ui.threatCount.textContent = t.n === 0 ? 'aucun robot' : t.n + (t.n > 1 ? ' robots' : ' robot') + (t.boss ? ' + chef' : '');
}
function refreshTally() {
  const t = tally(G);
  ui.tKills.textContent = `${t.kills} / ${t.total}`;
  ui.tSecrets.textContent = `${t.secrets} / ${t.secretsTotal}`;
  ui.tNotes.textContent = `${G?.notesRead?.size ?? 0} / ${(G?.def.props ?? []).filter(p => p[7]?.use?.note != null).length}`;   // T63
}
let msgTimer = 0;
// Répliques de Jack : sous-titre (anglais) + voix si le fichier existe
const voice = new VoicePicker();
let subT = 0;
const subEl = document.getElementById('subtitle');
// T46 : les robots parlent — sous-titre bleu, voix de synthèse du navigateur (française si possible), sinon babil électronique
const robotSubEl = document.getElementById('robotsub');
let robotSubT = 0, frVoice;
const chatter = new Chatter();
function robotVoiceFr() {
  if (frVoice !== undefined || typeof speechSynthesis === 'undefined') return frVoice ?? null;
  const v = speechSynthesis.getVoices();
  if (!v.length) return null;
  return (frVoice = v.find(x => /^fr/i.test(x.lang)) ?? null);
}
function robotTalk(kind, e) {
  if (!e || state !== 'playing') return false;
  const text = chatter.say(kind, e, Math.hypot(e.x - player.x, e.z - player.z));
  if (!text) return false;
  const vol = hearing(e);
  sound('chirp', { volume: vol });
  const v = TEST_MODE ? null : robotVoiceFr();
  if (v) {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang; u.pitch = 0.1; u.rate = 1.15; u.volume = Math.min(1, vol * sfx.voice);
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } else sound('babble', { volume: vol });
  robotSubEl.textContent = text; robotSubEl.classList.add('show'); robotSubT = 2.4;
  G.lastChat = { kind, text, by: e.name };
  return true;
}
function speak(event) {
  const line = voice.pick(event, performance.now() / 1000);
  if (!line) return null;
  subEl.textContent = line.text; subEl.classList.add('show'); subT = 3;
  playVoice(line.id).then(d => { if (d) subT = Math.max(subT, d + 0.4); });
  return line;
}
// T76 : un message reste au moins une seconde à l'écran ; ceux qui arrivent entre-temps attendent leur tour (trois au plus)
const msgQueue = [];
let msgAge = 9;
function msgStep(dt) {
  msgAge += dt;
  if (msgAge >= 1 && msgQueue.length) showMsg(...msgQueue.shift());
  if (msgTimer > 0 && (msgTimer -= dt) <= 0) ui.msg.classList.remove('show');
}
function say(text, time = 2.5) {
  if (msgTimer > 0 && msgAge < 1 && ui.msg.textContent !== text) { if (!msgQueue.some(m => m[0] === text)) { msgQueue.push([text, time]); if (msgQueue.length > 3) msgQueue.shift(); } return; }
  showMsg(text, time);
}
function showMsg(text, time) {
  msgAge = 0;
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
// from (T71) : d'où vient le coup ({ x, z }) ; rien pour le poison ou la noyade
function hurt(damage, from = null) {
  if (state !== 'playing' || GOD_MODE) return;
  G.hits.add(player, from);
  const before = stats.health;
  const r = applyDamage(stats, damage * difficulty(G.difficulty).damage);
  if (!r.dead && before >= 25 && stats.health < 25) speak('lowHealth');
  G.style.hurt(damage);                                  // T43 : la jauge de style baisse
  sound('hurt'); tactile.vibre(45);
  ui.hurt.classList.remove('flash'); void ui.hurt.offsetWidth; ui.hurt.classList.add('flash');
  shake = Math.max(shake, 0.1);
  ouch();
  refreshHud();
  if (r.dead) die();
}

// T72 : aides à l'écran (la touche au premier usage utile)
const aides = new Aides(), aideEl = document.getElementById('aide');
let aideT = 0, aideNear = null, aideShown = null;
const keyName = a => (tactile.on && BOUTONS[a]) || controlsScreen.keyName(a);
function aideStep(dt) {
  if ((aideT -= dt) <= 0) {
    aideT = 0.2;
    aideNear = G.mounted || player.crouch ? null : G.world.ahead(player) ?? (findUsable(G.usables, player) ? 'object' : null)
      ?? (G.enemies.some(e => !e.dead && !e.hidden && e.state !== 'idle' && !e.fly && Math.hypot(e.x - player.x, e.z - player.z) < 2) ? 'kick' : null);
    if (G.time > 60) aides.offer('map');
  }
  const id = ui.briefing.hidden || aides.id ? aides.update(dt, aideNear, a => input.action(a) || (a === 'forward' && input.axis?.f > 0) || (a === 'look' && tactile.regarde)) : null;
  if (id !== aideShown) {
    aideShown = id; aideEl.hidden = !id;
    tactile.signaler(id ? AIDES[id].actions : []);
    if (id) aideEl.replaceChildren(...AIDES[id].actions.map((a, k) => { const s = document.createElement('span'), b = document.createElement('kbd'); b.textContent = keyName(a); s.append(b, ' ' + (tactile.on ? AIDES[id].text[k].replace(' (garder appuyé)', '') : AIDES[id].text[k])); return s; }));
  }
}
const hitEls = [...document.querySelectorAll('#hits i')];
function hitArcs(dt) {
  const l = G.hits.update(dt, player);
  hitEls.forEach((el, k) => { const m = l[k]; if (m) el.style.transform = `rotate(${m.angle.toFixed(3)}rad)`; if (m || el.style.opacity !== '0') el.style.opacity = m ? m.alpha.toFixed(2) : '0'; });
}
function refreshHelp() {
  document.getElementById('help-keys').textContent = tactile.on ? 'Pouce gauche : bouger, à fond pour courir · Pouce droit : viser · Appui long sur Arme : toutes les armes' : [['use', 'ouvrir, utiliser'], ['kick', 'frapper'], ['descend', 'se baisser'], ['jump', 'sauter'], ['map', 'carte']].map(([a, t]) => keyName(a) + ' : ' + t).join(' · ');
}
let state = 'title';
let updateReady = false;      // T69 : nouvelle version installée, appliquée seulement à l'écran titre (jamais en pause ou en lisant une note)
function setState(s) {
  state = s;
  if (s === 'title' && updateReady) { location.reload(); return; }
  document.getElementById('quit').hidden = s !== 'quit';
  if (s === 'title') { refreshLast(); refreshHelp(); }
  ui.title.hidden = s !== 'title';
  ui.pause.hidden = s !== 'paused';
  if (s === 'paused') refreshGoal();
  ui.controls.hidden = s !== 'controls';
  ui.dead.hidden = s !== 'deadmenu';
  ui.slots.hidden = s !== 'slots';
  ui.summary.hidden = s !== 'summary';
  ui.victory.hidden = s !== 'victory';
  ui.credits.hidden = s !== 'credits';
  ui.difficulty.hidden = s !== 'difficulty';
  ui.note.hidden = s !== 'reading';
  if (s !== 'playing') ui.briefing.hidden = true;
  ui.intro.hidden = s !== 'intro';
  if (s === 'deadmenu') document.getElementById('btn-dead-last').hidden = !saves.latest();
  if (s === 'title') playMusic('title');
  else if (s === 'victory') playMusic('victory');
  else if (s === 'playing') playMusic(G?.def.music ?? null);
  musicDuck(s !== 'playing' && s !== 'title' && s !== 'victory' && s !== 'intro' && !(s === 'controls' && controlsFrom === 'title'));
  ui.hud.hidden = !(s === 'playing' || s === 'dying');
  if (s !== 'playing') tactile.lacher();                   // T83
  tactile.montrer(); maj.ecran();
  document.body.classList.toggle('dying', s === 'dying' || s === 'deadmenu');
}
function play() {
  if (G) G.fresh = false;                                  // T87 : dès qu'on y joue, un niveau n'est plus « jamais joué » (sinon « Recommencer » rendait un Jack mort)
  setState('playing');
  if (!TEST_MODE && !tactile.on) input.lock();
}
let busy = false;
// T68 : « Nouvelle partie » (fromNew) repart du premier niveau ; « Recommencer » reprend le niveau en cours, avec l'équipement de l'entrée
async function startLevel(diff = G?.difficulty ?? 'normal', fromNew = false) {
  if (busy) return;
  const go = () => { if (def === levelById(CAMPAIGN[0])) aides.offer('base'); if (tactile.on) aides.offer('look'); saveTo('auto'); play(); speak(startEvent(G.def)); brief(G.def); announceGoal(); };
  const def = fromNew ? LEVEL_DEF : G?.def ?? LEVEL_DEF, carry = fromNew ? null : G?.carry ?? null;
  const intro = fromNew && (!TEST_MODE || new URLSearchParams(location.search).has('intro')) && (LEVEL_DEF.id ?? null) === CAMPAIGN[0];
  if (G?.fresh && G.def === def && !G.carry && G.difficulty === diff) { G.fresh = false; if (intro) runIntro(go); else go(); return; }   // niveau déjà prêt et jamais joué
  busy = true;
  ui.loading.hidden = false;
  try { await loadLevel(def, diff, carry); } finally { ui.loading.hidden = true; busy = false; }
  if (intro) runIntro(go); else go();
}
// T63 : briefing du niveau (quelques secondes, sans rien dévoiler)
function brief(def) {
  const b = BRIEFINGS[def.id];
  if (!b) return;
  const k = CAMPAIGN.indexOf(def.id);
  ui.briefing.querySelector('small').textContent = def.secret ? 'Niveau secret' : k >= 0 ? 'Niveau ' + (k + 1) : '';
  ui.briefing.querySelector('h2').textContent = b.title;
  ui.briefing.querySelector('p').textContent = b.text;
  ui.briefing.hidden = true; void ui.briefing.offsetWidth; ui.briefing.hidden = false;
  clearTimeout(brief.t); brief.t = setTimeout(() => { ui.briefing.hidden = true; }, 6200);
}
// T63 : intro de la campagne — survol de la ville au-dessus du départ, légendes minutées ; clic ou touche pour passer
let introT = -1, introDone = null;
function runIntro(done) {
  introT = 0; introDone = done;
  if (document.pointerLockElement) document.exitPointerLock();
  ui.intro.querySelector('.cap').textContent = '';
  setState('intro');
}
function endIntro() {
  if (state !== 'intro') return;
  introT = -1; const d = introDone; introDone = null; d?.();
}
ui.intro.addEventListener('click', endIntro);
addEventListener('keydown', e => { if (state === 'intro' && e.code !== 'Tab') { e.preventDefault(); endIntro(); } });
function introFrame(dt) {
  introT += dt;
  const cap = [...INTRO.captions].reverse().find(c => introT >= c.t);
  const el = ui.intro.querySelector('.cap');
  if ((cap?.text ?? '') !== el.textContent) el.textContent = cap?.text ?? '';
  const p = introPose(introT / INTRO.duration, player);   // T75 : la caméra reste dans la rue
  camera.position.set(p.x, p.y, p.z); camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
  if (introT >= INTRO.duration) endIntro();
}
// T63 : notes et journaux de robots (E pour lire)
function openNote(k) {
  const n = NOTES[G.def.id]?.[k];
  if (!n) return;
  (G.notesRead ??= new Set()).add(k);
  refreshTally();
  ui.note.classList.toggle('log', n.kind === 'log');
  ui.note.querySelector('h2').textContent = n.title;
  ui.note.querySelector('.note-text').textContent = n.text;
  ui.note.querySelector('.note-sign').textContent = '— ' + n.sign;
  sound(n.kind === 'log' ? 'bleep' : 'use', { volume: 0.6 });
  if (document.pointerLockElement) document.exitPointerLock();
  setState('reading');
  noteAt = performance.now();
}
let noteAt = 0;
function closeNote() { if (state === 'reading') { unlockAudio(); play(); } }
document.getElementById('btn-note-close').addEventListener('click', closeNote);
addEventListener('keydown', e => { if (state === 'reading' && performance.now() - noteAt > 300 && ['KeyE', 'Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); closeNote(); } });   // (pas la touche qui vient de l'ouvrir)
// T33 : l'objectif facultatif est rappelé au début du niveau (puis dans le menu pause)
function announceGoal() {
  if (G.def.bonus) say('Objectif facultatif : ' + G.def.bonus.text, 6);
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
  if (TEST_MODE && !new URLSearchParams(location.search).has('choose')) { unlockAudio(); startLevel('normal', true); return; }
  setState('difficulty');
  document.querySelector('#difficulty [data-diff="normal"]').focus();
});
document.querySelectorAll('#difficulty [data-diff]').forEach(b => b.addEventListener('click', () => { unlockAudio(); startLevel(b.dataset.diff, true); }));
document.getElementById('btn-diff-back').addEventListener('click', () => setState('title'));
document.getElementById('btn-resume').addEventListener('click', () => { unlockAudio(); play(); });
// T69 : quitter demande confirmation
document.getElementById('btn-quit').addEventListener('click', () => { document.querySelector('#quit .notice').textContent = ''; setState('quit'); document.getElementById('btn-quit-save').focus(); });
document.getElementById('btn-quit-save').addEventListener('click', () => {
  if (saveTo('auto')) setState('title'); else document.querySelector('#quit .notice').textContent = SAVE_FAIL;
});
document.getElementById('btn-quit-nosave').addEventListener('click', () => setState('title'));
document.getElementById('btn-quit-cancel').addEventListener('click', () => setState('paused'));
document.getElementById('btn-retry').addEventListener('click', () => { unlockAudio(); startLevel(); });
document.getElementById('btn-dead-menu').addEventListener('click', () => setState('title'));
input.active = () => state === 'playing';
input.onAction = a => {
  if (state !== 'playing') return;
  if (a === 'use') {
    const u = findUsable(G.usables, player);
    if (u) { useThing(u); return; }
    const m = G.world.use(player);
    if (m) { say(m); sound('empty'); if (!G.world.lastUsed && G.world.lastLocked) speak('locked'); }
    if (G.world.lastUsed === 'switch') sound('use');
    if (G.world.lastUsed === 'secret') sound('slide');
  }
  if (a === 'kick') kick();
  if (a === 'jump' && G?.mounted) { dismount(); return; }   // T41 : Sauter = descendre de la tourelle
  if (a === 'melee') melee();
  if (a === 'map') { mapOpen = !mapOpen; ui.map.hidden = !mapOpen; if (mapOpen) drawMap(); }
  // T37 : ustensiles
  if (a === 'nightvision' || a === 'holo' || a === 'stim') useItem(a);
  if (a === 'invPrev' || a === 'invNext') { if (player.items.cycle(a === 'invNext' ? 1 : -1)) { sound('switch', { volume: 0.5 }); refreshInv(); } }
  if (a === 'invUse') { if (player.items.selected) useItem(player.items.selected); else say('Inventaire vide.'); }
  if (a === 'grenade') throwGrenade();
  if (a === 'quicksave') say(saveTo('quick') ? 'Sauvegarde rapide.' : SAVE_FAIL);
  if (a === 'quickload') { const d = saves.read('quick'); if (d) loadSave(d); else say('Pas de sauvegarde rapide.'); }
  if (a === 'jetpack') {
    const r = player.toggleJetpack();
    if (r === 'none') say('Tu n\'as pas de jetpack.');
    else if (r === 'empty') say('Jetpack à sec !');
    else { sound(r === 'on' ? 'jetOn' : 'jetOff'); if (r === 'on') speak('jetpack'); }
    refreshJet();
  }
  if (a === 'altfire') altFire();                     // T48
  if (a === 'flashlight' && state === 'playing') { torchOn = !torchOn; sound('torch'); }   // T49
  if ((a === 'miniZoomIn' || a === 'miniZoomOut') && state === 'playing') miniZoom(a === 'miniZoomIn' ? 1 : -1);
  if (a === 'fire' && weapons.empty) {
    sound('empty'); say(weapons.current === 'rocket' ? 'Plus de roquettes !' : weapons.current === 'grenade' ? 'Plus de grenades !' : 'Plus de munitions !');
    speak('noAmmo');
    if (weapons.fallback()) { sound('switch'); refreshHud(); }        // T31 : on reprend une arme chargée (au pire le pistolet)
  }
  const slot = { weapon1: 'shotgun', weapon2: 'machinegun', weapon3: 'rocket', weapon4: 'pistol', weapon5: 'charge', weapon6: 'mine', weapon7: 'shrinker', weapon8: 'cryo', weapon9: 'drill', weapon0: 'grenade' }[a];
  if (slot) {
    if (weapons.select(slot)) { sound('switch'); refreshHud(); } else say(slot === 'grenade' ? 'Plus de grenades !' : 'Tu n\'as pas encore cette arme.');
  }
  if (a === 'nextWeapon' || a === 'prevWeapon') {
    const before = weapons.current;
    if (weapons.cycle(a === 'nextWeapon' ? 1 : -1) !== before) { sound('switch'); refreshHud(); }
  }
};

// Objet du décor utilisé (distributeur, lavabo, écran…)
function useThing(u) {
  if (u.turret) { mountTurret(u.turret); return; }
  if (u.use?.note != null) { openNote(u.use.note); return; }   // T63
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
  if (r.voice) {                                  // T32 : réplique de Jack ; le message ne garde que la santé gagnée
    const line = speak(r.voice);
    if (line && r.say && !r.healed) r.say = null;
    if (line && r.healed > 0) r.say = null;
  }
  if (r.screen) {
    sound(r.fun ?? 'switch');
    u.obj.traverse(o => {
      if (!o.isMesh) return;
      o.userData.emissive0 ??= o.material.emissive.getHex();
      o.material.emissive.setHex(u.on ? (u.use.glow ?? 0x4070a0) : o.userData.emissive0);
    });
    return;
  }
  if (r.sound) { sound(r.sound); if (r.say) say(r.say); return; }
  if (r.fun !== undefined || (r.voice && r.healed === undefined)) { if (r.fun) sound(r.fun); return; }
  if (r.healed > 0) { sound(u.use.sound ?? 'pickup'); refreshHud(); }
  else sound('empty');
  if (r.say) say(r.say + (r.healed > 0 ? ` (+${r.healed} santé)` : ''));
  else if (r.healed > 0) say(`+${r.healed} santé`);
}

// --- Fin de niveau ---
const WIN_LINES = ['Another day, another scrapyard.', 'That was the warm-up, right?', 'Somebody call a recycling truck.'];
function fillTally(el) {
  el.replaceChildren();
  const rows = summary(result());
  for (const [k, v] of rows) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    el.append(dt, dd);
  }
}
// T33 : résultat du niveau, médailles (record gardé d'une partie à l'autre)
function result() {
  return { time: G.time, kills: G.kills, total: G.total, secretsFound: G.world.secrets.filter(s => s.found).length, secretsTotal: G.world.secrets.length,
    par: G.def.par ?? 0, bonus: G.def.bonus ?? null, bonusDone: !!G.bonusDone };
}
const MEDAL_COLORS = { robots: ['#e8b04a', '#8a5a14'], secrets: ['#9fd0ff', '#2a5a8a'], time: ['#f0f0f0', '#6a6f78'], bonus: ['#9fe08a', '#2a6a2a'] };
const MEDAL_MARKS = { robots: 'M-7 4 L0 -8 L7 4 Z', secrets: 'M-6 0 A6 6 0 1 1 6 0 A6 6 0 1 1 -6 0 M2 2 L8 8', time: 'M0 -8 V0 L6 4', bonus: 'M-7 0 L-2 6 L8 -6' };
function medalSVG(id) {
  const [c1, c2] = MEDAL_COLORS[id];
  return `<svg viewBox="-20 -24 40 46" aria-hidden="true"><path d="M-9 -24 L-3 -10 L3 -10 L9 -24 Z" fill="#b03028"/><path d="M-3 -24 L0 -12 L3 -24 Z" fill="#e8d8c0"/>`
    + `<circle r="15" cy="4" fill="${c2}"/><circle r="12.5" cy="4" fill="${c1}"/><g transform="translate(0 4)" stroke="${c2}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${MEDAL_MARKS[id]}"/></g></svg>`;
}
function showMedals(el) {
  const r = result(), got = earned(r);
  const rec = record(loadRecords(), G.def.id ?? G.def.name, got, G.time);
  saveRecords(rec.all);
  el.replaceChildren(...available(r).map(m => {
    const li = document.createElement('li');
    li.className = (got.includes(m.id) ? 'got' : '') + (rec.fresh.includes(m.id) ? ' fresh' : '');
    li.dataset.medal = m.id;
    const desc = m.id === 'bonus' ? r.bonus.text : m.id === 'time' ? `Moins de ${formatTime(r.par)}` : m.desc;
    li.innerHTML = medalSVG(m.id) + `<b>${m.name}</b><small>${desc}</small>` + (rec.fresh.includes(m.id) ? '<span class="new">Nouveau</span>' : '');
    return li;
  }));
  return got;
}
function refreshGoal() {
  const el = document.getElementById('pause-goal'), b = G?.def.bonus, main = document.getElementById('pause-main'), m = BRIEFINGS[G?.def.id];
  main.hidden = !m;                                       // T72 : l'objectif principal, relisible à tout moment
  if (m) { main.querySelector('b').textContent = m.title; main.querySelector('span').textContent = m.text; }
  el.hidden = !b;
  if (!b) return;
  el.textContent = 'Objectif facultatif : ' + b.text + (G.bonusDone ? ' — accompli !' : '');
  el.classList.toggle('done', !!G.bonusDone);
}
// T43 : jauge de style à l'écran
const RANK_COLORS = { D: '#9aa0a8', C: '#6fc0ff', B: '#7ee07a', A: '#ffb43c', S: '#ff5a3c' };
function styleWords(st) {
  const li = document.createElement('li');
  li.innerHTML = (st.words.length ? st.words.join(' ') : 'Robot détruit') + `<small>+${st.points}</small>`;
  ui.styleWords.prepend(li);
  while (ui.styleWords.children.length > 4) ui.styleWords.lastChild.remove();
  setTimeout(() => li.remove(), 1700);
  refreshStyle(true);
}
let styleShown = -1;
function refreshStyle(force = false) {
  const s = G.style, show = s.gauge > 0 || ui.styleWords.children.length > 0;
  ui.style.hidden = !show;
  {                                                    // T62 : lettre de style en direct dans la barre d'état
    const g = GAUGE[s.level];
    ui.rankLetter.textContent = s.gauge > 0 ? g.letter : '–';
    ui.rank.style.setProperty('--sc', s.gauge > 0 ? RANK_COLORS[g.letter] : '#5a5f68');
    ui.rank.style.setProperty('--fill', Math.round((s.gauge > 0 ? s.fill : 0) * 100) + '%');
  }
  if (!show) { styleShown = -1; return; }
  const k = s.level;
  if (k !== styleShown || force) {
    const g = GAUGE[k];
    ui.styleLetter.textContent = g.letter; ui.styleName.textContent = g.name;
    ui.style.style.setProperty('--sc', RANK_COLORS[g.letter]);
    if (k > styleShown && styleShown >= 0) { ui.style.classList.remove('up'); void ui.style.offsetWidth; ui.style.classList.add('up'); }
    if (k > styleShown && styleShown >= 0 && k === GAUGE.length - 1) speak('styleMax');   // T67
    styleShown = k;
  }
  ui.styleBar.style.width = Math.round(s.fill * 100) + '%';
}
// T43 : rang de fin de niveau, record gardé
function showRank(el) {
  const r = { ...result(), style: G.style.total }, rank = levelRank(r);
  const rec = recordRank(loadRanks(), G.def.id ?? G.def.name, rank.letter);
  saveRanks(rec.all);
  el.className = 'rank' + (rec.fresh ? ' fresh' : '');
  el.dataset.rank = rank.letter;
  el.style.setProperty('--sc', RANK_COLORS[rank.letter]);
  el.innerHTML = `<b>${rank.letter}</b><div><span>Rang — style : ${G.style.total.toLocaleString('fr-FR')} points</span>`
    + `<small>${rec.before ? 'Meilleur rang : ' + rec.all[G.def.id ?? G.def.name] : 'Premier passage'}</small>` + (rec.fresh && rec.before ? '<span class="new">Nouveau record</span>' : '') + '</div>';
  return rank.letter;
}
// T48 : améliorations d'armes débloquées selon le rang (automatique, décision de Chris)
function showUpgrades(screen, letter) {
  const el = screen.querySelector('.ups'), ups = award(weapons.upgrades, letter);
  G.lastUpgrades = ups.map(u => u.id);
  el.hidden = !ups.length;
  el.innerHTML = ups.length ? `<li class="head">Rang ${letter} : ${ups.length > 1 ? ups.length + ' améliorations' : 'une amélioration'}</li>` + ups.map(u => `<li>${u.label}</li>`).join('') : '';
}
function finishLevel() {
  if (state !== 'playing') return;
  if (document.pointerLockElement) document.exitPointerLock();
  sound('secret');
  const next = followUp(G.def, { secretExit: G.secretExit, returnAfter: G.returnAfter });
  if (!next) { sound('fireworks');
    const suite = CAMPAIGN.includes(G.def.id) && !G.def.final;           // T76 : tant que le combat du boss n'existe pas (T20 : `final: true`)
    document.getElementById('victory-suite').hidden = !suite; document.getElementById('victory-title').textContent = suite ? 'Niveau terminé !' : G.def.final ? ENDING.title : 'Victoire !';
    const epi = document.getElementById('victory-epilogue'); epi.hidden = !G.def.final; epi.textContent = G.def.final ? ENDING.text : '';   // T20 : épilogue
    fillTally(ui.victory.querySelector('.tally')); showMedals(ui.victory.querySelector('.medals')); const letter = showRank(ui.victory.querySelector('.rank')); showUpgrades(ui.victory, letter); speak(endEvent(letter)); setState('victory'); return; }
  ui.summary.querySelector('#summary-title').textContent = G.def.name + (G.secretExit ? ' : sortie secrète trouvée !' : ' : terminé');
  fillTally(ui.summary.querySelector('.tally'));
  showMedals(ui.summary.querySelector('.medals'));
  const letter = showRank(ui.summary.querySelector('.rank'));
  showUpgrades(ui.summary, letter);
  ui.summary.querySelector('.tagline').textContent = '« ' + (speak(endEvent(letter))?.text ?? WIN_LINES[0]) + ' »';
  setState('summary');
  const g = G;                                           // T67 : les améliorations, une fois la première réplique dite
  if (g.lastUpgrades.length) setTimeout(() => { if (G === g && state === 'summary') speak('upgrade'); }, 4500);
}
document.getElementById('btn-continue').addEventListener('click', async () => {
  const next = followUp(G.def, { secretExit: G.secretExit, returnAfter: G.returnAfter });
  if (!next || busy) return;
  const carry = { health: stats.health, armor: stats.armor, owned: [...weapons.owned], ammo: { ...weapons.ammo }, current: weapons.current, grenades: weapons.grenades, upgrades: [...weapons.upgrades],
    jetpack: { owned: player.jetpack.owned, fuel: player.jetpack.fuel }, items: player.items.save(),
    returnAfter: G.secretExit ? G.def.id : G.def.secret ? null : G.returnAfter };   // T41 : d'où l'on vient avant un niveau secret
  busy = true; ui.loading.hidden = false;
  try { await loadLevel(next, G.difficulty, carry); } finally { ui.loading.hidden = true; busy = false; }
  G.fresh = false;
  saveTo('auto');             // sauvegarde automatique au début de chaque niveau
  play();
  brief(G.def);
  speak(startEvent(G.def));
  if (G.def.bonus) setTimeout(() => { if (state === 'playing') announceGoal(); }, 3200);
});
document.getElementById('btn-victory-menu').addEventListener('click', () => setState('title'));
document.getElementById('btn-credits').addEventListener('click', () => setState('credits'));
document.getElementById('btn-credits-back').addEventListener('click', () => setState('title'));

// --- Sauvegarde ---
const saves = new SaveSlots();
const SLOT_NAMES = { quick: 'Sauvegarde rapide', auto: 'Sauvegarde automatique' };
const SAVE_FAIL = 'Sauvegarde impossible : le stockage du navigateur est plein ou bloqué.';
// T69 : « Continuer » sur l'écran titre reprend la sauvegarde la plus récente
function refreshLast() {
  const l = saves.latest(), el = document.getElementById('btn-last');
  el.hidden = !l; el.disabled = !gameLoaded;
  if (l) el.querySelector('small').textContent = l.label;
}
document.getElementById('btn-last').addEventListener('click', () => { const l = saves.latest(); if (l && gameLoaded) { unlockAudio(); loadSave(saves.read(l.slot)); } });
// sauvegarde automatique au changement de zone : Jack debout, en forme, aucun robot à ses trousses
const calmNow = () => stats.health >= 25 && !stats.dead && player.onGround && !player.swimming && !G.mounted && !G.toxicT && !G.delayed.length && !G.arenas.list.some(a => a.state === 'fight')
  && !G.enemies.some(e => !e.dead && !e.hidden && e.state !== 'idle' && Math.hypot(e.x - player.x, e.z - player.z) < 25);
function saveTo(slot) {
  return saves.write(slot, snapshot({ ...G, player, stats, weapons }), G.def.name);
}
async function loadSave(d) {
  const def = levelById(d.level);
  if (!def || busy) return false;
  busy = true;
  ui.loading.hidden = false;
  try {
    const mort = !(d.stats?.health > 0);                                 // T87 : partie enregistrée à 0 de santé (ancien défaut) : reprise au début du niveau
    await loadLevel(def, d.difficulty, mort ? carryOf(d) : null);
    if (!mort) {
    restore({ ...G, player, stats, weapons, enemies: G.enemies }, d, {
      killEnemy: e => { e.dead = true; e.health = 0; e.obj.visible = false; removeBox(G.level, e.box); },
      revealEnemy: e => e.reveal(G.level, player),
      spawnPickup: (t, x, z) => spawnPickup(t, x, z),
      searched: u => openStash(u),
      wakeEnemy: e => e.wake(player),
      broken: (kind, k) => breakThing(kind, k, true),
    });
    G.time = d.time; G.kills = d.kills; G.difficulty = d.difficulty;
    G.notesRead = new Set(d.notes ?? []);                                  // T69
    G.returnAfter = d.returnAfter ?? null; G.carry = carryOf(d);        // T68 (restore travaille sur une copie de G)
    G.bonusDone = bonusDone(G.def.bonus, G);
    for (const e of G.enemies) if (!e.dead && !e.hidden) e.syncBox(G.level);
    }
    G.fresh = false;
    if (G.world.changes.length) rebuildLevelMesh();
    G.world.apply();
    G.worldMeshes.update?.(0);
    showViewmodel(vmKey());
    refreshHud(); refreshKeys(); refreshJet();
    placeLights(G.lights, player);
    G.theme = themeIn(G.def, zoneAt(G.level, player.x, player.z)); applyTheme(G);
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
  // T89 : « Charger » ne montre que les parties enregistrées, la plus récente d'abord ; « Sauvegarder » garde les emplacements dans l'ordre
  const cases = mode === 'save' ? saves.list().filter(x => typeof x.slot === 'number') : saves.list().filter(x => !x.empty).sort((a, b) => b.date - a.date);
  if (!cases.length) { const p = document.createElement('p'); p.className = 'notice'; p.textContent = 'Aucune partie enregistrée.'; list.append(p); }
  for (const x of cases) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.slot = x.slot;
    const name = document.createElement('span');
    name.textContent = (SLOT_NAMES[x.slot] ?? 'Emplacement ' + x.slot) + (x.empty ? ' · vide' : ' · ' + x.label);
    btn.append(name);
    if (!x.empty) {
      const when = document.createElement('span');
      when.className = 'when';
      when.textContent = new Date(x.date).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(/,? (?=\d+:)/, ' à ') + ' · santé ' + Math.ceil(x.health ?? 0);
      btn.append(when);
    }
    btn.addEventListener('click', async () => {
      if (mode === 'save') { const ok = saveTo(x.slot); if (ok) setState(slotsFrom); else name.textContent = SAVE_FAIL; if (ok) say('Partie sauvegardée.'); }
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
let recoil = 0, kickT = -1, shake = 0, flashFrames = 0, punch = 0, punchYaw = 0, throwT = -1, autoSwitch = -1;
const eye = () => ({ x: player.x, y: player.y + (player.eye ?? PLAYER.eye), z: player.z });
// over : réglages du tir secondaire (T48 : double canon) ; kick : force du recul
function shoot(over = null, kick = 1) {
  const id = weapons.current, spec = over ? { ...weapons.specOf(id), ...over } : weapons.specOf(id), o = eye();
  if (spec.kind === 'charge') { throwCharge(); return; }
  if (spec.kind === 'shrink' || spec.kind === 'cryo' || spec.kind === 'drill') { fireSpecial(id, spec, o); return; }
  sound({ shotgun: 'shotgun', machinegun: 'mg', rocket: 'rocket', pistol: 'pistol' }[id]);
  // T30 : recul de l'arme et de la vue (qui redescend seule), tremblement propre à chaque arme
  recoil = VMS[id].recoil * kick; shake = Math.max(shake, SHAKE[id] * kick); flashFrames = 2; tirT = 0.16;
  punch = Math.min(0.12 * kick, punch + PUNCH[id] * kick); punchYaw += (Math.random() - 0.5) * PUNCH[id] * 0.6;
  if (weapons.empty) { autoSwitch = spec.cooldown; robotTalk('empty', speaker(G.enemies, player)); }        // chargeur vide : on passe à une arme chargée ; T46 : un robot le remarque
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
  let touched = 0, wallHit = false, head = false;
  const dealt = new Map();                                // T45 : dégâts par robot (recul après la salve)
  const targets = G.enemies.concat(G.barrels, G.targets);
  for (const d of spreadDirs(player.yaw, player.pitch, spec.pellets, spec.spread)) {
    const h = hitscan(G.level, targets, o, d, spec.range);
    if (!h) continue;
    if (h.enemy?.isTarget) { hitTarget(h.enemy, spec.damage, h.point); wallHit = true; continue; }
    if (h.enemy?.isBarrel) {
      if (h.enemy.hit(spec.damage) === 'kill') blastBarrel(h.enemy, 0.05);
      fx.sparks(h.point, null, 4, 0xffc080, 2);
      wallHit = true;
    } else if (h.enemy && shieldBlocks(h.enemy, player, h.point)) {
      // T35 : le bouclier arrête le tir (de face, sous la tête)
      fx.sparks(h.point, null, 6, 0x8fd0ff, 3);
      if (!touched) sound('plasmaHit', { volume: 0.6 });
      h.enemy.wake(player); wallHit = true;
    } else if (h.enemy) {
      // T30 : tir dans la tête = dégâts doublés ; étincelles de métal (plus fournies dans la tête)
      const inHead = isHeadshot(h.enemy, h.point);
      const r = h.enemy.hit(spec.damage * (inHead ? HEADSHOT : 1));
      fx.sparks(h.point, null, inHead ? 12 : 6, 0xffd890, inHead ? 5 : 3.5);
      fx.sparks(h.point, null, 2, 0x8fd0ff, 3);
      if (inHead && spec.pellets === 1 || inHead && Math.random() < 0.3) fx.burst(h.point, 2, [0x8d939b, 0x3a3d42], 0.05, 3);
      if (r === 'kill') onKill(h.enemy, { by: id, head: inHead });
      else if (h.enemy.cripple(h.point.y)) crippled(h.enemy, h.point);       // T45 : une patte arrachée
      dealt.set(h.enemy, (dealt.get(h.enemy) ?? 0) + spec.damage);
      touched++; head ||= inHead;
    } else {
      // T32 : vitre ou néon fêlé, miroir brisé ; sinon un impact
      if (!shatterAt(h.point, h.normal) && steadySurface(G.level, h.point, h.normal)) fx.decal(h.point, h.normal);
      fx.sparks(h.point, h.normal, 3, 0xffc080, 2.5);
      fx.sparks(h.point, h.normal, 2, 0x8a8478, 1);          // poussière
      wallHit = true;
      if (G.world.shootSwitch(h.point)) sound('switch');     // interrupteur à abattre
    }
  }
  if (touched) { sound('robotHit'); hitMark(head); }
  for (const [e, d] of dealt) if (!e.dead) e.knock(md.x, md.z, Math.min(6, d * 0.06));
  if (head) sound('headshot');
  if (wallHit) sound('wall', { delay: 0.05 });
  refreshHud();
}
// Caisse détruite : elle explose un court instant après (réaction en chaîne)
function blastBarrel(b, delay = BARREL_BLAST.chain) {
  if (G.blasts.some(x => x.b === b)) return;
  G.blasts.push({ b, t: delay });
}
// T43 : quelle arme a causé l'explosion (style)
const blastBy = spec => spec === WEAPONS.rocket ? 'rocket' : spec === GRENADE ? 'grenade' : spec === CHARGE ? 'charge' : spec === MINE ? 'mine' : spec === KAMIKAZE_BLAST ? 'kamikaze' : 'blast';
function explode(p, spec = WEAPONS.rocket, selfFactor = 0.5, breakWalls = true) {
  sound('explosion');
  if (G.world.shootSwitch(p, 1.5)) sound('switch');
  fx.sparks(p, null, 70, 0xffa030, 7);
  fx.sparks(p, null, 30, 0xffe0a0, 4);
  fx.blast(p);
  // T30 : brûlure au sol si l'explosion a lieu près du sol
  const fl = groundAt(G.level, p.x, p.z, 0.1);
  if (p.y - fl < 1.3 && steadySurface(G.level, { x: p.x, y: fl, z: p.z }, { x: 0, y: 1, z: 0 })) fx.stain({ x: p.x, y: fl, z: p.z }, 'scorch', spec.radius / 4.5);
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
      if (e.hit(dmg) === 'kill') onKill(e, { by: G.inBarrel ? 'barrel' : blastBy(spec) });
      else e.knock(e.x - p.x, e.z - p.z, Math.min(9, dmg * 0.12));      // T45 : soufflé
      e.wake(player);
    }
  }
  G.mines.trigger(p, spec.radius * 0.8);                // les mines voisines sautent aussi
  for (const t of inBlast(G.targets, p, spec.radius * 0.7)) hitTarget(t, 999, { x: t.x, y: t.y + t.height / 2, z: t.z });
  // murs fissurés soufflés par l'explosion
  const broken = breakWalls ? G.world.breakAt(p, 2.2) : [];     // les grenades ne cassent pas les murs fissurés (réservés aux roquettes)
  if (broken.length) {
    rebuildLevelMesh();
    sound('crash');
    for (const b of broken) fx.burst({ x: b.x, y: groundAt(G.level, b.x, b.z, 0.1) + 1.4, z: b.z }, 14, [0x7a4a38, 0x9a9590, 0x5a3a2a], 0.22, 5);
  }
  const me = { x: player.x, y: player.y + 1, z: player.z };
  const dp = Math.hypot(me.x - p.x, me.y - p.y, me.z - p.z);
  shake = Math.max(shake, Math.max(0, 0.35 - dp * 0.02));
  const self = explosionDamage(Math.max(0, dp - 0.4), spec.radius, spec.damage * selfFactor);
  if (self > 0 && lineOfSight(G.level, p, me)) hurt(self, p);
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
// T80 : la qualité a changé en pleine partie → meubles détaillés ou simples, sans recharger le niveau
let passeMeubles = 0;
async function changerMeubles() {
  const passe = ++passeMeubles;
  for (const { m, path, h, opt, u } of G?.meubles ?? []) {
    const n = meuble(path, h, { ...opt, quality }) || await loadModel(path, h, opt);
    if (passe !== passeMeubles) return;                 // la qualité a encore changé entre-temps
    m.clear(); m.add(...n.children);
    if (!u) continue;
    u.doorNodes = []; m.traverse(o => { if (o !== m && /^door/i.test(o.name)) u.doorNodes.push({ o, angle: hingeSide(o) * 1.75 }); });
    const e = u.t * u.t * (3 - 2 * u.t);
    for (const d of u.doorNodes) d.o.rotation.y = d.angle * e;
    montrerInterieur(m, u.t > 0);
  }
}
function animateDoors(dt) {
  for (const u of G.usables) {
    if (!u.doorNodes) continue;
    const target = u.on ? 1 : 0;
    if (u.t === target) continue;
    u.t = Math.max(0, Math.min(1, u.t + (target ? 1 : -1) * dt * 3));
    const e = u.t * u.t * (3 - 2 * u.t);
    for (const d of u.doorNodes) d.o.rotation.y = d.angle * e;
    montrerInterieur(u.obj, u.t > 0);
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
// T44 : un robot en blesse un autre (tir, morsure, charge) ; s'il survit, il se retourne contre lui
function infightHit(v, dmg, a, at = null) {
  if (v.dead || v.hidden) return;
  const p = at ?? { x: v.x, y: v.y + v.height * 0.6, z: v.z };
  if (v.isBarrel) { fx.sparks(p, null, 6, 0x60e8ff, 2.5); if (v.hit(dmg) === 'kill') blastBarrel(v, 0.05); return; }
  if (a && shieldBlocks(v, a, at)) { fx.sparks(p, null, 8, 0x8fd0ff, 3); sound('plasmaHit', { volume: hearing(v) * 0.6 }); return; }
  fx.sparks(p, null, 10, 0x60e8ff, 2.5); fx.sparks(p, null, 5, 0xffd890, 3);
  sound('robotHit', { volume: hearing(v) });
  if (v.hit(dmg) === 'kill') { onKill(v, { by: 'infight' }); return; }
  if (v.provoke(a)) {
    G.infights = (G.infights ?? 0) + 1;
    robotTalk('traitor', v);
    if (Math.hypot(v.x - player.x, v.z - player.z) < 25) speak('infight');
  }
}
// T35 : kamikaze — il explose (mèche ou détruit), blessant tout ce qui l'entoure
function kamikazeBoom(e) {
  if (!e.dead) { e.hit(1e6); onKill(e, { by: 'self' }); }
}
// how = { by : arme ou façon de tuer, head : tir dans la tête }
function onKill(e, how = {}) {
  G.kills++;
  // T45 : arrêt sur image sur les gros coups
  const heavy = how.by === 'execution' || e.type?.kind === 'brute' || e.type?.boss;
  if (heavy || how.head || HEAVY_BY.has(how.by)) hitStop = Math.max(hitStop, heavy ? HITSTOP.big : HITSTOP.small);
  // T43 : points de style selon la manière
  const st = G.style.kill({ by: how.by, head: how.head, shatter: e.shattered, boss: !!e.type?.boss, air: !player.onGround && !player.swimming && !player.onLadder && player.y > groundAt(G.level, player.x, player.z, 0.3) + 0.3 });
  styleWords(st);
  if (e.leader && e.squad) {                           // T40 : le chef tombe, la troupe panique
    let any = false;
    for (const o of G.enemies) if (o !== e && o.squad === e.squad && !o.dead && !o.hidden) { o.panic = 5; o.cover = null; any = true; }
    if (any) { speak('leaderDown'); robotTalk('retreat', speaker(G.enemies.filter(o => o.squad === e.squad), player, e)); }
  }
  if (e.crown) e.crown.visible = false;
  if (e.shattered) { fx.burst({ x: e.x, y: e.y + e.height * 0.5, z: e.z }, 16, [0xdff4ff, 0xa8d8f0, 0x8d939b], 0.14, 5); sound('glass'); e.gib = true; e.obj.visible = false; removeBox(G.level, e.box); }
  if (e.type?.kind === 'kamikaze') G.delayed.push({ p: { x: e.x, y: e.y + 0.3, z: e.z }, t: 0.05, spec: KAMIKAZE_BLAST, self: 1 });
  if (e.type?.boss) {                                  // mini-boss : grosse explosion, butin assuré
    fx.blast({ x: e.x, y: e.y + 1, z: e.z }); sound('explosion'); shake = Math.max(shake, 0.4);
    fx.sparks({ x: e.x, y: e.y + e.height * 0.6, z: e.z }, null, 80, 0xffa040, 8);
    const dx = player.x - e.x, dz = player.z - e.z, d = Math.hypot(dx, dz) || 1, off = e.radius + 0.6;
    for (const [k, t] of [[-0.6, 'medkit'], [0.6, 'rockets']]) spawnPickup(t, e.x + (dx / d) * off - (dz / d) * k, e.z + (dz / d) * off + (dx / d) * k);
  }
  refreshTally();
  dropLoot(e);
  // T42 : marteau-piqueur → munitions ; gelé puis brisé → éclats d'armure
  const bonus = killBonus(e.shattered ? 'shatter' : how.by, spec => rollLoot(spec, lootCtx()));
  bonus.forEach((t, k) => { const a = k * 2.4 + Math.random(); spawnPickup(t, e.x + Math.sin(a) * 0.7, e.z + Math.cos(a) * 0.7); });
  if (bonus.length) fx.sparks({ x: e.x, y: e.y + 0.8, z: e.z }, null, 18, e.shattered ? 0x8fc8ff : 0xffd060, 4);
  G.nudge.progress();
  for (const ev of killEvents(e.type, how, G.inBarrel)) if (speak(ev)) break;
  sound('robotDeath', { volume: hearing(e) });
  fx.sparks({ x: e.x, y: e.y + e.height * 0.5, z: e.z }, null, 40, 0xffa040, 5);
  // T30 : flaque d'huile sous l'épave (pas sous un drone en l'air)
  const fl = groundAt(G.level, e.x, e.z, 0.1);
  if (e.y - fl < 0.6 && steadySurface(G.level, { x: e.x, y: fl, z: e.z }, { x: 0, y: 1, z: 0 })) fx.stain({ x: e.x, y: fl, z: e.z }, 'oil', Math.max(0.7, e.radius * 1.6));
  if (e.gib) {
    const c = { x: e.x, y: e.y + e.height * 0.5, z: e.z };
    fx.burst(c, e.height < 1 ? 10 : 14, e.name.startsWith('rampant') ? [0x8a2a20, 0x3a3d42, 0xc04030] : [0x8d939b, 0x3a3d42, 0xd0d4da], e.height < 1 ? 0.1 : 0.16, 4.5);
    e.obj.visible = false;
  }
  // les carcasses du soldat et de la brute restent des obstacles ; les petits robots explosent
  if (e.gib) removeBox(G.level, e.box);
}
// --- T39 : carte automatique ---
let mapOpen = false;
// --- T55 : mini-carte à l'écran (option mémorisée, activée par défaut) ---
const minimap = new Minimap(ui.mini);
let miniOn = true;
try { miniOn = localStorage.getItem('jh-minimap') !== '0'; } catch {}
try { minimap.radius = zoomStep(Number(localStorage.getItem('jh-minizoom')) || MINI.radius, 0); } catch {}
function miniZoom(dir) {   // T58 : touches + et − ; cran mémorisé
  if (!miniOn || mapOpen) return;
  const r = zoomStep(minimap.radius, dir);
  if (r === minimap.radius) return;
  minimap.radius = r; sound('switch'); say(`Mini-carte : ${r} m autour de toi`, 1.2);
  try { localStorage.setItem('jh-minizoom', String(r)); } catch {}
}
{
  const box = document.getElementById('opt-minimap');
  box.checked = miniOn;
  box.addEventListener('change', () => { miniOn = box.checked; try { localStorage.setItem('jh-minimap', miniOn ? '1' : '0'); } catch {} });
}
function miniFrame() {
  const show = miniOn && !mapOpen && !!G && !!player && (state === 'playing' || state === 'paused');
  if (ui.mini.hidden === show) ui.mini.hidden = !show;
  if (show && state === 'playing') minimap.draw(G.level, G.automap, G.world.keys, player);
}
const KEY_COLORS = { red: '#ff4030', blue: '#3a8aff', yellow: '#ffd020' };
function drawMap() {
  const cv = ui.map, lvl = G.level, m = G.automap;
  const W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d');
  g.clearRect(0, 0, W, H);
  const s = Math.floor(Math.min((W * 0.9) / lvl.width, (H * 0.82) / lvl.height));
  const ox = Math.floor((W - s * lvl.width) / 2), oy = Math.floor((H - s * lvl.height) / 2) + 14;
  g.fillStyle = 'rgba(6,8,12,0.78)'; g.fillRect(0, 0, W, H);
  for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) {
    const c = mapCell(lvl, m, i, j);
    if (!c) continue;
    g.globalAlpha = c.dim ? 0.4 : 1;
    if (c.kind === 'wall') g.fillStyle = '#4a4f58';
    else if (c.kind === 'door') g.fillStyle = c.key ? KEY_COLORS[c.key] : '#c89a50';
    else if (c.hazard) g.fillStyle = '#2f6a1e';
    else { const l = Math.max(0, Math.min(1, (c.floor + 4) / 18)); g.fillStyle = c.outside ? `hsl(215, 18%, ${14 + l * 30}%)` : `hsl(35, 14%, ${16 + l * 30}%)`; }
    g.fillRect(ox + i * s, oy + j * s, s, s);
    if (c.exit) { g.strokeStyle = '#40ff70'; g.lineWidth = 2; g.strokeRect(ox + i * s + 1, oy + j * s + 1, s - 2, s - 2); }
  }
  g.globalAlpha = 1;
  // cartes-clés pas encore ramassées, là où on les a vues
  for (const k of G.world.keys) {
    if (k.taken) continue;
    const i = Math.floor(k.x / lvl.cell), j = Math.floor(k.z / lvl.cell);
    if (m.seen[j * lvl.width + i] !== 1) continue;
    g.fillStyle = KEY_COLORS[k.color] ?? '#fff'; g.fillRect(ox + (k.x / lvl.cell) * s - 3, oy + (k.z / lvl.cell) * s - 3, 6, 6);
  }
  // T77 : portes essayées et restées fermées — pastille à la couleur de la carte demandée, blanche si elle s'ouvre d'ailleurs
  for (const d of G.world.triedDoors(player.keys)) {
    const x = ox + d.x / lvl.cell * s, y = oy + d.z / lvl.cell * s, r = Math.max(7, s * 0.8);
    g.fillStyle = '#12141a'; g.strokeStyle = d.key ? KEY_COLORS[d.key] : '#ffffff'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - r * 0.4, y - r * 0.4); g.lineTo(x + r * 0.4, y + r * 0.4); g.moveTo(x + r * 0.4, y - r * 0.4); g.lineTo(x - r * 0.4, y + r * 0.4); g.stroke();
  }
  // Jack : flèche dans le sens du regard
  const px = ox + player.x / lvl.cell * s, pz = oy + player.z / lvl.cell * s, a = player.yaw;
  g.save(); g.translate(px, pz); g.rotate(-a);
  g.fillStyle = '#ffb43c'; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath(); g.fill();
  g.restore();
  g.fillStyle = '#f2a33a'; g.font = '700 16px system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText(`${G.def.name} — ${Math.round(m.ratio * 100)} % exploré${tactile.on ? '' : ' · Tab pour fermer'}`, W / 2, oy - 12);
}

// --- T38 : armes à idées (2) ---
function fireSpecial(id, spec, o) {
  const md = aimDir(player.yaw, player.pitch);
  if (spec.kind === 'shrink') {
    sound('shrink'); recoil = VMS[id].recoil; flashFrames = 2; punch = Math.min(0.12, punch + PUNCH[id]);
    G.projectiles.spawn({ x: o.x + md.x * 0.6 + Math.cos(player.yaw) * 0.12, y: o.y - 0.12 + md.y * 0.6, z: o.z + md.z * 0.6 - Math.sin(player.yaw) * 0.12 }, md, spec.speed, 0, { owner: 'player', kind: 'shrink', life: 4 });
    for (const e of G.enemies) if (Math.hypot(e.x - player.x, e.z - player.z) < 15) e.wake(player);
  } else if (spec.kind === 'cryo') {
    if ((G.cryoT = (G.cryoT ?? 0) - spec.cooldown) <= 0) { G.cryoT = 0.25; sound('freeze', { volume: 0.5 }); }
    recoil = 0.08; tirT = 0.16; shake = Math.max(shake, SHAKE[id]);
    const d = spreadDirs(player.yaw, player.pitch, 1, spec.spread)[0];
    const h = hitscan(G.level, G.enemies, o, d, spec.range);
    const end = h ? h.dist : spec.range;
    for (let k = 0; k < 3; k++) { const t = 0.6 + Math.random() * Math.min(end, 6); fx.sparks({ x: o.x + d.x * t, y: o.y - 0.15 + d.y * t, z: o.z + d.z * t }, d, 1, 0xd8f4ff, 1.2); }
    if (h?.enemy) {
      fx.sparks(h.point, null, 3, 0xbfe8ff, 1.5);
      if (h.enemy.freeze(spec.frost)) { sound('freeze'); speak('freeze'); h.enemy.wake(player); }
    }
  } else {                                                     // marteau-piqueur
    shake = Math.max(shake, SHAKE[id]); recoil = 0.25; tirT = 0.16;
    if ((G.drillS = (G.drillS ?? 0) - spec.cooldown) <= 0) { G.drillS = 0.16; sound('drill'); }
    const hitRobot = strike(spec.damage * (player.items.stim ? STIM.melee : 1), spec.range, 1.1, true, 'drill');
    if (hitRobot) return;
    const h = hitscan(G.level, [], o, md, spec.range + 0.3);
    if (!h) return;
    fx.sparks(h.point, h.normal, 3, 0xffd890, 2); fx.sparks(h.point, h.normal, 2, 0x8a8478, 1);
    // mur fissuré : à force de forer, il cède
    const c = G.level.cell, cell = cellAt(G.level, Math.floor((h.point.x - h.normal.x * 0.1) / c), Math.floor((h.point.z - h.normal.z * 0.1) / c));
    if (cell.breakable && cell.solid) {
      cell.drill = (cell.drill ?? 0) + spec.cooldown;
      if (cell.drill >= DRILL_WALL) {
        const broken = G.world.breakAt({ x: h.point.x - h.normal.x * 0.3, y: h.point.y, z: h.point.z - h.normal.z * 0.3 }, 0.6);
        if (broken.length) { rebuildLevelMesh(); sound('crash'); for (const b of broken) fx.burst({ x: b.x, y: groundAt(G.level, b.x, b.z, 0.1) + 1.4, z: b.z }, 14, [0x7a4a38, 0x9a9590, 0x5a3a2a], 0.22, 5); }
      }
    }
  }
}
// rayon réducteur : sur un robot, ou sur Jack (renvoyé par un miroir)
function shrinkHit(h) {
  fx.sparks(h, null, 16, 0x70ff80, 3);
  if (h.type === 'enemy' && !h.enemy.isBarrel) {
    if (h.enemy.shrinkMe(10)) { sound('shrink', { volume: 0.7 }); speak('shrinkHit'); } else sound('plasmaHit');
  } else if (h.type === 'player') {
    player.tiny = 8; sound('shrink'); speak('shrunk'); say('Réduit par ton propre rayon !', 3);
  }
}

// --- T37 : ustensiles ---
const ITEM_MSG = { none: 'Tu n\'en as pas.', auto: 'Les bottes s\'enfilent toutes seules sur un sol toxique.', busy: 'Déjà en cours.' };
function useItem(id) {
  const r = player.items.use(id);
  if (!r.ok) { say(ITEM_MSG[r.why] ?? ''); sound('empty'); return; }
  if (id === 'nightvision') { sound(r.on ? 'switch' : 'jetOff'); say(r.on ? 'Vision nocturne allumée.' : 'Vision nocturne éteinte.'); if (r.on) speak('nightvision'); }
  if (id === 'holo') { spawnDecoy(); speak('holo'); }
  if (id === 'stim') { sound('heal'); say('Stimulant ! Plus vite, plus fort.'); speak('stim'); }
  refreshInv();
}
// leurre : un Jack en hologramme, à 1,5 m devant ; les robots le prennent pour cible
let decoyTex = null;
function spawnDecoy() {
  decoyTex ??= new THREE.TextureLoader().load('assets/jack/front.png', t => { t.colorSpace = THREE.SRGBColorSpace; });
  const d = aimDir(player.yaw, 0);
  let x = player.x + d.x * 1.5, z = player.z + d.z * 1.5;
  if (cellAt(G.level, Math.floor(x / G.level.cell), Math.floor(z / G.level.cell)).solid) { x = player.x; z = player.z; }
  const y = groundAt(G.level, x, z, 0.3);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: decoyTex, color: 0x9fd8ff, transparent: true, opacity: 0.85, depthWrite: false }));
  spr.scale.set(0.84, 1.86, 1); spr.position.set(x, y + 0.93, z);
  G.group.add(spr);
  G.decoy = { x, z, y, mesh: spr, keys: player.keys, jetpack: player.jetpack, push() {} };
  sound('teleport');
  fx.sparks({ x, y: y + 1, z }, null, 30, 0x60c0ff, 3);
  for (const e of G.enemies) if (!e.dead && !e.hidden && Math.hypot(e.x - x, e.z - z) < 25) { e.wake(G.decoy); e.lastSeen = { x, z }; }
}
function endDecoy() {
  if (!G.decoy) return;
  fx.sparks({ x: G.decoy.x, y: G.decoy.y + 1, z: G.decoy.z }, null, 20, 0x60c0ff, 2);
  G.group.remove(G.decoy.mesh); G.decoy.mesh.material.dispose();
  G.decoy = null;
}
function refreshInv() {
  const inv = player.items, el = ui.inv;
  const l = inv.list();
  document.getElementById('st-gear').hidden = !l.length;               // T76 : la case n'apparaît qu'avec un ustensile
  if (!l.length) { el.innerHTML = '<li class="none">Aucun ustensile</li>'; return; }   // T62 : dans la barre d'état
  el.replaceChildren(...l.map(id => {
    const li = document.createElement('li'), I = ITEMS[id];
    const active = (id === 'nightvision' && inv.on.nightvision) || inv.timers[id] > 0 || (id === 'boots' && G.toxicT > 0);
    li.className = (id === inv.selected ? 'sel' : '') + (active ? ' on' : '');
    li.innerHTML = `<span>${id === 'stim' ? 'Stim.' : I.short}</span><b>${I.kind === 'charge' ? Math.ceil(inv.have[id]) + '%' : '×' + inv.have[id]}</b>`;
    return li;
  }));
}

// --- T34 : armes à idées ---
// Charge télécommandée : lancée doucement, elle roule et attend le détonateur
function throwCharge() {
  throwT = 0; sound('swing');
  const o = eye(), d = aimDir(player.yaw, player.pitch);
  const start = { x: o.x + d.x * 0.4, y: o.y - 0.2, z: o.z + d.z * 0.4 };
  robotTalk('grenade', speaker(G.enemies, player, null, 18));                  // T46
  G.charges.throw(cellAt(G.level, Math.floor(start.x / G.level.cell), Math.floor(start.z / G.level.cell)).solid ? { ...o } : start, d, { x: player.vx || 0, z: player.vz || 0 }, CHARGE);
  refreshHud();
}
function detonate() {
  sound('switch'); speak('detonate');
  G.charges.detonate().forEach((c, k) => G.delayed.push({ p: { x: c.x, y: c.y + 0.1, z: c.z }, t: 0.15 + k * 0.08, spec: CHARGE }));
  if (weapons.empty) autoSwitch = 0.6;
  refreshHud();
}
// Mine laser : sur un mur (ou un gros objet) tout proche, droit devant ; T57 : ou par terre (mine de proximité)
function mineSpot() {
  const o = eye(), d = aimDir(player.yaw, player.pitch);
  const h = raycastLevel(G.level, o, d, MINE.floorReach);
  if (!h) return null;
  if (h.normal.y > 0.5) return h;                                  // sol
  if (Math.abs(h.normal.y) > 0.5 || h.dist > MINE.reach || !steadySurface(G.level, h.point, h.normal)) return null;
  return h;
}
function placeMine(h) {
  G.mines.place(G.level, h.point, h.normal);
  sound('use'); recoil = 0.3; speak('minePlaced');
  if (weapons.empty) autoSwitch = 0.5;
  refreshHud();
}
// T48 : tir secondaire (touche R) des armes améliorées
function altFire() {
  if (G.mounted || player.tiny > 0 || state !== 'playing') return;
  const a = weapons.alt;
  if (!a) {
    if ((G.altHintT ?? 0) <= G.time) { G.altHintT = G.time + 2; say(weapons.upgrades.size ? 'Pas de tir secondaire pour cette arme.' : 'Tir secondaire : il se débloque en fin de niveau, selon le rang.'); }
    return;
  }
  const got = weapons.tryAlt();
  if (!got) {
    if (weapons.cool <= 0 && weapons.switchT <= 0 && (weapons.ammo[weapons.current] ?? 0) < ALT[a].ammo) { sound('empty'); say('Pas assez de munitions pour le tir secondaire.'); }
    return;
  }
  if (got === 'double') { shoot({ pellets: ALT.double.pellets, spread: ALT.double.spread }, 1.7); sound('shotgun', { delay: 0.03 }); }
  else if (got === 'pierce') pierceBurst();
  else if (got === 'guided') guidedRocket();
  G.altUsed = (G.altUsed ?? 0) + 1;
  refreshHud();
}
// Rafale perforante : trois balles qui traversent jusqu'à trois robots chacune
function pierceBurst() {
  const A = ALT.pierce, o = eye(), md = aimDir(player.yaw, player.pitch);
  for (let k = 0; k < A.shots; k++) sound('mg', { delay: k * 0.07 });
  recoil = VMS.machinegun.recoil * 2.5; tirT = 0.3; shake = Math.max(shake, 0.1); flashFrames = 3; punch = Math.min(0.12, punch + 0.035);
  fx.muzzle({ x: o.x + md.x * 0.8, y: o.y + md.y * 0.8 - 0.1, z: o.z + md.z * 0.8 });
  for (const e of G.enemies) if (Math.hypot(e.x - player.x, e.z - player.z) < 25) e.wake(player);
  let touched = 0, head = false;
  for (const d of spreadDirs(player.yaw, player.pitch, A.shots, 0.012)) {
    const skip = new Set();
    for (let left = A.through; left > 0; left--) {
      const h = hitscan(G.level, G.enemies.filter(e => !skip.has(e)), o, d, 60);
      if (!h) break;
      if (!h.enemy) {
        if (!shatterAt(h.point, h.normal) && steadySurface(G.level, h.point, h.normal)) fx.decal(h.point, h.normal);
        fx.sparks(h.point, h.normal, 4, 0xffc080, 3);
        break;
      }
      const e = h.enemy; skip.add(e);
      if (shieldBlocks(e, player, h.point)) { fx.sparks(h.point, null, 6, 0x8fd0ff, 3); break; }
      const inHead = isHeadshot(e, h.point);
      const r = e.hit(A.damage * (inHead ? HEADSHOT : 1));
      fx.sparks(h.point, null, 10, 0xffd890, 4); fx.sparks(h.point, d, 6, 0xffe0a0, 5);   // la balle ressort de l'autre côté
      if (r === 'kill') onKill(e, { by: 'machinegun', head: inHead }); else e.knock(d.x, d.z, 1.5);
      touched++; head ||= inHead;
    }
  }
  if (touched) { sound('robotHit'); hitMark(head); }
  if (head) sound('headshot');
}
// Roquette téléguidée : plus lente, elle suit le point visé (voir step)
function guidedRocket() {
  const o = eye(), md = aimDir(player.yaw, player.pitch), spec = weapons.specOf('rocket');
  sound('rocket'); sound('beep', { delay: 0.1, volume: 0.4 });
  recoil = VMS.rocket.recoil; shake = Math.max(shake, SHAKE.rocket); flashFrames = 2; punch = Math.min(0.12, punch + PUNCH.rocket);
  for (const e of G.enemies) if (Math.hypot(e.x - player.x, e.z - player.z) < 25) e.wake(player);
  const r = { x: o.x + md.x * 0.5 + Math.cos(player.yaw) * 0.15, y: o.y - 0.15 + md.y * 0.5, z: o.z + md.z * 0.5 - Math.sin(player.yaw) * 0.15 };
  const p = G.projectiles.spawn(r, md, ALT.guided.speed, spec.damage, { owner: 'player', kind: 'rocket', life: 7 });
  p.guided = true;
}
function fireAction() {
  if (G.mounted) return;                               // T41 : la tourelle tire à sa place
  if (player.tiny > 0) { if ((G.tinyHintT ?? 0) <= G.time) { G.tinyHintT = G.time + 2; say('Trop petit pour tirer !'); } return; }
  if (weapons.current === 'charge' && weapons.detonator) {
    if (!G.charges.list.length) { weapons.detonator = false; refreshHud(); return; }
    if (weapons.tryDetonate()) detonate();
    return;
  }
  if (weapons.current === 'grenade') {                 // T57 : on dose le lancer, il part au relâchement
    if (weapons.switchT > 0 || weapons.throwCool > 0 || weapons.grenades <= 0) return;
    G.grenHold = (G.grenHold ?? 0) + STEP;
    return;
  }
  if (weapons.current === 'mine') {
    if (weapons.cool > 0 || weapons.switchT > 0 || weapons.empty) return;
    const h = mineSpot();
    if (!h) { if ((G.mineHintT ?? 0) <= G.time) { G.mineHintT = G.time + 1.5; say('Une mine se pose sur un mur ou par terre, tout près.'); } return; }
    if (weapons.tryFire()) placeMine(h);
    return;
  }
  if (weapons.tryFire()) shoot();
}

// --- T32 : décor vivant ---
// Objet du décor touché (lampe, bouche d'incendie, fontaine)
function hitTarget(t, damage, p) {
  if (t.kind === 'prop') G.propHit = p;                 // T47 : d'où vient le coup (sens de la chute)
  if (t.hit(damage) === 'break') breakThing(t.kind === 'light' ? 'lights' : t.kind === 'prop' ? 'props' : 'fixtures', t.idx);
  else if (t.kind === 'prop') fx.burst(p, 2, PROP_CHIPS[t.prop], 0.04, 2.5);
  else fx.sparks(p, null, 4, 0xffd890, 2.5);
}
// T47 : l'objet bascule (chaise, plante, lampe) loin de dir, et se repose au sol
function topple(m, dir) {
  const d = Math.hypot(dir.x, dir.z) || 1;
  const axis = new THREE.Vector3(dir.z / d, 0, -dir.x / d);
  m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, 1.45));
  m.position.x += dir.x / d * 0.25; m.position.z += dir.z / d * 0.25;
  m.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(m);
  m.position.y += groundAt(G.level, m.position.x, m.position.z, 0.05) - b.min.y;
  m.updateMatrixWorld(true);
}
// T47 : un écran grillé (matériaux copiés : les autres exemplaires du modèle restent intacts)
function scorch(m, k = 0.22) {
  m.traverse(o => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map(x => x.clone()) : o.material.clone();
    for (const mt of [].concat(o.material)) { mt.color?.multiplyScalar(k); mt.emissive?.setHex(0); }
  });
}
function breakProp(k, quiet) {
  const b = G.breakables?.get(k);
  if (!b) return;
  b.target.dead = true;
  const m = b.usable?.obj ?? b.m, t = b.target, c = { x: t.x, y: t.y + t.height * 0.6, z: t.z };
  const from = !quiet && G.propHit ? G.propHit : player, dir = quiet ? { x: 1, z: 0 } : { x: t.x - from.x, z: t.z - from.z };
  const kind = b.spec.kind;
  if (kind === 'screen') scorch(m);
  else if (kind === 'chair' || kind === 'plant' || kind === 'lamp') topple(m, dir);
  else if (kind === 'box') { m.scale.y *= 0.88; m.rotation.z += 0.08; m.updateMatrixWorld(true); }
  else if (kind === 'fruit') { m.scale.y *= 0.8; scorch(m, 0.6); }
  else if (kind === 'books') m.visible = false;
  // un carton pas encore fouillé laisse tomber ce qu'il cachait
  if (b.usable && !b.usable.searched && !quiet) {
    b.usable.searched = true; b.usable.use = { hint: 'Déjà éventré.' };
    const type = rollLoot(STASH_LOOT, lootCtx());
    if (type) spawnPickup(type, ...lootSpot(b.usable));
  } else if (b.usable && quiet) b.usable.use = { hint: 'Déjà éventré.' };
  if (quiet) return;
  fx.burst(c, kind === 'fruit' || kind === 'books' ? 14 : 9, PROP_CHIPS[kind], kind === 'books' ? 0.07 : 0.06, 4);
  if (kind === 'screen') { fx.sparks(c, null, 24, 0x9fe8ff, 4); sound('glass', { volume: 0.7 }); sound('zap', { delay: 0.05, volume: 0.6 }); }
  else if (kind === 'chair' || kind === 'lamp') sound('crash', { volume: 0.5 });
  else if (kind === 'fruit') sound('bite', { volume: 0.6 });
  else sound('kickHit', { volume: 0.5 });
}
// Casse un élément du décor (k : son indice) ; quiet : rejoué au chargement d'une sauvegarde, sans effet ni son
function breakThing(kind, k, quiet = false) {
  if (G.broken[kind]?.has(k)) return;
  G.broken[kind]?.add(k);
  if (kind === 'lights') {
    const l = G.lights.userData.list[k];
    if (!l) return;
    l.broken = true;
    const t = G.targets.find(t => t.kind === 'light' && t.idx === k); if (t) t.dead = true;
    if (l.glow) l.glow.material = new THREE.MeshLambertMaterial({ color: 0x2a2a2c });
    placeLights(G.lights, player);
    if (quiet) return;
    fx.sparks({ x: l.x, y: l.kind === 'ceiling' ? l.ceil - 0.1 : l.y, z: l.z }, null, 25, 0xfff0c0, 4);
    fx.burst({ x: l.x, y: l.kind === 'ceiling' ? l.ceil - 0.1 : l.y, z: l.z }, 6, [0xdfeef5, 0xb8d4e0], 0.05, 2);
    sound('glass'); sound('zap', { delay: 0.05 });
    speak('lights');
  } else if (kind === 'fixtures') {
    const F = G.fixtures[k];
    if (!F) return;
    F.target.dead = true;
    if (F.f.kind === 'hydrant') {
      F.jet = true;
      F.mesh.getObjectByName('cap')?.removeFromParent();
      F.usable.use = { heal: 5, max: 6, sound: 'water', voice: 'hydrant', empty: 'Plus de pression.' };
      if (quiet) return;
      fx.burst({ x: F.f.x, y: F.target.y + 0.7, z: F.f.z }, 6, [0xb5251c, 0x9a9a92], 0.07, 5);
      sound('kickHit'); sound('water', { delay: 0.1 });
    }
  } else if (kind === 'props') {                       // T47 : écran, plante, chaise, carton…
    breakProp(k, quiet);
  } else if (kind === 'mirrors') {
    if (!G.mirrors.shatter(k)) return;
    const u = G.usables.find(u => u.mirror === k);
    if (u) u.use = { hint: 'Sept ans de malheur…' };
    if (quiet) return;
    const m = G.mirrors.list[k];
    fx.burst({ x: m.d.x + Math.sin(m.d.rot ?? 0) * 0.1, y: m.y, z: m.d.z + Math.cos(m.d.rot ?? 0) * 0.1 }, 12, [0xdfeef5, 0xb8d4e0, 0x8a949c], 0.06, 2.5);
    sound('glass');
    speak('glass');
  } else if (kind === 'glass') {
    const d = G.def.decals?.[k];
    if (!d) return;
    const fl = groundAt(G.level, d.x, d.z, 0.01), n = { x: Math.sin(d.rot ?? 0), y: 0, z: Math.cos(d.rot ?? 0) };
    const p = quiet || !d._hit ? { x: d.x, y: fl + d.y, z: d.z } : d._hit;
    fx.crack(p, n, Math.min(1.1, Math.max(0.5, Math.min(d.w ?? 1, d.h ?? 1) * 0.8)));
    if (quiet) return;
    const neon = glassKind(d.tex) === 'neon';
    fx.sparks(p, n, neon ? 18 : 8, neon ? 0x9fe8ff : 0xe8f4ff, neon ? 4 : 2.5);
    fx.burst({ x: p.x + n.x * 0.1, y: p.y, z: p.z + n.z * 0.1 }, 8, [0xdfeef5, 0xb8d4e0], 0.05, 2.5);
    sound('glass'); if (neon) sound('zap', { delay: 0.04 });
    speak('glass');
  }
}
// Vitre, néon ou miroir sous le point touché : renvoie vrai si quelque chose s'est brisé
function shatterAt(p, n) {
  const mk = G.mirrors.at(p);
  if (mk >= 0 && !G.broken.mirrors.has(mk)) { breakThing('mirrors', mk); return true; }
  const k = glassAt(G.def.decals, p, (x, z) => groundAt(G.level, x, z, 0.01));
  if (k >= 0 && !G.broken.glass.has(k)) {
    const d = G.def.decals[k];
    d._hit = { x: p.x, y: p.y, z: p.z };
    breakThing('glass', k);
    delete d._hit;
    return true;
  }
  return false;
}

// Coups au corps à corps : robots devant Jack (cône), sinon le décor. Renvoie vrai si quelque chose est touché.
// T45 : arrêt sur image (s) et façons de tuer qui y ont droit
const HITSTOP = { small: 0.04, big: 0.07 };
const HEAVY_BY = new Set(['shotgun', 'rocket', 'grenade', 'charge', 'mine', 'barrel', 'kick']);
let hitStop = 0;
// T45 : une patte arrachée — éclats, débris, et il se traîne
function crippled(e, at) {
  fx.sparks(at, null, 22, 0xffd890, 5);
  fx.burst({ x: at.x, y: Math.max(at.y, e.y + 0.3), z: at.z }, 6, [0x8d939b, 0x3a3d42, 0x5a5f66], 0.16, 4.5);
  sound('crash', { volume: 0.45 * hearing(e) });
  hitStop = Math.max(hitStop, 0.03);
}
// T42 : exécution d'un robot sonné — il vole en morceaux et la santé jaillit
function execute(e) {
  e.hit(1e6);
  const before = stats.health;
  stats.health = Math.min(stats.maxHealth, stats.health + executionHeal(e));
  onKill(e, { by: 'execution' });
  const c = { x: e.x, y: e.y + e.height * 0.6, z: e.z };
  fx.sparks(c, null, 40, 0x60ff70, 5); fx.sparks(c, null, 24, 0xffa040, 4);
  fx.burst(c, 10, [0x8d939b, 0x3a3d42, 0xd0d4da], 0.12, 5);
  sound('kickHit'); sound('heal', { delay: 0.08 }); sound('crash', { volume: 0.5 });
  shake = Math.max(shake, 0.3);
  if (!e.type?.boss) speak('execution');                  // mini-boss : sa propre réplique (onKill)
  say(`Exécution ! +${Math.round(stats.health - before)} santé`, 1.6);
  refreshHud();
}
// cause : 'kick', 'melee', 'drill' (T42 : un robot sonné s'exécute au pied ou à la crosse)
function strike(damage, range, y0, robotsOnly = false, cause = 'kick') {
  const o = eye(), f = aimDir(player.yaw, 0);
  let hitSomething = false;
  for (const e of G.enemies) {
    if (e.dead || e.hidden) continue;
    const dx = e.x - o.x, dz = e.z - o.z, dist = Math.hypot(dx, dz) - e.radius;
    if (dist > range || (dx * f.x + dz * f.z) / Math.hypot(dx, dz) < 0.6) continue;
    if (e.y > player.y + 1.2 || e.y + e.height < player.y + 0.2) continue;
    if (canExecute(e, cause)) { execute(e); hitSomething = true; continue; }     // T42 : robot sonné → exécution
    const r = e.hit(damage);
    e.wake(player);
    fx.sparks({ x: e.x - f.x * e.radius, y: Math.min(e.y + e.height * 0.8, player.y + y0), z: e.z - f.z * e.radius }, null, 8, 0xffffff, 2.5);
    if (r === 'kill') onKill(e, { by: cause });
    else if (cause !== 'drill') e.knock(f.x, f.z, 5);                   // T45 : le coup de pied repousse
    hitSomething = true;
  }
  if (robotsOnly) { if (hitSomething) shake = Math.max(shake, 0.05); return hitSomething; }
  for (const t of G.targets) {                         // bouche d'incendie, fontaine : on peut les frapper
    if (t.kind === 'light' || t.dead) continue;
    const dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz);
    if (d - t.radius > range || (dx * f.x + dz * f.z) / d < 0.6) continue;
    hitTarget(t, damage, { x: t.x - f.x * t.radius, y: t.y + t.height * 0.6, z: t.z - f.z * t.radius });
    hitSomething = true;
  }
  if (!hitSomething) {
    const h = hitscan(G.level, [], { x: o.x, y: player.y + y0, z: o.z }, f, range + 0.35);
    if (h) { hitSomething = true; fx.sparks(h.point, h.normal, 4, 0xbbbbbb, 1.5); }
  }
  if (hitSomething) { sound('kickHit'); shake = Math.max(shake, 0.08); }
  return hitSomething;
}
function kick() {
  if (!weapons.tryKick()) return;
  kickT = 0;
  sound('kick');
  strike(KICK.damage * (player.items.stim ? STIM.melee : 1), KICK.range, 0.7);
}
// T31 : coup de crosse avec l'arme en main ; le coup porte au milieu du geste
let meleePending = -1;
function melee() {
  if (!weapons.tryMelee()) return;
  sound('swing');
  meleePending = 0.12;
  G.meleeMul = player.items.stim ? STIM.melee : 1;
}
// T31 : grenade lancée de la main gauche, sans lâcher l'arme
function throwGrenade(power = 1) {
  if (weapons.grenades <= 0 && weapons.throwCool <= 0) { say('Plus de grenades !'); sound('empty'); return; }
  if (!weapons.tryThrow(GRENADE.cooldown)) return;
  throwT = 0;
  sound('swing'); speak('grenade');
  const o = eye(), d = aimDir(player.yaw, player.pitch);
  const start = { x: o.x + d.x * 0.4 - Math.cos(player.yaw) * 0.2, y: o.y - 0.15, z: o.z + d.z * 0.4 + Math.sin(player.yaw) * 0.2 };
  // pas de départ dans un mur : la grenade naît devant les yeux
  const from = cellAt(G.level, Math.floor(start.x / G.level.cell), Math.floor(start.z / G.level.cell)).solid ? { ...o } : start;
  G.grenades.throw(from, d, { x: player.vx || 0, z: player.vz || 0 }, power === 1 ? GRENADE : { ...GRENADE, speed: GRENADE.speed * power, lift: GRENADE.lift * Math.sqrt(power) });
  if (weapons.current === 'grenade') { recoil = VMS.grenade.recoil; if (weapons.grenades <= 0) autoSwitch = 0.5; }   // T57 : plus rien en main
  robotTalk('grenade', speaker(G.enemies, player, null, 18));                  // T46
  for (const e of G.enemies) if (Math.hypot(e.x - player.x, e.z - player.z) < 12) e.wake(player);
  refreshHud();
}

let controlsFrom = 'title';
{                                                          // T73
  const el = document.getElementById('lumi'), out = document.getElementById('lumi-out'), show = () => { el.value = lumi; out.textContent = Math.round(lumi * 100) + ' %'; };
  el.addEventListener('input', () => { lumi = +el.value; show(); try { localStorage.setItem(LUMI.key, lumi); } catch {} });
  show();
}
{                                                          // T76 : compteur d'images par seconde, au choix
  const el = document.getElementById('opt-fps'); let on = true;
  try { on = localStorage.getItem('jh-fps') !== '0'; } catch {}
  const show = () => { el.checked = on; document.getElementById('fps').hidden = !on; };
  el.addEventListener('change', () => { on = el.checked; show(); try { localStorage.setItem('jh-fps', on ? '1' : '0'); } catch {} });
  show();
}
// T83 : commandes tactiles (téléphone) ; sans écran tactile, rien ne s'affiche et rien ne change
const tactile = creerTactile({ input, getState: () => state, getPlayer: () => player, getWeapons: () => weapons, mapOpen: () => mapOpen,
  getScene: () => ({ enemies: G.enemies, level: G.level, mounted: G.mounted }), onPause: () => setState('paused'),
  onChange: on => {
    if (on) { if (document.pointerLockElement) document.exitPointerLock(); } else if (state === 'playing' && !TEST_MODE) input.lock();
    resize(); refreshHelp(); if (G) refreshHud();
  } });
// téléphone : un appel ou un changement d'appli met en pause et sauvegarde
document.addEventListener('visibilitychange', () => {
  if (!tactile.on) return;
  silence(document.hidden);
  if (document.hidden && state === 'playing') { saveTo('auto'); setState('paused'); }
});
// T85 : APK (mises à jour, bouton retour d'Android) et parties à emporter
const maj = creerMaj({ version: VERSION, getState: () => state,
  onRetour() {
    if (state === 'title') return 'quitter';
    if (state === 'playing') { setState('paused'); return; }
    const b = { paused: 'btn-resume', controls: 'btn-keys-back', slots: 'btn-slots-back', credits: 'btn-credits-back', difficulty: 'btn-diff-back', quit: 'btn-quit-cancel', reading: 'btn-note-close', victory: 'btn-victory-menu' }[state];
    if (b) document.getElementById(b).click();
  },
  avantRedemarrage: () => { if (state === 'paused') saveTo('auto'); } });
const controlsScreen = setupControlsScreen({ input, getPlayer: () => player, onBack: () => setState(controlsFrom) });
for (const [id, from] of [['btn-keys', 'title'], ['btn-keys-pause', 'paused']])
  document.getElementById(id).addEventListener('click', () => { controlsFrom = from; controlsScreen.render(); setState('controls'); document.getElementById('controls').dispatchEvent(new Event('ouvert')); });
// T38 : code de triche à la Duke — taper « jhstuff » en jeu donne tout l'arsenal et les ustensiles
let cheatBuf = '';
addEventListener('keydown', e => {
  if (state !== 'playing' || e.key.length !== 1) return;
  cheatBuf = (cheatBuf + e.key.toLowerCase()).slice(-12);
  if (!cheatBuf.endsWith('jhstuff')) return;
  cheatBuf = '';
  for (const id of ORDER) weapons.give(id, weapons.specOf(id).maxAmmo);
  weapons.grenades = 8;
  for (const id of ITEM_ORDER) for (let k = 0; k < 3; k++) player.items.give(id);
  player.jetpack.owned = true; player.jetpack.fuel = 100;
  stats.armor = 100;
  sound('weapon'); say('Triche : tout l\'arsenal !', 3); refreshHud(); refreshInv();
});
input.onLockChange = locked => { if (!locked && state === 'playing' && !TEST_MODE && !tactile.on) setState('paused'); };
addEventListener('keydown', e => {
  if (e.code === 'Escape' && TEST_MODE && state === 'playing') setState('paused');
});
document.querySelectorAll('.version').forEach(el => el.textContent = 'v' + VERSION);

const BAR_H = () => tactile.on ? 40 * echelle(innerHeight) : 96;   // hauteur de la barre d'état (--bar-h dans style.css)
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = vmCamera.aspect = innerWidth / innerHeight;
  // l'arme tenue remonte au-dessus de la barre d'état (comme dans les jeux des années 90)
  vmCamera.setViewOffset(innerWidth, innerHeight, 0, BAR_H() * 0.75, innerWidth, innerHeight);
  camera.updateProjectionMatrix(); vmCamera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize(); applyQuality();

// Boucle à pas fixe (60 Hz) pour une physique stable
const STEP = 1 / 60;
let acc = 0, last = performance.now(), fpsT = 0, frames = 0;
const fpsEl = document.getElementById('fps');
const ENEMY_SOUNDS = { bite: 'bite', charge: 'roar', slam: 'kickHit', crash: 'crash', fuse: 'beep', heal: 'heal' };
let thinkCtx = null, jetT = 0, stepT = 0;
function step() {
  const { level, world, enemies, projectiles } = G;
  if (thinkCtx?.lvl !== level || thinkCtx.me !== player) thinkCtx = {
    lvl: level, player, me: player, projectiles, others: enemies,
    onShot: e => sound({ flyer: 'droneShot', brute: 'bruteShot' }[e.type.kind] || 'enemyShot', { volume: hearing(e) }),
    hurt: (d, e) => { if (!G.decoy) hurt(d, e); },            // T37 : un coup porté au leurre ne blesse pas Jack
    hurtEnemy: (v, d, a) => infightHit(v, d, a),      // T44 : un robot en blesse un autre
    push: (dx, dz, f) => { if (!G.decoy) player.push(dx, dz, f); },
    onEvent: (e, name) => {
      if (name === 'explode') { kamikazeBoom(e); return; }
      if (name === 'spot' || name === 'lost' || name === 'cover') { robotTalk(name, e); return; }   // T46
      if (name === 'heal') robotTalk('heal', e);
      if (name === 'windup') { sound('windup', { volume: hearing(e) * (e.type.kind === 'brute' ? 1 : 0.8) }); return; }   // T45
      sound(ENEMY_SOUNDS[name], { volume: hearing(e) });
      if (name === 'slam' || name === 'crash') shake = Math.max(shake, 0.25);
    },
  };
  // bruits de pas
  const spd = Math.hypot(player.vx || 0, player.vz || 0);
  if (player.onGround && spd > 1.5 && !player.jetpack.active) {
    stepT -= STEP * spd / 5;
    if (stepT <= 0) { stepT = 0.42; sound('step'); }
  } else stepT = 0.05;
  // T37 : ustensiles — sol toxique, stimulant, leurre, vision nocturne
  const under = cellAt(level, Math.floor(player.x / level.cell), Math.floor(player.z / level.cell));
  const toxic = under.hazard === 'toxic' && player.y <= under.floor + 0.05 && !player.jetpack.active;
  const ir = player.items.update(STEP, { toxic });
  G.toxicT = ir.bootsUsed ? 0.3 : Math.max(0, (G.toxicT ?? 0) - STEP);
  if (ir.bootsUsed && !G.bootsOn) speak('boots');              // T67 : elles s'enfilent toutes seules
  G.bootsOn = !!ir.bootsUsed;
  if (ir.damage) speak('toxic');
  if (ir.damage) { G.toxicDmg = (G.toxicDmg ?? 0) + ir.damage; if (G.toxicDmg >= 4) { hurt(G.toxicDmg); G.toxicDmg = 0; if (state !== 'playing') return; } }
  for (const id of ir.ended) { say(ITEMS[id].name + (id === 'nightvision' || id === 'boots' ? ' : à plat.' : ' : terminé.')); if (id === 'holo') endDecoy(); }
  if ((G.invT = (G.invT ?? 0) - STEP) <= 0 || ir.ended.length) { G.invT = 0.25; refreshInv(); }
  player.speedMul = player.items.stim ? STIM.speed : 1;
  const jetWas = player.jetpack.active;
  player.onSlide ??= () => { sound('slide'); speak('slide'); };
  player.update(STEP, input, level);
  if (G.mounted) { turretStep(); if ((G.hudT = (G.hudT ?? 0) - STEP) <= 0) { G.hudT = 0.1; refreshHud(); } }   // T41 : aux commandes de la tourelle
  // T41 : eau — plouf, réserve d'air, noyade
  if (player.swimming !== !!G.wasSwimming) { G.wasSwimming = player.swimming; if (player.swimming) speak('swim'); if (player.swimming && player.vy < -2) { sound('water'); fx.sparks({ x: player.x, y: (waterAt(level, player.x, player.z) ?? player.y) + 0.1, z: player.z }, { x: 0, y: 1, z: 0 }, 24, 0xcfeaff, 3); } }
  const br = G.breath.update(STEP, player.underwater);
  if (br.gasp) sound('jetOff', { volume: 0.5 });
  if (br.damage) { G.drownDmg = (G.drownDmg ?? 0) + br.damage; if (G.drownDmg >= 3) { hurt(G.drownDmg); G.drownDmg = 0; if (state !== 'playing') return; } }
  if (player.onLadder && Math.abs(player.vy) > 0.5 && (G.ladderT = (G.ladderT ?? 0) - STEP) <= 0) { G.ladderT = 0.32; sound('step', { volume: 0.8 }); if (!G.wasLadder) speak('ladder'); G.wasLadder = true; }
  if (!player.onLadder) G.wasLadder = false;
  if (jetWas && !player.jetpack.active) { sound('jetOff'); say('Jetpack à sec !'); }
  weapons.update(STEP);
  if (input.action('fire')) { const c = weapons.cool; fireAction(); if (weapons.cool > c) tactile.vibre(weapons.spec.cooldown < 0.2 ? 8 : 22); }
  else if (G.grenHold != null) { const h = G.grenHold; G.grenHold = null; if (weapons.current === 'grenade') throwGrenade(throwPower(h)); }   // T57
  // T48 : roquettes téléguidées — elles suivent le point visé
  if (projectiles.list.some(p => p.guided)) {
    const o = eye(), d = aimDir(player.yaw, player.pitch), w = raycastLevel(level, o, d, 90);
    const aim = w?.point ?? { x: o.x + d.x * 90, y: o.y + d.y * 90, z: o.z + d.z * 90 };
    for (const p of projectiles.list) if (p.guided) { const v = steer({ x: p.vx, y: p.vy, z: p.vz }, p, aim, ALT.guided.turn, STEP); p.vx = v.x; p.vy = v.y; p.vz = v.z; }
  }
  if (meleePending >= 0 && (meleePending -= STEP) < 0) strike(MELEE.damage * (G.meleeMul ?? 1), MELEE.range, 1.2, false, 'melee');
  if (autoSwitch >= 0 && (autoSwitch -= STEP) < 0 && weapons.empty && weapons.fallback()) { sound('switch'); refreshHud(); }
  // grenades : rebonds, puis explosion (mèche ou contact d'un robot)
  const gr = G.grenades.update(STEP, level, G.barrels.length ? enemies.concat(G.barrels) : enemies);
  if (gr.bounces) sound('bounce');
  for (const g of gr.blasts) { explode(g, GRENADE, 0.5, false); if (state !== 'playing') return; }
  // T34 : charges qui roulent, explosions différées (détonateur), mines laser
  if (G.charges.update(STEP, level, []).bounces) sound('bounce', { volume: 0.6 });
  for (const x of G.delayed) x.t -= STEP;
  for (const x of G.delayed.filter(x => x.t <= 0)) { G.delayed.splice(G.delayed.indexOf(x), 1); explode(x.p, x.spec, x.self ?? 0.5, false); if (state !== 'playing') return; }
  if (G.mines.list.length) {
    const bodies = enemies.filter(e => !e.dead && !e.hidden);
    bodies.push({ x: player.x, z: player.z, y: player.y, radius: 0.35, height: 1.8, jack: true });
    for (const m of G.mines.update(STEP, bodies)) { sound('zap'); explode(m, MINE, 0.6, false); if (state !== 'playing') return; }
  }
  thinkCtx.player = G.decoy ?? player;          // T37 : le leurre attire les robots
  // T38 : robots réduits — on peut passer dessus… et les écraser
  for (const e of enemies) {
    if (e.dead || e.hidden || !e.box) continue;
    const small = e.tiny > 0;
    if (small && !e.boxOut) { removeBox(level, e.box); e.boxOut = true; }
    else if (!small && e.boxOut) { level.boxes.push(e.box); e.boxOut = false; }
    if (small && Math.hypot(e.x - player.x, e.z - player.z) < e.radius + 0.4 && Math.abs(player.y - e.y) < 0.6) {
      e.hit(1); onKill(e, { by: 'crush' }); sound('kickHit'); speak('squish'); fx.sparks({ x: e.x, y: e.y + 0.1, z: e.z }, null, 20, 0xffa040, 3);
    }
  }
  for (const e of enemies) {
    if (e.guard) e.guarded = guardOn(e, world.switches);   // T20 : chef protégé par ses générateurs
    if (e.justGuarded) {
      e.justGuarded = false;
      if (!(G.guardTip > 0)) { G.guardTip = 7; say('Un bouclier protège ' + (e.type?.boss ? 'le ' + e.type.boss.toLowerCase() : 'ce robot') + '. Il est alimenté quelque part…', 3); }
    }
    if (e.justStaggered) {                     // T42 : robot sonné — signal, et l'astuce la première fois
      e.justStaggered = false;
      fx.sparks({ x: e.x, y: e.y + e.height * 0.7, z: e.z }, null, 14, 0xffb040, 3);
      sound('zap', { volume: hearing(e) * 0.6 });
      robotTalk('critical', e);
      if (!G.execTip) { G.execTip = true; say(`Robot sonné : coup de pied (${keyName('kick')})${tactile.on ? '' : ` ou crosse (${keyName('melee')})`} pour l'exécuter !`, 3); }
    }
    if (asleep(e, player)) continue;           // robot lointain au repos : endormi
    const was = e.state;
    e.think(STEP, thinkCtx);
    if (state !== 'playing') return;
    if (was === 'idle' && e.state !== 'idle') sound('alert', { volume: hearing(e) });
  }
  const mirrorPlanes = G.mirrors.list.filter(m => !m.broken).map(m => ({ x: m.d.x + Math.sin(m.d.rot ?? 0) * 0.025, z: m.d.z + Math.cos(m.d.rot ?? 0) * 0.025, y: m.y, w: m.w, h: m.h, nx: Math.sin(m.d.rot ?? 0), nz: Math.cos(m.d.rot ?? 0) }));
  for (const h of projectiles.update(STEP, level, player, G.barrels.length ? enemies.concat(G.barrels) : enemies, mirrorPlanes)) {
    if (h.p.kind === 'rocket') { explode(h); if (state !== 'playing') return; continue; }
    if (h.p.kind === 'shrink') { shrinkHit(h); continue; }
    if (h.friendly) { infightHit(h.enemy, h.damage * INFIGHT.mult, h.p.from, h); if (state !== 'playing') return; continue; }   // T44
    fx.sparks(h, null, 10, 0x60e8ff, 2.5);
    if (h.type === 'player') hurt(h.damage, h.p.from ?? { x: player.x - h.p.vx, z: player.z - h.p.vz }); else sound('plasmaHit');
    if (state !== 'playing') return;
  }
  for (const pk of G.pickups) {
    if (pk.taken || Math.hypot(pk.x - player.x, pk.z - player.z) > 0.9 || Math.abs(pk.y - player.y) > 1.5) continue;
    const r = applyPickup(pk.type, stats, weapons, player);
    if (!r.taken) continue;
    if (r.map) { G.automap.revealAll(); if (mapOpen) drawMap(); }
    pk.taken = true; pk.mesh.visible = false;
    G.triggers.pickup(pk.type);
    sound(r.newWeapon ? 'weapon' : 'pickup');
    { const a = { grenades: 'grenade' }[pk.type] ?? pk.type; if (AIDES[a] && a !== 'map') aides.offer(a); }   // T72
    if (r.newWeapon) speak('weapon'); else if (r.map) speak('map');
    G.nudge.progress();
    say(r.message);
    refreshHud();
  }
  G.time += STEP;
  if (G.autosave.update(STEP, zoneAt(level, player.x, player.z), calmNow)) {      // T69
    const ok = saveTo('auto');
    if (msgTimer <= 0 && (ok || !G.saveWarned)) say(ok ? 'Sauvegarde automatique.' : SAVE_FAIL, ok ? 1.2 : 4);
    if (ok) msgAge = 9;                                  // simple information : le message suivant la remplace aussitôt
    if (!ok) G.saveWarned = true;
  }
  aideStep(STEP);
  G.style.update(STEP);
  for (const z of G.power.update(STEP)) powerChanged(true, z);           // T49 : le courant revient
  chatter.update(STEP);
  {                                                                      // T67 : immobile ou perdu (jamais en plein combat)
    const n = G.nudge.update(STEP, { x: player.x, z: player.z, yaw: player.yaw, acting: !!G.mounted || input.action('fire') });
    if (n && !G.enemies.some(e => !e.dead && !e.hidden && e.state !== 'idle' && Math.hypot(e.x - player.x, e.z - player.z) < 25)) speak(n);
  }
  // T46 : plusieurs robots sur Jack en même temps — « Il est seul ! »
  if ((G.aloneT = (G.aloneT ?? 0) - STEP) <= 0) {
    G.aloneT = 1;
    const on = G.enemies.filter(e => !e.dead && !e.hidden && e.state !== 'idle' && !e.rival && ['shooter', 'brute', 'flyer'].includes(e.type?.kind) && Math.hypot(e.x - player.x, e.z - player.z) < 22);
    if (on.length >= 3) robotTalk('alone', speaker(on, player));
  }
  if ((G.styleT = (G.styleT ?? 0) - STEP) <= 0) { G.styleT = 0.1; refreshStyle(); }
  // T40 : arènes à vagues ; une escouade se prévient (un membre en alerte réveille les autres)
  for (const ev of G.arenas.update(STEP, player, G.enemies)) { arenaEvent(ev); if (state !== 'playing') return; }
  if ((G.squadT = (G.squadT ?? 0) - STEP) <= 0) {
    G.squadT = 0.3;
    for (const e of G.enemies) {
      if (!e.squad || e.dead || e.hidden || e.state === 'idle' || e.panic > 0) continue;
      for (const o of G.enemies) if (o.squad === e.squad && o.state === 'idle' && !o.dead && !o.hidden) o.wake(e.lastSeen ?? player);
    }
  }
  if ((G.mapT = (G.mapT ?? 0) - STEP) <= 0) {          // T39 : la carte se dessine au fil de l'exploration
    G.mapT = 0.2; G.automap.reveal({ x: player.x, z: player.z });
    if (mapOpen) drawMap();
  }
  // T33 : objectif facultatif (vérifié deux fois par seconde)
  if (G.def.bonus && !G.bonusDone && (G.bonusT = (G.bonusT ?? 0) - STEP) <= 0) {
    G.bonusT = 0.5;
    if (bonusDone(G.def.bonus, G)) { G.bonusDone = true; sound('secret'); say('Objectif facultatif accompli !', 3.5); }
  }
  for (const ev of world.update(STEP, player)) {
    if (ev.type === 'secret') { sound('secret'); say(`Secret trouvé ! (${ev.found}/${ev.total})`, 3); speak('secret'); G.nudge.progress(); refreshTally(); }
    if (ev.type === 'key') { sound('key'); say('Carte ' + (KEY_NAMES[ev.color] || ev.color) + ' ramassée.'); speak('key'); G.nudge.progress(); refreshKeys(); }
    if (ev.type === 'door') sound(ev.door.target ? 'door' : 'doorClose');
    if (ev.type === 'lift') sound('door');
    if (ev.type === 'exit') { G.secretExit = ev.secret; finishLevel(); return; }
    if (ev.type === 'teleport') {
      fx.sparks({ x: player.x, y: player.y + 1, z: player.z }, null, 30, 0x60e8ff, 4);
      player.x = ev.to.x; player.z = ev.to.z; player.yaw = ev.to.yaw; player.vy = 0;
      player.y = groundAt(level, player.x, player.z, 0.3);
      cullAll = true;
      fx.sparks({ x: player.x, y: player.y + 1, z: player.z }, null, 30, 0x60e8ff, 4);
      sound('teleport'); speak('teleport');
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
// --- T41 : moments forts ---
function mountTurret(F) {
  if (G.mounted === F) { dismount(); return; }
  G.mounted = F; F.turret.user = player;
  const t = F.turret, back = 0.95;
  player.x = t.x + Math.sin(t.rot) * back; player.z = t.z + Math.cos(t.rot) * back;
  player.yaw = t.rot; player.pitch = 0; player.vx = player.vz = 0;
  sound('switch'); say('Tourelle : tir à volonté (E ou Sauter pour descendre).', 3); speak('turretOn');
  refreshHud();
}
function dismount() {
  if (!G.mounted) return;
  G.mounted.turret.user = null; G.mounted = null;
  sound('switch'); refreshHud();
}
function turretStep() {
  const F = G.mounted, t = F.turret, back = 0.95;
  player.x = t.x + Math.sin(t.rot) * back; player.z = t.z + Math.cos(t.rot) * back;
  player.yaw = t.clampYaw(player.yaw);
  player.pitch = Math.max(-0.5, Math.min(0.45, player.pitch));
  const firing = input.action('fire');
  if (firing && t.tryFire()) {
    tactile.vibre(8);
    const o = { x: t.x - Math.sin(player.yaw) * 0.9, y: t.y + TURRET.eye, z: t.z - Math.cos(player.yaw) * 0.9 };
    sound('mg', { volume: 0.9 }); shake = Math.max(shake, 0.05); punch = Math.min(0.06, punch + 0.006); fx.muzzle(o);
    const d = spreadDirs(player.yaw, player.pitch, 1, TURRET.spread)[0];
    const h = hitscan(G.level, G.enemies.concat(G.barrels), o, d, TURRET.range);
    if (h?.enemy?.isBarrel) { if (h.enemy.hit(TURRET.damage) === 'kill') blastBarrel(h.enemy, 0.05); }
    else if (h?.enemy) {
      const r = shieldBlocks(h.enemy, player, h.point) ? null : h.enemy.hit(TURRET.damage);
      fx.sparks(h.point, null, 5, 0xffd890, 3);
      if (r === 'kill') onKill(h.enemy, { by: 'turret' });
      h.enemy.wake(player); hitMark(false);
    } else if (h) { if (steadySurface(G.level, h.point, h.normal)) fx.decal(h.point, h.normal); fx.sparks(h.point, h.normal, 3, 0xffc080, 2.5); }
    if (t.overheated) { sound('jetOff'); say('Surchauffe !', 1.5); speak('turretHot'); }
  }
  t.update(STEP, firing);
}
// rames de métro qui défilent : les parois « tunnel_rush » glissent, la rame tremble
function trainFrame(dt) {
  for (const t of G.trains) {
    if (!t.on) continue;
    for (const [name, dir] of Object.entries(t.textures ?? { 'tunnel_rush.jpg': 1, 'tunnel_rush_b.jpg': -1 })) {
      const tx = texCache.get(name + '1x1');
      if (tx) tx.offset.x = (tx.offset.x + dir * (t.speed ?? 14) * dt / 2) % 1;
    }
    if (zoneAt(G.level, player.x, player.z) === t.zone) {
      if (!t.greeted) { t.greeted = true; speak('train'); }      // T67
      shake = Math.max(shake, 0.025);
      if ((t.rumbleT = (t.rumbleT ?? 0) - dt) <= 0) { t.rumbleT = 1.1; sound('rumble', { volume: 0.35 }); }
    }
  }
}
// T40 : apparition par téléportation — colonne d'étincelles, le robot grandit en un éclair
function warpIn(e) {
  for (let k = 0; k < 4; k++) fx.sparks({ x: e.x, y: e.y + e.height * (k / 3), z: e.z }, null, 12, 0x60e8ff, 3);
  fx.muzzle({ x: e.x, y: e.y + e.height * 0.5, z: e.z });
  e.sizeK = 0.05;
  sound('teleport', { volume: hearing(e) });
}
// T40 : arènes — portes verrouillées, vagues, libération
function arenaEvent(ev) {
  const a = ev.arena;
  if (ev.type === 'start') { for (const d of a.doors || []) G.world.act({ close: d, lock: true }, player); say('Les portes se verrouillent !', 3); sound('beep'); shake = Math.max(shake, 0.1); }
  if (ev.type === 'wave') { runAction({ spawn: ev.group }); if (a.waves.length > 1) say(`Vague ${ev.n} / ${a.waves.length}`, 2.5); }   // T20 : pas de « Vague 1 / 1 »
  if (ev.type === 'clear') { for (const d of a.doors || []) G.world.act({ open: d, unlock: true }, player); say(a.clearSay ?? 'Arène nettoyée !', 3); sound('secret'); if (a.waves.length > 1) speak('arenaClear'); }   // T20 : clearSay
}
// Actions des déclencheurs côté jeu (le monde gère portes, ascenseurs, éboulements)
function runAction(a) {
  G.world.act(a, player);
  if (a.spawn && G.enemies.some(e => e.group === a.spawn && e.hidden)) speak('ambush');
  if (a.spawn) for (const e of G.enemies) if (e.group === a.spawn && e.hidden) {
    e.reveal(G.level, player);
    warpIn(e);
  }
  if (a.wake) for (const e of G.enemies) if (e.group === a.wake) e.wake(player);
  if (a.say) say(a.say, 3);
  if (a.exit) finishLevel();
  if (a.sound) sound(a.sound);
  if (a.shake) shake = Math.max(shake, a.shake);
  if (a.train) for (const t of G.trains) if (t.id === a.train) t.on = a.on !== false;   // T41 : la rame démarre ou s'arrête
  if (G.power.act(a)) powerChanged(a.power, a.zone);                                // T49 : panne de courant
}
function powerChanged(on, zone) {
  sound(on ? 'powerup' : 'powerdown');
  placeLights(G.lights, player);
  if (on) return;
  shake = Math.max(shake, 0.15);
  const here = zoneAt(G.level, player.x, player.z);
  if (zone == null || zone === here) speak('blackout');     // T67
  if (!torchOn && (zone == null || zone === here) && !G.torchTip) { G.torchTip = true; say(`Panne de courant ! Lampe torche : ${tactile.on ? '' : 'touche '}${keyName('flashlight')}.`, 3.5); }
}
// T90 : une erreur dans une image ne fige plus le jeu ; elle est notée, et la partie se met en pause si elle se répète
let rates = 0;
const contexte = () => ({ version: VERSION, niveau: G?.def?.id, jack: player ? [player.x, player.y, player.z, player.yaw, player.pitch].map(v => Number.isFinite(v) ? +v.toFixed(2) : String(v)) : null, arme: weapons?.current, tactile: !!tactile.on });
function incident(quoi) { try { noter(localStorage, quoi, contexte()); } catch { /* stockage bloqué */ } }
function frame(now) {
  requestAnimationFrame(frame);
  if (perdu) return;
  try { image(now); rates = Math.max(0, rates - 0.25); } catch (e) {     // une image sans pas de simulation réussit toujours : on redescend doucement
    acc = 0; const avant = rates++, trop = avant < 30 && rates >= 30;
    if (avant < 1 || trop) { incident(e?.stack ?? e); (globalThis.reportError ?? console.error)(e); }
    if (trop) rates = 1;
    if (trop && state === 'playing') { setState('paused'); say('Le jeu a rencontré une erreur. Reprends, ou charge ta dernière partie.', 6); }
  }
}
// T90 : 3D coupée par l'appareil (mémoire, mise en veille…) : pause, sauvegarde, puis reprise dès qu'elle revient
let perdu = false;
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault(); perdu = true; incident('affichage 3D coupé');
  if (state === 'playing') { if (stats.health > 0) saveTo('auto'); setState('paused'); }
  document.getElementById('coupure').hidden = false;
});
canvas.addEventListener('webglcontextrestored', () => { perdu = false; document.getElementById('coupure').hidden = true; resize(); });
document.getElementById('btn-relancer').addEventListener('click', () => location.reload());
{ // journal des incidents, dans les Options : le bouton n'apparaît que s'il y a quelque chose à copier
  const b = document.getElementById('btn-incidents');
  document.getElementById('controls').addEventListener('ouvert', () => { b.hidden = !lireIncidents(localStorage).length; });
  b.addEventListener('click', async () => {
    const t = enTexte(lireIncidents(localStorage)), dire = m => { document.getElementById('maj-notice').textContent = m; };
    try { await navigator.clipboard.writeText(t); dire('Journal copié : colle-le dans un message à Claude.'); } catch { dire(t); }
  });
}
function image(now) {
  if (tactile.on && sauteImage(now - last)) return;   // T83 : écran à 120 Hz
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const live = state === 'playing' || state === 'dying' || state === 'deadmenu';
  if (state === 'playing') {
    if (hitStop > 0) hitStop -= dt;                 // T45 : arrêt sur image — le monde se fige un instant
    else if (!tactile.fige()) { tactile.image(dt); acc += dt; }      // T83 : roue des armes ou menu ouvert → le jeu attend
    while (acc >= STEP && state === 'playing') { step(); acc -= STEP; input.flush(); }
    hitArcs(dt);
    msgStep(dt);
    if (subT > 0 && (subT -= dt) <= 0) subEl.classList.remove('show');
    if (robotSubT > 0 && (robotSubT -= dt) <= 0) robotSubEl.classList.remove('show');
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
    if (state === 'playing') { G.fight = combatState(G.enemies, player, G.fight, dt); musicCombat(G.fight.on); }   // T59 : musique calme / combat
    if (state === 'playing') threatFrame(dt);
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
    const zn = zoneAt(G.level, player.x, player.z), zdef = G.def.zones?.[zn] ?? {}, dark = G.power.isOff(zn);
    if (zn !== G.zoneWas) { G.zoneWas = zn; if (zdef.eerie && !dark && !torchOn && state === 'playing') speak('dark'); }   // T67
    G.theme = blend(G.theme, dark ? blackout(themeFor(G.def, zn)) : themeIn(G.def, zn), 1 - Math.exp(-dt * (dark ? 4 : 1.5)));
    // T49 : lampes (grésillement, panne), lampe torche, sons inquiétants, écho
    lampsFrame(); torchFrame();
    const calm = state === 'playing' || state === 'paused';
    if ((zdef.eerie || dark) && state === 'playing') {
      if ((G.eerieT = (G.eerieT ?? 3) - dt) <= 0) {
        // seulement au calme : aucun robot en alerte tout près
        if (G.enemies.some(e => !e.dead && !e.hidden && e.state !== 'idle' && Math.hypot(e.x - player.x, e.z - player.z) < 20)) G.eerieT = 3;
        else { const n = nextEerie(); G.eerieT = n.wait; sound(n.sound, { volume: 0.7 }); G.lastEerie = n.sound; }
      }
    } else G.eerieT = 3;
    reverb(calm ? reverbFor(zdef, themeFor(G.def, zn).ambience) : null);
    applyTheme(G);
    { // T63 : pluie à ciel ouvert, éclairs et tonnerre
      const wet = state === 'playing' && rainy(G.def, cellAt(G.level, Math.floor(player.x / G.level.cell), Math.floor(player.z / G.level.cell))) && !player.underwater;
      rain.update(dt, wet, player.x, player.y, player.z);
      rainLoop(state === 'playing' ? rain.k : 0);
      if (wet && (lightningT -= dt) <= 0) { lightningT = nextLightning(); flashT = 0; setTimeout(() => sound('thunder', { volume: 0.8 }), 400 + Math.random() * 1400); }
      if (flashT >= 0) { flashT += dt; const f = flashAt(flashT); G.lights.userData.hemi.intensity += f * 2.8; G.lights.userData.moon.intensity += f * 1.5; if (flashT > 0.5) flashT = -1; }
    }
    // T37 : vision nocturne (lumière d'ambiance forte + image verte) ; stimulant (bords rouges) ; leurre qui scintille
    const nv = !!player.items?.on.nightvision;
    if (nv) G.lights.userData.hemi.intensity = Math.max(2.5, G.lights.userData.hemi.intensity * 4);
    document.body.classList.toggle('nv', nv && state === 'playing');
    document.body.classList.toggle('stim', !!player.items?.stim && state === 'playing');
    // T41 : sous l'eau (brouillard bleu-vert, image teintée), barre d'air ; rames qui défilent ; tête de la tourelle
    const uw = !!player.underwater && state === 'playing';
    document.body.classList.toggle('underwater', uw);
    if (uw && scene.fog) { scene.fog.color.setHex(0x0b3a4a); scene.fog.near = 0.5; scene.fog.far = 16; }
    ui.air.hidden = !uw && G.breath.ratio >= 1;
    ui.airBar.style.width = G.breath.ratio * 100 + '%';
    trainFrame(dt);
    for (const F of G.fixtures) if (F.turret) {
      const head = F.mesh.getObjectByName('head');
      if (head) { const t = F.turret; head.rotation.y = (G.mounted === F ? player.yaw : t.rot) - t.rot; head.children[0] && (head.children[0].rotation.x = G.mounted === F ? player.pitch : 0); }
    }
    if (G.decoy) G.decoy.mesh.material.opacity = 0.55 + Math.random() * 0.35;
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
      } else { const m = plasmaMesh(np++); m.visible = true; m.position.set(p.x, p.y, p.z); m.children[1].material.color.setHex(p.kind === 'shrink' ? 0x40ff60 : 0x40e0ff); m.children[0].material = p.kind === 'shrink' ? shrinkMat : plasmaMat; }
    }
    for (let k = np; k < plasmaPool.length; k++) plasmaPool[k].visible = false;
    let ng = 0;
    for (const p of G.grenades.list) {
      const m = grenadeMesh(ng++);
      m.visible = true; m.position.set(p.x, p.y - 0.02, p.z); m.rotation.set(p.spin, p.spin * 0.6, 0);
    }
    for (let k = ng; k < grenadePool.length; k++) grenadePool[k].visible = false;
    // T34 : charges posées (voyant qui clignote), mines et leur rayon rouge
    G.charges.list.forEach((p, k) => {
      const m = chargeMesh(k);
      m.visible = true; m.position.set(p.x, p.y - CHARGE.r, p.z); m.rotation.y = p.spin * 0.3;
      m.getObjectByName('led').visible = Math.floor(now / 400) % 2 === 0;
    });
    for (let k = G.charges.list.length; k < chargePool.length; k++) chargePool[k].visible = false;
    G.mines.list.forEach((p, k) => {
      const m = mineMesh(k);
      m.visible = true;
      if (p.floor) { m.position.set(p.x, p.y, p.z); m.rotation.set(-Math.PI / 2, 0, 0); }   // T57 : couchée, voyant vers le haut
      else { m.position.set(p.x - p.nx * 0.03, p.y, p.z - p.nz * 0.03); m.rotation.set(0, Math.atan2(p.nx, p.nz), 0); }
      const beam = m.userData.beam;
      beam.visible = p.arm <= 0 && !p.floor; beam.scale.z = p.len;
      beam.material.opacity = 0.45 + Math.random() * 0.25;
    });
    for (let k = G.mines.list.length; k < minePool.length; k++) minePool[k].visible = false;
    // T35 : boucliers devant les soldats, rayons de soin, barre de vie du mini-boss
    let boss = null;
    for (const e of G.enemies) {
      if (e.shieldMesh) {
        const s = e.shieldMesh, on = !e.dead && !e.hidden, h = e.heading;
        s.visible = on;
        if (on) { s.position.set(e.x + Math.sin(h) * (e.radius + 0.18), e.y + s.userData.h / 2 + 0.05, e.z + Math.cos(h) * (e.radius + 0.18)); s.rotation.y = h; s.material.opacity = 0.75 + Math.sin(now / 90) * 0.15; }
      }
      if (e.crown && !e.dead) { e.crown.visible = !e.hidden; e.crown.position.set(e.x, e.y + e.height + 0.35 + Math.sin(now / 250) * 0.05, e.z); e.crown.rotation.y = now / 400; }
      if (e.beam) {
        const t = !e.dead && e.healing;
        e.beam.visible = !!t;
        if (t) {
          const a = { x: e.x, y: e.y + e.height * 0.4, z: e.z }, b = { x: t.x, y: t.y + t.height * 0.6, z: t.z };
          e.beam.position.set(a.x, a.y, a.z); e.beam.lookAt(b.x, b.y, b.z);
          e.beam.scale.set(3, 3, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
          e.beam.material.opacity = 0.45 + Math.random() * 0.3;
        }
      }
      if (e.type?.boss && !e.dead && !e.hidden && e.state !== 'idle' && Math.hypot(e.x - player.x, e.z - player.z) < 45) boss = e;
    }
    ui.boss.hidden = !boss || state !== 'playing';
    if (boss && !boss.greeted && state === 'playing') { boss.greeted = true; speak(boss.type.final ? 'finalSeen' : 'bossSeen'); }   // T67
    if (G.guardTip > 0) G.guardTip -= gdt;
    ui.boss.classList.toggle('garde', !!boss?.guarded);                                                   // T20 : barre grisée sous le bouclier
    if (boss) { ui.bossName.textContent = boss.type.boss; ui.bossBar.style.width = Math.max(0, boss.health / boss.maxHealth * 100) + '%'; }
    if (boss?.justPhased) { const P = PHASES[boss.justPhased]; boss.justPhased = 0; say(boss.type.boss + ' : ' + P.say, 2.5); sound('alert'); shake = Math.max(shake, 0.35); }   // T63
    for (let k = nr; k < rocketPool.length; k++) rocketPool[k].visible = false;
    for (const pk of G.pickups) if (!pk.taken) {
      pk.mesh.rotation.y = now / 700 + pk.phase;
      pk.mesh.position.y = pk.y + 0.15 + Math.sin(now / 400 + pk.phase) * 0.06;
    }
    G.worldMeshes.update(now / 1000);
    // T32 : jets d'eau des bouches d'incendie cassées (de près seulement) ; bruit d'eau quand on est à côté
    if (live) for (const F of G.fixtures) {
      if (!F.jet) continue;
      const d = Math.hypot(F.f.x - player.x, F.f.z - player.z);
      if (d > 25) continue;
      F.drops = (F.drops ?? 0) + dt * 80;                     // 80 gouttes par seconde, quelle que soit la cadence
      const n = Math.floor(F.drops); F.drops -= n;
      if (n) fx.jet({ x: F.f.x, y: F.target.y + 0.62, z: F.f.z }, n, 0x7fb8e0);
      if (d < 7 && (F.splash = (F.splash ?? 0) - dt) <= 0) { F.splash = 0.7; sound('water', { volume: Math.max(0.2, 1 - d / 7) }); }
    }
    // caméra : à la mort, elle s'affaisse au sol en basculant
    const fall = deathT >= 0 ? Math.min(1, deathT / 0.9) : 0;
    const ease = 1 - (1 - fall) ** 3;
    camera.position.set(player.x, player.y + ((player.eye ?? PLAYER.eye) - 1.3 * ease) + (player.stepOffset || 0), player.z);
    // T30 : la vue sursaute au tir puis redescend toute seule (la visée ne bouge pas)
    punch *= Math.exp(-dt * 9); punchYaw *= Math.exp(-dt * 9);
    G.slideRoll = (G.slideRoll ?? 0) + ((player.sliding ? 0.07 : 0) - (G.slideRoll ?? 0)) * Math.min(1, dt * 10);   // T36 : la vue penche en glissade
    camera.rotation.set(player.pitch + ease * 0.5 + punch, player.yaw + punchYaw, ease * 0.9 + G.slideRoll, 'YXZ');
    if (shake > 0) {
      shake = Math.max(0, shake - dt);
      camera.rotation.x += (Math.random() - 0.3) * shake * 0.25;
      camera.rotation.y += (Math.random() - 0.5) * shake * 0.15;
    }
  }
  if (state === 'intro' && player) introFrame(dt);   // T63
  renderer.clear();
  if (G?.ship) shipFrame(G.ship, camera);
  renderer.render(scene, camera);
  if (state === 'playing') showViewmodel(vmKey());
  if (viewmodel) viewmodel.visible = !(player?.tiny > 0) && !G?.mounted;
  if (viewmodel && state === 'playing') {
    const moving = Math.min(1, Math.hypot(player.vx || 0, player.vz || 0) / 5);
    // recul ; mouvement de pompe (fusil) ; arme qui descend/remonte au changement
    const sinceShot = weapons.spec.cooldown - weapons.cool;
    recoil = Math.max(0, recoil - dt * (vmId === 'machinegun' ? 12 : 5));
    const pump = vmId === 'shotgun' && weapons.cool > 0 && sinceShot > 0.3 && sinceShot < 0.75 ? Math.sin((sinceShot - 0.3) / 0.45 * Math.PI) : 0;
    let lower = weapons.switchT > 0 ? Math.sin(weapons.switchT / 0.3 * Math.PI) * 0.35 : 0;
    // grenade : l'arme s'efface un instant vers le bas pendant le lancer
    if (throwT >= 0) { throwT += dt; lower = Math.max(lower, Math.sin(Math.min(1, throwT / 0.4) * Math.PI) * 0.18); if (throwT >= 0.4) throwT = -1; }
    // coup de crosse : l'arme part en avant et pivote (crosse vers l'ennemi)
    const m = weapons.meleeT > 0 ? Math.sin((1 - weapons.meleeT / MELEE.time) * Math.PI) : 0;
    const jitter = (vmId === 'machinegun' || vmId === 'drill') && recoil > 0.05 ? (Math.random() - 0.5) * 0.01 : 0;
    // T65 : le burin frappe et la machine s'avance tant qu'on fore
    tirT = Math.max(0, tirT - dt);
    const pousse = vmId === 'drill' && marteau ? marteau.maj(dt, tirT > 0) : 0;
    armes[vmId]?.maj(dt, { tir: tirT > 0, recul: recoil / VMS[vmId].recoil, pompe: pump });   // T66 : pièces mobiles
    viewmodel.position.set(VM_REST.x + jitter - m * 0.12, VM_REST.y + Math.sin(now / 130) * 0.012 * moving - pump * 0.06 - lower + m * 0.04, VM_REST.z + recoil * 0.14 + pump * 0.05 - m * 0.22 - pousse * 0.13);
    viewmodel.rotation.set(recoil * 0.35 - pump * 0.15 - m * 0.5, m * 0.9, pump * 0.2 + m * 0.6);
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
  miniFrame();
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
}

window.__jh = { THREE, leg, fx, renderer, scene, camera, get state() { return state; }, assetsReady: false, loadedModels: () => [...loaded] };
if (TEST_MODE) {
  window.__jh.vm = { models: vmModels, camera: vmCamera, armes, get marteau() { return marteau; }, get id() { return vmId; } };   // T65, T66
  window.__jh.loadLevel = async def => { await loadLevel(def); play(); };
  window.__jh.texOffset = name => texCache.get(name + '1x1')?.offset.x ?? null;   // T41
  window.__jh.kill = name => { const e = G.enemies.find(e => e.name === name); if (e && e.hit(1e6) === 'kill') onKill(e, { by: 'test' }); };   // T40
  window.__jh.setLumi = v => { lumi = v; };                                  // T73
  window.__jh.say = (t, s) => say(t, s);                                    // T76
  window.__jh.readNote = k => openNote(k);                                  // T69
  window.__jh.zoneAt = (x, z) => zoneAt(G.level, x, z);
  window.__jh.updateReady = () => newVersion();
  Object.defineProperty(window.__jh, 'autosave', { get: () => G.autosave });
  window.__jh.finish = (secret = null) => { G.secretExit = secret; finishLevel(); };                    // T68
  Object.defineProperty(window.__jh, 'returnAfter', { get: () => G.returnAfter });
  window.__jh.lightsOn = () => G.lights.userData.pool.filter(l => l.intensity > 0).length;
}

// Chargement initial : niveau en fond de l'écran titre + arme en main
const assetsReady = Promise.all([
  loadLevel(LEVEL_DEF),
  ...Object.entries(VMS).map(([id, v]) => (v.build ? Promise.resolve(v.build()) : loadModel(v.path, v.h, { rotY: v.rotY, tint: v.tint })).then(m => {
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
const newBtn = document.getElementById('btn-new');
assetsReady.then(() => { gameLoaded = true; refreshLast(); newBtn.disabled = false; newBtn.textContent = 'Nouvelle partie'; window.__jh.assetsReady = true; })
  .catch(e => { console.error('Modèles : ' + e.message); newBtn.textContent = 'Chargement impossible : recharge la page'; });
// « Nouvelle partie » attend la fin du chargement initial
document.getElementById('btn-new').addEventListener('click', e => { if (!gameLoaded) e.stopImmediatePropagation(); }, true);
tactile.demarrer();
requestAnimationFrame(frame);
setState('title');

// T69 : recharger la page ferait perdre la partie en pause ; la nouvelle version attend l'écran titre
function newVersion() { updateReady = true; if (state === 'title') location.reload(); }
if ('serviceWorker' in navigator && !NATIF && !TEST_MODE && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  // Nouvelle version installée → rechargement automatique (une fois), hors partie en cours
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;
    reloaded = true; newVersion();
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}
