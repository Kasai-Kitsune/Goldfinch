// Skinned humanoid characters built from GNM (Google's Body model) meshes, with procedural animation.
// Geometry comes from prebuilt GFCH assets (src/game/chars.js); each character gets its own
// 20-bone skeleton, weapon prop and animation state.
import * as THREE from 'three';
import { CHAR_MATERIALS, getCharAsset, loadChar, variantFor } from './chars.js';

const mix = (a, b, k) => a + (b - a) * k;

// right-arm pose used for aiming (Euler XYZ per bone) + torso twist; the weapon is oriented so
// that in this pose the barrel points straight along the character's +Z and the sights face up
const AIM_TWIST = 0.14 + 0.10;
const AIM_R = [-0.55, 0.15, 0.25];
const AIM_R_ELBOW = -1.75;

const gunMetal = new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.42, metalness: 0.65 });
const gunWood = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.7, metalness: 0.08 });
const gunDark = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.55, metalness: 0.35 });

function buildWeaponProp(wg, kind) {
  const off = new THREE.Group();
  off.position.set(0, 0.035, -0.045); // so the grip sits at the group origin
  wg.add(off);
  const add = (geo, mat, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; off.add(m); return m;
  };
  if (kind === 'sniper') {
    add(new THREE.BoxGeometry(0.05, 0.07, 0.95), gunMetal, 0, 0.02, 0.25);
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), gunMetal, 0, 0.085, 0.2, Math.PI / 2);
    add(new THREE.BoxGeometry(0.05, 0.1, 0.26), gunWood, 0, -0.02, -0.26);
  } else if (kind === 'pistol') {
    add(new THREE.BoxGeometry(0.04, 0.07, 0.22), gunMetal, 0, 0.035, 0.08);
    add(new THREE.BoxGeometry(0.035, 0.11, 0.055), gunDark, 0, -0.045, 0.0, -0.25);
  } else {
    add(new THREE.BoxGeometry(0.055, 0.09, 0.62), gunMetal, 0, 0.02, 0.2);
    add(new THREE.BoxGeometry(0.045, 0.17, 0.07), gunDark, 0, -0.09, 0.14, 0.3);
    add(new THREE.BoxGeometry(0.05, 0.08, 0.22), gunWood, 0, 0, -0.18);
  }
}

export class Character {
  constructor(kind = 'soldier', opts = {}) {
    this.kind = kind;
    this.opts = opts;
    this.variant = variantFor(kind, opts);
    this.userScale = opts.scale || 1;
    this.scale = this.userScale;
    this.height = 1.75;
    const g = new THREE.Group(); this.group = g;
    if (this.userScale !== 1) g.scale.setScalar(this.userScale);
    const rig = new THREE.Group(); g.add(rig); this.rig = rig;

    // ---- weapon prop (held in the right hand) ----
    this.weaponKind = opts.weaponKind ?? null;
    this.hasWeaponProp = kind !== 'scientist' && kind !== 'hostage' && kind !== 'voss' && kind !== 'player'
      && this.weaponKind !== null && this.weaponKind !== 'none';
    const wg = new THREE.Group(); this.weaponG = wg;
    wg.visible = this.hasWeaponProp;
    if (this.hasWeaponProp) buildWeaponProp(wg, this.weaponKind);

    // ---- skeleton / mesh ----
    this.bones = []; this.b = {}; this.mesh = null; this.asset = null;
    const asset = this.variant ? getCharAsset(this.variant) : null;
    if (asset) this._attach(asset);
    else if (this.variant) loadChar(this.variant).then((a) => { if (!this.mesh) this._attach(a); }).catch(() => { /* fallback below */ });

    // ---- animation state ----
    this.walkPhase = Math.random() * 6; this.aimPose = 0; this.cowerPose = 0; this.handsUp = 0; this.time = Math.random() * 10;
    this.deadT = 0; this.deadDir = 1; this.flinch = 0;
  }

  _attach(asset) {
    this.asset = asset; this.height = asset.height;
    this.scale = this.userScale * (asset.height / 1.75);
    const defs = asset.bones;
    // asset positions are rest-pose world coordinates; Three bones are parent-relative
    const bones = defs.map((b) => {
      const bn = new THREE.Bone(); bn.name = b.name;
      const p = b.parent >= 0 ? defs[b.parent].pos : [0, 0, 0];
      bn.position.set(b.pos[0] - p[0], b.pos[1] - p[1], b.pos[2] - p[2]);
      return bn;
    });
    defs.forEach((b, i) => { if (b.parent >= 0) bones[b.parent].add(bones[i]); });
    const mesh = new THREE.SkinnedMesh(asset.geo, CHAR_MATERIALS);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.add(bones[0]);
    mesh.bind(new THREE.Skeleton(bones));
    this.rig.add(mesh);
    this.mesh = mesh; this.bones = bones; this.b = {};
    bones.forEach((bn) => { this.b[bn.name] = bn; });
    // hold the weapon in the right hand: carried along the fingers when idle, levelled when aiming
    if (this.b.hand_R && this.b.elbow_R && this.hasWeaponProp) {
      const hand = defs.find((b) => b.name === 'hand_R').pos, elbow = defs.find((b) => b.name === 'elbow_R').pos;
      const gz = new THREE.Vector3(hand[0] - elbow[0], hand[1] - elbow[1], hand[2] - elbow[2]).normalize();
      const gy = new THREE.Vector3(0, 0, 1); gy.addScaledVector(gz, -gy.dot(gz)).normalize();
      const gx = new THREE.Vector3().crossVectors(gy, gz).normalize();
      this.weaponCarryQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(gx, gy, gz));
      const qTw = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, AIM_TWIST, 0));
      const qArm = new THREE.Quaternion().setFromEuler(new THREE.Euler(AIM_R[0], AIM_R[1], AIM_R[2]));
      const qElb = new THREE.Quaternion().setFromEuler(new THREE.Euler(AIM_R_ELBOW, 0, 0));
      this.weaponAimQ = qTw.multiply(qArm).multiply(qElb).invert();
      const wg = this.weaponG;
      wg.quaternion.copy(this.weaponCarryQ);
      wg.position.copy(gz).multiplyScalar(0.068).add(new THREE.Vector3(0.02, 0, 0.004));
      this.b.hand_R.add(wg);
    }
    this._applyPose(0, { moving: false, aiming: false });
  }

  setWeaponKind(kind) {
    if (this.weaponG) this.weaponG.visible = !!(this.hasWeaponProp && kind !== 'none' && kind !== null);
  }

  aimTo() { /* facing is handled by Enemy */ }

  // st: { moving, speed, aiming, aimPitch, cower, surrender, dead, look }
  animate(dt, st = {}) {
    if (!this.b.hips) { this.time += dt; return; }
    this._applyPose(dt, st);
  }

  _applyPose(dt, st) {
    const B = this.b, rig = this.rig;
    this.time += dt; const t = this.time;
    this.aimPose += ((st.aiming ? 1 : 0) - this.aimPose) * Math.min(1, dt * 9);
    this.cowerPose += ((st.cower || st.bound ? 1 : 0) - this.cowerPose) * Math.min(1, dt * 5);
    this.handsUp += ((st.surrender ? 1 : 0) - this.handsUp) * Math.min(1, dt * 7);
    this.flinch = Math.max(0, this.flinch - dt * 5);
    if (st.look !== undefined) this.lookOverride = st.look;

    // ---- dead: topple over and go limp ----
    if (st.dead) {
      this.deadT = Math.min(1, this.deadT + dt * 2.6);
      const k = 1 - Math.pow(1 - this.deadT, 3);
      const dir = this.deadDir || -1;
      rig.rotation.set(dir * k * (Math.PI / 2) * 0.94, 0, 0.09 * k * dir);
      rig.position.y = 0.135 * k;
      B.hips.rotation.set(0.04 * k, 0, 0);
      B.spine_1.rotation.set(-0.05 * k, 0, 0); B.spine_2.rotation.set(-0.08 * k, 0, 0); B.spine_3.rotation.set(-0.06 * k, 0, 0);
      B.neck.rotation.set(-0.14 * k, 0.1 * k * dir, 0); B.head.rotation.set(-0.1 * k, 0.15 * k * dir, 0);
      B.shoulder_L.rotation.set(0, 0, 0); B.shoulder_R.rotation.set(0, 0, 0);
      B.arm_L.rotation.set(-0.3 * k, 0, 0.55 * k); B.elbow_L.rotation.set(-0.38 * k, 0, 0);
      B.arm_R.rotation.set(-0.3 * k, 0, -0.55 * k); B.elbow_R.rotation.set(-0.38 * k, 0, 0);
      B.leg_L.rotation.set(-0.14 * k, 0, 0.10 * k); B.knee_L.rotation.x = 0.28 * k; B.foot_L.rotation.x = -0.1 * k;
      B.leg_R.rotation.set(-0.04 * k, 0, -0.12 * k); B.knee_R.rotation.x = 0.12 * k; B.foot_R.rotation.x = -0.06 * k;
      return;
    }

    const aim = this.aimPose, cower = this.cowerPose, up = this.handsUp, fl = this.flinch;
    const moving = !!st.moving && cower < 0.5;
    const spd = st.speed || 0;
    if (moving) this.walkPhase += dt * (3.4 + spd * 1.75);
    const s = Math.sin(this.walkPhase), c = Math.cos(this.walkPhase);
    const mv = moving ? 1 : 0;
    const amp = moving ? Math.min(0.62, 0.28 + spd * 0.10) * (1 - aim * 0.35) : 0;
    const pitch = st.aimPitch || 0;
    const look = this.lookOverride ?? Math.sin(t * 0.7) * 0.18;
    const bob = moving ? Math.abs(c) * 0.026 * (amp / 0.5) : Math.sin(t * 1.7) * 0.006;

    rig.rotation.set(0, 0, Math.sin(t * 1.3) * 0.01 + s * 0.03 * mv * (1 - aim));
    rig.position.y = bob - 0.30 * cower - 0.045 * aim;

    // ---- torso ----
    const breathe = Math.sin(t * 1.6) * 0.012;
    B.hips.rotation.set(-0.06 * cower - 0.03 * aim + 0.02 * mv, -s * 0.06 * mv * (1 - aim), 0);
    B.spine_1.rotation.set(0.03 + 0.075 * mv * (1 - aim * 0.5) - 0.06 * aim + 0.30 * cower - fl * 0.20, s * 0.05 * mv * (1 - aim), 0);
    B.spine_2.rotation.set(0.01 + breathe + 0.22 * cower - fl * 0.22 - pitch * 0.25 * aim, 0.14 * aim + s * 0.05 * mv * (1 - aim), 0);
    B.spine_3.rotation.set(0.18 * cower - fl * 0.10 - pitch * 0.20 * aim, 0.10 * aim, 0);
    B.neck.rotation.set(-0.16 * cower + pitch * 0.45 * aim + fl * 0.18 - 0.04, 0, 0);
    B.head.rotation.set(-0.20 * cower + pitch * 0.35 * aim - 0.03, look * (1 - aim) - 0.10 * aim, 0);

    // ---- legs ----
    let lHx = -s * amp, lKx = Math.max(0, c) * amp * 1.35;
    let rHx = s * amp, rKx = Math.max(0, -c) * amp * 1.35;
    lHx = mix(lHx, -0.10, aim); lKx = mix(lKx, 0.20, aim);
    rHx = mix(rHx, 0.05, aim); rKx = mix(rKx, 0.16, aim);
    lHx = mix(lHx, -0.95, cower); lKx = mix(lKx, 1.55, cower);
    rHx = mix(rHx, -0.85, cower); rKx = mix(rKx, 1.45, cower);
    B.leg_L.rotation.set(lHx, 0, 0.05 + 0.10 * cower); B.knee_L.rotation.x = lKx; B.foot_L.rotation.x = -(lHx + lKx) * 0.42 - 0.03;
    B.leg_R.rotation.set(rHx, 0, -0.05 - 0.10 * cower); B.knee_R.rotation.x = rKx; B.foot_R.rotation.x = -(rHx + rKx) * 0.42 - 0.03;

    // ---- arms ----
    const swing = moving ? s * amp * 0.42 * (1 - aim) : 0;
    // left arm: swings with the right leg; supports the fore-end when aiming; shields the head when cowering
    let lAx = 0.04 - swing, lAy = 0, lAz = 0.07, lEx = -0.28;
    lAx = mix(lAx, -1.45 - pitch * 0.75, aim); lAy = mix(lAy, 0.0, aim); lAz = mix(lAz, -0.82, aim); lEx = mix(lEx, -0.20, aim);
    lAx = mix(lAx, -2.30, cower); lAy = mix(lAy, -0.15, cower); lAz = mix(lAz, -0.42, cower); lEx = mix(lEx, -1.85, cower);
    lAx = mix(lAx, -2.62, up); lAy = mix(lAy, 0.0, up); lAz = mix(lAz, 0.22, up); lEx = mix(lEx, -0.42, up);
    B.arm_L.rotation.set(lAx, lAy, lAz); B.elbow_L.rotation.set(lEx, 0, 0);
    // right arm: swings with the left leg; holds the weapon; lowered when surrendering
    let rAx = 0.04 + swing, rAy = 0, rAz = -0.07, rEx = -0.28;
    rAx = mix(rAx, AIM_R[0] - pitch * 0.60, aim); rAy = mix(rAy, AIM_R[1], aim); rAz = mix(rAz, AIM_R[2], aim); rEx = mix(rEx, AIM_R_ELBOW - pitch * 0.30, aim);
    rAx = mix(rAx, -2.15, cower); rAy = mix(rAy, 0.10, cower); rAz = mix(rAz, 0.50, cower); rEx = mix(rEx, -1.80, cower);
    rAx = mix(rAx, -0.42, up); rAy = mix(rAy, 0.0, up); rAz = mix(rAz, -0.10, up); rEx = mix(rEx, -0.22, up);
    B.arm_R.rotation.set(rAx, rAy, rAz); B.elbow_R.rotation.set(rEx, 0, 0);
    B.hand_L.rotation.set(0, 0, 0); B.hand_R.rotation.set(0, 0, 0);
    if (this.weaponAimQ && this.hasWeaponProp) this.weaponG.quaternion.slerpQuaternions(this.weaponCarryQ, this.weaponAimQ, aim);
    B.shoulder_L.rotation.set(0, 0, fl * 0.20); B.shoulder_R.rotation.set(0, 0, -fl * 0.20);
  }

  dispose() { /* geometry and materials are shared; removing the group is enough */ }
}
