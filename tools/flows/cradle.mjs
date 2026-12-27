// Cradle functional + visual check (00 Agent).
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=cradle&diff=2');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(250);
  const out = {};
  await ev(() => {
    const g = window.__game; g.testNoAI = true;
    window.__it = (x, y, z, yaw, holdFrames = 40) => { const w = g.world; g.debugTeleport(x, y, z, yaw, 0); for (let i = 0; i < 4; i++) g.frame(0.05); const prompt = w.focus ? (typeof w.focus.prompt === 'function' ? w.focus.prompt(g) : w.focus.prompt) : null; for (let i = 0; i < holdFrames; i++) { w.tryInteract(0.05, true); g.frame(0.05); } return prompt; };
  });
  out.start = await ev(() => { const g = window.__game; return { enemies: g.enemies.filter((e) => e.alive).length, slots: g.player.slots.map((s) => s.id), voss: !!g.enemies.find((e) => e.type === 'voss'), kane: !!g.enemies.find((e) => e.tag === 'kane'), objectives: g.objectives.map((o) => o.id + ':' + o.state) }; });
  await shot('crd-01-arrival');
  await ev(() => { const g = window.__game; g.debugTeleport(0.2, 0.05, 31.6, 0.02, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('crd-02-gantry');
  await ev(() => { const g = window.__game; g.debugTeleport(1.0, 0.05, 7.4, 0.06, 0); for (let i = 0; i < 12; i++) g.frame(0.05); });
  await shot('crd-03-deck');
  // Voss + dishes
  await ev(() => { const g = window.__game; g.debugTeleport(-2.4, 0.05, -12.6, 0.25, 0); for (let i = 0; i < 30; i++) g.frame(0.05); });
  await shot('crd-04-voss');
  out.dishes = await ev(() => {
    const g = window.__game, w = g.world; g.player.equipSlot(1, true);
    const res = [];
    for (const d of w.props.filter((x) => x.kind === 'dish')) {
      g.debugTeleport(d.pos.x + 0.8, 0.05, d.pos.z + 2.9, 0, 0);
      for (let i = 0; i < 3; i++) g.frame(0.05);
      let n = 0;
      for (let i = 0; i < 16 && d.alive; i++) { g.debugLookAt(d.pos.x, d.pos.y, d.pos.z); const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 80; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); n++; for (let k = 0; k < 2; k++) g.frame(0.05); }
      for (let i = 0; i < 8; i++) g.frame(0.05);
      res.push({ id: d.id, alive: d.alive, shots: n });
    }
    return { res, objC: g.obj('C').state, hp: Math.round(g.player.health) };
  });
  // Kane
  await ev(() => { const g = window.__game; g.debugTeleport(2.0, 0.05, 6.6, 0, 0); g.debugLookAt(6.0, 1.4, -2.0); for (let i = 0; i < 8; i++) g.frame(0.05); });
  await shot('crd-05-kane');
  out.kane = await ev(() => {
    const g = window.__game; const b = g.enemies.find((e) => e.tag === 'kane');
    g.player.health = 100; g.player.armor = 100;
    g.debugTeleport(0.6, 0.05, 5.2, 0, 0); for (let i = 0; i < 3; i++) g.frame(0.05);
    let s0 = 0;
    for (let i = 0; i < 80 && b.alive; i++) { g.debugLookAt(b.pos.x, b.pos.y + 1.3, b.pos.z); const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 80; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); s0++; for (let k = 0; k < 2; k++) g.frame(0.05); }
    for (let i = 0; i < 4; i++) g.frame(0.05);
    return { shots: s0, alive: b.alive, objB: g.obj('B').state, hp: Math.round(g.player.health), armor: Math.round(g.player.armor) };
  });
  // core
  out.core = await ev(() => {
    const g = window.__game, w = g.world; const core = w.props.find((p) => p.id === 'goldfinchcore');
    g.player.equipSlot(1, true);
    g.debugTeleport(0, 0.05, 4.6, 0, 0); g.player.health = 100; g.player.armor = 100;
    for (let i = 0; i < 4; i++) g.frame(0.05);
    let n = 0;
    for (let i = 0; i < 30 && core.alive; i++) { g.debugLookAt(core.pos.x, core.pos.y, core.pos.z); const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 80; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); n++; for (let k = 0; k < 2; k++) g.frame(0.05); }
    for (let i = 0; i < 10; i++) g.frame(0.05);
    const col = w.collapseState;
    return { shots: n, alive: core.alive, objA: g.obj('A').state, collapse: col.on, left: +col.left.toFixed(1), hp: Math.round(g.player.health), armor: Math.round(g.player.armor), phase: g.phase };
  });
  await sleep(120); await shot('crd-06-core-boom');
  await ev(() => { const g = window.__game; g.debugTeleport(0, 0.05, 8.6, 0.05, 0); for (let i = 0; i < 14; i++) g.frame(0.05); });
  await shot('crd-07-collapse');
  // lift: before reaching, check prompt; then run to lift
  await ev(() => { const g = window.__game; g.debugTeleport(0, 0.05, 43.6, 0, 0); for (let i = 0; i < 6; i++) g.frame(0.05); });
  await shot('crd-08-lift');
  out.lift = await ev(() => { const p = window.__it(0, 0.05, 44.9, Math.PI, 40); const g = window.__game; for (let i = 0; i < 30; i++) g.frame(0.05); return { prompt: p, phase: g.phase, d: g.obj('D').state }; });
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 12000 }).catch(() => {});
  out.debrief = await ev(() => { const g = window.__game; return { phase: g.phase, title: document.querySelector('#screen-debrief .stamp-big')?.textContent, best: g.bestFor('cradle') }; });
  await sleep(300); await shot('crd-09-debrief');
  return out;
};
