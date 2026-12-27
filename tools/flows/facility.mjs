// Facility functional + visual check (00 Agent).
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=facility&diff=2');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(300);
  const out = {};
  out.start = await ev(() => { const g = window.__game; return { enemies: g.enemies.filter((e) => e.alive).length, objectives: g.objectives.map((o) => o.id + ':' + o.state), slots: g.player.slots.map((s) => s.id), tanks: g.world.tanks.length }; });
  await shot('fac-01-yard');
  await ev(() => { window.__game.testNoAI = true; });
  // helper in page
  await ev(() => {
    window.__it = (x, y, z, yaw, holdFrames = 40) => {
      const g = window.__game, w = g.world;
      g.debugTeleport(x, y, z, yaw, 0);
      for (let i = 0; i < 4; i++) g.frame(0.05);
      const prompt = w.focus ? (typeof w.focus.prompt === 'function' ? w.focus.prompt(g) : w.focus.prompt) : null;
      if (w.focus) for (let i = 0; i < holdFrames; i++) { w.tryInteract(0.05, true); g.frame(0.05); }
      return prompt;
    };
  });
  // views
  await ev(() => { const g = window.__game; g.debugTeleport(0, 0.05, 20.5, 0, 0); for (let i = 0; i < 8; i++) g.frame(0.05); });
  await shot('fac-02-hall');
  await ev(() => { const g = window.__game; g.debugTeleport(0.4, 0.05, 7.5, 0.12, 0.02); for (let i = 0; i < 8; i++) g.frame(0.05); });
  await shot('fac-03-lab');

  // security door via decoder prompt
  out.sec = await ev(() => window.__it(-10.6, 0.05, 17.0, Math.PI / 2, 3));
  out.secDoor = await ev(() => window.__game.world.doors.find((d) => d.id === 'fac-sec').locked);
  // keycard pickup
  out.key = await ev(() => { const g = window.__game; g.debugTeleport(-16.4, 0.05, 19.0, 0, 0); for (let i = 0; i < 10; i++) g.frame(0.05); return { keys: Object.keys(g.player.keys), armor: Math.round(g.player.armor) }; });
  // lab door unlock
  out.labDoor = await ev(() => window.__it(0, 0.05, 11.6, 0, 3));
  out.labDoorLocked = await ev(() => window.__game.world.doors.find((d) => d.id === 'fac-lab').locked);
  // tanks
  out.tanks = await ev(() => {
    const g = window.__game; const w = g.world; const res = [];
    for (const t of w.tanks) {
      g.debugTeleport(t.pos.x + 6.0, 0.05, t.pos.z, Math.PI / 2, 0);
      for (let i = 0; i < 3; i++) g.frame(0.05);
      for (let i = 0; i < 12 && t.alive; i++) {
        g.debugLookAt(t.pos.x, t.pos.y, t.pos.z);
        const def = g.player.curDef(), slot = g.player.curSlot(); if (slot.clip <= 0) slot.clip = 7;
        g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(def, slot);
      }
      for (let i = 0; i < 4; i++) g.frame(0.05);
      res.push({ alive: t.alive, hp: Math.round(g.player.health) });
    }
    return { res, objA: g.obj('A').state };
  });
  await sleep(300); await shot('fac-04-tanks');
  // hostage
  out.volkov = await ev(() => { const p = window.__it(8.0, 0.05, -13.2, 0, 12); const g = window.__game; for (let i = 0; i < 30; i++) g.frame(0.05); return { prompt: p, objB: g.obj('B').state, state: g.enemies.find((e) => e.hostage)?.state }; });
  // modem
  out.modem = await ev(() => { const p = window.__it(-11.4, 0.05, -13.6, 0, 30); return { prompt: p, objC: window.__game.obj('C').state }; });
  await ev(() => { const g = window.__game; g.debugTeleport(-8.2, 0.05, -11.4, 0, 0); for (let i = 0; i < 6; i++) g.frame(0.05); });
  await shot('fac-05-control');
  // exit
  out.exit = await ev(() => { const p = window.__it(12.6, 0.05, -4.2, -Math.PI / 2, 34); const g = window.__game; return { prompt: p, phase: g.phase, ending: g.ending, d: g.obj('D').state }; });
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 15000 }).catch(() => {});
  out.debrief = await ev(() => { const g = window.__game; return { phase: g.phase, screen: [...document.querySelectorAll('.screen')].filter((s) => !s.classList.contains('hidden')).map((s) => s.id), title: document.querySelector('#screen-debrief .stamp-big')?.textContent || document.querySelector('#screen-failed .stamp-big')?.textContent, best: g.bestFor('facility') }; });
  await sleep(300); await shot('fac-06-debrief');
  return out;
};
