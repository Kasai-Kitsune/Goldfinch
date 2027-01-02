// MISSION 08 — CONTROL. GOLDFINCH launch control centre, beneath Isla Ceniza, 2001.
import * as THREE from 'three';
import { getMat } from '../engine/textures.js';
import { crateStack, computer, beacon } from './common.js';

export default {
  id: 'control', code: '08 / III', act: 3, actLabel: 'Act III — Isla Ceniza · 2001',
  name: 'LAUNCH CONTROL', location: 'Ceniza Sub-level 4 · GOLDFINCH Launch Centre', date: '14 March 2001 · 07:05',
  music: 'control', surface: 'metal',
  briefM: `Behind the temple wall, the Spanish built a magazine. MERIDIAN rebuilt it as a satellite control centre. GOLDFINCH is armed here — by a man named Colonel Barros, who commands the launch crew and carries the only launch key that isn't already in Voss's pocket.<br><br>The old reactor gallery is still live: a magma channel runs under the hub and the cooling pumps keep the launch systems from cooking themselves. The data vault is north of the hub. So is Barros, in the control room with the big board. Take his key, break what you can, and leave by the service tram.`,
  briefQ: `FN 57 and an Adler K4, with the door decoder and covert modem. From the entry corridor you come out onto the reactor gallery — stay on the bridge, the magma channel is not a rumour. The cooling hall is west, the data vault and control room are north, and the tram dock is off the north corridor.<br><br>On Case Officer clearance, destroy both coolant pumps in the cooling hall — they are pressurised and will go up. On Deep Cover, the data vault mainframe also needs the covert modem. Colonel Barros is heavily armoured and carries a Velox PDW: use cover, or something explosive. The service tram leaves only when the job is done.`,
  tips: [
    'Cross the magma channel on the central bridge. The cooling hall door is on the west side of the hub, north wall.',
    'Destroy both coolant pumps in the cooling hall (west of the hub). Keep clear of the blast.',
    'The north corridor door leads to the data vault (modem terminal on the north wall) and the control room.',
    'Colonel Barros is in the control room. He drops the launch key when he falls — pick it up.',
    'The tram dock is off the east side of the north corridor. The tram leaves when every objective is complete.'
  ],
  objectives: [
    { id: 'A', text: 'Take the launch key from Col. Barros', diff: 0 },
    { id: 'B', text: 'Destroy the coolant pumps', diff: 1 },
    { id: 'C', text: 'Install covert modem', diff: 2 },
    { id: 'D', text: 'Escape by the service tram', diff: 0 },
  ],
  loadout: (d) => ({
    weapons: [{ id: 'pp7s', clip: 7, reserve: 35 }, { id: 'd5k', clip: 30, reserve: 120 }],
    items: [{ id: 'decoder', count: 1 }, ...(d >= 2 ? [{ id: 'modem', count: 1 }] : []), ...(d >= 1 ? [{ id: 'grenade', count: 2 }, { id: 'mine', count: 2 }] : [])],
  }),

  build(w) {
    const g = w.game, D = g.difficulty;
    // ---------- volcanic interior mood ----------
    w.sky({ top: '#06070a', horizon: '#1a1010', bottom: '#06070a', fog: '#140d0c', fogNear: 20, fogFar: 90, sunIntensity: 0, hemiSky: 0x9a8a86, hemiGround: 0x3a241e, hemiIntensity: 0.72, ambient: [0x40302c, 0.42] });

    // ---------- base slab & surface overlays ----------
    w.ext(-27, -36, 27, 51, -0.5, 0, 'concreteDark');
    const fl = (x1, z1, x2, z2, mat) => w.ext(x1, z1, x2, z2, -0.06, 0.025, mat, { solid: false, cast: false });
    fl(-2, 40, 2, 50.2, 'concreteDark'); fl(-24, 12, 24, 40, 'concreteDark'); fl(-24, -34, -6, 12, 'concreteDark'); fl(-6, -16, 8, 12, 'tile'); fl(-6, -34, 8, -16, 'labFloor'); fl(8, -34, 24, -12, 'tile'); fl(8, 0, 15, 10, 'concreteDark');

    // ---------- entry corridor (x -2..2, z 40..50) ----------
    w.wallZ(40, 50.2, -2, 0, 3.4, 'panel', [], 0.4); w.wallZ(40, 50.2, 2, 0, 3.4, 'panel', [], 0.4);
    w.wallX(-2, 2, 50.2, 0, 3.4, 'concreteDark', [], 0.4);
    w.ceil(-2.2, 40, 2.2, 50.4, 3.4, 'concreteDark');
    for (const px of [-1.78, 1.78]) { w.box(px, 2.86, 45.1, 0.2, 0.2, 9.6, 'metalDark', { solid: false }); w.box(px, 2.52, 45.1, 0.14, 0.14, 9.6, 'rust', { solid: false }); }
    w.sign('SUBNIVEL 4 — CENTRO DE LANZAMIENTO GOLDFINCH', 0, 2.62, 50.0, 3.2, 0.44, Math.PI, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f', size: 38 });
    w.lamp(0, 3.38, 47.2, { color: 0xffd8a8, intensity: 12, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 3.0, flicker: true });
    w.lamp(0, 3.38, 43.0, { color: 0xd8e6ff, intensity: 12, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 3.0 });
    w.ext(-1.8, 41.2, 1.8, 41.5, 0, 0.03, 'hazard', { solid: false, cast: false });
    // supply stack in the entry corridor hides the insertion point from the gallery and the hub
    crateStack(w, -0.8, 47.6, 0, [[0, 0, 0], [0, 1.1, 0]]);
    w.crate(1.4, 48.6, 0, { size: 0.9, drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    w.pickup('ammo', '9mm', -1.4, 0.05, 44.2, { amount: 21 });
    w.door({ id: 'ctl-hub', x: 0, z: 40, y: 0, w: 3.0, h: 3.0, axis: 'x', mat: 'metalDark', name: 'Reactor gallery door', double: true, window: true });
    w.sign('GALERÍA DEL REACTOR', 3.6, 3.3, 39.77, 3.2, 0.42, Math.PI, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0' });

    // ---------- reactor gallery / hub (x -24..24, z 12..40, h 6) ----------
    w.wallX(-24, 24, 40, 0, 6.0, 'concreteDark', [{ at: 0, w: 3.0, h: 3.0 }], 0.4);
    w.wallX(-24, 24, 12, 0, 6.0, 'concreteDark', [{ at: -15, w: 2.4, h: 2.8 }, { at: 1, w: 2.6, h: 3.0 }], 0.4);
    w.wallZ(12, 40, -24, 0, 6.0, 'concreteDark', [], 0.4); w.wallZ(12, 40, 24, 0, 6.0, 'concreteDark', [], 0.4);
    w.ceil(-24.2, 11.8, 24.2, 40.2, 6.0, 'concreteDark');
    const doorCoolS = w.door({ id: 'ctl-coolS', x: -15, z: 12, y: 0, w: 2.4, h: 2.8, axis: 'x', mat: 'metalDark', name: 'Cooling hall door', double: true, unlocked: true });
    const doorNorth = w.door({ id: 'ctl-north', x: 1, z: 12, y: 0, w: 2.6, h: 3.0, axis: 'x', mat: 'metalDark', name: 'North corridor door', double: true, window: true });
    w.sign('CONTROL · DATOS · TRANVÍA', 6.2, 3.2, 12.24, 3.4, 0.4, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.sign('SALA DE ENFRIAMIENTO', -19.6, 3.2, 12.24, 3.4, 0.4, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    // magma channel + bridge
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff6a1e });
    const lava = new THREE.Mesh(new THREE.BoxGeometry(48, 0.1, 2.8), lavaMat); lava.position.set(0, 0.0, 25.5); w.root.add(lava);
    w.onUpdate((dt, t) => { lavaMat.color.setHSL(0.045 + Math.sin(t * 1.3) * 0.012, 1.0, 0.48 + Math.sin(t * 2.1) * 0.05); });
    w.ext(-24, 23.6, -2.6, 24.1, 0, 0.6, 'metalDark'); w.ext(2.6, 23.6, 24, 24.1, 0, 0.6, 'metalDark');
    w.ext(-24, 26.9, -2.6, 27.4, 0, 0.6, 'metalDark'); w.ext(2.6, 26.9, 24, 27.4, 0, 0.6, 'metalDark');
    w.ext(-9, 23.6, -2.6, 24.1, 0.6, 0.63, 'hazard', { solid: false, cast: false }); w.ext(2.6, 23.6, 9, 24.1, 0.6, 0.63, 'hazard', { solid: false, cast: false });
    w.ext(-9, 26.9, -2.6, 27.4, 0.6, 0.63, 'hazard', { solid: false, cast: false }); w.ext(2.6, 26.9, 9, 27.4, 0.6, 0.63, 'hazard', { solid: false, cast: false });
    w.ext(-2.6, 23.4, 2.6, 27.6, 0.0, 0.09, 'metal', { solid: false, cast: false });
    w.ext(-2.6, 23.4, -2.46, 27.6, 0.09, 1.05, 'metalDark', { solid: false }); w.ext(2.46, 23.4, 2.6, 27.6, 0.09, 1.05, 'metalDark', { solid: false });
    w.ext(-2.6, 23.4, 2.6, 23.54, 0.09, 1.05, 'metalDark', { solid: false }); w.ext(-2.6, 27.46, 2.6, 27.6, 0.09, 1.05, 'metalDark', { solid: false });
    w.lamp(-14, 1.6, 25.5, { color: 0xff7a2a, intensity: 20, dist: 16, fixture: 'none', lightY: 1.2 });
    w.lamp(14, 1.6, 25.5, { color: 0xff7a2a, intensity: 20, dist: 16, fixture: 'none', lightY: 1.2 });
    w.lamp(0, 1.4, 25.0, { color: 0xff8c3a, intensity: 9, dist: 9, fixture: 'none', lightY: 1.0 });
    // reactor pillars
    for (const [px, pz] of [[-14, 18.5], [14, 18.5], [-14, 32.5], [14, 32.5]]) {
      w.box(px, 0, pz, 2.8, 6.0, 2.8, 'metalDark');
      w.box(px, 0.4, pz, 2.9, 0.5, 2.9, 'hazard', { solid: false, cast: false });
      for (const dx of [-1.38, 1.38]) { w.box(px + dx, 2.6, pz, 0.06, 2.6, 0.7, 'screen', { solid: false, cast: false }); w.box(px, 2.6, pz + dx, 0.7, 2.6, 0.06, 'screen', { solid: false, cast: false }); }
      w.box(px, 5.98, pz, 3.4, 0.5, 3.4, 'metalDark', { solid: false });
    }
    w.lamp(-14, 5.6, 31.0, { color: 0x6fe0d2, intensity: 22, dist: 18, fixture: 'none', lightY: 5.2 });
    w.lamp(14, 5.6, 31.0, { color: 0x6fe0d2, intensity: 22, dist: 18, fixture: 'none', lightY: 5.2 });
    w.lamp(-14, 5.6, 20.0, { color: 0x6fe0d2, intensity: 20, dist: 17, fixture: 'none', lightY: 5.2 });
    w.lamp(14, 5.6, 20.0, { color: 0x6fe0d2, intensity: 20, dist: 17, fixture: 'none', lightY: 5.2 });
    w.lamp(0, 5.8, 36.0, { color: 0xd6e6ff, intensity: 18, dist: 16, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 5.4 });
    w.lamp(0, 5.8, 15.4, { color: 0xd6e6ff, intensity: 16, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 5.4 });
    crateStack(w, 5.6, 37.0, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    crateStack(w, -6.6, 14.9, 0, [[0, 0, 0], [0, 0, 1.1]]);
    w.crate(19.0, 14.6, 0, { size: 1.05, drop: { kind: 'armor', id: 'armor', amount: 50 } });
    w.barrel(-19.4, 15.2, 0); w.barrel(-20.2, 15.8, 0); w.barrel(8.6, 38.4, 0);
    w.pickup('medkit', 'medkit', -19.8, 0.05, 37.4, { amount: 30 });
    w.pickup('armor', 'armor', 19.8, 0.05, 37.4, { amount: 50 });
    w.pickup('weapon', 'autoshot', 20.8, 0.05, -33.0, { ammo: 15 });
    w.pickup('ammo', 'shell', 19.4, 0.05, -33.0, { amount: 15 });
    w.pickup('ammo', 'rifle', -19.6, 0.05, 20.6, { amount: 30 });
    w.pickup('ammo', '9mm', 19.6, 0.05, 20.6, { amount: 21 });
    w.box(7.2, 2.74, 12.24, 0.36, 0.5, 0.1, 'metalDark', { solid: false });
    const alarm1 = w.alarm('alarm1', 7.2, 2.74, 12.3, 'z+');

    // ---------- cooling hall (x -24..-6, z -34..12, h 5.5) ----------
    w.wallZ(-34, 12, -24, 0, 5.5, 'concreteDark', [], 0.4);
    w.wallX(-24, -6, -34, 0, 5.5, 'concreteDark', [], 0.4);
    w.wallZ(-34, 12, -6, 0, 5.5, 'concreteDark', [{ at: -8, w: 2.0, h: 2.6 }], 0.3);
    w.ceil(-24.2, -34.2, -6, 11.8, 5.5, 'concreteDark');
    w.box(-15, 2.9, -34.0 + 0.22, 0.36, 0.5, 0.1, 'metalDark', { solid: false });
    // pipes along walls
    for (const yy of [3.6, 4.1]) { w.box(-23.6, yy, -11, 0.26, 0.26, 44.4, 'metal', { solid: false }); w.box(-15, yy, -33.6, 17.2, 0.26, 0.26, 'metal', { solid: false }); }
    w.box(-15.0, 0.9, -33.2, 0.5, 0.5, 0.5, 'rust', { solid: false });
    // coolant pumps (B)
    const pumps = [];
    const makePump = (id, x, z, yaw = 0) => {
      const root = new THREE.Group(); root.position.set(x, 0, z); w.root.add(root);
      const part = (sw, sh, sd, mat, px, py, pz, parent = root) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), getMat(mat)); m.position.set(px, py, pz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
      part(2.4, 0.5, 2.4, 'metalDark', 0, 0.25, 0);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 1.5, 16), getMat('metal')); drum.position.set(0, 1.25, 0); drum.castShadow = true; root.add(drum);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.07, 8, 20), getMat('redMetal')); band.rotation.x = Math.PI / 2; band.position.set(0, 1.5, 0); root.add(band);
      part(0.4, 0.4, 2.0, 'rust', 0.95, 0.95, -0.2); part(1.6, 0.16, 0.16, 'redMetal', 0, 2.14, 1.0);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 16), getMat('redMetal')); wheel.position.set(1.2, 0.8, 1.16); root.add(wheel);
      part(0.3, 0.5, 0.06, 'hazard', 0, 1.15, 0.92);
      const prop = w.shootable(drum, { kind: 'pump', id, pos: [x, 1.3, z], radius: 1.45, hp: 85, label: 'Coolant pump' });
      prop.onDestroy = (game) => {
        drum.visible = false; band.visible = false; wheel.visible = false;
        root.rotation.z = 0.12;
        const left = pumps.filter((p) => p.prop.alive).length;
        game.fx.explosion(new THREE.Vector3(x, 1.4, z), { radius: 4.2, damage: 80, source: 'tank' });
        game.fx.smoke(new THREE.Vector3(x, 1.8, z), 6, { size: 1.2, rise: 1.6, spread: 0.9, life: 3.2, alpha: 0.55, color: 0xd8e2e6 });
        game.hud.toast(`Coolant pump destroyed — ${left} remaining`, 'item');
        if (game.obj('B')?.state === 'active' && pumps.every((p) => !p.prop.alive)) game.completeObjective('B');
      };
      pumps.push({ prop, x, z });
    };
    makePump('pump1', -17.4, 2.6);
    makePump('pump2', -10.6, -10.4);
    w.ext(-20.4, 0.6, -14.4, 4.6, 0, 0.035, 'water', { solid: false, cast: false, receive: false });
    w.ext(-13.2, -12.6, -8.0, -8.2, 0, 0.035, 'water', { solid: false, cast: false, receive: false });
    w.sign('BOMBAS DE REFRIGERANTE — PRESIÓN', -17.4, 3.2, 6.0, 3.2, 0.4, 0, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0', size: 40 });
    w.box(-17.4, 0, 6.1, 0.14, 3.0, 0.14, 'metalDark', { solid: false }); w.box(-15.3, 0, 6.1, 0.14, 3.0, 0.14, 'metalDark', { solid: false });
    crateStack(w, -8.6, 8.0, 0, [[0, 0, 0], [0, 0, 1.1]]);
    w.crate(-21.2, -19.4, 0, { size: 1.0, drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    w.pickup('medkit', 'medkit', -21.4, 0.05, -28.4, { amount: 30 });
    w.pickup('ammo', 'rifle', -20.6, 0.05, -12.4, { amount: 30 });
    w.pickup('armor', 'armor', -7.3, 0.05, 10.2, { amount: 50 });
    w.lamp(-15.6, 5.42, 3.0, { color: 0xbfe0ff, intensity: 22, dist: 17, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 5.0 });
    w.lamp(-15.6, 5.42, -26.0, { color: 0xbfe0ff, intensity: 20, dist: 17, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 5.0 });
    w.lamp(-15.6, 5.42, -13.0, { color: 0xbfe0ff, intensity: 16, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.0, fd: 0.34, lightY: 5.0, flicker: true });
    w.box(-23.74, 2.6, -6.0, 0.1, 0.5, 0.36, 'metalDark', { solid: false });
    const alarm2 = w.alarm('alarm2', -23.66, 2.6, -6.0, 'x+');

    // ---------- north corridor (x -6..8, z -16..12, h 3.6) ----------
    w.wallZ(-16, 12, -6, 0, 3.6, 'concreteDark', [{ at: -8, w: 2.0, h: 2.6 }], 0.3);
    w.wallZ(-16, 12, 8, 0, 3.6, 'concreteDark', [{ at: -14, w: 1.8, h: 2.6 }, { at: 5, w: 1.8, h: 2.6 }], 0.3);
    w.wallX(-6, 8, -16, 0, 3.6, 'concreteDark', [{ at: 1, w: 2.2, h: 2.8 }], 0.3);
    w.ceil(-6, -16.2, 8, 12, 3.6, 'concreteDark');
    const doorCool = w.door({ id: 'ctl-cool', x: -6, z: -8, y: 0, w: 2.0, h: 2.6, axis: 'z', mat: 'metalDark', name: 'Cooling hall door' });
    const doorCtl = w.door({ id: 'ctl-control', x: 8, z: -14, y: 0, w: 1.8, h: 2.6, axis: 'z', mat: 'metalDark', name: 'Control room door', window: true });
    const doorVault = w.door({ id: 'ctl-vault', x: 1, z: -16, y: 0, w: 2.2, h: 2.8, axis: 'x', mat: 'metalDark', name: 'Data vault door', window: true });
    const doorDock = w.door({ id: 'ctl-dock', x: 8, z: 5, y: 0, w: 1.8, h: 2.6, axis: 'z', mat: 'metalDark', name: 'Tram dock door' });
    w.sign('CONTROL ROOM', 7.78, 2.95, -14, 2.2, 0.36, -Math.PI / 2, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0' });
    w.sign('DATA VAULT', 1, 3.05, -15.78, 2.2, 0.36, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.sign('COOLING', -5.78, 2.95, -8, 1.7, 0.34, Math.PI / 2, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.sign('TRAM DOCK', 7.78, 2.95, 5, 1.8, 0.34, -Math.PI / 2, { bg: '#12331f', fg: '#b9f5c6', border: '#3f9b5e' });
    w.ext(-5.8, 11.2, 7.8, 11.5, 0, 0.03, 'hazard', { solid: false, cast: false });
    crateStack(w, -4.9, 9.6, 0, [[0, 0, 0]]);
    w.pickup('ammo', '9mm', 6.8, 0.05, 9.8, { amount: 21 });
    w.lamp(1, 3.52, 7.2, { color: 0xd8e6ff, intensity: 14, dist: 12, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.28, lightY: 3.2 });
    w.lamp(1, 3.52, -1.4, { color: 0xd8e6ff, intensity: 14, dist: 12, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.28, lightY: 3.2 });
    w.lamp(1, 3.52, -11.4, { color: 0xd8e6ff, intensity: 13, dist: 12, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.28, lightY: 3.2, flicker: true });
    w.box(5.6, 3.34, -8.0, 0.14, 0.4, 0.14, 'metalDark', { solid: false });
    const cam1 = w.camera('cam1', 5.6, 3.34, -8.0, 0.45, { sweep: 0.6, range: 14 });

    // ---------- data vault (x -6..8, z -34..-16, h 4.8) ----------
    w.wallZ(-34, -16, -6, 0, 4.8, 'concreteDark', [], 0.4);
    w.wallZ(-34, -16, 8, 0, 4.8, 'concreteDark', [], 0.4);
    w.wallX(-6, 8, -34, 0, 4.8, 'concreteDark', [], 0.4);
    w.ceil(-6.2, -34.2, 8.2, -16.2, 4.8, 'concreteDark');
    w.box(-4.6, 0, -24.6, 1.2, 2.7, 9.0, 'panel');
    w.box(6.6, 0, -24.6, 1.2, 2.7, 9.0, 'panel');
    for (let k = 0; k < 9; k++) { w.box(-3.98, 0.9 + (k % 3) * 0.55, -28.4 + k * 0.95, 0.05, 0.14, 0.5, k % 3 === 0 ? 'lamp' : 'screen', { solid: false, cast: false }); w.box(5.98, 0.9 + (k % 3) * 0.55, -28.4 + k * 0.95, 0.05, 0.14, 0.5, k % 4 === 1 ? 'alarmRed' : 'screen', { solid: false, cast: false }); }
    w.box(1, 0, -33.0, 5.4, 3.0, 0.8, 'metalDark');
    for (let k = 0; k < 3; k++) w.box(-0.6 + k * 1.6, 1.75, -32.58, 1.2, 0.7, 0.04, 'screen', { solid: false, cast: false });
    w.box(1, 0.86, -32.5, 5.2, 0.1, 0.18, 'metal', { solid: false, cast: false });
    for (let k = 0; k < 6; k++) w.box(-0.9 + k * 0.38, 1.25 - 0.02, -32.56, 0.22, 0.05, 0.04, k % 2 ? 'lamp' : 'alarmRed', { solid: false, cast: false });
    const modemT = w.target('modem', 1, 1.55, -32.3, () => { g.completeObjective('C'); }, { label: 'Mainframe' });
    w.interact({ pos: [1, 1.3, -32.0], radius: 2.4, hold: 1.2, prompt: 'Install covert modem', enabled: () => g.obj('C')?.state === 'active' && !modemT.done, use: (game) => game.useModem(modemT) });
    w.box(1.0, 0, -31.2, 2.2, 0.84, 0.9, 'metalDark'); w.box(0.5, 1.02, -31.3, 0.5, 0.34, 0.06, 'screen', { solid: false, cast: false }); w.box(1.5, 1.02, -31.3, 0.5, 0.34, 0.06, 'screen', { solid: false, cast: false });
    crateStack(w, 5.2, -18.0, 0, [[0, 0, 0]]);
    w.barrel(-5.2, -17.2, 0);
    w.pickup('armor', 'armor', 5.2, 0.05, -30.0, { amount: 50 });
    w.pickup('medkit', 'medkit', -3.2, 0.05, -30.8, { amount: 30 });
    w.lamp(-1.6, 4.72, -22.4, { color: 0xbfe0ff, intensity: 20, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.34, lightY: 4.3 });
    w.lamp(3.6, 4.72, -28.6, { color: 0xbfe0ff, intensity: 18, dist: 14, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.34, lightY: 4.3 });
    w.box(0.6, 4.45, -17.0, 0.14, 0.4, 0.14, 'metalDark', { solid: false });
    const cam2 = w.camera('cam2', 0.6, 4.45, -16.9, 0, { sweep: 0.6, range: 15 });

    // ---------- control room (x 8..24, z -34..-12, h 5.2) ----------
    w.wallZ(-34, -12, 8, 0, 5.2, 'concreteDark', [{ at: -14, w: 1.8, h: 2.6 }], 0.3);
    w.wallZ(-34, -12, 24, 0, 5.2, 'concreteDark', [], 0.4);
    w.wallX(8, 24, -34, 0, 5.2, 'concreteDark', [], 0.4);
    w.wallX(8, 24, -12, 0, 5.2, 'concreteDark', [], 0.4);
    w.ceil(8, -34.2, 24.2, -11.8, 5.2, 'concreteDark');
    // big board on the south wall
    w.ext(9.2, -11.86, 22.8, -11.6, 1.7, 4.7, 'black', { solid: false, cast: false });
    w.ext(9.6, -11.56, 22.4, -11.48, 2.0, 4.4, 'screen', { solid: false, cast: false, receive: false });
    w.sign('GOLDFINCH — ESTADO DE LANZAMIENTO', 16, 4.95, -11.7, 6.4, 0.5, Math.PI, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f', emissive: true });
    w.lamp(16, 3.6, -14.4, { color: 0x7fd8e4, intensity: 9, dist: 12, fixture: 'none', lightY: 3.2 });
    // consoles in two rows
    const consoleRow = (zs) => {
      for (const cx of [11.6, 15.2, 18.8]) {
        w.box(cx, 0, zs, 1.9, 0.86, 0.8, 'metalDark');
        w.box(cx, 1.06, zs + 0.2, 1.5, 0.44, 0.06, 'screen', { solid: false, cast: false });
        w.box(cx, 0.98, zs - 0.1, 1.7, 0.08, 0.5, 'panel', { solid: false, cast: false });
        for (let k = 0; k < 4; k++) w.box(cx - 0.5 + k * 0.33, 1.03, zs - 0.1, 0.12, 0.03, 0.1, k % 2 ? 'lamp' : 'alarmRed', { solid: false, cast: false });
        w.box(cx + 0.2, 0.25, zs - 0.62, 0.45, 0.5, 0.45, 'black', { solid: false });
      }
    };
    consoleRow(-26.6); consoleRow(-19.8);
    w.box(21.8, 0, -22.6, 1.2, 1.0, 3.6, 'panel'); w.box(21.18, 1.15, -22.6, 0.05, 0.5, 2.6, 'screen', { solid: false, cast: false });
    w.box(16, 0, -31.4, 3.6, 0.9, 1.0, 'metalDark'); w.box(16, 1.2, -31.6, 2.6, 0.6, 0.06, 'screen', { solid: false, cast: false });
    crateStack(w, 9.4, -19.0, 0, [[0, 0, 0], [0, 0, 1.1]]);
    w.pickup('armor', 'armor', 22.6, 0.05, -13.0, { amount: 50 });
    w.pickup('medkit', 'medkit', 9.4, 0.05, -32.8, { amount: 30 });
    w.pickup('ammo', 'rifle', 22.8, 0.05, -32.6, { amount: 30 });
    w.pickup('ammo', '9mm', 9.4, 0.05, -23.6, { amount: 21 });
    w.lamp(12.0, 5.12, -23.0, { color: 0xdce8ff, intensity: 20, dist: 16, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.34, lightY: 4.7 });
    w.lamp(20.0, 5.12, -23.0, { color: 0xdce8ff, intensity: 20, dist: 16, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.34, lightY: 4.7 });
    w.lamp(16.0, 5.12, -30.0, { color: 0xffd8a8, intensity: 14, dist: 13, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.34, lightY: 4.7 });
    w.lamp(21.2, 5.12, -32.4, { color: 0xffe0b8, intensity: 15, dist: 13, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.8, fd: 0.3, lightY: 4.7 });
    w.box(23.72, 3.0, -16.6, 0.1, 0.5, 0.36, 'metalDark', { solid: false });
    const alarm3 = w.alarm('alarm3', 23.64, 3.0, -16.6, 'x-');

    // ---------- tram dock (x 8..15, z 0..10, h 4.2) ----------
    w.wallX(8, 15, 0, 0, 4.2, 'metalDark', [], 0.3); w.wallX(8, 15, 10, 0, 4.2, 'metalDark', [], 0.3);
    w.wallZ(0, 10, 15, 0, 4.2, 'metalDark', [{ at: 5, w: 3.4, h: 3.2 }], 0.3);
    w.ceil(8, 0, 15.2, 10, 4.2, 'concreteDark');
    w.ext(15.2, 2.6, 27, 3.0, 0, 4.4, 'black'); w.ext(15.2, 7.0, 27, 7.4, 0, 4.4, 'black');
    w.ext(15.2, 3.0, 27, 7.0, 4.0, 4.5, 'black');
    w.ext(26.4, 2.6, 27, 7.4, 0, 4.4, 'black');
    w.ext(15, 3.0, 26.4, 7.0, -0.06, 0.03, 'concreteDark', { solid: false, cast: false });
    w.ext(9, 4.15, 26, 4.3, 0.03, 0.07, 'metal', { solid: false, cast: false }); w.ext(9, 5.7, 26, 5.85, 0.03, 0.07, 'metal', { solid: false, cast: false });
    w.ext(8.3, 2.4, 9.6, 2.8, 0, 0.03, 'hazard', { solid: false, cast: false }); w.ext(8.3, 7.2, 9.6, 7.6, 0, 0.03, 'hazard', { solid: false, cast: false });
    // tram car
    w.box(11.6, 0, 5, 3.0, 2.7, 6.4, 'metal');
    w.box(11.6, 0.9, 5, 3.08, 0.42, 6.48, 'yellow', { solid: false, cast: false });
    w.box(10.08, 1.72, 5, 0.05, 0.8, 4.6, 'glass', { solid: false, cast: false });
    w.box(13.12, 1.72, 5, 0.05, 0.8, 4.6, 'glass', { solid: false, cast: false });
    w.box(10.06, 2.26, 5, 0.06, 0.1, 4.6, 'lamp', { solid: false, cast: false });
    w.box(10.05, 0.24, 5, 0.1, 0.3, 6.2, 'metalDark', { solid: false, cast: false });
    w.sign('TRANVÍA DE SERVICIO', 11.6, 2.42, 8.22, 2.2, 0.3, 0, { bg: '#12331f', fg: '#b9f5c6', border: '#3f9b5e' });
    beacon(w, 12.9, 2.9, 1.9, 0xffd24a); beacon(w, 10.3, 2.9, 1.9, 0xffd24a);
    w.lamp(9.4, 4.12, 5.0, { color: 0xffe0b0, intensity: 18, dist: 13, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.8, fd: 0.3, lightY: 3.7 });
    w.interact({
      pos: [9.2, 1.3, 5.0], radius: 2.6, hold: 1.5, prompt: 'Take the service tram',
      enabled: () => g.obj('D')?.state === 'active' && g.allOtherDone('D'),
      use: (game) => {
        game.completeObjective('D', true); game.player.frozen = true;
        game.audio.sfx('gate'); game.audio.sfx('door', { delay: 0.15 });
        game.hud.flashBanner('SERVICE TRAM', 'Out of the mountain', 'info');
        w.timer(1.0, () => game.completeMission());
      },
    });
    w.interact({ pos: [9.2, 1.3, 5.0], radius: 2.6, hold: 0, prompt: 'Service tram — finish your objectives first', enabled: () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), use: (game) => { game.audio.sfx('locked'); game.hud.toast('The tram is not cleared to depart', 'warn'); } });

    // ---------- enemies ----------
    const E = (type, x, z, opts = {}) => g.spawnEnemy({ type, x, z, y: opts.y ?? 0, group: 'ctl', ...opts });
    E('guard', 3.2, 31.8, { patrol: [[3.2, 32.2], [3.0, 36.6]] });
    E('guard', 4.2, 35.6, { patrol: [[4.4, 35.8], [-5.6, 36.6], [-3.2, 31.2]] });
    E('guard', -8.4, 30.4, { patrol: [[-8.6, 30.6], [-3.6, 31.4], [-1.2, 36.2]] });
    E('guard', 0.2, 21.6, { patrol: [[0.2, 21.6], [0.2, 14.6]] });
    E('guard', -5.4, 15.6, { patrol: [[-5.6, 15.8], [6.2, 16.2]] });
    E('officer', 8.4, 33.0, { patrol: [[8.6, 33.2], [16.4, 36.6]], alarm: alarm1, alarmRunner: true, weapon: 'dd44' });
    E('guard', -16.4, 8.6, { patrol: [[-16.6, 8.8], [-9.6, 6.0], [-9.4, -5.0], [-15.8, -7.0], [-20.4, -14.4]] });
    E('guard', -8.6, -22.4, { patrol: [[-8.8, -22.2], [-19.4, -24.4], [-10.6, -31.4]] });
    E('guard', -20.2, -29.0, { yaw: Math.PI / 2, stationary: true });
    E('guard', -19.4, -2.0, { patrol: [[-19.6, -2.2], [-11.8, -16.4], [-20.4, -18.4]] });
    E('guard', 2.4, 9.2, { patrol: [[2.2, 9.4], [-3.6, 8.6], [4.4, 2.4], [4.2, -11.6]] });
    E('guard', -2.6, -3.4, { patrol: [[-2.8, -3.2], [5.4, -4.4], [-4.2, 5.0]] });
    E('guard', -2.2, -22.4, { patrol: [[-2.4, -22.2], [-2.2, -29.4]] });
    E('guard', 3.6, -27.0, { patrol: [[3.8, -27.2], [3.2, -20.4]] });
    E('scientist', 2.6, -18.6, { yaw: 0.6 });
    E('officer', 15.2, -20.6, { yaw: Math.PI, stationary: true, weapon: 'dd44' });
    E('guard', 23.1, -22.4, { patrol: [[23.1, -21.4], [23.1, -29.6]] });
    E('guard', 11.4, -16.2, { patrol: [[11.6, -16.2], [19.2, -16.0]] });
    const barros = g.spawnEnemy({ type: 'boss', x: 16.0, z: -16.4, y: 0, yaw: Math.PI, group: 'ctl', tag: 'barros', name: 'Col. Barros', bark: ['This is a restricted level, Crow!', 'You will not touch my reactor!', 'MERIDIAN pays better than the Crown.'], patrol: [[16.2, -16.6], [12.6, -16.0], [19.6, -17.2]] });
    if (D >= 1) {
      E('heavy', -15.4, -18.4, { patrol: [[-15.6, -18.2], [-8.4, -14.4]], weapon: 'zmg', hp: 200, name: 'Cooling heavy' });
      E('officer', 4.6, -30.0, { yaw: 0, stationary: true, weapon: 'dd44' });
      E('heavy', 18.8, -27.4, { yaw: Math.PI, stationary: true, weapon: 'zmg', hp: 205, name: 'Bridge heavy' });
      E('merc', -12.0, 16.0, { patrol: [[-11.8, 16.2], [-17.4, 16.6]], dropGun: 'kf7' });
    }
    if (D >= 2) {
      E('officer', -13.4, -2.6, { patrol: [[-13.6, -2.4], [-14.6, -16.4], [-20.4, -8.4]], alarm: alarm2, alarmRunner: true, weapon: 'dd44' });
      E('shotgunner', 1.4, 1.6, { patrol: [[1.2, 1.8], [1.0, -7.4]], weapon: 'shotgun' });
      E('heavy', 18.4, -30.6, { yaw: Math.PI, stationary: true, weapon: 'zmg', hp: 210, name: 'Control heavy' });
      E('sniper', -20.4, 22.6, { yaw: 0.5, stationary: true, sightRange: 30, name: 'Gallery marksman' });
    }
    w.reinforcementWaves = [
      [{ type: 'guard', x: -1.0, z: 41.2, y: 0, yaw: Math.PI, group: 'ctl' }, { type: 'guard', x: 1.0, z: 41.2, y: 0, yaw: Math.PI, group: 'ctl' }, { type: 'guard', x: 0, z: 40.9, y: 0, yaw: Math.PI, group: 'ctl' }],
      [{ type: 'guard', x: -1.1, z: 41.0, y: 0, yaw: Math.PI, group: 'ctl' }, { type: 'officer', x: 0.6, z: 41.4, y: 0, yaw: Math.PI, group: 'ctl', weapon: 'dd44' }, { type: 'heavy', x: -0.4, z: 41.3, y: 0, yaw: Math.PI, group: 'ctl', weapon: 'zmg' }],
    ];

    // ---------- hooks: Barros drops the launch key ----------
    let keyDropped = false;
    g.hooks.onEnemyKilled = (game, e) => {
      if (e.tag === 'barros' && !keyDropped) {
        keyDropped = true;
        // The key falls where Barros does, on whatever floor he was standing on. If he died
        // against a console or in a doorway, step it out to the nearest patch of clear floor
        // so it can always be reached and picked up.
        let kx = e.pos.x, kz = e.pos.z; const ky = e.pos.y + 0.86;
        const blocked = (x, z) => !!w.aabbOverlap(x, e.pos.y + 0.1, z, 0.42, 1.7);
        if (blocked(kx, kz)) {
          let found = false;
          for (let rr = 0.5; rr <= 3.5 && !found; rr += 0.5) {
            for (let a = 0; a < 12 && !found; a++) {
              const nx = e.pos.x + Math.cos(a * Math.PI / 6) * rr, nz = e.pos.z + Math.sin(a * Math.PI / 6) * rr;
              if (!blocked(nx, nz)) { kx = nx; kz = nz; found = true; }
            }
          }
        }
        w.pickup('key', 'launchkey', kx, ky, kz, { label: 'Launch key', color: 0xffd24a });
        w.waypoint(kx, kz, 'KEY', () => game.obj('A')?.state === 'active' && !game.player.keys.launchkey, 'obj', 'key-wp');
        game.hud.toast('Barros is down — he dropped the launch key', 'item');
      }
    };
    w.onUpdate(() => { if (g.obj('A')?.state === 'active' && g.player.keys.launchkey) { g.completeObjective('A'); w.clearWaypoint('key-wp'); } });

    // ---------- waypoints ----------
    w.waypoint(16.0, -16.4, 'BARROS', () => g.obj('A')?.state === 'active' && barros.alive && !keyDropped, 'obj', 'barros');
    w.waypoint(-17.4, 2.6, 'PUMP', () => g.obj('B')?.state === 'active' && pumps[0].prop.alive, 'obj', 'pump1');
    w.waypoint(-10.6, -10.4, 'PUMP', () => g.obj('B')?.state === 'active' && pumps[1].prop.alive, 'obj', 'pump2');
    w.waypoint(1, -30.6, 'VAULT', () => g.obj('C')?.state === 'active', 'obj', 'vault');
    w.waypoint(9.2, 5.0, 'TRAM', () => g.obj('D')?.state === 'active' && g.allOtherDone('D'), 'exit', 'tram');
    w.waypoint(9.2, 5.0, 'TRAM', () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), 'info', 'tram-wait');
    g.hooks.onCameraDestroyed = (game) => { game.hud.toast('Camera disabled', 'item'); };

    // ---------- spawn / intro ----------
    // Insertion is the south-west corner of the entry corridor behind the crate stack.
    w.spawnPoint = { x: -0.9, y: 0.05, z: 49.2, yaw: -0.42 };
    w.introCam = { from: [0, 2.6, 50.0], to: [0.45, 2.05, 48.6], lookFrom: [0, 2.0, 40], look: [0, 2.0, 34], dur: 2.8 };
  },
};
