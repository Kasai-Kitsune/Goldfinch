// WebAudio: procedural sound effects, a recorded score (decoded through WebAudio) and a synth fallback.
// Logical track names map to files in public/audio/; if a file cannot be loaded the step sequencer plays instead.
const MUSIC_FILES = {
  menu: 'goldfinch.ogg',
  briefing: 'eyes-only.ogg',
  dam: 'byeloye-more.ogg',
  facility: 'quiet-plant.ogg',
  runway: 'scramble.ogg',
  surface: 'white-static.ogg',
  bunker: 'sub-level-two.ogg',
  freighter: 'mv-kestrel.ogg',
  jungle: 'ceniza.ogg',
  control: 'sub-level-four.ogg',
  cradle: 'the-cradle.ogg',
  boss_barros: 'the-keyholder.ogg',
  boss_kane: 'the-philanthropist.ogg',
  descent: 'final-descent.ogg',
  alarm: 'alarm-raised.ogg',
  complete: 'operation-complete.ogg',
  failed: 'operation-compromised.ogg',
  ending: 'extraction.ogg',
};
// Cue tracks play over the base track while active. The higher priority wins.
const CUE_PRIORITY = { alarm: 1, boss_barros: 2, boss_kane: 2, descent: 3 };
// Synth tracks used when an audio file is missing or cannot be decoded (null = stay silent).
const SYNTH_FALLBACK = { briefing: 'menu', boss_barros: 'control', boss_kane: 'cradle', descent: 'cradle', alarm: null, complete: 'victory', failed: null, ending: 'menu' };
const MAX_DECODED = 4;

export class AudioSys {
  constructor() {
    this.ctx = null; this.ready = false;
    this.vol = { master: 0.8, music: 0.55, sfx: 0.85 };
    this.music = null; this.musicName = null;
    this.musicMode = null;      // null | 'loading' | 'file' | 'synth' | 'none'
    this.musicPlaying = null;   // logical name of the track that is actually sounding
    this.musicDuration = 0; this.musicError = null;
    this.baseName = null; this.cues = [];
    this.srcNode = null; this.trackGain = null; this._playToken = 0;
    this._buffers = new Map(); this._bufPending = new Map();
    this._timer = null; this._step = 0; this._next = 0;
  }

  init() {
    if (this.ready) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain(); this.sfxBus.connect(this.master);
      this.musicBus = this.ctx.createGain(); this.musicBus.connect(this.master);
      // gentle master compression so explosions do not clip
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
      this.master.disconnect(); this.master.connect(comp); comp.connect(this.ctx.destination);
      // white noise buffer
      const len = this.ctx.sampleRate * 2;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolumes();
      this.ready = true;
    } catch (e) { console.warn('audio init failed', e); }
  }

  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
  setVolumes(master, music, sfx) {
    if (master !== undefined) this.vol.master = master;
    if (music !== undefined) this.vol.music = music;
    if (sfx !== undefined) this.vol.sfx = sfx;
    this.applyVolumes();
  }
  applyVolumes() {
    if (!this.ready) return;
    this.master.gain.value = this.vol.master;
    this.sfxBus.gain.value = this.vol.sfx;
    this.musicBus.gain.value = this.vol.music * 0.62;
  }
  duck(on) { if (this.ready) this.musicBus.gain.setTargetAtTime(this.vol.music * 0.62 * (on ? 0.35 : 1), this.ctx.currentTime, 0.08); }

  // ---------- primitives ----------
  _noise(t, dur, { gain = 0.5, type = 'lowpass', f0 = 2000, f1 = 500, q = 0.8, attack = 0.002, bus } = {}) {
    const c = this.ctx; const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const flt = c.createBiquadFilter(); flt.type = type; flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, t); flt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(bus || this.sfxBus);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  }
  _tone(t, dur, { gain = 0.3, type = 'sine', f0 = 440, f1 = null, curve = 'exp', attack = 0.003, bus, lp = null } = {}) {
    const c = this.ctx; const o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if (f1 !== null) { if (curve === 'exp') o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); else o.frequency.linearRampToValueAtTime(f1, t + dur); }
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); node = f; }
    node.connect(g); g.connect(bus || this.sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // ---------- sound effects ----------
  sfx(name, o = {}) {
    if (!this.ready) return;
    this.resume();
    const t = this.ctx.currentTime + (o.delay || 0);
    const v = o.vol ?? 1;
    switch (name) {
      case 'shot_silenced':
        this._noise(t, 0.07, { gain: 0.32 * v, type: 'bandpass', f0: 2600, f1: 900, q: 1.2 });
        this._tone(t, 0.05, { gain: 0.12 * v, type: 'triangle', f0: 340, f1: 120 });
        break;
      case 'shot_pistol':
        this._noise(t, 0.16, { gain: 0.75 * v, type: 'lowpass', f0: 5200, f1: 380, q: 0.7 });
        this._tone(t, 0.13, { gain: 0.55 * v, type: 'sine', f0: 190, f1: 48 });
        break;
      case 'shot_magnum':
        this._noise(t, 0.26, { gain: 0.95 * v, type: 'lowpass', f0: 4200, f1: 240, q: 0.7 });
        this._tone(t, 0.22, { gain: 0.8 * v, type: 'sine', f0: 160, f1: 36 });
        this._noise(t + 0.01, 0.08, { gain: 0.4 * v, type: 'highpass', f0: 3000, f1: 2500 });
        break;
      case 'shot_rifle':
        this._noise(t, 0.14, { gain: 0.7 * v, type: 'bandpass', f0: 2400, f1: 480, q: 0.6 });
        this._tone(t, 0.11, { gain: 0.5 * v, type: 'sawtooth', f0: 170, f1: 45, lp: 600 });
        this._noise(t, 0.04, { gain: 0.35 * v, type: 'highpass', f0: 4200, f1: 3000 });
        break;
      case 'shot_smg':
        this._noise(t, 0.1, { gain: 0.55 * v, type: 'bandpass', f0: 3000, f1: 700, q: 0.7 });
        this._tone(t, 0.08, { gain: 0.38 * v, type: 'square', f0: 220, f1: 70, lp: 700 });
        break;
      case 'shot_sniper':
        this._noise(t, 0.5, { gain: 1.0 * v, type: 'lowpass', f0: 6500, f1: 160, q: 0.6 });
        this._tone(t, 0.4, { gain: 0.9 * v, type: 'sine', f0: 150, f1: 30 });
        this._noise(t + 0.02, 0.35, { gain: 0.25 * v, type: 'bandpass', f0: 1200, f1: 300, q: 0.5 });
        break;
      case 'shot_shotgun':
        this._noise(t, 0.34, { gain: 1.0 * v, type: 'lowpass', f0: 3600, f1: 180, q: 0.6 });
        this._tone(t, 0.28, { gain: 0.8 * v, type: 'sine', f0: 140, f1: 34 });
        break;
      case 'explosion': {
        const d = o.size ?? 1;
        this._noise(t, 1.4 * d, { gain: 1.0 * v, type: 'lowpass', f0: 1800, f1: 60, q: 0.5, attack: 0.005 });
        this._tone(t, 0.9 * d, { gain: 0.9 * v, type: 'sine', f0: 95, f1: 24 });
        this._noise(t, 0.2, { gain: 0.5 * v, type: 'highpass', f0: 2000, f1: 600 });
        break;
      }
      case 'empty': this._tone(t, 0.04, { gain: 0.25 * v, type: 'square', f0: 1400, f1: 700 }); break;
      case 'reload_out': this._tone(t, 0.05, { gain: 0.22 * v, type: 'square', f0: 520, f1: 260 }); break;
      case 'reload_in': this._tone(t, 0.06, { gain: 0.28 * v, type: 'square', f0: 300, f1: 520 }); this._noise(t, 0.05, { gain: 0.2 * v, type: 'highpass', f0: 2000, f1: 1200 }); break;
      case 'switch': this._tone(t, 0.05, { gain: 0.18 * v, type: 'triangle', f0: 700, f1: 300 }); break;
      case 'hit': this._tone(t, 0.045, { gain: 0.3 * v, type: 'square', f0: 1500, f1: 900 }); break;
      case 'headshot': this._tone(t, 0.09, { gain: 0.36 * v, type: 'triangle', f0: 1900, f1: 900 }); this._tone(t + 0.03, 0.12, { gain: 0.3 * v, type: 'sine', f0: 2600, f1: 1400 }); break;
      case 'hurt':
        this._noise(t, 0.14, { gain: 0.75 * v, type: 'lowpass', f0: 900, f1: 120 });
        this._tone(t, 0.16, { gain: 0.4 * v, type: 'sawtooth', f0: 150, f1: 70, lp: 500 });
        break;
      case 'grunt': {
        const f = (o.pitch || 1) * (110 + Math.random() * 40);
        this._tone(t, 0.16, { gain: 0.22 * v, type: 'sawtooth', f0: f, f1: f * 0.6, lp: 900 });
        this._noise(t, 0.1, { gain: 0.12 * v, type: 'bandpass', f0: 900, f1: 400, q: 2 });
        break;
      }
      case 'alarm_death': this._tone(t, 0.3, { gain: 0.3 * v, type: 'sawtooth', f0: 180, f1: 50, lp: 600 }); break;
      case 'step': {
        const s = o.surface || 'concrete'; const f = s === 'snow' ? 420 : s === 'metal' ? 1900 : s === 'wood' ? 700 : 300;
        this._noise(t, s === 'snow' ? 0.12 : 0.07, { gain: (s === 'snow' ? 0.28 : 0.16) * v, type: s === 'snow' ? 'bandpass' : 'lowpass', f0: f * 1.4, f1: f * 0.5, q: 0.9 });
        if (s === 'metal' || s === 'wood') this._tone(t, 0.05, { gain: 0.07 * v, type: 'triangle', f0: s === 'metal' ? 520 : 210, f1: 160 });
        break;
      }
      case 'pickup': this._tone(t, 0.08, { gain: 0.25 * v, type: 'triangle', f0: 880, f1: 1320 }); this._tone(t + 0.07, 0.12, { gain: 0.22 * v, type: 'triangle', f0: 1320, f1: 1760 }); break;
      case 'armor': this._noise(t, 0.25, { gain: 0.25 * v, type: 'bandpass', f0: 600, f1: 1400, q: 1.5 }); this._tone(t, 0.2, { gain: 0.2 * v, type: 'sine', f0: 520, f1: 780 }); break;
      case 'key': this._tone(t, 0.07, { gain: 0.25 * v, type: 'sine', f0: 1046 }); this._tone(t + 0.08, 0.14, { gain: 0.25 * v, type: 'sine', f0: 1568 }); break;
      case 'objective': [523, 659, 784, 1046].forEach((f, i) => this._tone(t + i * 0.085, 0.22, { gain: 0.26 * v, type: 'triangle', f0: f })); break;
      case 'objectiveFail': this._tone(t, 0.35, { gain: 0.35 * v, type: 'sawtooth', f0: 220, f1: 110, lp: 900 }); this._tone(t + 0.28, 0.5, { gain: 0.35 * v, type: 'sawtooth', f0: 165, f1: 82, lp: 800 }); break;
      case 'alarm': {
        for (let i = 0; i < (o.beeps ?? 3); i++) {
          const b = t + i * 0.42;
          this._tone(b, 0.34, { gain: 0.34 * v, type: 'square', f0: 760, f1: 980, curve: 'lin', lp: 1800 });
          this._tone(b + 0.03, 0.34, { gain: 0.2 * v, type: 'sawtooth', f0: 380, f1: 490, curve: 'lin', lp: 1200 });
        }
        break;
      }
      case 'camera_beep': this._tone(t, 0.07, { gain: 0.16 * v, type: 'square', f0: 1320 }); break;
      case 'door': this._noise(t, o.dur || 0.5, { gain: 0.28 * v, type: 'bandpass', f0: 260, f1: 180, q: 1.2, attack: 0.08 }); this._tone(t + (o.dur || 0.5), 0.12, { gain: 0.25 * v, type: 'sine', f0: 90, f1: 45 }); break;
      case 'gate': this._noise(t, 0.9, { gain: 0.22 * v, type: 'bandpass', f0: 1300, f1: 500, q: 2, attack: 0.2 }); break;
      case 'locked': this._tone(t, 0.07, { gain: 0.3 * v, type: 'square', f0: 160, f1: 110 }); this._tone(t + 0.11, 0.07, { gain: 0.3 * v, type: 'square', f0: 160, f1: 110 }); break;
      case 'glass': this._noise(t, 0.5, { gain: 0.6 * v, type: 'highpass', f0: 3200, f1: 2200, q: 0.7 }); for (let i = 0; i < 6; i++) this._tone(t + i * 0.03 + Math.random() * 0.05, 0.12, { gain: 0.13 * v, type: 'sine', f0: 2400 + Math.random() * 2800, f1: 1800 }); break;
      case 'crate': this._noise(t, 0.2, { gain: 0.55 * v, type: 'bandpass', f0: 520, f1: 180, q: 0.8 }); this._tone(t, 0.1, { gain: 0.3 * v, type: 'triangle', f0: 150, f1: 70 }); break;
      case 'hurt_player': this._noise(t, 0.12, { gain: 0.5 * v, type: 'lowpass', f0: 500, f1: 100 }); this._tone(t, 0.12, { gain: 0.22 * v, type: 'sawtooth', f0: 105, f1: 62, lp: 400 }); break;
      case 'whoosh': this._noise(t, 1.4, { gain: 0.6 * v, type: 'bandpass', f0: 2600, f1: 260, q: 0.9, attack: 0.25 }); break;
      case 'radio': this._noise(t, 0.12, { gain: 0.22 * v, type: 'bandpass', f0: 1800, f1: 1200, q: 3 }); break;
      case 'watch': this._tone(t, 0.05, { gain: 0.22 * v, type: 'square', f0: 1900 }); this._tone(t + 0.07, 0.07, { gain: 0.22 * v, type: 'square', f0: 2500 }); break;
      case 'ui': this._tone(t, 0.04, { gain: 0.16 * v, type: 'triangle', f0: 900, f1: 1300 }); break;
      case 'ui_back': this._tone(t, 0.05, { gain: 0.14 * v, type: 'triangle', f0: 800, f1: 480 }); break;
      case 'throw': this._noise(t, 0.16, { gain: 0.3 * v, type: 'bandpass', f0: 700, f1: 1800, q: 1 }); break;
      case 'beep': this._tone(t, 0.07, { gain: 0.2 * v, type: 'square', f0: 1760 }); break;
      case 'success': [392, 523, 659, 784, 1046].forEach((f, i) => this._tone(t + i * 0.11, 0.45, { gain: 0.28 * v, type: 'triangle', f0: f })); break;
      case 'fail': [330, 262, 196, 131].forEach((f, i) => this._tone(t + i * 0.2, 0.55, { gain: 0.3 * v, type: 'sawtooth', f0: f, lp: 900 })); break;
      case 'sonar': this._tone(t, 0.8, { gain: 0.22 * v, type: 'sine', f0: 980, f1: 940 }); break;
      case 'jet': this._noise(t, 3.0, { gain: 0.7 * v, type: 'lowpass', f0: 700, f1: 2400, q: 0.7, attack: 0.5 }); break;
      default: break;
    }
  }

  // ---------- music ----------
  // Compact step sequencer. Patterns are strings of 16 tokens per bar.
  tracks = null;
  defineTracks() {
    if (this.tracks) return this.tracks;
    const T = (cfg) => cfg;
    this.tracks = {
      menu: T({ bpm: 84, root: 38, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'triangle', pad: '0 - - - - - - - 5 - - - 7 - - - 8 - - - - - - - 7 - - - 5 - - -',
        bass: '0 - - - 0 - - - 5 - - - 3 - - - 0 - - - 0 - - - 7 - - - 5 - - -', kick: 'x - - - - - - - x - - - - - - -', hat: '- - x - - - x - - - x - - - x -', padChord: [0, 3, 7, 10], lead: '- - - - 7 - - 5 - - 3 - - - 5 - - - - - 10 - - 8 - - 7 - - 5 - -' }),
      dam: T({ bpm: 108, root: 40, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'sawtooth',
        bass: '0 0 - 0 0 - 3 0 0 - 0 0 5 - 3 - 0 0 - 0 0 - 3 0 0 - 0 0 7 - 5 -', kick: 'x - - x - - x - x - - x - - x -', snare: '- - - - x - - - - - - - x - - x', hat: 'x - x - x - x - x - x - x - x -',
        padChord: [0, 3, 7], lead: '7 - - - 10 - 8 - 7 - - - 5 - - - 7 - - - 12 - 10 - 8 - - - 7 - - -' }),
      facility: T({ bpm: 92, root: 36, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'square',
        bass: '0 - 0 - - 0 - 5 - - 0 - 3 - - - 0 - 0 - - 0 - 7 - - 5 - 3 - - -', kick: 'x - - - x - - - - - x - - - - -', hat: '- x - - - x - x - - - x - x - -', padChord: [0, 3, 7, 11],
        lead: '- - 12 - - 10 - - 8 - - 7 - - 5 - - - 12 - - 13 - - 12 - - 8 - - 7 -' }),
      runway: T({ bpm: 132, root: 41, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'sawtooth',
        bass: '0 0 3 0 0 5 0 7 0 0 3 0 8 7 5 3 0 0 3 0 0 5 0 7 10 8 7 5 3 3 0 0', kick: 'x - x - x - x - x - x - x - x -', snare: '- - - - x - - - - - - - x - x x', hat: 'x x x x x x x x x x x x x x x x', padChord: [0, 3, 7],
        lead: '12 - 12 - - 10 12 - 15 - - 14 12 - 10 - 12 - 12 - - 10 12 - 17 - 15 14 12 - 10 -' }),
      surface: T({ bpm: 78, root: 37, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'sine',
        bass: '0 - - - - - - - 5 - - - - - - - 3 - - - - - - - 7 - - - - - - -', kick: 'x - - - - - - - - - x - - - - -', hat: '- - - x - - - - - - - x - - - -', bell: '- - 12 - - - 19 - - 15 - - 12 - - - - - 12 - - - 24 - - 19 - - 15 - -', padChord: [0, 3, 7, 10] }),
      bunker: T({ bpm: 100, root: 35, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'sawtooth',
        bass: '0 - 0 0 - 12 - 0 0 - 0 0 - 10 - 7 0 - 0 0 - 12 - 0 0 - 0 0 - 8 - 5', kick: 'x - - x x - - - x - - x x - - -', hat: '- x - x - x - x - x - x - x x x', padChord: [0, 3, 6], lead: '12 - - - 11 - 12 - - - 15 - - 12 - - 10 - - - 12 - 10 - 8 - - - 7 - 5 -' }),
      freighter: T({ bpm: 96, root: 34, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'sawtooth',
        bass: '0 - - 0 - - 3 - 0 - - 0 - 5 - 3 0 - - 0 - - 3 - 7 - - 8 - 7 - 5', kick: 'x - - - x - - x - - - - x - - -', snare: '- - - - x - - - - - x - x - - -', hat: 'x - x - x - x - x - x - x - x x', padChord: [0, 3, 7, 10],
        lead: '- - 15 - 14 - 12 - - - 10 - 12 - - - - - 15 - 17 - 15 - 14 - 12 - 10 - 7 -' }),
      jungle: T({ bpm: 116, root: 38, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'triangle',
        bass: '0 - 0 3 - 0 5 - 0 - 0 3 - 7 5 3 0 - 0 3 - 0 5 - 8 - 7 5 - 3 0 0', kick: 'x - - x - - x - - x x - - - x -', snare: '- - x - - x - - x - - x - x - -', hat: 'x x - x x - x x x x - x x - x x', padChord: [0, 3, 7],
        lead: '12 - 15 - 14 - 12 - 10 - 12 - 15 - 17 - 12 - 15 - 14 - 12 - 10 - 8 - 7 - 10 -' }),
      control: T({ bpm: 124, root: 36, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'sawtooth',
        bass: '0 0 - 0 3 - 0 0 5 - 0 3 0 0 - 5 0 0 - 0 3 - 0 0 7 - 5 3 0 0 3 5', kick: 'x - x - x - x - x - x - x - x x', snare: '- - - x - - - x - - - x - - - x', hat: 'x x x x x x x x x x x x x x x x', padChord: [0, 3, 7, 10],
        lead: '12 12 - 15 14 - 12 12 - 15 17 - 15 14 - 12 12 12 - 15 14 - 12 12 - 17 15 14 12 10 7' }),
      cradle: T({ bpm: 138, root: 38, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'sawtooth',
        bass: '0 0 3 0 5 0 3 0 7 0 5 0 8 7 5 3 0 0 3 0 5 0 3 0 10 8 7 5 8 5 3 2', kick: 'x - x x - - x - x - x x - - x -', snare: '- - - - x - - - - - - - x - x x', hat: 'x x x x x x x x x x x x x x x x', padChord: [0, 3, 7],
        lead: '12 15 17 - 15 12 14 - 12 15 17 19 17 15 14 12 12 15 17 - 19 17 15 - 14 15 17 19 22 19 17 15' }),
      victory: T({ bpm: 116, root: 41, scale: [0, 2, 4, 5, 7, 9, 11], wave: 'sawtooth', bass: '0 - - 7 - - 5 - 0 - - 7 - - 12 - 0 - - 7 - - 5 - 0 - - 7 - 12 - -', kick: 'x - - - x - - - x - - - x - - -', hat: '- - x - - - x - - - x - - - x -', padChord: [0, 4, 7, 11], lead: '7 - 9 - 11 - 12 - 11 - 9 - 7 - - - 12 - 14 - 16 - 19 - 16 - 14 - 12 - 11 12' }),
    };
    return this.tracks;
  }

  musicUrl(name) {
    const file = MUSIC_FILES[name];
    if (!file) return null;
    return new URL('audio/' + file, document.baseURI).href;
  }

  // Base track: the track owned by the current screen or mission. Clears any active cues.
  playMusic(name) {
    this.baseName = name || null;
    this.cues = [];
    this._applyMusic();
  }
  // Cue track (alarm, boss fight, final descent): plays over the base track until cleared.
  setCue(name) {
    if (!CUE_PRIORITY[name]) return;
    if (!this.cues.includes(name)) this.cues.push(name);
    this._applyMusic();
  }
  clearCue(name) {
    const i = this.cues.indexOf(name);
    if (i >= 0) { this.cues.splice(i, 1); if (this.ready) this._applyMusic(); }
  }
  clearCues() { this.cues = []; }
  _targetMusic() {
    let best = null, bp = 0;
    for (const c of this.cues) { const p = CUE_PRIORITY[c] || 0; if (p >= bp) { bp = p; best = c; } }
    return best || this.baseName || null;
  }
  _applyMusic() {
    if (!this.ready) return;
    const target = this._targetMusic();
    if (target === this.musicName && this.musicMode) return;
    this._startTrack(target);
  }
  stopMusic() {
    this._playToken++;
    this._stopSynth(); this._stopNodes();
    this.music = null; this.musicName = null; this.musicMode = null; this.musicPlaying = null;
    this.musicDuration = 0; this.baseName = null; this.cues = [];
  }

  // Decode upcoming tracks ahead of time so cue changes start without a gap.
  preload(names) {
    if (!this.ctx) return;
    for (const n of names || []) {
      const url = this.musicUrl(n);
      if (url && !this._buffers.has(url) && !this._bufPending.has(url)) this._loadBuffer(url).catch(() => {});
    }
  }
  _loadBuffer(url) {
    if (this._buffers.has(url)) { const b = this._buffers.get(url); this._buffers.delete(url); this._buffers.set(url, b); return Promise.resolve(b); }
    if (this._bufPending.has(url)) return this._bufPending.get(url);
    const job = (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const arr = await res.arrayBuffer();
      const buf = await new Promise((resolve, reject) => {
        const p = this.ctx.decodeAudioData(arr, resolve, reject);
        if (p && p.catch) p.catch(reject);
      });
      this._buffers.set(url, buf);
      while (this._buffers.size > MAX_DECODED) this._buffers.delete(this._buffers.keys().next().value);
      return buf;
    })().finally(() => { this._bufPending.delete(url); });
    this._bufPending.set(url, job);
    return job;
  }
  _stopSynth() {
    if (this._timer) clearInterval(this._timer);
    this._timer = null;
  }
  _stopNodes() {
    const src = this.srcNode, g = this.trackGain, c = this.ctx;
    this.srcNode = null; this.trackGain = null;
    if (!src) return;
    try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0.0001, c.currentTime, 0.06); } catch (e) { /* ignore */ }
    setTimeout(() => { try { src.stop(); } catch (e) { /* already stopped */ } try { src.disconnect(); g.disconnect(); } catch (e) { /* ignore */ } }, 240);
  }
  _startTrack(name) {
    const token = ++this._playToken;
    this.musicName = name; this.musicMode = null; this.music = null; this.musicError = null; this.musicDuration = 0;
    if (!name) { this._stopSynth(); this._stopNodes(); this.musicPlaying = null; return; }
    const file = MUSIC_FILES[name];
    if (file) { this.musicMode = 'loading'; this._playFile(name, token); return; }
    this._startSynth(name, token);
  }
  async _playFile(name, token) {
    const url = this.musicUrl(name);
    try {
      if (!this.ctx) throw new Error('audio not initialised');
      const buf = await this._loadBuffer(url);
      if (token !== this._playToken) return;
      this.resume();
      this._stopSynth(); this._stopNodes();
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const g = this.ctx.createGain(); const t = this.ctx.currentTime;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1.1, t + 0.35);
      src.connect(g); g.connect(this.musicBus); src.start(t + 0.02);
      this.srcNode = src; this.trackGain = g;
      this.musicMode = 'file'; this.musicPlaying = name; this.musicDuration = buf.duration; this.musicError = null;
    } catch (err) {
      if (token !== this._playToken) return;
      this.musicError = String((err && err.message) || err);
      this._startSynth(name, token);
    }
  }
  _startSynth(name, token) {
    if (token !== this._playToken) return;
    this.defineTracks();
    const trName = this.tracks[name] ? name : (SYNTH_FALLBACK[name] ?? null);
    const tr = trName ? this.tracks[trName] : null;
    this._stopSynth(); this._stopNodes();
    if (!tr) { this.musicMode = 'none'; this.musicPlaying = null; return; }
    this.music = tr; this.musicPlaying = name; this.musicMode = 'synth'; this._step = 0;
    this._next = this.ctx.currentTime + 0.08;
    this._timer = setInterval(() => this._schedule(), 25);
  }
  _schedule() {
    if (!this.ctx || !this.music) return;
    const stepDur = 60 / this.music.bpm / 4;
    while (this._next < this.ctx.currentTime + 0.12) {
      this._playStep(this.music, this._step, this._next, stepDur);
      this._step++; this._next += stepDur;
    }
  }
  _playStep(tr, step, t, dur) {
    const tokAt = (str, i) => { if (!str) return null; const a = str.trim().split(/\s+/); return a[i % a.length]; };
    const semis = (n) => 440 * Math.pow(2, ((tr.root + n) - 69) / 12);
    const bar = step % 32;
    // bass
    const b = tokAt(tr.bass, bar);
    if (b && b !== '-') { const f = semis(parseInt(b, 10)); this._tone(t, dur * 1.7, { gain: 0.3, type: tr.wave, f0: f, f1: f, bus: this.musicBus, lp: 520 + Math.min(600, f * 3), attack: 0.008 }); }
    // kick
    if (tokAt(tr.kick, bar) === 'x') { this._tone(t, 0.16, { gain: 0.62, type: 'sine', f0: 130, f1: 38, bus: this.musicBus }); }
    // snare
    if (tokAt(tr.snare, bar) === 'x') { this._noise(t, 0.14, { gain: 0.32, type: 'bandpass', f0: 1900, f1: 900, q: 0.8, bus: this.musicBus }); this._tone(t, 0.08, { gain: 0.16, type: 'triangle', f0: 190, f1: 120, bus: this.musicBus }); }
    // hats
    const h = tokAt(tr.hat, bar);
    if (h === 'x' || h === 'X') this._noise(t, 0.035, { gain: h === 'X' ? 0.2 : 0.12, type: 'highpass', f0: 7000, f1: 6000, q: 0.5, bus: this.musicBus });
    // pad chord (changes every 16 steps)
    const padStr = tokAt(tr.pad, bar);
    if (padStr && padStr !== '-') {
      const off = parseInt(padStr, 10);
      tr.padChord.forEach((c, k) => {
        const f = semis(off + c);
        this._tone(t, dur * 18, { gain: 0.055, type: 'sawtooth', f0: f * 1.003, f1: f * 1.003, bus: this.musicBus, lp: 900, attack: dur * 4 });
        this._tone(t, dur * 18, { gain: 0.05, type: 'triangle', f0: f * 0.997, f1: f * 0.997, bus: this.musicBus, attack: dur * 4 });
      });
    }
    // lead
    const l = tokAt(tr.lead, bar);
    if (l && l !== '-') {
      const f = semis(parseInt(l, 10));
      this._tone(t, dur * 2.6, { gain: 0.12, type: tr.leadWave || 'triangle', f0: f, f1: f, bus: this.musicBus, lp: 2400, attack: 0.012 });
      this._tone(t, dur * 2.6, { gain: 0.05, type: 'sawtooth', f0: f * 0.5, f1: f * 0.5, bus: this.musicBus, lp: 1400, attack: 0.02 });
    }
    // bell
    const bell = tokAt(tr.bell, bar);
    if (bell && bell !== '-') {
      const f = semis(parseInt(bell, 10));
      this._tone(t, 0.9, { gain: 0.11, type: 'sine', f0: f, f1: f, bus: this.musicBus });
      this._tone(t, 0.5, { gain: 0.04, type: 'sine', f0: f * 2.01, f1: f * 2.01, bus: this.musicBus });
    }
  }
}

export const audio = new AudioSys();
