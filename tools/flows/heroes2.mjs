// Full-resolution hero shots, part 2 (Acts II–III).
const H = async ({ goto, sleep, shot, page, ev }, level, name, tele, look) => {
  await goto(`/?debug=1&nointro=1&level=${level}&diff=2`);
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 60000 });
  await sleep(400);
  if (tele) {
    await ev(([t, l]) => { const g = window.__game; g.testNoAI = true; g.debugTeleport(t[0], t[1], t[2], t[3] || 0, 0); if (l) g.debugLookAt(l[0], l[1], l[2]); for (let i = 0; i < 10; i++) g.frame(0.05); }, [tele, look || null]);
  }
  await sleep(900);
  await shot(name);
};
export default async (ctx) => {
  await H(ctx, 'freighter', 'hero-frt-01', [0.2, 0.05, 42.6, 0.0], [0, 2.2, 20]);
  await H(ctx, 'freighter', 'hero-frt-02', [2.6, 0.05, -27.2, 0.35], null);
  await H(ctx, 'jungle', 'hero-jng-01', null, null);
  await H(ctx, 'jungle', 'hero-jng-02', [0.3, 0.05, -35.4, 0], [0, 4.4, -45.5]);
  await H(ctx, 'control', 'hero-ctl-01', [0.4, 0.05, 38.4, 0.04], null);
  await H(ctx, 'control', 'hero-ctl-02', [9.8, 0.05, -14.6, 0.9], [16, 1.4, -16.6]);
  await H(ctx, 'cradle', 'hero-crd-01', null, null);
  await H(ctx, 'cradle', 'hero-crd-02', [0.2, 0.05, 31.6, 0.02], null);
  return { done: 8 };
};
