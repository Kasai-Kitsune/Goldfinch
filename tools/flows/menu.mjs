export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1');
  await sleep(1800);
  await shot('01-loading');
  await page.click('#load-enter');
  await sleep(1500);
  await shot('02-menu');
  await page.click('[data-act="select"]');
  await sleep(500);
  await shot('03-select');
  await page.click('#sel-back');
  await sleep(300);
  await page.click('[data-act="campaign"]');
  await sleep(600);
  await shot('04-briefing');
  return await ev(() => ({ screen: [...document.querySelectorAll('.screen')].filter((s) => !s.classList.contains('hidden')).map((s) => s.id), deploy: !!document.getElementById('deploy-btn') }));
};
