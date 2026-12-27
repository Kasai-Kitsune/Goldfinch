// One-level intro fly-by check: node tools/drive.mjs tools/flows/introone.mjs (LEVEL=facility).
const ID = process.env.LEVEL || 'facility';
export default async ({ goto, sleep, page, ev, shot }) => {
  await goto('/?debug=1&nointro=1');
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(900);
  await ev((id) => { const g = window.__game; g.testNoAI = true; g.startLevel(id, 0); }, ID);
  await sleep(150);
  await shot('one-' + ID + '-a');
  for (const [tag, frac] of [['m', 0.45], ['b', 0.82]]) {
    await ev((frac) => { const g = window.__game; const ic = g.intro; let n = 0; while (g.phase === 'intro' && ic && g.introT < ic.dur * frac && n < 400) { g.frame(0.05); n++; } }, frac);
    await sleep(150);
    await shot('one-' + ID + '-' + tag);
  }
  const end = await ev(() => { const g = window.__game; if (g.phase === 'intro') g.skipIntro(); for (let i = 0; i < 6; i++) g.frame(0.05); g.ui.showMenu('main'); return { phase: g.phase }; });
  return end;
};
