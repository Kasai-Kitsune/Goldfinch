// MISSION 04 — SURFACE. Zarya Ground Station, Siberia, 1997.
import * as THREE from 'three';
import { getMat } from '../engine/textures.js';
import { cliff, mountains, snowFX, crateStack, beacon, lampPost, watchtower, truck, rock, railing } from './common.js';

export default {
  id: 'surface', code: '04 / II', act: 2, actLabel: 'Act II — Zarya, Siberia · 1997',
  name: 'FROZEN SIGNAL', location: 'Zarya Ground Station · Siberia', date: '8 November 1997 · 15:20',
  music: 'surface', surface: 'snow',
  briefM: `Eleven years, Crow. Zarya was mothballed when the Wall came down — and now MERIDIAN has switched it back on. The GOLDFINCH ground station sits on top of the old bunker, and the uplink array is feeding Silas Kane his targeting data.<br><br>The compound is fenced, floodlit and full of patrols. Get inside, abort the uplink from the array console, take the bunker keycard from the communications hut, and get underground. Expect the alarm the moment the signal drops.`,
  briefQ: `FN 57 and Sokol 7, as before. A sniper rifle waits at the foot of the west watchtower. The uplink console is at the base of the big dish; aborting it takes a few seconds and will bring every guard in the compound down on you.<br><br>On Case Officer clearance, kill the backup generator in its shed east of the yard. That cuts power to the cameras and gives you a blind approach. On Deep Cover, the comms hut mainframe needs the covert modem before you go underground.`,
  tips: [
    'The uplink console is on the south side of the big dish pedestal. Start the abort, then be ready to fight.',
    'The bunker keycard is on the desk inside the communications hut.',
    'Generator shed (Case Officer+): a few rifle rounds into the machine will do it. Cameras go offline when it blows.',
    'Cameras trigger the alarm when they hold you in view. Break line of sight or shoot them.',
    'The blast door at the north end of the compound needs the bunker keycard.'
  ],
  objectives: [
    { id: 'A', text: 'Abort the satellite uplink', diff: 0 },
    { id: 'B', text: 'Destroy the backup generator', diff: 1 },
    { id: 'C', text: 'Install covert modem', diff: 2 },
    { id: 'D', text: 'Enter the bunker', diff: 0 },
  ],
  loadout: (d) => ({
    weapons: [{ id: 'pp7s', clip: 7, reserve: 28 }, { id: 'kf7', clip: 30, reserve: 60 }],
    items: [...(d >= 2 ? [{ id: 'modem', count: 1 }] : []), ...(d >= 1 ? [{ id: 'mine', count: 2 }, { id: 'grenade', count: 2 }] : [])],
  }),

  build(w) {
    const g = w.game, D = g.difficulty;
    // ---------- sky & light ----------
    w.sky({
      top: '#182a40', horizon: '#a7b4c2', bottom: '#2a323c', fog: '#9eacbc', fogNear: 26, fogFar: 150,
      sunColor: 0xe6eefc, sunIntensity: 1.5, sunPos: [36, 46, 24], shadowSize: 60, shadowFocus: [0, 0, 4],
      hemiSky: 0xb8cbe4, hemiGround: 0x59606c, hemiIntensity: 1.05, sunSprite: false,
    });
    mountains(w, [[-100, -140, 85, 62], [-10, -160, 95, 74], [90, -140, 85, 66], [-150, 0, 75, 58], [160, 20, 80, 60], [0, 170, 110, 56]]);
    snowFX(w, { count: 1300, area: [90, 26, 100], center: [0, 0, 4], speed: 2.1, size: 0.16, wind: 1.4 });

    // ---------- ground ----------
    w.floor(-46, -44, 46, 50, 0, 'snow');
    w.box(0, 0, 30, 6.2, 0.05, 32, 'asphalt', { solid: false, cast: false });
    cliff(w, -50, -44, -46, 50, 0, 10, { seed: 31 }); cliff(w, 46, -44, 50, 50, 0, 10, { seed: 32 }); cliff(w, -50, 50, 50, 54, 0, 9, { seed: 33 });
    rock(w, -11, 33.5, 0, 2.2, { flat: true }); rock(w, 12.5, 27, 0, 1.8, { flat: true }); rock(w, -14, 21, 0, 1.5, { flat: true });
    // pines outside
    for (const [px, pz, h] of [[-16, 38, 7], [15, 40, 8], [-19, 26, 6.5], [19, 22, 7], [22, 34, 8], [-24, 34, 7.5]]) {
      const g2 = new THREE.Group(); g2.position.set(px, 0, pz); w.root.add(g2);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, h * 0.36, 6), getMat('woodDark')); tr.position.y = h * 0.18; g2.add(tr);
      for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(h * 0.34 - k * 0.5, h * 0.46, 7), getMat('darkGreen')); c.position.y = h * 0.46 + k * h * 0.19; c.castShadow = true; g2.add(c); const sn = new THREE.Mesh(new THREE.ConeGeometry(h * 0.19 - k * 0.4, h * 0.2, 7), getMat('snow')); sn.position.y = h * 0.66 + k * h * 0.19; g2.add(sn); }
    }

    // ---------- perimeter fence (solid chain-link) + gate ----------
    const F = (x1, z1, x2, z2, h = 2.5) => w.ext(x1, z1, x2, z2, 0, h, 'fence', { cast: false, receive: false, tag: 'world' });
    F(-30, 13.9, -3.3, 14.1); F(3.3, 13.9, 30, 14.1);
    F(-30.1, -32, -29.9, 14); F(29.9, -32, 30.1, 14);
    F(-30, -32.1, -12, -31.9); F(12, -32.1, 30, -31.9);
    for (let x = -30; x <= 30; x += 5) { if (Math.abs(x) > 3.4) w.box(x, 0, 14, 0.1, 2.65, 0.1, 'metal', { solid: false }); }
    for (let z = -30; z <= 12; z += 5.25) for (const sx of [-30, 30]) w.box(sx, 0, z, 0.1, 2.65, 0.1, 'metal', { solid: false });
    w.box(-3.65, 0, 14, 0.7, 3.4, 0.7, 'concreteDark'); w.box(3.65, 0, 14, 0.7, 3.4, 0.7, 'concreteDark');
    w.door({ id: 'surf-gate', x: 0, z: 14, y: 0, w: 6.4, h: 2.6, axis: 'x', mat: 'metalDark', name: 'Compound gate', double: true, window: false });
    w.sign('ZARYA GROUND STATION — RESTRICTED', 0, 3.15, 13.72, 5.6, 0.5, 0, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0' });
    w.lamp(0, 3.4, 12.8, { color: 0xe2ecff, intensity: 22, dist: 17, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.3, lightY: 3.1 });
    // outside start props
    crateStack(w, -6.4, 36.6, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    w.crate(-6.6, 34.6, 0, { size: 1.1, drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    w.pickup('ammo', '9mm', 4.2, 0.05, 38.4, { amount: 21 });
    truck(w, 5.6, 24.0, 0, { mat: 'green', ry: 0, len: 5.8 });
    // spawn cover: a snowed-in supply truck parked east of the road hides the insertion point
    truck(w, 6.6, 40.6, 0, { mat: 'green', ry: 0, len: 5.8 });

    // ---------- watchtower west (sniper) ----------
    watchtower(w, -24, 11, 0, { h: 3.3, mat: 'metalDark', floorMat: 'metalDark', roofMat: 'metalDark' });
    w.pickup('weapon', 'sniper', -20.6, 0.05, 10.2, { ammo: 12 });
    w.crate(-20.4, 11.6, 0, { size: 1.0 }); w.crate(-19.2, 11.6, 0, { size: 1.0, drop: { kind: 'medkit', id: 'medkit', amount: 30 } });

    // ---------- big uplink dish (A) ----------
    w.box(-14, 0, -14, 5.6, 2.6, 5.6, 'concrete');
    w.box(-14, 2.6, -14, 1.6, 3.2, 1.6, 'metalDark');
    w.ext(-17.6, -17.6, -10.4, -10.4, 2.6, 2.72, 'hazard', { solid: false, cast: false });
    const dishGrp = new THREE.Group(); dishGrp.position.set(-14, 9.0, -13.2); dishGrp.rotation.set(0.68, 0, -0.3); w.root.add(dishGrp);
    const dishMat = new THREE.MeshStandardMaterial({ map: getMat('metal').map, metalness: 0.55, roughness: 0.42, side: THREE.DoubleSide, color: 0xdfe6ee });
    const dish = new THREE.Mesh(new THREE.SphereGeometry(6.4, 26, 12, 0, 6.283, Math.PI - 1.02, 1.02), dishMat); dish.castShadow = true; dishGrp.add(dish);
    const dishRim = new THREE.Mesh(new THREE.TorusGeometry(6.4 * Math.sin(1.02), 0.14, 8, 30), getMat('metalDark')); dishRim.rotation.x = Math.PI / 2; dishRim.position.y = -6.4 * Math.cos(1.02); dishGrp.add(dishRim);
    const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 1.7, 10), getMat('metalDark')); feed.position.y = 1.9; dishGrp.add(feed);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; const st = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.9, 0.12), getMat('metalDark')); st.position.set(Math.cos(a) * 1.3, -0.3, Math.sin(a) * 1.3); st.rotation.z = Math.cos(a) * 0.42; st.rotation.x = -Math.sin(a) * 0.42; dishGrp.add(st); }
    const beaconA = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xff3222 })); beaconA.position.set(-14, 2.6 + 6.8, -15.6); w.root.add(beaconA);
    w.onUpdate((dt, t) => { dishGrp.rotation.y = Math.sin(t * 0.12) * 0.3; beaconA.visible = g.obj('A')?.state === 'active' && Math.sin(t * 3.2) > 0; if (g.obj('A')?.state === 'done') beaconA.material.color.setHex(0x35ff66); });
    w.sign('UPLINK ARRAY 2', -14, 1.9, -11.16, 3.4, 0.5, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.box(-10.4, 0, -12.2, 1.5, 1.05, 0.6, 'panel');
    w.box(-10.4, 1.05, -12.28, 0.9, 0.36, 0.05, 'screen', { solid: false, cast: false });
    w.box(-10.4, 0.82, -11.86, 0.7, 0.12, 0.08, 'metalDark', { solid: false, cast: false });
    let uplinkStarted = false;
    w.interact({
      pos: [-10.4, 1.25, -11.75], radius: 2.4, hold: 2.4, prompt: 'Abort satellite uplink',
      enabled: () => g.obj('A')?.state === 'active' && !uplinkStarted,
      use: (game) => {
        uplinkStarted = true; game.audio.sfx('beep'); game.audio.sfx('radio', { vol: 0.6 });
        game.hud.flashBanner('ABORTING UPLINK', 'Hold the console — they will respond', 'info');
        game.hud.toast('Uplink abort sequence running…', 'warn');
        w.timer(3.2, () => {
          game.completeObjective('A'); game.audio.sfx('objective');
          game.hud.toast('Uplink down — the compound is on alert', 'warn');
          game.triggerAlarm('uplink');
        });
      },
    });

    // ---------- comms hut (C + keycard) ----------
    w.ext(6, -10, 14, -2, -0.1, 0.03, 'tile', { solid: false, cast: false });
    w.wallX(6, 14, -2, 0, 3.4, 'concreteWhite', [{ at: 10, w: 1.4, h: 2.3 }, { at: 12.4, w: 1.4, h: 2.3 }], 0.3);
    w.wallZ(-10, -2, 14, 0, 3.4, 'concreteWhite', [], 0.3);
    w.wallX(6, 14, -10, 0, 3.4, 'concreteWhite', [], 0.3);
    w.wallZ(-10, -2, 6, 0, 3.4, 'concreteWhite', [], 0.3);
    w.ext(11.7, -2.17, 13.1, -1.83, 0, 1.05, 'concreteWhite'); w.glass(11.7, -2, 13.1, -2, 1.05, 1.25);
    w.ceil(6, -10, 14, -2, 3.4, 'concreteDark');
    w.ext(5.8, -10.2, 14.2, -1.8, 3.75, 3.95, 'snow', { solid: false, cast: false });
    w.door({ id: 'hut-door', x: 10, z: -2, y: 0, w: 1.4, h: 2.3, axis: 'x', mat: 'metalDark', name: 'Comms hut door', window: true });
    w.sign('COMMUNICATIONS', 10, 2.76, -1.77, 2.6, 0.4, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.box(8.4, 0, -9.3, 1.5, 2.0, 0.8, 'panel'); w.box(8.4, 0.86, -8.88, 1.05, 0.6, 0.04, 'screen', { solid: false, cast: false });
    w.box(11.6, 0, -9.3, 1.5, 2.0, 0.8, 'panel'); w.box(11.6, 0.86, -8.88, 1.05, 0.6, 0.04, 'screen', { solid: false, cast: false });
    w.box(10.0, 0, -6.4, 2.4, 0.8, 0.9, 'woodDark');
    w.pickup('key', 'bunkercard', 10.0, 0.86, -6.4, { label: 'Bunker keycard', color: 0xe0b23a });
    w.pickup('armor', 'armor', 7.0, 0.05, -3.2, { amount: 50 });
    w.pickup('ammo', '9mm', 13.2, 0.05, -8.8, { amount: 21 });
    w.pickup('medkit', 'medkit', 6.8, 0.05, -8.9, { amount: 30 });
    w.lamp(10, 3.32, -6, { color: 0xffe3ba, intensity: 12, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 2.95 });
    const modemT = w.target('modem', 11.6, 1.5, -8.7, () => { g.completeObjective('C'); }, { label: 'Comms mainframe' });
    w.interact({ pos: [11.6, 1.3, -8.5], radius: 2.4, hold: 1.2, prompt: 'Install covert modem', enabled: () => g.obj('C')?.state === 'active' && !modemT.done, use: (game) => game.useModem(modemT) });
    const alarm1 = w.alarm('alarm1', 14.22, 2.3, -4.0, 'x+');

    // ---------- generator shed (B) ----------
    w.wallX(20, 28, -13, 0, 3.6, 'concreteDark', [], 0.3);
    w.wallX(20, 28, -23, 0, 3.6, 'concreteDark', [], 0.3);
    w.wallZ(-23, -13, 28, 0, 3.6, 'concreteDark', [], 0.3);
    w.wallZ(-23, -13, 20, 0, 3.6, 'concreteDark', [{ at: -18, w: 2.6, h: 2.8 }], 0.3);
    w.ceil(20, -23, 28, -13, 3.6, 'concreteDark');
    w.ext(19.8, -23.2, 28.2, -12.8, 3.95, 4.15, 'snow', { solid: false, cast: false });
    w.sign('GENERATOR 2 — HIGH VOLTAGE', 19.78, 3.12, -18, 3.4, 0.42, -Math.PI / 2, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0' });
    const genMesh = w.box(24.6, 0, -18.6, 2.4, 1.7, 3.6, 'metalDark');
    w.box(24.6, 1.7, -19.4, 0.9, 0.7, 0.9, 'metal', { solid: false }); w.box(24.6, 1.7, -17.9, 0.9, 0.7, 0.9, 'metal', { solid: false });
    w.box(23.37, 0.5, -18.6, 0.06, 0.8, 2.6, 'hazard', { solid: false, cast: false });
    w.box(24.6, 2.45, -18.6, 0.3, 0.5, 0.3, 'metal', { solid: false });
    const gen = w.shootable(genMesh, { kind: 'generator', id: 'generator', pos: [24.6, 1.3, -18.4], radius: 2.2, hp: 130, label: 'Backup generator' });
    gen.onDestroy = (game) => {
      game.fx.explosion(new THREE.Vector3(24.6, 1.6, -18.4), { radius: 5.0, damage: 95, source: 'tank' });
      genMesh.material = getMat('black');
      game.stealthCamerasOff = true;
      game.hud.toast('Auxiliary power down — cameras offline', 'item');
      if (game.obj('B')?.state === 'active') game.completeObjective('B');
      if (game.obj('D')?.state === 'active') game.hud.hint('Backup power down: cameras are blind');
    };
    w.pickup('ammo', 'rifle', 21.4, 0.05, -22.1, { amount: 30 });
    w.barrel(27.3, -22.0, 0); w.barrel(27.4, -21.0, 0);
    w.lamp(24, 3.5, -16.4, { color: 0xffe0b0, intensity: 12, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 3.1, flicker: true });

    // ---------- barracks ----------
    w.ext(-28, -16, -16, -4, -0.1, 0.03, 'woodDark', { solid: false, cast: false });
    w.wallZ(-16, -4, -28, 0, 3.4, 'concreteWhite', [], 0.3);
    w.wallX(-28, -16, -16, 0, 3.4, 'concreteWhite', [], 0.3);
    w.wallX(-28, -16, -4, 0, 3.4, 'concreteWhite', [{ at: -24, w: 1.6, h: 2.3 }, { at: -19.6, w: 1.6, h: 2.3 }], 0.3);
    w.ext(-20.4, -4.17, -18.8, -3.83, 0, 1.05, 'concreteWhite'); w.glass(-20.4, -4, -18.8, -4, 1.05, 1.25);
    w.wallZ(-16, -4, -16, 0, 3.4, 'concreteWhite', [{ at: -10, w: 1.4, h: 2.3 }], 0.3);
    w.ceil(-28, -16, -16, -4, 3.4, 'concreteDark');
    w.ext(-28.2, -16.2, -15.8, -3.8, 3.75, 3.95, 'snow', { solid: false, cast: false });
    w.door({ id: 'barracks-door', x: -16, z: -10, y: 0, w: 1.4, h: 2.3, axis: 'z', mat: 'woodDark', name: 'Barracks door' });
    for (const bz of [-6.0, -8.4, -10.8, -13.2]) { w.box(-26.8, 0, bz, 1.2, 0.5, 2.0, 'metalDark'); w.box(-26.8, 0.5, bz, 1.1, 0.14, 1.9, 'white', { solid: false }); }
    w.box(-24.6, 0, -14.2, 0.9, 0.6, 0.9, 'crate', { drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    w.box(-22, 0, -12.4, 2.0, 0.8, 0.9, 'woodDark'); w.box(-22, 0.8, -12.4, 0.5, 0.4, 0.4, 'metalDark', { solid: false });
    w.pickup('armor', 'armor', -17.3, 0.05, -14.6, { amount: 50 });
    w.pickup('medkit', 'medkit', -20.2, 0.05, -6.4, { amount: 30 });
    w.pickup('ammo', '9mm', -25.0, 0.05, -4.9, { amount: 21 });
    w.pickup('weapon', 'magnum', -24.0, 0.05, -6.4, { ammo: 18 });
    w.lamp(-22, 3.32, -9.6, { color: 0xffd9a8, intensity: 12, dist: 11, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.9, fd: 0.28, lightY: 2.95 });

    // ---------- radar mast (decor) ----------
    for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) w.box(18 + dx, 0, 6 + dz, 0.2, 6.6, 0.2, 'metalDark', { solid: false });
    w.box(18, 6.6, 6, 2.6, 0.2, 2.6, 'metalDark', { solid: false });
    w.box(18, 2.2, 6, 2.1, 0.12, 0.12, 'metalDark', { solid: false });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 36 * 0.012), getMat('metal')); bar.position.set(18, 7.2, 6); w.root.add(bar);
    w.box(18, 6.8, 6, 0.16, 0.5, 0.16, 'metalDark', { solid: false });
    w.onUpdate((dt, t) => { bar.rotation.y = t * 1.3; });
    beacon(w, 18, 7.6, 6);

    // ---------- bunker portal (D) ----------
    w.ext(-12, -42, -2.8, -32, 0, 7, 'concrete'); w.ext(2.8, -42, 12, -32, 0, 7, 'concrete'); w.ext(-2.8, -42, 2.8, -32, 3.9, 7, 'concrete');
    w.ext(-12.2, -42.2, 12.2, -31.8, 7, 7.3, 'snow', { solid: false, cast: false });
    for (const [rx, rz, rr] of [[-7.6, -35.5, 2.4], [7.4, -36.5, 2.2], [-9.6, -40, 2.0], [10, -40.5, 2.2], [0, -39, 2.6]]) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), getMat('rock')); m.position.set(rx, 7.1 + rr * 0.3, rz); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); m.scale.y = 0.7; w.root.add(m);
    }
    w.ext(-4.4, -32.6, -2.8, -31.4, 0, 4.7, 'concreteDark'); w.ext(2.8, -32.6, 4.4, -31.4, 0, 4.7, 'concreteDark'); w.ext(-4.4, -32.6, 4.4, -31.4, 3.4, 4.75, 'concreteDark');
    w.ext(-2.8, -32.02, -2.62, -31.92, 0, 3.4, 'hazard', { solid: false, cast: false }); w.ext(2.62, -32.02, 2.8, -31.92, 0, 3.4, 'hazard', { solid: false, cast: false });
    w.ext(-2.8, -32.02, 2.8, -31.92, 3.24, 3.4, 'hazard', { solid: false, cast: false });
    w.sign('ZARYA GROUND STATION — BUNKER 1', 0, 4.07, -31.38, 6.6, 0.56, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f', tw: 1024 });
    const bunkerDoor = w.door({ id: 'bunker-blast', x: 0, z: -31.9, y: 0, w: 5.6, h: 3.4, axis: 'x', mat: 'metalDark', name: 'Bunker blast door', locked: true, key: 'bunkercard', double: true, window: false });
    bunkerDoor.led.scale.set(2.4, 2.4, 1);
    const alarm2 = w.alarm('alarm2', -3.6, 2.2, -31.38, 'z+');
    // corridor inside
    w.ext(-2.8, -40.6, 2.8, -32, 0, 0.04, 'concrete', { solid: false, cast: false });
    w.ext(-2.2, -40.5, 2.2, -39.9, 0.04, 0.08, 'hazard', { solid: false, cast: false });
    w.box(0, 0, -41.3, 5.2, 3.8, 0.2, 'black', { solid: false });
    w.sign('BUNKER LEVEL 1 ↓', 0, 2.9, -41.15, 3.2, 0.5, 0, { bg: '#12331f', fg: '#b9f5c6', border: '#3f9b5e', emissive: true });
    w.lamp(0, 3.84, -35.0, { color: 0xffd39a, intensity: 11, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.22, lightY: 3.5, flicker: true });
    w.lamp(0, 3.84, -39.2, { color: 0xffd39a, intensity: 9, dist: 9, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.22, lightY: 3.5 });
    w.trigger(-2.3, -40.4, 2.3, -36.4, -1, 3.2, (game) => {
      if (game.ending) return;
      game.completeObjective('D', true); game.player.frozen = true;
      game.audio.sfx('door'); game.hud.flashBanner('BUNKER ACCESS', 'GOLDFINCH control is below', 'info');
      w.timer(0.7, () => game.completeMission());
    });

    // ---------- cameras & alarms ----------
    w.box(6.3, 3.4, -2.3, 0.14, 0.9, 0.14, 'metalDark', { solid: false });
    const cam1 = w.camera('cam1', 6.3, 4.2, -2.2, 0.6, { sweep: 0.72, range: 21 });
    w.box(4.0, 4.7, -31.4, 0.14, 0.5, 0.14, 'metalDark', { solid: false });
    const cam2 = w.camera('cam2', 4.0, 4.95, -31.3, 0.12, { sweep: 0.7, range: 21 });
    w.box(19.85, 3.3, -12.8, 0.14, 1.0, 0.14, 'metalDark', { solid: false });
    const cam3 = w.camera('cam3', 19.8, 4.3, -12.7, -0.55, { sweep: 0.66, range: 19 });

    // ---------- yard props ----------
    crateStack(w, 4.6, 4.4, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    crateStack(w, 15.4, 3.4, 0, [[0, 0, 0], [0, 0, 1.15]]);
    crateStack(w, -8.4, -4.4, 0, [[0, 0, 0], [1.15, 0, 0]]);
    w.crate(16.8, -24.4, 0, { size: 1.1, drop: { kind: 'medkit', id: 'medkit', amount: 30 } });
    w.barrel(5.4, -11.6, 0); w.barrel(4.5, -11.8, 0); w.barrel(2.0, -27.0, 0); w.barrel(-6.2, -20.4, 0);
    lampPost(w, -4.2, 8.6, 0, { color: 0xdfe8ff, intensity: 26, dist: 20, h: 7.2 });
    lampPost(w, 4.6, 0.4, 0, { color: 0xdfe8ff, intensity: 26, dist: 20, h: 7.2 });
    lampPost(w, -6.4, -24.0, 0, { color: 0xdfe8ff, intensity: 26, dist: 20, h: 7.2 });
    lampPost(w, 15.6, -14.2, 0, { color: 0xdfe8ff, intensity: 22, dist: 18, h: 7.0 });

    // ---------- enemies ----------
    const E = (type, x, z, opts = {}) => w.game.spawnEnemy({ type, x, z, y: opts.y ?? 0, group: 'surf', ...opts });
    E('guard', 0.8, 35.4, { patrol: [[0.8, 36.6], [-0.8, 28.6]] });
    E('guard', -3.6, 25.6, { patrol: [[-3.6, 26.4], [-8.6, 19.4]] });
    E('guard', 2.4, 20.6, { yaw: 3.14159, stationary: true });
    E('sniper', -24, 11.2, { y: 3.56, yaw: -2.3, stationary: true, dropGun: null, sightRange: 33, tag: 'tower-sniper', hp: 62 });
    E('guard', -8.0, 8.6, { patrol: [[-8.4, 8.8], [8.2, 8.6], [8.6, 2.4]] });
    E('guard', 9.4, 5.6, { patrol: [[9.6, 5.8], [9.0, -0.4], [14.6, 1.4]] });
    E('officer', 10.6, 2.2, { patrol: [[10.8, 2.4], [16.2, 0.4], [10.4, 8.6]], alarm: alarm1, alarmRunner: true, weapon: 'dd44' });
    E('guard', -4.2, -2.6, { patrol: [[-4.0, -2.4], [-4.4, -8.6], [2.2, -8.4]] });
    E('guard', -9.6, -8.6, { patrol: [[-9.2, -8.4], [-19.2, -8.0]] });
    E('guard', 3.6, -18.4, { patrol: [[3.6, -18.0], [3.6, -27.4], [-3.4, -27.4]] });
    E('guard', -5.2, -28.4, { patrol: [[-5.0, -28.6], [-10.6, -22.6]] });
    E('guard', 8.6, -7.8, { yaw: 3.14159, stationary: true });
    E('guard', -23.4, -8.4, { patrol: [[-23.4, -6.2], [-23.4, -13.6]] });
    E('guard', -19.0, -13.4, { yaw: 1.5708, stationary: true });
    E('guard', 22.4, -15.6, { patrol: [[22.4, -15.4], [21.6, -21.6]] });
    E('guard', -2.6, -29.2, { yaw: 3.14159, stationary: true });
    E('guard', 2.6, -29.4, { yaw: 3.14159, stationary: true });
    E('guard', 19.6, 2.6, { patrol: [[19.8, 2.4], [15.6, 8.6], [23.6, 9.0]] });
    if (D >= 1) {
      E('heavy', 26.4, -20.2, { yaw: 2.2, stationary: true, weapon: 'zmg', hp: 190, name: 'Generator heavy' });
      E('shotgunner', 0.4, -27.6, { patrol: [[0.6, -27.4], [-7.2, -29.6]] });
      E('guard', -19.6, -6.4, { yaw: 3.14159, stationary: true });
    }
    if (D >= 2) {
      E('officer', 12.6, -8.4, { yaw: 3.14159, stationary: true, weapon: 'dd44' });
      E('guard', 16.6, 6.4, { stationary: true, yaw: 3.14159 });
      E('sniper', -6.4, 12.6, { yaw: 0.2, stationary: true, sightRange: 30, name: 'Gate marksman' });
      E('heavy', 6.4, -12.4, { patrol: [[6.4, -12.6], [2.4, -16.6], [-8.6, -16.4]], weapon: 'zmg', hp: 195, name: 'Yard heavy' });
    }
    w.reinforcementWaves = [
      [{ type: 'guard', x: -2.6, z: 37.6, y: 0, yaw: 0, group: 'surf' }, { type: 'guard', x: -1.4, z: 37.8, y: 0, yaw: 0, group: 'surf' }, { type: 'guard', x: -0.2, z: 37.4, y: 0, yaw: 0, group: 'surf' }],
      [{ type: 'guard', x: -2.0, z: 36.9, y: 0, yaw: 0, group: 'surf' }, { type: 'guard', x: -0.8, z: 38.4, y: 0, yaw: 0, group: 'surf' }, { type: 'officer', x: 0.4, z: 38.2, y: 0, yaw: 0, group: 'surf', weapon: 'dd44' }],
    ];

    // ---------- waypoints ----------
    w.waypoint(-10.4, -11.6, 'UPLINK', () => g.obj('A')?.state === 'active', 'obj', 'uplink');
    w.waypoint(24.6, -17.4, 'GENERATOR', () => g.obj('B')?.state === 'active' && gen.alive, 'obj', 'gen');
    w.waypoint(11.6, -8.4, 'COMMS', () => g.obj('C')?.state === 'active', 'obj', 'modem');
    w.waypoint(10, -6.0, 'KEYCARD', () => g.obj('D')?.state === 'active' && !g.player.keys.bunkercard, 'info', 'keycard');
    w.waypoint(0, -30.6, 'BUNKER', () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), 'info', 'bunker');
    w.waypoint(0, -30.6, 'BUNKER', () => g.obj('D')?.state === 'active' && g.allOtherDone('D'), 'exit', 'bunker-exit');

    // ---------- hooks ----------
    g.hooks.onCameraDestroyed = (game) => { game.hud.toast('Camera disabled', 'item'); };

    // ---------- spawn / intro ----------
    // Insertion is behind the parked truck east of the road: the gate axis, the yard guards and
    // the approach patrol have no line of sight to it.
    w.spawnPoint = { x: 9.2, y: 0.05, z: 43.6, yaw: 0.1 };
    w.introCam = { from: [12, 15, 54], to: [5, 4, 41], lookFrom: [0, 4, -10], look: [-4, 4.5, -16], dur: 3.6 };
  },
};
