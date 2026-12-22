/* js/story.js: «Your run», the order of a save's rooms and its Auto Saves cut down to moments. */
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/savefile.js');
const ST = require('../js/story.js');
const S = require('../js/saves.js');

const BASE = { silk: 0, playTime: 0, profileID: 1 };
const ROOMS = ['Tut_01', 'Tut_02', 'Bone_01', 'Bone_04', 'Bone_05', 'Bone_East_03', 'Mosstown_01', 'Bone_10', 'Dock_01', 'Bone_East_Umbrella'];
const save = (n, more = {}) => ({ ...BASE, playTime: n * 100, scenesVisited: ROOMS.slice(0, n), scenesMapped: ROOMS.slice(0, Math.max(0, n - 2)), ...more });
const memStore = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; };

test('the save keeps its rooms in the order she walked in, and gives it back', () => {
  const pd = save(10);
  const snap = F.toSnapshot(pd, null, 1);
  const tr = ST.trail(F.gameOf(snap), snap['pharloom.trail']);
  assert.deepEqual(tr.v, ROOMS, 'the order, not the sorted list the game keeps');
  assert.deepEqual(tr.m, ROOMS.slice(0, 8));
  assert.equal(ST.trail(F.gameOf(snap), null), null, 'a game with no order (handed over by QR) has none');
  assert.equal(ST.trail(F.gameOf(snap), '{"v":"2zz","m":""}'), null, 'a damaged order is none');
});

test('an Auto Save belongs to the save its rooms begin, give or take a memory', () => {
  const snap = F.toSnapshot(save(10), null, 1), g = F.gameOf(snap), tr = ST.trail(g, snap['pharloom.trail']);
  assert.equal(ST.fits(save(6), tr, 1000, 1), true);
  assert.equal(ST.fits(save(6, { playTime: 5000 }), tr, 1000, 1), false, 'not one played later');
  assert.equal(ST.fits(save(6, { profileID: 2 }), tr, 1000, 1), false, 'not another slot\'s');
  const other = { ...save(6), scenesVisited: ['Tut_01', 'Tut_02', 'Bone_01', 'Dock_01', 'Dock_02', 'Dock_03', 'Dock_04', 'Dock_05'] };
  assert.equal(ST.fits(other, tr, 1000, 1), false, 'not another game that went elsewhere');
  // The game takes a memory's room off the list when it ends, and puts it back at the end if she goes in again.
  const memory = { ...save(6), scenesVisited: [...ROOMS.slice(0, 5), 'Memory_First_Sinner', ROOMS[5]] };
  const later = F.toSnapshot({ ...save(10), scenesVisited: [...ROOMS, 'Memory_First_Sinner'] }, null, 1);
  const tr2 = ST.trail(F.gameOf(later), later['pharloom.trail']);
  assert.equal(ST.fits(memory, tr2, 1000, 1), true);
  assert.equal(ST.pointOf(memory, null, { number: 3, date: '2025/10/20', event: 'GAINED_SPRINT' }, tr2).nv, 6);
});

test('a moment keeps what the Map needs and comes back from storage the same', () => {
  const snap = F.toSnapshot(save(10), null, 1), tr = ST.trail(F.gameOf(snap), snap['pharloom.trail']);
  const a = ST.pointOf(save(4), null, { number: 1, date: '2025/10/18', event: 'GAINED_SILKSPEAR' }, tr);
  const b = ST.pointOf(save(7), null, { number: 2, date: '2025/10/19', event: 'GAINED_WITCH' }, tr);
  assert.deepEqual([a.n, a.d, a.e, a.t, a.nv, a.lv, a.nm], [1, '2025/10/18', 'GAINED_SILKSPEAR', 400, 4, 'Bone_04', 2]);
  const story = ST.merge({ pts: [] }, [b, a, { ...a }], tr, 1000);
  assert.deepEqual(story.pts.map((p) => p.n), [1, 2], 'in the order played, the same one read twice once');
  const back = ST.read(ST.write(story));
  assert.deepEqual(back.pts.map((p) => ({ ...p, has: [...p.has].sort() })), story.pts.map((p) => ({ ...p, has: [...p.has].sort() })));
  assert.equal(ST.write({ pts: [] }), null);
  assert.deepEqual(ST.read('not json'), { pts: [] });
  const past = ST.gameAt(F.gameOf(snap), back.pts[0], tr);
  assert.deepEqual(past.visited, ROOMS.slice(0, 4), 'the Map at that moment walks its rooms');
  assert.deepEqual(past.mapped, ROOMS.slice(0, 2));
});

test('a save imported again keeps the Auto Saves that still fit it', () => {
  const store = memStore();
  const snap = F.toSnapshot(save(8), null, 1), tr = ST.trail(F.gameOf(snap), snap['pharloom.trail']);
  S.importTo(store, 1, snap);
  S.select(store, 1);
  store.setItem('pharloom.story', ST.write(ST.merge({ pts: [] }, [ST.pointOf(save(5), null, { number: 1, date: '2025/10/18', event: 'ACT_1' }, tr)], tr, 800)));
  S.importTo(store, 1, F.toSnapshot(save(10), null, 2));
  assert.equal(ST.read(store.getItem('pharloom.story')).pts.length, 1, 'the same game, further on');
  S.sync(store, 1, F.toSnapshot(save(10, { geo: 5 }), null, 3));
  assert.equal(ST.read(store.getItem('pharloom.story')).pts.length, 1, 'a live read keeps it');
  const elsewhere = { ...save(10), scenesVisited: ['Tut_01', 'Dock_01', 'Dock_02', 'Dock_03', 'Dock_04', 'Dock_05'] };
  S.importTo(store, 1, F.toSnapshot(elsewhere, null, 4));
  assert.equal(store.getItem('pharloom.story'), null, 'another game drops it');
});

test('every Auto Save the game writes has its picture or its act, its name and its label', () => {
  for (const id of Object.keys(ST.EVENTS)) {
    const e = ST.eventOf(id);
    assert.ok(e.label && e.label.es && e.label.en, id);
    if (!e.act) assert.ok(e.name && e.name.es && e.name.en, id + ' has a name');
  }
  assert.equal(ST.eventOf('SOMETHING_NEW'), null);
});

test('the thread goes through doors and breaks on a jump', () => {
  const rooms = ST.links(['Tut_01', 'Tut_02', 'Bellway_01', 'Bellway_03']);
  assert.equal(rooms.length, 4);
  assert.ok(rooms.every(([xy]) => xy === null || (Number.isFinite(xy[0]) && Number.isFinite(xy[1]))));
  const d = ST.path(rooms, 0, 4);
  assert.match(d, /^M/);
});

test('with their lines, the thread goes from room to room by the doors, inside the rooms', () => {
  require('../js/walks.js'); require('../js/shapes.js');
  const P = require('../js/paths.js'), R = require('../js/rooms.js');
  const [a, b] = ST.links(['Tut_01', 'Tut_02']), at = (s, [x, y]) => P.stand(s, { x, y });
  assert.deepEqual(b[2], ['Tut_01', 'Tut_02'], 'the rooms walked, both in');
  const p = at('Tut_01', a[0]), q = at('Tut_02', b[0]), w = P.along(p, b[2], q);
  assert.deepEqual([w[0], w[w.length - 1]].map((v) => [v.x, v.y]), [[p.x, p.y], [q.x, q.y]]);
  const line = w.slice(1).map((v) => `L${v.x} ${v.y}`).join('');
  assert.equal(ST.path([[[p.x, p.y], 0, null, null], [[q.x, q.y], 1, b[2], line]], 0, 2), `M${p.x} ${p.y}${line}`);
  const mid = R.roomOf('Peak_05c'), in05c = P.stand('Peak_05c', mid);
  assert.ok(Math.hypot(in05c.x - mid.x, in05c.y - mid.y) > 5, 'its middle is outside its drawing: taken inside');
  assert.equal(P.along(p, ['Tut_01', 'Belltown'], R.roomOf('Belltown')), null, 'no door between them: none');
});
