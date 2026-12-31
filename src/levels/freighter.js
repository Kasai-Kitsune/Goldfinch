// MISSION 06 — FREIGHTER. MV Kestrel, Severnaya ice harbour, night, 1997.
import * as THREE from 'three';
import { getMat } from '../engine/textures.js';
import { crateStack, beacon, lampPost, rainFX } from './common.js';

export default {
  id: 'freighter', code: '06 / II', act: 2, actLabel: 'Act II — Severnaya, Siberia · 1997',
  name: 'COLD CARGO', location: 'MV Kestrel · Berth 2, Severnaya Ice Harbour', date: '8 November 1997 · 23:40',
  music: 'freighter', surface: 'metal',
  briefM: `Nadia's debrief gave us a name and a hull: the MV Kestrel, a MERIDIAN freighter loading "agricultural machinery" at the ice harbour tonight. The machinery is a GOLDFINCH guidance module, bound for Isla Ceniza.<br><br>We cannot seize the ship — MERIDIAN has people in the harbour authority. So we follow the cargo. Get aboard in the storm, put a tracker on the guidance crate, and get off again. If the module reaches Isla Ceniza, we will know exactly where GOLDFINCH is being assembled.`,
  briefQ: `FN 57 and a Sokol 7. Board over the stern gangway. The guidance crate sits amidships under the crane hook, in the lane between the containers — plant the tracker there.<br><br>On Secret Agent clearance, knock out the comms array on the foredeck so the Kestrel cannot radio ahead. On 00 Agent, the radio room off the deckhouse corridor also needs the covert modem. Both the array and the radio room are in the deckhouse forward. The launch boat waits on the starboard stern deck — it will not leave until the job is done.`,
  tips: [
    'Board via the gangway at the stern. The guidance crate is amidships under the crane, between the container rows.',
    'Plant the tracker on the guidance crate (use key at the crate). Stay unseen — a quiet job is a clean job.',
    'The deckhouse at the bow holds the radio room (left) and the wheelhouse (right).',
    'The comms array is on the foredeck beyond the deckhouse, or shoot it from inside the wheelhouse through the bridge windows.',
    'The launch boat is on the starboard side of the stern deck. It unlocks when your objectives are complete.'
  ],
  objectives: [
    { id: 'A', text: 'Plant tracker on the guidance crate', diff: 0 },
    { id: 'B', text: 'Destroy the comms array', diff: 1 },
    { id: 'C', text: 'Install covert modem', diff: 2 },
    { id: 'D', text: 'Escape by the launch boat', diff: 0 },
  ],
  loadout: (d) => ({
    weapons: [{ id: 'pp7s', clip: 7, reserve: 28 }, { id: 'kf7', clip: 30, reserve: 90 }],
    items: [...(d >= 2 ? [{ id: 'modem', count: 1 }] : []), ...(d >= 1 ? [{ id: 'grenade', count: 2 }, { id: 'mine', count: 1 }] : [])],
  }),

  build(w) {
    const g = w.game, D = g.difficulty;
    // ---------- storm night ----------
    w.sky({ top: '#050a13', horizon: '#1c2a3c', bottom: '#050a14', fog: '#12202f', fogNear: 22, fogFar: 115, sunIntensity: 0.24, sunColor: 0xa8c0e2, sunPos: [-24, 34, 30], hemiSky: 0x4a6490, hemiGround: 0x1c2430, hemiIntensity: 0.74, ambient: [0x2c3a4c, 0.5] });
    rainFX(w, { count: 1500, area: [36, 24, 118], center: [0, 10, 0], speed: 27, size: 0.075, lightning: true, slant: 3.0 });

    // ---------- sea ----------
    w.ext(-95, -120, 95, 120, -3.4, -2.1, 'water', { solid: false, cast: false, receive: false });
    w.ext(-2.2, 40, 2.2, 80, -2.25, -2.1, 'metalDark', { solid: false, cast: false }).visible = false;

    // ---------- pier (x -4.5..4.5, z 44.3..51.2) ----------
    w.ext(-4.5, 44.3, 4.5, 51.2, -1.3, 0, 'concrete');
    w.ext(-4.62, 44.3, -4.45, 51.2, 0, 0.85, 'metalDark'); w.ext(4.45, 44.3, 4.62, 51.2, 0, 0.85, 'metalDark');
    w.ext(-4.62, 51.05, 4.62, 51.22, 0, 0.85, 'metalDark');
    for (const [bx, bz] of [[-3.9, 44.9], [3.9, 44.9], [-3.9, 50.3], [3.9, 50.3]]) w.box(bx, 0, bz, 0.36, 0.56, 0.36, 'metalDark');
    w.box(-4.3, 0, 48.2, 0.3, 3.6, 0.3, 'metalDark', { solid: false });
    w.sign('SEVERNAYA ICE HARBOUR', -4.34, 3.9, 48.2, 3.4, 0.5, Math.PI / 2, { bg: '#22303f', fg: '#e9ddc2', border: '#d9a93f', size: 40 });
    lampPost(w, 4.1, 46.0, 0, { color: 0xffd28a, intensity: 20, dist: 16, h: 4.6 });
    crateStack(w, 3.1, 49.8, 0, [[0, 0, 0], [0, 0, 1.1]]);
    // stacked cargo across the middle of the pier hides the insertion point from the deck
    crateStack(w, 0.5, 48.5, 0, [[0, 0, 0], [0, 1.1, 0]]);
    crateStack(w, -0.55, 48.5, 0, [[0, 0, 0], [0, 1.1, 0]]);
    w.pickup('ammo', '9mm', -3.4, 0.05, 46.4, { amount: 21 });
    w.interact({ pos: [0, 1.2, 44.8], radius: 2.6, hold: 0, prompt: 'MV Kestrel — storm warning in force', enabled: () => true, use: (game) => { game.audio.sfx('beep', { vol: 0.5 }); } });

    // ---------- ship hull & deck (x -7..7, z -44..44) ----------
    w.ext(-7.2, -44.2, 7.2, 44.2, -0.6, 0, 'deck');
    w.ext(-7.55, -44.6, -7.2, 44.6, -2.4, 0.95, 'hull', { solid: false });
    w.ext(7.2, -44.6, 7.55, 44.6, -2.4, 0.95, 'hull', { solid: false });
    w.ext(-7.55, -44.6, 7.55, -44.2, -2.4, 0.95, 'hull', { solid: false });
    w.ext(-7.55, 44.2, 7.55, 44.6, -2.4, 0.95, 'hull', { solid: false });
    w.wallZ(-44, 44, -7, 0, 1.15, 'metalDark', [], 0.3);
    w.wallZ(-44, 44, 7, 0, 1.15, 'metalDark', [], 0.3);
    w.wallX(-7, 7, -44, 0, 1.15, 'metalDark', [], 0.3);
    w.wallX(-7, 7, 44, 0, 1.15, 'metalDark', [{ at: 0, w: 2.4, h: 1.15 }], 0.3);
    w.ext(-1.2, 43.4, 1.2, 45.0, 0.0, 0.05, 'metal', { solid: false, cast: false });
    w.sign('MV KESTREL', 4.0, 2.5, 43.9, 3.0, 0.5, Math.PI, { bg: '#1a222c', fg: '#e9e2d0', border: '#b02a20' });
    w.sign('NO ENTRY — MERIDIAN SHIPPING', 0, 1.05, 44.2, 2.2, 0.3, Math.PI, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0' });

    // ---------- stern deck ----------
    crateStack(w, -4.4, 36.6, 0, [[0, 0, 0], [0, 0, 1.15]]);
    crateStack(w, 3.6, 42.8, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    w.crate(2.6, 40.4, 0, { size: 0.95, drop: { kind: 'ammo', id: '9mm', amount: 21 } });
    w.barrel(3.9, 37.6, 0); w.barrel(3.1, 38.0, 0);
    w.pickup('medkit', 'medkit', -5.6, 0.05, 42.6, { amount: 30 });
    w.pickup('armor', 'armor', 5.6, 0.05, 33.4, { amount: 50 });
    w.pickup('ammo', 'rifle', -2.8, 0.05, 26.4, { amount: 30 });
    lampPost(w, -6.2, 33.0, 0, { color: 0xffc27a, intensity: 22, dist: 16, h: 4.6 });
    lampPost(w, 6.2, 26.0, 0, { color: 0xffc27a, intensity: 22, dist: 16, h: 4.6 });
    w.box(-6.65, 0, 22.6, 0.2, 3.0, 0.2, 'metalDark', { solid: false });
    const cam1 = w.camera('cam1', -6.4, 3.05, 22.6, 0.35, { sweep: 0.6, range: 14 });
    // launch boat (D) on starboard stern
    w.box(6.0, 1.0, 41.5, 1.5, 0.75, 4.6, 'redMetal', { solid: false });
    w.box(6.0, 1.42, 41.5, 1.3, 0.12, 4.2, 'olive', { solid: false });
    w.box(6.0, 1.75, 41.5, 1.56, 0.12, 4.66, 'white', { solid: false });
    w.box(6.0, 2.1, 42.6, 0.7, 0.6, 0.9, 'white', { solid: false });
    for (const dz of [39.4, 43.6]) { w.box(6.7, 0, dz, 0.16, 3.0, 0.16, 'metalDark', { solid: false }); w.box(6.0, 2.9, dz, 1.7, 0.14, 0.14, 'metalDark', { solid: false }); w.box(6.0, 2.3, dz, 0.04, 1.2, 0.04, 'metalDark', { solid: false }); }
    w.sign('LAUNCH 2', 6.7, 3.3, 41.5, 1.6, 0.34, -Math.PI / 2, { bg: '#12331f', fg: '#b9f5c6', border: '#3f9b5e' });
    w.interact({
      pos: [4.5, 1.2, 41.5], radius: 2.5, hold: 1.5, prompt: 'Take the launch boat',
      enabled: () => g.obj('D')?.state === 'active' && g.allOtherDone('D'),
      use: (game) => {
        game.completeObjective('D', true); game.player.frozen = true;
        game.audio.sfx('gate'); game.audio.sfx('door', { delay: 0.15 });
        game.hud.flashBanner('LAUNCH AWAY', 'Into the storm', 'info');
        w.timer(1.0, () => game.completeMission());
      },
    });
    w.interact({ pos: [4.5, 1.2, 41.5], radius: 2.5, hold: 0, prompt: 'Launch boat — finish your objectives first', enabled: () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), use: (game) => { game.audio.sfx('locked'); game.hud.toast('The boat crew will not leave yet', 'warn'); } });

    // ---------- mid deck container rows ----------
    w.box(-5.15, 0, 24.0, 2.6, 2.6, 6.2, 'redMetal');
    w.box(-5.15, 0, 16.5, 2.6, 2.6, 6.2, 'blue');
    w.box(-5.0, 2.6, 24.0, 2.6, 2.6, 6.2, 'rust');
    w.box(-5.15, 0, 6.5, 2.6, 2.6, 6.2, 'green');
    w.box(-5.15, 0, -2.0, 2.6, 2.6, 6.2, 'rust');
    w.box(-5.15, 0, -12.0, 2.6, 2.6, 6.2, 'redMetal');
    w.box(5.15, 0, 25.5, 2.6, 2.6, 6.2, 'green');
    w.box(5.15, 0, 18.0, 2.6, 2.6, 6.2, 'rust');
    w.box(5.0, 2.6, 25.5, 2.6, 2.6, 6.2, 'blue');
    w.box(5.15, 0, 5.5, 2.6, 2.6, 6.2, 'blue');
    w.box(5.15, 0, -4.0, 2.6, 2.6, 6.2, 'redMetal');
    w.box(5.15, 0, -13.0, 2.6, 2.6, 6.2, 'rust');
    // container rib details (thin dark bands, non-solid)
    for (const [cx, cz] of [[-5.15, 24.0], [-5.15, 16.5], [5.15, 25.5], [5.15, 18.0], [5.15, 5.5]]) for (const dz of [-2.2, 0, 2.2]) w.box(cx, 0.02, cz + dz, 2.66, 2.56, 0.1, 'metalDark', { solid: false, cast: false });
    crateStack(w, -3.4, 18.6, 0, [[0, 0, 0], [0, 0, 1.15]]);
    w.crate(3.3, 14.2, 0, { size: 1.0, drop: { kind: 'medkit', id: 'medkit', amount: 30 } });
    w.crate(-3.4, -6.8, 0, { size: 0.95 });
    crateStack(w, 3.3, -10.4, 0, [[0, 0, 0], [0, 0, 1.1]]);
    w.barrel(-3.2, -18.2, 0); w.barrel(-3.5, -18.9, 0);
    w.pickup('medkit', 'medkit', 2.2, 0.05, 0.6, { amount: 30 });
    w.pickup('ammo', '9mm', 0.4, 0.05, -13.0, { amount: 21 });
    w.pickup('armor', 'armor', 3.8, 0.05, -19.8, { amount: 50 });
    lampPost(w, -3.3, 13.4, 0, { color: 0xffc27a, intensity: 20, dist: 15, h: 4.6 });
    lampPost(w, 3.3, 0.2, 0, { color: 0xffc27a, intensity: 19, dist: 15, h: 4.6 });
    lampPost(w, -3.3, -14.6, 0, { color: 0xffc27a, intensity: 18, dist: 14, h: 4.6 });
    lampPost(w, 3.6, 38.4, 0, { color: 0xffc27a, intensity: 20, dist: 15, h: 4.4 });
    // crane + guidance crate (A)
    const AX = 0.4, AZ = 8.0;
    w.box(3.3, 0, 11.2, 0.5, 7.4, 0.5, 'yellow');
    w.box(2.2, 7.1, 9.6, 0.3, 0.3, 5.6, 'yellow', { solid: false }); w.box(3.3, 7.3, 11.2, 0.34, 0.34, 3.0, 'yellow', { solid: false });
    w.box(2.2, 7.1, 11.2, 2.3, 0.28, 0.28, 'yellow', { solid: false });
    w.box(2.2, 5.2, AZ, 0.06, 3.7, 0.06, 'metalDark', { solid: false });
    w.box(2.2, 3.28, AZ, 0.34, 0.34, 0.34, 'hazard', { solid: false });
    w.box(AX, 0, AZ, 2.6, 2.0, 2.2, 'crate');
    w.box(AX, 2.0, AZ, 2.72, 0.12, 2.32, 'olive', { solid: false });
    w.ext(AX - 1.3, AZ + 1.105, AX + 1.3, AZ + 1.13, 2.0, 2.12, 'hazard', { solid: false, cast: false });
    w.sign('GOLDFINCH GUIDANCE — HANDLE WITH CARE', AX, 1.45, AZ + 1.11, 2.3, 0.34, 0, { bg: '#b5892a', fg: '#1a1a1a', border: '#1a1a1a' });
    w.sign('MERIDIAN', AX, 0.62, AZ + 1.11, 1.4, 0.3, 0, { bg: '#1a222c', fg: '#e9e2d0', border: '#b02a20' });
    const tracker = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.24), getMat('metalDark')); tracker.position.set(AX + 0.5, 2.2, AZ + 0.3); tracker.visible = false; w.root.add(tracker);
    const trackerLed = beacon(w, AX + 0.68, 2.24, AZ + 0.3, 0x44ff88); trackerLed.visible = false;
    w.interact({
      pos: [AX, 1.2, AZ], radius: 2.8, hold: 1.8, prompt: 'Plant tracker on guidance crate',
      enabled: () => g.obj('A')?.state === 'active',
      use: (game) => {
        game.completeObjective('A'); tracker.visible = true; trackerLed.visible = true;
        game.audio.sfx('beep'); game.audio.sfx('beep', { delay: 0.14, vol: 0.9 }); game.audio.sfx('pickup', { delay: 0.25, vol: 0.7 });
        game.hud.toast('Tracker planted — signal locked', 'item');
      },
    });
    // alarm on crane mast
    w.box(3.3, 2.5, 10.9, 0.36, 0.5, 0.1, 'metalDark', { solid: false });
    const alarmCrate = w.alarm('alarm-crate', 3.3, 2.5, 10.84, 'z+');

    // ---------- deckhouse (x -6..6, z -40..-22) ----------
    w.wallZ(-40.2, -21.8, -6, 0, 3.2, 'panel', [], 0.4);
    w.wallZ(-40.2, -21.8, 6, 0, 3.2, 'panel', [], 0.4);
    w.wallX(-6.2, 6.2, -22, 0, 3.2, 'panel', [{ at: 0, w: 2.2, h: 2.7 }], 0.4);
    w.ext(-6.2, -40.2, 6.2, -39.8, 0, 1.3, 'panel');
    w.ext(-6.1, -40.06, 6.1, -39.94, 1.3, 2.7, 'glass', { solid: false, cast: false });
    w.ext(-6.2, -40.2, 6.2, -39.8, 2.7, 3.2, 'panel');
    for (const mx of [-6, -1.1, 1.1, 6]) w.ext(mx - 0.07, -40.12, mx + 0.07, -39.88, 1.3, 2.7, 'metalDark', { solid: false });
    w.ceil(-6.45, -40.25, 6.45, -21.75, 3.2, 'metalDark');
    w.ext(-6.3, -40.3, 6.3, -21.7, 3.55, 3.62, 'deck', { solid: false, cast: false });
    // roof radar mast
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.4, 12), getMat('metal')); mast.position.set(0.8, 5.75, -36.4); mast.castShadow = true; w.root.add(mast);
    w.box(0.8, 6.7, -36.4, 3.0, 0.12, 0.12, 'metal', { solid: false });
    w.box(0.8, 5.6, -36.4, 0.12, 0.12, 2.2, 'metal', { solid: false });
    const radarDish = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 0.12), getMat('metal')); radarDish.position.set(1.7, 5.9, -36.4); w.root.add(radarDish);
    w.onUpdate((dt) => { radarDish.rotation.y = w.time * 1.4; });
    beacon(w, 0.8, 8.05, -36.4, 0xff5040);
    beacon(w, -6.1, 3.75, -30, 0xff4030); beacon(w, 6.1, 3.75, -30, 0x30ff70);
    // interior floors
    w.ext(-5.8, -39.8, -1.2, -23.4, -0.05, 0.03, 'carpet', { solid: false, cast: false });
    w.ext(-5.8, -39.8, -1.2, -33.0, -0.04, 0.035, 'woodDark', { solid: false, cast: false });
    w.ext(1.2, -39.8, 5.8, -23.4, -0.05, 0.03, 'tile', { solid: false, cast: false });
    // internal walls & doors
    w.wallZ(-39.8, -22.2, -1.1, 0, 3.2, 'panel', [{ at: -27.7, w: 1.3, h: 2.3 }], 0.2);
    w.wallZ(-39.8, -22.2, 1.1, 0, 3.2, 'panel', [{ at: -31.0, w: 1.3, h: 2.3 }], 0.2);
    w.wallX(-5.8, -1.2, -32.8, 0, 3.2, 'panel', [{ at: -3.4, w: 1.4, h: 2.3 }], 0.2);
    w.ext(-3.4 - 0.8, -32.92, -3.4 + 0.8, -32.68, 2.3, 3.2, 'panel', { solid: false });
    w.door({ id: 'ship-deckhouse', x: 0, z: -22, y: 0, w: 2.2, h: 2.7, axis: 'x', mat: 'metalDark', name: 'Deckhouse door', double: true, window: true });
    w.door({ id: 'ship-radio', x: -1.1, z: -27.7, y: 0, w: 1.3, h: 2.3, axis: 'z', mat: 'woodDark', name: 'Radio room door' });
    w.door({ id: 'ship-bridge', x: 1.1, z: -31.0, y: 0, w: 1.3, h: 2.3, axis: 'z', mat: 'woodDark', name: 'Wheelhouse door', window: true });
    w.sign('MV KESTREL', 0, 3.0, -21.77, 2.4, 0.34, 0, { bg: '#1a222c', fg: '#e9e2d0', border: '#b02a20' });
    w.sign('RADIO ROOM', -3.4, 2.55, -21.77, 1.5, 0.3, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.sign('WHEELHOUSE', 3.4, 2.55, -21.77, 1.7, 0.3, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.sign('COMMS ARRAY B — KEEP CLEAR', 3.0, 1.42, -40.22, 2.6, 0.26, Math.PI, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0', size: 36 });
    // corridor
    w.lamp(0, 3.12, -26.2, { color: 0xd8e6ff, intensity: 13, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.24, lightY: 2.9 });
    w.lamp(0, 3.12, -35.6, { color: 0xd8e6ff, intensity: 12, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.24, lightY: 2.9 });
    w.ext(-0.8, -23.2, 0.8, -22.6, 0, 0.025, 'hazard', { solid: false, cast: false });
    // radio room
    w.box(-5.65, 0, -27.7, 0.7, 0.86, 2.8, 'metalDark');
    w.box(-5.6, 0.86, -27.7, 0.55, 0.5, 2.5, 'panel', { solid: false });
    for (const sz of [-28.6, -27.7, -26.8]) w.box(-5.3, 1.12, sz, 0.04, 0.36, 0.68, 'screen', { solid: false, cast: false });
    w.box(-5.3, 0.96, -27.7, 0.05, 0.1, 2.3, 'metal', { solid: false, cast: false });
    const modemT = w.target('modem', -5.0, 1.45, -27.7, () => { g.completeObjective('C'); }, { label: 'Radio console' });
    w.interact({ pos: [-4.6, 1.3, -27.7], radius: 2.3, hold: 1.2, prompt: 'Install covert modem', enabled: () => g.obj('C')?.state === 'active' && !modemT.done, use: (game) => game.useModem(modemT) });
    w.box(-3.4, 0, -32.3, 2.2, 2.1, 0.5, 'panel');
    for (let k = 0; k < 5; k++) w.box(-4.2 + k * 0.4, 0.6 + (k % 3) * 0.42, -32.02, 0.22, 0.06, 0.04, k % 2 ? 'screen' : 'lamp', { solid: false, cast: false });
    w.box(-3.2, 0, -25.0, 1.9, 0.82, 1.0, 'woodDark'); w.box(-3.3, 0.82, -25.1, 0.5, 0.02, 0.36, 'white', { solid: false, cast: false }); w.box(-2.8, 0.82, -24.8, 0.4, 0.02, 0.3, 'white', { solid: false, cast: false });
    w.box(-3.2, 0.25, -25.9, 0.5, 0.5, 0.5, 'black', { solid: false }); w.box(-3.2, 0.75, -26.05, 0.5, 0.5, 0.08, 'black', { solid: false });
    w.pickup('ammo', '9mm', -2.0, 0.05, -29.4, { amount: 21 });
    w.pickup('weapon', 'shotgun', -3.8, 0.05, -29.6, { ammo: 15 });
    w.pickup('ammo', 'shell', -4.4, 0.05, -23.4, { amount: 15 });
    w.lamp(-3.6, 3.12, -27.6, { color: 0xffe2b8, intensity: 20, dist: 12, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 2.9 });
    // chart room (north of radio)
    crateStack(w, -4.9, -35.0, 0, [[0, 0, 0], [0, 0, 1.1]]);
    w.box(-2.4, 0, -34.4, 1.4, 0.8, 0.7, 'metalDark');
    w.pickup('armor', 'armor', -5.0, 0.05, -37.6, { amount: 50 });
    w.pickup('ammo', 'rifle', -2.2, 0.05, -38.8, { amount: 30 });
    w.lamp(-3.6, 3.12, -36.4, { color: 0xd8e6ff, intensity: 15, dist: 11, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 2.9, flicker: true });
    // wheelhouse
    w.box(3.5, 0, -38.95, 3.2, 1.0, 0.75, 'metalDark');
    w.box(3.5, 1.0, -38.98, 2.6, 0.42, 0.05, 'screen', { solid: false, cast: false });
    for (const sx of [2.2, 3.5, 4.8]) w.box(sx, 1.3, -39.08, 0.46, 0.3, 0.05, 'screen', { solid: false, cast: false });
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 18), getMat('woodDark')); wheel.position.set(2.4, 1.22, -38.4); w.root.add(wheel);
    w.box(2.4, 0.5, -38.4, 0.14, 1.0, 0.14, 'metalDark', { solid: false });
    w.box(4.0, 0, -30.6, 2.0, 0.84, 1.1, 'woodDark'); w.box(4.0, 0.84, -30.6, 0.9, 0.02, 0.6, 'white', { solid: false, cast: false });
    w.box(5.3, 0, -33.4, 0.9, 1.1, 1.8, 'panel'); w.box(4.84, 1.15, -33.4, 0.04, 0.4, 1.2, 'screen', { solid: false, cast: false });
    w.pickup('ammo', '9mm', 5.2, 0.05, -25.4, { amount: 21 });
    w.pickup('medkit', 'medkit', 1.9, 0.05, -24.0, { amount: 30 });
    w.lamp(3.4, 3.12, -36.2, { color: 0xfff0d8, intensity: 18, dist: 13, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 2.9 });
    w.lamp(3.4, 3.12, -26.8, { color: 0xfff0d8, intensity: 15, dist: 12, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 2.9 });
    w.box(5.7, 2.68, -21.78, 0.36, 0.5, 0.1, 'metalDark', { solid: false });
    const alarmHouse = w.alarm('alarm-house', 5.7, 2.68, -21.72, 'z+');
    w.box(2.2, 3.02, -21.9, 0.14, 0.3, 0.14, 'metalDark', { solid: false });
    const cam2 = w.camera('cam2', 2.2, 3.02, -21.9, 0, { sweep: 0.65, range: 15 });

    // ---------- foredeck (z -44..-40) & comms array (B) ----------
    w.box(-3.4, 0, -42.4, 1.8, 0.9, 1.4, 'rust'); w.box(-3.4, 0.9, -42.4, 1.9, 0.1, 1.5, 'metalDark', { solid: false });
    w.box(-5.9, 0, -41.4, 1.1, 1.0, 1.1, 'crate'); w.box(-5.9, 1.0, -41.4, 1.0, 0.9, 1.0, 'crate');
    w.pickup('ammo', 'rifle', -6.2, 0.05, -42.9, { amount: 30 });
    const BX = 3.0, BZ = -42.3;
    w.box(BX, 0, BZ, 1.8, 0.5, 1.8, 'metalDark');
    const arrayPole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 3.9, 10), getMat('metal')); arrayPole.position.set(BX, 2.45, BZ); arrayPole.castShadow = true; w.root.add(arrayPole);
    w.box(BX, 1.2, BZ, 2.3, 0.16, 0.16, 'metal', { solid: false });
    const arrayPanel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 0.16), getMat('panel')); arrayPanel.position.set(BX, 3.05, BZ + 0.25); arrayPanel.rotation.x = -0.22; arrayPanel.castShadow = true; w.root.add(arrayPanel);
    const arrayLed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 0.05), getMat('alarmRed')); arrayLed.position.set(BX, 3.78, BZ + 0.12); w.root.add(arrayLed);
    for (const dx of [-0.8, 0, 0.8]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6), getMat('metalDark')); rod.position.set(BX + dx, 4.3, BZ + 0.1); w.root.add(rod); }
    const arrayDish = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.2, 0.3, 14), getMat('metal')); arrayDish.position.set(BX - 1.25, 2.85, BZ); arrayDish.rotation.z = Math.PI / 2; w.root.add(arrayDish);
    const arrayHits = [arrayPanel];
    const array = w.shootable(arrayPanel, { kind: 'array', id: 'commsarray', pos: [BX, 2.9, BZ], radius: 1.7, hp: 130, label: 'Comms array' });
    let arrayDead = false;
    array.onDestroy = (game) => {
      arrayDead = true; arrayPanel.visible = false; arrayLed.visible = false; arrayDish.visible = false; arrayPole.rotation.z = 0.3; arrayPole.position.x += 0.4; arrayPole.position.y -= 0.35;
      game.fx.explosion(new THREE.Vector3(BX, 2.8, BZ), { radius: 3.6, damage: 55, source: 'tank' });
      game.fx.smoke(new THREE.Vector3(BX, 2.6, BZ), 5, { size: 1.0, rise: 1.0, spread: 0.8, life: 2.6, alpha: 0.5, color: 0x22262a });
      game.hud.toast('Comms array destroyed', 'item');
      if (game.obj('B')?.state === 'active') game.completeObjective('B');
    };
    w.onUpdate((dt, t) => { if (!arrayDead) arrayLed.material.emissiveIntensity = Math.sin(t * 5) > 0 ? 1.3 : 0.25; });
    lampPost(w, -6.2, -40.8, 0, { color: 0xffc27a, intensity: 16, dist: 13, h: 4.4 });

    // ---------- enemies ----------
    const E = (type, x, z, opts = {}) => w.game.spawnEnemy({ type, x, z, y: opts.y ?? 0, group: 'ship', ...opts });
    E('guard', 0, 46.8, { patrol: [[1.6, 47.6], [-1.8, 48.2]] });
    E('guard', 0, 38.4, { patrol: [[0.2, 39.4], [-2.6, 33.0], [0.2, 29.0]] });
    E('guard', -3.4, 28.6, { patrol: [[-3.6, 28.8], [-3.2, 21.4]] });
    E('guard', 1.9, 41.6, { yaw: Math.PI, stationary: true });
    E('officer', 2.4, 36.6, { patrol: [[2.6, 36.8], [-3.4, 39.2], [2.8, 31.6]], alarm: alarmHouse, alarmRunner: true, weapon: 'dd44' });
    E('guard', -2.9, 15.4, { patrol: [[-2.9, 15.6], [-2.4, 2.8]] });
    E('guard', 2.4, 2.0, { patrol: [[2.4, 2.2], [2.4, 14.8]] });
    E('heavy', 0.4, 4.6, { yaw: Math.PI, stationary: true, weapon: 'zmg', hp: 200, name: 'Crate guard' });
    E('guard', -2.8, -8.0, { patrol: [[-2.8, -7.8], [-2.6, -17.4]] });
    E('guard', 2.9, -16.0, { patrol: [[2.8, -15.8], [2.4, -7.0]] });
    E('officer', 1.8, 19.4, { patrol: [[1.8, 19.6], [-2.2, 13.8], [-2.6, 21.2]], alarm: alarmCrate, alarmRunner: true, weapon: 'dd44' });
    E('guard', 0, -24.8, { patrol: [[0.1, -24.8], [0.0, -38.6]] });
    E('guard', -3.4, -28.8, { yaw: Math.PI, stationary: true });
    E('guard', -3.4, -36.2, { patrol: [[-3.6, -36.0], [-4.4, -38.4]] });
    E('officer', 3.2, -36.4, { yaw: 0, stationary: true, weapon: 'dd44', name: 'Watch officer' });
    E('guard', -1.8, -40.9, { patrol: [[-1.8, -40.9], [1.2, -40.9]] });
    E('guard', 0.8, -41.4, { yaw: 0.4, stationary: true });
    if (D >= 1) {
      E('officer', 0, -19.4, { yaw: 0, stationary: true, weapon: 'dd44' });
      E('officer', 5.2, -29.2, { patrol: [[5.2, -29.2], [2.2, -27.0]], weapon: 'dd44' });
      E('shotgunner', -1.7, -31.2, { patrol: [[-1.7, -31.2], [-1.7, -23.4]], weapon: 'shotgun' });
      E('shotgunner', -1.8, -42.8, { patrol: [[-1.8, -42.6], [-4.4, -41.2]], weapon: 'shotgun' });
      E('heavy', 3.0, 30.6, { patrol: [[3.0, 30.6], [2.2, 33.2]], weapon: 'zmg', hp: 195, name: 'Deck heavy' });
    }
    if (D >= 2) {
      E('heavy', 4.4, -34.9, { yaw: 0, stationary: true, weapon: 'zmg', hp: 205, name: 'Bridge heavy' });
      E('guard', -2.8, 36.8, { patrol: [[-2.8, 36.8], [-2.4, 31.6]], dropGun: 'kf7' });
      E('officer', 3.4, 33.6, { patrol: [[3.2, 33.4], [2.2, 27.2]], weapon: 'dd44' });
      E('sniper', 0.8, 43.2, { yaw: Math.PI, stationary: true, sightRange: 30, name: 'Stern marksman' });
    }
    w.reinforcementWaves = [
      [{ type: 'guard', x: -3.0, z: 39.2, y: 0, yaw: Math.PI, group: 'ship' }, { type: 'guard', x: -4.0, z: 39.9, y: 0, yaw: Math.PI, group: 'ship' }, { type: 'guard', x: -2.0, z: 38.6, y: 0, yaw: Math.PI, group: 'ship' }],
      [{ type: 'guard', x: -4.2, z: 39.0, y: 0, yaw: Math.PI, group: 'ship' }, { type: 'officer', x: -3.2, z: 39.8, y: 0, yaw: Math.PI, group: 'ship', weapon: 'dd44' }, { type: 'heavy', x: -2.4, z: 39.2, y: 0, yaw: Math.PI, group: 'ship', weapon: 'zmg' }],
    ];

    // ---------- waypoints ----------
    w.waypoint(AX, AZ, 'CRATE', () => g.obj('A')?.state === 'active', 'obj', 'crate');
    w.waypoint(BX, BZ, 'ARRAY', () => g.obj('B')?.state === 'active' && array.alive, 'obj', 'array');
    w.waypoint(-4.6, -27.7, 'RADIO', () => g.obj('C')?.state === 'active', 'obj', 'radio');
    w.waypoint(4.4, 41.5, 'LAUNCH', () => g.obj('D')?.state === 'active' && g.allOtherDone('D'), 'exit', 'launch');
    w.waypoint(4.4, 41.5, 'LAUNCH', () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), 'info', 'launch-wait');

    g.hooks.onCameraDestroyed = (game) => { game.hud.toast('Camera disabled', 'item'); };

    // ---------- spawn / intro ----------
    // Insertion is the south end of the pier behind the cargo stack.
    w.spawnPoint = { x: -0.45, y: 0.05, z: 50.35, yaw: -0.7 };
    w.introCam = { from: [7.5, 7.6, 58], to: [1.5, 3.4, 52.5], lookFrom: [0, 2.4, 20], look: [0, 2.2, 6], dur: 3.4 };
  },
};
