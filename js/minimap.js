import { mapCell } from './automap.js';

// Mini-carte (T55) : un disque en haut à droite, centré sur Jack, qui tourne avec lui (devant = en haut).
// Les cases vues sont dessinées une fois dans un calque hors écran (refait seulement quand la carte change) ;
// chaque image ne fait qu'une copie tournée de ce calque : coût négligeable, même sur l'iMac.
export const MINI = {
  radius: 16,                 // mètres visibles autour de Jack (cran par défaut)
  zooms: [16, 32, 64],        // T58 : crans de zoom (touches + et −)
  wall: '#5a606a', door: '#c89a50', hazard: '#2f6a1e', exit: '#40ff70',
  keys: { red: '#ff4030', blue: '#3a8aff', yellow: '#ffd020' },
};

// Décalage (dx, dz) dans le monde → position à l'écran, l'axe y vers le bas, le regard de Jack vers le haut
export function miniXY(dx, dz, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: dx * c - dz * s, y: dx * s + dz * c };
}

// T58 : cran de zoom suivant ; dir = +1 rapproche (moins de mètres), -1 éloigne ; valeur inconnue → cran par défaut
export function zoomStep(radius, dir) {
  const z = MINI.zooms, i = z.indexOf(radius);
  if (i < 0) return MINI.radius;
  return z[Math.max(0, Math.min(z.length - 1, i - Math.sign(dir)))];
}
// pixels par case du calque, bornés : le grand disque ne doit pas créer un calque géant (mémoire de l'iMac)
export function layerScale(ppm, cell) { return Math.max(2, Math.min(16, Math.round(ppm * cell))); }

// Couleur d'une case vue (null si jamais vue) : mêmes repères que la grande carte
export function cellColor(lvl, map, i, j) {
  const c = mapCell(lvl, map, i, j);
  if (!c) return null;
  if (c.kind === 'wall') return MINI.wall;
  if (c.kind === 'door') return c.key ? MINI.keys[c.key] : MINI.door;
  if (c.exit) return MINI.exit;
  if (c.hazard) return MINI.hazard;
  const l = Math.max(0, Math.min(1, (c.floor + 4) / 18));
  return c.outside ? `hsl(215, 18%, ${18 + l * 30}%)` : `hsl(35, 14%, ${20 + l * 30}%)`;
}

export class Minimap {
  constructor(canvas) { this.cv = canvas; this.layer = null; this.sig = ''; this.radius = MINI.radius; }
  // calque : une case = k pixels ; refait si la carte ou les clés ont changé
  rebuild(lvl, map, keys, k) {
    const taken = keys.filter(x => x.taken).length;
    const sig = `${lvl.width}x${lvl.height}:${k}:${map.count}:${taken}:${map.seen[0]}`;
    if (sig === this.sig && this.layer) return;
    this.sig = sig;
    const L = this.layer ?? (this.layer = document.createElement('canvas'));
    L.width = lvl.width * k; L.height = lvl.height * k;
    const g = L.getContext('2d');
    g.clearRect(0, 0, L.width, L.height);
    for (let j = 0; j < lvl.height; j++) for (let i = 0; i < lvl.width; i++) {
      const col = cellColor(lvl, map, i, j);
      if (!col) continue;
      g.globalAlpha = map.seen[j * lvl.width + i] === 2 ? 0.45 : 1;
      g.fillStyle = col; g.fillRect(i * k, j * k, k, k);
    }
    g.globalAlpha = 1;
    for (const key of keys) {                                // cartes-clés vues et pas encore ramassées
      if (key.taken) continue;
      const i = Math.floor(key.x / lvl.cell), j = Math.floor(key.z / lvl.cell);
      if (map.seen[j * lvl.width + i] !== 1) continue;
      const r = Math.max(2, k * 0.35);
      g.fillStyle = MINI.keys[key.color] ?? '#fff';
      g.fillRect(key.x / lvl.cell * k - r, key.z / lvl.cell * k - r, 2 * r, 2 * r);
    }
  }
  draw(lvl, map, keys, player) {
    const cv = this.cv, dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(cv.clientWidth * dpr);
    if (!W) return;
    if (cv.width !== W) { cv.width = W; cv.height = W; }
    const R = W / 2, ppm = R / this.radius;                  // pixels par mètre
    const k = layerScale(ppm, lvl.cell);                     // pixels par case dans le calque
    this.rebuild(lvl, map, keys, k);
    const g = cv.getContext('2d');
    g.clearRect(0, 0, W, W);
    g.save();
    g.beginPath(); g.arc(R, R, R - 1, 0, Math.PI * 2); g.clip();
    g.fillStyle = 'rgba(6,8,12,0.72)'; g.fillRect(0, 0, W, W);
    g.translate(R, R); g.rotate(player.yaw);
    const sc = ppm * lvl.cell / k;
    g.scale(sc, sc);
    g.drawImage(this.layer, -player.x / lvl.cell * k, -player.z / lvl.cell * k);
    g.restore();
    // Jack : flèche fixe vers le haut
    g.fillStyle = '#ffb43c';
    const a = W * 0.03;
    g.beginPath(); g.moveTo(R, R - a * 1.4); g.lineTo(R + a, R + a); g.lineTo(R, R + a * 0.45); g.lineTo(R - a, R + a); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(242,163,58,0.55)'; g.lineWidth = Math.max(1.5, dpr * 1.5);
    g.beginPath(); g.arc(R, R, R - g.lineWidth, 0, Math.PI * 2); g.stroke();
  }
}
