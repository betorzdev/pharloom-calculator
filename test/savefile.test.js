/* test/savefile.test.js — importing a real game: the .dat read back (a file made here the way
   the game makes it, with Node's own AES), the JSON fallback, and the profile's figures. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');

const F = require('../js/savefile.js');

const KEY = 'UKu52ePUBwetZ9wNX88o54dnfKRu0T1l';
const HEADER = [0, 1, 0, 0, 0, 255, 255, 255, 255, 1, 0, 0, 0, 0, 0, 0, 0, 6, 1, 0, 0, 0];

// A userN.dat as the game writes it: header, length in 7-bit bytes, base64 of AES-256-ECB, 0x0B.
function datOf(json) {
  const c = crypto.createCipheriv('aes-256-ecb', Buffer.from(KEY, 'latin1'), null);
  const b64 = Buffer.from(Buffer.concat([c.update(JSON.stringify(json), 'utf8'), c.final()]).toString('base64'), 'ascii');
  const len = [];
  for (let n = b64.length; ; n >>= 7) { if (n < 0x80) { len.push(n); break; } len.push((n & 0x7f) | 0x80); }
  return new Uint8Array(Buffer.concat([Buffer.from(HEADER), Buffer.from(len), b64, Buffer.from([11])]));
}

// Hornet at the start, as playerData carries her (the field names from the trackers' source).
const BASE = { silk: 0, silkMax: 9, maxHealth: 5, nailUpgrades: 0, playTime: 0, completionPercentage: 0, geo: 0, ShellShards: 0, permadeathMode: 0 };

test('a .dat made like the game makes it is decrypted back to its playerData', () => {
  // Long enough for many blocks and a length of three 7-bit bytes, with accents in it.
  const pd = { ...BASE, geo: 1234, note: 'Telalejana '.repeat(3000) };
  const r = F.read(datOf({ playerData: pd, sceneData: {} }));
  assert.equal(r.ok, true);
  assert.deepEqual(r.pd, pd);
  assert.deepEqual(r.sd, {});
});

test('a save that is already JSON is read as it is; anything else is refused', () => {
  const json = new TextEncoder().encode('﻿' + JSON.stringify({ playerData: BASE }));
  assert.equal(F.read(json).ok, true);
  assert.deepEqual(F.read(new TextEncoder().encode('hello')), { ok: false, error: 'unreadable' });
  assert.deepEqual(F.read(new TextEncoder().encode('{"playerData":{"geo":3}}')), { ok: false, error: 'notSave' });
  const broken = datOf({ playerData: BASE });
  broken[40] ^= 0xff;
  assert.equal(F.read(broken).ok, false);
});

test("the profile's figures: time, completion, rosaries, shards, Steel Soul, the version and the slot", () => {
  const m = F.meta({ ...BASE, version: '1.0.30000', playTime: 3661.5, completionPercentage: 93, geo: 2100, ShellShards: 350, permadeathMode: 2, profileID: 3 });
  assert.deepEqual(m, { version: '1.0.30000', time: 3661.5, completion: 93, rosaries: 2100, shards: 350, steel: true, dead: true, profile: 3 });
  assert.deepEqual(F.meta({}), { version: '', time: 0, completion: 0, rosaries: 0, shards: 0, steel: false, dead: false, profile: null });
});

test('a restore point wraps a whole .dat, with the save one level down, and says when and why', () => {
  const inner = datOf({ saveGameData: { playerData: { ...BASE, geo: 77 }, sceneData: { persistentBools: { serializedList: [] } } } });
  const wrap = datOf({ data: Buffer.from(inner).toString('base64'), date: '2025/10/18', version: '1.0.28891',
    number: 16, identifier: 'GAINED_MELODY_CONDUCTOR' });
  const r = F.read(wrap);
  assert.equal(r.ok, true);
  assert.equal(r.pd.geo, 77);
  assert.deepEqual(r.sd, { persistentBools: { serializedList: [] } });
  assert.deepEqual(r.restore, { number: 16, date: '2025/10/18', event: 'GAINED_MELODY_CONDUCTOR' });
  assert.equal(F.read(datOf({ data: 'not base64!' })).ok, false);
});

test("a game goes into a slot's five keys and comes back whole; a damaged key falls back to empty", () => {
  const pd = { ...BASE, maxHealthBase: 7, geo: 5, playTime: 60, blackThreadWorld: true };
  const snap = F.toSnapshot(pd, null, 1700000000000);
  assert.deepEqual(Object.keys(snap).sort(), ['pharloom.journal', 'pharloom.meta', 'pharloom.owned', 'pharloom.progress', 'pharloom.trail']);
  const g = F.gameOf(snap);
  assert.deepEqual(g, F.game(pd, null));
  assert.equal(F.metaOf(snap).saved, 1700000000000);
  const hurt = F.gameOf({ ...snap, 'pharloom.owned': '{"tools":"nope"}', 'pharloom.progress': 'not json' });
  assert.deepEqual([hurt.tools, hurt.masks, hurt.act], [[], 0, 1]);
  assert.deepEqual(F.gameOf(null).journal, {});
});

test('every import writes seafarerUp, the mark of a slot read since the site knew Sea of Sorrow', () => {
  // js/app-saves.js staleSos: a slot without it was kept before (12-Dec-2026), and a 1.1 save in it lacks the DLC's Tools and Crest.
  for (const up of [true, false]) {
    const snap = F.toSnapshot({ ...BASE, upgradedSeafarerCrest: up }, null, 1700000000000);
    assert.equal(JSON.parse(snap['pharloom.progress']).seafarerUp, up);
  }
  const old = F.toSnapshot({ ...BASE }, null, 1700000000000);
  const p = JSON.parse(old['pharloom.progress']);
  delete p.seafarerUp;
  assert.equal(F.gameOf({ ...old, 'pharloom.progress': JSON.stringify(p) }).seafarerUp, false, 'read as false all the same');
});

test("the Journal counts what the save's own game asks for: 230 on 1.0, 258 since 1.1, one more in Steel Soul", () => {
  const CP = require('../js/completion.js'), J = require('../js/journal.js'), CO = require('../js/collectibles.js');
  const need = (version, steel) => CP.bookNeed({ version, steel });
  assert.deepEqual([need('1.0.28650', false), need('1.0.30000', true), need('1.1.33339', false), need('1.1.33339', true)], [230, 231, 258, 259]);
  // No version known (no save, or a slot with a damaged profile): the game's as it is today.
  assert.deepEqual([CP.bookNeed(null), need('', false), need('1.10.1', false)], [258, 258, 258]);
  assert.deepEqual(J.REQUIRED, { classic: need('', false), steel: need('', true) });
  const list = J.BOOK.map((e) => ({ Name: CO.JOURNAL[e.id], Record: { Kills: e.kills || 1 } }));
  const full = (version, keep) => F.toSnapshot({ ...BASE, version, EnemyJournalKillData: { list: list.filter((x, i) => keep(J.BOOK[i])) } }, null, 1700000000000);
  const count = (s) => { const m = F.metaOf(s); return [CP.bookDone(F.gameOf(s).journal, m), CP.bookNeed(m)]; };
  assert.deepEqual(count(full('1.0.30000', (e) => !e.expansion)), [230, 230]);
  assert.deepEqual(count(full('1.1.33339', (e) => !e.expansion)), [230, 258], 'the Memento of 1.0 in 1.1: its entries still to do');
  assert.deepEqual(count(full('1.1.33339', () => true)), [258, 258]);
  // A slot kept by the site before it had the 28 (no book in its profile): read whole, no error, short of them.
  const was = full('1.1.33339', (e) => !e.expansion), m = JSON.parse(was['pharloom.meta']);
  assert.equal(m.book, J.BOOK.length, 'every import writes how many entries it read (js/app-saves.js staleBook)');
  delete m.book;
  const old = { ...was, 'pharloom.meta': JSON.stringify(m) };
  assert.deepEqual([count(old), F.metaOf(old).book], [[230, 258], undefined]);
});

test('what posts Final Audience: the Second Sentinel woken and met, Songclave\'s level, the Cogheart Pieces held', () => {
  // GameManager.TimePasses (js/app-progress.js OPENS): read so the Tasks tab can say what's missing.
  const pd = { ...BASE, wokeSongChevalier: true, songChevalierEncounters: 1, songChevalierQuestReady: false, enclaveLevel: 2,
    Collectables: { savedData: [{ Name: 'Cog Heart Pieces', Data: { Amount: 0 } }] } };
  const want = { read: true, woke: true, met: 1, ready: false, clave: 2, pieces: 0 };
  assert.deepEqual(F.game(pd).sentinel, want);
  assert.deepEqual(F.gameOf(F.toSnapshot(pd)).sentinel, want);
  assert.deepEqual(F.game({ ...BASE, Collectables: { savedData: [{ Name: 'Cog Heart Pieces', Data: { Amount: 2 } }] } }).sentinel,
    { read: true, woke: false, met: 0, ready: false, clave: 0, pieces: 2 });
  // A slot kept before the site read them says nothing: the rule alone is shown.
  assert.deepEqual(F.gameOf({ 'pharloom.progress': JSON.stringify({ sentinel: { met: 'x' } }) }).sentinel, {});
});

test('what posts the other late wishes: each quest\'s own test and what a rest sets (js/app-progress.js wishNext)', () => {
  const pd = { ...BASE, BelltownRelicDealerGaveRelic: true, BelltownGreeterConvo: 1, BelltownGreeterMetTimePassed: false, BelltownHouseState: 1,
    citadelHalfwayComplete: true, metShermaEnclave: true, visitedWard: false, shermaQuestActive: false, enclaveDonation2_Available: true,
    BelltownCouriersMet: true, UnlockedBaySubmersible: true, smeebugSentQuest: false };
  const g = F.game(pd);
  assert.deepEqual(g.posting, { read: true, relic: true, pavo: true, greeter: false, house: 1, halfway: true, dancers: false, clawline: false,
    enclave: false, shakra: false, groal: false, sherma: true, ward: false, balm: false, clave2: true,
    // Sea of Sorrow's: the slot has them (bay), and each flag.
    bay: true, couriersMet: true, abyss: false, entered: false, couriers: false, sub: true, attack: false, meego: false, gamorga: false });
  assert.deepEqual(F.gameOf(F.toSnapshot(pd)).posting, g.posting);
  // A slot kept before the site read them says nothing: Free mode's «Posted later» is shown.
  assert.deepEqual(F.gameOf({ 'pharloom.progress': JSON.stringify({ posting: { relic: true } }) }).posting, {});
});

test("a slot keeps its pieces by what they are, so a regenerated list still finds them", () => {
  const CO = require('../js/collectibles.js');
  const i = CO.PIECES.findIndex((p) => p[2][0] === 'bool' && p[2][1] === 'Crawl_02');
  const snap = F.toSnapshot({ ...BASE }, { persistentBools: { serializedList: [{ SceneName: 'Crawl_02', ID: 'Heart Piece', Value: true }] } });
  const kept = JSON.parse(snap['pharloom.progress']).pieces;
  assert.deepEqual(kept, ['mask-shard ["bool","Crawl_02","Heart Piece"]']);
  assert.deepEqual(F.gameOf(snap).pieces, [i]);
  const gone = { ...snap, 'pharloom.progress': JSON.stringify({ pieces: ['flea ["flag","NoSuchFlea"]', kept[0]] }) };
  assert.deepEqual(F.gameOf(gone).pieces, [i]);
});

test('the gauntlets cleared: the arena\'s flag in sceneData or playerData, or what the fight leaves', () => {
  const bools = (...l) => ({ persistentBools: { serializedList: l.map(([s, id, v]) => ({ SceneName: s, ID: id, Value: v })) } });
  const pd = { ...BASE, song_04_battleCompleted: true, slab_cloak_battle_completed: true,
    QuestCompletionData: { savedData: [{ Name: 'Save Sherma', Data: { IsCompleted: true } }] } };
  const g = F.game(pd, bools(['Bone_01', 'Battle Scene', true], ['Cog_05', 'Battle Scene', false]));
  // Slab_16's two arenas set the same flag: not caged is the Choral Chambers way in.
  assert.deepEqual(g.gauntlets.sort(), ['choral-chambers', 'the-marrow-1', 'the-slab-3', 'whiteward-1']);
  const caged = F.game(pd, bools(['Slab_03', 'door_slabCaged', true]));
  assert.ok(caged.gauntlets.includes('the-slab-2') && !caged.gauntlets.includes('the-slab-3'));
  // Into a slot by id and back; an id the list no longer has is dropped, an old slot has none but
  // what the slot itself says (its wishes complete: Save Sherma clears Whiteward's arena).
  const snap = F.toSnapshot(pd, null);
  assert.deepEqual(F.gameOf(snap).gauntlets, F.game(pd, null).gauntlets);
  const old = JSON.parse(snap['pharloom.progress']);
  assert.deepEqual(F.gameOf({ ...snap, 'pharloom.progress': JSON.stringify({ ...old, gauntlets: ['gone', 'groal'] }) }).gauntlets, ['groal', 'whiteward-1']);
  delete old.gauntlets;
  assert.deepEqual(F.gameOf({ ...snap, 'pharloom.progress': JSON.stringify(old) }).gauntlets, ['whiteward-1']);
  delete old.quests;
  assert.deepEqual(F.gameOf({ ...snap, 'pharloom.progress': JSON.stringify(old) }).gauntlets, []);
});

test('an area map\'s marks are had by the maps the slot keeps, also in a slot from before they were marks', () => {
  const SP = require('../js/spots.js');
  const marks = (flag) => SP.EXTRAS.flatMap((x, i) => (x[0] === 'map' && x[2][1] === flag ? [i] : []));
  const pd = { ...BASE, HasHallsMap: true, HasWildsMap: true };
  const snap = F.toSnapshot(pd, null);
  const had = [...marks('HasHallsMap'), ...marks('HasWildsMap')].sort((a, b) => a - b);
  assert.equal(marks('HasHallsMap').length, 2, 'the Choral Chambers map is a mark in two rooms');
  assert.deepEqual(F.gameOf(snap).extras.filter((i) => SP.EXTRAS[i][0] === 'map'), had);
  const old = JSON.parse(snap['pharloom.progress']);
  const before = F.gameOf({ ...snap, 'pharloom.progress': JSON.stringify({ ...old, extras: [] }) });
  assert.deepEqual(before.extras, had);
});

test('Sea of Sorrow\'s maps are read: the Bay and its islands in colour once bought, not faint', () => {
  const M = require('../js/map.js');
  const R = require('../js/rooms.js');
  const pd = { ...BASE, HasBayTownMap: true, HasBaySeaMap: true, HasBlueIslandMap: true, HasCrawlMap: true };
  const g = F.game(pd, {});
  assert.deepEqual(g.maps, ['Crawl', 'BayTown', 'BaySea', 'BlueIsland']);
  // Every room of the Bay and of an Undersea isle mapped: drawn in colour; Scourer's Fort's map isn't bought: faint.
  const isle = (a) => M.PIECES.filter((e) => e.a === a).map((e) => e.s);
  const game = { ...g, mapped: [...isle('Pharloom_Bay'), ...isle('Bay_Island_Twins'), ...isle('Bay_Fort')], mappedRead: true, quill: true };
  const view = R.mapView(game, { all: true }).pieces;
  const faint = (a) => view.filter((p) => p.e.a === a).map((p) => p.faint);
  for (const a of ['Pharloom_Bay', 'Bay_Island_Twins']) assert.ok(faint(a).length && faint(a).every((f) => !f), a);
  assert.ok(faint('Bay_Fort').length && faint('Bay_Fort').every((f) => f), 'Bay_Fort');
  // A Seaswimmer stop is lit once its travel map shows it.
  assert.ok(F.game({ ...pd, DiscoveredLocation_Reef: true }, {}).lit.includes('seaswimmer Bay_Island_Test_Left'));
  assert.ok(!g.lit.includes('seaswimmer Bay_Island_Test_Left'));
});

test('the map\'s pins lit: a Bellway station unlocked, a toll bench paid; kept in the slot by what they are', () => {
  const pd = { ...BASE, UnlockedFastTravel: true, UnlockedDocksStation: true };
  const sd = { persistentBools: { serializedList: [{ SceneName: 'Dock_01', ID: 'bell_toll_machine', Value: true }] } };
  const g = F.game(pd, sd);
  assert.ok(g.lit.includes('bellway Bellway_02'), 'the Deep Docks station');
  assert.ok(g.lit.includes('bench Dock_01'), 'the toll paid');
  assert.ok(!g.lit.includes('bellway Bellway_City'), 'a station not unlocked');
  assert.ok(g.lit.includes('bellway Bonetown'), 'Bone Bottom\'s needs only the Bellways');
  const snap = F.toSnapshot(pd, sd);
  assert.deepEqual(F.gameOf(snap).lit, g.lit);
  const old = JSON.parse(snap['pharloom.progress']);
  assert.deepEqual(F.gameOf({ ...snap, 'pharloom.progress': JSON.stringify({ ...old, lit: ['bellway Nowhere', 'bench Dock_01'] }) }).lit, ['bench Dock_01']);
});

test('where the Seaswimmer is moored (BaySubmersibleLocation): kept in the slot; 0 in a save or a slot without it', () => {
  const pd = { ...BASE, respawnScene: 'Bay_Submersible', respawnMarkerName: 'RestBench', respawnType: 1, BaySubmersibleLocation: 6 };
  const snap = F.toSnapshot(pd, null);
  assert.equal(F.gameOf(snap).moored, 6);
  assert.equal(F.game(BASE).moored, 0);
  const { moored, ...old } = JSON.parse(snap['pharloom.progress']);
  assert.equal(moored, 6);
  const was = F.gameOf({ ...snap, 'pharloom.progress': JSON.stringify(old) });
  assert.deepEqual([was.bench, was.moored], ['Bay_Submersible', 0]);
  assert.equal(F.gameOf({ ...snap, 'pharloom.progress': JSON.stringify({ ...old, moored: 'Bay_Fort' }) }).moored, 0);
});

test('where Hornet wakes: a bench (respawnType 1), or a room\'s own respawn marker; a slot from before says a bench', () => {
  const bench = F.game({ ...BASE, respawnScene: 'Bonetown', respawnMarkerName: 'RestBench', respawnType: 1 });
  assert.equal(bench.bench, 'Bonetown');
  assert.equal(bench.rested, true);
  const pd = { ...BASE, respawnScene: 'Peak_08b', respawnMarkerName: 'Death Respawn Marker', respawnType: 0 };
  assert.equal(F.game(pd).rested, false);
  const snap = F.toSnapshot(pd, null);
  assert.equal(F.gameOf(snap).rested, false);
  const old = JSON.parse(snap['pharloom.progress']);
  delete old.rested;
  assert.equal(F.gameOf({ ...snap, 'pharloom.progress': JSON.stringify(old) }).rested, true);
});

test('Free mode\'s marks (the Inventory) read back through the same keys a save uses', () => {
  const CO = require('../js/collectibles.js');
  const i = CO.PIECES.findIndex((p) => p[0] === 'memory-locket');
  const g = F.gameOf({
    'pharloom.owned': JSON.stringify({ tools: ['straight-pin'], crests: ['hunter'], skills: [], arts: ['needle-strike'] }),
    'pharloom.progress': JSON.stringify({ everbloom: true, pieces: [F.pieceKey(CO.PIECES[i])] }),
  });
  assert.deepEqual(g.tools, ['straight-pin']);
  assert.deepEqual(g.arts, ['needle-strike']);
  assert.equal(g.everbloom, true);
  assert.deepEqual(g.pieces, [i]);
  assert.equal(g.masks, 0, 'the ladders stay the free build\'s, not the marks\'');
});

test('the endings seen: CompletedEndings, a bit each (the game\'s CompletionState flags)', () => {
  const g = F.game({ ...BASE, CompletedEndings: 5 });
  assert.deepEqual(g.endings, ['weaver-queen', 'snared-silk']);
  assert.deepEqual(F.game({ ...BASE, CompletedEndings: 15 }).endings.length, 4);
  assert.deepEqual(F.gameOf(F.toSnapshot({ ...BASE, CompletedEndings: 8 })).endings, ['sister-of-the-void']);
});

test('the build worn: each Crest slot\'s Tool or Silk Skill, in the game\'s order, and whether a Locket opened it', () => {
  // As the author's save carries it (29-Sep-2026): the Hunter's three locked slots opened.
  const slot = (tool, open) => ({ EquippedTool: tool, IsUnlocked: open });
  const pd = { ...BASE, CurrentCrestID: 'Hunter', ToolEquips: { savedData: [{ Name: 'Hunter', Data: { Slots: [
    slot('', false), slot('', false), slot('Compass', false), slot('Silk Spear', false), slot('', true), slot('Tri Pin', true), slot('', false)] } }] } };
  const b = F.game(pd, null).build;
  assert.deepEqual(b.seats, [null, null, 'compass', 'silkspear', null, 'threefold-pin', null]);
  assert.deepEqual(b.unlocked, [false, false, false, false, true, true, false]);
  assert.deepEqual(b.tools, ['compass', 'threefold-pin']);
  assert.equal(b.skill, 'silkspear');
});

test('the purse: what is held of each Collectable, the two currencies, the Farsight and the Journal; kept in a slot', () => {
  const held = (Name, Amount) => ({ Name, Data: { Amount } });
  const pd = { ...BASE, geo: 1402, ShellShards: 744, hasJournal: true, ToolPouchUpgrades: 4,
    Collectables: { savedData: [held('Great Shard', 6), held('Shard Pouch', 9), held('Rosary_Set_Medium', 2), held('Rosary_Set_Huge_White', 0),
      held('Farsight', 1), held('Mossberry', 3)] } };
  const g = F.game(pd, null);
  assert.equal(g.purse['beast-shard'], 6);
  assert.equal(g.purse['shard-bundle'], 9);
  assert.equal(g.purse['rosary-necklace'], 2);
  assert.equal(g.purse['pale-rosary-necklace'], 0);
  assert.equal(g.purse['growstone'], 0);
  assert.equal(Object.keys(g.purse).length, 11);
  assert.deepEqual([g.rosaries, g.shards, g.farsight, g.hasJournal], [1402, 744, true, true]);
  // Assembled in the Bellhome, nothing carried: still had.
  assert.equal(F.game({ ...BASE, ConstructedFarsight: true }, null).farsight, true);
  assert.equal(F.game(BASE, null).farsight, false);
  // Through a slot and back; a damaged count falls back to none.
  const snap = F.toSnapshot(pd);
  assert.deepEqual(F.gameOf(snap).purse, g.purse);
  assert.equal(F.gameOf(snap).rosaries, 1402);
  const bad = { ...snap, 'pharloom.progress': JSON.stringify({ purse: { 'beast-shard': 'x', 'shard-bundle': -4, other: 3 } }) };
  assert.equal(F.gameOf(bad).purse['beast-shard'], 0);
  assert.equal(F.gameOf(bad).purse['shard-bundle'], 0);
  assert.equal('other' in F.gameOf(bad).purse, false);
});

test('the keys and lasting items: held, or spent at their door; kept in a slot', () => {
  const held = (Name, Amount) => ({ Name, Data: { Amount } });
  // As the author's saves have them: one Simple Key held after buying Pebb's and Jubilana's and
  // using one, the Architect's Key spent on its chapel, the White Key bought from Jubilana (its
  // pickup flag false), two of the Slab's keys, the Materium carried.
  const pd = { ...BASE, PurchasedBonebottomFaithToken: true, MerchantEnclaveSimpleKey: true, PurchasedArchitectKey: true,
    MerchantEnclaveWardKey: true, HasSlabKeyA: true, HasSlabKeyC: true, OpenedCrowSummonsDoor: true,
    Collectables: { savedData: [held('Simple Key', 1), held('Architect Key', 0), held('Materium', 1), held('Craw Summons', 0)] } };
  const g = F.game(pd, null);
  assert.deepEqual(g.items, { 'plasmium-gland': 0, materium: 1, crawbell: 0, 'simple-key': 2, 'slab-keys': 2, 'white-key': 1,
    'surgeons-key': 0, 'architects-key': 1, 'diving-bell-key': 0, 'bellhome-key': 0, 'craw-summons': 1,
    'researchers-key': 0, 'brig-key': 0, 'bedchamber-key': 0 });
  // Sea of Sorrow's three: held, or what having each did.
  const sea = F.game({ ...BASE, collectedFortCellKey: true, BayMansionAttendantGaveKey: true, Collectables: { savedData: [held('Bay Island Lab Key', 1)] } }, null).items;
  assert.deepEqual([sea['researchers-key'], sea['brig-key'], sea['bedchamber-key']], [1, 1, 1]);
  // The Karak corpse's key, by its room's pickup.
  const sd = { persistentBools: { serializedList: [{ SceneName: 'Bellshrine_Coral', ID: 'Collectable Item Pickup', Value: true }] } };
  assert.equal(F.game(BASE, sd).items['simple-key'], 1);
  assert.deepEqual(F.gameOf(F.toSnapshot(pd)).items, g.items);
  // A damaged or unknown count falls back to none, and a count stops at the most there are.
  const bad = F.gameOf({ 'pharloom.progress': '{"items":{"simple-key":9,"white-key":"x","other":1}}' }).items;
  assert.deepEqual([bad['simple-key'], bad['white-key'], 'other' in bad], [4, 0, false]);
});

test('a Tool handed back (unlocked and hidden) is gaveBack, not held; kept in a slot', () => {
  const tool = (Name, IsUnlocked, IsHidden) => ({ Name, Data: { IsUnlocked, IsHidden } });
  // As Zylotol leaves it once Alchemist's Assistant is done, and the Caretaker the Snare Setter.
  const pd = { ...BASE, Tools: { savedData: [tool('Extractor', true, true), tool('Silk Snare', true, true), tool('Lifeblood Syringe', true, false)] } };
  const g = F.game(pd, null);
  assert.deepEqual(g.tools, ['plasmium-phial']);
  assert.deepEqual(g.gaveBack.sort(), ['needle-phial', 'snare-setter']);
  assert.deepEqual(F.gameOf(F.toSnapshot(pd)).gaveBack.sort(), ['needle-phial', 'snare-setter']);
  assert.deepEqual(F.gameOf({ 'pharloom.progress': '{"gaveBack":["needle-phial","nope"]}' }).gaveBack, ['needle-phial']);
});

test("a wish taken is 'accepted' whether it's done or not; 'quest' only once done", () => {
  const quest = (IsAccepted, IsCompleted) => ({ QuestCompletionData: { savedData: [{ Name: 'Beastfly Hunt', Data: { IsAccepted, IsCompleted } }] } });
  // Bone_East_17b's wall: open by its bool or by the wish taken (tools/gen-spots.js CHECK_OF).
  const SP = require('../js/spots.js');
  const i = SP.EXTRAS.findIndex((x) => x[0] === 'wall' && JSON.stringify(x[2]).includes('Beastfly Hunt'));
  assert.ok(i >= 0);
  assert.equal(F.game({ ...BASE, ...quest(false, false) }, null).extras.includes(i), false);
  assert.equal(F.game({ ...BASE, ...quest(true, false) }, null).extras.includes(i), true);
  assert.equal(F.game({ ...BASE, ...quest(true, true) }, null).extras.includes(i), true);
});

test('what a wish asks to be brought is carried by its save name, kept through a snapshot', () => {
  const item = (Name, Amount) => ({ Name, Data: { Amount } });
  const pd = { ...BASE, Collectables: { savedData: [item('Crow Feather', 7), item('Fine Pin', 0), item('Rosary_Set_Small', 2)] },
    Tools: { savedData: [{ Name: 'Extractor', Data: { IsUnlocked: true } }] } };
  // Only the held, only what a wish asks for (a rosary string isn't).
  assert.deepEqual(F.game(pd, null).carried, { 'Crow Feather': 7, Extractor: 1 });
  assert.deepEqual(F.gameOf(F.toSnapshot(pd)).carried, { 'Crow Feather': 7, Extractor: 1 });
  // A slot kept before the field, or one with junk in it, carries nothing it can't read.
  assert.deepEqual(F.gameOf({ 'pharloom.progress': '{}' }).carried, {});
  assert.deepEqual(F.gameOf({ 'pharloom.progress': '{"carried":{"Crow Feather":3,"Nope":2,"Fine Pin":-1}}' }).carried, { 'Crow Feather': 3 });
});

test('import-bad says why, the extension and the kind of name, never the name', () => {
  const P = F.importProps;
  assert.deepEqual(P('user1.dat', 'unreadable'), { why: 'unreadable', ext: 'dat', kind: 'user' });
  assert.deepEqual(P('User3.DAT', 'notSave'), { why: 'notSave', ext: 'dat', kind: 'user' });
  assert.deepEqual(P('restoreData12.dat', 'unreadable'), { why: 'unreadable', ext: 'dat', kind: 'restore' });
  assert.deepEqual(P('shared.dat', 'notSave'), { why: 'notSave', ext: 'dat', kind: 'shared' });
  assert.deepEqual(P('user1.dat.bak1', 'unreadable'), { why: 'unreadable', ext: 'bak1', kind: 'other' });
  // Game Pass containers have no extension.
  assert.deepEqual(P('A1B2C3D4E5F600112233445566778899', 'unreadable'), { why: 'unreadable', ext: 'none', kind: 'other' });
  assert.deepEqual(P('', 'io'), { why: 'io', ext: 'none', kind: 'other' });
  assert.deepEqual(P('my game (1).json', 'notSave'), { why: 'notSave', ext: 'json', kind: 'other' });
  assert.equal(P('a.some weird ext!', 'io').ext, 'odd');
  assert.equal(P('x.dat', 'whatever').why, 'unreadable');
  // Nothing of the name travels.
  for (const n of ['Albert Perez saves.dat', 'user1.dat']) assert.doesNotMatch(JSON.stringify(P(n, 'io')), /Albert|Perez|saves/);
});
