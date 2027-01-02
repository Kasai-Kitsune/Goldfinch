// Player controller: movement, camera, weapons, gadgets, first-person view model.
import * as THREE from 'three';
import { WEAPONS, POSE, buildViewModel } from './weapons.js';

const V = new THREE.Vector3();
const DIFF_ASSIST = [7.5, 5.5, 4.0]; // degrees by difficulty (Agent, Case Officer, Deep Cover)

export class Player {
  constructor(game) {
    this.game = game;
    this.camera = game.camera;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector3();
    this.hvel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;
    this.height = 1.75; this.heightCur = 1.75; this.wantCrouch = false; this.crouching = false;
    this.radius = 0.32;
    this.stepOffset = 0;
    this.health = 100; this.maxHealth = 100; this.armor = 0; this.maxArmor = 100;
    this.alive = true;
    this.slots = []; this.cur = 0;
    this.keys = {}; this.gadgets = {};
    this.fireCd = 0; this.reloadT = 0; this.reloading = false; this.reloadDur = 1; this.reloadSfxStage = 0;
    this.switchT = 0; this.adsT = 0; this.scoped = false;
    this.recoilPitch = 0; this.recoilYaw = 0; this.vmKick = 0; this.vmKickRot = 0;
    this.bobT = 0; this.stepDist = 0; this.landDip = 0; this.lean = 0; this.leanCur = 0;
    this.shakeAmt = 0; this.shakeT = 0;
    this.assistTarget = null;
    this.lastShotT = -10;
    this.vmSwayX = 0; this.vmSwayY = 0;
    this.frozen = false; this.god = false;
    this.vmScene = null; this.vmCam = null; this.vmRoot = null; this.vmModels = {}; this.vmFlash = null; this.vmFlashT = 0;
    this.vmGun = null;
    this.speedMul = 1;
  }

  // ---------- inventory ----------
  reset(spawn, loadout = {}, diff = 0) {
    this.pos.set(spawn.x, spawn.y, spawn.z); this.yaw = spawn.yaw ?? 0; this.pitch = 0;
    this.vel.set(0, 0, 0); this.hvel.set(0, 0, 0);
    this.health = 100; this.armor = loadout.armor ?? 0; this.alive = true;
    this.slots = []; this.cur = 0; this.keys = {}; this.gadgets = {};
    this.reloading = false; this.reloadT = 0; this.switchT = 0; this.adsT = 0; this.fireCd = 0;
    this.wantCrouch = false; this.crouching = false; this.heightCur = 1.75; this.lean = 0; this.leanCur = 0;
    this.recoilPitch = 0; this.recoilYaw = 0; this.vmKick = 0; this.vmKickRot = 0; this.shakeAmt = 0;
    for (const w of (loadout.weapons || [])) {
      const def = WEAPONS[w.id];
      this.slots.push({ id: w.id, clip: w.clip ?? def.clip, reserve: w.reserve ?? 0 });
    }
    for (const it of (loadout.items || [])) {
      if (WEAPONS[it.id] && WEAPONS[it.id].class === 'gadget') this.addGadget(it.id, it.count ?? 1, true);
      else if (it.id) this.keys[it.id] = it.label || it.id;
    }
    if (this.slots.length === 0) this.slots.push({ id: 'pp7s', clip: 7, reserve: 21 });
    this.equipSlot(this.cur, true);
    this.syncCamera();
  }

  curSlot() { return this.slots[this.cur] || null; }
  curDef() { const s = this.curSlot(); return s ? WEAPONS[s.id] : null; }
  hasWeapon(id) { return this.slots.some((s) => s.id === id && WEAPONS[s.id].class !== 'gadget'); }
  hasGadget(id) { return this.slots.some((s) => s.id === id); }
  hasKey(id) { return !!this.keys[id]; }
  addGadget(id, count = 1, silent = false) {
    this.gadgets[id] = true;
    let s = this.slots.find((x) => x.id === id);
    if (s) s.clip += count;
    else { s = { id, clip: count, reserve: 0 }; this.slots.push(s); }
    if (!silent) this.game.hud.toast(`Acquired: ${WEAPONS[id].name}${count > 1 ? ' ×' + count : ''}`, 'item');
    return s;
  }
  addWeapon(id, opts = {}) {
    const def = WEAPONS[id];
    if (!def) return;
    const existing = this.slots.find((s) => s.id === id);
    if (existing) {
      const max = def.reserveMax || 100;
      const add = opts.ammo ?? def.clip * 2;
      const before = existing.reserve; existing.reserve = Math.min(max, existing.reserve + add);
      this.game.hud.toast(`${def.name} — ${existing.reserve - before > 0 ? '+' + (existing.reserve - before) + ' rounds' : 'ammo full'}`, 'item');
    } else {
      const slot = { id, clip: def.clip, reserve: Math.min(def.reserveMax || 100, opts.ammo ?? Math.round(def.clip * 2.2)) };
      this.slots.push(slot);
      this.game.hud.toast(`Acquired: ${def.name}`, 'item');
      this.equipSlot(this.slots.length - 1);
    }
  }
  addAmmo(pool, amount) {
    let added = false;
    for (const s of this.slots) {
      const d = WEAPONS[s.id];
      if (d.class === 'gadget' || d.pool !== pool) continue;
      const max = d.reserveMax || 100;
      if (s.reserve < max) { s.reserve = Math.min(max, s.reserve + amount); added = true; }
    }
    return added;
  }
  equipSlot(i, instant = false) {
    if (i < 0 || i >= this.slots.length) return;
    if (i === this.cur && !instant && this.vmGun) return;
    this.cur = i; this.reloading = false; this.reloadT = 0;
    this.switchT = instant ? 0 : 0.36;
    const def = this.curDef();
    this.buildVMForCurrent();
    if (!instant) this.game.audio.sfx('switch');
  }
  cycleSlot(dir) {
    if (this.slots.length < 2) return;
    this.equipSlot((this.cur + dir + this.slots.length) % this.slots.length);
  }

  buildVMForCurrent() {
    if (!this.vmScene) return;
    const def = this.curDef(); if (!def) return;
    const id = this.curSlot().id;
    if (!this.vmModels[id]) {
      const built = buildViewModel(id, { hands: true });
      built.group.visible = false; this.vmRoot.add(built.group);
      this.vmModels[id] = built;
    }
    for (const k in this.vmModels) this.vmModels[k].group.visible = (k === id);
    this.vmGun = this.vmModels[id].group;
    this.vmMuzzle = this.vmModels[id].muzzle;
  }

  initVM(renderer) {
    this.vmScene = new THREE.Scene();
    this.vmCam = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.01, 10);
    this.vmScene.add(new THREE.HemisphereLight(0xd4e2f2, 0x30343a, 1.25));
    const key = new THREE.DirectionalLight(0xfff2dd, 2.2); key.position.set(-0.8, 1.4, 0.9); this.vmScene.add(key);
    const rim = new THREE.DirectionalLight(0x9fc4ff, 1.0); rim.position.set(1.2, 0.4, -1.0); this.vmScene.add(rim);
    this.vmRoot = new THREE.Group(); this.vmScene.add(this.vmRoot);
    // muzzle flash sprite
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,235,1)'); g.addColorStop(0.25, 'rgba(255,214,120,0.95)'); g.addColorStop(0.6, 'rgba(255,140,40,0.45)'); g.addColorStop(1, 'rgba(255,100,20,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    x.strokeStyle = 'rgba(255,235,180,0.9)'; x.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.2; x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30); x.stroke(); }
    const tex = new THREE.CanvasTexture(c);
    this.vmFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, blending: THREE.AdditiveBlending }));
    this.vmFlash.visible = false; this.vmRoot.add(this.vmFlash);
    this.buildVMForCurrent();
  }

  eyeHeight() { return this.heightCur - 0.13; }
  eyePos() { return new THREE.Vector3(this.pos.x + Math.cos(this.yaw) * this.leanCur * 0.36, this.pos.y + this.eyeHeight(), this.pos.z + Math.sin(this.yaw) * -this.leanCur * 0.36); }
  center() { return new THREE.Vector3(this.pos.x, this.pos.y + this.heightCur * 0.55, this.pos.z); }
  forward() { const cp = Math.cos(this.pitch); return new THREE.Vector3(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp); }
  right() { return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }

  heal(n) { this.health = Math.min(this.maxHealth, this.health + n); }
  addArmor(n) { this.armor = Math.min(this.maxArmor, this.armor + n); }

  takeDamage(amount, fromPos, opts = {}) {
    if (!this.alive || this.god) return;
    const g = this.game;
    let dmg = amount;
    if (this.armor > 0) { const abs = Math.min(this.armor, dmg * 0.65); this.armor -= abs; dmg -= abs; }
    this.health -= dmg;
    g.stats.damageTaken += amount;
    g.hud.onDamage(fromPos, dmg);
    g.audio.sfx('hurt_player', { vol: 0.8 });
    this.addShake(Math.min(0.55, 0.15 + amount * 0.02), 0.3);
    if (this.health <= 0) { this.health = 0; this.alive = false; g.onPlayerDeath(); }
  }
  addShake(amt, time = 0.25) { this.shakeAmt = Math.max(this.shakeAmt, amt); this.shakeT = Math.max(this.shakeT, time); }

  // ---------- update ----------
  update(dt) {
    const g = this.game, input = g.input, S = g.settings;
    if (!this.alive) { this.updateVM(dt, true); return; }
    // look
    if (input.locked && !this.frozen) {
      const zoomScale = this.scoped ? 1 / (this.curDef().zoom || 1) : 1;
      const adsScale = 1 - this.adsT * 0.25;
      const sens = input.sensitivity * S.sens * zoomScale * adsScale;
      const dx = input.mouse.dx, dy = input.mouse.dy;
      this.yaw -= dx * sens;
      this.pitch -= dy * sens * (S.invertY ? -1 : 1);
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
      this.vmSwayX += (-dx * 0.00022 - this.vmSwayX) * 0.35;
      this.vmSwayY += (dy * 0.00022 - this.vmSwayY) * 0.35;
    }
    this.vmSwayX *= Math.exp(-6 * dt); this.vmSwayY *= Math.exp(-6 * dt);

    // crouch
    if (!this.frozen) {
      if (input.wasHit('KeyC') || input.wasHit('ControlLeft')) this.wantCrouch = !this.wantCrouch;
      if (this.wantCrouch) this.crouching = true;
      else if (this.crouching) {
        if (!g.world || !g.world.aabbOverlap(this.pos.x, this.pos.y + 0.02, this.pos.z, this.radius, 1.72)) this.crouching = false;
      }
    }
    const targetH = this.crouching ? 1.12 : 1.75;
    this.heightCur += (targetH - this.heightCur) * Math.min(1, dt * 10);
    this.height = this.heightCur;

    // movement input (keyboard + analog touch stick)
    let mx = 0, mz = 0;
    if (input.locked && !this.frozen && !g.ending) {
      if (input.isDown('KeyW') || input.isDown('ArrowUp')) mz -= 1;
      if (input.isDown('KeyS') || input.isDown('ArrowDown')) mz += 1;
      if (input.isDown('KeyA')) mx -= 1;
      if (input.isDown('KeyD')) mx += 1;
      if (input.touch) { mx += input.touchMove.x; mz -= input.touchMove.y; }
    }
    const mag = Math.hypot(mx, mz);
    if (mag > 1) { mx /= mag; mz /= mag; } // diagonals and stick stay within unit speed; half stick = half speed
    const def = this.curDef();
    const sprinting = (input.isDown('ShiftLeft') || input.isDown('ShiftRight') || (input.touch && input.touchSprint)) && mz < -0.1 && !this.crouching && this.adsT < 0.3 && !this.reloading;
    let speed = 4.35;
    if (this.crouching) speed = 2.15;
    else if (sprinting) speed = 6.25;
    if (this.adsT > 0.3) speed = Math.min(speed, def && def.class === 'sniper' ? 2.0 : 2.7);
    if (def && (def.vm === 'sniper' || def.vm === 'shotgun')) speed *= 0.9;
    if (this.reloading) speed *= 0.92;
    speed *= this.speedMul;
    const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
    // forward = (-sin, -cos), right = (cos, -sin)
    const wx = mx * cosY + mz * sinY;
    const wz = mx * -sinY + mz * cosY;
    const moving = mag > 0.08;
    const targetVX = moving ? wx * speed : 0, targetVZ = moving ? wz * speed : 0;
    const accel = this.onGround ? 14 : 4;
    const k = 1 - Math.exp(-accel * dt);
    this.hvel.x += (targetVX - this.hvel.x) * k; this.hvel.z += (targetVZ - this.hvel.z) * k;

    // jump & gravity
    if (this.onGround && input.wasHit('Space') && !this.crouching && !this.frozen) { this.vel.y = 6.0; this.onGround = false; g.audio.sfx('step', { vol: 0.6, surface: 'snow' }); }
    this.vel.y -= 21 * dt;
    if (this.vel.y < -30) this.vel.y = -30;

    // move & collide
    const w = g.world;
    if (w) {
      const wasGround = this.onGround;
      const stepVis = this.pos.y;
      const res = w.moveBody(this, this.hvel.x * dt, this.vel.y * dt, this.hvel.z * dt, this.radius, this.heightCur, 0.44);
      this.onGround = res.grounded;
      if (res.hitX) this.hvel.x = 0; if (res.hitZ) this.hvel.z = 0;
      // stepping up visually (smooth camera)
      if (res.stepped) { this.stepOffset += (this.pos.y - stepVis); }
      if (!wasGround && this.onGround && this.vel.y < -4) { this.landDip = Math.min(0.16, -this.vel.y * 0.012); g.audio.sfx('step', { vol: 0.9, surface: w.meta.surface || 'concrete' }); }
      if (this.pos.y < -30) { this.takeDamage(999, null); }
    }
    this.stepOffset *= Math.exp(-12 * dt);
    this.landDip *= Math.exp(-9 * dt);

    // footsteps
    const hsp = Math.hypot(this.hvel.x, this.hvel.z);
    if (this.onGround && hsp > 1.2) {
      this.bobT += dt * (sprinting ? 11.5 : this.crouching ? 6.5 : 8.8);
      this.stepDist += hsp * dt;
      const stride = sprinting ? 2.5 : this.crouching ? 1.7 : 2.15;
      if (this.stepDist > stride) {
        this.stepDist = 0;
        const surf = w?.meta.surface || 'concrete';
        g.audio.sfx('step', { vol: this.crouching ? 0.4 : (sprinting ? 1.0 : 0.7), surface: surf });
        if (!this.crouching) g.emitNoise(this.pos, sprinting ? 6.5 : 2.4, 'step');
      }
    } else { this.bobT += dt * 1.2; }

    // lean
    const leanTarget = (input.isDown('KeyQ') ? -1 : 0) + (input.isDown('KeyE') ? 1 : 0);
    this.lean += (leanTarget - this.lean) * Math.min(1, dt * 9);
    this.leanCur = this.lean;

    // weapon timers
    if (this.fireCd > 0) this.fireCd -= dt;
    if (this.switchT > 0) this.switchT = Math.max(0, this.switchT - dt);
    // recoil recovery
    this.recoilPitch *= Math.exp(-10 * dt); this.recoilYaw *= Math.exp(-10 * dt);
    if (this.vmKick > 0) this.vmKick = Math.max(0, this.vmKick - dt * 9);
    if (this.vmKickRot > 0) this.vmKickRot = Math.max(0, this.vmKickRot - dt * 8);
    if (this.shakeT > 0) { this.shakeT -= dt; if (this.shakeT <= 0) this.shakeAmt = 0; }

    this.handleWeaponInput(dt);
    this.updateReload(dt);
    this.syncCamera(dt);
    this.updateAssist();
    this.updateVM(dt, false);
  }

  handleWeaponInput(dt) {
    const g = this.game, input = g.input, def = this.curDef(), slot = this.curSlot();
    if (!def || !slot) return;
    const canAct = input.locked && !this.frozen && !g.ending;
    // switch slots
    if (canAct) {
      for (let i = 0; i < 9; i++) if (input.wasHit('Digit' + (i + 1))) this.equipSlot(i);
      if (input.mouse.wheel) this.cycleSlot(input.mouse.wheel > 0 ? 1 : -1);
    }
    // detonate remote mines
    if (canAct && input.wasHit('KeyG')) g.detonateMines();
    // ADS
    const wantAds = canAct && input.mouse.right && !this.reloading && this.switchT <= 0.15 && !g.ending;
    this.adsT += ((wantAds ? 1 : 0) - this.adsT) * Math.min(1, dt * 12);
    const wasScoped = this.scoped;
    this.scoped = !!(def.scope && this.adsT > 0.72);
    if (this.scoped !== wasScoped) g.hud.setScope(this.scoped);
    if (this.scoped) g.input.sensitivity = input.sensitivity; // zoom handled separately

    if (!canAct) return;
    // reload
    if (input.wasHit('KeyR')) this.startReload();
    // fire
    const trigger = def.class === 'gadget' ? input.mouse.leftHit : (def.auto ? input.mouse.left : input.mouse.leftHit);
    if (trigger && this.fireCd <= 0 && this.switchT <= 0.12) {
      if (def.class === 'gadget') { this.useGadget(def, slot); this.fireCd = def.gadget === 'grenade' ? 0.7 : 0.3; }
      else this.fireGun(def, slot);
    }
  }

  startReload() {
    const def = this.curDef(), slot = this.curSlot();
    if (!def || !slot || def.class === 'gadget' || this.reloading) return;
    if (slot.clip >= def.clip || slot.reserve <= 0) return;
    this.reloading = true; this.reloadT = 0; this.reloadDur = def.reload; this.reloadSfxStage = 0;
    this.game.audio.sfx('reload_out', { vol: 0.9 });
  }
  updateReload(dt) {
    if (!this.reloading) return;
    const def = this.curDef(), slot = this.curSlot();
    this.reloadT += dt;
    if (this.reloadSfxStage === 0 && this.reloadT > this.reloadDur * 0.58) { this.reloadSfxStage = 1; this.game.audio.sfx('reload_in', { vol: 0.9 }); }
    if (this.reloadT >= this.reloadDur) {
      const need = def.clip - slot.clip; const take = Math.min(need, slot.reserve);
      slot.clip += take; slot.reserve -= take; this.reloading = false; this.reloadT = 0;
    }
  }

  fireGun(def, slot) {
    const g = this.game, w = g.world;
    if (slot.clip <= 0) {
      g.audio.sfx('empty');
      if (slot.reserve > 0) this.startReload();
      return;
    }
    slot.clip--; g.stats.shots++;
    this.fireCd = 60 / def.rpm;
    g.audio.sfx(def.sfx, { vol: 0.9 });
    g.emitNoise(this.eyePos(), def.noise, 'gun');
    const eye = this.eyePos(); const fwd = this.forward();
    // auto-aim assist blends the shot toward the assisted target
    let baseDir = fwd.clone();
    const assist = this.assistTarget;
    if (assist && this.adsT < 0.6 && g.settings.autoAim && !def.scope) {
      const to = assist.point.clone().sub(eye).normalize();
      baseDir.lerp(to, 0.62).normalize();
    }
    const movingSpread = (Math.hypot(this.hvel.x, this.hvel.z) > 1 ? 0.7 : 0) + (this.onGround ? 0 : 1.2) + (this.crouching ? -0.25 : 0);
    const spreadDeg = Math.max(0, (this.adsT > 0.5 ? def.adsSpread : def.spread) + movingSpread * (this.adsT > 0.5 ? 0.4 : 1));
    const spread = spreadDeg * Math.PI / 180;
    const right = this.right(); const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    const muzzleWorld = eye.clone().addScaledVector(fwd, 0.75).addScaledVector(right, 0.16).addScaledVector(up, -0.12);
    let anyHit = false, anyHead = false;
    for (let p = 0; p < (def.pellets || 1); p++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread;
      const dir = baseDir.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
      let origin = eye.clone(); let maxD = 140; let pierce = def.pierce || 0; let ignoreEntity = null; let first = true;
      for (let it = 0; it < 2 + pierce; it++) {
        const hit = w.raycast(origin, dir, maxD, { ignoreGlass: it > 0, ignoreEntity, ignoreTag: it > 0 ? 'glass' : null });
        if (!hit) break;
        if (first) g.fx.tracer(muzzleWorld, hit.point, def.silenced ? 0xfff2c8 : 0xffe0a0, def.silenced ? 0.012 : 0.022);
        if (hit.type === 'enemy') {
          const e = hit.obj; const zoneMul = hit.part === 'head' ? 3.4 : (hit.part === 'legs' ? 0.62 : 1.0);
          const dmg = def.dmg * zoneMul * (1 - Math.min(0.35, hit.dist * 0.0022));
          e.damage(dmg, { part: hit.part, point: hit.point, dir, source: 'player', weapon: def });
          g.fx.blood(hit.point, hit.part === 'head' ? 8 : 4, dir);
          if (first) { anyHit = true; if (hit.part === 'head') anyHead = true; }
          ignoreEntity = e; origin = hit.point.clone().addScaledVector(dir, 0.35); maxD -= hit.dist + 0.35;
          first = false; if (pierce <= 0) break; pierce--;
        } else if (hit.type === 'glass') {
          w.damageProp(hit.prop, 999, { point: hit.point, dir });
          origin = hit.point.clone().addScaledVector(dir, 0.3); maxD -= hit.dist + 0.3; first = false; if (pierce <= 0) break; pierce--;
        } else if (hit.type === 'prop') {
          w.damageProp(hit.prop, def.dmg, { point: hit.point, dir });
          g.fx.sparks(hit.point, 4, { color: 0xffd08a, speed: 2.5, size: 0.05 });
          if (hit.prop.kind === 'crate' || hit.prop.kind === 'tank' || hit.prop.kind === 'barrel') {
            if (hit.prop.alive) g.fx.decal(hit.point, hit.normal, 0.11);
          }
          break;
        } else {
          // world or door
          g.fx.sparks(hit.point, 4, { color: 0xffc978, speed: 2.6, size: 0.05 });
          if (hit.point) g.fx.decal(hit.point, hit.normal, hit.solidMat === 'metal' || hit.solidMat === 'metalDark' ? 0.09 : 0.13);
          break;
        }
      }
    }
    if (anyHit) { g.stats.hits++; g.hud.hitMarker(anyHead); g.audio.sfx(anyHead ? 'headshot' : 'hit', { vol: 0.85 }); }
    // recoil + viewmodel kick
    const rk = def.recoil * (this.adsT > 0.5 ? 0.72 : 1) * (this.crouching ? 0.8 : 1);
    this.pitch += rk * 0.011; this.recoilPitch += rk * 0.011;
    this.yaw += (Math.random() - 0.5) * rk * 0.012; this.recoilYaw += (Math.random() - 0.5) * rk * 0.012;
    this.vmKick = Math.min(1.4, this.vmKick + 0.55 + rk * 0.22); this.vmKickRot = Math.min(1.3, this.vmKickRot + 0.4 + rk * 0.18);
    this.addShake(Math.min(0.2, rk * 0.035), 0.1);
    // muzzle flash (viewmodel)
    if (this.vmFlash && this.vmMuzzle) {
      this.vmFlash.visible = true; this.vmFlashT = 0.045;
      this.vmFlash.position.copy(this.vmRoot.localToWorld(this.vmMuzzle.clone())).sub(this.vmRoot.position);
      this.vmFlash.position.copy(this.vmMuzzle).add(this.vmGun.position);
      this.vmFlash.scale.setScalar(0.22 + Math.random() * 0.14 * (def.pellets > 1 ? 1.8 : 1));
      this.vmFlash.material.rotation = Math.random() * 6.283;
    }
    g.fx.muzzleLight(muzzleWorld, 0xffc97a, def.silenced ? 4 : 22);
    // shell casing
    if (def.class !== 'shotgun' && !def.silenced) g.fx.add.spawn({ pos: muzzleWorld.clone().addScaledVector(right, -0.2).addScaledVector(up, 0.05), vel: right.clone().multiplyScalar(1.6).addScaledVector(up, 1.3).addScaledVector(fwd, -0.4), life: 0.5, maxLife: 0.5, size: 0.045, col: 0xe0b45a, alpha: 1, grav: -9, drag: 0.4 });
    if (slot.clip === 0 && slot.reserve > 0) g.hud.hint(input.touch ? 'Tap RELOAD' : 'Reload  [R]');
  }

  useGadget(def, slot) {
    const g = this.game, w = g.world; const eye = this.eyePos(), fwd = this.forward();
    switch (def.gadget) {
      case 'mine': {
        if (slot.clip <= 0) { g.hud.toast('No mines left', 'warn'); g.audio.sfx('empty'); return; }
        const hit = w.raycast(eye, fwd, 14, { hitEnemies: true });
        if (!hit) { g.hud.toast('Nothing in range to attach a mine', 'warn'); g.audio.sfx('empty'); return; }
        const n = hit.normal || fwd.clone().negate();
        const pos = hit.point.clone().addScaledVector(n, 0.07);
        g.placeMine(pos, n, hit.type === 'enemy' ? hit.obj : null);
        slot.clip--; g.audio.sfx('throw', { vol: 0.7 });
        g.hud.hint(input.touch ? 'Remote mines armed — tap DET to detonate' : 'Remote mines armed — press [G] to detonate');
        break;
      }
      case 'grenade': {
        if (slot.clip <= 0) { g.hud.toast('No grenades left', 'warn'); g.audio.sfx('empty'); return; }
        slot.clip--; g.throwGrenade(eye.clone().addScaledVector(fwd, 0.5).addScaledVector(this.right(), 0.15), fwd.clone().multiplyScalar(13.5).add(new THREE.Vector3(0, 4.2, 0)).addScaledVector(this.hvel, 0.5));
        g.audio.sfx('throw');
        break;
      }
      case 'modem': {
        const t = g.findObjectiveTarget(eye, fwd, 'modem', 8);
        if (t) { g.useModem(t); g.audio.sfx('beep'); }
        else { g.hud.toast('No compatible terminal in range', 'warn'); g.audio.sfx('empty'); }
        break;
      }
      case 'decoder': {
        let best = null, bd = 6;
        for (const d of w.doors) { if (!d.decoder || !d.locked) continue; const dist = Math.hypot(d.x - eye.x, d.z - eye.z); if (dist < bd) { bd = dist; best = d; } }
        if (best) { g.decodeDoor(best); }
        else { g.hud.toast('No decoder lock in range', 'warn'); g.audio.sfx('empty'); }
        break;
      }
      case 'camera': {
        if (slot.clip <= 0) { g.hud.toast('Film exhausted', 'warn'); return; }
        const t = g.findObjectiveTarget(eye, fwd, 'photo', 40, 0.22);
        if (t) { g.takePhoto(t); slot.clip--; }
        else { g.hud.toast('No target framed', 'warn'); g.audio.sfx('empty'); }
        break;
      }
    }
    this.vmKick = 0.5; this.fireCd = Math.max(this.fireCd, 0.25);
  }

  updateAssist() {
    const g = this.game, w = g.world; this.assistTarget = null;
    if (!w || !this.alive) { g.hud.setOnTarget(false); return; }
    const def = this.curDef();
    if (!g.settings.autoAim || !def || def.class === 'gadget' || this.adsT > 0.6) { g.hud.setOnTarget(false); return; }
    const eye = this.eyePos(), fwd = this.forward();
    const cone = (DIFF_ASSIST[g.difficulty] ?? 5.5) * Math.PI / 180 + 0.02;
    let best = null, bestAng = cone;
    for (const e of g.enemies) {
      if (!e.alive || !e.hostile || e.invulnerable) continue;
      const d = e.pos.distanceTo(this.pos); if (d > 26) continue;
      const aim = new THREE.Vector3(e.pos.x, e.pos.y + (e.cowerPose > 0.5 ? 0.85 : 1.28), e.pos.z);
      const to = aim.clone().sub(eye); const dist = to.length(); to.divideScalar(dist);
      const ang = Math.acos(Math.max(-1, Math.min(1, to.dot(fwd))));
      if (ang > bestAng) continue;
      if (!w.losClear(eye, aim, { ignoreGlass: true })) continue;
      bestAng = ang; best = { enemy: e, point: aim, angle: ang };
    }
    this.assistTarget = best;
    g.hud.setOnTarget(!!best);
  }

  syncCamera(dt = 0) {
    const cam = this.camera, S = this.game.settings;
    const def = this.curDef();
    // FOV
    let baseFov = S.fov || 75;
    let fov = baseFov;
    if (def && def.class !== 'gadget') {
      if (def.scope) fov = baseFov + ((baseFov / def.zoom) - baseFov) * Math.min(1, this.adsT * 1.15);
      else fov = baseFov + ((baseFov / (def.zoom || 1.15)) - baseFov) * this.adsT * 0.8;
    }
    cam.fov += (fov - cam.fov) * Math.min(1, 1); if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    // camera position
    const eye = this.eyePos();
    const hsp = Math.hypot(this.hvel.x, this.hvel.z);
    const bobAmp = this.onGround ? Math.min(1, hsp / 4.35) * (this.adsT > 0.4 ? 0.25 : 1) : 0;
    const bobY = Math.abs(Math.sin(this.bobT)) * 0.045 * bobAmp;
    const bobX = Math.sin(this.bobT) * 0.022 * bobAmp;
    let sx = 0, sy = 0;
    if (this.shakeT > 0) { sx = (Math.random() - 0.5) * this.shakeAmt * 0.08; sy = (Math.random() - 0.5) * this.shakeAmt * 0.08; }
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    cam.position.set(eye.x + right.x * bobX + sx, eye.y + bobY - this.landDip - this.stepOffset * 0.6 + sy, eye.z + right.z * bobX);
    cam.rotation.order = 'YXZ';
    cam.rotation.y = this.yaw + this.recoilYaw * 0.3;
    cam.rotation.x = this.pitch - this.recoilPitch * 0.3 + (this.landDip * 0.8);
    cam.rotation.z = this.leanCur * 0.14;
  }

  updateVM(dt, dead) {
    if (!this.vmScene || !this.vmGun) return;
    const def = this.curDef(); const id = this.curSlot()?.id;
    const pose = POSE[def?.vm || 'pistol'] || POSE.pistol;
    const adsK = this.adsT;
    const baseX = pose.hip[0] + (pose.ads[0] - pose.hip[0]) * adsK;
    const baseY = pose.hip[1] + (pose.ads[1] - pose.hip[1]) * adsK;
    const baseZ = pose.hip[2] + (pose.ads[2] - pose.hip[2]) * adsK;
    // bob & sway
    const hsp = Math.hypot(this.hvel.x, this.hvel.z);
    const bobK = this.onGround ? Math.min(1, hsp / 4.35) * (1 - adsK * 0.75) : 0;
    const bobX = Math.sin(this.bobT) * 0.012 * bobK, bobY = Math.abs(Math.cos(this.bobT)) * 0.012 * bobK;
    const idle = Math.sin(performance.now() * 0.0013) * 0.004 * (1 - adsK * 0.6);
    // reload animation
    let rlY = 0, rlRX = 0, rlRZ = 0;
    if (this.reloading) { const k = Math.sin(Math.min(1, this.reloadT / this.reloadDur) * Math.PI); rlY = -0.14 * k; rlRX = 0.75 * k; rlRZ = 0.25 * k; }
    // switch dip
    const sw = this.switchT / 0.36; const swY = -0.32 * Math.pow(sw, 1.3);
    // recoil kick
    let kz = this.vmKick * 0.085, krx = this.vmKickRot * 0.16;
    // crouch & lean
    const crY = this.crouching ? 0.015 : 0;
    const leanX = this.leanCur * 0.045 * (1 - adsK * 0.7);
    const swayX = this.vmSwayX * (1 - adsK * 0.65), swayY = -this.vmSwayY * (1 - adsK * 0.65);
    const g = this.vmGun;
    g.position.set(baseX + bobX + leanX + swayX, baseY + bobY + idle + rlY + swY + swayY + crY, baseZ + kz);
    g.rotation.set(krx + rlRX + this.vmSwayY * 2 + (dead ? 0.5 : 0), this.vmSwayX * 2 + (1 - adsK) * 0.035, rlRZ + (this.reloading ? this.leanCur * 0.12 : 0));
    // hide weapon fully when scoped or switching
    const hidden = (def?.scope && this.adsT > 0.8) || this.switchT > 0.3 || !this.alive;
    g.visible = !hidden;
    if (this.vmFlash) {
      if (this.vmFlashT > 0) {
        this.vmFlashT -= dt;
        this.vmFlash.visible = this.vmFlashT > 0 && !hidden && this.vmGun;
        if (this.vmFlashT <= 0) this.vmFlash.visible = false;
      } else this.vmFlash.visible = false;
    }
    this.vmCam.aspect = this.camera.aspect; this.vmCam.updateProjectionMatrix();
  }

  renderVM(renderer) {
    if (!this.vmScene || !this.vmRoot) return;
    if (!this.alive) return;
    // make sure flash sprite is positioned at the muzzle each frame
    if (this.vmFlash && this.vmFlash.visible && this.vmGun && this.vmMuzzle) {
      const p = this.vmMuzzle.clone(); this.vmGun.localToWorld(p); this.vmRoot.worldToLocal(p); this.vmFlash.position.copy(p);
      this.vmFlash.scale.setScalar(0.2 + Math.random() * 0.08);
      this.vmFlash.material.rotation = Math.random() * 6.283;
    }
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.vmScene, this.vmCam);
    renderer.autoClear = true;
  }
}
