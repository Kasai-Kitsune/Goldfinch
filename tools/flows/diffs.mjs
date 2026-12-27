// Objective tiers & exit gating across all 9 levels and all 3 difficulties.
export default async ({ goto, sleep, shot, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1');
  await sleep(1600);
  await page.click('#load-enter').catch(() => {});
  await sleep(700);
  const out = await ev(() => {
    const g = window.__game; const res = [];
    for (const id of g.levelOrder) {
      for (const d of [0, 1, 2]) {
        g.debugStart(id, d); g.testNoAI = true;
        for (let i = 0; i < 3; i++) g.frame(0.05);
        const objs = g.objectives.map((o) => `${o.id}[${o.diff}]:${o.state}`);
        const active = g.objectives.filter((o) => o.state === 'active');
        const before = g.allOtherDone('D');
        for (const o of active) if (o.id !== 'D') g.completeObjective(o.id);
        for (let i = 0; i < 2; i++) g.frame(0.05);
        const after = g.allOtherDone('D');
        res.push({ id, d, objs: objs.join(' '), act: active.map((o) => o.id).join(''), before, after, enemies: g.enemies.filter((e) => e.alive).length, slots: g.player.slots.length });
      }
    }
    g.phase = 'menu'; g.ui.showMenu('main');
    return res;
  });
  const bad = out.filter((r) => r.before !== false || r.after !== true || !r.act.startsWith('A') || !r.act.endsWith('D') || r.enemies < 5);
  return { rows: out.length, bad, sample: out.slice(0, 3) };
};
