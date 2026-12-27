// Focused trace: why does the Dam crest guard at (0.4, 5.2) not walk on 00 Agent?
export default async ({ goto, sleep, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1');
  await sleep(1600);
  await page.click('#load-enter').catch(() => {});
  await sleep(600);
  return await ev(() => {
    const g = window.__game; g.debugStart('dam', 2); g.testNoAI = false;
    for (let i = 0; i < 2; i++) g.frame(0.05);
    const e = g.enemies.find((x) => Math.abs(x.pos.x - 0.4) < 0.3 && Math.abs(x.pos.z - 5.2) < 0.3);
    if (!e) return { error: 'guard not found' };
    const log = [];
    for (let i = 0; i < 140; i++) {
      g.player.health = 100; g.player.armor = 100; g.frame(0.05);
      if (i % 10 === 0) {
        const t = e.patrol[e.patrolIdx];
        log.push({ t: +(i * 0.05).toFixed(1), x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2), st: e.state, idx: e.patrolIdx, w: +(e.waitT ?? -1).toFixed(1), tgt: t ? [+t.x.toFixed(1), +t.z.toFixed(1)] : null, det: +(e.detect ?? 0).toFixed(2), mt: e.moveTarget ? [+e.moveTarget.x.toFixed(1), +e.moveTarget.z.toFixed(1)] : null });
      }
    }
    return { patrol: e.patrol, log };
  });
};
