/* js/route.js: the Map's route to 100% (design/151-route-study.md), its order and its way. Pure:
   no DOM and no language; js/app-map.js picks the stops (the marks of the 100% open now, and the
   first step of what waits) and draws what this returns.
     order(start, stops, dist)  the stops from Hornet's scene: the nearest first (greedy), then
                                Or-opt within BUDGET ms (a run of 1 to 3 stops moved elsewhere, never
                                reversed: a drop goes one way), each stop at the place of its own that
                                costs least where it stands. stops: [{ id, places: [{ key, scene }] }];
                                dist(a, b): rooms from scene a to scene b (js/rooms.js steps), null with
                                no way. → { legs: [{ stop, place }], none: [stop] } (none: no way there)
     distances(lit)             dist and the walks behind it, one walk per scene, for order and ways
     ways(from, to, path)       the thread of one leg, from a point to a point through the scenes of
                                path (js/rooms.js path): each step at the door it takes (js/doors.js:
                                the way out of one room and the way into the next), else the middle of
                                the edge the two rooms share. A ride (a Bellway or Ventrica station's,
                                the sea's) or a way between rooms the map draws apart (the caravan
                                carried, a door whose two sides are far apart, or one side's door
                                further than its room is wide) breaks the thread:
                                → { runs: [[{ x, y }]], rides: [[a, b]] }, a ride drawn from a to b
     curve(points)              an SVG path through the points (Catmull-Rom as cubic Béziers)
   Rooms are the cost, one per door or ride, as js/rooms.js walk counts them. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const R = SS.rooms || require('./rooms.js');
  const M = SS.map || require('./map.js');
  const G = SS.graph || require('./graph.js');
  const DOORS = SS.doors || (typeof require === 'function' ? require('./doors.js') : {});
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const lower = (s) => String(s || '').toLowerCase();

  const NEXT = 5;   // the stops drawn with their marks (design/151, 3 A); the rest a faint thread
  const BUDGET = 200;   // ms Or-opt may take
  const FAR = 15;   // map px between a door's two sides past which it's a ride, not a doorway
  const NONE = 1e6;

  function distances(lit) {
    const walks = new Map();
    const from = (scene) => {
      const g = R.graphScene(scene);
      if (!walks.has(g)) walks.set(g, R.walk(g, lit));
      return walks.get(g);
    };
    const dist = (a, b) => { const t = from(a).get(R.graphScene(b)); return t ? t.steps : null; };
    return { from, dist };
  }

  function order(start, stops, dist, budget = BUDGET) {
    const c = (a, b) => { const d = dist(a, b); return d == null ? NONE : d; };
    const none = [], left = new Set();
    for (const s of stops) {
      const places = s.places.filter((p) => dist(start, p.scene) != null);
      if (places.length) left.add({ ...s, places }); else none.push(s);
    }
    // Greedy: the nearest stop (its nearest place) from where the last one left her.
    const r = [];
    let at = start;
    while (left.size) {
      let best = null;
      for (const s of left) for (const p of s.places) { const d = c(at, p.scene); if (!best || d < best.d) best = { s, p, d }; }
      left.delete(best.s);
      r.push({ stop: best.s, place: best.p });
      at = best.p.scene;
    }
    const sc = (i) => (i < 0 ? start : r[i].place.scene);
    const t0 = now();
    let better = true;
    while (better && now() - t0 < budget) {
      better = false;
      for (let len = 1; len <= 3; len++) {
        for (let i = 0; i + len <= r.length; i++) {
          const a = sc(i - 1), b = r[i].place.scene, e = r[i + len - 1].place.scene, n = i + len < r.length ? r[i + len].place.scene : null;
          const gain = c(a, b) + (n ? c(e, n) - c(a, n) : 0);
          let bj = -2, bd = 0;
          for (let j = -1; j < r.length; j++) {
            if (j >= i - 1 && j < i + len) continue;
            const x = sc(j), y = j + 1 < r.length ? r[j + 1].place.scene : null;
            const d = c(x, b) + (y ? c(e, y) - c(x, y) : 0) - gain;
            if (d < bd - 1e-9) { bd = d; bj = j; }
          }
          if (bj > -2) { const run = r.splice(i, len); r.splice(bj > i ? bj - len + 1 : bj + 1, 0, ...run); better = true; }
        }
      }
      // Each stop of several places at the one that costs least between its neighbours.
      for (let i = 0; i < r.length; i++) {
        const { stop } = r[i];
        if (stop.places.length < 2) continue;
        const a = sc(i - 1), n = i + 1 < r.length ? r[i + 1].place.scene : null;
        const cost = (p) => c(a, p.scene) + (n ? c(p.scene, n) : 0);
        const p = stop.places.reduce((x, y) => (cost(y) < cost(x) ? y : x));
        if (cost(p) < cost(r[i].place)) { r[i] = { stop, place: p }; better = true; }
      }
    }
    return { legs: r, none };
  }

  /* ── The way drawn ── */
  const box = (scene) => { const r = R.roomOf(scene); return r ? M.ROOMS[r.scene] : null; };
  // The middle of the edge two rooms' boxes share (null: they don't touch).
  function edge(a, b) {
    const A = box(a), B = box(b);
    if (!A || !B) return null;
    const x0 = Math.max(A[0], B[0]), x1 = Math.min(A[0] + A[2], B[0] + B[2]), y0 = Math.max(A[1], B[1]), y1 = Math.min(A[1] + A[3], B[1] + B[3]);
    return x0 - x1 > 4 || y0 - y1 > 4 ? null : { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  }
  const nearest = (pts, p) => {
    let best = null;
    for (const [x, y] of pts || []) { const d = Math.hypot(x - p.x, y - p.y); if (!best || d < best.d) best = { x, y, d }; }
    return best && { x: best.x, y: best.y };
  };
  // A station's pin, else its room's middle.
  function stationAt(scene) {
    const p = M.PINS.find((x) => (x[0] === 'bellway' || x[0] === 'ventrica') && R.graphScene(x[3]) === scene);
    if (p) return { x: p[1], y: p[2] };
    const r = R.roomOf(scene);
    return r && { x: r.x, y: r.y };
  }
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // The furthest a walk through a scene can go on the map: its room's diagonal, and a little (a
  // scene the map has no room for: none).
  const reach = (scene) => { const b = box(scene); return (b ? Math.hypot(b[2], b[3]) : 0) + 20; };
  const within = (p, scene) => { const b = box(scene); return !!b && p.x >= b[0] - 10 && p.x <= b[0] + b[2] + 10 && p.y >= b[1] - 10 && p.y <= b[1] + b[3] + 10; };
  function ways(from, to, path) {
    const runs = [[from]], rides = [];
    let last = from;
    const ride = (a, b) => {
      if (a) runs[runs.length - 1].push(a);
      if (!b) return;
      rides.push([a || last, b]);
      runs.push([b]);
      last = b;
    };
    for (let i = 1; i < (path || []).length; i++) {
      const a = path[i - 1], b = path[i];
      if (!(G[a] || []).includes(b)) { ride(stationAt(a), stationAt(b)); continue; }
      let out = nearest(DOORS[lower(a) + '>' + lower(b)], last), into = nearest(DOORS[lower(b) + '>' + lower(a)], out || last);
      const mid = !out && !into ? edge(a, b) : null;
      /* The two sides of a doorway far apart: the map draws the rooms elsewhere than the scenes meet
         (Abyss_09, the long shaft, has its door to Dock_06_Church at its top, the church drawn by its
         foot). One side drawn inside the other's room is where to cross; else it's a ride. */
      if (out && into && apart(out, into) > FAR) {
        if (within(into, a)) out = null; else if (within(out, b)) into = null;
      }
      if (out && into ? apart(out, into) > FAR : !out && !into && !mid) { ride(out || stationAt(a), into || stationAt(b)); continue; }
      const pts = [out, into && (!out || apart(out, into) > 2) ? into : null, mid].filter(Boolean);
      // A door of one side only, far past the room it's walked from (a scene the map doesn't
      // draw, the caravan's, the way down to the sea): carried there, not walked.
      if (pts.length && apart(last, pts[0]) > reach(a)) ride(null, pts.shift());
      for (const p of pts) runs[runs.length - 1].push(p);
      if (pts.length) last = pts[pts.length - 1];
    }
    const end = (path || [])[path.length - 1];
    if (end && apart(last, to) > reach(end)) ride(null, to);
    else runs[runs.length - 1].push(to);
    return { runs: runs.filter((r) => r.length > 1), rides };
  }

  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  function curve(points) {
    const p = (points || []).filter(Boolean).filter((x, i, a) => !i || apart(x, a[i - 1]) > 0.5);
    if (p.length < 2) return '';
    let d = `M${f1(p[0].x)},${f1(p[0].y)}`;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += ` C${f1(b.x + (c.x - a.x) / 6)},${f1(b.y + (c.y - a.y) / 6)} ${f1(c.x - (e.x - b.x) / 6)},${f1(c.y - (e.y - b.y) / 6)} ${f1(c.x)},${f1(c.y)}`;
    }
    return d;
  }

  SS.route = { NEXT, BUDGET, FAR, distances, order, ways, curve };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.route;
})();
