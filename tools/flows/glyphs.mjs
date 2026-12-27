// Check which UI glyphs exist in the loaded fonts (canvas bitmap compare against a missing-glyph tofu).
export default async ({ goto, sleep, page, ev }) => {
  await goto('/?debug=1&nointro=1');
  await sleep(1600);
  await page.click('#load-enter').catch(() => {});
  await sleep(1200);
  return await ev(async () => {
    await document.fonts.ready;
    const fams = ['Bebas Neue', 'Barlow Semi Condensed', 'Share Tech Mono'];
    const glyphs = ['✓', '✔', '×', '✕', '◆', '◇', '●', '○', '•', '√', '→', '←', '»', '›', '★', '■', '□', '▲', '△', '▸', '▾', '◼', '◻', '▪', '▫', '⚑', '☑', '✚', '✖', '⯈', '◊', '⬥', '⬦'];
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d', { willReadFrequently: true });
    const draw = (ch, fam, weight) => { x.clearRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = `${weight} 44px "${fam}"`; x.fillText(ch, 32, 32); return Array.from(x.getImageData(0, 0, 64, 64).data.filter((_, i) => i % 4 === 3)).map((v) => (v > 40 ? 1 : 0)).join(''); };
    const out = {};
    for (const fam of fams) {
      const tofu = draw('\uE0FF', fam, 700);
      out[fam] = { has: [], missing: [] };
      for (const ch of glyphs) { const bmp = draw(ch, fam, 700); if (bmp === tofu) out[fam].missing.push(ch); else out[fam].has.push(ch); }
      out[fam].tofu = tofu.includes('1');
    }
    const probe = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).fontFamily + ' / ' + getComputedStyle(el).fontWeight : null; };
    out.fonts = { mint: probe('.robj .m'), hudObj: probe('.obj'), dd: probe('.dd') };
    return out;
  });
};
