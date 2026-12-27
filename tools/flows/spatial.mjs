// Spatial validity across all 9 levels x 3 difficulties:
// (1) no enemy / patrol point / pickup overlaps a solid at build time;
// (2) with real AI on, every patrolling enemy actually moves over 6 simulated seconds.
export default async ({ goto, sleep, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1');
  await sleep(1600);
  await page.click('#load-enter').catch(() => {});
  await sleep(700);
  // ---- phase 1: static overlap check ----
  const staticBad = await ev(() => {
    const g = window.__game; const bad = [];
    const ov = (x, y, z, r, h, solids) => {
      const out = [];
      for (const s of solids) {
        if (!s.enabled) continue;
        if (s.maxX <= x - r + 0.06 || s.minX >= x + r - 0.06) continue;
        if (s.maxZ <= z - r + 0.06 || s.minZ >= z + r - 0.06) continue;
        if (s.maxY <= y + 0.35 || s.minY >= y + h - 0.3) continue;
        out.push(`${s.tag || 'solid'}/${s.mat || '?'}@${((s.minX + s.maxX) / 2).toFixed(1)},${((s.minZ + s.maxZ) / 2).toFixed(1)}`);
      }
      return out;
    };
    for (const id of g.levelOrder) for (const d of [0, 1, 2]) {
      g.debugStart(id, d); g.testNoAI = true;
      for (let i = 0; i < 2; i++) g.frame(0.05);
      const w = g.world;
      for (const e of g.enemies) {
        if (!e.alive) continue;
        const r = 0.34, h = 1.75 * e.scale, y = e.pos.y;
        const hit = ov(e.pos.x, y, e.pos.z, r, h, w.solids);
        if (hit.length) bad.push({ id, d, what: 'enemy-spawn', t: e.type, at: [+e.pos.x.toFixed(1), +e.pos.z.toFixed(1)], hit: hit.join(',') });
        if (!e.stationary) (e.patrol || []).forEach((p, k) => {
          if (!p || typeof p.x !== 'number') { bad.push({ id, d, what: 'patrol-bad', t: e.type, at: [String(p)], hit: JSON.stringify(p) }); return; }
          const h2 = ov(p.x, p.y ?? y, p.z, r, h, w.solids);
          if (h2.length) bad.push({ id, d, what: 'patrol-' + k, t: e.type, at: [+p.x.toFixed(1), +p.z.toFixed(1)], hit: h2.join(',') });
        });
      }
      for (const p of w.pickups) {
        if (p.taken) continue;
        const hit = ov(p.x, p.y, p.z, 0.4, 0.4, w.solids);
        if (hit.length) bad.push({ id, d, what: 'pickup', t: p.kind + ':' + p.id, at: [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)], hit: hit.join(',') });
      }
    }
    return bad;
  });
  // ---- phase 2: real-AI movement ----
  const stuck = await ev(() => {
    const g = window.__game; const out = [];
    for (const id of g.levelOrder) for (const d of [0, 1, 2]) {
      g.debugStart(id, d); g.testNoAI = false;
      for (let i = 0; i < 2; i++) g.frame(0.05);
      const watch = g.enemies.filter((e) => e.alive && !e.stationary && e.hostile && e.patrol.length > 0)
        .map((e) => ({ e, x: e.pos.x, z: e.pos.z, t: e.type, peak: 0, combat: false, endState: e.state }));
      for (let i = 0; i < 130; i++) {
        g.player.health = 100; g.player.armor = 100;
        g.frame(0.05);
        for (const w of watch) { w.peak = Math.max(w.peak, Math.hypot(w.e.pos.x - w.x, w.e.pos.z - w.z)); if (w.e.state === 'combat' || w.e.state === 'alarmRun') w.combat = true; w.endState = w.e.state; }
        if (g.phase !== 'playing') { g.debugStart(id, d); g.testNoAI = false; }
      }
      for (const w of watch) {
        if (!w.e.alive || w.e.removeMe || w.combat) continue;
        if (w.peak < 0.5) out.push({ id, d, t: w.t, at: [+w.x.toFixed(1), +w.z.toFixed(1)], moved: +w.peak.toFixed(2), state: w.endState });
      }
    }
    g.phase = 'menu'; g.ui.showMenu('main');
    return out;
  });
  return { staticBadCount: staticBad.length, staticBad: staticBad.slice(0, 40), stuckCount: stuck.length, stuck: stuck.slice(0, 40) };
};
