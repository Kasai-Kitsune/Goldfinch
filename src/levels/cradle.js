// MISSION 09 — CRADLE. La Cuna, the GOLDFINCH cradle over the caldera, Isla Ceniza, 2001.
import * as THREE from 'three';
import { getMat } from '../engine/textures.js';
import { cliff, mountains, rock, crateStack, computer, beacon, lampPost } from './common.js';

export default {
  id: 'cradle', code: '09 / III', act: 3, actLabel: 'Act III — Isla Ceniza · 2001',
  name: 'GOLDFINCH', location: 'La Cuna · Caldera of Isla Ceniza', date: '14 March 2001 · 07:40',
  music: 'cradle', surface: 'metal',
  briefM: `This is it. La Cuna — the cradle — is a steel platform slung across the caldera of Isla Ceniza, and at its heart sits GOLDFINCH's command core. Silas Kane is here in person, with his best people. So is Voss — the partner they called 006, the man who was already inside the dam in 1986.<br><br>Voss has sold GOLDFINCH to the highest bidder and means to walk away. We cannot reach him — not yet. But we can take his prize from him. Get across the gantry, put a burst into the core, and get off the cradle before it comes apart. When the core goes, the cradle will not last long. The lift on the arrival platform is your only way out.`,
  briefQ: `FN 57 and a Velox PDW, with grenades and mines. Stay on the gantry and the deck — everything below is magma. Silas Kane wears heavy armour and carries an Velox PDW; he is dangerous at any range, so break his line of sight with the core, the pylons and the sheds.<br><br>On Secret Agent clearance, kill Silas Kane. On 00 Agent, also destroy both uplink dishes at the north end of the deck. The GOLDFINCH core is volatile when hit — stand clear. Once it goes, a collapse timer starts: reach the lift on the arrival platform before it runs out.`,
  tips: [
    'Cross the gantry from the arrival platform to the cradle deck. The lift back out is on the arrival platform behind you.',
    'Silas Kane (armoured, Velox PDW) guards the core. Use the core, the pylons and the two sheds for cover.',
    'The GOLDFINCH core is the big machine at the centre of the deck. Stand well back when you shoot it — the blast is large.',
    'Both uplink dishes sit at the north end of the deck, left and right.',
    'Shooting the core starts a collapse countdown. Run for the lift on the arrival platform at once.'
  ],
  objectives: [
    { id: 'A', text: 'Destroy the GOLDFINCH core', diff: 0 },
    { id: 'B', text: 'Neutralise Silas Kane', diff: 1 },
    { id: 'C', text: 'Destroy both uplink dishes', diff: 2 },
    { id: 'D', text: 'Escape by the cradle lift', diff: 0 },
  ],
  loadout: (d) => ({
    weapons: [{ id: 'pp7s', clip: 7, reserve: 35 }, { id: 'rcp90', clip: 80, reserve: 200 }],
    items: [...(d >= 1 ? [{ id: 'grenade', count: 2 }, { id: 'mine', count: 2 }] : [])],
  }),

  build(w) {
    const g = w.game, D = g.difficulty;
    // ---------- sunset over the caldera ----------
    w.sky({ top: '#1b2344', horizon: '#ff8a4a', bottom: '#2a0f0a', fog: '#5a2c22', fogNear: 34, fogFar: 150, sunIntensity: 1.05, sunColor: 0xffa060, sunPos: [46, 9, 34], hemiSky: 0x5a6a9a, hemiGround: 0xff6a2a, hemiIntensity: 0.78, ambient: [0x4a3a40, 0.32] });
    // ---------- magma sea & caldera walls ----------
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a1a });
    const lava = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), lavaMat); lava.rotation.x = -Math.PI / 2; lava.position.set(0, -5.2, -10); w.root.add(lava);
    w.onUpdate((dt, t) => { lavaMat.color.setHSL(0.04 + Math.sin(t * 0.9) * 0.012, 1.0, 0.45 + Math.sin(t * 1.7) * 0.05); });
    cliff(w, -74, -74, -40, 44, -7, 40, { seed: 11 }); cliff(w, 40, -74, 74, 44, -7, 40, { seed: 12 }); cliff(w, -74, -92, 74, -62, -7, 44, { seed: 13 });
    cliff(w, -40, 52, 40, 66, -7, 16, { seed: 14 });
    rock(w, -24, 22, -5, 7, { solid: false }); rock(w, 26, 16, -5, 8, { solid: false }); rock(w, 22, -32, -5, 9, { solid: false }); rock(w, -27, -28, -5, 8, { solid: false }); rock(w, -10, -38, -4, 6, { solid: false });
    mountains(w, [[-30, -86, 30, 52], [12, -96, 34, 58], [50, -76, 26, 44], [-66, -50, 24, 40], [70, -40, 24, 42], [-72, 10, 22, 36], [74, 16, 22, 38]], 'rock');
    w.lamp(-9, -2.4, 21, { color: 0xff7a2a, intensity: 36, dist: 30, fixture: 'none', lightY: -3.4 });
    w.lamp(9, -2.4, 21, { color: 0xff7a2a, intensity: 36, dist: 30, fixture: 'none', lightY: -3.4 });
    w.lamp(-14, -2.4, -32, { color: 0xff7a2a, intensity: 30, dist: 28, fixture: 'none', lightY: -3.4 });
    w.lamp(14, -2.4, -32, { color: 0xff7a2a, intensity: 30, dist: 28, fixture: 'none', lightY: -3.4 });

    // ---------- arrival platform (x -7..7, z 34..47) ----------
    w.ext(-7, 34, 7, 47, -1.4, 0, 'concrete');
    w.ext(-7.2, 34.2, -7, 47, 0, 1.05, 'metalDark'); w.ext(7, 34.2, 7.2, 47, 0, 1.05, 'metalDark');
    w.ext(-7.2, 34.0, -2.5, 34.2, 0, 1.05, 'metalDark'); w.ext(2.5, 34.0, 7.2, 34.2, 0, 1.05, 'metalDark');
    w.ext(-7.2, 34.0, 7.2, 34.2, 1.05, 1.1, 'hazard', { solid: false, cast: false });
    w.ext(-7.2, 34.2, -7, 47, 1.05, 1.1, 'hazard', { solid: false, cast: false }); w.ext(7, 34.2, 7.2, 47, 1.05, 1.1, 'hazard', { solid: false, cast: false });
    w.ext(-1.8, 35.2, 1.8, 35.5, 0, 0.03, 'hazard', { solid: false, cast: false });
    // lift facade on the cliff side (D)
    w.ext(-7.2, 46.8, 7.2, 47.4, 0, 6.2, 'concreteDark');
    w.box(-2.1, 0.02, 46.7, 0.6, 3.3, 0.3, 'metalDark', { solid: false }); w.box(2.1, 0.02, 46.7, 0.6, 3.3, 0.3, 'metalDark', { solid: false });
    w.box(0, 3.32, 46.7, 4.8, 0.6, 0.3, 'metalDark', { solid: false });
    w.box(0, 0.02, 46.72, 3.6, 3.1, 0.12, 'metal', { solid: false });
    w.box(0, 1.56, 46.66, 0.07, 3.05, 0.05, 'black', { solid: false, cast: false });
    w.ext(-1.8, 46.6, -1.5, 46.68, 0.0, 0.28, 'hazard', { solid: false, cast: false }); w.ext(-1.8, 46.6, -1.5, 46.68, 2.9, 3.2, 'hazard', { solid: false, cast: false });
    w.sign('LIFT — SUBLEVEL 4', 0, 3.98, 46.56, 3.6, 0.5, 0, { bg: '#12331f', fg: '#b9f5c6', border: '#3f9b5e', emissive: true });
    w.box(0, 3.56, 46.58, 0.5, 0.34, 0.2, 'lamp', { solid: false, cast: false });
    crateStack(w, 4.6, 36.2, 0, [[0, 0, 0], [0, 0, 1.1]]);
    w.crate(-4.1, 45.4, 0, { size: 1.0, drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    // platform cover: a caldera boulder hides the insertion point from the bridge and the deck
    rock(w, -3.2, 42.2, 0, 2.3, {});
    w.pickup('armor', 'armor', 3.6, 0.05, 43.6, { amount: 50 });
    w.pickup('medkit', 'medkit', -3.8, 0.05, 37.6, { amount: 30 });
    w.pickup('ammo', '9mm', 4.0, 0.05, 39.4, { amount: 21 });
    lampPost(w, -5.8, 43.0, 0, { color: 0xffc98a, intensity: 22, dist: 17, h: 5.0 });
    lampPost(w, 5.8, 38.4, 0, { color: 0xffc98a, intensity: 20, dist: 16, h: 5.0 });

    // ---------- gantry bridge (x -2.5..2.5, z 10..34) ----------
    w.ext(-2.5, 10, 2.5, 34.4, -0.5, 0, 'metal');
    w.ext(-2.6, 10, -2.4, 34.4, 0, 1.08, 'metalDark'); w.ext(2.4, 10, 2.6, 34.4, 0, 1.08, 'metalDark');
    w.ext(-2.6, 10, -2.4, 34.4, 1.08, 1.13, 'hazard', { solid: false, cast: false }); w.ext(2.4, 10, 2.6, 34.4, 1.08, 1.13, 'hazard', { solid: false, cast: false });
    for (const bz of [16, 22, 28]) { w.box(-2.4, -4.4, bz, 0.3, 4.4, 0.3, 'rust', { solid: false }); w.box(2.4, -4.4, bz, 0.3, 4.4, 0.3, 'rust', { solid: false }); w.ext(-2.4, bz - 0.12, 2.4, bz + 0.12, -0.9, -0.5, 'metalDark', { solid: false }); }
    lampPost(w, -2.0, 26.0, 0, { color: 0xffc98a, intensity: 16, dist: 13, h: 4.2 });
    lampPost(w, 2.0, 17.0, 0, { color: 0xffc98a, intensity: 16, dist: 13, h: 4.2 });
    w.pickup('ammo', 'rifle', 1.4, 0.05, 21.6, { amount: 30 });

    // ---------- cradle deck (x -18..18, z -26..10) ----------
    w.ext(-18, -26, 18, 10, -1.0, 0, 'deck');
    w.wallX(-18, 18, 10, 0, 1.1, 'metalDark', [{ at: 0, w: 5.0, h: 1.1 }], 0.3);
    w.wallX(-18, 18, -26, 0, 1.1, 'metalDark', [], 0.3);
    w.wallZ(-26, 10, -18, 0, 1.1, 'metalDark', [], 0.3); w.wallZ(-26, 10, 18, 0, 1.1, 'metalDark', [], 0.3);
    w.ext(-16.2, -25.78, -2.7, -25.62, 1.12, 1.17, 'hazard', { solid: false, cast: false }); w.ext(2.7, -25.78, 16.2, -25.62, 1.12, 1.17, 'hazard', { solid: false, cast: false });
    w.ext(-17.78, -25.6, -17.62, 9.0, 1.12, 1.17, 'hazard', { solid: false, cast: false }); w.ext(17.62, -25.6, 17.78, 9.0, 1.12, 1.17, 'hazard', { solid: false, cast: false });
    // support pylons & overhead frame
    for (const [px, pz] of [[-16.4, 7.6], [16.4, 7.6], [-16.4, -8.6], [16.4, -8.6]]) {
      w.box(px, -5.2, pz, 2.0, 13.4, 2.0, 'rust');
      w.box(px, 0.2, pz, 2.12, 0.5, 2.12, 'hazard', { solid: false, cast: false });
      w.box(px, 8.2, pz, 2.5, 0.5, 2.5, 'metalDark', { solid: false });
      beacon(w, px, 8.8, pz, 0xff5040);
    }
    w.box(-16.4, 8.0, -0.5, 0.45, 0.5, 16.6, 'metalDark', { solid: false }); w.box(16.4, 8.0, -0.5, 0.45, 0.5, 16.6, 'metalDark', { solid: false });
    w.box(0, 8.0, 7.6, 33.2, 0.5, 0.4, 'metalDark', { solid: false }); w.box(0, 8.0, -8.6, 33.2, 0.5, 0.4, 'metalDark', { solid: false });
    w.box(-8.2, 6.4, -8.0, 16.0, 0.4, 0.5, 'metalDark', { solid: false }); w.box(8.2, 6.4, -8.0, 16.0, 0.4, 0.5, 'metalDark', { solid: false });

    // ---------- the GOLDFINCH core (A) ----------
    const CX = 0, CZ = -8;
    w.box(CX, 0, CZ, 6.6, 0.5, 6.6, 'metalDark');
    w.box(CX, 0.3, CZ, 6.9, 0.24, 6.9, 'hazard', { solid: false, cast: false });
    const coreMat = new THREE.MeshStandardMaterial({ map: getMat('metal').map, metalness: 0.55, roughness: 0.4, color: 0x9fb2c4 });
    const coreBody = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 5.0, 20), coreMat); coreBody.position.set(CX, 0.5 + 2.5, CZ); coreBody.castShadow = true; w.root.add(coreBody);
    const coreRings = [];
    for (let i = 0; i < 4; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3 - i * 0.05, 0.1, 8, 28), getMat('screen')); ring.rotation.x = Math.PI / 2; ring.position.set(CX, 1.15 + i * 1.05, CZ); coreRings.push(ring); w.root.add(ring); }
    const coreTop = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.1, 0.9, 20), getMat('metalDark')); coreTop.position.set(CX, 5.95, CZ); coreTop.castShadow = true; w.root.add(coreTop);
    const coreFinial = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 12), getMat('gold')); coreFinial.position.set(CX, 7.05, CZ); w.root.add(coreFinial);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; w.box(CX + Math.cos(a) * 2.85, 0, CZ + Math.sin(a) * 2.85, 0.4, 4.6, 0.4, 'metalDark'); }
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; w.box(CX + Math.cos(a) * 2.0, 1.2 + i * 0.9, CZ + Math.sin(a) * 2.0, 0.14, 0.14, 2.4, 'rubber', { ry: -a + Math.PI / 2, solid: false }); }
    w.sign('GOLDFINCH — NÚCLEO DE MANDO', CX, 2.2, CZ + 4.2, 4.0, 0.44, 0, { bg: '#1a1410', fg: '#ffcf6a', border: '#ffcf6a', size: 44 });
    w.box(CX - 1.7, 0, CZ + 3.9, 0.14, 3.0, 0.14, 'metalDark', { solid: false }); w.box(CX + 1.7, 0, CZ + 3.9, 0.14, 3.0, 0.14, 'metalDark', { solid: false });
    const coreLight = w.lamp(CX, 5.4, CZ + 3.2, { color: 0x5fe0d0, intensity: 16, dist: 18, fixture: 'none', lightY: 4.6 });
    const core = w.shootable(coreBody, { kind: 'core', id: 'goldfinchcore', pos: [CX, 3.0, CZ], radius: 3.0, hp: 240, label: 'GOLDFINCH core' });
    const col = { on: false, left: 0, warned30: false, warned10: false, boomT: 0 };
    w.collapseState = col;
    let coreDead = false;
    core.onDestroy = (game) => {
      coreDead = true; coreBody.visible = false; for (const r of coreRings) r.visible = false; coreTop.visible = false; coreFinial.position.y = 1.2; coreFinial.rotation.z = 1.1; coreLight.intensity = 0.5; coreLight.color.setHex(0xff5a2a);
      game.fx.explosion(new THREE.Vector3(CX, 3.0, CZ), { radius: 6.4, damage: 150, source: 'tank' });
      game.fx.smoke(new THREE.Vector3(CX, 3.2, CZ), 12, { size: 2.0, rise: 1.8, spread: 1.8, life: 4.0, alpha: 0.6, color: 0x24262a });
      game.fx.sparks(new THREE.Vector3(CX, 3.6, CZ), 30, { color: 0x7ff0e6, speed: 8, spread: 1.4, size: 0.1, life: 0.9 });
      if (game.obj('A')?.state === 'active') game.completeObjective('A');
      if (!col.on) { col.on = true; col.left = [118, 94, 76][D]; game.audio.setCue('descent'); game.hud.flashBanner('CORE DESTROYED', 'The cradle is coming apart — get to the lift', 'warn'); game.audio.sfx('alarm'); game.hud.subtitle('Voss: No! You fool — the cradle will take us both!', 3.2); w.timer(2.2, () => { const v = g.enemies.find((e) => e.name === 'Voss'); if (v) { v.pos.set(-70, 0, -80); if (v.char?.group) v.char.group.visible = false; } game.audio.sfx('jet', { vol: 0.55 }); game.hud.toast('Voss is gone — his helicopter is lifting off', 'warn'); }); }
    };
    w.onUpdate((dt, t) => {
      if (!coreDead) coreLight.intensity = 13 + Math.sin(t * 2.6) * 4;
      if (!col.on) return;
      col.left -= dt; col.boomT -= dt;
      if (col.boomT <= 0 && g.phase === 'playing' && !g.ending) {
        col.boomT = 0.42 + Math.random() * 0.3;
        const rx = -16 + Math.random() * 32, rz = -24 + Math.random() * 32;
        g.fx.sparks(new THREE.Vector3(rx, 0.6 + Math.random() * 2.0, rz), 9, { color: 0xffb060, speed: 4, spread: 1.1, size: 0.08, life: 0.5 });
        if (Math.random() < 0.5) g.fx.smoke(new THREE.Vector3(rx, 0.4, rz), 1, { size: 1.2, rise: 1.2, spread: 0.8, life: 1.8, alpha: 0.4, color: 0x2c2c30 });
        if (Math.random() < 0.6) g.player.addShake(0.18);
      }
      if (!col.warned30 && col.left <= 30) { col.warned30 = true; g.hud.toast('30 seconds!', 'warn'); g.audio.sfx('beep'); }
      if (!col.warned10 && col.left <= 10) { col.warned10 = true; g.hud.toast('10 seconds — MOVE!', 'warn'); g.audio.sfx('beep'); g.audio.sfx('beep', { delay: 0.15 }); }
      if (col.left <= 0) { col.on = false; if (g.phase === 'playing' && !g.ending) g.fail('CRADLE COLLAPSED', 'Agent Crow went down with the cradle. GOLDFINCH is lost — for now.'); }
    });
    w.ext(CX - 4.6, CZ - 4.6, CX + 4.6, CZ + 4.6, -0.02, 0.02, 'hazard', { solid: false, cast: false }).visible = false;

    // ---------- generator shed (west) ----------
    w.wallX(-17, -10, -4, 0, 3.2, 'panel', [], 0.25); w.wallX(-17, -10, 3, 0, 3.2, 'panel', [], 0.25);
    w.wallZ(-4, 3, -17, 0, 3.2, 'panel', [], 0.25);
    w.wallZ(-4, 3, -10, 0, 3.2, 'panel', [{ at: -0.5, w: 1.8, h: 2.4 }], 0.25);
    w.ceil(-17.2, -4.2, -9.8, 3.2, 3.2, 'metalDark');
    w.ext(-16.8, -3.8, -10.1, 2.8, -0.05, 0.025, 'concreteDark', { solid: false, cast: false });
    w.box(-14.6, 0, -1.6, 2.2, 1.7, 2.8, 'metalDark'); w.box(-14.6, 0.3, -1.6, 2.3, 0.2, 2.9, 'hazard', { solid: false, cast: false });
    w.box(-13.45, 1.1, -1.6, 0.14, 0.4, 1.6, 'screen', { solid: false, cast: false });
    w.box(-15.6, 1.7, -1.6, 0.3, 0.3, 3.0, 'rust', { solid: false });
    w.pickup('armor', 'armor', -11.4, 0.05, 1.8, { amount: 50 });
    w.pickup('ammo', 'rifle', -16.0, 0.05, 2.0, { amount: 30 });
    w.pickup('gadget', 'grenade', -11.6, 0.05, -2.8, { count: 2 });
    w.lamp(-13.6, 3.1, -0.6, { color: 0xffd8a8, intensity: 16, dist: 11, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 2.8 });

    // ---------- arming station (east) ----------
    w.wallZ(-18, -10, 10, 0, 3.2, 'panel', [{ at: -14, w: 1.8, h: 2.4 }], 0.25);
    w.wallZ(-18, -10, 17, 0, 3.2, 'panel', [], 0.25);
    w.wallX(10, 17, -18, 0, 3.2, 'panel', [], 0.25); w.wallX(10, 17, -10, 0, 3.2, 'panel', [], 0.25);
    w.ceil(9.8, -18.2, 17.2, -9.8, 3.2, 'metalDark');
    w.ext(10.1, -17.8, 16.8, -10.2, -0.05, 0.025, 'tile', { solid: false, cast: false });
    computer(w, 16.2, -12.8, 0, -Math.PI / 2, { w: 1.7, h: 1.9 }); computer(w, 16.2, -15.6, 0, -Math.PI / 2, { w: 1.7, h: 1.9 });
    crateStack(w, 11.0, -16.8, 0, [[0, 0, 0]]);
    w.pickup('medkit', 'medkit', 15.4, 0.05, -11.0, { amount: 30 });
    w.pickup('ammo', '9mm', 12.6, 0.05, -17.0, { amount: 21 });
    w.pickup('weapon', 'autoshot', 14.6, 0.05, -13.6, { ammo: 15 });
    w.pickup('ammo', 'shell', 15.2, 0.05, -14.6, { amount: 15 });
    w.lamp(13.6, 3.1, -14.0, { color: 0xbfe0ff, intensity: 17, dist: 12, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 2.8 });

    // ---------- uplink dishes (C) ----------
    const dishes = [];
    const makeDish = (id, x, z) => {
      w.box(x, 0, z, 2.0, 1.2, 2.0, 'metalDark');
      w.box(x, 0.2, z, 2.12, 0.3, 2.12, 'hazard', { solid: false, cast: false });
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.4, 10), getMat('metal')); mast.position.set(x, 2.2, z); mast.castShadow = true; w.root.add(mast);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.7, 0.9, 18), getMat('metal')); dish.position.set(x, 3.9, z + 0.15); dish.rotation.x = 1.0; dish.castShadow = true; w.root.add(dish);
      const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8), getMat('metalDark')); feed.position.set(x, 4.0, z + 0.95); feed.rotation.x = -0.57; w.root.add(feed);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.06), getMat('alarmRed')); led.position.set(x, 1.34, z + 1.0); w.root.add(led);
      const prop = w.shootable(dish, { kind: 'dish', id, pos: [x, 3.9, z], radius: 1.75, hp: 120, label: 'Uplink dish' });
      prop.onDestroy = (game) => {
        dish.visible = false; feed.visible = false; led.visible = false; mast.rotation.z = 0.4; mast.position.x += 0.5; mast.position.y -= 0.4;
        game.fx.explosion(new THREE.Vector3(x, 3.2, z), { radius: 3.8, damage: 70, source: 'tank' });
        game.fx.sparks(new THREE.Vector3(x, 3.4, z), 16, { color: 0xffd27a, speed: 6 });
        const left = dishes.filter((d) => d.prop.alive).length;
        game.hud.toast(`Uplink dish destroyed — ${left} remaining`, 'item');
        if (game.obj('C')?.state === 'active' && dishes.every((d) => !d.prop.alive)) game.completeObjective('C');
      };
      dishes.push({ prop, x, z });
    };
    makeDish('dish-w', -13.2, -21.4); makeDish('dish-e', 13.2, -21.4);

    // ---------- Voss dais & GOLDFINCH banner (north edge) ----------
    w.box(0, 0, -23.6, 5.2, 0.3, 3.4, 'metalDark');
    w.box(0, 0.3, -23.6, 5.3, 0.1, 3.5, 'hazard', { solid: false, cast: false });
    for (const px of [-2.9, 2.9]) { w.box(px, 0, -25.2, 0.22, 4.6, 0.22, 'metalDark', { solid: false }); }
    w.ext(-3.1, -25.3, 3.1, -25.15, 4.3, 5.3, 'black', { solid: false, cast: false });
    w.sign('GOLDFINCH', 0, 4.82, -25.12, 4.6, 0.92, 0, { bg: '#1a1410', fg: '#ffcf6a', border: '#ffcf6a', size: 92, emissive: true });
    w.lamp(-2.2, 3.9, -24.4, { color: 0xffcf6a, intensity: 18, dist: 14, fixture: 'none', lightY: 3.4 });
    w.lamp(2.2, 3.9, -24.4, { color: 0xffcf6a, intensity: 18, dist: 14, fixture: 'none', lightY: 3.4 });
    const voss = g.spawnEnemy({ type: 'voss', x: 0, z: -22.8, y: 0.3, yaw: Math.PI, group: 'cradle', name: 'Voss' });
    w.trigger(-17, -23, 17, -15, 0.2, 5, () => { g.hud.subtitle('Voss: You should have stayed dead, Crow. GOLDFINCH is already sold.', 3.4); }, { id: 'voss-1' });
    w.trigger(-17, -26, 17, -20.6, 0.2, 5, () => { g.hud.subtitle('Voss: Shoot me and you only prove my point. You are always early.', 3.2); }, { id: 'voss-2' });

    // ---------- deck clutter & pickups ----------
    crateStack(w, 4.8, 5.6, 0, [[0, 0, 0], [1.15, 0, 0]]);
    w.crate(-5.4, 4.4, 0, { size: 1.0, drop: { kind: 'medkit', id: 'medkit', amount: 30 } });
    w.barrel(-6.6, -16.6, 0); w.barrel(-5.8, -17.2, 0);
    crateStack(w, 6.4, -19.4, 0, [[0, 0, 0], [0, 0, 1.1]]);
    w.pickup('ammo', 'rifle', -6.4, 0.05, 7.6, { amount: 40 });
    w.pickup('medkit', 'medkit', 7.6, 0.05, -15.4, { amount: 30 });
    w.pickup('armor', 'armor', -8.4, 0.05, -9.6, { amount: 50 });
    lampPost(w, -9.4, 6.8, 0, { color: 0xffc98a, intensity: 20, dist: 16, h: 4.8 });
    lampPost(w, 9.4, 6.8, 0, { color: 0xffc98a, intensity: 20, dist: 16, h: 4.8 });
    lampPost(w, -11.4, -17.6, 0, { color: 0xffc98a, intensity: 19, dist: 16, h: 4.8 });
    lampPost(w, 11.4, -19.0, 0, { color: 0xffc98a, intensity: 18, dist: 15, h: 4.8 });

    // ---------- enemies ----------
    const E = (type, x, z, opts = {}) => g.spawnEnemy({ type, x, z, y: opts.y ?? 0, group: 'cradle', ...opts });
    E('guard', 2.4, 36.6, { patrol: [[2.6, 36.8], [-2.4, 36.4], [3.2, 41.6]] });
    E('guard', 0.8, 30.6, { patrol: [[0.8, 31.2], [-0.6, 23.2]] });
    E('guard', 0.8, 24.0, { patrol: [[0.9, 24.2], [0.6, 14.6]] });
    E('guard', -9.4, 5.6, { patrol: [[-9.6, 5.8], [-4.4, 6.2], [-4.6, 1.2]] });
    E('guard', 9.6, 4.6, { patrol: [[9.8, 4.8], [4.4, 3.6], [5.4, -2.6]] });
    E('guard', -11.2, -13.4, { patrol: [[-11.4, -13.2], [-5.8, -15.6], [-6.2, -12.6]] });
    E('guard', 5.4, -14.6, { patrol: [[5.2, -14.4], [10.4, -9.0]] });
    E('scientist', 13.6, -12.6, { yaw: Math.PI / 2 });
    E('scientist', 14.8, -15.8, { yaw: 0.6 });
    const kane = g.spawnEnemy({ type: 'boss', x: 6.0, z: -2.0, y: 0, yaw: Math.PI, group: 'cradle', tag: 'kane', name: 'Silas Kane', hp: 520, sightRange: 36, bark: ['MI6 sent a lamplighter? How quaint.', 'Every bird has a cage, Crow. Even yours.', 'I built MERIDIAN while you were still learning to tie a tie.'], patrol: [[6.0, -2.0], [-6.0, -1.6], [-5.2, -13.6], [5.2, -13.2]] });
    if (D >= 1) {
      E('heavy', -0.8, 17.4, { yaw: Math.PI, stationary: true, weapon: 'zmg', hp: 200, name: 'Gantry heavy' });
      E('officer', 5.0, -19.6, { patrol: [[4.8, -19.4], [-4.8, -20.4]], weapon: 'dd44' });
      E('heavy', -13.0, 3.8, { patrol: [[-12.8, 3.6], [-9.6, 7.4]], weapon: 'zmg', hp: 200, name: 'Shed heavy' });
      E('guard', 11.2, -9.0, { patrol: [[11.2, -9.0], [8.8, -9.2], [8.8, -19.2]], dropGun: 'kf7' });
    }
    if (D >= 2) {
      E('shotgunner', 0, 12.8, { yaw: Math.PI, stationary: true, weapon: 'shotgun' });
      E('sniper', 5.2, 45.0, { yaw: 0, stationary: true, sightRange: 40, name: 'Platform marksman' });
      E('officer', 13.6, -19.4, { patrol: [[13.4, -19.4], [8.4, -17.8]], weapon: 'dd44' });
      E('heavy', 12.6, 2.2, { patrol: [[12.4, 2.4], [7.2, 3.4]], weapon: 'zmg', hp: 210, name: 'Deck heavy' });
    }
    w.reinforcementWaves = [
      [{ type: 'guard', x: 5.6, z: 38.8, y: 0, yaw: -2.2, group: 'cradle' }, { type: 'guard', x: 6.6, z: 39.6, y: 0, yaw: -2.2, group: 'cradle' }, { type: 'guard', x: 4.8, z: 39.6, y: 0, yaw: -2.2, group: 'cradle' }],
      [{ type: 'guard', x: 6.4, z: 38.6, y: 0, yaw: -2.2, group: 'cradle' }, { type: 'officer', x: 5.4, z: 39.8, y: 0, yaw: -2.2, group: 'cradle', weapon: 'dd44' }, { type: 'heavy', x: 5.8, z: 40.4, y: 0, yaw: -2.2, group: 'cradle', weapon: 'zmg' }],
    ];

    // ---------- hooks ----------
    g.hooks.onEnemyKilled = (game, e) => {
      if (e.tag === 'kane') {
        game.hud.toast('Silas Kane is down', 'item');
        if (game.obj('B')?.state === 'active') game.completeObjective('B');
      }
    };

    // ---------- lift exit (D) ----------
    w.interact({
      pos: [0, 1.3, 46.1], radius: 2.8, hold: 1.5, prompt: 'Take the cradle lift',
      enabled: () => g.obj('D')?.state === 'active' && g.allOtherDone('D'),
      use: (game) => {
        game.completeObjective('D', true); game.player.frozen = true;
        game.audio.sfx('gate'); game.audio.sfx('door', { delay: 0.15 });
        game.hud.flashBanner('LIFT AWAY', 'Out of the caldera', 'info');
        w.timer(1.0, () => game.completeMission());
      },
    });
    w.interact({ pos: [0, 1.3, 46.1], radius: 2.8, hold: 0, prompt: 'Cradle lift — finish the job first', enabled: () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), use: (game) => { game.audio.sfx('locked'); game.hud.toast('Not yet — GOLDFINCH is still on line', 'warn'); } });

    // ---------- waypoints ----------
    w.waypoint(CX, CZ, 'CORE', () => g.obj('A')?.state === 'active' && core.alive, 'obj', 'core');
    w.waypoint(6.0, -2.0, 'KANE', () => g.obj('B')?.state === 'active' && kane.alive, 'obj', 'kane');
    w.waypoint(-13.2, -21.4, 'DISH', () => g.obj('C')?.state === 'active' && dishes[0].prop.alive, 'obj', 'dish-w');
    w.waypoint(13.2, -21.4, 'DISH', () => g.obj('C')?.state === 'active' && dishes[1].prop.alive, 'obj', 'dish-e');
    const liftWp = w.waypoint(0, 46.2, 'LIFT', () => g.obj('D')?.state === 'active', 'info', 'lift');
    w.onUpdate(() => {
      const ex = g.allOtherDone('D');
      liftWp.kind = ex ? 'exit' : 'info';
      liftWp.label = col.on ? `LIFT ${Math.max(0, Math.ceil(col.left))}s` : 'LIFT';
    });

    // ---------- spawn / intro ----------
    // Insertion is the south-west corner of the arrival platform behind the boulder.
    w.spawnPoint = { x: -5.3, y: 0.05, z: 44.8, yaw: 0.45 };
    w.introCam = { from: [17, 9.5, 47], to: [-2.5, 3.4, 41.5], lookFrom: [0, 4.2, -4], look: [0, 3.6, -8], dur: 3.6 };
  },
};
