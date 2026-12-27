// Headless browser harness using local Playwright Chromium with vendored system libs.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const libPath = [path.join(root, 'tools/syslibs/root/usr/lib/x86_64-linux-gnu'), path.join(root, 'tools/syslibs/root/lib/x86_64-linux-gnu')].join(':');
const cache = path.join(process.env.HOME, '.cache/ms-playwright');
const chromeDir = fs.readdirSync(cache).find((d) => d.startsWith('chromium-'));
const exe = path.join(cache, chromeDir, 'chrome-linux/chrome');

const [urlPath = '/?debug=1&nointro=1', out = 'tools/out/shot.png', waitMs = '3500', expr = '', w = '1280', h = '720'] = process.argv.slice(2);
fs.mkdirSync(path.dirname(path.join(root, out)), { recursive: true });

const browser = await chromium.launch({
  executablePath: exe, headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: libPath, FONTCONFIG_FILE: path.join(root, 'tools/fonts.conf'), XDG_CACHE_HOME: path.join(root, 'tools/cache') },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--autoplay-policy=no-user-gesture-required', `--window-size=${w},${h}`],
});
const ctx = await browser.newContext({ viewport: { width: +w, height: +h } });
const page = await ctx.newPage();
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push('[pageerror] ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')));
page.on('response', (r) => { if (r.status() >= 400) logs.push(`[http ${r.status()}] ${r.url()}`); });
const base = 'http://127.0.0.1:3000';
await page.goto(base + urlPath, { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(+waitMs);
let result = null;
if (expr) { try { result = await page.evaluate(expr); } catch (e) { result = 'EVAL ERROR: ' + e.message; } }
await page.screenshot({ path: path.join(root, out) });
console.log('SCREENSHOT ' + out);
if (result !== null) console.log('EVAL ' + JSON.stringify(result));
if (logs.length) console.log('LOGS\n' + logs.slice(0, 20).join('\n'));
await browser.close();
