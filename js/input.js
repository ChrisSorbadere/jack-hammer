// Clavier (touches physiques : ZQSD sur AZERTY = WASD sur QWERTY) et souris.
export class Input {
  constructor(target) {
    this.keys = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.locked = false;
    addEventListener('keydown', e => { this.keys.add(e.code); if (e.code === 'Space') e.preventDefault(); });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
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
  consumeMouse() { const d = [this.mouseDX, this.mouseDY]; this.mouseDX = this.mouseDY = 0; return d; }
}
