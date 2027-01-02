// DOM user interface: loading, menu, mission select, briefing, debrief, Ops Watch, manual, options.
import { WEAPONS, GADGET_INFO } from './weapons.js';
import { audio } from '../engine/audio.js';
import { WatchAvatar } from './avatar.js';
import { BADGES } from './badges.js';

const $ = (id) => document.getElementById(id);
const SCREENS = ['screen-loading', 'screen-menu', 'screen-briefing', 'screen-debrief', 'screen-failed', 'screen-watch', 'screen-manual', 'screen-credits', 'screen-options'];
export const DIFF_NAMES = ['AGENT', 'CASE OFFICER', 'DEEP COVER'];
export const DIFF_SHORT = ['AGENT', 'OFFICER', 'DEEP COVER'];
const DIFF_DESC = ['Forgiving enemies. Core objectives only.', 'Sharper guards. Extra objectives and fewer supplies.', 'Lethal, accurate enemies. Every objective active.'];
const DIFF_TAGS = ['ALL CLEARANCES', 'CASE OFFICER +', 'DEEP COVER ONLY'];

export function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CONTROLS = [
  [['W', 'A', 'S', 'D'], 'Move'],
  [['Mouse'], 'Look and aim'],
  [['Left click'], 'Fire the current weapon or gadget'],
  [['Right click'], 'Aim down sights — scope on the sniper rifle'],
  [['R'], 'Reload'],
  [['F'], 'Interact: doors, decoders, terminals, hostages, pickups of interest'],
  [['Shift'], 'Sprint (loud)'],
  [['C'], 'Crouch (toggle) — smaller, quieter, harder to spot'],
  [['Q', 'E'], 'Lean left / right around corners'],
  [['G'], 'Detonate all armed remote mines'],
  [['1 – 9', 'Wheel'], 'Switch weapon or gadget'],
  [['Space'], 'Jump'],
  [['Tab'], 'Open the Ops Watch: pause, objectives, arsenal, briefing, options'],
];

// On-screen controls shown automatically on phones and tablets (see src/engine/input.js).
const CONTROLS_TOUCH = [
  [['Left stick'], 'Move — push to the rim while moving forward to sprint'],
  [['Drag right side'], 'Look and aim'],
  [['FIRE'], 'Fire the current weapon or gadget'],
  [['AIM'], 'Hold to aim down sights — scope on the sniper rifle'],
  [['USE'], 'Hold to interact: doors, decoders, terminals, hostages, pickups of interest'],
  [['RELOAD', 'SWITCH', 'CROUCH', 'JUMP'], 'Reload, cycle weapons, toggle crouch, jump'],
  [['DET'], 'Detonate all armed remote mines — appears once a mine is placed'],
  [['❚❚'], 'Open the Ops Watch: pause, objectives, arsenal, briefing, options'],
];
const controlsRows = (list) => list.map(([ks, d]) => `<dt>${ks.map((k) => `<span class="kbd">${k}</span>`).join('')}</dt><dd>${d}</dd>`).join('');

export class UI {
  constructor(game) {
    this.game = game;
    this.brief = { levelId: null, diff: 0 };
    this.watchTab = 'status';
    this._watchTimer = null;
    this.avatar = null;
    this._resetArmed = false;
    this.manualBack = 'menu';
    this.optionsBack = 'menu';
  }

  hideAll() {
    for (const id of SCREENS) $(id).classList.add('hidden');
    if (this._watchTimer) { clearInterval(this._watchTimer); this._watchTimer = null; }
    if (this.avatar) { this.avatar.dispose(); this.avatar = null; }
  }
  show(id) { this.hideAll(); $(id).classList.remove('hidden'); }

  // ---------- loading ----------
  showLoading() {
    this.hideAll();
    const s = $('screen-loading');
    s.innerHTML = `<div class="load-mark"></div>
      <div class="load-title">SILVER<span>FINCH</span></div>
      <div class="load-sub" id="load-sub">Initialising secure uplink…</div>
      <button class="btn gold load-btn hidden" id="load-enter">Enter operation</button>
      <div class="load-note">Headphones recommended. Play with a keyboard and mouse, or with the on-screen touch controls on a phone or tablet.</div>`;
    s.classList.remove('hidden');
  }
  loadingReady(onEnter) {
    $('load-sub').textContent = 'Uplink established · CIA secure channel';
    const b = $('load-enter'); b.classList.remove('hidden');
    b.onclick = () => { audio.init(); audio.resume(); onEnter(); };
  }

  // ---------- main menu ----------
  showMenu(view = 'main') {
    this.show('screen-menu');
    audio.playMusic('menu');
    if (view === 'select') return this.renderSelect();
    const g = this.game;
    const done = g.completedCount(); const total = g.levelOrder.length;
    const next = g.nextCampaignMission();
    const nextLabel = next ? `${String(g.levelOrder.indexOf(next.id) + 1).padStart(2, '0')} · ${g.levels[next.id].name}` : 'ALL MISSIONS CLEARED';
    $('screen-menu').innerHTML = `
      <div class="menu">
        <header class="menu-top">
          <span class="tag">CIA · Directorate of Operations</span>
          <span class="tag right">File 07 / GOLDFINCH / Eyes only</span>
        </header>
        <div class="menu-main">
          <div class="menu-eyebrow"><span class="line"></span> Classified field operation</div>
          <h1 class="logo">SILVER<span>FINCH</span></h1>
          <div class="logo-sub">A spy shooter in the GoldenEye tradition</div>
          <p class="tagline">The satellite is called GOLDFINCH. Only one agent can clip its wings.</p>
          <nav class="menu-nav">
            <button class="menu-btn primary" data-act="campaign"><span class="n">01</span>Campaign<span class="d">${esc(nextLabel)}</span></button>
            <button class="menu-btn" data-act="select"><span class="n">02</span>Mission select<span class="d">${done}/${total} cleared</span></button>
            <button class="menu-btn" data-act="manual"><span class="n">03</span>Field manual<span class="d">Controls &amp; tradecraft</span></button>
            <button class="menu-btn" data-act="options"><span class="n">04</span>Options<span class="d">Aim, audio, video</span></button>
            <button class="menu-btn" data-act="credits"><span class="n">05</span>Credits<span class="d">About this operation</span></button>
          </nav>
        </div>
        <footer class="menu-foot">
          <div class="menu-progress">CLEARANCE <b>${done}/${total}</b> &nbsp;·&nbsp; ${next ? `NEXT: <b>${esc(next.label)}</b>` : '<b>Operation complete</b>'}</div>
          <span class="tag">Agent Crow · Case 07 · “Deniable”</span>
        </footer>
      </div>`;
    $('screen-menu').querySelectorAll('.menu-btn').forEach((b) => {
      b.onclick = () => { audio.sfx('ui'); this.menuAction(b.dataset.act); };
    });
  }
  menuAction(act) {
    const g = this.game;
    if (act === 'campaign') { const n = g.nextCampaignMission(); this.showBriefing(n.id, n.diff); }
    else if (act === 'select') this.showMenu('select');
    else if (act === 'manual') this.showManual('menu');
    else if (act === 'options') this.showOptions('menu');
    else if (act === 'credits') this.showCredits();
  }

  renderSelect() {
    const g = this.game;
    const acts = new Map();
    for (const id of g.levelOrder) { const m = g.levels[id]; if (!acts.has(m.act)) acts.set(m.act, { label: m.actLabel, items: [] }); acts.get(m.act).items.push(m); }
    let cols = '';
    for (const [, act] of acts) {
      cols += `<div class="act-col"><h3>${esc(act.label)}</h3>`;
      for (const m of act.items) {
        const idx = g.levelOrder.indexOf(m.id);
        const unlocked = g.isUnlocked(m.id);
        const best = g.bestFor(m.id);
        const dots = [0, 1, 2].map((d) => `<span class="dd ${best[d] ? 'done' : unlocked ? 'unlocked' : ''}">${best[d] ? '● ' : ''}${DIFF_SHORT[d]}</span>`).join('');
        const bestTime = [0, 1, 2].map((d) => best[d]?.time).filter((x) => x != null);
        cols += `<button class="mission-card ${unlocked ? '' : 'locked'}" data-id="${m.id}" ${unlocked ? '' : 'disabled'}>
          ${unlocked ? '' : '<span class="mc-lock">▪ LOCKED</span>'}
          <div class="mc-top"><span class="mc-num">${String(idx + 1).padStart(2, '0')}</span><span class="mc-name">${esc(m.name)}</span></div>
          <div class="mc-loc">${esc(m.location)}</div>
          <div class="mc-bottom"><div class="diff-dots">${dots}</div><span class="mc-best">${bestTime.length ? 'BEST ' + fmtTime(Math.min(...bestTime)) : unlocked ? 'NOT CLEARED' : ''}</span></div>
        </button>`;
      }
      cols += '</div>';
    }
    $('screen-menu').innerHTML = `<div class="select">
      <div class="select-head">
        <div><div class="eyebrow">Operations archive · 9 field missions</div><h2>MISSION SELECT</h2></div>
        <button class="btn-ghost" id="sel-back">← Main menu</button>
      </div>
      <div class="act-grid">${cols}</div>
      <div class="select-foot">
        <span>Each mission has three clearances. Higher clearance adds objectives and deadlier enemies. Clear a mission to unlock the next.</span>
        <button class="link-btn" id="sel-reset">${this._resetArmed ? 'CONFIRM — ERASE ALL FIELD RECORDS?' : 'Reset progress'}</button>
      </div>
    </div>`;
    $('sel-back').onclick = () => { audio.sfx('ui_back'); this._resetArmed = false; this.showMenu('main'); };
    $('sel-reset').onclick = () => {
      if (!this._resetArmed) { this._resetArmed = true; audio.sfx('ui_back'); this.renderSelect(); return; }
      this._resetArmed = false; g.resetProgress(); audio.sfx('ui'); this.renderSelect();
    };
    $('screen-menu').querySelectorAll('.mission-card:not(.locked)').forEach((c) => {
      c.onclick = () => { audio.sfx('ui'); this.showBriefing(c.dataset.id); };
    });
  }

  // ---------- briefing ----------
  showBriefing(levelId, diff = 0) {
    const g = this.game, m = g.levels[levelId];
    this.brief = { levelId, diff };
    this.show('screen-briefing');
    audio.playMusic('briefing');
    const lo = typeof m.loadout === 'function' ? m.loadout(diff) : m.loadout;
    const weapons = (lo.weapons || []).map((w) => `<span class="chip gold">${esc(WEAPONS[w.id].name)}</span>`).join('');
    const items = (lo.items || []).map((it) => {
      const nm = WEAPONS[it.id] ? WEAPONS[it.id].name : (it.label || it.id);
      return `<span class="chip">${esc(nm)}${it.count > 1 ? ' ×' + it.count : ''}</span>`;
    }).join('');
    const objs = m.objectives.map((o) => {
      const off = o.diff > diff;
      const tag = o.diff === 0 ? DIFF_TAGS[0] : DIFF_TAGS[o.diff];
      return `<div class="obj-brief ${off ? 'off' : ''}"><span class="ob-l">${o.id}</span><span class="ob-t">${esc(o.text)}<span class="ob-tag">${off ? 'LOCKED · ' : ''}${tag}</span></span></div>`;
    }).join('');
    const diffBtns = [0, 1, 2].map((d) => {
      const count = m.objectives.filter((o) => o.diff <= d).length;
      return `<button class="diff-btn ${d === diff ? 'sel' : ''}" data-d="${d}"><span class="diff-badge">${DIFF_NAMES[d]}</span><span class="diff-desc">${DIFF_DESC[d]}</span><span class="diff-count">${count} objective${count === 1 ? '' : 's'}</span></button>`;
    }).join('');
    const best = g.bestFor(levelId)[diff];
    $('screen-briefing').innerHTML = `<div class="briefing">
      <div class="brief-head">
        <div style="flex:1">
          <div class="eyebrow">Operation dossier · ${esc(m.actLabel)} · ${esc(m.code || '')}</div>
          <div class="brief-title"><h2>${esc(m.name)}</h2></div>
          <div class="brief-loc">${esc(m.location)} &nbsp;·&nbsp; ${esc(m.date)}</div>
        </div>
        <div class="stamp">FOR YOUR EYES ONLY</div>
        <button class="btn-ghost" id="brief-back">← Mission select</button>
      </div>
      <div class="brief-grid">
        <div class="brief-left">
          <section><h4>Deputy Director — Mission briefing</h4><p class="brief-text">${m.briefM}</p></section>
          <section><h4>Technical Services — Equipment</h4><p class="brief-text">${m.briefQ}</p><div class="chips">${weapons}${items}</div></section>
          <section><h4>Field notes</h4><ul class="tips">${(m.tips || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
        </div>
        <div class="brief-right">
          <section><h4>Security clearance</h4><div class="diff-row" id="diff-row">${diffBtns}</div></section>
          <section><h4>Objectives for this clearance</h4><div id="brief-objs">${objs}</div></section>
        </div>
      </div>
      <div class="brief-foot">
        <div class="deploy-hint">${best ? `Your best on ${DIFF_NAMES[diff]}: ${fmtTime(best.time)} · ${best.kills} kills` : 'No field record on this clearance yet'}</div>
        <button class="btn-deploy" id="deploy-btn">DEPLOY <span>→</span></button>
      </div>
    </div>`;
    $('brief-back').onclick = () => { audio.sfx('ui_back'); this.showMenu('select'); };
    $('diff-row').querySelectorAll('.diff-btn').forEach((b) => { b.onclick = () => { audio.sfx('ui'); this.showBriefing(levelId, +b.dataset.d); }; });
    $('deploy-btn').onclick = () => { audio.sfx('objective'); g.startLevel(levelId, diff); };
  }

  // ---------- debrief / failed ----------
  showDebrief(res) {
    const g = this.game, m = g.levels[res.levelId];
    this.show('screen-debrief');
    const acc = res.shots > 0 ? Math.round((res.hits / res.shots) * 100) : 0;
    const objs = res.objectives.map((o) => `<span class="robj ${o.state}"><span class="m">${o.state === 'done' ? '●' : o.state === 'failed' ? '×' : '○'}</span>${o.id} · ${esc(o.text)}</span>`).join('');
    const earned = res.badges || [];
    const collected = res.collected || earned;
    const fresh = res.newBadges || earned;
    const badgesHtml = BADGES.map((b) => {
      const got = collected.includes(b.id);
      return `<span class="rbadge ${got ? 'earned' : 'locked'}${fresh.includes(b.id) ? ' new' : ''}"><span class="rb-ico">${got ? '★' : '☆'}</span><span class="rb-text"><span class="rb-name">${esc(b.name)}</span><span class="rb-desc">${esc(b.desc)}</span></span></span>`;
    }).join('');
    const badgeCount = BADGES.filter((b) => collected.includes(b.id)).length;
    const hasNext = g.nextMissionFrom(res.levelId);
    $('screen-debrief').innerHTML = `<div class="result success">
      <div class="stamp-big">MISSION COMPLETE</div>
      <div class="result-mission">${esc(m.name)} · ${esc(m.location)} · ${DIFF_NAMES[res.diff]}</div>
      ${res.newBest ? '<div style="margin-top:10px"><span class="new-best">NEW FIELD RECORD</span></div>' : ''}
      <div class="result-stats">
        <div class="rstat"><div class="v">${fmtTime(res.time)}</div><div class="k">Mission time</div></div>
        <div class="rstat"><div class="v">${acc}%</div><div class="k">Accuracy</div></div>
        <div class="rstat"><div class="v">${res.kills}</div><div class="k">Hostiles down</div></div>
        <div class="rstat"><div class="v">${res.headshots}</div><div class="k">Headshots</div></div>
        <div class="rstat"><div class="v">${Math.round(res.damageTaken)}</div><div class="k">Damage taken</div></div>
      </div>
      <div class="result-badges">
        <div class="rb-head">TRACKER BADGES · ${badgeCount}/${BADGES.length}</div>
        <div class="rb-list">${badgesHtml}</div>
      </div>
      <div class="result-objs">${objs}</div>
      <div class="result-actions">
        ${hasNext ? `<button class="btn gold" id="deb-next">Next mission →</button>` : `<button class="btn gold" id="deb-select">Operation complete — Mission select</button>`}
        <button class="btn" id="deb-replay">Replay</button>
        <button class="btn" id="deb-select2">Mission select</button>
      </div>
    </div>`;
    const next = $('deb-next'); if (next) next.onclick = () => { audio.sfx('ui'); this.showBriefing(hasNext, res.diff); };
    $('deb-replay').onclick = () => { audio.sfx('ui'); this.showBriefing(res.levelId, res.diff); };
    $('deb-select2').onclick = () => { audio.sfx('ui_back'); this.showMenu('select'); };
    const sel = $('deb-select'); if (sel) sel.onclick = () => { audio.sfx('ui'); this.showMenu('select'); };
  }

  showFailed(info) {
    const g = this.game, m = g.levels[info.levelId];
    this.show('screen-failed');
    const objs = info.objectives.map((o) => `<span class="robj ${o.state === 'hidden' ? '' : o.state}"><span class="m">${o.state === 'done' ? '●' : o.state === 'failed' ? '×' : '○'}</span>${o.id} · ${esc(o.text)}</span>`).join('');
    $('screen-failed').innerHTML = `<div class="result fail">
      <div class="stamp-big">MISSION FAILED</div>
      <div class="result-mission">${esc(m.name)} · ${DIFF_NAMES[info.diff]}</div>
      <p class="result-reason">${esc(info.detail || 'The operation was compromised.')}</p>
      <div class="result-objs" style="margin-top:22px">${objs}</div>
      <div class="result-actions">
        <button class="btn gold" id="fail-retry">Retry mission</button>
        <button class="btn" id="fail-select">Mission select</button>
      </div>
    </div>`;
    $('fail-retry').onclick = () => { audio.sfx('ui'); g.startLevel(info.levelId, info.diff); };
    $('fail-select').onclick = () => { audio.sfx('ui_back'); g.abortToSelect(); };
  }

  // ---------- Ops Watch ----------
  showWatch(tab = 'status') {
    const g = this.game;
    this.watchTab = tab;
    this.show('screen-watch');
    $('screen-watch').innerHTML = `<div class="watch">
      <div class="watch-left">
        <div class="watch-face">
          <div class="watch-screen">
            <canvas id="wf-avatar" class="wf-avatar" width="320" height="320"></canvas>
            <svg class="wf-arcs" viewBox="0 0 200 200">
              <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="5"/>
              <circle id="wf-hp" cx="100" cy="100" r="92" fill="none" stroke="#f2c14e" stroke-width="5" stroke-linecap="round" stroke-dasharray="578" stroke-dashoffset="0" transform="rotate(-90 100 100)"/>
              <circle cx="100" cy="100" r="82" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="4"/>
              <circle id="wf-aa" cx="100" cy="100" r="82" fill="none" stroke="#7cc4e6" stroke-width="4" stroke-linecap="round" stroke-dasharray="515" stroke-dashoffset="0" transform="rotate(-90 100 100)"/>
            </svg>
            <div class="wf-top"><span>Technical Services</span><span>Ops Watch Mk IV</span></div>
            <div class="wf-time" id="wf-clock">--:--:--</div>
            <div class="wf-sub">Mission clock <b id="wf-mclock">00:00</b></div>
            <div class="wf-status">PAUSED</div>
            <div class="wf-vitals"><span>VIT <b id="wf-vit">100</b></span><span>ARM <b id="wf-arm">0</b></span></div>
          </div>
        </div>
        <div class="wf-sub" style="letter-spacing:.26em;color:rgba(239,230,207,.5)">CIA TECHNICAL SERVICES · PROPERTY OF THE AGENCY · DO NOT LOSE</div>
      </div>
      <div class="watch-right">
        <div class="watch-head">
          <div class="eyebrow">Ops Watch // Mission control</div>
          <h2>${esc(g.meta.name)} — ${DIFF_NAMES[g.difficulty]}</h2>
        </div>
        <div class="tabs" id="watch-tabs">
          ${[['status', 'Status'], ['arsenal', 'Arsenal'], ['briefing', 'Briefing'], ['controls', 'Controls'], ['options', 'Options']].map(([k, l]) => `<button class="tab ${k === tab ? 'sel' : ''}" data-tab="${k}">${l}</button>`).join('')}
        </div>
        <div class="watch-panel" id="watch-panel"></div>
        <div class="watch-actions">
          <button class="btn gold" id="watch-resume">Resume mission</button>
          <button class="btn red" id="watch-abort">Abort mission</button>
          <span class="w-hint">${g.input && g.input.touch ? 'Tap Resume to return to the mission' : '[TAB] resume · mouse is free while paused'}</span>
        </div>
      </div>
    </div>`;
    $('watch-tabs').querySelectorAll('.tab').forEach((b) => { b.onclick = () => { audio.sfx('ui'); this.watchTab = b.dataset.tab; $('watch-tabs').querySelectorAll('.tab').forEach((x) => x.classList.toggle('sel', x === b)); this.renderWatchTab(); }; });
    $('watch-resume').onclick = () => { audio.sfx('ui'); g.closeWatch(); };
    $('watch-abort').onclick = () => { audio.sfx('ui_back'); g.abortToSelect(); };
    this.renderWatchTab();
    this.updateWatchFace();
    const av = $('wf-avatar'); if (av) { this.avatar = new WatchAvatar(av, 'crow'); }
    if (this._watchTimer) clearInterval(this._watchTimer);
    this._watchTimer = setInterval(() => this.updateWatchFace(), 500);
  }
  hideWatch() { if (this._watchTimer) { clearInterval(this._watchTimer); this._watchTimer = null; } }

  updateWatchFace() {
    const g = this.game, p = g.player; if (!p || !g.meta) return;
    const clock = $('wf-clock'); if (!clock) return;
    const now = new Date();
    clock.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    $('wf-mclock').textContent = fmtTime(g.elapsed);
    $('wf-vit').textContent = Math.round(p.health); $('wf-arm').textContent = Math.round(p.armor);
    const hp = $('wf-hp'), aa = $('wf-aa');
    if (hp) hp.setAttribute('stroke-dashoffset', String(578 * (1 - Math.max(0, p.health) / 100)));
    if (aa) aa.setAttribute('stroke-dashoffset', String(515 * (1 - Math.max(0, p.armor) / 100)));
  }

  renderWatchTab() {
    const g = this.game, p = g.player, m = g.meta, panel = $('watch-panel'); if (!panel) return;
    const tab = this.watchTab;
    if (tab === 'status') {
      const acc = g.stats.shots > 0 ? Math.round((g.stats.hits / g.stats.shots) * 100) : 0;
      panel.innerHTML = `<h4>Objectives — ${DIFF_NAMES[g.difficulty]}</h4>
        ${g.objectives.map((o) => {
          const cls = o.state === 'hidden' ? 'off' : o.state === 'done' ? 'done' : o.state === 'failed' ? 'failed' : '';
          const mark = o.state === 'done' ? '●' : o.state === 'failed' ? '×' : o.state === 'hidden' ? '·' : '○';
          const tag = o.diff === 0 ? '' : ` <span class="ob-tag">${DIFF_TAGS[o.diff]}</span>`;
          return `<div class="wp-obj ${cls}"><span class="m">${mark}</span><span class="l">${o.id}</span><span>${esc(o.text)}${o.state === 'hidden' ? tag : ''}</span></div>`;
        }).join('')}
        <div class="wp-stats">
          <div class="wp-stat"><div class="v">${Math.round(p.health)}</div><div class="k">Vitality</div></div>
          <div class="wp-stat"><div class="v">${Math.round(p.armor)}</div><div class="k">Armour</div></div>
          <div class="wp-stat"><div class="v">${fmtTime(g.elapsed)}</div><div class="k">Elapsed</div></div>
          <div class="wp-stat"><div class="v">${g.stats.kills}</div><div class="k">Hostiles down</div></div>
          <div class="wp-stat"><div class="v">${acc}%</div><div class="k">Accuracy</div></div>
          <div class="wp-stat"><div class="v">${g.stats.headshots}</div><div class="k">Headshots</div></div>
          <div class="wp-stat"><div class="v">${g.mines.length}</div><div class="k">Mines armed</div></div>
          <div class="wp-stat"><div class="v">${g.alarmState.active ? 'ACTIVE' : 'QUIET'}</div><div class="k">Alarm status</div></div>
        </div>`;
    } else if (tab === 'arsenal') {
      const rows = p.slots.map((s, i) => {
        const d = WEAPONS[s.id];
        const ammo = d.class === 'gadget' ? (d.gadget === 'modem' || d.gadget === 'decoder' ? '—' : String(s.clip)) : `${s.clip} / ${s.reserve}`;
        return `<div class="wp-row ${i === p.cur ? 'cur' : ''}"><span class="k">${i + 1}</span><span class="n">${esc(d.name)}${i === p.cur ? ' · EQUIPPED' : ''}</span><span class="c">${d.class === 'gadget' ? (GADGET_INFO[d.gadget] || 'Gadget') : d.class}</span><span class="a">${ammo}</span></div>`;
      }).join('');
      const keys = Object.keys(p.keys).map((k) => `<span class="chip gold">${esc(p.keys[k])}</span>`).join('');
      panel.innerHTML = `<h4>Equipped inventory</h4>
        <div class="wp-row head"><span class="k">Slot</span><span>Item</span><span>Class / function</span><span class="a" style="text-align:right">Ammo</span></div>${rows}
        ${keys ? `<h4 style="margin-top:16px">Documents &amp; keys</h4><div class="chips">${keys}</div>` : ''}
        <p class="brief-text" style="font-size:15px;margin-top:14px;color:rgba(239,230,207,.6)">Switch weapons with 1–9 or the mouse wheel once you resume. Pick up weapons and ammunition from fallen enemies and crates.</p>`;
    } else if (tab === 'briefing') {
      panel.innerHTML = `<h4>Deputy Director — Mission briefing</h4><p class="brief-text" style="font-size:16px">${m.briefM}</p>
        <h4 style="margin-top:16px">Technical Services — Equipment</h4><p class="brief-text" style="font-size:16px">${m.briefQ}</p>
        <h4 style="margin-top:16px">Field notes</h4><ul class="tips" style="margin-top:8px">${(m.tips || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
    } else if (tab === 'controls') {
      panel.innerHTML = `<h4>Field controls — keyboard &amp; mouse</h4><dl class="keys">${controlsRows(CONTROLS)}</dl>
        <h4 style="margin-top:16px">Touch controls — phones &amp; tablets</h4><dl class="keys">${controlsRows(CONTROLS_TOUCH)}</dl>`;
    } else if (tab === 'options') {
      this.buildOptions(panel);
    }
  }

  // ---------- options ----------
  buildOptions(container) {
    const g = this.game, S = g.settings;
    const fmtVal = (fmt, v) => fmt === 'pct' ? Math.round(v * 100) + '%' : fmt === 'dec' ? (+v).toFixed(2) : String(Math.round(v));
    const range = (key, label, min, max, step, fmt, note) => `<div class="opt-row"><label for="opt-${key}">${label}</label><input id="opt-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${S[key]}" data-key="${key}" data-fmt="${fmt}"><span class="val" id="val-${key}">${fmtVal(fmt, S[key])}</span>${note ? `<div class="opt-note">${note}</div>` : ''}</div>`;
    const toggle = (key, label, note) => `<div class="opt-row"><label>${label}</label><button class="toggle ${S[key] ? 'on' : ''}" data-toggle="${key}" aria-pressed="${S[key] ? 'true' : 'false'}" aria-label="${label}"></button><span></span>${note ? `<div class="opt-note">${note}</div>` : ''}</div>`;
    container.innerHTML = `
      ${toggle('autoAim', 'Auto-aim assist', 'Gently pulls shots toward an enemy near the crosshair. Turn off for pure manual aim.')}
      ${range('sens', 'Look sensitivity', 0.4, 2.4, 0.05, 'dec')}
      ${range('fov', 'Field of view', 65, 100, 1, 'int')}
      ${toggle('invertY', 'Invert vertical look')}
      ${range('master', 'Master volume', 0, 1, 0.05, 'pct')}
      ${range('music', 'Music volume', 0, 1, 0.05, 'pct')}
      ${range('sfx', 'Effects volume', 0, 1, 0.05, 'pct')}
      <div class="opt-row"><label>Shadows &amp; lighting</label><div class="opt-seg" data-seg="quality"><button data-v="high" class="${S.quality === 'high' ? 'sel' : ''}">High</button><button data-v="low" class="${S.quality === 'low' ? 'sel' : ''}">Low</button></div><span></span><div class="opt-note">Low turns off dynamic shadows and softens lighting for older machines.</div></div>
      <div class="opt-row"><label>Defaults</label><button class="btn-ghost" id="opt-defaults" style="justify-self:start">Reset options</button><span></span></div>`;
    container.querySelectorAll('input[type=range]').forEach((inp) => {
      inp.oninput = () => {
        const k = inp.dataset.key; S[k] = parseFloat(inp.value);
        $('val-' + k).textContent = fmtVal(inp.dataset.fmt, S[k]);
        g.applySettings();
      };
    });
    container.querySelectorAll('.toggle').forEach((t) => {
      t.onclick = () => { const k = t.dataset.toggle; S[k] = !S[k]; t.classList.toggle('on', S[k]); t.setAttribute('aria-pressed', S[k] ? 'true' : 'false'); audio.sfx('ui'); g.applySettings(); };
    });
    container.querySelectorAll('[data-seg] button').forEach((b) => {
      b.onclick = () => { S.quality = b.dataset.v; container.querySelectorAll('[data-seg] button').forEach((x) => x.classList.toggle('sel', x === b)); audio.sfx('ui'); g.applySettings(); };
    });
    const def = container.querySelector('#opt-defaults'); if (def) def.onclick = () => { g.resetSettings(); this.buildOptions(container); };
  }

  showOptions(backTo = 'menu') {
    this.optionsBack = backTo;
    this.show('screen-options');
    $('screen-options').innerHTML = `<div class="manual options-screen"><div class="manual-head"><div><div class="eyebrow">Technical Services configuration</div><h2>OPTIONS</h2></div><button class="btn-ghost" id="opt-back">← Main menu</button></div><div style="max-width:760px;margin-top:18px" id="opt-container"></div></div>`;
    this.buildOptions($('opt-container'));
    $('opt-back').onclick = () => { audio.sfx('ui_back'); this.showMenu('menu'); };
  }

  // ---------- manual / credits ----------
  showManual(back = 'menu') {
    this.manualBack = back;
    this.show('screen-manual');
    $('screen-manual').innerHTML = `<div class="manual">
      <div class="manual-head"><div><div class="eyebrow">Agent handbook · Crow</div><h2>FIELD MANUAL</h2></div><button class="btn-ghost" id="manual-back">← Main menu</button></div>
      <div class="manual-grid">
        <div>
          <section><h4>Controls — keyboard &amp; mouse</h4><dl class="keys">${controlsRows(CONTROLS)}</dl></section>
          <section><h4>Touch controls — phones &amp; tablets</h4><dl class="keys">${controlsRows(CONTROLS_TOUCH)}</dl></section>
          <section><h4>Clearances</h4>
            <p><b>Agent</b> — core objectives only. Guards are slower to notice you and take more hits before they fall. Use this to learn each site.</p>
            <p><b>Case Officer</b> — extra objectives become active, sentries spot you faster and shoot straighter. Body armour is rarer.</p>
            <p><b>Deep Cover</b> — every objective is live. Enemies have more health, react in a heartbeat and hit hard. Silenced headshots and alarm control matter.</p>
          </section>
        </div>
        <div>
          <section><h4>Tradecraft</h4>
            <p><b>Silence beats speed.</b> The silenced FN 57 only carries a few metres. A rifle shot can be heard across a yard. Guards investigate noises, gather in groups, and run for the alarm box.</p>
            <p><b>Read the markers.</b> A gold <b>?</b> above a guard means he is suspicious. A red <b>!</b> means he has seen you. If an officer reaches an alarm you will hear it — and reinforcements will come until the alarm timer runs out.</p>
            <p><b>Headshots matter.</b> Gold hit markers mean a headshot. Aimed shots are tighter than hip-fire; crouching steadies your aim and lets you move quietly.</p>
            <p><b>Use the kit.</b> Remote mines stick to anything and detonate together with <span class="kbd">G</span>. The door decoder, covert modem and camera are fired with left click when near their target. Read the objective letters — some tasks fail the mission if done wrongly.</p>
            <p><b>No regeneration.</b> Health and armour do not come back on their own. Armour absorbs most damage; medkits and vests are hidden in optional rooms and on crates.</p>
            <p><b>Pause with the Ops Watch.</b> Objectives, inventory, briefing and options are all on your wrist. The mission clock keeps running only while you play.</p>
          </section>
        </div>
      </div>
    </div>`;
    $('manual-back').onclick = () => { audio.sfx('ui_back'); this.showMenu('main'); };
  }

  showCredits() {
    this.show('screen-credits');
    audio.playMusic('ending');
    $('screen-credits').innerHTML = `<div class="credits">
      <div class="credits-head"><div><div class="eyebrow">Dossier addendum</div><h2>CREDITS</h2></div><button class="btn-ghost" id="credits-back">← Main menu</button></div>
      <div class="credit-block">
        <h3>SILVERFINCH</h3>
        <p>A browser-built spy campaign shooter made as an original homage to the mission-based 3D shooters of the late nineties — above all <b>GoldenEye 007</b> (Rare, Nintendo 64, 1997) and its handheld remake <b>GoldenEye 007</b> (n-Space, Nintendo DS/DSi, 2010).</p>
        <p>The world, weapons, textures and sound effects in this game are generated from code. Enemy and NPC bodies are skinned characters built offline with Google's GNM body model (Generative aNthropometric Model, Apache License 2.0) and dressed with procedural clothing, helmets, goggles, masks and gear; Crow's body is the Google-rigged player mesh, re-posed for the game rig (with its twist helper bones) and shown on the Ops Watch. The music is an original score of eighteen cues written for SILVERFINCH. No assets from any commercial game are used. All characters, organisations, locations and operations are fictional.</p>
        <p class="small">ENGINE — three.js r170 · WebGL 2 · Vite<br>BODY MODEL — GNM (Generative aNthropometric Model) by Google, Apache License 2.0 · github.com/google/GNM<br>ART — procedural canvas textures, GNM-built skinned characters and gear, primitive-built world and view models<br>AUDIO — WebAudio sound effects · original score: Goldfinch, Eyes Only, Byeloye More, Quiet Plant, Scramble, White Static, Sub-level Two, MV Kestrel, Ceniza, Sub-level Four, The Cradle, The Keyholder, The Philanthropist, Final Descent, Alarm Raised, Operation Complete, Operation Compromised, Extraction<br>TYPEFACES — Bebas Neue, Barlow Semi Condensed, Share Tech Mono<br>DESIGN — nine missions across three acts, three clearances each, three objective tiers</p>
        <p class="small">“For Langley, Crow.” — Deputy Director Hale</p>
      </div>
    </div>`;
    $('credits-back').onclick = () => { audio.sfx('ui_back'); this.showMenu('main'); };
  }
}
