// Enemy and NPC AI: senses, patrols, combat, alarms, civilians, scripted allies.
import * as THREE from 'three';
import { Character } from './character.js';
import { WEAPONS, buildPropModel } from './weapons.js';

export const ENEMY_GUNS = {
  pp7:    { dmg: 7,  rpm: 230, burst: [2, 3], spread: 3.4, range: 26, acc: 0.55, sfx: 'shot_pistol', loud: 22, weaponKind: 'pistol', muzzle: 0.55 },
  dd44:   { dmg: 9,  rpm: 210, burst: [2, 3], spread: 3.8, range: 28, acc: 0.58, sfx: 'shot_pistol', loud: 24, weaponKind: 'pistol', muzzle: 0.55 },
  kf7:    { dmg: 8,  rpm: 460, burst: [3, 5], spread: 3.8, range: 34, acc: 0.52, sfx: 'shot_rifle', loud: 28, weaponKind: 'rifle', muzzle: 0.8 },
  zmg:    { dmg: 7,  rpm: 640, burst: [5, 8], spread: 4.6, range: 26, acc: 0.48, sfx: 'shot_smg', loud: 26, weaponKind: 'rifle', muzzle: 0.7 },
  shotgun:{ dmg: 5,  pellets: 5, rpm: 55, burst: [1, 2], spread: 5.5, range: 15, acc: 0.6, sfx: 'shot_shotgun', loud: 32, weaponKind: 'rifle', muzzle: 0.8 },
  rcp90:  { dmg: 7,  rpm: 660, burst: [6, 10], spread: 4.0, range: 36, acc: 0.52, sfx: 'shot_smg', loud: 29, weaponKind: 'rifle', muzzle: 0.7 },
  sniper: { dmg: 24, rpm: 30, burst: [1, 1], spread: 1.4, range: 60, acc: 0.62, sfx: 'shot_sniper', loud: 34, weaponKind: 'sniper', muzzle: 1.0 },
};

const TYPE_DEFAULTS = {
  guard:    { char: 'soldier', gun: 'kf7', hp: 72, hostile: true, dropGun: 'kf7', speed: 2.1, bark: ['There he is!', 'Intruder! Stop him!', 'Get him!'] },
  officer:  { char: 'officer', gun: 'dd44', hp: 88, hostile: true, dropGun: 'dd44', speed: 2.4, officer: true, bark: ['Sound the alarm!', 'Intruder in the sector!'] },
  heavy:    { char: 'heavy', gun: 'zmg', hp: 210, hostile: true, dropGun: 'zmg', speed: 1.6, armored: true, bark: ['You are dead, agent!'] },
  crew:     { char: 'crew', gun: 'kf7', hp: 70, hostile: true, dropGun: 'kf7', speed: 2.1, bark: ['He is on board!', 'Stop him!'] },
  merc:     { char: 'merc', gun: 'kf7', hp: 80, hostile: true, dropGun: 'kf7', speed: 2.4, bark: ['Contact!', 'Over there!'] },
  sniper:   { char: 'soldier', gun: 'sniper', hp: 65, hostile: true, dropGun: 'sniper', speed: 1.8, bark: ['Target acquired!'] },
  shotgunner:{ char: 'crew', gun: 'shotgun', hp: 95, hostile: true, dropGun: 'shotgun', speed: 2.3, bark: ['Move in!'] },
  scientist:{ char: 'scientist', gun: null, hp: 40, hostile: false, civilian: true, speed: 2.0, dropGun: null, bark: ['Please! I am only a scientist!', 'Do not shoot!', 'Help!'] },
  hostage:  { char: 'hostage', gun: null, hp: 40, hostile: false, civilian: true, speed: 3.2, dropGun: null, hostage: true, bark: ['Thank you! God bless you!', 'Over here — quickly!'] },
  ally:     { char: 'ally', gun: null, hp: 999, hostile: false, invulnerable: true, speed: 2.2, dropGun: null, weaponKind: 'rifle' },
  voss:     { char: 'voss', gun: null, hp: 999, hostile: false, invulnerable: true, speed: 2.1, dropGun: null, weaponKind: null },
  boss:     { char: 'boss', gun: 'rcp90', hp: 420, hostile: true, invulnerable: false, armored: true, speed: 2.6, dropGun: 'rcp90', boss: true, bark: ['You are in my way, Crow.', 'No one leaves this island alive!'] },
};

const HP_MUL = [0.85, 1.0, 1.18];
const DMG_MUL = [0.62, 0.88, 1.12];
const ACC_MUL = [0.55, 0.85, 1.12];
const SIGHT_MUL = [0.85, 1.0, 1.15];
const DETECT_MUL = [0.62, 0.9, 1.15];
const REACT_DELAY = [0.75, 0.5, 0.3];
const SURRENDER_KNEEL_AFTER = 3.2; // seconds with arms straight up before the soldier kneels

export class Enemy {
  constructor(game, def) {
    this.game = game; this.def = def || {};
    const type = def.type || 'guard';
    this.type = type;
    const baseTd = TYPE_DEFAULTS[type] || TYPE_DEFAULTS.guard;
    const td = def.bark ? { ...baseTd, bark: def.bark } : baseTd;
    this.td = td;
    this.id = def.id || (type + '_' + Math.random().toString(36).slice(2, 7));
    this.name = def.name || td.char;
    this.hostile = def.hostile ?? td.hostile;
    this.civilian = !!td.civilian; this.hostage = !!td.hostage; this.invulnerable = def.invulnerable ?? !!td.invulnerable;
    this.armored = def.armored ?? !!td.armored; this.officer = def.officer ?? !!td.officer; this.boss = !!td.boss;
    this.tag = def.tag || null; this.group = def.group || def.tag || 'default';
    this.diff = game.difficulty || 0;
    const hpBase = def.hp ?? td.hp;
    this.maxHp = Math.round(hpBase * (this.hostile ? HP_MUL[this.diff] : 1)); this.hp = this.maxHp;
    const gunId = def.weapon === null ? null : (def.weapon || td.gun);
    this.gunId = gunId; this.gun = gunId ? ENEMY_GUNS[gunId] : null;
    this.dropGun = def.dropGun !== undefined ? def.dropGun : (this.gunId && td.dropGun !== null ? (def.dropWeapon || td.dropGun || this.gunId) : null);
    this.pos = new THREE.Vector3(def.x ?? 0, def.y ?? 0, def.z ?? 0);
    this.yaw = def.yaw ?? def.facing ?? 0;
    this.home = { x: this.pos.x, y: this.pos.y, z: this.pos.z, yaw: this.yaw };
    this.patrol = (def.patrol || []).map((p) => Array.isArray(p) ? { x: p[0], z: p[1], wait: p[2] ?? 0 } : p);
    this.patrolIdx = 0; this.waitT = def.wait ?? 1 + Math.random() * 2;
    this.stationary = def.stationary ?? (this.patrol.length === 0);
    this.speed = def.speed ?? td.speed;
    this.sightRange = (def.sightRange ?? 26) * SIGHT_MUL[this.diff];
    this.alarmProp = def.alarm || null;
    this.alarmRunner = def.alarmRunner ?? (this.officer && !!def.alarm);
    this.onDeath = def.onDeath || null;
    this.onAlert = def.onAlert || null;
    this.scriptName = def.script || null;
    this.facingLock = def.facingLock ?? false;
    this.hittable = def.hittable !== false;
    this.cowerPose = 0;
    this.char = new Character(def.char || td.char, { palette: def.palette, gunId: this.gun ? this.gunId : null, weaponKind: def.weaponKind ?? (this.gun ? this.gun.weaponKind : (td.weaponKind ?? null)), scale: def.scale, name: def.name, tag: def.tag, id: def.id, variant: def.variant });
    this.scale = this.char.scale;
    this.mesh = this.char.group; this.mesh.position.copy(this.pos); this.mesh.rotation.y = this.yaw + Math.PI;
    game.scene.add(this.mesh);
    // state
    this.alive = true;
    this.state = def.state || (this.hostage ? 'bound' : (this.patrol.length ? 'patrol' : 'idle'));
    this.stateT = 0; this.detect = 0; this.lastSeen = null; this.thinkT = Math.random() * 0.15;
    this.fireCd = 0; this.burstLeft = 0; this.burstPause = 0; this.strafeDir = Math.random() > 0.5 ? 1 : -1; this.strafeT = 1 + Math.random() * 2;
    this.vy = 0; this.onGround = true; this.hvel = new THREE.Vector2(0, 0);
    this.moveTarget = null; this.onArrive = null; this.pathSpeed = this.speed;
    this.alarmT = 0; this.searchT = 0;
    this.aiming = false; this.moving = false; this.aimPitch = 0; this.cower = false;
    this.deadT = 0; this.hitFlash = 0;
    this.facingYaw = this.yaw;
    this.wasThreatened = false;
    this.fixedYaw = def.yaw ?? null;
    this.gunLaid = false; this.laidGun = null;   // gun set down in the snow when kneeling after surrender
  }

  hitParts() {
    const s = this.scale, p = this.pos, cr = 1 - 0.36 * this.cowerPose;
    return [
      { x: p.x, y: p.y + 1.62 * s * cr, z: p.z, r: 0.2 * s, part: 'head' },
      { x: p.x, y: p.y + 1.16 * s * cr, z: p.z, r: 0.32 * s, part: 'torso' },
      { x: p.x, y: p.y + 0.56 * s * cr, z: p.z, r: 0.27 * s, part: 'legs' },
    ];
  }
  eyePos() { return new THREE.Vector3(this.pos.x, this.pos.y + 1.58 * this.scale, this.pos.z); }
  forward() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  distanceToPlayer() { const p = this.game.player.pos; return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }

  // ---------- damage ----------
  damage(amount, info = {}) {
    if (!this.alive) return;
    if (this.invulnerable) {
      if (info.point) this.game.fx.sparks(info.point, 3, { color: 0xffd08a, speed: 2 });
      return;
    }
    if (this.civilian) { amount = amount * 1.0; }
    if (this.armored && info.part !== 'head') amount *= 0.72;
    this.hp -= amount; this.hitFlash = 0.2; this.char.flinch = 1;
    const g = this.game;
    if (info.source === 'player' || info.source === 'explosion' || info.source === 'tank' || info.source === 'barrel') g.stats.damageDealt += amount;
    if (this.hp <= 0) { this.die(info); return; }
    if (this.civilian) { this.alertCivilian(true); return; }
    if (!this.hostile) return;
    if (this.state === 'surrender') { this.lastSeen = g.player.pos.clone(); return; }
    if (this.state !== 'combat' && this.state !== 'alarmRun') this.enterCombat(info.dir ? this.pos.clone().addScaledVector(info.dir, -1) : g.player.pos, true);
    else this.lastSeen = g.player.pos.clone();
    // chance to surrender when badly hurt; a surrender is permanent
    const chance = this.boss ? 0 : (this.def.surrenderChance ?? (this.diff === 0 ? 0.4 : this.diff === 1 ? 0.3 : 0.18));
    if (this.hp < this.maxHp * 0.34 && Math.random() < chance) {
      this.state = 'surrender'; this.stateT = 0; this.burstLeft = 0; this.moveTarget = null; this.aiming = false;
      g.stats.surrenders++;
      this.bark(['Do not shoot! I surrender!', 'Please! No more!', 'I give up!'], 0.5);
    }
  }

  die(info = {}) {
    const g = this.game;
    const wasSurrendered = this.state === 'surrender';
    this.alive = false; this.hp = 0; this.state = 'dead'; this.aiming = false;
    const fallDir = info.dir ? new THREE.Vector3(info.dir.x, 0, info.dir.z) : new THREE.Vector3();
    // fall away from shooter (rig rotates backward relative to facing)
    this.char.deadDir = info.dir ? (Math.random() > 0.5 ? 1 : -1) : -1;
    if (this.civilian) { g.audio.sfx('grunt', { pitch: 1.3, vol: 0.7 }); } else g.audio.sfx('alarm_death', { vol: 0.65 });
    if (this.civilian) { this.char.setWeaponKind('none'); }
    // drop weapon (a surrendered soldier's gun is already lying in the snow, not as a pickup)
    if (this.dropGun && !this.civilian && !this.gunLaid) {
      const wdef = WEAPONS[this.dropGun];
      const amt = Math.round((wdef.clip || 8) * 1.35);
      g.world.pickup('weapon', this.dropGun, this.pos.x, this.pos.y + 0.1, this.pos.z, { ammo: amt, scale: 0.9 });
    }
    // hand the current pose to the ragdoll: the shot direction and the body's own velocity kick it over
    if (this.char.startRagdoll) this.char.startRagdoll({ dir: fallDir, part: info.part, vel: new THREE.Vector3(this.hvel.x, 0, this.hvel.z), strength: info.source === 'explosion' ? 3.6 : info.source === 'tank' || info.source === 'barrel' ? 3.2 : (info.part === 'head' ? 2.4 : 2.0) }, g.world);
    if (this.hostile) {
      g.stats.kills++;
      if (info.part === 'head') g.stats.headshots++;
      if (wasSurrendered) g.stats.surrenderedKills++;
    }
    if (this.boss) g.onBossDown(this);
    g.onEnemyKilled(this, info);
    if (this.onDeath) this.onDeath(g, this, info);
  }

  // ---------- state transitions ----------
  enterCombat(threatPos, fromDamage = false, fromAlert = false) {
    if (!this.hostile || !this.alive || this.state === 'surrender') return;
    if (this.state === 'combat' || this.state === 'alarmRun') { if (!fromDamage) this.lastSeen = threatPos.clone(); return; }
    this.state = 'combat'; this.stateT = 0; this.cower = false;
    this.lastSeen = threatPos ? threatPos.clone() : this.game.player.pos.clone();
    this.detect = 1; this.reactT = REACT_DELAY[this.diff] * (fromDamage ? 0.55 : 1);
    this.bark(this.td.bark, 0.75);
    if (!fromAlert) this.game.alertGroup(this.group, this.pos, this);
    if (this.boss) this.game.onBossEngaged(this);
    if (this.onAlert) this.onAlert(this.game, this);
  }

  bark(lines, chance = 0.6, force = false) {
    if (!lines || !lines.length) return;
    if (!force && Math.random() > chance) return;
    const g = this.game; const now = g.elapsed;
    if (!force && now - g.lastBarkT < 1.4) return;
    g.lastBarkT = now;
    const txt = lines[Math.floor(Math.random() * lines.length)];
    const who = this.boss ? this.name : (this.hostile ? 'Soldier' : '');
    g.hud.subtitle(`${who ? who + ': ' : ''}${txt}`, 2.0);
    g.audio.sfx('grunt', { vol: 0.5, pitch: 0.8 + Math.random() * 0.5 });
  }

  alertCivilian(byPlayer = false) {
    if (!this.alive || !this.civilian) return;
    if (this.hostage) return;
    if (this.state === 'flee' || this.state === 'cower') return;
    this.state = 'flee'; this.stateT = 0; this.fleeDir = new THREE.Vector3(this.pos.x - this.game.player.pos.x, 0, this.pos.z - this.game.player.pos.z).normalize();
    if (this.fleeDir.lengthSq() < 0.01) this.fleeDir.set(1, 0, 0);
    this.bark(this.td.bark, 0.9);
  }

  // hearing
  onNoise(pos, radius, kind, source) {
    if (!this.alive) return;
    const d = Math.hypot(pos.x - this.pos.x, pos.z - this.pos.z);
    if (this.civilian) { if (d < Math.max(radius, 12)) this.alertCivilian(); return; }
    if (!this.hostile) return;
    if (d > radius) return;
    if (this.state === 'combat' || this.state === 'alarmRun') { if (kind === 'gun') this.lastSeen = pos.clone(); return; }
    if (this.state === 'surrender') return;
    if (kind === 'gun' && radius >= 14) {
      if (d < 2.2 && this.game.world.losClear(this.eyePos(), new THREE.Vector3(pos.x, pos.y, pos.z), {})) { this.enterCombat(pos, false); return; }
      this.state = 'search'; this.stateT = 0; this.searchT = 6; this.lastSeen = new THREE.Vector3(pos.x, pos.y, pos.z);
      this.moveTarget = { x: pos.x, z: pos.z, y: pos.y ?? this.pos.y }; this.detect = Math.max(this.detect, 0.45);
    } else if (kind === 'step' && d < radius) {
      if (this.state === 'idle' || this.state === 'patrol') { this.state = 'suspicious'; this.stateT = 0; this.searchT = 3.5; this.lastSeen = new THREE.Vector3(pos.x, pos.y, pos.z); this.moveTarget = null; }
    }
  }

  // scripted helpers
  orderMove(x, z, opts = {}) {
    if (!this.alive) return;
    this.moveTarget = { x, z, y: opts.y ?? this.pos.y }; this.pathSpeed = opts.speed ?? this.speed; this.run = opts.run ?? true;
    this.onArrive = opts.onArrive || null; this.state = 'scriptedMove'; this.stateT = 0; this.arriveDist = opts.arriveDist ?? 0.6;
    this.cower = false;
    this.fixedYaw = null; this.faceTarget = opts.face ? { x: opts.face[0], z: opts.face[1] } : null;
  }
  faceTo(x, z) { const dx = x - this.pos.x, dz = z - this.pos.z; this.yaw = Math.atan2(-dx, -dz); }
  freeHostage() {
    if (!this.alive || !this.hostage || this.state !== 'bound') return;
    this.state = 'scriptedMove'; this.cower = false;
    const g0 = this.goal || { x: this.pos.x + 6, z: this.pos.z + 6 };
    const legs = Array.isArray(g0) ? g0.slice() : [g0];
    const next = () => {
      const p = legs.shift();
      if (!p) { this.removeMe = true; return; }
      this.moveTarget = { x: p.x, z: p.z, y: this.pos.y };
      this.arriveDist = p.arriveDist ?? (legs.length ? 0.35 : 0.7);
      this.onArrive = next;
    };
    this.pathSpeed = 3.4;
    next();
    this.bark(this.td.bark, 1, true);
  }

  // ---------- main update ----------
  update(dt) {
    const g = this.game, player = g.player, w = g.world;
    if (!this.alive) { this.deadT += dt; this.char.updateDead(dt, g.world); return; }
    if (g.testNoAI) { this.char.animate(dt, { idle: true }); return; }
    if (this.hitFlash > 0) this.hitFlash -= dt;
    this.stateT += dt;
    if (this.fireCd > 0) this.fireCd -= dt;
    if (this.reactT > 0) this.reactT -= dt;

    // ---- scripted movement (allies, Voss, freed hostages, ordered moves) ----
    if (this.state === 'scriptedMove' || this.state === 'bound' || this.state === 'flee' || this.state === 'cower') {
      if (this.state === 'bound') { this.cower = true; this.animate(dt, { cower: true }); return; }
      if (this.state === 'cower') { this.cower = true; this.animate(dt, { cower: true }); return; }
      if (this.state === 'flee') {
        // run away from threat for a while, then cower
        this.stateT += 0;
        const flee = new THREE.Vector3(this.pos.x - player.pos.x, 0, this.pos.z - player.pos.z);
        if (flee.lengthSq() < 0.01) flee.set(1, 0, 0); flee.normalize();
        const spd = this.speed * 1.55;
        this.cower = false;
        const hit = this.moveBy(flee.x * spd * dt, flee.z * spd * dt, dt);
        if (hit || this.stateT > 4.5) { this.state = 'cower'; this.stateT = 0; }
        this.faceDir(flee.x, flee.z, dt, 10);
        this.animate(dt, { moving: true, speed: spd, cower: false });
        return;
      }
      // scriptedMove
      if (this.moveTarget && !this.cower) {
        const dx = this.moveTarget.x - this.pos.x, dz = this.moveTarget.z - this.pos.z; const d = Math.hypot(dx, dz);
        if (d < (this.arriveDist || 0.6)) {
          this.moveTarget = null;
          if (this.onArrive) { const cb = this.onArrive; this.onArrive = null; cb(this); }
          if (!this.moveTarget) this.state = 'scripted';
        } else {
          const spd = this.pathSpeed || this.speed; const ux = dx / d, uz = dz / d;
          this.moveBy(ux * spd * dt, uz * spd * dt, dt);
          this.faceDir(ux, uz, dt, 9);
        }
      }
      if (this.faceTarget) {
        const dx = this.faceTarget.x - this.pos.x, dz = this.faceTarget.z - this.pos.z;
        if (Math.hypot(dx, dz) > 0.2) this.faceDir(dx, dz, dt, 6);
      }
      if (this.state === 'scripted' && this.cb) { const cb = this.cb; this.cb = null; cb(this); }
      this.animate(dt, { moving: !!this.moveTarget, speed: this.pathSpeed || 2, aiming: false, cower: false });
      return;
    }

    // ---- perception ----
    const eye = this.eyePos(); const ppos = player.pos;
    const pCenter = new THREE.Vector3(ppos.x, ppos.y + player.eyeHeight(), ppos.z);
    const toP = new THREE.Vector3().subVectors(pCenter, eye); const distP = toP.length(); toP.divideScalar(distP || 1);
    const fwd = this.forward(); const fdot = toP.x * fwd.x + toP.z * fwd.z;
    const visible = player.alive && distP < this.sightRange && (fdot > 0.02 || distP < 2.4 || this.state === 'combat' || this.state === 'alarmRun' || this.state === 'search' || this.state === 'suspicious' || this.state === 'surrender') && w.losClear(eye, pCenter, { ignoreTag: 'door' });
    // light/concealment modifiers
    let visMul = DETECT_MUL[this.diff];
    if (player.crouching) visMul *= 0.62;
    if (Math.hypot(player.hvel.x, player.hvel.z) > 5.2) visMul *= 1.25;
    if (g.playerFlashlight) visMul *= 1;
    if (this.game.meta?.stealthBonus) visMul *= 0.8;
    if (this.state === 'surrender') {
      // Permanent: arms fully up first, then kneel with hands over the head like a scientist.
      const kneeling = this.stateT >= SURRENDER_KNEEL_AFTER;
      this.cower = kneeling; this.aiming = false;
      this.yaw = Math.atan2(-(player.pos.x - this.pos.x), -(player.pos.z - this.pos.z));
      this.mesh.rotation.y = this.yaw + Math.PI;
      if (kneeling && !this.gunLaid) this.layDownGun();
      this.animate(dt, kneeling ? { surrender: false, cower: true, aiming: false } : { surrender: true, aiming: false, cower: false });
      return;
    }

    switch (this.state) {
      case 'idle': case 'patrol': case 'suspicious': case 'search': {
        // detection accumulation
        if (visible && distP < this.sightRange) {
          const proximity = distP < 3 ? 3.2 : distP < 7 ? 1.7 : 1;
          const angleFactor = Math.max(0.25, fdot);
          this.detect += dt * visMul * proximity * angleFactor * (this.state === 'suspicious' || this.state === 'search' ? 1.8 : 1);
          if (this.detect > 0.42 && this.state !== 'suspicious' && this.state !== 'search') {
            this.state = 'suspicious'; this.stateT = 0; this.searchT = 4; this.lastSeen = pCenter.clone();
            this.bark(['Hm? Who is there?', 'Did you hear that?', 'What was that?'], 0.35);
          }
          if (this.detect >= 1) { this.enterCombat(pCenter, false); break; }
        } else {
          this.detect = Math.max(0, this.detect - dt * 0.35);
        }
        // state logic
        if (this.state === 'patrol') {
          if (this.patrol.length) {
            const tgt = this.patrol[this.patrolIdx];
            const dx = tgt.x - this.pos.x, dz = tgt.z - this.pos.z, d = Math.hypot(dx, dz);
            if (d < 0.45) {
              this.waitT -= dt;
              if (this.waitT <= 0) { this.patrolIdx = (this.patrolIdx + 1) % this.patrol.length; this.waitT = this.patrol[this.patrolIdx].wait ?? 0.6; }
              this.faceHomeT = (this.faceHomeT ?? 0) - dt;
              const homeYaw = this.home.yaw || 0; this.faceYawTo(homeYaw, dt, 3);
              this.animate(dt, { moving: false, aiming: false });
            } else {
              const spd = this.speed * 0.72; const ux = dx / d, uz = dz / d;
              const hit = this.moveBy(ux * spd * dt, uz * spd * dt, dt);
              if (hit) this.waitT = 0.1, this.patrolIdx = (this.patrolIdx + 1) % this.patrol.length;
              this.faceDir(ux, uz, dt, 6);
              this.animate(dt, { moving: true, speed: spd, aiming: false });
            }
          } else { this.state = 'idle'; }
        } else if (this.state === 'suspicious') {
          // turn toward last seen / noise
          if (this.lastSeen && !this.faceTarget) this.faceTarget = { x: this.lastSeen.x, z: this.lastSeen.z };
          if (this.faceTarget) this.faceDir(this.faceTarget.x - this.pos.x, this.faceTarget.z - this.pos.z, dt, 5);
          this.searchT -= dt;
          if (this.detect > 0.7 && visible) {
            // advance toward the intruder cautiously
            const ux = (ppos.x - this.pos.x), uz = (ppos.z - this.pos.z); const d = Math.hypot(ux, uz) || 1;
            const spd = this.speed * 0.8; this.moveBy((ux / d) * spd * dt, (uz / d) * spd * dt, dt);
            this.animate(dt, { moving: true, speed: spd, aiming: true, aimPitch: (this.lastSeen ? (this.lastSeen.y - eye.y) / Math.max(4, distP) : 0) });
          } else this.animate(dt, { moving: false, aiming: this.detect > 0.55 });
          if (this.searchT <= 0 && !visible) { this.state = this.patrol.length ? 'patrol' : 'idle'; this.faceTarget = null; this.detect *= 0.5; }
          if (this.detect > 0.7 && visible) this.enterCombat(pCenter, false);
        } else if (this.state === 'search') {
          this.searchT -= dt;
          if (visible && distP < this.sightRange * 0.8) { this.detect += dt * visMul * 2.5; if (this.detect >= 0.8) { this.enterCombat(pCenter, false); break; } }
          let moving = false;
          if (this.moveTarget) {
            const dx = this.moveTarget.x - this.pos.x, dz = this.moveTarget.z - this.pos.z, d = Math.hypot(dx, dz);
            if (d > 0.8) {
              const spd = this.speed * 0.9; const ux = dx / d, uz = dz / d;
              this.moveBy(ux * spd * dt, uz * spd * dt, dt); this.faceDir(ux, uz, dt, 7); moving = true;
              if (this.onArriveCheck && this.moveTarget) { /* noop */ }
            } else { this.moveTarget = null; this.faceTarget = { x: this.lastSeen.x, z: this.lastSeen.z }; }
          } else if (this.faceTarget) this.faceDir(this.faceTarget.x - this.pos.x, this.faceTarget.z - this.pos.z, dt, 4);
          this.animate(dt, { moving, speed: this.speed * 0.9, aiming: false });
          if (this.searchT <= 0) { this.state = this.patrol.length ? 'patrol' : 'idle'; this.faceTarget = null; this.detect = 0; if (this.patrol.length) { /* resume */ } }
        } else {
          // idle: look around, face initial yaw
          this.faceYawTo(this.home.yaw || 0, dt, 2.5);
          this.animate(dt, { moving: false, aiming: false });
        }
        break;
      }
      case 'combat': case 'alarmRun': {
        if (!player.alive) { this.animate(dt, { moving: false, aiming: false }); break; }
        this.lastSeen = ppos.clone();
        // alarm runner: sprint to alarm and pull it
        if (this.alarmRunner && this.alarmProp && this.alarmProp.alive && !g.alarmState.active) {
          const ap = this.alarmProp.pos; const dx = ap.x - this.pos.x, dz = ap.z - this.pos.z; const d = Math.hypot(dx, dz);
          if (d > 1.45) {
            const spd = this.speed * 1.8; const ux = dx / d, uz = dz / d;
            this.moveBy(ux * spd * dt, uz * spd * dt, dt); this.faceDir(ux, uz, dt, 9);
            this.animate(dt, { moving: true, speed: spd, aiming: false });
            this.alarmT = 0; break;
          } else {
            this.alarmT += dt; this.faceDir(dx, dz, dt, 10);
            this.animate(dt, { moving: false, aiming: false });
            if (this.alarmT > 0.85) { this.alarmT = 0; g.triggerAlarm(this); this.alarmRunner = false; }
            break;
          }
        }
        // face player
        this.faceDir(ppos.x - this.pos.x, ppos.z - this.pos.z, dt, 8);
        const hasLos = visible || w.losClear(eye, pCenter, { ignoreTag: 'door' });
        const range = this.gun ? this.gun.range : 0;
        this.aiming = hasLos && distP < range && this.reactT <= 0;
        this.aimPitch = Math.atan2(pCenter.y - eye.y, distP);
        let moving = false, mvx = 0, mvz = 0;
        if (!this.stationary) {
          this.strafeT -= dt;
          if (this.strafeT <= 0) { this.strafeT = 1.1 + Math.random() * 1.6; this.strafeDir = Math.random() > 0.5 ? 1 : -1; }
          const toPX = (ppos.x - this.pos.x) / (distP || 1), toPZ = (ppos.z - this.pos.z) / (distP || 1);
          const perpX = -toPZ * this.strafeDir, perpZ = toPX * this.strafeDir;
          if (hasLos && distP < range) {
            // strafe around, keep moderate distance
            const spd = this.speed * 0.72;
            mvx = perpX * spd; mvz = perpZ * spd;
            if (distP < 4 && !this.boss) { mvx -= toPX * spd * 0.9; mvz -= toPZ * spd * 0.9; }
            if (distP > range * 0.8) { mvx += toPX * spd * 0.8; mvz += toPZ * spd * 0.8; }
          } else if (!hasLos) {
            // move toward last known position
            const spd = this.speed;
            mvx = toPX * spd; mvz = toPZ * spd;
          }
          if (mvx || mvz) {
            const hit = this.moveBy(mvx * dt, mvz * dt, dt); moving = true;
            if (hit) this.strafeDir *= -1;
          }
        }
        // firing
        if (this.gun && this.aiming) {
          if (this.burstLeft > 0) {
            if (this.fireCd <= 0) { this.shoot(); this.burstLeft--; this.fireCd = 60 / this.gun.rpm * (this.boss ? 0.8 : 1); if (this.burstLeft === 0) this.burstPause = 0.65 + Math.random() * 0.9; }
          } else if (this.burstPause > 0) this.burstPause -= dt;
          else {
            const b = this.gun.burst; this.burstLeft = b[0] + Math.floor(Math.random() * (b[1] - b[0] + 1));
            this.fireCd = Math.max(this.fireCd, 0.05);
          }
        }
        // lost sight too long -> search
        if (!hasLos) { this.lostT = (this.lostT || 0) + dt; if (this.lostT > 7) { this.state = 'search'; this.searchT = 6; this.moveTarget = { x: ppos.x, z: ppos.z }; this.faceTarget = { x: ppos.x, z: ppos.z }; this.lostT = 0; } }
        else this.lostT = 0;
        this.animate(dt, { moving, speed: this.speed * 0.75, aiming: this.aiming || this.reactT > 0, aimPitch: this.aimPitch });
        break;
      }
      default:
        this.animate(dt, { aiming: false });
    }
  }

  shoot() {
    const g = this.game, player = g.player, gun = this.gun;
    g.audio.sfx(gun.sfx, { vol: 0.62, delay: 0 });
    const eye = this.eyePos();
    const target = new THREE.Vector3(player.pos.x, player.pos.y + player.eyeHeight() - 0.25, player.pos.z);
    const pellets = gun.pellets || 1;
    let hitAny = false;
    for (let p = 0; p < pellets; p++) {
      const to = target.clone().sub(eye); const dist = to.length(); to.divideScalar(dist);
      const sp = (gun.spread * Math.PI / 180) / ACC_MUL[this.diff];
      const ang = Math.random() * 6.283, r = Math.sqrt(Math.random()) * sp;
      const up = new THREE.Vector3(0, 1, 0); const right = new THREE.Vector3().crossVectors(to, up).normalize(); const upv = new THREE.Vector3().crossVectors(right, to).normalize();
      const dir = to.clone().addScaledVector(right, Math.cos(ang) * r).addScaledVector(upv, Math.sin(ang) * r).normalize();
      // hit chance model
      const hsp = Math.hypot(player.hvel.x, player.hvel.z);
      let chance = gun.acc * ACC_MUL[this.diff];
      chance *= Math.max(0.18, 1 - Math.max(0, dist - 5) / gun.range * 0.78);
      if (hsp > 5.2) chance *= 0.55; else if (hsp > 1.2) chance *= 0.8;
      if (player.crouching) chance *= 0.85;
      if (dist < 4) chance *= 1.15;
      const hit = Math.random() < chance;
      const end = eye.clone().addScaledVector(dir, Math.min(dist + (hit ? 0 : 3 + Math.random() * 3), 80));
      // check world block
      const wh = g.world.raycast(eye, dir, end.distanceTo(eye) - 0.3, { hitEnemies: false, ignoreEntity: this });
      const stop = wh ? wh.point : end;
      g.fx.tracer(eye.clone().addScaledVector(dir, 0.55).add(new THREE.Vector3(0, -0.1, 0)), stop, 0xffd68a, 0.02);
      g.fx.muzzleLight(eye.clone().addScaledVector(dir, 0.7), this.boss ? 0xff9a5a : 0xffc97a, 14);
      if (hit && !wh) {
        const dmg = gun.dmg * DMG_MUL[this.diff] * (0.8 + Math.random() * 0.4) * (dist < 8 ? 1.1 : 1);
        player.takeDamage(dmg, this.pos.clone());
        hitAny = true;
      }
    }
  }

  // ---------- movement helpers ----------
  moveBy(dx, dz, dt) {
    const w = this.game.world;
    this.vy -= 20 * dt;
    const res = w.moveBody(this, dx, this.vy * dt, dz, 0.34, 1.75 * this.scale, 0.42);
    this.onGround = res.grounded;
    if (res.grounded && this.vy < 0) this.vy = 0;
    return res.hitX || res.hitZ;
  }
  faceDir(dx, dz, dt, speed = 8) {
    if (Math.abs(dx) + Math.abs(dz) < 1e-5) return;
    const target = Math.atan2(-dx, -dz);
    let d = target - this.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    this.yaw += d * Math.min(1, dt * speed);
  }
  faceYawTo(target, dt, speed = 4) {
    if (this.fixedYaw !== null) target = this.fixedYaw;
    let d = target - this.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    this.yaw += d * Math.min(1, dt * speed);
  }

  // When a surrendering soldier kneels, the gun leaves the hand and lies down in the snow in
  // front of them. The loose mesh is scenery only: it has no pickup and no interact entry, so the
  // player cannot take it (and killing the kneeling soldier does not turn it into a pickup).
  layDownGun() {
    const id = this.gunId, w = this.game.world;
    if (!id || !w || !w.root) return;
    this.gunLaid = true;
    this.char.setWeaponKind('none');
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const x = this.pos.x + fx * 0.58, z = this.pos.z + fz * 0.58;
    let gy = this.pos.y;
    const hit = w.raycast(new THREE.Vector3(x, gy + 0.8, z), new THREE.Vector3(0, -1, 0), 2.2, { hitEnemies: false });
    if (hit) gy = hit.point.y;
    const holder = new THREE.Group();
    const gun = buildPropModel(id);
    gun.rotation.z = Math.PI / 2;                 // rolled onto its side
    holder.add(gun);
    holder.rotation.y = this.yaw + 0.6;           // lying across the snow in front of the knees
    holder.position.set(x, gy, z);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder);
    holder.position.y += gy + 0.006 - box.min.y;  // rest the lowest point on the ground
    w.root.add(holder);
    this.laidGun = holder;
  }

  animate(dt, st) {
    this.cowerPose = st.cower ? 1 : 0; // for hitParts (instant-ish; CharAnim smooths visually)
    this.char.animate(dt, st);
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.yaw + Math.PI;
  }

  dispose() {
    this.game.scene.remove(this.mesh);
    if (this.laidGun) { if (this.laidGun.parent) this.laidGun.parent.remove(this.laidGun); this.laidGun = null; }
    // character geometry is shared between instances; only drop the per-instance skeleton
    if (this.char && this.char.dispose) this.char.dispose();
  }
}
