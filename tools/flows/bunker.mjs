// Bunker functional + visual check (00 Agent).
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=bunker&diff=2');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(250);
  const out = {};
  await ev(() => {
    const g = window.__game; g.testNoAI = true;
    window.__it = (x, y, z, yaw, holdFrames = 40) => { const w = g.world; g.debugTeleport(x, y, z, yaw, 0); for (let i = 0; i < 4; i++) g.frame(0.05); const prompt = w.focus ? (typeof w.focus.prompt === 'function' ? w.focus.prompt(g) : w.focus.prompt) : null; for (let i = 0; i < holdFrames; i++) { w.tryInteract(0.05, true); g.frame(0.05); } return prompt; };
  });
  out.start = await ev(() => { const g = window.__game; return { enemies: g.enemies.filter((e) => e.alive).length, slots: g.player.slots.map((s) => s.id), objectives: g.objectives.map((o) => o.id + ':' + o.state) }; });
  await shot('bnk-01-start');
  await ev(() => { const g = window.__game; g.debugTeleport(0.8, 0.05, 31.6, 0.1, 0); for (let i = 0; i < 6; i++) g.frame(0.05); });
  await shot('bnk-02-hall');
  await ev(() => { const g = window.__game; g.debugTeleport(-2.4, 0.05, 20.4, 2.3, 0); for (let i = 0; i < 6; i++) g.frame(0.05); });
  await shot('bnk-03-hall2');
  // keycard + quarters
  out.key = await ev(() => { const g = window.__game; const w = g.world; g.debugTeleport(15.4, 0.05, 21.8, Math.PI, 0); for (let i = 0; i < 6; i++) g.frame(0.05); return { keys: Object.keys(g.player.keys) }; });
  await shot('bnk-04-quarters');
  out.h2 = await ev(() => { const p = window.__it(0, 0.05, 17.4, 0, 3); const g = window.__game; return { prompt: p }; });
  await ev(() => { const g = window.__game; g.debugTeleport(-9.8, 0.05, 25.0, Math.PI / 2, 0); for (let i = 0; i < 6; i++) g.frame(0.05); });
  out.armory = await ev(() => { const p = window.__it(-9.8, 0.05, 25.0, Math.PI / 2, 46); const g = window.__game; const d = g.world.doors.find((x) => x.id === 'bunk-armory'); return { prompt: p, locked: d.locked }; });
  await ev(() => { const g = window.__game; g.debugTeleport(-15.4, 0.05, 25.0, Math.PI / 2, 0); for (let i = 0; i < 30; i++) g.frame(0.05); });
  await shot('bnk-05-armory');
  out.gun = await ev(() => { const g = window.__game; g.debugTeleport(-17.6, 0.05, 28.4, 0, 0); for (let i = 0; i < 12; i++) g.frame(0.05); return { slots: g.player.slots.map((s) => s.id + ':' + s.clip + '/' + s.reserve), mines: g.player.mines, grenades: g.player.grenades }; });
  // archive
  await ev(() => { const g = window.__game; g.debugTeleport(1.0, 0.05, 9.2, 0.25, 0); for (let i = 0; i < 20; i++) g.frame(0.05); });
  await shot('bnk-06-archive');
  await ev(() => { const g = window.__game; g.debugTeleport(-6.2, 0.05, 6.2, 1.1, 0); for (let i = 0; i < 8; i++) g.frame(0.05); });
  await shot('bnk-07-racks');
  out.modem = await ev(() => { const p = window.__it(10.5, 0.05, 9.4, 0, 40); const g = window.__game; return { prompt: p, objC: g.obj('C').state }; });
  // holding block: free Nadia
  await ev(() => { const g = window.__game; g.debugTeleport(8.4, 0.05, -18.0, 0.3, 0); for (let i = 0; i < 20; i++) g.frame(0.05); });
  await shot('bnk-08-holding');
  out.nadia = await ev(() => { const g = window.__game; const n = g.enemies.find((e) => e.name === 'Nadia Kuznetsova'); const p = window.__it(10.3, 0.05, -24.7, -Math.PI / 2, 16); return { prompt: p, state: n.state, objA: g.obj('A').state }; });
  await ev(() => { const g = window.__game; for (let i = 0; i < 30; i++) g.frame(0.05); });
  await shot('bnk-09-nadia-free');
  // guidance lab: view then shoot core from a distance
  await ev(() => { const g = window.__game; g.debugTeleport(-6.2, 0.05, -18.2, 0.55, 0); for (let i = 0; i < 30; i++) g.frame(0.05); });
  await shot('bnk-10-lab');
  out.core = await ev(() => {
    const g = window.__game; const w = g.world; const core = w.props.find((p) => p.id === 'guidancecore');
    const slot = g.player.slots.find((s) => s.id === 'rcp90') || g.player.slots[1]; g.player.equipSlot(g.player.slots.indexOf(slot), true);
    g.debugTeleport(-9, 0.05, -17.4, 0, 0); for (let i = 0; i < 6; i++) g.frame(0.05);
    let n = 0;
    for (let i = 0; i < 30 && core.alive; i++) { g.debugLookAt(core.pos.x, core.pos.y, core.pos.z); const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 80; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); n++; for (let k = 0; k < 2; k++) g.frame(0.05); }
    for (let i = 0; i < 12; i++) g.frame(0.05);
    return { shots: n, alive: core.alive, objB: g.obj('B').state, hp: Math.round(g.player.health), armor: Math.round(g.player.armor) };
  });
  await shot('bnk-11-core-boom');
  // lift
  await ev(() => { const g = window.__game; g.debugTeleport(-12, 0.05, -31.2, 0, 0); for (let i = 0; i < 20; i++) g.frame(0.05); });
  await shot('bnk-12-lift');
  out.lift = await ev(() => { const p = window.__it(-12, 0.05, -32.0, 0, 40); const g = window.__game; for (let i = 0; i < 30; i++) g.frame(0.05); return { prompt: p, phase: g.phase, d: g.obj('D').state }; });
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 12000 }).catch(() => {});
  out.debrief = await ev(() => { const g = window.__game; return { phase: g.phase, title: document.querySelector('#screen-debrief .stamp-big')?.textContent, best: g.bestFor('bunker') }; });
  await sleep(300); await shot('bnk-13-debrief');
  return out;
};
