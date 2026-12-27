// Progression + persistence: unlock chain, debrief -> next mission, fail path, reload persistence, reset.
export default async ({ goto, sleep, page, ev }) => {
  await goto('/?debug=1&nointro=1');
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(1000);
  const vis = (sel) => ev((s) => { const e = document.querySelector(s); return !!e && !e.classList.contains('hidden'); }, sel);
  const out = {};
  await ev(() => { const g = window.__game; localStorage.clear(); g.progress = { missions: {} }; g.persist(); g.ui.showMenu('select'); });
  await sleep(300);
  out.lockedStart = await ev(() => ({ locked: document.querySelectorAll('.mission-card.locked').length, unlocked: [...document.querySelectorAll('.mission-card:not(.locked) h3, .mission-card:not(.locked) .mc-name')].map((e) => e.textContent) }));
  // Completing the dam on Agent must record a best time, unlock the facility and persist.
  await ev(() => {
    const g = window.__game; g.debugStart('dam', 0); g.testNoAI = true;
    for (let i = 0; i < 3; i++) g.frame(0.05);
    g.elapsed = 61.5; g.stats.kills = 4; g.stats.headshots = 1; g.stats.shots = 10; g.stats.hits = 6;
  });
  await sleep(500);
  const lockedBefore = await ev(() => { const g = window.__game; g.completeMission(); return { ending: g.ending, phase: g.phase }; });
  await sleep(700);
  out.duringEnding = { ...lockedBefore, pointerLock: await ev(() => !!document.pointerLockElement), phaseAfterWait: await ev(() => window.__game.phase) };
  await ev(() => { const g = window.__game; if (g.phase === 'ending') for (let i = 0; i < 45; i++) g.frame(0.05); });
  await sleep(450);
  out.debrief = { shown: await vis('#screen-debrief'), nextBtn: await ev(() => document.getElementById('deb-next')?.textContent?.trim() || null) };
  out.afterWin = await ev(() => {
    const g = window.__game; const raw = JSON.parse(localStorage.getItem('goldfinch.save.v2') || 'null');
    return {
      unlockedFacility: g.isUnlocked('facility'), unlockedRunway: g.isUnlocked('runway'),
      best: g.bestFor('dam')[0], unlockedSA: Object.keys(g.bestFor('dam')),
      savedInStorage: !!raw?.progress?.missions?.dam?.best?.[0],
    };
  });
  // Raw pointer click at the button centre.
  if (out.debrief.nextBtn) {
    const r = await ev(() => { const q = document.getElementById('deb-next').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, top: document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)?.id }; });
    await page.mouse.click(r.x, r.y); await sleep(700);
    out.nextClick = r.top;
  }
  out.nextBrief = { visible: await vis('#screen-briefing'), title: await ev(() => document.querySelector('#screen-briefing h2')?.textContent || ''), diffSel: await ev(() => document.querySelector('.diff-btn.sel .diff-badge')?.textContent || '') };
  // Fail path must not unlock or record anything.
  await ev(() => { const g = window.__game; g.debugStart('runway', 0); g.testNoAI = true; for (let i = 0; i < 3; i++) g.frame(0.05); });
  await sleep(500);
  await ev(() => { const g = window.__game; g.fail('AGENT DOWN', 'Test failure.'); });
  await sleep(700);
  out.fail = await ev(() => {
    const g = window.__game; if (g.phase === 'ending') for (let i = 0; i < 45; i++) g.frame(0.05);
    return { kind: g.endingKind, phase: g.phase, runwayBest: Object.keys(g.bestFor('runway')).length, unlockedFacility: g.isUnlocked('facility'), unlockedJungle: g.isUnlocked('jungle') };
  });
  await sleep(250);
  out.failedShown = await vis('#screen-failed');
  // Reload: progress must survive from localStorage.
  await page.reload({ waitUntil: 'load' });
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(1100);
  out.afterReload = await ev(() => {
    const g = window.__game; return { unlockedFacility: g.isUnlocked('facility'), unlockedRunway: g.isUnlocked('runway'), damBest: g.bestFor('dam')[0]?.time ?? null, completed: g.completedCount() };
  });
  // Settings persistence + reset.
  out.settings = await ev(() => {
    const g = window.__game; const old = g.settings.master; g.settings.master = 0.42; g.persist();
    return { old, set: g.settings.master };
  });
  await page.reload({ waitUntil: 'load' });
  await sleep(1600);
  out.afterReload2 = await ev(() => ({ master: window.__game.settings.master, unlockedFacility: window.__game.isUnlocked('facility') }));
  out.reset = await ev(() => { const g = window.__game; g.resetProgress(); g.settings.master = 1; g.persist(); return { unlockedFacility: g.isUnlocked('facility'), completed: g.completedCount() }; });
  return out;
};
