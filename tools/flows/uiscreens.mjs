// Field manual, options, credits + in-game Q-Watch screens.
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1');
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(1200);
  const out = {};
  await page.click('[data-act="manual"]'); await sleep(450); await shot('ui-03-manual');
  out.manual = await ev(() => ({ text: document.querySelector('#screen-manual')?.innerText.slice(0, 90) }));
  await page.click('#manual-back'); await sleep(350);
  await page.click('[data-act="options"]'); await sleep(450); await shot('ui-04-options');
  out.options = await ev(() => ({ text: document.getElementById('opt-container')?.innerText.slice(0, 140), controls: document.querySelectorAll('#opt-container input, #opt-container .toggle, #opt-container select').length }));
  await page.click('#opt-back'); await sleep(350);
  await page.click('[data-act="credits"]'); await sleep(450); await shot('ui-05-credits');
  await page.click('#credits-back'); await sleep(350);
  out.menuAgain = await ev(() => ({ screen: [...document.querySelectorAll('.screen')].filter((s) => !s.classList.contains('hidden')).map((s) => s.id) }));
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=bunker&diff=2');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(300);
  await ev(() => { window.__game.testNoAI = true; for (let i = 0; i < 6; i++) window.__game.frame(0.05); });
  await page.keyboard.press('Tab');
  await sleep(450);
  await shot('ui-01-watch');
  await page.click('#screen-watch [data-tab="briefing"]').catch(() => {});
  await sleep(350);
  await shot('ui-02-watch-briefing');
  out.watch = await ev(() => ({ paused: window.__game.paused, shown: !document.getElementById('screen-watch').classList.contains('hidden'), tabs: [...document.querySelectorAll('#screen-watch [data-tab]')].map((b) => b.dataset.tab) }));
  return out;
};
