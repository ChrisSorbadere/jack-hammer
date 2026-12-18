// Barre d'état façon années 90 : logique pure (état du visage, cases d'armes, compteurs) et visage provisoire dessiné.
// Les vrais portraits (5 états, assets/hud/face-1.png … face-5.png) remplacent le dessin dès qu'ils sont listés
// dans assets/hud/index.json : { "faces": ["face-1.png", …] }.
import { WEAPONS, ORDER } from './weapons.js';

export const FACE_STATES = 5;
// 1 : en forme … 4 : très amoché ; 5 : à terre
export function faceState(health) {
  if (health <= 0) return 5;
  if (health < 25) return 4;
  if (health < 50) return 3;
  if (health < 75) return 2;
  return 1;
}

export function weaponSlots(w) {
  return ORDER.map(id => ({ id, slot: WEAPONS[id].slot, ammo: WEAPONS[id].infinite ? '∞' : w.ammo[id] ?? 0, owned: w.owned.has(id), current: w.current === id }));
}

export function tally(g) {
  const s = g?.world?.secrets ?? [];
  return { kills: g?.kills ?? 0, total: g?.total ?? 0, secrets: s.filter(x => x.found).length, secretsTotal: s.length };
}

// Visage provisoire (SVG) : crâne rasé, barbe de trois jours, cicatrice au sourcil gauche, lunettes noires, gilet kaki.
// Plus la santé baisse : bleus, sang, lunettes fêlées puis cassées ; à terre, yeux fermés.
export function faceSVG(state) {
  const blood = (d, w = 1.6) => `<path class="blood" d="${d}" stroke="#a0141a" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const drop = (x, y, r) => `<circle class="blood" cx="${x}" cy="${y}" r="${r}" fill="#a0141a"/>`;
  const bruise = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#6a3a6a" opacity=".45"/>`;
  const tilt = state === 5 ? 'rotate(-12 32 30) translate(0 3)' : '';
  const lensL = `<rect x="17" y="25" width="13" height="8" rx="3" fill="#111418"/>`;
  const lensR = state >= 4 ? `<rect x="34" y="25" width="13" height="8" rx="3" fill="none" stroke="#111418" stroke-width="1.6"/>` : `<rect x="34" y="25" width="13" height="8" rx="3" fill="#111418"/>`;
  const eyes = state === 5
    ? `<path class="closed" d="M20 29 q4 2 7 0 M37 29 q4 2 7 0" stroke="#3a2418" stroke-width="1.4" fill="none"/>`
    : state >= 4 ? `<ellipse cx="40.5" cy="29" rx="2.2" ry="1.6" fill="#f4efe8"/><circle cx="40.5" cy="29" r="1.1" fill="#3a2a1a"/>` : '';
  const mouths = ['', 'M25 44 q6 3 13 -1', 'M25 44 h13', 'M25 43 h13 v3 h-13 z', 'M24 45 q8 -4 15 0', 'M27 44 q5 4 10 0'];
  const mouth = state === 3 ? `<path d="${mouths[3]}" fill="#efe6da" stroke="#4a2a20" stroke-width="1"/><path d="M28 43 v3 M31 43 v3 M34 43 v3" stroke="#a89a8a" stroke-width=".6"/>`
    : `<path d="${mouths[state]}" stroke="#4a2a20" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  let marks = '';
  if (state >= 2) marks += bruise(44, 37, 4, 3) + blood('M45 38 l3 2', 1.2);
  if (state >= 3) marks += bruise(21, 37, 4, 3) + blood('M31 36 v5') + blood('M33 36 v4') + `<path class="crack" d="M37 26 l4 4 l-2 3 M41 30 l4 -2" stroke="#9aa4b0" stroke-width=".7" fill="none"/>`;
  if (state >= 4) marks += bruise(32, 18, 7, 3) + blood('M22 15 q2 6 0 11', 1.4) + blood('M40 47 v6', 1.4) + drop(26, 50, 1.3);
  if (state >= 5) marks += blood('M14 34 q3 8 1 14', 2) + drop(46, 46, 1.6);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Jack, état ${state}">`
    + `<defs><radialGradient id="sk" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#d8aa86"/><stop offset="1" stop-color="#9a6c50"/></radialGradient></defs>`
    + `<rect width="64" height="64" fill="#1c1f26"/>`
    + `<path d="M6 64 q4 -12 18 -14 h16 q14 2 18 14 z" fill="#5c6236"/><path d="M14 64 l6 -12 M50 64 l-6 -12" stroke="#3e4224" stroke-width="2"/>`
    + `<rect x="26" y="46" width="12" height="7" fill="#a87a5c"/>`
    + `<g transform="${tilt}">`
    + `<ellipse cx="13.5" cy="31" rx="3" ry="5" fill="#b4825f"/><ellipse cx="50.5" cy="31" rx="3" ry="5" fill="#b4825f"/>`
    + `<path d="M14 26 q0 -18 18 -18 q18 0 18 18 v10 q0 14 -18 15 q-18 -1 -18 -15 z" fill="url(#sk)"/>`
    + `<path d="M16 36 q2 12 16 14 q14 -2 16 -14 q-4 5 -16 5 q-12 0 -16 -5 z" fill="#3a2a20" opacity=".35"/>`
    + `<path d="M18 23 q6 -3 11 -1 M35 22 q6 -2 11 1" stroke="#4a3426" stroke-width="1.6" fill="none"/>`
    + `<path d="M41 19 l2 5" stroke="#e6b8a0" stroke-width="1"/>`
    + `<path d="M31 30 q-2 6 1 8 h1" stroke="#8a5a40" stroke-width="1.1" fill="none"/>`
    + eyes + lensL + lensR + `<path d="M30 28 h4" stroke="#111418" stroke-width="1.6"/><path d="M19 26 l4 0" stroke="#5a6270" stroke-width=".8"/>`
    + mouth + marks + `</g></svg>`;
}

// T62 — barre d'état enrichie (demande de Chris du 18/12)
// Jauges de munitions (réserve / réserve maximale, améliorations comprises) et armes améliorées
export function weaponGauges(w) {
  const out = {};
  for (const id of ORDER) {
    const spec = w.specOf ? w.specOf(id) : WEAPONS[id];
    const up = [...(w.upgrades ?? [])].some(u => typeof u === 'string' && UPGRADE_WEAPON[u] === id);
    out[id] = { fill: WEAPONS[id].infinite ? 1 : spec.maxAmmo > 0 ? Math.max(0, Math.min(1, (w.ammo?.[id] ?? 0) / spec.maxAmmo)) : 0, upgraded: up };
  }
  return out;
}
const UPGRADE_WEAPON = { shotgunDouble: 'shotgun', pistolFast: 'pistol', mgPierce: 'machinegun', shotgunMag: 'shotgun', rocketGuided: 'rocket',
  mgDrum: 'machinegun', rocketMag: 'rocket', cryoRange: 'cryo' };

// Menace : robots vivants qui traquent Jack à moins de `range` m ; 0 calme, 1 alerte (1 ou 2), 2 danger (3 et plus, ou un chef)
export function threat(enemies, player, range = 40) {
  let n = 0, boss = false;
  for (const e of enemies ?? []) {
    if (e.dead || e.hidden || !e.state || e.state === 'idle') continue;
    if (Math.hypot(e.x - player.x, e.z - player.z) > range) continue;
    n++;
    if (e.type?.boss) boss = true;
  }
  return { n, boss, level: n === 0 ? 0 : n >= 3 || boss ? 2 : 1 };
}
export const THREAT_WORDS = ['Calme', 'Alerte', 'Danger'];
