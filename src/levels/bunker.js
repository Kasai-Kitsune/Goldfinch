// MISSION 05 — BUNKER. Zarya underground complex, Siberia, 1997.
import * as THREE from 'three';
import { getMat } from '../engine/textures.js';
import { crateStack, computer, hostage, beacon } from './common.js';

export default {
  id: 'bunker', code: '05 / II', act: 2, actLabel: 'Act II — Zarya, Siberia · 1997',
  name: 'DEEP FREEZE', location: 'Zarya Bunker · Sub-level 2 · Siberia', date: '8 November 1997 · 16:05',
  music: 'bunker', surface: 'metal',
  briefM: `Below the snow, Zarya is a warren of Cold War concrete: an operations floor, staff quarters, a hardened server hall, and two research rooms at the back of the complex. MERIDIAN's technicians are still working.<br><br>Their guidance core is down here — the machine that turns GOLDFINCH's telemetry into a firing solution. Before you break it, find Nadia Kuznetsova. She wrote half of the GOLDFINCH software and MERIDIAN is holding her in the back rooms. The Deputy Director needs her alive and out.`,
  briefQ: `FN 57 and an Adler K4. The Level 2 door at the far end of the operations hall is keycard-locked — the card is in the staff quarters off the east wall. The armory, opposite, uses a door decoder; there is a Velox PDW on its rack if you can open it.<br><br>On Case Officer clearance, shoot out the guidance core in the lab behind the left-hand door. It is volatile. On Deep Cover, the archive terminal in the server hall needs the covert modem. The emergency lift behind the guidance lab is your way out.`,
  tips: [
    'The Level 2 keycard is on the table in the staff quarters, east side of the operations hall.',
    'The armory (west side, decoder lock) holds a Velox PDW, mines and grenades.',
    'Nadia is in the holding block off the north-east corner of the server hall. Free her, do not hit her.',
    'The guidance core is in the lab beyond the left-hand door at the back of the server hall. Stand back when it goes.',
    'The emergency lift is in the north-west corner of the guidance lab. It opens when your objectives are done.'
  ],
  objectives: [
    { id: 'A', text: 'Free Nadia Kuznetsova', diff: 0 },
    { id: 'B', text: 'Destroy the guidance core', diff: 1 },
    { id: 'C', text: 'Install covert modem', diff: 2 },
    { id: 'D', text: 'Escape by the emergency lift', diff: 0 },
  ],
  loadout: (d) => ({
    weapons: [{ id: 'pp7s', clip: 7, reserve: 35 }, { id: 'd5k', clip: 30, reserve: 90 }],
    items: [{ id: 'decoder', count: 1 }, ...(d >= 2 ? [{ id: 'modem', count: 1 }] : []), ...(d >= 1 ? [{ id: 'grenade', count: 2 }, { id: 'mine', count: 1 }] : [])],
  }),

  build(w) {
    const g = w.game, D = g.difficulty;
    // ---------- ambient mood (underground: dark sky hidden by ceilings) ----------
    w.sky({ top: '#05070b', horizon: '#0b0f16', bottom: '#05070b', fog: '#0a0e15', fogNear: 16, fogFar: 78, sunIntensity: 0, hemiSky: 0x8aa0c4, hemiGround: 0x2c323c, hemiIntensity: 0.62, ambient: [0x2a3444, 0.3] });

    // ---------- base slab & surface overlays ----------
    w.ext(-21, -36, 21, 47, -0.4, 0, 'concrete');
    const fl = (x1, z1, x2, z2, mat) => w.ext(x1, z1, x2, z2, -0.06, 0.025, mat, { solid: false, cast: false });
    fl(-2.5, 34, 2.5, 46.2, 'concreteDark'); fl(-12, 16, 12, 34, 'tile'); fl(-19.4, 20, -12, 30, 'concreteDark'); fl(12, 17, 19.4, 27, 'woodDark');
    fl(-16, -16, 16, 12, 'labFloor'); fl(-16, -34, -2, -16, 'tile'); fl(4, -30, 16, -16, 'concreteWhite');

    // ---------- entry corridor (x -2.5..2.5, z 34..46.2) ----------
    w.wallZ(34, 46.2, -2.5, 0, 3.4, 'panel', [], 0.4);
    w.wallZ(34, 46.2, 2.5, 0, 3.4, 'panel', [], 0.4);
    w.wallX(-2.5, 2.5, 46.2, 0, 3.4, 'concreteDark', [], 0.4);
    w.ceil(-2.7, 34, 2.7, 46.4, 3.4, 'concreteDark');
    for (const px of [-2.28, 2.28]) { w.box(px, 2.86, 40.1, 0.2, 0.2, 11.6, 'metalDark', { solid: false }); w.box(px, 2.52, 40.1, 0.14, 0.14, 11.6, 'rust', { solid: false }); }
    w.sign('SERVICE ENTRY — LEVEL 1', 0, 2.6, 46.0, 2.7, 0.44, Math.PI, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.lamp(0, 3.38, 43.2, { color: 0xd8e6ff, intensity: 11, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 3.0 });
    w.lamp(0, 3.38, 37.4, { color: 0xd8e6ff, intensity: 11, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 3.0 });
    // supply drop in the corridor: two stacked crates hide the insertion point from the corridor
    // and the operations hall, with a walkway on each side; the drop crate sits further down
    // the corridor so it does not narrow the east walkway
    crateStack(w, 0.5, 43.6, 0, [[0, 0, 0], [0, 1.1, 0]]);
    crateStack(w, -0.55, 43.6, 0, [[0, 0, 0], [0, 1.1, 0]]);
    w.crate(1.7, 39.6, 0, { size: 0.9, drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    w.crate(-1.7, 36.0, 0, { size: 0.9 });
    w.pickup('ammo', '9mm', 1.8, 0.05, 41.0, { amount: 21 });
    w.door({ id: 'bunk-h1', x: 0, z: 34, y: 0, w: 3.0, h: 3.0, axis: 'x', mat: 'metalDark', name: 'Operations door', double: true, window: true });

    // ---------- operations hall (x -12..12, z 16..34, h 4.2) ----------
    w.wallX(-12, 12, 34, 0, 4.2, 'panel', [{ at: 0, w: 3.0, h: 3.0 }], 0.4);
    w.wallZ(16, 34, -12, 0, 4.2, 'panel', [{ at: 25, w: 1.6, h: 2.4 }], 0.4);
    w.wallZ(16, 34, 12, 0, 4.2, 'panel', [{ at: 22, w: 1.5, h: 2.4 }], 0.4);
    w.wallX(-12, 12, 16, 0, 4.2, 'panel', [{ at: 0, w: 4.0, h: 3.2 }], 0.4);
    w.ceil(-12.2, 15.8, 12.2, 34.2, 4.2, 'concreteDark');
    const doorH2 = w.door({ id: 'bunk-h2', x: 0, z: 16, y: 0, w: 4.0, h: 3.2, axis: 'x', mat: 'metalDark', name: 'Level 2 door', locked: true, key: 'bunkcard', double: true, window: true });
    w.sign('LEVEL 2 — SERVER HALL', 0, 3.68, 16.22, 3.6, 0.44, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.sign('OPERATIONS', -4.2, 3.2, 33.77, 2.4, 0.4, Math.PI, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18' });
    const armoryDoor = w.door({ id: 'bunk-armory', x: -12, z: 25, y: 0, w: 1.6, h: 2.4, axis: 'z', mat: 'metalDark', name: 'Armory door', locked: true, decoder: true });
    w.sign('ARMORY', -11.78, 2.7, 25, 1.6, 0.34, Math.PI / 2, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18' });
    w.door({ id: 'bunk-quarters', x: 12, z: 22, y: 0, w: 1.5, h: 2.4, axis: 'z', mat: 'woodDark', name: 'Staff quarters door', window: true });
    w.sign('STAFF QUARTERS', 11.78, 2.7, 22, 1.9, 0.34, -Math.PI / 2, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18' });
    // hall props: desk, crates, pillars, lockers
    w.box(-8.6, 0, 20.0, 2.6, 0.82, 1.0, 'woodDark'); w.box(-8.6, 0.82, 20.0, 0.7, 0.44, 0.5, 'metalDark', { solid: false }); w.box(-8.6, 1.26, 19.86, 0.56, 0.3, 0.04, 'screen', { solid: false, cast: false });
    w.box(7.6, 0, 30.6, 3.0, 0.86, 1.0, 'metalDark'); w.box(7.6, 0.86, 30.6, 0.8, 0.3, 0.6, 'metalDark', { solid: false });
    for (const [cx, cz] of [[-5.6, 24.0], [5.6, 24.0]]) w.box(cx, 0, cz, 0.85, 4.2, 0.85, 'concreteDark');
    w.box(-11.5, 0, 31.4, 0.7, 2.1, 1.8, 'panel'); w.box(-11.5, 0, 28.6, 0.7, 2.1, 1.8, 'panel');
    crateStack(w, 4.4, 18.0, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    crateStack(w, -10.4, 17.4, 0, [[0, 0, 0], [0, 0, 1.15]]);
    w.crate(9.6, 18.2, 0, { size: 1.0, drop: { kind: 'armor', id: 'armor', amount: 50 } });
    w.pickup('medkit', 'medkit', -5.2, 0.05, 32.4, { amount: 30 });
    w.pickup('ammo', 'rifle', 6.2, 0.05, 32.6, { amount: 30 });
    w.barrel(10.9, 32.8, 0); w.barrel(10.0, 33.0, 0);
    w.lamp(-6, 4.10, 19.6, { color: 0xdce8ff, intensity: 17, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.32, lightY: 3.7 });
    w.lamp(6, 4.10, 19.6, { color: 0xdce8ff, intensity: 17, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.32, lightY: 3.7 });
    w.lamp(0, 4.10, 29.4, { color: 0xdce8ff, intensity: 17, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.32, lightY: 3.7 });
    const alarm1 = w.alarm('alarm1', 11.72, 2.5, 19.2, 'x-');

    // ---------- staff quarters (x 12..19.4, z 17..27) ----------
    w.wallX(12, 19.4, 17, 0, 3.6, 'panel', [], 0.3);
    w.wallX(12, 19.4, 27, 0, 3.6, 'panel', [], 0.3);
    w.wallZ(17, 27, 19.4, 0, 3.6, 'panel', [], 0.3);
    w.ceil(12, 16.85, 19.55, 27.15, 3.6, 'concreteDark');
    for (const bz of [18.6, 21.0, 23.4]) { w.box(18.6, 0, bz, 1.1, 0.5, 2.0, 'metalDark'); w.box(18.6, 0.5, bz, 1.0, 0.14, 1.9, 'olive', { solid: false }); }
    w.box(15.4, 0, 20.6, 2.2, 0.82, 1.0, 'woodDark');
    w.box(15.4, 0.82, 20.6, 0.6, 0.3, 0.5, 'metalDark', { solid: false });
    w.pickup('key', 'bunkcard', 16.1, 0.86, 20.5, { label: 'Level 2 keycard', color: 0x5fd0ff }); // on the desk beside the radio set
    w.box(14.4, 0.5, 24.6, 0.6, 0.5, 0.6, 'crate');
    crateStack(w, 13.4, 25.6, 0, [[0, 0, 0], [0, 0, 1.1]]);
    w.pickup('armor', 'armor', 17.8, 0.05, 25.6, { amount: 50 });
    w.pickup('medkit', 'medkit', 13.2, 0.05, 18.2, { amount: 25 });
    w.pickup('ammo', '9mm', 16.8, 0.05, 27.0 - 8.2, { amount: 21 });
    w.lamp(15.6, 3.52, 22.0, { color: 0xffd7a2, intensity: 26, dist: 13, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.8, fd: 0.28, lightY: 3.15 });
    w.lamp(17.6, 3.52, 25.2, { color: 0xffd7a2, intensity: 12, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.24, lightY: 3.15 });

    // ---------- armory (x -19.4..-12, z 20..30) ----------
    w.wallZ(20, 30, -19.4, 0, 3.8, 'concreteDark', [], 0.3);
    w.wallX(-19.4, -12, 20, 0, 3.8, 'concreteDark', [], 0.3);
    w.wallX(-19.4, -12, 30, 0, 3.8, 'concreteDark', [], 0.3);
    w.ceil(-19.55, 19.85, -12, 30.15, 3.8, 'concreteDark');
    w.box(-18.9, 0, 28.6, 0.8, 0.86, 2.6, 'metalDark'); w.box(-18.9, 0.86, 28.6, 0.8, 0.06, 2.6, 'metal', { solid: false });
    w.pickup('weapon', 'rcp90', -18.8, 0.92, 28.4, { ammo: 160 });
    w.box(-18.9, 0, 24.0, 0.8, 1.9, 2.6, 'panel');
    w.box(-12.6, 0, 28.8, 1.6, 0.86, 1.2, 'crate');
    w.pickup('armor', 'armor', -14.1, 0.05, 28.8, { amount: 50 });
    w.pickup('ammo', 'rifle', -17.2, 0.05, 23.2, { amount: 60 });
    w.pickup('gadget', 'mine', -13.4, 0.05, 21.6, { count: 2 });
    w.pickup('gadget', 'grenade', -15.2, 0.05, 21.6, { count: 2 });
    w.pickup('weapon', 'autoshot', -16.4, 0.05, 26.6, { ammo: 15 });
    w.pickup('ammo', 'shell', -15.4, 0.05, 27.2, { amount: 15 });
    w.ext(-19.0, 20.4, -12.4, 20.9, 0, 0.05, 'hazard', { solid: false, cast: false });
    w.lamp(-15.6, 3.72, 25.0, { color: 0xffe0b0, intensity: 26, dist: 13, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.8, fd: 0.28, lightY: 3.35, flicker: true });
    w.lamp(-17.8, 3.72, 22.6, { color: 0xffe0b0, intensity: 14, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.24, lightY: 3.35 });

    // ---------- corridor B (x -2..2, z 12..16) ----------
    w.wallZ(12, 16, -2, 0, 3.4, 'concrete', [], 0.4); w.wallZ(12, 16, 2, 0, 3.4, 'concrete', [], 0.4);
    w.ceil(-2.2, 12, 2.2, 16, 3.4, 'concreteDark');
    w.ext(-2, 13.2, 2, 14.6, 0, 0.03, 'hazard', { solid: false, cast: false });
    w.lamp(0, 3.38, 14, { color: 0xd8e6ff, intensity: 9, dist: 9, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.24, lightY: 3.05 });

    // ---------- server hall / archive (x -16..16, z -16..12, h 5.0) ----------
    w.wallX(-16, 16, 12, 0, 5.0, 'panel', [{ at: 0, w: 4.0, h: 3.2 }], 0.4);
    w.wallZ(-16, 12, -16, 0, 5.0, 'panel', [], 0.4);
    w.wallZ(-16, 12, 16, 0, 5.0, 'panel', [], 0.4);
    w.wallX(-16, 16, -16, 0, 5.0, 'panel', [{ at: -6, w: 1.8, h: 2.4 }, { at: 8.2, w: 2.0, h: 2.6 }], 0.4);
    w.ceil(-16.2, -16.2, 16.2, 11.8, 5.0, 'concreteDark');
    const doorArch = w.door({ id: 'bunk-arch', x: 0, z: 12, y: 0, w: 4.0, h: 3.2, axis: 'x', mat: 'metalDark', name: 'Server hall door', double: true, window: true });
    w.sign('SERVER HALL — AUTHORISED ONLY', 0, 3.72, 11.78, 4.0, 0.44, Math.PI, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    const doorGuide = w.door({ id: 'bunk-guide', x: -6, z: -16, y: 0, w: 1.8, h: 2.4, axis: 'x', mat: 'metalDark', name: 'Guidance lab door', window: true });
    w.sign('GUIDANCE LAB', -6, 2.72, -15.78, 2.2, 0.36, 0, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0' });
    w.sign('HOLDING', 8.2, 2.94, -15.78, 1.8, 0.34, 0, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18' });
    // rack rows (solid) — long banks west and east, aisles between
    const rackRows = [[-13.6, 6.2, 4.2], [-13.6, 1.2, 4.2], [-13.6, -3.8, 4.2], [-13.6, -9.0, 4.2], [13.8, 5.6, 4.6], [13.8, 0.4, 4.6], [13.8, -9.4, 4.4]];
    for (const [rx, rz, rl] of rackRows) {
      w.box(rx, 0, rz, 1.0, 2.5, rl, 'panel');
      for (let k = 0; k < Math.floor(rl / 0.8); k++) {
        w.box(rx + (rx < 0 ? 0.52 : -0.52), 1.2 + (k % 3) * 0.34, rz - rl / 2 + 0.4 + k * 0.8, 0.05, 0.05, 0.3, k % 4 === 1 ? 'alarmRed' : (k % 3 === 0 ? 'lamp' : 'screen'), { solid: false, cast: false, receive: false });
      }
    }
    w.box(-8.4, 0, -8.4, 3.6, 2.5, 1.0, 'panel');
    w.box(8.6, 0, -1.4, 3.4, 2.5, 1.0, 'panel');
    // archive console (modem, C)
    w.box(10.5, 0, 7.6, 1.8, 1.05, 0.8, 'panel');
    w.box(10.5, 1.05, 7.66, 1.2, 0.5, 0.05, 'screen', { solid: false, cast: false });
    w.box(10.5, 1.62, 7.9, 1.3, 0.56, 0.4, 'metalDark', { solid: false });
    w.box(10.5, 1.86, 7.78, 1.1, 0.28, 0.04, 'screen', { solid: false, cast: false });
    const modemT = w.target('modem', 10.5, 1.5, 8.2, () => { g.completeObjective('C'); }, { label: 'Archive terminal' });
    w.interact({ pos: [10.5, 1.3, 8.5], radius: 2.4, hold: 1.2, prompt: 'Install covert modem', enabled: () => g.obj('C')?.state === 'active' && !modemT.done, use: (game) => game.useModem(modemT) });
    // props
    crateStack(w, 4.4, 9.0, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    w.crate(4.4, 7.4, 0, { size: 1.0, drop: { kind: 'medkit', id: 'medkit', amount: 30 } });
    w.pickup('armor', 'armor', 14.6, 0.05, 10.6, { amount: 50 });
    w.pickup('ammo', '9mm', 10.2, 0.05, -13.2, { amount: 21 });
    w.pickup('medkit', 'medkit', -2.8, 0.05, 10.4, { amount: 30 });
    w.barrel(15.0, -13.6, 0); w.barrel(14.2, -13.2, 0);
    w.lamp(-6, 4.90, 7.0, { color: 0xd6e6ff, intensity: 22, dist: 16, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 4.5 });
    w.lamp(6, 4.90, 5.0, { color: 0xd6e6ff, intensity: 22, dist: 16, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 4.5 });
    w.lamp(-6, 4.90, -7.5, { color: 0xd6e6ff, intensity: 22, dist: 16, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 4.5 });
    w.lamp(6, 4.90, -11.0, { color: 0xcfe0ff, intensity: 18, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 4.5, flicker: true });
    w.box(5.0, 4.66, 11.2, 0.14, 0.4, 0.14, 'metalDark', { solid: false });
    const cam1 = w.camera('cam1', 5.0, 4.66, 11.1, 0.15, { sweep: 0.62, range: 16 });
    w.box(-6.4, 4.66, -9.4, 0.14, 0.4, 0.14, 'metalDark', { solid: false });
    const cam2 = w.camera('cam2', -6.4, 4.66, -9.4, -2.4, { sweep: 0.62, range: 15 });

    // ---------- guidance lab (x -16..-2, z -34..-16, h 4.6) ----------
    w.wallZ(-34, -16, -16, 0, 4.6, 'panel', [], 0.4);
    w.wallZ(-34, -16, -2, 0, 4.6, 'panel', [], 0.4);
    w.wallX(-16, -2, -34, 0, 4.6, 'panel', [], 0.4);
    w.ceil(-16.2, -34.2, -1.8, -15.8, 4.6, 'concreteDark');
    w.ext(-16, -34, -2, -16, -0.06, 0.028, 'hazard', { solid: false, cast: false }).visible = false;
    // guidance core (B) at (-9, -25.6)
    const CX = -9, CZ = -25.6;
    w.box(CX, 0, CZ, 3.8, 0.5, 3.8, 'metalDark');
    const coreMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 3.6, 18), getMat('metalDark')); coreMesh.position.set(CX, 0.5 + 1.8, CZ); coreMesh.castShadow = true; w.root.add(coreMesh);
    const coreRings = [];
    for (let i = 0; i < 4; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.09, 8, 26), getMat('screen')); ring.rotation.x = Math.PI / 2; ring.position.set(CX, 0.95 + i * 0.82, CZ); coreRings.push(ring); w.root.add(ring); }
    const coreTop = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.5, 0.7, 18), getMat('metal')); coreTop.position.set(CX, 4.45, CZ); w.root.add(coreTop);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; w.box(CX + Math.cos(a) * 2.5, 0, CZ + Math.sin(a) * 2.5, 0.16, 4.0, 0.16, 'metalDark', { solid: false }); }
    const coreLight = w.lamp(CX + 2.0, 3.6, CZ + 2.0, { color: 0xff5a3a, intensity: 11, dist: 12, fixture: 'none', lightY: 3.2 });
    w.sign('GUIDANCE CORE — DO NOT OBSTRUCT', CX, 2.4, CZ + 2.02, 3.6, 0.5, 0, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0' });
    const core = w.shootable(coreMesh, { kind: 'core', id: 'guidancecore', pos: [CX, 2.4, CZ], radius: 2.1, hp: 165, label: 'Guidance core' });
    let coreDead = false;
    core.onDestroy = (game) => {
      coreDead = true; coreMesh.visible = false; for (const r of coreRings) r.visible = false; coreLight.intensity = 0.4; coreLight.color.setHex(0xff2a1a);
      game.fx.explosion(new THREE.Vector3(CX, 2.6, CZ), { radius: 5.6, damage: 120, source: 'tank' });
      game.fx.smoke(new THREE.Vector3(CX, 2.4, CZ), 8, { size: 1.4, rise: 1.4, spread: 1.2, life: 3.0, alpha: 0.55, color: 0x2a2c2e });
      game.hud.toast('Guidance core destroyed', 'item');
      if (game.obj('B')?.state === 'active') game.completeObjective('B');
    };
    w.onUpdate((dt, t) => { if (!coreDead) coreLight.intensity = 6.5 + Math.sin(t * 3.0) * 2; });
    // lab consoles & props
    computer(w, -14.4, -31.8, 0, 0, { w: 1.4, h: 1.9 }); computer(w, -4.2, -31.8, 0, 0, { w: 1.4, h: 1.9 });
    computer(w, -14.4, -19.2, 0, Math.PI / 2, { w: 1.4, h: 1.9 });
    w.box(-6.0, 0, -30.4, 2.0, 0.82, 1.0, 'metalDark'); w.box(-6.0, 0.82, -30.4, 0.6, 0.32, 0.5, 'metalDark', { solid: false });
    crateStack(w, -3.4, -17.4, 0, [[0, 0, 0], [0, 0, 1.15]]);
    w.pickup('ammo', 'rifle', -3.0, 0.05, -33.0, { amount: 30 });
    w.pickup('medkit', 'medkit', -14.9, 0.05, -17.2, { amount: 30 });
    w.pickup('armor', 'armor', -4.4, 0.05, -21.8, { amount: 50 });
    w.lamp(-12.4, 4.50, -21.4, { color: 0xbfdcff, intensity: 17, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 4.1 });
    w.lamp(-5.6, 4.50, -29.4, { color: 0xbfdcff, intensity: 15, dist: 14, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 4.1 });
    // emergency lift (D) — north wall, x -13..-10
    w.ext(-14.2, -34.15, -9.8, -33.8, 0, 3.9, 'concreteDark');
    w.box(-12, 0.02, -33.72, 4.2, 3.5, 0.16, 'metalDark', { solid: false });
    w.box(-12, 1.74, -33.62, 0.06, 3.4, 0.04, 'black', { solid: false, cast: false });
    w.ext(-14.1, -33.66, -9.9, -33.58, 0.0, 0.22, 'hazard', { solid: false, cast: false });
    w.ext(-14.1, -33.66, -9.9, -33.58, 3.3, 3.5, 'hazard', { solid: false, cast: false });
    w.sign('EMERGENCY LIFT 3', -12, 4.12, -33.55, 3.6, 0.5, 0, { bg: '#12331f', fg: '#b9f5c6', border: '#3f9b5e', emissive: true });
    w.box(-12, 3.7, -33.56, 0.5, 0.34, 0.2, 'lamp', { solid: false, cast: false });
    w.interact({
      pos: [-12, 1.3, -33.3], radius: 2.4, hold: 1.5, prompt: 'Take the emergency lift',
      enabled: () => g.obj('D')?.state === 'active' && g.allOtherDone('D'),
      use: (game) => {
        game.completeObjective('D', true); game.player.frozen = true;
        game.audio.sfx('gate'); game.audio.sfx('door', { delay: 0.15 });
        game.hud.flashBanner('EMERGENCY LIFT', 'Ascending to the service level', 'info');
        w.timer(1.0, () => game.completeMission());
      },
    });
    w.interact({ pos: [-12, 1.3, -33.3], radius: 2.4, hold: 0, prompt: 'Lift 3 — finish your objectives first', enabled: () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), use: (game) => { game.audio.sfx('locked'); game.hud.toast('Lift interlock engaged — objectives outstanding', 'warn'); } });

    // ---------- holding block (x 4..16, z -30..-16, h 4.0) ----------
    w.wallZ(-30, -16, 4, 0, 4.0, 'panel', [], 0.35);
    w.wallZ(-30, -16, 16, 0, 4.0, 'panel', [], 0.35);
    w.wallX(4, 16, -30, 0, 4.0, 'panel', [], 0.35);
    w.ceil(3.85, -30.15, 16.15, -15.8, 4.0, 'concreteDark');
    // cell partitions (open fronts facing west: both cells open onto the guard corridor x 4..9.2)
    w.box(9.36, 0, -23.5, 0.4, 3.4, 0.4, 'concrete', { solid: false }); w.box(9.36, 0, -26.85, 0.4, 3.4, 0.4, 'concrete', { solid: false });
    w.box(9.36, 0, -29.82, 0.4, 3.4, 0.4, 'concrete', { solid: false });
    w.ext(9.2, -23.6, 15.8, -23.2, 0, 3.4, 'concrete');
    w.ext(9.2, -27.0, 12.6, -26.7, 0, 3.4, 'concrete');
    w.ext(9.2, -19.6, 15.8, -19.3, 0, 3.4, 'concrete');
    for (const bz of [-28.8, -24.8, -21.4]) { w.box(14.8, 0, bz, 1.0, 0.45, 1.9, 'metalDark'); w.box(14.8, 0.45, bz, 0.9, 0.1, 1.8, 'white', { solid: false }); }
    w.box(5.2, 0, -28.8, 1.8, 0.82, 0.9, 'metalDark'); w.box(5.2, 0.82, -28.8, 0.5, 0.3, 0.4, 'metalDark', { solid: false });
    w.ext(4.6, -18.0, 9.4, -17.8, 0, 0.03, 'hazard', { solid: false, cast: false });
    const nadia = hostage(w, 11.6, -24.6, [{ x: 7.0, z: -25.2 }, { x: 8.15, z: -17.2 }, { x: 8.2, z: -14.2 }, { x: 8.0, z: -12.8 }], { yaw: Math.PI / 2, name: 'Nadia Kuznetsova', group: 'bunk' });
    w.pickup('ammo', '9mm', 6.8, 0.05, -29.0, { amount: 21 });
    w.pickup('medkit', 'medkit', 11.8, 0.05, -28.4, { amount: 30 });
    w.lamp(7.0, 3.92, -24.0, { color: 0xffd7a2, intensity: 12, dist: 11, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.28, lightY: 3.55 });
    w.lamp(11.6, 3.92, -19.0, { color: 0xd8e6ff, intensity: 10, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.28, lightY: 3.55, flicker: true });
    w.lamp(12.0, 3.92, -25.2, { color: 0xffd7a2, intensity: 16, dist: 11, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.28, lightY: 3.55 });

    // ---------- enemies ----------
    const E = (type, x, z, opts = {}) => w.game.spawnEnemy({ type, x, z, y: opts.y ?? 0, group: 'bunk', ...opts });
    E('guard', 0, 39.0, { patrol: [[0.2, 40.4], [-0.4, 35.8]] });
    E('guard', 1.4, 37.4, { yaw: Math.PI, stationary: true });
    E('guard', -6.4, 28.0, { patrol: [[-6.6, 29.4], [-6.2, 20.4], [4.2, 19.0]] });
    E('guard', 5.6, 29.6, { patrol: [[5.8, 30.6], [6.6, 20.4], [-3.0, 26.4]] });
    E('guard', -3.4, 22.4, { patrol: [[-3.6, 22.6], [8.2, 26.6], [8.6, 31.4]] });
    E('officer', 2.6, 27.0, { patrol: [[2.8, 27.4], [-4.4, 30.6], [-8.6, 24.4], [-8.4, 31.0]], alarm: alarm1, alarmRunner: true, weapon: 'dd44' });
    E('guard', 15.4, 24.6, { yaw: Math.PI, stationary: true });
    E('guard', 14.2, 19.2, { patrol: [[14.2, 19.4], [15.0, 25.6]] });
    E('heavy', -16.6, 27.4, { yaw: -1.2, stationary: true, weapon: 'zmg', hp: 190, name: 'Armory guard' });
    E('guard', -8.4, 4.6, { patrol: [[-8.6, 4.8], [-8.2, -4.2], [-3.2, -8.6]] });
    E('guard', 3.4, -6.4, { patrol: [[3.6, -6.2], [3.2, 4.8], [8.6, 2.6]] });
    E('guard', -4.2, -11.6, { patrol: [[-4.0, -11.8], [6.4, -11.6]] });
    E('guard', 11.6, -22.2, { yaw: Math.PI, stationary: true });
    E('scientist', -11.4, 9.4, { yaw: -Math.PI / 2 });
    E('guard', -5.2, -20.4, { patrol: [[-5.0, -20.2], [-12.6, -20.6], [-12.4, -29.4]] });
    E('guard', -12.4, -24.4, { yaw: -Math.PI / 2, stationary: true });
    E('guard', 6.4, -22.4, { patrol: [[6.6, -22.2], [8.4, -28.6], [6.0, -18.6]] });
    E('guard', 13.6, -18.2, { patrol: [[13.6, -18.4], [6.8, -19.2], [5.6, -25.4]] });
    E('scientist', 6.2, -19.4, { yaw: 0.6 });
    if (D >= 1) {
      E('heavy', -8.8, -28.6, { patrol: [[-8.8, -28.8], [-4.6, -22.4]], weapon: 'zmg', hp: 195, name: 'Lab heavy' });
      E('officer', 10.4, -6.0, { yaw: 0.6, stationary: true, weapon: 'dd44' });
      E('shotgunner', 0, 14.2, { patrol: [[0, 14.4], [0, 13.4]], stationary: true });
      E('guard', -4.4, -25.4, { patrol: [[-4.2, -25.2], [-12.4, -29.0]] });
    }
    if (D >= 2) {
      E('officer', 14.2, -17.4, { patrol: [[14.0, -17.6], [5.8, -18.4]], weapon: 'dd44' });
      E('heavy', 3.6, 31.6, { patrol: [[3.4, 31.8], [-4.4, 31.0]], weapon: 'zmg', hp: 200, name: 'Hall heavy' });
      E('sniper', -8.4, -22.4, { yaw: -0.9, stationary: true, sightRange: 30, name: 'Lab marksman' });
    }
    w.reinforcementWaves = [
      [{ type: 'guard', x: -0.8, z: 34.7, y: 0, yaw: Math.PI, group: 'bunk' }, { type: 'guard', x: 1.5, z: 34.8, y: 0, yaw: Math.PI, group: 'bunk' }, { type: 'guard', x: 0.4, z: 34.65, y: 0, yaw: Math.PI, group: 'bunk' }],
      [{ type: 'guard', x: -1.2, z: 34.8, y: 0, yaw: Math.PI, group: 'bunk' }, { type: 'guard', x: 1.2, z: 34.7, y: 0, yaw: Math.PI, group: 'bunk' }, { type: 'officer', x: 0.0, z: 34.8, y: 0, yaw: Math.PI, group: 'bunk', weapon: 'dd44' }],
    ];

    // ---------- waypoints ----------
    w.waypoint(16.1, 20.5, 'KEYCARD', () => doorH2.locked && !g.player.keys.bunkcard, 'info', 'keycard');
    w.waypoint(-11.4, 25.0, 'ARMORY', () => armoryDoor.locked, 'info', 'armory');
    w.waypoint(0, 16.6, 'LEVEL 2', () => doorH2.locked && g.player.keys.bunkcard, 'info', 'h2');
    w.waypoint(11.6, -24.6, 'NADIA', () => g.obj('A')?.state === 'active' && nadia.alive && nadia.state === 'bound', 'obj', 'nadia');
    w.waypoint(CX, CZ, 'CORE', () => g.obj('B')?.state === 'active' && core.alive, 'obj', 'core');
    w.waypoint(10.5, 8.4, 'ARCHIVE', () => g.obj('C')?.state === 'active', 'obj', 'modem');
    w.waypoint(-12, -32.6, 'LIFT', () => g.obj('D')?.state === 'active' && g.allOtherDone('D'), 'exit', 'lift');
    w.waypoint(-12, -32.6, 'LIFT', () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), 'info', 'lift-wait');

    // ---------- hooks ----------
    g.hooks.onHostageFreed = (game) => { if (game.obj('A')?.state === 'active') game.completeObjective('A'); };
    g.hooks.onCivilianKilled = (game, e) => { if (e.hostage && game.obj('A')?.state === 'active') game.failObjective('A', 'Nadia Kuznetsova was killed.'); };
    g.hooks.onCameraDestroyed = (game) => { game.hud.toast('Camera disabled', 'item'); };

    // ---------- spawn / intro ----------
    // Insertion is the dead end of the service corridor behind the crate stack.
    w.spawnPoint = { x: -0.5, y: 0.05, z: 45.5, yaw: -0.8 };
    w.introCam = { from: [0, 2.4, 46.0], to: [1.6, 2.0, 45.3], lookFrom: [0, 1.9, 34], look: [0, 1.9, 34], dur: 2.8 };
  },
};
