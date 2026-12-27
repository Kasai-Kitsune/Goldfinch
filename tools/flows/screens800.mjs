// Secondary screens at small viewports: manual, credits, options, debrief, failed, and every Q-Watch tab.
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1');
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(1000);
  const out = {};
  const scr = (sel, btns) => ev(([sel, btns]) => {
    const se = document.scrollingElement;
    const res = { pageOverflow: se.scrollWidth > innerWidth + 1 || se.scrollHeight > innerHeight + 1 };
    for (const b of btns || []) {
      const e = document.querySelector(b); if (!e) { res[b] = 'missing'; continue; }
      const q = e.getBoundingClientRect(); const top = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      res[b] = { inView: q.top >= -1 && q.bottom <= innerHeight + 1 && q.left >= -1 && q.right <= innerWidth + 1, hit: !!(top && (top === e || e.contains(top) || (top.closest && top.closest('#' + e.id) === e))) };
    }
    return res;
  }, [sel, btns]);
  for (const [w, h] of [[390, 780], [800, 450], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h }); await sleep(350);
    const o = {};
    await ev(() => window.__game.ui.showManual('menu')); await sleep(250); o.manual = await scr('#screen-manual', ['#manual-back']); if (w !== 1280) await shot(`s800-manual-${w}`);
    await ev(() => window.__game.ui.showCredits()); await sleep(250); o.credits = await scr('#screen-credits', ['#credits-back']); if (w !== 1280) await shot(`s800-credits-${w}`);
    await ev(() => window.__game.ui.showOptions('menu')); await sleep(250); o.options = await scr('#screen-options', ['#opt-back']); if (w !== 1280) await shot(`s800-options-${w}`);
    await ev(() => { const g = window.__game; g.ui.showDebrief({ levelId: 'cradle', diff: 2, time: 240, shots: 40, hits: 24, kills: 18, headshots: 4, damageTaken: 80, objectives: g.levels.cradle.objectives.map((q) => ({ id: q.id, text: q.text, state: 'done' })), newBest: true }); }); await sleep(250);
    o.debrief = await scr('#screen-debrief', ['#deb-select', '#deb-select2']); if (w !== 1280) await shot(`s800-debrief-${w}`);
    await ev(() => { const g = window.__game; g.ui.showFailed({ reason: 'AGENT DOWN', detail: 'Agent Wren was killed in action. The operation is compromised.', levelId: 'facility', diff: 1, objectives: g.levels.facility.objectives.map((q) => ({ id: q.id, text: q.text, state: q.id === 'A' ? 'done' : 'active' })) }); }); await sleep(250);
    o.failed = await scr('#screen-failed', ['#fail-retry', '#fail-select']); if (w !== 1280) await shot(`s800-failed-${w}`);
    await ev(() => { const g = window.__game; g.debugStart('bunker', 2); g.testNoAI = true; for (let i = 0; i < 4; i++) g.frame(0.05); g.openWatch(); }); await sleep(300);
    o.watch = {};
    for (const t of ['status', 'arsenal', 'briefing', 'controls', 'options']) {
      const m = await ev((t) => {
        const b = document.querySelector(`.tab[data-tab="${t}"]`); if (b) b.click();
        const p = document.getElementById('watch-panel');
        const act = [...document.querySelectorAll('.watch-actions > *')].map((e) => { const q = e.getBoundingClientRect(); return { id: e.id || e.className.split(' ')[0], inView: q.bottom <= innerHeight + 1 && q.top >= 0 && q.right <= innerWidth + 1 && q.left >= 0 }; });
        return { overflowX: p.scrollWidth > p.clientWidth + 2, sw: p.scrollWidth, cw: p.clientWidth, sh: p.scrollHeight, ch: p.clientHeight, actions: act };
      }, t);
      o.watch[t] = m;
      if (w !== 1280 || t === 'arsenal') await shot(`s800-watch-${t}-${w}`);
      await sleep(120);
    }
    await ev(() => { const g = window.__game; if (g.paused) g.closeWatch(); if (g.abortToSelect) g.abortToSelect(); else g.ui.showMenu('main'); }); await sleep(300);
    out[w + 'x' + h] = o;
  }
  return out;
};
