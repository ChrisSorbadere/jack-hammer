// T83 — Commandes tactiles : logique pure (testée). L'affichage et les doigts : js/tactile-ui.js.
import { raycastLevel } from './combat.js';
import { ORDER, WEAPONS } from './weapons.js';

// Joystick : R en pixels ; au-delà du bord, Jack court (avec une marge pour ne pas hésiter entre marche et course)
// R = 52 points pour un écran de 360 de haut (echelle)
export const echelle = h => Math.min(1.2, Math.max(0.65, h / 360));
export const STICK = { radius: 52, dead: 0.16, run: 1, walk: 0.86 };
export function stick(dx, dy, running = false, R = STICK.radius) {
  const m = Math.hypot(dx, dy) / R;
  if (m < STICK.dead) return { f: 0, s: 0, run: false, kx: dx, ky: dy };
  const run = m >= (running ? STICK.walk : STICK.run), k = Math.min(1, (m - STICK.dead) / (STICK.walk - STICK.dead)) / (m * R), c = Math.min(1, 1 / m);
  return { f: -dy * k || 0, s: dx * k || 0, run, kx: dx * c, ky: dy * c };
}

// Visée au doigt : radians par pixel ; un geste vif tourne un peu plus (demi-tour d'un seul geste)
export const LOOK = 0.0056;
// éch : taille de l'écran, pour que le même geste du pouce tourne autant sur tous les téléphones
export function lookAngle(px, ms, sens = 1, ech = 1) {
  px /= ech;
  const v = Math.abs(px) / Math.max(4, ms);
  return px * LOOK * sens * (1 + Math.min(0.9, Math.max(0, v - 0.5) * 0.6));
}

export const VERTICAL = 1.05;            // un demi-écran de haut ≈ 60°
// Aide à la visée : la vue freine sur un robot visible proche du viseur, et s'y laisse un peu attirer
export const AIDES_VISEE = { non: 0, legere: 1, forte: 2 };
const CONE = [0, 0.075, 0.13], FREIN = [0, 0.35, 0.5], VITESSE = [0, 0.55, 1.3], PORTEE = 32;
const norm = a => Math.atan2(Math.sin(a), Math.cos(a));
export function cible(eye, yaw, pitch, enemies, lvl, force) {
  let best = null;
  for (const e of force ? enemies : []) {
    if (e.dead || e.hidden) continue;
    const dx = e.x - eye.x, dz = e.z - eye.z, dy = e.y + e.height * 0.6 - eye.y, h = Math.hypot(dx, dz), d = Math.hypot(h, dy);
    if (d > PORTEE || d < 1) continue;
    const ey = norm(Math.atan2(-dx, -dz) - yaw), ep = Math.atan2(dy, h) - pitch, a = Math.hypot(ey, ep);
    if (!Number.isFinite(a)) continue;                       // T90 : robot à la position invalide
    if (a > CONE[force] + Math.atan((e.radius ?? 0.4) / d) || (best && a >= best.a)) continue;
    // un mur ou un meuble devant : pas d'aide (elle ne doit jamais trahir un robot caché) ; la boîte du robot lui-même ne compte pas
    const free = d - (e.radius ?? 0.4) - 0.45;
    if (free > 0.2 && raycastLevel(lvl, eye, { x: dx / d, y: dy / d, z: dz / d }, free)) continue;
    best = { a, ey, ep, e, d };
  }
  return best;
}
// actif : le doigt vise, tire ou Jack bouge (l'aide ne tourne jamais la vue toute seule). Renvoie { frein, dy, dp }
export function aide(c, force, dt, actif) {
  if (!c || !force) return { frein: 1, dy: 0, dp: 0 };
  const pas = actif ? VITESSE[force] * dt : 0, k = c.a > 0.004 ? Math.min(1, pas / c.a) : 0;
  return { frein: 1 - FREIN[force], dy: c.ey * k, dp: c.ep * k * 0.7 };
}

// Roue des armes : armes possédées dans l'ordre des touches, grenades en dernier
export function roue(w) {
  const l = ORDER.filter(id => w.owned.has(id)).sort((a, b) => WEAPONS[a].slot - WEAPONS[b].slot).map(id => ({ id, action: 'weapon' + WEAPONS[id].slot, name: WEAPONS[id].name, ammo: WEAPONS[id].infinite ? '∞' : w.ammo[id] ?? 0 }));
  if (w.grenades > 0) l.push({ id: 'grenade', action: 'weapon0', name: 'Grenades', ammo: w.grenades });
  return l.map(o => ({ ...o, current: o.id === w.current }));
}

// Menu ＋ : seulement ce que Jack possède
export function menu({ items, jetpack, weapons }) {
  const n = id => items.have[id] ?? 0, l = [];
  l.push({ action: 'flashlight', name: 'Lampe torche' }, { action: 'melee', name: 'Coup de crosse' });
  if (weapons.alt) l.push({ action: 'altfire', name: 'Tir secondaire' });
  if (jetpack.owned) l.push({ action: 'jetpack', name: 'Jetpack', info: jetpack.active ? 'allumé' : Math.round(jetpack.fuel) + ' %' });
  if (n('nightvision') > 0) l.push({ action: 'nightvision', name: 'Vision nocturne', info: Math.round(n('nightvision')) + ' %' });
  if (n('holo') > 0) l.push({ action: 'holo', name: 'Leurre', info: '× ' + n('holo') });
  if (n('stim') > 0) l.push({ action: 'stim', name: 'Stimulant', info: '× ' + n('stim') });
  l.push({ action: 'quicksave', name: 'Sauvegarde rapide' }, { action: 'quickload', name: 'Chargement rapide' });
  return l;
}

// Noms des boutons à l'écran, pour les aides et les messages
export const BOUTONS = { forward: 'Joystick', run: 'À fond', jump: 'Saut', use: 'Ouvrir', descend: 'Baisser', look: 'Pouce droit', kick: 'Pied', grenade: 'Grenade', weapon5: 'Arme (appui long)', weapon6: 'Arme (appui long)',
  nightvision: 'Menu +', holo: 'Menu +', stim: 'Menu +', flashlight: 'Menu +', melee: 'Menu +', map: 'Mini-carte' };

// Netteté sur téléphone : écran très dense, donc plus de points que sur ordinateur, à qualité de modèles égale
export const NETTETE = [{ min: 0.8, max: 1.5 }, { min: 1, max: 2 }, { min: 1, max: 2.5 }];
// Écran à 120 Hz : une image sur deux suffit (60 i/s), le téléphone chauffe moins
export const sauteImage = ecart => ecart < 9.5;
