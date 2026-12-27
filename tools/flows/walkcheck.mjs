// Real-input walk check for each mission's gated exit: the player must WALK from a nearby spot to the
// final trigger with real keyboard input (W to move, F to interact), then the mission must end in success.
// AI is frozen here so the test isolates physical reachability; objectives A..C are completed directly first.
// Note: the player only moves while pointer lock is active (input.locked), and a pointerlockchange clears
// held keys, so the flow waits for the lock to engage first and retries the key press if it is ever dropped.
// The flow THROWS if any segment fails, so regress.sh reports a real FAIL.
const SPECS = [
  { id: 'facility', start: [11.0, -4.2], target: [12.1, -4.2], face: -Math.PI / 2, hold: 60 },
  { id: 'runway', start: [-3.2, -40.0], target: [-0.2, -40.0], face: -Math.PI / 2, hold: 60 },
  { id: 'bunker', start: [-12.3, -29.4], target: [-12, -31.3], face: 0, hold: 70 },
  { id: 'freighter', start: [4.4, 38.2], target: [4.4, 41.1], face: 2.4, hold: 70 },
  { id: 'jungle', start: [0, -40.4], target: [0, -42.6], y: 1.3, face: 0, hold: 60 },
  { id: 'control', start: [5.6, 5.0], target: [8.9, 5.0], face: -Math.PI / 2, hold: 70 },
  { id: 'cradle', start: [0, 41.0], target: [0, 44.3], face: Math.PI, hold: 70 },
];
export default async ({ goto, sleep, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low');
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(900);
  const state = () => ev(() => { const g = window.__game; return { phase: g.phase, paused: g.paused, locked: g.input.locked, ple: !!document.pointerLockElement, watch: !document.getElementById('screen-watch').classList.contains('hidden') }; });
  // Wait for pointer lock to engage (the game requests it in startLevel/closeWatch); click the canvas as a real gesture if it does not.
  const ensureLock = async () => {
    for (let i = 0; i < 14; i++) {
      let st = await state();
      if (st.paused || st.watch) { const r = await ev(() => { const g = window.__game; if (g.paused) { g.closeWatch(); return true; } return false; }); await sleep(r ? 350 : 120); continue; }
      if (st.locked && st.ple) { await sleep(140); st = await state(); if (st.locked && st.ple) return true; continue; }
      if (i % 3 === 2) await page.mouse.click(640, 300);
      await sleep(160);
    }
    return false;
  };
  const res = [];
  const failures = [];
  for (const s of SPECS) {
    await ev((s) => {
      const g = window.__game; g.debugStart(s.id, 0); g.testNoAI = true;
      for (let i = 0; i < 3; i++) g.frame(0.05);
      for (const o of g.objectives) if (o.id !== 'D' && o.state === 'active') g.completeObjective(o.id);
      for (let i = 0; i < 6; i++) g.frame(0.05);
      g.debugTeleport(s.start[0], s.y ?? 0.05, s.start[1], 0, 0);
      g.player.health = 100; g.player.armor = 100;
    }, s);
    const locked = await ensureLock();
    let walk = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      await page.keyboard.down('w'); await sleep(45);
      walk = await ev((s) => {
        const g = window.__game, pr = g.player; let t = 0, n = 0; const hist = [];
        if (!g.input.locked) return { retry: 'lock' };
        if (!g.input.isDown('KeyW')) return { retry: 'key' };
        while (t < 9 && !g.ending && g.phase === 'playing') {
          if (!g.input.locked) return { retry: 'lock', t: +t.toFixed(2) };
          if (!g.input.isDown('KeyW')) return { retry: 'key', t: +t.toFixed(2) };
          const dx = s.target[0] - pr.pos.x, dz = s.target[1] - pr.pos.z; const d = Math.hypot(dx, dz);
          if (d < 0.45) break;
          pr.yaw = Math.atan2(-dx, -dz); pr.pitch = 0;
          g.frame(0.05); t += 0.05; n++;
          if (n % 20 === 0) hist.push([+pr.pos.x.toFixed(1), +pr.pos.y.toFixed(1), +pr.pos.z.toFixed(1)]);
        }
        const dx = s.target[0] - pr.pos.x, dz = s.target[1] - pr.pos.z;
        return { retry: null, t: +t.toFixed(2), dist: +Math.hypot(dx, dz).toFixed(2), pos: [+pr.pos.x.toFixed(2), +pr.pos.y.toFixed(2), +pr.pos.z.toFixed(2)], hist };
      }, s);
      await page.keyboard.up('w');
      if (!walk.retry) break;
      await ensureLock();
    }
    let prompt = null;
    let fin = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      if (!(await ensureLock())) break;
      await page.keyboard.down('f'); await sleep(45);
      const r = await ev((s) => {
        const g = window.__game, w = g.world, pr = g.player;
        if (!g.input.locked) return { retry: 'lock' };
        if (!g.input.isDown('KeyF')) return { retry: 'key' };
        pr.yaw = s.face; pr.pitch = 0; pr.syncCamera(0);
        for (let i = 0; i < 4; i++) g.frame(0.05);
        const f = w.focus; const prompt = f ? (typeof f.prompt === 'function' ? f.prompt(g) : f.prompt) : null;
        let n = 0;
        for (; n < s.hold + 40 && !g.ending && g.phase === 'playing'; n++) { if (!g.input.isDown('KeyF')) return { retry: 'key', prompt }; g.frame(0.05); }
        return { retry: null, prompt, frames: n, phase: g.phase, ending: g.ending, d: g.obj('D').state };
      }, s);
      await page.keyboard.up('f');
      if (!r.retry) { prompt = r.prompt; fin = r; break; }
      prompt = r.prompt ?? prompt;
    }
    await ev(() => { const g = window.__game; for (let i = 0; i < 50; i++) g.frame(0.05); });
    const row = { id: s.id, locked, walked: walk && walk.dist, prompt, ...fin };
    res.push(row);
    if (!(fin && fin.ending && fin.d === 'done')) failures.push(`${s.id}: walked-to ${walk && walk.dist}m, prompt=${JSON.stringify(prompt)}, ending=${fin && fin.ending}, D=${fin && fin.d}, locked=${locked}, retry=${(walk && walk.retry) || (fin && fin.retry)}`);
    await sleep(100);
  }
  // surface: walk to the blast door, unlock it with F (keycard already granted), walk on in until the mission ends.
  await ev(() => {
    const g = window.__game; g.debugStart('surface', 0); g.testNoAI = true;
    for (let i = 0; i < 3; i++) g.frame(0.05);
    for (const o of g.objectives) if (o.id !== 'D' && o.state === 'active') g.completeObjective(o.id);
    const key = g.world.pickups.find((p) => p.kind === 'key'); if (key && !key.taken) g.collectPickup(key);
    g.debugTeleport(0, 0.05, -25.8, 0, 0); g.player.health = 100; g.player.armor = 100;
  });
  await ensureLock();
  let sp = { prompt: null }; let sd = { locked: true }; let sw2 = { ending: false }; let sretry = null;
  for (let attempt = 0; attempt < 8 && !(sw2 && sw2.ending); attempt++) {
    await ensureLock();
    await page.keyboard.down('w'); await sleep(45);
    const sw = await ev(() => {
      const g = window.__game, pr = g.player; let t = 0;
      if (!g.input.locked) return { retry: 'lock' };
      if (!g.input.isDown('KeyW')) return { retry: 'key' };
      while (t < 4 && pr.pos.z > -29.35) { if (!g.input.isDown('KeyW')) return { retry: 'key', t }; pr.yaw = 0; pr.pitch = 0; g.frame(0.05); t += 0.05; }
      return { retry: null, t: +t.toFixed(2), pos: [+pr.pos.x.toFixed(2), +pr.pos.z.toFixed(2)] };
    });
    await page.keyboard.up('w');
    if (sw.retry) { sretry = sw.retry; continue; }
    await ensureLock();
    const spNow = await ev(() => { const g = window.__game, w = g.world, pr = g.player; pr.yaw = 0; pr.pitch = 0; pr.syncCamera(0); for (let i = 0; i < 4; i++) g.frame(0.05); const f = w.focus; return { prompt: f ? (typeof f.prompt === 'function' ? f.prompt(g) : f.prompt) : null }; });
    if (spNow.prompt) sp = spNow;
    await page.keyboard.down('f'); await sleep(45);
    sd = await ev(() => {
      const g = window.__game; const w = g.world; const d = w.doors.find((x) => x.id === 'bunker-blast'); let n = 0;
      if (!g.input.isDown('KeyF')) return { retry: 'key', locked: d.locked };
      for (let i = 0; i < 4; i++) g.frame(0.05);
      const f = w.focus; const prompt = f ? (typeof f.prompt === 'function' ? f.prompt(g) : f.prompt) : null;
      for (; n < 90 && d.locked; n++) g.frame(0.05);
      for (let i = 0; i < 40; i++) g.frame(0.05);
      return { retry: null, prompt, frames: n, locked: d.locked, progress: +d.progress.toFixed(2), d: g.obj('D').state };
    });
    await page.keyboard.up('f');
    if (sd.prompt) sp = { prompt: sd.prompt };
    if (sd.retry) { sretry = sd.retry; continue; }
    await ensureLock();
    await page.keyboard.down('w'); await sleep(45);
    sw2 = await ev(() => {
      const g = window.__game, pr = g.player; let t = 0;
      if (!g.input.locked) return { retry: 'lock', ending: false };
      if (!g.input.isDown('KeyW')) return { retry: 'key', ending: false };
      while (t < 10 && !g.ending && g.phase === 'playing') { if (!g.input.isDown('KeyW')) return { retry: 'key', ending: false }; pr.yaw = 0; pr.pitch = 0; g.frame(0.05); t += 0.05; }
      return { retry: null, t: +t.toFixed(2), z: +pr.pos.z.toFixed(2), y: +pr.pos.y.toFixed(2), phase: g.phase, ending: g.ending, d: g.obj('D').state };
    });
    await page.keyboard.up('w');
    if (sw2.retry) { sretry = sw2.retry; sw2 = { ending: false }; continue; }
  }
  res.push({ id: 'surface', doorPrompt: sp.prompt, unlock: sd, end: sw2 });
  if (!(sp.prompt && sw2 && sw2.ending && sw2.d === 'done')) failures.push(`surface: prompt=${JSON.stringify(sp.prompt)}, unlock=${JSON.stringify(sd)}, end=${JSON.stringify(sw2)}, retry=${sretry}`);
  if (failures.length) throw new Error('walkcheck failed: ' + failures.join(' | '));
  return { passed: res.length, exits: res.map((r) => `${r.id}: ${r.prompt || r.doorPrompt}`), detail: res };
};
