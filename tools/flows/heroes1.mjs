// Full-resolution hero shots, part 1 (Acts I–II start).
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
  await H(ctx, 'dam', 'hero-dam-01', null, null);
  await H(ctx, 'facility', 'hero-fac-01', null, null);
  await H(ctx, 'runway', 'hero-rw-01', null, null);
  await H(ctx, 'surface', 'hero-surf-01', [-2.5, 0.05, 6.5, 0.5], [2, 4.6, -14]);
  await H(ctx, 'bunker', 'hero-bnk-01', [0.8, 0.05, 31.6, 0.1], null);
  await H(ctx, 'bunker', 'hero-bnk-02', [1.0, 0.05, 9.2, 0.25], null);
  return { done: 6 };
};
