/* test/reelbugs.test.js: Sea of Sorrow's fishing: js/reelbugs.js (generated), its odds, and what a
   save says of each reelbug and of what a water gives once (js/savefile.js reelGiven, reelNet, reelOnce). */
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
const S = require('../js/saves.js');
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

test("Scratch's board: the game's order, four to a row, each ring in its region's colour", () => {
  const { species, regions } = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/reelbugs.json'), 'utf8'));
  assert.deepEqual(B.BUGS.map((b) => b.save), species.map((s) => s.asset));
  for (const [i, b] of B.BUGS.entries()) assert.equal(B.HUES[b.hint], regions[species[i].region].hue, b.id);
  for (const c of Object.values(B.HUES)) assert.match(c, /^#[0-9a-f]{6}$/);
  // The third row's last, the first of the Plasmified; and the sixtieth.
  assert.deepEqual([B.BUGS[11].id, B.BUGS[59].id], ['blue-prawn', 'cloverleaf']);
  assert.match(fs.readFileSync(path.join(ROOT, 'js/app-reelbugs.js'), 'utf8'), /ROW = 4;/);
});

test('every reelbug has a room on the Map, its best water first, and no room holds the same water twice', () => {
  for (const b of B.BUGS) {
    // The likeliest by the % the page shows (two waters a tenth apart are as likely there).
    const pc = (w) => Math.round(w.chance * 100), xs = B.watersOf(b.id), top = Math.max(...xs.filter((w) => w.kind === xs[0].kind).map(pc));
    assert.ok(xs.length, b.id);
    xs.forEach((w) => assert.ok(R.roomOf(w.scene) && CO.AREAS[w.area], `${b.id} ${w.scene}`));
    // The likeliest, as the page says («best of n waters»); lava only for what lives in lava alone.
    assert.equal(pc(xs[0]), top, b.id);
    assert.equal(xs[0].kind, B.lureOf(b.id) === 'lava' ? 'lava' : 'water', b.id);
    // Its own place's, when one there is as likely.
    const home = B.PLACES[b.place].areas, near = xs.filter((w) => w.kind === xs[0].kind && pc(w) === top && home.includes(w.area));
    if (near.length) assert.ok(home.includes(xs[0].area), b.id);
  }
  // Equally likely, the fewest rooms away (js/app-reelbugs.js gives it the bench's).
  const two = B.watersOf('dragonfly'), far = two.filter((w) => w.area === two[0].area && Math.round(w.chance * 100) === Math.round(two[0].chance * 100)).pop();
  assert.equal(B.watersOf('dragonfly', { away: (s) => (s === far.scene ? 0 : 9) })[0].scene, far.scene);
  const keys = B.WATERS.map((w) => [R.roomOf(w[0]).scene, w[3], w[4]].join('|'));
  assert.equal(new Set(keys).size, keys.length);
});

test('each water is where the game has it: on its surface, in the open, not at the middle of its room', () => {
  const { sizes, patch } = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/pickups.json'), 'utf8'));
  const { waters } = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/reelbugs.json'), 'utf8'));
  const P = require('../tools/map-point.js')(sizes, patch);
  // By hand (tools/gen-reelbugs.js AT, AS, TOP): at their room's point or door, or drawn under another name.
  const AT = ['Bone_East_LavaChallenge', 'Peak_06', 'Sprintmaster_Cave', 'Room_CrowCourt_02'], AS = { Under_13: 'Under_13_bot', Abyss_09_top: 'Abyss_09_top' };
  let middle = 0;
  for (const [scene, x, y, kind, group] of B.WATERS) {
    const what = `${scene} ${kind} ${group}`;
    if (AT.includes(scene)) continue;
    const size = sizes[P.hostOf(scene)], box = AS[scene] || P.hostOf(scene), r = P.ROOM_OF.get(box.toLowerCase());
    // Within a source of its kind, cut to its scene: its width, and its height to what the Map draws a little off.
    const on = waters[scene === 'Abyss_09_top' ? 'Abyss_09' : scene].some((w) => {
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

/* The game's draw played here on its own (another random source than tools/gen-reelbugs.js): each draw by
   weight, then what didn't come ×1.4 and what came back to its own; with the Lifeblood Lure (blue) what
   doesn't ask for it is drawn and thrown away. Junk is one weight per piece, as in the group. */
function played(weights, blue, n = 200000) {
  let s = 12345;
  const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  const own = weights.map((x) => x[1]), w = [...own], got = weights.map(() => 0);
  for (let k = 0; k < n; ) {
    const ok = weights.map((x) => !blue || x[2]), sum = w.reduce((a, x, i) => a + (blue || !weights[i][2] ? x : 0), 0);
    let r = rnd() * sum, at = 0;
    for (; at < w.length; at++) { if (!blue && weights[at][2]) continue; if (r < w[at]) break; r -= w[at]; }
    at = Math.min(at, w.length - 1);
    for (let i = 0; i < w.length; i++) w[i] = i === at ? own[i] : w[i] * 1.4;
    if (!ok[at]) continue;
    got[at]++; k++;
  }
  return Object.fromEntries(weights.map((x, i) => [x[0], got[i] / n]));
}

test('the odds: of the bites fishing a while, as the game draws (each miss ×1.4), not a first cast; with the Lifeblood Lure, of its five alone', () => {
  const g = B.GROUPS['bay-twins'];   // ReelbugGroup "Bay Twins": 0.5 + 0.5 junk, 0.8, 0.8, 1
  near(g.rest, 1);
  const twins = played([['j1', 0.5], ['j2', 0.5], ...Object.entries(g.bugs)]);
  for (const id of Object.keys(g.bugs)) assert.ok(Math.abs(B.chance(id, 'bay-twins') - twins[id]) < 0.006, `${id}: ${B.chance(id, 'bay-twins')} vs ${twins[id]}`);
  // Far from a first cast's: the heaviest gives most of all to the ×1.4.
  assert.ok(B.chance('spindle', 'bay-twins') < 1 / 3.6 - 0.02);
  // Kelp West (0.6 junk in two, ReelbugGroup "Bay Kelp West"): with the Lifeblood Lure only its two bite, all of them.
  const kw = B.GROUPS['bay-kelp-west'], junk = (JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/reelbugs.json'), 'utf8')).groups['Bay Kelp West']);
  const raw = Object.entries(junk).map(([k, w]) => [k, w, /Blue Jelly|Deep Worm/.test(k)]);
  const blue = played(raw, true), plain = played(raw, false);
  near(B.chance('blue-jelly', 'bay-kelp-west') + B.chance('deep-worm', 'bay-kelp-west'), 1);
  assert.ok(Math.abs(B.chance('blue-jelly', 'bay-kelp-west') - blue['Reelbug Blue Jelly']) < 0.006);
  assert.ok(Math.abs(B.chance('seahorse', 'bay-kelp-west') - plain['Reelbug Seahorse']) < 0.006);
  assert.ok(kw.share.seahorse > 0 && !kw.share.nothing);
  assert.equal(B.chance('spindle', 'lava'), 0);
  // A water with no group of its own has its map zone's: Verdania's pool, the only one left (tools/extract-reelbugs.py).
  const { waters } = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/reelbugs.json'), 'utf8'));
  assert.deepEqual(Object.entries(waters).flatMap(([s, ws]) => ws.filter((w) => w.zone != null).map((w) => [s, w.group, w.zone])), [['Clover_01', 'Verdania', 21]]);
});

test("the lava that rises and stays: by the Abyss's exit and at the gauntlet's entrance, once each is done", () => {
  const { waters } = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/reelbugs.json'), 'utf8'));
  // At its script's End Y, not where the file has it (339); the climb's own lavas (up to 905) are no place to fish.
  const [exit, ...more] = waters.Abyss_09.filter((w) => w.when);
  assert.deepEqual([more.length, exit.when, exit.group], [0, [['completedAbyssAscent', true]], 'Lava Dock Low']);
  assert.ok(Math.abs(exit.y - 972.6) < 0.2 && exit.open.some(([a, b]) => b - a > 4 && a > 20 && b < 35), JSON.stringify(exit));
  assert.deepEqual(B.WATERS.filter((w) => w[0].startsWith('Abyss_09')).map((w) => [w[0], w[3], w[4], w[6]]), [['Abyss_09_top', 'lava', 'lava-dock-low', { act: 3, wish: 'Black Thread Pt3 Escape' }]]);
  assert.deepEqual(['rock-glow', 'tar-slug', 'rock'].map((id) => Math.round(B.chance(id, 'lava-dock-low') * 100)), [24, 24, 18]);   // of the bites fishing a while (29, 29, 14 on a first cast)
  assert.equal(R.areaOf('Abyss_09_top'), 'DOCKS');
  assert.deepEqual(B.WATERS.filter((w) => w[0] === 'Bone_East_LavaChallenge').map((w) => [w[3], w[4], w[6]]), [['lava', 'lava', { act: 2, gaunt: 'far-fields-1' }]]);
  // What each waits for is one the site follows with a save, and until then it's nobody's best water.
  const waits = B.WATERS.filter((w) => w[6]);
  assert.equal(waits.length, 2);
  const i = CO.WISHES.findIndex((w) => JSON.stringify(w[2]) === '["quest","Black Thread Pt3 Escape"]'), G = require('../js/gauntlets.js').GAUNTLETS;
  assert.ok(i >= 0 && G.some((g) => g.id === 'far-fields-1' && g.scene === 'Bone_East_LavaChallenge'));
  for (const b of B.BUGS) assert.ok(!B.watersOf(b.id)[0].waits, b.id);
  const near = (s) => (s === 'Abyss_09_top' ? 0 : 9);
  assert.equal(B.watersOf('rock-glow', { away: near }).findIndex((w) => w.scene === 'Abyss_09_top'), B.watersOf('rock-glow').length - 2);
  assert.equal(B.watersOf('rock-glow', { away: near, open: (x) => !!x.wish })[0].scene, 'Abyss_09_top');
});

test("a memory's waters are out: what's caught there fades (GameManager.CanPickupsExist)", () => {
  const { waters } = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/reelbugs.json'), 'utf8'));
  assert.deepEqual(Object.keys(waters).filter((s) => /^(Clover|Memory)_/i.test(s)), ['Clover_01'], 'Verdania itself is no memory, and its pool is under the floor');
  assert.ok(!B.WATERS.some((w) => /^Clover_/.test(w[0])));
  assert.deepEqual(B.watersOf('cloverleaf').map((w) => w.scene), ['Arborium_09']);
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

test('what else bites: six things with their name and picture, and the eleven a water gives once', () => {
  assert.deepEqual(B.CATCHES.map((c) => [c.id, c.gives, c.n]), [['heavy-rosary-necklace', 'rosaries', 220], ['rosary-necklace', 'rosaries', 120], ['frayed-rosary-string', 'rosaries', 30],
    ['pristine-core', 'shards', 220], ['beast-shard', 'shards', 140], ['shard-bundle', 'shards', 80]]);
  for (const c of B.CATCHES) {
    assert.ok(c.name.es && c.name.en && c.name.key, c.id);
    assert.ok(fs.existsSync(path.join(ROOT, 'assets/icons/items', c.id + '.webp')), c.id);
    assert.ok(!B.BY_ID.has(c.id), 'a thing and a species share no id: their marks go by it');
    assert.ok(B.ONCE.some((o) => o[5] === c.id) || B.WATERS.some((w) => B.chance(c.id, w[4])), c.id);
  }
  assert.deepEqual(B.ONCE.map((o) => [o[0], o[5], o[6]]).sort(), [['Bone_East_14b', 'beast-shard', 20], ['Bonegrave', 'frayed-rosary-string', 20], ['Greymoor_15', 'frayed-rosary-string', 10],
    ['Greymoor_16', 'shard-bundle', 15], ['Hang_01', 'heavy-rosary-necklace', 20], ['Hang_09', 'shard-bundle', 25], ['Room_Forge', 'beast-shard', 10], ['Shadow_22', 'shard-bundle', 10],
    ['Shadow_27', 'frayed-rosary-string', 15], ['Under_07b', 'rosary-necklace', 35], ['Under_18', 'pristine-core', 10]]);
  // One a room: the save's list and the Map's marks go by the room.
  assert.equal(new Set(B.ONCE.map((o) => o[0])).size, B.ONCE.length);
  // Each on its own source, and where the Map draws its room.
  const { sizes, patch } = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/pickups.json'), 'utf8'));
  const { waters } = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb/data/game/reelbugs.json'), 'utf8'));
  const P = require('../tools/map-point.js')(sizes, patch);
  for (const [scene, x, y, kind, , , , save] of B.ONCE) {
    const w = waters[scene].find((z) => z.once && z.once[2] === save), host = P.hostOf(scene), size = sizes[host];
    assert.equal(w.kind === 'lava', kind === 'lava', scene);
    const to = (px) => R.mapPoint(host, px, w.y, size[0], size[1]), a = to(Math.min(...w.open.map((o) => o[0]))), b = to(Math.max(...w.open.map((o) => o[1])));
    assert.ok(x >= a.x - 3 && x <= b.x + 3 && Math.abs(y - a.y) <= 12.5, `${scene}: ${x},${y} is off its water`);
    assert.ok(P.drawn(scene, x, y), `${scene}: the Map draws rock at ${x},${y}`);
  }
  // A thing that bites again and again has its share of the bites as a species does (the odds' test above).
  near(B.chance('shard-bundle', 'lava-dock-mid'), B.GROUPS['lava-dock-mid'].share['shard-bundle']);
  assert.ok(B.chance('shard-bundle', 'lava-dock-mid') > 0);
});

test("a save: a water's one-off has bitten only with its own row true, and an older slot reads it from its kept save", () => {
  const pd = { playTime: 1, version: '1.1.33339' }, row = (SceneName, ID, Value) => ({ SceneName, ID, Value });
  const sd = { persistentBools: { serializedList: [row('Hang_01', 'Surface Water Region', true), row('Under_18', 'Lava Box', false), row('Shadow_27', 'Surface Water Region', true), row('Room_Forge', 'Lava Box', true)] } };
  const want = ['Hang_01', 'Room_Forge'], sorted = (g) => [...g.reelOnce].sort();
  assert.deepEqual(sorted(F.game(pd, sd)), want, 'false, no row and the other water of the room: not yet');
  const snap = F.toSnapshot(pd, sd, 5);
  assert.deepEqual(sorted(F.gameOf(snap)), want);
  assert.deepEqual(F.game(pd).reelOnce, []);
  assert.deepEqual(F.gameOf({ 'pharloom.progress': '{"reelOnce":["Hang_01","Tut_01",3]}' }).reelOnce, ['Hang_01']);
  // Kept before the site read them: not yet, until its save is read again at the next start (js/app-saves.js refreshSlots).
  const { reelOnce, ...old } = JSON.parse(snap['pharloom.progress']), m = new Map();
  const store = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  S.importTo(store, 1, { ...snap, 'pharloom.progress': JSON.stringify(old) });
  S.select(store, 1);
  assert.deepEqual(F.gameOf(S.snapshot(store)).reelOnce, []);
  assert.equal(S.refresh(store, 1, snap), true);
  assert.deepEqual(sorted(F.gameOf(S.snapshot(store))), want);
  assert.equal(S.snapshot(store)['pharloom.prev'] ?? null, null, 'nothing is "since last time"');
});

test("Scratch's rewards, by how many species he has", () => {
  assert.deepEqual(B.GIFTS.map((g) => g.n), [12, 22, 36, 60]);
});
