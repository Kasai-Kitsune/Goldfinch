// Intro fly-by + spawn view for all 9 levels (title card, camera path sanity).
export default async ({ goto, sleep, page, ev, shot }) => {
  await goto('/?debug=1&nointro=1');
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(900);
  const ids = await ev(() => window.__game.levelOrder.slice());
  const res = [];
  for (const id of ids) {
    const info = await ev((id) => {
      const g = window.__game; g.testNoAI = true; g.startLevel(id, 0);
      const ic = g.intro; g._savedTestNoAI = g.testNoAI;
      return { id, phase: g.phase, dur: ic?.dur ?? 0, from: ic?.from, to: ic?.to, look: ic?.look, title: document.querySelector('#title-card')?.innerText?.replace(/\n+/g, ' | ') || '' };
    }, id);
    await sleep(120);
    await shot('intro-' + id + '-a');
    const mid = await ev(() => {
      const g = window.__game; const ic = g.intro;
      if (g.phase === 'intro' && ic) { let n = 0; while (g.phase === 'intro' && n < 400) { g.frame(0.05); n++; if (g.introT >= ic.dur * 0.82) break; } }
      return { phase: g.phase, t: g.introT };
    });
    await sleep(120);
    await shot('intro-' + id + '-b');
    const after = await ev(() => { const g = window.__game; if (g.phase === 'intro') g.skipIntro(); for (let i = 0; i < 6; i++) g.frame(0.05); return { phase: g.phase, cam: g.camera.position.toArray().map((n) => +n.toFixed(1)), player: g.player.pos.toArray().map((n) => +n.toFixed(1)) }; });
    await sleep(120);
    await shot('intro-' + id + '-c');
    res.push({ ...info, mid, after });
  }
  await ev(() => { const g = window.__game; g.abortToSelect ? g.abortToSelect() : g.ui.showMenu('main'); });
  return res;
};
