// Balance probe: how long a stationary, fully equipped agent (100 VIT + 100 ARM) survives one hostile at 10 m,
// per enemy type and per clearance. Uses real AI + real enemy fire; no damage is applied to the player by the test.
export default async ({ goto, sleep, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1&level=dam&diff=0');
  await page.waitForFunction(() => window.__game && window.__game.world && window.__game.phase === 'playing', null, { timeout: 45000 });
  await sleep(300);
  const out = await ev(() => {
    const g = window.__game; g.testNoAI = false;
    const PX = 0, PZ = 37, EX = 0, EZ = 27;
    const types = ['guard', 'officer', 'merc', 'shotgunner', 'sniper', 'heavy'];
    const rows = [];
    for (const d of [0, 1, 2]) {
      for (const type of types) {
        g.debugStart('dam', d); g.testNoAI = false;
        for (let i = 0; i < 2; i++) g.frame(0.05);
        // clear all level enemies except one fresh hostile of the tested type so nothing else interferes
        for (const e of g.enemies) { e.alive = false; e.removeMe = true; }
        g.player.pos.set(PX, 0.05, PZ); g.player.vel.set(0, 0, 0); g.player.health = 100; g.player.armor = 100; g.player.alive = true;
        g.player.yaw = 0; g.player.pitch = 0; g.player.syncCamera(0);
        const e = g.spawnEnemy({ type, x: EX, z: EZ, yaw: 0, group: 'probe' });
        e.officer = false; if (e.def) e.def.officer = false;
        for (let i = 0; i < 2; i++) g.frame(0.05);
        const los = g.world.losClear(g.player.eyePos(), e.eyePos(), {});
        // provoke: put the enemy straight into combat with the player's position
        e.enterCombat(g.player.pos.clone(), false, true);
        let t = 0; const dmg = []; let lastTot = 200; const hp0 = e.maxHp ?? e.hp;
        while (t < 20 && g.player.alive) {
          g.frame(0.05); t += 0.05;
          const tot = g.player.health + g.player.armor;
          if (tot < lastTot - 0.5) { dmg.push(+(lastTot - tot).toFixed(1)); lastTot = tot; }
        }
        rows.push({ d, type, los, hp: Math.round(hp0 * 10) / 10, ttk: +t.toFixed(1), died: !g.player.alive, hits: dmg.length, dmgEach: dmg.slice(0, 4).join('/'), totalDmg: Math.round(200 - (g.player.health + g.player.armor)), endState: e.state });
      }
    }
    g.phase = 'menu'; g.ui.showMenu('main');
    return rows;
  });
  return out;
};
