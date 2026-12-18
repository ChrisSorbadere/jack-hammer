// Niveau secret 1 : « Entrepôt clandestin » (T41) — atteint par la sortie secrète du niveau 1 ; ensuite, la campagne reprend
// là où elle en était. Vitrine des moments forts : bassin et passage sous l'eau, arène à vagues, tourelle pilotable.
// ⚠️ Solution et secrets : docs/spoilers/secret-1.md (ne pas montrer à Chris).
const X = i => i * 2 + 1;
const W = 28, H = 22;
const rows = Array.from({ length: H }, () => Array(W).fill('#'));
const fill = (ch, i0, j0, i1 = i0, j1 = j0) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) rows[j][i] = ch; };
const legend = {};
const add = (ch, spec) => { if (legend[ch]) throw new Error('lettre de légende en double : ' + ch); legend[ch] = spec; };

add('#', { solid: true, top: 9, wallTex: 'concrete.png' });
add('M', { solid: true, top: 9, wallTex: 'metal_wall.png' });
// quai d'arrivée, bureau des contrebandiers, réserve secrète
add('a', { zone: 'quai', floor: 0, ceil: 3.2, floorTex: 'concrete.png', ceilTex: 'roof_plates.png', wallTex: 'wall_lines.png' });
add('o', { zone: 'bureau', floor: 0, ceil: 3, floorTex: 'planks.png', ceilTex: 'roof_plates.png', wallTex: 'wall.png' });
add('D', { zone: 'quai', floor: 0, ceil: 2.8, floorTex: 'concrete.png', wallTex: 'metal_wall.png', door: {} });
add('F', { zone: 'bureau', fake: true, top: 9, wallTex: 'wall.png' });
add('S', { zone: 'bureau', floor: 0, ceil: 2.6, floorTex: 'planks.png', ceilTex: 'roof_plates.png', wallTex: 'wall_garage.png', secret: true });
// salle du bassin : eau profonde de 2,4 m (surface au niveau du sol), passage sous l'eau vers une grotte
add('b', { zone: 'bassin', floor: 0, ceil: 4.4, floorTex: 'tiles.png', ceilTex: 'roof_plates.png', wallTex: 'wall_lines.png' });
add('P', { zone: 'bassin', floor: -2.4, water: 2.4, ceil: 4.4, floorTex: 'tiles.png', ceilTex: 'roof_plates.png', wallTex: 'tiles.png' });
add('u', { zone: 'bassin', floor: -2.4, water: 2.4, ceil: -0.2, floorTex: 'rock.png', ceilTex: 'rock.png', wallTex: 'rock.png' });
add('q', { zone: 'grotte', floor: -2.4, water: 2.4, ceil: 2.6, floorTex: 'rock.png', ceilTex: 'rock.png', wallTex: 'rock.png', secret: true });
add('g', { zone: 'grotte', floor: 0, ceil: 2.6, floorTex: 'rock.png', ceilTex: 'rock.png', wallTex: 'rock.png', secret: true });
// entrepôt (arène) avec sa mezzanine (tourelle), porte d'entrée et porte de sortie
add('w', { zone: 'entrepot', floor: 0, ceil: 7.4, floorTex: 'concrete.png', ceilTex: 'roof_plates.png', wallTex: 'metal_wall.png' });
add('n', { zone: 'entrepot', floor: 3.2, ceil: 7.4, floorTex: 'metal.png', ceilTex: 'roof_plates.png', wallTex: 'metal_wall.png', stepTex: 'metal_wall.png' });
add('E', { zone: 'bassin', floor: 0, ceil: 2.8, floorTex: 'concrete.png', wallTex: 'metal_wall.png', door: { id: 'entree-entrepot' } });
add('Q', { zone: 'entrepot', floor: 0, ceil: 2.8, floorTex: 'concrete.png', wallTex: 'metal_wall.png', door: { id: 'sortie-entrepot', locked: true } });
add('x', { zone: 'sortie', floor: 0, ceil: 3, floorTex: 'metal.png', ceilTex: 'roof_plates.png', wallTex: 'metal_wall.png', exit: true });

fill('a', 1, 1, 4, 5);
fill('D', 5, 3);
fill('D', 2, 6);
fill('o', 1, 7, 4, 12);
fill('F', 2, 13);
fill('S', 1, 14, 4, 16);
fill('b', 6, 1, 15, 7);
fill('P', 8, 3, 13, 6);
fill('u', 11, 7, 11, 9);
fill('q', 11, 10);
fill('g', 9, 11, 13, 12); fill('g', 10, 10); fill('g', 12, 10);
fill('M', 16, 1, 16, 7); fill('E', 16, 4);
fill('w', 17, 2, 26, 17);
fill('n', 22, 2, 26, 4);
fill('Q', 21, 18);
fill('x', 20, 19, 22, 20);

const quad = (name, i, j, rot, enemy, extra = {}) => [name, 'assets/scifi/quadshell.json', enemy.type === 'crawler' ? 0.7 : 1.5, X(i), X(j), rot, 0.7,
  { anim: 'Idle', ...(enemy.type === 'crawler' ? { tint: 0xff7060, glow: 0xff3020 } : {}), ...(enemy.type === 'shield' ? { tint: 0xa8bcd8 } : {}), ...extra, enemy }];
const S = Math.PI, N = 0;
const wave = (g, list) => list.map(([name, i, j, type, more = {}]) =>
  type === 'kamikaze' ? [name, 'assets/scifi/quadshell.json', 0.6, X(i), X(j), N, 0.7, { anim: 'Look', tint: 0xffc840, glow: 0xff8a00, enemy: { health: 15, type, hidden: true, group: g, ...more } }]
  : type === 'medic' ? [name, 'assets/scifi/drone.json', 0.9, X(i), X(j), N, 0.8, { anim: 'Idle', fly: 2.6, tint: 0x80ffa0, glow: 0x20ff60, enemy: { health: 35, type, hidden: true, group: g, ...more } }]
  : type === 'boss1' ? [name, 'assets/scifi/trilobite.json', 3.8, X(i), X(j), N, 0.7, { anim: 'Idle', tint: 0x5a6a80, glow: 0x30a0ff, enemy: { health: 600, type, hidden: true, group: g, ...more } }]
  : quad(name, i, j, N, { health: type === 'shield' ? 80 : type === 'crawler' ? 20 : 60, type, hidden: true, group: g, ...more }));

export default {
  id: 'entrepot-secret',
  name: 'Entrepôt clandestin (niveau secret)',
  music: 'ville',                                    // T59 : musique du niveau (assets/music)
  secret: true,                         // niveau secret : on y entre par une sortie secrète ; il n'est pas dans CAMPAIGN
  after: 'centre-ville',                // ensuite, la campagne reprend après ce niveau
  par: 6 * 60,
  bonus: { kind: 'barrels', text: 'Faire sauter toutes les caisses explosives de l\'entrepôt' },
  zones: {
    quai: { fog: [0x101418, 10, 46], hemi: [0xb8c8d8, 0x1a1a1a, 0.55], ambience: 'in' },
    bureau: { fog: [0x16130f, 8, 40], hemi: [0xd8c0a0, 0x2a2018, 0.6], ambience: 'in' },
    bassin: { fog: [0x0c1a22, 8, 40], hemi: [0x9fd0e0, 0x102028, 0.6], ambience: 'in' },
    grotte: { fog: [0x080c10, 4, 22], hemi: [0x6080a0, 0x080808, 0.35], ambience: 'in' },
    entrepot: { fog: [0x121418, 14, 70], hemi: [0xc8c0b0, 0x1a1814, 0.6], ambience: 'chantier' },
    sortie: { fog: [0x0c1a0c, 6, 30], hemi: [0x90ff90, 0x081008, 0.5], ambience: 'in' },
  },
  cell: 2,
  legend,
  start: [2, 3, -Math.PI / 2],
  rows: rows.map(r => r.join('')),
  ladders: [{ x: X(23), z: 10, rot: 0, top: 3.2 }],
  fixtures: [{ kind: 'turret', x: X(24), z: 8.9, rot: S }, { kind: 'fountain', x: X(1) - 0.7, z: X(9), rot: Math.PI / 2 }],
  arenas: [{ id: 'entrepot', area: [17, 5, 26, 17], doors: ['entree-entrepot', 'sortie-entrepot'], waves: ['v1', 'v2', 'v3'], pause: 2.5 }],
  mirrors: [],
  keys: [],
  switches: [],
  triggers: [],
  teleports: [],
  pickups: [
    { type: 'shells', x: X(3), z: X(2) }, { type: 'bullets', x: X(4), z: X(4) },
    { type: 'medkit', x: X(3), z: X(10) }, { type: 'map', x: X(1), z: X(12) },
    // réserve secrète (faux mur du bureau)
    { type: 'armor', x: X(2), z: X(15) }, { type: 'cryo', x: X(3), z: X(15) }, { type: 'rockets', x: X(4), z: X(16) },
    // grotte sous le bassin
    { type: 'medkit', x: X(9), z: X(11) }, { type: 'stim', x: X(13), z: X(12) }, { type: 'mines', x: X(12), z: X(11) },
    // entrepôt
    { type: 'health', x: X(18), z: X(16) }, { type: 'grenades', x: X(25), z: X(16) }, { type: 'rockets', x: X(26), z: X(3) },
  ],
  barrels: [{ x: X(19), z: X(9) }, { x: X(19) + 1.1, z: X(9) + 0.4 }, { x: X(25), z: X(12) }, { x: X(18), z: X(14) }],
  lights: [
    { x: X(2), y: 3, z: X(3), color: 0xd0e0ff, intensity: 22, distance: 14 },
    { x: X(2), y: 2.8, z: X(9), color: 0xffd8a0, intensity: 22, distance: 14 },
    { x: X(10), y: 4.2, z: X(4), color: 0x9fe0ff, intensity: 35, distance: 20 },
    { x: X(11), y: 2.4, z: X(11), color: 0x6090c0, intensity: 12, distance: 10 },
    { x: X(20), y: 7.2, z: X(7), color: 0xffe0b0, intensity: 50, distance: 26 },
    { x: X(22), y: 7.2, z: X(14), color: 0xffe0b0, intensity: 50, distance: 26 },
    { x: X(21), y: 2.8, z: X(19), color: 0x80ff80, intensity: 18, distance: 10 },
  ],
  props: [
    // bureau des contrebandiers
    ['bureau', 'assets/furniture/desk.json', 0.78, X(3), X(8) - 0.5, S, 0.9],
    ['ecran', 'assets/furniture/computerScreen.json', 0.45, X(3), X(8) - 0.3, S, 0.9, { fly: 0.78 }],
    ['chaise', 'assets/furniture/chairDesk.json', 1.0, X(3), X(9) - 0.6, N, 0.8],
    ['distributeur', 'assets/arcade/vending-machine.json', 1.9, X(4) + 0.4, X(11), -Math.PI / 2, 0.9],
    ['borne', 'assets/arcade/arcade-machine.json', 1.8, X(4) + 0.4, X(12) + 0.2, -Math.PI / 2, 0.9],
    // entrepôt : caisses et palettes (de quoi se mettre à couvert, des deux côtés)
    ['caisse1', 'assets/props/crate.json', 1.2, X(20), X(11), 0.2, 0.95],
    ['caisse2', 'assets/props/crate.json', 1.2, X(20) + 1.2, X(11), -0.1, 0.95],
    ['caisse3', 'assets/props/crate.json', 1.2, X(24), X(9), 0.4, 0.95],
    ['caisse4', 'assets/props/crate.json', 1.2, X(23), X(14), 0, 0.95],
    ['caisse5', 'assets/props/crate.json', 1.2, X(18), X(6), 0.3, 0.95],
    ['palette', 'assets/urban/pallet.json', 0.3, X(25), X(15), 0, 0.95],
    // vagues de l'arène
    ...wave('v1', [['v1-soldat1', 25, 10, 'soldier'], ['v1-soldat2', 21, 15, 'soldier'], ['v1-rampant1', 24, 16, 'crawler'], ['v1-rampant2', 19, 13, 'crawler']]),
    ...wave('v2', [['v2-bouclier1', 24, 13, 'shield', { squad: 'v2', leader: true }], ['v2-bouclier2', 19, 16, 'shield', { squad: 'v2' }],
      ['v2-reparateur', 22, 16, 'medic'], ['v2-kamikaze1', 26, 16, 'kamikaze'], ['v2-kamikaze2', 17, 15, 'kamikaze']]),
    ...wave('v3', [['v3-chef', 22, 12, 'boss1'], ['v3-soldat1', 18, 16, 'soldier', { squad: 'v3' }], ['v3-soldat2', 26, 14, 'soldier', { squad: 'v3' }]]),
  ],
};
