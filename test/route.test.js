/* test/route.test.js: the Map's route to 100% (js/route.js, design/151-route-study.md). The doors
   it threads through (js/doors.js, tools/extract-graph.py) are the graph's ways and on the map;
   Or-opt never makes greedy's order longer, every stop goes once and one with no way waits (the ways
   themselves: test/paths.test.js). */
'use strict';
const test = require('node:test');
const assert = require('node:assert');

const M = require('../js/map.js');
const G = require('../js/graph.js');
const R = require('../js/rooms.js');
const D = require('../js/doors.js');
const RT = require('../js/route.js');

test('every door is one of the graph\'s ways, on the map, and most ways have one', () => {
  const ways = new Set(Object.entries(G).flatMap(([a, bs]) => bs.map((b) => (a + '>' + b).toLowerCase())));
  const keys = Object.keys(D);
  assert.ok(keys.length > 1000, `${keys.length} ways with a door`);
  for (const k of keys) {
    assert.ok(ways.has(k), `${k} is a way of js/graph.js`);
    for (const [x, y] of D[k]) assert.ok(x >= 0 && y >= 0 && x <= M.W && y <= M.H, `${k}: ${x},${y} is on the map`);
  }
  // The study's figure (87% on 21-Dec-2026): a patch that loses most doors would show here.
  assert.ok(keys.length / ways.size > 0.8, `${keys.length} of ${ways.size} ways have a door`);
});

// A dozen scenes the map draws, by a fixed stride: the same each run; a place at each room's middle.
require('../js/shapes.js');
const place = (s) => { const r = R.roomOf(s); return { scene: s, x: r.x, y: r.y }; };
const scenes = Object.keys(M.ROOMS).filter((s) => R.graphScene(s)).filter((s, i) => i % 23 === 0).slice(0, 30);
const start = place('Tut_01');

test('Or-opt never makes the order longer than greedy, and every stop goes once', () => {
  const { dist } = RT.distances([]);
  // A leg with no way (a drop goes one way) counts as order() counts it.
  const cost = (legs) => legs.reduce((n, l, i) => n + (dist(i ? legs[i - 1].place : start, l.place) ?? 1e9), 0);
  const stops = scenes.map((s, i) => ({ id: 's' + i, places: [{ key: 'k' + i, ...place(s) }] }));
  const greedy = RT.order(start, stops, dist, 0), better = RT.order(start, stops, dist);
  assert.ok(cost(better.legs) <= cost(greedy.legs), `${cost(better.legs)} px after Or-opt, ${cost(greedy.legs)} greedy`);
  for (const r of [greedy, better]) {
    assert.equal(r.legs.length + r.none.length, stops.length);
    assert.equal(new Set(r.legs.map((l) => l.stop.id)).size, r.legs.length);
  }
});

test('a stop with no way there waits, and one of two places goes where it costs least', () => {
  const { dist } = RT.distances([]);
  const far = Object.keys(M.ROOMS).find((s) => R.graphScene(s) && dist(start, place(s)) == null);
  assert.ok(far, 'some room has no way from the start with nothing lit');
  const near = G.Tut_01.find((s) => R.roomOf(s));
  const r = RT.order(start, [{ id: 'x', places: [{ key: 'a', ...place(far) }] }, { id: 'y', places: [{ key: 'b', ...place(scenes[5]) }, { key: 'c', ...place(near) }] }], dist);
  assert.deepEqual(r.none.map((s) => s.id), ['x']);
  assert.equal(r.legs[0].place.key, 'c');
});
