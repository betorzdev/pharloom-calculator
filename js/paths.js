/* js/paths.js: the way finder. The way Hornet would take from one point of the map to another,
   through the game's doors (js/graph.js, js/doors.js), the rides a save has opened (js/rooms.js
   rides: the Bellway, the Ventrica, the sea) and, inside each room, along the room as the Map draws
   it (js/shapes.js: a grid of 1 px cells, tools/gen-shapes.js), across a line it draws only where the
   game's terrain goes on (a platform), and never between two parts of a room the terrain keeps apart.
   Pure: no DOM but ready(), which loads js/shapes.js the first time; no language.
   What uses it: the Map's route to 100% (js/route.js). It's meant for any way on the map (the way
   to one thing, the run of a save).
     ready(done)          loads js/shapes.js once (a <script>, as over file://), then done(ok)
     from(a, lit, off, shut)  the ways from point a ({ scene, x, y }, x and y in the map's pixels) for a
                          save's lit (what it has open to travel by, js/rooms.js litOf) and off (the pieces its map
                          takes off, js/rooms.js mapView: a room as it isn't in that game, the Cradle
                          fallen before Act 3 or standing after): → { len(b), way(b) }
                          shut (optional): what the save still has shut, 'scene|its name in the save'
                          (scene in lower case) → { act, x, y }: act 'break' (a wall Hornet breaks as
                          she goes), 'pull' (a lever or a plate at x, y: hers to pull when it's on her
                          side) or 'shut' (a gate, a lock, a one-way wall). A piece of the room that
                          parts it while shut (js/shapes.js cuts) makes a way through it dear: another
                          is taken if there's any (SHUT), a wall on the way costs a little (OPENS)
                          len(b): how long the way to point b is, in the map's pixels (null: none);
                          way(b): → { runs: [[{ x, y }]], rides: [[p, q]], len } or null: the way
                          drawn, a run a line walked (its first point is a and its last b, as given),
                          a ride from p to q a jump (a station, the sea, the map drawing two sides
                          of a door apart) that breaks it; with shut, stops: [{ id, act, open, x, y }],
                          the shut pieces it goes through, in order (open: Hornet opens it from her side)
     svg(points)          an SVG path through a run's points, its corners rounded within the room
     room(scene)          the scene's grid (null: the Map draws it no shape), for tests and checks
     sceneAt(p, off)      the room drawn at a point of the map (or the nearest within a few px), of
                          those the game has (off as for from: Cog_09 or Cog_09_Destroyed, drawn on
                          top of each other): → { scene, x, y } with the scene as js/graph.js names it, or null
   How: a node is a door's side (a "from>to" point of js/doors.js), a station's pin or a room's
   middle; the edges are a door's crossing (from one side to the other), a ride, and a walk inside a
   room between two of its nodes, as long as the room's own way between them. Dijkstra over them,
   from the start's room to the end's. Inside a room the way is the shortest through its cells,
   each cell dearer the nearer it is to a wall, so the way keeps to the middle of a passage. Every
   walk goes both ways but up a drop (DROPS). */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const R = SS.rooms || require('./rooms.js');
  const M = SS.map || require('./map.js');
  const G = SS.graph || require('./graph.js');
  const DOORS = SS.doors || (typeof require === 'function' ? require('./doors.js') : {});
  const FIXES = () => (SS.wayFixes || (typeof require === 'function' ? require('./way-fixes.js') : { FIXES: {} })).FIXES;
  const shapes = () => SS.shapes || (typeof module !== 'undefined' && module.exports ? require('./shapes.js') : null);
  const lower = (s) => String(s || '').toLowerCase();
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const FAR = 30;      // map px between a door's two sides past which it's a ride, not a doorway (33 doorways drawn with a short passage between are 15 to 30 apart; the next, 31 and up, are drawn elsewhere)
  const HOUSE = 2;   // cells of line round a speck that are its house's
  const GAP = 3, OFF = 10;   // map px a point may be off its room's drawing for free; what each px past it costs, in px
  const TWIN = 3;   // map px: two scenes whose boxes are this close are versions of one room
  const RIDE = 120;    // what a ride costs, in map px of walking
  const SNAP = 24;     // cells (px) a point may lie off its room's drawing and still walk from the nearest (a door at its box's edge, the drawing starting lower: Bone_East_11's to Greymoor_01 is 16 off)
  const WALL = 2;      // how much dearer a cell by a wall is than one in the open (1 + WALL / cells to the wall)
  const SPECK = 80;    // cells: a part of a room's inside smaller than this is a door's box, not a place
  const EDGE = 12;     // what a cell on a line the Map draws costs, against 1 to 3 inside: crossed only when the game goes on there
  const SHUT = 20000;  // what going through something shut costs, in map px: more than any way round it
  const OPENS = 40;    // what breaking a wall or pulling a lever on the way costs
  const ZSNAP = 4;     // units of the game's terrain a point may lie off its free space

  /* ── Loading ── */
  const waiting = [];
  function ready(done) {
    if (shapes() || typeof document === 'undefined') { done(!!shapes()); return; }
    waiting.push(done);
    if (waiting.length > 1) return;
    const me = document.querySelector('script[src$="js/paths.js"]');
    const s = document.createElement('script');
    s.src = me ? me.src.replace(/paths\.js(\?.*)?$/, 'shapes.js') : 'js/shapes.js';
    const end = () => { for (const f of waiting.splice(0)) f(!!shapes()); };
    s.onload = end;
    s.onerror = end;
    document.head.appendChild(s);
  }

  /* ── A room's grid ── */
  /* A scene's room on the map: its box in js/map.js, else (a box of no size, as the game's map gives
     some scenes it draws: Under_13) the bounds of its drawing. */
  const BOXES = new Map();
  const box = (scene) => {
    const r = R.roomOf(scene), b = r && M.ROOMS[r.scene];
    if (!b || (b[2] && b[3])) return b || null;
    const kept = SS.walks && SS.walks.boxes && SS.walks.boxes[scene];   // so the nodes don't ask for the rooms' shapes
    if (kept) return kept;
    const g = room(scene);
    if (g) BOXES.set(scene, [g.cx * g.C, g.cy * g.C, g.cw * g.C, g.ch * g.C]);
    return g ? BOXES.get(scene) : b;
  };
  // An interior is filed under the room it's entered from (js/rooms.js ENTRANCE): that room's shape isn't its own.
  const INSIDE = new Set(Object.keys(R.ENTRANCE).map(lower));
  const ownKey = (scene) => { const r = !INSIDE.has(lower(scene)) && R.roomOf(scene); return r ? lower(R.roomPiece(r.scene)) : null; };
  // A version of a room the Map doesn't draw (Clover_01b) walks in the drawing of the one it's a version of (twin, below).
  const shapeKey = (scene) => {
    const k = ownKey(scene), S = shapes();
    if (!S || !k || S.rooms[k]) return k;
    const t = (G[scene] || []).concat(Object.keys(G).filter((o) => (G[o] || []).includes(scene))).find((o) => twin(scene, o) && S.rooms[ownKey(o)]);
    return t ? ownKey(t) : k;
  };
  // Two scenes whose boxes on the map are this close (TWIN px) are versions of one room.
  const twin = (a, b) => { const p = M.ROOMS[a], q = M.ROOMS[b]; return !!p && !!q && [0, 1, 2, 3].every((k) => Math.abs(p[k] - q[k]) <= TWIN); };
  // The furthest a walk through a scene can go on the map: its room's diagonal, and a little; in a
  // scene the Map draws no shape of, a step (the rest is a ride: the Map doesn't show that way).
  const reach = (scene) => { const g = room(scene), b = g && box(scene); return (b ? Math.hypot(b[2], b[3]) : 0) + 20; };
  const grids = new Map();
  function room(scene) {
    const key = shapeKey(scene), S = shapes();
    if (!key || !S) return null;
    if (grids.has(key)) return grids.get(key);
    const row = S.rooms[key];
    let g = null;
    if (row) {
      const [cx, cy, cw, text, edges = ''] = row, lines = text.split('|'), ch = lines.length, C = S.C;
      const open = new Uint8Array(cw * ch), edge = new Uint8Array(cw * ch);
      const fill = (to, rows) => rows.split('|').forEach((line, y) => {
        if (!line || y >= ch) return;
        let x = 0, on = false;
        for (const v of line.split('.')) { const n = parseInt(v, 36); if (on) to.fill(1, y * cw + x, y * cw + x + n); x += n; on = !on; }
      });
      fill(open, text);
      fill(edge, edges);
      /* The room's inside in parts (the Map leaves no gap between them: a wall, a level of its own).
         A part of fewer than SPECK cells is a door's or a house's little box drawn inside the room
         (the Wanderer's chapel in Bonegrave): it's an edge, so the door is walked to from the room. */
      const part = new Int32Array(cw * ch).fill(-1), sizes = [];
      for (let i = 0; i < open.length; i++) {
        if (!open[i] || part[i] >= 0) continue;
        const n = sizes.length, stack = [i];
        let size = 0;
        part[i] = n;
        while (stack.length) {
          const c = stack.pop(), x = c % cw;
          size++;
          for (const j of [x > 0 ? c - 1 : -1, x < cw - 1 ? c + 1 : -1, c - cw, c + cw]) if (j >= 0 && j < open.length && open[j] && part[j] < 0) { part[j] = n; stack.push(j); }
        }
        sizes.push(size);
      }
      /* A speck and the lines round it, HOUSE cells deep, are the little house the Map draws in the room:
         in the game it stands behind Hornet (Bellhart's, by its Bellway station), walked past, not over. */
      const house = new Uint8Array(cw * ch);
      if (sizes.some((n) => n >= SPECK)) {
        let ring = [];
        for (let i = 0; i < open.length; i++) if (open[i] && sizes[part[i]] < SPECK) { open[i] = 0; edge[i] = 1; house[i] = 1; ring.push(i); }
        for (let r = 0; r < HOUSE && ring.length; r++) {
          const next = [];
          for (const c of ring) {
            const x = c % cw;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              const j = c + dy * cw + dx;
              if ((dx || dy) && x + dx >= 0 && x + dx < cw && j >= 0 && j < open.length && edge[j] && !house[j]) { house[j] = 1; next.push(j); }
            }
          }
          ring = next;
        }
      }
      // Cells to the nearest closed one (or the grid's edge), up to 6: two passes of a chessboard distance.
      const clear = new Uint8Array(cw * ch);
      for (let i = 0; i < clear.length; i++) clear[i] = open[i] ? 6 : 0;
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const i = y * cw + x;
        if (!clear[i]) continue;
        let m = clear[i];
        if (!x || !y || x === cw - 1 || y === ch - 1) m = 1;
        if (x) m = Math.min(m, clear[i - 1] + 1);
        if (y) m = Math.min(m, clear[i - cw] + 1, x ? clear[i - cw - 1] + 1 : 9, x < cw - 1 ? clear[i - cw + 1] + 1 : 9);
        clear[i] = m;
      }
      for (let y = ch - 1; y >= 0; y--) for (let x = cw - 1; x >= 0; x--) {
        const i = y * cw + x;
        if (!clear[i]) continue;
        let m = clear[i];
        if (x < cw - 1) m = Math.min(m, clear[i + 1] + 1);
        if (y < ch - 1) m = Math.min(m, clear[i + cw] + 1, x < cw - 1 ? clear[i + cw + 1] + 1 : 9, x ? clear[i + cw - 1] + 1 : 9);
        clear[i] = m;
      }
      // A cell's cost: inside, dearer by a wall; on an edge, EDGE; then every cell a way may take is open.
      const dear = new Float32Array(cw * ch);
      for (let i = 0; i < dear.length; i++) dear[i] = open[i] ? 1 + WALL / clear[i] : house[i] ? 1 + WALL : edge[i] ? EDGE : 0;
      for (let i = 0; i < open.length; i++) if (edge[i]) open[i] = 1;
      /* A speck with a gap round it (Yarnaby's house in Wisp_03, its door drawn inside it) joins nothing:
         left out, so its door is walked to from the room. */
      const seen = new Uint8Array(open.length), specks = [];
      let most = 0;
      for (let i = 0; i < open.length; i++) {
        if (!open[i] || seen[i]) continue;
        const list = [i];
        seen[i] = 1;
        for (let k = 0; k < list.length; k++) {
          const c = list[k], x = c % cw;
          for (const j of [x > 0 ? c - 1 : -1, x < cw - 1 ? c + 1 : -1, c - cw, c + cw]) if (j >= 0 && j < open.length && open[j] && !seen[j]) { seen[j] = 1; list.push(j); }
        }
        most = Math.max(most, list.length);
        if (list.length < SPECK) specks.push(list);
      }
      if (most >= SPECK) for (const i of specks.flat()) { open[i] = 0; dear[i] = 0; }
      g = { key, cx, cy, cw, ch, C, open, dear };
    }
    grids.set(key, g);
    return g;
  }
  // The cell a point walks from: its own inside the room, else the nearest within SNAP, an edge's only if none (-1: none).
  function snap(g, p) {
    return near(g, p, (i) => g.dear[i] > 0 && g.dear[i] < EDGE) ?? near(g, p, (i) => g.open[i] > 0) ?? -1;
  }
  function near(g, p, ok) {
    const fx = p.x / g.C - g.cx, fy = p.y / g.C - g.cy, x0 = Math.floor(fx), y0 = Math.floor(fy);
    const at = (x, y) => (x >= 0 && y >= 0 && x < g.cw && y < g.ch && ok(y * g.cw + x) ? y * g.cw + x : -1);
    if (at(x0, y0) >= 0) return at(x0, y0);
    let best = -1, bd = Infinity;
    for (let r = 1; r <= SNAP && best < 0; r++) {
      for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) {
        if (Math.max(Math.abs(x - x0), Math.abs(y - y0)) !== r) continue;
        const i = at(x, y);
        if (i < 0) continue;
        const d = Math.hypot(x + 0.5 - fx, y + 0.5 - fy);
        if (d < bd) { bd = d; best = i; }
      }
    }
    return best < 0 ? null : best;
  }
  const cellPt = (g, i) => ({ x: (g.cx + (i % g.cw) + 0.5) * g.C, y: (g.cy + Math.floor(i / g.cw) + 0.5) * g.C });

  // A binary heap of cells (or nodes) by cost.
  function heap() {
    let ids = new Int32Array(256), ks = new Float64Array(256), n = 0;
    return {
      get size() { return n; },
      push(id, k) {
        if (n === ids.length) { const a = new Int32Array(n * 2), b = new Float64Array(n * 2); a.set(ids); b.set(ks); ids = a; ks = b; }
        let i = n++;
        while (i > 0) { const p = (i - 1) >> 1; if (ks[p] <= k) break; ids[i] = ids[p]; ks[i] = ks[p]; i = p; }
        ids[i] = id; ks[i] = k;
      },
      pop() {
        const top = ids[0], tk = ks[0], id = ids[--n], k = ks[n];
        let i = 0;
        for (;;) {
          let c = 2 * i + 1;
          if (c >= n) break;
          if (c + 1 < n && ks[c + 1] < ks[c]) c++;
          if (ks[c] >= k) break;
          ids[i] = ids[c]; ks[i] = ks[c]; i = c;
        }
        if (n) { ids[i] = id; ks[i] = k; }
        return [top, tk];
      },
    };
  }

  /* Through a room's cells from cell s, the cheapest way to each (Dijkstra; with goal, A* to that
     cell alone, stopping there): the cost to every cell reached and the cell before it. The whole
     fields are kept for the last few asked (a stop's walks to its room's doors ask the same one). */
  const FIELDS = new Map(), KEEP = 64;
  function field(g, s, goal = -1) {
    const id = g.key + ':' + s;
    if (FIELDS.has(id)) { const f = FIELDS.get(id); FIELDS.delete(id); FIELDS.set(id, f); return f; }
    const { cw, ch, open, dear, C } = g, N = cw * ch, cost = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), q = heap();
    const gx = goal % cw, gy = (goal - gx) / cw;
    // The least a way to the goal can cost: its octile length, every cell at its cheapest.
    const h = goal < 0 ? () => 0 : (i) => { const dx = Math.abs(i % cw - gx), dy = Math.abs((i - (i % cw)) / cw - gy); return C * (Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy)); };
    cost[s] = 0;
    q.push(s, h(s));
    while (q.size) {
      const i = q.pop()[0];
      if (i === goal) break;
      const k = cost[i], x = i % cw, y = (i - x) / cw, di = dear[i];
      const l = x > 0, r = x < cw - 1, u = y > 0, d = y < ch - 1;
      const ol = l && open[i - 1], or = r && open[i + 1], ou = u && open[i - cw], od = d && open[i + cw];
      const step = (j, len) => { const c = k + len * C * (di + dear[j]) / 2; if (c < cost[j]) { cost[j] = c; prev[j] = i; q.push(j, c + h(j)); } };
      if (ol) step(i - 1, 1);
      if (or) step(i + 1, 1);
      if (ou) step(i - cw, 1);
      if (od) step(i + cw, 1);
      if (ol && ou && open[i - cw - 1]) step(i - cw - 1, Math.SQRT2);
      if (or && ou && open[i - cw + 1]) step(i - cw + 1, Math.SQRT2);
      if (ol && od && open[i + cw - 1]) step(i + cw - 1, Math.SQRT2);
      if (or && od && open[i + cw + 1]) step(i + cw + 1, Math.SQRT2);
    }
    const f = { cost, prev };
    if (goal < 0) {
      FIELDS.set(id, f);
      if (FIELDS.size > KEEP) FIELDS.delete(FIELDS.keys().next().value);
    }
    return f;
  }

  /* The way inside a room from p to q: → { cost, pts } (pts between p and q, through the room), or
     null when the room can't be walked between them (no shape, a point off it, two pieces apart). */
  function inside(scene, p, q, costOnly) {
    const g = room(scene);
    if (!g) return null;
    const a = snap(g, p), b = snap(g, q);
    if (a < 0 || b < 0) return null;
    const f = costOnly || FIELDS.has(g.key + ':' + a) ? field(g, a) : field(g, a, b), c = f.cost[b];
    if (!Number.isFinite(c)) return null;
    // To a point off the room's drawing, each px past GAP dear: the game places some doors' points in
    // the rock beside the doorway (the Slab's Slab_07, its upper door 10 px from the room), so the
    // way takes the door the drawing joins rather than the nearer point.
    const off = (x, cell) => { const d = apart(x, cellPt(g, cell)); return d <= GAP ? d : GAP + (d - GAP) * (1 + OFF); };
    if (costOnly) return { cost: c + off(p, a) + off(q, b) };
    const cells = [];
    for (let i = b; i >= 0; i = f.prev[i]) cells.push(i);
    cells.reverse();
    return { cost: c + off(p, a) + off(q, b), pts: simplify(cells.map((i) => cellPt(g, i)), g.C * 0.6) };
  }
  // Ramer-Douglas-Peucker: the points that keep the line within eps of them.
  function simplify(pts, eps) {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [i, j] = stack.pop(), a = pts[i], b = pts[j], L = apart(a, b) || 1;
      let best = -1, bd = eps;
      for (let k = i + 1; k < j; k++) {
        const d = Math.abs((b.x - a.x) * (a.y - pts[k].y) - (a.x - pts[k].x) * (b.y - a.y)) / L;
        if (d > bd) { bd = d; best = k; }
      }
      if (best > 0) { keep[best] = 1; stack.push([i, best], [best, j]); }
    }
    return pts.filter((_, k) => keep[k]);
  }
  /* ── The game's terrain ──
     Where its doors aren't all in one part of a scene's free space (js/shapes.js zones: the game's
     colliders, tools/extract-terrain.py), the part a point is in; two points in two parts have no way
     between them in that scene. null: the scene is all one, or the point is off it. */
  const ZONES = new Map(), ROOM_KEY = new Map(Object.keys(M.ROOMS).map((k) => [lower(k), k]));
  function zones(scene) {
    const k = lower(scene);
    if (ZONES.has(k)) return ZONES.get(k);
    const S = shapes(), row = S && S.zones && S.zones[k], key = ROOM_KEY.get(k), r = key && M.ROOMS[key];
    const z = row && r && r[2] && r[3] ? parts(row, r) : null;
    ZONES.set(k, z);
    return z;
  }
  // Rows of parts of a scene (js/shapes.js) as a grid of units over its room's box r.
  function parts([w, h, text], r) {
    const lines = text.split('|'), W = Math.ceil(w), H = lines.length, cells = new Int8Array(W * H).fill(-1);
    lines.forEach((line, y) => {
      let x = 0;
      for (const run of line ? line.split('.') : []) {
        const [v, n] = run.split('*'), len = n ? parseInt(n, 36) : 1;
        if (v !== '') cells.fill(parseInt(v, 36), y * W + x, y * W + Math.min(W, x + len));
        x += len;
      }
    });
    return { w, h, W, H, cells, r };
  }
  const zoneAt = (scene, p) => partAt(zones(scene), p);
  function partAt(z, p) {
    if (!z) return null;
    const ux = (p.x - z.r[0]) / z.r[2] * z.w, uy = (p.y - z.r[1]) / z.r[3] * z.h, x0 = Math.floor(ux), y0 = Math.floor(uy);
    let best = null, bd = Infinity;
    for (let y = y0 - ZSNAP; y <= y0 + ZSNAP; y++) for (let x = x0 - ZSNAP; x <= x0 + ZSNAP; x++) {
      if (x < 0 || y < 0 || x >= z.W || y >= z.H) continue;
      const v = z.cells[y * z.W + x];
      if (v < 0) continue;
      const d = Math.hypot(x + 0.5 - ux, y + 0.5 - uy);
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  /* What parts a scene while it's shut (js/shapes.js cuts): [{ ids, x, y (on the map), z (the parts it
     leaves) }]. through(): what of it a walk from p to q goes through in this game (shut: from()'s):
     the ones that leave p and q in two parts, still shut by every name the save has for them. */
  const CUTS = new Map();
  function cutsOf(scene) {
    const k = lower(scene);
    if (CUTS.has(k)) return CUTS.get(k);
    const S = shapes(), key = ROOM_KEY.get(k), r = key && M.ROOMS[key], list = [];
    if (S && r && r[2] && r[3]) for (const [ids, x, y, w, h, text] of (S.cuts && S.cuts[k]) || []) {
      list.push({ ids: ids.map((id) => k + '|' + id), x: r[0] + (x / w) * r[2], y: r[1] + (1 - y / h) * r[3], z: parts([w, h, text], r), at: new Map() });
    }
    CUTS.set(k, list);
    return list;
  }
  const side = (c, p) => { const id = p.x + ',' + p.y; if (!c.at.has(id)) c.at.set(id, partAt(c.z, p)); return c.at.get(id); };
  function through(scene, p, q, shut) {
    const out = [];
    for (const c of cutsOf(scene)) {
      if (!c.ids.every((id) => shut.has(id))) continue;
      const a = side(c, p), b = side(c, q);
      if (a === null || b === null || a === b) continue;
      const how = c.ids.map((id) => ({ id, ...shut.get(id) }));
      const h = how.find((x) => x.act === 'break') || how.find((x) => x.act === 'pull' && side(c, x) === a);
      const s = h || how.find((x) => x.act === 'shut') || how[0];
      out.push({ id: s.id, act: s.act, open: !!h, x: c.x, y: c.y });
    }
    return out;
  }
  // A walk's toll, kept per game (its shut) and walk: a route asks for the same ones from every stop.
  const TOLLS = new WeakMap();
  function toll(scene, p, q, shut) {
    if (!shut || !shut.size) return 0;
    let T = TOLLS.get(shut);
    if (!T) TOLLS.set(shut, T = new Map());
    let t = T.get(scene);
    if (t === undefined) T.set(scene, t = cutsOf(scene).some((c) => c.ids.every((id) => shut.has(id))) ? new Map() : null);
    if (!t) return 0;
    let by = t.get(p);
    if (!by) t.set(p, by = new Map());
    let n = by.get(q);
    if (n === undefined) by.set(q, n = through(scene, p, q, shut).reduce((k, x) => k + (x.open ? OPENS : SHUT), 0));
    return n;
  }
  /* A door's name, as js/way-fixes.js gives it: the scene it leads to, and its point where the room
     has more than one to that scene. By its room and its point (ptKey). */
  let NAMES = null;
  function names() {
    if (NAMES) return NAMES;
    NAMES = new Map();
    for (const [a, bs] of Object.entries(G)) for (const b of bs) {
      const pts = DOORS[lower(a) + '>' + lower(b)] || [];
      for (const [x, y] of pts) NAMES.set(a + '|' + ptKey({ x, y }), pts.length > 1 ? `${b}@${Math.round(x)},${Math.round(y)}` : b);
    }
    return NAMES;
  }
  const doorName = (scene, p) => names().get(scene + '|' + ptKey(p)) || null;
  // What js/way-fixes.js says of a walk between two doors of a room: false apart, true joined, else undefined.
  function fixed(scene, p, q) {
    const F = FIXES(), a = doorName(scene, p), b = a && doorName(scene, q);
    if (!b) return undefined;
    const has = (m) => ((m && m[scene]) || []).some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    return has(F.apart) ? false : has(F.joined) ? true : undefined;
  }
  const linked = (scene, p, q) => { const a = zoneAt(scene, p), b = a === null ? null : zoneAt(scene, q); return a === null || b === null || a === b; };

  /* What a walk in a room between two points costs: its way through the cells, else the straight
     line. Between two of a room's nodes it's in js/walks.js already (tools/gen-shapes.js
     works them out, as a phone would take a second or two to). */
  const WT = () => (SS.walks && SS.walks.walks) || {};
  const costs = new Map(), tables = new Map();
  const ptKey = (p) => Math.round(p.x * 10) + ',' + Math.round(p.y * 10);
  function table(scene) {
    if (tables.has(scene)) return tables.get(scene);
    const row = shapes() && WT()[scene];
    let t = null;
    if (row) {
      const pts = row[0].split(' '), cs = row[1].split('.');
      t = new Map();
      let k = 0;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const v = cs[k++], c = v === '-' ? Infinity : parseInt(v, 36); t.set(pts[i] + '|' + pts[j], c); t.set(pts[j] + '|' + pts[i], c); }
    }
    tables.set(scene, t);
    return t;
  }
  // raw: as the game's terrain has it, js/way-fixes.js left out (for js/shapes.js, which it doesn't rebuild).
  function walkCost(scene, p, q, raw) {
    const f = raw ? undefined : fixed(scene, p, q);
    if (f === false) return Infinity;
    const t = table(scene), tc = t && t.get(ptKey(p) + '|' + ptKey(q));
    if (tc !== undefined && tc !== null && !(f === true && tc === Infinity)) return tc;
    const id = `${scene}|${p.x},${p.y}|${q.x},${q.y}${f === true ? '|j' : ''}`;
    if (costs.has(id)) return costs.get(id);
    /* Two points in parts of the scene the game's terrain keeps apart: no way between them here. A
       point off the room's drawing (a door the game places out in the open sea, a scene the Map
       draws nothing of), or two the Map draws in pieces with nothing between (the Abyss's shaft):
       the straight line, or a ride past the room's reach. */
    const g = room(scene), both = !!g && snap(g, p) >= 0 && snap(g, q) >= 0, d = apart(p, q);
    const ok = f === true || linked(scene, p, q), w = both && ok ? inside(scene, p, q, true) : null;
    const c = !ok ? Infinity : w ? w.cost : d > reach(scene) ? RIDE : d * (1 + WALL / 2);
    costs.set(id, c);
    return c;
  }

  /* ── The drops ──
     Shafts with nothing to hold on to: the game marks their walls as ones Hornet can't cling to
     (NonSlider), with no ledge, ring or updraft for further than she jumps. Down is a way; up isn't,
     or only by Silk Soar, which starts on the ground ('soar', js/rooms.js litOf): over water, or under
     a "No_super_jump_collider", never. Read in the game's scenes on 22-Dec-2026 (1.1.33339), all of them
     swept by simulating her climb from door to door; left out, the ones a slightly better jump makes.
     [scene, its height, the line (from the ground, both in the scene's units), what climbs it (null:
     nothing), [from which x, of its width]]: from under the line there's no walk to over it. */
  const DROPS = [
    ['Shadow_22', 95, 40, null],     // Whispering_Vaults.wiki, Bilewater.wiki: «one-way drop from the Whispering Vaults»
    ['Library_07', 172, 20, null],   // the same shaft, its upper half
    ['Bay_05', 148, 112, null],      // the Putrified Ducts into Pharloom Bay, over a pool
    ['Bay_Fort_01', 55, 30, null],   // off Scourer's Fort into the sea
    ['Bay_Island_Basement', 264, 40, null],
    ['Peak_08b', 138, 14, null, [296, 336]],   // off the mountain's side: only its outer foot
    ['Aspid_01', 273, 97, 'soar'],    // Silk_Soar.wiki: from Moss Grotto to the Blasted Steps in one
    ['Greymoor_04', 170, 105, 'soar'],
    ['Ant_05c', 41, 24, 'soar'],     // Far_Fields.wiki: «requires using the Silk Soar» (tools/room-gates.js)
    ['Abyss_01', 161, 50, 'soar'],
    ['Abyss_03', 85, 52, 'soar'],
    ['Abyss_11', 58, 34, 'soar'],
    ['Song_Tower_Destroyed', 144, 125, 'soar'],   // The_Cradle.wiki: «Returning to the ruined Cradle requires the Silk Soar»
    ['Cradle_03_Destroyed', 190, 115, 'soar'],    // The_Cradle.wiki: the Border Caves «by using Silk Soar»
  ];
  const DROP = new Map();
  for (const [scene, h, y, by, x] of DROPS) DROP.set(lower(scene), { up: y / h, by, from: x ? x[0] / x[1] : null });
  // Whether a walk in a scene from p to q is up a drop this game (its lit) can't climb.
  function upDrop(scene, p, q, lit) {
    const d = DROP.get(lower(scene));
    if (!d || (d.by && (lit || []).includes(d.by))) return false;
    const r = M.ROOMS[ROOM_KEY.get(lower(scene))];
    if (!r || !r[3]) return false;
    const line = r[1] + (1 - d.up) * r[3], left = d.from === null ? -Infinity : r[0] + d.from * r[2];
    const under = (a) => a.y > line && a.x >= left;
    return under(p) && !under(q);
  }

  /* ── The nodes and the edges between rooms ── */
  /* A station's pin, of its kind (a room may have both: Bellway_City's Bellway and Ventrica, walked
     between), else its room's middle. With no kind, either (a sea stop, a door's far side). */
  const STATIONS = new Map();
  function stationAt(scene, kind) {
    const id = scene + '|' + (kind || '');
    if (STATIONS.has(id)) return STATIONS.get(id);
    // With no kind: a station's, or the Seaswimmer's mooring (the sea's stops, else drawn mid-island).
    const p = M.PINS.find((x) => (kind ? x[0] === kind : x[0] === 'bellway' || x[0] === 'ventrica') && R.graphScene(x[3]) === scene)
      || (!kind && M.PINS.find((x) => x[0] === 'seaswimmer' && x[1] != null && R.graphScene(x[3]) === scene));
    const at = p ? floorUnder(scene, { x: p[1], y: p[2] }) : null;
    if (at) { STATIONS.set(id, at); return at; }
    const r = R.roomOf(scene);
    if (r) return floorUnder(scene, { x: r.x, y: r.y });
    // A scene the Map doesn't draw (Bay_Armada, where the Seaswimmer leaves Hornet by the Dauntilus): its door's place.
    const k = Object.keys(DOORS).find((d) => d.endsWith('>' + lower(scene)) || d.startsWith(lower(scene) + '>'));
    return k ? { x: DOORS[k][0][0], y: DOORS[k][0][1] } : null;
  }
  /* The floor under a station's pin, where Hornet stands to ride: the game sets its pins by hand,
     in the air (Bellhart's Bellway 20 px up). Down from the pin through the room's inside to its
     last cell, within FLOOR px; the pin itself where the room isn't drawn under it. */
  const FLOOR = 60, FLOORS = new Map();
  function floorUnder(scene, p) {
    // Worked out already (js/walks.js floors: where it isn't the pin), so the nodes don't ask for the rooms' shapes.
    const id = scene + '|' + ptKey(p), kept = SS.walks && SS.walks.floors;
    if (kept) return { x: p.x, y: kept[id] === undefined ? p.y : kept[id] };
    const g = room(scene), i = g ? snap(g, p) : -1;
    if (i < 0) return { x: p.x, y: p.y };
    const x = i % g.cw, inside = (y) => { const d = g.dear[y * g.cw + x]; return d > 0 && d < EDGE; };
    let y = (i - x) / g.cw;
    const y0 = y;
    while (y + 1 < g.ch && y - y0 < FLOOR && inside(y + 1)) y++;
    const floor = (g.cy + y + 0.5) * g.C;
    FLOORS.set(id, floor);
    return { x: p.x, y: floor };
  }
  function edgeMid(a, b) {
    const A = box(a), B = box(b);
    if (!A || !B) return null;
    const x0 = Math.max(A[0], B[0]), x1 = Math.min(A[0] + A[2], B[0] + B[2]), y0 = Math.max(A[1], B[1]), y1 = Math.min(A[1] + A[3], B[1] + B[3]);
    return x0 - x1 > 4 || y0 - y1 > 4 ? null : { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  }
  const within = (p, scene) => { const b = box(scene); return !!b && p.x >= b[0] - 10 && p.x <= b[0] + b[2] + 10 && p.y >= b[1] - 10 && p.y <= b[1] + b[3] + 10; };
  const nearest = (pts, p) => {
    let best = null;
    for (const [x, y] of pts || []) { const d = Math.hypot(x - p.x, y - p.y); if (!best || d < best.d) best = { x, y, d }; }
    return best && { x: best.x, y: best.y };
  };

  let NET = null;
  // The nodes and the doors' edges, the same for every game (the rides are a game's: from()).
  function net() {
    if (NET) return NET;
    const nodes = [], at = new Map(), byScene = new Map(), out = [], climbs = [];
    const node = (scene, p) => {
      const id = `${scene}|${Math.round(p.x * 10)},${Math.round(p.y * 10)}`;
      if (at.has(id)) return at.get(id);
      const n = nodes.length;
      nodes.push({ scene, x: p.x, y: p.y });
      out.push([]);
      at.set(id, n);
      if (!byScene.has(scene)) byScene.set(scene, []);
      byScene.get(scene).push(n);
      return n;
    };
    for (const [a, bs] of Object.entries(G)) {
      for (const b of bs) {
        const climb = R.isClimb(a, b);
        if (R.shut(a, b) && !climb) continue;
        const outs = DOORS[lower(a) + '>' + lower(b)] || [], ins = DOORS[lower(b) + '>' + lower(a)];
        const pairs = outs.length ? outs.map(([x, y]) => [{ x, y }, nearest(ins, { x, y })]) : ins ? [[null, nearest(ins, { x: ins[0][0], y: ins[0][1] })]] : [[null, null]];
        for (let [o, i] of pairs) {
          /* The climb out of the Abyss, open by a game's key (js/rooms.js CLIMB), one way: its ends are
             nodes for every game, its edge ridesOf's. The Map draws its long shaft shorter than it is,
             the church by its foot: what isn't drawn, from the shaft's top to the church, is climbed too. */
          if (climb) {
            const foot = a === R.CLIMB[1] ? i : o, top = a === R.CLIMB[1] ? o : i, n = node(a, foot), m = node(b, foot);
            if (a === R.CLIMB[1]) climbs.push([n, m, apart(foot, top)]);
            continue;
          }
          /* The two sides of a doorway far apart: the map draws the rooms elsewhere than the scenes meet
             (Abyss_09, the long shaft, has its door to Dock_06_Church at its top, the church drawn by its
             foot). One side drawn inside the other's room is where to cross; else it's a ride. */
          if (o && i && apart(o, i) > FAR) { if (within(i, a)) o = null; else if (within(o, b)) i = null; }
          if (o && i && apart(o, i) > FAR) { out[node(a, o)].push([node(b, i), RIDE, 1]); continue; }
          const p = o || i || edgeMid(a, b);
          if (!p) { const s = stationAt(a), t = stationAt(b); if (s && t) out[node(a, s)].push([node(b, t), RIDE, 1]); continue; }
          // A door of one side only, far past the room it's walked from (a scene the map doesn't
          // draw, the caravan's, the way down to the sea): carried there, not walked.
          if (!o && !i) { out[node(a, p)].push([node(b, p), 0, 0]); continue; }
          if (o && i) { out[node(a, o)].push([node(b, i), apart(o, i), 0]); continue; }
          if (box(a) && !within(p, a)) { const s = stationAt(a); if (s) out[node(a, s)].push([node(b, p), RIDE, 1]); continue; }
          out[node(a, p)].push([node(b, p), 0, 0]);
        }
      }
    }
    /* Two versions of one room (the same box on the map, the game swapping one scene for the other:
       Clover_01 and Clover_01b, which the Map doesn't draw, its only way out the way into the rest of
       Clover): each one's doors are the other's too, in the same place, both ways. */
    for (const [a, bs] of Object.entries(G)) for (const b of bs) {
      if (a > b && (G[b] || []).includes(a) || !twin(a, b)) continue;
      for (const [x, y] of [[a, b], [b, a]]) for (const n of [...(byScene.get(x) || [])]) {
        const m = node(y, nodes[n]);
        out[n].push([m, 0, 0]);
        out[m].push([n, 0, 0]);
      }
    }
    /* Every ride's ends are nodes, whether a game has them open or not (so the nodes, and the walks
       between them js/shapes.js keeps, are the same for every game): the stations' pins, and the
       sea's stops with every one lit, the Seaswimmer's and the Boatbug's (js/rooms.js seaRides). */
    const all = R.everyLit();
    for (const [kind, list] of Object.entries(R.stationsOf(all))) for (const sc of list) { const p = stationAt(sc, kind); if (p) node(sc, p); }
    for (const lit of [all, all.filter((k) => k !== 'seaswimmer Bay_Submersible')]) {
      for (const [a, bs] of R.seaRides(lit)) for (const sc of [a, ...bs]) { const p = stationAt(sc); if (p) node(sc, p); }
    }
    NET = { nodes, byScene, out, node, climbs };
    return NET;
  }
  const RIDES = new Map();
  function ridesOf(lit) {
    const id = (lit || []).join('|');
    if (RIDES.has(id)) return RIDES.get(id);
    const N = net(), list = new Map();
    const ride = (a, b, kind) => {
      const s = stationAt(a, kind), t = stationAt(b, kind);
      if (!s || !t || R.shut(a, b)) return;
      const n = N.node(a, s);
      list.set(n, [...(list.get(n) || []), [N.node(b, t), RIDE, 1]]);
    };
    // A station rides to the others of its kind, from its own pin to theirs; the sea, from stop to stop.
    for (const [kind, scenes] of Object.entries(R.stationsOf(lit))) for (const a of scenes) for (const b of scenes) if (b !== a) ride(a, b, kind);
    /* A stop with no place on the map (the Dauntilus's escape, the last shore it ends on, where the
       Seaswimmer waits: bay_ship_escape, bay_treasure_island) is ridden through, to the stops it goes on to. */
    const sea = R.seaRides(lit), on = (b, seen) => {
      if (stationAt(b) || seen.has(b)) return stationAt(b) ? [b] : [];
      seen.add(b);
      const next = sea.get(b) || ((G[b] || []).includes('Bay_Submersible') ? sea.get('Bay_Submersible') : null) || [];
      return next.flatMap((c) => on(c, seen));
    };
    for (const [a, bs] of sea) if (stationAt(a)) for (const b of bs) for (const c of on(b, new Set())) if (c !== a) ride(a, c);
    // The Abyss's: its bells, each from its room's only door (they're on no map), and the climb.
    const on1 = (k) => (lit || []).includes(k), add = (n, e) => list.set(n, [...(list.get(n) || []), e]);
    for (const [k, a, b] of R.ABYSS) if (on1(k)) add(N.byScene.get(a)[0], [N.byScene.get(b)[0], RIDE, 1]);
    if (on1(R.CLIMB[0])) for (const [n, m, c] of N.climbs) add(n, [m, c, 0]);
    RIDES.set(id, list);
    return list;
  }

  /* ── From a point ── */
  // Each node's walks to the other nodes of its room, worked out once: [[node, cost]].
  let WALKS = null;
  function walksOut() {
    if (WALKS) return WALKS;
    const N = net();
    WALKS = N.nodes.map(() => []);
    const table = shapes() ? WT() : {};
    for (const [scene, list] of N.byScene) {
      // The room's walks as js/walks.js has them, by place in the list, when its nodes are the same
      // and js/way-fixes.js says nothing of the room.
      const F = FIXES(), mended = (F.apart && F.apart[scene]) || (F.joined && F.joined[scene]);
      const row = !mended && table[scene], cs = row && row[0] === list.map((n) => ptKey(N.nodes[n])).join(' ') ? row[1].split('.') : null;
      let k = 0;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j], v = cs && cs[k++], c = cs ? (v === '-' ? Infinity : parseInt(v, 36)) : walkCost(scene, N.nodes[a], N.nodes[b]);
        if (c === Infinity) continue;
        WALKS[a].push([b, c]);
        WALKS[b].push([a, c]);
      }
    }
    return WALKS;
  }
  // A point's walks to its room's nodes, kept by point: [[node, cost]] (the same both ways).
  const POINTS = new Map();
  let BY_POINT = new WeakMap();
  function pointWalks(scene, p) {
    const was = BY_POINT.get(p);
    if (was && was.scene === scene) return was.w;
    const id = `${scene}|${p.x},${p.y}`;
    if (POINTS.has(id)) { BY_POINT.set(p, { scene, w: POINTS.get(id) }); return POINTS.get(id); }
    const N = net(), w = (scene && N.byScene.get(scene) || []).map((n) => [n, walkCost(scene, p, N.nodes[n])]);
    POINTS.set(id, w);
    BY_POINT.set(p, { scene, w });
    return w;
  }
  const SCENE_OF = new WeakMap();   // a point asked for → itself in its graph scene (b of from().len, kept)
  // A scene its game's map takes off (off: js/rooms.js mapView's, piece names): the scene's own piece, or its room's.
  const isOff = (scene, off) => { if (!off || !off.size) return false; if (off.has(scene)) return true; const r = R.roomOf(scene); return !!r && off.has(r.scene); };
  /* The Mist (its rooms' area on the map, 'Dust Maze'): a maze the game turns, whose entrance sends
     Hornet back where she came from (tools/extract-graph.py). A way may end in it, never go through
     it: Bilewater and Sinner's Road meet through Dust_09, not through the Mist. Its way out once
     solved, Dust_Maze_08_completed, is Sinner's Road's. */
  const MAZE = new Map();
  const maze = (scene) => { if (!MAZE.has(scene)) { const r = R.roomOf(scene); MAZE.set(scene, !!r && r.area === 'Dust Maze'); } return MAZE.get(scene); };
  /* From the nodes of a scene (seeds: [[node, cost]]) to every node, cheapest first: { cost, prev } by
     node (Infinity, -1). walks: each node's to the others of its room; more(n, m): what a walk costs besides. */
  function spread(start, seeds, lit, off, walks, more = () => 0) {
    const N = net(), hops = ridesOf(lit), n0 = N.nodes.length;
    const cost = new Float64Array(n0).fill(Infinity), prev = new Int32Array(n0).fill(-1), done = new Uint8Array(n0), q = heap();
    // The rooms this game hasn't (the other version of a room drawn twice): no way through them.
    const gone = new Uint8Array(n0);
    if (off && off.size) N.nodes.forEach((n, k) => { if (isOff(n.scene, off)) gone[k] = 1; });
    const go = (n, c, p) => { if (!gone[n] && c < cost[n]) { cost[n] = c; prev[n] = p; q.push(n, c); } };
    for (const [n, k] of seeds) go(n, k, -1);
    while (q.size) {
      const [n, c] = q.pop();
      if (done[n] || c > cost[n]) continue;
      done[n] = 1;
      if (maze(N.nodes[n].scene) && !maze(start)) continue;
      if (R.deadEnd(N.nodes[n].scene, start)) continue;   // the Flea Caravan's Spa: no way from a stop to another
      for (const [m, k] of N.out[n]) go(m, c + k, n);
      for (const [m, k] of hops.get(n) || []) go(m, c + k, n);
      for (const [m, k] of walks[n] || []) if (!done[m] && !upDrop(N.nodes[n].scene, N.nodes[n], N.nodes[m], lit)) go(m, c + k + more(n, m), n);
    }
    return { cost, prev };
  }
  function from(a, lit, off, shut) {
    const A = { scene: R.graphScene(a.scene), x: a.x, y: a.y };
    const N = net(), hops = ridesOf(lit);
    const { cost, prev } = spread(A.scene, pointWalks(A.scene, A).filter(([n]) => !upDrop(A.scene, A, N.nodes[n], lit)).map(([n, k]) => [n, k + toll(A.scene, A, N.nodes[n], shut)]), lit, off, walksOut(),
      (n, m) => toll(N.nodes[n].scene, N.nodes[n], N.nodes[m], shut));
    // The best node of b's room to walk to b from, and what it all costs.
    const end = (b) => {
      let B = SCENE_OF.get(b);
      if (!B || B.at !== b.scene) { B = { scene: R.graphScene(b.scene), x: b.x, y: b.y, at: b.scene }; SCENE_OF.set(b, B); }
      if (!A.scene || !B.scene) return null;
      let best = A.scene === B.scene && !upDrop(A.scene, A, B, lit) ? { n: -1, c: walkCost(A.scene, A, B) + toll(A.scene, A, B, shut) } : null;
      for (const [n, k] of pointWalks(B.scene, B)) {
        if (upDrop(B.scene, N.nodes[n], B, lit)) continue;
        const c = cost[n] + k + (cost[n] + k < Infinity ? toll(B.scene, N.nodes[n], B, shut) : 0);
        if (c < Infinity && (!best || c < best.c)) best = { n, c };
      }
      return best && { ...best, B };
    };
    return {
      len: (b) => { const e = end(b); return e ? e.c : null; },
      way(b) {
        const e = end(b);
        if (!e) return null;
        const chain = [];
        for (let n = e.n; n >= 0; n = prev[n]) chain.unshift(n);
        const runs = [[a]], rides = [], stops = [];
        let last = { scene: A.scene, p: a };
        const door = (p) => ({ x: p.x, y: p.y, door: true });
        const walkTo = (scene, p, node) => {
          if (shut && shut.size) stops.push(...through(scene, last.p, p, shut));
          // No way through the room's drawing: dotted, as the Map doesn't show it (the drawing has a gap,
          // the scene isn't drawn), but a step to a point just off it.
          const w = inside(scene, last.p, p), run = runs[runs.length - 1];
          if (!w && (apart(last.p, p) > reach(scene) || (room(scene) && apart(last.p, p) > 4))) { rides.push([last.p, p]); runs.push([p]); return; }
          if (w) run.push(...w.pts);
          run.push(node && w ? door(p) : p);
        };
        chain.forEach((n, k) => {
          const me = N.nodes[n], next = N.nodes[chain[k + 1]];
          if (me.scene === last.scene) walkTo(me.scene, me, { other: next && next.scene !== me.scene ? next.scene : null });
          else {
            const hop = (N.out[prev[n]] || []).concat(hops.get(prev[n]) || []).find(([m]) => m === n), ride = hop && hop[2];
            if (ride) { rides.push([last.p, me]); runs.push([me]); } else runs[runs.length - 1].push(door(me));
          }
          last = { scene: me.scene, p: me };
        });
        walkTo(e.B.scene, b);
        const scenes = [A.scene, ...chain.map((n) => N.nodes[n].scene), e.B.scene].filter((s, i, l) => s !== l[i - 1]);
        const grids = scenes.map(room).filter(Boolean);
        return { runs: runs.map((r) => pull(tidy(undoor(r, grids)), grids)).filter((r) => r.some((p) => apart(p, r[0]) > 0.5)), rides, len: e.c, scenes, stops };
      },
    };
  }
  /* A door's point off the drawing (the game places some in the rock beside the doorway, Scourer's
     Fort's): left out when the way past it, from the point before to the one after, leaves the
     drawing less than going out to it and back; kept when it's the doorway (Bellhart's, in a gap
     of the wall the straight line would cross the rock beside). Then without the mark. */
  // How much of a straight line is off the drawing of the grids (its half-px steps there).
  function offDrawing(p, q, grids) {
    const L = apart(p, q), n = Math.ceil(L * 2);
    let k = 0;
    for (let i = 1; i < n; i++) {
      const f = i / n, x = p.x + (q.x - p.x) * f, y = p.y + (q.y - p.y) * f;
      if (!grids.some((g) => { const cx = Math.floor(x / g.C) - g.cx, cy = Math.floor(y / g.C) - g.cy; return cx >= 0 && cy >= 0 && cx < g.cw && cy < g.ch && g.dear[cy * g.cw + cx] > 0; })) k++;
    }
    return k;
  }
  function undoor(run, grids) {
    const out = (p, q) => offDrawing(p, q, grids);
    const keep = [];
    run.forEach((p, i) => {
      const a = keep[keep.length - 1], b = run[i + 1];
      if (p.door && a && b && out(a, b) < out(a, p) + out(p, b)) return;
      keep.push(p.door ? { x: p.x, y: p.y } : p);
    });
    return keep;
  }
  // A run without points on top of each other (its first and last kept as given).
  function tidy(run) {
    const out = [];
    run.forEach((p, i) => { if (!out.length || apart(p, out[out.length - 1]) > 0.5 || i === run.length - 1) out.push(p); });
    if (out.length > 2 && apart(out[out.length - 1], out[out.length - 2]) <= 0.5) out.splice(out.length - 2, 1);
    return out;
  }

  /* A run pulled taut: each point between its first and last left out where the straight line past
     it keeps inside the rooms (the grids of the way's scenes) and crosses no more of the lines the Map
     draws than the stretch it stands for (a doorway's two sides the game sets apart across a line, an
     edge the terrain crosses), at least PULL cells from a wall but near its ends. So a way doesn't
     swerve to touch a door's own point, wherever the game puts it, nor keep the grid's steps. */
  const PULL = 2;
  function pull(run, grids) {
    if (run.length < 3 || !grids.length) return run;
    // What the map is at a point, the best of the grids: 0 out, 1 a drawn line, 2 inside by a wall, 3 inside.
    const kind = (p) => {
      let k = 0;
      for (const g of grids) {
        const x = Math.floor(p.x / g.C) - g.cx, y = Math.floor(p.y / g.C) - g.cy;
        if (x < 0 || y < 0 || x >= g.cw || y >= g.ch) continue;
        const d = g.dear[y * g.cw + x];
        k = Math.max(k, !d ? 0 : d >= EDGE ? 1 : d > 1 + WALL / PULL ? 2 : 3);
        if (k === 3) break;
      }
      return k;
    };
    // Where a straight line crosses the lines the Map draws (null: it leaves the rooms, or, strict,
    // comes near a wall but at its ends): the first point of each crossing.
    const lines = (p, q, strict) => {
      const L = apart(p, q), n = Math.ceil(L * 2), at = [];
      let on = 0;
      for (let k = 1; k < n; k++) {
        const f = k / n, pt = { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f }, c = kind(pt);
        if (!c || (strict && c === 2 && Math.min(f, 1 - f) * L >= 3)) return null;
        if (c === 1 && !on) at.push(pt);
        on = c === 1 ? on + 1 : 0;
        // Along a line rather than across it: the way would be drawn on the wall.
        if (on * L / n > SLIDE) return null;
      }
      return at;
    };
    // Twice: away from the walls first, then inside at all (a narrow doorway's own point, left by the
    // first). A shortcut crosses a line only where the stretch it stands for crossed one (within
    // CROSS px: the same doorway), never a wall of its own.
    const CROSS = 3, SLIDE = 4;
    const taut = (pts, strict) => {
      const seg = pts.slice(1).map((q, k) => lines(pts[k], q, false) || []);
      const out = [pts[0]];
      let i = 0;
      while (i < pts.length - 1) {
        let j = i + 1;
        for (;;) {
          if (j + 1 >= pts.length) break;
          const c = lines(pts[i], pts[j + 1], strict), was = seg.slice(i, j + 1).flat();
          if (c === null || !c.every((x) => was.some((y) => apart(x, y) <= CROSS))) break;
          j++;
        }
        out.push(pts[j]);
        i = j;
      }
      return out;
    };
    return taut(taut(despike(run, grids), true), false);
  }
  /* A run without its spikes: a point where it turns back (under SPIKE degrees) between two short legs
     (under SPIKED px each) is a doorway's two sides the game sets the other way round from the drawing
     (Greymoor_04's to Greymoor_03), not a way: left out, its first and last points kept. So is a
     point under NOTCH px off the line between its neighbours (a notch, not a turn). */
  const SPIKE = 60, SPIKED = 15, NOTCH = 3;
  // A point is left out only where the line without it stays on the drawing as much (a doorway's turn is kept).
  function despike(run, grids) {
    const out = run.slice(), worse = (a, b, c) => !!grids && offDrawing(a, c, grids) > offDrawing(a, b, grids) + offDrawing(b, c, grids);
    for (let k = 1; k < out.length - 1;) {
      const a = out[k - 1], b = out[k], c = out[k + 1], ab = apart(a, b), bc = apart(b, c);
      const cos = ab && bc ? ((a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y)) / (ab * bc) : 1;
      const ac = apart(a, c), off = ac ? Math.abs((c.x - a.x) * (a.y - b.y) - (a.x - b.x) * (c.y - a.y)) / ac : ab;
      if (((ab < SPIKED && bc < SPIKED && cos > Math.cos((SPIKE * Math.PI) / 180)) || (off < NOTCH && cos < 0)) && !worse(a, b, c)) { out.splice(k, 1); k = Math.max(1, k - 1); } else k++;
    }
    return out;
  }

  /* ── Drawing ── */
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  // Straight through the points, each corner rounded by up to 3 px (half its shorter side at most).
  function svg(points) {
    const p = (points || []).filter(Boolean);
    if (p.length < 2) return '';
    let d = `M${f1(p[0].x)},${f1(p[0].y)}`;
    for (let i = 1; i < p.length - 1; i++) {
      const a = p[i - 1], b = p[i], c = p[i + 1], ab = apart(a, b), bc = apart(b, c), r = Math.min(3, ab / 2, bc / 2);
      if (r < 0.2) { d += ` L${f1(b.x)},${f1(b.y)}`; continue; }
      const s = { x: b.x + (a.x - b.x) * r / ab, y: b.y + (a.y - b.y) * r / ab }, e = { x: b.x + (c.x - b.x) * r / bc, y: b.y + (c.y - b.y) * r / bc };
      d += ` L${f1(s.x)},${f1(s.y)} Q${f1(b.x)},${f1(b.y)} ${f1(e.x)},${f1(e.y)}`;
    }
    const z = p[p.length - 1];
    return d + ` L${f1(z.x)},${f1(z.y)}`;
  }

  /* Every room's walks between its nodes, for tools/gen-shapes.js: scene → [its nodes' points as
     ptKey gives them, joined by ' '; the costs of each pair (i < j, in order), whole map px in base 36
     joined by '.', '-' for none: a wall between them]. */
  function walks() {
    const N = net(), out = {};
    for (const [scene, list] of [...N.byScene].sort(([a], [b]) => (a < b ? -1 : 1))) {
      if (list.length < 2) continue;
      const cs = [];
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const c = walkCost(scene, N.nodes[list[i]], N.nodes[list[j]], true); cs.push(c === Infinity ? '-' : Math.round(c).toString(36)); }
      out[scene] = [list.map((n) => ptKey(N.nodes[n])).join(' '), cs.join('.')];
    }
    return out;
  }

  /* ── What's nearest ── */
  /* How far things are from Hornet, for the lists that go by it: as from().len, without the rooms'
     shapes (js/shapes.js is loaded only for a way): between doors by js/walks.js, from her point and
     to a thing's in a straight line, and nothing of what's shut. farFrom(g) → null (nowhere to go
     from) or (scene, p) → map px, null with no way; p: the thing's point, or none: the room's
     nearest door. Kept for the last game asked. */
  let LIGHT = null, nearMemo = { k: '', f: null };
  function lightWalks() {
    if (LIGHT) return LIGHT;
    const N = net(), T = WT();
    LIGHT = N.nodes.map(() => []);
    for (const [scene, list] of N.byScene) {
      const row = T[scene], cs = row && row[0] === list.map((n) => ptKey(N.nodes[n])).join(' ') ? row[1].split('.') : null;
      let k = 0;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j], v = cs && cs[k++], f = fixed(scene, N.nodes[a], N.nodes[b]);
        if (f === false || (v === '-' && !f)) continue;
        const c = v && v !== '-' ? parseInt(v, 36) : apart(N.nodes[a], N.nodes[b]);
        LIGHT[a].push([b, c]);
        LIGHT[b].push([a, c]);
      }
    }
    return LIGHT;
  }
  let lastGame = null;   // [the game, how it stood, its answer]: asked once a mark, answered without working its key out
  function farFrom(g) {
    if (!g) return null;
    const n = [JSON.stringify(g.bench), (g.lit || []).length, (g.arts || []).length, (g.quests || []).length].join();
    if (lastGame && lastGame[0] === g && lastGame[1] === n) return lastGame[2];
    const f = farOf(g);
    lastGame = [g, n, f];
    return f;
  }
  function farOf(g) {
    const from = g && R.sceneIn(g), at = from && (R.restPoint(g, R.pinsOn(g)) || R.roomOf(from)), scene = from && R.graphScene(from);
    if (!scene || !G[scene]) return null;
    const lit = R.litOf(g), off = R.mapView(g).off, k = [scene, at ? at.x + ',' + at.y : '', lit.join(), [...(off || [])].join()].join('|');
    if (nearMemo.k === k) return nearMemo.f;
    const N = net(), straight = (n) => (at ? apart(at, N.nodes[n]) : 0);
    const go = (start, seeds) => spread(start, seeds, lit, off, lightWalks()).cost, nodesOf = (sc) => N.byScene.get(sc) || [];
    let cost = go(scene, nodesOf(scene).filter((n) => !at || !upDrop(scene, at, N.nodes[n], lit)).map((n) => [n, straight(n)]));
    /* In a room the Map draws nowhere, or not in this game (Act 3's waking, Tut_05; the last shore), nothing
       leads out of it on the map: from the first rooms its doors lead to that do. */
    const out = (c) => c.some((x, n) => x < Infinity && N.nodes[n].scene !== scene);
    if (!out(cost)) {
      for (const [sc] of [...R.walk(from, lit)].sort((a, b) => a[1].steps - b[1].steps)) {
        const c = sc === scene ? cost : go(sc, nodesOf(sc).map((n) => [n, 0]));
        if (c.some((x, n) => x < Infinity && N.nodes[n].scene !== sc)) { cost = c; break; }
      }
    }
    const f = (to, p) => {
      const s = R.graphScene(to), pt = p && Number.isFinite(p.x) ? p : null;
      if (!s) return null;
      let best = s === scene && !(pt && at && upDrop(s, at, pt, lit)) ? (pt && at ? apart(at, pt) : 0) : Infinity;
      for (const n of N.byScene.get(s) || []) if (!pt || !upDrop(s, N.nodes[n], pt, lit)) best = Math.min(best, cost[n] + (pt ? apart(pt, N.nodes[n]) : 0));
      return best < Infinity ? best : null;
    };
    nearMemo = { k, f };
    return f;
  }

  // The room drawn at a point: the graph's scenes with a shape, the one whose cell is open there, else the nearest open cell.
  function sceneAt(p, off) {
    let best = null;
    for (const scene of Object.keys(G)) {
      if (isOff(scene, off)) continue;
      const g = room(scene), b = g && box(scene);
      if (!g || p.x < b[0] - 30 || p.y < b[1] - 30 || p.x > b[0] + b[2] + 30 || p.y > b[1] + b[3] + 30) continue;
      const i = snap(g, p);
      if (i < 0) continue;
      const d = apart(p, cellPt(g, i));
      if (!best || d < best.d) best = { scene, d };
    }
    return best && { scene: best.scene, x: p.x, y: p.y };
  }

  // After js/way-fixes.js changes (the audit), the walks are worked out again.
  function mended() { WALKS = null; LIGHT = null; nearMemo = { k: '', f: null }; lastGame = null; costs.clear(); POINTS.clear(); BY_POINT = new WeakMap(); }

  SS.paths = { DROPS, FAR, RIDE, ready, from, farFrom, svg, room, inside, sceneAt, walks, zoneAt, floors: () => Object.fromEntries([...FLOORS].sort(([a], [b]) => (a < b ? -1 : 1))), SHUT, doorName, mended, boxes: () => Object.fromEntries([...BOXES].sort(([a], [b]) => (a < b ? -1 : 1))), net: () => net() };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.paths;
})();
