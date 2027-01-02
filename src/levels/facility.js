// MISSION 02 — FACILITY. Byeloye Chemical Plant No. 7, Arkhangelsk, USSR, 1986.
import * as THREE from 'three';
import { getMat } from '../engine/textures.js';
import { cliff, mountains, snowFX, crateStack, computer, hostage, beacon, railing, truck, rock } from './common.js';

export default {
  id: 'facility', code: '02 / I', act: 1, actLabel: 'Act I — Arkhangelsk, USSR · 1986',
  name: 'COLD STORAGE', location: 'Byeloye Chemical Plant No. 7 · Arkhangelsk, USSR', date: '12 March 1986 · 06:15',
  music: 'facility', surface: 'metal',
  briefM: `The dam gave us a door. Beneath it, Plant No. 7 refines a nerve agent the Kremlin calls <em>Sneg</em> — snow. Two pressurised agent tanks sit in the main laboratory and a night shift is still on the floor.<br><br>Go in through the north service yard and work down: entry corridor, reception hall, then the laboratory. Zero the agent stocks before anyone knows the plant has visitors. Dr. Volkov, the chief chemist, is being held in a cell off the lab. Langley wants him alive and talking if you can manage it.`,
  briefQ: `The silenced FN 57 for the yard. The security office off the reception hall uses an electronic lock — the door decoder in your kit will open it, and the lab keycard is inside. On Deep Cover clearance, the control room computer behind the lab window must receive the covert modem before you leave, so Technical Services can pull the production ledgers.<br><br>The agent tanks are pressurised. One good burst each, from a distance. Do not stand next to them when they go.`,
  tips: [
    'Security office: face the lock with the door decoder selected and fire, or press [F] beside it with the decoder in your kit.',
    'The lab keycard is on a rack inside the security office.',
    'Dr. Volkov is in the cell at the back-right of the laboratory. Do not shoot him.',
    'The ventilation shaft on the east wall of the lab is the way out. It unlocks when your objectives are done.',
    'Shoot both agent tanks from across the room — their blast will kill you at close range.'
  ],
  objectives: [
    { id: 'A', text: 'Sabotage both agent tanks', diff: 0 },
    { id: 'B', text: 'Free Dr. Volkov', diff: 1 },
    { id: 'C', text: 'Install covert modem', diff: 2 },
    { id: 'D', text: 'Escape through ventilation shaft', diff: 0 },
  ],
  loadout: (d) => ({
    weapons: [{ id: 'pp7s', clip: 7, reserve: 35 }],
    items: [{ id: 'decoder', count: 1 }, ...(d >= 2 ? [{ id: 'modem', count: 1 }] : []), ...(d >= 1 ? [{ id: 'grenade', count: 2 }] : [])],
  }),

  build(w) {
    const g = w.game, D = g.difficulty;
    // ---------- sky & light ----------
    w.sky({
      top: '#0b1b33', horizon: '#8d7f92', bottom: '#141a24', fog: '#7a8496', fogNear: 18, fogFar: 120,
      sunColor: 0xbcd0f0, sunIntensity: 1.2, sunPos: [-30, 30, 30], shadowSize: 30, shadowFocus: [0, 0, 40],
      hemiSky: 0xaac0e0, hemiGround: 0x40464e, hemiIntensity: 0.98, sunSprite: false,
    });
    mountains(w, [[-80, -120, 70, 60], [70, -130, 80, 72], [0, -150, 90, 80]]);
    snowFX(w, { count: 500, area: [36, 16, 24], center: [0, 0, 40], speed: 1.5, size: 0.15 });

    // ---------- exterior yard ----------
    w.floor(-9, 36, 9, 47, 0, 'snow');
    w.box(0, 0, 41.5, 5.2, 0.05, 10.6, 'asphalt', { solid: false, cast: false });
    cliff(w, -13, 36, -9.2, 47, 0, 9, { seed: 21 });
    cliff(w, 9.2, 36, 13, 47, 0, 9, { seed: 22 });
    cliff(w, -13, 47, 13, 51, 0, 8, { seed: 23 });
    crateStack(w, -6.6, 40.5, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    crateStack(w, 6.4, 38.5, 0, [[0, 0, 0], [0, 0, 1.15]]);
    w.crate(6.4, 40.8, 0, { size: 1.1, drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    w.pickup('ammo', '9mm', 7.9, 0.05, 42.6, { amount: 21 });
    truck(w, -4.4, 43.6, 0, { mat: 'navy', ry: 0, len: 5.6 });
    // spawn cover: a snow-capped boulder splits the south-east corner of the yard from the guards
    rock(w, 4.0, 42.2, 0, 2.5, {});
    w.box(-1.8, 0, 45.2, 0.16, 4.6, 0.16, 'metalDark', { solid: false });
    w.box(1.8, 0, 45.2, 0.16, 4.6, 0.16, 'metalDark', { solid: false });
    w.ext(-2.2, 45.0, 2.2, 45.4, 4.6, 4.8, 'metalDark', { solid: false });
    w.sign('BYELOYE CHEMICAL PLANT No. 7 — AUTHORISED STAFF ONLY', 0, 4.15, 45.42, 3.8, 0.42, 0, { bg: '#22303f', fg: '#e9ddc2', border: '#d9a93f' });
    w.lamp(0, 4.62, 43.8, { color: 0xffd9a8, intensity: 16, dist: 14, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.3, lightY: 4.2 });
    beacon(w, -2.1, 4.85, 45.2); beacon(w, 2.1, 4.85, 45.2);

    // facility front wall at z=36 with entrance
    w.ext(-13, 35.6, -1.7, 36.4, 0, 6.4, 'concreteDark');
    w.ext(1.7, 35.6, 13, 36.4, 0, 6.4, 'concreteDark');
    w.ext(-1.7, 35.6, 1.7, 36.4, 3.3, 6.4, 'concreteDark');
    w.ext(-13, 35.5, 13, 35.56, 3.0, 3.25, 'hazard', { solid: false, cast: false });
    w.sign('BLOCK A — PROCESSING', 0, 3.68, 35.58, 2.9, 0.42, Math.PI, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.ext(-2.6, 35.2, 2.6, 36.8, 3.3, 3.5, 'metalDark', { solid: false });
    w.box(0, 3.42, 35.15, 5.2, 0.12, 0.12, 'lamp', { solid: false, cast: false });
    const doorEntry = w.door({ id: 'fac-entry', x: 0, z: 36, y: 0, w: 3.4, h: 3.3, axis: 'x', mat: 'metalDark', name: 'Plant entrance', double: true, window: false });

    // ---------- interior base floor & ceilings ----------
    w.ext(-20, -17.4, 16, 36, -0.4, 0, 'concrete');
    w.ext(-2.5, 22, 2.5, 35.6, -0.1, 0.02, 'labFloor', { solid: false, cast: false });
    w.ext(-12, 10, 12, 22, -0.1, 0.02, 'tile', { solid: false, cast: false });
    w.ext(-15, -17, 15, 10, -0.1, 0.02, 'labFloor', { solid: false, cast: false });
    w.ext(-19, 13, -12, 21, -0.1, 0.02, 'tile', { solid: false, cast: false });

    // corridor
    w.wallZ(22, 35.6, -2.5, 0, 4.4, 'panel', [{ at: 30, w: 1.5, h: 2.4 }], 0.4);
    w.wallZ(22, 35.6, 2.5, 0, 4.4, 'panel', [], 0.4);
    w.ceil(-2.7, 22, 2.7, 35.6, 4.4, 'concreteDark');
    w.sign('LABORATORY →', 2.75, 2.75, 27.5, 2.0, 0.34, -Math.PI / 2, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18' });
    w.lamp(0, 4.38, 32, { color: 0xdfe9ff, intensity: 11, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.28, lightY: 4.0 });
    w.lamp(0, 4.38, 25.5, { color: 0xdfe9ff, intensity: 11, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.28, lightY: 4.0 });
    w.crate(-1.6, 35.0, 0, { size: 0.9, drop: { kind: 'ammo', id: '9mm', amount: 21 } });
    w.crate(1.7, 33.6, 0, { size: 0.9 });
    w.pickup('medkit', 'medkit', 1.7, 0.05, 31.6, { amount: 25 });

    // storage room (west of corridor)
    w.wallZ(26, 35.6, -8.6, 0, 4.4, 'concrete', [], 0.4);
    w.wallX(-8.6, -2.5, 26, 0, 4.4, 'concrete', [], 0.4);
    w.ceil(-8.8, 26, -2.3, 35.8, 4.4, 'concreteDark');
    w.door({ id: 'fac-store', x: -2.5, z: 30, y: 0, w: 1.5, h: 2.4, axis: 'z', mat: 'metalDark', name: 'Storage door', window: true });
    w.sign('STORES', -2.75, 2.72, 30, 1.2, 0.32, -Math.PI / 2, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18' });
    crateStack(w, -6.8, 34.2, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    crateStack(w, -7.2, 28.2, 0, [[0, 0, 0], [0, 0, 1.15], [1.15, 0, 0.55]]);
    w.crate(-5.0, 27.4, 0, { size: 1.0, drop: { kind: 'medkit', id: 'medkit', amount: 25 } });
    w.lamp(-5.5, 4.38, 31, { color: 0xffe0b0, intensity: 10, dist: 9, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.26, lightY: 4.0 });
    w.pickup('weapon', 'kf7', -7.6, 0.05, 31.2, { ammo: 60 });
    w.barrel(-4.2, 34.8, 0); w.barrel(-3.4, 35.0, 0);

    // ---------- reception hall (x -12..12, z 10..22) ----------
    w.wallX(-12, 12, 22, 0, 4.6, 'panel', [{ at: 0, w: 5.0, h: 3.4 }], 0.4);
    w.wallZ(10, 22, 12, 0, 4.6, 'panel', [], 0.4);
    w.wallZ(10, 22, -12, 0, 4.6, 'panel', [{ at: 17, w: 1.6, h: 2.4 }], 0.4);
    w.wallX(-12, 12, 10, 0, 4.6, 'panel', [{ at: 0, w: 3.0, h: 3.2 }], 0.4);
    w.ceil(-12.2, 9.8, 12.2, 22.2, 4.6, 'concreteDark');
    const doorLab = w.door({ id: 'fac-lab', x: 0, z: 10, y: 0, w: 3.0, h: 3.2, axis: 'x', mat: 'metalDark', name: 'Laboratory door', locked: true, key: 'labcard', double: true, window: true });
    w.sign('MAIN LABORATORY — BIOHAZARD LEVEL 3', 0, 3.72, 10.22, 3.4, 0.42, 0, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0' });
    w.sign('RECEPTION', -4.2, 2.9, 21.77, 2.2, 0.4, Math.PI, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    // columns
    for (const [cx, cz] of [[-6, 13.2], [6, 13.2], [-6, 19], [6, 19]]) w.box(cx, 0, cz, 0.8, 4.6, 0.8, 'concreteDark');
    // reception desk
    w.box(-4, 0, 19.4, 4.6, 1.05, 0.9, 'woodDark');
    w.box(-4, 1.05, 19.5, 0.7, 0.42, 0.5, 'metalDark', { solid: false });
    w.box(-4, 1.5, 19.34, 0.56, 0.3, 0.04, 'screen', { solid: false, cast: false });
    w.sign('PLANT No. 7', -4, 2.2, 21.76, 3.0, 0.5, Math.PI, { bg: '#22303f', fg: '#e9ddc2', border: '#d9a93f', tw: 512 });
    crateStack(w, 8.4, 20.2, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    crateStack(w, -9.4, 13.2, 0, [[0, 0, 0], [0, 0, 1.15]]);
    w.crate(9.6, 12.2, 0, { size: 1.1, drop: { kind: 'armor', id: 'armor', amount: 50 } });
    w.barrel(10.6, 21.0, 0); w.barrel(10.7, 20.1, 0);
    w.ext(2.8, 15.4, 5.6, 16.1, 0, 0.95, 'panel', {});
    w.ext(-5.6, 11.0, -2.8, 11.6, 0, 0.95, 'panel', {});
    w.lamp(-5.5, 4.58, 16, { color: 0xffe3ba, intensity: 17, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.34, lightY: 4.15 });
    w.lamp(5.5, 4.58, 16, { color: 0xffe3ba, intensity: 17, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.34, lightY: 4.15 });
    const alarm1 = w.alarm('alarm1', 11.72, 2.35, 14.5, 'x-');
    const cam1 = w.camera('cam1', 0, 4.1, 12.2, 0, { sweep: 0.7, range: 17 });
    w.pickup('ammo', '9mm', 3.9, 0.98, 15.75, { amount: 21 });

    // ---------- security office (x -19..-12, z 13..21) ----------
    w.wallZ(13, 21, -19, 0, 4.0, 'concrete', [], 0.4);
    w.wallX(-19, -12, 13, 0, 4.0, 'concrete', [], 0.4);
    w.wallX(-19, -12, 21, 0, 4.0, 'concrete', [], 0.4);
    w.ceil(-19.2, 12.8, -11.8, 21.2, 4.0, 'concreteDark');
    const secDoor = w.door({ id: 'fac-sec', x: -12, z: 17, y: 0, w: 1.6, h: 2.4, axis: 'z', mat: 'metalDark', name: 'Security office door', locked: true, decoder: true });
    w.sign('SECURITY', -11.77, 2.75, 17, 1.7, 0.34, Math.PI / 2, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18' });
    computer(w, -18.2, 19.6, 0, Math.PI / 2, { w: 1.3, h: 1.8 });
    computer(w, -18.2, 17.4, 0, Math.PI / 2, { w: 1.3, h: 1.8 });
    w.box(-15.6, 0, 19.8, 2.2, 0.8, 0.9, 'metalDark');
    w.lamp(-15.6, 3.92, 17.6, { color: 0xcfe2ff, intensity: 11, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.28, lightY: 3.55 });
    w.box(-16.25, 0.8, 19.8, 0.7, 0.12, 0.5, 'metalDark', { solid: false }); // card tray, kept inside the desk top
    w.pickup('key', 'labcard', -16.25, 0.98, 19.8, { label: 'Lab keycard', color: 0x5fd0ff });
    w.pickup('armor', 'armor', -17.3, 0.05, 15.2, { amount: 50 });
    w.pickup('weapon', 'dd44', -13.4, 0.05, 19.4, { ammo: 24 });
    w.pickup('ammo', '9mm', -13.4, 0.05, 14.0, { amount: 21 });

    // ---------- main laboratory (x -15..15, z -17..10) ----------
    w.wallZ(-17, 10, -15, 0, 4.6, 'panel', [], 0.4);
    w.wallZ(-17, 10, 15, 0, 4.6, 'panel', [], 0.4);
    w.wallX(-15, 15, -17, 0, 4.6, 'panel', [], 0.4);
    w.ceil(-15.2, -17.2, 15.2, 9.8, 4.6, 'concreteDark');
    w.ext(-15, 9.8, -12, 10.2, 0, 4.6, 'panel');
    w.ext(12, 9.8, 15, 10.2, 0, 4.6, 'panel');
    // control room (NW): x -15..-4, z -17..-10
    w.wallZ(-17, -10, -4, 0, 4.2, 'panel', [{ at: -13.4, w: 1.6, h: 2.4 }], 0.3);
    w.wallX(-15, -4, -10, 0, 4.2, 'panel', [{ at: -9.2, w: 4.6, h: 2.3 }], 0.3);
    w.ext(-11.5, -10.15, -6.9, -9.85, 0, 1.1, 'panel');
    w.glass(-11.5, -10, -6.9, -10, 1.1, 1.2);
    w.ceil(-15, -17, -4, -10, 4.2, 'concreteDark');
    w.ext(-15, -17, -4, -10, -0.1, 0.025, 'tile', { solid: false, cast: false });
    w.door({ id: 'fac-ctrl', x: -4, z: -13.4, y: 0, w: 1.6, h: 2.4, axis: 'z', mat: 'metalDark', name: 'Control room door', window: true });
    w.sign('CONTROL', -3.82, 2.72, -13.4, 1.5, 0.32, Math.PI / 2, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18' });
    computer(w, -13.4, -16.3, 0, 0, { w: 1.5, h: 2.0 });
    const comp2 = computer(w, -11.4, -16.3, 0, 0, { w: 1.5, h: 2.0 });
    computer(w, -9.4, -16.3, 0, 0, { w: 1.5, h: 2.0 });
    w.box(-11.4, 0, -14.6, 3.2, 0.8, 1.0, 'metalDark');
    w.box(-11.4, 0.8, -14.6, 0.9, 0.3, 0.6, 'metalDark', { solid: false });
    w.lamp(-9.5, 4.12, -13.4, { color: 0xbfe6d6, intensity: 13, dist: 11, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.28, lightY: 3.75 });
    w.pickup('ammo', '9mm', -13.2, 0.86, -14.6, { amount: 21 });
    w.pickup('medkit', 'medkit', -6.0, 0.05, -15.6, { amount: 30 });
    w.pickup('weapon', 'magnum', 9.1, 0.98, 6.7, { ammo: 24 });
    const modemT = w.target('modem', -11.4, 1.5, -15.3, () => { g.completeObjective('C'); }, { label: 'Control room mainframe' });
    w.interact({ pos: [-11.4, 1.3, -15.1], radius: 2.4, hold: 1.2, prompt: 'Install covert modem', enabled: () => g.obj('C')?.state === 'active' && !modemT.done, use: (game) => game.useModem(modemT) });
    // holding cell (NE): x 5..11, z -17..-12, open doorway at x 7.3..8.7
    w.wallX(5, 11, -12, 0, 4.2, 'panel', [{ at: 8, w: 1.5, h: 2.4 }], 0.3);
    w.wallZ(-17, -12, 5, 0, 4.2, 'panel', [], 0.3);
    w.wallZ(-17, -12, 11, 0, 4.2, 'panel', [], 0.3);
    w.ceil(5, -17, 11, -12, 4.2, 'concreteDark');
    w.ext(5, -17, 11, -12, -0.1, 0.025, 'concreteWhite', { solid: false, cast: false });
    w.sign('HOLDING', 8, 2.72, -11.8, 1.7, 0.34, 0, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18' });
    w.box(6.2, 0, -15.8, 1.0, 0.45, 2.0, 'metalDark');
    w.box(6.2, 0.45, -15.8, 0.9, 0.12, 1.8, 'white', { solid: false });
    w.lamp(8, 4.12, -14.5, { color: 0xffd9a0, intensity: 7, dist: 8, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.5, fd: 0.24, lightY: 3.8 });
    const volkov = hostage(w, 8.6, -14.6, { x: 8.0, z: -5.0 }, { yaw: Math.PI / 2, name: 'Dr. Volkov', group: 'fac' });
    // benches & lab clutter
    for (const [bx, bz] of [[-3.6, 4.2], [-3.6, -2.6], [3.6, 4.6], [3.6, -2.2]]) {
      w.box(bx, 0, bz, 3.0, 0.86, 1.3, 'metal');
      w.box(bx, 0.86, bz, 3.1, 0.06, 1.4, 'labFloor', { solid: false });
      for (let k = 0; k < 3; k++) w.box(bx - 0.9 + k * 0.9, 0.92, bz + (k % 2 ? 0.2 : -0.2), 0.22, 0.34, 0.22, 'glass', { solid: false, cast: false });
    }
    // agent tanks (A)
    const tank1 = w.tank('tank1', -10.6, 3.2, 0, { hp: 55 });
    const tank2 = w.tank('tank2', -10.6, -3.8, 0, { hp: 55 });
    w.sign('BIOHAZARD — AGENT STOCK', -14.78, 2.5, 0, 3.0, 0.4, Math.PI / 2, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0' });
    w.ext(-14.6, -6.8, -8.2, -0.2, 0, 0.06, 'hazard', { solid: false, cast: false });
    // ventilation exit (D) on east wall
    w.box(14.7, 0.25, -4.2, 0.35, 1.8, 1.8, 'metalDark', { solid: false });
    w.ext(14.86, -5.25, 14.95, -5.05, 0, 2.2, 'hazard', { solid: false, cast: false });
    w.ext(14.86, -3.35, 14.95, -3.15, 0, 2.2, 'hazard', { solid: false, cast: false });
    w.ext(14.86, -5.25, 14.95, -3.15, 2.05, 2.25, 'hazard', { solid: false, cast: false });
    w.sign('VENTILATION ACCESS 4B — EMERGENCY EXIT', 14.76, 2.6, -4.2, 3.2, 0.4, -Math.PI / 2, { bg: '#1d5a3a', fg: '#eaf5e6', border: '#e2d8b8' });
    // lab clutter
    w.ext(8.2, 6.4, 10.0, 7.06, 0, 0.95, 'panel', {});
    crateStack(w, 12.6, 8.0, 0, [[0, 0, 0], [0, 0, 1.15]]);
    w.crate(12.4, 4.4, 0, { size: 1.1, drop: { kind: 'medkit', id: 'medkit', amount: 30 } });
    w.barrel(13.6, -8.6, 0); w.barrel(12.5, -9.3, 0);
    w.pickup('armor', 'armor', 13.2, 0.05, -13.2, { amount: 50 });
    w.pickup('ammo', 'rifle', 11.2, 0.05, 6.2, { amount: 30 });
    w.pickup('ammo', '9mm', -13.6, 0.05, -8.4, { amount: 21 });
    w.lamp(-7.5, 4.58, 3.5, { color: 0xdcebff, intensity: 17, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.34, lightY: 4.15 });
    w.lamp(7.5, 4.58, 3.5, { color: 0xdcebff, intensity: 17, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.34, lightY: 4.15 });
    w.lamp(0, 4.58, -8.0, { color: 0xdcebff, intensity: 17, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.34, lightY: 4.15 });
    const alarm2 = w.alarm('alarm2', -14.72, 2.35, 6.5, 'x+');
    const cam2 = w.camera('cam2', 0, 4.2, 8.9, Math.PI, { sweep: 0.7, range: 16 });

    // ---------- enemies ----------
    const E = (type, x, z, opts = {}) => w.game.spawnEnemy({ type, x, z, y: opts.y ?? 0, group: 'fac', ...opts });
    E('guard', -1.4, 40.6, { patrol: [[-1.4, 41.0], [-1.6, 37.6]] });
    E('guard', 2.2, 38.6, { yaw: Math.PI, stationary: true });
    E('guard', 0, 32.4, { patrol: [[0.2, 33.6], [-0.4, 24.6]] });
    E('guard', 0.4, 23.4, { yaw: Math.PI, stationary: true });
    E('guard', -6.0, 31.6, { patrol: [[-6.0, 32.6], [-4.4, 30.4]], dropGun: 'kf7' });
    E('guard', -7.2, 17.0, { patrol: [[-7.6, 20.2], [7.2, 20.2], [8.2, 12.2], [-8.0, 12.2]] });
    E('guard', 9.2, 18.6, { patrol: [[8.4, 17.4], [8.0, 12.6]] });
    E('officer', 9.0, 16.6, { patrol: [[8.6, 16.4], [3.6, 13.6]], alarm: alarm1, alarmRunner: true, weapon: 'dd44' });
    E('guard', -14.6, 18.6, { yaw: -Math.PI / 2, stationary: true, weapon: 'dd44', dropGun: 'dd44' });
    E('guard', -3.4, 1.2, { patrol: [[-6.2, 1.0], [-0.8, -6.2], [-6.2, -8.2]] });
    E('guard', 2.4, -5.4, { patrol: [[2.2, -8.2], [10.8, -7.6], [11.6, 1.6]] });
    E('guard', 8.4, 2.2, { patrol: [[8.2, 3.8], [1.2, 1.4]] });
    E('guard', 8.0, -10.2, { patrol: [[8.0, -10.4], [3.4, -8.6]] });
    E('guard', 12.6, 1.4, { stationary: true, yaw: -Math.PI / 2 });
    E('scientist', -4.6, 6.2, { yaw: Math.PI });
    E('scientist', 4.8, -5.0, { yaw: -Math.PI / 2 });
    E('scientist', -7.2, -6.6, { yaw: Math.PI / 2 });
    E('officer', -8.8, -14.2, { yaw: Math.PI, stationary: true, weapon: 'dd44' });
    E('guard', -13.0, -11.6, { stationary: true, yaw: Math.PI });
    if (D >= 1) {
      E('shotgunner', 0.0, 12.4, { patrol: [[0.0, 13.0], [7.6, 12.4], [8.2, 15.4]] });
      E('guard', -12.8, -8.2, { patrol: [[-12.8, -8.4], [-6.2, -8.4]] });
      E('heavy', 6.2, -8.4, { patrol: [[6.4, -8.6], [0.6, -4.6], [10.6, -5.4]], weapon: 'zmg', hp: 190 });
    }
    if (D >= 2) {
      E('guard', 3.6, 21.0, { yaw: Math.PI, stationary: true });
      E('guard', -6.0, -14.2, { patrol: [[-6.0, -14.4], [-5.6, -11.6]] });
      E('officer', 8.8, -8.6, { patrol: [[8.6, -9.0], [11.0, -11.0]], weapon: 'dd44' });
    }
    w.reinforcementWaves = [
      [{ type: 'guard', x: -7.6, z: 37.4, y: 0, yaw: -2.1, group: 'fac' }, { type: 'guard', x: -8.2, z: 38.3, y: 0, yaw: -2.1, group: 'fac' }, { type: 'guard', x: -7.0, z: 38.0, y: 0, yaw: -2.1, group: 'fac' }],
      [{ type: 'guard', x: -8.2, z: 37.2, y: 0, yaw: -2.1, group: 'fac' }, { type: 'officer', x: -7.4, z: 38.2, y: 0, yaw: -2.1, group: 'fac', weapon: 'dd44' }, { type: 'guard', x: -6.6, z: 37.4, y: 0, yaw: -2.1, group: 'fac' }],
    ];

    // ---------- exit gate for vent (interact) ----------
    const exitIt = w.interact({ pos: [14.1, 1.1, -4.2], radius: 2.3, hold: 1.4, prompt: 'Climb into ventilation shaft', enabled: () => g.obj('D')?.state === 'active' && g.allOtherDone('D'), use: (game) => { game.completeObjective('D', true); game.player.frozen = true; game.audio.sfx('door'); game.hud.flashBanner('EXTRACTION', 'Into the ventilation shaft', 'info'); w.timer(0.6, () => game.completeMission()); } });
    w.waypoint(-10.6, 3.2, 'TANK', () => g.obj('A')?.state === 'active' && tank1.alive, 'obj', 'tank1');
    w.waypoint(-10.6, -3.8, 'TANK', () => g.obj('A')?.state === 'active' && tank2.alive, 'obj', 'tank2');
    w.waypoint(8, -14.5, 'VOLKOV', () => g.obj('B')?.state === 'active' && volkov.alive && volkov.state === 'bound', 'obj', 'volkov');
    w.waypoint(-11.4, -15.2, 'CONTROL', () => g.obj('C')?.state === 'active', 'obj', 'modem');
    w.waypoint(0, 10.6, 'LAB DOOR', () => g.obj('D')?.state === 'active' && doorLab.locked, 'info', 'labdoor');
    w.waypoint(-11.8, 17, 'SECURITY', () => g.obj('D')?.state === 'active' && secDoor.locked, 'info', 'sec');
    w.waypoint(13.6, -4.2, 'EXIT', () => g.obj('D')?.state === 'active' && g.allOtherDone('D'), 'exit', 'vent');

    // ---------- hooks ----------
    let tanksDead = 0;
    g.hooks.onTankDestroyed = (game, prop) => {
      tanksDead++; game.hud.toast(`Agent tank destroyed — ${tanksDead}/2`, 'item');
      if (tanksDead >= 2 && game.obj('A')?.state === 'active') game.completeObjective('A');
    };
    g.hooks.onHostageFreed = (game) => { if (game.obj('B')?.state === 'active') game.completeObjective('B'); };
    g.hooks.onCivilianKilled = (game, e) => { if (e.hostage && game.obj('B')?.state === 'active') game.failObjective('B', 'Dr. Volkov was killed.'); };
    g.hooks.onCameraDestroyed = (game, prop) => { game.hud.toast('Camera disabled', 'item'); };

    // ---------- spawn / intro ----------
    // Insertion is the south-east corner of the yard behind the boulder, off the corridor axis so
    // the guards at the entrance and in the reception corridor cannot see the spawn point.
    w.spawnPoint = { x: 7.6, y: 0.05, z: 45.5, yaw: 0.12 };
    w.introCam = { from: [6.8, 8.6, 46.6], to: [1.5, 2.8, 42.5], lookFrom: [-1.0, 4.6, 38], look: [0, 2.4, 32], dur: 3.4 };
  },
};
