// Functional check of Dam (00 Agent): shooting, interactions, alarms, objectives, debrief.
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=dam&diff=2');
  await page.waitForFunction(() => window.__game && window.__game.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(400);
  const out = {};
  await ev(() => { window.__game.testNoAI = true; });
  out.start = await ev(() => { const g = window.__game; return { phase: g.phase, objectives: g.objectives.map((o) => o.id + ':' + o.state), slots: g.player.slots.map((s) => s.id), enemies: g.enemies.filter((e) => e.alive).length, alarms: g.world.alarms.length }; });

  // 1. pointer lock via real click
  await page.mouse.click(480, 300);
  await sleep(300);
  out.locked = await ev(() => window.__game.input.locked);

  // 2. shoot padlock from 5m with real fireGun + auto-aim enabled
  out.padlock = await ev(() => {
    const g = window.__game; g.debugTeleport(0.2, 0.05, 18.5, 0, 0);
    for (let i = 0; i < 6; i++) {
      g.debugLookAt(0, 1.45, 13.46);
      const def = g.player.curDef(), slot = g.player.curSlot();
      if (slot.clip <= 0) slot.clip = 7;
      g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(def, slot);
    }
    for (let i = 0; i < 30; i++) g.frame(0.05);
    return { padlockAlive: g.world.props.find((p) => p.kind === 'padlock')?.alive, gateLocked: g.world.doors.find((d) => d.id === 'gate-dam').locked };
  });

  // 3. walk through the gate with real keyboard input + simulated frames
  await ev(() => { const g = window.__game; g.debugTeleport(0, 0.05, 16.4, 0, 0); });
  await page.keyboard.down('w');
  out.walk = await ev(() => { const g = window.__game; const pr = []; for (let i = 0; i < 60; i++) { g.frame(0.05); if (i % 15 === 0) pr.push(+g.player.pos.z.toFixed(2)); } return { z: pr, gate: +g.world.doors.find((d) => d.id === 'gate-dam').progress.toFixed(2), alive: g.player.alive, hp: Math.round(g.player.health), paused: g.paused, phase: g.phase }; });
  await page.keyboard.up('w');

  // 4. modem at terminal behind hut (north side, face south)
  out.modem = await ev(() => {
    const g = window.__game; const w = g.world;
    g.debugTeleport(10.0, 0.05, 17.4, Math.PI, 0);
    for (let i = 0; i < 6; i++) g.frame(0.05);
    const f = w.focus ? w.focus.prompt : null;
    for (let i = 0; i < 30; i++) { g.frame(0.05); w.tryInteract(0.05, true); }
    return { focus: f, objB: g.obj('B').state, alive: g.player.alive, hp: Math.round(g.player.health), pos: g.player.pos.toArray().map((n) => +n.toFixed(2)), phase: g.phase, paused: g.paused, testNoAI: g.testNoAI };
  });

  // 5. pump room data backup
  out.data = await ev(() => {
    const g = window.__game; const w = g.world;
    g.debugTeleport(-15.6, -3.36, 11.0, 0, 0);
    for (let i = 0; i < 6; i++) g.frame(0.05);
    const f = w.focus ? w.focus.prompt : null;
    for (let i = 0; i < 40; i++) { g.frame(0.05); w.tryInteract(0.05, true); }
    const mid = g.obj('C').state;
    for (let i = 0; i < 80; i++) g.frame(0.05);
    return { focus: f, mid, objC: g.obj('C').state };
  });
  await sleep(500);
  await shot('dam-func-pumproom');

  // 6. alarms: shoot all four from the crest
  out.alarms = await ev(() => {
    const g = window.__game; const w = g.world; const res = [];
    for (const a of w.alarms) {
      if (!a.alive) { res.push('dead'); continue; }
      g.debugTeleport(a.pos.x, 0.05, a.pos.z + 1.5, 0, 0);
      for (let i = 0; i < 3; i++) g.frame(0.05);
      for (let i = 0; i < 4; i++) { const def = g.player.curDef(), slot = g.player.curSlot(); if (slot.clip <= 0) slot.clip = 7; g.player.fireCd = 0; g.player.switchT = 0; g.debugLookAt(a.pos.x, a.pos.y, a.pos.z); g.player.fireGun(def, slot); }
      res.push(a.alive ? 'ALIVE' : 'dead');
    }
    for (let i = 0; i < 20; i++) g.frame(0.05);
    return { res, objA: g.obj('A').state, alarmsLeft: g.activeAlarmsLeft(), alarmActive: g.alarmState.active };
  });

  // 7. bungee platform: barrier + walk off + debrief
  out.bungee = await ev(() => { const g = window.__game; g.debugTeleport(4, 0.05, -21.8, 0, 0); for (let i = 0; i < 10; i++) g.frame(0.05); return { barrierEnabled: g.world.solids.find((s) => s.tag === 'barrier')?.enabled, bungeeState: g.obj('D').state }; });
  await sleep(400);
  await shot('dam-func-bungee');
  await page.keyboard.down('w');
  out.ending = await ev(() => { const g = window.__game; const zs = []; for (let i = 0; i < 50; i++) { g.frame(0.05); if (i % 10 === 0) zs.push([+g.player.pos.z.toFixed(2), +g.player.pos.y.toFixed(2)]); if (g.ending) break; } return { zs, phase: g.phase, ending: g.ending, bungeeDone: g.obj('D').state }; });
  await page.keyboard.up('w');
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 20000 }).catch(() => {});
  out.debrief = await ev(() => { const g = window.__game; return { phase: g.phase, screen: [...document.querySelectorAll('.screen')].filter((s) => !s.classList.contains('hidden')).map((s) => s.id), best: g.bestFor('dam'), title: document.querySelector('#screen-debrief .stamp-big')?.textContent, unlocked: g.isUnlocked('facility') }; });
  await sleep(500);
  await shot('dam-func-debrief');
  return out;
};
