// Ops Watch avatar: 3D bust of Crow (GFCH built from the Google-rigged mesh: 25 game bones plus
// 24 swing-twist helper bones) in the watch screen.
import * as THREE from 'three';
import { Character } from './character.js';
import { loadChar } from './chars.js';

export class WatchAvatar {
  constructor(canvas, id = 'crow') {
    this.canvas = canvas; this.id = id; this.alive = true; this.t = 0; this.last = 0;
    this.renderer = null; this.scene = null; this.cam = null; this.char = null;
    this._loop = this._loop.bind(this);
    this.ready = this._init();
  }

  async _init() {
    try { await loadChar(this.id); } catch (e) { console.warn('[avatar] Crow mesh failed to load', e); return; }
    if (!this.alive || !this.canvas) return;
    const r = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true });
    r.setPixelRatio(1);
    r.setSize(320, 320, false);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.55;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = r;
    const scene = new THREE.Scene(); this.scene = scene;
    const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20); this.cam = cam;
    scene.add(new THREE.HemisphereLight(0xb8e2ee, 0x18242e, 2.2));
    const key = new THREE.DirectionalLight(0xffe9c6, 6.2); key.position.set(1.1, 1.9, 2.4); scene.add(key);
    const rim = new THREE.DirectionalLight(0x5cc8e6, 5.5); rim.position.set(-1.7, 1.7, -1.6); scene.add(rim);
    const rim2 = new THREE.DirectionalLight(0xffc96a, 2.6); rim2.position.set(1.8, 1.2, -1.4); scene.add(rim2);
    const fill = new THREE.DirectionalLight(0xffd9a0, 1.4); fill.position.set(-1.5, 0.9, 1.6); scene.add(fill);
    const c = new Character('player', { variant: this.id, weaponKind: null });
    this.char = c; scene.add(c.group);
    c.animate(0.016, { moving: false, aiming: false });
    this.last = performance.now();
    requestAnimationFrame(this._loop);
  }

  _loop(now) {
    if (!this.alive || !this.renderer) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000)); this.last = now; this.t += dt;
    const c = this.char;
    // breathing idle; the body sways slowly toward the camera
    c.animate(dt, { moving: false, aiming: false, look: 0.26 + Math.sin(this.t * 0.6) * 0.16 });
    c.group.rotation.y = -0.40 + Math.sin(this.t * 0.42) * 0.10;
    c.group.position.y = -0.02;
    this.cam.position.set(0.30 + Math.sin(this.t * 0.3) * 0.06, 1.40, 2.08);
    this.cam.lookAt(0, 1.24, 0);
    this.renderer.render(this.scene, this.cam);
    requestAnimationFrame(this._loop);
  }

  dispose() {
    this.alive = false;
    try {
      if (this.char && this.scene) this.scene.remove(this.char.group);
      if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss && this.renderer.forceContextLoss(); }
    } catch (e) { /* ignore */ }
    this.renderer = null; this.char = null; this.scene = null;
  }
}
