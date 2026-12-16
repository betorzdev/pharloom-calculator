#!/usr/bin/env node
/* tools/perf.js: how long the site takes to load, to change tab and to move round the Map, in headless Chrome.
     npm run perf -- load --state free,<user#.dat> --profile desktop,phone --cache cold,stale,warm --runs 5
     npm run perf -- tabs --state free,<user#.dat> --profile desktop,phone
     npm run perf -- why  --state <user#.dat> --profile phone --view map
     npm run perf -- map  --state <a.dat>+<b.dat>+<c.dat>+<d.dat> --profile desktop,phone --layers default,all
   Four measures:
     load   the page opened on each view: first paint (fp), largest paint (lcp), the screen drawn
            and in a painted frame (shown), the last long task's end (quiet), the long tasks'
            time over 50 ms (tbt), the layout shift (cls), and what came over the network.
     tabs   every tab from every other one, each change made twice: the first visit to a tab since
            the page loaded apart from the ones after. From the click: the script's end (script),
            the next frame's end on the main thread (frame), and the last long task the change left
            behind (settled).
     why    a CPU profile of going to a tab and back, the functions by their own and their whole time.
     map    the Map, on a page opened on Your game: its first opening, a layer of the legend switched
            off and on, the wheel 14 steps closer, a drag there, 14 steps back, a drag of the whole map
            and four letters in its search. Each the click (or step) to the next frame's end, and what
            the action left running after it (the long tasks till 700 ms pass with none). The heaviest
            Map is --layers all: every layer on, «Show Completed», the names, the whole map and Act 3
            (16-Dec-2026: with four games at 100%, 2,544 marks against the 75 it starts with).
   Options (comma lists where it says so):
     --root <dir>      the copy of the site to measure (default this one): an older one, for a before
     --state <list>    free (Free mode), or saves: <a.dat>, or <a.dat>+<b.dat>+… for several
                       profiles, the first being the one you're in. Read, never written to.
     --profile <list>  desktop (1440 wide, 40 ms and 10 Mbps) and phone (390 at 3 px a CSS px,
                       the CPU four times slower, 562 ms and 1.4 Mbps: Lighthouse's slow 4G)
     --cache <list>    cold (first visit), stale (a visit more than ten minutes later: GitHub Pages'
                       max-age is 600, so every file is asked for again and comes back 304) and warm
     --view <list>     the views a load opens, or the ones `tabs` and `why` go to (default home; all)
     --layers <list>   (map) default (the Map as it starts) and all (everything on it)
     --first           (why) each visit a tab's first
     --file            over file:// in place of the server (no cache to speak of, no network)
     --runs <n>        default 5 (load), 2 tours (tabs), 10 (why), 3 (map)
     --port <n>        Chrome's debug port (default 9451; 9333 is refused, it's Albert's). A port that
                       answers already is refused too: another Chrome on it would be measured instead.
     --json <file>     the raw figures, for a comparison
   The server is one like GitHub Pages: HTTP/2 over TLS, text gzipped, max-age=600 and an ETag. Its
   certificate is made for the run (openssl) and trusted by that Chrome alone, by its key, as a page
   with a certificate error is kept out of the cache. The saves go into the site through its own
   code, as an import does, the file kept in IndexedDB too. Nothing is sent out: the visit counter's
   address is blocked. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const http2 = require('http2');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');

const VIEWS = ['home', 'map', 'progress', 'journal', 'reelbugs', 'game', 'tools'];
const PROFILES = {
  desktop: { width: 1440, height: 900, dpr: 1, mobile: false, cpu: 1, latency: 40, down: 10240, up: 10240 },
  phone: { width: 390, height: 844, dpr: 3, mobile: true, cpu: 4, latency: 562.5, down: 1474.56, up: 675 },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = (s) => String(s).split(',').map((x) => x.trim()).filter(Boolean);

function usage(msg) {
  if (msg) console.error(msg);
  console.error('usage: npm run perf -- load|tabs|why|map [--root dir] [--state free,<a.dat>+<b.dat>] [--profile desktop,phone] [--cache cold,stale,warm] [--view home,map] [--layers default,all] [--first] [--file] [--runs n] [--port 9451] [--json file]');
  process.exit(2);
}
const mode = process.argv[2];
if (!['load', 'tabs', 'why', 'map'].includes(mode)) usage();
const opt = { root: path.resolve(__dirname, '..'), state: 'free', profile: 'desktop,phone', cache: 'cold,stale,warm', view: '', layers: 'default,all', runs: '', port: '9451', json: '' };
for (let i = 3; i < process.argv.length; i++) {
  const m = /^--([a-z]+)$/.exec(process.argv[i]);
  if (m && ['file', 'first'].includes(m[1])) { opt[m[1]] = true; continue; }
  if (!m || !(m[1] in opt) || i + 1 >= process.argv.length) usage('what is ' + process.argv[i] + '?');
  opt[m[1]] = process.argv[++i];
}
const ROOT = path.resolve(opt.root), PORT = Number(opt.port);
if (PORT === 9333) usage("port 9333 is Albert's other sessions: pick another one");
const profiles = list(opt.profile), caches = opt.file ? ['file'] : list(opt.cache), states = list(opt.state);
const views = list(opt.view || (mode === 'load' ? 'home' : VIEWS.join(',')));
const runs = Number(opt.runs || { load: 5, tabs: 2, why: 10, map: 3 }[mode]);
const layerSets = list(opt.layers);
if (layerSets.some((l) => !['default', 'all'].includes(l))) usage('--layers takes: default, all');
if (profiles.some((p) => !PROFILES[p])) usage('--profile takes: ' + Object.keys(PROFILES).join(', '));
if (views.some((v) => !VIEWS.includes(v) && v !== 'saves')) usage('--view takes: ' + VIEWS.join(', '));
const stateName = (s) => (s === 'free' ? 'free' : s.split('+').map((f) => path.basename(f).replace(/\.dat$/, '')).join('+'));

/* ── The server ─────────────────────────────────────────────────────── */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/vnd.microsoft.icon', '.woff2': 'font/woff2' };
const server = { origin: '', spki: '', maxAge: 600, bytes: 0, hits: 0, stop() {} };
async function serve(tmp) {
  const key = path.join(tmp, 'k.pem'), crt = path.join(tmp, 'c.pem');
  const r = spawnSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:P-256', '-nodes', '-keyout', key, '-out', crt,
    '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost'], { stdio: 'pipe' });
  if (r.status !== 0) throw new Error('openssl could not make a certificate: ' + r.stderr);
  const cert = fs.readFileSync(crt);
  server.spki = crypto.createHash('sha256').update(new crypto.X509Certificate(cert).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
  const kept = new Map();
  const read = (file) => {
    if (!kept.has(file)) {
      const raw = fs.readFileSync(file), gz = /\.(html|js|css|svg|json|xml|txt)$/.test(file);
      kept.set(file, { body: gz ? zlib.gzipSync(raw, { level: 6 }) : raw, gz, etag: '"' + crypto.createHash('md5').update(raw).digest('hex').slice(0, 16) + '"' });
    }
    return kept.get(file);
  };
  const srv = http2.createSecureServer({ key: fs.readFileSync(key), cert, allowHTTP1: true }, (req, res) => {
    // The seeding page and its copy of the scripts have their own address: the real ones stay out of every cache.
    let p = decodeURIComponent(req.url.split(/[?#]/)[0]);
    if (p === '/__seed/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>seed</title>'); return; }
    p = p.replace(/^\/__seed\//, '/');
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    const f = read(file);
    const head = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'max-age=' + server.maxAge, etag: f.etag, vary: 'Accept-Encoding' };
    server.hits++;
    if (req.headers['if-none-match'] === f.etag) { res.writeHead(304, head); res.end(); return; }
    if (f.gz) head['content-encoding'] = 'gzip';
    head['content-length'] = f.body.length;
    server.bytes += f.body.length;
    res.writeHead(200, head);
    res.end(f.body);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const open = new Set();
  srv.on('connection', (s) => { open.add(s); s.on('close', () => open.delete(s)); });
  server.origin = 'https://localhost:' + srv.address().port;
  server.stop = () => { srv.close(); for (const s of open) s.destroy(); };
}

/* ── Chrome ─────────────────────────────────────────────────────────── */
function findChrome() {
  for (const bin of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) if (spawnSync(bin, ['--version'], { stdio: 'ignore' }).status === 0) return bin;
  console.error('no google-chrome or chromium on the PATH');
  process.exit(2);
}
async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('cannot open ' + wsUrl)); });
  let id = 0;
  const pending = new Map(), handlers = new Set();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { const { res, rej } = pending.get(d.id); pending.delete(d.id); if (d.error) rej(new Error(d.error.message)); else res(d.result); }
    else if (d.method) for (const h of handlers) h(d);
  };
  return { send: (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); }), handlers, close: () => ws.close() };
}
/* One Chrome per state and profile, with a profile of its own on disk (as a visitor's: its cache
   and its scripts' compiled code are kept between visits), on the GPU where there's one. */
async function chrome(tmp) {
  // A Chrome still on the port (one a run before left behind) would answer for this one.
  const taken = await fetch(`http://127.0.0.1:${PORT}/json/version`).then(() => true, () => false);
  if (taken) throw new Error(`port ${PORT} is answering already: another Chrome is on it (pick --port, or close it)`);
  const dir = fs.mkdtempSync(path.join(tmp, 'chrome-'));
  const proc = spawn(findChrome(), ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--ignore-gpu-blocklist', '--use-angle=gl', `--ignore-certificate-errors-spki-list=${server.spki}`, 'about:blank'], { stdio: 'ignore', detached: true });
  const kill = async () => {
    process.off('exit', killNow);
    killNow();
    await new Promise((ok) => (proc.exitCode !== null || proc.signalCode !== null ? ok() : proc.once('exit', ok)));
    await sleep(300);
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  };
  const killNow = () => { try { process.kill(-proc.pid, 'SIGKILL'); } catch (e) { /* gone already */ } };
  process.on('exit', killNow);
  let ver = null;
  for (let i = 0; i < 80 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); } catch (e) { await sleep(150); } }
  if (!ver) throw new Error(`Chrome did not answer on port ${PORT} (is it taken?)`);
  const c = await connect(ver.webSocketDebuggerUrl);
  return { c, kill };
}

/* What a page records of itself, from before its first script. `shown`: the frame the first screen
   is in has been made (its style, layout and paint done). */
const WATCH = `(() => {
  const P = window.__perf = { long: [], lcp: 0, cls: 0, shown: 0 };
  const on = (type, fn) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }); } catch (e) {} };
  on('longtask', (e) => P.long.push([e.startTime, e.duration]));
  on('largest-contentful-paint', (e) => { P.lcp = e.startTime; P.lcpEl = (e.element && (e.element.id || e.element.className || e.element.tagName)) + ' ' + (e.url || '').split('/').pop(); });
  on('layout-shift', (e) => { if (!e.hadRecentInput) P.cls += e.value; });
  P.after = (fn) => requestAnimationFrame(() => { const m = new MessageChannel(); m.port1.onmessage = () => fn(performance.now()); m.port2.postMessage(0); });
  const mo = new MutationObserver(() => { const s = document.querySelector('section.screen:not([hidden])'); if (!s || !s.firstElementChild) return; mo.disconnect(); P.drawn = performance.now(); P.after((t) => { P.shown = t; }); });
  mo.observe(document, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
})()`;

async function page(c, prof) {
  const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await c.send('Target.attachToTarget', { targetId, flatten: true });
  const errors = [];
  const listen = (d) => {
    if (d.sessionId !== sessionId) return;
    if (d.method === 'Runtime.exceptionThrown') errors.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value || a.description).join(' '));
  };
  c.handlers.add(listen);
  const send = (m, p) => c.send(m, p, sessionId);
  for (const dom of ['Page', 'Runtime', 'Network', 'Performance']) await send(dom + '.enable');
  await send('Network.setBlockedURLs', { urls: ['*footworn*'] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text);
    return r.result.value;
  };
  const p = {
    send, evaluate, errors,
    async emulate(on = true) {
      await send('Emulation.setDeviceMetricsOverride', { width: prof.width, height: prof.height, deviceScaleFactor: prof.dpr, mobile: prof.mobile });
      await send('Emulation.setCPUThrottlingRate', { rate: on ? prof.cpu : 1 });
      if (!opt.file) await send('Network.emulateNetworkConditions', { offline: false, latency: on ? prof.latency : 0, downloadThroughput: on ? prof.down * 1024 / 8 : -1, uploadThroughput: on ? prof.up * 1024 / 8 : -1 });
    },
    async open(url) {
      // The same address but for its hash wouldn't load again: every page here is a new tab.
      const r = await send('Page.navigate', { url });
      if (r.errorText) throw new Error(url + ': ' + r.errorText);
    },
    // Until the screen shows and nothing long has run for a while.
    async quiet(still = 1200) {
      for (let i = 0; i < 600; i++) {
        const done = await evaluate(`(() => { const P = window.__perf; if (!P || !P.shown || document.readyState !== 'complete') return false; const l = P.long[P.long.length - 1]; return performance.now() - Math.max(P.shown, l ? l[0] + l[1] : 0) > ${still}; })()`).catch(() => false);
        if (done) return;
        await sleep(100);
      }
      throw new Error('the page never settled');
    },
    async close() { c.handlers.delete(listen); await c.send('Target.closeTarget', { targetId }); },
  };
  return p;
}

const base = () => (opt.file ? 'file://' + ROOT + '/index.html' : server.origin + '/');
// Your game by name: with no screen in the address the site opens on the one left last.
const HOME = () => base() + '#view=home';
/* A save into the site through its own code, as an import leaves it: the snapshot in its slot, the
   file as read in IndexedDB (js/app-saves.js importDo). */
async function seed(c, state, prof) {
  if (state === 'free') return;
  const p = await page(c, prof);
  await p.open(opt.file ? base() : server.origin + '/__seed/');
  if (opt.file) await p.quiet();
  else {
    await sleep(300);
    const scripts = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(js\/[\w-]+\.js)"/g)].map((m) => m[1]);
    const upto = scripts.indexOf('js/app.js');
    // Every script but the page's own, in their order: the data, the reader of saves, the slots, the copies.
    await p.evaluate(`(async () => { for (const s of ${JSON.stringify(scripts.slice(0, upto))}) await new Promise((ok, ko) => { const x = document.createElement('script'); x.src = '/__seed/' + s; x.onload = ok; x.onerror = ko; document.head.append(x); }); })()`);
  }
  const files = state.split('+');
  for (let i = 0; i < files.length; i++) {
    const b64 = fs.readFileSync(files[i]).toString('base64');
    const ok = await p.evaluate(`(async () => {
      const bin = atob(${JSON.stringify(b64)}), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const r = SS.savefile.read(u);
      if (!r.ok) return r.error || 'not a save';
      const saved = ${Math.round(fs.statSync(files[i]).mtimeMs)};
      SS.saves.importTo(localStorage, ${i + 1}, SS.savefile.toSnapshot(r.pd, r.sd, saved));
      await SS.live.games.put(${i + 1}, { now: { pd: r.pd, sd: r.sd, saved }, prev: null });
      return true;
    })()`);
    if (ok !== true) throw new Error(files[i] + ': ' + ok);
  }
  await p.evaluate('SS.saves.select(localStorage, 1)');
  await p.close();
}

/* ── The figures ─────────────────────────────────────────────────────── */
const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
const worst = (a) => Math.max(...a);
const r0 = (x) => (Number.isFinite(x) ? Math.round(x) : '-');
const both = (a) => `${r0(median(a))}/${r0(worst(a))}`;
const out = [];
const row = (...x) => console.log(x.join('\t'));

async function load(c, state, name, prof) {
  for (const cache of caches) {
    for (const view of views) {
      const url = base() + '#view=' + view;
      const got = [];
      // A kept copy starts from an empty cache too: one left by another measure could be fresh where this one's is stale.
      { const p = await page(c, prof); await p.send('Network.clearBrowserCache'); await p.close(); }
      const visit = async (timed) => {
        const p = await page(c, prof);
        if (timed && cache === 'cold') await p.send('Network.clearBrowserCache');
        await p.emulate(timed);
        server.bytes = server.hits = 0;
        await p.open(url);
        await p.quiet(timed ? 1500 : 600);
        const m = await p.evaluate(`(() => { const P = window.__perf, l = P.long; const fp = performance.getEntriesByName('first-paint')[0], fcp = performance.getEntriesByName('first-contentful-paint')[0];
          return { fp: fp ? fp.startTime : 0, fcp: fcp ? fcp.startTime : 0, lcp: P.lcp, lcpEl: P.lcpEl, shown: P.shown, cls: P.cls, long: l, quiet: l.length ? l[l.length - 1][0] + l[l.length - 1][1] : 0, tbt: l.reduce((s, x) => s + Math.max(0, x[1] - 50), 0), longest: l.reduce((s, x) => Math.max(s, x[1]), 0) }; })()`);
        Object.assign(m, { kb: server.bytes / 1024, hits: server.hits, errors: p.errors.length });
        if (p.errors.length) console.error(p.errors.slice(0, 3).join('\n'));
        await p.close();
        return m;
      };
      server.maxAge = cache === 'stale' ? 0 : 600;
      // A kept copy: three visits, as Chrome keeps the compiled code from the second one on.
      if (cache === 'stale' || cache === 'warm') for (let i = 0; i < 3; i++) await visit(false);
      for (let i = 0; i < runs; i++) got.push(await visit(true));
      const col = (k) => got.map((g) => g[k]);
      out.push({ mode, state: stateName(state), profile: name, cache, view, runs: got });
      row(stateName(state), name, cache, view, ...['fp', 'lcp', 'shown', 'quiet', 'tbt', 'longest'].map((k) => both(col(k))), median(col('cls')).toFixed(3), r0(median(col('kb'))), r0(median(col('hits'))), got[0].lcpEl);
    }
  }
}

/* One change of tab, from inside the page: the click as a person's (the link's own listener), then
   the frame, then what it leaves running. */
const GO = `window.__go = (v) => new Promise((ok) => {
  const P = window.__perf, from = P.long.length;
  const a = document.querySelector('#nav .nav-tabs a[data-value="' + v + '"]');
  const t0 = performance.now();
  a.click();
  const script = performance.now() - t0;
  performance.measure('go-script', { start: t0, duration: script });
  P.after((t) => { const frame = t - t0; performance.measure('go-frame', { start: t0, duration: frame }); setTimeout(function wait() {
    const l = P.long.slice(from), end = l.length ? l[l.length - 1][0] + l[l.length - 1][1] : 0;
    if (performance.now() - Math.max(end, t0) < 700) { setTimeout(wait, 100); return; }
    ok({ script, frame, settled: Math.max(frame, end - t0), busy: l.reduce((s, x) => s + x[1], 0) });
  }, 700); });
})`;
const metrics = async (p) => Object.fromEntries((await p.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value * 1000]));
// Every tab from every other, once: a round through each pair of them (Euler's, over the complete graph).
function tour(tabs) {
  const left = new Map(tabs.map((v) => [v, tabs.filter((x) => x !== v)]));
  const stack = [tabs[0]], path = [];
  while (stack.length) {
    const v = stack[stack.length - 1], next = left.get(v);
    if (next.length) stack.push(next.pop()); else path.push(stack.pop());
  }
  return path.reverse();
}
async function tabs(c, state, name, prof) {
  server.maxAge = 600;
  const all = [];
  const one = async (p, from, to, first) => {
    const a = await metrics(p), m = await p.evaluate(`__go('${to}')`), b = await metrics(p);
    all.push({ from, to, first, ...m, style: b.RecalcStyleDuration - a.RecalcStyleDuration, layout: b.LayoutDuration - a.LayoutDuration, js: b.ScriptDuration - a.ScriptDuration, task: b.TaskDuration - a.TaskDuration });
  };
  const start = async () => {
    const p = await page(c, prof);
    await p.emulate(true);
    await p.open(HOME());
    await p.quiet();
    await p.evaluate(GO);
    return p;
  };
  for (let i = 0; i < 3; i++) { const p = await start(); await p.close(); }   // the files and their compiled code kept
  // The first visit to each tab, on a page just opened on Your game.
  for (let i = 0; i < Math.max(3, runs); i++) for (const v of views.filter((x) => x !== 'home')) {
    const p = await start();
    await one(p, 'home', v, true);
    await p.close();
  }
  // Then every tab from every other, all of them already seen.
  const p = await start();
  const path = tour(VIEWS);
  for (const v of VIEWS.slice(1).concat('home')) await p.evaluate(`__go('${v}')`);
  for (let k = 0; k < runs; k++) for (let i = 1; i < path.length; i++) if (views.includes(path[i])) await one(p, path[i - 1], path[i], false);
    else await p.evaluate(`__go('${path[i]}')`);
  if (p.errors.length) console.error(p.errors.slice(0, 3).join('\n'));
  await p.close();
  out.push({ mode, state: stateName(state), profile: name, runs: all });
  for (const first of [true, false]) for (const v of views) {
    const g = all.filter((x) => x.to === v && x.first === first);
    if (!g.length) continue;
    const w = g.reduce((a, b) => (b.frame > a.frame ? b : a));
    row(stateName(state), name, first ? 'first' : 'again', v, ...['script', 'frame', 'settled', 'js', 'style', 'layout', 'task'].map((k) => both(g.map((x) => x[k]))), 'from ' + w.from);
  }
}

/* Where a change of tab goes: `runs` goes to it, each from the Crest screen (to the Crest, from Your
   game), or with --first each on a page just opened, as its first visit. */
async function why(c, state, name, prof) {
  server.maxAge = 600;
  const start = async (warm) => {
    const p = await page(c, prof);
    await p.emulate(true);
    await p.open(HOME());
    await p.quiet();
    await p.evaluate(GO);
    for (const x of warm) await p.evaluate(`__go('${x}')`);
    await p.send('Profiler.enable');
    await p.send('Profiler.setSamplingInterval', { interval: 200 });
    return p;
  };
  for (let i = 0; i < 3; i++) await (await start([])).close();
  for (const v of views) {
    const from = v === 'tools' ? 'home' : 'tools';
    let p = await start(opt.first ? [] : [v, from]);
    const back = async () => { if (opt.first) { await p.close(); p = await start([]); } else await p.evaluate(`__go('${from}')`); };
    /* Apart from the profile, which slows the script: where the main thread's time goes from the click to
       the frame, by what the browser does (the devtools timeline's own events, each less its children). */
    const parts = new Map();
    for (let i = 0; i < runs; i++) {
      const events = [];
      const listen = (d) => { if (d.method === 'Tracing.dataCollected') events.push(...d.params.value); };
      c.handlers.add(listen);
      await c.send('Tracing.start', { traceConfig: { includedCategories: ['devtools.timeline', 'blink.user_timing', 'v8'] }, transferMode: 'ReportEvents' });
      await p.evaluate(`__go('${v}')`);
      const done = new Promise((ok) => { const f = (d) => { if (d.method === 'Tracing.tracingComplete') { c.handlers.delete(f); ok(); } }; c.handlers.add(f); });
      await c.send('Tracing.end');
      await done;
      c.handlers.delete(listen);
      const mark = events.find((e) => e.name === 'go-frame' && e.ph === 'b'), end = mark && events.find((e) => e.name === 'go-frame' && e.ph === 'e' && e.pid === mark.pid);
      if (end) {
        const add = (k, x) => parts.set(k, (parts.get(k) || 0) + x);
        add('the whole, click to frame', (end.ts - mark.ts) / 1000);
        const mine = events.filter((e) => e.ph === 'X' && e.pid === mark.pid && e.tid === mark.tid && e.ts < end.ts && e.ts + e.dur > mark.ts)
          .map((e) => ({ name: e.name, a: Math.max(e.ts, mark.ts), b: Math.min(e.ts + e.dur, end.ts) })).sort((x, y) => x.a - y.a || y.b - x.b);
        const open = [];
        for (const e of mine) {
          while (open.length && open[open.length - 1].b <= e.a) open.pop();
          if (open.length) add(open[open.length - 1].name, -(e.b - e.a) / 1000);
          add(e.name, (e.b - e.a) / 1000);
          open.push(e);
        }
      }
      await back();
    }
    console.log(`\n## ${stateName(state)}, ${name}: ${v}${opt.first ? ', first visit' : ''}, from the click to the frame (ms a visit, over ${runs})`);
    for (const [k, x] of [...parts].sort((a, b) => b[1] - a[1]).filter(([, x]) => x / runs >= 1)) console.log((x / runs).toFixed(1).padStart(9) + '  ' + k);
    const own = new Map(), whole = new Map();
    for (let i = 0; i < runs; i++) {
      await p.send('Profiler.start');
      await p.evaluate(`__go('${v}')`);
      const { profile } = await p.send('Profiler.stop');
      const at = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map();
      for (const n of profile.nodes) for (const k of n.children || []) up.set(k, n.id);
      const label = (n) => `${n.callFrame.functionName || '(anonymous)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`;
      profile.samples.forEach((s, j) => {
        const ms = profile.timeDeltas[j] / 1000;
        own.set(label(at.get(s)), (own.get(label(at.get(s))) || 0) + ms);
        const seen = new Set();
        for (let n = s; n; n = up.get(n)) { const l = label(at.get(n)); if (!seen.has(l)) { seen.add(l); whole.set(l, (whole.get(l) || 0) + ms); } }
      });
      await back();
    }
    await p.close();
    console.log(`\n## ${stateName(state)}, ${name}: ${v}${opt.first ? ', first visit' : ''}, its functions (ms a visit, over ${runs})`);
    const top = (m, n) => [...m].filter(([k]) => !/^\((idle|root|program)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, ms]) => (ms / runs).toFixed(1).padStart(7) + '  ' + k);
    const a = top(own, 24), b = top(whole, 36).slice(8);   // past the click's own way down to the screen
    console.log('  own time'.padEnd(64) + 'whole time');
    for (let i = 0; i < Math.max(a.length, b.length); i++) console.log((a[i] || '').padEnd(64) + (b[i] || ''));
  }
}

/* ── The Map ─────────────────────────────────────────────────────────── */
// What `--layers all` turns on (the Act is the game's own: a 100% game's, the last), the rest of the Map's choices as they start; the language, English.
const MAP_PREFS = (set) => `(() => {
  let p = {}; try { p = JSON.parse(localStorage.getItem('pharloom.prefs') || '{}') || {}; } catch (e) { p = {}; }
  for (const k of Object.keys(p)) if (/^map/.test(k)) delete p[k];
  p.lang = 'en';
  if (${JSON.stringify(set)} === 'all') Object.assign(p, { mapLayers: SS.app.mapApi.LAYERS.map((l) => l.id), mapHad: true, mapNames: true, mapGame: false });
  localStorage.setItem('pharloom.prefs', JSON.stringify(p));
})()`;
/* The actions, from inside the page: each as a person's (the wheel, the pointer, the legend's button),
   timed to the next frame's end; `rest`, what they left running. */
const MAPGO = `window.__map = (() => {
  const P = window.__perf, frame = (t0) => new Promise((ok) => P.after((t) => ok(t - t0)));
  const at = (fx, fy) => { const r = document.querySelector('#map .mp-view').getBoundingClientRect(); return [r.left + r.width * fx, r.top + r.height * fy]; };
  let down = null, dx = 0, from = 0;
  return {
    mark() { from = P.long.length; },
    marks: () => document.querySelectorAll('#map .mp-svg [data-mk]').length,
    wheel(dy) { const [x, y] = at(0.45, 0.5), t0 = performance.now();
      document.elementFromPoint(x, y).dispatchEvent(new WheelEvent('wheel', { deltaY: dy, clientX: x, clientY: y, bubbles: true, cancelable: true })); return frame(t0); },
    drag(step) { const [x, y] = at(0.5, 0.5), t0 = performance.now(), o = { pointerId: 1, pointerType: 'mouse', button: 0, bubbles: true, clientY: y };
      if (!down) { document.elementFromPoint(x, y).dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x })); down = x; dx = 0; }
      dx += step; window.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: down + dx })); return frame(t0); },
    up() { window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true })); down = null; },
    click(sel) { const t0 = performance.now(); document.querySelector(sel).click(); return frame(t0); },
    type(q) { const i = document.querySelector('#map .mp-find input'), t0 = performance.now(); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); return frame(t0); },
    rest: () => new Promise((ok) => { const t0 = performance.now(); setTimeout(function wait() {
      const l = P.long.slice(from), end = l.length ? l[l.length - 1][0] + l[l.length - 1][1] : t0;
      if (performance.now() - end < 700) { setTimeout(wait, 100); return; }
      ok(l.reduce((s, x) => s + x[1], 0));
    }, 700); }),
  };
})()`;
async function map(c, state, name, prof) {
  server.maxAge = 600;
  const all = [];
  for (const set of layerSets) {
    { const p = await page(c, prof); await p.open(HOME()); await p.quiet(); await p.evaluate(MAP_PREFS(set)); await p.close(); }
    const start = async () => {
      const p = await page(c, prof);
      await p.emulate(true);
      await p.open(HOME());
      await p.quiet();
      await p.evaluate(GO);
      await p.evaluate(MAPGO);
      return p;
    };
    for (let i = 0; i < 2; i++) { const p = await start(); await p.evaluate(`__go('map')`); await p.close(); }   // the files, their code and the Map's sheets kept
    const got = new Map(), add = (k, x) => { if (!got.has(k)) got.set(k, []); got.get(k).push(x); };
    let marks = 0, errors = 0;
    for (let r = 0; r < runs; r++) {
      const p = await start();
      const open = await p.evaluate(`__go('map')`);
      add('open', { frame: open.frame, settled: open.settled, steps: [open.frame], busy: open.busy });
      marks = await p.evaluate('__map.marks()');
      // Steps: each the step to its frame's end; then what they left running.
      const steps = async (k, n, expr) => {
        await p.evaluate('__map.mark()');
        const s = [];
        for (let i = 0; i < n; i++) s.push(await p.evaluate(expr(i)));
        const busy = await p.evaluate('__map.rest()');
        add(k, { frame: median(s), settled: worst(s), steps: s, busy });
      };
      await steps('layer off', 1, () => `__map.click('#map [data-act="mapLayer"]')`);
      await steps('layer on', 1, () => `__map.click('#map [data-act="mapLayer"]')`);
      await steps('wheel closer', 14, () => '__map.wheel(-100)');
      await steps('drag, close', 30, (i) => `__map.drag(${i < 15 ? 12 : -12})`);
      await p.evaluate('__map.up()');
      await steps('wheel back', 14, () => '__map.wheel(100)');
      await steps('drag, whole', 30, (i) => `__map.drag(${i < 15 ? 12 : -12})`);
      await p.evaluate('__map.up()');
      for (const q of ['b', 'be', 'ben', 'benc']) await steps('search', 1, () => `__map.type('${q}')`);
      errors += p.errors.length;
      if (p.errors.length) console.error(p.errors.slice(0, 3).join('\n'));
      await p.close();
    }
    for (const [k, g] of got) {
      const steps = g.flatMap((x) => x.steps);
      row(stateName(state), name, set, k, r0(median(steps)), r0(worst(steps)), both(g.map((x) => x.busy || 0)), r0(marks), errors);
    }
    all.push({ set, marks, errors, got: Object.fromEntries(got) });
  }
  out.push({ mode, state: stateName(state), profile: name, runs: all });
}

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pharloom-perf-'));
  process.on('exit', () => { server.stop(); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));
  await serve(tmp);
  console.log('# ' + ROOT + ', ms as median/worst');
  if (mode === 'load') row('state', 'profile', 'cache', 'view', 'fp', 'lcp', 'shown', 'quiet', 'tbt', 'longest', 'cls', 'KB', 'files', 'lcp is');
  if (mode === 'tabs') row('state', 'profile', 'visit', 'to', 'script', 'frame', 'settled', 'js', 'style', 'layout', 'task', 'worst');
  if (mode === 'map') row('state', 'profile', 'layers', 'action', 'step', 'worst step', 'left running', 'marks', 'errors');
  for (const state of states) for (const name of profiles) {
    const { c, kill } = await chrome(tmp);
    try {
      await seed(c, state, PROFILES[name]);
      await { load, tabs, why, map }[mode](c, state, name, PROFILES[name]);
    } finally { c.close(); await kill(); }
  }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(out));
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
