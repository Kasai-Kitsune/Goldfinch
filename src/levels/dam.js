// MISSION 01 — DAM. Byeloye More Dam, Arkhangelsk, USSR, 1986.
import * as THREE from 'three';
import { getMat } from '../engine/textures.js';
import { pine, rock, cliff, mountains, truck, snowFX, beacon, lampPost, crateStack, railing } from './common.js';

function alarmPost(w, x, z, id) {
  w.box(x, 0, z, 0.62, 2.0, 0.28, 'concreteDark');
  w.ext(x - 0.4, z + 0.09, x + 0.4, z + 0.16, 0.84, 0.98, 'hazard', { solid: false, cast: false });
  return w.alarm(id, x, 1.3, z + 0.16, 'z+');
}

export default {
  id: 'dam', code: '01 / I', act: 1, actLabel: 'Act I — Arkhangelsk, USSR · 1986',
  name: 'COLD WATER', location: 'Byeloye More Dam · Arkhangelsk, USSR', date: '12 March 1986 · 04:40',
  music: 'dam', surface: 'snow',
  briefM: `Welcome to the field, Crow. Nine years ago the Agency lost contact with one of its officers at the Byeloye More Dam — Viktor Voss, your old partner. His last report said the chemical plant buried under the dam had been sealed for good. It had not.<br><br>Tonight MERIDIAN has the plant running again, and Voss is inside, running its security. He is not on your side. Your insertion point is the service road three kilometres south of the dam; a bungee platform on the north face takes you down to the facility. Everything between the road and that platform is theirs: checkpoints, a vehicle tunnel, and a guard detail on the dam itself.`,
  briefQ: `The silenced FN 57 is standard for cold entries — it will drop a sentry without waking the barracks, provided you hit something vital. You will find a sniper rifle on the first watchtower; use it to sweep the towers and their alarm posts before you step onto the crest.<br><br>The covert modem is in your kit. On Deep Cover clearance, install it on the data terminal behind the checkpoint hut, and pull the transaction records from the mainframes in the old pump control room if Langley asks for the backup.`,
  tips: [
    'Shoot the four alarm bells (red boxes on posts) before they are rung. An officer can reach one in seconds.',
    'The checkpoint gate is padlocked. Aim carefully and shoot the lock off, then get through before the alarm brings reinforcements.',
    'A sniper rifle waits at the top of the first watchtower, south of the tunnel.',
    'On Deep Cover: the pump control room is down the stairwell at the west side of the checkpoint yard.'
  ],
  objectives: [
    { id: 'A', text: 'Neutralize all alarms', diff: 1 },
    { id: 'B', text: 'Install covert modem', diff: 2 },
    { id: 'C', text: 'Intercept data backup', diff: 2 },
    { id: 'D', text: 'Bungee jump from platform', diff: 0 },
  ],
  loadout: (d) => ({
    weapons: [{ id: 'pp7s', clip: 7, reserve: 28 }],
    items: d >= 2 ? [{ id: 'modem', count: 1 }] : [],
  }),

  build(w) {
    const g = w.game, D = g.difficulty;
    // ---------- sky & light ----------
    w.sky({
      top: '#0a1830', horizon: '#b08a80', bottom: '#141d2a', fog: '#8695ad', fogNear: 22, fogFar: 150,
      sunColor: 0xffd0a0, sunIntensity: 2.3, sunPos: [42, 24, 34], shadowSize: 46, shadowFocus: [0, 0, 26],
      hemiSky: 0x9db8de, hemiGround: 0x4a5260, hemiIntensity: 0.95,
      sunSprite: true, sunSpriteColor: 'rgba(255,214,160,0.95)', sunSpritePos: [130, 42, -150], sunSpriteSize: 90,
    });
    mountains(w, [[-100, -140, 70, 60], [-10, -160, 90, 80], [95, -150, 75, 70], [150, -60, 60, 55], [-150, -70, 65, 58], [40, -190, 110, 95]]);
    snowFX(w, { count: 1100, area: [70, 24, 90], center: [0, 0, 30], speed: 1.5, size: 0.16 });

    // ---------- ground ----------
    w.floor(-11, 13, 16, 80, 0, 'snow');
    w.floor(-16, 22, -11, 80, 0, 'snow');
    w.floor(-16, 13, -11, 16, 0, 'snow');
    w.box(0, 0, 46.5, 6.2, 0.05, 67, 'asphalt', { solid: false, cast: false });
    // boundaries
    cliff(w, -21, 13, -16, 80, 0, 9, { seed: 3 });
    cliff(w, 16, 13, 21, 80, 0, 9, { seed: 4 });
    cliff(w, -21, 80, 21, 84, 0, 8, { seed: 5 });

    // ---------- ZONE 1: approach ----------
    rock(w, -11.5, 64, 0, 1.8, { flat: true });
    rock(w, 12.5, 68, 0, 2.0, { flat: true });
    rock(w, 10, 58, 0, 1.2, { flat: true });
    pine(w, -13, 69, 0, 7.5, true); pine(w, 13.6, 74, 0, 8, true); pine(w, -13.8, 56, 0, 6.5, true); pine(w, 14, 52, 0, 7, true);
    pine(w, 9.5, 66, 0, 6, true);
    // tower 1 (with stairs + sniper) — the top step lands flush on the deck edge (z = TZ1 + 1.75)
    const TX1 = -8.5, TZ1 = 52.5, TPY = 3.54;
    w.stairs(TX1, TZ1 + 1.75 + 4.6, 1.6, '-z', 0, 3.54, 4.6, 'woodDark', {});
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) w.box(TX1 + dx * 1.46, 0, TZ1 + dz * 1.46, 0.26, 3.3, 0.26, 'woodDark');
    w.box(TX1, 3.3, TZ1, 3.5, 0.24, 3.5, 'woodDark');
    railing(w, TX1 - 1.75, TZ1 - 1.75, TX1 + 1.75, TZ1 - 1.65, TPY);
    railing(w, TX1 - 1.75, TZ1 - 1.75, TX1 - 1.65, TZ1 + 1.75, TPY);
    railing(w, TX1 + 1.65, TZ1 - 1.75, TX1 + 1.75, TZ1 + 1.75, TPY);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) w.box(TX1 + dx * 1.6, TPY, TZ1 + dz * 1.6, 0.14, 2.1, 0.14, 'woodDark', { solid: false });
    w.box(TX1, TPY + 2.1, TZ1, 4.1, 0.16, 4.1, 'metalDark', { solid: false });
    w.box(TX1 - 1.2, TPY, TZ1 - 1.2, 0.8, 0.6, 0.8, 'olive', { solid: false });
    w.pickup('weapon', 'sniper', TX1 + 1.0, TPY, TZ1 - 0.9, { ammo: 16 });
    // crates near approach
    w.crate(-11.2, 48.5, 0, { size: 1.1, drop: { kind: 'ammo', id: 'rifle', amount: 20 } });
    w.crate(-11.2, 47.3, 0, { size: 1.1 });
    crateStack(w, 9.6, 61, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    w.pickup('ammo', '9mm', 8.4, 0.05, 62.2, { amount: 21 });
    lampPost(w, 4.6, 63, 0, { intensity: 10, dist: 11 });
    // east-side cover at the insertion point: snow-covered outcrop and stacked crates. Together they
    // block the sight lines from the tower sentry and the yard patrol to the spawn point.
    rock(w, 5.6, 71.5, 0, 3.0, {});
    rock(w, 7.2, 72.9, 0, 1.5, { flat: true });
    crateStack(w, 7.3, 75.6, 0, [[0, 0, 0], [1.18, 0, 0], [0.58, 1.1, 0]]);

    // ---------- ZONE 2: tunnel ----------
    // tunnel shell stops at the inside faces of the two portals so nothing overlaps the portal beams
    w.wallZ(34.3, 51.7, -5.4, 0, 5.0, 'concreteDark', [], 0.4);
    w.wallZ(34.3, 51.7, 5.4, 0, 5.0, 'concreteDark', [], 0.4);
    w.ceil(-5.2, 34.3, 5.2, 51.7, 5.0, 'concreteDark');
    w.ext(-5.8, 34, 5.8, 52, 5.35, 5.62, 'snow', { solid: false, cast: false });
    // portals
    for (const pz of [52.2, 33.8]) {
      // jamb columns stop at the underside of the header beam so their faces never overlap it
      w.ext(-6.3, pz - 0.5, -5.2, pz + 0.5, 0, 5.0, 'concrete');
      w.ext(5.2, pz - 0.5, 6.3, pz + 0.5, 0, 5.0, 'concrete');
      w.ext(-6.3, pz - 0.5, 6.3, pz + 0.5, 5.0, 5.75, 'concrete');
      w.ext(-6.3, pz - 0.52, 6.3, pz - 0.42, 3.9, 4.25, 'hazard', { solid: false, cast: false });
    }
    w.sign('VEHICLE TUNNEL 4', 0, 5.42, 52.78, 4.4, 0.62, 0, { bg: '#22303f', fg: '#e9ddc2', border: '#d9a93f', size: 54, weight: 700 });
    truck(w, 2.1, 43, 0, { mat: 'green' });
    w.lamp(0, 5.0, 43, { color: 0xffe0b0, intensity: 16, dist: 15, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.5, fd: 1.4 }); // fixture flush on the ceiling underside
    w.pickup('ammo', '9mm', -4.2, 0.05, 44.5, { amount: 21 });
    w.crate(-4.1, 38.5, 0, { size: 1.1, drop: { kind: 'ammo', id: 'rifle', amount: 24 } });

    // ---------- ZONE 2: checkpoint yard ----------
    // crates & cover
    crateStack(w, -7.5, 29.2, 0, [[0, 0, 0], [1.2, 0, 0], [0.6, 1.1, 0], [-0.55, 0, 0.2]]);
    w.crate(-8.6, 26.6, 0, { size: 1.1, drop: { kind: 'medkit', id: 'medkit', amount: 30 } });
    w.pickup('weapon', 'kf7', -5.2, 0.05, 28.6, { ammo: 60 });
    w.barrel(6.6, 31.2, 0); w.barrel(7.4, 31.4, 0); w.barrel(6.9, 30.4, 0);
    w.ext(-1.2, 31.4, 2.0, 32.1, 0, 0.95, 'concrete', {});
    w.ext(4.6, 18.6, 5.3, 21.0, 0, 0.95, 'concrete', {});
    // checkpoint building (6..12, 20..28)
    w.ext(6, 20, 12, 28, 0, 0.03, 'labFloor', { solid: false, cast: false });
    w.wallZ(20, 28, 6, 0, 3.2, 'concreteWhite', [{ at: 24, w: 1.5, h: 2.3 }], 0.3);
    w.wallZ(20, 28, 12, 0, 3.2, 'concreteWhite', [], 0.3);
    w.wallX(6, 12, 28, 0, 3.2, 'concreteWhite', [{ at: 8.0, w: 1.3, h: 2.3 }, { at: 10.4, w: 1.6, h: 2.3 }], 0.3);
    w.ext(9.6, 27.82, 11.2, 28.18, 0, 1.0, 'concreteWhite');
    w.glass(9.6, 28, 11.2, 28, 1.0, 1.3);
    w.wallX(6, 12, 20, 0, 3.2, 'concreteWhite', [], 0.3);
    w.ceil(6, 20, 12, 28, 3.2, 'concreteDark');
    w.ext(5.8, 19.8, 12.2, 28.2, 3.55, 3.75, 'snow', { solid: false, cast: false });
    w.door({ id: 'cp-door', x: 6, z: 24, y: 0, w: 1.5, h: 2.3, axis: 'z', mat: 'woodDark', name: 'Checkpoint door' });
    w.sign('CHECKPOINT', 6.0 - 0.17, 2.66, 24.0, 1.7, 0.4, -Math.PI / 2, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18', size: 46 });
    w.lamp(9.2, 3.2, 24, { color: 0xffdcae, intensity: 11, dist: 9, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.6, fd: 0.6, lightY: 2.85 });
    w.box(10.4, 0, 21.2, 2.2, 0.78, 0.9, 'woodDark');
    w.box(10.4, 0.78, 21.2, 0.7, 0.5, 0.5, 'metalDark', { solid: false });
    w.box(10.4, 1.28, 21.08, 0.56, 0.34, 0.04, 'screen', { solid: false, cast: false });
    w.crate(6.9, 21.2, 0, { size: 0.95, drop: { kind: 'armor', id: 'armor', amount: 50 } });
    w.pickup('armor', 'armor', 11.2, 0.06, 26.9, { amount: 50 });
    w.pickup('weapon', 'd5k', 8.0, 0.05, 26.4, { ammo: 60 });
    // satellite dish on roof
    w.box(10.3, 3.55, 21.8, 0.2, 1.2, 0.2, 'metalDark', { solid: false });
    const dish = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 8, 0, 6.283, 0, 0.95), getMat('metal'));
    dish.position.set(10.3, 5.15, 22.2); dish.rotation.x = 0.9; dish.castShadow = true; w.root.add(dish);
    const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), getMat('metalDark')); feed.position.set(10.3, 5.45, 22.65); feed.rotation.x = 0.9; w.root.add(feed);
    // alarm 1 on east wall of hut (outer face of the wall is x = 12.15)
    const A1 = w.alarm('alarm1', 12.16, 1.75, 23.2, 'x+');
    // modem terminal on north wall
    w.box(10.0, 0.95, 19.72, 1.1, 0.78, 0.22, 'panel', { solid: false });
    w.box(10.0, 1.38, 19.6, 0.82, 0.42, 0.04, 'screen', { solid: false, cast: false });
    const modemT = w.target('modem', 10.0, 1.45, 19.45, () => { g.completeObjective('B'); }, { label: 'Data terminal' });
    w.interact({ pos: [10.0, 1.4, 19.2], radius: 2.4, hold: 1.2, prompt: 'Install covert modem', enabled: () => g.obj('B')?.state === 'active' && !modemT.done, use: (game) => game.useModem(modemT) });
    // gate wall + padlocked gate
    w.wallX(-16, 16, 13, 0, 4.2, 'concreteDark', [{ at: 0, w: 5.0, h: 3.2 }], 0.6);
    w.ext(-16, 12.68, 16, 12.74, 3.85, 4.12, 'hazard', { solid: false, cast: false });
    w.sign('CHECKPOINT 4 — AUTHORISED PERSONNEL ONLY', 0, 3.66, 13.33, 4.0, 0.56, 0, { bg: '#1b2838', fg: '#e8dcc0', border: '#d9a93f' });
    const gate = w.door({ id: 'gate-dam', x: 0, z: 13, y: 0, w: 5.0, h: 3.2, axis: 'x', mat: 'metalDark', locked: true, key: '__padlock', name: 'Checkpoint gate', metal: true, window: false });
    gate.led.scale.set(2.2, 2.2, 1);
    gate.led.position.set(2.35, 3.5, 0.36); // on the yard-side lintel face beside the sign (the default sat inside the wall)
    const lock = w.padlock(0, 1.45, 13.46, (game) => {
      w.unlockDoor(gate, true); gate.target = 1; gate.stayT = 1.2;
      game.audio.sfx('gate'); game.hud.toast('Padlock shot — gate released', 'item');
      game.fx.sparks(new THREE.Vector3(0, 1.45, 13.5), 12, { color: 0xffd27a, speed: 4 });
    }, { hp: 8 });
    lock.radius = 0.42;
    // lamp on gate wall + sign
    lampPost(w, -3.6, 14.2, 0, { intensity: 13, dist: 12 });
    lampPost(w, 3.9, 14.2, 0, { intensity: 12, dist: 12 });
    // power pole & wires near yard
    for (const [px, pz] of [[-10, 33], [10.4, 16.5]]) {
      w.box(px, 0, pz, 0.22, 7, 0.22, 'woodDark', { solid: false });
      w.ext(px - 1.0, pz - 0.06, px + 1.0, pz + 0.06, 6.3, 6.42, 'woodDark', { solid: false });
    }

    // ---------- ZONE 2: pump control room (underground) ----------
    // Geometry is laid out so every box butts against its neighbour with opposite faces
    // (no coplanar same-facing overlaps, no gaps):
    //   trench    x -16..-11, z 16..22 (open to the sky, stairs fill the full 5 m width)
    //   room      x -21..-11, z  8..16, floor -3.4, ceiling slab -0.64..-0.40 (underside -0.64)
    //   ground    snow slab x -16..-11, z 13..16 sits directly on the ceiling top (-0.40); cliff
    //             rock (y 0..9) forms the west face of the trench above the concrete pit wall
    w.stairs(-13.5, 22, 5.0, '-z', 0, -3.4, 6.0, 'concreteDark', {});
    // trench retaining walls: west tops out under the cliff rock (y 0), east under the snow slab (y -0.40)
    w.ext(-16.45, 16, -16.0, 22, -3.75, 0.0, 'concreteDark');
    w.ext(-11.0, 16, -10.55, 22, -3.75, -0.40, 'concreteDark');
    // overhead sign beam: anchored into the cliff on the west, carried by one post on the east
    w.ext(-16.45, 21.8, -10.55, 22.35, 2.2, 2.9, 'concreteDark', { solid: false });
    w.sign('DAM CONTROL — PUMP ROOM', -13.5, 2.55, 22.4, 3.8, 0.46, 0, { bg: '#22303f', fg: '#e9ddc2', border: '#d9a93f', size: 44 });
    w.ext(-11.0, 21.86, -10.55, 22.35, 0, 2.2, 'concreteDark', { solid: false });
    // room shell
    w.ext(-21, 8, -11, 16, -3.8, -3.4, 'labFloor');
    w.ext(-21, 8, -11, 15.98, -0.64, -0.40, 'concreteDark'); // ceiling: top flush under the snow slab, 2 cm shy of its open south edge
    w.ext(-21.45, 7.6, -10.55, 8.0, -3.75, 0.0, 'concreteDark');
    w.ext(-21.45, 16, -16.45, 16.4, -3.75, 0.0, 'concreteDark');
    w.ext(-21.45, 8, -21.0, 16, -3.75, 0.0, 'concreteDark');
    w.ext(-11.0, 8, -10.55, 16, -3.75, -0.40, 'concreteDark');
    // light fixtures (ceiling fixture flush against the ceiling underside at y = -0.64)
    w.lamp(-16, -0.64, 12, { color: 0xbfdcff, intensity: 16, dist: 12, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.3, lightY: -1.0 });
    // stairwell lamp mounted on the west retaining wall
    w.box(-15.97, -0.75, 19, 0.12, 0.24, 0.7, 'lamp', { solid: false, cast: false, receive: false });
    w.lamp(-15.6, -0.55, 19, { color: 0xbfdcff, intensity: 8, dist: 9, fixture: 'none', lightY: -0.85 });
    // mainframes along north wall
    for (const mx of [-18.6, -15.6, -12.8]) {
      w.box(mx, -3.4, 8.75, 1.5, 2.1, 0.8, 'panel');
      w.box(mx, -2.55, 9.17, 1.05, 0.55, 0.04, 'screen', { solid: false, cast: false });
      w.box(mx - 0.52, -1.3, 9.17, 0.14, 0.05, 0.04, mx === -15.6 ? 'alarmRed' : 'lamp', { solid: false, cast: false });
      w.box(mx + 0.38, -1.3, 9.17, 0.14, 0.05, 0.04, 'screen', { solid: false, cast: false });
    }
    w.pickup('armor', 'armor', -19.6, -3.35, 14.2, { amount: 50 });
    w.pickup('medkit', 'medkit', -12.0, -3.35, 14.7, { amount: 35 });
    w.crate(-19.8, 9.4, -3.4, { size: 1.0 });
    w.box(-13.6, -3.4, 13.0, 1.6, 0.78, 0.9, 'woodDark');
    w.box(-13.6, -2.62, 13.0, 0.6, 0.36, 0.36, 'metalDark', { solid: false });
    w.sign('AUTHORISED PERSONNEL', -18.6, -1.1, 15.82, 2.6, 0.4, Math.PI, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18', size: 40 });
    let dataStarted = false;
    w.interact({
      pos: [-15.6, -2.2, 9.5], radius: 2.3, hold: 1.6, prompt: 'Intercept data backup',
      enabled: () => g.obj('C')?.state === 'active' && !dataStarted,
      use: (game) => {
        dataStarted = true; game.audio.sfx('beep'); game.hud.toast('Mainframes syncing… hold the room', 'item');
        w.timer(3.0, () => { game.completeObjective('C'); game.audio.sfx('beep'); });
      },
    });

    // ---------- path to dam crest ----------
    w.floor(-8, -9.6, 8, 13.0, 0, 'snow');
    w.box(0, 0, 1.6, 6.2, 0.05, 22.6, 'asphalt', { solid: false, cast: false });
    cliff(w, -15, -10, -6.6, 13, 0, 7.5, { seed: 8 });
    cliff(w, 6.6, -10, 15, 13, 0, 8.5, { seed: 9 });
    pine(w, 9.5, 8, 7.8, 6, true); pine(w, -10.5, -3, 7.2, 5.5, true);
    lampPost(w, -5.7, 6, 0, { intensity: 11, dist: 11 });
    lampPost(w, 5.7, -3.5, 0, { intensity: 11, dist: 11 });

    // ---------- ZONE 3: dam crest ----------
    w.floor(-46, -21, 46, -9.6, 0, 'concrete');
    w.ext(-46, -26, 46, -9.6, -27, -0.40, 'concrete', { solid: false, cast: false }); // top flush under the crest slab
    w.box(0, 0.0, -15.2, 92, 0.06, 2.6, 'asphalt', { solid: false, cast: false });
    w.ext(-45.4, -20.55, 1.4, -19.95, 0.0, 1.15, 'concreteDark');
    w.ext(6.6, -20.55, 45.4, -19.95, 0.0, 1.15, 'concreteDark');
    w.ext(-45.6, -21.1, -45.0, -9.6, 0, 3.2, 'concreteDark');
    w.ext(45.0, -21.1, 45.6, -9.6, 0, 3.2, 'concreteDark');
    // south barriers outside the road mouth
    w.ext(-45.6, -10.1, -6.3, -9.5, 0, 1.15, 'concrete'); // ends run 0.3 m into the cliff so no end face sits on the rock face
    w.ext(6.3, -10.1, 45.6, -9.5, 0, 1.15, 'concrete');
    // spillway buttresses & pipes below (visual)
    for (let i = -4; i <= 4; i++) { w.ext(i * 10 - 1.6, -20.6, i * 10 + 1.6, -19.4, -27, 1.4, 'concreteDark', { solid: false, cast: false }); }
    // signage on crest
    w.ext(-24.8, -9.5, -15.2, -9.42, 1.25, 2.25, 'metalDark', { solid: false });
    w.sign('BYELOYE MORE HYDROELECTRIC DAM · UNIT 4', -20, 1.75, -9.41, 8.6, 0.8, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f', size: 46 });
    w.ext(17.2, -9.5, 22.8, -9.42, 1.3, 2.15, 'metalDark', { solid: false });
    w.sign('DANGER — HIGH VOLTAGE', 20, 1.72, -9.41, 5.5, 0.62, 0, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0', size: 50 });
    // water & ice beyond dam
    const water = w.ext(-140, -200, 140, -21.05, -27.4, -25.8, 'water', { solid: false, cast: false, receive: false, tile: 14 });
    const ice1 = w.ext(-90, -70, -30, -30, -25.85, -25.6, 'ice', { solid: false, cast: false });
    const ice2 = w.ext(25, -95, 95, -52, -25.85, -25.6, 'ice', { solid: false, cast: false });
    const ice3 = w.ext(-12, -42, 16, -27, -25.85, -25.6, 'ice', { solid: false, cast: false });
    w.onUpdate((dt, t) => { water.position.y = -26.62 + Math.sin(t * 0.6) * 0.07; });
    rock(w, -110, -70, -25.9, 14, { solid: false }); rock(w, 118, -88, -25.9, 17, { solid: false }); rock(w, 60, -130, -25.9, 20, { solid: false });

    // towers on crest
    const alarmPosts = [];
    function crestTower(tx, tz, stairs) {
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) w.box(tx + dx * 1.46, 0, tz + dz * 1.46, 0.26, 3.3, 0.26, 'woodDark');
      w.box(tx, 3.3, tz, 3.5, 0.24, 3.5, 'woodDark');
      railing(w, tx - 1.75, tz - 1.75, tx + 1.75, tz - 1.65, 3.54);
      railing(w, tx - 1.75, tz - 1.75, tx - 1.65, tz + 1.75, 3.54);
      railing(w, tx + 1.65, tz - 1.75, tx + 1.75, tz + 1.75, 3.54);
      if (!stairs) railing(w, tx - 1.75, tz + 1.65, tx + 1.75, tz + 1.75, 3.54);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) w.box(tx + dx * 1.6, 3.54, tz + dz * 1.6, 0.14, 2.1, 0.14, 'woodDark', { solid: false });
      w.box(tx, 5.64, tz, 4.1, 0.16, 4.1, 'metalDark', { solid: false });
      w.box(tx - 1.15, 3.54, tz + 1.1, 0.8, 0.62, 0.8, 'olive', { solid: false });
    }
    crestTower(-34, -16.2);
    w.stairs(-34, -14.45 + 4.45, 1.6, '-z', 0, 3.54, 4.45, 'woodDark', {}); // top step meets the deck edge at z = -14.45
    crestTower(-10.5, -16.2);
    crestTower(30, -16.2);
    beacon(w, -34, 6.0, -16.2); beacon(w, -10.5, 6.0, -16.2); beacon(w, 30, 6.0, -16.2);
    // alarm posts on crest: A2, A3, A4
    const A2 = alarmPost(w, -34 + 2.5, -12.0, 'alarm2');
    const A3 = alarmPost(w, -10.5 + 2.5, -12.0, 'alarm3');
    const A4 = alarmPost(w, 30 + 2.5, -12.0, 'alarm4');
    // crest props
    crateStack(w, -22, -13.2, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    w.crate(19.5, -13.0, 0, { size: 1.1, drop: { kind: 'medkit', id: 'medkit', amount: 30 } });
    w.crate(20.7, -13.0, 0, { size: 1.1 });
    w.pickup('ammo', 'rifle', -20.4, 0.06, -12.2, { amount: 30 });
    w.pickup('ammo', '9mm', 22.5, 0.06, -12.3, { amount: 21 });
    w.barrel(14.5, -13.4, 0); w.barrel(15.3, -13.2, 0);
    lampPost(w, -17, -17.5, 0, { intensity: 12, dist: 12 });
    lampPost(w, 17, -17.5, 0, { intensity: 12, dist: 12 });
    w.ext(-8, -14.2, -5.2, -13.5, 0, 0.95, 'concrete', {});

    // bungee platform (x 1.6..6.4, z -24.8..-20.4)
    w.ext(1.6, -24.8, 6.4, -20.3, -0.12, 0.04, 'deck');
    w.ext(1.6, -24.8, 1.7, -20.4, 0.04, 1.05, 'metalDark', { solid: false });
    w.ext(6.3, -24.8, 6.4, -20.4, 0.04, 1.05, 'metalDark', { solid: false });
    for (const [bx, bz] of [[1.9, -24.5], [6.1, -24.5]]) w.ext(bx - 0.12, bz - 0.12, bx + 0.12, bz + 0.12, -6, 0, 'metalDark', { solid: false });
    w.ext(1.9, -24.62, 6.1, -24.5, 0.04, 0.16, 'hazard', { solid: false, cast: false });
    w.sign('BUNGEE PLATFORM', 4, 2.35, -20.28, 2.8, 0.52, 0, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0', size: 50 });
    w.box(1.75, 0.04, -20.2, 0.16, 2.5, 0.16, 'metalDark', { solid: false });
    w.box(6.25, 0.04, -20.2, 0.16, 2.5, 0.16, 'metalDark', { solid: false });
    // chain safety bar at platform end (removed when other objectives are done)
    w.ext(1.7, -25.0, 6.3, -24.86, 0.75, 0.9, 'hazard', { solid: false, cast: false });
    w.box(3.99, 0.04, -24.93, 0.14, 0.95, 0.14, 'metalDark', { solid: false });
    const barrier = { minX: 1.6, maxX: 6.4, minY: 0.04, maxY: 1.6, minZ: -25.05, maxZ: -24.84, tag: 'barrier', enabled: true, mat: 'metal' };
    w.solids.push(barrier);
    // sticky note decal near bungee
    let barrierOpen = false;
    const checkOthers = () => {
      if (barrierOpen) return;
      const others = g.objectives.filter((o) => o.diff <= D && o.id !== 'D' && !o.optional);
      if (others.every((o) => o.state === 'done')) { barrierOpen = true; barrier.enabled = false; g.audio.sfx('beep'); g.hud.toast('Platform safety bar released', 'item'); }
    };
    checkOthers();

    // ---------- enemies ----------
    const E = (type, x, z, opts = {}) => w.game.spawnEnemy({ type, x, z, y: opts.y ?? 0, group: 'dam', ...opts });
    E('guard', -4.5, 58.5, { patrol: [[-5, 60], [2.5, 57.5]] });
    E('guard', -10.9, 58.4, { patrol: [[-11.0, 59.0], [-11.0, 55.4]] });
    // tower sniper watches the road junction and tunnel mouth (south-east), not the insertion point
    E('sniper', TX1 - 0.6, TZ1 - 1.2, { y: TPY, yaw: -2.3, stationary: true, dropGun: null, sightRange: 26, tag: 'tower1', hp: 60, name: 'Tower sentry' });
    E('guard', -1.4, 44, { patrol: [[-1.4, 47], [-1.6, 36.5]] });
    E('guard', -2.4, 36.6, { yaw: Math.PI, stationary: true, facingLock: false });
    E('guard', -4.8, 27.4, { patrol: [[-5.2, 31.2], [4.4, 29.6], [4.2, 22.4], [-4.4, 21.2]] });
    E('guard', 7.6, 30.4, { patrol: [[7.4, 32.2], [13.4, 29.4], [13.2, 16.6], [5.4, 16.2]] });
    E('officer', 9.4, 26.4, { patrol: [[9.6, 26.6], [8.3, 22.8]], alarm: A1, alarmRunner: true, weapon: 'dd44' });
    E('guard', 8.8, 23.9, { yaw: Math.PI / 2, stationary: true, patrol: [] });
    E('guard', 0.4, 5.2, { patrol: [[0.6, 9.6], [-0.8, -5.4]] });
    E('guard', -19.4, -13.0, { patrol: [[-24.5, -12.8], [-14, -15.8]] });
    E('guard', 13.4, -13.6, { patrol: [[11.6, -12.6], [24.4, -15.6]] });
    E('guard', -10.5, -16.4, { y: 3.54, yaw: Math.PI, stationary: true, dropGun: null, weapon: 'kf7', tag: 'tower3', hp: 82 });
    E('sniper', 30.2, -16.4, { y: 3.54, yaw: Math.PI, stationary: true, dropGun: null, sightRange: 32, tag: 'tower2', hp: 65 });
    // underground room
    E('guard', -18.4, 12.0, { y: -3.4, patrol: [[-18.4, 11.6], [-18.8, 14.0]] });
    E('guard', -13.6, 13.8, { y: -3.4, patrol: [[-13.6, 14.2], [-16.8, 11.2]] });
    E('officer', -15.6, 10.4, { y: -3.4, yaw: Math.PI, stationary: true, weapon: 'dd44' });
    if (D >= 1) {
      E('guard', 3.6, 17.4, { patrol: [[4.2, 18.6], [4.6, 14.6]], stationary: false });
      E('guard', 22.0, -15.4, { patrol: [[20, -15.2], [32, -13.6]] });
      E('guard', 33.6, 28.4, { patrol: [[34, 29], [32, 20]] });
    }
    if (D >= 2) {
      E('heavy', 3.4, 15.2, { yaw: 0, stationary: false, patrol: [[3.6, 15.6], [-2.5, 20.5]], weapon: 'zmg', hp: 200 });
    }
    // reinforcements come up the approach road behind the outcrop cover (10-12 m from the spawn,
    // hidden from it by the boulder)
    w.reinforcementWaves = [
      [{ type: 'guard', x: 0.4, z: 71.4, y: 0, yaw: 0, group: 'dam' }, { type: 'guard', x: 2.0, z: 70.6, y: 0, yaw: 0, group: 'dam' }, { type: 'guard', x: 1.0, z: 72.6, y: 0, yaw: 0, group: 'dam' }],
      [{ type: 'guard', x: -0.2, z: 72.2, y: 0, yaw: 0, group: 'dam' }, { type: 'guard', x: 2.0, z: 71.8, y: 0, yaw: 0, group: 'dam' }, { type: 'officer', x: 1.2, z: 70.4, y: 0, yaw: 0, group: 'dam', weapon: 'dd44' }],
    ];

    // ---------- waypoints ----------
    w.waypoint(0, 13.4, 'GATE', () => gate.locked, 'obj', 'gate');
    for (const [a, id] of [[A1, 'a1'], [A2, 'a2'], [A3, 'a3'], [A4, 'a4']]) w.waypoint(a.pos.x, a.pos.z, 'ALARM', () => g.obj('A')?.state === 'active' && a.alive, 'obj', id);
    w.waypoint(modemT.pos.x, modemT.pos.z, 'TERMINAL', () => g.obj('B')?.state === 'active', 'obj', 'modem');
    w.waypoint(-13.5, 20.5, 'PUMP ROOM', () => g.obj('C')?.state === 'active', 'obj', 'data');
    w.waypoint(4, -22.8, 'BUNGEE', () => barrierOpen && g.obj('D')?.state === 'active', 'exit', 'bungee');
    w.waypoint(4, -19.0, 'CREST', () => gate.locked, 'info', 'crest');

    // ---------- hooks ----------
    g.hooks.onAlarmDisabled = (game, prop) => {
      const left = game.activeAlarmsLeft();
      game.hud.toast(`Alarm disabled — ${left} remaining`, 'item');
      if (left === 0 && game.obj('A')?.state === 'active') game.completeObjective('A');
    };
    g.hooks.onUpdate = null;

    // ---------- spawn / intro ----------
    // Insertion is off the open road, tucked behind the boulder outcrop and snow-capped crates on
    // the east side of the approach. The outcrop and crates break the sight lines from the tower
    // sentry and the yard patrol; the road and tunnel remain the natural way in.
    w.spawnPoint = { x: 10.2, y: 0.05, z: 77.3, yaw: 0.38 };
    w.introCam = { from: [-24, 17, 50], to: [3.2, 4.4, 29.0], lookFrom: [-2, 3, -8], look: [-1.5, 4.0, -14], dur: 3.6 };

    // periodic check for bungee readiness + bungee exit trigger
    w.onUpdate(() => { checkOthers(); });
    w.trigger(1.55, -28, 6.45, -24.9, -8, 3, (game) => {
      if (game.ending) return;
      if (game.obj('D')?.state === 'active') game.completeObjective('D', game.objectives.some((o) => o.diff <= D && o.id !== 'D' && o.state !== 'done' && o.state !== 'hidden'));
      game.player.frozen = true; game.audio.sfx('whoosh'); game.audio.sfx('jet', { vol: 0.35 });
      game.fx.sparks(new THREE.Vector3(4, 0.5, -24.5), 10, { color: 0xffe0a0, speed: 3 });
      game.hud.flashBanner('BUNGEE JUMP', 'Into the facility', 'info');
      w.timer(0.7, () => game.completeMission());
    });
  },
};
