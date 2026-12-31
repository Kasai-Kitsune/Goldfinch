// Keyboard / mouse / touch input. Desktop uses pointer lock; touch devices get an on-screen
// stick, a drag-to-look surface and buttons that feed the same virtual key / mouse state.
const TOUCH_KEYS = { reload: 'KeyR', interact: 'KeyF', crouch: 'KeyC', jump: 'Space', detonate: 'KeyG' };
const TOUCH_VKEYS = ['KeyR', 'KeyF', 'KeyC', 'Space', 'KeyG'];

export class Input {
  constructor() {
    this.down = new Set();
    this.hit = new Set();
    this.mouse = { left: false, right: false, leftHit: false, rightHit: false, middleHit: false, dx: 0, dy: 0, wheel: 0 };
    this._locked = false;
    this.onLockChange = null;
    this.enabled = true;
    this.sensitivity = 0.0022;
    this.invertY = false;
    this._bound = false;
    // touch controls
    this.touch = false;          // touch UI enabled for this device (class "touch" on #app)
    this.touchPlaying = false;   // the player currently has control (set by the game loop)
    this.touchMove = { x: 0, y: 0 }; // analog stick: x = strafe (+right), y = forward
    this.touchSprint = false;
    this.touchLookScale = 2.4;   // touch drag pixels are scaled to roughly match mouse counts
    this.touchPref = null;       // ?touch=1 forces on, ?touch=0 forces off
    this._tBtn = new Set();
    this._touchBound = false;
    this._stickId = null; this._lookId = null; this._lookX = 0; this._lookY = 0;
  }

  // "locked" means the game has control of the input stream: pointer lock on desktop,
  // the touch UI while playing on touch devices.
  get locked() { return this._locked || (this.touch && this.touchPlaying); }
  set locked(v) { this._locked = !!v; }

  attach(el) {
    this.el = el;
    if (this._bound) return;
    this._bound = true;
    try { this.touchPref = new URLSearchParams(location.search).get('touch'); } catch (e) { this.touchPref = null; }
    window.addEventListener('keydown', (e) => {
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && this.enabled && this.locked) e.preventDefault();
      if (e.repeat) return;
      this.down.add(e.code); this.hit.add(e.code);
      if (this.onKey) this.onKey(e.code, e);
    });
    window.addEventListener('keyup', (e) => { this.down.delete(e.code); });
    window.addEventListener('blur', () => { this.down.clear(); this.mouse.left = this.mouse.right = false; this.touchMove.x = 0; this.touchMove.y = 0; this.touchSprint = false; });
    el.addEventListener('mousedown', (e) => {
      if (!this.locked || this.touch) return;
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
      if (!this.locked || this.touch) return;
      this.mouse.dx += e.movementX || 0; this.mouse.dy += e.movementY || 0;
    });
    window.addEventListener('wheel', (e) => { if (this.locked && !this.touch) { this.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      this._locked = document.pointerLockElement === this.el;
      if (!this._locked) { this.down.clear(); this.mouse.left = this.mouse.right = false; }
      if (this.onLockChange) this.onLockChange(this._locked);
    });
    this._initTouch();
  }

  lock() {
    if (this.touch) return;
    if (this.el && !this._locked) {
      try { const p = this.el.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
    }
  }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }

  // ---------- touch mode ----------
  _initTouch() {
    const pref = this.touchPref;
    let coarse = false;
    try { coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { /* ignore */ }
    if (pref === '1' || (pref !== '0' && coarse)) this.enableTouch();
    // a real touch turns the touch UI on even when the primary pointer is a mouse (touch laptops)
    window.addEventListener('touchstart', (e) => {
      if (this.touchPref === '0' || this.touch) return;
      if (e.touches && e.touches.length) this.enableTouch();
    }, { passive: true, capture: true });
    document.addEventListener('gesturestart', (e) => { if (this.touch) e.preventDefault(); });
    document.addEventListener('dblclick', (e) => { if (this.touch) e.preventDefault(); });
  }

  enableTouch() {
    if (this.touch) return;
    this.touch = true;
    const app = document.getElementById('app'); if (app) app.classList.add('touch');
    const ui = document.getElementById('touch-ui'); if (ui) ui.setAttribute('aria-hidden', 'false');
    this._bindTouchUI();
  }

  _bindTouchUI() {
    if (this._touchBound) return;
    this._touchBound = true;
    // --- analog stick (bottom-left) ---
    const stick = document.getElementById('touch-stick'), knob = document.getElementById('touch-knob');
    let grabStick = null; // near-miss stick grab, used by the canvas pointerdown handler
    if (stick && knob) {
      const move = (e) => {
        const r = stick.getBoundingClientRect();
        const rad = Math.max(24, r.width * 0.36);
        let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const len = Math.hypot(dx, dy);
        if (len > rad) { dx *= rad / len; dy *= rad / len; }
        knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        const nx = dx / rad, ny = dy / rad, m = Math.hypot(nx, ny), dz = 0.12;
        const k = m > dz ? Math.min(1, (m - dz) / (1 - dz)) / m : 0;
        this.touchMove.x = nx * k; this.touchMove.y = -ny * k; // stick up = forward
        this.touchSprint = this.touchMove.y > 0.82 && m > 0.9;
        stick.classList.add('active');
      };
      const end = (e) => {
        if (e.pointerId !== this._stickId) return;
        this._stickId = null; this.touchMove.x = 0; this.touchMove.y = 0; this.touchSprint = false;
        knob.style.transform = ''; stick.classList.remove('active');
      };
      const down = (e) => {
        e.preventDefault(); e.stopPropagation();
        this._stickId = e.pointerId;
        try { stick.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        move(e);
      };
      stick.addEventListener('pointerdown', (e) => {
        if (!this.touch || this._stickId !== null) return;
        down(e);
      });
      // the stick is small on a phone: a touch landing just outside its circle still grabs it
      grabStick = (e) => {
        if (this._stickId !== null) return false;
        const r = stick.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        if (Math.hypot(e.clientX - cx, e.clientY - cy) > r.width * 0.95) return false;
        down(e); return true;
      };
      stick.addEventListener('pointermove', (e) => { if (e.pointerId === this._stickId) move(e); });
      stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end); stick.addEventListener('lostpointercapture', end);
      stick.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    // --- buttons ---
    for (const b of document.querySelectorAll('#touch-ui [data-touch]')) {
      const name = b.dataset.touch;
      b.addEventListener('pointerdown', (e) => {
        if (!this.touch) return;
        e.preventDefault(); e.stopPropagation();
        try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        if (this._tBtn.has(name)) return;
        this._tBtn.add(name); b.classList.add('down');
        this._touchDown(name);
      });
      const up = () => {
        if (!this._tBtn.has(name)) return;
        this._tBtn.delete(name); b.classList.remove('down');
        this._touchUp(name);
      };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    // --- drag to look on the 3D view (anywhere that is not a button / stick) ---
    const el = this.el;
    if (el) {
      el.addEventListener('pointerdown', (e) => {
        if (!this.touch || this._lookId !== null) return;
        if (grabStick && grabStick(e)) return;
        this._lookId = e.pointerId; this._lookX = e.clientX; this._lookY = e.clientY;
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      });
      el.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this._lookId) return;
        const dx = e.clientX - this._lookX, dy = e.clientY - this._lookY;
        this._lookX = e.clientX; this._lookY = e.clientY;
        if (this.locked) { this.mouse.dx += dx * this.touchLookScale; this.mouse.dy += dy * this.touchLookScale; }
      });
      const endLook = (e) => { if (e.pointerId === this._lookId) this._lookId = null; };
      el.addEventListener('pointerup', endLook); el.addEventListener('pointercancel', endLook); el.addEventListener('lostpointercapture', endLook);
    }
  }

  _touchDown(name) {
    if (!this.touchPlaying) return;
    const m = this.mouse, code = TOUCH_KEYS[name];
    if (name === 'fire') { m.left = true; m.leftHit = true; }
    else if (name === 'aim') m.right = true;
    else if (name === 'switch') m.wheel += 1;
    else if (name === 'pause') { if (this.onKey) this.onKey('Escape', { code: 'Escape', preventDefault() {} }); }
    else if (code) { this.down.add(code); this.hit.add(code); }
  }
  _touchUp(name) {
    const m = this.mouse, code = TOUCH_KEYS[name];
    if (name === 'fire') m.left = false;
    else if (name === 'aim') m.right = false;
    else if (code) this.down.delete(code);
  }

  // called by the game loop: true while the player has control (playing, not paused, alive)
  setTouchPlaying(on) {
    on = !!on;
    if (this.touchPlaying === on) return;
    this.touchPlaying = on;
    if (!on) this.clearTouchState();
  }
  clearTouchState() {
    this.touchMove.x = 0; this.touchMove.y = 0; this.touchSprint = false;
    this.mouse.left = false; this.mouse.right = false; this.mouse.wheel = 0;
    for (const code of TOUCH_VKEYS) this.down.delete(code);
    this._tBtn.clear();
    if (this._touchBound) {
      for (const b of document.querySelectorAll('#touch-ui [data-touch]')) b.classList.remove('down');
      const stick = document.getElementById('touch-stick'), knob = document.getElementById('touch-knob');
      if (stick) stick.classList.remove('active');
      if (knob) knob.style.transform = '';
    }
    this._stickId = null; this._lookId = null;
  }

  isDown(code) { return this.down.has(code); }
  wasHit(code) { return this.hit.has(code); }
  endFrame() {
    this.hit.clear();
    this.mouse.leftHit = false; this.mouse.rightHit = false; this.mouse.middleHit = false;
    this.mouse.dx = 0; this.mouse.dy = 0; this.mouse.wheel = 0;
  }
}

export const input = new Input();
