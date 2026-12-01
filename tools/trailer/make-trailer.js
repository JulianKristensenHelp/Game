// Makes the intro video with one command (Endringsprompt 11):
//   powershell -File tools/node.ps1 tools/trailer/make-trailer.js
//
// What it does:
//  1. Serves the game and this folder on a free local port (only on this machine; no leaderboard server is needed –
//     film mode shows made-up example data).
//  2. Starts Chrome (or Edge) headless with a 1920 × 1080 window and opens two tabs: the game in film mode
//     (index.html?debug=film&opptak) and the compositor (tools/trailer/compositor.html).
//  3. For every shot in tools/trailer/manus.js: sets the shot up in film mode, runs its warm-up, then steps the game
//     one video frame at a time (30 a second, slow motion where the script says so), takes a screenshot of each, and
//     hands it to the compositor, which adds the texts and effects and encodes it.
//  4. The compositor makes the music and the sound mix, writes the files, and sends them back here; they are saved in
//     video/: intro.mp4, intro.webm, intro_tekst.srt and intro_miniatyr.png.
//
// Options: --folder <folder> (default video/), --to <seconds> (stop early, for testing a part), --chrome <path to the
// browser>, --show (a visible window instead of headless), --stills (also saves one finished picture from the middle of
// every shot, to check the video quickly).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { timeline, VIDEO } from './manus.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (name, fallback) => {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const OUT = path.resolve(ROOT, arg('folder', 'video'));
const STOP_AT = Number(arg('to', '1e9'));
const SHOW = process.argv.includes('--show');
const STILLS = process.argv.includes('--stills');
const TL = timeline();
const FPS = VIDEO.fps;

if (TL.warnings.length) {
  console.error('Manuset bryter reglene:\n  ' + TL.warnings.join('\n  '));
  process.exit(1);
}
console.log(`Introvideo: ${TL.duration.toFixed(1)} s, ${TL.frames} bilder, ${TL.shots.length} klipp, ${TL.texts.length} tekster`);

// ---------------------------------------------------------------- local server

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json', '.svg': 'image/svg+xml', '.webm': 'video/webm', '.mp4': 'video/mp4' };
/** The screenshot the compositor fetches next. @type {Buffer} */
let frame = Buffer.alloc(0);
const saved = [];
const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  if (url.pathname === '/frame') {
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
    res.end(frame);
    return;
  }
  if (req.method === 'POST' && url.pathname.startsWith('/out/')) {
    const name = path.basename(url.pathname.slice(5));
    if (!/^[\w.-]+$/.test(name)) {
      res.writeHead(400).end();
      return;
    }
    const parts = [];
    req.on('data', (d) => parts.push(d));
    req.on('end', () => {
      fs.mkdirSync(OUT, { recursive: true });
      const data = Buffer.concat(parts);
      fs.writeFileSync(path.join(OUT, name), data);
      saved.push(`${name} (${(data.length / 1048576).toFixed(2)} MB)`);
      res.writeHead(200).end('ok');
    });
    return;
  }
  // static files from the repository (never outside it, never server/data)
  const file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)));
  if (!file.startsWith(ROOT) || file.includes(path.join('server', 'data')) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', () => r(null)));
const PORT = /** @type {any} */ (server.address()).port;
const BASE = `http://localhost:${PORT}`;

// ---------------------------------------------------------------- the browser (DevTools protocol over a pipe)

const candidates = [
  arg('chrome', ''),
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  path.join(os.homedir(), 'AppData\\Local\\Google\\Chrome\\Application\\chrome.exe'),
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const exe = candidates.find((p) => fs.existsSync(p));
if (!exe) {
  console.error('Fant ikke Chrome eller Edge. Oppgi stien med --chrome <sti>.');
  process.exit(1);
}
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hds-trailer-'));
const browser = spawn(exe, [
  ...(SHOW ? [] : ['--headless=new']), '--remote-debugging-pipe', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check',
  '--window-size=1920,1080', '--hide-scrollbars', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows', 'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
const toBrowser = /** @type {any} */ (browser.stdio[3]), fromBrowser = /** @type {any} */ (browser.stdio[4]);
let inbox = Buffer.alloc(0), nextId = 0;
const waiting = new Map();
fromBrowser.on('data', (d) => {
  inbox = Buffer.concat([inbox, d]);
  let i;
  while ((i = inbox.indexOf(0)) >= 0) {
    const msg = JSON.parse(inbox.subarray(0, i).toString());
    inbox = inbox.subarray(i + 1);
    if (msg.id && waiting.has(msg.id)) {
      waiting.get(msg.id)(msg);
      waiting.delete(msg.id);
    }
  }
});
/** Sends one DevTools command and waits for the answer. */
function send(method, params = {}, sessionId = undefined) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    // never wait forever: a command that hangs stops the recording with an error instead
    const timer = setTimeout(() => {
      waiting.delete(id);
      reject(new Error(method + ': ingen svar fra nettleseren på 120 s'));
    }, 120000);
    waiting.set(id, (m) => {
      clearTimeout(timer);
      if (m.error) reject(new Error(method + ': ' + m.error.message));
      else resolve(m.result);
    });
    toBrowser.write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
}
/** Runs JavaScript in a tab and returns the value (awaits promises). */
async function run(session, expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, session);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function openTab(url) {
  // each tab in its own window, so both are «visible» (a background tab never paints, and a screenshot of it hangs)
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false }, sessionId);
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }, sessionId);
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Page.navigate', { url }, sessionId);
  return sessionId;
}
async function until(session, expression, what) {
  for (let i = 0; i < 300; i++) {
    try {
      if (await run(session, expression)) return;
    } catch {
      /* not loaded yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('tidsavbrudd: ' + what);
}

const t0 = Date.now();
let ok = false;
try {
  const game = await openTab(`${BASE}/index.html?debug=film&opptak`);
  const comp = await openTab(`${BASE}/tools/trailer/compositor.html`);
  await until(game, '!!window.filmReady', 'spillet i filmmodus');
  await until(comp, '!!(window.comp && window.comp.ready)', 'kompositoren');
  await run(game, 'hds.film.setManual(true), true');

  const dt = 1 / FPS;
  for (const shot of TL.shots) {
    if (shot.start >= STOP_AT) break;
    const black = shot.kind === 'black';
    if (!black && !shot.continue) {
      await run(game, `hds.film.setup(${JSON.stringify(shot)}), true`);
      const warm = Math.round((shot.warmup ?? 0) * FPS);
      for (let i = 0; i < warm; i++) await run(game, `hds.film.frame(${dt}), true`);
    }
    for (let f = shot.f0; f < shot.f1; f++) {
      const local = f / FPS - shot.start;
      let speed = 1;
      for (const [at, v] of shot.speed || []) if (local >= at) speed = v;
      const info = black ? { sounds: [] } : await run(game, `hds.film.frame(${dt}, ${speed})`);
      if (!black) {
        const shotPng = await send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true }, game);
        frame = Buffer.from(shotPng.data, 'base64');
      }
      const still = STILLS && f === Math.floor((shot.f0 + shot.f1) / 2);
      await run(comp, `comp.addFrame(${f}, ${JSON.stringify({ ...info, black, still })})`);
      if (f % 60 === 0) {
        const s = (Date.now() - t0) / 1000;
        console.log(`  ${(f / FPS).toFixed(1)} s av ${TL.duration.toFixed(1)} s (${shot.section}, klipp ${shot.index + 1}) – ${s.toFixed(0)} s brukt`);
      }
    }
  }
  console.log('Avslutter: lyd, koding og filer …');
  const r = await run(comp, 'comp.finish()');
  console.log(`Ferdig på ${((Date.now() - t0) / 1000).toFixed(0)} s: ${r.frames} bilder, ${r.duration.toFixed(1)} s.`);
  console.log('Lagret i ' + path.relative(ROOT, OUT) + ': ' + saved.join(', '));
  ok = true;
} catch (e) {
  console.error('Feil: ' + (/** @type {any} */ (e).message || e));
} finally {
  try {
    await Promise.race([send('Browser.close'), new Promise((r) => setTimeout(r, 2000))]);
  } catch {
    /* already closed */
  }
  browser.kill();
  server.close();
  setTimeout(() => {
    try {
      fs.rmSync(profile, { recursive: true, force: true });
    } catch {
      /* the browser may still hold the folder for a moment */
    }
    process.exit(ok ? 0 : 1);
  }, 500);
}
