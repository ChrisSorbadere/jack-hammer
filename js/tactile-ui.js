// T83 — Couche tactile : joystick sous le pouce gauche, visée à droite, boutons, roue des armes, menu ＋.
// Elle ne fait que déclencher les actions existantes (input.press / input.release) : clavier et souris inchangés.
import { stick, lookAngle, echelle, STICK, VERTICAL, cible, aide, roue, menu, AIDES_VISEE } from './tactile.js';

const LONG = 320, BREF = 160, GLISSE = 7, KEY = 'jh-tactile';
const ECRAN = () => matchMedia('(hover: none) and (pointer: coarse)').matches;
export const MOBILE = ECRAN();

export function creerTactile({ input, getState, getPlayer, getWeapons, getScene, onChange, onPause, onMap, mapOpen }) {
  const root = document.getElementById('tactile'), $ = s => root.querySelector(s);
  const base = $('#t-base'), knob = $('#t-base i'), wheel = $('#t-roue'), more = $('#t-menu'), crouchBtn = $('[data-a="descend"]');
  let opts = { sens: 1, sensV: 1, aide: 'legere', vibre: true };
  try { opts = { ...opts, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* réglages abîmés : par défaut */ }
  if (!(opts.aide in AIDES_VISEE)) opts.aide = 'legere';
  opts.sens = Math.min(2.5, Math.max(0.4, +opts.sens || 1));
  opts.sensV = Math.min(2.5, Math.max(0.4, +opts.sensV || 1));
  const doigts = new Map();        // pointerId → { role, … }
  let on = false, baisse = false, target = null, targetT = 0, looking = 0, courir = false, hautBas = 0;

  const press = a => input.press(a), release = a => input.release(a);
  function redresser() { if (baisse) { baisse = false; release('descend'); crouchBtn.classList.remove('on'); } }
  function lacher() {              // tout relâcher (pause, mort, note, changement de niveau)
    for (const d of doigts.values()) d.el?.classList.remove('appui');
    for (const d of doigts.values()) clearTimeout(d.t);
    doigts.clear(); redresser(); input.releaseAll(); input.axis = null; courir = false; looking = 0; target = null;
    base.classList.remove('actif'); base.style.left = base.style.top = ''; knob.style.transform = '';
    fermer();
  }
  function fermer() { wheel.hidden = more.hidden = true; }
  const fige = () => !wheel.hidden || !more.hidden;

  function vibre(ms) { if (on && opts.vibre) try { navigator.vibrate?.(ms); } catch { /* pas de vibreur */ } }

  function ouvrirRoue() {
    const l = roue(getWeapons());
    wheel.replaceChildren(...l.map((o, k) => {
      const b = document.createElement('button'), a = -Math.PI / 2 + k * 2 * Math.PI / l.length;
      b.type = 'button'; b.dataset.choix = o.action; b.className = o.current ? 'on' : ''; b.append(o.name); const s = document.createElement('small'); s.textContent = o.ammo; b.append(s);
      b.style.left = 50 + (l.length > 1 ? Math.cos(a) * 36 : 0) + '%'; b.style.top = 50 + (l.length > 1 ? Math.sin(a) * 37 : 0) + '%';
      return b;
    }));
    wheel.hidden = false; vibre(15);
  }
  function ouvrirMenu() {
    const p = getPlayer();
    more.replaceChildren(...menu({ items: p.items, jetpack: p.jetpack, weapons: getWeapons() }).map(o => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.choix = o.action; b.append(o.name);
      if (o.info) { const s = document.createElement('small'); s.textContent = o.info; b.append(s); }
      return b;
    }));
    more.hidden = false;
  }
  function choisir(el) {
    const a = el?.dataset.choix;
    fermer();
    if (a) { press(a); release(a); }
  }

  // s'accroupir : un appui baisse, un autre relève ; en courant, c'est une glissade ; en vol ou dans l'eau, on garde le doigt
  function descendre(d) {
    const p = getPlayer();
    if (p.jetpack.active || p.swimming) { redresser(); press('descend'); d.garde = true; return; }
    if (baisse) { redresser(); return; }
    press('descend');
    if (courir && input.axis?.f > 0.3 && p.onGround) { d.t = 0; setTimeout(() => { if (!baisse) release('descend'); }, 120); return; }
    baisse = true; crouchBtn.classList.add('on');
  }

  function partir(d) {
    if (!d.attend || d.parti || d.bouge) return;
    d.parti = true; clearTimeout(d.t);
    if (d.a === 'descend') descendre(d); else press(d.a);
  }

  root.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // ni clic fantôme, ni zoom, ni sélection
  root.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  root.addEventListener('contextmenu', e => e.preventDefault());
  root.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || getState() !== 'playing') return;
    if (fige()) { const c = e.target.closest('[data-choix]'); c?.classList.add('appui'); doigts.set(e.pointerId, { role: 'choix', el: c }); return; }
    const el = e.target.closest('[data-a]');
    if (!el) {
      const gauche = e.clientX < innerWidth * 0.45, pris = [...doigts.values()].some(d => d.role === (gauche ? 'stick' : 'vue'));
      if (pris) return;
      if (gauche) {
        doigts.set(e.pointerId, { role: 'stick', x: e.clientX, y: e.clientY });
        base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('actif');
      } else doigts.set(e.pointerId, { role: 'vue', x: e.clientX, y: e.clientY, at: e.timeStamp });
      return;
    }
    const a = el.dataset.a, d = { role: 'bouton', a, el, x: e.clientX, y: e.clientY, at: e.timeStamp };
    el.classList.add('appui'); doigts.set(e.pointerId, d);
    if (a === 'pause') { onPause(); return; }
    if (a === 'plus') { doigts.delete(e.pointerId); el.classList.remove('appui'); ouvrirMenu(); return; }
    // un doigt qui glisse depuis un bouton de droite regarde : l'action part au lever, ou si le doigt reste en place
    if (a === 'arme') { d.t = setTimeout(() => { d.long = true; el.classList.remove('appui'); ouvrirRoue(); }, LONG); return; }
    if (a === 'descend' || a === 'use' || a === 'grenade' || a === 'kick') { d.attend = true; d.t = setTimeout(() => partir(d), BREF); return; }
    if (a === 'jump' && !getPlayer().jetpack.active && !getPlayer().swimming) redresser();
    press(a);
  });
  root.addEventListener('pointermove', e => {
    const d = doigts.get(e.pointerId);
    if (!d) return;
    if (d.role === 'stick') {
      const r = stick(e.clientX - d.x, e.clientY - d.y, courir, STICK.radius * echelle(innerHeight));
      if (r.run !== courir) { courir = r.run; if (courir) press('run'); else release('run'); base.classList.toggle('court', courir); }
      input.axis = r.f || r.s ? r : null;
      knob.style.transform = `translate(${r.kx}px, ${r.ky}px)`;
    } else if (d.role === 'vue' || (d.role === 'bouton' && !d.long && !['pause', 'map'].includes(d.a))) {        // tous les boutons de droite servent aussi à viser
      const ech = echelle(innerHeight), dx = e.clientX - d.x, dy = e.clientY - d.y, ms = e.timeStamp - d.at, p = getPlayer(), f = aide(target, AIDES_VISEE[opts.aide], 0, false).frein;
      d.x = e.clientX; d.y = e.clientY; d.at = e.timeStamp;
      if (d.role === 'bouton' && !d.bouge) { d.gx = (d.gx ?? 0) + dx; d.gy = (d.gy ?? 0) + dy; if (Math.hypot(d.gx, d.gy) < GLISSE * ech) return; d.bouge = true; if (!d.parti) clearTimeout(d.t); }   // un simple appui ne bouge pas la vue
      input.mouseDX += lookAngle(dx, ms, opts.sens, ech) * f / p.sensitivity; const v = lookAngle(dy, ms, opts.sens * opts.sensV * VERTICAL, ech) * f; input.mouseDY += v / p.sensitivity;
      hautBas += Math.abs(v);
      looking = 0.25;
    } else if (d.long || d.role === 'choix') {              // roue : glisser jusqu'à l'arme
      const c = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-choix]') ?? null;
      if (c !== d.el || d.long) { root.querySelectorAll('[data-choix].appui').forEach(x => x.classList.remove('appui')); c?.classList.add('appui'); d.choix = c; if (d.role === 'choix') d.el = c; }
    }
  });
  const fin = e => {
    const d = doigts.get(e.pointerId);
    if (!d) return;
    doigts.delete(e.pointerId); clearTimeout(d.t); d.el?.classList.remove('appui');
    if (d.role === 'stick') { input.axis = null; if (courir) { courir = false; release('run'); } base.classList.remove('actif', 'court'); base.style.left = base.style.top = ''; knob.style.transform = ''; return; }
    if (d.role === 'choix') { if (e.type === 'pointerup') choisir(d.el); return; }
    if (d.role !== 'bouton') return;
    if (d.a === 'arme') { if (d.long) { if (d.choix && e.type === 'pointerup') choisir(d.choix); } else if (e.type === 'pointerup' && !d.bouge) { press('nextWeapon'); release('nextWeapon'); } return; }
    if (e.type === 'pointerup') partir(d);
    if (d.a === 'descend') { if (d.garde) release('descend'); return; }
    release(d.a);
  };
  root.addEventListener('pointerup', fin); root.addEventListener('pointercancel', fin);

  function activer(v) {
    if (v === on) return;
    on = v; document.body.classList.toggle('tactile', on);
    if (!on) lacher();
    montrer(); onChange(on);
  }
  function montrer() { root.hidden = !(on && getState() === 'playing'); }
  // le dernier appareil utilisé décide : un doigt affiche les boutons, la souris ou une touche du jeu les retire
  addEventListener('pointerdown', e => activer(e.pointerType !== 'mouse'), true);
  addEventListener('keydown', e => { if (on && !e.repeat && input.uses(e.code)) activer(false); }, true);

  // --- plein écran paysage (demandé par un appui sur un bouton qui lance le jeu) ---
  async function pleinEcran() {
    if (!on || document.body.classList.contains('apk')) return;     // T85 : l'APK est déjà en plein écran paysage
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { /* refusé : on joue quand même */ }
    try { await screen.orientation.lock('landscape'); } catch { /* pas possible ici : message « Tourne ton téléphone » */ }
  }
  document.addEventListener('click', e => { if (e.target.closest?.('[data-jouer], #difficulty [data-diff], #slot-list button')) pleinEcran(); }, true);
  const pauseSi = c => { if (c && on && getState() === 'playing') onPause(); };
  document.addEventListener('fullscreenchange', () => pauseSi(!document.fullscreenElement));
  matchMedia('(orientation: portrait)').addEventListener('change', e => pauseSi(e.matches));

  // --- réglages ---
  const sens = document.getElementById('t-sens'), out = document.getElementById('t-sens-out'), sensV = document.getElementById('t-sensv'), outV = document.getElementById('t-sensv-out'), sel = document.getElementById('t-aide'), vib = document.getElementById('t-vibre');
  const garder = () => { sens.value = opts.sens; out.textContent = '× ' + opts.sens.toFixed(2).replace('.', ','); sensV.value = opts.sensV; outV.textContent = '× ' + opts.sensV.toFixed(2).replace('.', ','); sel.value = opts.aide; vib.checked = opts.vibre; try { localStorage.setItem(KEY, JSON.stringify(opts)); } catch { /* stockage plein */ } };
  sens.addEventListener('input', () => { opts.sens = +sens.value; garder(); });
  sensV.addEventListener('input', () => { opts.sensV = +sensV.value; garder(); });
  sel.addEventListener('change', () => { opts.aide = sel.value; garder(); });
  vib.addEventListener('change', () => { opts.vibre = vib.checked; garder(); vibre(40); });
  garder();

  const carte = $('[data-a="map"]');
  return {
    get on() { return on; }, /* il a trouvé comment lever ou baisser la tête */ get regarde() { return hautBas > 0.35; }, fige, vibre, montrer, lacher, pleinEcran, opts,
    demarrer() { activer(ECRAN()); },
    // appelé à chaque image de jeu, avant les pas de simulation
    image(dt) {
      if (!on) return;
      carte.classList.toggle('ouverte', mapOpen());
      const p = getPlayer(), force = AIDES_VISEE[opts.aide];
      if (baisse && (p.jetpack.active || p.swimming)) redresser();
      looking = Math.max(0, looking - dt);
      if (!force) { target = null; return; }
      const s = getScene(), eye = { x: p.x, y: p.y + (p.eye ?? 1.6), z: p.z };
      if ((targetT -= dt) <= 0 || target?.e.dead) { targetT = 0.05; target = s.mounted ? null : cible(eye, p.yaw, p.pitch, s.enemies, s.level, force); }
      if (!target) return;
      const r = aide(target, force, dt, looking > 0 || input.action('fire') || !!input.axis);
      p.yaw += r.dy; p.pitch += r.dp; target.ey -= r.dy; target.ep -= r.dp; target.a = Math.hypot(target.ey, target.ep);
    },
    // bouton mis en avant quand l'aide à l'écran en parle
    signaler(actions) { root.querySelectorAll('[data-a]').forEach(b => b.classList.toggle('signal', actions.includes(b.dataset.a))); },
  };
}
