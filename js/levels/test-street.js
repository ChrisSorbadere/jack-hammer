// Niveau d'essai : une rue, un hall (porte, escalier, ascenseur, mezzanine), un local fermé par une porte rouge
// (clé sur le toit) dont l'interrupteur ouvre la grille de l'armurerie, côté trottoir.
const legend = {
  '#': { solid: true, top: 9.6, wallTex: 'wall.png' },
  'W': { solid: true, top: 9.6, wallTex: 'wall.png' },
  'B': { solid: true, top: 12.8, wallTex: 'wall_lines.png' },
  's': { zone: 'rue', floor: 0, ceil: Infinity, floorTex: 'asphalt.png' },
  '_': { zone: 'rue', floor: 0.2, ceil: Infinity, floorTex: 'concrete_pavers.jpg' },
  'h': { zone: 'hall', floor: 0.2, ceil: 6.6, floorTex: 'tiles.png', ceilTex: 'roof_plates.png', wallTex: 'metal_wall.png', top: 9.6 },
  'm': { zone: 'hall', floor: 3.2, ceil: 6.6, floorTex: 'planks.png', wallTex: 'metal_wall.png', top: 9.6 },
  'D': { zone: 'hall', floor: 0.2, ceil: 2.8, floorTex: 'tiles.png', wallTex: 'wall.png', top: 9.6, door: {} },
  'K': { zone: 'hall', floor: 0.2, ceil: 2.8, floorTex: 'tiles.png', wallTex: 'metal_wall.png', top: 9.6, door: { key: 'red' } },
  'G': { zone: 'rue', floor: 0.2, ceil: 3.0, floorTex: 'concrete.png', wallTex: 'wall_lines.png', top: 12.8, door: { id: 'armurerie', locked: true } },
  'c': { zone: 'hall', floor: 0.2, ceil: 3.2, floorTex: 'tiles.png', ceilTex: 'roof_plates.png', wallTex: 'metal_wall.png' },
  'a': { zone: 'rue', floor: 0.2, ceil: Infinity, floorTex: 'concrete.png' },
  // T12 : mur coulissant secret, mur fissuré, conduit bas, zones secrètes
  'S': { zone: 'rue', floor: 0.2, ceil: 2.8, door: { secret: true }, wallTex: 'wall_lines.png', top: 12.8 },
  'X': { solid: true, top: 12.8, wallTex: 'crack:wall_lines.png', breakable: { floor: 0.2, ceil: 2.8 } },
  'o': { zone: 'rue', floor: 0.2, ceil: 1.4, floorTex: 'metal.png', ceilTex: 'metal.png', wallTex: 'metal_wall.png', top: 12.8 },
  'Z': { zone: 'rue', floor: 0.2, ceil: 2.8, floorTex: 'planks.png', ceilTex: 'roof_plates.png', wallTex: 'wall_garage.png', top: 12.8, secret: true },
  'z': { zone: 'rue', floor: 0.2, ceil: 2.8, floorTex: 'tiles.png', ceilTex: 'roof_plates.png', wallTex: 'wall_lines.png', top: 12.8, secret: true },
  'L': { zone: 'hall', lift: { id: 'ascenseur-hall', low: 0.2, high: 3.2 }, ceil: 6.6, floorTex: 'metal.png', wallTex: 'metal_wall.png', top: 9.6 },
  'R': { zone: 'rue', floor: 3.2, ceil: Infinity, floorTex: 'roof_plates.png', stepTex: 'wall_garage.png' },
};
// Escalier intérieur '1'..'8' (0,4 → 3,2 m) sous le grand plafond du hall
for (let d = 1; d <= 8; d++) legend[d] = { zone: 'hall', floor: d * 0.4, ceil: 6.6, floorTex: 'planks.png', wallTex: 'metal_wall.png', top: 9.6 };
// Escalier extérieur 'q'..'y' (0,4 → 3,2 m) à ciel ouvert
'qrtuvwxy'.split('').forEach((ch, k) => { if (legend[ch]) throw new Error('lettre de légende en double : ' + ch); legend[ch] = { zone: 'rue', floor: (k + 1) * 0.4, ceil: Infinity, floorTex: 'concrete.png' }; });

// T12b : annexe à l'est de la rue (cour, couloir, arène) pour essayer les déclencheurs
const annex = {
  'k': { zone: 'cour', floor: 0, ceil: Infinity, floorTex: 'concrete.png' },
  'n': { zone: 'annexe', floor: 0.2, ceil: 4.4, floorTex: 'metal.png', ceilTex: 'roof_plates.png', wallTex: 'metal_wall.png', top: 9.6 },
  'e': { zone: 'annexe', floor: 0.2, ceil: 2.8, floorTex: 'concrete.png', ceilTex: 'roof_plates.png', wallTex: 'wall_lines.png', top: 9.6 },
  'P': { zone: 'annexe', floor: 0.2, ceil: 2.8, floorTex: 'concrete.png', wallTex: 'metal_wall.png', top: 9.6, door: { id: 'annexe', locked: true } },
  'T': { zone: 'annexe', floor: 0.2, ceil: 2.8, floorTex: 'concrete.png', wallTex: 'metal_wall.png', top: 9.6, door: { id: 'chrono', locked: true, timed: 3 } },
  'F': { zone: 'cour', fake: true, top: 12.8, wallTex: 'wall_lines.png' },                         // faux mur (T12f)
  'p': { zone: 'cour', floor: 0, ceil: 3, floorTex: 'concrete.png', ceilTex: 'roof_plates.png', wallTex: 'wall_garage.png', secret: true },
  'E': { zone: 'annexe', floor: 0.2, ceil: 4.4, floorTex: 'metal.png', ceilTex: 'roof_plates.png', wallTex: 'metal_wall.png', top: 9.6, exit: true },
  'Q': { zone: 'annexe', floor: 0.2, ceil: 2.8, floorTex: 'concrete.png', wallTex: 'metal_wall.png', top: 9.6, door: { id: 'sortie', locked: true } },
};
for (const ch in annex) { if (legend[ch]) throw new Error('lettre de légende en double : ' + ch); legend[ch] = annex[ch]; }
const east = [
  '###############',
  '#kkkkk#nnnnnnE#',
  '#kkkkk#nnnnnnn#',
  '#kkkkkQnnnnnnn#',
  '#kkkkk#nnnnnnn#',
  '#kkkkk#nnnnnnn#',
  '#kkkkk######T##',
  '#kkkkk######e##',
  'kkkkkk######e##',
  'kkkkkkPeeeeee##',
  'kkkkkk######e##',
  '#kkkkk######e##',
  '#BFBBB######e##',
  '#ppp###########',
  '###############',
  '###############',
];
const quad = (name, x, z, rot, enemy, extra = {}) => [name, 'assets/scifi/quadshell.json', enemy.type === 'crawler' ? 0.7 : 1.5, x, z, rot, 0.7,
  { anim: 'Idle', ...(enemy.type === 'crawler' ? { tint: 0xff7060, glow: 0xff3020 } : {}), ...extra, enemy }];

export default {
  id: 'rue-essai',
  name: 'Rue d\'essai',
  // T12d : thèmes de zone (brouillard, lumière d'ambiance, son), transition douce
  zones: {
    rue: { ambience: 'out' },
    cour: { ambience: 'chantier' },
    hall: { fog: [0x16130f, 14, 60], hemi: [0xd8c0a0, 0x2a2018, 0.65], ambience: 'in' },
    annexe: { fog: [0x1c0b08, 6, 34], hemi: [0xff9070, 0x200808, 0.45], moon: 0.2, ambience: 'in' },
  },
  cell: 2,
  legend,
  start: [2, 9],
  rows: [
    '##########################',
    '#mmmmmmmm#hhhhhhhhh#ccccc#',
    '#mmmmmmmmmhhhhhhhhhKccccc#',
    '#87654321Lhhhhhhhhh#######',
    '#hhhhhhhhhhhhhhhhhhhhhhhh#',
    '#hhhhhhhhhhhhhhhhhhhhhhhh#',
    '#WWWWWWWWWWDDWWWWWWWWWWWW#',
    '#________________________#',
    '#ssssssssssssssssssssssss#',
    '#ssssssssssssssssssssssss#',
    '#ssssssssssssssssssssssss#',
    '#________________________#',
    '#BBSB_qrtuvwxyRRRRRRBGGBX#',
    '#ZZZo_____RRRRRRRRRRBaaBz#',
    '#BBBBBBBBBRRRRRRRRRRBBBBB#',
    '##########################',
  ].map((r, j) => r.slice(0, 25) + east[j]),
  keys: [{ color: 'red', x: 29, z: 25 }],
  pickups: [
    { type: 'shells', x: 10, z: 21 },
    { type: 'health', x: 30, z: 15 },
    { type: 'health', x: 44, z: 22.6 },
    { type: 'medkit', x: 40, z: 10 },
    { type: 'armor', x: 6, z: 4 },
    { type: 'machinegun', x: 46, z: 3.2 },
    { type: 'bullets', x: 44, z: 5 },
    { type: 'bullets', x: 24, z: 27 },
    { type: 'rocket', x: 43, z: 27 },
    { type: 'rockets', x: 45, z: 27 },
    { type: 'jetpack', x: 10, z: 3 },
    { type: 'armor', x: 3.5, z: 27 },
    { type: 'rockets', x: 6, z: 27 },
    { type: 'medkit', x: 49, z: 27 },
    { type: 'fuel', x: 20, z: 15 },
    { type: 'fuel', x: 36, z: 25 },
    { type: 'shells', x: 74, z: 24 },
    { type: 'medkit', x: 71, z: 7 },
    { type: 'rockets', x: 66, z: 10 },
    { type: 'armor', x: 53, z: 27 },
  ],
  switches: [
    { x: 49.75, z: 4, target: 'armurerie' },
    { id: 'cour-a', x: 52.25, z: 5 },
    { id: 'cour-b', x: 61.75, z: 22 },
    { x: 75, z: 25.75, target: 'chrono' },
    { id: 'cible', x: 57, z: 2.25, y: 2.4, shootable: true, hidden: true },   // tout en haut du mur nord de la cour
  ],
  // T12g : miroir dans la salle forte
  mirrors: [{ x: 45, z: 2.02, y: 1.5, w: 3, h: 1.8, rot: 0 }],
  fixtures: [{ kind: 'hydrant', x: 3.5, z: 15.4 }],
  // T12f : téléporteurs (le placard derrière le faux mur ; retour de l'arène vers la rue)
  teleports: [
    { id: 'placard', x: 56.5, z: 27, to: [22, 27, -Math.PI / 2], active: false },
    { id: 'retour', x: 75, z: 10, to: [8, 18, -Math.PI / 2], oneWay: false, active: false },
  ],
  barrels: [{ x: 56, z: 14 }, { x: 57.1, z: 14.6 }, { x: 55.9, z: 15.2 }, { x: 44, z: 15.4 }, { x: 45.1, z: 15.9 }, { x: 65.2, z: 2.8 }, { x: 77, z: 11.2 }],
  triggers: [
    { when: { switches: ['cour-a', 'cour-b'] }, do: [{ open: 'annexe' }, { say: 'Accès à l\'annexe déverrouillé.' }] },
    { when: { enter: [35, 9, 37, 12] }, do: [{ collapse: [[32, 9], [33, 9]], tex: 'rock.png' }, { say: 'Ça s\'effondre derrière toi !' }] },
    { when: { enter: [32, 1, 38, 5] }, do: [{ close: 'chrono', lock: true }, { spawn: 'arene' }, { say: 'Embuscade !' }] },
    { when: { killed: 'arene' }, delay: 0.8, do: [{ open: 'sortie' }, { say: 'La sortie s\'ouvre.' }] },
    { when: { key: 'red' }, delay: 0.5, do: [{ spawn: 'toit' }] },
    { when: { switches: ['cible'] }, do: [{ teleport: 'placard', on: true }, { say: 'Quelque chose s\'est allumé quelque part…' }] },
    { when: { killed: 'arene' }, delay: 1.5, do: [{ teleport: 'retour', on: true }] },
  ],
  lights: [
    { x: 30, y: 6, z: 8, color: 0xffe0b0, intensity: 60, distance: 26 },
    { x: 14, y: 6, z: 8, color: 0xb0d0ff, intensity: 45, distance: 22 },
    { x: 12, y: 5, z: 18, color: 0xffb070, intensity: 50, distance: 24 },
    { x: 38, y: 5, z: 20, color: 0xffb070, intensity: 50, distance: 24 },
    { x: 71, y: 3.8, z: 7, color: 0xff8060, intensity: 45, distance: 18 },
    { x: 70, y: 2.5, z: 19, color: 0xb0d0ff, intensity: 20, distance: 12 },
  ],
  props: [
    ['truck', 'assets/urban/truck-green.json', 3.0, 34, 19, Math.PI / 2, 0.95],
    ['dumpster', 'assets/urban/detail-dumpster-closed.json', 1.4, 8, 15.2, 0, 1],
    ['barrier', 'assets/urban/detail-barrier-strong-type-a.json', 1.0, 22, 18, 0, 1],
    // Envahisseurs : soldat, drone, mini-araignées (essaim), brute ; le boss reste passif jusqu'à T20 : [.., options { anim, fly, tint, glow, enemy: { health } }]
    ['drone', 'assets/scifi/drone.json', 1.0, 18, 19, -Math.PI / 2, 0.8, { anim: 'Idle', fly: 2.4, enemy: { health: 30, type: 'drone' } }],
    ['soldat', 'assets/scifi/quadshell.json', 1.5, 27, 18, -Math.PI / 2, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier' } }],
    ['rampant', 'assets/scifi/quadshell.json', 0.7, 13, 22.6, -2.4, 0.7, { anim: 'Look', tint: 0xff7060, glow: 0xff3020, enemy: { health: 20, type: 'crawler' } }],
    ['rampant2', 'assets/scifi/quadshell.json', 0.7, 15, 23.2, -2.0, 0.7, { anim: 'Idle', tint: 0xff7060, glow: 0xff3020, enemy: { health: 20, type: 'crawler' } }],
    ['brute', 'assets/scifi/trilobite.json', 3.0, 42, 18.5, -Math.PI / 2, 0.7, { anim: 'Idle', enemy: { health: 220, type: 'brute' } }],
    ['rampant3', 'assets/scifi/quadshell.json', 0.7, 30, 9, 0.5, 0.7, { anim: 'Idle', tint: 0xff7060, glow: 0xff3020, enemy: { health: 20, type: 'crawler', skill: 'normal' } }],
    ['rampant4', 'assets/scifi/quadshell.json', 0.7, 33, 8, -0.4, 0.7, { anim: 'Look', tint: 0xff7060, glow: 0xff3020, enemy: { health: 20, type: 'crawler', skill: 'normal' } }],
    // Brutal seulement
    ['soldat2', 'assets/scifi/quadshell.json', 1.5, 12, 19, -Math.PI / 2, 0.7, { anim: 'Idle', enemy: { health: 60, type: 'soldier', skill: 'brutal' } }],
    ['drone2', 'assets/scifi/drone.json', 1.0, 30, 21, -Math.PI / 2, 0.8, { anim: 'Idle', fly: 2.4, enemy: { health: 30, type: 'drone', skill: 'brutal' } }],
    // T12h : lieux de vie (meubles Kenney) — coin bureau, détente et jeux dans le hall, toilettes dans la salle forte
    ['bureau', 'assets/furniture/desk.json', 0.78, 6, 10.9, Math.PI, 0.9],
    ['ecran', 'assets/furniture/computerScreen.json', 0.45, 6, 11.1, Math.PI, 0.9, { fly: 0.78, use: { screen: true, glow: 0x3060a0 } }],
    ['chaise', 'assets/furniture/chairDesk.json', 1.0, 6, 9.6, 0, 0.8],
    ['plante', 'assets/furniture/pottedPlant.json', 1.1, 9, 11.2, 0, 0.7],
    ['canape', 'assets/furniture/loungeSofa.json', 0.85, 14, 11, Math.PI, 0.9],
    ['distributeur', 'assets/arcade/vending-machine.json', 1.9, 18, 11.2, Math.PI, 0.9, { use: { heal: 10, max: 3, say: 'Mmm, robot-free soda.', empty: 'Plus rien dans la machine.' } }],
    ['borne1', 'assets/arcade/arcade-machine.json', 1.8, 30, 11.2, Math.PI, 0.9, { use: { screen: true, glow: 0x50a040 } }],
    ['borne2', 'assets/arcade/arcade-machine.json', 1.8, 31.6, 11.2, Math.PI, 0.9, { use: { screen: true, glow: 0xa04060 } }],
    ['flipper', 'assets/arcade/pinball.json', 1.3, 34, 11, Math.PI, 0.9],
    ['etagere', 'assets/furniture/bookcaseOpen.json', 2.0, 39, 11.5, Math.PI, 0.9],
    ['etagere2', 'assets/furniture/bookcaseClosedWide.json', 2.0, 42, 11.5, Math.PI, 0.9],
    ['toilettes', 'assets/furniture/toilet.json', 0.8, 41.2, 2.6, 0, 0.9, { use: { heal: 5, max: 2, say: 'Not my proudest drink.', empty: 'Ça suffit comme ça.' } }],
    ['lavabo', 'assets/furniture/bathroomSink.json', 0.9, 48.4, 2.5, 0, 0.9, { use: { heal: 5, max: 2, say: 'Refreshing.', empty: 'Plus d\'eau.' } }],
    // robots cachés : surgissent sur déclencheur (arène, toit)
    quad('arene1', 67, 9, 0, { health: 20, type: 'crawler', group: 'arene', hidden: true }),
    quad('arene2', 73, 3, 0, { health: 20, type: 'crawler', group: 'arene', hidden: true }),
    quad('arene3', 77, 7, -Math.PI / 2, { health: 60, type: 'soldier', group: 'arene', hidden: true }),
    quad('toit1', 24, 25, Math.PI / 2, { health: 20, type: 'crawler', group: 'toit', hidden: true }),
    quad('toit2', 33, 28, Math.PI, { health: 20, type: 'crawler', group: 'toit', hidden: true }),
    ['boss', 'assets/scifi/trilobite.json', 6.0, 35, 27, Math.PI, 0.5, { anim: 'Look', tint: 0x9a8080, glow: 0xff2010, enemy: { health: 900 } }],
  ],
};
