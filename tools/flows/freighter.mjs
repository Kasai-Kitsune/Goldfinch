// Freighter functional + visual check (00 Agent).
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=freighter&diff=2');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(250);
  const out = {};
  await ev(() => {
    const g = window.__game; g.testNoAI = true;
    window.__it = (x, y, z, yaw, holdFrames = 40) => { const w = g.world; g.debugTeleport(x, y, z, yaw, 0); for (let i = 0; i < 4; i++) g.frame(0.05); const prompt = w.focus ? (typeof w.focus.prompt === 'function' ? w.focus.prompt(g) : w.focus.prompt) : null; for (let i = 0; i < holdFrames; i++) { w.tryInteract(0.05, true); g.frame(0.05); } return prompt; };
  });
  out.start = await ev(() => { const g = window.__game; return { enemies: g.enemies.filter((e) => e.alive).length, slots: g.player.slots.map((s) => s.id), objectives: g.objectives.map((o) => o.id + ':' + o.state) }; });
  await shot('frt-01-pier');
  await ev(() => { const g = window.__game; g.debugTeleport(0.2, 0.05, 42.6, 0, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('frt-02-stern');
  await ev(() => { const g = window.__game; g.debugTeleport(-2.6, 0.05, 12.6, 0.2, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('frt-03-crate');
  // tracker A
  out.tracker = await ev(() => { const p = window.__it(0.4, 0.05, 10.2, 0, 44); const g = window.__game; return { prompt: p, objA: g.obj('A').state }; });
  await shot('frt-04-tracker');
  // deckhouse front
  await ev(() => { const g = window.__game; g.debugTeleport(-1.6, 0.05, -15.2, 0.12, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('frt-05-deckhouse');
  // radio room C
  await ev(() => { const g = window.__game; g.debugTeleport(-3.2, 0.05, -25.4, 0.75, 0); for (let i = 0; i < 14; i++) g.frame(0.05); });
  await shot('frt-06-radio');
  out.modem = await ev(() => { const p = window.__it(-4.1, 0.05, -27.7, Math.PI / 2, 40); const g = window.__game; return { prompt: p, objC: g.obj('C').state }; });
  // bridge view
  await ev(() => { const g = window.__game; g.debugTeleport(2.6, 0.05, -27.2, 0.35, 0); for (let i = 0; i < 14; i++) g.frame(0.05); });
  await shot('frt-07-bridge');
  // foredeck & array
  await ev(() => { const g = window.__game; g.debugTeleport(-2.0, 0.05, -41.2, -1.1, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('frt-08-foredeck');
  out.array = await ev(() => {
    const g = window.__game, w = g.world; const arr = w.props.find((p) => p.id === 'commsarray');
    g.player.equipSlot(1, true);
    g.debugTeleport(0.2, 0.05, -41.4, 0, 0); for (let i = 0; i < 4; i++) g.frame(0.05);
    let n = 0;
    for (let i = 0; i < 20 && arr.alive; i++) { g.debugLookAt(arr.pos.x, arr.pos.y, arr.pos.z); const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 60; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); n++; for (let k = 0; k < 2; k++) g.frame(0.05); }
    for (let i = 0; i < 10; i++) g.frame(0.05);
    return { shots: n, alive: arr.alive, objB: g.obj('B').state, hp: Math.round(g.player.health) };
  });
  await shot('frt-09-array-down');
  // launch boat D
  await ev(() => { const g = window.__game; g.debugTeleport(3.4, 0.05, 40.2, 2.2, 0); for (let i = 0; i < 14; i++) g.frame(0.05); });
  await shot('frt-10-launch');
  out.launch = await ev(() => { const p = window.__it(4.4, 0.05, 41.5, 2.4, 40); const g = window.__game; for (let i = 0; i < 30; i++) g.frame(0.05); return { prompt: p, phase: g.phase, d: g.obj('D').state }; });
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 12000 }).catch(() => {});
  out.debrief = await ev(() => { const g = window.__game; return { phase: g.phase, title: document.querySelector('#screen-debrief .stamp-big')?.textContent, best: g.bestFor('freighter') }; });
  await sleep(300); await shot('frt-11-debrief');
  return out;
};
