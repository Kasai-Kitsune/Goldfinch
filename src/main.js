// SILVERFINCH entry point: renderer, screens boot, main loop.
import * as THREE from 'three';
import { input } from './engine/input.js';
import { audio } from './engine/audio.js';
import { Game } from './game/game.js';
import { Hud } from './game/hud.js';
import { UI } from './game/ui.js';
import { preloadCharacters } from './game/chars.js';

const app = document.getElementById('app');
const wrap = document.getElementById('canvas-wrap');
const params = new URLSearchParams(location.search);
const debugMode = params.has('debug');

const canvas = document.createElement('canvas');
canvas.id = 'game-canvas';
wrap.appendChild(canvas);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 560);
input.attach(canvas);

const game = new Game(renderer, canvas, camera);
const hud = new Hud(game);
const ui = new UI(game);
game.setHud(hud, ui);
if (params.get('q') === 'low') { game.settings.quality = 'low'; game.applySettings(false); }
if (params.has('lowres')) { canvas.style.width = '100vw'; canvas.style.height = '100vh'; renderer.setSize(640, 360, false); }
game.buildMenu();
window.__game = game; window.__ui = ui; window.__hud = hud; window.__THREE = THREE;

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  if (game.player.vmCam) { game.player.vmCam.aspect = camera.aspect; game.player.vmCam.updateProjectionMatrix(); }
  if (game.menuCam) { game.menuCam.aspect = camera.aspect; game.menuCam.updateProjectionMatrix(); }
});

// ---------- gun-barrel boot intro ----------
function playBarrelIntro(done) {
  const el = document.getElementById('barrel');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { done(); return; }
  el.classList.add('on');
  el.innerHTML = `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none"><path fill="#04060a" fill-rule="evenodd" d=""/></svg><div class="barrel-ring"></div><div class="barrel-shine"></div>`;
  const svg = el.querySelector('svg'), path = el.querySelector('path'), ring = el.querySelector('.barrel-ring'), shine = el.querySelector('.barrel-shine');
  let w = window.innerWidth, h = window.innerHeight;
  const cx = w / 2, cy = h / 2, maxR = Math.hypot(w, h) / 2 + 30, r0 = Math.min(w, h) * 0.012;
  function setR(R, k) {
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    path.setAttribute('d', `M0 0 H${w} V${h} H0 Z M${cx - R} ${cy} a ${R} ${R} 0 1 0 ${2 * R} 0 a ${R} ${R} 0 1 0 ${-2 * R} 0 Z`);
    ring.style.width = ring.style.height = `${R * 2}px`;
    ring.style.opacity = String(Math.max(0, 1 - k * 1.15));
    shine.style.height = `${R * 2}px`; shine.style.opacity = String(k < 0.55 ? 0.85 : Math.max(0, 1 - (k - 0.55) / 0.25));
    shine.style.transform = `translate(-50%, -50%) rotate(${35 + k * 40}deg)`;
  }
  setR(r0, 0);
  const dur = 1550, start = performance.now();
  let finished = false;
  const finish = () => { if (finished) return; finished = true; el.classList.remove('on'); window.removeEventListener('keydown', finish); window.removeEventListener('mousedown', finish); done(); };
  window.addEventListener('keydown', finish); window.addEventListener('mousedown', finish);
  function tick(now) {
    if (finished) return;
    const k = Math.min(1, (now - start) / dur); const e = 1 - Math.pow(1 - k, 2.6);
    setR(r0 + (maxR - r0) * e, k);
    if (k < 1) requestAnimationFrame(tick); else finish();
  }
  requestAnimationFrame(tick);
}

// ---------- boot sequence ----------
let started = false;
function enter() {
  if (started) return; started = true;
  audio.init(); audio.resume();
  audio.playMusic('menu');
  game.phase = 'menu';
  ui.showMenu('main');
  if (params.has('nointro')) return;
  playBarrelIntro(() => { audio.sfx('sonar', { vol: 0.4 }); });
}
ui.showLoading();

// let fonts load and first frames render before enabling the button
Promise.all([document.fonts ? document.fonts.ready : Promise.resolve(), preloadCharacters()]).then(() => {
  requestAnimationFrame(() => {
    setTimeout(() => {
      if (params.has('level')) {
        // direct level jump for tooling/screenshots
        const lv = params.get('level'); const diff = parseInt(params.get('diff') || '0', 10);
        ui.hideAll(); started = true;
        try { audio.init(); } catch (e) { /* ignore */ }
        game.phase = 'playing';
        game.debugStart(lv, diff);
        if (params.has('x')) game.debugTeleport(parseFloat(params.get('x')), parseFloat(params.get('y') || '0'), parseFloat(params.get('z')), parseFloat(params.get('yaw') || '0'), parseFloat(params.get('pitch') || '0'));
      } else {
        ui.loadingReady(enter);
      }
    }, 150);
  });
});

// ---------- main loop ----------
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  let mode = 'menu';
  try { mode = game.frame(dt); } catch (err) { console.error('frame error', err); }
  try {
    if (mode === 'menu') game.renderMenu(renderer);
    else { renderer.render(game.scene, game.camera); if (game.player.alive !== undefined && game.phase !== 'intro') game.player.renderVM(renderer); }
  } catch (err) { console.error('render error', err); }
  input.endFrame();
}
requestAnimationFrame(loop);

if (debugMode) document.getElementById('debug-badge').classList.remove('hidden');
