/* test/route.test.js: the Map's route to 100% (js/route.js, design/151-route-study.md). The doors
   it threads through (js/doors.js, tools/extract-graph.py) are the graph's ways and on the map;
   Or-opt never makes greedy's order longer, every stop goes once and one with no way waits; a leg's
   thread starts and ends where it's asked to and breaks at a station's ride. */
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

// A dozen scenes the map draws, by a fixed stride: the same each run.
const scenes = Object.keys(M.ROOMS).filter((s) => R.graphScene(s)).filter((s, i) => i % 23 === 0).slice(0, 30);
const start = 'Tut_01';

test('Or-opt never makes the order longer than greedy, and every stop goes once', () => {
  const { dist } = RT.distances([]);
  const cost = (legs) => legs.reduce((n, l, i) => n + dist(i ? legs[i - 1].place.scene : start, l.place.scene), 0);
  const stops = scenes.map((s, i) => ({ id: 's' + i, places: [{ key: 'k' + i, scene: s }] }));
  const greedy = RT.order(start, stops, dist, 0), better = RT.order(start, stops, dist);
  assert.ok(cost(better.legs) <= cost(greedy.legs), `${cost(better.legs)} rooms after Or-opt, ${cost(greedy.legs)} greedy`);
  for (const r of [greedy, better]) {
    assert.equal(r.legs.length + r.none.length, stops.length);
    assert.equal(new Set(r.legs.map((l) => l.stop.id)).size, r.legs.length);
  }
});

test('a stop with no way there waits, and one of two places goes where it costs least', () => {
  const { dist } = RT.distances([]);
  const far = Object.keys(M.ROOMS).find((s) => R.graphScene(s) && dist(start, s) == null);
  assert.ok(far, 'some room has no way from the start with nothing lit');
  const near = Object.keys(M.ROOMS).find((s) => R.graphScene(s) && dist(start, s) === 1);
  const r = RT.order(start, [{ id: 'x', places: [{ key: 'a', scene: far }] }, { id: 'y', places: [{ key: 'b', scene: scenes[5] }, { key: 'c', scene: near }] }], dist);
  assert.deepEqual(r.none.map((s) => s.id), ['x']);
  assert.equal(r.legs[0].place.key, 'c');
});

test('a leg\'s thread runs from its start to its end through the doors, and a ride breaks it', () => {
  const { from } = RT.distances([]);
  let checked = 0;
  for (const s of scenes) {
    const path = R.path(start, s, [], from(start));
    if (!path || path.length < 3) continue;
    const a = R.roomOf(start), b = R.roomOf(s);
    const w = RT.ways({ x: a.x, y: a.y }, { x: b.x, y: b.y }, path);
    const pts = w.runs.flat();
    assert.ok(pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)), `${s}: every point is a number`);
    assert.deepEqual(w.runs[0][0], { x: a.x, y: a.y });
    assert.deepEqual(w.rides.length && w.rides.at(-1)[1].x === b.x ? w.rides.at(-1)[1] : w.runs.at(-1).at(-1), { x: b.x, y: b.y });
    assert.ok(RT.curve(w.runs[0]).startsWith('M'), 'a path');
    checked++;
  }
  assert.ok(checked > 5, `${checked} legs`);
  // Two Bellway stations, ridden: the thread stops at one and starts again at the other.
  const bells = [...new Set(M.PINS.filter((p) => p[0] === 'bellway').map((p) => R.graphScene(p[3])).filter(Boolean))];
  const [p, q] = bells.slice(0, 2).map((b) => R.roomOf(b));
  const w = RT.ways({ x: p.x, y: p.y }, { x: q.x, y: q.y }, [bells[0], bells[1]]);
  assert.equal(w.rides.length, 1);
  assert.equal(w.runs.length, 2);
});
