// Screenshot: Bunker holding block after opening Nadia's cell front (player standing in the guard corridor).
export default async ({ goto, sleep, page, shot, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1');
  await sleep(1600);
  await page.click('#load-enter').catch(() => {});
  await sleep(600);
  await ev(() => {
    const g = window.__game; g.debugStart('bunker', 0); g.testNoAI = true;
    g.debugTeleport(7.0, 0.05, -25.2, -1.44, -0.08);
    g.player.syncCamera(0);
    for (let i = 0; i < 10; i++) g.frame(0.05);
  });
  await sleep(250);
  await shot('fix-bunker-holding');
  return { ok: true };
};
