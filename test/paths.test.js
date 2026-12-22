/* test/paths.test.js: the way finder (js/paths.js) and the rooms' shapes it walks (js/shapes.js,
   tools/gen-shapes.js). A way starts and ends where it's asked to, keeps inside the rooms the Map
   draws (a wall crossed is what this was made against: design/00-study.md §9), breaks at a ride,
   and is found fast enough for a click; the shapes are the generator's output as it stands. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const M = require('../js/map.js');
const G = require('../js/graph.js');
const R = require('../js/rooms.js');
require('../js/doors.js');
const S = require('../js/shapes.js');
const WK = require('../js/walks.js');
const P = require('../js/paths.js');

const scenes = Object.keys(G).filter((s) => P.room(s));
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// A point in a room, in one of its open cells, the same each run.
function pointIn(s) {
  const g = P.room(s);
  for (;;) {
    const i = Math.floor(rnd() * g.open.length);
    if (g.open[i]) return { scene: s, x: (g.cx + (i % g.cw) + 0.5) * g.C, y: (g.cy + Math.floor(i / g.cw) + 0.5) * g.C };
  }
}
// Every room's open cells on one grid: is a point of the map drawn (within a cell)?
const C = S.C, W = Math.ceil(M.W / C) + 2, H = Math.ceil(M.H / C) + 2, drawn = new Uint8Array(W * H);
for (const s of scenes) {
  const g = P.room(s);
  for (let i = 0; i < g.open.length; i++) if (g.open[i]) drawn[(g.cy + Math.floor(i / g.cw)) * W + g.cx + (i % g.cw)] = 1;
}
const isDrawn = (p) => {
  const x = Math.floor(p.x / C), y = Math.floor(p.y / C);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (drawn[(y + dy) * W + x + dx]) return true;
  return false;
};

test('every room the graph knows that the Map draws has a shape, and every one of its walks', () => {
  assert.ok(scenes.length > 450, `${scenes.length} rooms with a shape`);
  for (const [scene, [pts, cs]] of Object.entries(WK.walks)) {
    const n = pts.split(' ').length;
    assert.equal(cs.split('.').length, (n * (n - 1)) / 2, `${scene}: a cost for each pair of its ${n} nodes`);
  }
});

test('js/shapes.js is what tools/gen-shapes.js makes of the map as it stands', () => {
  const was = fs.readFileSync(path.join(__dirname, '..', 'js', 'shapes.js'), 'utf8');
  const { execFileSync } = require('child_process');
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'shapes-'));
  try {
    execFileSync('node', [path.join(__dirname, '..', 'tools', 'gen-shapes.js'), '--out', path.join(tmp, 'shapes.js')]);
    assert.ok(fs.readFileSync(path.join(tmp, 'shapes.js'), 'utf8') === was, 'npm run data: js/shapes.js is stale');
    assert.ok(fs.readFileSync(path.join(tmp, 'walks.js'), 'utf8') === fs.readFileSync(path.join(__dirname, '..', 'js', 'walks.js'), 'utf8'), 'npm run data: js/walks.js is stale');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('a way runs from its start to its end and keeps inside the rooms the Map draws', () => {
  let ways = 0, px = 0, off = 0;
  const t0 = Date.now();
  for (let k = 0; k < 40; k++) {
    const a = pointIn(scenes[Math.floor(rnd() * scenes.length)]), F = P.from(a, []);
    for (let j = 0; j < 5; j++) {
      const b = pointIn(scenes[Math.floor(rnd() * scenes.length)]), w = F.way(b);
      if (!w) { assert.equal(F.len(b), null); continue; }
      ways++;
      assert.ok(w.len >= 0 && w.len === F.len(b));
      // Its first run, or its first ride when it starts with one (a stretch its room's drawing has a gap in).
      const starts = [w.runs.length && w.runs[0][0], w.rides.length && w.rides[0][0]].filter(Boolean);
      assert.ok(starts.some((p) => p.x === a.x && p.y === a.y), 'it starts at a');
      const ends = [w.runs.length && w.runs.at(-1).at(-1), w.rides.length && w.rides.at(-1)[1]].filter(Boolean);
      assert.ok(ends.some((p) => p.x === b.x && p.y === b.y), 'it ends at b');
      for (const run of w.runs) {
        assert.ok(P.svg(run).startsWith('M'), 'an SVG path');
        for (let i = 1; i < run.length; i++) {
          const p = run[i - 1], q = run[i], L = Math.hypot(q.x - p.x, q.y - p.y);
          for (let s = 0; s <= L; s++) { px++; if (!isDrawn({ x: p.x + ((q.x - p.x) * s) / (L || 1), y: p.y + ((q.y - p.y) * s) / (L || 1) })) off++; }
        }
      }
    }
  }
  // Fewer than half of the pairs have no way with nothing lit (no station, no sea): a part of a room
  // the terrain closes off, a one-way drop. 152 of 200 on 22-Dec-2026.
  assert.ok(ways > 100, `${ways} ways found`);
  // 0.26% on 22-Dec-2026: a door the game places a little outside its room's drawing, crossed in a
  // short line (a stretch the drawing doesn't join, the Abyss's shaft, is dotted: a ride, not a run).
  assert.ok(off / px < 0.01, `${off} of ${px} px off the Map's rooms`);
  assert.ok((Date.now() - t0) / 40 < 150, `${Math.round((Date.now() - t0) / 40)} ms a start`);
});

test('a ride breaks the way: two Bellway stations, both open', () => {
  const bells = M.PINS.filter((p) => p[0] === 'bellway' && p[4]).slice(0, 2);
  assert.equal(bells.length, 2);
  const lit = bells.map((p) => 'bellway ' + p[3]);
  const [a, b] = bells.map((p) => ({ scene: R.graphScene(p[3]), x: p[1], y: p[2] }));
  const w = P.from(a, lit).way(b);
  assert.ok(w, 'a way');
  assert.equal(w.rides.length, 1, 'one ride');
  // The ride, and at each end the step between the pin and the floor under it, where the station is (Bellhart's 24 px).
  assert.ok(w.len < P.RIDE + 70, `${w.len}: the ride, and a step down from each pin at most`);
});

test('the Flea Caravan is no transport: no way goes from one of its stops to another through its Spa', () => {
  const lit = M.PINS.map((p) => p[0] + ' ' + p[3]), stops = ['Bone_10', 'Greymoor_08', 'Coral_Judge_Arena', 'Aqueduct_05'];
  for (const open of [[], lit]) for (const a of stops) {
    const F = P.from(pointIn(a), open), w = R.walk(a, open);
    assert.ok(w.has('Room_Caravan_Spa'), `${a}: the Spa itself is still reached`);
    for (const b of stops) if (b !== a) {
      const way = F.way(pointIn(b));
      assert.ok(!way || !way.scenes.includes('Room_Caravan_Spa'), `${a} to ${b}: ${way && way.scenes.join(' > ')}`);
      assert.ok(!(R.path(a, b, open, w) || []).includes('Room_Caravan_Spa'), `${a} to ${b}, in rooms`);
      if (open === lit) assert.ok(way, `${a} to ${b}: a way without the caravan`);
    }
  }
});

test('a point is in the room its game has: before Act 3 the Cradle stands, after it the fallen one', () => {
  const free = R.mapView(null).off, act3 = R.mapView({ act: 3, mapFlags: ['act3MapUpdated'], mapped: [], mappedRead: true }).off;
  const top = { x: 1370, y: 330 };   // the top of the Cogwork Core's shaft, under the Cradle: two rooms drawn on top of each other
  assert.equal(P.sceneAt(top, free).scene, 'Cog_09');
  assert.equal(P.sceneAt(top, act3).scene, 'Cog_09_Destroyed');
  // Standing, Cog_09 is a dead end: the Cradle is the lift's, from the foot of the Core. Fallen, it's straight up, by Silk Soar.
  const lit = [...M.PINS.map((p) => p[0] + ' ' + p[3]), 'soar'];
  const up = P.from(P.sceneAt(top, act3), lit, act3).way(P.sceneAt({ x: 1370, y: 240 }, act3));
  assert.deepEqual(up.scenes, ['Cog_09_Destroyed', 'Song_Tower_Destroyed', 'Cradle_01_Destroyed']);
  assert.equal(P.from(P.sceneAt(top, act3), [], act3).way(P.sceneAt({ x: 1370, y: 240 }, act3)), null, 'no way up without it');
  const lift = P.from(P.sceneAt(top, free), lit, free).way({ scene: 'Tube_Hub', x: 1420, y: 255 });
  assert.ok(lift.scenes.includes('Cog_Dancers') && lift.rides.length === 1, lift.scenes.join(' > '));
});

test('the Abyss: in by the bell alone, out by the climb till Spell Seeker, then by the mended bell', () => {
  const act3 = R.mapView({ act: 3, mapFlags: ['act3MapUpdated'], mapped: [], mappedRead: true }).off;
  const deep = P.sceneAt({ x: 1130, y: 1905 }, act3), docks = P.sceneAt({ x: 1400, y: 1590 }, act3);
  const game = (o) => ({ lit: [], arts: ['silk-soar'], quests: [], everbloom: false, ...o });
  const go = (a, b, g) => { const w = P.from(a, R.litOf(g), act3).way(b); return w && w.scenes; };
  const first = game({ arts: [] }), escape = game({}), shut = game({ quests: ['Black Thread Pt4 Return'] });
  const mended = game({ quests: ['Black Thread Pt4 Return'], everbloom: true });
  assert.ok(go(docks, deep, first).includes('Room_Diving_Bell_Abyss'));
  assert.ok(go(deep, docks, escape).includes('Abyss_09'));
  assert.equal(go(docks, deep, escape), null, 'the bell is gone, and the shaft is no way down');
  assert.equal(go(docks, deep, shut), null);
  assert.equal(go(deep, docks, shut), null, 'rubble in the shaft');
  for (const [a, b] of [[docks, deep], [deep, docks]]) {
    const s = go(a, b, mended);
    assert.ok(s.includes('Room_Diving_Bell_Abyss_Fixed') && !s.includes('Abyss_09'), s.join(' > '));
  }
  // The rooms counted agree (js/rooms.js walk), and a bell's room has one door, where its ride starts.
  const steps = (a, b, g) => R.steps(a, b, null, R.walk(a, R.litOf(g)));
  assert.equal(steps('Dock_04', 'Abyss_06', escape), null);
  assert.ok(steps('Abyss_06', 'Dock_04', escape) > 0 && steps('Dock_04', 'Abyss_06', mended) > 0);
  for (const s of new Set(R.ABYSS.flatMap(([, a, b]) => [a, b]))) assert.equal(G[s].length, 1, s);
});

test('a drop is a way down, and up only by what climbs it (js/paths.js DROPS)', () => {
  for (const [s, h, y] of P.DROPS) assert.ok(M.ROOMS[s] && G[s] && y > 0 && y < h, s);
  const mid = (s) => { const r = M.ROOMS[s]; return { scene: s, x: r[0] + r[2] / 2, y: r[1] + r[3] / 2 }; };
  const go = (a, b, lit) => { const w = P.from(mid(a), lit).way(mid(b)); return w && w.scenes.join(' > '); };
  // The Whispering Vaults to Bilewater: up it, nothing climbs, Silk Soar neither.
  assert.equal(go('Library_07', 'Shadow_20', []), 'Library_07 > Shadow_22 > Shadow_20');
  for (const lit of [[], ['soar'], R.everyLit()]) assert.ok(!go('Shadow_20', 'Library_07', lit).includes('Shadow_22'));
  // The shaft over Bone Bottom: up by the Wormways until Silk Soar.
  assert.equal(go('Crawl_01', 'Bonetown', []), 'Crawl_01 > Aspid_01 > Bonetown');
  assert.ok(go('Bonetown', 'Crawl_01', []).includes('Crawl_04'));
  assert.equal(go('Bonetown', 'Crawl_01', ['soar']), 'Bonetown > Aspid_01 > Crawl_01');
  assert.ok(R.litOf({ lit: [], arts: ['silk-soar'], quests: [] }).includes('soar'));
  assert.ok(!R.litOf({ lit: [], arts: [], quests: [] }).includes('soar'));
});

test('every piece the Map draws is some room the way finder walks (the Slab shaft\'s middle, Slab_03b, was none)', () => {
  const used = new Set(Object.keys(G).map((sc) => R.roomOf(sc)).filter(Boolean).map((r) => R.roomPiece(r.scene).toLowerCase()));
  // Drawn for no scene (tools/gen-shapes.js names them): the Fort's shell, a bridge, Act 3's Cog_11_Destroyed.
  const none = new Set(['bay_fort_16', 'bay_fort_edge', 'bay_fort_top_left', 'bay_fort_top_right', 'cog_11_destroyed', 'enclave_bridge_left']);
  assert.deepEqual(Object.keys(S.rooms).filter((k) => !used.has(k)), [], 'shapes kept for no room');
  const lost = M.PIECES.map((e) => R.roomPiece(e.s).toLowerCase()).filter((k) => !used.has(k) && !none.has(k));
  const named = (k) => [...used].some((u) => k.replace(/\s+/g, '').startsWith(u) || k.replace(/_destroyed/, '').startsWith(u));
  assert.deepEqual([...new Set(lost.filter((k) => !named(k)))], [], 'pieces whose room the generator can\'t find');
});

test('every door js/way-fixes.js names is still a door of its room', () => {
  const { FIXES } = require('../js/way-fixes.js'), D = require('../js/doors.js');
  const named = (scene) => new Set((G[scene] || []).flatMap((b) => {
    const pts = D[scene.toLowerCase() + '>' + b.toLowerCase()] || [];
    return pts.length > 1 ? pts.map(([x, y]) => `${b}@${Math.round(x)},${Math.round(y)}`) : [b];
  }));
  const stale = [];
  for (const kind of ['apart', 'joined']) for (const [scene, pairs] of Object.entries(FIXES[kind] || {})) {
    const doors = named(scene);
    for (const pair of pairs) for (const d of pair) if (!doors.has(d)) stale.push(`${kind} ${scene}: ${d}`);
  }
  for (const scene of Object.keys(FIXES.seen || {})) if (!G[scene]) stale.push(`seen ${scene}`);
  assert.deepEqual(stale, [], 'js/way-fixes.js names a door its room no longer has: look at the room again in the audit');
});

test('what a save has shut: gone round if there is a way, else the way says where it stops', () => {
  const SP = require('../js/spots.js'), lit = M.PINS.map((p) => p[0] + ' ' + p[3]);
  assert.ok(Object.keys(S.cuts).length > 100, `${Object.keys(S.cuts).length} scenes with something that parts them`);
  const pin = M.PINS.find((p) => p[0] === 'ventrica' && p[3] === 'Under_22'), a = { scene: 'Under_22', x: pin[1], y: pin[2] };
  const at = (key, scene) => ({ scene, x: SP.XY[key][0], y: SP.XY[key][1] });
  const go = (b, id, act) => P.from(a, lit, null, id && new Map([[id, { act, x: 0, y: 0 }]])).way(b);
  // The Underworks' one-way wall: round it by Whiteward; one she breaks, straight on.
  const wall = 'under_08|One Way Wall', b = at('extra:18', SP.EXTRAS[18][3]);
  const free = go(b), round = go(b, wall, 'shut'), broken = go(b, wall, 'break');
  assert.deepEqual([free.stops, round.stops], [[], []]);
  assert.ok(round.len > free.len && round.len < P.SHUT, 'the way round is longer');
  assert.deepEqual(broken.stops.map((s) => [s.id, s.open]), [[wall, true]]);
  assert.ok(broken.len > free.len && broken.len < round.len);
  // Bellway Peak's crystal wall, the only way to what's past it.
  const crystal = 'bellway_peak_02|One Way Wall Crystal (2)', past = go(at('extra:512', SP.EXTRAS[512][3]), crystal, 'shut');
  assert.deepEqual(past.stops.map((s) => [s.id, s.open]), [[crystal, false]]);
  assert.ok(past.len >= P.SHUT);
  // Down to the Abyss is by the bell, so the church's lever is in nobody's way.
  const bell = P.from(a, [...lit, 'bell down'], null, new Map([['dock_06_church|Song_lever_side', { act: 'shut', x: 0, y: 0 }]])).way(at('arts:silk-soar', 'Abyss_08'));
  assert.deepEqual(bell.stops, []);
});

test('a door drawn in a little house apart from its room is walked to (Yarnaby\'s, in Wisp_03)', () => {
  assert.ok(P.inside('Wisp_03', { x: 1283.1, y: 1135.5 }, { x: 1398.3, y: 1132.7 }));
});

test('the doors and stations are the same without the rooms\' shapes, by js/walks.js alone', () => {
  const { execFileSync } = require('child_process');
  const nodes = (pre) => execFileSync('node', ['-e', `${pre}; const P = require('./js/paths.js'); process.stdout.write(JSON.stringify([P.net().nodes, P.net().out]))`],
    { cwd: path.join(__dirname, '..'), maxBuffer: 1e8 }).toString();
  const none = "require('./js/walks.js'); globalThis.SS.shapes = { C: 1, rooms: {}, zones: {}, cuts: {} }";
  assert.ok(nodes(none) === nodes("require('./js/shapes.js')"), 'js/walks.js floors and boxes say what the shapes do');
  assert.ok(Object.keys(WK.walks).length > 400);
});

test('what is nearest goes by the way there, near enough to the real one', () => {
  const SP = require('../js/spots.js'), lit = M.PINS.filter((p) => p[0] === 'bellway').map((p) => p[0] + ' ' + p[3]);
  for (const bench of ['Belltown', 'Greymoor_08', 'Bone_04']) {
    const g = { bench, lit, arts: [], quests: [], visited: [], maps: [] };
    const from = R.sceneIn(g), at = R.restPoint(g, R.pinsOn(g)) || R.roomOf(from), far = P.farFrom(g);
    const real = P.from({ scene: from, x: at.x, y: at.y }, R.litOf(g), R.mapView(g).off);
    const things = [];
    SP.EXTRAS.forEach((x, i) => {
      const p = SP.XY['extra:' + i];
      if (!p || !x[3]) return;
      const b = { scene: x[3], x: p[0], y: p[1] }, l = real.len(b), n = far(b.scene, b);
      assert.equal(n == null, l == null, `${x[3]}: a way in one, none in the other`);
      if (l != null) things.push([l, n]);
    });
    assert.ok(things.length > 300, bench);
    let wrong = 0, all = 0;
    for (let i = 0; i < things.length; i += 3) for (let j = i + 3; j < things.length; j += 3) { all++; if ((things[i][0] < things[j][0]) !== (things[i][1] < things[j][1])) wrong++; }
    assert.ok(wrong / all < 0.08, `${bench}: ${(100 * wrong / all).toFixed(1)}% of the pairs the other way round`);
  }
});

test('from a room the Map draws nowhere, what is nearest still goes by its doors', () => {
  const lit = M.PINS.filter((p) => p[0] === 'bellway').map((p) => p[0] + ' ' + p[3]);
  const far = P.farFrom({ bench: 'Tut_05', lit, arts: [], quests: [], visited: [], maps: [] });
  assert.ok(far('Tut_04') < far('Belltown'));
  assert.ok(scenes.filter((s) => far(s) != null).length > 400);
});
