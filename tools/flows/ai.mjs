// AI / combat integration check on Surface (Secret Agent): detection, gunfight, kill drop, camera alarm, waves, player death.
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=surface&diff=1');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(250);
  const out = {};
  await ev(() => { window.__game.player.health = 100; window.__game.player.armor = 100; });
  out.init = await ev(() => {
    const g = window.__game, w = g.world;
    return { enemies: g.enemies.filter((e) => e.alive).length, stats: Object.keys(g.stats), cameras: w.cameras.map((c) => ({ id: c.id, pos: [+c.pos.x.toFixed(1), +c.pos.y.toFixed(1), +c.pos.z.toFixed(1)], yaw: c.yaw, range: c.range })), alarms: w.alarms.map((a) => ({ id: a.id, pos: [a.pos.x, a.pos.y, a.pos.z] })), pickups: w.pickups.length };
  });
  // A) guard detects at close range, fires; player takes damage
  out.detect = await ev(() => {
    const g = window.__game; const w = g.world;
    const e = g.enemies.find((x) => x.alive && x.type === 'guard' && x.group === 'surf');
    g.debugTeleport(e.pos.x + 2.6, 0.05, e.pos.z + 0.6, 0, 0);
    for (let i = 0; i < 6; i++) g.frame(0.05);
    const s0 = e.state; const hp0 = g.player.health + g.player.armor;
    for (let i = 0; i < 40; i++) g.frame(0.05);
    return { stateAfterApproach: s0, stateAfter: e.state, hp0: Math.round(hp0), hp1: Math.round(g.player.health + g.player.armor), alive: g.player.alive };
  });
  await shot('ai-01-firefight');
  // B) player shoots the guard; kill drop + stats
  out.kill = await ev(() => {
    const g = window.__game, w = g.world;
    const e = g.enemies.find((x) => x.alive && x.type === 'guard' && x.group === 'surf');
    g.player.health = 100; g.player.armor = 100;
    g.player.equipSlot(1, true);
    const pick0 = w.pickups.filter((p) => !p.taken).length;
    g.debugTeleport(e.pos.x, 0.05, e.pos.z + 6.0, 0, 0);
    for (let i = 0; i < 3; i++) g.frame(0.05);
    let n = 0;
    for (let i = 0; i < 24 && e.alive; i++) { g.debugLookAt(e.pos.x, e.pos.y + 1.5, e.pos.z); const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 60; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); n++; for (let k = 0; k < 2; k++) g.frame(0.05); }
    for (let i = 0; i < 6; i++) g.frame(0.05);
    const pick1 = w.pickups.filter((p) => !p.taken).length;
    return { shots: n, enemyAlive: e.alive, kills: g.stats.kills, shotsStat: g.stats.shots, hitsStat: g.stats.hits, newPickups: pick1 - pick0, hp: Math.round(g.player.health + g.player.armor) };
  });
  // C) camera sees the player -> alarm
  out.camera = await ev(() => {
    const g = window.__game, w = g.world; const c = w.cameras[0];
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const px = c.pos.x + fx * 5.2, pz = c.pos.z + fz * 5.2;
    g.debugTeleport(px, 0.05, pz, 0, 0);
    let simT = 0;
    for (let i = 0; i < 90 && !g.alarmState.active; i++) { g.player.health = 100; g.player.armor = 100; g.frame(0.05); simT += 0.05; }
    return { cam: c.id, spot: [+px.toFixed(1), +pz.toFixed(1)], alarm: g.alarmState.active, afterSim: +simT.toFixed(2), alT: +g.alarmState.t.toFixed(1) };
  });
  await sleep(150); await shot('ai-02-alarm');
  // D) waves arrive as the alarm ticks down; player kept alive
  out.waves = await ev(() => {
    const g = window.__game;
    const e0 = g.enemies.filter((e) => e.alive).length;
    let guardsAt11 = 0, maxAlive = e0, w1 = false, w2 = false;
    for (let i = 0; i < 720; i++) {
      g.player.health = 100; g.player.armor = 100; g.frame(0.05);
      const a = g.alarmState; const al = g.enemies.filter((e) => e.alive).length;
      if (al > maxAlive) maxAlive = al;
      if (a.w1 && !w1) w1 = true;
      if (a.w2 && !w2) w2 = true;
    }
    return { e0, maxAlive, w1, w2, t: +g.alarmState.t.toFixed(1), active: g.alarmState.active, kills: g.stats.kills, damageDealt: Math.round(g.stats.damageDealt) };
  });
  await sleep(150); await shot('ai-03-waves');
  // E) player death -> AGENT DOWN
  await ev(() => { const g = window.__game; g.player.armor = 0; g.player.health = 10; g.player.takeDamage(999, null); for (let i = 0; i < 80; i++) g.frame(0.05); });
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 10000 }).catch(() => {});
  await sleep(350);
  out.death = await ev(() => { const g = window.__game; const sf = document.querySelector('#screen-failed'); return { phase: g.phase, failedShown: sf && !sf.classList.contains('hidden'), title: sf?.querySelector('.stamp-big')?.textContent, detail: sf?.querySelector('.result-reason')?.textContent, retry: !!document.getElementById('fail-retry') }; });
  await shot('ai-04-agent-down');
  return out;
};
