// Keyboard / mouse input with pointer lock.
export class Input {
  constructor() {
    this.down = new Set();
    this.hit = new Set();
    this.mouse = { left: false, right: false, leftHit: false, rightHit: false, middleHit: false, dx: 0, dy: 0, wheel: 0 };
    this.locked = false;
    this.onLockChange = null;
    this.enabled = true;
    this.sensitivity = 0.0022;
    this.invertY = false;
    this._bound = false;
  }

  attach(el) {
    this.el = el;
    if (this._bound) return;
    this._bound = true;
    window.addEventListener('keydown', (e) => {
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && this.enabled && this.locked) e.preventDefault();
      if (e.repeat) return;
      this.down.add(e.code); this.hit.add(e.code);
      if (this.onKey) this.onKey(e.code, e);
    });
    window.addEventListener('keyup', (e) => { this.down.delete(e.code); });
    window.addEventListener('blur', () => { this.down.clear(); this.mouse.left = this.mouse.right = false; });
    el.addEventListener('mousedown', (e) => {
      if (!this.locked) return;
      if (e.button === 0) { this.mouse.left = true; this.mouse.leftHit = true; }
      if (e.button === 1) { this.mouse.middleHit = true; e.preventDefault(); }
      if (e.button === 2) { this.mouse.right = true; this.mouse.rightHit = true; }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.mouse.dx += e.movementX || 0; this.mouse.dy += e.movementY || 0;
    });
    window.addEventListener('wheel', (e) => { if (this.locked) { this.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.el;
      if (!this.locked) { this.down.clear(); this.mouse.left = this.mouse.right = false; }
      if (this.onLockChange) this.onLockChange(this.locked);
    });
  }

  lock() {
    if (this.el && !this.locked) {
      try { const p = this.el.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
    }
  }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }

  isDown(code) { return this.down.has(code); }
  wasHit(code) { return this.hit.has(code); }
  endFrame() {
    this.hit.clear();
    this.mouse.leftHit = false; this.mouse.rightHit = false; this.mouse.middleHit = false;
    this.mouse.dx = 0; this.mouse.dy = 0; this.mouse.wheel = 0;
  }
}

export const input = new Input();
