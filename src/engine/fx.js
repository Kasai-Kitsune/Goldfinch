// Visual effects: pooled GPU particles, tracers, decals, explosions.
import * as THREE from 'three';

class ParticlePool {
  constructor(scene, max, additive) {
    this.max = max; this.items = []; this.cursor = 0;
    for (let i = 0; i < max; i++) this.items.push({ life: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), grav: 0, drag: 0, size: 0, size2: 0, col: new THREE.Color(), alpha: 1, fade: 1 });
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.colArr = new Float32Array(max * 3); this.sizeArr = new Float32Array(max); this.alphaArr = new Float32Array(max);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('pcolor', new THREE.BufferAttribute(this.colArr, 3));
    geo.setAttribute('psize', new THREE.BufferAttribute(this.sizeArr, 1));
    geo.setAttribute('palpha', new THREE.BufferAttribute(this.alphaArr, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec3 pcolor; attribute float psize; attribute float palpha; varying vec3 vC; varying float vA;
        void main(){ vC=pcolor; vA=palpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize = psize * (320.0 / max(0.1,-mv.z)); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ float d=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.12,d)*vA; if(a<0.01) discard; gl_FragColor=vec4(vC,a); }`,
    });
    this.points = new THREE.Points(geo, mat); this.points.frustumCulled = false;
    scene.add(this.points);
    this.geo = geo;
  }
  spawn(p) {
    const it = this.items[this.cursor]; this.cursor = (this.cursor + 1) % this.max;
    Object.assign(it, p);
    if (it.col && !(it.col instanceof THREE.Color)) it.col = new THREE.Color(it.col);
  }
  update(dt) {
    const pos = this.pos, col = this.colArr, sz = this.sizeArr, al = this.alphaArr;
    for (let i = 0; i < this.max; i++) {
      const it = this.items[i];
      if (it.life <= 0) { sz[i] = 0; al[i] = 0; continue; }
      it.life -= dt;
      if (it.life <= 0) { sz[i] = 0; al[i] = 0; continue; }
      it.vel.y += it.grav * dt;
      if (it.drag) it.vel.multiplyScalar(Math.max(0, 1 - it.drag * dt));
      it.pos.addScaledVector(it.vel, dt);
      const k = it.life / it.maxLife;
      pos[i * 3] = it.pos.x; pos[i * 3 + 1] = it.pos.y; pos[i * 3 + 2] = it.pos.z;
      col[i * 3] = it.col.r; col[i * 3 + 1] = it.col.g; col[i * 3 + 2] = it.col.b;
      const z = it.size2 ? it.size2 + (it.size - it.size2) * (1 - k) : it.size;
      sz[i] = z * (0.35 + 0.65 * Math.min(1, k * 3));
      al[i] = it.alpha * Math.min(1, k * (it.fade || 1.6));
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.pcolor.needsUpdate = true;
    this.geo.attributes.psize.needsUpdate = true; this.geo.attributes.palpha.needsUpdate = true;
  }
}

export class Fx {
  constructor(game) {
    this.game = game; this.scene = game.scene;
    this.add = new ParticlePool(this.scene, 900, true);
    this.norm = new ParticlePool(this.scene, 700, false);
    // tracers
    this.tracers = [];
    const tGeo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(tGeo, new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false; m.frustumCulled = false; this.scene.add(m); this.tracers.push({ mesh: m, life: 0 });
    }
    this.tCursor = 0;
    // decals
    this.decals = []; this.dCursor = 0;
    this.decalTex = this._makeDecalTexture();
    const dGeo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 72; i++) {
      const m = new THREE.Mesh(dGeo, new THREE.MeshBasicMaterial({ map: this.decalTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.visible = false; this.scene.add(m); this.decals.push(m);
    }
    // flash sprite for explosions
    this.flashes = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffb24a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.visible = false; this.scene.add(m); this.flashes.push({ sprite: m, life: 0, max: 0, size: 1 });
    }
    this.flashCursor = 0;
  }

  _makeDecalTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(5,5,6,0.98)'); g.addColorStop(0.32, 'rgba(12,12,14,0.92)'); g.addColorStop(0.55, 'rgba(30,30,32,0.5)'); g.addColorStop(1, 'rgba(30,30,32,0)');
    x.fillStyle = g; x.beginPath(); x.arc(32, 32, 30, 0, 6.283); x.fill();
    x.strokeStyle = 'rgba(15,15,17,0.6)'; x.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) { const a = Math.random() * 6.283; x.beginPath(); x.moveTo(32 + Math.cos(a) * 6, 32 + Math.sin(a) * 6); x.lineTo(32 + Math.cos(a) * (14 + Math.random() * 12), 32 + Math.sin(a) * (14 + Math.random() * 12)); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // sparks
  sparks(pos, count, { color = 0xffc36b, speed = 4, spread = 1, dir = null, size = 0.07, grav = -9, life = 0.45 } = {}) {
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3((Math.random() - 0.5) * 2 * spread, (Math.random() - 0.3) * 2 * spread, (Math.random() - 0.5) * 2 * spread).normalize().multiplyScalar(speed * (0.4 + Math.random() * 0.8));
      if (dir) v.addScaledVector(dir, speed * 0.5);
      this.add.spawn({ pos: pos.clone(), vel: v, life: life * (0.5 + Math.random() * 0.8), maxLife: life, size: size * (0.6 + Math.random() * 0.8), col: color, alpha: 1, grav, drag: 1.2 });
    }
  }
  smoke(pos, count, { color = 0x8a8d90, size = 0.5, rise = 0.9, spread = 0.5, life = 1.4, alpha = 0.45 } = {}) {
    for (let i = 0; i < count; i++) {
      this.norm.spawn({ pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread)), vel: new THREE.Vector3((Math.random() - 0.5) * spread, rise * (0.5 + Math.random()), (Math.random() - 0.5) * spread), life: life * (0.6 + Math.random() * 0.7), maxLife: life, size: size, size2: size * 0.35, col: color, alpha, grav: 0.15, drag: 0.8 });
    }
  }
  blood(pos, count = 6, dir = null) {
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 0.8, (Math.random() - 0.5) * 2).multiplyScalar(1.6);
      if (dir) v.addScaledVector(dir, 2.2);
      this.norm.spawn({ pos: pos.clone(), vel: v, life: 0.32 + Math.random() * 0.2, maxLife: 0.5, size: 0.1 + Math.random() * 0.08, col: 0x9c1414, alpha: 0.85, grav: -7, drag: 0.6 });
    }
  }
  glassBurst(pos, count = 22) {
    for (let i = 0; i < count; i++) {
      this.add.spawn({ pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8)), vel: new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 2.5 + 0.5, (Math.random() - 0.5) * 4), life: 0.5 + Math.random() * 0.5, maxLife: 1, size: 0.07 + Math.random() * 0.07, col: 0xcdefff, alpha: 0.85, grav: -7, drag: 0.3 });
    }
  }
  debris(pos, count = 14, colors = [0x8a5d36, 0x6b4226, 0x4a2c14], speed = 4, size = 0.12) {
    for (let i = 0; i < count; i++) {
      this.norm.spawn({ pos: pos.clone(), vel: new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * 0.9 + 0.8, (Math.random() - 0.5) * speed), life: 0.7 + Math.random() * 0.6, maxLife: 1.3, size: size * (0.6 + Math.random()), col: colors[Math.floor(Math.random() * colors.length)], alpha: 1, grav: -9, drag: 0.2 });
    }
  }

  tracer(from, to, color = 0xffe6a8, thickness = 0.022) {
    const t = this.tracers[this.tCursor]; this.tCursor = (this.tCursor + 1) % this.tracers.length;
    const dir = new THREE.Vector3().subVectors(to, from); const len = dir.length(); if (len < 0.4) return;
    const m = t.mesh; m.visible = true; m.material.color.setHex(color); m.material.opacity = 0.75;
    m.position.copy(from).addScaledVector(dir, 0.5);
    m.lookAt(to);
    m.scale.set(thickness, thickness, len);
    t.life = 0.055; t.max = 0.055;
  }

  decal(point, normal, size = 0.13) {
    const m = this.decals[this.dCursor]; this.dCursor = (this.dCursor + 1) % this.decals.length;
    m.visible = true; m.position.copy(point).addScaledVector(normal, 0.012);
    m.lookAt(point.clone().add(normal)); m.rotateZ(Math.random() * 6.283);
    m.scale.setScalar(size * (0.8 + Math.random() * 0.4));
  }

  muzzleLight(pos, color = 0xffc97a, intensity = 26) {
    const g = this.game;
    if (!g.muzzleLight) {
      g.muzzleLight = new THREE.PointLight(0xffc97a, 0, 9, 2); this.scene.add(g.muzzleLight);
    }
    g.muzzleLight.position.copy(pos); g.muzzleLight.color.setHex(color); g.muzzleLight.intensity = intensity; g.muzzleFlashT = 0.05;
  }

  flash(pos, size = 3, color = 0xffb24a, life = 0.16) {
    const f = this.flashes[this.flashCursor]; this.flashCursor = (this.flashCursor + 1) % this.flashes.length;
    f.sprite.visible = true; f.sprite.position.copy(pos); f.sprite.material.color.setHex(color); f.sprite.scale.setScalar(size * 0.4); f.size = size; f.life = f.max = life;
  }

  explosion(pos, { radius = 5, damage = 110, source = 'explosion', hurtPlayer = true, sound = true } = {}) {
    const g = this.game;
    if (sound) g.audio.sfx('explosion', { vol: Math.min(1.2, 0.6 + radius * 0.06), size: Math.min(1.6, radius / 4) });
    this.flash(pos, radius * 1.3, 0xffb24a, 0.22);
    this.flash(pos, radius * 0.6, 0xfff2d0, 0.1);
    this.sparks(pos, 26 + Math.floor(radius * 6), { color: 0xffb050, speed: 5 + radius * 1.2, spread: 1.2, size: 0.12, life: 0.7 });
    this.sparks(pos, 14, { color: 0xfff0b0, speed: 9, spread: 1, size: 0.07, life: 0.35, grav: -2 });
    this.smoke(pos, 16, { size: radius * 0.5, rise: 1.6, spread: radius * 0.4, life: 2.2, alpha: 0.55, color: 0x3a3c3f });
    this.smoke(pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 8, { size: radius * 0.35, rise: 0.8, spread: radius * 0.5, life: 1.6, alpha: 0.5, color: 0xd87a2a });
    const pl = g.player; const pd = pl.pos.distanceTo(pos);
    if (pl.addShake) pl.addShake(Math.max(0.08, (0.85 + radius * 0.05) * Math.max(0, 1 - pd / (radius * 2.2 + 4))), 0.45);
    g.world.radialDamage(pos, radius, damage, { source, hurtPlayer });
  }

  update(dt) {
    this.add.update(dt); this.norm.update(dt);
    for (const t of this.tracers) {
      if (t.life > 0) { t.life -= dt; t.mesh.material.opacity = Math.max(0, t.life / t.max) * 0.75; if (t.life <= 0) t.mesh.visible = false; }
    }
    for (const f of this.flashes) {
      if (f.life > 0) {
        f.life -= dt; const k = Math.max(0, f.life / f.max);
        f.sprite.material.opacity = k; f.sprite.scale.setScalar(f.size * (0.45 + (1 - k) * 0.75));
        if (f.life <= 0) f.sprite.visible = false;
      }
    }
    const g = this.game;
    if (g.muzzleLight && g.muzzleFlashT > 0) {
      g.muzzleFlashT -= dt;
      if (g.muzzleFlashT <= 0) g.muzzleLight.intensity = 0;
    }
  }

  clear() {
    for (const it of this.add.items) it.life = 0;
    for (const it of this.norm.items) it.life = 0;
    for (const t of this.tracers) { t.life = 0; t.mesh.visible = false; }
    for (const d of this.decals) d.visible = false;
    for (const f of this.flashes) { f.life = 0; f.sprite.visible = false; }
  }
}
