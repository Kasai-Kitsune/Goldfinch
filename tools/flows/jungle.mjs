// Jungle functional + visual check (00 Agent).
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=jungle&diff=2');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(300);
  const out = {};
  await ev(() => {
    const g = window.__game; g.testNoAI = true;
    window.__it = (x, y, z, yaw, holdFrames = 40) => { const w = g.world; g.debugTeleport(x, y, z, yaw, 0); for (let i = 0; i < 4; i++) g.frame(0.05); const prompt = w.focus ? (typeof w.focus.prompt === 'function' ? w.focus.prompt(g) : w.focus.prompt) : null; for (let i = 0; i < holdFrames; i++) { w.tryInteract(0.05, true); g.frame(0.05); } return prompt; };
  });
  out.start = await ev(() => { const g = window.__game; return { enemies: g.enemies.filter((e) => e.alive).length, slots: g.player.slots.map((s) => s.id), drones: g.world.props.filter((p) => p.kind === 'drone').length, objectives: g.objectives.map((o) => o.id + ':' + o.state) }; });
  await shot('jng-01-beach');
  await ev(() => { const g = window.__game; g.debugTeleport(-2.4, 0.05, 56.6, 0.1, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('jng-02-trail');
  await ev(() => { const g = window.__game; g.debugTeleport(-1.4, 0.05, 48.2, 0, 0); g.debugLookAt(2.6, 1.4, 43.2); for (let i = 0; i < 14; i++) g.frame(0.05); });
  await shot('jng-03-drone-a');
  // drone tracking test (real AI on)
  out.droneFire = await ev(() => {
    const g = window.__game; const w = g.world;
    g.debugTeleport(1.2, 0.05, -22.4, Math.PI, 0); g.debugLookAt(1.2, 1.4, -31.0);
    const hp0 = g.player.health; const rng = g.enemies.map((e) => e.sightRange); g.enemies.forEach((e) => { e.sightRange = 0; });
    g.testNoAI = false;
    for (let i = 0; i < 30; i++) g.frame(0.05);
    g.testNoAI = true; g.enemies.forEach((e, i) => { e.sightRange = rng[i]; });
    const hp1 = g.player.health; const alive = g.player.alive; g.player.health = 100; g.player.armor = 0;
    return { hp0: Math.round(hp0), hp1: Math.round(hp1), touched: hp1 < hp0, alive };
  });
  await ev(() => { const g = window.__game; g.debugTeleport(0, 0.05, 33.6, 0, 0); for (let i = 0; i < 12; i++) g.frame(0.05); });
  await shot('jng-04-gate');
  await ev(() => { const g = window.__game; g.debugTeleport(-2.8, 0.05, 27.6, 0.55, 0); for (let i = 0; i < 12; i++) g.frame(0.05); });
  await shot('jng-05-outpost');
  await ev(() => { const g = window.__game; g.debugTeleport(8.0, 0.05, 20.4, Math.PI / 2 + 0.5, 0); for (let i = 0; i < 12; i++) g.frame(0.05); });
  await shot('jng-06-radio-shed');
  // destroy all three drones with the rifle
  out.drones = await ev(() => {
    const g = window.__game, w = g.world; g.player.equipSlot(1, true);
    const res = [];
    for (const d of w.props.filter((p) => p.kind === 'drone')) {
      g.debugTeleport(d.pos.x, d.pos.y - 1.3 + 0.05, d.pos.z + 8.5, 0, 0);
      for (let i = 0; i < 3; i++) g.frame(0.05);
      let n = 0;
      for (let i = 0; i < 25 && d.alive; i++) { g.debugLookAt(d.pos.x, d.pos.y, d.pos.z); const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 60; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); n++; for (let k = 0; k < 2; k++) g.frame(0.05); }
      for (let i = 0; i < 8; i++) g.frame(0.05);
      res.push({ id: d.id, alive: d.alive, shots: n });
    }
    return { res, objB: g.obj('B').state, hp: Math.round(g.player.health) };
  });
  // command post photo
  await ev(() => { const g = window.__game; g.debugTeleport(-6.2, 0.05, -18.6, 0.5, 0); g.debugLookAt(-8.7, 1.3, -22.0); for (let i = 0; i < 14; i++) g.frame(0.05); });
  await shot('jng-07-command');
  out.photo = await ev(() => {
    const g = window.__game; const w = g.world;
    g.debugTeleport(-8.7, 0.05, -16.0, 0, 0); for (let i = 0; i < 4; i++) g.frame(0.05);
    const ci = g.player.slots.findIndex((s) => s.id === 'camera');
    g.player.equipSlot(ci, true);
    g.debugLookAt(-8.7, 1.3, -22.0);
    g.player.fireCd = 0; g.player.useGadget(g.player.curDef(), g.player.curSlot());
    for (let i = 0; i < 6; i++) g.frame(0.05);
    return { camSlot: ci, objC: g.obj('C').state };
  });
  await ev(() => { const g = window.__game; g.debugTeleport(0.3, 0.05, -35.4, 0, 0); g.debugLookAt(0, 4.2, -45.5); for (let i = 0; i < 14; i++) g.frame(0.05); });
  await shot('jng-08-temple');
  out.end = await ev(() => {
    const g = window.__game;
    g.debugTeleport(0, 1.28, -43.6, 0, 0); for (let i = 0; i < 8; i++) g.frame(0.05);
    const w = g.world; w.tryInteract(0.05, true);
    for (let i = 0; i < 36; i++) { w.tryInteract(0.05, true); g.frame(0.05); if (g.phase !== 'playing' && !g.ending) break; }
    return { prompt: w.focus ? w.focus.prompt : null, phase: g.phase, d: g.obj('D').state, py: +g.player.pos.y.toFixed(2) };
  });
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 12000 }).catch(() => {});
  out.debrief = await ev(() => { const g = window.__game; return { phase: g.phase, title: document.querySelector('#screen-debrief .stamp-big')?.textContent, best: g.bestFor('jungle') }; });
  await sleep(300); await shot('jng-09-debrief');
  return out;
};
