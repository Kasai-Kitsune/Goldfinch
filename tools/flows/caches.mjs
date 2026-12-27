// Weapon caches & new enemy-type sanity: every hidden weapon pickup / shell ammo box can be collected and the weapon fires.
export default async ({ goto, sleep, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1');
  await sleep(1600);
  await page.click('#load-enter').catch(() => {});
  await sleep(600);
  const rows = await ev(() => {
    const g = window.__game; const rows = [];
    const CACHE = ['d5k', 'magnum', 'klobb', 'autoshot', 'shotgun', 'pp7'];
    for (const id of g.levelOrder) for (const d of [0, 1, 2]) {
      g.debugStart(id, d); g.testNoAI = true;
      for (let i = 0; i < 2; i++) g.frame(0.05);
      const w = g.world;
      const cache = w.pickups.filter((p) => (p.kind === 'weapon' && CACHE.includes(p.id)) || (p.kind === 'ammo' && p.id === 'shell'));
      for (const p of cache) {
        const ok = g.collectPickup(p);
        if (!ok) rows.push({ id, d, p: p.kind + ':' + p.id, ok });
      }
      const added = [...new Set(cache.filter((p) => p.kind === 'weapon').map((p) => p.id))];
      for (const wid of added) {
        const idx = g.player.slots.findIndex((s) => s.id === wid);
        if (idx < 0) { rows.push({ id, d, wid, err: 'no slot' }); continue; }
        g.player.equipSlot(idx, true); g.player.switchT = 0; g.player.fireCd = 0;
        const s = g.player.curSlot(); const shots0 = g.stats.shots;
        g.player.fireGun(g.player.curDef(), s);
        rows.push({ id, d, wid, clip: s.clip, reserve: s.reserve, fired: g.stats.shots - shots0 });
      }
      const shells = cache.filter((p) => p.id === 'shell').length;
      if (shells) {
        const sh = g.player.slots.find((s) => s.id === 'shotgun' || s.id === 'autoshot');
        rows.push({ id, d, shellBoxes: shells, shotgunSlot: sh ? sh.id + ':' + sh.reserve : null });
      }
    }
    g.debugStart('jungle', 2); g.testNoAI = true; rows.push({ mercJungle2: g.enemies.filter((e) => e.type === 'merc').map((e) => [e.pos.x, e.pos.z, e.gunId]) });
    g.debugStart('control', 1); g.testNoAI = true; rows.push({ mercControl1: g.enemies.filter((e) => e.type === 'merc').map((e) => [e.pos.x, e.pos.z, e.gunId]) });
    g.phase = 'menu'; g.ui.showMenu('main');
    return rows;
  });
  return rows;
};
