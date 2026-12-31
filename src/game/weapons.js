// Weapon definitions, first-person view models and pickup models.
import * as THREE from 'three';

export const WEAPONS = {
  pp7s:   { name: 'FN 57 (Silenced)', short: 'FN 57-S', class: 'pistol', clip: 7, reserveMax: 70, dmg: 26, rpm: 420, auto: false, pellets: 1, spread: 0.5, adsSpread: 0.06, recoil: 1.0, reload: 1.45, loud: 3, noise: 4, sfx: 'shot_silenced', vm: 'pistol', silenced: true, zoom: 1.15, pool: '9mm' },
  pp7:    { name: 'FN 57', short: 'FN 57', class: 'pistol', clip: 7, reserveMax: 70, dmg: 27, rpm: 420, auto: false, pellets: 1, spread: 0.55, adsSpread: 0.1, recoil: 1.05, reload: 1.4, loud: 22, noise: 22, sfx: 'shot_pistol', vm: 'pistol', zoom: 1.15, pool: '9mm' },
  dd44:   { name: 'Kestrel P9', short: 'KESTREL', class: 'pistol', clip: 8, reserveMax: 72, dmg: 31, rpm: 390, auto: false, pellets: 1, spread: 0.75, adsSpread: 0.16, recoil: 1.5, reload: 1.6, loud: 26, noise: 24, sfx: 'shot_pistol', vm: 'pistolBig', zoom: 1.15, pool: '9mm' },
  magnum: { name: 'Tundra .44', short: 'TUNDRA', class: 'pistol', clip: 6, reserveMax: 48, dmg: 64, rpm: 170, auto: false, pellets: 1, spread: 0.4, adsSpread: 0.02, recoil: 3.2, reload: 2.1, loud: 34, noise: 30, sfx: 'shot_magnum', vm: 'revolver', zoom: 1.25, pierce: 1, pool: '9mm' },
  kf7:    { name: 'Sokol 7', short: 'SOKOL', class: 'rifle', clip: 30, reserveMax: 270, dmg: 23, rpm: 610, auto: true, pellets: 1, spread: 1.45, adsSpread: 0.42, recoil: 1.15, reload: 2.3, loud: 30, noise: 28, sfx: 'shot_rifle', vm: 'rifle', zoom: 1.25, pool: 'rifle' },
  d5k:    { name: 'Adler K4', short: 'ADLER', class: 'rifle', clip: 30, reserveMax: 270, dmg: 25, rpm: 640, auto: true, pellets: 1, spread: 1.35, adsSpread: 0.4, recoil: 1.15, reload: 2.2, loud: 29, noise: 27, sfx: 'shot_rifle', vm: 'd5k', zoom: 1.25, pool: 'rifle' },
  zmg:    { name: 'Wasp 9', short: 'WASP', class: 'smg', clip: 32, reserveMax: 288, dmg: 22, rpm: 920, auto: true, pellets: 1, spread: 1.9, adsSpread: 0.7, recoil: 1.0, reload: 2.1, loud: 28, noise: 26, sfx: 'shot_smg', vm: 'smg', zoom: 1.15, pool: '9mm' },
  klobb:  { name: 'Gnat', short: 'GNAT', class: 'smg', clip: 20, reserveMax: 240, dmg: 15, rpm: 720, auto: true, pellets: 1, spread: 2.9, adsSpread: 1.1, recoil: 1.0, reload: 2.0, loud: 27, noise: 24, sfx: 'shot_smg', vm: 'smg', zoom: 1.1, pool: '9mm' },
  sniper: { name: 'Sniper Rifle', short: 'SNIPER', class: 'sniper', clip: 5, reserveMax: 40, dmg: 135, rpm: 52, auto: false, pellets: 1, spread: 0.08, adsSpread: 0.0, recoil: 3.6, reload: 2.7, loud: 36, noise: 34, sfx: 'shot_sniper', vm: 'sniper', zoom: 4.0, scope: true, pierce: 1, pool: 'rifle' },
  shotgun:{ name: 'Shotgun', short: 'SHOTGUN', class: 'shotgun', clip: 5, reserveMax: 45, dmg: 13, pellets: 8, rpm: 78, auto: false, spread: 4.4, adsSpread: 3.0, recoil: 3.4, reload: 2.6, loud: 34, noise: 32, sfx: 'shot_shotgun', vm: 'shotgun', zoom: 1.1, pool: 'shell' },
  autoshot:{ name: 'Automatic Shotgun', short: 'AUTO SHOT', class: 'shotgun', clip: 5, reserveMax: 45, dmg: 13, pellets: 8, rpm: 150, auto: true, spread: 5.0, adsSpread: 3.6, recoil: 3.0, reload: 2.8, loud: 34, noise: 32, sfx: 'shot_shotgun', vm: 'shotgun', zoom: 1.1, pool: 'shell' },
  rcp90:  { name: 'Velox PDW', short: 'VELOX', class: 'smg', clip: 80, reserveMax: 400, dmg: 31, rpm: 880, auto: true, pellets: 1, spread: 1.2, adsSpread: 0.32, recoil: 1.0, reload: 2.8, loud: 31, noise: 29, sfx: 'shot_smg', vm: 'p90', zoom: 1.35, pool: 'rifle' },
  // gadgets / inventory items
  mine:    { name: 'Remote Mine', short: 'MINE', class: 'gadget', clip: 99, gadget: 'mine', vm: 'mine', throwable: true },
  grenade: { name: 'Hand Grenade', short: 'GRENADE', class: 'gadget', clip: 99, gadget: 'grenade', vm: 'grenade', throwable: true },
  modem:   { name: 'Covert Modem', short: 'MODEM', class: 'gadget', clip: 1, gadget: 'modem', vm: 'modem' },
  decoder: { name: 'Door Decoder', short: 'DECODER', class: 'gadget', clip: 1, gadget: 'decoder', vm: 'decoder' },
  camera:  { name: 'Surveillance Camera', short: 'CAMERA', class: 'gadget', clip: 24, gadget: 'camera', vm: 'camera' },
};

export const GADGET_INFO = {
  mine: 'Remote Mine — press Fire to stick a mine, then [G] to detonate all armed mines.',
  grenade: 'Hand Grenade — press Fire to throw. Cooked on a short fuse.',
  modem: 'Covert Modem — press Fire near a marked data terminal to install it and intercept traffic.',
  decoder: 'Door Decoder — press Fire at a decoder-locked door to bypass its lock.',
  camera: 'Surveillance Camera — press Fire while aiming at an intelligence target to photograph it.',
};

const matCache = {};
function sm(color, rough, metal, extra = {}) {
  const k = `${color}|${rough}|${metal}|${JSON.stringify(extra)}`;
  if (!matCache[k]) { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }); m.userData.shared = true; matCache[k] = m; }
  return matCache[k];
}
const MAT = {
  gun: () => sm(0x272c31, 0.38, 0.78), steel: () => sm(0x5e6871, 0.3, 0.85), poly: () => sm(0x14161a, 0.82, 0.15),
  wood: () => sm(0x5c3a20, 0.62, 0.1), wood2: () => sm(0x7c5530, 0.62, 0.1), glove: () => sm(0x181b20, 0.9, 0.0),
  sleeve: () => sm(0x222e3d, 0.9, 0.0), skin: () => sm(0xb98a6c, 0.8, 0.0), brass: () => sm(0xc2913b, 0.3, 0.85),
  lens: () => sm(0x7fd8ff, 0.05, 0.2, { emissive: 0x2a8fc0, emissiveIntensity: 0.5 }), led: () => sm(0xff3322, 0.4, 0.0, { emissive: 0xff2a1a, emissiveIntensity: 1.1 }),
  green: () => sm(0x3dff8a, 0.4, 0.0, { emissive: 0x1dcc5a, emissiveIntensity: 0.9 }), gold: () => sm(0xd6a83c, 0.25, 0.92), olive: () => sm(0x4c5636, 0.75, 0.2),
  blued: () => sm(0x1b2026, 0.3, 0.84), rubber: () => sm(0x0d0f12, 0.95, 0.02), woodDark: () => sm(0x3a2413, 0.68, 0.08),
};

function P(group, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); group.add(m); return m;
}

// ---------------------------------------------------------------------------
// Geometry helpers: chamfered boxes, beveled extrusions, lathes, rods.
// Everything is cached by dimension so repeated builds share geometry.
// ---------------------------------------------------------------------------
const GC = new Map();
function cached(key, make) { let g = GC.get(key); if (!g) { g = make(); GC.set(key, g); } return g; }
const kn = (v) => (Math.round(v * 1e4) / 1e4);

// Box with every edge and corner cut at 45 degrees (soft, moulded look).
function cb(w, h, d, c = 0.006) {
  c = Math.max(0, Math.min(c, w * 0.45, h * 0.45, d * 0.45));
  return cached(`cb|${kn(w)}|${kn(h)}|${kn(d)}|${kn(c)}`, () => {
    if (c < 1e-4) return new THREE.BoxGeometry(w, h, d);
    const hx = w / 2, hy = h / 2, hz = d / 2, ax = [hx, hy, hz];
    const pos = [];
    const tri = (p, q, r, n) => {
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * n[0] + ny * n[1] + nz * n[2] < 0) pos.push(...p, ...r, ...q); else pos.push(...p, ...q, ...r);
    };
    const quad = (a, b, c2, d2, n) => { tri(a, b, c2, n); tri(a, c2, d2, n); };
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const i1 = (a + 1) % 3, i2 = (a + 2) % 3;
      const mk = (u, v) => { const p = [0, 0, 0]; p[a] = s * ax[a]; p[i1] = u * (ax[i1] - c); p[i2] = v * (ax[i2] - c); return p; };
      const n = [0, 0, 0]; n[a] = s;
      quad(mk(-1, -1), mk(1, -1), mk(1, 1), mk(-1, 1), n);
    }
    for (let k = 0; k < 3; k++) {
      const a = (k + 1) % 3, b = (k + 2) % 3;
      for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
        const A = [0, 0, 0], Bp = [0, 0, 0];
        A[a] = sa * ax[a]; A[b] = sb * (ax[b] - c);
        Bp[a] = sa * (ax[a] - c); Bp[b] = sb * ax[b];
        const p0 = A.slice(), p1 = Bp.slice(), p2 = Bp.slice(), p3 = A.slice();
        p0[k] = -(ax[k] - c); p1[k] = -(ax[k] - c); p2[k] = ax[k] - c; p3[k] = ax[k] - c;
        const n = [0, 0, 0]; n[a] = sa; n[b] = sb;
        quad(p0, p1, p2, p3, n);
      }
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      tri([sx * hx, sy * (hy - c), sz * (hz - c)], [sx * (hx - c), sy * hy, sz * (hz - c)], [sx * (hx - c), sy * (hy - c), sz * hz], [sx, sy, sz]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  });
}

// Side-profile extrusion in the Z-Y plane (pts are [z, y]; forward is -z),
// centred on x with total width `depth`. axis:'z' extrudes an X-Y outline along z.
function extr(pts, depth, o = {}) {
  const bevel = o.bevel ?? 0.005, seg = o.seg ?? 2, axis = o.axis || 'x';
  return cached(`ex|${axis}|${kn(depth)}|${kn(bevel)}|${seg}|${pts.map((p) => kn(p[0]) + ',' + kn(p[1])).join(';')}`, () => {
    const d = Math.max(0.0005, depth - 2 * bevel);
    const sign = axis === 'z' ? 1 : -1;
    const shape = new THREE.Shape();
    pts.forEach(([a, b], i) => { const vx = a * sign, vy = b; if (i) shape.lineTo(vx, vy); else shape.moveTo(vx, vy); });
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: seg, curveSegments: 4, steps: 1 });
    g.translate(0, 0, -d / 2);
    if (axis !== 'z') g.rotateY(Math.PI / 2);
    return g;
  });
}

// Curved band (magazines, grips): quadratic centreline p0-pm-p1 with widths w0..w1.
function bandPts(p0, pm, p1, w0, w1, n = 8) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * pm[0] + t * t * p1[0];
    const y = u * u * p0[1] + 2 * u * t * pm[1] + t * t * p1[1];
    const dx = 2 * u * (pm[0] - p0[0]) + 2 * t * (p1[0] - pm[0]);
    const dy = 2 * u * (pm[1] - p0[1]) + 2 * t * (p1[1] - pm[1]);
    const l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = (w0 + (w1 - w0) * t) / 2;
    L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]);
  }
  return L.concat(R.reverse());
}

// Round parts. cylZ: radius rF at the front (-z), rB at the back (+z).
function cylZ(rF, rB, len, seg = 16) { return cached(`cz|${kn(rF)}|${kn(rB)}|${kn(len)}|${seg}`, () => new THREE.CylinderGeometry(rF, rB, len, seg).rotateX(-Math.PI / 2)); }
function cylX(r, len, seg = 12) { return cached(`cx|${kn(r)}|${kn(len)}|${seg}`, () => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2)); }
function cylY(rT, rB, len, seg = 14) { return cached(`cy|${kn(rT)}|${kn(rB)}|${kn(len)}|${seg}`, () => new THREE.CylinderGeometry(rT, rB, len, seg)); }
// Lathe around the Z axis: profile [[r, d], ...] runs from the base towards -z.
function latheZ(profile, seg = 20) {
  return cached(`lz|${seg}|${profile.map((p) => kn(p[0]) + ',' + kn(p[1])).join(';')}`, () => new THREE.LatheGeometry(profile.map(([r, d]) => new THREE.Vector2(Math.max(0.0001, r), d)), seg).rotateX(-Math.PI / 2));
}
// Ring arc in the Z-Y plane; angle 0 = front (-z), -PI/2 = down, -PI = back.
function torusZ(R, r, arc, radial = 5, tubular = 14, start = 0) { return cached(`tz|${kn(R)}|${kn(r)}|${kn(arc)}|${radial}|${tubular}|${kn(start)}`, () => new THREE.TorusGeometry(R, r, radial, tubular, arc).rotateZ(start).rotateY(Math.PI / 2)); }
function sph(r, ws = 14, hs = 10) { return cached(`sp|${kn(r)}|${ws}|${hs}`, () => new THREE.SphereGeometry(r, ws, hs)); }

// Thin rod between two points (bolt handles, sling straps, antennas).
function rod(g, mat, a, b, r, seg = 8) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const len = Math.max(0.0005, va.distanceTo(vb));
  const geo = cached(`rd|${kn(r)}|${kn(len)}|${seg}`, () => new THREE.CylinderGeometry(r, r, len, seg));
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  g.add(m); return m;
}

// Trigger guard + trigger blade under a frame whose floor sits at y0.
function addTrigger(g, z, y, R, matGuard, matTrigger) {
  P(g, torusZ(R, 0.0045, Math.PI * 1.12, 5, 14, -Math.PI * 1.08), matGuard, 0, y, z);
  P(g, cb(0.007, R * 1.05, 0.008, 0.0025), matTrigger, 0, y + R * 0.3, z - R * 0.14, 0.34);
}

function addHands(g, kind, handMat, sleeveMat) {
  const H = handMat, S = sleeveMat, cuff = MAT.steel();
  if (kind === 'pistol' || kind === 'pistolBig' || kind === 'revolver') {
    // right hand wrapping the grip, forearm sweeping back to the lower right
    P(g, cb(0.086, 0.1, 0.115, 0.03), H, 0.006, -0.076, 0.04, -0.26);
    P(g, cb(0.032, 0.032, 0.078, 0.012), H, -0.036, -0.03, 0.0, 0.22, 0.2, 0);
    P(g, cb(0.032, 0.056, 0.034, 0.012), H, 0.026, -0.05, 0.012, -0.26, 0, 0.5);
    P(g, cb(0.098, 0.098, 0.40, 0.036), S, 0.066, -0.176, 0.27, 0.48, -0.12, 0);
    P(g, cb(0.104, 0.036, 0.058, 0.012), cuff, 0.022, -0.12, 0.108, 0.48, -0.06, 0);
  } else if (kind === 'shotgun' || kind === 'sniper') {
    P(g, cb(0.092, 0.1, 0.125, 0.03), H, 0.0, -0.088, 0.115, -0.2);
    P(g, cb(0.098, 0.098, 0.38, 0.036), S, 0.058, -0.195, 0.315, 0.5, -0.1, 0);
    P(g, cb(0.092, 0.074, 0.145, 0.026), H, 0.0, -0.045, -0.36);
    P(g, cb(0.098, 0.098, 0.42, 0.036), S, -0.155, -0.205, -0.2, 0.25, 0.7, 0);
  } else {
    P(g, cb(0.092, 0.1, 0.118, 0.03), H, 0.0, -0.086, 0.052, -0.2);
    P(g, cb(0.098, 0.098, 0.38, 0.036), S, 0.058, -0.205, 0.275, 0.5, -0.1, 0);
    P(g, cb(0.088, 0.078, 0.135, 0.026), H, -0.005, -0.04, -0.3);
    P(g, cb(0.094, 0.094, 0.42, 0.034), S, -0.172, -0.175, -0.14, 0.22, 0.62, 0);
  }
}

function gadgetHand(g, H, S, x = 0, y = -0.06, z = 0.06) {
  P(g, cb(0.097, 0.088, 0.125, 0.028), H, x, y, z);
  P(g, cb(0.102, 0.102, 0.42, 0.036), S, x + 0.05, y - 0.135, z + 0.21, 0.45, -0.1, 0);
  P(g, cb(0.106, 0.036, 0.056, 0.012), MAT.steel(), x + 0.028, y - 0.072, z + 0.118, 0.45, -0.1, 0);
}

const BUILDERS = {
  pistol(g, id, hands) {
    const silenced = !!WEAPONS[id].silenced, fn = id === 'pp7' || id === 'pp7s';
    const blued = MAT.blued(), gun = MAT.gun(), poly = MAT.poly(), rubber = MAT.rubber();
    // slide — extruded side profile with softened edges
    P(g, extr([
      [0.036, 0.034], [0.038, 0.058], [0.031, 0.074], [-0.118, 0.079], [-0.166, 0.076],
      [-0.184, 0.064], [-0.187, 0.044], [-0.180, 0.032], [0.026, 0.030],
    ], 0.044, { bevel: 0.007, seg: 2 }), fn ? blued : MAT.steel(), 0, 0, 0);
    // top rib
    P(g, cb(0.024, 0.007, 0.165, 0.0025), gun, 0, 0.081, -0.055);
    // rear cocking serrations (both sides)
    for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) {
      P(g, cb(0.0026, 0.024, 0.0052, 0.0009), gun, sx * 0.0226, 0.055, 0.026 - i * 0.0085, 0.32);
    }
    // ejection port + extractor (right side)
    P(g, cb(0.004, 0.013, 0.042, 0.0012), poly, 0.0212, 0.064, -0.02);
    P(g, cb(0.004, 0.006, 0.02, 0.0012), MAT.steel(), 0.0212, 0.068, 0.012);
    // three-dot sights
    P(g, cb(0.007, 0.012, 0.02, 0.0022), gun, 0, 0.084, -0.166);
    P(g, cb(0.0035, 0.005, 0.004, 0.001), MAT.green(), 0, 0.089, -0.172);
    P(g, cb(0.036, 0.006, 0.016, 0.002), gun, 0, 0.078, 0.02);
    P(g, cb(0.011, 0.011, 0.014, 0.0022), gun, 0.0125, 0.084, 0.02);
    P(g, cb(0.011, 0.011, 0.014, 0.0022), gun, -0.0125, 0.084, 0.02);
    // hammer + slide end cap
    P(g, cb(0.014, 0.018, 0.017, 0.004), gun, 0, 0.066, 0.046, 0.5);
    P(g, cb(0.034, 0.03, 0.008, 0.003), gun, 0, 0.054, 0.039);
    // frame / dust cover
    P(g, extr([
      [0.038, 0.032], [-0.156, 0.032], [-0.168, 0.024], [-0.166, 0.010], [-0.06, 0.007],
      [-0.01, 0.007], [0.012, 0.012], [0.038, 0.022],
    ], 0.04, { bevel: 0.005, seg: 2 }), fn ? poly : gun, 0, 0, 0);
    // accessory rail teeth under the dust cover
    for (let i = 0; i < 3; i++) P(g, cb(0.022, 0.005, 0.012, 0.0015), gun, 0, 0.0045, -0.146 + i * 0.022);
    // trigger guard + trigger
    addTrigger(g, -0.05, 0.006, 0.026, poly, gun);
    // left-side controls
    P(g, cb(0.004, 0.009, 0.056, 0.0015), gun, -0.0208, 0.037, -0.018);
    P(g, cylX(0.0055, 0.004, 10), MAT.steel(), -0.0205, 0.027, 0.006);
    P(g, cylX(0.006, 0.005, 10), gun, -0.0205, 0.014, -0.018);
    // grip — rounded rubber wrap with side panels
    P(g, extr([
      [0.047, 0.030], [0.055, -0.010], [0.061, -0.060], [0.051, -0.106], [0.034, -0.115],
      [-0.017, -0.115], [-0.011, -0.072], [-0.002, -0.022], [0.004, 0.010], [0.006, 0.030],
    ], 0.04, { bevel: 0.009, seg: 3 }), rubber, 0, 0, 0);
    for (const sx of [-1, 1]) P(g, cb(0.006, 0.082, 0.044, 0.0028), fn ? poly : MAT.wood(), sx * 0.0205, -0.043, 0.023, -0.16);
    P(g, cylX(0.0065, 0.004, 10), MAT.steel(), -0.024, -0.043, 0.021);
    P(g, cb(0.03, 0.009, 0.022, 0.0035), gun, 0, 0.03, 0.047);
    P(g, cb(0.041, 0.008, 0.06, 0.003), gun, 0, -0.118, 0.019, -0.12);
    // barrel or suppressor
    if (silenced) {
      P(g, cylZ(0.0235, 0.0235, 0.016, 18), blued, 0, 0.056, -0.19);
      P(g, latheZ([
        [0.0001, 0.0], [0.0245, 0.003], [0.0245, 0.016], [0.029, 0.022], [0.029, 0.044],
        [0.0312, 0.047], [0.0312, 0.055], [0.029, 0.058], [0.029, 0.142], [0.0312, 0.145],
        [0.0312, 0.153], [0.028, 0.162], [0.022, 0.176], [0.012, 0.184], [0.0001, 0.186],
      ], 22), poly, 0, 0.056, -0.182);
      if (hands) addHands(g, 'pistol', MAT.glove(), MAT.sleeve());
      return [0, 0.056, -0.37];
    }
    P(g, cylZ(0.0125, 0.0135, 0.026, 18), gun, 0, 0.056, -0.192);
    P(g, cylZ(0.0146, 0.0146, 0.006, 18), MAT.steel(), 0, 0.056, -0.178);
    P(g, cylZ(0.0058, 0.0058, 0.004, 10), poly, 0, 0.056, -0.2045);
    if (hands) addHands(g, 'pistol', MAT.glove(), MAT.sleeve());
    return [0, 0.056, -0.206];
  },
  pistolBig(g, id, hands) {
    const gun = MAT.gun(), blued = MAT.blued(), steel = MAT.steel();
    // slide
    P(g, extr([
      [0.042, 0.036], [0.044, 0.064], [0.036, 0.084], [-0.128, 0.088], [-0.186, 0.082],
      [-0.205, 0.068], [-0.208, 0.046], [-0.199, 0.034], [0.030, 0.032],
    ], 0.05, { bevel: 0.008, seg: 2 }), steel, 0, 0, 0);
    P(g, cb(0.028, 0.007, 0.19, 0.003), blued, 0, 0.089, -0.066);
    // cocking serrations (rear and front)
    for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) {
      P(g, cb(0.0028, 0.028, 0.006, 0.001), blued, sx * 0.0257, 0.060, 0.03 - i * 0.0095, 0.28);
      P(g, cb(0.0028, 0.024, 0.006, 0.001), blued, sx * 0.0257, 0.060, -0.118 - i * 0.0095, 0.28);
    }
    P(g, cb(0.004, 0.014, 0.05, 0.0012), MAT.poly(), 0.024, 0.07, -0.03);
    // target sights
    P(g, cb(0.007, 0.013, 0.022, 0.0022), gun, 0, 0.096, -0.188);
    P(g, cb(0.004, 0.005, 0.004, 0.001), MAT.green(), 0, 0.102, -0.194);
    P(g, cb(0.042, 0.007, 0.018, 0.002), gun, 0, 0.088, 0.022);
    P(g, cb(0.013, 0.012, 0.015, 0.0025), gun, 0.0145, 0.095, 0.022);
    P(g, cb(0.013, 0.012, 0.015, 0.0025), gun, -0.0145, 0.095, 0.022);
    // spurred hammer + beavertail
    P(g, cb(0.016, 0.022, 0.02, 0.0045), gun, 0, 0.076, 0.052, 0.55);
    P(g, cb(0.034, 0.009, 0.026, 0.004), gun, 0, 0.034, 0.052);
    // frame
    P(g, extr([
      [0.044, 0.034], [-0.176, 0.034], [-0.19, 0.024], [-0.188, 0.008], [-0.07, 0.004],
      [-0.012, 0.004], [0.014, 0.010], [0.044, 0.022],
    ], 0.046, { bevel: 0.006, seg: 2 }), gun, 0, 0, 0);
    for (let i = 0; i < 3; i++) P(g, cb(0.024, 0.005, 0.013, 0.0015), gun, 0, 0.0015, -0.166 + i * 0.024);
    addTrigger(g, -0.056, 0.004, 0.029, gun, steel);
    // controls
    P(g, cb(0.005, 0.01, 0.062, 0.0016), gun, -0.024, 0.038, -0.02);
    P(g, cylX(0.007, 0.005, 10), steel, -0.024, 0.026, 0.008);
    // wrap-around wooden grip with gold medallion and dark backstrap ridges
    P(g, extr([
      [0.054, 0.032], [0.064, -0.012], [0.071, -0.066], [0.060, -0.118], [0.040, -0.128],
      [-0.022, -0.126], [-0.014, -0.078], [-0.003, -0.024], [0.004, 0.012], [0.008, 0.032],
    ], 0.048, { bevel: 0.011, seg: 3 }), MAT.wood(), 0, 0, 0);
    for (const sx of [-1, 1]) P(g, cb(0.005, 0.088, 0.05, 0.002), MAT.woodDark(), sx * 0.022, -0.05, 0.026, -0.17);
    for (let i = 0; i < 5; i++) P(g, cb(0.044, 0.004, 0.007, 0.0015), MAT.woodDark(), 0, -0.022 - i * 0.018, 0.052 + i * 0.004, -0.17);
    P(g, cylX(0.0075, 0.005, 12), MAT.gold(), -0.026, -0.05, 0.024);
    P(g, cylX(0.0075, 0.005, 12), MAT.gold(), 0.026, -0.05, 0.024);
    P(g, cb(0.05, 0.009, 0.07, 0.0035), gun, 0, -0.132, 0.022, -0.12);
    P(g, cached('ring|12|3', () => new THREE.TorusGeometry(0.012, 0.003, 6, 12).rotateY(Math.PI / 2)), steel, 0, -0.142, 0.048);
    // barrel + muzzle crown
    P(g, latheZ([[0.0001, 0.0], [0.0175, 0.0], [0.0175, 0.012], [0.0155, 0.016], [0.0155, 0.034], [0.0165, 0.038], [0.014, 0.042], [0.0065, 0.042], [0.0065, 0.02], [0.0001, 0.02]], 18), blued, 0, 0.06, -0.196);
    if (hands) addHands(g, 'pistolBig', MAT.glove(), MAT.sleeve());
    return [0, 0.06, -0.239];
  },
  revolver(g, id, hands) {
    const gun = MAT.gun(), blued = MAT.blued(), steel = MAT.steel();
    // fluted cylinder
    P(g, cylZ(0.046, 0.046, 0.086, 22), gun, 0, 0.050, -0.062);
    P(g, cylZ(0.0488, 0.0488, 0.009, 22), steel, 0, 0.050, -0.022);
    P(g, cylZ(0.0488, 0.0488, 0.009, 22), steel, 0, 0.050, -0.103);
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3 + 0.26;
      P(g, cb(0.013, 0.005, 0.06, 0.002), blued, Math.cos(a) * 0.0445, 0.050 + Math.sin(a) * 0.0445, -0.062, 0, 0, a - Math.PI / 2);
    }
    // frame: top strap, standing breech, lower frame, front post
    P(g, cb(0.04, 0.015, 0.155, 0.006), gun, 0, 0.110, -0.035);
    P(g, extr([
      [0.036, 0.012], [0.074, 0.020], [0.077, 0.108], [0.058, 0.119], [0.040, 0.113], [0.036, 0.060],
    ], 0.044, { bevel: 0.007, seg: 2 }), gun, 0, 0, 0);
    P(g, cb(0.042, 0.036, 0.14, 0.009), gun, 0, 0.030, -0.035);
    P(g, cb(0.042, 0.068, 0.03, 0.009), gun, 0, 0.070, -0.112);
    // heavy barrel with muzzle crown, vent rib, underlug and ejector rod
    P(g, latheZ([[0.0001, 0.0], [0.0215, 0.0], [0.0225, 0.006], [0.0225, 0.020], [0.019, 0.032], [0.017, 0.06], [0.0155, 0.26], [0.019, 0.268], [0.019, 0.278], [0.0155, 0.285], [0.0075, 0.285], [0.0075, 0.26], [0.0001, 0.26]], 20), blued, 0, 0.062, -0.118);
    P(g, extr([[-0.118, 0.086], [-0.385, 0.082], [-0.40, 0.090], [-0.385, 0.096], [-0.118, 0.098]], 0.012, { bevel: 0.003 }), gun, 0, 0, 0);
    P(g, extr([[-0.125, 0.050], [-0.378, 0.046], [-0.392, 0.036], [-0.378, 0.022], [-0.13, 0.024]], 0.024, { bevel: 0.006 }), gun, 0, 0, 0);
    P(g, cylZ(0.0065, 0.0065, 0.20, 12), steel, 0, 0.034, -0.245);
    P(g, cylZ(0.0095, 0.0095, 0.014, 12), steel, 0, 0.034, -0.352);
    // sights
    P(g, extr([[-0.345, 0.094], [-0.385, 0.094], [-0.385, 0.116], [-0.372, 0.118], [-0.352, 0.104]], 0.012, { bevel: 0.0025 }), gun, 0, 0, 0);
    P(g, cb(0.005, 0.006, 0.004, 0.001), MAT.green(), 0, 0.113, -0.377);
    P(g, cb(0.012, 0.012, 0.02, 0.003), gun, 0.011, 0.121, 0.045);
    P(g, cb(0.012, 0.012, 0.02, 0.003), gun, -0.011, 0.121, 0.045);
    // spurred hammer
    P(g, extr([[0.050, 0.108], [0.066, 0.110], [0.086, 0.136], [0.074, 0.142], [0.052, 0.120]], 0.012, { bevel: 0.003 }), gun, 0, 0, 0);
    // trigger guard + grooved trigger
    addTrigger(g, -0.02, 0.012, 0.03, gun, steel);
    // sculpted wooden grip, gold medallions, butt cap
    P(g, extr([
      [0.074, 0.030], [0.084, -0.010], [0.078, -0.060], [0.060, -0.112], [0.042, -0.130],
      [-0.004, -0.126], [0.008, -0.072], [0.022, -0.026], [0.026, 0.010], [0.030, 0.032],
    ], 0.046, { bevel: 0.012, seg: 3 }), MAT.wood(), 0, 0, 0);
    P(g, cb(0.042, 0.012, 0.052, 0.004), steel, 0, -0.133, 0.02, -0.25);
    for (const sx of [-1, 1]) P(g, cylX(0.009, 0.005, 12), MAT.gold(), sx * 0.024, -0.05, 0.045);
    P(g, cylX(0.004, 0.052, 8), steel, 0, 0.040, -0.135);
    if (hands) addHands(g, 'revolver', MAT.glove(), MAT.sleeve());
    return [0, 0.062, -0.405];
  },
  rifle(g, id, hands) {
    const gun = MAT.gun(), blued = MAT.blued(), steel = MAT.steel(), wood = MAT.wood();
    // stamped receiver with beveled edges
    P(g, extr([
      [0.085, 0.056], [0.088, 0.006], [-0.155, 0.000], [-0.172, 0.012], [-0.172, 0.058], [-0.125, 0.066], [0.060, 0.068],
    ], 0.054, { bevel: 0.006, seg: 2 }), blued, 0, 0, 0);
    // dust cover + rib, rear sight notch
    P(g, cb(0.034, 0.012, 0.205, 0.005), gun, 0, 0.070, -0.045);
    P(g, cb(0.02, 0.006, 0.18, 0.002), gun, 0, 0.078, -0.045);
    P(g, cb(0.028, 0.016, 0.032, 0.004), gun, 0, 0.078, -0.148);
    P(g, cb(0.007, 0.011, 0.012, 0.002), gun, 0.0085, 0.088, -0.148);
    P(g, cb(0.007, 0.011, 0.012, 0.002), gun, -0.0085, 0.088, -0.148);
    // ejection port, bolt carrier, charging handle, selector
    P(g, cb(0.004, 0.018, 0.062, 0.0012), MAT.poly(), 0.0268, 0.046, -0.068);
    P(g, cb(0.006, 0.016, 0.03, 0.002), steel, 0.0268, 0.047, -0.026);
    rod(g, steel, [0.028, 0.052, -0.096], [0.056, 0.052, -0.092], 0.0055, 8);
    P(g, sph(0.0085, 10, 8), steel, 0.057, 0.052, -0.092);
    P(g, cb(0.004, 0.011, 0.10, 0.0016), steel, 0.028, 0.030, -0.030, 0.1);
    P(g, cylX(0.007, 0.006, 10), steel, 0.0285, 0.032, 0.018);
    // trigger group
    addTrigger(g, -0.062, 0.0, 0.03, gun, steel);
    // curved magazine with ribs and floor plate
    P(g, extr(bandPts([-0.118, 0.012], [-0.158, -0.062], [-0.212, -0.168], 0.078, 0.072, 9), 0.032, { bevel: 0.006, seg: 2 }), gun, 0, 0, 0);
    P(g, cb(0.034, 0.004, 0.06, 0.0015), blued, 0, -0.050, -0.150, 0.22);
    P(g, cb(0.034, 0.004, 0.058, 0.0015), blued, 0, -0.098, -0.174, 0.52);
    P(g, cb(0.034, 0.004, 0.056, 0.0015), blued, 0, -0.146, -0.203, 0.72);
    P(g, cb(0.036, 0.012, 0.08, 0.004), steel, 0, -0.176, -0.214, 0.62);
    // pistol grip
    P(g, extr(bandPts([0.058, 0.006], [0.064, -0.058], [0.086, -0.118], 0.052, 0.044, 6), 0.032, { bevel: 0.008, seg: 2 }), MAT.poly(), 0, 0, 0);
    P(g, cb(0.03, 0.008, 0.044, 0.003), gun, 0, -0.122, 0.088, 0.15);
    // wooden handguards with retainer bands and vent slots
    P(g, extr([[-0.176, 0.002], [-0.362, 0.004], [-0.378, 0.022], [-0.362, 0.040], [-0.176, 0.042]], 0.054, { bevel: 0.009, seg: 2 }), wood, 0, 0, 0);
    P(g, extr([[-0.176, 0.044], [-0.336, 0.046], [-0.350, 0.060], [-0.334, 0.073], [-0.176, 0.072]], 0.04, { bevel: 0.009, seg: 2 }), wood, 0, 0, 0);
    for (const vz of [-0.21, -0.25, -0.29]) P(g, cb(0.042, 0.004, 0.022, 0.0015), MAT.poly(), 0, 0.0735, vz);
    P(g, cb(0.058, 0.062, 0.012, 0.003), gun, 0, 0.024, -0.176);
    P(g, cb(0.058, 0.062, 0.012, 0.003), gun, 0, 0.024, -0.366);
    // gas tube, gas block, barrel, cleaning rod, muzzle brake
    P(g, cylZ(0.011, 0.011, 0.19, 14), gun, 0, 0.074, -0.43);
    P(g, extr([[-0.515, 0.038], [-0.548, 0.038], [-0.548, 0.088], [-0.532, 0.094], [-0.515, 0.080]], 0.026, { bevel: 0.004 }), gun, 0, 0, 0);
    P(g, cylZ(0.014, 0.014, 0.016, 14), gun, 0, 0.074, -0.517);
    P(g, cylZ(0.0105, 0.0125, 0.26, 16), blued, 0, 0.052, -0.60);
    P(g, cylZ(0.0035, 0.0035, 0.26, 8), steel, 0, 0.034, -0.60);
    P(g, latheZ([[0.0001, 0.0], [0.0135, 0.0], [0.0165, 0.005], [0.0165, 0.022], [0.0185, 0.025], [0.0185, 0.042], [0.015, 0.048], [0.008, 0.048], [0.008, 0.032], [0.0001, 0.032]], 16), gun, 0, 0.052, -0.722);
    // front sight block with protective ears
    P(g, extr([[-0.655, 0.038], [-0.70, 0.038], [-0.70, 0.088], [-0.686, 0.096], [-0.666, 0.088], [-0.650, 0.070]], 0.026, { bevel: 0.004 }), gun, 0, 0, 0);
    for (const sx of [-1, 1]) P(g, cb(0.004, 0.028, 0.018, 0.0015), gun, sx * 0.011, 0.100, -0.686);
    P(g, cylY(0.0028, 0.0028, 0.024, 8), steel, 0, 0.101, -0.686);
    // wooden stock with curved butt and steel buttplate
    P(g, extr([
      [0.082, 0.062], [0.27, 0.050], [0.335, 0.036], [0.342, -0.088], [0.318, -0.096], [0.22, -0.055], [0.10, -0.008], [0.082, 0.0],
    ], 0.044, { bevel: 0.010, seg: 2 }), wood, 0, 0, 0);
    P(g, cb(0.046, 0.132, 0.012, 0.004), MAT.poly(), 0, -0.026, 0.346, -0.05);
    P(g, cb(0.04, 0.118, 0.006, 0.002), steel, 0, -0.026, 0.338, -0.05);
    P(g, torusZ(0.012, 0.003, Math.PI * 2, 5, 12, 0), steel, 0, -0.072, 0.296, -0.5);
    if (hands) addHands(g, 'rifle', MAT.glove(), MAT.sleeve());
    return [0, 0.052, -0.772];
  },
  d5k(g, id, hands) {
    const gun = MAT.gun(), blued = MAT.blued(), steel = MAT.steel();
    // receiver
    P(g, extr([
      [0.065, 0.062], [0.070, 0.004], [-0.110, 0.000], [-0.125, 0.012], [-0.125, 0.054], [-0.100, 0.062], [0.050, 0.066],
    ], 0.05, { bevel: 0.006, seg: 2 }), blued, 0, 0, 0);
    // cocking tube (left) with handle, ejection port (right), top rail
    P(g, cylZ(0.016, 0.016, 0.095, 14), gun, -0.029, 0.036, -0.102);
    P(g, cylX(0.0075, 0.03, 10), steel, -0.052, 0.036, -0.056);
    P(g, sph(0.0095, 10, 8), steel, -0.069, 0.036, -0.056);
    P(g, cb(0.004, 0.016, 0.055, 0.0012), MAT.poly(), 0.0238, 0.040, -0.060);
    P(g, cb(0.006, 0.014, 0.026, 0.002), steel, 0.0238, 0.040, -0.024);
    P(g, cb(0.022, 0.006, 0.13, 0.002), gun, 0, 0.068, -0.030);
    for (let i = 0; i < 5; i++) P(g, cb(0.026, 0.004, 0.008, 0.0015), gun, 0, 0.070, 0.02 - i * 0.024);
    // rear sight drum + front sight hood
    P(g, cylX(0.014, 0.03, 16), gun, 0, 0.078, 0.036);
    P(g, cb(0.012, 0.01, 0.02, 0.003), gun, 0, 0.076, 0.056);
    P(g, torusZ(0.0135, 0.004, Math.PI * 2, 5, 14, 0), gun, 0, 0.072, -0.505);
    P(g, cylY(0.0026, 0.0026, 0.026, 8), steel, 0, 0.066, -0.505);
    // vented polymer handguard
    P(g, extr([[-0.125, 0.004], [-0.300, 0.008], [-0.322, 0.026], [-0.300, 0.052], [-0.125, 0.058]], 0.05, { bevel: 0.009, seg: 2 }), MAT.poly(), 0, 0, 0);
    for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) P(g, cb(0.0026, 0.014, 0.03, 0.0008), MAT.rubber(), sx * 0.0252, 0.029, -0.158 - i * 0.038, 0.18);
    for (const vz of [-0.165, -0.205, -0.245]) P(g, cb(0.02, 0.003, 0.026, 0.001), MAT.rubber(), 0, 0.0565, vz);
    // barrel + flash hider
    P(g, cylZ(0.010, 0.012, 0.24, 16), blued, 0, 0.034, -0.43);
    P(g, latheZ([[0.0001, 0.0], [0.014, 0.0], [0.0165, 0.004], [0.0165, 0.02], [0.0135, 0.024], [0.0135, 0.034], [0.0165, 0.038], [0.0165, 0.050], [0.012, 0.058], [0.0065, 0.058], [0.0065, 0.040], [0.0001, 0.040]], 16), gun, 0, 0.034, -0.525);
    // front sight block
    P(g, extr([[-0.478, 0.024], [-0.512, 0.024], [-0.512, 0.058], [-0.498, 0.064], [-0.480, 0.052]], 0.03, { bevel: 0.004 }), gun, 0, 0, 0);
    // curved magazine with ribs + base plate
    P(g, extr(bandPts([-0.105, 0.006], [-0.122, -0.070], [-0.158, -0.150], 0.058, 0.056, 8), 0.03, { bevel: 0.006, seg: 2 }), gun, 0, 0, 0);
    P(g, cb(0.032, 0.004, 0.046, 0.0015), blued, 0, -0.058, -0.118, 0.16);
    P(g, cb(0.032, 0.004, 0.044, 0.0015), blued, 0, -0.100, -0.135, 0.42);
    P(g, cb(0.032, 0.004, 0.042, 0.0015), blued, 0, -0.138, -0.156, 0.62);
    P(g, cb(0.034, 0.01, 0.064, 0.004), steel, 0, -0.156, -0.162, 0.42);
    // trigger group + pistol grip
    addTrigger(g, -0.036, 0.002, 0.028, gun, steel);
    P(g, extr(bandPts([0.048, 0.005], [0.055, -0.058], [0.076, -0.112], 0.048, 0.040, 6), 0.032, { bevel: 0.008, seg: 2 }), MAT.poly(), 0, 0, 0);
    P(g, cb(0.03, 0.008, 0.04, 0.003), gun, 0, -0.114, 0.079, 0.15);
    // twin-bar collapsible stock with rubber butt pad
    for (const sx of [-1, 1]) P(g, cylZ(0.0095, 0.0095, 0.20, 12), steel, sx * 0.017, 0.036, 0.178);
    P(g, cb(0.05, 0.024, 0.022, 0.006), gun, 0, 0.036, 0.078);
    P(g, extr([[0.284, 0.060], [0.298, 0.068], [0.304, 0.054], [0.304, -0.058], [0.296, -0.070], [0.282, -0.056], [0.280, 0.046]], 0.052, { bevel: 0.008, seg: 2 }), gun, 0, 0, 0);
    P(g, cb(0.048, 0.126, 0.014, 0.005), MAT.rubber(), 0, -0.004, 0.310, 0.03);
    P(g, torusZ(0.011, 0.003, Math.PI * 2, 5, 12, 0), steel, 0, 0.058, 0.098);
    if (hands) addHands(g, 'rifle', MAT.glove(), MAT.sleeve());
    return [0, 0.034, -0.584];
  },
  smg(g, id, hands) {
    const klobb = id === 'klobb';
    const gun = MAT.gun(), blued = MAT.blued(), steel = MAT.steel();
    // receiver with beveled shell, top rib, sights
    P(g, extr([
      [0.075, 0.068], [0.080, 0.006], [-0.095, 0.000], [-0.105, 0.008], [-0.105, 0.060], [-0.090, 0.070], [0.055, 0.074],
    ], 0.048, { bevel: 0.007, seg: 2 }), blued, 0, 0, 0);
    P(g, cb(0.026, 0.008, 0.16, 0.003), gun, 0, 0.078, -0.028);
    P(g, cb(0.008, 0.012, 0.014, 0.002), gun, 0.009, 0.086, 0.038);
    P(g, cb(0.008, 0.012, 0.014, 0.002), gun, -0.009, 0.086, 0.038);
    P(g, cb(0.012, 0.012, 0.02, 0.003), gun, 0, 0.086, -0.104);
    // ejection port, charging handle, selector
    P(g, cb(0.004, 0.014, 0.045, 0.0012), MAT.poly(), 0.023, 0.048, -0.02);
    rod(g, steel, [0.024, 0.058, -0.04], [0.048, 0.058, -0.036], 0.005, 8);
    P(g, sph(0.0075, 10, 8), steel, 0.05, 0.058, -0.036);
    P(g, cb(0.004, 0.01, 0.05, 0.0015), steel, 0.023, 0.028, 0.012, 0.1);
    // barrel shroud: vented sheet-metal on the Wasp, ribbed tube on the Gnat
    if (klobb) {
      P(g, latheZ([[0.0001, 0.0], [0.020, 0.0], [0.025, 0.006], [0.025, 0.11], [0.0275, 0.115], [0.0275, 0.150], [0.024, 0.160], [0.024, 0.176], [0.013, 0.182], [0.013, 0.166], [0.0001, 0.166]], 20), gun, 0, 0.042, -0.105);
      P(g, cylZ(0.0288, 0.0288, 0.008, 20), MAT.poly(), 0, 0.042, -0.228);
      P(g, cylZ(0.0288, 0.0288, 0.008, 20), MAT.poly(), 0, 0.042, -0.266);
      for (const sx of [-1, 1]) P(g, cb(0.004, 0.012, 0.04, 0.0012), MAT.poly(), sx * 0.011, 0.070, -0.155);
    } else {
      P(g, extr([[-0.10, 0.010], [-0.26, 0.014], [-0.275, 0.030], [-0.26, 0.056], [-0.10, 0.066]], 0.044, { bevel: 0.009, seg: 2 }), MAT.poly(), 0, 0, 0);
      for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) P(g, cb(0.0026, 0.022, 0.018, 0.0008), MAT.rubber(), sx * 0.0222, 0.038, -0.125 - i * 0.03);
      P(g, cylZ(0.011, 0.013, 0.05, 14), steel, 0, 0.040, -0.288);
      P(g, cylZ(0.014, 0.014, 0.008, 14), gun, 0, 0.040, -0.3);
    }
    // trigger group + grip
    addTrigger(g, 0.008, 0.002, 0.027, gun, steel);
    P(g, extr(bandPts([0.055, 0.008], [0.063, -0.050], [0.082, -0.105], 0.048, 0.042, 6), 0.032, { bevel: 0.008, seg: 2 }), MAT.poly(), 0, 0, 0);
    P(g, cb(0.03, 0.008, 0.04, 0.003), gun, 0, -0.107, 0.076, 0.15);
    // long straight magazine with ribs and floor plate
    P(g, extr(bandPts([-0.050, 0.005], [-0.060, -0.10], [-0.075, -0.225], 0.058, 0.058, 8), 0.03, { bevel: 0.006, seg: 2 }), gun, 0, 0, 0);
    for (let i = 0; i < 4; i++) P(g, cb(0.032, 0.004, 0.05, 0.0015), blued, 0, -0.058 - i * 0.045, -0.057 - i * 0.0045, 0.06);
    P(g, cb(0.034, 0.012, 0.062, 0.004), steel, 0, -0.232, -0.077);
    // folding wire stock with hinge block and rubber pad
    for (const sx of [-1, 1]) P(g, cylZ(0.0055, 0.0055, 0.21, 10), steel, sx * 0.023, 0.034, 0.176);
    P(g, cb(0.032, 0.02, 0.02, 0.005), gun, 0, 0.036, 0.08);
    P(g, cb(0.054, 0.011, 0.012, 0.004), steel, 0, 0.034, 0.28);
    P(g, cb(0.044, 0.092, 0.009, 0.0035), MAT.rubber(), 0, 0.034, 0.29);
    if (hands) addHands(g, 'rifle', MAT.glove(), MAT.sleeve());
    return klobb ? [0, 0.042, -0.289] : [0, 0.040, -0.313];
  },
  sniper(g, id, hands) {
    const gun = MAT.gun(), blued = MAT.blued(), steel = MAT.steel(), poly = MAT.poly();
    // long wooden stock with raised cheek rest, butt pad, fore-end cap
    P(g, extr([
      [-0.455, 0.042], [-0.455, 0.012], [-0.40, 0.006], [-0.20, 0.008], [-0.09, 0.014], [0.04, 0.006],
      [0.10, -0.022], [0.16, -0.038], [0.26, -0.052], [0.40, -0.098], [0.447, -0.092], [0.447, 0.022],
      [0.42, 0.036], [0.34, 0.040], [0.30, 0.058], [0.24, 0.058], [0.20, 0.042], [0.12, 0.042], [0.09, 0.060],
      [0.06, 0.058], [0.00, 0.032], [-0.10, 0.024], [-0.25, 0.028], [-0.40, 0.036],
    ], 0.05, { bevel: 0.011, seg: 3 }), MAT.wood(), 0, 0, 0);
    P(g, cb(0.048, 0.145, 0.016, 0.006), MAT.rubber(), 0, -0.028, 0.456, -0.04);
    P(g, cb(0.034, 0.03, 0.014, 0.004), poly, 0, 0.022, -0.462);
    P(g, cb(0.052, 0.014, 0.014, 0.004), MAT.rubber(), 0, 0.044, 0.098, -0.12);
    P(g, torusZ(0.011, 0.003, Math.PI * 2, 5, 12, 0), steel, 0, -0.066, 0.352, -0.5);
    // round receiver, bolt, ejection port, barrel band
    P(g, cylZ(0.021, 0.021, 0.25, 20), blued, 0, 0.056, -0.175);
    P(g, cylZ(0.0235, 0.0235, 0.03, 18), gun, 0, 0.056, -0.05);
    P(g, cylZ(0.0235, 0.0235, 0.02, 18), gun, 0, 0.056, -0.305);
    P(g, cb(0.004, 0.014, 0.058, 0.0012), poly, 0.0203, 0.060, -0.15);
    rod(g, steel, [0.018, 0.052, 0.030], [0.058, 0.026, 0.048], 0.0055, 8);
    P(g, sph(0.0105, 10, 8), steel, 0.062, 0.022, 0.050);
    P(g, cylZ(0.0215, 0.0215, 0.022, 16), steel, 0, 0.058, -0.44);
    // free-floating heavy barrel and muzzle brake
    P(g, cylZ(0.0145, 0.0205, 0.60, 20), blued, 0, 0.060, -0.705);
    P(g, latheZ([[0.0001, 0.0], [0.019, 0.0], [0.023, 0.006], [0.023, 0.026], [0.026, 0.030], [0.026, 0.050], [0.022, 0.058], [0.012, 0.058], [0.012, 0.042], [0.0001, 0.042]], 18), gun, 0, 0.060, -0.978);
    for (const sx of [-1, 1]) P(g, cb(0.004, 0.008, 0.012, 0.0015), poly, sx * 0.0225, 0.066, -1.004);
    // scope: tube, eyepiece, objective bell, lens, turrets, rings
    P(g, cylZ(0.0155, 0.0155, 0.36, 20), gun, 0, 0.128, -0.16);
    P(g, latheZ([[0.0001, 0.0], [0.0235, 0.0], [0.0245, 0.004], [0.0245, 0.020], [0.0205, 0.034], [0.0165, 0.050], [0.0165, 0.085], [0.0001, 0.085]], 20), gun, 0, 0.128, 0.105);
    P(g, cylZ(0.0252, 0.0252, 0.008, 20), MAT.rubber(), 0, 0.128, 0.106);
    P(g, latheZ([[0.0001, 0.0], [0.0165, 0.0], [0.0165, 0.035], [0.0205, 0.050], [0.033, 0.075], [0.038, 0.085], [0.038, 0.172], [0.036, 0.178], [0.0335, 0.172], [0.0335, 0.168], [0.0001, 0.168]], 22), gun, 0, 0.128, -0.34);
    P(g, cylZ(0.0335, 0.0335, 0.005, 22), MAT.lens(), 0, 0.128, -0.512);
    P(g, cylZ(0.0385, 0.0385, 0.010, 22), poly, 0, 0.128, -0.510);
    P(g, cylY(0.0115, 0.0115, 0.028, 14), gun, 0, 0.152, -0.10);
    P(g, cylY(0.009, 0.009, 0.010, 12), steel, 0, 0.168, -0.10);
    P(g, cylX(0.0115, 0.028, 14), gun, 0.026, 0.128, -0.10);
    P(g, cylX(0.009, 0.010, 12), steel, 0.041, 0.128, -0.10);
    for (const mz of [-0.045, -0.265]) {
      P(g, cylZ(0.0205, 0.0205, 0.024, 16), gun, 0, 0.128, mz);
      P(g, cb(0.018, 0.052, 0.024, 0.004), gun, 0, 0.094, mz);
      P(g, cb(0.012, 0.008, 0.02, 0.003), steel, 0, 0.126, mz);
    }
    if (hands) addHands(g, 'sniper', MAT.glove(), MAT.sleeve());
    return [0, 0.060, -1.04];
  },
  shotgun(g, id, hands) {
    const auto = id === 'autoshot';
    const gun = MAT.gun(), blued = MAT.blued(), steel = MAT.steel(), poly = MAT.poly();
    // receiver with beveled edges, ejection + loading ports
    P(g, extr([
      [0.10, 0.062], [0.105, 0.006], [-0.085, 0.000], [-0.10, 0.012], [-0.10, 0.058], [-0.085, 0.068], [0.075, 0.068],
    ], 0.056, { bevel: 0.009, seg: 2 }), blued, 0, 0, 0);
    P(g, cb(0.004, 0.020, 0.06, 0.0012), poly, 0.0272, 0.042, -0.02);
    P(g, cb(0.024, 0.006, 0.055, 0.0015), poly, 0, 0.004, -0.005);
    rod(g, steel, [0.026, 0.050, 0.0], [0.050, 0.050, 0.01], 0.005, 8);
    P(g, sph(0.0075, 10, 8), steel, 0.052, 0.050, 0.011);
    addTrigger(g, -0.012, 0.004, 0.03, gun, steel);
    // barrel with vent rib and brass bead, magazine tube with cap and clamp
    P(g, cylZ(0.0135, 0.015, 0.70, 20), blued, 0, 0.062, -0.45);
    P(g, cb(0.008, 0.006, 0.70, 0.002), gun, 0, 0.0805, -0.45);
    P(g, sph(0.006, 10, 8), MAT.brass(), 0, 0.087, -0.785);
    P(g, cylZ(0.011, 0.012, 0.62, 18), gun, 0, 0.028, -0.41);
    P(g, cylZ(0.0135, 0.0135, 0.026, 16), steel, 0, 0.028, -0.728);
    P(g, sph(0.006, 8, 6), steel, 0, 0.016, -0.73);
    P(g, cb(0.03, 0.056, 0.02, 0.007), steel, 0, 0.046, -0.70);
    if (auto) {
      // perforated heat shield and muzzle brake for the automatic variant
      P(g, cylZ(0.022, 0.026, 0.30, 16), gun, 0, 0.062, -0.30);
      for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) P(g, cb(0.004, 0.012, 0.022, 0.0015), poly, sx * 0.021, 0.062, -0.19 - i * 0.06);
      P(g, cylZ(0.019, 0.019, 0.05, 16), gun, 0, 0.062, -0.782);
      for (const sx of [-1, 1]) P(g, cb(0.004, 0.008, 0.012, 0.0015), poly, sx * 0.017, 0.066, -0.782);
    }
    // ribbed pump fore-end
    P(g, extr([
      [-0.26, 0.004], [-0.44, 0.004], [-0.46, 0.020], [-0.46, 0.045], [-0.44, 0.064], [-0.26, 0.064], [-0.24, 0.045], [-0.24, 0.020],
    ], 0.058, { bevel: 0.011, seg: 2 }), auto ? poly : MAT.wood2(), 0, 0, 0);
    for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) {
      P(g, cb(0.006, 0.046, 0.012, 0.0025), auto ? steel : MAT.wood(), sx * 0.0295, 0.034, -0.274 - i * 0.033);
    }
    // stock, rubber butt pad
    P(g, extr([
      [0.10, 0.064], [0.26, 0.050], [0.352, 0.036], [0.360, -0.078], [0.34, -0.088], [0.22, -0.052], [0.10, -0.012],
    ], 0.048, { bevel: 0.011, seg: 3 }), MAT.wood(), 0, 0, 0);
    P(g, cb(0.046, 0.12, 0.014, 0.005), MAT.rubber(), 0, -0.022, 0.362, -0.08);
    P(g, cb(0.05, 0.012, 0.014, 0.004), MAT.rubber(), 0, 0.036, 0.10, 0.12);
    if (hands) addHands(g, 'shotgun', MAT.glove(), MAT.sleeve());
    return [0, 0.062, -0.81];
  },
  p90(g, id, hands) {
    const gun = MAT.gun(), blued = MAT.blued(), steel = MAT.steel(), poly = MAT.poly();
    // rounded polymer shell
    P(g, extr([
      [0.110, 0.062], [0.116, 0.022], [0.092, -0.008], [-0.100, -0.002], [-0.134, 0.020], [-0.140, 0.050], [-0.104, 0.070], [0.060, 0.074], [0.100, 0.070],
    ], 0.076, { bevel: 0.014, seg: 3 }), poly, 0, 0, 0);
    // optic housing with lens, top-mounted magazine, cheek rib
    P(g, extr([[0.020, 0.070], [0.112, 0.066], [0.114, 0.104], [0.042, 0.118], [0.026, 0.100]], 0.03, { bevel: 0.007, seg: 2 }), gun, 0, 0, 0);
    P(g, cb(0.022, 0.017, 0.008, 0.003), MAT.lens(), 0, 0.100, 0.022);
    P(g, cb(0.05, 0.022, 0.17, 0.007), MAT.rubber(), 0, 0.086, -0.075);
    for (const rz of [-0.035, -0.075, -0.115]) P(g, cb(0.052, 0.024, 0.006, 0.002), poly, 0, 0.086, rz);
    P(g, cb(0.046, 0.018, 0.02, 0.005), steel, 0, 0.083, -0.158);
    // barrel with slotted flash hider
    P(g, cylZ(0.011, 0.013, 0.22, 16), blued, 0, 0.040, -0.24);
    P(g, latheZ([[0.0001, 0.0], [0.015, 0.0], [0.0175, 0.005], [0.0175, 0.022], [0.014, 0.028], [0.014, 0.042], [0.0175, 0.046], [0.0175, 0.058], [0.012, 0.064], [0.0065, 0.064], [0.0065, 0.045], [0.0001, 0.045]], 16), gun, 0, 0.040, -0.30);
    // hand stop, trigger guard, textured grip panels, bolts, sling loop
    P(g, cb(0.036, 0.03, 0.04, 0.01), poly, 0, 0.0, -0.11, 0.3);
    addTrigger(g, 0.022, 0.006, 0.028, poly, gun);
    for (const sx of [-1, 1]) {
      P(g, cb(0.006, 0.062, 0.054, 0.003), MAT.rubber(), sx * 0.039, 0.040, 0.066, -0.2);
      P(g, cylX(0.005, 0.004, 8), steel, sx * 0.0385, 0.030, -0.02);
      P(g, cylX(0.005, 0.004, 8), steel, sx * 0.0385, 0.052, 0.03);
    }
    P(g, torusZ(0.011, 0.003, Math.PI * 2, 5, 12, 0), steel, 0, 0.058, 0.116);
    if (hands) addHands(g, 'rifle', MAT.glove(), MAT.sleeve());
    return [0, 0.040, -0.364];
  },
  mine(g, id, hands) {
    P(g, cb(0.13, 0.055, 0.17, 0.022), MAT.gun(), 0, -0.02, -0.06);
    P(g, cb(0.112, 0.02, 0.142, 0.008), MAT.rubber(), 0, -0.045, -0.06);
    P(g, cb(0.085, 0.022, 0.06, 0.009), MAT.steel(), 0, -0.008, -0.015);
    for (const sx of [-1, 1]) P(g, cylY(0.008, 0.01, 0.01, 10), MAT.steel(), sx * 0.04, 0.008, -0.112);
    P(g, cb(0.03, 0.016, 0.022, 0.007), MAT.led(), 0.036, 0.008, -0.088);
    P(g, cb(0.02, 0.012, 0.02, 0.005), MAT.green(), -0.01, 0.008, -0.088);
    rod(g, MAT.steel(), [-0.045, 0.004, -0.02], [-0.068, 0.085, 0.0], 0.0055, 8);
    P(g, sph(0.0085, 10, 8), MAT.steel(), -0.069, 0.088, 0.0);
    if (hands) gadgetHand(g, MAT.glove(), MAT.sleeve(), 0.02, -0.075, 0.04);
    return [0, -0.02, -0.165];
  },
  grenade(g, id, hands) {
    const s = new THREE.Mesh(sph(0.056, 18, 12), MAT.olive()); s.position.set(0, -0.01, -0.07); s.scale.y = 1.22; g.add(s);
    // grooved fragmentation rings around the body
    for (const [yy, rr] of [[-0.036, 0.051], [-0.01, 0.0565], [0.016, 0.051]]) {
      P(g, cached(`gring|${rr}`, () => new THREE.TorusGeometry(rr, 0.0032, 6, 22).rotateX(Math.PI / 2)), MAT.gun(), 0, yy, -0.07);
    }
    // fuse neck, striker, spoon lever, pull ring
    P(g, cylY(0.017, 0.02, 0.032, 12), MAT.steel(), 0, 0.070, -0.07);
    P(g, cb(0.03, 0.018, 0.03, 0.006), MAT.gun(), 0, 0.089, -0.07);
    P(g, cb(0.03, 0.012, 0.026, 0.004), MAT.steel(), 0.012, 0.094, -0.07);
    P(g, cb(0.012, 0.126, 0.024, 0.004), MAT.steel(), 0.038, 0.016, -0.07, 0, 0, -0.24);
    P(g, cached('gpin', () => new THREE.TorusGeometry(0.016, 0.003, 6, 14)), MAT.steel(), -0.036, 0.084, -0.07, 0, 0.5, 0.2);
    if (hands) gadgetHand(g, MAT.glove(), MAT.sleeve(), 0.02, -0.07, 0.03);
    return [0, 0.02, -0.14];
  },
  modem(g, id, hands) {
    P(g, cb(0.15, 0.045, 0.22, 0.016), MAT.poly(), 0, -0.02, -0.08);
    P(g, cb(0.136, 0.014, 0.2, 0.006), MAT.rubber(), 0, -0.043, -0.08);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, cb(0.02, 0.048, 0.02, 0.007), MAT.rubber(), sx * 0.068, -0.02, -0.08 + sz * 0.104);
    P(g, cb(0.1, 0.008, 0.062, 0.003), MAT.green(), 0, 0.003, -0.128);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) P(g, cb(0.02, 0.008, 0.017, 0.004), MAT.steel(), -0.039 + j * 0.026, 0.003, -0.072 + i * 0.026);
    P(g, cb(0.014, 0.01, 0.012, 0.004), MAT.led(), 0.054, 0.003, -0.03);
    rod(g, MAT.steel(), [-0.06, 0.0, -0.02], [-0.076, 0.13, 0.0], 0.005, 8);
    P(g, sph(0.008, 10, 8), MAT.steel(), -0.077, 0.133, 0.0);
    if (hands) gadgetHand(g, MAT.glove(), MAT.sleeve(), 0.03, -0.075, 0.05);
    return [0, 0, -0.2];
  },
  decoder(g, id, hands) {
    P(g, cb(0.13, 0.04, 0.19, 0.014), MAT.gun(), 0, -0.02, -0.07);
    P(g, cb(0.118, 0.012, 0.178, 0.005), MAT.rubber(), 0, -0.041, -0.07);
    P(g, cb(0.08, 0.008, 0.05, 0.003), MAT.green(), 0, 0.002, -0.119);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) P(g, cb(0.022, 0.008, 0.018, 0.004), MAT.steel(), -0.03 + j * 0.03, 0.001, -0.07 + i * 0.026);
    P(g, cb(0.014, 0.01, 0.012, 0.004), MAT.led(), 0.052, 0.002, -0.03);
    P(g, cylZ(0.024, 0.03, 0.032, 18), MAT.gun(), 0, -0.02, -0.174);
    P(g, cylZ(0.026, 0.026, 0.008, 18), MAT.steel(), 0, -0.02, -0.186);
    P(g, cylZ(0.018, 0.018, 0.006, 16), MAT.lens(), 0, -0.02, -0.191);
    if (hands) gadgetHand(g, MAT.glove(), MAT.sleeve(), 0.04, -0.075, 0.06);
    return [0, 0, -0.2];
  },
  camera(g, id, hands) {
    P(g, cb(0.14, 0.088, 0.095, 0.02), MAT.gun(), 0, -0.01, -0.06);
    P(g, cb(0.076, 0.014, 0.09, 0.005), MAT.rubber(), 0, -0.052, -0.06);
    P(g, cb(0.05, 0.03, 0.05, 0.01), MAT.steel(), 0, 0.045, -0.06);
    P(g, cb(0.02, 0.012, 0.02, 0.004), MAT.steel(), -0.05, 0.04, -0.07);
    P(g, latheZ([[0.0001, 0.0], [0.034, 0.0], [0.038, 0.006], [0.038, 0.05], [0.034, 0.062], [0.03, 0.07], [0.026, 0.07], [0.026, 0.055], [0.0001, 0.055]], 20), MAT.poly(), 0, -0.01, -0.1);
    P(g, cylZ(0.028, 0.028, 0.008, 18), MAT.steel(), 0, -0.01, -0.166);
    P(g, cylZ(0.024, 0.024, 0.006, 18), MAT.lens(), 0, -0.01, -0.171);
    P(g, cb(0.025, 0.02, 0.02, 0.006), MAT.led(), 0.045, 0.042, -0.085);
    P(g, sph(0.008, 10, 8), MAT.led(), 0.02, 0.072, -0.04);
    P(g, torusZ(0.012, 0.003, Math.PI * 2, 5, 12, 0), MAT.steel(), -0.075, 0.03, -0.04);
    if (hands) gadgetHand(g, MAT.glove(), MAT.sleeve(), 0.03, -0.07, 0.05);
    return [0, -0.01, -0.18];
  },
};

const vmCache = new Map();

// Returns { group, muzzle:[x,y,z] }. Poses (hip/ads) are applied by the player.
export function buildViewModel(id, opts = {}) {
  const def = WEAPONS[id] || WEAPONS.pp7;
  const kind = def.vm;
  const g = new THREE.Group();
  const builder = BUILDERS[kind] || BUILDERS.pistol;
  const muzzle = builder(g, id, opts.hands !== false);
  g.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; } });
  g.userData.muzzle = new THREE.Vector3(...muzzle);
  g.userData.kind = kind;
  return { group: g, muzzle: g.userData.muzzle };
}

export function buildPickupModel(id) {
  const key = 'pickup:' + id;
  if (vmCache.has(key)) { const src = vmCache.get(key); const c = src.clone(true); return c; }
  const def = WEAPONS[id] || WEAPONS.pp7;
  const g = new THREE.Group();
  const builder = BUILDERS[def.vm] || BUILDERS.pistol;
  builder(g, id, false);
  // center and scale for display
  const box = new THREE.Box3().setFromObject(g); const c = box.getCenter(new THREE.Vector3()); const size = box.getSize(new THREE.Vector3());
  g.position.sub(c);
  const maxDim = Math.max(size.x, size.y, size.z);
  const holder = new THREE.Group(); const inner = new THREE.Group(); inner.add(g);
  const s = 0.95 / Math.max(0.3, maxDim); inner.scale.setScalar(s);
  holder.add(inner);
  holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  holder.userData.isPickupModel = true;
  // cache the inner template (clone of holder works because materials are shared)
  const tpl = holder.clone(true);
  vmCache.set(key, tpl);
  return holder;
}

// World-space weapon for characters and NPCs (no hands). Built from the same builders as the
// first-person models, turned to point along +Z (the character prop convention), scaled to a
// believable real-world length and placed so the grip sits at the origin. Cached per weapon.
const PROP_LEN = { pistol: 0.30, pistolBig: 0.33, revolver: 0.36, rifle: 0.88, d5k: 0.86, smg: 0.58, sniper: 1.18, shotgun: 0.98, p90: 0.66 };
const propCache = new Map();
export function buildPropModel(id) {
  const key = 'prop:' + id;
  const tpl = propCache.get(key);
  if (tpl) return tpl.clone(true);
  const def = WEAPONS[id] || WEAPONS.pp7;
  const g = new THREE.Group();
  const builder = BUILDERS[def.vm] || BUILDERS.pistol;
  builder(g, id, false);
  g.rotation.y = Math.PI; // builders aim the muzzle at -Z; props aim at +Z
  const inner = new THREE.Group(); inner.add(g);
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner); const c = box.getCenter(new THREE.Vector3()); const size = box.getSize(new THREE.Vector3());
  const len = Math.max(0.2, size.z);
  const s = (PROP_LEN[def.vm] || 0.8) / len;
  inner.scale.setScalar(s);
  // grip about a third of the way from the butt at the origin, body centred just above the hand
  inner.position.set(-c.x * s, -c.y * s + 0.02, -(box.min.z + len * 0.34) * s);
  const holder = new THREE.Group(); holder.add(inner);
  holder.updateMatrixWorld(true);
  // The builders make each part its own mesh (~40 draw calls). A prop is static, so bake all parts
  // that share the same material look into one merged mesh per material (a handful of draw calls).
  const buckets = new Map();
  inner.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const mk = [m.color.getHex(), m.roughness, m.metalness, m.emissive ? m.emissive.getHex() : 0, m.emissiveIntensity || 0, m.transparent ? 1 : 0, m.opacity].join(':');
    let b = buckets.get(mk); if (!b) { b = { mat: m, pos: [], nor: [] }; buckets.set(mk, b); }
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const pa = geo.attributes.position.array, na = geo.attributes.normal.array;
    const e = o.matrixWorld.elements; const nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld).elements;
    for (let i = 0; i < pa.length; i += 3) {
      const x = pa[i], y = pa[i + 1], z = pa[i + 2];
      b.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      const nx = na[i], ny = na[i + 1], nz = na[i + 2];
      const ox = nm[0] * nx + nm[3] * ny + nm[6] * nz, oy = nm[1] * nx + nm[4] * ny + nm[7] * nz, oz = nm[2] * nx + nm[5] * ny + nm[8] * nz;
      const l = Math.hypot(ox, oy, oz) || 1;
      b.nor.push(ox / l, oy / l, oz / l);
    }
  });
  const merged = new THREE.Group();
  for (const b of buckets.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.pos), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.nor), 3));
    const mesh = new THREE.Mesh(geo, b.mat); mesh.castShadow = true; merged.add(mesh);
  }
  holder.remove(inner); holder.add(merged);
  const t = holder.clone(true);
  propCache.set(key, t);
  return holder;
}

export const POSE = {
  pistol:    { hip: [0.23, -0.215, -0.46], ads: [0.0, -0.155, -0.36] },
  pistolBig: { hip: [0.24, -0.215, -0.48], ads: [0.0, -0.155, -0.38] },
  revolver:  { hip: [0.24, -0.21, -0.5],  ads: [0.0, -0.15, -0.4] },
  rifle:     { hip: [0.2, -0.215, -0.36], ads: [0.0, -0.17, -0.26] },
  d5k:       { hip: [0.2, -0.215, -0.36], ads: [0.0, -0.165, -0.26] },
  smg:       { hip: [0.21, -0.215, -0.4], ads: [0.0, -0.165, -0.3] },
  klobb:     { hip: [0.21, -0.215, -0.4], ads: [0.0, -0.165, -0.3] },
  sniper:    { hip: [0.2, -0.22, -0.3],  ads: [0.0, -0.235, -0.18] },
  shotgun:   { hip: [0.2, -0.22, -0.34],  ads: [0.0, -0.175, -0.24] },
  p90:       { hip: [0.21, -0.215, -0.4], ads: [0.0, -0.165, -0.3] },
  mine:      { hip: [0.2, -0.2, -0.42],   ads: [0.0, -0.15, -0.34] },
  grenade:   { hip: [0.2, -0.2, -0.42],   ads: [0.0, -0.15, -0.34] },
  modem:     { hip: [0.2, -0.2, -0.42],   ads: [0.0, -0.14, -0.34] },
  decoder:   { hip: [0.2, -0.2, -0.42],   ads: [0.0, -0.14, -0.34] },
  camera:    { hip: [0.2, -0.2, -0.42],   ads: [0.0, -0.14, -0.34] },
};
