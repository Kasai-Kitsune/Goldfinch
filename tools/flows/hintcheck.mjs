// Start-of-mission control hint: shown once after the intro, readable and inside the viewport at desktop and narrow widths.
export default async ({ goto, sleep, page, ev, shot }) => {
  await goto('/?debug=1&nointro=1&q=low');
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(900);
  const out = {};
  for (const [w, h] of [[1280, 720], [800, 450], [390, 780]]) {
    await page.setViewportSize({ width: w, height: h }); await sleep(300);
    out[w] = await ev(() => {
      const g = window.__game; g.testNoAI = true; g._startHintShown = false;
      g.startLevel('dam', 0); if (g.phase === 'intro') g.skipIntro();
      for (let i = 0; i < 4; i++) g.frame(0.05);
      const e = document.getElementById('hud-hint'); const r = e.getBoundingClientRect();
      return { text: e.textContent, shown: e.classList.contains('show'), inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] };
    });
    await sleep(250);
    await shot('hint-' + w);
    // second mission in the same session must not repeat the hint
    out[w + '_repeat'] = await ev(() => { const g = window.__game; g.startLevel('facility', 0); g.skipIntro(); const e = document.getElementById('hud-hint'); for (let i = 0; i < 4; i++) g.frame(0.05); return { shown: e.classList.contains('show'), text: e.textContent }; });
  }
  return out;
};
