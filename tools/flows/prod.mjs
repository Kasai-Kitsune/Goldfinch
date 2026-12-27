// Production-bundle smoke test: real clicks only (no debug hooks), run with BASE=http://127.0.0.1:4173.
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/');
  await sleep(2200);
  await page.click('#load-enter');
  await sleep(1100);
  const out = {};
  const vis = (sel) => ev((s) => { const e = document.querySelector(s); return !!e && !e.classList.contains('hidden'); }, sel);
  out.menu = await vis('#screen-menu');
  await page.click('[data-act="manual"]'); await sleep(450);
  out.manual = await vis('#screen-manual');
  await shot('prod-manual');
  await page.click('#manual-back'); await sleep(450);
  await page.click('[data-act="credits"]'); await sleep(450);
  out.credits = await vis('#screen-credits');
  await page.click('#credits-back'); await sleep(450);
  await page.click('[data-act="select"]'); await sleep(700);
  out.cards = await ev(() => document.querySelectorAll('.mission-card').length);
  await page.click('.mission-card'); await sleep(650);
  out.brief = await vis('#screen-briefing');
  await page.click('#deploy-btn'); await sleep(2200);
  out.inIntro = await ev(() => window.__game.phase);
  await shot('prod-intro');
  await page.keyboard.press('Space'); await sleep(1800);
  out.inGame = await ev(() => {
    const cv = document.querySelector('canvas'); const g = window.__game;
    return {
      phase: g.phase, briefingHidden: !g.ui || !document.querySelector('#screen-briefing') || document.querySelector('#screen-briefing').classList.contains('hidden'),
      canvas: cv ? [cv.clientWidth, cv.clientHeight] : null,
      hudObjs: document.querySelectorAll('#hud-objectives > *').length,
      level: g.levelId,
    };
  });
  const p0 = await ev(() => ({ x: window.__game.player.pos.x, z: window.__game.player.pos.z }));
  await page.keyboard.down('KeyW'); await sleep(700); await page.keyboard.up('KeyW'); await sleep(300);
  const p1 = await ev(() => ({ x: window.__game.player.pos.x, z: window.__game.player.pos.z, frames: window.__game._frames || 0 }));
  out.moved = +Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(2);
  await shot('prod-ingame');
  await page.keyboard.press('Tab'); await sleep(600);
  out.watch = await vis('#screen-watch');
  await shot('prod-watch');
  await page.click('#watch-resume'); await sleep(500);
  out.resumed = !(await vis('#screen-watch'));
  out.phaseAfter = await ev(() => window.__game.phase);
  return out;
};
