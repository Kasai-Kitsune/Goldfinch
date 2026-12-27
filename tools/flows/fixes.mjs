// Regression flow for the interim-audit fixes:
// A) freed hostages (Volkov / Nadia) run to their exit and despawn; B) crates take bullet damage and drop their pickup;
// C) boss barks use each boss's own name and lines; D) crate raycast reports type 'prop'.
export default async ({ goto, sleep, page, ev }) => {
  await goto('/?debug=1&nointro=1&q=low&lowres=1');
  await sleep(1600);
  await page.click('#load-enter').catch(() => {});
  await sleep(700);
  const out = {};
  // A1: Volkov in Facility
  out.volkov = await ev(() => {
    const g = window.__game; g.debugStart('facility', 0); g.testNoAI = false;
    for (let i = 0; i < 2; i++) g.frame(0.05);
    const h = g.enemies.find((e) => e.hostage && e.alive);
    if (!h) return { error: 'no hostage' };
    const x0 = h.pos.x, z0 = h.pos.z; h.freeHostage();
    let gone = -1; let minD = 1e9;
    for (let i = 0; i < 260; i++) { g.player.health = 100; g.frame(0.05); if (h.removeMe || !g.enemies.includes(h)) { gone = +(i * 0.05).toFixed(2); break; } minD = Math.min(minD, Math.hypot(h.pos.x - x0, h.pos.z - z0)); }
    return { name: h.name, start: [+x0.toFixed(1), +z0.toFixed(1)], end: [+h.pos.x.toFixed(1), +h.pos.z.toFixed(1)], goal: h.goal, moved: +minD.toFixed(2), removedAfter: gone, state: h.state };
  });
  // A2: Nadia in Bunker
  out.nadia = await ev(() => {
    const g = window.__game; g.debugStart('bunker', 0); g.testNoAI = false;
    for (let i = 0; i < 2; i++) g.frame(0.05);
    const h = g.enemies.find((e) => e.hostage && e.alive);
    if (!h) return { error: 'no hostage' };
    const x0 = h.pos.x, z0 = h.pos.z; h.freeHostage();
    let gone = -1; let maxD = 0;
    for (let i = 0; i < 400; i++) { g.player.health = 100; g.frame(0.05); if (h.removeMe || !g.enemies.includes(h)) { gone = +(i * 0.05).toFixed(2); break; } maxD = Math.max(maxD, Math.hypot(h.pos.x - x0, h.pos.z - z0)); }
    return { name: h.name, start: [+x0.toFixed(1), +z0.toFixed(1)], end: [+h.pos.x.toFixed(1), +h.pos.z.toFixed(1)], goal: h.goal, moved: +maxD.toFixed(2), removedAfter: gone, state: h.state };
  });
  // B: shoot a drop crate with the pistol
  out.crate = await ev(() => {
    const g = window.__game; g.debugStart('dam', 0); g.testNoAI = true;
    for (let i = 0; i < 2; i++) g.frame(0.05);
    const w = g.world;
    const c = w.props.find((p) => p.kind === 'crate' && p.drop && p.alive && Math.abs(p.pos.x + 8.6) < 0.1 && Math.abs(p.pos.z - 26.6) < 0.1);
    if (!c) return { error: 'no drop crate' };
    const pick0 = w.pickups.length;
    g.debugTeleport(c.pos.x, 0.05, c.pos.z - 2.8, Math.PI, 0);
    for (let i = 0; i < 3; i++) g.frame(0.05);
    g.debugLookAt(c.pos.x, c.pos.y, c.pos.z);
    const s0 = g.player.curSlot(); g.player.fireCd = 0; g.player.switchT = 0;
    const eye = g.player.eyePos(); const fwd = g.player.forward();
    const probe = w.raycast(eye, fwd, 30, {});
    const hitType = probe?.type; const hitKind = probe?.prop?.kind;
    const info = { cpos: [+c.pos.x.toFixed(2), +c.pos.y.toFixed(2), +c.pos.z.toFixed(2)], eye: [+eye.x.toFixed(2), +eye.y.toFixed(2), +eye.z.toFixed(2)], fwd: [+fwd.x.toFixed(2), +fwd.y.toFixed(2), +fwd.z.toFixed(2)], dist: probe ? +probe.dist.toFixed(2) : -1, objTag: probe?.obj?.tag, objC: probe?.obj ? [+((probe.obj.minX + probe.obj.maxX) / 2).toFixed(2), +((probe.obj.minY + probe.obj.maxY) / 2).toFixed(2), +((probe.obj.minZ + probe.obj.maxZ) / 2).toFixed(2)] : null, solidHasProp: !!c.solid?.prop, solidPropIsCrate: c.solid?.prop === c, sameSolid: probe?.obj === c.solid };
    let shots = 0;
    while (c.alive && shots < 14) {
      g.debugLookAt(c.pos.x, c.pos.y, c.pos.z);
      const s = g.player.curSlot(); if (s.clip <= 0) s.clip = 7;
      g.player.fireCd = 0; g.player.switchT = 0; g.player.fireGun(g.player.curDef(), s); shots++;
      for (let k = 0; k < 2; k++) g.frame(0.05);
    }
    for (let i = 0; i < 6; i++) g.frame(0.05);
    const added = w.pickups.slice(pick0).map((p) => p.kind + ':' + p.id);
    return { drop: c.drop.kind + ':' + c.drop.id, hitType, hitKind, info, shots, broken: !c.alive, solidOff: c.solid?.enabled === false, added };
  });
  // C: boss barks + names
  out.barks = await ev(() => {
    const g = window.__game; const res = {};
    for (const [id, tag] of [['control', 'barros'], ['cradle', 'kane']]) {
      g.debugStart(id, 0); g.testNoAI = true;
      const b = g.enemies.find((e) => e.tag === tag);
      if (!b) { res[tag] = 'missing'; continue; }
      g.lastBarkT = -99; b.bark(b.td.bark, 1, true);
      res[tag] = { name: b.name, lines: b.td.bark, last: g.hud.el.subtitle?.textContent ?? null };
    }
    g.phase = 'menu'; g.ui.showMenu('main');
    return res;
  });
  return out;
};
