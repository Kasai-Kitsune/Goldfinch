// Skinned humanoid characters (GNM bodies, GFCH assets in src/game/chars.js) on the 25-bone
// game rig ("rig v2", world-aligned rest rotations), animated procedurally:
//   - locomotion: distance-driven gait phase with two-bone IK legs whose planted feet stay
//     fixed on the ground (no sliding/floating), pelvis drop/bob derived from the stride;
//   - aiming: two-bone IK arms holding the weapon prop, with elbows solved to a pole;
//   - cower / surrender / flinch poses, weapon carry + aim transforms;
//   - Google GNM swing-twist helper bones (every mesh carries 24 after the 25 game bones): the upper arms
//     and thighs give up their self-twist and the helpers carry 25/50/75 % of it along the limb;
//   - death hands off to the verlet ragdoll (src/game/ragdoll.js).
import * as THREE from 'three';
import { CHAR_MATERIALS, getCharAsset, loadChar, variantFor } from './chars.js';
import { Ragdoll } from './ragdoll.js';
import { buildPropModel } from './weapons.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Enemy / NPC weapon prop: the same chamfered models the player sees, from weapons.js.
function buildWeaponProp(wg, kind, gunId) {
  const off = new THREE.Group();
  off.position.set(0, 0.035, -0.045); // so the grip sits at the group origin
  wg.add(off);
  const id = gunId || (kind === 'sniper' ? 'sniper' : kind === 'pistol' ? 'dd44' : kind === 'smg' ? 'zmg' : 'kf7');
  off.add(buildPropModel(id));
}

// rig v2 bone order (see tools/gnm/rig25.py); every asset carries these 25 bones (+ 24 twist helpers)
const BONE_NAMES = [
  'root', 'hips', 'spine', 'chest', 'upperChest', 'neck', 'head',
  'clavicleL', 'upperArmL', 'forearmL', 'handL', 'fingersL',
  'clavicleR', 'upperArmR', 'forearmR', 'handR', 'fingersR',
  'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR',
];
const PARENT = {
  root: null, hips: 'root', spine: 'hips', chest: 'spine', upperChest: 'chest', neck: 'upperChest', head: 'neck',
  clavicleL: 'upperChest', upperArmL: 'clavicleL', forearmL: 'upperArmL', handL: 'forearmL', fingersL: 'handL',
  clavicleR: 'upperChest', upperArmR: 'clavicleR', forearmR: 'upperArmR', handR: 'forearmR', fingersR: 'handR',
  thighL: 'hips', shinL: 'thighL', footL: 'shinL', toeL: 'footL',
  thighR: 'hips', shinR: 'thighR', footR: 'shinR', toeR: 'footR',
};
// swing-twist rig tables (Google GNM deformation rig, used when an asset carries a twist block):
// limb bones whose self-twist is removed, the child joint that keeps its world rotation, and the
// child joint that defines the bone axis a twist helper turns about.
const TWIST_CHILD = { upperArmL: 'forearmL', upperArmR: 'forearmR', thighL: 'shinL', thighR: 'shinR' };
const TWIST_AXIS_CHILD = {
  upperArmL: 'forearmL', upperArmR: 'forearmR', forearmL: 'handL', forearmR: 'handR',
  thighL: 'shinL', thighR: 'shinR', shinL: 'footL', shinR: 'footR',
};

const ZERO = new THREE.Vector3();
const TV1 = new THREE.Vector3(), TV2 = new THREE.Vector3(), TV3 = new THREE.Vector3(), TV4 = new THREE.Vector3();
const TQ1 = new THREE.Quaternion(), TQ2 = new THREE.Quaternion(), TQ3 = new THREE.Quaternion(), TQ4 = new THREE.Quaternion();
const TM1 = new THREE.Matrix4(), TM2 = new THREE.Matrix4(), TSC = new THREE.Vector3(1, 1, 1);
const TE = new THREE.Euler();
const TK1 = new THREE.Vector3(), TK2 = new THREE.Vector3(), TK4 = new THREE.Vector3();
const TQ5 = new THREE.Quaternion();
const KNEE = [new THREE.Vector3(), new THREE.Vector3()], AIM_ELB = [new THREE.Vector3(), new THREE.Vector3()];
const HOLD_LU = new THREE.Quaternion(), HOLD_LF = new THREE.Quaternion(), HOLD_RU = new THREE.Quaternion(), HOLD_RF = new THREE.Quaternion();

function qFromEuler(x, y, z, out = new THREE.Quaternion()) { return out.setFromEuler(TE.set(x, y, z, 'XYZ')); }

// twist of a world rotation about a unit axis: 2 * atan2(v . axis, w) on the canonical quaternion
function twistAngle(quat, axis) {
  let w = quat.w, x = quat.x, y = quat.y, z = quat.z;
  if (w < 0) { w = -w; x = -x; y = -y; z = -z; }
  return 2 * Math.atan2(x * axis.x + y * axis.y + z * axis.z, w);
}

// two-bone IK: root -> target with the middle joint pushed toward pole. Writes the middle joint to outMid.
function solveTwoBone(root, target, l1, l2, pole, outMid) {
  TV4.subVectors(target, root);
  let d = TV4.length();
  if (d < 1e-6) { TV4.set(0, -1, 0); d = 1e-6; }
  const dir = TV4.multiplyScalar(1 / d).clone();
  d = clamp(d, Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.999);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  TV4.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (TV4.lengthSq() < 1e-8) TV4.set(0, 0, 1).addScaledVector(dir, -dir.z);
  TV4.normalize();
  outMid.copy(root).addScaledVector(dir, a).addScaledVector(TV4, h);
  return outMid;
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
    this.gunId = opts.gunId ?? null;
    this.hasWeaponProp = kind !== 'scientist' && kind !== 'hostage' && kind !== 'voss' && kind !== 'player'
      && this.weaponKind !== null && this.weaponKind !== 'none';
    const wg = new THREE.Group(); this.weaponG = wg;
    wg.visible = this.hasWeaponProp;
    if (this.hasWeaponProp) buildWeaponProp(wg, this.weaponKind, this.gunId);

    // ---- skeleton / mesh ----
    this.bones = []; this.b = {}; this.mesh = null; this.asset = null; this.boneNames = BONE_NAMES; this.twist = null;
    this._q = {}; this._fw = {}; this._fp = {};
    for (const n of BONE_NAMES) { this._q[n] = new THREE.Quaternion(); this._fw[n] = new THREE.Quaternion(); this._fp[n] = new THREE.Vector3(); }
    const asset = this.variant ? getCharAsset(this.variant) : null;
    if (asset) this._attach(asset);
    else if (this.variant) loadChar(this.variant).then((a) => { if (!this.mesh) this._attach(a); }).catch(() => { /* no mesh */ });

    // ---- animation state ----
    this.walkPhase = Math.random(); this.aimPose = 0; this.cowerPose = 0; this.handsUp = 0; this.time = Math.random() * 10;
    this.moveK = 0; this.speedCur = 0; this.deadT = 0; this.deadDir = 1; this.flinch = 0; this.lookOverride = undefined; this._dropCur = 0;
    this.ragdoll = null; this.ragdollDone = false;
  }

  _attach(asset) {
    this.asset = asset; this.height = asset.height;
    this.scale = this.userScale * (asset.height / 1.75);
    const defs = asset.bones;
    const rest = {};
    for (const b of defs) rest[b.name] = new THREE.Vector3(b.pos[0], b.pos[1], b.pos[2]);
    // The 25 game bones of rig v2 keep the hierarchy of PARENT above (clavicles under upperChest,
    // as in the GNM rig); extra helper bones (every mesh adds Google's 24 limb twist
    // helpers) are appended in asset order and parented through the asset's own parent index.
    const names = BONE_NAMES.concat(defs.slice(BONE_NAMES.length).map((b) => b.name));
    this.restP = names.map((n) => (rest[n] || new THREE.Vector3()).clone());
    this.restIndex = {}; names.forEach((n, i) => { this.restIndex[n] = i; });
    const parentOf = (i) => (i < BONE_NAMES.length ? (PARENT[BONE_NAMES[i]] ? this.restIndex[PARENT[BONE_NAMES[i]]] : -1) : (defs[i] ? defs[i].parent : -1));
    const restLocal = names.map((n, i) => {
      const p = this.restP[i]; const par = parentOf(i); const pp = par >= 0 ? this.restP[par] : ZERO;
      return new THREE.Vector3(p.x - pp.x, p.y - pp.y, p.z - pp.z);
    });
    this.restLocal = restLocal;
    // Three bones: local rest offsets; rest rotations are identity so bone quaternions are pose deltas
    const boneByName = {};
    const bones = names.map((n, i) => {
      const bn = new THREE.Bone(); bn.name = n; bn.position.copy(restLocal[i]);
      boneByName[n] = bn; return bn;
    });
    names.forEach((n, i) => { const par = parentOf(i); if (par >= 0) bones[par].add(bones[i]); });
    const inverses = this.restP.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
    const mesh = new THREE.SkinnedMesh(asset.geo, CHAR_MATERIALS);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.add(bones[0]);
    mesh.bind(new THREE.Skeleton(bones, inverses));
    this.rig.add(mesh);
    this.mesh = mesh; this.bones = bones; this.b = boneByName; this.boneNames = names;
    if (this.hasWeaponProp) { this.weaponG.position.set(0, 0, 0); boneByName.handR.add(this.weaponG); }
    this._q = {}; this._fw = {}; this._fp = {};
    for (const n of names) { this._q[n] = new THREE.Quaternion(); this._fw[n] = new THREE.Quaternion(); this._fp[n] = new THREE.Vector3(); }
    // swing-twist rig: helper bones carry a fraction of the driver's twist about the limb axis
    this.twist = null;
    const tw = asset.twist;
    if (tw && tw.helpers && tw.helpers.length) {
      const axes = {};
      const axisFor = (follow) => {
        const child = TWIST_AXIS_CHILD[follow];
        if (axes[follow] === undefined && child && this.restIndex[child] !== undefined && this.restIndex[follow] !== undefined) {
          axes[follow] = this.restP[this.restIndex[child]].clone().sub(this.restP[this.restIndex[follow]]).normalize();
        }
        return axes[follow];
      };
      const helpers = [];
      for (const h of tw.helpers) {
        const axis = axisFor(h.follow);
        if (!axis || this.restIndex[h.bone] === undefined || this.restIndex[h.driver] === undefined) continue;
        helpers.push({ name: h.bone, driver: h.driver, axis, fraction: h.fraction });
      }
      const untwist = [];
      for (const b of (tw.untwist || [])) {
        const axis = axisFor(b), child = TWIST_CHILD[b];
        if (axis && child && this.restIndex[b] !== undefined && this.restIndex[child] !== undefined) untwist.push({ name: b, child, axis });
      }
      if (helpers.length) this.twist = { helpers, untwist };
    }

    // ---- body metrics for the gait / IK (asset units) ----
    const R = (n) => rest[n] || new THREE.Vector3(0, 0, 0);
    this.hipH = R('thighL').y;                       // hip joint height at rest
    this.ankleH = R('footL').y;                      // ankle joint height at rest
    this.legL1 = R('shinL').distanceTo(R('thighL'));
    this.legL2 = R('footL').distanceTo(R('shinL'));
    this.armL1 = R('forearmL').distanceTo(R('upperArmL'));
    this.armL2 = R('handL').distanceTo(R('forearmL'));
    this.stanceX = Math.abs(R('thighL').x) + 0.035;
    this.footSplay = Math.atan2(R('toeL').x - R('footL').x, Math.max(0.05, R('toeL').z - R('footL').z));
    // weapon carry orientation: barrel (+Z) along the fingers direction at rest
    const fingDir = R('fingersR').clone().sub(R('handR')); if (fingDir.lengthSq() < 1e-8) fingDir.set(-0.3, -0.8, 0.5); fingDir.normalize();
    this.carryQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), fingDir);
    // aiming anchors
    this.aimY = R('upperChest').y;
    this.shR = R('upperArmR').clone(); this.shL = R('upperArmL').clone();
    this.armSpan = (this.armL1 + this.armL2) || 0.48;
    // thigh rest directions for homogeneous quaternion solves
    this.thighDir = R('shinL').clone().sub(R('thighL')).normalize();
    this.thighDirR = R('shinR').clone().sub(R('thighR')).normalize();
    this.shinDir = R('footL').clone().sub(R('shinL')).normalize();
    this.shinDirR = R('footR').clone().sub(R('shinR')).normalize();
    this.uarmDirL = R('forearmL').clone().sub(R('upperArmL')).normalize();
    this.uarmDirR = R('forearmR').clone().sub(R('upperArmR')).normalize();
    this.farmDirL = R('handL').clone().sub(R('forearmL')).normalize();
    this.farmDirR = R('handR').clone().sub(R('forearmR')).normalize();
    for (const n of BONE_NAMES) { this._q[n].identity(); }
    this._applyPose(0, { moving: false, aiming: false });
    this._writeBones();
  }

  setWeaponKind(kind) {
    if (this.weaponG) this.weaponG.visible = !!(this.hasWeaponProp && kind !== 'none' && kind !== null);
  }

  aimTo() { /* facing is handled by Enemy */ }

  // st: { moving, speed, aiming, aimPitch, cower, bound, surrender, look }
  animate(dt, st = {}) {
    if (!this.b.hips || this.ragdoll) { this.time += dt; return; }
    this._applyPose(dt, st);
    this._writeBones();
  }

  // ---------- pose solve (rig-local space; all quaternions are deltas from the rest pose) ----------
  _applyPose(dt, st) {
    const q = this._q, R = this.restP, RP = this.restIndex, t = (this.time += dt);
    const kAim = Math.min(1, dt * 9), kCower = Math.min(1, dt * 6), kUp = Math.min(1, dt * 8);
    this.aimPose += ((st.aiming ? 1 : 0) - this.aimPose) * kAim;
    this.cowerPose += ((st.cower || st.bound ? 1 : 0) - this.cowerPose) * kCower;
    this.handsUp += ((st.surrender ? 1 : 0) - this.handsUp) * kUp;
    this.flinch = Math.max(0, this.flinch - dt * 5);
    if (st.look !== undefined) this.lookOverride = st.look;
    const aim = this.aimPose, cower = this.cowerPose, up = this.handsUp, fl = this.flinch;

    // ---- locomotion state ----
    const moving = !!st.moving && !(st.cower || st.bound) && up < 0.5;
    const targetSpeed = moving ? Math.max(0.6, st.speed || 2) : 0;
    this.speedCur += (targetSpeed - this.speedCur) * Math.min(1, dt * 8);
    this.moveK += ((moving ? 1 : 0) - this.moveK) * Math.min(1, dt * 9);
    const v = this.speedCur, mv = this.moveK * (1 - up);
    const stepLen = clamp(0.42 + 0.14 * v, 0.5, 0.9);      // one step (front-to-back) in metres
    const S = stepLen * 2;                                  // full cycle distance
    if (moving && dt > 0) this.walkPhase = (this.walkPhase + (v / S) * dt) % 1;
    else if (this.moveK < 0.03) this.walkPhase = 0;
    const ph = this.walkPhase;                              // 0..1: left foot lands at 0, right foot at 0.5
    const s2 = Math.sin(ph * Math.PI * 2);

    for (const n of this.boneNames) q[n].identity();

    // ---- torso ----
    const aimPitch = clamp(st.aimPitch || 0, -1.1, 1.1);
    const swing = s2 * mv;
    const pelvisYaw = 0.085 * swing * (1 - aim * 0.6);
    const lean = 0.035 * mv + 0.05 * aim;
    qFromEuler(-0.025 * aim - 0.05 * cower + 0.015 * mv, pelvisYaw, 0.02 * s2 * mv, q.hips);
    qFromEuler(0.05 * mv * (1 - aim * 0.4) + 0.17 * cower - fl * 0.22 + 0.02, -pelvisYaw * 0.5 + 0.04 * aim, 0, q.spine);
    qFromEuler(0.015 + Math.sin(t * 1.7) * 0.012 + 0.16 * cower - fl * 0.22 + aimPitch * 0.10 * aim + lean * 0.3, -pelvisYaw * 0.6 + 0.10 * aim, 0, q.chest);
    qFromEuler(0.08 * cower + aimPitch * 0.08 * aim + lean * 0.2, 0.07 * aim, 0, q.upperChest);
    const look = this.lookOverride ?? Math.sin(t * 0.7) * 0.16;
    qFromEuler(-0.14 * cower - aimPitch * 0.45 * aim - 0.03, look * 0.45 * (1 - aim * 0.5), 0, q.neck);
    qFromEuler(-0.22 * cower - aimPitch * 0.40 * aim - 0.02 + 0.05 * up, look * 0.55 * (1 - aim * 0.6) - 0.07 * aim, 0.05 * up, q.head);

    // ---- pelvis drop from the stride (so the legs always reach the ground) ----
    const legReach = this.legL1 + this.legL2;
    const hx = Math.max(0, this.stanceX - Math.abs(R[RP.thighL].x));
    const horiz = Math.hypot(stepLen * 0.5 + 0.015, hx);
    const dropWalk = 0.03 + Math.max(0, legReach - Math.sqrt(Math.max(0.04, (legReach * 0.985) ** 2 - horiz * horiz)));
    const dropIdle = 0.03 + 0.022 * aim + 0.004 * Math.sin(t * 1.7);
    const bob = 0.022 * mv * (0.5 + 0.5 * Math.cos(4 * Math.PI * (ph - 0.25)));
    let drop = mix(dropIdle, dropWalk - bob, mv);
    drop = mix(drop, legReach - 0.30, cower);                 // deep crouch for the cower pose
    drop = mix(drop, 0.028, up);
    this._dropCur = drop;
    this._fkChain(['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'clavicleL', 'clavicleR', 'upperArmL', 'upperArmR', 'thighL', 'thighR'], -drop);
    const fp = this._fp, fw = this._fw;

    // ---- legs: two-bone IK to ground targets ----
    for (const S1 of ['L', 'R']) {
      const isL = S1 === 'L';
      const sign = isL ? 1 : -1;
      const p = (((ph + (isL ? 0 : 0.5)) % 1) + 1) % 1;
      let z = 0, lift = 0, pitch = 0, toeBend = 0;
      if (p < 0.5) {
        // stance: the planted foot travels backwards at exactly the body speed
        const u = p / 0.5;
        z = stepLen * (0.5 - u);
        pitch = -0.16 * (1 - smooth(0, 0.16, u)) + 0.42 * smooth(0.62, 1, u);
        toeBend = -Math.max(0, pitch) * 0.92;
      } else {
        // swing: lift and carry the foot forward
        const u = (p - 0.5) / 0.5;
        const su = u * u * (3 - 2 * u);
        z = stepLen * (-0.5 + su);
        lift = (0.07 + 0.022 * v) * Math.pow(Math.sin(Math.PI * u), 0.85);
        pitch = mix(0.42, -0.16, smooth(0, 0.85, u));
        toeBend = -Math.max(0, pitch) * 0.5;
      }
      const ankle = TK1.set(sign * this.stanceX, this.ankleH + lift * mv, (z + 0.01) * mv);
      const hip = fp['thigh' + S1];
      const knee = solveTwoBone(hip, ankle, this.legL1, this.legL2, TK4.set(sign * 0.10, 0, 1).normalize(), KNEE[isL ? 0 : 1]);
      TV3.copy(knee).sub(hip).normalize();
      TQ1.setFromUnitVectors(isL ? this.thighDir : this.thighDirR, TV3);
      q['thigh' + S1].copy(fw.hips).invert().multiply(TQ1);
      TV3.copy(ankle).sub(knee).normalize();
      TQ2.setFromUnitVectors(isL ? this.shinDir : this.shinDirR, TV3);
      q['shin' + S1].copy(TQ1).invert().multiply(TQ2);
      // the foot stays flat on the ground; pitch rolls it through heel strike and toe-off
      qFromEuler(pitch * mv, sign * (0.07 + this.footSplay * 0.5), 0, TQ3);
      q['foot' + S1].copy(TQ2).invert().multiply(TQ3);
      q['toe' + S1].copy(qFromEuler(toeBend * mv, 0, 0, TQ4));
    }

    // ---- arms ----
    // hold pose (FK): arms hang and swing opposite to the legs; the right arm swings less with a weapon
    const swL = 0.42 * swing, swR = (this.hasWeaponProp ? 0.22 : 0.34) * swing;
    qFromEuler(-swL - 0.02, 0, 0.055, HOLD_LU);
    qFromEuler(-0.24 - 0.10 * mv - 0.16 * Math.max(0, s2 * mv), 0, 0, HOLD_LF);
    qFromEuler(swR - 0.02, 0, -0.055, HOLD_RU);
    qFromEuler(-0.24 - 0.10 * mv - 0.16 * Math.max(0, -s2 * mv), 0, 0, HOLD_RF);
    let aimT_R = null;
    if (aim > 0.01) {
      // two-handed aim: both hands hold the weapon in front of the chest, elbows solved to poles
      const anchor = TK1.set(this.shR.x + 0.085, this.aimY - 0.015 + aimPitch * 0.13, this.shR.z + 0.36 + aimPitch * 0.02);
      const TR = aimT_R = anchor.sub(R[RP.upperArmR]).applyQuaternion(fw.upperChest).add(fp.upperArmR).clone();
      const elbR = solveTwoBone(fp.upperArmR, TR, this.armL1, this.armL2, TK4.set(-0.55, -1, -0.15).normalize(), AIM_ELB[0]);
      TQ1.setFromUnitVectors(this.uarmDirR, TV3.copy(elbR).sub(fp.upperArmR).normalize());
      TQ2.setFromUnitVectors(this.farmDirR, TV3.copy(TR).sub(elbR).normalize());
      const TL = TK2.copy(TR).add(TV3.set(0.075, -0.035, 0.115).applyQuaternion(fw.upperChest));
      const elbL = solveTwoBone(fp.upperArmL, TL, this.armL1, this.armL2, TK4.set(0.60, -1, -0.2).normalize(), AIM_ELB[1]);
      TQ3.setFromUnitVectors(this.uarmDirL, TV4.copy(elbL).sub(fp.upperArmL).normalize());
      TQ4.setFromUnitVectors(this.farmDirL, TV4.copy(TL).sub(elbL).normalize());
      // local = inv(parent world rot) * world rot
      TQ1.premultiply(TQ5.copy(fw.clavicleR).invert()); TQ2.premultiply(TQ5.copy(TQ1).invert());
      TQ3.premultiply(TQ5.copy(fw.clavicleL).invert()); TQ4.premultiply(TQ5.copy(TQ3).invert());
      q.upperArmR.copy(HOLD_RU).slerp(TQ1, aim); q.forearmR.copy(HOLD_RF).slerp(TQ2, aim);
      q.upperArmL.copy(HOLD_LU).slerp(TQ3, aim); q.forearmL.copy(HOLD_LF).slerp(TQ4, aim);
    } else {
      q.upperArmL.copy(HOLD_LU); q.forearmL.copy(HOLD_LF); q.upperArmR.copy(HOLD_RU); q.forearmR.copy(HOLD_RF);
    }

    // cower: crouched low, hands shielding the head (elbows out)
    if (cower > 0.01) {
      q.upperArmL.slerp(qFromEuler(-2.30, 0.12, 0.62, TQ1), cower); q.forearmL.slerp(qFromEuler(-1.95, 0, 0, TQ2), cower);
      q.upperArmR.slerp(qFromEuler(-2.30, -0.12, -0.62, TQ1), cower); q.forearmR.slerp(qFromEuler(-1.95, 0, 0, TQ2), cower);
    }
    // surrender: both arms straight up overhead (used only by the surrender state)
    if (up > 0.01) {
      q.upperArmL.slerp(qFromEuler(-3.06, 0, 0.05, TQ1), up); q.forearmL.slerp(qFromEuler(-0.03, 0, 0, TQ2), up);
      q.upperArmR.slerp(qFromEuler(-3.06, 0, -0.05, TQ1), up); q.forearmR.slerp(qFromEuler(-0.03, 0, 0, TQ2), up);
    }
    // flinch: shoulders shrug up
    q.clavicleL.setFromAxisAngle(TV1.set(0, 0, 1), fl * 0.22);
    q.clavicleR.setFromAxisAngle(TV1.set(0, 0, 1), -fl * 0.22);

    // ---- weapon prop (child of handR): carry transform in hand space, blended toward the aim transform ----
    if (this.hasWeaponProp && this.mesh) {
      this._fkAll();
      if (!aimT_R) {
        const anchor = TK1.set(this.shR.x + 0.085, this.aimY - 0.015 + aimPitch * 0.13, this.shR.z + 0.36 + aimPitch * 0.02);
        aimT_R = anchor.sub(R[RP.upperArmR]).applyQuaternion(fw.upperChest).add(fp.upperArmR).clone();
      }
      qFromEuler(-aimPitch * 0.85, -0.05, 0, TQ2).premultiply(fw.upperChest);       // gun orientation (rig space)
      TM1.compose(fp.handR, fw.handR, TSC).invert();                                 // rig space -> hand space
      TV3.copy(aimT_R).applyMatrix4(TM1); TQ3.copy(fw.handR).invert().multiply(TQ2); // aim position / rotation in hand space
      const w = this.weaponG;
      w.position.copy(TV3).multiplyScalar(aim);
      w.quaternion.copy(this.carryQ).slerp(TQ3, aim);
    }

    // ---- swing-twist rig (assets with helper bones): helpers carry the twist fractions ----
    if (this.twist) { this._fkAll(); this._applyTwist(); }
  }

  // Google GNM swing-twist rig: remove the self-twist of the upper arms / thighs while keeping
  // the child joints' world rotations, then turn each helper bone (a child of the limb bone) by
  // its fraction of the driver joint's world twist about the limb axis.
  _applyTwist() {
    const q = this._q, fw = this._fw, tw = this.twist;
    for (let i = 0; i < tw.untwist.length; i++) {
      const u = tw.untwist[i];
      const ang = twistAngle(fw[u.name], u.axis);
      if (Math.abs(ang) < 1e-6) continue;
      q[u.name].multiply(TQ1.setFromAxisAngle(u.axis, -ang));       // limb bone: pure swing
      q[u.child].premultiply(TQ2.setFromAxisAngle(u.axis, ang));    // child keeps its world rotation
    }
    for (let i = 0; i < tw.helpers.length; i++) {
      const h = tw.helpers[i];
      q[h.name].setFromAxisAngle(h.axis, twistAngle(fw[h.driver], h.axis) * h.fraction);
    }
  }

  // forwards kinematics of the torso chain: rig-local joint positions (fp) and rotations (fw)
  _fkChain(names, drop) {
    const fp = this._fp, fw = this._fw, q = this._q, RL = this.restLocal;
    const RP = this.restIndex;
    // root at the hips local offset (lowered by drop)
    fp.root.set(0, 0, 0); fw.root.identity();
    for (const n of names) {
      const p = PARENT[n];
      if (n === 'hips') {
        fp.hips.set(RL[RP.hips].x, RL[RP.hips].y + (drop || 0), RL[RP.hips].z);
        fw.hips.copy(q.hips);
      } else {
        fw[n].copy(fw[p]).multiply(q[n]);
        fp[n].copy(fp[p]).add(TV1.copy(RL[RP[n]]).applyQuaternion(fw[p]));
      }
    }
  }

  _fkAll() {
    const order = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'clavicleL', 'upperArmL', 'forearmL', 'handL', 'fingersL',
      'clavicleR', 'upperArmR', 'forearmR', 'handR', 'fingersR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR'];
    const fp = this._fp, fw = this._fw, q = this._q, RL = this.restLocal, RP = this.restIndex;
    for (const n of order) {
      const p = PARENT[n];
      if (n === 'hips') { fw.hips.copy(q.hips); continue; }
      fw[n].copy(fw[p]).multiply(q[n]);
      fp[n].copy(fp[p]).add(TV1.copy(RL[RP[n]]).applyQuaternion(fw[p]));
    }
  }

  _writeBones() {
    const q = this._q, RL = this.restLocal, RB = this.restIndex.hips;
    for (let i = 0; i < this.bones.length; i++) {
      const bn = this.bones[i], n = this.boneNames[i];
      bn.quaternion.copy(q[n]);
      if (n === 'hips') { bn.position.copy(RL[i]); bn.position.y -= (this._dropCur || 0); }
    }
  }

  // ---------- death: hand the current pose to the ragdoll ----------
  startRagdoll(info = {}, world = null) {
    if (!this.b.hips || this.ragdoll) return null;
    try {
      this.ragdoll = new Ragdoll(this, {
        world, vel: info.vel || ZERO, dir: info.dir || null, strength: info.strength ?? 2.1, part: info.part || 'torso', up: info.up ?? 0.3,
      });
    } catch (e) { console.warn('[character] ragdoll failed', e); this.ragdoll = null; }
    return this.ragdoll;
  }

  // returns true while the body is still settling
  updateDead(dt, world) {
    if (!this.ragdoll) return false;
    if (this.ragdollDone) return false;
    const active = this.ragdoll.step(dt, world);
    if (!active) this.ragdollDone = true;
    return active;
  }

  dispose() { this.ragdoll = null; }
}
