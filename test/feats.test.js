/* test/feats.test.js: the game's achievements (js/achievements.js, generated), what a save says of
   each (js/feats.js, kept in the slot as game().feats) and shared.dat, the account's (js/savefile.js
   readShared). The real saves are npm run check-pack's: every achievement Albert's shared.dat has is
   earned in one of his saves. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const F = require('../js/savefile.js');
const FE = require('../js/feats.js');
const { LIST } = require('../js/achievements.js');

test('the 56 achievements: the game\'s order, its names, 18 hidden, each with its picture', () => {
  assert.equal(LIST.length, 56);
  assert.equal(LIST[0].key, 'FIRST_TOOL');
  assert.equal(LIST[LIST.length - 1].key, 'BAY_GET_MEMENTO');
  assert.equal(LIST.filter((a) => a.hidden).length, 18);
  for (const a of LIST) {
    assert.ok(a.name.es && a.name.en && a.desc.es && a.desc.en, a.key);
    assert.ok(fs.existsSync(path.join(ROOT, FE.icon(a.key))), a.key);
  }
  assert.equal(fs.readdirSync(path.join(ROOT, 'assets/icons/achievements')).length, 56, 'no picture left over');
});

test('an empty game has earned none, and every one has a state', () => {
  const s = FE.state(F.clone(F.EMPTY), { version: '1.1.33404', time: 600, completion: 0, steel: false });
  for (const a of LIST) assert.ok(s[a.key] && s[a.key].got === false, a.key);
  assert.deepEqual(s.SPEED_COMPLETION.clock, { now: 600, limit: 108000 });
  assert.equal(s.STEEL_SOUL.newGame, 'steel', 'a game that isn\'t Steel Soul never earns it');
  assert.equal(s.ALL_TOOLS.of, 61, 'one of Dead Bug\'s Purse and Shell Satchel per mode');
  assert.equal(s.ALL_CRESTS.of, 8);
  assert.equal(s.ALL_MAPS.of, 33);
});

test('the clock stops at 30 hours, and a 1.0 game counts the base game only', () => {
  const late = FE.state(F.clone(F.EMPTY), { version: '1.1.33404', time: 108001, completion: 90, steel: true });
  assert.equal(late.SPEED_COMPLETION.newGame, 'time');
  assert.equal(late.SPEEDRUN_1.newGame, 'time');
  assert.equal(late.STEEL_SOUL.newGame, undefined, 'a Steel Soul game still can');
  const old = FE.state(F.clone(F.EMPTY), { version: '1.0.30000', time: 0, completion: 0, steel: false });
  assert.equal(old.ALL_TOOLS.of, 56);
  assert.equal(old.ALL_CRESTS.of, 7);
  assert.equal(old.ALL_MAPS.of, 28);
});

test('an ending at 100% within 30 hours earns the challenges; a slot kept before reads its feats as none', () => {
  const g = { ...F.clone(F.EMPTY), endings: ['weaver-queen'], feats: { read: true, flags: ['defeatedLace1', 'nope'], shards: 3, frags: 1 }, masks: 1 };
  const s = FE.state(g, { version: '1.1.33404', time: 20 * 3600, completion: 100, steel: true });
  for (const k of ['ENDING_A', 'COMPLETION', 'SPEED_COMPLETION', 'STEEL_SOUL', 'STEEL_SOUL_FULL', 'DEFEATED_LACE_1', 'FIRST_MASK']) assert.ok(s[k].got, k);
  assert.ok(!s.SPEEDRUN_1.got);
  assert.equal(s.ALL_MASKS.have, 7, 'whole masks and the shards toward the next');
  assert.deepEqual(FE.clean(g.feats).flags, ['defeatedLace1'], 'a flag the list doesn\'t have is dropped');
  assert.deepEqual(FE.clean(undefined), {});
  const snap = F.snapOf({ ...F.clone(F.EMPTY), feats: g.feats }, {});
  assert.deepEqual(F.gameOf(snap).feats, { read: true, flags: ['defeatedLace1'], shards: 3, frags: 1 });
});

test('shared.dat: the keys set, never a profile', () => {
  const file = new TextEncoder().encode(JSON.stringify({ pairs: [{ Key: 'FIRST_TOOL', Value: '1' }, { Key: 'MapPinVisibilityState', Value: '2' },
    { Key: 'ALL_TOOLS', Value: '0' }, { Key: 'BAY_GET_SUB', Value: '1' }, { Key: 'bad key', Value: '1' }] }));
  assert.deepEqual(F.readShared(file), { ok: true, keys: ['FIRST_TOOL', 'BAY_GET_SUB'] });
  assert.equal(F.read(file).error, 'notSave', 'not a profile');
  assert.equal(F.readShared(new TextEncoder().encode('{"playerData":{"silk":1}}')).error, 'notSave');
  assert.equal(F.readShared(new Uint8Array([1, 2, 3])).error, 'unreadable');
});
