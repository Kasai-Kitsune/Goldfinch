// Visual check of the hidden weapon caches: one screenshot per cache.
export default async ({ goto, sleep, page, shot, ev }) => {
  await goto('/?debug=1&nointro=1&q=low');
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(800);
  const spots = [
    ['facility', 'magnum', 8.4, 0.05, 4.7, 9.0, 1.15, 6.7],
    ['dam', 'd5k', 8.6, 0.05, 24.5, 8.0, 0.35, 26.4],
    ['bunker', 'autoshot', -15.2, 0.05, 24.6, -16.1, 0.4, 26.9],
    ['jungle', 'klobb', 7.1, 0.05, 20.6, 8.6, 0.35, 20.2],
    ['control', 'autoshot', 20.8, 0.05, -30.2, 20.4, 0.35, -33.0],
    ['freighter', 'shotgun', -2.4, 0.05, -31.4, -3.9, 0.35, -29.4],
    ['surface', 'magnum', -23.9, 0.05, -8.6, -24.0, 0.35, -6.4],
    ['runway', 'klobb', -29.3, 0.05, 15.5, -30.9, 0.35, 13.7],
  ];
  const out = [];
  for (const [id, wid, px, py, pz, lx, ly, lz] of spots) {
    out.push(await ev(([id, wid, px, py, pz, lx, ly, lz]) => {
      const g = window.__game; g.debugStart(id, 0); g.testNoAI = true;
      for (let i = 0; i < 3; i++) g.frame(0.05);
      const p = g.world.pickups.find((q) => q.kind === 'weapon' && q.id === wid);
      g.debugTeleport(px, py, pz, 0, 0); g.debugLookAt(lx, ly, lz);
      for (let i = 0; i < 10; i++) g.frame(0.05);
      g.debugLookAt(lx, ly, lz); g.player.syncCamera(0);
      const eye = g.player.eyePos();
      const dist = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z);
      const blocked = !g.world.losClear(eye, { x: p.x, y: p.y + 0.35, z: p.z }, { ignoreGlass: false });
      return { id, wid, found: [p.x, p.z], playerY: +g.player.pos.y.toFixed(2), dist: +dist.toFixed(2), blocked };
    }, [id, wid, px, py, pz, lx, ly, lz]));
    await sleep(220);
    await shot('pick-' + id);
  }
  return out;
};
