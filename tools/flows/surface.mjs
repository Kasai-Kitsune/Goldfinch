// Surface functional + visual check (00 Agent).
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=surface&diff=2');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(300);
  const out = {};
  await ev(() => { window.__game.testNoAI = true; });
  out.start = await ev(() => { const g = window.__game; return { enemies: g.enemies.filter((e) => e.alive).length, slots: g.player.slots.map((s) => s.id), objectives: g.objectives.map((o) => o.id + ':' + o.state), cameras: g.world.cameras.length }; });
  await shot('surf-01-start');
  await ev(() => { window.__it = (x, y, z, yaw, holdFrames = 40) => { const g = window.__game, w = g.world; g.debugTeleport(x, y, z, yaw, 0); for (let i = 0; i < 4; i++) g.frame(0.05); const prompt = w.focus ? (typeof w.focus.prompt === 'function' ? w.focus.prompt(g) : w.focus.prompt) : null; if (w.focus) for (let i = 0; i < holdFrames; i++) { w.tryInteract(0.05, true); g.frame(0.05); } return prompt; }; });
  await ev(() => { const g = window.__game; g.debugTeleport(-2.5, 0.05, 6.5, 0.5, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('surf-02-yard');
  await ev(() => { const g = window.__game; g.debugTeleport(10, 0.05, -4.4, 0.25, 0); for (let i = 0; i < 10; i++) g.frame(0.05); });
  await shot('surf-03-dish');

  // uplink abort (starts timer + alarm)
  out.uplink = await ev(() => { const p = window.__it(-10.4, 0.05, -10.4, 0, 56); const g = window.__game; return { prompt: p }; });
  await sleep(200);
  out.uplinkAfter = await ev(() => { const g = window.__game; for (let i = 0; i < 90; i++) g.frame(0.05); return { objA: g.obj('A').state, alarm: g.alarmState.active, enemies: g.enemies.filter((e) => e.alive).length }; });
  // keycard + modem in hut
  out.hut = await ev(() => {
    const g = window.__game;
    const pKey = window.__it(10.0, 0.05, -5.4, 0, 6);
    const keys = Object.keys(g.player.keys);
    const pModem = window.__it(11.6, 0.05, -7.2, 0, 30);
    return { pModem, keys, objC: g.obj('C').state, armor: Math.round(g.player.armor) };
  });
  // generator
  out.gen = await ev(() => {
    const g = window.__game; g.player.equipSlot(1, true);
    g.debugTeleport(21.6, 0.05, -15.4, 0.95, 0);
    for (let i = 0; i < 3; i++) g.frame(0.05);
    const gen = g.world.props.find((p) => p.id === 'generator');
    for (let i = 0; i < 14 && gen.alive; i++) { g.debugLookAt(gen.pos.x, gen.pos.y, gen.pos.z); const def = g.player.curDef(), slot = g.player.curSlot(); if (slot.clip <= 0) slot.clip = 30; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(def, slot); }
    for (let i = 0; i < 10; i++) g.frame(0.05);
    return { alive: gen.alive, objB: g.obj('B').state, camsOff: g.stealthCamerasOff, hp: Math.round(g.player.health) };
  });
  // blast door
  out.door = await ev(() => { const p = window.__it(0, 0.05, -30.0, 0, 3); const g = window.__game; return { prompt: p, locked: g.world.doors.find((d) => d.id === 'bunker-blast').locked }; });
  await ev(() => { const g = window.__game; g.debugTeleport(0, 0.05, -29, 0, 0); for (let i = 0; i < 40; i++) g.frame(0.05); });
  await shot('surf-04-bunker');
  // walk into corridor
  await page.keyboard.down('w');
  out.enter = await ev(() => { const g = window.__game; const zs = []; for (let i = 0; i < 110; i++) { g.frame(0.05); if (i % 20 === 0) zs.push(+g.player.pos.z.toFixed(1)); if (g.ending) break; } return { zs, phase: g.phase, ending: g.ending, d: g.obj('D').state }; });
  await page.keyboard.up('w');
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 15000 }).catch(() => {});
  out.debrief = await ev(() => { const g = window.__game; return { phase: g.phase, screen: [...document.querySelectorAll('.screen')].filter((s) => !s.classList.contains('hidden')).map((s) => s.id), title: document.querySelector('#screen-debrief .stamp-big')?.textContent || document.querySelector('#screen-failed .stamp-big')?.textContent, best: g.bestFor('surface') }; });
  await sleep(300); await shot('surf-05-debrief');
  return out;
};
