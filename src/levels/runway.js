// MISSION 03 — RUNWAY. Arkhangelsk airfield, USSR, 1986.
import * as THREE from 'three';
import { getMat } from '../engine/textures.js';
import { cliff, mountains, snowFX, crateStack, beacon, lampPost, watchtower, truck, railing } from './common.js';

function makeJet(w, x, z, ry, id, onKill) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; w.root.add(g);
  const add = (geo, mat, px, py, pz, rx = 0, ryy = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, getMat(mat)); m.position.set(px, py, pz); m.rotation.set(rx, ryy, rz); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };
  add(new THREE.CylinderGeometry(0.72, 0.92, 9.0, 12), 'metal', 0, 1.85, 0, 0, 0, Math.PI / 2);
  add(new THREE.ConeGeometry(0.72, 2.5, 12), 'metalDark', 5.75, 1.85, 0, 0, 0, -Math.PI / 2);
  add(new THREE.CylinderGeometry(0.035, 0.035, 1.8, 5), 'metalDark', 7.6, 1.85, 0, 0, 0, Math.PI / 2);
  add(new THREE.SphereGeometry(0.62, 10, 8), 'glass', 2.5, 2.52, 0, 0, 0, 0, 2.1, 0.55, 0.78);
  for (const s of [1, -1]) {
    add(new THREE.BoxGeometry(3.1, 0.14, 6.4), 'metal', -1.3, 1.78, s * 3.0, 0, -s * 0.36, 0);
    add(new THREE.BoxGeometry(0.7, 0.18, 0.9), 'alarmRed', -1.9, 1.86, s * 5.55, 0, -s * 0.36, 0);
    add(new THREE.BoxGeometry(2.6, 0.52, 0.42), 'metalDark', 0.4, 1.38, s * 1.0);
    add(new THREE.BoxGeometry(1.4, 0.12, 2.0), 'metal', -3.9, 1.95, s * 1.5, 0, s * 0.25, 0);
    // main gear
    add(new THREE.BoxGeometry(0.12, 1.25, 0.12), 'metalDark', 0.2, 1.1, s * 1.5);
    add(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12), 'rubber', 0.2, 0.42, s * 1.5, Math.PI / 2, 0, 0);
  }
  add(new THREE.BoxGeometry(1.85, 0.1, 3.8), 'metal', -4.1, 2.0, 0);
  add(new THREE.BoxGeometry(1.9, 2.3, 0.14), 'metal', -4.2, 3.05, 0);
  add(new THREE.BoxGeometry(0.55, 0.55, 0.16), 'alarmRed', -4.55, 3.45, 0);
  add(new THREE.CylinderGeometry(0.5, 0.68, 1.0, 10), 'metalDark', -4.9, 1.85, 0, 0, 0, Math.PI / 2);
  add(new THREE.BoxGeometry(0.1, 1.05, 0.1), 'metalDark', 3.6, 0.55, 0);
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 12), 'rubber', 3.6, 0.3, 0, Math.PI / 2, 0, 0);
  const prop = w.shootable(g, { kind: 'jet', id, pos: [x, 1.9, z], radius: 3.7, hp: 95, label: 'MiG fighter' });
  prop.onDestroy = (game) => {
    for (let i = 0; i < 3; i++) game.fx.explosion(new THREE.Vector3(x + (Math.random() - 0.5) * 3, 1.8 + Math.random() * 1.2, z + (Math.random() - 0.5) * 3), { radius: 5.6, damage: 115, source: 'tank' });
    g.visible = false;
    const wreck = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.3, 5.2), getMat('black')); wreck.position.set(x, 0.35, z); wreck.rotation.y = ry; wreck.castShadow = true; w.root.add(wreck);
    const wreck2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.9, 0.5), getMat('rust')); wreck2.position.set(x - Math.cos(ry) * 1.2, 1.0, z + Math.sin(ry) * 1.2); wreck2.rotation.set(0.2, ry, 0.3); w.root.add(wreck2);
    let stove = 0; w.onUpdate((dt) => { stove += dt; const tick = Math.floor(stove / 0.28); if (tick !== prop._smokeTick) { prop._smokeTick = tick; if (prop._smokeN === undefined) prop._smokeN = 0; if (prop._smokeN < 26) { prop._smokeN++; game.fx.smoke(new THREE.Vector3(x + (Math.random() - 0.5) * 2.2, 1.4 + Math.random(), z + (Math.random() - 0.5) * 2.2), 1, { size: 1.5, rise: 2.1, spread: 0.4, life: 3.0, alpha: 0.5, color: 0x2c2e30 }); } } });
    if (onKill) onKill(game, prop);
  };
  return prop;
}

export default {
  id: 'runway', code: '03 / I', act: 1, actLabel: 'Act I — Arkhangelsk, USSR · 1986',
  name: 'COLD DEPARTURE', location: 'Arkhangelsk Military Airfield · USSR', date: '12 March 1986 · 17:50',
  music: 'runway', surface: 'snow',
  briefM: `You are blown. The Arkhangelsk field is the only way out: a transport sits on the north apron, fuelled for a diplomatic run and guarded by the garrison's night shift.<br><br>Before you leave, Langley wants teeth in this escape. Two MiG interceptors sit on the eastern apron — burn them where they stand so nobody follows you out. The flight crew is still working around the transport; they will notice a stranger in a parka sooner than the regulars will.`,
  briefQ: `You carry the silenced FN 57 and a Sokol 7 rifle. The garrison keeps a sniper rifle at the base of the watchtower south-east of the apron — take it and sweep the fuel depot and tower before you cross the open ground.<br><br>On Case Officer clearance, level the fuel depot west of the runway. On Deep Cover, use the surveillance camera to photograph the missile crates on the apron — one stack beside the south-east tower, one at the north-west corner of the apron.`,
  tips: [
    'Shoot each MiG until it explodes — rifle rounds into the fuselage work. Keep clear of the blast.',
    'Fuel depot (Case Officer+): one tank going up takes the whole row with it. Shoot from a distance.',
    'Missile crates (Deep Cover): select the camera gadget, aim at the crates and press Fire.',
    'The transport is at the north end of the apron, nose facing west. Board it once your objectives are done.',
    'The watchtower sniper has a clear view of the apron. Deal with him early.'
  ],
  objectives: [
    { id: 'A', text: 'Destroy both MiG fighters', diff: 0 },
    { id: 'B', text: 'Sabotage the fuel depot', diff: 1 },
    { id: 'C', text: 'Photograph the missile crates', diff: 2 },
    { id: 'D', text: 'Board the transport plane', diff: 0 },
  ],
  loadout: (d) => ({
    weapons: [{ id: 'pp7s', clip: 7, reserve: 28 }, { id: 'kf7', clip: 30, reserve: 60 }],
    items: [...(d >= 2 ? [{ id: 'camera', count: 3 }] : []), ...(d >= 1 ? [{ id: 'grenade', count: 2 }] : [])],
  }),

  build(w) {
    const g = w.game, D = g.difficulty;
    // ---------- sky & light ----------
    w.sky({
      top: '#0b1830', horizon: '#d1966a', bottom: '#1a2230', fog: '#9a8f96', fogNear: 30, fogFar: 170,
      sunColor: 0xffbf86, sunIntensity: 2.2, sunPos: [-46, 20, 26], shadowSize: 62, shadowFocus: [0, 0, 0],
      hemiSky: 0x9cb4dc, hemiGround: 0x4a4f5c, hemiIntensity: 0.85,
      sunSprite: true, sunSpriteColor: 'rgba(255,190,120,0.95)', sunSpritePos: [-210, 46, 120], sunSpriteSize: 120,
    });
    mountains(w, [[-100, -140, 80, 66], [20, -170, 100, 84], [120, -130, 80, 66], [170, -20, 70, 60], [-180, -30, 70, 58], [-60, 160, 90, 60], [90, 150, 80, 56]]);
    snowFX(w, { count: 900, area: [90, 26, 110], center: [0, 0, 0], speed: 2.0, size: 0.16, wind: 1.6 });
    beacon(w, -28, 16.9, -32, 0xff3b2a);

    // ---------- ground & boundaries ----------
    w.floor(-44, -52, 44, 52, 0, 'snow');
    w.box(0, 0, 0, 18, 0.06, 100, 'runway', { solid: false, cast: false, tile: 6 });
    for (let z = -46; z <= 44; z += 9) w.box(0, 0.06, z, 0.3, 0.02, 3.6, 'white', { solid: false, cast: false, receive: false });
    for (let z = -46; z <= 46; z += 8) for (const sx of [-8.7, 8.7]) w.box(sx, 0.08, z, 0.2, 0.14, 0.2, 'lamp', { solid: false, cast: false, receive: false });
    w.ext(-44.2, -53, -40, 53, 0, 2.0, 'snow'); w.ext(40, -53, 44.2, 53, 0, 2.0, 'snow');
    w.ext(-44, -53, -4.6, -50, 0, 2.0, 'snow'); w.ext(4.6, -53, 44, -50, 0, 2.0, 'snow');
    w.ext(-44, 50, -4.6, 53, 0, 2.0, 'snow'); w.ext(4.6, 50, 44, 53, 0, 2.0, 'snow');
    w.ext(-4.6, 50, 4.6, 53, 0, 0.05, 'asphalt', { solid: false, cast: false });
    // apron slabs (visual)
    w.ext(10, -32, 37, 34, 0, 0.04, 'concrete', { solid: false, cast: false });
    w.ext(-16, 4, -9.5, 30, 0, 0.04, 'concrete', { solid: false, cast: false });
    w.ext(-38, -16, -19, 3, 0, 0.04, 'concrete', { solid: false, cast: false });

    // ---------- south gate / start ----------
    w.box(-4.6, 0, 46.5, 3.0, 2.9, 3.2, 'concrete'); w.ext(-6.2, 44.8, -3.0, 48.2, 2.9, 3.25, 'metalDark', { solid: false });
    w.sign('ARKHANGELSK — MILITARY AIRFIELD', 0, 2.1, 50.2, 7.5, 0.6, 0, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f', tw: 1024 });
    w.box(-4.6, 3.25, 46.4, 0.14, 1.0, 0.14, 'metalDark', { solid: false });
    w.box(-3.4, 3.25, 46.4, 0.14, 1.0, 0.14, 'metalDark', { solid: false });
    crateStack(w, 5.4, 44.6, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    w.crate(5.2, 42.6, 0, { size: 1.1, drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    w.pickup('ammo', '9mm', -2.2, 0.05, 44.4, { amount: 21 });
    w.pickup('weapon', 'klobb', -31.0, 0.05, 13.6, { ammo: 80 });
    lampPost(w, -2.8, 40.5, 0, { color: 0xdfe8ff, intensity: 22, dist: 18, h: 6.0 });
    lampPost(w, 9.6, 32.5, 0, { color: 0xdfe8ff, intensity: 22, dist: 18, h: 6.0 });

    // watchtower SE with sniper
    watchtower(w, 30, 39, 0, { h: 3.3, mat: 'metalDark', floorMat: 'metalDark', roofMat: 'metalDark' });
    w.pickup('weapon', 'sniper', 26.4, 0.05, 36.6, { ammo: 12 });
    w.crate(25.6, 37.8, 0, { size: 1.0 }); w.crate(25.6, 39.0, 0, { size: 1.0 });
    w.pickup('armor', 'armor', 33.4, 0.05, 36.6, { amount: 50 });

    // ---------- apron: jets ----------
    let jetsDead = 0;
    const jet1 = makeJet(w, 21, 14, 0.35, 'mig1', (game) => { jetsDead++; game.hud.toast(`MiG destroyed — ${jetsDead}/2`, 'item'); if (jetsDead >= 2 && game.obj('A')?.state === 'active') game.completeObjective('A'); });
    const jet2 = makeJet(w, 24, -12, -0.25, 'mig2', (game) => { jetsDead++; game.hud.toast(`MiG destroyed — ${jetsDead}/2`, 'item'); if (jetsDead >= 2 && game.obj('A')?.state === 'active') game.completeObjective('A'); });
    // missile crates (photo targets)
    for (const [mx, mz] of [[29, 30.5], [13.5, -29.5]]) {
      w.box(mx, 0, mz, 2.4, 0.3, 1.3, 'olive');
      for (let i = 0; i < 3; i++) { const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.2, 10), getMat('green')); tube.rotation.z = Math.PI / 2; tube.position.set(mx, 0.62 + i * 0.0, mz - 0.4 + i * 0.4); tube.castShadow = true; w.root.add(tube); }
      w.box(mx, 0.3, mz - 0.62, 2.4, 0.5, 0.1, 'hazard', { solid: false });
      w.pickup('ammo', '9mm', mx - 1.8, 0.05, mz + 1.3, { amount: 21 });
    }
    crateStack(w, 34.6, 4.5, 0, [[0, 0, 0], [0, 0, 1.15], [1.15, 0, 0.55]]);
    crateStack(w, 33.6, -24.5, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    w.crate(35.4, 20, 0, { size: 1.1, drop: { kind: 'medkit', id: 'medkit', amount: 30 } });
    w.barrel(12.5, 10, 0); w.barrel(12.6, 11, 0);
    lampPost(w, 12.0, 26, 0, { color: 0xdfe8ff, intensity: 24, dist: 20, h: 7.0 });
    lampPost(w, 37.0, -2, 0, { color: 0xdfe8ff, intensity: 24, dist: 20, h: 7.0 });
    lampPost(w, 11.0, -22, 0, { color: 0xdfe8ff, intensity: 24, dist: 20, h: 7.0 });

    // ---------- hangar 1 (west) ----------
    w.wallX(-36, -16, 6, 0, 8, 'concreteDark', [], 0.5);
    w.wallX(-36, -16, 28, 0, 8, 'concreteDark', [], 0.5);
    w.wallZ(6, 28, -36, 0, 8, 'concreteDark', [], 0.5);
    w.wallZ(6, 28, -16, 0, 8, 'concreteDark', [{ at: 17, w: 8.0, h: 6.2 }], 0.5);
    w.ext(-36.8, 5.4, -15.2, 28.6, 8, 8.35, 'concreteDark', { cast: false });
    w.ext(-37.0, 5.2, -15.0, 28.8, 8.35, 8.6, 'snow', { solid: false, cast: false });
    w.ext(-16.35, 12.75, -15.65, 13.1, 0, 6.2, 'hazard', { solid: false, cast: false });
    w.ext(-16.35, 20.9, -15.65, 21.25, 0, 6.2, 'hazard', { solid: false, cast: false });
    w.ext(-16.35, 12.75, -15.65, 21.25, 5.95, 6.25, 'hazard', { solid: false, cast: false });
    w.sign('HANGAR 1 — NORTHERN AIR CARGO', -15.72, 7.1, 17, 8.0, 0.75, Math.PI / 2, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f', tw: 1024 });
    w.lamp(-26, 7.75, 12.5, { color: 0xe4eeff, intensity: 26, dist: 24, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.6, fd: 0.5, lightY: 7.0 });
    w.lamp(-26, 7.75, 22.0, { color: 0xe4eeff, intensity: 26, dist: 24, fixture: 'ceiling', fixtureMat: 'lamp', fw: 1.6, fd: 0.5, lightY: 7.0 });
    crateStack(w, -33.6, 10.2, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0], [2.3, 0, 0]]);
    crateStack(w, -33.4, 24.6, 0, [[0, 0, 0], [0, 0, 1.15], [1.15, 0, 0.55]]);
    w.crate(-29.5, 26.2, 0, { size: 1.1, drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    w.pickup('medkit', 'medkit', -18.4, 0.05, 23.6, { amount: 35 });
    w.pickup('weapon', 'dd44', -20.5, 0.95, 25.4, { ammo: 24 });
    w.box(-20.5, 0, 25.4, 1.4, 0.95, 1.0, 'crate');
    w.barrel(-18.2, 8.6, 0); w.barrel(-19.1, 8.5, 0);
    const alarm1 = w.alarm('alarm1', -15.7, 2.6, 10.4, 'x+');
    const cam1 = w.camera('cam1', -15.66, 6.2, 23.6, Math.PI / 2, { sweep: 0.8, range: 24 });
    w.box(-15.72, 5.45, 23.6, 0.16, 0.5, 0.16, 'metalDark', { solid: false });

    // ---------- fuel depot (west, SA+) ----------
    const fuel = [];
    for (const [i, fz] of [[0, -11.0], [1, -6.4], [2, -1.8]]) fuel.push(w.tank('fuel' + i, -31, fz, 0, { hp: 48 }));
    w.box(-31, 0, -6.4, 6.6, 0.08, 13.6, 'hazard', { solid: false, cast: false });
    truck(w, -25.2, -4.6, 0, { mat: 'yellow', ry: Math.PI / 2, len: 5.4, solid: true });
    w.barrel(-22.4, -12.0, 0); w.barrel(-22.6, -13.0, 0); w.barrel(-23.6, -12.4, 0);
    w.box(-20.4, 0, -15.4, 0.16, 2.4, 0.16, 'metalDark', { solid: false }); w.box(-16.6, 0, -15.4, 0.16, 2.4, 0.16, 'metalDark', { solid: false });
    w.sign('FUEL DEPOT — NO SMOKING', -18.5, 2.25, -15.4, 4.0, 0.62, 0, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0' });
    w.box(-20.2, 0, -8.2, 0.14, 4.6, 0.14, 'metalDark', { solid: false });
    const cam2 = w.camera('cam2', -20.1, 4.3, -8.2, -Math.PI / 2, { sweep: 0.65, range: 19 });
    w.ext(-36, -16, -19.4, -15.4, 0, 1.0, 'concrete');
    w.ext(-36, 2, -19.4, 2.6, 0, 1.0, 'concrete');

    // ---------- control tower (decor) ----------
    w.box(-28, 0, -32, 10, 4.2, 10, 'concreteWhite');
    w.door({ id: 'tower-door', x: -23, z: -32, y: 0, w: 1.4, h: 2.3, axis: 'z', mat: 'metalDark', name: 'ATC building', window: true });
    w.ext(-32.6, -36.6, -23.4, -27.4, 4.2, 4.5, 'concreteDark', { solid: false });
    w.box(-28, 4.2, -32, 5.0, 9.4, 5.0, 'concreteDark');
    w.ext(-32, -36, -24, -28, 13.6, 13.9, 'concrete', { solid: false });
    for (const [dx, dz] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) w.box(-28 + dx, 13.9, -32 + dz, 0.28, 2.5, 0.28, 'metalDark', { solid: false });
    w.glass(-32, -36, -24, -36, 14.2, 1.6); w.glass(-32, -28, -24, -28, 14.2, 1.6);
    w.glass(-32, -36, -32, -28, 14.2, 1.6); w.glass(-24, -36, -24, -28, 14.2, 1.6);
    w.ext(-32, -36, -24, -28, 16.2, 16.5, 'metalDark', { solid: false });
    w.box(-28, 16.5, -32, 0.16, 2.2, 0.16, 'metalDark', { solid: false });
    const radar = new THREE.Group(); radar.position.set(-28, 17.6, -32); w.root.add(radar);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 8, 0, 6.283, 0, 0.9), getMat('metal')); dish.rotation.x = 1.2; radar.add(dish);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 6), getMat('metalDark')); mast.position.y = -0.5; radar.add(mast);
    w.onUpdate((dt, t) => { radar.rotation.y = t * 0.9; });
    w.sign('ATC ARKHANGELSK', -25.4, 9.2, -32, 3.4, 0.8, Math.PI / 2, { bg: '#1d2b3b', fg: '#e6dcc4', border: '#d9a93f' });
    w.lamp(-28, 4.1, -32, { color: 0xd8e8ff, intensity: 15, dist: 12, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.8, fd: 0.3, lightY: 3.75 });
    crateStack(w, -25.4, -34.6, 0, [[0, 0, 0], [0, 0, 1.15]]);
    w.pickup('ammo', '9mm', -30.6, 0.05, -25.4, { amount: 21 });
    const alarm2 = w.alarm('alarm2', -22.7, 2.3, -28.6, 'x+');

    // ---------- transport plane (north apron) ----------
    const PZ = -40, PX = 22;
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 24, 18), getMat('white')); fus.rotation.z = Math.PI / 2; fus.position.set(PX, 3.5, PZ); fus.castShadow = true; w.root.add(fus);
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.6, 3.0, 18), getMat('white')); nose.rotation.z = Math.PI / 2; nose.position.set(PX - 13.4, 3.0, PZ); w.root.add(nose);
    const nose2 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), getMat('white')); nose2.scale.set(0.9, 1, 1); nose2.position.set(PX - 14.9, 3.0, PZ); w.root.add(nose2);
    const tailc = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.1, 5.4, 18), getMat('white')); tailc.rotation.z = Math.PI / 2; tailc.position.set(PX + 14.6, 4.2, PZ); w.root.add(tailc);
    w.box(PX - 3, 2.55, PZ, 6.4, 0.5, 31, 'white');                       // wings
    w.box(PX - 3, 2.38, PZ, 6.4, 0.07, 31.1, 'navy', { solid: false, cast: false });
    w.box(PX + 13.6, 4.0, PZ, 2.8, 0.25, 12.5, 'white', { solid: false }); // tailplane
    w.box(PX + 14.4, 7.4, PZ, 3.8, 6.2, 0.4, 'navy', { solid: false });    // fin
    w.box(PX + 15.2, 9.6, PZ, 1.6, 1.6, 0.44, 'gold', { solid: false });
    for (const ez of [-12.2, -8.4, 8.4, 12.2]) {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 3.6, 12), getMat('metal')); eng.rotation.z = Math.PI / 2; eng.position.set(PX - 4.6, 1.75, PZ + ez); eng.castShadow = true; w.root.add(eng);
      const prop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.26), getMat('metalDark')); prop.position.set(PX - 6.5, 1.75, PZ + ez); w.root.add(prop);
    }
    w.box(PX - 0.5, 3.5, PZ + 2.62, 24.1, 0.5, 0.06, 'navy', { solid: false, cast: false });
    for (let i = 0; i < 9; i++) w.box(PX - 6.5 + i * 1.9, 4.5, PZ + 2.55, 0.8, 0.55, 0.08, 'black', { solid: false, cast: false });
    w.box(PX - 11.6, 4.7, PZ + 1.55, 1.3, 0.7, 0.1, 'black', { solid: false, cast: false });
    w.box(PX - 11.6, 4.7, PZ - 1.55, 1.3, 0.7, 0.1, 'black', { solid: false, cast: false });
    w.box(PX - 11.5, 2.1, PZ + 2.42, 2.6, 2.1, 0.1, 'metalDark', { solid: false, cast: false });
    w.sign('NORTHERN AIR CARGO', PX - 1.5, 3.55, PZ + 2.67, 6.2, 0.62, 0, { bg: '#1c2738', fg: '#e8dcc0', border: '#d9a93f' });
    // gear & wheels
    for (const gx of [PX - 9.5, PX + 0.5, PX + 10.5]) {
      w.box(gx, 0, PZ, 0.3, 1.6, 0.3, 'metalDark', { solid: false });
      w.ext(gx - 0.5, PZ - 3.1, gx + 0.5, PZ - 2.8, 0.4, 1.5, 'rubber', { solid: false, cast: false });
      w.box(gx, 0.82, PZ + 2.8, 0.9, 0.9, 0.24, 'rubber', { solid: false });
      w.box(gx, 0.82, PZ - 2.8, 0.9, 0.9, 0.24, 'rubber', { solid: false });
    }
    w.solids.push({ minX: PX - 16.2, maxX: PX + 17.5, minY: 0, maxY: 6.2, minZ: PZ - 2.7, maxZ: PZ + 2.7, tag: 'world', enabled: true, mat: 'metal' });
    // boarding steps (west of nose)
    w.box(PX - 17.6, 0, PZ, 1.5, 0.62, 2.6, 'metalDark'); w.box(PX - 19.0, 0, PZ, 1.3, 0.3, 2.6, 'metalDark');
    w.ext(PX - 17.0, PZ - 1.4, PX - 16.6, PZ - 1.2, 0.62, 2.6, 'hazard', { solid: false, cast: false });
    w.ext(PX - 17.0, PZ + 1.2, PX - 16.6, PZ + 1.4, 0.62, 2.6, 'hazard', { solid: false, cast: false });
    crateStack(w, PX - 20.5, PZ + 6.5, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    w.crate(PX - 19.2, PZ - 7.5, 0, { size: 1.1, drop: { kind: 'medkit', id: 'medkit', amount: 30 } });
    w.barrel(PX - 22.5, PZ - 3.0, 0); w.barrel(PX - 23.4, PZ - 2.8, 0);
    lampPost(w, 4.6, PZ + 7.0, 0, { color: 0xdfe8ff, intensity: 26, dist: 22, h: 7.5 });
    lampPost(w, 39.5, PZ + 7.5, 0, { color: 0xdfe8ff, intensity: 22, dist: 20, h: 7.5 });

    // ---------- enemies ----------
    const E = (type, x, z, opts = {}) => w.game.spawnEnemy({ type, x, z, y: opts.y ?? 0, group: 'rw', ...opts });
    E('guard', 1.4, 41.2, { patrol: [[1.6, 42.6], [-0.8, 34.2]] });
    E('guard', 6.8, 38.4, { patrol: [[6.6, 38.6], [10.8, 31.6]] });
    E('guard', -7.2, 41.6, { yaw: Math.PI, stationary: true });
    E('sniper', 30, 39.2, { y: 3.56, yaw: 0, stationary: true, dropGun: null, sightRange: 34, tag: 'tower-sniper', hp: 62 });
    E('guard', -2.4, 22.0, { patrol: [[-2.2, 26.0], [-2.6, 8.0]] });
    E('guard', 2.2, 2.0, { patrol: [[2.0, 8.0], [2.6, -12.0]] });
    E('guard', -6.0, -22.0, { patrol: [[-5.8, -18.0], [-2.6, -36.0]] });
    // hangar 1
    E('guard', -26, 17.4, { patrol: [[-29.8, 16.8], [-19.2, 16.8], [-20.8, 12.0]] });
    E('guard', -22.4, 23.2, { patrol: [[-22.2, 23.4], [-31.0, 20.4], [-30.6, 12.4]] });
    E('officer', -26.2, 9.2, { patrol: [[-26.2, 9.6], [-19.6, 10.4]], alarm: alarm1, alarmRunner: true, weapon: 'dd44' });
    // apron
    E('guard', 15.6, 13.6, { patrol: [[14.6, 12.6], [22.6, 4.6], [32.8, 8.6]] });
    E('guard', 27.6, -6.4, { patrol: [[28.2, -6.8], [15.6, -16.4], [12.6, 2.4]] });
    E('guard', 33.0, 16.6, { patrol: [[32.6, 17.4], [12.2, 24.4]] });
    E('officer', 16.4, 27.2, { patrol: [[16.6, 27.6], [7.2, 34.4], [5.4, 22.4]], weapon: 'dd44' });
    // fuel depot
    E('guard', -24.6, -10.4, { patrol: [[-24.4, -10.6], [-34.4, -13.6], [-34.2, -0.6]] });
    E('guard', -26.4, -14.0, { yaw: 0, stationary: true });
    // tower base
    E('guard', -20.6, -28.4, { patrol: [[-20.6, -28.0], [-20.8, -38.0], [-14.4, -41.4]] });
    E('guard', -26.0, -25.6, { patrol: [[-26.2, -25.8], [-33.6, -21.4]] });
    // plane crew
    E('crew', 4.8, -35.6, { patrol: [[4.8, -35.6], [4.4, -28.4], [9.6, -25.6]] });
    E('crew', 38.4, -34.6, { patrol: [[38.2, -34.4], [37.4, -22.0]] });
    E('crew', 6.4, -43.4, { yaw: Math.PI / 2, stationary: true });
    if (D >= 1) {
      E('heavy', -28.4, -32.0 + 6.8, { yaw: 0, stationary: true, weapon: 'zmg', hp: 190, name: 'Depot heavy' });
      E('shotgunner', 14.4, 18.6, { patrol: [[14.2, 18.4], [4.6, 16.6], [4.2, 30.4]] });
      E('guard', -30.8, 22.6, { yaw: 0, stationary: true });
    }
    if (D >= 2) {
      E('guard', 36.2, -28.6, { patrol: [[36.0, -28.4], [12.6, -34.6]] });
      E('officer', 24.4, 28.4, { patrol: [[24.2, 28.6], [34.6, 25.0], [33.6, 10.6]], weapon: 'dd44' });
      E('sniper', -8.4, 0.4, { yaw: 0.4, stationary: true, sightRange: 30, name: 'Runway marksman' });
      E('guard', -25.6, -20.6, { yaw: 0, stationary: true });
    }
    w.reinforcementWaves = [
      [{ type: 'guard', x: -4.9, z: 36.4, y: 0, yaw: 0, group: 'rw' }, { type: 'guard', x: -3.7, z: 35.8, y: 0, yaw: 0, group: 'rw' }, { type: 'guard', x: -6.1, z: 36.0, y: 0, yaw: 0, group: 'rw' }],
      [{ type: 'guard', x: -5.7, z: 36.2, y: 0, yaw: 0, group: 'rw' }, { type: 'guard', x: -4.2, z: 35.6, y: 0, yaw: 0, group: 'rw' }, { type: 'officer', x: -3.3, z: 36.6, y: 0, yaw: 0, group: 'rw', weapon: 'dd44' }],
    ];

    // ---------- photo targets (C) ----------
    let photos = 0;
    const photoDone = (game, label) => { photos++; game.hud.toast(`Photograph secured — ${photos}/2`, 'item'); if (photos >= 2 && game.obj('C')?.state === 'active') game.completeObjective('C'); };
    const p1 = w.target('photo', 29, 0.8, 30.5, () => photoDone(g, 'Missile crates'), { label: 'Missile crates' });
    const p2 = w.target('photo', 13.5, 0.8, -29.5, () => photoDone(g, 'Missile crates'), { label: 'Missile crates' });

    // ---------- fuel completion ----------
    let fuelDead = 0;
    g.hooks.onTankDestroyed = (game, prop) => {
      if (!prop.id?.startsWith('fuel')) return;
      fuelDead++; game.hud.toast(`Fuel tank destroyed — ${fuelDead}/3`, 'item');
      if (fuelDead >= 3 && game.obj('B')?.state === 'active') game.completeObjective('B');
    };
    g.hooks.onCameraDestroyed = (game) => { game.hud.toast('Camera disabled', 'item'); };

    // ---------- boarding (D) ----------
    w.interact({
      pos: [PX - 20.2, 1.3, PZ], radius: 2.4, hold: 1.2, prompt: 'Board the transport plane',
      enabled: () => g.obj('D')?.state === 'active' && g.allOtherDone('D'),
      use: (game) => {
        game.completeObjective('D', true); game.player.frozen = true;
        game.audio.sfx('jet'); game.hud.flashBanner('TAKE-OFF', 'Wheels up — Arkhangelsk behind you', 'info');
        w.timer(1.2, () => game.completeMission());
      },
    });
    const boardHint = w.interact({ pos: [PX - 20.2, 1.3, PZ], radius: 2.4, hold: 0, prompt: 'Transport — finish your objectives first', enabled: () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), use: (game) => { game.audio.sfx('locked'); } });

    // ---------- waypoints ----------
    w.waypoint(21, 14, 'MiG', () => g.obj('A')?.state === 'active' && jet1.alive, 'obj', 'jet1');
    w.waypoint(24, -12, 'MiG', () => g.obj('A')?.state === 'active' && jet2.alive, 'obj', 'jet2');
    w.waypoint(-31, -6.4, 'FUEL', () => g.obj('B')?.state === 'active' && fuel.some((f) => f.alive), 'obj', 'fuel');
    w.waypoint(29, 30.5, 'PHOTO', () => g.obj('C')?.state === 'active' && !p1.done, 'obj', 'p1');
    w.waypoint(13.5, -29.5, 'PHOTO', () => g.obj('C')?.state === 'active' && !p2.done, 'obj', 'p2');
    w.waypoint(PX - 19, PZ, 'TRANSPORT', () => g.obj('D')?.state === 'active' && g.allOtherDone('D'), 'exit', 'plane');

    // ---------- spawn / intro ----------
    // Insertion is the pocket south of the gate pillar, off the runway axis and hidden from the
    // apron, the tower and the patrols; the view looks east past the pillar into the airfield.
    w.spawnPoint = { x: -4.8, y: 0.05, z: 49.5, yaw: -1.25 };
    w.introCam = { from: [-14, 16, 56], to: [-3.5, 4.2, 46.5], lookFrom: [10, 3, 4], look: [10, 3, -8], dur: 3.8 };
  },
};
