// Touches configurables : chaque action a deux emplacements (codes physiques KeyboardEvent.code,
// ou Mouse0/1/2 pour les boutons de la souris). Échap est réservée à la pause.
export const ACTIONS = [
  { id: 'forward', label: 'Avancer', keys: ['KeyW', 'ArrowUp'] },
  { id: 'back', label: 'Reculer', keys: ['KeyS', 'ArrowDown'] },
  { id: 'left', label: 'Pas de côté à gauche', keys: ['KeyA', null] },
  { id: 'right', label: 'Pas de côté à droite', keys: ['KeyD', null] },
  { id: 'turnLeft', label: 'Tourner à gauche', keys: ['ArrowLeft', null] },
  { id: 'turnRight', label: 'Tourner à droite', keys: ['ArrowRight', null] },
  { id: 'run', label: 'Courir', keys: ['ShiftLeft', 'ShiftRight'] },
  { id: 'jump', label: 'Sauter', keys: ['Space', null] },
  { id: 'use', label: 'Utiliser (porte, interrupteur, ascenseur)', keys: ['KeyE', null] },
  { id: 'fire', label: 'Tirer', keys: ['Mouse0', 'ControlLeft'] },
  { id: 'altfire', label: 'Tir secondaire (arme améliorée)', keys: ['KeyR', null] },
  { id: 'kick', label: 'Coup de pied', keys: ['KeyF', 'Mouse2'] },
  { id: 'melee', label: 'Coup de crosse', keys: ['KeyV', null] },
  { id: 'grenade', label: 'Lancer une grenade', keys: ['KeyG', 'Mouse1'] },
  { id: 'jetpack', label: 'Jetpack (allumer / éteindre)', keys: ['KeyJ', null] },
  { id: 'flashlight', label: 'Lampe torche', keys: ['KeyL', null] },
  { id: 'nightvision', label: 'Vision nocturne (allumer / éteindre)', keys: ['KeyN', null] },
  { id: 'holo', label: 'Leurre holographique', keys: ['KeyH', null] },
  { id: 'stim', label: 'Stimulant', keys: ['KeyX', null] },
  { id: 'invPrev', label: 'Inventaire : objet précédent', keys: ['BracketLeft', null] },
  { id: 'invNext', label: 'Inventaire : objet suivant', keys: ['BracketRight', null] },
  { id: 'invUse', label: 'Inventaire : utiliser l\'objet choisi', keys: ['Enter', null] },
  { id: 'descend', label: 'S\'accroupir, ramper / glisser en courant / descendre (jetpack)', keys: ['KeyC', 'ControlRight'] },
  { id: 'weapon1', label: 'Fusil à pompe', keys: ['Digit1', null] },
  { id: 'weapon2', label: 'Mitrailleuse', keys: ['Digit2', null] },
  { id: 'weapon3', label: 'Lance-roquettes', keys: ['Digit3', null] },
  { id: 'weapon4', label: 'Pistolet', keys: ['Digit4', null] },
  { id: 'weapon5', label: 'Charges télécommandées (de nouveau : en poser d\'autres)', keys: ['Digit5', null] },
  { id: 'weapon6', label: 'Mines laser', keys: ['Digit6', null] },
  { id: 'weapon7', label: 'Rayon réducteur', keys: ['Digit7', null] },
  { id: 'weapon8', label: 'Canon cryogénique', keys: ['Digit8', null] },
  { id: 'weapon9', label: 'Marteau-piqueur', keys: ['Digit9', null] },
  { id: 'weapon0', label: 'Grenades en main', keys: ['Digit0', null] },
  { id: 'nextWeapon', label: 'Arme suivante', keys: ['WheelDown', null] },
  { id: 'prevWeapon', label: 'Arme précédente', keys: ['WheelUp', null] },
  { id: 'map', label: 'Carte (afficher / masquer)', keys: ['Tab', 'KeyM'] },
  { id: 'miniZoomIn', label: 'Mini-carte : zoomer', keys: ['Equal', 'NumpadAdd'] },
  { id: 'miniZoomOut', label: 'Mini-carte : voir plus loin', keys: ['Minus', 'NumpadSubtract'] },
  { id: 'quicksave', label: 'Sauvegarde rapide', keys: ['F5', null] },
  { id: 'quickload', label: 'Chargement rapide', keys: ['F9', null] },
];
export const RESERVED = ['Escape'];
const STORAGE_KEY = 'jh-keys';

export function defaultBindings() {
  return Object.fromEntries(ACTIONS.map(a => [a.id, [...a.keys]]));
}

// Assigne code à action/slot ; retire ce code des autres emplacements. Renvoie { removedFrom }.
export function assign(b, action, slot, code) {
  if (code && RESERVED.includes(code)) throw new Error('Touche réservée : ' + code);
  let removedFrom = null;
  if (code) for (const [a, keys] of Object.entries(b)) keys.forEach((k, s) => {
    if (k === code && !(a === action && s === slot)) { keys[s] = null; if (a !== action) removedFrom = a; }
  });
  b[action][slot] = code;
  return { removedFrom };
}

export function actionsFor(b, code) {
  return Object.entries(b).filter(([, keys]) => keys.includes(code)).map(([a]) => a);
}

const NAMES = {
  Space: 'Espace', ShiftLeft: 'Maj gauche', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl gauche',
  ControlRight: 'Ctrl droite', AltLeft: 'Alt', AltRight: 'Alt Gr', Enter: 'Entrée', Tab: 'Tab',
  Backspace: 'Retour arrière', CapsLock: 'Verr. maj', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←',
  ArrowRight: '→', WheelUp: 'Molette ↑', WheelDown: 'Molette ↓', Mouse0: 'Clic gauche', Mouse1: 'Clic milieu', Mouse2: 'Clic droit',
  Insert: 'Inser', Delete: 'Suppr', Home: 'Origine', End: 'Fin', PageUp: 'Page ↑', PageDown: 'Page ↓',
};
// layout : Map code → caractère (navigator.keyboard.getLayoutMap), pour afficher Z sur un clavier AZERTY
export function keyLabel(code, layout) {
  if (!code) return '—';
  if (NAMES[code]) return NAMES[code];
  const ch = layout?.get?.(code);
  if (ch && ch.trim()) return ch.toUpperCase();
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Pavé ' + code.slice(6);
  return code;
}

export function loadBindings(storage = globalThis.localStorage) {
  const b = defaultBindings();
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null');
    if (saved && typeof saved === 'object') for (const a of Object.keys(b)) {
      const keys = saved[a];
      if (Array.isArray(keys) && keys.length === 2)
        b[a] = keys.map(k => (typeof k === 'string' && k.length < 30 && !RESERVED.includes(k)) ? k : null);
    }
  } catch { /* données abîmées : on garde les touches par défaut */ }
  return b;
}

export function saveBindings(b, storage = globalThis.localStorage) {
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(b)); } catch { /* stockage indisponible */ }
}
