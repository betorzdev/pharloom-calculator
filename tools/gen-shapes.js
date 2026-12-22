/* tools/gen-shapes.js: each room's inside on the map, as a grid of cells the way finder walks
   (js/paths.js), and which of its places the game's terrain joins, into js/shapes.js.
     node tools/gen-shapes.js          (a step of npm run data; --out <file> writes elsewhere, for the test)
   The cells, from kb/data/game/map-drawn.json (tools/map-drawn.py: every piece of a room drawn in
   every state): its fill (a bit for each pixel of the room's dark inside, at twice the map's size)
   and its rooms (a bit for each pixel drawn at all, the outlines too). A cell is C × C map pixels, on
   one grid for the whole map (a cell's corner at a multiple of C), so the cells of two rooms line up;
   it's inside when at least half its (twice as fine) fill pixels are, else an edge when the room is
   drawn there (a wall, a platform, an outline), else out. A way keeps inside, and crosses an edge
   only where the game's terrain says Hornet goes on (a platform the Map draws as a wall).
   The terrain, from kb/data/game/terrain.json (tools/extract-terrain.py): the parts of a scene's free
   space with its moving pieces gone, for the scenes whose doors aren't all in one part.
   Out: rooms, the scene in lower case → [cx, cy, cw, inside, edges]: the first cell's column and
   row, the columns, and the rows joined by '|', each the lengths of its runs (out first, then inside
   or edge, in turn) in base 36 joined by '.' (an empty row: none). zones, the scene in lower case →
   [w, h, rows]: its size in units, and its rows of units from the top joined by '|', each its runs
   "part*count" joined by '.' (part '' for rock or a part without a door; count left out when 1).
   And js/way-audit.js, for the ways tool's audit (js/app-map-ways.js) alone: the rooms to look at
   (their doors in more than one part, or a piece that moves, opens or breaks between them), each
   → [its moving pieces (their GameObjects' paths), its doors: [name (js/way-fixes.js's), the part
   with the pieces in place, the part with them gone]]. */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const IN = path.join(ROOT, 'kb', 'data', 'game', 'map-drawn.json');
const TERRAIN = path.join(ROOT, 'kb', 'data', 'game', 'terrain.json');
const at = process.argv.indexOf('--out');
const OUT = at > 0 ? path.resolve(process.argv[at + 1]) : path.join(ROOT, 'js', 'shapes.js');
const AUDIT = at > 0 ? OUT.replace(/\.js$/, '') + '-audit.js' : path.join(ROOT, 'js', 'way-audit.js');
const C = 1;
const K = 2;   // the fill's pixels to a map pixel

function main() {
  if (!fs.existsSync(IN)) throw new Error('gen-shapes: kb/data/game/map-drawn.json is missing: run tools/map-drawn.py');
  const { fill: rooms, rooms: drawn } = JSON.parse(fs.readFileSync(IN, 'utf8'));
  if (!rooms) throw new Error('gen-shapes: kb/data/game/map-drawn.json has no fill: run tools/map-drawn.py');
  if (!fs.existsSync(TERRAIN)) throw new Error('gen-shapes: kb/data/game/terrain.json is missing: run tools/extract-terrain.py');
  const out = {};
  let open = 0;
  const bitsOf = ([x0, y0, w, h, b64], k) => {
    const bits = zlib.inflateSync(Buffer.from(b64, 'base64')), W = w * k, H = h * k, stride = Math.ceil(W / 8);
    return (x, y) => x >= 0 && y >= 0 && x < W && y < H && (bits[y * stride + (x >> 3)] >> (7 - (x & 7))) & 1;
  };
  /* A piece whose name is no scene's nor a part's by js/rooms.js roomPiece's rule is drawn for no room,
     and a way couldn't go where it's drawn (Slab_03b, the middle of the Slab's shaft): it joins the
     room its name is of, by the name with less at its end (a letter, a "_part", a "_Destroyed": an
     Act 3 piece of a room the game doesn't rename, Cog_08_Destroyed), its spaces left out
     ("Library_04 _bot"). One no name leads to (the Fort's edges) stays out, named in the output. */
  for (const f of ['map', 'graph', 'rooms']) require(`../js/${f}.js`);
  const RM = require('../js/rooms.js'), GR = require('../js/graph.js');
  const used = new Set(Object.keys(GR).map((sc) => RM.roomOf(sc)).filter(Boolean).map((r) => RM.roomPiece(r.scene).toLowerCase()));
  const ownerOf = (k) => {
    if (used.has(k)) return k;
    let n = k.replace(/\s+/g, '');
    for (let i = 0; i < 6 && n; i++) {
      if (used.has(n)) return n;
      const d = n.replace(/_destroyed(?=$|_)/, '');
      if (d !== n && used.has(d)) return d;
      n = /[a-z]$/.test(n) && used.has(n.slice(0, -1)) ? n.slice(0, -1) : n.includes('_') ? n.slice(0, n.lastIndexOf('_')) : '';
    }
    return null;
  };
  const strays = [];
  const merge = (all) => {
    const by = {};
    for (const [k, v] of Object.entries(all)) {
      const o = ownerOf(k);
      if (!o) { if (all === drawn) strays.push(k); continue; }
      (by[o] = by[o] || []).push(v);
    }
    return by;
  };
  // Each room's pieces as one: its box the box of them all, a pixel drawn when it is in any of them.
  const joined = (list, k) => {
    if (!list) return null;
    if (list.length === 1) return list[0];
    const x0 = Math.min(...list.map((v) => v[0])), y0 = Math.min(...list.map((v) => v[1]));
    const x1 = Math.max(...list.map((v) => v[0] + v[2])), y1 = Math.max(...list.map((v) => v[1] + v[3]));
    const fns = list.map((v) => [bitsOf(v, k), v[0], v[1]]);
    const f = (x, y) => fns.some(([g, vx, vy]) => g(x - (vx - x0) * k, y - (vy - y0) * k));
    f.box = [x0, y0, x1 - x0, y1 - y0];
    return f;
  };
  const fills = merge(rooms), lines = merge(drawn);
  const runsOf = (vals) => {
    const runs = [];
    let on = false, n = 0;
    for (const v of vals) { if (v === on) n++; else { runs.push(n); on = v; n = 1; } }
    if (on) runs.push(n);
    return runs.length ? runs.map((r) => r.toString(36)).join('.') : '';
  };
  for (const [scene, list] of Object.entries(fills).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const room = joined(list, K), px = typeof room === 'function' ? room : bitsOf(room, K), [x0, y0, w, h] = room.box || room;
    const dl = joined(lines[scene], 1), d = dl && (dl.box || dl), at1 = dl && (typeof dl === 'function' ? dl : bitsOf(dl, 1));
    const line = (x, y) => !!at1 && at1(x - d[0], y - d[1]);   // drawn at map pixel x, y
    const cx0 = Math.floor(x0 / C), cy0 = Math.floor(y0 / C), cx1 = Math.ceil((x0 + w) / C), cy1 = Math.ceil((y0 + h) / C);
    const ins = [], eds = [];
    for (let cy = cy0; cy < cy1; cy++) {
      const inRow = [], edRow = [];
      for (let cx = cx0; cx < cx1; cx++) {
        let k = 0, e = false;
        for (let dy = 0; dy < C * K; dy++) for (let dx = 0; dx < C * K; dx++) k += px((cx * C - x0) * K + dx, (cy * C - y0) * K + dy);
        const v = k * 2 >= C * C * K * K;
        if (!v) for (let dy = 0; dy < C && !e; dy++) for (let dx = 0; dx < C && !e; dx++) e = line(cx * C + dx, cy * C + dy);
        inRow.push(v);
        edRow.push(e);
        if (v) open++;
      }
      ins.push(runsOf(inRow));
      eds.push(runsOf(edRow));
    }
    while (ins.length && !ins[ins.length - 1] && !eds[eds.length - 1]) { ins.pop(); eds.pop(); }
    let top = 0;
    while (top < ins.length && !ins[top] && !eds[top]) top++;
    if (!ins.slice(top).some(Boolean)) continue;
    out[scene] = [cx0, cy0 + top, cx1 - cx0, ins.slice(top).join('|'), eds.slice(top).join('|')];
  }
  const body = Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n');
  // The terrain's parts, for the scenes whose doors are in more than one: only the parts with a door,
  // numbered in the order of the scene's doors. A room with a lift (Weavehome's shaft, Weave_02; the
  // Grand Library's, Library_11) is one: the lift is a moving piece, gone from the open terrain, but
  // it carries Hornet between the parts it leaves (js/way-fixes.js's apart, by the audit, where not).
  const LIFT = /lift|elevator/i;
  // A row of the terrain's parts, only those kept (all of them with none given), as js/shapes.js has it.
  const partRuns = (row, keep) => {
    const vals = [], runs = [];
    for (const run of row.split(',')) { const [v, n = '1'] = run.split('*'); for (let i = 0; i < +n; i++) vals.push(Array.isArray(keep) ? keep.indexOf(+v) : +v); }
    for (let i = 0; i < vals.length;) {
      let j = i;
      while (j < vals.length && vals[j] === vals[i]) j++;
      runs.push((vals[i] < 0 ? '' : vals[i].toString(36)) + (j - i > 1 ? '*' + (j - i).toString(36) : ''));
      i = j;
    }
    while (runs.length && /^(\*|$)/.test(runs[runs.length - 1])) runs.pop();
    return runs.join('.');
  };
  const zones = {}, terrain = JSON.parse(fs.readFileSync(TERRAIN, 'utf8')).scenes;
  for (const [scene, t] of Object.entries(terrain).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const keep = [...new Set(t.doors.map((x) => x[4]).filter((v) => v >= 0))];
    if (keep.length < 2 || t.moving.some(([p, scripts]) => LIFT.test(p) || scripts.some((x) => LIFT.test(x)))) continue;
    const rows = t.open.map((row) => partRuns(row, keep));
    zones[scene] = [t.size[0], t.size[1], rows.join('|')];
  }
  /* What parts a room while it's shut: the terrain's cuts the site has a mark for (js/spots.js EXTRAS,
     by the save's name for it), so a game says whether each is still shut. Its parts as zones'. */
  const KINDS = new Set(['wall', 'lever', 'plate', 'gate', 'lock', 'shortcut', 'silkwall']), saved = new Set();
  const bools = (c) => (!Array.isArray(c) ? [] : c[0] === 'bool' ? [c] : c[0] === 'any' ? c.slice(1).flatMap(bools) : []);
  for (const x of require('../js/spots.js').EXTRAS) if (KINDS.has(x[0])) for (const b of bools(x[2])) saved.add(b[1].toLowerCase() + '|' + b[2]);
  const cuts = {};
  for (const [scene, t] of Object.entries(terrain).sort(([a], [b]) => (a < b ? -1 : 1))) {
    for (const [ids, x, y, rows] of t.cuts || []) {
      const known = ids.filter((id) => saved.has(scene + '|' + id));
      if (known.length) (cuts[scene] = cuts[scene] || []).push([known, x, y, t.size[0], t.size[1], rows.map(partRuns).join('|')]);
    }
  }
  const cbody = Object.entries(cuts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n');
  const zbody = Object.entries(zones).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n');
  // The walks between each room's nodes, by the way finder itself over the cells just made.
  for (const f of ['map', 'graph', 'rooms', 'doors']) require(`../js/${f}.js`);
  globalThis.SS.shapes = { C, rooms: out, zones };
  const P = require('../js/paths.js'), walks = P.walks(), floors = P.floors(), boxes = P.boxes();
  // The rooms to audit, their doors named as js/paths.js names them (the nearest of its points).
  const M = require('../js/map.js'), G = require('../js/graph.js'), DOORS = require('../js/doors.js');
  const roomKey = new Map(Object.keys(M.ROOMS).map((k) => [k.toLowerCase(), k])), graphKey = new Map(Object.keys(G).map((k) => [k.toLowerCase(), k]));
  const audit = {};
  for (const [lscene, t] of Object.entries(terrain).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const scene = graphKey.get(lscene), r = M.ROOMS[roomKey.get(lscene)];
    if (!scene || !r) continue;
    const doors = [];
    for (const [to, x, y, closed, open] of t.doors) {
      const b = (G[scene] || []).find((s) => s.toLowerCase() === to), pts = DOORS[lscene + '>' + to] || [];
      if (!b || !pts.length) continue;
      const mx = r[0] + (x / t.size[0]) * r[2], my = r[1] + (1 - y / t.size[1]) * r[3];
      const [px, py] = pts.reduce((best, p) => (Math.hypot(p[0] - mx, p[1] - my) < Math.hypot(best[0] - mx, best[1] - my) ? p : best));
      const name = P.doorName(scene, { x: px, y: py });
      if (name && !doors.some((d) => d[0] === name)) doors.push([name, closed, open]);
    }
    const groups = (k) => doors.map((d) => doors.findIndex((e) => e[k] === d[k] && d[k] >= 0)).join(',');
    const split = new Set(doors.map((d) => d[2])).size > 1, moves = groups(1) !== groups(2);
    if (doors.length > 1 && (split || moves)) audit[scene] = [t.moving.map(([p]) => p), doors, split];
  }
  // The rooms the terrain parts first (a way can't go through them as they are), then the ones a piece parts.
  const order = Object.keys(audit).sort((a, b) => audit[b][2] - audit[a][2] || (a < b ? -1 : 1));
  const auditOut = Object.fromEntries(order.map((k) => [k, audit[k].slice(0, 2)]));
  const wbody = Object.entries(walks).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n');
  fs.writeFileSync(OUT, `/* js/shapes.js: each room's shape on the map, a grid of ${C} px cells, for the way finder (js/paths.js).
   GENERATED by tools/gen-shapes.js from kb/data/game/map-drawn.json and terrain.json: not edited by
   hand. rooms: the scene in lower case → [cx, cy, cw, inside, edges]: its first cell's column and row,
   its columns, and its cells inside the room and on its drawn edges, each as rows joined by '|', a
   row its runs' lengths (out first, then in, in turn) in base 36 joined by '.'. zones: the scene in
   lower case → [w, h, rows]: the game's terrain in parts (a unit a cell, rows from the top joined by
   '|', each its runs "part*count" in base 36 joined by '.', '' for rock), where its doors aren't all
   in one; a way doesn't walk between two parts.
   cuts: the scene in lower case → [[ids, x, y, w, h, rows]]: what parts it while it's shut (a gate, a
   wall to break), by the names the save has for it (js/spots.js EXTRAS' checks); x, y its middle in
   the scene's units, w and h the scene's size, rows the parts it leaves, as zones'.
   Not loaded with the page: js/paths.js ready() adds it the first time a way is asked for. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  SS.shapes = { C: ${C}, rooms: {
${body}
  }, zones: {
${zbody}
  }, cuts: {
${cbody}
  } };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.shapes;
})();
`);
  fs.writeFileSync(path.join(path.dirname(OUT), 'walks.js'), `/* js/walks.js: what walking between two doors of a room costs, for the way finder and for what's nearest
   (js/paths.js from, farFrom). GENERATED by tools/gen-shapes.js from kb/data/game/map-drawn.json and
   terrain.json: not edited by hand. walks: a scene (as js/graph.js names it) → [its nodes (js/paths.js: doors'
   sides, stations' pins) as "x,y" in tenths of a map px joined by ' '; what walking between each two
   costs (i < j, in order), whole map px in base 36 joined by '.', '-' where the room's walls part them].
   floors: a station's scene and its pin (tenths of a map px) → the y of the floor under it, where it's ridden from.
   boxes: a room the game's map gives no size → the bounds of its drawing, [x, y, w, h]. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  SS.walks = { walks: {
${wbody}
  }, floors: ${JSON.stringify(floors)},
  boxes: ${JSON.stringify(boxes)} };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.walks;
})();
`);
  fs.writeFileSync(AUDIT, `/* js/way-audit.js: the rooms the ways tool's audit asks about (js/app-map-ways.js), not loaded with
   the page. GENERATED by tools/gen-shapes.js from kb/data/game/terrain.json: not edited by hand.
   A scene (as js/graph.js names it) → [its pieces that move, open or break (their GameObjects'
   paths in the scene), its doors: [name (as js/way-fixes.js names it), its part of the terrain with
   those pieces in place, its part with them gone (-1: none near)]]. The rooms whose doors are in
   more than one part first, then those whose pieces part them. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  SS.wayAudit = {
${Object.entries(auditOut).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.wayAudit;
})();
`);
  if (at < 0) console.log(`js/way-audit.js: ${Object.keys(audit).length} rooms to look at`);
  if (at < 0 && strays.length) console.log(`gen-shapes: drawn for no room (no scene's name leads to them): ${strays.sort().join(', ')}`);
  if (at < 0) console.log(`js/shapes.js: ${Object.keys(out).length} rooms, ${open} cells inside, ${Object.keys(zones).length} scenes in parts, ${Object.keys(walks).length} rooms' walks, ${Math.round(fs.statSync(OUT).size / 1024)} KB`);
}

main();
