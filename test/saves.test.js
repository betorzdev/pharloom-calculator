/* test/saves.test.js — free mode and the four save slots over a fake storage: what goes in a
   slot, what stays out, and that switching, importing and clearing never mix two games.
   Carried over from hallownest-calculator with the keys renamed. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');

const S = require('../js/saves.js');

function fakeStore(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    dump: () => Object.fromEntries(m),
  };
}
// The build's share of a slot is a string the codec (phase 3) will write; here, any string will do.
const FRESH_BUILD = 'v=1&needle=0';

test('with nothing saved, the site is in free mode and the four slots are empty', () => {
  const s = fakeStore();
  assert.deepEqual(S.read(s), { active: S.FREE, slots: {} });
  assert.deepEqual(S.list(s).map((x) => [x.n, x.active, x.snap && Object.keys(x.snap).length]),
    [[0, true, 0], [1, false, null], [2, false, null], [3, false, null], [4, false, null]]);
});

test('data from before slots existed stays in free mode, untouched', () => {
  const s = fakeStore({ 'pharloom.build': 'v=1&nail=3', 'pharloom.journal': '{"MossBone Crawler":0}', 'pharloom.prefs': '{"lang":"es"}' });
  const free = S.list(s)[0];
  assert.equal(free.n, S.FREE);
  assert.equal(free.active, true);
  assert.deepEqual(free.snap, { 'pharloom.build': 'v=1&nail=3', 'pharloom.journal': '{"MossBone Crawler":0}' });
});

test('free mode with nothing saved comes back with the defaults', () => {
  const s = fakeStore();
  S.importTo(s, 1, { 'pharloom.build': FRESH_BUILD });
  S.select(s, 1);
  assert.equal(s.getItem('pharloom.build'), FRESH_BUILD);
  S.select(s, S.FREE);
  assert.equal(s.getItem('pharloom.build'), null, 'no build: everything unlocked (App.loadState)');
  assert.equal(s.getItem('pharloom.owned'), null, 'no list: everything owned (App.loadOwned)');
  assert.equal(S.clear(s, S.FREE), false, 'free mode is not cleared');
});

test('an empty slot is not entered: a save only comes from the game\'s file', () => {
  const s = fakeStore({ 'pharloom.build': 'v=1&nail=3', 'pharloom.progress': '{"found":["mask-1"]}', 'pharloom.prefs': '{"lang":"es"}' });
  assert.equal(S.select(s, 2), false);
  assert.deepEqual(s.dump(), { 'pharloom.build': 'v=1&nail=3', 'pharloom.progress': '{"found":["mask-1"]}', 'pharloom.prefs': '{"lang":"es"}' }, 'nothing moved');
  assert.deepEqual(S.read(s), { active: S.FREE, slots: {} });
  // Imported, it is entered, and the game you leave is kept aside.
  assert.equal(S.importTo(s, 2, { 'pharloom.build': 'v=1&nail=1', 'pharloom.owned': '[]' }), true);
  assert.equal(S.select(s, 2), true);
  const d = s.dump();
  assert.equal(d['pharloom.build'], 'v=1&nail=1');
  assert.equal(d['pharloom.owned'], '[]');
  assert.equal(d['pharloom.progress'], undefined, 'the progress is the other game\'s');
  assert.equal(d['pharloom.prefs'], '{"lang":"es"}', 'the preferences are not in a slot');
  assert.deepEqual(S.read(s), { active: 2, slots: { 0: { 'pharloom.build': 'v=1&nail=3', 'pharloom.progress': '{"found":["mask-1"]}' } } });
});

test('going back restores each game as it was', () => {
  const s = fakeStore({ 'pharloom.build': 'v=1&nail=3' });
  S.importTo(s, 3, { 'pharloom.build': FRESH_BUILD });
  S.select(s, 3);
  s.setItem('pharloom.journal', '{"MossBone Crawler":0}');
  S.select(s, S.FREE);
  assert.equal(s.getItem('pharloom.build'), 'v=1&nail=3');
  assert.equal(s.getItem('pharloom.journal'), null, "slot 3's Journal stays in slot 3");
  S.select(s, 3);
  assert.equal(s.getItem('pharloom.journal'), '{"MossBone Crawler":0}');
  assert.equal(s.getItem('pharloom.build'), FRESH_BUILD);
  assert.equal(S.select(s, 3), false, 'the active slot is already entered');
  assert.equal(S.select(s, 5), false, 'there are four');
});

test('clearing a slot empties it; clearing the active one also drops you into free mode', () => {
  const s = fakeStore();
  S.importTo(s, 1, { 'pharloom.build': FRESH_BUILD });
  S.importTo(s, 2, { 'pharloom.build': FRESH_BUILD });
  S.select(s, 1);
  s.setItem('pharloom.run', '{}');
  S.select(s, 2);
  assert.equal(S.clear(s, 1), true);
  assert.deepEqual(Object.keys(S.read(s).slots), ['0']);
  assert.equal(S.clear(s, 1), false, 'already empty');
  s.setItem('pharloom.run', '{"gauntlet":"marrow-1"}');
  assert.equal(S.clear(s, 2), true);
  assert.equal(s.getItem('pharloom.run'), null);
  assert.equal(s.getItem('pharloom.build'), null, "free mode's own build: none saved, the defaults");
  assert.deepEqual(S.read(s), { active: S.FREE, slots: {} });
  assert.equal(S.list(s)[2].snap, null, 'the slot is empty');
});

test('corrupt or foreign data is ignored', () => {
  const s = fakeStore({ 'pharloom.saves': '{"active":9,"slots":{"0":{"pharloom.build":"x"},"2":{"pharloom.prefs":"{}","pharloom.build":4}}}' });
  assert.deepEqual(S.read(s), { active: S.FREE, slots: { 2: {} } });
  assert.deepEqual(S.read(fakeStore({ 'pharloom.saves': 'not json' })), { active: S.FREE, slots: {} });
});

test('a storage that throws leaves the site in free mode and no crash', () => {
  const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  assert.deepEqual(S.read(bad), { active: S.FREE, slots: {} });
  assert.doesNotThrow(() => S.select(bad, 2));
});

test('an imported game replaces a slot: the live keys if it is active, its copy if not, never free mode', () => {
  const s = fakeStore();
  S.importTo(s, 1, { 'pharloom.build': FRESH_BUILD });
  S.select(s, 1);
  s.setItem('pharloom.run', '{}');
  const game = { 'pharloom.build': 'v=1&nail=4', 'pharloom.owned': '[]', 'pharloom.prefs': '{}' };
  assert.equal(S.importTo(s, 1, game), true);
  assert.equal(s.getItem('pharloom.build'), 'v=1&nail=4');
  assert.equal(s.getItem('pharloom.run'), null, 'the old run in progress goes with the old game');
  assert.equal(s.getItem('pharloom.prefs'), null, 'only the slot keys come in');
  assert.equal(S.importTo(s, 3, game), true);
  assert.deepEqual(S.read(s).slots[3], { 'pharloom.build': 'v=1&nail=4', 'pharloom.owned': '[]' });
  assert.equal(S.importTo(s, S.FREE, game), false);
});

test('a synced game replaces the slot but keeps the site-only keys, and says whether anything changed', () => {
  const s = fakeStore();
  S.importTo(s, 1, { 'pharloom.build': FRESH_BUILD });
  S.select(s, 1);
  s.setItem('pharloom.build', 'v=1&nail=1');
  s.setItem('pharloom.journal', '{"MossBone Crawler":1}');
  s.setItem('pharloom.run', '{"gauntlet":"g1"}');
  s.setItem('pharloom.baseline', 'v=1&nail=0');
  const game = { 'pharloom.build': 'v=1&nail=4', 'pharloom.owned': '[]', 'pharloom.run': '{"x":1}' };
  assert.equal(S.sync(s, 1, game), 'game');
  assert.equal(s.getItem('pharloom.build'), 'v=1&nail=4');
  assert.equal(s.getItem('pharloom.journal'), null, 'what the save doesn\'t carry is the game\'s: gone');
  assert.equal(s.getItem('pharloom.run'), '{"gauntlet":"g1"}', 'the run in progress stays, not the file\'s');
  assert.equal(s.getItem('pharloom.baseline'), 'v=1&nail=0', 'the pinned build stays');
  assert.equal(S.sync(s, 1, game), false, 'the same game again changes nothing');
  // An inactive slot, in its copy.
  S.importTo(s, 2, { 'pharloom.build': FRESH_BUILD });
  S.select(s, 2);
  assert.equal(S.sync(s, 1, { 'pharloom.build': 'v=1&nail=3' }), 'game');
  const kept = S.read(s).slots[1];
  assert.deepEqual({ ...kept, 'pharloom.prev': undefined }, { 'pharloom.build': 'v=1&nail=3', 'pharloom.run': '{"gauntlet":"g1"}', 'pharloom.baseline': 'v=1&nail=0', 'pharloom.prev': undefined });
  assert.equal(S.sync(s, S.FREE, game), false, 'free mode is nobody\'s game');
});

test('a sync keeps what the game was before it changed, for "Since last time"', () => {
  const s = fakeStore();
  const at = (nail, saved) => ({ 'pharloom.build': 'v=1&nail=' + nail, 'pharloom.owned': '[]', 'pharloom.meta': JSON.stringify({ time: saved, saved }) });
  S.importTo(s, 1, at(1, 100));
  S.select(s, 1);
  assert.equal(s.getItem('pharloom.prev'), null, 'an import has nothing before it');
  assert.equal(S.sync(s, 1, at(2, 200)), 'game');
  const prev = JSON.parse(s.getItem('pharloom.prev'));
  assert.deepEqual(prev, { snap: { 'pharloom.build': 'v=1&nail=1', 'pharloom.owned': '[]' }, saved: 100 });
  // A bench sat at with nothing new: the clock moves, the previous game stays.
  assert.equal(S.sync(s, 1, at(2, 300)), 'meta');
  assert.deepEqual(JSON.parse(s.getItem('pharloom.prev')), prev);
  assert.equal(JSON.parse(s.getItem('pharloom.meta')).saved, 300);
  assert.equal(S.sync(s, 1, at(2, 300)), false);
  // The next change keeps the game as it was at that last save.
  assert.equal(S.sync(s, 1, at(3, 400)), 'game');
  assert.deepEqual(JSON.parse(s.getItem('pharloom.prev')), { snap: { 'pharloom.build': 'v=1&nail=2', 'pharloom.owned': '[]' }, saved: 300 });
});

test('a save read again by today\'s code replaces the slot as it is, never as a change, and only for that same save', () => {
  const s = fakeStore();
  const at = (extras, saved, time = saved) => ({ 'pharloom.progress': JSON.stringify({ extras }), 'pharloom.owned': '[]',
    'pharloom.meta': JSON.stringify({ time, saved }) });
  S.importTo(s, 1, at(['a'], 100));
  S.select(s, 1);
  s.setItem('pharloom.run', 'mine');
  assert.equal(S.sync(s, 1, at(['a', 'b'], 200)), 'game');
  const prev = s.getItem('pharloom.prev');
  // The site learned 'c': the same two saves, read again.
  assert.equal(S.refresh(s, 1, at(['a', 'b', 'c'], 200), at(['a', 'c'], 100)), true);
  assert.deepEqual(JSON.parse(s.getItem('pharloom.progress')).extras, ['a', 'b', 'c']);
  assert.equal(s.getItem('pharloom.run'), 'mine', 'the site\'s own keys stay');
  assert.deepEqual(JSON.parse(s.getItem('pharloom.prev')), { snap: { 'pharloom.progress': JSON.stringify({ extras: ['a', 'c'] }), 'pharloom.owned': '[]' }, saved: 100 });
  assert.equal(S.refresh(s, 1, at(['a', 'b', 'c'], 200), at(['a', 'c'], 100)), false, 'the same again changes nothing');
  // Without the save before it, or with another one, pharloom.prev stays as it was.
  assert.equal(S.refresh(s, 1, at(['a', 'b'], 200), at(['z'], 50)), true);
  assert.deepEqual(JSON.parse(s.getItem('pharloom.prev')).saved, 100);
  assert.notEqual(s.getItem('pharloom.prev'), prev);
  // A copy of another save (another moment, or another play time) leaves the slot alone.
  assert.equal(S.refresh(s, 1, at(['x'], 300)), false);
  assert.equal(S.refresh(s, 1, at(['x'], 200, 199)), false);
  // A slot not active, an empty one, Free mode.
  S.importTo(s, 2, at(['a'], 10));
  assert.equal(S.refresh(s, 2, at(['a', 'b'], 10)), true);
  assert.deepEqual(JSON.parse(S.read(s).slots[2]['pharloom.progress']).extras, ['a', 'b']);
  assert.equal(S.refresh(s, 3, at(['a'], 10)), false);
  assert.equal(S.refresh(s, S.FREE, at(['a'], 10)), false);
});

/* Free mode's marks from before its ladders were marks (design/03-redesign.md, step 4): the levels
   lived in the free build, at the top unless moved by hand. */
const OLD_OWNED = JSON.stringify({ tools: ['threefold-pin', 'cogfly'], crests: ['hunter'], skills: ['silkspear'], arts: ['swift-step'] });
const OLD_PROGRESS = JSON.stringify({ everbloom: false, pieces: ['a', 'b'], purse: {}, rosaries: 12, shards: 0, farsight: false, hasJournal: true, extras: [] });
const OLD_BUILD = JSON.stringify({ crest: 'hunter', hunterStage: 3, needle: 2, kit: 4, pouch: 4, masks: 5, spools: 3, hearts: 3, tools: ['cogfly'], skill: 'silkspear' });

test('an older visit\'s marks: the levels moved by hand come across, the ones left at the top go to a New Game\'s', () => {
  const s = fakeStore({ 'pharloom.owned': OLD_OWNED, 'pharloom.progress': OLD_PROGRESS, 'pharloom.build': OLD_BUILD });
  assert.equal(S.migrateFree(s), true);
  const p = JSON.parse(s.getItem('pharloom.progress'));
  assert.deepEqual([p.needle, p.kit, p.pouch, p.masks, p.spools, p.hearts], [2, 0, 0, 0, 3, 0]);
  assert.deepEqual(p.build, { hunterStage: 1 });
  // What was marked is kept as it was; the build and the marks of what you own aren't touched.
  assert.deepEqual(p.pieces, ['a', 'b']);
  assert.equal(p.rosaries, 12);
  assert.equal(s.getItem('pharloom.owned'), OLD_OWNED);
  assert.equal(s.getItem('pharloom.build'), OLD_BUILD);
  // Once is enough: the second time there's nothing to move.
  const once = s.getItem('pharloom.progress');
  assert.equal(S.migrateFree(s), false);
  assert.equal(s.getItem('pharloom.progress'), once);
});

test('an older visit\'s marks past Free mode\'s free ones (the paid extras on) stay as they were', () => {
  const s = fakeStore({ 'pharloom.owned': OLD_OWNED, 'pharloom.progress': OLD_PROGRESS, 'pharloom.build': OLD_BUILD });
  const asked = [];
  assert.equal(S.migrateFree(s, (before, after) => { asked.push([before, after]); return false; }), false);
  assert.equal(s.getItem('pharloom.progress'), OLD_PROGRESS);
  assert.equal(asked.length, 1);
  assert.equal(asked[0][0]['pharloom.progress'], OLD_PROGRESS, 'asked with the marks before');
  assert.equal(JSON.parse(asked[0][1]['pharloom.progress']).needle, 2, 'and after');
});

test('an older visit with marks and no build kept: every level at a New Game\'s', () => {
  const s = fakeStore({ 'pharloom.owned': OLD_OWNED });
  assert.equal(S.migrateFree(s), true);
  const p = JSON.parse(s.getItem('pharloom.progress'));
  assert.deepEqual([p.needle, p.kit, p.pouch, p.masks, p.spools, p.hearts, p.build.hunterStage], [0, 0, 0, 0, 0, 0, 1]);
});

test('a Hunter evolution moved by hand comes across; out-of-range levels and a corrupt build count as none', () => {
  const s = fakeStore({ 'pharloom.owned': OLD_OWNED, 'pharloom.build': JSON.stringify({ hunterStage: 2, needle: 9, masks: -1 }) });
  S.migrateFree(s);
  const p = JSON.parse(s.getItem('pharloom.progress'));
  assert.deepEqual([p.needle, p.masks, p.build.hunterStage], [0, 0, 2]);
  const t = fakeStore({ 'pharloom.owned': OLD_OWNED, 'pharloom.build': '{not json' });
  assert.equal(S.migrateFree(t), true);
  assert.equal(JSON.parse(t.getItem('pharloom.progress')).needle, 0);
});

test('free mode with no marks, or marks with their levels, isn\'t migrated', () => {
  const none = fakeStore({ 'pharloom.build': OLD_BUILD });
  assert.equal(S.migrateFree(none), false);
  assert.equal(none.getItem('pharloom.progress'), null);
  const now = JSON.stringify({ ...JSON.parse(OLD_PROGRESS), needle: 1, kit: 0, pouch: 0, masks: 2, spools: 0, hearts: 1 });
  const s = fakeStore({ 'pharloom.owned': OLD_OWNED, 'pharloom.progress': now, 'pharloom.build': OLD_BUILD });
  assert.equal(S.migrateFree(s), false);
  assert.equal(s.getItem('pharloom.progress'), now);
});

test('with a save active, Free mode\'s copy is migrated and the save is left alone', () => {
  const save = { 'pharloom.owned': '{"tools":["cogfly"]}', 'pharloom.progress': '{"pieces":[]}', 'pharloom.meta': '{}' };
  const s = fakeStore({ ...save, 'pharloom.saves': JSON.stringify({ active: 2, slots: { 0: { 'pharloom.owned': OLD_OWNED, 'pharloom.build': OLD_BUILD } } }) });
  assert.equal(S.migrateFree(s), true);
  // The save's own keys (live, since it's the active one) don't change, ladders or not.
  for (const [k, v] of Object.entries(save)) assert.equal(s.getItem(k), v);
  assert.equal(JSON.parse(S.read(s).slots[S.FREE]['pharloom.progress']).needle, 2);
  // Going back to Free mode brings the migrated marks in, and there's nothing left to move.
  S.select(s, S.FREE);
  assert.equal(JSON.parse(s.getItem('pharloom.progress')).spools, 3);
  assert.equal(S.migrateFree(s), false);
});

test('a save in a slot that isn\'t active isn\'t migrated, even without ladders', () => {
  const s = fakeStore({ 'pharloom.saves': JSON.stringify({ active: 0, slots: { 1: { 'pharloom.owned': OLD_OWNED } } }) });
  assert.equal(S.migrateFree(s), false);
  assert.equal(S.read(s).slots[1]['pharloom.progress'], undefined);
});

// read() parses the text only when it changes (the screens ask hundreds of times a render): never an old answer, nor one a caller changed.
test('what is read follows the storage, and each reading is its own copy', () => {
  const four = (active, build) => JSON.stringify({ active, slots: { 3: { 'pharloom.build': build } } });
  const s = fakeStore({ 'pharloom.saves': four(1, 'v=1&needle=1') });
  const a = S.read(s);
  a.active = 4; a.slots[3]['pharloom.build'] = 'changed'; a.slots[2] = {}; delete a.slots[3];
  assert.deepEqual(S.read(s), { active: 1, slots: { 3: { 'pharloom.build': 'v=1&needle=1' } } }, 'a caller\'s changes stay its own');
  s.setItem('pharloom.saves', four(2, 'v=1&needle=2'));   // another tab of the site
  assert.deepEqual(S.read(s), { active: 2, slots: { 3: { 'pharloom.build': 'v=1&needle=2' } } });
  assert.deepEqual(S.read(fakeStore()), { active: S.FREE, slots: {} }, 'nor another storage\'s');
  s.removeItem('pharloom.saves');
  assert.deepEqual(S.read(s), { active: S.FREE, slots: {} });
});
