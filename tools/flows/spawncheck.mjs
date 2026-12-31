// Spawn safety check: every level on every difficulty.
// Throws if an idle player at the spawn point is spotted, damaged, killed or triggers an alarm
// within 45 s, if the spawn point overlaps a solid, or if a reinforcement point overlaps a solid,
// sits within 7 m of the spawn or can see the spawn point.
const ORDER = ['dam', 'facility', 'runway', 'surface', 'bunker', 'freighter', 'jungle', 'control', 'cradle'];
export default async ({ goto, sleep, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=dam&diff=0');
  await page.waitForFunction(() => window.__game?.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(250);
  const out = [];
  for (const id of ORDER) {
    for (let diff = 0; diff < 3; diff++) {
      const r = await ev(({ id, diff }) => {
        const g = window.__game;
        g.debugStart(id, diff, true);
        const w = g.world, sp = w.spawnPoint;
        const V = g.player.pos.constructor;
        const solid = w.aabbOverlap(sp.x, sp.y + 0.05, sp.z, 0.3, 1.7);
        const chest = new V(sp.x, sp.y + 1.62, sp.z);
        const waveProblems = [];
        for (const r of w.reinforcementWaves.flat()) {
          const y = r.y ?? 0;
          const d = Math.hypot(r.x - sp.x, r.z - sp.z);
          if (w.aabbOverlap(r.x, y + 0.05, r.z, 0.34, 1.75)) waveProblems.push(`(${r.x},${r.z}) overlaps a solid`);
          if (d < 7) waveProblems.push(`(${r.x},${r.z}) only ${d.toFixed(1)} m from spawn`);
          if (w.losClear(new V(r.x, y + 1.3, r.z), chest, { ignoreTag: 'door' })) waveProblems.push(`(${r.x},${r.z}) sees the spawn`);
        }
        let tSpot = null, tDmg = null, tDead = null, tAlarm = null;
        const hp0 = g.player.health + g.player.armor;
        for (let i = 0; i < 900; i++) {
          g.frame(0.05);
          const t = +((i + 1) * 0.05).toFixed(2);
          if (tSpot === null && g.enemies.some((e) => e.alive && e.hostile && e.state === 'combat')) tSpot = t;
          if (tAlarm === null && g.alarmState.active) tAlarm = t;
          const hp = g.player.health + g.player.armor;
          if (tDmg === null && hp < hp0 - 0.01) tDmg = t;
          if (tDead === null && !g.player.alive) { tDead = t; break; }
        }
        return {
          level: id, diff, spawn: [+sp.x.toFixed(1), +sp.z.toFixed(1)],
          solid: solid ? (solid.mat || solid.tag || 'solid') : null, waveProblems,
          tSpot, tDmg, tDead, tAlarm, alive: g.player.alive,
        };
      }, { id, diff });
      out.push(r);
      console.log(`SPAWN ${r.level} d${r.diff} sp(${r.spawn}) spot=${r.tSpot} dmg=${r.tDmg} dead=${r.tDead} alarm=${r.tAlarm} alive=${r.alive}${r.solid ? ' SOLID=' + r.solid : ''}${r.waveProblems.length ? ' WAVES=' + r.waveProblems.join('; ') : ''}`);
    }
  }
  const bad = out.filter((r) => r.solid || r.waveProblems.length || r.tSpot !== null || r.tDmg !== null || r.tDead !== null || r.tAlarm !== null || !r.alive);
  if (bad.length) throw new Error(`unsafe spawn on ${bad.length} of ${out.length} runs: ` + JSON.stringify(bad).slice(0, 1800));
  return { checked: out.length, unsafe: 0 };
};
