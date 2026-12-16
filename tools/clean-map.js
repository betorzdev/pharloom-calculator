#!/usr/bin/env node
/* tools/clean-map.js: the whole Map as one picture, with no marks, pins or legend: every piece
   Free mode shows (js/rooms.js mapView(null)), in the game's own colours (not the site's
   --map-tone), on black, cropped to the drawing. Served at /map/pharloom-map.png, for whoever
   asks for "the clean map" (a Reddit comment, 16-Dec-2026): a link to it, since a comment can't
   carry a picture. Composed by the site's own code (js/map-paint.js compose, from
   assets/map/pieces-hd.webp), in headless Chrome, which takes the screenshot.
     npm run clean-map                       map/pharloom-map.png, twice the map's pixels
     npm run clean-map -- --scale=1          the map's own pixels
     npm run clean-map -- --out=<file.png>   somewhere else
   npm run refresh runs it after the Map's sheets change (its clean-map step). Needs google-chrome
   or chromium on the PATH; no dependencies. The art is Team Cherry's, as on the Map itself. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const arg = (k) => {
  const a = process.argv.slice(2).find((x) => x.startsWith('--' + k + '='));
  return a ? a.slice(a.indexOf('=') + 1) : undefined;
};
const SCALE = Number(arg('scale') || 2);
if (SCALE !== 1 && SCALE !== 2) { console.error('clean-map: --scale is 1 or 2'); process.exit(2); }
const OUT = path.resolve(arg('out') || path.join(ROOT, 'map', 'pharloom-map.png'));
// Black around the drawing, in the map's pixels.
const MARGIN = 40;

// The scripts js/rooms.js needs in a page, as tools/map-debug.html loads them.
const SCRIPTS = ['i18n', 'data', 'journal', 'journal-rooms', 'enemies', 'enemy-damage', 'phases', 'gauntlets',
  'collectibles', 'map', 'graph', 'rooms', 'map-paint'];

// Where the drawing is: every piece's box, moved as its area is.
function bounds() {
  const M = require('../js/map.js'), R = require('../js/rooms.js');
  const view = R.mapView(null);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of view.pieces) {
    let [x, y, w, h] = M.CELLS[p.cell];
    const z = view.zones[p.e.a];
    if (z) { x = z.at[0] + z.dx + (x - z.at[0]) * z.sx; y = z.at[1] + z.dy + (y - z.at[1]) * z.sy; w *= z.sx; h *= z.sy; }
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h);
  }
  x0 = Math.max(0, Math.floor(x0) - MARGIN); y0 = Math.max(0, Math.floor(y0) - MARGIN);
  x1 = Math.min(M.W, Math.ceil(x1) + MARGIN); y1 = Math.min(M.H, Math.ceil(y1) + MARGIN);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, pieces: view.pieces.length };
}

function page(box) {
  const url = (f) => 'file://' + path.join(ROOT, f).split(path.sep).join('/');
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>html, body { margin: 0; background: #000; overflow: hidden; } canvas { display: block; }</style></head>
<body><canvas id="out" width="${box.w * SCALE}" height="${box.h * SCALE}"></canvas>
${SCRIPTS.map((s) => `<script src="${url(`js/${s}.js`)}"></script>`).join('\n')}
<script>
  const img = new Image();
  img.onload = () => {
    const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const made = SS.mapPaint.compose(SS.rooms.mapView(null), img, ${SCALE}, 1, make);
    const ctx = document.getElementById('out').getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    // Each tile's canvas starts its pad before its share.
    for (const t of made.tiles) ctx.drawImage(t.canvas, (t.x - ${box.x}) * ${SCALE} - t.pad, (t.y - ${box.y}) * ${SCALE} - t.pad);
  };
  img.src = ${JSON.stringify(url(SCALE === 2 ? 'assets/map/pieces-hd.webp' : 'assets/map/pieces.webp'))};
</script></body></html>`;
}

function findChrome() {
  for (const bin of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    if (spawnSync(bin, ['--version'], { stdio: 'ignore' }).status === 0) return bin;
  }
  return null;
}

const bin = findChrome();
if (!bin) { console.error('clean-map: no google-chrome or chromium on the PATH'); process.exit(2); }
const box = bounds();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pharloom-clean-map-'));
try {
  const html = path.join(dir, 'map.html'), shot = path.join(dir, 'map.png');
  fs.writeFileSync(html, page(box));
  const r = spawnSync(bin, ['--headless=new', '--no-sandbox', `--user-data-dir=${path.join(dir, 'profile')}`,
    '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${box.w * SCALE},${box.h * SCALE}`,
    '--virtual-time-budget=20000', `--screenshot=${shot}`, 'file://' + html], { encoding: 'utf8', timeout: 180000 });
  if (!fs.existsSync(shot)) { console.error('clean-map: Chrome took no screenshot\n' + (r.stderr || '')); process.exit(1); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.copyFileSync(shot, OUT);
  console.log(`${path.relative(ROOT, OUT) || OUT}: ${box.w * SCALE} x ${box.h * SCALE}, ${box.pieces} pieces, ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
