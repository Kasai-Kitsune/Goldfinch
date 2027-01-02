// HUD: crosshair, compass, objectives, ammo, health, toasts, subtitles, damage feedback.
import * as THREE from 'three';
import { WEAPONS } from './weapons.js';

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor(game) {
    this.game = game;
    this.el = {
      hud: $('hud'), xhair: $('crosshair'), hitmarker: $('hitmarker'), scope: $('scope'),
      objList: $('hud-objectives'), missionName: $('hud-mission-name'), timer: $('hud-timer'),
      alarm: $('hud-alarm'), alarmT: $('alarm-timer'),
      health: $('bar-health'), armor: $('bar-armor'), healthWrap: $('row-health'), armorWrap: $('row-armor'),
      wname: $('weapon-name'), clip: $('ammo-clip'), reserve: $('ammo-reserve'), ammo: $('ammo'), reloadNote: $('reload-note'),
      slots: $('weapon-slots'), mineHint: $('mine-hint'), prompt: $('prompt'), promptText: $('prompt-text'), promptKey: $('prompt-key'), promptBar: $('prompt-bar'),
      toasts: $('toasts'), subtitle: $('subtitle'), hint: $('hud-hint'), banner: $('banner'), bannerTitle: $('banner-title'), bannerSub: $('banner-sub'),
      compassStrip: $('compass-strip'), compassMarkers: $('compass-markers'),
      dv: $('damage-vignette'), ddirs: $('damage-dirs'), aware: $('awareness-layer'),
      titleCard: $('title-card'), tcAct: $('tc-act'), tcName: $('tc-name'), tcLoc: $('tc-loc'), tcDate: $('tc-date'),
      tDet: $('touch-det'),
    };
    this.damageFlash = 0; this.hitT = 0; this.hintT = 0; this.subT = 0; this.bannerT = 0; this.titleT = 0;
    this.lastHealth = 100; this.lastArmor = 0; this.objSig = '';
    this.awareEls = []; this.compassSig = '';
    this.cache = {};
  }

  reset() {
    this.el.subtitle.classList.remove('show'); this.el.hint.classList.remove('show');
    this.el.toasts.innerHTML = ''; this.el.ddirs.innerHTML = ''; this.el.prompt.classList.remove('show');
    this.damageFlash = 0; this.el.dv.style.opacity = 0; this.el.dv.style.setProperty('--dir', '0deg');
    this.el.banner.classList.remove('show'); this.el.titleCard.classList.remove('show');
    this.setScope(false); this.setOnTarget(false); this.el.xhair.classList.remove('ads', 'hidden');
    this.objSig = ''; this.compassSig = ''; this.lastHealth = -1; this.lastArmor = -1;
    for (const a of this.awareEls) a.el.classList.remove('show');
  }

  showTitleCard(meta) {
    const e = this.el;
    e.tcAct.textContent = meta.actLabel || ''; e.tcName.textContent = meta.name || ''; e.tcLoc.textContent = meta.location || ''; e.tcDate.textContent = meta.date || '';
    e.titleCard.classList.remove('show'); void e.titleCard.offsetWidth; e.titleCard.classList.add('show');
    this.titleT = 4.2;
  }
  hideTitleCard() { this.el.titleCard.classList.remove('show'); this.titleT = 0; }

  setPrompt(text, holdFrac) {
    const e = this.el;
    if (!text) { e.prompt.classList.remove('show', 'holding'); e.promptBar.style.width = '0%'; this._prompt = null; return; }
    if (this._prompt !== text) { e.promptText.textContent = text; this._prompt = text; }
    e.prompt.classList.add('show');
    if (holdFrac != null) { e.promptBar.style.width = `${Math.min(100, Math.max(0, holdFrac * 100))}%`; e.prompt.classList.add('holding'); }
    else { e.promptBar.style.width = '0%'; e.prompt.classList.remove('holding'); }
  }

  setScope(on) { this.el.scope.classList.toggle('show', !!on); }

  setOnTarget(on) {
    if (this._onTarget === on) return; this._onTarget = on;
    this.el.xhair.classList.toggle('on-target', on);
  }

  hitMarker(headshot) {
    const h = this.el.hitmarker;
    h.classList.remove('show', 'head'); void h.offsetWidth;
    h.classList.add('show'); if (headshot) h.classList.add('head');
    clearTimeout(this._hitTO); this._hitTO = setTimeout(() => h.classList.remove('show', 'head'), 180);
  }

  onDamage(fromPos, dmg) {
    this.damageFlash = Math.min(1, this.damageFlash + 0.35 + dmg * 0.02);
    const g = this.game, p = g.player;
    if (fromPos && p) {
      const dx = fromPos.x - p.pos.x, dz = fromPos.z - p.pos.z;
      const fwdComp = dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw);
      const rightComp = dx * Math.cos(p.yaw) + dz * -Math.sin(p.yaw);
      const rel = Math.atan2(rightComp, fwdComp);
      const dirEl = document.createElement('div'); dirEl.className = 'dmg-dir';
      dirEl.style.transform = `rotate(${(rel * 180 / Math.PI).toFixed(1)}deg)`;
      this.el.ddirs.appendChild(dirEl);
      setTimeout(() => { dirEl.classList.add('fade'); }, 450);
      setTimeout(() => { dirEl.remove(); }, 1100);
    }
  }

  toast(text, kind = 'info') {
    const d = document.createElement('div'); d.className = `toast toast-${kind}`; d.textContent = text;
    this.el.toasts.appendChild(d);
    while (this.el.toasts.children.length > 4) this.el.toasts.firstChild.remove();
    requestAnimationFrame(() => d.classList.add('show'));
    setTimeout(() => { d.classList.remove('show'); setTimeout(() => d.remove(), 400); }, 2800);
  }

  hint(text, dur = 3.2) { this.el.hint.textContent = text; this.el.hint.classList.add('show'); this.hintT = dur; }
  subtitle(text, dur = 2.4) { this.el.subtitle.textContent = text; this.el.subtitle.classList.add('show'); this.subT = dur; }
  flashBanner(title, sub, kind = 'done') {
    const e = this.el; e.bannerTitle.textContent = title; e.bannerSub.textContent = sub || '';
    e.banner.className = 'show ' + kind; void e.banner.offsetWidth; this.bannerT = 2.4;
  }

  refreshObjectives() {
    const g = this.game, e = this.el;
    e.missionName.textContent = g.meta ? g.meta.name : '';
    const parts = [];
    for (const o of g.objectives) {
      if (o.state === 'hidden') continue;
      const cls = o.state === 'done' ? 'done' : o.state === 'failed' ? 'failed' : 'active';
      const icon = o.state === 'done' ? '●' : o.state === 'failed' ? '×' : '○';
      parts.push(`<div class="obj ${cls}"><span class="obj-mark">${icon}</span><span class="obj-l">${o.id}</span><span class="obj-t">${o.text}</span></div>`);
    }
    if (g.alarmState && g.alarmState.active) parts.push(`<div class="obj alarm"><span class="obj-mark">▲</span><span class="obj-t">ALARM ACTIVE — reinforcements inbound</span></div>`);
    e.objList.innerHTML = parts.join('');
  }

  update(dt) {
    const g = this.game, p = g.player, e = this.el;
    // timers
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) e.hint.classList.remove('show'); }
    if (this.subT > 0) { this.subT -= dt; if (this.subT <= 0) e.subtitle.classList.remove('show'); }
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) e.banner.classList.remove('show'); }
    if (this.titleT > 0) { this.titleT -= dt; if (this.titleT <= 0) e.titleCard.classList.remove('show'); }
    // damage vignette
    if (this.damageFlash > 0) { this.damageFlash = Math.max(0, this.damageFlash - dt * 1.6); }
    const lowHp = p.health < 32 ? (0.25 + 0.12 * Math.sin(performance.now() * 0.006)) : 0;
    e.dv.style.opacity = Math.min(1, this.damageFlash + lowHp + (p.alive ? 0 : 0.8));
    // health / armor bars
    const h = Math.round(p.health), a = Math.round(p.armor);
    if (h !== this.lastHealth) { e.health.style.width = `${Math.max(0, h)}%`; e.healthWrap.classList.toggle('low', h < 32); if (this.lastHealth >= 0 && h < this.lastHealth) { e.healthWrap.classList.remove('pulse'); void e.healthWrap.offsetWidth; e.healthWrap.classList.add('pulse'); } this.lastHealth = h; }
    if (a !== this.lastArmor) { e.armor.style.width = `${Math.max(0, a)}%`; this.lastArmor = a; }
    // timer
    const t = Math.floor(g.elapsed || 0); const ts = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    if (this.cache.timer !== ts) { e.timer.textContent = ts; this.cache.timer = ts; }
    // weapon / ammo
    const slot = p.curSlot(), def = p.curDef();
    if (slot && def) {
      const sig = `${slot.id}|${slot.clip}|${slot.reserve}|${p.reloading}`;
      if (this.cache.ammo !== sig) {
        this.cache.ammo = sig;
        e.wname.textContent = def.name;
        if (def.class === 'gadget') {
          if (def.gadget === 'modem' || def.gadget === 'decoder') { e.clip.textContent = '—'; e.reserve.textContent = ''; }
          else { e.clip.textContent = slot.clip; e.reserve.textContent = def.gadget === 'mine' ? 'ARMED' : 'IN KIT'; }
        } else { e.clip.textContent = slot.clip; e.reserve.textContent = slot.reserve; }
        e.clip.classList.toggle('low', def.class !== 'gadget' && slot.clip <= Math.max(1, Math.floor((def.clip || 0) * 0.25)));
        e.reloadNote.classList.toggle('show', p.reloading);
      }
      const slotsSig = p.slots.map((s, i) => `${i}:${s.id}:${s.clip}`).join('|') + ':' + p.cur;
      if (this.cache.slots !== slotsSig) {
        this.cache.slots = slotsSig;
        e.slots.innerHTML = p.slots.map((s, i) => {
          const d = WEAPONS[s.id];
          return `<div class="slot ${i === p.cur ? 'cur' : ''}"><span class="slot-k">${i + 1}</span><span class="slot-n">${d ? d.short : s.id}</span></div>`;
        }).join('');
      }
    }
    // mines hint
    const mines = g.mines ? g.mines.length : 0;
    if (this.cache.mines !== mines) {
      this.cache.mines = mines;
      const touch = !!(g.input && g.input.touch);
      e.mineHint.textContent = mines > 0 ? `${touch ? '' : '[G] '}DETONATE · ${mines} ARMED` : '';
      e.mineHint.classList.toggle('show', mines > 0);
      if (e.tDet) e.tDet.classList.toggle('show', mines > 0);
    }
    // alarm banner
    if (g.alarmState) {
      const on = g.alarmState.active;
      if (this.cache.alarmOn !== on) { this.cache.alarmOn = on; e.alarm.classList.toggle('hidden', !on); this.refreshObjectives(); }
      if (on) { const s = Math.ceil(g.alarmState.t); if (this.cache.alarmT !== s) { this.cache.alarmT = s; e.alarmT.textContent = s + 's'; } }
    }
    // crosshair spread + ads class
    if (def && p) {
      const moving = Math.hypot(p.hvel.x, p.hvel.z) > 1 ? 1 : 0;
      const spread = def.class === 'gadget' ? 6 : ((p.adsT > 0.5 ? def.adsSpread : def.spread) * 4.2 + moving * 4 + (p.onGround ? 0 : 7) + p.vmKick * 9);
      const sp = Math.round(8 + Math.min(34, spread));
      if (this.cache.spread !== sp) { this.cache.spread = sp; e.xhair.style.setProperty('--spread', sp + 'px'); }
      const ads = p.adsT > 0.5;
      if (this.cache.ads !== ads) { this.cache.ads = ads; e.xhair.classList.toggle('ads', ads); }
    }
    this.updateCompass();
    this.updateAwareness();
  }

  updateCompass() {
    const g = this.game, p = g.player; if (!p) return;
    const heading = (-p.yaw * 180 / Math.PI); // degrees, 0 = north (-Z), east = +90
    const norm = (d) => { d = ((d + 540) % 360) - 180; return d; };
    let html = '';
    const marks = [];
    for (const wp of (g.world?.waypoints || [])) {
      if (wp.active && !wp.active()) continue;
      const bearing = Math.atan2(wp.x - p.pos.x, -(wp.z - p.pos.z)) * 180 / Math.PI;
      const delta = norm(bearing - heading);
      const dist = Math.hypot(wp.x - p.pos.x, wp.z - p.pos.z);
      marks.push({ delta, dist, label: wp.label || '●', kind: wp.kind || 'obj', id: wp.id });
    }
    // cardinal + ticks
    for (let deg = 0; deg < 360; deg += 15) {
      const delta = norm(deg - heading);
      if (Math.abs(delta) > 68) continue;
      const left = 50 + (delta / 68) * 50;
      if (deg % 90 === 0) { const lab = ['N', 'E', 'S', 'W'][deg / 90]; html += `<div class="c-card ${lab === 'N' ? 'north' : ''}" style="left:${left.toFixed(2)}%">${lab}</div>`; }
      else html += `<div class="c-tick" style="left:${left.toFixed(2)}%"></div>`;
    }
    // fan out marks that share a bearing so their distance labels stay readable
    marks.sort((a, b) => a.delta - b.delta);
    for (const m of marks) m.slot = Math.max(-66, Math.min(66, m.delta));
    for (let i = 1; i < marks.length; i++) if (marks[i].slot - marks[i - 1].slot < 9) marks[i].slot = marks[i - 1].slot + 9;
    for (let i = marks.length - 2; i >= 0; i--) if (marks[i + 1].slot - marks[i].slot < 9) marks[i].slot = marks[i + 1].slot - 9;
    for (const m of marks) {
      const clamped = m.slot;
      const left = 50 + (clamped / 68) * 50;
      const off = Math.abs(m.delta) > 68;
      const distTxt = m.dist > 60 ? `${Math.round(m.dist)}m` : `${Math.round(m.dist)}m`;
      html += `<div class="c-mark ${m.kind} ${off ? 'offscreen' : ''}" style="left:${left.toFixed(2)}%"><span class="c-diamond"></span><span class="c-dist">${distTxt}</span></div>`;
    }
    if (this.cache.compass !== html) { this.cache.compass = html; this.el.compassMarkers.innerHTML = html; }
  }

  updateAwareness() {
    const g = this.game, cam = g.camera;
    let idx = 0;
    const proj = new THREE.Vector3();
    for (const en of g.enemies) {
      if (!en.alive || !en.hostile) continue;
      let mark = null;
      if (en.state === 'suspicious' || en.state === 'search') mark = en.detect > 0.72 ? '!' : '?';
      else if (en.state === 'combat' && en.stateT < 1.2 && en.reactT > 0.05) mark = '!';
      if (!mark) continue;
      proj.set(en.pos.x, en.pos.y + 2.15 * en.scale, en.pos.z).project(cam);
      if (proj.z > 1 || proj.z < -1 || Math.abs(proj.x) > 1.05 || Math.abs(proj.y) > 1.1) continue;
      let el = this.awareEls[idx];
      if (!el) { el = { el: document.createElement('div'), txt: '' }; el.el.className = 'aware-mark'; this.el.aware.appendChild(el.el); this.awareEls[idx] = el; }
      const left = (proj.x * 0.5 + 0.5) * 100, top = (-proj.y * 0.5 + 0.5) * 100;
      el.el.style.left = left + '%'; el.el.style.top = top + '%';
      const key = mark + (mark === '?' ? 'q' : 'e');
      if (el.txt !== key) { el.txt = key; el.el.textContent = mark; el.el.className = 'aware-mark show ' + (mark === '?' ? 'q' : 'e'); }
      const d = Math.hypot(en.pos.x - g.player.pos.x, en.pos.z - g.player.pos.z);
      el.el.style.opacity = Math.max(0.35, 1 - d / 40);
      idx++;
      if (idx >= 10) break;
    }
    for (let i = idx; i < this.awareEls.length; i++) { const el = this.awareEls[i]; if (el.el.classList.contains('show')) { el.el.classList.remove('show'); el.txt = ''; } }
  }
}
