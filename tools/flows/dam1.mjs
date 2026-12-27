export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&level=dam&diff=0');
  await sleep(2500);
  const info = await ev(() => {
    const g = window.__game; const w = g.world;
    return { phase: g.phase, level: g.levelId, pos: g.player.pos.toArray().map((n) => +n.toFixed(2)), enemies: g.enemies.length, solids: w?.solids.length, objectives: g.objectives, slots: g.player.slots.map((s) => s.id), health: g.player.health, armor: g.player.armor };
  });
  await shot('dam-01-start');
  await ev(() => window.__game.debugTeleport(0, 0.05, 26, 0, 0)); await sleep(900); await shot('dam-02-yard');
  await ev(() => { const g = window.__game; g.debugTeleport(-2, 0.05, -8, 0.5, 0); }); await sleep(900); await shot('dam-03-crest');
  await ev(() => { const g = window.__game; g.debugTeleport(13, 0.05, 40, 0.2, 0.05); }); await sleep(900); await shot('dam-04-tunnel');
  await ev(() => { const g = window.__game; g.debugTeleport(-13.5, 0.05, 23.5, 0, -0.25); }); await sleep(900); await shot('dam-05-stair');
  const fps = await ev(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 > 1500) res(n / 1.5); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); }));
  return { info, fps };
};
