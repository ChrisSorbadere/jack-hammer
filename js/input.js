import { loadBindings, actionsFor } from './bindings.js';

// Clavier (codes physiques) et souris ; les actions passent par les touches configurables.
export class Input {
  constructor(target) {
    this.keys = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.locked = false;
    this.capturing = false;           // écran des commandes en attente d'une touche
    this.bindings = loadBindings();
    this.onAction = null;             // (action) => void, appelé à l'appui
    this.virtual = new Map();         // T83 : actions tenues par un bouton à l'écran → vrai si le doigt est déjà parti
    this.axis = null;                 // T83 : joystick { f, s }, de -1 à 1
    const press = code => {
      if (this.capturing) return;
      if (!this.keys.has(code)) for (const a of actionsFor(this.bindings, code)) this.onAction?.(a);
      this.keys.add(code);
    };
    addEventListener('keydown', e => {
      if (this.capturing) return;
      if (actionsFor(this.bindings, e.code).length && this.active?.()) e.preventDefault();
      if (!e.repeat) press(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('mousedown', e => { if (this.active?.()) press('Mouse' + e.button); });
    addEventListener('mouseup', e => this.keys.delete('Mouse' + e.button));
    addEventListener('wheel', e => {
      if (!this.active?.() || !e.deltaY) return;
      const code = e.deltaY < 0 ? 'WheelUp' : 'WheelDown';
      press(code); this.keys.delete(code);
    }, { passive: true });
    document.addEventListener('mousemove', e => {
      if (!this.locked) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === target;
      if (!this.locked) this.keys.clear();
      this.onLockChange?.(this.locked);
    });
    this.target = target;
  }
  lock() { this.target.requestPointerLock?.()?.catch?.(() => {}); }
  down(code) { return this.keys.has(code); }
  action(id) { return this.virtual.has(id) || (this.bindings[id] || []).some(k => k && this.keys.has(k)); }
  uses(code) { return actionsFor(this.bindings, code).length > 0; }
  // T83 : boutons à l'écran. Un appui très bref reste vu par au moins un pas de simulation (flush).
  press(id) { this.virtual.set(id, false); this.onAction?.(id); }
  release(id) { if (this.virtual.has(id)) this.virtual.set(id, true); }
  releaseAll() { this.virtual.clear(); }
  flush() { for (const [id, parti] of this.virtual) if (parti) this.virtual.delete(id); }
  consumeMouse() { const d = [this.mouseDX, this.mouseDY]; this.mouseDX = this.mouseDY = 0; return d; }
}
