// Niveau d'essai : une rue, un hall (porte, escalier, ascenseur, mezzanine), un local fermé par une porte rouge
// (clé sur le toit) dont l'interrupteur ouvre la grille de l'armurerie, côté trottoir.
const legend = {
  '#': { solid: true, top: 9.6, wallTex: 'wall.png' },
  'W': { solid: true, top: 9.6, wallTex: 'wall.png' },
  'B': { solid: true, top: 12.8, wallTex: 'wall_lines.png' },
  's': { floor: 0, ceil: Infinity, floorTex: 'asphalt.png' },
  '_': { floor: 0.2, ceil: Infinity, floorTex: 'tiles.png' },
  'h': { floor: 0.2, ceil: 6.6, floorTex: 'tiles.png', ceilTex: 'roof_plates.png', wallTex: 'metal_wall.png', top: 9.6 },
  'm': { floor: 3.2, ceil: 6.6, floorTex: 'planks.png', wallTex: 'metal_wall.png', top: 9.6 },
  'D': { floor: 0.2, ceil: 2.8, floorTex: 'tiles.png', wallTex: 'wall.png', top: 9.6, door: {} },
  'K': { floor: 0.2, ceil: 2.8, floorTex: 'tiles.png', wallTex: 'metal_wall.png', top: 9.6, door: { key: 'red' } },
  'G': { floor: 0.2, ceil: 3.0, floorTex: 'concrete.png', wallTex: 'wall_lines.png', top: 12.8, door: { id: 'armurerie', locked: true } },
  'c': { floor: 0.2, ceil: 3.2, floorTex: 'tiles.png', ceilTex: 'roof_plates.png', wallTex: 'metal_wall.png' },
  'a': { floor: 0.2, ceil: Infinity, floorTex: 'concrete.png' },
  'L': { lift: { id: 'ascenseur-hall', low: 0.2, high: 3.2 }, ceil: 6.6, floorTex: 'metal.png', wallTex: 'metal_wall.png', top: 9.6 },
  'R': { floor: 3.2, ceil: Infinity, floorTex: 'roof_plates.png', stepTex: 'wall_garage.png' },
};
// Escalier intérieur '1'..'8' (0,4 → 3,2 m) sous le grand plafond du hall
for (let d = 1; d <= 8; d++) legend[d] = { floor: d * 0.4, ceil: 6.6, floorTex: 'planks.png', wallTex: 'metal_wall.png', top: 9.6 };
// Escalier extérieur 'q'..'y' (0,4 → 3,2 m) à ciel ouvert
'qrtuvwxy'.split('').forEach((ch, k) => { if (legend[ch]) throw new Error('lettre de légende en double : ' + ch); legend[ch] = { floor: (k + 1) * 0.4, ceil: Infinity, floorTex: 'concrete.png' }; });

export default {
  name: 'Rue d\'essai',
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
    '#BBBB_qrtuvwxyRRRRRRBGGBB#',
    '#BBBB_____RRRRRRRRRRBaaBB#',
    '#BBBBBBBBBRRRRRRRRRRBBBBB#',
    '##########################',
  ],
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
    { type: 'fuel', x: 20, z: 15 },
    { type: 'fuel', x: 36, z: 25 },
  ],
  switches: [{ x: 49.75, z: 4, target: 'armurerie' }],
  lights: [
    { x: 30, y: 6, z: 8, color: 0xffe0b0, intensity: 60, distance: 26 },
    { x: 14, y: 6, z: 8, color: 0xb0d0ff, intensity: 45, distance: 22 },
    { x: 12, y: 5, z: 18, color: 0xffb070, intensity: 50, distance: 24 },
    { x: 38, y: 5, z: 20, color: 0xffb070, intensity: 50, distance: 24 },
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
    ['rampant3', 'assets/scifi/quadshell.json', 0.7, 30, 9, 0.5, 0.7, { anim: 'Idle', tint: 0xff7060, glow: 0xff3020, enemy: { health: 20, type: 'crawler' } }],
    ['rampant4', 'assets/scifi/quadshell.json', 0.7, 33, 8, -0.4, 0.7, { anim: 'Look', tint: 0xff7060, glow: 0xff3020, enemy: { health: 20, type: 'crawler' } }],
    ['boss', 'assets/scifi/trilobite.json', 6.0, 35, 27, Math.PI, 0.5, { anim: 'Look', tint: 0x9a8080, glow: 0xff2010, enemy: { health: 900 } }],
  ],
};
