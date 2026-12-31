// Runway functional + visual check (00 Agent).
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=runway&diff=2');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(300);
  const out = {};
  await ev(() => { window.__game.testNoAI = true; });
  out.start = await ev(() => { const g = window.__game; return { enemies: g.enemies.filter((e) => e.alive).length, slots: g.player.slots.map((s) => s.id), objectives: g.objectives.map((o) => o.id + ':' + o.state) }; });
  await shot('rw-01-start');
  await ev(() => { const g = window.__game; g.debugTeleport(8.6, 0.05, 24, 0.34, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('rw-02-apron');
  await ev(() => { const g = window.__game; g.debugTeleport(-2, 0.05, 17, 1.15, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('rw-03-hangar');
  await ev(() => { const g = window.__game; g.debugTeleport(2, 0.05, -28, -0.5, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('rw-04-plane');
  await ev(() => { const g = window.__game; g.debugTeleport(-12, 0.05, -6.4, 1.2, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('rw-05-fuel');

  // jets
  out.jets = await ev(() => {
    const g = window.__game; const w = g.world; const res = [];
    g.player.equipSlot(1, true); // Sokol 7
    for (const id of ['mig1', 'mig2']) {
      const j = w.props.find((p) => p.id === id);
      g.debugTeleport(j.pos.x + 1.5, 0.05, j.pos.z + 10.5, 0, 0);
      for (let i = 0; i < 3; i++) g.frame(0.05);
      for (let i = 0; i < 16 && j.alive; i++) {
        g.debugLookAt(j.pos.x, j.pos.y, j.pos.z);
        const def = g.player.curDef(), slot = g.player.curSlot(); if (slot.clip <= 0) slot.clip = 30;
        g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(def, slot);
      }
      for (let i = 0; i < 8; i++) g.frame(0.05);
      res.push({ id, alive: j.alive, hp: Math.round(g.player.health) });
    }
    return { res, objA: g.obj('A').state };
  });
  await sleep(300); await shot('rw-06-wreck');

  // fuel depot (chain)
  out.fuel = await ev(() => {
    const g = window.__game; const w = g.world;
    g.player.equipSlot(1, true);
    g.debugTeleport(-31 + 8.6, 0.05, -6.4, Math.PI / 2, 0);
    for (let i = 0; i < 3; i++) g.frame(0.05);
    const t = w.tanks.find((p) => p.id === 'fuel0');
    for (let i = 0; i < 6 && t.alive; i++) { g.debugLookAt(t.pos.x, t.pos.y, t.pos.z); const def = g.player.curDef(), slot = g.player.curSlot(); if (slot.clip <= 0) slot.clip = 30; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(def, slot); }
    for (let i = 0; i < 90; i++) g.frame(0.05);
    return { left: w.tanks.filter((p) => p.id?.startsWith('fuel') && p.alive).length, objB: g.obj('B').state, hp: Math.round(g.player.health) };
  });
  await sleep(300); await shot('rw-07-depot');

  // photos
  out.photos = await ev(() => {
    const g = window.__game; const w = g.world;
    const idx = g.player.slots.findIndex((s) => s.id === 'camera'); g.player.equipSlot(idx, true);
    const shots = [];
    for (const t of w.objectiveTargets.filter((t) => t.kind === 'photo')) {
      const px = t.pos.x, pz = t.pos.z + (t.pos.z > 0 ? -6 : 6);
      g.debugTeleport(px, 0.05, pz, 0, 0);
      for (let i = 0; i < 3; i++) g.frame(0.05);
      g.debugLookAt(t.pos.x, t.pos.y, t.pos.z);
      g.player.fireCd = 0; g.player.useGadget(g.player.curDef(), g.player.curSlot());
      shots.push({ done: t.done, objC: g.obj('C').state });
    }
    return shots;
  });
  // boarding
  out.board = await ev(() => { const g = window.__game; g.debugTeleport(0.2, 0.05, -40, -Math.PI / 2, 0); for (let i = 0; i < 4; i++) g.frame(0.05); const p = g.world.focus ? g.world.focus.prompt : null; for (let i = 0; i < 40; i++) { g.world.tryInteract(0.05, true); g.frame(0.05); } return { prompt: typeof p === 'function' ? p(g) : p, phase: g.phase, ending: g.ending, d: g.obj('D').state }; });
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 15000 }).catch(() => {});
  out.debrief = await ev(() => { const g = window.__game; return { phase: g.phase, screen: [...document.querySelectorAll('.screen')].filter((s) => !s.classList.contains('hidden')).map((s) => s.id), title: document.querySelector('#screen-debrief .stamp-big')?.textContent || document.querySelector('#screen-failed .stamp-big')?.textContent, best: g.bestFor('runway') }; });
  await sleep(300); await shot('rw-08-debrief');
  return out;
};
