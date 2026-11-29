// Niveau d'essai T3 : une rue, un hall avec escalier vers une mezzanine, un toit accessible.
const legend = {
  '#': { solid: true, top: 9.6, wallTex: 'wall.png' },
  'W': { solid: true, top: 9.6, wallTex: 'wall.png' },
  'B': { solid: true, top: 12.8, wallTex: 'wall_lines.png' },
  's': { floor: 0, ceil: Infinity, floorTex: 'asphalt.png' },
  '_': { floor: 0.2, ceil: Infinity, floorTex: 'tiles.png' },
  'h': { floor: 0.2, ceil: 6.6, floorTex: 'tiles.png', ceilTex: 'roof_plates.png', wallTex: 'metal_wall.png', top: 9.6 },
  'm': { floor: 3.2, ceil: 6.6, floorTex: 'planks.png', wallTex: 'metal_wall.png', top: 9.6 },
  'd': { floor: 0.2, ceil: 2.6, floorTex: 'tiles.png', wallTex: 'wall.png', top: 9.6 },
  'R': { floor: 3.2, ceil: Infinity, floorTex: 'roof_plates.png', stepTex: 'wall_garage.png' },
};
// Escalier intérieur '1'..'8' (0,4 → 3,2 m) sous le grand plafond du hall
for (let d = 1; d <= 8; d++) legend[d] = { floor: d * 0.4, ceil: 6.6, floorTex: 'planks.png', wallTex: 'metal_wall.png', top: 9.6 };
// Escalier extérieur 'q'..'y' (0,4 → 3,2 m) à ciel ouvert
'qrtuvwxy'.split('').forEach((ch, k) => legend[ch] = { floor: (k + 1) * 0.4, ceil: Infinity, floorTex: 'concrete.png' });

export default {
  name: 'Rue d\'essai',
  cell: 2,
  legend,
  start: [2, 9],
  rows: [
    '##########################',
    '#mmmmmmmm#hhhhhhhhhhhhhhh#',
    '#mmmmmmmm#hhhhhhhhhhhhhhh#',
    '#87654321hhhhhhhhhhhhhhhh#',
    '#hhhhhhhhhhhhhhhhhhhhhhhh#',
    '#hhhhhhhhhhhhhhhhhhhhhhhh#',
    '#WWWWWWWWWWddWWWWWWWWWWWW#',
    '#________________________#',
    '#ssssssssssssssssssssssss#',
    '#ssssssssssssssssssssssss#',
    '#ssssssssssssssssssssssss#',
    '#________________________#',
    '#BBBB_qrtuvwxyRRRRRRBBBBB#',
    '#BBBB_____RRRRRRRRRRBBBBB#',
    '#BBBBBBBBBRRRRRRRRRRBBBBB#',
    '##########################',
  ],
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
    // Vitrine des envahisseurs (immobiles jusqu'à T7) : [.., options { anim, fly, tint, glow }]
    ['drone', 'assets/scifi/drone.json', 1.0, 18, 19, -Math.PI / 2, 0.8, { anim: 'Idle', fly: 2.4 }],
    ['soldat', 'assets/scifi/quadshell.json', 1.5, 27, 18, -Math.PI / 2, 0.7, { anim: 'Idle' }],
    ['rampant', 'assets/scifi/quadshell.json', 0.7, 13, 22.6, -2.4, 0.7, { anim: 'Look', tint: 0xff7060, glow: 0xff3020 }],
    ['rampant2', 'assets/scifi/quadshell.json', 0.7, 15, 23.2, -2.0, 0.7, { anim: 'Idle', tint: 0xff7060, glow: 0xff3020 }],
    ['brute', 'assets/scifi/trilobite.json', 3.0, 42, 18.5, -Math.PI / 2, 0.7, { anim: 'Idle' }],
    ['boss', 'assets/scifi/trilobite.json', 6.0, 35, 27, Math.PI, 0.5, { anim: 'Look', tint: 0x9a8080, glow: 0xff2010 }],
  ],
};
