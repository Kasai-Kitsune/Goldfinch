// Control functional + visual check (00 Agent).
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=control&diff=2');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(250);
  const out = {};
  await ev(() => {
    const g = window.__game; g.testNoAI = true;
    window.__it = (x, y, z, yaw, holdFrames = 40) => { const w = g.world; g.debugTeleport(x, y, z, yaw, 0); for (let i = 0; i < 4; i++) g.frame(0.05); const prompt = w.focus ? (typeof w.focus.prompt === 'function' ? w.focus.prompt(g) : w.focus.prompt) : null; for (let i = 0; i < holdFrames; i++) { w.tryInteract(0.05, true); g.frame(0.05); } return prompt; };
  });
  out.start = await ev(() => { const g = window.__game; return { enemies: g.enemies.filter((e) => e.alive).length, slots: g.player.slots.map((s) => s.id), boss: !!g.enemies.find((e) => e.tag === 'barros'), objectives: g.objectives.map((o) => o.id + ':' + o.state) }; });
  await shot('ctl-01-start');
  await ev(() => { const g = window.__game; g.debugTeleport(0.4, 0.05, 38.4, 0.04, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('ctl-02-hub');
  await ev(() => { const g = window.__game; g.debugTeleport(-2.0, 0.05, 31.0, 0.9, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('ctl-03-trench');
  // cooling hall + pumps
  await ev(() => { const g = window.__game; g.debugTeleport(-15.4, 0.05, 8.8, 0.1, 0); for (let i = 0; i < 12; i++) g.frame(0.05); });
  await shot('ctl-04-cooling');
  out.pumps = await ev(() => {
    const g = window.__game, w = g.world; g.player.equipSlot(1, true);
    const res = [];
    for (const p of w.props.filter((x) => x.kind === 'pump')) {
      g.debugTeleport(p.pos.x, 0.05, p.pos.z + 6.4, 0, 0);
      for (let i = 0; i < 3; i++) g.frame(0.05);
      let n = 0;
      for (let i = 0; i < 20 && p.alive; i++) { g.debugLookAt(p.pos.x, p.pos.y, p.pos.z); const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 60; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); n++; for (let k = 0; k < 2; k++) g.frame(0.05); }
      for (let i = 0; i < 10; i++) g.frame(0.05);
      res.push({ id: p.id, alive: p.alive, shots: n });
    }
    return { res, objB: g.obj('B').state, hp: Math.round(g.player.health) };
  });
  // corridor + vault
  await ev(() => { const g = window.__game; g.debugTeleport(1.0, 0.05, 6.0, 0.05, 0); for (let i = 0; i < 12; i++) g.frame(0.05); });
  await shot('ctl-05-corridor');
  out.modem = await ev(() => { const p = window.__it(1, 0.05, -30.9, 0, 40); return { prompt: p, objC: window.__game.obj('C').state }; });
  await ev(() => { const g = window.__game; g.debugTeleport(1.2, 0.05, -22.6, 0.05, 0); for (let i = 0; i < 12; i++) g.frame(0.05); });
  await shot('ctl-06-vault');
  // control room + boss
  await ev(() => { const g = window.__game; g.debugTeleport(9.8, 0.05, -14.6, 0.9, 0); g.debugLookAt(16.0, 1.4, -16.6); for (let i = 0; i < 12; i++) g.frame(0.05); });
  await shot('ctl-07-control');
  out.boss = await ev(() => {
    const g = window.__game, w = g.world; const b = g.enemies.find((e) => e.tag === 'barros');
    g.player.health = 100; g.player.armor = 100;
    g.debugTeleport(11.0, 0.05, -29.0, 0, 0); for (let i = 0; i < 3; i++) g.frame(0.05);
    let n = 0;
    for (let i = 0; i < 60 && b.alive; i++) { g.debugLookAt(b.pos.x, b.pos.y + 1.3, b.pos.z); const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 60; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); n++; for (let k = 0; k < 2; k++) g.frame(0.05); }
    for (let i = 0; i < 6; i++) g.frame(0.05);
    const key = w.pickups.find((p) => p.id === 'launchkey');
    return { shots: n, bossAlive: b.alive, keyDropped: !!key, keyAt: key ? [+key.x.toFixed(1), +key.z.toFixed(1)] : null, hp: Math.round(g.player.health) };
  });
  await sleep(150); await shot('ctl-08-boss-down');
  out.key = await ev(() => {
    const g = window.__game, w = g.world; const key = w.pickups.find((p) => p.id === 'launchkey');
    g.debugTeleport(key.x, 0.05, key.z + 0.8, 0, 0); for (let i = 0; i < 10; i++) g.frame(0.05);
    return { keys: Object.keys(g.player.keys), objA: g.obj('A').state };
  });
  // tram
  await ev(() => { const g = window.__game; g.debugTeleport(9.2, 0.05, 5.0, -Math.PI / 2, 0); for (let i = 0; i < 16; i++) g.frame(0.05); });
  await shot('ctl-09-tram');
  out.tram = await ev(() => { const p = window.__it(9.2, 0.05, 5.0, -Math.PI / 2, 40); const g = window.__game; for (let i = 0; i < 30; i++) g.frame(0.05); return { prompt: p, phase: g.phase, d: g.obj('D').state }; });
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 12000 }).catch(() => {});
  out.debrief = await ev(() => { const g = window.__game; return { phase: g.phase, title: document.querySelector('#screen-debrief .stamp-big')?.textContent, best: g.bestFor('control') }; });
  await sleep(300); await shot('ctl-10-debrief');
  return out;
};
