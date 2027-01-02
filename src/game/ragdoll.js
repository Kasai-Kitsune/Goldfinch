// Lite verlet ragdoll for the character rig (rig v2's 25 game bones, world-aligned rest rotations;
// the 24 Google twist helper bones some assets append follow their limb bone rigidly).
//
// On death the character's current pose is captured as 15 particles placed on the joints
// (pelvis, chest, head, shoulders, elbows, hands, knees, ankles, toes). Particles are linked
// by distance constraints (bones) plus a few min/max limits so elbows and knees bend but do
// not fold flat. Each step integrates gravity + damping, relaxes the constraints, and
// collides the particles (spheres) with the world AABBs near the body, with ground friction.
// The result is written back to the skeleton: every bone gets a world transform derived from
// a particle segment (pair) and the mesh renders through the normal skinning path.
import * as THREE from 'three';

const GRAVITY = 17.0;
const DAMPING = 1.1;
const FRICTION = 0.93;      // tangential velocity kept per substep on a horizontal contact (ground)
const WALL_FRICTION = 0.82; // tangential velocity kept per substep on a vertical contact
const SKIN = 0.012;         // contact skin: particles this close to a surface count as touching even if not penetrating
const ITER = 8;
// particle table: name, bone whose joint it sits on, radius, inv mass, shot-impulse weight, offset along (child - joint)
const PARTS = [
  ['pelvis', 'hips', 1.0, 0.115, 0.65],
  ['chest', 'chest', 1.0, 0.155, 1.0],
  ['head', 'head', 1.0, 0.105, 1.15],
  ['shoulderL', 'upperArmL', 0.75, 0.068, 0.8],
  ['shoulderR', 'upperArmR', 0.75, 0.068, 0.8],
  ['elbowL', 'forearmL', 0.55, 0.055, 0.85],
  ['elbowR', 'forearmR', 0.55, 0.055, 0.85],
  ['handL', 'fingersL', 0.45, 0.058, 0.8],
  ['handR', 'fingersR', 0.45, 0.058, 0.8],
  ['kneeL', 'shinL', 0.9, 0.068, 0.35],
  ['kneeR', 'shinR', 0.9, 0.068, 0.35],
  ['footL', 'footL', 0.9, 0.062, 0.12],
  ['footR', 'footR', 0.9, 0.062, 0.12],
  ['toeL', 'toeL', 0.6, 0.05, 0.1],
  ['toeR', 'toeR', 0.6, 0.05, 0.1],
];
const PI = {}; PARTS.forEach(([n], i) => { PI[n] = i; });
const DIST_LINKS = [
  ['pelvis', 'chest', 1], ['chest', 'head', 1], ['pelvis', 'head', 0.35],
  ['chest', 'shoulderL', 1], ['chest', 'shoulderR', 1], ['shoulderL', 'shoulderR', 0.85],
  ['shoulderL', 'elbowL', 1], ['elbowL', 'handL', 1], ['shoulderR', 'elbowR', 1], ['elbowR', 'handR', 1],
  ['pelvis', 'kneeL', 0.95], ['kneeL', 'footL', 1], ['footL', 'toeL', 1],
  ['pelvis', 'kneeR', 0.95], ['kneeR', 'footR', 1], ['footR', 'toeR', 1],
];
// bone -> segment (particle a, particle b) used to orient it, plus the joint it rotates about
const BONE_SEG = {
  root: ['pelvis', 'chest'], hips: ['pelvis', 'chest'], spine: ['pelvis', 'chest'], chest: ['pelvis', 'chest'], upperChest: ['pelvis', 'chest'],
  neck: ['chest', 'head'], head: ['chest', 'head'],
  clavicleL: ['chest', 'shoulderL'], upperArmL: ['shoulderL', 'elbowL'], forearmL: ['elbowL', 'handL'], handL: ['elbowL', 'handL'], fingersL: ['elbowL', 'handL'],
  clavicleR: ['chest', 'shoulderR'], upperArmR: ['shoulderR', 'elbowR'], forearmR: ['elbowR', 'handR'], handR: ['elbowR', 'handR'], fingersR: ['elbowR', 'handR'],
  thighL: ['pelvis', 'kneeL'], shinL: ['kneeL', 'footL'], footL: ['footL', 'toeL'], toeL: ['footL', 'toeL'],
  thighR: ['pelvis', 'kneeR'], shinR: ['kneeR', 'footR'], footR: ['footR', 'toeR'], toeR: ['footR', 'toeR'],
};

const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4();
const ONE = new THREE.Vector3(1, 1, 1);

export class Ragdoll {
  // char: Character; opts: { vel: Vector3, dir: Vector3, strength, part, seed }
  constructor(char, opts = {}) {
    this.char = char;
    this.mesh = char.mesh;
    this.mesh.updateMatrixWorld(true);
    this.meshWorldInv = M1.copy(this.mesh.matrixWorld).invert().clone();
    const b = char.b;
    const n = PARTS.length;
    this.p = new Float64Array(n * 3); this.prev = new Float64Array(n * 3);
    this.invM = new Float64Array(n);
    this.rad = new Float64Array(n);
    this.restJoint = [];
    const pick = (name) => { const bn = b[name]; return bn ? bn.getWorldPosition(new THREE.Vector3()) : null; };
    for (let i = 0; i < n; i++) {
      const [name, boneName, , r] = PARTS[i];
      this.invM[i] = 1 / PARTS[i][2]; this.rad[i] = r;
      const jp = pick(boneName) || new THREE.Vector3();
      // the particle sits at the bone joint; hands use the fingers joint as the hand mass centre
      this.p[i * 3] = jp.x; this.p[i * 3 + 1] = jp.y; this.p[i * 3 + 2] = jp.z;
    }
    // world-space rest joint per bone name (for orientation frames) and rest local offsets
    this.restW = {}; this.restLocalPos = [];
    for (const bn of char.bones) { this.restW[bn.name] = bn.getWorldPosition(new THREE.Vector3()); this.restLocalPos.push(bn.position.clone()); }
    this.WM = char.bones.map(() => new THREE.Matrix4()); // per-bone world frames
    // initial velocities
    const vel = opts.vel || new THREE.Vector3();
    const dir = opts.dir ? V1.copy(opts.dir).normalize() : V1.set(0, 0, 0);
    const str = (opts.strength ?? 2.2);
    const seed = opts.seed ?? Math.random() * 1000;
    const rnd = (k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
    const up = opts.up ?? 0.35;
    for (let i = 0; i < n; i++) {
      const w = PARTS[i][4];
      const headBoost = (opts.part === 'head' && PARTS[i][0] === 'head') ? 1.6 : 1.0;
      const legBoost = (opts.part === 'legs' && (PARTS[i][0].startsWith('knee') || PARTS[i][0].startsWith('foot') || PARTS[i][0].startsWith('toe'))) ? 1.7 : 1.0;
      const k = str * w * headBoost * legBoost;
      const vx = vel.x * 0.55 + dir.x * k + rnd(i * 3) * 0.25;
      const vy = vel.y * 0.2 + Math.max(0, dir.y) * k * 0.4 + up * (0.35 + 0.65 * w) + rnd(i * 3 + 1) * 0.2 * w;
      const vz = vel.z * 0.55 + dir.z * k + rnd(i * 3 + 2) * 0.25;
      this.prev[i * 3] = this.p[i * 3] - vx * 0.016; this.prev[i * 3 + 1] = this.p[i * 3 + 1] - vy * 0.016; this.prev[i * 3 + 2] = this.p[i * 3 + 2] - vz * 0.016;
    }
    // distance links (rest = captured pose) and bend limits
    this.links = DIST_LINKS.map(([a, c, s]) => ({ a: PI[a], b: PI[c], rest: this._dist(PI[a], PI[c]), stiff: s, min: 0, max: 0 }));
    const addLimit = (a, c, mn, mx, stiff = 0.35) => this.links.push({ a: PI[a], b: PI[c], rest: 0, stiff, min: mn, max: mx });
    const armL = this._dist(PI.shoulderL, PI.elbowL) + this._dist(PI.elbowL, PI.handL);
    const armR = this._dist(PI.shoulderR, PI.elbowR) + this._dist(PI.elbowR, PI.handR);
    const legL = this._dist(PI.pelvis, PI.kneeL) + this._dist(PI.kneeL, PI.footL);
    const legR = this._dist(PI.pelvis, PI.kneeR) + this._dist(PI.kneeR, PI.footR);
    addLimit('shoulderL', 'handL', armL * 0.42, 0, 0.45);
    addLimit('shoulderR', 'handR', armR * 0.42, 0, 0.45);
    addLimit('pelvis', 'footL', legL * 0.46, 0, 0.45);
    addLimit('pelvis', 'footR', legR * 0.46, 0, 0.45);
    addLimit('kneeL', 'kneeR', 0, this._dist(PI.kneeL, PI.kneeR) * 1.25, 0.4);
    addLimit('shoulderL', 'shoulderR', 0, this._dist(PI.shoulderL, PI.shoulderR) * 1.08, 0.5);
    addLimit('pelvis', 'head', 0, this._dist(PI.pelvis, PI.head) * 1.06, 0.5);
    // world solids near the body
    const bb = { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9, minZ: 1e9, maxZ: -1e9 };
    for (let i = 0; i < n; i++) {
      bb.minX = Math.min(bb.minX, this.p[i * 3]); bb.maxX = Math.max(bb.maxX, this.p[i * 3]);
      bb.minY = Math.min(bb.minY, this.p[i * 3 + 1]); bb.maxY = Math.max(bb.maxY, this.p[i * 3 + 1]);
      bb.minZ = Math.min(bb.minZ, this.p[i * 3 + 2]); bb.maxZ = Math.max(bb.maxZ, this.p[i * 3 + 2]);
    }
    const M = 1.6;
    this.solids = (opts.world ? opts.world.solids : []).filter((s) => s.enabled && s.maxX > bb.minX - M && s.minX < bb.maxX + M && s.maxZ > bb.minZ - M && s.minZ < bb.maxZ + M && s.maxY > bb.minY - 2.2 && s.minY < bb.maxY + M);
    this.t = 0; this.quiet = 0; this.done = false;
    this._buildBoneFrames();
    this.writeBack();
  }

  _dist(i, j) {
    const p = this.p; const dx = p[j * 3] - p[i * 3], dy = p[j * 3 + 1] - p[i * 3 + 1], dz = p[j * 3 + 2] - p[i * 3 + 2];
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  _buildBoneFrames() {
    // per bone: segment particle indices, rest direction and rest offset of the joint from particle a
    this.frames = [];
    for (const bn of this.char.bones) {
      const seg = BONE_SEG[bn.name]; if (!seg) { this.frames.push(null); continue; }
      const a = PI[seg[0]], c = PI[seg[1]];
      const pa = new THREE.Vector3(this.p[a * 3], this.p[a * 3 + 1], this.p[a * 3 + 2]);
      const pc = new THREE.Vector3(this.p[c * 3], this.p[c * 3 + 1], this.p[c * 3 + 2]);
      const dir0 = pc.clone().sub(pa); if (dir0.lengthSq() < 1e-10) dir0.set(0, 1, 0); dir0.normalize();
      const joint = this.restW[bn.name].clone();
      const off = joint.clone().sub(pa);
      this.frames.push({ a, c, dir0, off, parent: bn.parent && bn.parent.isBone ? this.char.bones.indexOf(bn.parent) : -1, name: bn.name });
    }
  }

  // Push particles out of nearby world boxes. When applyFriction is set (once per substep, on the
  // final collision pass so it sees the fully solved positions), any particle touching a surface — or within SKIN of it — loses its normal
  // velocity (no bounce) and keeps only a fraction of its tangential velocity, so a corpse sliding
  // on the ground comes to rest instead of gliding on forever.
  _collide(applyFriction) {
    const p = this.p, pr = this.prev, rad = this.rad, solids = this.solids, n = PARTS.length;
    for (let i = 0; i < n; i++) {
      const ix = i * 3, r = rad[i], R = applyFriction ? r + SKIN : r;
      for (let s = 0; s < solids.length; s++) {
        const b = solids[s];
        const px = p[ix], py = p[ix + 1], pz = p[ix + 2];
        if (px < b.minX - R || px > b.maxX + R || py < b.minY - R || py > b.maxY + R || pz < b.minZ - R || pz > b.maxZ + R) continue;
        const cx = Math.max(b.minX, Math.min(b.maxX, px)), cy = Math.max(b.minY, Math.min(b.maxY, py)), cz = Math.max(b.minZ, Math.min(b.maxZ, pz));
        let dx = px - cx, dy = py - cy, dz = pz - cz; let d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > R * R) continue;
        let nx, ny, nz, pen;
        if (d2 > 1e-10) {
          const d = Math.sqrt(d2); nx = dx / d; ny = dy / d; nz = dz / d; pen = r - d;
        } else {
          // centre is inside the box: push out along the nearest face
          const dxl = px - b.minX, dxr = b.maxX - px, dyl = py - b.minY, dyr = b.maxY - py, dzl = pz - b.minZ, dzr = b.maxZ - pz;
          const m = Math.min(dxl, dxr, dyl, dyr, dzl, dzr);
          nx = 0; ny = 0; nz = 0; pen = m + r;
          if (m === dxl) nx = -1; else if (m === dxr) nx = 1; else if (m === dyl) ny = -1; else if (m === dyr) ny = 1; else if (m === dzl) nz = -1; else nz = 1;
        }
        if (pen > 0) { p[ix] += nx * pen; p[ix + 1] += ny * pen; p[ix + 2] += nz * pen; }
        if (applyFriction) {
          const vx = p[ix] - pr[ix], vy = p[ix + 1] - pr[ix + 1], vz = p[ix + 2] - pr[ix + 2];
          const vn = vx * nx + vy * ny + vz * nz;
          // tangent = v - n * vn (normal motion is dropped: no bounce, no push-out velocity)
          const fr = Math.abs(ny) > 0.5 ? FRICTION : WALL_FRICTION;
          // new velocity = fr * (v - n * vn)  -> store it as (p - pr)
          pr[ix] = p[ix] - (vx - nx * vn) * fr; pr[ix + 1] = p[ix + 1] - (vy - ny * vn) * fr; pr[ix + 2] = p[ix + 2] - (vz - nz * vn) * fr;
        }
      }
    }
  }

  _solve() {
    const p = this.p, im = this.invM, links = this.links;
    for (let it = 0; it < ITER; it++) {
      for (let k = 0; k < links.length; k++) {
        const l = links[k], a = l.a * 3, b = l.b * 3;
        const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        let target = l.rest, k2 = l.stiff;
        if (l.min || l.max) {
          // limits are one-sided: a min-only link has no upper bound (max = 0 means "infinity")
          const lo = l.min || 0, hi = l.max || Infinity;
          if (d >= lo && d <= hi) continue;
          target = d < lo ? lo : hi; k2 *= 0.6;
        }
        const wa = im[l.a], wb = im[l.b], ws = wa + wb;
        const diff = (d - target) / d * k2 / ws;
        p[a] += dx * diff * wa; p[a + 1] += dy * diff * wa; p[a + 2] += dz * diff * wa;
        p[b] -= dx * diff * wb; p[b + 1] -= dy * diff * wb; p[b + 2] -= dz * diff * wb;
      }
      // plain push-out passes early, then a final pass that also applies contact friction to the
      // fully solved positions (doing it earlier would let later iterations re-add the velocity)
      if (it === 1 || it === 4 || it === ITER - 1) this._collide(it === ITER - 1);
    }
  }

  step(dt, world) {
    if (this.done) return false;
    this.t += dt;
    const n = PARTS.length, p = this.p, pr = this.prev;
    const sub = 2, h = Math.min(dt, 0.034) / sub;
    for (let s = 0; s < sub; s++) {
      const damp = Math.exp(-DAMPING * h);
      for (let i = 0; i < n; i++) {
        const ix = i * 3;
        for (let c = 0; c < 3; c++) {
          const v = (p[ix + c] - pr[ix + c]) * damp;
          pr[ix + c] = p[ix + c];
          p[ix + c] += v + (c === 1 ? -GRAVITY * h * h : 0);
        }
      }
      this._solve();
    }
    // settle detection: compare the particles with a slow-running average of their position.
    // A body that is only relaxing into its constraints (tiny jitter around a fixed point) stays
    // close to that average; a body that is still rolling, sliding or falling drifts away from it.
    if (!this._avg || this._avg.length !== p.length) { this._avg = Float32Array.from(p); this._last = new Float32Array(p.length); }
    let maxStep = 0, maxDev = 0;
    const k = Math.min(1, dt * 5);
    for (let i3 = 0; i3 < p.length; i3++) {
      const d = Math.abs(p[i3] - this._last[i3]); if (d > maxStep) maxStep = d;
      this._last[i3] = p[i3];
      this._avg[i3] += (p[i3] - this._avg[i3]) * k;
      const dev = Math.abs(p[i3] - this._avg[i3]); if (dev > maxDev) maxDev = dev;
    }
    const maxV = maxStep / Math.max(1e-3, dt);
    if (maxV < 0.5 && maxDev < 0.035) this.quiet += dt; else this.quiet = 0;
    if (this.quiet > 0.5) {
      // snap to the resting average so the corpse freezes in a clean pose
      for (let i3 = 0; i3 < p.length; i3++) p[i3] = this._avg[i3];
      this.done = true;
    } else if (this.t > 5.5) this.done = true;
    this.writeBack();
    return true;
  }

  writeBack() {
    const p = this.p, frames = this.frames, bones = this.char.bones, WM = this.WM;
    const worldM = this._worldM || (this._worldM = []);
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i]; const bn = bones[i];
      if (!f) {
        // twist helper bone (no particle pair): rest local offset and identity rotation, so the
        // skinned vertices follow the limb bone it is parented to
        worldM[i] = null;
        bn.position.copy(this.restLocalPos[i]); bn.quaternion.identity();
        continue;
      }
      const a = f.a * 3, c = f.c * 3;
      V1.set(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]);
      if (V1.lengthSq() < 1e-10) V1.copy(f.dir0); else V1.normalize();
      Q1.setFromUnitVectors(f.dir0, V1);
      V2.copy(f.off).applyQuaternion(Q1);
      V3.set(p[a] + V2.x, p[a + 1] + V2.y, p[a + 2] + V2.z);
      const W = WM[i].compose(V3, Q1, ONE);
      worldM[i] = W;
      // local = inv(parentWorld) * W ; parent root = mesh world
      const parentW = f.parent >= 0 && worldM[f.parent] ? M2.copy(worldM[f.parent]) : M2.copy(this.mesh.matrixWorld);
      M3.copy(parentW).invert().multiply(W);
      M3.decompose(bn.position, bn.quaternion, V1.set(1, 1, 1));
    }
  }
}
