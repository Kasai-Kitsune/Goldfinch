// Flow runner: node tools/drive.mjs tools/flows/x.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
// Optional bundled system libraries (used in the sandbox VM where they are not installed globally).
const libDirs = ['tools/syslibs/root/usr/lib/x86_64-linux-gnu', 'tools/syslibs/root/lib/x86_64-linux-gnu'].map((d) => path.join(root, d)).filter((d) => fs.existsSync(d));
const libPath = [process.env.LD_LIBRARY_PATH, ...libDirs].filter(Boolean).join(':');
const launchEnv = { ...process.env, LD_LIBRARY_PATH: libPath, FONTCONFIG_FILE: path.join(root, 'tools/fonts.conf'), XDG_CACHE_HOME: path.join(root, 'tools/cache') };
const cache = path.join(process.env.HOME || '', '.cache/ms-playwright');
let exe;
try { const chromeDir = fs.readdirSync(cache).find((d) => d.startsWith('chromium-')); if (chromeDir) exe = path.join(cache, chromeDir, 'chrome-linux/chrome'); } catch (e) { /* fall back to the default Playwright browser path */ }
const flowPath = process.argv[2];
const W = +(process.env.VW || 1280), H = +(process.env.VH || 720);
fs.mkdirSync(path.join(root, 'tools/out'), { recursive: true });

const launch = {
  headless: true, env: launchEnv,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--autoplay-policy=no-user-gesture-required', `--window-size=${W},${H}`],
};
if (exe && fs.existsSync(exe)) launch.executablePath = exe;
const browser = await chromium.launch(launch);
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const logs = [];
page.on('console', (m) => { const t = m.type(); if (t === 'error' || t === 'warning') logs.push(`[${t}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push('[pageerror] ' + (e.stack || e.message).split('\n').slice(0, 4).join(' | ')));
page.on('response', (r) => { if (r.status() >= 400) logs.push(`[http ${r.status()}] ${r.url()}`); });
const base = process.env.BASE || 'http://127.0.0.1:3000';
let shotN = 0;
const helpers = {
  page, base,
  async goto(p = '/?nointro=1') { await page.goto(base + p, { waitUntil: 'load', timeout: 60000 }); },
  async sleep(ms) { await page.waitForTimeout(ms); },
  async shot(name) { const f = `tools/out/${name}.png`; await page.screenshot({ path: path.join(root, f) }); shotN++; console.log('SHOT ' + f); return f; },
  async ev(fn, arg) { return await page.evaluate(fn, arg); },
  log: (...a) => console.log('LOG', ...a),
};
try {
  const mod = await import(pathToFileURL(path.resolve(root, flowPath)).href + '?t=' + Date.now());
  const t0 = Date.now();
  const res = await mod.default(helpers);
  if (res !== undefined) console.log('RESULT ' + JSON.stringify(res));
  console.log(`FLOW OK in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
} catch (e) {
  console.log('FLOW ERROR: ' + (e.stack || e.message).split('\n').slice(0, 5).join(' | '));
  try { await helpers.shot('flow-error'); } catch (e2) { /* ignore */ }
}
if (logs.length) console.log('LOGS\n' + logs.slice(0, 30).join('\n')); else console.log('LOGS none');
await browser.close();
