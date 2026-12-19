/* test/map-heavy.test.js: the Map with every layer on and «Show Completed» (2,500 marks with four
   games at 100%; 16-Dec-2026): a switch draws again only the marks that changed, a move slides what's
   drawn, and the marks had are dimmed without making each disc, plate and tick its own piece for the
   browser. Measured in headless Chrome (a phone's CPU: a layer switched 977 → about 350 ms, a step of
   the zoom 216 → under 70); here, what keeps it so. The screens' code is read as text, as
   test/map-card.test.js does. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const MAP = read('js/app-map.js');
const CSS = read('css/app.css');
const slice = (from, to) => { const i = MAP.indexOf(from), j = MAP.indexOf(to, i); assert.ok(i > 0 && j > i, from); return MAP.slice(i, j); };

test('arrange groups things on one point as the walk through every group did', () => {
  const src = slice('const SAME = ', '\n\n');
  const arrange = new Function(`${src}; return arrange;`)();
  // The walk it replaced: each joins the first group made within SAME of it.
  const SAME = 6;
  const naive = (list) => {
    const groups = [];
    for (const it of list) {
      const g = groups.find((x) => Math.abs(x.x - it.p.x) < SAME && Math.abs(x.y - it.p.y) < SAME);
      if (g) g.list.push(it); else groups.push({ x: it.p.x, y: it.p.y, list: [it] });
    }
    return groups.map((g) => g.list.map((it) => it.id));
  };
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let round = 0; round < 40; round++) {
    // Crowded points (a shop's stock, a room's middle) among loose ones, some on a cell's edge.
    const list = Array.from({ length: 400 }, (_, id) => {
      const crowd = rnd() < 0.5, x = crowd ? Math.floor(rnd() * 8) * 30 + rnd() * 7 : rnd() * 600, y = crowd ? Math.floor(rnd() * 8) * 30 + rnd() * 7 : rnd() * 600;
      return { id, p: { x: rnd() < 0.1 ? Math.round(x / SAME) * SAME : x, y } };
    });
    const want = naive(list.map((it) => ({ id: it.id, p: { ...it.p } })));
    const items = list.map((it) => ({ id: it.id, p: { ...it.p } }));
    arrange(items);
    // Each group shares its first thing's point; the order within it is the list's.
    const got = new Map();
    for (const it of items) { const k = it.p.x + ',' + it.p.y; if (!got.has(k)) got.set(k, []); got.get(k).push(it.id); }
    assert.deepStrictEqual([...got.values()].sort((a, b) => a[0] - b[0]), want.sort((a, b) => a[0] - b[0]));
  }
});

test('a render of the Map draws again only the marks that changed, the whole screen when the rest did', () => {
  assert.match(MAP, /paintScreen\(sec, frame, vb \?/);
  const paint = slice('function paintScreen(', '\n  }\n');
  // Whole when anything but the marks, the names and the legend changed, or the admin's pieces are on it.
  assert.match(paint, /sec\._shell !== shell \|\| !mg \|\| !ng \|\| !lg \|\| sec\.querySelector\('\.mp-adm'\)/);
  // Each mark known by its HTML; listed, spread and placed again afterwards.
  assert.match(paint, /el\._html = parts\[i\]/);
  assert.match(paint, /svg\._marks = null; svg\._spread = ''; svg\._drawn = null;/);
  // What a ring adds to a drawn mark leaves it to be made again.
  assert.match(slice('function ringOn(', '\n  }\n'), /el\._html = '';/);
});

test('with many marks a move slides what is drawn, and draws it at the view once it ends', () => {
  const apply = slice('function applyView(', '\n  }\n');
  assert.match(apply, /d\.many && performance\.now\(\) - movedAt < SETTLE/);
  assert.match(apply, /m\.parentNode\.style\.transform = `translate\(/);
  assert.match(MAP, /<div class="mp-move"><svg class="mp-svg"/);
  assert.match(CSS, /\.mp-move\.is-sliding \{ transform-origin: 0 0; will-change: transform; \}/);
  // Ended by the pointer up, or SETTLE ms still.
  assert.match(MAP, /v\.classList\.remove\('is-grabbing'\); slideEnded\(\);/);
  assert.match(apply, /slideEnd = setTimeout\(slideEnded, SETTLE\)/);
  // Measured where it's laid out, never where it slid to.
  assert.ok(!/\bm\.getBoundingClientRect\(\)/.test(MAP), 'the SVG measured through boxOf');
});

test('a mark had is dimmed by its paints, its tick drawn in place, never by opacity or a transform', () => {
  assert.match(CSS, /\.mp-mk\.is-had > :not\(\.mp-tick, \.mp-arrive, circle\) \{ opacity: var\(--mp-had-dim\); \}/);
  assert.match(CSS, /\.mp-mk:is\(\.is-had, \.is-lost\) > circle:first-of-type:not\(\.mp-arrive\) \{ fill-opacity: var\(--mp-had-dim\); stroke-opacity: var\(--mp-had-dim\); \}/);
  assert.match(CSS, /\.mp-mk:is\(\.is-had, \.is-lost\) > \.mp-plate \{ fill-opacity: var\(--mp-had-dim\); \}/);
  assert.match(CSS, /\.mp-mk\.is-lost > :not\(\.mp-cross, \.mp-arrive, circle\) \{ opacity: var\(--mp-had-dim\); \}/);
  // Whole again on hover or picked, the disc and the plate too.
  assert.match(CSS, /:is\(\.is-had, \.is-lost\):is\(:hover, :focus-visible, \.is-sel\) > :is\(circle:first-of-type:not\(\.mp-arrive\), \.mp-plate\) \{ fill-opacity: 1; stroke-opacity: 1; \}/);
  const tick = /const HAD_TICK = `([^`]*)`;/.exec(MAP)[1];
  assert.ok(!/transform/.test(tick), tick);
});

test('what the game took away is out of the legend\'s count, not counted as missing', () => {
  // A player's report (18-Dec-2026): «Enemy gauntlets 42/44», the two gone hidden with Show Completed off.
  const src = slice('function layout(', '\n  /* Things on the same point');
  const closed = (m, g) => !!g && (m.got || !!m.lost);
  const layout = new Function('focusSet', 'passes', 'actShown', 'prefs', 'closed', 'pointOf', 'FINE', 'R', 'arrange', 'REST', `${src}; return layout;`)(
    null, () => true, () => 3, { mapHad: false }, closed, () => ({ x: 0, y: 0 }), new Set(), { roomOf: () => null }, () => {}, 0.53);
  const list = [
    { key: 'gaunt:a', layer: 'gauntlet', got: true },
    { key: 'gaunt:b', layer: 'gauntlet', got: false, lost: { act3: true } },
    { key: 'gaunt:c', layer: 'gauntlet', got: false },
    // One thing in two places (a shared check): gone from one, still there in the other, counted once.
    { key: 'extra:1', layer: 'wall', chk: 'w', got: false, lost: { left: 'x' } },
    { key: 'extra:1:found', layer: 'wall', chk: 'w', got: false },
    { key: 'extra:2', layer: 'wall', chk: 'v', got: false, lost: { person: 'P' } },
  ];
  const { count } = layout(list, {}, {}, new Set(['gauntlet', 'wall']));
  assert.deepEqual([count.gauntlet.all, count.gauntlet.had, count.gauntlet.shown], [2, 1, 1]);
  assert.deepEqual([count.wall.all, count.wall.had, count.wall.shown], [1, 0, 1]);
  // Free mode has nothing taken away: every mark counts.
  assert.equal(layout(list, null, null, new Set(['gauntlet'])).count.gauntlet.all, 3);
});
