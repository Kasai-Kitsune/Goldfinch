// MISSION 07 — JUNGLE. Isla Ceniza, Caribbean, 2001.
import * as THREE from 'three';
import { getMat } from '../engine/textures.js';
import { palm, rock, cliff, watchtower, crateStack, computer, beacon, lampPost } from './common.js';

export default {
  id: 'jungle', code: '07 / III', act: 3, actLabel: 'Act III — Isla Ceniza · 2001',
  name: 'GREEN HELL', location: 'Isla Ceniza · Outer Trail & Ceniza Temple', date: '14 March 2001 · 06:20',
  music: 'jungle', surface: 'sand',
  briefM: `The tracker on the guidance crate is still transmitting. It leads to Isla Ceniza, a volcanic rock in the southern Caribbean that does not appear on any chart MERIDIAN lets us see.<br><br>Their compound is built through an old Spanish temple complex: a beach landing, a jungle trail, a fenced outpost, then the ruins and the temple itself. GOLDFINCH's guidance module went in there — and so did something else we need: the launch schedule. Find it, photograph it, and get inside the temple.<br><br>Watch for their drone guns. MERIDIAN has sown them along the approach.`,
  briefQ: `FN 57 and a Sokol 7 rifle. The drone guns are tripod sentries with a red sensor eye — they track you before they fire, so kill them first. There is one on the trail, one at the inner gate of the outpost, and one covering the temple approach.<br><br>On Case Officer clearance, destroy all three drone guns. On Deep Cover, also photograph the GOLDFINCH launch schedule at the command post in the ruins — the surveillance camera is in your kit. The temple entrance is at the top of the steps at the far end of the ruins.`,
  tips: [
    'Follow the sand path north from the beach. A drone gun watches the trail ahead — flank it or shoot it from cover.',
    'The outpost gate is on the far side of the chain-link fence. The radio shed and guard hut are inside.',
    'Destroy all three drone guns: on the trail, at the outpost inner gate, and on the temple approach.',
    'The command post with the launch schedule is under a canopy in the left half of the ruins. Frame it with the camera gadget and fire.',
    'Climb the temple steps and use the entrance when all objectives are complete.'
  ],
  objectives: [
    { id: 'A', text: 'Reach the temple courtyard', diff: 0 },
    { id: 'B', text: 'Destroy the three drone guns', diff: 1 },
    { id: 'C', text: 'Photograph the launch schedule', diff: 2 },
    { id: 'D', text: 'Enter the temple', diff: 0 },
  ],
  loadout: (d) => ({
    weapons: [{ id: 'pp7s', clip: 7, reserve: 35 }, { id: 'kf7', clip: 30, reserve: 120 }],
    items: [...(d >= 2 ? [{ id: 'camera', count: 3 }] : []), ...(d >= 1 ? [{ id: 'grenade', count: 2 }, { id: 'mine', count: 1 }] : [])],
  }),

  build(w) {
    const g = w.game, D = g.difficulty;
    // ---------- tropical morning ----------
    w.sky({ top: '#2266a8', horizon: '#cfe4ee', bottom: '#7f9c76', fog: '#b7d3d6', fogNear: 36, fogFar: 160, sunIntensity: 1.55, sunColor: 0xfff0d2, sunPos: [34, 46, 30], hemiSky: 0x9fc8ee, hemiGround: 0x3d5a34, hemiIntensity: 0.88, ambient: [0x5d7a8c, 0.25] });
    // ---------- sea / beach / jungle floor ----------
    w.ext(-150, 69.6, 150, 200, -2.8, -0.9, 'water', { solid: false, cast: false, receive: false });
    w.ext(-36, 58, 36, 70, -1.9, -0.05, 'sand');
    w.ext(-36, -38, 36, 62, -1.6, 0, 'jungle');
    // hidden bounds
    for (const [x1, z1, x2, z2] of [[-35, -47, -34, 70.4], [34, -47, 35, 70.4], [-35, 68.6, 35, 69.4], [-35, -47.2, 35, -46.5]]) w.ext(x1, z1, x2, z2, 0, 14, 'black', { solid: true }).visible = false;

    // ---------- beach landing (z 58..70) ----------
    w.ext(-12.0, 60.5, -8.4, 71.0, -0.05, 0.09, 'woodDark', { solid: false, cast: false });
    w.box(-10.2, 0.3, 69.4, 3.0, 1.0, 6.2, 'metalDark', { solid: false }); w.box(-10.2, 0.86, 69.4, 2.6, 0.1, 5.6, 'navy', { solid: false }); w.box(-10.2, 1.1, 71.4, 1.7, 1.0, 1.5, 'panel', { solid: false }); w.box(-10.2, 2.1, 72.1, 0.1, 1.0, 0.1, 'metalDark', { solid: false }); w.box(-10.2, 1.8, 71.9, 0.8, 0.5, 0.2, 'redMetal', { solid: false });
    crateStack(w, -10.4, 62.6, 0.09, [[0, 0, 0], [0, 0, 1.1]]);
    w.crate(4.6, 65.6, -0.05, { size: 0.95, drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    // landing cover: a boulder on the beach hides the insertion point from the trail
    rock(w, 1.4, 64.4, 0, 1.6, {});
    w.box(3.8, 0, 62.42, 0.14, 2.3, 0.14, 'woodDark', { solid: false });
    w.sign('ISLA CENIZA', 3.8, 1.95, 62.5, 2.4, 0.5, 0, { bg: '#3b2c1a', fg: '#f1e3c2', border: '#1e150c', size: 56 });
    w.pickup('medkit', 'medkit', -5.6, 0.05, 64.4, { amount: 30 });
    const palmSpots = [[-15, 65.0, 6.4], [12.6, 66.2, 6.0], [7.4, 64.6, 6.8], [-5.8, 63.4, 6.2], [18.2, 62.6, 7.0], [-19.5, 61.6, 6.6], [-24, 67.5, 6.8], [24.5, 67.0, 6.2], [2.6, 59.2, 6.6], [-15.5, 58.6, 6.0], [19.0, 58.4, 6.4]];
    for (const [px, pz, ph] of palmSpots) palm(w, px, pz, pz > 62 ? -0.05 : 0, ph);

    // ---------- jungle trail (z 30..58) ----------
    const path = (x1, z1, x2, z2) => w.ext(x1, z1, x2, z2, -0.045, 0.02, 'sand', { solid: false, cast: false });
    path(-1.8, 56, 2.2, 62); path(0.2, 50, 3.4, 56.2); path(-3.8, 44, 0.8, 50.2); path(-3.2, 36, 0.2, 44.2); path(-1.6, 30, 2.2, 36.2);
    const trailPalms = [[-9, 56, 0, 6.8], [9.5, 55, 0, 7.2], [-12, 51, 0, 6.4], [10, 48, 0, 6.6], [-8.5, 44, 0, 7.0], [11, 41.5, 0, 6.2], [-10, 38, 0, 6.8], [9, 35, 0, 6.4], [-8, 32.4, 0, 6.0], [12, 32, 0, 7.0], [-15, 58, 0, 6.2], [15, 53, 0, 6.6], [-16, 46, 0, 7.2], [14.5, 39, 0, 6.0], [-6.2, 58.2, 0, 5.8], [7.2, 58.8, 0, 6.2], [16, 59, 0, 6.8], [-18, 39, 0, 6.4]];
    for (const [px, pz, py, ph] of trailPalms) palm(w, px, pz, py, ph);
    for (const [rx, rz, rr] of [[-5.0, 53.6, 1.8], [5.6, 52.4, 2.2], [-7.0, 47.4, 2.0], [6.4, 44.4, 1.7], [-6.2, 40.8, 2.3], [5.8, 38.4, 1.9], [-5.8, 34.6, 1.9], [6.0, 32.2, 2.0], [4.4, 56.8, 1.3], [-3.8, 57.2, 1.2], [-13.5, 34.4, 3.0], [13.5, 30.8, 2.8], [13.2, 45.0, 2.6], [-14, 49.5, 3.0]]) rock(w, rx, rz, 0, rr);
    w.pickup('ammo', '9mm', -2.4, 0.05, 46.4, { amount: 21 });
    w.crate(3.6, 41.8, 0, { size: 0.95, drop: { kind: 'medkit', id: 'medkit', amount: 25 } });

    // ---------- drone gun factory ----------
    const drones = [];
    const makeDrone = (id, x, z, yaw, baseY = 0) => {
      const root = new THREE.Group(); root.position.set(x, baseY, z); w.root.add(root);
      const part = (sw, sh, sd, mat, px, py, pz, parent = root) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), getMat(mat)); m.position.set(px, py, pz); m.castShadow = true; parent.add(m); return m; };
      part(0.14, 0.95, 0.14, 'metalDark', 0, 0.48, 0); part(0.56, 0.12, 0.56, 'metalDark', 0, 0.06, 0); part(0.2, 0.24, 0.2, 'metal', 0, 1.0, 0);
      const head = new THREE.Group(); head.position.set(0, 1.34, 0); head.rotation.y = yaw; root.add(head);
      const body = part(0.74, 0.46, 0.58, 'metalDark', 0, 0, 0, head);
      part(0.9, 0.62, 0.08, 'olive', 0, 0.02, 0.31, head);
      part(0.1, 0.1, 0.72, 'metal', 0.17, 0.03, 0.68, head); part(0.1, 0.1, 0.72, 'metal', -0.17, 0.03, 0.68, head);
      part(0.16, 0.1, 0.08, 'alarmRed', 0.24, 0.26, 0.3, head); part(0.16, 0.1, 0.08, 'alarmRed', -0.24, 0.26, 0.3, head);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), getMat('alarmRed')); eye.position.set(0, 0.32, 0.16); head.add(eye);
      part(0.5, 0.06, 0.3, 'metalDark', 0, 0.3, 0, head);
      const prop = w.shootable(body, { kind: 'drone', id, pos: [x, baseY + 1.34, z], radius: 0.95, hp: 80, label: 'Drone gun' });
      const st = { prop, head, eye, x, z, baseY, yaw, lock: 0, cd: 0, scan: Math.random() * 6 };
      const origin = new THREE.Vector3(x, baseY + 1.34, z);
      prop.onDestroy = (game) => {
        const left = drones.filter((d) => d.prop.alive).length;
        game.fx.explosion(new THREE.Vector3(x, baseY + 1.34, z), { radius: 3.2, damage: 45, source: 'tank' });
        game.fx.sparks(new THREE.Vector3(x, baseY + 1.34, z), 14, { color: 0xffd27a, speed: 5 });
        head.visible = false;
        game.hud.toast(`Drone gun destroyed — ${left} remaining`, 'item');
        if (game.obj('B')?.state === 'active' && drones.every((d) => !d.prop.alive)) game.completeObjective('B');
      };
      drones.push(st);
      w.onUpdate((dt, t) => {
        if (!prop.alive) return;
        const p = g.player;
        if (g.testNoAI || !p.alive || g.phase !== 'playing') { head.rotation.y = yaw + Math.sin(t * 0.6 + st.scan) * 0.45; eye.visible = true; return; }
        const chest = new THREE.Vector3(p.pos.x, p.pos.y + 1.35, p.pos.z);
        const dx = chest.x - x, dz = chest.z - z; const dist = Math.hypot(dx, dz);
        const want = Math.atan2(dx, dz);
        let da = want - head.rotation.y; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        const inArc = Math.abs(da) < 1.15 || dist < 4.5;
        const seen = dist < 27 && inArc && Math.abs(chest.y - (baseY + 1.34)) < 15 && w.losClear(origin, chest, {});
        if (seen) {
          st.lock = Math.min(1.4, st.lock + dt);
          head.rotation.y += da * Math.min(1, dt * 6.5);
          if (st.lock > 0.85) {
            st.cd -= dt;
            if (st.cd <= 0) {
              st.cd = 0.33;
              const muzzle = new THREE.Vector3(0, 0.03, 1.0).applyAxisAngle(new THREE.Vector3(0, 1, 0), head.rotation.y).add(origin);
              const hit = Math.random() < (0.5 + g.difficulty * 0.09);
              const end = chest.clone();
              if (!hit) end.add(new THREE.Vector3((Math.random() - 0.5) * 1.9, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.9));
              g.fx.tracer(muzzle, end, 0xffd27a, 0.03);
              g.audio.sfx('shot_smg', { vol: 0.38 });
              if (hit) p.takeDamage(5 + g.difficulty * 1.6, new THREE.Vector3(x, baseY + 1.2, z));
            }
          }
        } else {
          st.lock = Math.max(0, st.lock - dt * 1.8);
          head.rotation.y += (yaw + Math.sin(t * 0.6 + st.scan) * 0.45 - head.rotation.y) * Math.min(1, dt * 2.5);
        }
        eye.visible = Math.sin(t * (seen && st.lock > 0.3 ? 22 : 4) + st.scan) > -0.3;
      });
      return st;
    };
    makeDrone('drone-a', 2.4, 39.2, 0);
    w.box(2.4, 0, 39.2, 0.7, 0.12, 0.7, 'metal', { solid: false, cast: false });

    // ---------- outpost (x -20..20, z 4..30) ----------
    w.ext(-20.4, 4, -20, 30, 0, 4.4, 'stone'); w.ext(20, 4, 20.4, 30, 0, 4.4, 'stone');
    w.ext(-20.2, 29.95, -2.6, 30.15, 0, 2.3, 'fence', { tile: 1.5 }); w.ext(2.6, 29.95, 20.2, 30.15, 0, 2.3, 'fence', { tile: 1.5 });
    for (const gx of [-2.6, 2.6]) w.box(gx, 0, 30.05, 0.3, 3.4, 0.3, 'metalDark');
    w.box(0, 3.34, 30.05, 5.6, 0.28, 0.3, 'metalDark', { solid: false });
    w.sign('MERIDIAN AGRICULTURAL — KEEP OUT', 0, 3.7, 30.26, 4.6, 0.42, 0, { bg: '#d8d2c0', fg: '#1c2026', border: '#7a1f18', size: 44 });
    w.ext(-20.2, 3.6, -2.4, 4.0, 0, 2.4, 'stone'); w.ext(2.8, 3.6, 20.2, 4.0, 0, 2.4, 'stone');
    w.ext(-2.4, 3.3, -1.8, 4.3, 0, 3.2, 'stone'); w.ext(2.2, 3.3, 2.8, 4.3, 0, 3.2, 'stone');
    w.sign('TEMPLO — SITIO ARQUEOLÓGICO', 0.2, 3.1, 4.02, 3.2, 0.34, 0, { bg: '#3a3428', fg: '#e8c66a', border: '#1c1810', size: 40 });
    // guard hut (west)
    w.wallZ(21.5, 25.5, -10.5, 0, 2.8, 'wood'); w.wallX(-10.5, -6.5, 21.5, 0, 2.8, 'wood'); w.wallX(-10.5, -6.5, 25.5, 0, 2.8, 'wood');
    w.wallZ(21.5, 25.5, -6.5, 0, 2.8, 'wood', [{ at: 23.5, w: 1.8, h: 2.2 }]);
    w.ceil(-10.8, 21.2, -6.2, 25.8, 2.8, 'rust');
    w.ext(-10.4, 21.6, -6.6, 25.4, -0.05, 0.03, 'woodDark', { solid: false, cast: false });
    w.box(-9.9, 0, 22.4, 1.6, 0.82, 0.8, 'woodDark'); w.pickup('ammo', 'rifle', -9.9, 0.86, 22.4, { amount: 30 });
    w.pickup('armor', 'armor', -9.8, 0.05, 24.6, { amount: 50 });
    crateStack(w, -7.5, 25.0, 0, [[0, 0, 0]]);
    w.lamp(-8.5, 2.72, 23.5, { color: 0xffe0b0, intensity: 14, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 2.5 });
    // radio shed (east)
    w.wallZ(18.5, 22.5, 6.5, 0, 2.8, 'panel', [{ at: 20.5, w: 1.6, h: 2.2 }]); w.wallX(6.5, 10.5, 18.5, 0, 2.8, 'panel'); w.wallX(6.5, 10.5, 22.5, 0, 2.8, 'panel'); w.wallZ(18.5, 22.5, 10.5, 0, 2.8, 'panel');
    w.ceil(6.2, 18.2, 10.8, 22.8, 2.8, 'metalDark');
    w.ext(6.6, 18.6, 10.4, 22.4, -0.05, 0.03, 'tile', { solid: false, cast: false });
    computer(w, 9.9, 21.2, 0, -Math.PI / 2, { w: 1.7, h: 1.9 });
    w.box(8.0, 0, 21.8, 1.2, 0.82, 0.7, 'metalDark'); w.pickup('ammo', '9mm', 8.0, 0.86, 21.8, { amount: 21 });
    w.pickup('medkit', 'medkit', 7.6, 0.05, 19.2, { amount: 30 });
    w.pickup('weapon', 'klobb', 8.6, 0.05, 20.2, { ammo: 80 });
    w.lamp(8.5, 2.72, 20.5, { color: 0xd8e6ff, intensity: 13, dist: 10, fixture: 'ceiling', fixtureMat: 'lamp', fw: 0.7, fd: 0.26, lightY: 2.5 });
    w.box(8.5, 2.38, 22.56, 0.36, 0.5, 0.1, 'metalDark', { solid: false });
    const alarm1 = w.alarm('alarm1', 8.5, 2.38, 22.62, 'z+');
    // supply dump + watchtower
    crateStack(w, 2.2, 26.2, 0, [[0, 0, 0], [1.15, 0, 0], [0.55, 1.1, 0]]);
    w.crate(-2.4, 18.8, 0, { size: 1.05, drop: { kind: 'weapon', id: 'rcp90', amount: 120 } });
    w.barrel(-3.2, 27.4, 0); w.barrel(-2.2, 27.8, 0);
    w.pickup('gadget', 'grenade', 4.6, 0.05, 23.4, { count: 2 });
    w.pickup('gadget', 'mine', -12.6, 0.05, 15.4, { count: 2 });
    w.pickup('armor', 'armor', 12.6, 0.05, 12.6, { amount: 50 });
    watchtower(w, 15.6, 26.4, 0, { h: 3.6 });
    lampPost(w, -5.2, 28.6, 0, { color: 0xfff0d0, intensity: 20, dist: 16, h: 4.8 });
    lampPost(w, 5.2, 8.6, 0, { color: 0xfff0d0, intensity: 20, dist: 16, h: 4.8 });
    w.ext(-0.2, 28.0, 3.4, 29.6, -0.05, 0.02, 'hazard', { solid: false, cast: false });
    makeDrone('drone-b', 0.6, 7.6, 0);
    w.box(0.6, 0, 7.6, 0.7, 0.12, 0.7, 'metal', { solid: false, cast: false });
    w.sign('INNER GATE — DRONE ZONE', 0.2, 3.3, 4.02, 2.4, 0.26, 0, { bg: '#b02a20', fg: '#fff1dc', border: '#f3e2c0', size: 34 });

    // ---------- ruins (x -20..20, z -38..4) ----------
    w.trigger(-19, -37, 19, 2.6, 0.2, 8, () => { if (g.obj('A')?.state === 'active') { g.completeObjective('A'); g.hud.flashBanner('CENIZA TEMPLE', 'You have reached the ruins', 'info'); } }, { id: 'courtyard' });
    w.ext(-20.4, -42, -20, 4, 0, 5.2, 'stone'); w.ext(20, -42, 20.4, 4, 0, 5.2, 'stone');
    path(-1.8, -4, 2.0, 3.8); path(-2.2, -38, 2.2, -3.8);
    w.ext(-20, -9.7, -10.9, -9.3, 0, 3.2, 'stone'); w.ext(11.4, -9.7, 20, -9.3, 0, 2.6, 'stone');
    const cols = [[-7.6, -4.2, 4.8, 0.34], [7.6, -4.2, 4.8, 0.34], [-9.6, -14.0, 4.4, 0.3], [9.6, -14.0, 4.4, 0.3], [-12.6, -9.2, 2.6, 0.0], [13.0, -9.0, 1.8, 0.0], [-16.4, -24.4, 5.2, 0.36], [16.4, -16.4, 3.4, 0.0]];
    for (const [cx, cz, ch, cap] of cols) { w.box(cx, 0, cz, 1.15, ch, 1.15, 'stone'); if (cap) w.box(cx, ch, cz, 1.5, cap, 1.5, 'stone', { solid: false }); }
    for (const [px, pz] of [[-3.6, 2.2, 5.8], [15.6, 2.0, 6.6], [-16.8, 0.8, 6.2], [12.4, -6.4, 6.2], [-14.4, -32.6, 6.8], [13.6, -35.4, 6.4], [-18.6, -20.4, 6.6], [17.8, -27.4, 7.0]]) palm(w, px, pz, 0, pz);
    for (const [rx, rz, rr] of [[-15.4, -4.8, 2.2], [16.2, -11.4, 2.4], [-17.6, -29.4, 2.6], [17.0, -36.6, 2.4], [7.4, -36.4, 1.8], [-7.0, -35.8, 1.7], [14.6, -6.2, 1.6], [-15.8, -16.4, 1.8]]) rock(w, rx, rz, 0, rr);
    // command post (C: photo target)
    for (const [cx, cz] of [[-10.7, -23.7], [-6.3, -23.7], [-10.7, -20.3], [-6.3, -20.3]]) w.box(cx, 0, cz, 0.12, 2.7, 0.12, 'metalDark', { solid: false });
    w.ext(-11.0, -24.0, -6.0, -20.0, 2.7, 2.82, 'olive', { solid: false });
    w.box(-8.5, 0, -22.0, 2.6, 0.86, 1.1, 'woodDark');
    w.box(-8.9, 0.86, -22.0, 0.62, 0.05, 0.44, 'metalDark', { solid: false, cast: false });
    w.box(-8.9, 1.1, -21.8, 0.58, 0.4, 0.04, 'screen', { solid: false, cast: false });
    w.box(-8.9, 1.12, -21.82, 0.66, 0.48, 0.03, 'metalDark', { solid: false, cast: false });
    w.box(-7.6, 0.86, -22.0, 0.5, 0.34, 0.42, 'panel', { solid: false }); w.box(-7.6, 1.2, -22.0, 0.03, 0.5, 0.03, 'metalDark', { solid: false });
    w.box(-9.6, 0.86, -22.2, 0.36, 0.02, 0.5, 'white', { solid: false, cast: false }); w.box(-9.3, 0.86, -21.8, 0.3, 0.02, 0.4, 'white', { solid: false, cast: false });
    w.box(-11.2, 0, -21.6, 0.14, 2.3, 0.14, 'metalDark', { solid: false });
    w.box(-11.2, 1.7, -21.5, 1.5, 1.0, 0.08, 'white', { solid: false });
    w.box(-11.2, 1.7, -21.54, 1.34, 0.84, 0.04, 'screen', { solid: false, cast: false });
    w.box(-10.4, 2.2, -21.6, 0.36, 0.5, 0.3, 'metalDark', { solid: false });
    const alarm2 = w.alarm('alarm2', -10.4, 2.2, -21.46, 'z+');
    w.lamp(-8.5, 2.62, -22.0, { color: 0xffe6c0, intensity: 18, dist: 12, fixture: 'none', lightY: 2.3 });
    const photoT = w.target('photo', -8.7, 1.3, -22.0, () => { g.completeObjective('C'); }, { label: 'GOLDFINCH launch schedule' });
    // supply & salvage in ruins
    crateStack(w, 6.4, -20.6, 0, [[0, 0, 0], [1.15, 0, 0]]);
    w.crate(-6.0, -26.8, 0, { size: 1.0, drop: { kind: 'ammo', id: 'rifle', amount: 30 } });
    w.barrel(-4.6, -28.8, 0); w.barrel(-5.4, -29.3, 0);
    w.pickup('armor', 'armor', 5.2, 0.05, -12.6, { amount: 50 });
    w.pickup('ammo', 'rifle', -5.4, 0.05, -8.4, { amount: 30 });
    w.pickup('medkit', 'medkit', 6.6, 0.05, -26.2, { amount: 30 });
    w.pickup('ammo', '9mm', -12.4, 0.05, -18.4, { amount: 21 });
    makeDrone('drone-c', 1.2, -31.0, 0);
    w.box(1.2, 0, -31.0, 0.7, 0.12, 0.7, 'metal', { solid: false, cast: false });
    w.box(-2.6, 0, -29.8, 2.0, 0.8, 0.7, 'olive'); w.box(4.6, 0, -29.6, 1.8, 0.75, 0.7, 'olive');
    lampPost(w, -4.4, -16.4, 0, { color: 0xfff0d0, intensity: 18, dist: 15, h: 4.8 });
    lampPost(w, 4.6, -33.6, 0, { color: 0xffe2b0, intensity: 18, dist: 15, h: 4.8 });

    // ---------- temple (z -46..-38) ----------
    w.ext(-16, -46.4, 16, -42.2, -0.4, 1.2, 'stone');
    w.stairs(0, -38.0, 4.4, '-z', 0, 1.2, 4.2, 'stone', {});
    w.ext(-3.1, -42.4, -2.2, -38.0, -0.1, 1.5, 'stone'); w.ext(2.2, -42.4, 3.1, -38.0, -0.1, 1.5, 'stone');
    w.ext(-16, -46.4, -2.3, -45.2, 1.2, 10.6, 'stone'); w.ext(2.3, -46.4, 16, -45.2, 1.2, 10.6, 'stone'); w.ext(-2.3, -46.4, 2.3, -45.2, 6.3, 10.6, 'stone');
    w.ext(-2.28, -46.15, 2.28, -45.85, 1.2, 6.3, 'black', { solid: false, cast: false });
    w.ext(-13.6, -46.05, -7.9, -45.0, 1.2, 5.8, 'stone'); w.ext(-12.7, -45.85, -8.8, -45.2, 5.8, 7.6, 'stone');
    w.ext(7.9, -46.05, 13.6, -45.0, 1.2, 5.8, 'stone'); w.ext(8.8, -45.85, 12.7, -45.2, 5.8, 7.6, 'stone');
    w.sign('GOLDFINCH', 0, 7.75, -45.14, 3.6, 0.8, 0, { bg: '#2c281e', fg: '#eccb6e', border: '#eccb6e', size: 80 });
    w.box(0, 1.2, -44.9, 5.2, 0.16, 1.2, 'stone', { solid: false });
    w.pickup('armor', 'armor', 5.2, 1.25, -43.4, { amount: 50 });
    w.pickup('ammo', 'rifle', -5.2, 1.25, -43.4, { amount: 30 });
    beacon(w, -3.7, 3.6, -42.7, 0xff7a2a); beacon(w, 3.7, 3.6, -42.7, 0xff7a2a);
    w.box(-3.7, 1.2, -42.7, 0.3, 1.2, 0.3, 'stone', { solid: false }); w.box(3.7, 1.2, -42.7, 0.3, 1.2, 0.3, 'stone', { solid: false });
    w.box(-3.7, 2.55, -42.7, 0.7, 0.3, 0.7, 'metalDark', { solid: false }); w.box(3.7, 2.55, -42.7, 0.7, 0.3, 0.7, 'metalDark', { solid: false });
    w.lamp(-3.7, 3.5, -42.7, { color: 0xff8c3a, intensity: 20, dist: 18, fixture: 'none', lightY: 3.3 });
    w.lamp(3.7, 3.5, -42.7, { color: 0xff8c3a, intensity: 20, dist: 18, fixture: 'none', lightY: 3.3 });
    w.interact({
      pos: [0, 2.7, -44.2], radius: 3.0, hold: 1.5, prompt: 'Enter the temple',
      enabled: () => g.obj('D')?.state === 'active' && g.allOtherDone('D'),
      use: (game) => {
        game.completeObjective('D', true); game.player.frozen = true;
        game.audio.sfx('gate'); game.audio.sfx('door', { delay: 0.15 });
        game.hud.flashBanner('CENIZA TEMPLE', 'Descending into the dark', 'info');
        w.timer(1.0, () => game.completeMission());
      },
    });
    w.interact({ pos: [0, 2.7, -44.2], radius: 3.0, hold: 0, prompt: 'The temple — finish your objectives first', enabled: () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), use: (game) => { game.audio.sfx('locked'); game.hud.toast('Not yet — MERIDIAN is still watching', 'warn'); } });

    // ---------- enemies ----------
    const E = (type, x, z, opts = {}) => g.spawnEnemy({ type, x, z, y: opts.y ?? 0, group: 'jungle', ...opts });
    E('guard', 1.6, 61.6, { y: -0.05, patrol: [[1.8, 60.6], [-1.2, 60.2]] });
    E('guard', 0.6, 54.0, { patrol: [[0.8, 54.4], [-1.6, 47.6], [0.2, 41.6]] });
    E('guard', -1.0, 37.0, { patrol: [[-1.2, 37.2], [0.8, 32.4]] });
    E('guard', -4.6, 26.4, { patrol: [[-4.8, 26.6], [1.6, 28.0], [4.8, 22.8]] });
    E('guard', 5.4, 11.0, { patrol: [[5.6, 11.2], [5.2, 18.4]] });
    E('guard', 4.0, 15.6, { patrol: [[4.2, 15.8], [-3.4, 13.6], [2.6, 10.6]] });
    E('officer', -3.0, 14.6, { patrol: [[-3.2, 14.8], [5.6, 15.8], [5.2, 19.2]], alarm: alarm1, alarmRunner: true, weapon: 'dd44' });
    E('guard', 9.2, 21.8, { yaw: Math.PI / 2, stationary: true });
    E('guard', -5.6, 19.0, { patrol: [[-5.6, 19.0], [-3.8, 19.2], [-4.4, 27.0], [-5.8, 27.2]] });
    E('guard', -4.8, -8.0, { patrol: [[-5.0, -7.8], [-4.2, -16.2], [-6.0, -19.4]] });
    E('guard', 5.2, -13.4, { patrol: [[5.4, -13.2], [4.6, -22.4], [2.4, -26.8]] });
    E('guard', 6.2, -33.0, { patrol: [[6.0, -33.0], [4.6, -34.8], [-4.4, -34.4]] });
    E('scientist', -11.6, -17.4, { yaw: 1.0 });
    if (D >= 1) {
      E('shotgunner', 2.2, 50.4, { yaw: 0, stationary: true, weapon: 'shotgun' });
      E('heavy', -1.2, 31.6, { patrol: [[-1.2, 31.8], [1.0, 33.8]], weapon: 'zmg', hp: 200, name: 'Trail heavy' });
      E('merc', 16.4, 20.4, { patrol: [[16.2, 20.6], [16.4, 12.4], [12.6, 6.4]] });
      E('officer', -6.6, -23.2, { patrol: [[-6.4, -23.4], [-3.2, -27.2]], weapon: 'dd44' });
      E('heavy', 3.2, -24.0, { patrol: [[3.0, -23.8], [4.6, -28.0]], weapon: 'zmg', hp: 200, name: 'Courtyard heavy' });
    }
    if (D >= 2) {
      E('merc', 0.6, 28.6, { patrol: [[0.4, 28.8], [-6.2, 28.4]], weapon: 'dd44', dropGun: 'dd44', alarm: alarm2, alarmRunner: true, officer: true });
      E('shotgunner', -1.4, -15.6, { patrol: [[-1.2, -15.8], [0.6, -24.6]], weapon: 'shotgun' });
      E('sniper', 7.4, -43.2, { y: 1.2, yaw: Math.PI, stationary: true, sightRange: 36, name: 'Temple marksman' });
      E('guard', -11.2, -6.4, { patrol: [[-11.2, -6.4], [-9.0, -1.8], [-10.6, 3.2]], dropGun: 'kf7' });
    }
    w.reinforcementWaves = [
      [{ type: 'guard', x: 0.0, z: 57.0, y: 0, yaw: 0, group: 'jungle' }, { type: 'guard', x: 1.8, z: 56.6, y: 0, yaw: 0, group: 'jungle' }, { type: 'guard', x: -1.0, z: 57.4, y: 0, yaw: 0, group: 'jungle' }],
      [{ type: 'guard', x: 0.8, z: 57.0, y: 0, yaw: 0, group: 'jungle' }, { type: 'officer', x: -0.4, z: 56.6, y: 0, yaw: 0, group: 'jungle', weapon: 'dd44' }, { type: 'heavy', x: 1.2, z: 57.5, y: 0, yaw: 0, group: 'jungle', weapon: 'zmg' }],
    ];

    // ---------- waypoints ----------
    w.waypoint(2.4, 39.2, 'DRONE', () => g.obj('B')?.state === 'active' && drones[0].prop.alive, 'obj', 'drone-a');
    w.waypoint(0.6, 7.6, 'DRONE', () => g.obj('B')?.state === 'active' && drones[1].prop.alive, 'obj', 'drone-b');
    w.waypoint(1.2, -31.0, 'DRONE', () => g.obj('B')?.state === 'active' && drones[2].prop.alive, 'obj', 'drone-c');
    w.waypoint(-8.7, -22.0, 'SCHEDULE', () => g.obj('C')?.state === 'active' && !photoT.done, 'obj', 'photo');
    w.waypoint(0, -43.2, 'TEMPLE', () => g.obj('D')?.state === 'active' && g.allOtherDone('D'), 'exit', 'temple');
    w.waypoint(0, -43.2, 'TEMPLE', () => g.obj('D')?.state === 'active' && !g.allOtherDone('D'), 'info', 'temple-wait');

    // ---------- spawn / intro ----------
    // Insertion is the south-east beach behind the boulder; the trail drone (27 m reach) and the
    // trail guards have no line of sight to it.
    w.spawnPoint = { x: 2.2, y: 0, z: 67.4, yaw: -0.4 };
    w.introCam = { from: [-7, 11.5, 86], to: [-1.5, 3.4, 70.5], lookFrom: [0, 2.4, 44], look: [0, 2.4, 22], dur: 3.4 };
  },
};
