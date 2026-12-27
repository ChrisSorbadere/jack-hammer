import * as THREE from 'three';
import { cellAt } from './level.js';
import { loadModel } from './assets.js';

const KEY_COLORS = { red: 0xff3030, blue: 0x3080ff, yellow: 0xffd020 };

// Meshes des éléments animés : panneaux de porte, plateformes d'ascenseur, cartes-clés, interrupteurs.
let _glow = null;
function glowTex() {
  if (_glow) return _glow;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (_glow = new THREE.CanvasTexture(cv));
}

// real : textures réalistes (portes en bois, porte rouge en volet métallique teinté, plateau en tôle à motif)
export function createWorldMeshes(world, tex, real = false) {
  const lvl = world.lvl, c = lvl.cell;
  const group = new THREE.Group();
  // doors.png : moitié gauche = porte métallique rouge, moitié droite = porte en bois
  const doorTex = (name, half) => { const t = tex(name).clone(); t.repeat.set(0.5, 1); t.offset.set(half * 0.5, 0); t.needsUpdate = true; return t; };
  const mats = real ? {
    door: new THREE.MeshLambertMaterial({ map: tex(lvl.def?.doorLook?.tex ?? 'wooden_garage_door.jpg'), color: lvl.def?.doorLook?.color ?? 0xffffff }),
    red: new THREE.MeshLambertMaterial({ map: tex('painted_metal_shutter.jpg'), color: 0xd04030 }),
    gate: new THREE.MeshLambertMaterial({ map: tex('bars.png'), alphaTest: 0.5, side: THREE.DoubleSide }),
    lift: new THREE.MeshLambertMaterial({ map: tex('metal_grate_rusty.jpg') }),
  } : {
    door: new THREE.MeshLambertMaterial({ map: doorTex('doors.png', 1) }),
    red: new THREE.MeshLambertMaterial({ map: doorTex('doors.png', 0) }),
    gate: new THREE.MeshLambertMaterial({ map: tex('bars.png'), alphaTest: 0.5, side: THREE.DoubleSide }),
    lift: new THREE.MeshLambertMaterial({ map: tex('metal.png'), color: 0xd0c090 }),
  };
  const solidAt = (i, j) => cellAt(lvl, i, j).solid;

  const doorMeshes = [];
  for (const d of world.doors) for (const { i, j, cell } of d.cells) {
    // le panneau suit la ligne des murs voisins
    const alongX = solidAt(i - 1, j) || solidAt(i + 1, j) || world.doors.some(o => o === d && o.cells.some(e => e.j === j && Math.abs(e.i - i) === 1));
    const h = cell.baseCeil - cell.baseFloor;
    const geo = new THREE.BoxGeometry(alongX ? c : 0.25, 1, alongX ? 0.25 : c);
    // mur coulissant secret : bloc plein habillé comme le mur
    const secretMat = d.secret && new THREE.MeshLambertMaterial({ map: tex(cell.wallTex || 'wall.png') });
    const mesh = new THREE.Mesh(d.secret ? new THREE.BoxGeometry(c, 1, c) : geo, d.secret ? secretMat : d.locked ? mats.gate : d.key ? mats.red : mats.door);
    mesh.position.set((i + 0.5) * c, 0, (j + 0.5) * c);
    mesh.castShadow = true;
    group.add(mesh);
    doorMeshes.push({ mesh, cell, h });
  }

  const liftMeshes = [];
  for (const l of world.lifts) for (const { i, j, cell } of l.cells) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(c - 0.02, 1, c - 0.02), mats.lift);
    mesh.position.set((i + 0.5) * c, 0, (j + 0.5) * c);
    mesh.receiveShadow = true;
    group.add(mesh);
    liftMeshes.push({ mesh, cell });
  }

  const keyMeshes = world.keys.map(k => {
    const color = KEY_COLORS[k.color] ?? 0xffffff;
    const m = new THREE.Group();
    // carte-clé du Sci-Fi Essentials Kit, teintée à la couleur de la porte, avec un halo
    loadModel('assets/props/keycard.json', 0.5, { tint: color, glow: color }).then(card => { card.rotation.x = 0.25; m.add(card); });
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
    halo.scale.setScalar(0.7); halo.position.y = 0.25;
    m.add(halo);
    // faisceau lumineux vertical de la couleur de la carte : on la repère de loin, même posée en hauteur
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.22, 7, 10, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = 3.5; beam.name = 'key-beam';
    m.add(beam);
    const floor = cellAt(lvl, Math.floor(k.x / c), Math.floor(k.z / c)).floor;
    k.y = floor;
    m.position.set(k.x, floor + 0.8, k.z);
    group.add(m);
    return { k, m };
  });

  // sorties : dalle lumineuse verte qui pulse
  const exitMat = new THREE.MeshBasicMaterial({ color: 0x30ff70, transparent: true, opacity: 0.55, depthWrite: false });
  const exitMeshes = world.exits.flat().map(({ i, j, cell }) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(c * 0.8, c * 0.8), exitMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((i + 0.5) * c, cell.floor + 0.03, (j + 0.5) * c);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x30ff70, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 }));
    halo.scale.set(c * 1.2, 2.2, 1); halo.position.set((i + 0.5) * c, cell.floor + 1, (j + 0.5) * c);
    group.add(m, halo);
    return m;
  });
  // téléporteurs : disque lumineux, colonne de lumière et halo ; éteints = disque à peine visible
  const tpMeshes = world.teleports.map(t => {
    const floor = cellAt(lvl, Math.floor(t.x / c), Math.floor(t.z / c)).floor;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.75, 32), new THREE.MeshBasicMaterial({ color: 0x40e0ff, transparent: true, opacity: 0.7, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(t.x, floor + 0.04, t.z);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.75, 2.6, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x40e0ff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.set(t.x, floor + 1.3, t.z);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x40e0ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }));
    halo.scale.set(2.2, 2.2, 1); halo.position.set(t.x, floor + 0.3, t.z);
    group.add(disc, beam, halo);
    return { t, disc, beam, halo };
  });
  const switchMeshes = world.switches.map(s => {
    const m = new THREE.Group();
    // interrupteur caché : petit, dans le ton du mur ; à abattre : cible ronde
    const k = s.hidden ? 0.45 : 1;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.3 * k, 0.45 * k, 0.3 * k), new THREE.MeshLambertMaterial({ color: s.hidden ? 0x6a5a4c : 0x555a66 }));
    const lamp = s.shootable
      ? new THREE.Mesh(new THREE.CylinderGeometry(0.11 * k + 0.04, 0.11 * k + 0.04, 0.32 * k + 0.02, 16), new THREE.MeshBasicMaterial({ color: 0xff2020 }))
      : new THREE.Mesh(new THREE.BoxGeometry(0.12 * k, 0.12 * k, 0.34 * k), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
    if (s.shootable) lamp.rotation.z = Math.PI / 2; else lamp.position.y = 0.08 * k;
    m.add(plate, lamp);
    const floor = cellAt(lvl, Math.floor(s.x / c), Math.floor(s.z / c)).floor;
    m.position.set(s.x, floor + (s.y ?? 1.25), s.z);
    group.add(m);
    return { s, lamp };
  });

  function update(time) {
    for (const { mesh, cell, h } of doorMeshes) {
      // panneau visible entre le plafond actuel de la case (bas de la porte) et le linteau
      const vis = Math.max(0.001, Math.min(h, cell.baseCeil - cell.ceil));
      mesh.scale.y = vis;
      mesh.position.y = cell.ceil + vis / 2;
      mesh.visible = vis > 0.01;
    }
    for (const { mesh, cell } of liftMeshes) {
      const hh = Math.max(0.1, cell.floor - cell.baseFloor + 0.1);
      mesh.scale.y = hh;
      mesh.position.y = cell.floor + 0.02 - hh / 2;
    }
    for (const { k, m } of keyMeshes) {
      m.visible = !k.taken;
      m.rotation.y = time * 2;
      m.position.y = k.y + 0.6 + Math.sin(time * 3) * 0.08;
    }
    exitMat.opacity = 0.4 + Math.sin(time * 4) * 0.2;
    for (const { s, lamp } of switchMeshes) lamp.material.color.setHex(s.on ? 0x30ff40 : s.hidden ? 0x802020 : 0xff2020);
    for (const { t, disc, beam, halo } of tpMeshes) {
      const pulse = 0.5 + Math.sin(time * 5 + t.x) * 0.5;
      disc.material.opacity = t.active ? 0.5 + pulse * 0.3 : 0.12;
      beam.visible = halo.visible = t.active;
      beam.material.opacity = 0.12 + pulse * 0.1;
      beam.rotation.y = time;
    }
  }
  update(0);
  return { group, update };
}
