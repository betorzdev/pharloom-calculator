/* js/route.js: the Map's route to 100% (design/151-route-study.md): the order of its stops. Pure:
   no DOM and no language; js/app-map.js picks the stops (the marks of the 100% open now, and the
   first step of what waits) and draws the ways js/paths.js finds between them.
     order(start, stops, dist)  the stops from Hornet's place: the nearest first (greedy), then
                                Or-opt within BUDGET ms (a run of 1 to 3 stops moved elsewhere, never
                                reversed: a drop goes one way), each stop at the place of its own that
                                costs least where it stands. start and a place: { scene, x, y } (x, y
                                on the map); stops: [{ id, places: [{ key, scene, x, y }] }];
                                dist(a, b): how far, null with no way. → { legs: [{ stop, place }],
                                none: [stop] } (none: no way there)
     nearest(start, stops, dist)  → { stops, cut }: a long group's MOST nearest to where she is (cut: how
                                many there are a way to, 0 when none is left out); those with no way stay in
     distances(lit, off, shut)  dist by js/paths.js (off: the pieces the game's map takes off, js/rooms.js mapView; shut: what the save has shut, js/paths.js from) (the way Hornet walks, in the map's pixels, a ride
                                a fixed cost), and from(a), the ways from a place, kept for each place */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const P = SS.paths || require('./paths.js');
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  const NEXT = 5;   // the stops drawn with their marks (design/151, 3 A); the rest a faint thread
  const BUDGET = 200;   // ms Or-opt may take
  const GAIN = 20;   // map px a move has to save to be made (less is churn: a room's width is 50 to 300)
  const NONE = 1e9;
  const MOST = 40;   // stops of a route (326 rosary caches and walls took 1.8 s on a desktop, and no one follows them)

  function distances(lit, off, shut) {
    const froms = new Map(), byPlace = new WeakMap();
    const from = (a) => {
      if (byPlace.has(a)) return byPlace.get(a);
      const k = `${a.scene}|${a.x},${a.y}`;
      if (!froms.has(k)) froms.set(k, P.from(a, lit, off, shut));
      byPlace.set(a, froms.get(k));
      return froms.get(k);
    };
    const dist = (a, b) => from(a).len(b);
    return { from, dist };
  }

  function nearest(start, stops, dist, most = MOST) {
    const far = new Map(stops.map((s) => [s, Math.min(...s.places.map((p) => dist(start, p) ?? NONE))]));
    const some = stops.filter((s) => far.get(s) < NONE);
    if (some.length <= most) return { stops, cut: 0 };
    const kept = new Set([...some].sort((a, b) => far.get(a) - far.get(b)).slice(0, most));
    return { stops: stops.filter((s) => kept.has(s) || far.get(s) >= NONE), cut: some.length };
  }

  function order(start, stops, dist, budget = BUDGET) {
    const c = (a, b) => { const d = dist(a, b); return d == null ? NONE : d; };
    const none = [], left = new Set();
    for (const s of stops) {
      const places = s.places.filter((p) => dist(start, p) != null);
      if (places.length) left.add({ ...s, places }); else none.push(s);
    }
    // Greedy: the nearest stop (its nearest place) from where the last one left her.
    const r = [];
    let at = start;
    while (left.size) {
      let best = null;
      for (const s of left) for (const p of s.places) { const d = c(at, p); if (!best || d < best.d) best = { s, p, d }; }
      left.delete(best.s);
      r.push({ stop: best.s, place: best.p });
      at = best.p;
    }
    const sc = (i) => (i < 0 ? start : r[i].place);
    const t0 = now();
    let better = true;
    while (better && now() - t0 < budget) {
      better = false;
      for (let len = 1; len <= 3; len++) {
        for (let i = 0; i + len <= r.length; i++) {
          const a = sc(i - 1), b = r[i].place, e = r[i + len - 1].place, n = i + len < r.length ? r[i + len].place : null;
          const gain = c(a, b) + (n ? c(e, n) - c(a, n) : 0);
          let bj = -2, bd = 0;
          for (let j = -1; j < r.length; j++) {
            if (j >= i - 1 && j < i + len) continue;
            const x = sc(j), y = j + 1 < r.length ? r[j + 1].place : null;
            const d = c(x, b) + (y ? c(e, y) - c(x, y) : 0) - gain;
            if (d < bd - GAIN) { bd = d; bj = j; }
          }
          if (bj > -2) { const run = r.splice(i, len); r.splice(bj > i ? bj - len + 1 : bj + 1, 0, ...run); better = true; }
        }
      }
      // Each stop of several places at the one that costs least between its neighbours.
      for (let i = 0; i < r.length; i++) {
        const { stop } = r[i];
        if (stop.places.length < 2) continue;
        const a = sc(i - 1), n = i + 1 < r.length ? r[i + 1].place : null;
        const cost = (p) => c(a, p) + (n ? c(p, n) : 0);
        const p = stop.places.reduce((x, y) => (cost(y) < cost(x) ? y : x));
        if (cost(p) < cost(r[i].place) - GAIN) { r[i] = { stop, place: p }; better = true; }
      }
    }
    return { legs: r, none };
  }

  SS.route = { nearest, MOST, NEXT, BUDGET, distances, order };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.route;
})();
