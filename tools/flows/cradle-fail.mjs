// Cradle collapse-timer failure check (00 Agent).
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=cradle&diff=2');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(200);
  const out = {};
  await ev(() => { window.__game.testNoAI = true; });
  out.core = await ev(() => {
    const g = window.__game, w = g.world; const core = w.props.find((p) => p.id === 'goldfinchcore');
    g.player.equipSlot(1, true); g.debugTeleport(0, 0.05, 4.6, 0, 0); for (let i = 0; i < 4; i++) g.frame(0.05);
    for (let i = 0; i < 30 && core.alive; i++) { g.debugLookAt(core.pos.x, core.pos.y, core.pos.z); const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 80; g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); for (let k = 0; k < 2; k++) g.frame(0.05); }
    g.player.health = 100;
    return { alive: core.alive, collapse: w.collapseState.on, left: +w.collapseState.left.toFixed(1) };
  });
  await ev(() => { const g = window.__game, w = g.world; w.collapseState.left = 0.8; g.debugTeleport(0, 0.05, 20.0, 0, 0); for (let i = 0; i < 160; i++) g.frame(0.05); });
  await page.waitForFunction(() => window.__game.phase === 'result', null, { timeout: 8000 }).catch(() => {});
  await sleep(400);
  out.result = await ev(() => { const g = window.__game; return { phase: g.phase, failedShown: !document.querySelector('#screen-failed').classList.contains('hidden'), title: document.querySelector('#screen-failed .stamp-big')?.textContent, detail: document.querySelector('#screen-failed')?.innerText.slice(0, 160) }; });
  await shot('crd-fail');
  return out;
};
