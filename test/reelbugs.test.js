/* test/reelbugs.test.js: Sea of Sorrow's fishing: js/reelbugs.js (generated), its odds, and what a
   save says of each reelbug (js/savefile.js reelGiven, reelNet). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
require('../js/map.js');
require('../js/graph.js');
const R = require('../js/rooms.js');
const B = require('../js/reelbugs.js');
const F = require('../js/savefile.js');
const CO = require('../js/collectibles.js');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test('the sixty reelbugs: names, place, hint, lure and picture', () => {
  assert.equal(B.BUGS.length, 60);
  assert.equal(new Set(B.BUGS.map((b) => b.save)).size, 60);
  assert.equal(B.BUGS[0].id, 'spindle', "the game's own order");
  for (const b of B.BUGS) {
    assert.ok(b.name.es && b.name.en && B.PLACES[b.place].en && B.HINTS[b.hint].es, b.id);
    assert.ok([1, 2, 3].includes(b.hard), b.id);
    assert.ok(fs.existsSync(path.join(ROOT, 'assets/icons/reelbugs', b.id + '.webp')), b.id);
    for (const t of [...(b.likes || []), ...(b.dislikes || [])]) assert.ok(CO.TOOLS[t], t);
  }
  assert.equal(fs.readdirSync(path.join(ROOT, 'assets/icons/reelbugs')).length, 60, 'no picture left over');
  assert.deepEqual(B.BUGS.filter((b) => b.lure).map((b) => b.id), ['blue-prawn', 'blue-tock', 'deep-jelly', 'blue-jelly', 'deep-worm']);
  assert.deepEqual(B.BUGS.filter((b) => b.lure).map((b) => b.id), B.BUGS.filter((b) => B.lureOf(b.id) === 'lifeblood').map((b) => b.id));
  assert.deepEqual(B.BUGS.filter((b) => B.lureOf(b.id) === 'lava').map((b) => b.id),
    ['bone-basic', 'bone-worm', 'rock', 'rock-glow', 'tar-slug', 'bone-urchin', 'cauldron-bug', 'shardswimmer'], 'only in lava');
});

test('every reelbug has a room on the Map, its best water first, and no room holds the same water twice', () => {
  for (const b of B.BUGS) {
    const xs = B.watersOf(b.id), top = Math.max(...xs.filter((w) => w.kind === xs[0].kind).map((w) => w.chance));
    assert.ok(xs.length, b.id);
    xs.forEach((w) => assert.ok(R.roomOf(w.scene) && CO.AREAS[w.area], `${b.id} ${w.scene}`));
    // Within three quarters of the likeliest; lava only for what lives in lava alone.
    assert.ok(xs[0].chance >= top * 0.75, b.id);
    assert.equal(xs[0].kind, B.lureOf(b.id) === 'lava' ? 'lava' : 'water', b.id);
    // Its own place's, when one there is nearly as likely.
    const home = B.PLACES[b.place].areas, near = xs.filter((w) => w.kind === xs[0].kind && w.chance >= top * 0.75 && home.includes(w.area));
    if (near.length) assert.ok(home.includes(xs[0].area), b.id);
  }
  // Equally likely, the fewest rooms away (js/app-reelbugs.js gives it the bench's).
  const two = B.watersOf('cloverleaf'), far = two.filter((w) => w.area === two[0].area && w.chance === two[0].chance).pop();
  assert.equal(B.watersOf('cloverleaf', { away: (s) => (s === far.scene ? 0 : 9) })[0].scene, far.scene);
  const keys = B.WATERS.map((w) => [R.roomOf(w[0]).scene, w[3], w[4]].join('|'));
  assert.equal(new Set(keys).size, keys.length);
});

test('each water is where the game has it: on its surface, in the open, not at the middle of its room', () => {
  const { sizes, patch } = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/pickups.json'), 'utf8'));
  const { waters } = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/reelbugs.json'), 'utf8'));
  const P = require('../tools/map-point.js')(sizes, patch);
  // By hand (tools/gen-reelbugs.js AT, AS): at their room's point or door, or drawn under another name.
  const AT = ['Clover_10', 'Peak_06', 'Sprintmaster_Cave', 'Room_CrowCourt_02'], AS = { Clover_01b: 'Clover_01', Under_13: 'Under_13_bot' };
  let middle = 0;
  for (const [scene, x, y, kind, group] of B.WATERS) {
    const what = `${scene} ${kind} ${group}`;
    if (AT.includes(scene)) continue;
    const size = sizes[P.hostOf(scene)], box = AS[scene] || P.hostOf(scene), r = P.ROOM_OF.get(box.toLowerCase());
    // Within a source of its kind, cut to its scene: its width, and its height to what the Map draws a little off.
    const on = waters[scene].some((w) => {
      if ((w.kind === 'lava') !== (kind === 'lava')) return false;
      const a = R.mapPoint(box, Math.max(0, w.x - w.w / 2), w.y, size[0], size[1]), b = R.mapPoint(box, Math.min(size[0], w.x + w.w / 2), w.y, size[0], size[1]);
      return x >= a.x - 3 && x <= b.x + 3 && Math.abs(y - a.y) <= 12.5;
    });
    assert.ok(on, `${what}: ${x},${y} is on no ${kind} of its scene`);
    assert.ok(P.drawn(AS[scene] || scene, x, y), `${what}: the Map draws rock at ${x},${y}`);
    if (Math.hypot(x - r[0] - r[2] / 2, y - r[1] - r[3] / 2) < 1) middle++;
  }
  assert.ok(middle <= 2, `${middle} at the middle of their rooms`);
  // The places a wrong rule got wrong: the Bay's sea, wider than its scene; the pool the terrain hides; a sea's end.
  const at = (scene, group) => B.WATERS.find((w) => w[0] === scene && w[4] === group);
  for (const [scene, group, x, y] of [['Bay_01', 'bay-town', 2449, 903], ['Bay_Cave_10', 'bay-kelp-deep', 2992, 1995], ['Tut_02', 'moss', 482, 1565]]) {
    const w = at(scene, group);
    assert.ok(w && Math.hypot(w[1] - x, w[2] - y) < 4, `${scene}: ${w}`);
  }
});

test('the odds of a cast: a share of all that bites, the junk too; with the Lifeblood Lure, of its five alone', () => {
  const g = B.GROUPS['bay-twins'];   // ReelbugGroup "Bay Twins": 0.5 + 0.5 junk, 0.8, 0.8, 1
  near(g.rest, 1);
  near(B.chance('spindle', 'bay-twins'), 1 / 3.6);
  near(B.chance('blue-jelly', 'bay-kelp-west'), 1 / 1.5);
  near(B.chance('seahorse', 'bay-kelp-west'), 1 / 3.6);
  assert.equal(B.chance('spindle', 'lava'), 0);
  // A water with no group of its own has its map zone's: Lost Verdania's lakes.
  assert.ok(B.watersOf('cloverleaf').some((w) => w.scene === 'Clover_01b'));
});

test('a save: what Scratch has been given, what is in the net, and a slot kept before', () => {
  const pd = { playTime: 1, version: '1.1.33339',
    ReelbugsDeposited: { savedData: [{ Name: 'Reelbug Flit', Data: { IsDeposited: true } }, { Name: 'Reelbug Worm', Data: { IsDeposited: false } }] },
    Collectables: { savedData: [{ Name: 'Reelbug Flit', Data: { Amount: 3 } }, { Name: 'Reelbug Urchin', Data: { Amount: 2 } }, { Name: 'Reelbug Moss', Data: { Amount: 0 } }] } };
  const want = { reelGiven: ['flit'], reelNet: ['urchin'], reelRead: true };
  const of = ({ reelGiven, reelNet, reelRead }) => ({ reelGiven, reelNet, reelRead });
  assert.deepEqual(of(F.game(pd)), want);
  assert.deepEqual(of(F.gameOf(F.toSnapshot(pd))), want);
  // Nothing said is none, and the site knows it wasn't read (js/app-saves.js staleBook).
  assert.deepEqual(of(F.gameOf({ 'pharloom.progress': '{}' })), { reelGiven: [], reelNet: [], reelRead: false });
  assert.deepEqual(of(F.gameOf({ 'pharloom.progress': '{"reelGiven":["flit","nope"],"reelNet":["flit",7,"worm"],"reelRead":true}' })), { reelGiven: ['flit'], reelNet: ['worm'], reelRead: true });
  assert.deepEqual(of(F.game({ playTime: 1 })), { reelGiven: [], reelNet: [], reelRead: true });
});

test("Scratch's rewards, by how many species he has", () => {
  assert.deepEqual(B.GIFTS.map((g) => g.n), [12, 22, 36, 60]);
});
