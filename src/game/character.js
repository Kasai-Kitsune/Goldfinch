// Procedural low-poly humanoid characters with simple articulated animation.
import * as THREE from 'three';

const matCache = new Map();
function M(color, rough = 0.85, metal = 0.05) {
  const k = `${color}|${rough}|${metal}`;
  if (!matCache.has(k)) { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); m.userData.shared = true; matCache.set(k, m); }
  return matCache.get(k);
}
const SKIN = 0xc79a7a, SKIN2 = 0xa9795c, BOOT = 0x17181a, GLOVE = 0x231f1c;

export const PALETTES = {
  soldier:  { coat: 0x59603f, pants: 0x3d442f, hat: 0x666a4c, fur: 0x8a8472, accent: 0x8f2c24, belt: 0x2c2a22, skin: SKIN },
  officer:  { coat: 0x3f4d60, pants: 0x252b35, hat: 0x2b3646, fur: 0x1d232c, accent: 0xb33024, belt: 0x1a1c20, skin: SKIN, gold: 0xd6a83c },
  heavy:    { coat: 0x2b3035, pants: 0x22262a, hat: 0x30363b, fur: 0x1c2024, accent: 0x8f2c24, belt: 0x151719, skin: SKIN, armor: 0x3d454c },
  crew:     { coat: 0x27384c, pants: 0x1f2a38, hat: 0x1e2530, fur: 0x151a22, accent: 0x9a8a3a, belt: 0x14171c, skin: SKIN },
  merc:     { coat: 0x7a6c4c, pants: 0x4c5038, hat: 0x8c2a22, fur: 0x2a2a24, accent: 0x2f3a2a, belt: 0x33291c, skin: SKIN2 },
  scientist:{ coat: 0xdfe3e5, pants: 0x5c636b, hat: 0x3a2c22, fur: 0x3a2c22, accent: 0x6e7a86, belt: 0x2e3338, skin: SKIN, coat: 0xdfe3e5 },
  hostage:  { coat: 0x8a7756, pants: 0x3f4b5a, hat: 0x4a3626, fur: 0x4a3626, accent: 0x9a4a3a, belt: 0x2a241e, skin: SKIN },
  ally:     { coat: 0x2c3239, pants: 0x1e2329, hat: 0x2c2620, fur: 0x2c2620, accent: 0x3d5a7a, belt: 0x14161a, skin: SKIN },
  voss:     { coat: 0xdfe3e5, pants: 0x4c5560, hat: 0x5a3a24, fur: 0x5a3a24, accent: 0x2f6a6a, belt: 0x2e3338, skin: SKIN },
  boss:     { coat: 0x23272e, pants: 0x191c21, hat: 0x9a9a98, fur: 0x9a9a98, accent: 0xb08a2a, belt: 0x0f1114, skin: SKIN2 },
};

export class Character {
  constructor(kind = 'soldier', opts = {}) {
    this.kind = kind;
    const P = { ...(PALETTES[kind] || PALETTES.soldier), ...(opts.palette || {}) };
    this.P = P;
    const scale = opts.scale || (kind === 'heavy' ? 1.08 : kind === 'boss' ? 1.05 : 1.0);
    this.scale = scale;
    const g = new THREE.Group(); this.group = g;
    const rig = new THREE.Group(); rig.position.y = 0.9 * scale; g.add(rig); this.rig = rig;
    const box = (w, h, d, mat, x, y, z, parent = rig) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * scale, h * scale, d * scale), mat); m.position.set(x * scale, y * scale, z * scale); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    const coat = M(P.coat), pants = M(P.pants), boot = M(BOOT), skin = M(P.skin), beltM = M(P.belt), glove = M(GLOVE);
    const accent = M(P.accent), hatM = M(P.hat), furM = M(P.fur);

    // ---- legs (two-segment) ----
    this.legs = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group(); leg.position.set(side * 0.115 * scale, 0, 0); rig.add(leg);
      box(0.17, 0.46, 0.2, pants, 0, -0.23, 0, leg);
      const knee = new THREE.Group(); knee.position.y = -0.46 * scale; leg.add(knee);
      box(0.15, 0.42, 0.18, pants, 0, -0.21, 0, knee);
      box(0.17, 0.12, 0.28, boot, 0, -0.42, 0.04, knee);
      box(0.18, 0.07, 0.3, boot, 0, -0.455, 0.05, knee);
      this.legs.push({ leg, knee, side });
    }

    // ---- torso ----
    const torso = new THREE.Group(); rig.add(torso); this.torso = torso;
    const torsoMesh = box(0.46, 0.56, 0.26, coat, 0, 0.34, 0, torso);
    box(0.48, 0.1, 0.28, beltM, 0, 0.06, 0, torso);
    box(0.1, 0.07, 0.04, M(0xc4a04a, 0.4, 0.7), 0, 0.06, 0.15, torso);
    box(0.13, 0.1, 0.04, accent, -0.12, 0.47, 0.14, torso); // chest patch / ribbons
    if (kind === 'scientist' || kind === 'voss') {
      box(0.48, 0.34, 0.27, coat, 0, -0.1, 0.0, torso); // lab coat skirt
      box(0.03, 0.5, 0.02, M(0x9aa4ac), 0.02, 0.32, 0.14, torso); // lapel line
    }
    if (kind === 'officer') {
      box(0.56, 0.09, 0.3, M(P.gold, 0.4, 0.7), 0, 0.6, 0, torso); // shoulder boards
      box(0.08, 0.08, 0.03, M(P.gold, 0.4, 0.7), -0.13, 0.44, 0.145, torso);
    }
    if (kind === 'heavy' || kind === 'ally' || kind === 'boss') {
      box(0.52, 0.4, 0.34, M(P.armor || 0x33393f, 0.55, 0.25), 0, 0.37, 0, torso);
      box(0.6, 0.12, 0.34, M(P.armor || 0x33393f, 0.55, 0.25), 0, 0.57, 0, torso);
    }
    if (kind === 'boss') { // long coat tails
      box(0.48, 0.42, 0.28, coat, 0, -0.16, 0, torso);
    }
    if (kind === 'hostage') { // slightly ragged
      box(0.3, 0.14, 0.275, M(0x5b4c38), 0, 0.28, 0, torso);
    }

    // ---- head ----
    const headG = new THREE.Group(); headG.position.y = 0.62 * scale; torso.add(headG); this.headG = headG;
    box(0.12, 0.1, 0.12, skin, 0, 0.03, 0, headG); // neck
    box(0.25, 0.27, 0.25, skin, 0, 0.21, 0, headG);
    box(0.06, 0.06, 0.06, skin, 0, 0.2, 0.145, headG); // nose
    box(0.05, 0.03, 0.02, M(0x1b1b1d), -0.06, 0.25, 0.127, headG);
    box(0.05, 0.03, 0.02, M(0x1b1b1d), 0.06, 0.25, 0.127, headG);
    if (kind === 'soldier' || kind === 'crew') {
      // ushanka / fur hat
      box(0.29, 0.14, 0.29, furM, 0, 0.37, 0, headG);
      box(0.27, 0.09, 0.27, hatM, 0, 0.44, 0, headG);
      box(0.07, 0.2, 0.28, furM, -0.14, 0.27, 0, headG);
      box(0.07, 0.2, 0.28, furM, 0.14, 0.27, 0, headG);
      box(0.26, 0.06, 0.05, furM, 0, 0.32, 0.135, headG);
      box(0.05, 0.05, 0.02, accent, 0, 0.38, 0.148, headG);
    } else if (kind === 'officer') {
      box(0.28, 0.11, 0.28, hatM, 0, 0.39, 0, headG);
      box(0.3, 0.045, 0.3, accent, 0, 0.33, 0, headG);
      box(0.26, 0.03, 0.14, M(0x14161a), 0, 0.33, 0.19, headG);
      box(0.06, 0.06, 0.02, M(P.gold, 0.4, 0.7), 0, 0.39, 0.146, headG);
    } else if (kind === 'heavy') {
      // helmet + visor
      box(0.31, 0.18, 0.32, hatM, 0, 0.38, 0, headG);
      box(0.26, 0.09, 0.05, M(0x11161b, 0.2, 0.4), 0, 0.25, 0.14, headG);
      box(0.34, 0.06, 0.34, M(0x20252a, 0.6, 0.3), 0, 0.3, 0, headG);
    } else if (kind === 'merc') {
      box(0.27, 0.1, 0.27, hatM, 0, 0.36, 0, headG);
      box(0.05, 0.14, 0.04, hatM, 0.12, 0.3, -0.05, headG);
      box(0.26, 0.06, 0.27, M(0x3a3a2c), 0, 0.31, 0, headG);
      box(0.24, 0.05, 0.03, M(0x2a2a22), 0, 0.19, 0.128, headG); // stubble/band
    } else if (kind === 'scientist' || kind === 'voss') {
      box(0.27, 0.12, 0.27, furM, 0, 0.37, -0.01, headG);
      box(0.26, 0.14, 0.07, furM, 0, 0.27, -0.11, headG);
      if (kind === 'voss') box(0.14, 0.12, 0.14, furM, 0, 0.36, -0.16, headG);
      box(0.07, 0.05, 0.02, M(0x1e2124, 0.2, 0.5), -0.06, 0.25, 0.13, headG);
      box(0.07, 0.05, 0.02, M(0x1e2124, 0.2, 0.5), 0.06, 0.25, 0.13, headG);
      box(0.04, 0.015, 0.02, M(0x1e2124), 0, 0.25, 0.132, headG);
    } else if (kind === 'ally') {
      box(0.27, 0.1, 0.27, furM, 0, 0.37, -0.01, headG);
      box(0.27, 0.16, 0.06, furM, 0, 0.26, -0.12, headG);
      box(0.05, 0.05, 0.02, accent, 0.09, 0.38, 0.13, headG);
    } else if (kind === 'boss') {
      box(0.28, 0.12, 0.28, furM, 0, 0.38, -0.01, headG);
      box(0.28, 0.2, 0.08, furM, 0, 0.26, -0.12, headG);
      box(0.04, 0.13, 0.02, M(0x7a2a22), 0.085, 0.21, 0.128, headG); // scar
    } else if (kind === 'hostage') {
      box(0.27, 0.1, 0.27, furM, 0, 0.36, -0.01, headG);
    }

    // ---- arms ----
    this.arms = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(side * 0.3 * scale, 0.56 * scale, 0); torso.add(arm);
      box(0.14, 0.34, 0.16, coat, 0, -0.16, 0, arm);
      const elbow = new THREE.Group(); elbow.position.y = -0.33 * scale; arm.add(elbow);
      box(0.12, 0.28, 0.14, coat, 0, -0.13, 0, elbow);
      box(0.11, 0.12, 0.12, glove, 0, -0.31, 0, elbow);
      this.arms.push({ arm, elbow, side });
    }

    // ---- weapon prop held in right hand ----
    const wg = new THREE.Group();
    wg.position.set(0, -0.32 * scale, 0.05); wg.rotation.x = Math.PI / 2; // point forward along arm's -Y
    const wm = M(0x1e2226, 0.45, 0.6);
    if (opts.weaponKind === 'sniper') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.95), wm); b.position.z = 0.25; wg.add(b);
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), wm); sc.rotation.x = Math.PI / 2; sc.position.set(0, 0.08, 0.2); wg.add(sc);
    } else if (opts.weaponKind === 'pistol') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.22), wm); b.position.set(0, 0.03, 0.08); wg.add(b);
    } else if (opts.weaponKind !== null && kind !== 'scientist' && kind !== 'hostage' && kind !== 'voss') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.62), wm); b.position.set(0, 0.02, 0.2); wg.add(b);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.17, 0.07), wm); mag.position.set(0, -0.09, 0.14); mag.rotation.x = 0.3; wg.add(mag);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.22), M(0x4a3520, 0.7, 0.1)); st.position.set(0, 0.0, -0.18); wg.add(st);
    }
    this.arms[1].elbow.add(wg); this.weaponG = wg;
    this.hasWeaponProp = kind !== 'scientist' && kind !== 'hostage' && kind !== 'voss' && opts.weaponKind !== null;
    wg.visible = this.hasWeaponProp;

    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    // animation state
    this.walkPhase = Math.random() * 6; this.aimPose = 0; this.cowerPose = 0; this.handsUp = 0; this.time = Math.random() * 10;
    this.deadT = 0; this.deadDir = 1; this.flinch = 0;
  }

  setWeaponKind(kind) {
    // simplified: only toggles visibility
    if (this.weaponG) this.weaponG.visible = !!(this.hasWeaponProp && kind !== 'none');
  }

  aimTo(targetWorldPos) {
    // rotate torso/head toward a world point (yaw only) - called from Enemy after facing
  }

  // st: { moving, speed, aiming, walk, cower, surrender, dead }
  animate(dt, st = {}) {
    this.time += dt;
    const t = this.time;
    // pose blending
    const aimTarget = st.aiming ? 1 : 0;
    this.aimPose += (aimTarget - this.aimPose) * Math.min(1, dt * 9);
    const cowerTarget = st.cower ? 1 : 0;
    this.cowerPose += (cowerTarget - this.cowerPose) * Math.min(1, dt * 5);
    const upTarget = st.surrender ? 1 : 0;
    this.handsUp += (upTarget - this.handsUp) * Math.min(1, dt * 7);
    this.flinch = Math.max(0, this.flinch - dt * 5);

    const rig = this.rig, sc = this.scale;
    // dead: fall over
    if (st.dead) {
      this.deadT = Math.min(1, this.deadT + dt * 2.6);
      const k = 1 - Math.pow(1 - this.deadT, 3);
      rig.rotation.x = this.deadDir * k * (Math.PI / 2) * 0.96;
      rig.position.y = (0.9 - 0.68 * k) * sc;
      rig.rotation.z = 0.12 * k;
      this.arms.forEach((a) => { a.arm.rotation.x += (-0.6 - a.arm.rotation.x) * 0.2; a.arm.rotation.z += (a.side * 0.7 - a.arm.rotation.z) * 0.2; });
      this.legs.forEach((l) => { l.leg.rotation.x *= 0.9; l.knee.rotation.x *= 0.9; });
      return;
    }
    // walking
    const moving = st.moving && !st.cower;
    const spd = st.speed || 0;
    if (moving) this.walkPhase += dt * (3.6 + spd * 1.75);
    const amp = moving ? Math.min(0.72, 0.28 + spd * 0.12) : 0;
    const s = Math.sin(this.walkPhase), c = Math.cos(this.walkPhase);
    for (const l of this.legs) {
      const ph = l.side > 0 ? s : -s;
      l.leg.rotation.x = ph * amp * (1 - this.cowerPose * 0.8);
      l.knee.rotation.x = Math.max(0, -ph) * amp * 1.25;
    }
    // body bob + cower
    const bob = moving ? Math.abs(c) * 0.035 : Math.sin(t * 1.8) * 0.008;
    rig.position.y = (0.9 - 0.34 * this.cowerPose) * sc + bob;
    rig.rotation.x = 0.42 * this.cowerPose - this.flinch * 0.32 + (st.lean || 0);
    rig.rotation.z = Math.sin(t * 1.3) * 0.012;
    // arms
    for (const a of this.arms) {
      const side = a.side;
      const swing = moving && this.aimPose < 0.5 ? Math.sin(this.walkPhase + (side > 0 ? Math.PI : 0)) * amp * 0.55 * (1 - this.aimPose) : 0;
      let armX = swing, armZ = side * 0.08, elbX = -0.25 - Math.max(0, swing) * 0.3, elbZ = 0;
      if (this.aimPose > 0.01 && this.hasWeaponProp) {
        if (side > 0) { // right hand on grip
          armX = armX * (1 - this.aimPose) + (-1.28 + (st.aimPitch || 0) * -0.6) * this.aimPose;
          armZ = armZ * (1 - this.aimPose) + (-0.22) * this.aimPose;
          elbX = elbX * (1 - this.aimPose) + (-0.42) * this.aimPose;
        } else { // left hand supports fore-end
          armX = armX * (1 - this.aimPose) + (-1.42 + (st.aimPitch || 0) * -0.6) * this.aimPose;
          armZ = armZ * (1 - this.aimPose) + (0.62) * this.aimPose;
          elbX = elbX * (1 - this.aimPose) + (-0.5) * this.aimPose;
        }
      }
      if (this.cowerPose > 0.01) { // arms shield head
        armX = armX * (1 - this.cowerPose) + (-2.5) * this.cowerPose;
        armZ = armZ * (1 - this.cowerPose) + side * -0.45 * this.cowerPose;
        elbX = elbX * (1 - this.cowerPose) + (-1.7) * this.cowerPose;
      }
      if (this.handsUp > 0.01 && side < 0) { // only the free hand goes up (right still holds gun, lowered)
        armX = armX * (1 - this.handsUp) + (-2.75) * this.handsUp;
        armZ = armZ * (1 - this.handsUp) + (0.3) * this.handsUp;
        elbX = elbX * (1 - this.handsUp) + (-0.3) * this.handsUp;
      }
      if (this.handsUp > 0.01 && side > 0) {
        armX = armX * (1 - this.handsUp) + (-0.35) * this.handsUp;
        armZ = armZ * (1 - this.handsUp) + (-0.1) * this.handsUp;
        elbX = elbX * (1 - this.handsUp) + (-0.15) * this.handsUp;
      }
      a.arm.rotation.x = armX; a.arm.rotation.z = armZ; a.elbow.rotation.x = elbX; a.elbow.rotation.z = elbZ;
    }
    // head looks slightly around when idle
    if (this.headG) this.headG.rotation.y = st.look || Math.sin(t * 0.7) * 0.15;
  }

  dispose() { /* geometries are per-character; parent group removal frees them */ }
}
