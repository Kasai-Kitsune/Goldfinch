// Game orchestrator: mission runs, world lifecycle, combat events, progression.
import * as THREE from 'three';
import { input } from '../engine/input.js';
import { audio } from '../engine/audio.js';
import { Fx } from '../engine/fx.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Enemy } from './enemy.js';
import { WEAPONS } from './weapons.js';
import { getMat } from '../engine/textures.js';
import { LEVELS, LEVEL_ORDER } from '../levels/index.js';
import { DIFF_NAMES } from './ui.js';
import { earnedBadges } from './badges.js';

const SAVE_KEY = 'goldfinch.save.v2';
const DEFAULT_SETTINGS = { sens: 1.0, fov: 75, master: 0.8, music: 0.55, sfx: 0.85, autoAim: true, invertY: false, quality: 'high' };
const DIFF_ASSIST = 0;
// Cue tracks preloaded when a mission starts. They play over the mission track while active.
const LEVEL_CUES = { control: ['alarm', 'boss_barros'], cradle: ['alarm', 'boss_kane', 'descent'] };
const DEFAULT_CUES = ['alarm'];

export class Game {
  constructor(renderer, canvas, camera) {
    this.renderer = renderer; this.canvas = canvas; this.camera = camera;
    this.scene = new THREE.Scene();
    this.levels = LEVELS; this.levelOrder = LEVEL_ORDER;
    this.input = input; this.audio = audio;
    this.phase = 'boot'; this.paused = false; this.ending = false;
    this.levelId = null; this.difficulty = 0; this.meta = null; this.world = null;
    this.enemies = []; this.objectives = []; this.hooks = {};
    this.mines = []; this.projectiles = []; this.alarmState = { active: false, t: 0, wave: 0, w1: false, w2: false }; this._bossCue = null;
    this.elapsed = 0; this.stats = this.freshStats();
    this.interactHold = 0; this.lastBarkT = -9; this.muzzleLight = null; this.muzzleFlashT = 0;
    this.intro = null; this.introT = 0; this.endingT = 0; this.endingDelay = 1.6; this.endingKind = 'success'; this.endingInfo = null; this.resultData = null;
    this.settings = { ...DEFAULT_SETTINGS };
    this.progress = { missions: {} };
    this._ignoreUnlock = false;
    this.loadSettings();
    this.fx = new Fx(this);
    this.player = new Player(this);
    this.player.initVM(renderer);
    this.menuTime = 0; this._menuBuilt = false;
    this._bindInput();
  }

  freshStats() { return { shots: 0, hits: 0, kills: 0, headshots: 0, damageTaken: 0, damageDealt: 0, surrenders: 0, surrenderedKills: 0, alarms: 0 }; }
  setHud(hud, ui) { this.hud = hud; this.ui = ui; }

  // ---------- persistence ----------
  loadSettings() {
    try { const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (raw?.settings) this.settings = { ...DEFAULT_SETTINGS, ...raw.settings }; if (raw?.progress) this.progress = raw.progress; } catch (e) { /* ignore */ }
  }
  persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ settings: this.settings, progress: this.progress })); } catch (e) { /* ignore */ } }
  resetSettings() { this.settings = { ...DEFAULT_SETTINGS }; this.applySettings(); }
  applySettings(full = true) {
    const S = this.settings;
    audio.setVolumes(S.master, S.music, S.sfx);
    if (this.world?.sun) this.world.sun.castShadow = S.quality === 'high';
    if (this.menuSun) this.menuSun.castShadow = S.quality === 'high';
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, S.quality === 'high' ? 1.5 : 1));
    if (full) this.player && this.player.syncCamera(0);
    this.persist();
  }
  bestFor(id) { return this.progress.missions[id]?.best || {}; }
  isUnlocked(id) {
    const i = this.levelOrder.indexOf(id); if (i <= 0) return true;
    const prev = this.bestFor(this.levelOrder[i - 1]);
    return Object.keys(prev).length > 0;
  }
  completedCount() { return this.levelOrder.filter((id) => Object.keys(this.bestFor(id)).length > 0).length; }
  nextMissionFrom(id) { const i = this.levelOrder.indexOf(id); if (i < 0 || i >= this.levelOrder.length - 1) return null; const nx = this.levelOrder[i + 1]; return this.isUnlocked(nx) ? nx : null; }
  nextCampaignMission() {
    for (let d = 0; d < 3; d++) for (const id of this.levelOrder) {
      if (!this.bestFor(id)[d]) return { id, diff: d, label: `${this.levels[id].name} · ${DIFF_NAMES[d]}` };
    }
    const id = this.levelOrder[this.levelOrder.length - 1];
    return { id, diff: 2, label: `${this.levels[id].name} · ${DIFF_NAMES[2]}` };
  }
  resetProgress() { this.progress = { missions: {} }; this.persist(); }

  // ---------- input binding ----------
  _bindInput() {
    input.onKey = (code, e) => {
      if (code === 'Tab') {
        if (this.phase === 'playing' && !this.ending) { e.preventDefault(); this.paused ? this.closeWatch() : this.openWatch(); }
      } else if (code === 'Escape') {
        if (this.phase === 'playing' && !this.ending) { this.paused ? this.closeWatch() : this.openWatch(); }
      } else if (code === 'Space' || code === 'Enter') {
        if (this.phase === 'intro') this.skipIntro();
      }
    };
    input.onLockChange = (locked) => {
      if (!locked && this.phase === 'playing' && !this.paused && !this.ending && !this._ignoreUnlock) this.openWatch();
      this._ignoreUnlock = false;
    };
    this.canvas.addEventListener('click', () => { if (this.phase === 'playing' && !this.paused && !input.locked && !input.touch) input.lock(); });
    // tap / click the title card to skip the intro camera
    this.canvas.addEventListener('pointerdown', () => { if (this.phase === 'intro') this.skipIntro(); });
  }

  // ---------- pause / watch ----------
  openWatch() {
    if (this.phase !== 'playing' || this.ending || this.paused) return;
    this.paused = true; this._ignoreUnlock = true; input.setTouchPlaying(false); input.unlock();
    audio.duck(true); audio.sfx('watch');
    this.hud.setPrompt(null, null);
    this.hud.el.hud.classList.add('off');
    this.ui.showWatch('status');
  }
  closeWatch() {
    if (!this.paused) return;
    this.paused = false; this.ui.hideAll(); this.hud.el.hud.classList.remove('off');
    audio.duck(false); audio.sfx('watch');
    input.lock();
  }

  // ---------- level lifecycle ----------
  disposeLevel() {
    for (const e of this.enemies) e.dispose(); this.enemies = [];
    for (const m of this.mines) if (m.mesh) this.scene.remove(m.mesh); this.mines = [];
    for (const p of this.projectiles) if (p.mesh) this.scene.remove(p.mesh); this.projectiles = [];
    if (this.world) { this.world.dispose(); this.world = null; }
    if (this.fx) this.fx.clear();
    if (this.muzzleLight) { this.muzzleLight.intensity = 0; }
    this.scene.fog = null;
  }

  startLevel(levelId, diff = 0) {
    audio.resume();
    this.disposeLevel();
    this.levelId = levelId; this.difficulty = diff; this.meta = LEVELS[levelId];
    this.ending = false; this.paused = false; this.hooks = {}; this.stealthCamerasOff = false;
    this.elapsed = 0; this.stats = this.freshStats(); this.interactHold = 0; this.lastBarkT = -9;
    this.alarmState = { active: false, t: 0, wave: 0, w1: false, w2: false };
    this.objectives = this.meta.objectives.map((o) => ({ id: o.id, text: o.text, diff: o.diff, state: o.diff <= diff ? 'active' : 'hidden' }));
    const world = new World(this, this.meta);
    this.world = world;
    try { this.meta.build(world); } catch (err) { console.error('Level build error:', err); }
    if (world.sun) world.sun.castShadow = this.settings.quality === 'high';
    const loadout = typeof this.meta.loadout === 'function' ? this.meta.loadout(diff) : (this.meta.loadout || {});
    this.player.reset(world.spawnPoint, loadout, diff);
    this.camera.fov = this.settings.fov; this.camera.updateProjectionMatrix();
    this.ui.hideAll(); this.hud.reset(); this.hud.refreshObjectives();
    this.hud.el.hud.classList.remove('off');
    document.getElementById('app').classList.remove('cinema');
    this._bossCue = null;
    if (this.meta.music) audio.playMusic(this.meta.music);
    audio.preload(LEVEL_CUES[levelId] || DEFAULT_CUES);
    this.progress.lastPlayed = levelId; this.persist();
    if (world.introCam) {
      this.phase = 'intro'; this.introT = 0; this.intro = world.introCam;
      this.player.frozen = true;
      this.hud.showTitleCard(this.meta);
      document.getElementById('app').classList.add('cinema');
      this.audio.sfx('radio', { vol: 0.5 });
      input.lock();
    } else {
      this.phase = 'playing'; this.player.frozen = false; input.lock();
    }
  }
  skipIntro() {
    if (this.phase !== 'intro') return;
    this.phase = 'playing'; this.player.frozen = false;
    this.hud.hideTitleCard(); document.getElementById('app').classList.remove('cinema');
    this.player.syncCamera(0); input.lock();
    if (!this._startHintShown) { this._startHintShown = true; this.hud.hint(input.touch ? 'Left stick: move · drag right side: look · FIRE / AIM / USE' : 'WASD move · Mouse look · LMB fire · F interact · Tab Ops Watch', 6); }
  }
  abortToSelect() {
    this.paused = false; this.ending = false; this._ignoreUnlock = true; input.unlock();
    this.disposeLevel(); this.hud.el.hud.classList.add('off'); this.hud.setScope(false);
    document.getElementById('app').classList.remove('cinema'); document.getElementById('fade').classList.remove('active', 'slow');
    audio.duck(false); audio.playMusic('menu');
    this.phase = 'menu'; this.ui.showMenu('select');
  }

  // ---------- objectives ----------
  obj(id) { return this.objectives.find((o) => o.id === id); }
  completeObjective(id, silent = false) {
    const o = this.obj(id); if (!o || o.state === 'done' || o.state === 'failed') return;
    o.state = 'done';
    if (!silent) {
      this.hud.refreshObjectives();
      const active = this.objectives.filter((x) => x.diff <= this.difficulty && !x.optional);
      const allDone = active.every((x) => x.state === 'done');
      if (allDone) this.hud.flashBanner('ALL OBJECTIVES COMPLETE', 'Proceed to extraction', 'done');
      else this.hud.flashBanner('OBJECTIVE COMPLETE', `${o.id} · ${o.text}`, 'done');
      this.audio.sfx('objective');
      if (allDone && this.hooks.onAllComplete) this.hooks.onAllComplete(this);
    }
  }
  failObjective(id, detail) {
    const o = this.obj(id); if (!o) return;
    o.state = 'failed'; this.hud.refreshObjectives();
    this.hud.flashBanner('OBJECTIVE FAILED', `${o.id} · ${o.text}`, 'failed');
    this.audio.sfx('objectiveFail');
    this.fail('OBJECTIVE FAILED', detail || `Objective ${o.id} — ${o.text} — was failed.`);
  }
  allOtherDone(exceptId) { return this.objectives.filter((o) => o.diff <= this.difficulty && o.id !== exceptId && !o.optional).every((o) => o.state === 'done'); }
  objectiveVisible(id) { const o = this.obj(id); return o && o.state !== 'hidden'; }
  objectiveDone(id) { const o = this.obj(id); return !o || o.state === 'done'; }

  // ---------- mission end ----------
  completeMission() {
    if (this.ending) return;
    this.ending = true; this.phase = 'ending'; this.endingKind = 'success'; this.endingT = 0; this.endingDelay = 1.7;
    this.player.frozen = true; this.hud.setPrompt(null, null); this.hud.setScope(false);
    const acc = this.stats.shots > 0 ? this.stats.hits / this.stats.shots : 0;
    const earned = earnedBadges(this.stats);
    const res = { levelId: this.levelId, diff: this.difficulty, time: this.elapsed, kills: this.stats.kills, headshots: this.stats.headshots, accuracy: acc, shots: this.stats.shots, hits: this.stats.hits, damageTaken: this.stats.damageTaken, badges: earned, collected: [], objectives: this.objectives.map((o) => ({ ...o })), newBest: false, music: this.meta.music };
    const rec = this.progress.missions[this.levelId] || (this.progress.missions[this.levelId] = { best: {} });
    rec.badges = rec.badges || {};
    res.newBadges = earned.filter((id) => !rec.badges[id]);
    for (const id of earned) rec.badges[id] = true;
    res.collected = Object.keys(rec.badges);
    const prev = rec.best[this.difficulty];
    if (!prev || res.time < prev.time) {
      rec.best[this.difficulty] = { time: res.time, kills: res.kills, accuracy: acc, headshots: res.headshots };
      if (prev) res.newBest = true; else res.newBest = true;
    }
    this.persist();
    this.resultData = res;
    audio.preload(['complete']);
    audio.sfx('success'); audio.duck(true);
    const fade = document.getElementById('fade'); fade.classList.add('slow'); fade.classList.add('active');
    this.hud.el.hud.classList.add('off');
    this._ignoreUnlock = true; input.unlock();
  }
  fail(reason, detail) {
    if (this.ending || this.phase !== 'playing') return;
    this.ending = true; this.phase = 'ending'; this.endingKind = 'fail'; this.endingT = 0; this.endingDelay = 1.5;
    this.endingInfo = { reason, detail, levelId: this.levelId, diff: this.difficulty, objectives: this.objectives.map((o) => ({ ...o })) };
    this.player.frozen = true; this.hud.setPrompt(null, null); this.hud.setScope(false);
    audio.preload(['failed']);
    audio.sfx('fail'); audio.duck(true);
    const fade = document.getElementById('fade'); fade.classList.add('slow'); fade.classList.add('active');
    this.hud.el.hud.classList.add('off');
    this._ignoreUnlock = true; input.unlock();
  }
  onPlayerDeath() {
    this.player.frozen = true;
    this.fail('AGENT DOWN', 'Agent Crow was killed in action. The operation is compromised.');
  }
  finishEnding() {
    document.getElementById('fade').classList.remove('active', 'slow');
    this.phase = 'result'; audio.duck(false);
    if (this.endingKind === 'success') { audio.playMusic('complete'); this.ui.showDebrief(this.resultData); }
    else { audio.playMusic('failed'); this.ui.showFailed(this.endingInfo); }
  }

  // ---------- combat events ----------
  spawnEnemy(def) { const e = new Enemy(this, def); this.enemies.push(e); return e; }
  emitNoise(pos, radius, kind, source = null) {
    if (!this.world) return;
    for (const e of this.enemies) { if (!e.alive || e === source) continue; e.onNoise(pos, radius, kind, source); }
  }
  alertGroup(group, pos, source) {
    for (const e of this.enemies) {
      if (!e.alive || !e.hostile || e === source) continue;
      if (group !== 'all' && e.group !== group) continue;
      if (e.state === 'combat' || e.state === 'alarmRun' || e.state === 'surrender') continue;
      const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z);
      if (d > (group === 'all' ? 70 : 22)) continue;
      if (d < 9 || this.world.losClear(e.eyePos(), new THREE.Vector3(pos.x, pos.y + 1.4, pos.z), { ignoreTag: 'door' })) e.enterCombat(pos, false, true);
    }
  }
  triggerAlarm(source) {
    if (this.alarmState.active) return;
    const g = this;
    this.alarmState = { active: true, t: [30, 32, 34][this.difficulty], wave: 0, w1: false, w2: false };
    this.stats.alarms++;
    audio.sfx('alarm', { beeps: 4, vol: 0.9 });
    audio.setCue('alarm');
    this.hud.flashBanner('ALARM RAISED', 'Reinforcements inbound — stay sharp', 'failed');
    this.hud.refreshObjectives();
    for (const e of this.enemies) {
      if (!e.alive || !e.hostile) continue;
      if (e.state !== 'combat' && e.state !== 'alarmRun') e.enterCombat(this.player.pos, false, true);
      e.lastSeen = this.player.pos.clone();
    }
    this.hooks.onAlarm?.(this, source);
  }
  spawnWave(idx) {
    const waves = this.world?.reinforcementWaves || [];
    const wave = waves[idx]; if (!wave) return;
    for (const r of wave) {
      const e = this.spawnEnemy({ ...r, y: r.y ?? this.player.pos.y });
      e.enterCombat(this.player.pos, false, true); e.lastSeen = this.player.pos.clone();
      this.fx.sparks(e.pos.clone().setY(e.pos.y + 1.2), 6, { color: 0xffd9a0, speed: 2 });
    }
  }
  onAlarmDisabled(prop) { this.hooks.onAlarmDisabled?.(this, prop); }
  onCameraDestroyed(prop) { this.hooks.onCameraDestroyed?.(this, prop); }
  onTankDestroyed(prop) { this.hooks.onTankDestroyed?.(this, prop); }
  onEnemyKilled(e, info) {
    if (e.civilian) { this.hooks.onCivilianKilled?.(this, e, info); }
    this.hooks.onEnemyKilled?.(this, e, info);
  }
  bossCue(e) { return e.tag === 'barros' ? 'boss_barros' : e.tag === 'kane' ? 'boss_kane' : null; }
  onBossEngaged(e) { const c = this.bossCue(e); if (c) { this._bossCue = c; this.audio.setCue(c); } }
  onBossDown(e) { if (this._bossCue) { this.audio.clearCue(this._bossCue); this._bossCue = null; } }
  onHostageFreed(e) { this.hooks.onHostageFreed?.(this, e); }
  activeAlarmsLeft() { return this.world ? this.world.alarms.filter((a) => a.alive).length : 0; }

  // ---------- gadgets / pickups ----------
  placeMine(pos, normal, enemy) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.14), getMat('metalDark')); g.add(body);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.04), new THREE.MeshBasicMaterial({ color: 0xff3322 })); led.position.set(0.05, 0.04, 0); g.add(led);
    g.position.copy(pos);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal.clone().normalize());
    this.scene.add(g);
    this.mines.push({ mesh: g, pos: pos.clone(), led, t: 0, enemy });
    audio.sfx('beep', { vol: 0.8 });
  }
  detonateMines() {
    if (this.mines.length === 0) { this.hud.hint('No armed remote mines', 1.6); return; }
    const list = this.mines.slice(); this.mines = [];
    for (const m of list) {
      this.scene.remove(m.mesh);
      const p = m.enemy && m.enemy.alive ? m.enemy.pos.clone().setY(m.enemy.pos.y + 1.1) : m.pos;
      this.fx.explosion(p.clone(), { radius: 5.2, damage: 160, source: 'mine' });
    }
  }
  throwGrenade(pos, vel) {
    const g = new THREE.Group();
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), getMat('olive')); g.add(s);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.035), getMat('metal')); cap.position.y = 0.08; g.add(cap);
    g.position.copy(pos); this.scene.add(g);
    this.projectiles.push({ kind: 'grenade', mesh: g, pos: pos.clone(), vel: vel.clone(), fuse: 2.1, radius: 5.4, damage: 145 });
  }
  collectPickup(p) {
    const pl = this.player, g = this, opts = p.opts || {};
    if (p.kind === 'weapon') {
      const def = WEAPONS[p.id]; if (!def) return false;
      if (pl.slots.some((s) => s.id === p.id) && pl.curSlot()?.id === p.id && opts.ammo) { /* still add ammo */ }
      pl.addWeapon(p.id, { ammo: opts.ammo ?? Math.round(def.clip * 1.6) });
      audio.sfx('pickup'); this.hud.hint(input.touch ? `${def.name} — tap SWITCH to change weapon` : `${def.name} — [${pl.slots.length}] switch weapons with 1–9 or wheel`, 2.2); this.hooks.onPickup?.(this, p); return true;
    }
    if (p.kind === 'ammo') {
      if (!pl.addAmmo(p.id, opts.amount ?? 24)) return false;
      audio.sfx('pickup'); this.hud.toast(`Ammunition +${opts.amount ?? 24}`, 'item'); this.hooks.onPickup?.(this, p); return true;
    }
    if (p.kind === 'armor') {
      if (pl.armor >= pl.maxArmor) return false;
      const before = pl.armor; pl.addArmor(opts.amount ?? 50); audio.sfx('armor'); this.hud.toast(`Body armour +${Math.round(pl.armor - before)}`, 'item'); this.hooks.onPickup?.(this, p); return true;
    }
    if (p.kind === 'medkit') {
      if (pl.health >= pl.maxHealth) return false;
      const before = pl.health; pl.heal(opts.amount ?? 35); audio.sfx('pickup'); this.hud.toast(`Medical kit +${Math.round(pl.health - before)}`, 'item'); this.hooks.onPickup?.(this, p); return true;
    }
    if (p.kind === 'key') {
      pl.keys[p.id] = opts.label || 'Key'; audio.sfx('key'); this.hud.toast(`Obtained: ${opts.label || 'Key'}`, 'item'); this.hooks.onPickup?.(this, p); return true;
    }
    if (p.kind === 'gadget') {
      if (WEAPONS[p.id]) pl.addGadget(p.id, opts.count ?? 1); else pl.keys[p.id] = opts.label || p.id;
      audio.sfx('pickup'); this.hooks.onPickup?.(this, p); return true;
    }
    if (p.kind === 'intel') {
      pl.keys[p.id] = opts.label || 'Document'; audio.sfx('key'); this.hud.toast(`Obtained: ${opts.label || 'Document'}`, 'item'); this.hooks.onPickup?.(this, p); return true;
    }
    return false;
  }
  findObjectiveTarget(eye, fwd, kind, maxDist, minDot = 0.3) {
    const list = this.world?.objectiveTargets || []; let best = null, bd = 1e9;
    for (const t of list) {
      if (t.kind !== kind || t.done) continue;
      const to = t.pos.clone().sub(eye); const d = to.length(); if (d > maxDist || d < 0.01) continue;
      to.divideScalar(d); if (to.dot(fwd) < minDot) continue;
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  useModem(t) {
    if (!t || t.done) return; t.done = true;
    if (t.onUse) t.onUse(this);
    this.hud.flashBanner('MODEM INSTALLED', 'Covert link established', 'info');
  }
  takePhoto(t) {
    if (!t || t.done) return; t.done = true;
    audio.sfx('beep', { vol: 0.9 }); audio.sfx('camera_beep');
    this.hud.flashBanner('PHOTOGRAPHED', t.label || 'Intelligence recorded', 'info');
    if (t.onUse) t.onUse(this);
  }
  decodeDoor(d) {
    if (!d || !d.locked) return;
    this.world.unlockDoor(d, true); d.decoder = false; d.target = 1; d.stayT = 2.5;
    audio.sfx('beep'); audio.sfx('beep', { delay: 0.12, vol: 0.8 });
    this.hud.toast(`Door decoder: ${d.name} unlocked`, 'item');
    this.fx.sparks(new THREE.Vector3(d.x, d.y + 1.3, d.z), 10, { color: 0x7fe8ff, speed: 2.6 });
    this.hooks.onDoorDecoded?.(this, d);
  }

  // ---------- per-frame ----------
  frame(dtRaw) {
    const dt = Math.min(0.05, dtRaw);
    // touch devices: the player has control only while in a live, unpaused, un-frozen mission
    if (input.touch) input.setTouchPlaying(this.phase === 'playing' && !this.paused && !this.ending && !!this.player.alive && !this.player.frozen);
    if (this.phase === 'menu' || this.phase === 'boot' || this.phase === 'result') { this.updateMenu(dt); return 'menu'; }
    if (this.phase === 'intro') {
      this.introT += dt;
      const ic = this.intro; const k = Math.min(1, this.introT / ic.dur); const e = k * k * (3 - 2 * k);
      this.camera.position.set(THREE.MathUtils.lerp(ic.from[0], ic.to[0], e), THREE.MathUtils.lerp(ic.from[1], ic.to[1], e), THREE.MathUtils.lerp(ic.from[2], ic.to[2], e));
      const lk = ic.lookFrom || ic.look; this.camera.lookAt(THREE.MathUtils.lerp(lk[0], ic.look[0], e), THREE.MathUtils.lerp(lk[1], ic.look[1], e), THREE.MathUtils.lerp(lk[2], ic.look[2], e));
      this.fx.update(dt);
      if (this.world) this.world.updateIntro?.(dt, this.introT);
      if (this.introT >= ic.dur) this.skipIntro();
      return 'game';
    }
    if (this.phase === 'playing' && this.paused) return 'game';
    if (this.phase === 'playing') {
      this.elapsed += dt;
      this.player.update(dt);
      if (this.world) {
        // interaction hold
        if (input.isDown('KeyF')) this.world.tryInteract(dt, true); else this.world._interactLatch = false;
        this.world.update(dt);
      }
      for (const e of this.enemies) e.update(dt);
      this.updateMines(dt); this.updateProjectiles(dt); this.updateAlarm(dt);
      this.fx.update(dt);
      if (this.hud) this.hud.update(dt);
      // cleanup removed enemies flagged
      for (let i = this.enemies.length - 1; i >= 0; i--) { const e = this.enemies[i]; if (e.removeMe) { e.dispose(); this.enemies.splice(i, 1); } }
      return 'game';
    }
    if (this.phase === 'ending') {
      this.endingT += dt;
      this.fx.update(dt);
      for (const e of this.enemies) e.update(dt);
      this.updateProjectiles(dt);
      if (this.hud) this.hud.update(dt);
      if (this.endingT >= this.endingDelay) this.finishEnding();
      return 'game';
    }
    return 'menu';
  }

  updateAlarm(dt) {
    const a = this.alarmState; if (!a.active) return;
    a.t -= dt;
    if (!a.w1 && a.t < [27.5, 29.5, 31.5][this.difficulty]) { a.w1 = true; this.spawnWave(0); }
    if (!a.w2 && a.t < 15) { a.w2 = true; this.spawnWave(1); }
    if (a.t <= 0) { a.active = false; this.audio.clearCue('alarm'); this.hud.toast('Alarm timed out', 'info'); this.hud.refreshObjectives(); this.hooks.onAlarmEnd?.(this); }
  }
  updateMines(dt) {
    for (const m of this.mines) { m.t += dt; if (m.led) m.led.visible = (Math.sin(m.t * 9) > 0); }
  }
  updateProjectiles(dt) {
    const w = this.world; if (!w) return;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.fuse -= dt; p.vel.y -= 17 * dt;
      const disp = p.vel.clone().multiplyScalar(dt); const len = disp.length();
      let exploded = false;
      if (len > 1e-4) {
        const dir = disp.clone().divideScalar(len);
        const hit = w.raycast(p.pos, dir, len + 0.08, { hitEnemies: false, ignoreGlass: false });
        if (hit) {
          p.pos.copy(hit.point).addScaledVector(hit.normal, 0.08);
          const vn = p.vel.dot(hit.normal); if (vn < 0) p.vel.addScaledVector(hit.normal, -vn * 1.35);
          p.vel.multiplyScalar(0.45);
        } else p.pos.add(disp);
      }
      p.mesh.position.copy(p.pos);
      if (p.fuse <= 0) {
        exploded = true;
        this.scene.remove(p.mesh); this.projectiles.splice(i, 1);
        this.fx.explosion(p.pos.clone(), { radius: p.radius, damage: p.damage, source: 'grenade' });
      }
    }
  }

  // ---------- menu backdrop ----------
  buildMenu() {
    if (this._menuBuilt) return;
    this._menuBuilt = true;
    const s = new THREE.Scene(); this.menuScene = s;
    this.menuCam = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 700);
    s.fog = new THREE.Fog(0x9a8f8f, 30, 190);
    const skyTex = (() => {
      const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#0a1528'); g.addColorStop(0.36, '#2a3d5c'); g.addColorStop(0.5, '#d99b62'); g.addColorStop(0.56, '#f2c27c'); g.addColorStop(0.62, '#6f5c58'); g.addColorStop(1, '#141c26');
      x.fillStyle = g; x.fillRect(0, 0, 8, 256);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
    s.add(sky);
    const sunG = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(0.3, 'rgba(255,190,110,.85)'); g.addColorStop(1, 'rgba(255,150,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunG, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    sun.position.set(70, 46, -330); sun.scale.setScalar(150); s.add(sun);
    const hemi = new THREE.HemisphereLight(0x9fb6d8, 0x2c323a, 0.95); s.add(hemi);
    const dl = new THREE.DirectionalLight(0xffc98f, 2.2); dl.position.set(60, 38, 30); dl.castShadow = this.settings.quality === 'high';
    dl.shadow.mapSize.set(1024, 1024); const c2 = dl.shadow.camera; c2.left = -70; c2.right = 70; c2.top = 60; c2.bottom = -40; c2.near = 1; c2.far = 240; dl.shadow.bias = -0.001;
    s.add(dl); this.menuSun = dl;
    const root = new THREE.Group(); s.add(root);
    const bx = (cx, y, cz, w, h, d, mat, opt = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), getMat(mat)); m.position.set(cx, y + h / 2, cz); m.castShadow = opt.cast ?? true; m.receiveShadow = true; root.add(m); return m; };
    // frozen lake + snow banks
    bx(0, -7, -80, 520, 2, 420, 'ice', { cast: false });
    bx(0, -5.2, 12, 120, 2.2, 46, 'snow', { cast: false });
    bx(-46, -5.5, -40, 44, 22, 80, 'rock', { cast: false });
    bx(48, -5.5, -44, 46, 26, 84, 'rock', { cast: false });
    bx(-30, -5, -52, 26, 16, 30, 'rock', { cast: false });
    bx(32, -5, -56, 24, 19, 28, 'rock', { cast: false });
    // the dam wall
    const dam = bx(0, -6, -70, 124, 30, 9, 'concrete'); dam.receiveShadow = true;
    bx(0, 24, -70, 128, 1.4, 12, 'concreteDark'); // top parapet
    bx(-30, 10, -65.2, 14, 14, 1.2, 'concreteDark', { cast: false });
    bx(22, 8, -65.2, 18, 18, 1.2, 'concreteDark', { cast: false });
    // spillway buttresses
    for (let i = -4; i <= 4; i++) bx(i * 13, -6, -64.8, 2.2, 24, 2.4, 'concreteDark', { cast: false });
    // towers along the top
    for (const tx of [-42, -14, 14, 42]) {
      bx(tx, 25.4, -71.5, 5.2, 3.4, 5.2, 'concreteDark');
      bx(tx, 28.8, -71.5, 6.2, 0.5, 6.2, 'metalDark');
      bx(tx, 29.3, -71.5, 4.2, 2.6, 4.2, 'concrete');
      bx(tx, 31.9, -71.5, 5.2, 0.5, 5.2, 'metalDark');
      const lampM = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.7), getMat('lamp')); lampM.position.set(tx, 31.0, -69.2); root.add(lampM);
      const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: 0xff3b2a })); beacon.position.set(tx, 32.6, -71.5); beacon.userData.beacon = true; root.add(beacon); this.menuBeacons = this.menuBeacons || []; this.menuBeacons.push(beacon);
    }
    // pines on the banks
    for (let i = 0; i < 26; i++) {
      const px = (Math.random() - 0.5) * 120; const pz = -14 - Math.random() * 26; if (Math.abs(px) < 12) continue;
      const h = 5 + Math.random() * 5;
      const trunk = bx(px, -5, pz, 0.5, h * 0.35, 0.5, 'woodDark'); trunk.castShadow = false;
      for (let k = 0; k < 3; k++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4 - k * 0.55, h * 0.5, 7), getMat(k % 2 ? 'darkGreen' : 'olive')); cone.position.set(px, -5 + h * 0.3 + k * h * 0.2, pz); cone.castShadow = false; root.add(cone); }
    }
    // falling snow
    const N = 1400; const pos = new Float32Array(N * 3); const vel = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 110; pos[i * 3 + 1] = Math.random() * 46 - 4; pos[i * 3 + 2] = 14 - Math.random() * 110; vel[i] = 1.2 + Math.random() * 1.8; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.34, transparent: true, opacity: 0.85, depthWrite: false, sizeAttenuation: true, fog: false }));
    snow.frustumCulled = false; s.add(snow); this.menuSnow = { pos, vel, geo: sg, N };
    this.menuCam.position.set(20, 3.2, 22);
  }
  updateMenu(dt) {
    this.buildMenu();
    this.menuTime += dt; const t = this.menuTime;
    this.menuCam.position.x = 20 + Math.sin(t * 0.07) * 3.2; this.menuCam.position.y = 3.2 + Math.sin(t * 0.11) * 0.5; this.menuCam.position.z = 22;
    this.menuCam.lookAt(-4, 8.5, -66);
    // snow
    const s = this.menuSnow; if (s) {
      for (let i = 0; i < s.N; i++) {
        s.pos[i * 3 + 1] -= s.vel[i] * dt; s.pos[i * 3] += Math.sin(t * 0.6 + i) * dt * 0.6;
        if (s.pos[i * 3 + 1] < -5) { s.pos[i * 3 + 1] = 40; s.pos[i * 3] = (Math.random() - 0.5) * 110; s.pos[i * 3 + 2] = 14 - Math.random() * 110; }
      }
      s.geo.attributes.position.needsUpdate = true;
    }
    if (this.menuBeacons) for (const b of this.menuBeacons) b.visible = Math.sin(t * 2.4 + b.position.x) > 0.2;
  }
  renderMenu(renderer) { renderer.render(this.menuScene, this.menuCam); }

  // ---------- debug helpers (used by automated checks) ----------
  debugStart(levelId, diff = 0, skipIntro = true) {
    this.startLevel(levelId, diff);
    if (skipIntro || this.phase === 'intro') { this.phase = 'playing'; this.player.frozen = false; this.hud.hideTitleCard(); document.getElementById('app').classList.remove('cinema'); this.player.syncCamera(0); }
    this.ui.hideAll(); this.phase = 'playing';
    return true;
  }
  debugTeleport(x, y, z, yaw = 0, pitch = 0) { this.player.pos.set(x, y, z); this.player.yaw = yaw; this.player.pitch = pitch; this.player.vel.set(0, 0, 0); this.player.hvel.set(0, 0, 0); this.player.syncCamera(0); }
  debugLookAt(x, y, z) { const e = this.player.eyePos(); const dx = x - e.x, dy = y - e.y, dz = z - e.z; this.player.yaw = Math.atan2(-dx, -dz); this.player.pitch = Math.atan2(dy, Math.hypot(dx, dz)); this.player.syncCamera(0); }
  debugGive(id, clip, reserve) { const def = WEAPONS[id]; const s = { id, clip: clip ?? def.clip, reserve: reserve ?? 0 }; this.player.slots.push(s); this.player.equipSlot(this.player.slots.length - 1, true); return s; }
}
