// Weapon definitions, first-person view models and pickup models.
import * as THREE from 'three';

export const WEAPONS = {
  pp7s:   { name: 'PP7 (Silenced)', short: 'PP7-S', class: 'pistol', clip: 7, reserveMax: 70, dmg: 26, rpm: 420, auto: false, pellets: 1, spread: 0.5, adsSpread: 0.06, recoil: 1.0, reload: 1.45, loud: 3, noise: 4, sfx: 'shot_silenced', vm: 'pistol', silenced: true, zoom: 1.15, pool: '9mm' },
  pp7:    { name: 'PP7 Special Issue', short: 'PP7', class: 'pistol', clip: 7, reserveMax: 70, dmg: 27, rpm: 420, auto: false, pellets: 1, spread: 0.55, adsSpread: 0.1, recoil: 1.05, reload: 1.4, loud: 22, noise: 22, sfx: 'shot_pistol', vm: 'pistol', zoom: 1.15, pool: '9mm' },
  dd44:   { name: 'DD44 Dostovei', short: 'DD44', class: 'pistol', clip: 8, reserveMax: 72, dmg: 31, rpm: 390, auto: false, pellets: 1, spread: 0.75, adsSpread: 0.16, recoil: 1.5, reload: 1.6, loud: 26, noise: 24, sfx: 'shot_pistol', vm: 'pistolBig', zoom: 1.15, pool: '9mm' },
  magnum: { name: 'Cougar Magnum', short: 'MAGNUM', class: 'pistol', clip: 6, reserveMax: 48, dmg: 64, rpm: 170, auto: false, pellets: 1, spread: 0.4, adsSpread: 0.02, recoil: 3.2, reload: 2.1, loud: 34, noise: 30, sfx: 'shot_magnum', vm: 'revolver', zoom: 1.25, pierce: 1, pool: '9mm' },
  kf7:    { name: 'KF7 Soviet', short: 'KF7', class: 'rifle', clip: 30, reserveMax: 270, dmg: 23, rpm: 610, auto: true, pellets: 1, spread: 1.45, adsSpread: 0.42, recoil: 1.15, reload: 2.3, loud: 30, noise: 28, sfx: 'shot_rifle', vm: 'rifle', zoom: 1.25, pool: 'rifle' },
  d5k:    { name: 'D5K Deutsche', short: 'D5K', class: 'rifle', clip: 30, reserveMax: 270, dmg: 25, rpm: 640, auto: true, pellets: 1, spread: 1.35, adsSpread: 0.4, recoil: 1.15, reload: 2.2, loud: 29, noise: 27, sfx: 'shot_rifle', vm: 'd5k', zoom: 1.25, pool: 'rifle' },
  zmg:    { name: 'ZMG 9mm', short: 'ZMG', class: 'smg', clip: 32, reserveMax: 288, dmg: 22, rpm: 920, auto: true, pellets: 1, spread: 1.9, adsSpread: 0.7, recoil: 1.0, reload: 2.1, loud: 28, noise: 26, sfx: 'shot_smg', vm: 'smg', zoom: 1.15, pool: '9mm' },
  klobb:  { name: 'Klobb', short: 'KLOBB', class: 'smg', clip: 20, reserveMax: 240, dmg: 15, rpm: 720, auto: true, pellets: 1, spread: 2.9, adsSpread: 1.1, recoil: 1.0, reload: 2.0, loud: 27, noise: 24, sfx: 'shot_smg', vm: 'klobb', zoom: 1.1, pool: '9mm' },
  sniper: { name: 'Sniper Rifle', short: 'SNIPER', class: 'sniper', clip: 5, reserveMax: 40, dmg: 135, rpm: 52, auto: false, pellets: 1, spread: 0.08, adsSpread: 0.0, recoil: 3.6, reload: 2.7, loud: 36, noise: 34, sfx: 'shot_sniper', vm: 'sniper', zoom: 4.0, scope: true, pierce: 1, pool: 'rifle' },
  shotgun:{ name: 'Shotgun', short: 'SHOTGUN', class: 'shotgun', clip: 5, reserveMax: 45, dmg: 13, pellets: 8, rpm: 78, auto: false, spread: 4.4, adsSpread: 3.0, recoil: 3.4, reload: 2.6, loud: 34, noise: 32, sfx: 'shot_shotgun', vm: 'shotgun', zoom: 1.1, pool: 'shell' },
  autoshot:{ name: 'Automatic Shotgun', short: 'AUTO SHOT', class: 'shotgun', clip: 5, reserveMax: 45, dmg: 13, pellets: 8, rpm: 150, auto: true, spread: 5.0, adsSpread: 3.6, recoil: 3.0, reload: 2.8, loud: 34, noise: 32, sfx: 'shot_shotgun', vm: 'shotgun', zoom: 1.1, pool: 'shell' },
  rcp90:  { name: 'RC-P90', short: 'RC-P90', class: 'smg', clip: 80, reserveMax: 400, dmg: 31, rpm: 880, auto: true, pellets: 1, spread: 1.2, adsSpread: 0.32, recoil: 1.0, reload: 2.8, loud: 31, noise: 29, sfx: 'shot_smg', vm: 'p90', zoom: 1.35, pool: 'rifle' },
  // gadgets / inventory items
  mine:    { name: 'Remote Mine', short: 'MINE', class: 'gadget', clip: 99, gadget: 'mine', vm: 'mine', throwable: true },
  grenade: { name: 'Hand Grenade', short: 'GRENADE', class: 'gadget', clip: 99, gadget: 'grenade', vm: 'grenade', throwable: true },
  modem:   { name: 'Covert Modem', short: 'MODEM', class: 'gadget', clip: 1, gadget: 'modem', vm: 'modem' },
  decoder: { name: 'Door Decoder', short: 'DECODER', class: 'gadget', clip: 1, gadget: 'decoder', vm: 'decoder' },
  camera:  { name: 'Surveillance Camera', short: 'CAMERA', class: 'gadget', clip: 24, gadget: 'camera', vm: 'camera' },
};

export const GADGET_INFO = {
  mine: 'Remote Mine — press Fire to stick a mine, then [G] to detonate all armed mines.',
  grenade: 'Hand Grenade — press Fire to throw. Cooked on a short fuse.',
  modem: 'Covert Modem — press Fire near a marked data terminal to install it and intercept traffic.',
  decoder: 'Door Decoder — press Fire at a decoder-locked door to bypass its lock.',
  camera: 'Surveillance Camera — press Fire while aiming at an intelligence target to photograph it.',
};

const matCache = {};
function sm(color, rough, metal, extra = {}) {
  const k = `${color}|${rough}|${metal}|${JSON.stringify(extra)}`;
  if (!matCache[k]) { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }); m.userData.shared = true; matCache[k] = m; }
  return matCache[k];
}
const MAT = {
  gun: () => sm(0x272c31, 0.38, 0.78), steel: () => sm(0x5e6871, 0.3, 0.85), poly: () => sm(0x14161a, 0.82, 0.15),
  wood: () => sm(0x5c3a20, 0.62, 0.1), wood2: () => sm(0x7c5530, 0.62, 0.1), glove: () => sm(0x181b20, 0.9, 0.0),
  sleeve: () => sm(0x222e3d, 0.9, 0.0), skin: () => sm(0xb98a6c, 0.8, 0.0), brass: () => sm(0xc2913b, 0.3, 0.85),
  lens: () => sm(0x7fd8ff, 0.05, 0.2, { emissive: 0x2a8fc0, emissiveIntensity: 0.5 }), led: () => sm(0xff3322, 0.4, 0.0, { emissive: 0xff2a1a, emissiveIntensity: 1.1 }),
  green: () => sm(0x3dff8a, 0.4, 0.0, { emissive: 0x1dcc5a, emissiveIntensity: 0.9 }), gold: () => sm(0xd6a83c, 0.25, 0.92), olive: () => sm(0x4c5636, 0.75, 0.2),
};

function P(group, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); group.add(m); return m;
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (rt, rb, h, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s);

function addHands(g, kind, handMat, sleeveMat) {
  const H = handMat, S = sleeveMat;
  if (kind === 'pistol' || kind === 'pistolBig' || kind === 'revolver') {
    // right hand wrapping grip, forearm sweeping back to the lower right
    P(g, B(0.085, 0.1, 0.11), H, 0.005, -0.075, 0.035, -0.25);
    P(g, B(0.03, 0.03, 0.07), H, -0.035, -0.03, -0.005, 0.2, 0.2, 0);
    P(g, B(0.095, 0.095, 0.36), S, 0.06, -0.17, 0.25, 0.48, -0.12, 0);
    P(g, B(0.1, 0.03, 0.05), sm(0x9aa4ad, 0.5, 0.2), 0.02, -0.125, 0.1, 0.48, -0.06, 0);
  } else if (kind === 'shotgun' || kind === 'sniper') {
    P(g, B(0.09, 0.1, 0.12), H, 0.0, -0.085, 0.11, -0.2);
    P(g, B(0.095, 0.095, 0.34), S, 0.055, -0.19, 0.3, 0.5, -0.1, 0);
    P(g, B(0.09, 0.07, 0.14), H, 0.0, -0.045, -0.36);
    P(g, B(0.095, 0.095, 0.4), S, -0.15, -0.2, -0.2, 0.25, 0.7, 0);
  } else {
    P(g, B(0.09, 0.1, 0.11), H, 0.0, -0.085, 0.05, -0.2);
    P(g, B(0.095, 0.095, 0.34), S, 0.055, -0.2, 0.26, 0.5, -0.1, 0);
    P(g, B(0.085, 0.075, 0.13), H, -0.005, -0.04, -0.3);
    P(g, B(0.09, 0.09, 0.42), S, -0.17, -0.17, -0.14, 0.22, 0.62, 0);
  }
}

function gadgetHand(g, H, S, x = 0, y = -0.06, z = 0.06) {
  P(g, B(0.095, 0.085, 0.12), H, x, y, z);
  P(g, B(0.1, 0.1, 0.4), S, x + 0.05, y - 0.13, z + 0.2, 0.45, -0.1, 0);
}

const BUILDERS = {
  pistol(g, id, hands) {
    const silenced = WEAPONS[id].silenced;
    const slideMat = id === 'pp7' || id === 'pp7s' ? MAT.gun() : MAT.steel();
    P(g, B(0.044, 0.048, 0.21), slideMat, 0, 0.048, -0.07);
    P(g, B(0.046, 0.012, 0.2), MAT.poly(), 0, 0.077, -0.07);
    P(g, B(0.04, 0.036, 0.17), MAT.poly(), 0, 0.008, -0.05);
    P(g, B(0.04, 0.13, 0.07), id === 'pp7s' || id === 'pp7' ? MAT.poly() : MAT.wood(), 0, -0.07, 0.022, -0.28);
    P(g, B(0.018, 0.012, 0.07), MAT.gun(), 0, -0.024, -0.045);
    P(g, B(0.012, 0.02, 0.014), MAT.gun(), 0, 0.09, 0.026);
    P(g, B(0.03, 0.012, 0.014), MAT.gun(), 0, 0.09, -0.155);
    if (silenced) P(g, C(0.027, 0.027, 0.19, 12), MAT.poly(), 0, 0.048, -0.26, Math.PI / 2);
    else P(g, C(0.014, 0.014, 0.02, 8), MAT.poly(), 0, 0.048, -0.18, Math.PI / 2);
    P(g, B(0.012, 0.04, 0.05), MAT.gun(), 0.01, 0.01, 0.01);
    if (hands) addHands(g, 'pistol', MAT.glove(), MAT.sleeve());
    return [0, 0.05, silenced ? -0.37 : -0.2];
  },
  pistolBig(g, id, hands) {
    P(g, B(0.05, 0.052, 0.24), MAT.steel(), 0, 0.05, -0.08);
    P(g, B(0.05, 0.014, 0.22), MAT.gun(), 0, 0.082, -0.08);
    P(g, B(0.044, 0.036, 0.18), MAT.gun(), 0, 0.008, -0.05);
    P(g, B(0.044, 0.14, 0.075), MAT.wood(), 0, -0.075, 0.022, -0.3);
    P(g, B(0.014, 0.05, 0.024), MAT.gold(), 0, -0.07, 0.045, -0.3);
    P(g, B(0.02, 0.012, 0.075), MAT.gun(), 0, -0.024, -0.045);
    P(g, C(0.015, 0.015, 0.025, 8), MAT.poly(), 0, 0.05, -0.212, Math.PI / 2);
    P(g, B(0.012, 0.022, 0.016), MAT.gun(), 0, 0.095, 0.024);
    if (hands) addHands(g, 'pistolBig', MAT.glove(), MAT.sleeve());
    return [0, 0.052, -0.23];
  },
  revolver(g, id, hands) {
    P(g, B(0.046, 0.06, 0.13), MAT.steel(), 0, 0.045, -0.055);
    P(g, C(0.047, 0.047, 0.09, 14), MAT.gun(), 0, 0.045, -0.065, 0, 0, Math.PI / 2);
    P(g, C(0.019, 0.019, 0.28, 10), MAT.steel(), 0, 0.06, -0.25, Math.PI / 2);
    P(g, B(0.022, 0.03, 0.2), MAT.gun(), 0, 0.052, -0.22);
    P(g, B(0.042, 0.13, 0.07), MAT.wood(), 0, -0.065, 0.03, -0.38);
    P(g, B(0.012, 0.025, 0.02), MAT.gun(), 0, 0.085, 0.015);
    P(g, B(0.018, 0.012, 0.07), MAT.gun(), 0, -0.028, -0.035);
    if (hands) addHands(g, 'revolver', MAT.glove(), MAT.sleeve());
    return [0, 0.06, -0.4];
  },
  rifle(g, id, hands) {
    const ak = id === 'kf7';
    P(g, B(0.058, 0.08, 0.34), MAT.gun(), 0, 0.015, -0.1);
    P(g, B(0.05, 0.03, 0.2), MAT.steel(), 0, 0.068, -0.1);
    P(g, B(0.064, 0.062, 0.22), ak ? MAT.wood() : MAT.poly(), 0, 0.022, -0.36);
    P(g, C(0.014, 0.014, 0.3, 8), MAT.gun(), 0, 0.045, -0.58, Math.PI / 2);
    P(g, C(0.011, 0.011, 0.24, 8), MAT.steel(), 0, 0.07, -0.53, Math.PI / 2);
    P(g, B(0.014, 0.06, 0.02), MAT.gun(), 0, 0.08, -0.7);
    P(g, B(0.048, 0.19, 0.08), MAT.gun(), 0, -0.1, -0.19, ak ? 0.32 : 0.12);
    P(g, B(0.045, 0.11, 0.06), ak ? MAT.wood() : MAT.poly(), 0, -0.07, 0.045, -0.25);
    P(g, B(0.052, 0.085, 0.26), ak ? MAT.wood() : MAT.poly(), 0, -0.015, 0.2, -0.08);
    P(g, B(0.056, 0.1, 0.03), MAT.poly(), 0, -0.02, 0.335, -0.08);
    P(g, B(0.02, 0.012, 0.085), MAT.gun(), 0, -0.022, -0.055);
    if (hands) addHands(g, 'rifle', MAT.glove(), MAT.sleeve());
    return [0, 0.045, -0.74];
  },
  d5k(g, id, hands) {
    P(g, B(0.056, 0.085, 0.3), MAT.gun(), 0, 0.02, -0.08);
    P(g, C(0.036, 0.036, 0.2, 10), MAT.poly(), 0, 0.03, -0.33, Math.PI / 2);
    P(g, C(0.013, 0.013, 0.14, 8), MAT.gun(), 0, 0.042, -0.49, Math.PI / 2);
    P(g, B(0.044, 0.2, 0.07), MAT.gun(), 0, -0.115, -0.12, 0.24);
    P(g, B(0.045, 0.11, 0.06), MAT.poly(), 0, -0.07, 0.05, -0.28);
    P(g, C(0.03, 0.03, 0.24, 8), MAT.poly(), 0, 0.0, 0.2, Math.PI / 2);
    P(g, B(0.05, 0.09, 0.025), MAT.poly(), 0, -0.02, 0.32);
    P(g, B(0.02, 0.012, 0.08), MAT.gun(), 0, -0.024, -0.04);
    P(g, B(0.016, 0.035, 0.02), MAT.gun(), 0, 0.085, -0.2);
    if (hands) addHands(g, 'rifle', MAT.glove(), MAT.sleeve());
    return [0, 0.042, -0.57];
  },
  smg(g, id, hands) {
    const klobb = id === 'klobb';
    P(g, B(0.052, 0.075, 0.26), MAT.gun(), 0, 0.03, -0.06);
    P(g, C(0.02, 0.02, 0.18, 8), MAT.poly(), 0, 0.045, -0.26, Math.PI / 2);
    P(g, B(0.04, 0.22, 0.065), MAT.gun(), 0, -0.12, -0.08, 0.08);
    P(g, B(0.045, 0.11, 0.06), MAT.poly(), 0, -0.065, 0.06, -0.25);
    P(g, B(0.014, 0.014, 0.24), MAT.steel(), 0.03, 0.02, 0.2);
    P(g, B(0.014, 0.08, 0.014), MAT.steel(), 0.03, -0.02, 0.31);
    P(g, B(0.02, 0.075, 0.014), MAT.steel(), 0.03, -0.035, 0.14);
    P(g, B(0.05, 0.07, 0.016), MAT.poly(), 0.0, -0.005, 0.31);
    P(g, B(0.018, 0.012, 0.07), MAT.gun(), 0, -0.015, -0.02);
    if (klobb) { P(g, C(0.03, 0.03, 0.05, 10), MAT.steel(), 0, 0.055, -0.1, 0, 0, Math.PI / 2); }
    if (hands) addHands(g, 'rifle', MAT.glove(), MAT.sleeve());
    return [0, 0.045, -0.36];
  },
  sniper(g, id, hands) {
    // long wooden stock and scope
    P(g, B(0.058, 0.085, 0.5), MAT.wood(), 0, 0.005, 0.06);
    P(g, B(0.06, 0.11, 0.22), MAT.wood(), 0, -0.02, 0.32, -0.12);
    P(g, B(0.05, 0.07, 0.3), MAT.gun(), 0, 0.035, -0.28);
    P(g, C(0.016, 0.016, 0.62, 10), MAT.gun(), 0, 0.05, -0.66, Math.PI / 2);
    P(g, C(0.024, 0.024, 0.09, 10), MAT.poly(), 0, 0.05, -0.985, Math.PI / 2);
    P(g, C(0.028, 0.028, 0.34, 12), MAT.gun(), 0, 0.135, -0.18, Math.PI / 2);
    P(g, C(0.036, 0.036, 0.07, 12), MAT.poly(), 0, 0.135, -0.36, Math.PI / 2);
    P(g, C(0.036, 0.036, 0.06, 12), MAT.poly(), 0, 0.135, 0.0, Math.PI / 2);
    P(g, C(0.03, 0.03, 0.012, 12), MAT.lens(), 0, 0.135, -0.398, Math.PI / 2);
    P(g, B(0.018, 0.045, 0.03), MAT.gun(), 0, 0.1, -0.1);
    P(g, B(0.018, 0.045, 0.03), MAT.gun(), 0, 0.1, -0.27);
    P(g, B(0.016, 0.03, 0.04), MAT.gun(), 0, 0.09, -0.42);
    P(g, C(0.012, 0.012, 0.06, 8), MAT.steel(), 0, 0.075, -0.2, 0, 0, Math.PI / 2);
    P(g, C(0.012, 0.012, 0.06, 8), MAT.steel(), 0, 0.075, -0.08, 0, 0, Math.PI / 2);
    if (hands) addHands(g, 'sniper', MAT.glove(), MAT.sleeve());
    return [0, 0.05, -1.04];
  },
  shotgun(g, id, hands) {
    P(g, B(0.06, 0.08, 0.24), MAT.gun(), 0, 0.03, -0.02);
    P(g, C(0.02, 0.02, 0.58, 10), MAT.steel(), 0, 0.055, -0.52, Math.PI / 2);
    P(g, C(0.018, 0.018, 0.46, 10), MAT.gun(), 0, 0.018, -0.46, Math.PI / 2);
    P(g, B(0.066, 0.062, 0.18), MAT.wood2(), 0, 0.02, -0.4);
    P(g, B(0.058, 0.1, 0.3), MAT.wood(), 0, -0.015, 0.24, -0.1);
    P(g, B(0.05, 0.06, 0.02), MAT.poly(), 0, -0.02, 0.4, -0.1);
    P(g, B(0.02, 0.012, 0.07), MAT.gun(), 0, -0.018, 0.03);
    P(g, B(0.012, 0.02, 0.02), MAT.brass(), 0, 0.07, -0.8);
    if (hands) addHands(g, 'shotgun', MAT.glove(), MAT.sleeve());
    return [0, 0.055, -0.82];
  },
  p90(g, id, hands) {
    P(g, B(0.075, 0.11, 0.36), MAT.poly(), 0, 0.02, -0.06);
    P(g, C(0.036, 0.036, 0.2, 12), MAT.gun(), 0, 0.055, 0.09, Math.PI / 2);
    P(g, B(0.06, 0.05, 0.2), MAT.gun(), 0, 0.105, -0.06);
    P(g, C(0.014, 0.014, 0.16, 8), MAT.gun(), 0, 0.035, -0.32, Math.PI / 2);
    P(g, B(0.05, 0.06, 0.01), MAT.poly(), 0, 0.03, -0.245);
    P(g, B(0.02, 0.06, 0.06), MAT.poly(), 0, -0.06, 0.02, -0.3);
    P(g, B(0.02, 0.012, 0.09), MAT.gun(), 0, -0.036, -0.08);
    P(g, B(0.03, 0.012, 0.07), MAT.gun(), 0, 0.135, -0.14);
    if (hands) addHands(g, 'rifle', MAT.glove(), MAT.sleeve());
    return [0, 0.035, -0.41];
  },
  mine(g, id, hands) {
    P(g, B(0.13, 0.055, 0.17), MAT.gun(), 0, -0.02, -0.06);
    P(g, B(0.08, 0.062, 0.04), MAT.steel(), 0, -0.02, -0.015);
    P(g, B(0.03, 0.02, 0.02), MAT.led(), 0.035, 0.018, -0.09);
    P(g, C(0.006, 0.006, 0.12, 6), MAT.steel(), -0.045, 0.06, -0.02, 0.25);
    if (hands) gadgetHand(g, MAT.glove(), MAT.sleeve(), 0.02, -0.075, 0.04);
    return [0, -0.02, -0.16];
  },
  grenade(g, id, hands) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), MAT.olive()); s.position.set(0, -0.01, -0.07); s.scale.y = 1.2; g.add(s);
    P(g, B(0.022, 0.03, 0.022), MAT.steel(), 0, 0.07, -0.07);
    P(g, B(0.014, 0.07, 0.02), MAT.steel(), 0.035, 0.045, -0.07, 0, 0, 0.35);
    if (hands) gadgetHand(g, MAT.glove(), MAT.sleeve(), 0.02, -0.07, 0.03);
    return [0, 0.02, -0.14];
  },
  modem(g, id, hands) {
    P(g, B(0.15, 0.045, 0.22), MAT.poly(), 0, -0.02, -0.08);
    P(g, B(0.1, 0.012, 0.07), MAT.green(), 0, 0.006, -0.11);
    P(g, B(0.06, 0.014, 0.04), MAT.steel(), 0, 0.006, -0.03);
    P(g, C(0.007, 0.007, 0.13, 6), MAT.steel(), -0.06, 0.06, -0.02, 0.2);
    P(g, B(0.02, 0.02, 0.02), MAT.led(), 0.05, 0.012, -0.02);
    if (hands) gadgetHand(g, MAT.glove(), MAT.sleeve(), 0.03, -0.075, 0.05);
    return [0, 0, -0.2];
  },
  decoder(g, id, hands) {
    P(g, B(0.13, 0.04, 0.19), MAT.gun(), 0, -0.02, -0.07);
    P(g, B(0.08, 0.012, 0.06), MAT.green(), 0, 0.004, -0.1);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) P(g, B(0.02, 0.01, 0.02), MAT.steel(), -0.022 + j * 0.04, 0.004, -0.055 + i * 0.03);
    P(g, C(0.025, 0.025, 0.05, 8), MAT.lens(), 0, 0.002, -0.175, Math.PI / 2);
    if (hands) gadgetHand(g, MAT.glove(), MAT.sleeve(), 0.04, -0.075, 0.06);
    return [0, 0, -0.2];
  },
  camera(g, id, hands) {
    P(g, B(0.14, 0.09, 0.09), MAT.gun(), 0, -0.01, -0.06);
    P(g, C(0.035, 0.035, 0.07, 10), MAT.poly(), 0, -0.01, -0.13, Math.PI / 2);
    P(g, C(0.024, 0.024, 0.075, 10), MAT.lens(), 0, -0.01, -0.14, Math.PI / 2);
    P(g, B(0.05, 0.03, 0.05), MAT.steel(), 0, 0.045, -0.06);
    P(g, B(0.025, 0.02, 0.02), MAT.led(), 0.05, 0.045, -0.08);
    if (hands) gadgetHand(g, MAT.glove(), MAT.sleeve(), 0.03, -0.07, 0.05);
    return [0, -0.01, -0.18];
  },
};

const vmCache = new Map();

// Returns { group, muzzle:[x,y,z] }. Poses (hip/ads) are applied by the player.
export function buildViewModel(id, opts = {}) {
  const def = WEAPONS[id] || WEAPONS.pp7;
  const kind = def.vm;
  const g = new THREE.Group();
  const builder = BUILDERS[kind] || BUILDERS.pistol;
  const muzzle = builder(g, id, opts.hands !== false);
  g.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; } });
  g.userData.muzzle = new THREE.Vector3(...muzzle);
  g.userData.kind = kind;
  return { group: g, muzzle: g.userData.muzzle };
}

export function buildPickupModel(id) {
  const key = 'pickup:' + id;
  if (vmCache.has(key)) { const src = vmCache.get(key); const c = src.clone(true); return c; }
  const def = WEAPONS[id] || WEAPONS.pp7;
  const g = new THREE.Group();
  const builder = BUILDERS[def.vm] || BUILDERS.pistol;
  builder(g, id, false);
  // center and scale for display
  const box = new THREE.Box3().setFromObject(g); const c = box.getCenter(new THREE.Vector3()); const size = box.getSize(new THREE.Vector3());
  g.position.sub(c);
  const maxDim = Math.max(size.x, size.y, size.z);
  const holder = new THREE.Group(); const inner = new THREE.Group(); inner.add(g);
  const s = 0.95 / Math.max(0.3, maxDim); inner.scale.setScalar(s);
  holder.add(inner);
  holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  holder.userData.isPickupModel = true;
  // cache the inner template (clone of holder works because materials are shared)
  const tpl = holder.clone(true);
  vmCache.set(key, tpl);
  return holder;
}

export const POSE = {
  pistol:    { hip: [0.23, -0.215, -0.46], ads: [0.0, -0.155, -0.36] },
  pistolBig: { hip: [0.24, -0.215, -0.48], ads: [0.0, -0.155, -0.38] },
  revolver:  { hip: [0.24, -0.21, -0.5],  ads: [0.0, -0.15, -0.4] },
  rifle:     { hip: [0.2, -0.215, -0.36], ads: [0.0, -0.17, -0.26] },
  d5k:       { hip: [0.2, -0.215, -0.36], ads: [0.0, -0.165, -0.26] },
  smg:       { hip: [0.21, -0.215, -0.4], ads: [0.0, -0.165, -0.3] },
  klobb:     { hip: [0.21, -0.215, -0.4], ads: [0.0, -0.165, -0.3] },
  sniper:    { hip: [0.2, -0.22, -0.3],  ads: [0.0, -0.235, -0.18] },
  shotgun:   { hip: [0.2, -0.22, -0.34],  ads: [0.0, -0.175, -0.24] },
  p90:       { hip: [0.21, -0.215, -0.4], ads: [0.0, -0.165, -0.3] },
  mine:      { hip: [0.2, -0.2, -0.42],   ads: [0.0, -0.15, -0.34] },
  grenade:   { hip: [0.2, -0.2, -0.42],   ads: [0.0, -0.15, -0.34] },
  modem:     { hip: [0.2, -0.2, -0.42],   ads: [0.0, -0.14, -0.34] },
  decoder:   { hip: [0.2, -0.2, -0.42],   ads: [0.0, -0.14, -0.34] },
  camera:    { hip: [0.2, -0.2, -0.42],   ads: [0.0, -0.14, -0.34] },
};
