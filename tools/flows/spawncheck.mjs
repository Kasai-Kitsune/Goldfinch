// Spawn safety check: every level on every difficulty, player idle at the spawn point.
// Reports the first time any hostile spots the player, first damage, death, and who is close.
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
        const sp = g.world.spawnPoint;
        const near = g.enemies.filter((e) => e.alive && e.hostile)
          .map((e) => ({ d: +Math.hypot(e.pos.x - sp.x, e.pos.z - sp.z).toFixed(1), type: e.type, x: +e.pos.x.toFixed(1), z: +e.pos.z.toFixed(1) }))
          .sort((a, b) => a.d - b.d);
        const close = near.filter((n) => n.d <= 12).map((n) => `${n.type}@${n.d}m`);
        let tSpot = null, tDmg = null, tDead = null, tAlarm = null;
        const hp0 = g.player.health + g.player.armor;
        let hp5 = null, hp10 = null, hp20 = null;
        const N = 600; // 30 s
        for (let i = 0; i < N; i++) {
          g.frame(0.05);
          const t = +((i + 1) * 0.05).toFixed(2);
          if (tSpot === null && g.enemies.some((e) => e.alive && e.hostile && e.state === 'combat')) tSpot = t;
          if (tAlarm === null && g.alarmState.active) tAlarm = t;
          const hp = g.player.health + g.player.armor;
          if (tDmg === null && hp < hp0 - 0.01) tDmg = t;
          if (tDead === null && !g.player.alive) { tDead = t; break; }
          if (t === 5) hp5 = Math.round(hp);
          if (t === 10) hp10 = Math.round(hp);
          if (t === 20) hp20 = Math.round(hp);
        }
        const res = {
          level: id, diff, spawn: [+sp.x.toFixed(1), +sp.z.toFixed(1)], close,
          tSpot, tDmg, tDead, tAlarm,
          hp: { at5: hp5, at10: hp10, at20: hp20, end: Math.round(g.player.health + g.player.armor) },
          alive: g.player.alive,
          hostilesCombat: g.enemies.filter((e) => e.alive && e.hostile && (e.state === 'combat' || e.state === 'alarmRun')).length,
        };
        return res;
      }, { id, diff });
      out.push(r);
      console.log(`SPAWN ${r.level} d${r.diff} sp(${r.spawn}) close=[${r.close.join(', ')}] spot=${r.tSpot} dmg=${r.tDmg} dead=${r.tDead} alarm=${r.tAlarm} hp=${JSON.stringify(r.hp)}`);
    }
  }
  return out;
};
