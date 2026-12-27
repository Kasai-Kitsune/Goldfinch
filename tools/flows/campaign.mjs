// Campaign UI: mission select, all 9 briefings, debrief variants, campaign progression.
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1');
  await sleep(1800);
  await page.click('#load-enter').catch(() => {});
  await sleep(1300);
  const out = {};
  await page.click('[data-act="select"]');
  await sleep(500);
  out.select = await ev(() => ({ cards: document.querySelectorAll('.mission-card').length, locked: document.querySelectorAll('.mission-card.locked').length, acts: [...document.querySelectorAll('.act-col h3')].map((e) => e.textContent) }));
  await shot('cmp-01-select');
  out.briefs = await ev(() => {
    const g = window.__game; const res = [];
    for (const id of g.levelOrder) {
      g.ui.showBriefing(id, 2);
      const el = document.getElementById('screen-briefing'); const txt = el.innerText;
      res.push({ id, ok: !!document.getElementById('deploy-btn'), len: txt.length, chips: [...el.querySelectorAll('.chip')].map((c) => c.textContent).join('|'), clean: !txt.includes('undefined') && !txt.includes('NaN') && !txt.includes('[object') });
    }
    return res;
  });
  await ev(() => window.__game.ui.showBriefing('bunker', 2)); await sleep(250); await shot('cmp-02-brief-bunker');
  await ev(() => window.__game.ui.showBriefing('jungle', 2)); await sleep(250); await shot('cmp-03-brief-jungle');
  await ev(() => window.__game.ui.showBriefing('cradle', 2)); await sleep(250); await shot('cmp-04-brief-cradle');
  out.diff = await ev(() => { const g = window.__game; g.ui.showBriefing('dam', 0); const a = document.querySelectorAll('.obj-brief').length; g.ui.showBriefing('dam', 2); const b = document.querySelectorAll('.obj-brief').length; const off = document.querySelectorAll('.obj-brief.off').length; return { agentObjs: a, zeroObjs: b, offAtZero: off }; });
  await ev(() => window.__game.ui.showBriefing('facility', 2)); await sleep(120);
  await page.click('#brief-back'); await sleep(350);
  out.full = await ev(() => {
    const g = window.__game; g.progress.missions = {};
    for (const id of g.levelOrder) g.progress.missions[id] = { best: { 0: { time: 65, kills: 5, accuracy: 0.5, headshots: 1 }, 2: { time: 120, kills: 9, accuracy: 0.6, headshots: 2 } } };
    g.ui.showMenu('select');
    return { locked: document.querySelectorAll('.mission-card.locked').length, cards: document.querySelectorAll('.mission-card').length, doneMarks: document.querySelectorAll('.dd.done').length };
  });
  await sleep(250); await shot('cmp-05-select-full');
  out.debrief = await ev(() => {
    const g = window.__game;
    g.ui.showDebrief({ levelId: 'cradle', diff: 2, time: 240, shots: 40, hits: 24, kills: 18, headshots: 4, damageTaken: 80, objectives: g.levels.cradle.objectives.map((o) => ({ id: o.id, text: o.text, state: 'done' })), newBest: true });
    const finBtn = document.getElementById('deb-select')?.textContent; const finNext = !!document.getElementById('deb-next');
    g.ui.showDebrief({ levelId: 'dam', diff: 0, time: 90, shots: 10, hits: 5, kills: 3, headshots: 0, damageTaken: 20, objectives: g.levels.dam.objectives.map((o) => ({ id: o.id, text: o.text, state: o.diff <= 0 ? 'done' : 'hidden' })), newBest: false });
    const nextBtn = document.getElementById('deb-next')?.textContent;
    return { finalBtn: finBtn, finNext, nextBtn };
  });
  await sleep(250); await shot('cmp-06-debrief-next');
  out.next = await ev(() => {
    const g = window.__game; g.resetProgress(); g.ui.showMenu('main');
    const campaignDesc = document.querySelector('[data-act="campaign"] .d')?.textContent;
    const cleared = document.querySelector('.menu-progress')?.innerText;
    return { campaignDesc, cleared, nextCampaign: g.nextCampaignMission(), menuButtons: document.querySelectorAll('.menu-btn').length };
  });
  await sleep(200); await shot('cmp-07-menu');
  return out;
};
