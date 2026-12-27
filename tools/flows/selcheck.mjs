// Mission select layout check at small viewports: no overlapping cards/columns, everything reachable by scroll.
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1');
  await sleep(1700);
  await page.click('#load-enter').catch(() => {});
  await sleep(1000);
  const out = {};
  const probe = () => ev(() => {
    const grid = document.querySelector('.act-grid'); const gr = grid.getBoundingClientRect();
    const cols = [...document.querySelectorAll('.act-col')].map((c) => c.getBoundingClientRect());
    const cards = [...document.querySelectorAll('.mission-card')].map((c) => { const r = c.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, name: c.querySelector('.mc-name')?.textContent || '' }; });
    const overlaps = [];
    for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
      const a = cards[i], b = cards[j]; const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l), oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (ox > 2 && oy > 2) overlaps.push(a.name + ' x ' + b.name);
    }
    // no card may visually overflow into the next column's card area
    const se = document.scrollingElement;
    return { viewport: [innerWidth, innerHeight], gridH: Math.round(gr.height), gridScroll: [grid.scrollHeight, grid.clientHeight], scrollable: grid.scrollHeight > grid.clientHeight + 2, colTops: cols.map((c) => Math.round(c.top)), colBottoms: cols.map((c) => Math.round(c.bottom)), overlaps, pageOverflow: se.scrollWidth > innerWidth + 1 || se.scrollHeight > innerHeight + 1, cards: cards.length };
  });
  for (const [w, h] of [[800, 450], [1024, 600], [390, 780], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h }); await sleep(350);
    await ev(() => window.__game.ui.showMenu('select'));
    await sleep(350);
    out[w + 'x' + h] = await probe();
    await shot('sel-' + w + 'x' + h);
  }
  // scroll to bottom at 800x450 and confirm last card + footer are reachable
  await page.setViewportSize({ width: 800, height: 450 }); await sleep(300);
  await ev(() => window.__game.ui.showMenu('select')); await sleep(300);
  out.scrolled = await ev(() => { const grid = document.querySelector('.act-grid'); grid.scrollTop = grid.scrollHeight; const last = [...document.querySelectorAll('.mission-card')].pop().getBoundingClientRect(); const gr = grid.getBoundingClientRect(); const foot = document.querySelector('.select-foot').getBoundingClientRect(); return { lastVisible: last.top >= gr.top - 2 && last.bottom <= gr.bottom + 2, footInView: foot.bottom <= innerHeight + 1 && foot.top >= 0, scrollTop: Math.round(grid.scrollTop) }; });
  await sleep(250); await shot('sel-800x450-bottom');
  return out;
};
