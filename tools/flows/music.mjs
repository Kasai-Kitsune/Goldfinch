// Music integration: recorded score files, track per screen and mission, cue overrides (alarm, bosses, final descent),
// result and ending tracks, and the synth fallback when a file cannot be loaded.
export default async ({ goto, sleep, page, ev }) => {
  const out = {};
  const snap = () => ev(() => {
    const a = window.__game.audio;
    const url = a.musicUrl(a.musicName);
    return {
      name: a.musicName, mode: a.musicMode, playing: a.musicPlaying, base: a.baseName, cues: a.cues.slice(),
      dur: +(a.musicDuration || 0).toFixed(2), err: a.musicError, ctx: a.ctx ? a.ctx.state : null,
      src: !!a.srcNode, loop: a.srcNode ? a.srcNode.loop : null, timer: !!a._timer,
      gain: a.trackGain ? +a.trackGain.gain.value.toFixed(3) : null,
      file: url ? url.split('/').pop() : null, bufs: a._buffers.size,
    };
  });
  const expect = (cond, msg) => { if (!cond) throw new Error('music check failed: ' + msg); };
  const waitMusic = async (name, mode = 'file', ms = 20000) => {
    const t0 = Date.now(); let s = null;
    while (Date.now() - t0 < ms) { s = await snap(); if (s.playing === name && s.mode === mode) return s; await sleep(100); }
    throw new Error(`music wait failed: want ${name}/${mode}, got ${JSON.stringify(s)}`);
  };
  const vis = (sel) => ev((s) => { const e = document.querySelector(s); return !!e && !e.classList.contains('hidden'); }, sel);
  const cueTest = (id, tag) => ev(([lid, who]) => {
    const g = window.__game; g.testNoAI = true; g.debugStart(lid, 0);
    const e = g.enemies.find((x) => x.tag === who); if (!e) return false;
    e.enterCombat(g.player.pos, true); return true;
  }, [id, tag]);
  const killTest = (tag) => ev((who) => {
    const g = window.__game; const e = g.enemies.find((x) => x.tag === who); if (e && e.alive) e.die({}); g.testNoAI = false; return !!e;
  }, tag);

  // ---------- boot, title, select, briefing ----------
  await goto('/?debug=1&nointro=1&q=low&lowres=1');
  await sleep(1700);
  await page.click('#load-enter');
  let s = await waitMusic('menu');
  expect(s.file === 'goldfinch.ogg' && s.loop === true && s.src && s.ctx === 'running', 'title track ' + JSON.stringify(s));
  expect(s.dur > 115 && s.dur < 122, 'title duration ' + s.dur);
  await sleep(550); s = await snap(); expect(s.gain > 0.6, 'title gain ramps in ' + s.gain);
  out.menu = { file: s.file, dur: s.dur, gain: s.gain };

  await page.click('[data-act="select"]'); await sleep(450);
  s = await snap(); expect(s.name === 'menu' && s.playing === 'menu' && s.mode === 'file', 'select keeps title track ' + JSON.stringify(s));
  expect(s.bufs >= 1 && s.bufs <= 4, 'decoded buffer cache bounded ' + s.bufs);

  await page.click('.mission-card:not(.locked)'); await sleep(250);
  expect(await vis('#screen-briefing'), 'briefing visible');
  s = await waitMusic('briefing');
  expect(s.file === 'eyes-only.ogg' && s.dur > 85 && s.dur < 92, 'briefing track ' + JSON.stringify(s));
  out.briefing = { file: s.file, dur: s.dur };

  await page.click('#brief-back'); await sleep(250);
  s = await waitMusic('menu'); expect(s.file === 'goldfinch.ogg', 'back to select plays title');
  out.backToMenu = s.file;

  await page.click('#sel-back'); await sleep(250);
  await page.click('[data-act="campaign"]'); await sleep(250);
  await waitMusic('briefing');
  await page.click('#deploy-btn');
  s = await waitMusic('dam');
  expect(s.file === 'byeloye-more.ogg' && s.dur > 118 && s.dur < 122 && s.loop === true, 'dam track ' + JSON.stringify(s));
  await page.keyboard.press('Space'); await sleep(300);
  out.deploy = { file: s.file, dur: s.dur, phase: await ev(() => window.__game.phase) };

  // ---------- nine mission tracks ----------
  const MAP = [
    ['dam', 'byeloye-more.ogg', 120.09], ['facility', 'quiet-plant.ogg', 116.74], ['runway', 'scramble.ogg', 118.79],
    ['surface', 'white-static.ogg', 140.25], ['bunker', 'sub-level-two.ogg', 119.62], ['freighter', 'mv-kestrel.ogg', 120.18],
    ['jungle', 'ceniza.ogg', 120.18], ['control', 'sub-level-four.ogg', 120.18], ['cradle', 'the-cradle.ogg', 130.46],
  ];
  out.missions = {};
  for (const [id, file, dur] of MAP) {
    await ev((lid) => { window.__game.debugStart(lid, 0); }, id);
    s = await waitMusic(id);
    expect(s.file === file && Math.abs(s.dur - dur) < 0.6 && s.loop === true && s.src, `mission ${id} track ` + JSON.stringify(s));
    out.missions[id] = `${s.file} (${s.dur}s)`;
  }

  // ---------- alarm cue on mission 01 ----------
  await ev(() => { window.__game.debugStart('dam', 0); });
  await waitMusic('dam');
  await ev(() => { window.__game.triggerAlarm(); });
  s = await waitMusic('alarm');
  expect(s.file === 'alarm-raised.ogg' && s.dur > 30 && s.dur < 34 && s.cues.includes('alarm') && s.base === 'dam', 'alarm cue ' + JSON.stringify(s));
  out.alarm = { file: s.file, dur: s.dur };
  await ev(() => { const g = window.__game; g.alarmState.t = 0.01; g.updateAlarm(0.05); });
  s = await waitMusic('dam');
  expect(s.cues.length === 0 && s.file === 'byeloye-more.ogg', 'alarm end returns to mission track ' + JSON.stringify(s));
  out.alarmEnd = { file: s.file, cues: s.cues };

  // ---------- boss cue: Col. Barros (mission 08) ----------
  await sleep(150);
  expect(await cueTest('control', 'barros'), 'barros exists');
  s = await waitMusic('boss_barros');
  expect(s.file === 'the-keyholder.ogg' && s.dur > 58 && s.dur < 62 && s.base === 'control' && s.cues.includes('boss_barros'), 'barros cue ' + JSON.stringify(s));
  out.bossBarros = { file: s.file, dur: s.dur };
  expect(await killTest('barros'), 'barros killed');
  s = await waitMusic('control');
  expect(s.cues.length === 0 && s.file === 'sub-level-four.ogg', 'barros down returns to mission track ' + JSON.stringify(s));
  out.bossBarrosDown = s.file;

  // ---------- boss cue: Silas Kane + Final Descent (mission 09) ----------
  await sleep(150);
  expect(await cueTest('cradle', 'kane'), 'kane exists');
  s = await waitMusic('boss_kane');
  expect(s.file === 'the-philanthropist.ogg' && s.dur > 58 && s.dur < 62 && s.base === 'cradle', 'kane cue ' + JSON.stringify(s));
  out.bossKane = { file: s.file, dur: s.dur };

  await ev(() => {
    const g = window.__game; const core = g.world.props.find((p) => p.id === 'goldfinchcore');
    g.world.damageProp(core, 99999, {});
    if (!g.world.collapseState.on && core.onDestroy) core.onDestroy(g);
  });
  s = await waitMusic('descent');
  expect(s.file === 'final-descent.ogg' && s.dur > 118 && s.dur < 122 && s.cues.includes('descent') && s.cues.includes('boss_kane'), 'descent cue ' + JSON.stringify(s));
  out.descent = { file: s.file, dur: s.dur, cues: s.cues.slice() };
  await sleep(500);
  s = await snap(); expect(s.playing === 'descent' && s.mode === 'file', 'descent keeps playing ' + JSON.stringify(s));

  expect(await killTest('kane'), 'kane killed');
  await sleep(600);
  s = await snap(); expect(s.playing === 'descent' && s.cues.includes('descent') && !s.cues.includes('boss_kane'), 'descent stays on top after kane ' + JSON.stringify(s));
  out.descentAfterKane = { playing: s.playing, cues: s.cues.slice() };

  // ---------- mission complete -> debrief track ----------
  // Fast-forward the 1.7 s ending fade so the check does not depend on software-renderer frame rate.
  await ev(() => { const g = window.__game; g.completeMission(); for (let i = 0; i < 40 && g.phase === 'ending'; i++) g.frame(0.05); });
  await page.waitForFunction(() => !document.getElementById('screen-debrief').classList.contains('hidden'), null, { timeout: 8000 });
  s = await waitMusic('complete');
  expect(s.file === 'operation-complete.ogg' && s.dur > 195 && s.dur < 203 && s.cues.length === 0, 'debrief track ' + JSON.stringify(s));
  out.complete = { file: s.file, dur: s.dur, screen: await vis('#screen-debrief') };

  await page.click('#deb-select2'); await sleep(250);
  s = await waitMusic('menu'); expect(s.file === 'goldfinch.ogg', 'debrief -> select plays title');
  await page.click('#sel-back'); await sleep(250);
  await page.click('[data-act="credits"]'); await sleep(250);
  s = await waitMusic('ending');
  expect(s.file === 'extraction.ogg' && s.dur > 88 && s.dur < 93 && (await vis('#screen-credits')), 'credits track ' + JSON.stringify(s));
  out.ending = { file: s.file, dur: s.dur };
  await page.click('#credits-back'); await sleep(250);
  await waitMusic('menu');

  // ---------- mission failed -> failed track -> retry ----------
  await ev(() => { window.__game.debugStart('facility', 0); });
  await waitMusic('facility');
  await ev(() => { const g = window.__game; g.fail('TEST FAIL', 'Music check'); for (let i = 0; i < 40 && g.phase === 'ending'; i++) g.frame(0.05); });
  await page.waitForFunction(() => !document.getElementById('screen-failed').classList.contains('hidden'), null, { timeout: 8000 });
  s = await waitMusic('failed');
  expect(s.file === 'operation-compromised.ogg' && s.dur > 28 && s.dur < 33, 'failed track ' + JSON.stringify(s));
  out.failed = { file: s.file, dur: s.dur, screen: await vis('#screen-failed') };
  await page.click('#fail-retry'); await sleep(300);
  s = await waitMusic('facility');
  expect(s.file === 'quiet-plant.ogg' && s.mode === 'file', 'retry returns to mission track ' + JSON.stringify(s));
  out.retry = s.file;
  await page.keyboard.press('Space'); await sleep(200);

  // ---------- synth fallback when a file cannot be loaded ----------
  // Serve a body that is not audio: the fetch succeeds, decoding fails, and the synth fallback must take over.
  await page.route('**/audio/quiet-plant.ogg', (route) => route.fulfill({ status: 200, contentType: 'audio/ogg', body: 'not an audio stream' }));
  await ev(() => { const g = window.__game; g.abortToSelect(); g.audio._buffers.clear(); g.debugStart('facility', 0); });
  const t0 = Date.now(); let f = null;
  while (Date.now() - t0 < 15000) { f = await snap(); if (f.mode === 'synth' && f.playing === 'facility' && f.name === 'facility') break; await sleep(100); }
  expect(f && f.mode === 'synth' && f.playing === 'facility' && f.timer === true && !!f.err, 'synth fallback ' + JSON.stringify(f));
  out.fallback = { mode: f.mode, timer: f.timer, err: f.err };
  await page.unroute('**/audio/quiet-plant.ogg');
  await ev(() => { const g = window.__game; g.abortToSelect(); g.debugStart('facility', 0); });
  s = await waitMusic('facility');
  expect(s.file === 'quiet-plant.ogg' && s.mode === 'file', 'file playback recovers ' + JSON.stringify(s));
  out.recovered = s.file;

  return out;
};
