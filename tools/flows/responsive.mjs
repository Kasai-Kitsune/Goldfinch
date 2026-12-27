// Small-screen / responsive check: 800x450 landscape, 390x780 portrait and 1280x720 reference.
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1');
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(1200);
  const out = {};
  const overflow = () => ev(() => {
    const se = document.scrollingElement;
    return { w: window.innerWidth, h: window.innerHeight, scrollW: se.scrollWidth, scrollH: se.scrollHeight };
  });
  const buttonIn = (sel) => ev((s) => { const e = document.querySelector(s); if (!e) return 'missing'; const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= -1 && r.bottom <= window.innerHeight + 1 && r.left >= -1 && r.right <= window.innerWidth + 1 ? true : [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }, sel);
  const deployVisible = () => ev(() => {
    const b = document.querySelector('#deploy-btn'); if (!b) return 'missing';
    const br = b.getBoundingClientRect();
    const el = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
    return { inView: br.top >= 0 && br.bottom <= innerHeight && br.right <= innerWidth && br.left >= 0, hittable: !!(el && (el === b || b.contains(el))), rect: [Math.round(br.top), Math.round(br.bottom)], vh: innerHeight };
  });
  // --- 800 x 450 landscape ---
  await page.setViewportSize({ width: 800, height: 450 }); await sleep(450);
  out.menu800 = { ov: await overflow(), lastBtn: await buttonIn('.menu-btn:last-of-type'), firstBtn: await buttonIn('.menu-btn') };
  await shot('rsp-menu-800');
  await page.click('[data-act="select"]'); await sleep(450);
  out.select800 = { ov: await overflow(), back: await buttonIn('#sel-back') };
  await shot('rsp-select-800');
  await ev(() => window.__game.ui.showBriefing('cradle', 2)); await sleep(350);
  out.brief800 = { ov: await overflow(), deploy: await deployVisible(), back: await buttonIn('#brief-back') };
  await shot('rsp-brief-800');
  // in-game HUD at 800x450
  await ev(() => { const g = window.__game; g.debugStart('surface', 0); g.testNoAI = true; for (let i = 0; i < 6; i++) g.frame(0.05); });
  await sleep(300);
  out.hud800 = await ev(() => {
    const res = {};
    for (const sel of ['#hud-top-left', '#hud-top-right', '#hud-bottom-left', '#hud-bottom-right', '#compass']) {
      const e = document.querySelector(sel); if (!e) { res[sel] = 'missing'; continue; }
      const r = e.getBoundingClientRect();
      res[sel] = r.width === 0 ? 'hidden' : (r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1) ? 'in' : [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)];
    }
    return res;
  }); await shot('rsp-hud-800');
  await page.keyboard.press('Tab'); await sleep(450);
  out.watch800 = await ev(() => {
    const w = document.querySelector('#screen-watch .watch'); if (!w) return 'missing';
    const r = w.getBoundingClientRect(); const resume = document.querySelector('#watch-resume') || w.querySelector('.btn-deploy, .btn');
    const rr = resume ? resume.getBoundingClientRect() : null;
    return { in: r.top >= -2 && r.bottom <= innerHeight + 2 && r.left >= -2 && r.right <= innerWidth + 2, resumeIn: rr ? rr.bottom <= innerHeight + 1 : 'n/a' };
  }); await shot('rsp-watch-800');
  await page.keyboard.press('Tab'); await sleep(250);
  // --- 390 x 780 portrait ---
  await ev(() => { const g = window.__game; if (g.paused) { const b = document.querySelector('#watch-resume'); if (b) b.click(); } g.abortToSelect?.(); });
  await sleep(500);
  await page.setViewportSize({ width: 390, height: 780 }); await sleep(450);
  await ev(() => window.__game.ui.showMenu('main')); await sleep(350);
  out.menu390 = { ov: await overflow(), lastBtn: await buttonIn('.menu-btn:last-of-type') }; await shot('rsp-menu-390');
  await ev(() => window.__game.ui.showBriefing('jungle', 2)); await sleep(350);
  out.brief390 = { ov: await overflow(), deploy: await deployVisible() }; await shot('rsp-brief-390');
  await ev(() => { const g = window.__game; g.debugStart('bunker', 0); g.testNoAI = true; for (let i = 0; i < 6; i++) g.frame(0.05); }); await sleep(300);
  out.hud390 = await ev(() => {
    const res = {};
    for (const sel of ['#hud-top-left', '#hud-top-right', '#hud-bottom-left', '#hud-bottom-right']) {
      const e = document.querySelector(sel); if (!e) { res[sel] = 'missing'; continue; }
      const r = e.getBoundingClientRect(); res[sel] = (r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1) ? 'in' : [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)];
    }
    return res;
  }); await shot('rsp-hud-390');
  // --- 1280 x 720 reference: briefing still fits without scrolling ---
  await page.setViewportSize({ width: 1280, height: 720 }); await sleep(400);
  await ev(() => window.__game.ui.showBriefing('dam', 0)); await sleep(350);
  out.brief1280 = { ov: await overflow(), deploy: await deployVisible(), scroll: await ev(() => { const b = document.querySelector('.briefing'); return { sh: b.scrollHeight, ch: b.clientHeight }; }) };
  await shot('rsp-brief-1280');
  return out;
};
