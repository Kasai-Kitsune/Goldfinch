// World: level geometry, collision, raycasting, doors, pickups, props, triggers.
import * as THREE from 'three';
import { getMat, texScale, textTexture, rng } from '../engine/textures.js';
import { buildPickupModel } from './weapons.js';

const geoCache = new Map();
function boxGeo(w, h, d, tile) {
  const key = `${w.toFixed(2)}|${h.toFixed(2)}|${d.toFixed(2)}|${tile}`;
  if (geoCache.has(key)) return geoCache.get(key);
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [du, dv] = dims[f];
    for (let i = 0; i < 4; i++) { const idx = f * 4 + i; uv.setXY(idx, uv.getX(idx) * du / tile, uv.getY(idx) * dv / tile); }
  }
  uv.needsUpdate = true;
  geoCache.set(key, g);
  if (geoCache.size > 1400) { const first = geoCache.keys().next().value; geoCache.delete(first); }
  return g;
}

// Case-by-case edge bevels (metres) for free-standing box geometry. The value says how
// round an object should read from across the room: crates and sandbags are knocked about
// (soft), timber and steel are eased a little, masonry gets a crisp 3 cm chamfer, fabrics,
// screens, glass and ground-hugging slabs stay sharp. Only boxes that actually show an
// exposed edge matter here; boxes thinner than THIN_CHAMFER are sheets, decals, snow lips
// or panel insets and are never chamfered. Structural helpers (floor / ceil / wallX / wallZ /
// stairs) opt out so abutting slabs and wall segments stay flush without grooves at joins.
const CHAMFER = {
  crate: 0.045, olive: 0.045, sand: 0.04, rubber: 0.035,
  snow: 0.05, rock: 0.05, grass: 0.03, jungle: 0.03, stone: 0.03, brick: 0.025,
  concrete: 0.03, concreteDark: 0.03, concreteWhite: 0.028, white: 0.03,
  wood: 0.025, woodDark: 0.025, panel: 0.024,
  metal: 0.022, metalDark: 0.022, rust: 0.022, redMetal: 0.022, hull: 0.02, black: 0.02,
  navy: 0.025, green: 0.025, blue: 0.025, deck: 0.018, yellow: 0.018, tile: 0.015,
  hazard: 0.012, gold: 0.02, alarmRed: 0.02,
};
const THIN_CHAMFER = 0.09;
function defaultChamfer(matName, w, h, d) {
  const c = matName ? CHAMFER[matName] : 0;
  if (!c) return 0;
  return Math.min(w, h, d) < THIN_CHAMFER ? 0 : c;
}

// Chamfered box: 6 inset face quads + 12 45-degree edge strips + 8 corner triangles, flat
// shaded, planar per-face UVs tiled exactly like boxGeo (dimensions / tile). Centred on the
// origin like THREE.BoxGeometry, so it is a drop-in replacement for boxGeo. Cached per shape.
export function chamferBoxGeo(w, h, d, c, tile = 2) {
  const cc = Math.max(0.0005, Math.min(c, Math.min(w, h, d) * 0.34));
  const key = `cb|${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${cc.toFixed(3)}|${Number(tile).toFixed(2)}`;
  const hit = geoCache.get(key); if (hit) return hit;
  const hx = w / 2, hy = h / 2, hz = d / 2, hs = [hx, hy, hz];
  const S = 1 / Math.max(0.02, tile);
  const pos = [], nrm = [], uv = [], idx = [];
  const mapUV = (a, x, y, z) => (a === 0 ? [z + hz, y + hy] : a === 1 ? [x + hx, z + hz] : [x + hx, y + hy]);
  const V = (p, n, ua) => {
    pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]);
    const [u, v] = mapUV(ua, p[0], p[1], p[2]); uv.push(u * S, v * S);
    return pos.length / 3 - 1;
  };
  const tri = (a, b, c2, n) => {
    const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
    const e1x = pos[b * 3] - ax, e1y = pos[b * 3 + 1] - ay, e1z = pos[b * 3 + 2] - az;
    const e2x = pos[c2 * 3] - ax, e2y = pos[c2 * 3 + 1] - ay, e2z = pos[c2 * 3 + 2] - az;
    const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { const t = b; b = c2; c2 = t; }
    idx.push(a, b, c2);
  };
  const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  // faces
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, e = (a + 2) % 3;
    for (const s of [1, -1]) {
      const n = [0, 0, 0]; n[a] = s;
      const ids = [];
      for (const sb of [-1, 1]) for (const se of [-1, 1]) {
        const p = [0, 0, 0]; p[a] = s * hs[a]; p[b] = sb * (hs[b] - cc); p[e] = se * (hs[e] - cc);
        ids.push(V(p, n, a));
      }
      // ids = [(-,-), (-,+), (+,-), (+,+)]: perimeter order is 0, 1, 3, 2
      tri(ids[0], ids[1], ids[3], n); tri(ids[0], ids[3], ids[2], n);
      // edge strips around this face (each edge between two axes is built once, from the lower axis)
      for (const [t, o] of [[b, e], [e, b]]) {
        if (t < a) continue;
        for (const st of [1, -1]) {
          const n2 = [0, 0, 0]; n2[a] = s * Math.SQRT1_2; n2[t] = st * Math.SQRT1_2;
          const ids2 = [];
          for (const so of [-1, 1]) {
            let p = [0, 0, 0]; p[a] = s * hs[a]; p[t] = st * (hs[t] - cc); p[o] = so * (hs[o] - cc);
            ids2.push(V(p, n2, a));
            p = [0, 0, 0]; p[a] = s * (hs[a] - cc); p[t] = st * hs[t]; p[o] = so * (hs[o] - cc);
            ids2.push(V(p, n2, a));
          }
          // ids2 = [in-, out-, in+, out+] -> quad in-, out-, out+, in+
          tri(ids2[0], ids2[1], ids2[3], n2); tri(ids2[0], ids2[3], ids2[2], n2);
        }
      }
    }
  }
  // corner triangles
  for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
    const n = unit([sx, sy, sz]);
    const A = V([sx * hx, sy * (hy - cc), sz * (hz - cc)], n, 0);
    const B = V([sx * (hx - cc), sy * hy, sz * (hz - cc)], n, 1);
    const C = V([sx * (hx - cc), sy * (hy - cc), sz * hz], n, 2);
    tri(A, B, C, n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingBox(); g.computeBoundingSphere();
  geoCache.set(key, g);
  if (geoCache.size > 1400) { const first = geoCache.keys().next().value; geoCache.delete(first); }
  return g;
}

function rayAABB(ox, oy, oz, dx, dy, dz, b) {
  let tmin = 0, tmax = Infinity, axis = -1, sign = 0;
  const os = [ox, oy, oz], ds = [dx, dy, dz];
  const mins = [b.minX, b.minY, b.minZ], maxs = [b.maxX, b.maxY, b.maxZ];
  for (let a = 0; a < 3; a++) {
    const o = os[a], d = ds[a];
    if (Math.abs(d) < 1e-9) { if (o < mins[a] || o > maxs[a]) return null; continue; }
    let t1 = (mins[a] - o) / d, t2 = (maxs[a] - o) / d, s = -1;
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s = 1; }
    if (t1 > tmin) { tmin = t1; axis = a; sign = s; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (axis < 0) return null;
  return { t: tmin, axis, sign };
}

function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
  const ocx = ox - cx, ocy = oy - cy, ocz = oz - cz;
  const b = ocx * dx + ocy * dy + ocz * dz;
  const c = ocx * ocx + ocy * ocy + ocz * ocz - r * r;
  const disc = b * b - c;
  if (disc < 0) return -1;
  const s = Math.sqrt(disc);
  let t = -b - s; if (t < 0) t = -b + s;
  return t >= 0 ? t : -1;
}

function makeSkyTexture(top, horizon, bottom) {
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top); g.addColorStop(0.48, horizon); g.addColorStop(0.52, horizon); g.addColorStop(1, bottom);
  x.fillStyle = g; x.fillRect(0, 0, 8, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function glowTexture(color) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, color); g.addColorStop(0.4, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const PICKUP_COLORS = { armor: 0x3f8a52, medkit: 0xd8dde0, key: 0xe0b23a, intel: 0xc9b27a, ammo: 0x9a7a45, weapon: 0x5c6670 };
// small chamfered box for props and pickups (UVs span the face once, like a raw BoxGeometry)
const cBox = (w, h, d, c) => chamferBoxGeo(w, h, d, c, Math.max(w, h, d));

export class World {
  constructor(game, meta) {
    this.game = game; this.meta = meta || {};
    this.scene = game.scene;
    this.root = new THREE.Group(); this.root.name = 'world'; this.scene.add(this.root);
    this.solids = []; this.props = []; this.interactables = []; this.pickups = []; this.doors = [];
    this.alarms = []; this.cameras = []; this.tanks = []; this.triggers = []; this.timers = [];
    this.updaters = []; this.extras = [];
    this.time = 0; this.spawnPoint = { x: 0, y: 0, z: 0, yaw: 0 };
    this.bounds = { x1: -80, z1: -80, x2: 80, z2: 80 };
    this.waypoints = []; this.objectiveTargets = []; this.reinforcementWaves = [];
    this.focus = null; // nearest interactable
    this._focusT = 0;
    this.introCam = null;
    this.skyTex = null; this.sun = null; this.hemi = null; this.ambient = null;
    this.disposed = false;
  }

  // ---------- lighting / sky ----------
  sky(o = {}) {
    const top = o.top ?? '#1b2a44', horizon = o.horizon ?? '#8ea6c0', bottom = o.bottom ?? '#2b3138';
    this.skyTex = makeSkyTexture(top, horizon, bottom);
    const skyMat = new THREE.MeshBasicMaterial({ map: this.skyTex, side: THREE.BackSide, fog: false, depthWrite: false });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 14), skyMat);
    this.skyMesh.renderOrder = -10; this.root.add(this.skyMesh);
    this.scene.fog = new THREE.Fog(o.fog ?? 0x9fb2c8, o.fogNear ?? 25, o.fogFar ?? 130);
    this.scene.background = new THREE.Color(o.fog ?? 0x9fb2c8);
    const sunPos = o.sunPos ?? [30, 60, 20];
    if (o.sunIntensity !== 0) {
      this.sun = new THREE.DirectionalLight(o.sunColor ?? 0xfff0dd, o.sunIntensity ?? 2.4);
      this.sun.position.set(sunPos[0], sunPos[1], sunPos[2]);
      const sh = o.shadowSize ?? 46;
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(o.shadowRes ?? 2048, o.shadowRes ?? 2048);
      const c = this.sun.shadow.camera; c.left = -sh; c.right = sh; c.top = sh; c.bottom = -sh; c.near = 1; c.far = 220;
      this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04;
      this.root.add(this.sun); this.root.add(this.sun.target);
      if (o.shadowFocus) this.sun.target.position.set(...o.shadowFocus);
    }
    this.hemi = new THREE.HemisphereLight(o.hemiSky ?? 0xbdd2ea, o.hemiGround ?? 0x43484f, o.hemiIntensity ?? 1.0);
    this.root.add(this.hemi);
    if (o.ambient) { this.ambient = new THREE.AmbientLight(o.ambient[0], o.ambient[1]); this.root.add(this.ambient); }
    if (o.sunSprite) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(o.sunSpriteColor || 'rgba(255,236,200,0.95)'), transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
      const p = o.sunSpritePos ?? [sunPos[0] * 2.2, 120, sunPos[2] * 2.2];
      s.position.set(p[0], p[1], p[2]); s.scale.setScalar(o.sunSpriteSize || 90); s.renderOrder = -9; this.root.add(s);
    }
    return this;
  }

  setFog(color, near, far) { this.scene.fog.color.set(color); this.scene.fog.near = near; this.scene.fog.far = far; this.scene.background.set(color); }

  // ---------- geometry ----------
  box(cx, y, cz, w, h, d, mat = 'concrete', opts = {}) {
    const m = typeof mat === 'string' ? getMat(mat) : mat;
    const tile = opts.tile || (typeof mat === 'string' ? texScale(mat) : 2);
    const chamfer = opts.chamfer !== undefined ? opts.chamfer : defaultChamfer(typeof mat === 'string' ? mat : null, w, h, d);
    const geo = chamfer > 0 ? chamferBoxGeo(w, h, d, chamfer, tile) : boxGeo(w, h, d, tile);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(cx, y + h / 2, cz);
    mesh.castShadow = opts.cast ?? true; mesh.receiveShadow = opts.receive ?? true;
    if (opts.ry) mesh.rotation.y = opts.ry;
    (opts.parent || this.root).add(mesh);
    if (opts.solid !== false) {
      const s = { minX: cx - w / 2, maxX: cx + w / 2, minY: y, maxY: y + h, minZ: cz - d / 2, maxZ: cz + d / 2, tag: opts.tag || 'world', enabled: true, mat: typeof mat === 'string' ? mat : 'concrete' };
      if (opts.glass) s.glass = opts.glass;
      if (opts.door) s.door = opts.door;
      this.solids.push(s); mesh.userData.solid = s;
    }
    if (opts.name) mesh.name = opts.name;
    return mesh;
  }

  ext(x1, z1, x2, z2, y0, y1, mat, opts = {}) {
    if (x2 < x1) { const t = x1; x1 = x2; x2 = t; }
    if (z2 < z1) { const t = z1; z1 = z2; z2 = t; }
    return this.box((x1 + x2) / 2, y0, (z1 + z2) / 2, x2 - x1, y1 - y0, z2 - z1, mat, opts);
  }
  // floors, ceilings, walls and stairs keep crisp edges (chamfer 0) so abutting pieces stay flush
  floor(x1, z1, x2, z2, y, mat, opts = {}) { return this.ext(x1, z1, x2, z2, y - (opts.thick ?? 0.4), y, mat, { chamfer: 0, ...opts }); }
  ceil(x1, z1, x2, z2, y, mat, opts = {}) { return this.ext(x1, z1, x2, z2, y, y + 0.35, mat, { chamfer: 0, ...opts, cast: opts.cast ?? false }); }

  wallX(x1, x2, z, y, h, mat, gaps = [], thick = 0.4, opts = {}) {
    opts = { chamfer: 0, ...opts };
    const g = gaps.slice().sort((a, b) => a.at - b.at);
    let cur = x1;
    for (const gap of g) {
      const a = gap.at - gap.w / 2, b = gap.at + gap.w / 2;
      if (a > cur + 0.01) this.ext(cur, z - thick / 2, a, z + thick / 2, y, y + h, mat, opts);
      const gh = gap.h ?? 2.4;
      if (gh < h - 0.05) this.ext(a, z - thick / 2, b, z + thick / 2, y + gh, y + h, mat, opts);
      cur = b;
    }
    if (cur < x2 - 0.01) this.ext(cur, z - thick / 2, x2, z + thick / 2, y, y + h, mat, opts);
  }
  wallZ(z1, z2, x, y, h, mat, gaps = [], thick = 0.4, opts = {}) {
    opts = { chamfer: 0, ...opts };
    const g = gaps.slice().sort((a, b) => a.at - b.at);
    let cur = z1;
    for (const gap of g) {
      const a = gap.at - gap.w / 2, b = gap.at + gap.w / 2;
      if (a > cur + 0.01) this.ext(x - thick / 2, cur, x + thick / 2, a, y, y + h, mat, opts);
      const gh = gap.h ?? 2.4;
      if (gh < h - 0.05) this.ext(x - thick / 2, a, x + thick / 2, b, y + gh, y + h, mat, opts);
      cur = b;
    }
    if (cur < z2 - 0.01) this.ext(x - thick / 2, cur, x + thick / 2, z2, y, y + h, mat, opts);
  }

  // stairs: (x,z) is the centre of the bottom edge; dir '+x','-x','+z','-z'
  stairs(x, z, w, dir, y0, y1, run, mat = 'concrete', opts = {}) {
    opts = { chamfer: 0, ...opts };
    const rise = y1 - y0; const n = Math.max(1, Math.ceil(Math.abs(rise) / (opts.maxStep ?? 0.28)));
    const stepH = rise / n, depth = run / n; const base = Math.min(y0, y1) - 0.3;
    for (let i = 0; i < n; i++) {
      const top = y0 + stepH * (i + 1);
      const off = (i + 0.5) * depth; const h = top - base;
      if (dir === '+x') this.box(x + off, base, z, depth, h, w, mat, opts);
      else if (dir === '-x') this.box(x - off, base, z, depth, h, w, mat, opts);
      else if (dir === '+z') this.box(x, base, z + off, w, h, depth, mat, opts);
      else this.box(x, base, z - off, w, h, depth, mat, opts);
    }
  }

  mesh(geo, mat, x, y, z, opts = {}) {
    const mesh = new THREE.Mesh(geo, typeof mat === 'string' ? getMat(mat) : mat);
    mesh.position.set(x, y, z);
    if (opts.rx) mesh.rotation.x = opts.rx; if (opts.ry) mesh.rotation.y = opts.ry; if (opts.rz) mesh.rotation.z = opts.rz;
    mesh.castShadow = opts.cast ?? true; mesh.receiveShadow = opts.receive ?? true;
    (opts.parent || this.root).add(mesh);
    return mesh;
  }

  cylinder(x, y, z, rTop, rBot, h, mat, opts = {}) {
    const seg = opts.seg || 12;
    const geo = new THREE.CylinderGeometry(rTop, rBot, h, seg);
    const mesh = this.mesh(geo, mat, x, y + h / 2, z, opts);
    if (opts.solid !== false && (opts.solid || opts.collide)) {
      const r = Math.max(rTop, rBot) * 0.85;
      const s = { minX: x - r, maxX: x + r, minY: y, maxY: y + h, minZ: z - r, maxZ: z + r, tag: opts.tag || 'world', enabled: true, mat: 'metal' };
      this.solids.push(s); mesh.userData.solid = s;
    }
    return mesh;
  }

  sign(text, x, y, z, w, h, ry = 0, opts = {}) {
    const tw = opts.tw || (w > 5 ? 1024 : 512);
    const th = Math.min(512, Math.max(72, Math.round(tw * h / Math.max(0.1, w))));
    const tex = textTexture(text, { ...opts, w: tw, h: th, size: Math.floor(th * (opts.fill ?? 0.52)) });
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05, emissive: opts.emissive ? 0xffffff : 0x000000, emissiveMap: opts.emissive ? tex : null, emissiveIntensity: opts.emissive ? 0.55 : 0, transparent: !!opts.transparent });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = false; m.castShadow = false;
    this.root.add(m); return m;
  }

  lamp(x, y, z, opts = {}) {
    const color = opts.color ?? 0xffe2b8, intensity = opts.intensity ?? 16, dist = opts.dist ?? 13;
    const l = new THREE.PointLight(color, intensity, dist, opts.decay ?? 1.6);
    l.position.set(x, opts.lightY ?? (y - 0.25), z);
    if (opts.shadow) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.004; }
    this.root.add(l);
    if (opts.fixture !== 'none') {
      const m = this.box(x, y - 0.1, z, opts.fw ?? 0.7, 0.1, opts.fd ?? 0.22, opts.fixtureMat || 'lamp', { solid: false, cast: false, receive: false });
      if (opts.flicker) {
        const base = intensity, ph = Math.random() * 10;
        this.updaters.push((dt, t) => { const n = Math.sin(t * 13 + ph) * Math.sin(t * 7.3 + ph * 2); l.intensity = base * (n > 0.55 ? 0.35 : 1); });
      }
    }
    return l;
  }

  // ---------- dynamic entities ----------
  pickup(kind, id, x, y, z, opts = {}) {
    const p = { kind, id, x, y, z, opts, taken: false, t: Math.random() * 6, baseY: y, mesh: null };
    const g = new THREE.Group();
    const glowCol = PICKUP_COLORS[kind] || 0xd0d0d0;
    if (kind === 'weapon') {
      const model = buildPickupModel(id);
      if (model) { model.scale.setScalar(opts.scale || 1.0); g.add(model); }
    } else if (kind === 'ammo') {
      const m = new THREE.Mesh(cBox(0.34, 0.2, 0.22, 0.03), getMat('olive')); m.castShadow = true; g.add(m);
      const band = new THREE.Mesh(cBox(0.36, 0.05, 0.24, 0.012), getMat('yellow')); g.add(band);
    } else if (kind === 'armor') {
      const m = new THREE.Mesh(cBox(0.5, 0.56, 0.22, 0.05), getMat('green')); m.castShadow = true; g.add(m);
      const p1 = new THREE.Mesh(cBox(0.3, 0.2, 0.26, 0.04), getMat('olive')); p1.position.y = 0.16; g.add(p1);
    } else if (kind === 'medkit') {
      const m = new THREE.Mesh(cBox(0.42, 0.3, 0.28, 0.045), getMat('white')); m.castShadow = true; g.add(m);
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.02), getMat('alarmRed')); c1.position.z = 0.15; g.add(c1);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.02), getMat('alarmRed')); c2.position.z = 0.15; g.add(c2);
    } else if (kind === 'key') {
      const col = opts.color ?? 0xe8b83a;
      const m = new THREE.Mesh(cBox(0.36, 0.24, 0.03, 0.0105), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.3, emissive: col, emissiveIntensity: 0.25 }));
      m.castShadow = true; g.add(m);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.035), getMat('black')); stripe.position.y = 0.06; g.add(stripe);
    } else if (kind === 'gadget') {
      const m = new THREE.Mesh(cBox(0.34, 0.24, 0.16, 0.035), getMat('metalDark')); m.castShadow = true; g.add(m);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.03), getMat('alarmRed')); led.position.set(0.09, 0.05, 0.09); g.add(led);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 5), getMat('metal')); ant.position.set(-0.11, 0.2, 0); g.add(ant);
    } else if (kind === 'intel') {
      const m = new THREE.Mesh(cBox(0.4, 0.3, 0.06, 0.012), new THREE.MeshStandardMaterial({ color: 0xc9b27a, roughness: 0.8 })); m.castShadow = true; g.add(m);
      const lab = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.065), getMat('alarmRed')); lab.position.set(0, 0.06, 0.005); g.add(lab);
    }
    // glow marker on ground
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 24), new THREE.MeshBasicMaterial({ color: glowCol, transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -0.42; g.add(ring);
    p.ring = ring;
    g.position.set(x, y + 0.45, z);
    this.root.add(g); p.mesh = g;
    this.pickups.push(p);
    return p;
  }

  interact(def) {
    const it = { radius: 2.0, hold: 0, enabled: () => true, prompt: 'Use', ...def };
    if (!it.pos) it.pos = new THREE.Vector3(it.x || 0, it.y || 0, it.z || 0);
    else if (Array.isArray(it.pos)) it.pos = new THREE.Vector3(...it.pos);
    this.interactables.push(it);
    return it;
  }

  removeInteract(it) {
    const i = this.interactables.indexOf(it); if (i >= 0) this.interactables.splice(i, 1);
    if (this.focus === it) {
      this.focus = null; this._focusT = 0; this.game.interactHold = 0;
      if (this.game.hud) this.game.hud.setPrompt(null, null);
    }
  }

  waypoint(x, z, label = '●', active = null, kind = 'obj', id = null) { const wp = { x, z, label, active, kind, id }; this.waypoints.push(wp); return wp; }
  clearWaypoint(id) { const i = this.waypoints.findIndex((w) => w.id === id); if (i >= 0) this.waypoints.splice(i, 1); }
  target(kind, x, y, z, onUse, opts = {}) { const t = { kind, pos: new THREE.Vector3(x, y, z), done: false, onUse, ...opts }; this.objectiveTargets.push(t); return t; }

  trigger(x1, z1, x2, z2, y0, y1, cb, opts = {}) {
    const t = { box: { minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minY: y0, maxY: y1, minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2) }, cb, once: opts.once ?? true, fired: false, inside: false, id: opts.id };
    this.triggers.push(t); return t;
  }
  timer(delay, cb) { const t = { t: delay, cb, dead: false }; this.timers.push(t); return t; }
  onUpdate(fn) { this.updaters.push(fn); }
  add(obj) { this.root.add(obj); return obj; }

  // ---------- doors ----------
  door(o) {
    const axis = o.axis || 'x', w = o.w ?? 1.6, h = o.h ?? 2.4, thick = 0.12;
    const group = new THREE.Group(); group.position.set(o.x, o.y ?? 0, o.z);
    this.root.add(group);
    const mat = getMat(o.mat || 'metalDark');
    const d = {
      id: o.id || ('door' + this.doors.length), kind: 'door', x: o.x, y: o.y ?? 0, z: o.z, w, h, axis,
      locked: !!o.locked, key: o.key || null, decoder: !!o.decoder, name: o.name || 'Door', auto: o.auto ?? true,
      progress: 0, target: 0, panels: [], stayT: 0, enabled: !o.disabled, group, userData: o.userData || {},
      silent: !!o.silent, oneWay: !!o.oneWay, horizontal: !!o.horizontal,
    };
    const panelCount = o.double ? 2 : 1; const pw = w / panelCount;
    for (let i = 0; i < panelCount; i++) {
      const pg = new THREE.Group();
      const geo = chamferBoxGeo(axis === 'x' ? pw : thick, h, axis === 'x' ? thick : pw, 0.016, 1.4);
      const pm = new THREE.Mesh(geo, mat); pm.castShadow = true; pm.receiveShadow = true; pm.position.y = h / 2;
      pg.add(pm);
      // handle / window detail
      const plate = new THREE.Mesh(cBox(0.16, 0.3, 0.16, 0.022), getMat('metal'));
      const dirSign = panelCount === 2 ? (i === 0 ? -1 : 1) : 1;
      plate.position.set(axis === 'x' ? -dirSign * (pw / 2 - 0.2) : 0, 1.15, axis === 'x' ? 0 : -dirSign * (pw / 2 - 0.2));
      pg.add(plate);
      if (o.window) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? pw * 0.42 : 0.14, 0.5, axis === 'x' ? 0.14 : pw * 0.42), getMat('glass'));
        win.position.y = h * 0.68; pg.add(win);
      }
      const base = axis === 'x' ? (i - (panelCount - 1) / 2) * pw : 0;
      const baseZ = axis === 'x' ? 0 : (i - (panelCount - 1) / 2) * pw;
      pg.position.set(base, 0, baseZ);
      group.add(pg);
      d.panels.push({ g: pg, baseX: base, baseZ, dir: panelCount === 2 ? (i === 0 ? -1 : 1) : (o.slide ?? 1), pw });
    }
    // status light
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: d.locked ? 0xff3322 : 0x35ff66 }));
    led.position.set(axis === 'x' ? 0 : (o.ledSide || 1) * (thick / 2 + 0.0), h + 0.12, axis === 'x' ? (o.ledSide || 1) * (thick / 2 + 0.0) : 0);
    group.add(led); d.led = led;
    const c = axis === 'x'
      ? { minX: d.x - w / 2, maxX: d.x + w / 2, minY: d.y, maxY: d.y + h, minZ: d.z - 0.1, maxZ: d.z + 0.1 }
      : { minX: d.x - 0.1, maxX: d.x + 0.1, minY: d.y, maxY: d.y + h, minZ: d.z - w / 2, maxZ: d.z + w / 2 };
    c.tag = 'door'; c.enabled = d.enabled; c.door = d; c.mat = 'metal';
    this.solids.push(c); d.collider = c;
    this.doors.push(d);
    // interaction: unlock with key / decoder, or open non-automatic doors
    d.interact = this.interact({
      pos: new THREE.Vector3(d.x, d.y + 1.15, d.z), radius: Math.max(2.0, w * 0.5 + 0.9), hold: 0,
      prompt: (game) => {
        if (!d.locked) return `Open ${d.name}`;
        if (d.key === '__padlock') return `${d.name} — padlocked`;
        if (d.key && game.player.keys[d.key]) return `Unlock ${d.name}`;
        if (d.decoder) return game.player.hasGadget('decoder') ? `Decode ${d.name}` : `${d.name} — sealed`;
        return `${d.name} — locked`;
      },
      enabled: () => d.enabled && (d.locked || !d.auto),
      use: (game) => {
        const pl = game.player;
        if (!d.locked) { d.target = 1; d.stayT = 2.5; game.audio.sfx('door'); return; }
        if (d.key && d.key !== '__padlock' && pl.keys[d.key]) {
          this.unlockDoor(d, true); if (d.auto) { d.target = 1; d.stayT = 2.5; }
          game.audio.sfx('key'); game.hud.toast(`${d.name} unlocked`, 'item'); return;
        }
        if (d.decoder && pl.hasGadget('decoder')) { game.decodeDoor(d); return; }
        game.audio.sfx('locked'); game.hud.toast(d.decoder ? 'Sealed — a door decoder is required' : 'Locked', 'warn');
      },
    });
    return d;
  }
  unlockDoor(door, silent) {
    door.locked = false; door.decoder = false; door.led.material.color.setHex(0x35ff66);
    if (!silent) this.game.audio.sfx('beep');
  }
  openDoor(door) { if (door && !door.locked) door.target = 1; }

  // ---------- shootable props ----------
  alarm(id, x, y, z, face = 'z+', opts = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    if (face === 'x+') g.rotation.y = Math.PI / 2; else if (face === 'x-') g.rotation.y = -Math.PI / 2; else if (face === 'z-') g.rotation.y = Math.PI;
    const box = new THREE.Mesh(cBox(0.34, 0.46, 0.14, 0.024), getMat('metalDark')); box.position.z = 0.07; box.castShadow = true; g.add(box);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8, 0, 6.283, 0, Math.PI / 2), getMat('alarmRed')); bell.rotation.x = Math.PI / 2; bell.position.set(0, 0.02, 0.15); g.add(bell);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 14), getMat('gold')); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.02, 0.13); g.add(ring);
    this.root.add(g);
    const prop = { kind: 'alarm', id, pos: new THREE.Vector3(x, y + 0.05, z), radius: 0.42, hp: 30, maxHp: 30, alive: true, mesh: g, label: 'alarm' };
    prop.onDestroy = (game) => { game.fx.smoke(prop.pos, 5, { size: 0.25, life: 0.7 }); game.fx.sparks(prop.pos, 10, { color: 0xffd27a, speed: 4 }); game.audio.sfx('glass', { vol: 0.5 }); game.audio.sfx('crate', { vol: 0.6 }); game.onAlarmDisabled(prop); };
    this.props.push(prop); this.alarms.push(prop);
    prop.interact = this.interact({ pos: prop.pos, radius: 2.1, hold: 0.8, prompt: 'Disable alarm', enabled: () => prop.alive, use: (game) => { this.damageProp(prop, 999, { point: prop.pos.clone(), silent: true }); } });
    return prop;
  }

  camera(id, x, y, z, yaw = 0, opts = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const mount = new THREE.Mesh(cBox(0.16, 0.16, 0.16, 0.024), getMat('metalDark')); g.add(mount);
    const body = new THREE.Mesh(cBox(0.26, 0.2, 0.46, 0.024), getMat('metal')); body.position.set(0, -0.04, 0.18); body.castShadow = true; g.add(body);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10), getMat('black')); lens.rotation.x = Math.PI / 2; lens.position.set(0, -0.04, 0.44); g.add(lens);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); led.position.set(0.08, 0.05, 0.42); g.add(led);
    g.rotation.y = yaw; this.root.add(g);
    const prop = { kind: 'camera', id, pos: new THREE.Vector3(x, y - 0.04, z), radius: 0.42, hp: opts.hp ?? 14, maxHp: opts.hp ?? 14, alive: true, mesh: g, led, yaw, sweep: opts.sweep ?? 0.75, range: opts.range ?? 18, detect: 0, label: 'camera', bob: Math.random() * 6 };
    prop.dir = new THREE.Vector3(Math.sin(yaw), -0.12, Math.cos(yaw)).normalize();
    prop.onDestroy = (game) => { this.sparksAt(prop.pos, 10, 0xbfe8ff); game.audio.sfx('camera_beep', { vol: 0.4 }); game.onCameraDestroyed(prop); };
    this.props.push(prop); this.cameras.push(prop);
    return prop;
  }

  sparksAt(pos, n = 8, color = 0xffc36b) { this.game.fx.sparks(pos, n, { color, speed: 3.2, size: 0.07 }); }

  tank(id, x, z, y = 0, opts = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const bodyMat = opts.mat || 'redMetal';
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 3.0, 16), getMat(bodyMat)); body.position.y = 1.7; body.castShadow = true; body.receiveShadow = true; g.add(body);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 8, 0, 6.283, 0, Math.PI / 2), getMat(bodyMat)); top.position.y = 3.2; top.scale.y = 0.55; g.add(top);
    for (const yy of [0.5, 1.5, 2.5]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 16), getMat('metal')); band.position.y = yy; g.add(band); }
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.86, 0.22, 16), getMat('metalDark')); base.position.y = 0.11; g.add(base);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 8), getMat('metal')); pipe.position.y = 3.7; g.add(pipe);
    this.root.add(g);
    const solid = { minX: x - 0.78, maxX: x + 0.78, minY: y, maxY: y + 3.6, minZ: z - 0.78, maxZ: z + 0.78, tag: 'prop', enabled: true, mat: 'metal' };
    this.solids.push(solid);
    const prop = { kind: 'tank', id, pos: new THREE.Vector3(x, y + 1.9, z), radius: 1.2, hp: opts.hp ?? 70, maxHp: opts.hp ?? 70, alive: true, mesh: g, solid, label: 'gas tank', center: new THREE.Vector3(x, y + 1.8, z) };
    prop.onDestroy = (game) => { g.visible = false; solid.enabled = false; this.game.fx.explosion(new THREE.Vector3(x, y + 1.9, z), { radius: 5.2, damage: 150, source: 'tank' }); game.onTankDestroyed(prop); };
    this.props.push(prop); this.tanks.push(prop);
    return prop;
  }

  barrel(x, z, y = 0, opts = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.05, 12), getMat(opts.mat || 'redMetal')); body.position.y = 0.525; body.castShadow = true; g.add(body);
    for (const yy of [0.3, 0.75]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 12), getMat('metal')); r.position.y = yy; g.add(r); }
    this.root.add(g);
    const solid = { minX: x - 0.38, maxX: x + 0.38, minY: y, maxY: y + 1.05, minZ: z - 0.38, maxZ: z + 0.38, tag: 'prop', enabled: true, mat: 'metal' };
    this.solids.push(solid);
    const prop = { kind: 'barrel', pos: new THREE.Vector3(x, y + 0.6, z), center: new THREE.Vector3(x, y + 0.6, z), radius: 0.55, hp: opts.hp ?? 18, maxHp: opts.hp ?? 18, alive: true, mesh: g, solid, label: 'barrel' };
    prop.onDestroy = (game) => { g.visible = false; solid.enabled = false; this.game.fx.explosion(new THREE.Vector3(x, y + 0.7, z), { radius: 4.4, damage: 95, source: 'barrel' }); };
    this.props.push(prop);
    return prop;
  }

  crate(x, z, y = 0, opts = {}) {
    const s = opts.size ?? 1.1, hh = opts.h ?? s;
    const g = new THREE.Group(); g.position.set(x, y, z);
    const mesh = new THREE.Mesh(chamferBoxGeo(s, hh, s, 0.045, 1.2), getMat('crate')); mesh.position.y = hh / 2; mesh.castShadow = true; mesh.receiveShadow = true; if (opts.ry) mesh.rotation.y = opts.ry; g.add(mesh);
    this.root.add(g);
    const solid = { minX: x - s / 2, maxX: x + s / 2, minY: y, maxY: y + hh, minZ: z - s / 2, maxZ: z + s / 2, tag: 'prop', enabled: true, mat: 'wood' };
    if (opts.solid !== false) this.solids.push(solid);
    const prop = { kind: 'crate', pos: new THREE.Vector3(x, y + hh / 2, z), aabb: { minX: x - s / 2, maxX: x + s / 2, minY: y, maxY: y + hh, minZ: z - s / 2, maxZ: z + s / 2 }, radius: Math.max(s, hh) * 0.6, hp: opts.hp ?? 26, maxHp: opts.hp ?? 26, alive: true, mesh: g, solid, label: 'crate', drop: opts.drop };
    if (opts.solid !== false) solid.prop = prop;
    prop.onDestroy = (game) => {
      g.visible = false; if (solid) solid.enabled = false;
      this.game.fx.debris(prop.pos, 16, [0x8a5d36, 0x6b4226, 0x4a2c14, 0xb08a5a], 4.5, 0.14);
      game.audio.sfx('crate');
      if (prop.drop) this.pickup(prop.drop.kind, prop.drop.id, x, y + 0.1, z, prop.drop);
    };
    this.props.push(prop);
    return prop;
  }

  glass(x1, z1, x2, z2, y, h, opts = {}) {
    // glass pane between two points on one axis
    const alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const midX = (x1 + x2) / 2, midZ = (z1 + z2) / 2;
    const mesh = this.ext(x1, z1, x2, z2, y, y + h, 'glass', { solid: false, cast: false, receive: false, tag: 'glass' });
    const thick = alongX ? 0.07 : Math.abs(x2 - x1), len = alongX ? Math.abs(x2 - x1) : 0.07;
    const aabb = alongX
      ? { minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minY: y, maxY: y + h, minZ: midZ - 0.07, maxZ: midZ + 0.07 }
      : { minX: midX - 0.07, maxX: midX + 0.07, minY: y, maxY: y + h, minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2) };
    const solid = { ...aabb, tag: 'glass', enabled: true, mat: 'glass' };
    this.solids.push(solid);
    const prop = { kind: 'glass', pos: new THREE.Vector3(midX, y + h / 2, midZ), aabb, radius: Math.max(len, h) * 0.5, hp: opts.hp ?? 1, maxHp: opts.hp ?? 1, alive: true, mesh, solid, label: 'glass', center: new THREE.Vector3(midX, y + h / 2, midZ) };
    prop.onDestroy = (game) => {
      mesh.visible = false; solid.enabled = false;
      game.audio.sfx('glass');
      this.game.fx.glassBurst(prop.pos, 26);
      if (opts.onBreak) opts.onBreak(game);
    };
    this.props.push(prop);
    return prop;
  }

  padlock(x, y, z, onBreak, opts = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const body = new THREE.Mesh(cBox(0.2, 0.22, 0.1, 0.024), getMat('gold')); body.castShadow = true; g.add(body);
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 12, Math.PI), getMat('metal')); shackle.position.y = 0.11; g.add(shackle);
    this.root.add(g);
    const prop = { kind: 'padlock', pos: new THREE.Vector3(x, y, z), radius: 0.3, hp: opts.hp ?? 8, maxHp: opts.hp ?? 8, alive: true, mesh: g, label: 'padlock' };
    prop.onDestroy = (game) => { g.visible = false; this.game.fx.sparks(prop.pos, 10, { color: 0xffd27a, speed: 4 }); game.audio.sfx('crate', { vol: 0.7 }); if (onBreak) onBreak(game); };
    this.props.push(prop);
    return prop;
  }

  // generic shootable object bound to a mesh (e.g. drone gun, control console)
  shootable(mesh, opts = {}) {
    const pos = opts.pos ? new THREE.Vector3(...opts.pos) : mesh.position.clone();
    const prop = { kind: opts.kind || 'custom', id: opts.id, pos, center: pos, radius: opts.radius ?? 0.6, hp: opts.hp ?? 50, maxHp: opts.hp ?? 50, alive: true, mesh, label: opts.label || 'target', onDestroy: opts.onDestroy, aabb: opts.aabb };
    this.props.push(prop); return prop;
  }

  damageProp(prop, dmg, hit = {}) {
    if (!prop.alive) return;
    prop.hp -= dmg;
    if (prop.hp > 0) {
      if (prop.kind === 'tank' || prop.kind === 'barrel' || prop.kind === 'crate') {
        if (hit.point) this.game.fx.sparks(hit.point, 3, { color: 0xffd08a, speed: 2 });
      }
      return;
    }
    prop.alive = false;
    if (prop.interact) this.removeInteract(prop.interact);
    const g = this.game;
    if (prop.onDestroy) prop.onDestroy(g, hit);
  }

  radialDamage(pos, radius, damage, { source = 'explosion', hurtPlayer = true } = {}) {
    const g = this.game;
    // enemies
    for (const e of g.enemies) {
      if (!e.alive || e.invulnerable) continue;
      const d = e.pos.distanceTo(pos);
      if (d < radius + 0.4) {
        const k = Math.max(0.25, 1 - d / (radius + 0.4));
        e.damage(damage * k, { part: 'torso', point: e.pos.clone().setY(e.pos.y + 1.1), dir: e.pos.clone().sub(pos).normalize(), source });
      }
    }
    // player
    if (hurtPlayer && g.player && g.player.alive) {
      const pc = g.player.center();
      const d = pc.distanceTo(pos);
      if (d < radius) {
        const k = Math.max(0.15, 1 - d / radius);
        g.player.takeDamage(damage * k * (source === 'tank' || source === 'barrel' ? 0.55 : 0.7), pos);
      }
    }
    // chain props
    for (const p of this.props.slice()) {
      if (!p.alive || p === this._explodingProp) continue;
      if (p.kind === 'tank' || p.kind === 'barrel') {
        const d = (p.center || p.pos).distanceTo(pos);
        if (d < radius + 0.5) {
          const delay = 0.1 + Math.random() * 0.15;
          this.timer(delay, () => { if (p.alive) this.damageProp(p, 999, {}); });
        }
      } else if (p.kind === 'crate' || p.kind === 'alarm' || p.kind === 'camera' || p.kind === 'glass' || p.kind === 'padlock') {
        const d = (p.center || p.pos).distanceTo(pos);
        if (d < radius * 0.8) this.timer(0.05, () => { if (p.alive) this.damageProp(p, 999, {}); });
      }
    }
  }

  // ---------- collision ----------
  aabbOverlap(x, y, z, r, h) {
    const minX = x - r, maxX = x + r, minY = y + 0.02, maxY = y + h, minZ = z - r, maxZ = z + r;
    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i];
      if (!s.enabled) continue;
      if (maxX > s.minX && minX < s.maxX && maxZ > s.minZ && minZ < s.maxZ && maxY > s.minY && minY < s.maxY) return s;
    }
    return null;
  }

  // Move a body (pos = feet). Returns {hitX, hitZ, grounded, stepped}
  moveBody(body, dx, dy, dz, r, h, step = 0.4) {
    const pos = body.pos; let hitX = false, hitZ = false, stepped = false, grounded = false;
    // Y
    pos.y += dy;
    let c = this.aabbOverlap(pos.x, pos.y, pos.z, r, h);
    if (c) {
      if (dy <= 0) { pos.y = c.maxY + 0.001; grounded = true; } else { pos.y = c.minY - h - 0.001; }
      if (body.vy !== undefined) body.vy = 0;
    }
    // X
    if (dx !== 0) {
      const nx = pos.x + dx;
      if (!this.aabbOverlap(nx, pos.y, pos.z, r, h)) pos.x = nx;
      else {
        let ok = false;
        if (step > 0) {
          for (let yy = pos.y + 0.1; yy <= pos.y + step + 1e-6; yy += 0.08) {
            if (!this.aabbOverlap(nx, yy, pos.z, r, h)) { pos.x = nx; pos.y = yy; stepped = true; ok = true; grounded = true; break; }
          }
        }
        if (!ok) hitX = true;
      }
    }
    // Z
    if (dz !== 0) {
      const nz = pos.z + dz;
      if (!this.aabbOverlap(pos.x, pos.y, nz, r, h)) pos.z = nz;
      else {
        let ok = false;
        if (step > 0) {
          for (let yy = pos.y + 0.1; yy <= pos.y + step + 1e-6; yy += 0.08) {
            if (!this.aabbOverlap(pos.x, yy, nz, r, h)) { pos.z = nz; pos.y = yy; stepped = true; ok = true; grounded = true; break; }
          }
        }
        if (!ok) hitZ = true;
      }
    }
    // ground check
    if (!grounded) {
      const below = this.aabbOverlap(pos.x, pos.y - 0.06, pos.z, r, h);
      if (below && below.maxY <= pos.y + 0.05) { grounded = true; pos.y = Math.max(pos.y, below.maxY); }
    }
    return { hitX, hitZ, grounded, stepped };
  }

  // ---------- raycast ----------
  raycast(origin, dir, maxDist = 100, opts = {}) {
    let bestDist = maxDist, type = null, hitObj = null, normal = null, part = null, prop = null, solidMat = null;
    const ox = origin.x, oy = origin.y, oz = origin.z, dx = dir.x, dy = dir.y, dz = dir.z;
    // solids
    if (!opts.skipWorld) {
      for (let i = 0; i < this.solids.length; i++) {
        const s = this.solids[i];
        if (!s.enabled) continue;
        if (s.tag === 'glass' && opts.ignoreGlass) continue;
        if (opts.ignoreTag && s.tag === opts.ignoreTag) continue;
        const h = rayAABB(ox, oy, oz, dx, dy, dz, s);
        if (h && h.t >= 0 && h.t < bestDist) {
          bestDist = h.t; type = s.tag === 'glass' ? 'glass' : (s.tag === 'door' ? 'door' : (s.tag === 'prop' && s.prop ? 'prop' : 'world')); hitObj = s; part = null;
          normal = new THREE.Vector3(h.axis === 0 ? h.sign : 0, h.axis === 1 ? h.sign : 0, h.axis === 2 ? h.sign : 0);
          solidMat = s.mat || 'concrete';
          prop = s.glass || (s.tag === 'door' ? s.door : (s.tag === 'prop' ? s.prop : null));
        }
      }
    }
    // props (non-glass)
    if (!opts.skipProps) {
      for (let i = 0; i < this.props.length; i++) {
        const p = this.props[i];
        if (!p.alive || p.kind === 'glass' || p.kind === 'crate') continue;
        if (opts.ignoreProps && opts.ignoreProps.includes(p)) continue;
        let t = -1, n = null;
        if (p.center || p.aabb) {
          const b = p.aabb || { minX: p.center.x - p.radius, maxX: p.center.x + p.radius, minY: p.center.y - p.radius, maxY: p.center.y + p.radius, minZ: p.center.z - p.radius, maxZ: p.center.z + p.radius };
          const h = rayAABB(ox, oy, oz, dx, dy, dz, b);
          if (h && h.t >= 0) { t = h.t; n = new THREE.Vector3(h.axis === 0 ? h.sign : 0, h.axis === 1 ? h.sign : 0, h.axis === 2 ? h.sign : 0); }
        } else { t = raySphere(ox, oy, oz, dx, dy, dz, p.pos.x, p.pos.y, p.pos.z, p.radius); }
        if (t >= 0 && t < bestDist) { bestDist = t; type = 'prop'; prop = p; hitObj = p; part = null; normal = n || new THREE.Vector3(ox + dx * t - p.pos.x, oy + dy * t - p.pos.y, oz + dz * t - p.pos.z).normalize(); }
      }
    }
    // enemies
    if (opts.hitEnemies !== false) {
      const en = this.game.enemies;
      for (let i = 0; i < en.length; i++) {
        const e = en[i];
        if (!e.alive || e === opts.ignoreEntity || !e.hittable) continue;
        if (opts.ignoreTags && e.tag && opts.ignoreTags.includes(e.tag)) continue;
        const parts = e.hitParts();
        for (const hp of parts) {
          const t = raySphere(ox, oy, oz, dx, dy, dz, hp.x, hp.y, hp.z, hp.r);
          if (t >= 0 && t < bestDist) {
            bestDist = t; type = 'enemy'; hitObj = e; prop = null; part = hp.part;
            normal = new THREE.Vector3(ox + dx * t - hp.x, oy + dy * t - hp.y, oz + dz * t - hp.z).normalize();
          }
        }
      }
    }
    if (!type) return null;
    return { dist: bestDist, point: new THREE.Vector3(ox + dx * bestDist, oy + dy * bestDist, oz + dz * bestDist), normal, type, obj: hitObj, prop, part, solidMat };
  }

  losClear(from, to, opts = {}) {
    const dir = new THREE.Vector3().subVectors(to, from); const dist = dir.length(); if (dist < 0.01) return true;
    dir.divideScalar(dist);
    const h = this.raycast(from, dir, dist, { hitEnemies: false, ignoreProps: opts.ignoreProps, ignoreTag: opts.ignoreTag, ignoreGlass: opts.ignoreGlass, skipWorld: opts.skipWorld });
    return !h || h.dist >= dist - 0.05;
  }

  // ---------- update ----------
  update(dt) {
    this.time += dt;
    const g = this.game, player = g.player;
    // timers
    for (const t of this.timers) { if (!t.dead) { t.t -= dt; if (t.t <= 0) { t.dead = true; t.cb(); } } }
    if (this.timers.length > 40) this.timers = this.timers.filter(t => !t.dead);
    // doors
    for (const d of this.doors) {
      if (!d.enabled) { d.collider.enabled = false; continue; }
      if (d.auto && !d.locked) {
        const px = player.pos.x, pz = player.pos.z;
        const dx = d.axis === 'x' ? Math.max(0, Math.abs(px - d.x) - d.w / 2) : Math.abs(px - d.x);
        const dz = d.axis === 'z' ? Math.max(0, Math.abs(pz - d.z) - d.w / 2) : Math.abs(pz - d.z);
        const pyOk = player.pos.y > d.y - 1.6 && player.pos.y < d.y + d.h;
        if (pyOk && dx < 1.5 && dz < 1.5) { d.target = 1; d.stayT = 2.5; }
      }
      if (d.target > d.progress) { d.progress = Math.min(1, d.progress + dt / 0.55); if (!d.playedOpen) { d.playedOpen = true; if (!d.silent) g.audio.sfx(d.metal ? 'gate' : 'door', { dur: 0.55 }); } }
      else if (d.target < d.progress) {
        if (d.stayT > 0) d.stayT -= dt; else { d.progress = Math.max(0, d.progress - dt / 0.5); if (d.progress === 0) d.playedOpen = false; }
      }
      const k = d.progress * d.progress * (3 - 2 * d.progress);
      for (const p of d.panels) {
        if (d.axis === 'x') p.g.position.x = p.baseX + p.dir * k * p.pw * 0.94;
        else p.g.position.z = p.baseZ + p.dir * k * p.pw * 0.94;
      }
      d.collider.enabled = d.progress < 0.45;
      // if player is standing in the doorway, keep open
      if (d.progress > 0.1 && d.progress < 1 && d.auto) { /* handled by proximity each frame */ }
    }
    // pickups
    if (player && player.alive) {
      const pp = player.center();
      for (const p of this.pickups) {
        if (p.taken) continue;
        p.t += dt;
        p.mesh.position.y = p.baseY + 0.45 + Math.sin(p.t * 2.2) * 0.07;
        p.mesh.rotation.y += dt * 1.3;
        if (p.ring) p.ring.material.opacity = 0.25 + 0.15 * Math.sin(p.t * 3);
        const dx = p.x - pp.x, dz = p.z - pp.z, dy = p.mesh.position.y - pp.y;
        if (dx * dx + dz * dz < 2.0 && Math.abs(dy) < 1.9) {
          if (g.collectPickup(p)) { p.taken = true; p.mesh.visible = false; }
        }
      }
    }
    // cameras
    for (const c of this.cameras) {
      if (!c.alive) continue;
      c.detect = Math.max(0, c.detect - dt * 0.5);
      let seeing = false;
      if (player && player.alive && !g.stealthCamerasOff) {
        const eye = player.eyePos(); const head = new THREE.Vector3(player.pos.x, player.pos.y + player.eyeHeight() * 0.5 + 0.5, player.pos.z);
        const to = new THREE.Vector3().subVectors(head, c.pos); const dist = to.length();
        if (dist < c.range) {
          to.divideScalar(dist);
          const ang = Math.acos(Math.max(-1, Math.min(1, to.dot(c.dir))));
          if (ang < (c.sweep + (player.crouching ? -0.15 : 0.1)) && this.losClear(c.pos, head, { ignoreTag: 'door' })) {
            seeing = true;
            c.detect += dt * (0.55 + (1 - dist / c.range) * 1.1) * (player.crouching ? 0.65 : 1) * (c.detectMul ?? 1);
            if (c.detect > 0.35 && c.detect < 0.38) g.audio.sfx('camera_beep', { vol: 0.5 });
            if (c.detect >= 1) { c.detect = 0.2; g.triggerAlarm('camera'); }
          }
        }
      }
      c.led.material.color.setHex(seeing ? 0xff2a1a : 0x7a1610);
      c.mesh.rotation.y = c.yaw + Math.sin(this.time * 0.8 + c.bob) * 0.42;
      // update dir from current rotation
      c.dir.set(Math.sin(c.mesh.rotation.y), -0.12, Math.cos(c.mesh.rotation.y)).normalize();
      c.led.visible = (Math.sin(this.time * 9 + c.bob) > -0.3) || seeing;
    }
    // triggers
    if (player && player.alive && !g.ended) {
      const px = player.pos.x, pz = player.pos.z, py = player.pos.y + 1.0, ph = player.height * 0.5;
      for (const t of this.triggers) {
        const b = t.box;
        const inside = px > b.minX && px < b.maxX && pz > b.minZ && pz < b.maxZ && py > b.minY && py < b.maxY;
        if (inside && !t.inside) { t.inside = true; if (!t.fired) { t.fired = true; t.cb(g); } }
        else if (!inside) t.inside = false;
      }
      // interact focus
      this._focusT -= dt;
      if (this._focusT <= 0) {
        this._focusT = 0.08;
        let best = null, bestScore = 1e9;
        const eye = player.eyePos(); const fwd = player.forward();
        for (const it of this.interactables) {
          if (!it.enabled()) continue;
          const d = it.pos.distanceTo(eye);
          if (d > (it.radius ?? 2.0) + 0.4) continue;
          const to = new THREE.Vector3().subVectors(it.pos, eye); const dd = to.length(); to.divideScalar(dd || 1);
          if (dd > 0.9 && to.dot(fwd) < 0.25) continue;
          const score = dd - to.dot(fwd) * 0.8;
          if (score < bestScore) { bestScore = score; best = it; }
        }
        if (best !== this.focus) { this.focus = best; g.hud.setPrompt(best ? (typeof best.prompt === 'function' ? best.prompt(g) : best.prompt) : null, best && best.hold ? 0 : null); g.interactHold = 0; }
        else if (best) g.hud.setPrompt(typeof best.prompt === 'function' ? best.prompt(g) : best.prompt, best.hold ? g.interactHold / best.hold : null);
        else g.hud.setPrompt(null, null);
      }
    }
    // updaters
    for (const fn of this.updaters) fn(dt, this.time);
  }

  tryInteract(dt, holding) {
    const it = this.focus; const g = this.game;
    if (!it || !it.enabled()) return;
    if (it.hold > 0) {
      g.interactHold = (g.interactHold || 0) + dt;
      if (g.interactHold >= it.hold) { g.interactHold = 0; it.use(g); }
    } else if (!this._interactLatch) {
      this._interactLatch = true; it.use(g);
    }
  }

  dispose() {
    this.disposed = true;
    this.scene.remove(this.root);
    this.root.traverse((o) => {
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) { if (!m.userData.shared) m.dispose(); }
      }
    });
    if (this.skyTex) this.skyTex.dispose();
    if (this.scene.fog) this.scene.fog = null;
  }
}
