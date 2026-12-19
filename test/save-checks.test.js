/* test/save-checks.test.js: the Map's marks follow what the save really keeps (design/03-redesign.md,
   step 6, the save checks; the rules come from kb/data/game/gating.json, tools/extract-gating.py):
   one test per rule Albert picked on design/86 and the review's list. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');

require('../js/data.js');
require('../js/map.js');
require('../js/graph.js');
const SP = require('../js/spots.js');
const Q = require('../js/quests.js');
const GA = require('../js/gauntlets.js');
const PE = require('../js/people.js');
const F = require('../js/savefile.js');

const base = { silk: 0, silkMax: 9, maxHealth: 5 };
const bools = (...xs) => ({ persistentBools: { serializedList: xs.map(([SceneName, ID]) => ({ SceneName, ID, Value: true })) } });
const extraOf = (kind, scene, id) => SP.EXTRAS.findIndex((x) => x[0] === kind && x[3].toLowerCase() === scene.toLowerCase()
  && JSON.stringify(x[2]).includes(JSON.stringify(id)));
const done = (pd, sd, i) => F.game({ ...base, ...pd }, sd).extras.includes(i);

test('1 A: a slot keeps every Silver Bell spot of a room, though they share one key', () => {
  const bells = SP.TASKS.map((x, i) => (x[1] === 'Shiny Bell Goomba' ? i : -1)).filter((i) => i >= 0);
  assert.ok(bells.length >= 14, 'the drop spots');
  const pd = { ...base, QuestCompletionData: { savedData: [{ Name: 'Shiny Bell Goomba', Data: { IsCompleted: true } }] } };
  const g = F.game(pd), back = F.gameOf(F.toSnapshot(pd));
  for (const i of bells) assert.ok(g.tasks.includes(i) && back.tasks.includes(i), `task:${i}`);
  assert.deepEqual(back.tasks, g.tasks);
});

test('2 A: a way is open by what the save keeps instead of its own bool', () => {
  // A Lever with a playerDataBool never writes its own bool.
  const ant = extraOf('lever', 'Ant_17', 'ant_lever_persistent');
  assert.ok(ant >= 0 && done({ antBenchTrapDefused: true }, null, ant));
  const crow = extraOf('lever', 'Room_CrowCourt', 'greymoor_lever_simple');
  assert.ok(crow >= 0 && done({ hitCrowCourtSwitch: true }, null, crow));
  assert.ok(done({ BonePlazaOpened: true }, null, extraOf('plate', 'Bone_11b', 'Plate')), 'a pressure plate\'s flag');
  // The other lock of a cell's door: only the side used saves.
  const l = extraOf('lock', 'Slab_14', 'Slab Lock L'), r = extraOf('lock', 'Slab_14', 'Slab Lock R');
  assert.ok(done({}, bools(['Slab_14', 'Slab Lock L']), r) && done({}, bools(['Slab_14', 'Slab Lock L']), l));
  // A lock whose FSM keeps a flag (the far side of Slab_05's gate), a key door's receptacle flag.
  assert.ok(done({ slab_05_gateOpen: true }, null, extraOf('lock', 'Slab_03', 'Slab Lock (2)')));
  assert.ok(done({ openedSongGateDocks: true }, null, extraOf('lock', 'Room_Forge', 'dock_sealed_gate')));
  // Mosshome's silk vines go with the Bell Beast: a game cuts one, the other or neither.
  const vines = [extraOf('silkwall', 'Mosstown_02', 'Thick Silk Vines'), extraOf('silkwall', 'Mosstown_02', 'Thick Silk Vines (1)')];
  for (const v of vines) assert.ok(v >= 0 && done({ defeatedBellBeast: true }, null, v) && !done({}, null, v));
  // One wall seen from three rooms, by the flag the far side's script sets.
  assert.ok(done({ openedDocksBackEntrance: true }, null, extraOf('wall', 'Dock_03', 'Breakable Wall_Silhouette')));
  // A door that goes with someone isn't opened by the flag that takes it away (Bone_12's second cell).
  const cell = SP.EXTRAS.find((x) => x[3] === 'Bone_12' && JSON.stringify(x[2]).includes('jail_door (2)'));
  assert.ok(cell && !JSON.stringify(cell[2]).includes('IsPinGallerySetup'));
});

test('3 A: what the game takes away is marked so: Act 3\'s swaps, the other arena of a pair', () => {
  for (const id of ['rosary_string_small (1)', 'City Shard Chest']) {
    const x = SP.EXTRAS.find((e) => e[3] === 'Dock_06_Church' && JSON.stringify(e[2]).includes(JSON.stringify(id)));
    assert.ok(x && x[5] && x[5].gone === 'act3', id);
  }
  const slab = (id) => GA.GAUNTLETS.find((x) => x.id === id);
  assert.deepEqual(slab('the-slab-2').gone, { gauntlet: 'the-slab-3' });
  assert.deepEqual(slab('the-slab-3').gone, { gauntlet: 'the-slab-2' });
  assert.ok(SP.EXTRAS.filter((x) => x[5] && x[5].gone === 'act3').length > 30, 'the rooms\' «Normal World»');
  assert.ok(SP.TASKS.every((x) => x[8] === null || x[8] === 'act3'));
});

test('4 A: what only one mode has says which', () => {
  const coral = SP.EXTRAS.find((x) => x[0] === 'silkeater' && x[3] === 'Coral_37');
  assert.equal(coral[5].mode, 'normal');
  const wall = SP.EXTRAS.find((x) => x[3] === 'Dust_11' && x[2][0] === 'bool' && x[2][2] === 'Breakable Wall');
  assert.equal(wall && wall[5].mode, 'steel');
});

test('5 A: a hidden corner is uncovered by its own bool, the way it sits in, or the flag that takes it away', () => {
  const room = (scene) => SP.EXTRAS.findIndex((x) => x[0] === 'masked' && x[3] === scene);
  const bone = room('Bone_01');
  const other = SP.EXTRAS[bone][2][0] === 'all' ? SP.EXTRAS[bone][2].slice(1).map((c) => (c[0] === 'any' ? c[1] : c)).filter((c) => c[2] !== 'Secret Mask') : [];
  assert.ok(done({ greatBoneGateOpened: true }, bools(...other.map((c) => [c[1], c[2]])), bone), 'Bone_01 with its gate opened');
  // A mask only Steel Soul has isn't asked for in the room's check.
  const coral = SP.EXTRAS[room('Coral_37')];
  assert.ok(!coral || !JSON.stringify(coral[2]).includes('"Remasker New"]'));
  // A mask in a one-way wall: the wall's bool says it too.
  const chapel = SP.EXTRAS[room('Chapel_Wanderer')];
  assert.ok(JSON.stringify(chapel[2]).includes('["bool","Chapel_Wanderer","One Way Wall"]'));
});

test('6 A: the Act 3 Moss Mother is beaten once the Journal\'s kills pass the other fights\'', () => {
  assert.ok(SP.BOSSES.some((b) => b[0] === 'moss-mother-act-3-moss-grotto'));
  const beaten = (kills, weave) => F.game({ ...base, EnemyJournalKillData: { list: [{ Name: 'Mossbone Mother', Record: { Kills: kills } }] } },
    weave ? bools(['Weave_03', 'Boss Scene']) : null).bosses.includes('moss-mother-act-3-moss-grotto');
  assert.ok(!beaten(3, true) && beaten(4, true), 'after the Chapel\'s one and Weavenest Atla\'s two');
  assert.ok(!beaten(1, false) && beaten(2, false), 'after the Chapel\'s one');
});

test('7 A: Last Dive\'s pin is done as its wish is, by Lost Lace in the Journal', () => {
  const i = SP.TASKS.findIndex((x) => x[0] === 'goal' && x[1] === 'Black Thread Pt6 Flower');
  assert.ok(i >= 0);
  const g = F.game({ ...base, EnemyJournalKillData: { list: [{ Name: 'Lost Lace', Record: { Kills: 1 } }] } });
  assert.ok(g.tasks.includes(i));
});

test('8 A: Sinner\'s Road\'s first gauntlet is cleared once the cage\'s key is taken', () => {
  const x = GA.GAUNTLETS.find((g) => g.id === 'sinners-road-1');
  assert.ok(F.game({ ...base, CollectedDustCageKey: true }).gauntlets.includes(x.id));
});

test('9 A: every door a key opens is a mark with a check, and the demo\'s isn\'t', () => {
  const locks = SP.EXTRAS.filter((x) => x[0] === 'lock');
  for (const [k, scenes] of Object.entries(Q.LOCKS)) for (const sc of scenes) {
    if (k === 'Dock Demo Key') { assert.ok(!locks.some((x) => x[3].toLowerCase() === sc.toLowerCase()), 'the demo\'s door'); continue; }
    assert.ok(locks.some((x) => x[3].toLowerCase() === sc.toLowerCase()), `${k}'s door in ${sc}`);
  }
  const ward = locks.find((x) => x[3] === 'Ward_01');
  assert.deepEqual(ward[2], ['bool', 'Ward_01', 'under_lift_large'], 'the White Key machine writes the lift\'s bool');
});

test('10 A: the Second Sentinel is met once fought, and Garmond gone once Lost Garmond is beaten', () => {
  const p = (id) => PE.PEOPLE.find((x) => x.id === id);
  assert.ok(p('song-knight').met.includes('encounteredSongChevalierBoss') && p('song-knight').met.includes('songChevalierEncounters'));
  assert.deepEqual(p('garmond').gone, ['garmondBlackThreadDefeated']);
});

test('11 A: what the game never switches on and the demo\'s aren\'t marks', () => {
  const has = (scene, id) => SP.EXTRAS.some((x) => x[3].toLowerCase() === scene.toLowerCase() && JSON.stringify(x[2]).includes(JSON.stringify(id)));
  assert.ok(!has('Ward_01', 'Breakable Wall (1)') && !has('Tube_Hub', 'Breakable Floor_basic') && !has('Slab_Cell_Quiet', 'One Way Wall'));
  assert.ok(!has('Bone_East_01', 'Collectable Item Pickup'), 'the demo gate\'s Shard Bundle');
  assert.ok(!has('Clover_04b', 'Clover Gate') && !has('Clover_04b', 'Clover Gate (1)'), 'Verdania\'s two gates, worked by a plate nothing switches on');
});

test('a slot kept before the save checks still has what it had: its marks under their old checks', () => {
  // As the code before kept them: each extra by its kind and its old check (js/savefile.js pieceKey).
  const old = (i) => SP.EXTRAS[i][0] + ' ' + JSON.stringify(SP.EXTRAS[i][5].was);
  const lock = extraOf('lock', 'Slab_14', 'Slab Lock L'), vine = extraOf('silkwall', 'Mosstown_02', 'Thick Silk Vines (1)');
  const room = SP.EXTRAS.findIndex((x) => x[0] === 'masked' && x[3] === 'Chapel_Wanderer');
  for (const i of [lock, vine, room]) assert.ok(SP.EXTRAS[i][5] && SP.EXTRAS[i][5].was, `extra:${i} keeps its old check`);
  assert.deepEqual(SP.EXTRAS[lock][5].was, ['bool', 'Slab_14', 'Slab Lock L']);
  const back = F.gameOf({ 'pharloom.progress': JSON.stringify({ extras: [old(lock), old(vine), old(room)] }) });
  for (const i of [lock, vine, room]) assert.ok(back.extras.includes(i), `extra:${i} had before, had now`);
  // Today's keys go on as before.
  const now = F.gameOf(F.toSnapshot({ ...base }, bools(['Slab_14', 'Slab Lock R'])));
  assert.ok(now.extras.includes(lock) && now.extras.includes(extraOf('lock', 'Slab_14', 'Slab Lock R')));
  // And what the old slot itself says of the rest: the other lock of the door, the vines once the
  // Bell Beast is beaten, Last Dive by Lost Lace in the Journal; nothing it can't say.
  const r = extraOf('lock', 'Slab_14', 'Slab Lock R'), vine0 = extraOf('silkwall', 'Mosstown_02', 'Thick Silk Vines');
  const dive = SP.TASKS.findIndex((x) => x[0] === 'goal' && x[1] === 'Black Thread Pt6 Flower');
  const said = F.gameOf({ 'pharloom.progress': JSON.stringify({ extras: [old(lock)], bosses: ['bell-beast'], tasks: [] }),
    'pharloom.journal': JSON.stringify({ 'lost-lace': 1 }) });
  assert.ok(said.extras.includes(r) && said.extras.includes(vine0) && said.extras.includes(vine), 'the other lock, both vines');
  assert.ok(said.tasks.includes(dive), 'Last Dive');
  assert.ok(!said.extras.includes(extraOf('lever', 'Ant_17', 'ant_lever_persistent')), 'a flag the slot never kept says nothing');
});

test('npm run data stops unless pickups.json and gating.json were read from the same patch', () => {
  const G = require('../tools/gating.js');
  assert.equal(G.load('test', { gating: { patch: '1.0.30000', items: {} }, pickups: { patch: '1.0.30000' } }).patch, '1.0.30000');
  assert.throws(() => G.load('test', { gating: { patch: '1.0.30000' }, pickups: { patch: '1.0.40000' } }), /patch 1\.0\.30000 and pickups\.json from 1\.0\.40000/);
  assert.throws(() => G.load('test', { gating: { patch: '1.0.30000' }, pickups: {} }), /pickups\.json says no patch/);
  // The files in the repo agree.
  assert.ok(G.load('test').patch);
});

/* The four the save checks left (design/03-redesign.md, step 6, the leftovers; design/89-map-leftovers, Albert's
   picks: A in all four). */
const G = require('../tools/gating.js').load('test');
const gate = (scene, id) => G.items[scene + '|' + id] || {};
const accepted = (name) => ({ QuestCompletionData: { savedData: [{ Name: name, Data: { IsAccepted: true } }] } });

test('leftovers 1 A: Slab_16\'s jail gate is a gate, open by its bool, its own flag or the Broodmother\'s hunt', () => {
  const i = extraOf('gate', 'Slab_16', 'Jail Gate Door - Persistent');
  assert.ok(i >= 0 && extraOf('lock', 'Slab_16', 'Jail Gate Door - Persistent') < 0, 'a gate, not a lock');
  assert.deepEqual(gate('Slab_16', 'Jail Gate Door - Persistent').flags, ['slab_cloak_gate_reopened'], 'the flag its own FSM sets');
  assert.ok(done({}, bools(['Slab_16', 'Jail Gate Door - Persistent']), i) && done({ slab_cloak_gate_reopened: true }, null, i));
  assert.ok(done(accepted('Broodmother Hunt'), null, i), 'the hunt taken: the room keeps no gate');
  assert.ok(!done({ slab_cloak_battle_completed: true }, null, i), 'the fight won: shut');
  // A slot kept while it was a lock still has it.
  const old = 'lock ' + JSON.stringify(['bool', 'Slab_16', 'Jail Gate Door - Persistent']);
  assert.ok(F.gameOf({ 'pharloom.progress': JSON.stringify({ extras: [old] }) }).extras.includes(i));
});

test('the Acolytes\' arena drops nothing: its Heavy Rosary Necklace is never laid (tools/gating.js NEVER)', () => {
  assert.ok(!GA.GAUNTLETS.find((g) => g.id === 'whispering-vaults-2').reward, 'nothing, as the wiki says');
  assert.ok(!SP.EXTRAS.some((x) => x[0] === 'rosaries' && x[3] === 'Library_02'));
  // Every arena a pickup is dropped by is a gauntlet with that very reward or one the wiki names.
  for (const x of SP.EXTRAS) if (x[5] && x[5].fight) assert.ok((GA.GAUNTLETS.find((g) => g.id === x[5].fight) || {}).reward, x[5].fight);
});

test('what wasn\'t had aboard the Dauntilus is gone once her stop is; the flight\'s own covers aren\'t asked for', () => {
  const way = extraOf('shortcut', 'Bay_Ship_02', 'One Way Wall (1)');
  assert.ok(way >= 0);
  assert.ok(SP.EXTRAS.filter((x) => /^bay_ship_\d/i.test(x[3])).every((x) => x[5].person === 'DAUNTILUS'));
  assert.ok(!F.game({ ...base }).lostExtras.includes(way), 'she can still be boarded');
  assert.ok(F.game({ ...base, upgradedSeafarerCrest: true }).lostExtras.includes(way), 'gone with her');
  const had = F.game({ ...base, upgradedSeafarerCrest: true }, bools(['Bay_Ship_02', 'One Way Wall (1)']));
  assert.ok(had.extras.includes(way) && !had.lostExtras.includes(way), 'had first: had');
  const covers = JSON.stringify(SP.EXTRAS.filter((x) => x[0] === 'masked' && /^Bay_Ship_0[12]$/.test(x[3])).map((x) => x[2]));
  assert.ok(covers.length > 2 && !covers.includes('Remasker New Sharp Ultra (3)') && !covers.includes('Remasker New Sharp Ultra (1)'));
  assert.ok(!SP.EXTRAS.some((x) => x[0] === 'masked' && (x[3] === 'Belltown_06' || x[3] === 'Clover_10_web')), 'shut in the rock');
});

test('leftovers 3 A: Bone_12\'s cell doors are struck open, and Grindle\'s goes with him', () => {
  const one = extraOf('wall', 'Bone_12', 'jail_door (1)'), two = extraOf('wall', 'Bone_12', 'jail_door (2)');
  assert.ok(one >= 0 && two >= 0 && !SP.EXTRAS.some((x) => x[0] === 'lock' && x[3] === 'Bone_12'), 'breakable walls, not locks');
  assert.equal(gate('Bone_12', 'jail_door (2)').withPerson, 'GRINDLE');
  assert.equal(SP.EXTRAS[two][5].person, 'GRINDLE');
  // Gone, not opened, once Shellwood is reached with the door unbroken; opened by its bool.
  const away = F.game({ ...base, visitedShellwood: true });
  assert.ok(!away.extras.includes(two) && away.lostExtras.includes(two), 'gone with Grindle');
  const broken = F.game({ ...base, visitedShellwood: true }, bools(['Bone_12', 'jail_door (2)']));
  assert.ok(broken.extras.includes(two) && !broken.lostExtras.includes(two), 'broken first: had');
  assert.deepEqual(F.gameOf(F.toSnapshot({ ...base, visitedShellwood: true })).lostExtras, away.lostExtras, 'the slot keeps it');
  assert.ok(!F.game({ ...base }).lostExtras.includes(two), 'still there');
  // Only Grindle's, the Dauntilus, the bank's Snitchfly, a gauntlet's lava and a Crest's chapel: another that goes with someone needs its own words on the card.
  assert.deepEqual([...new Set(SP.EXTRAS.filter((x) => x[5] && x[5].person).map((x) => x[5].person))].sort(), ['CHAPEL', 'DAUNTILUS', 'GRINDLE', 'RISEN_LAVA', 'ROSARY_THIEF']);
  // A slot kept while they were locks still has them.
  const old = 'lock ' + JSON.stringify(['bool', 'Bone_12', 'jail_door (1)']);
  assert.ok(F.gameOf({ 'pharloom.progress': JSON.stringify({ extras: [old] }) }).extras.includes(one));
});

test('leftovers 4 A: Coral_41\'s chained crust walls are each a mark by its own bool', () => {
  const chain = ['Coral Crust Wall Tall (6)', 'Coral Crust Wall Mid (20)', 'Coral Crust Wall Mid (21)'];
  assert.equal(gate('Coral_41', chain[0]).breaks, chain[1]);
  assert.equal(gate('Coral_41', chain[1]).breaks, chain[2]);
  // Each break, struck or passed on, sets that wall's own bool: each its own mark.
  for (const id of chain) {
    const x = SP.EXTRAS.find((e) => e[0] === 'wall' && e[3] === 'Coral_41' && JSON.stringify(e[2]) === JSON.stringify(['bool', 'Coral_41', id]));
    assert.ok(x, id);
  }
});

/* The Map's checks and small fixes of 21-Oct-2026 (the Map audit, W3): a pickup's own removedBy
   flag says it was had, a delivery its delivered flag, the game's caches and Silkeater the
   completionist lacks, the keys' and their doors' Acts, the Skull Tyrant's return. */
test('the Pickled Muckmaggot is had once gotPickledRoachEgg is set, the Rasher once delivered', () => {
  const egg = SP.TASKS.findIndex((x) => x[0] === 'qitem' && x[3] === 'Dust_Chef');
  assert.ok(egg >= 0);
  assert.ok(F.game({ ...base, gotPickledRoachEgg: true }).tasks.includes(egg));
  assert.ok(!F.game(base).tasks.includes(egg));
  const rasher = SP.TASKS.findIndex((x) => x[0] === 'wspot' && x[1] === 'Great Gourmand');
  assert.ok(F.game({ ...base, GourmandGivenMeat: true }).tasks.includes(rasher));
  assert.ok(!F.game(base).tasks.includes(rasher));
});

test('Dock_01\'s two rosary strings and Bay_Fort_04\'s Silkeater are marks, emptied and broken by their own save', () => {
  const ints = (...xs) => ({ persistentInts: { serializedList: xs.map(([SceneName, ID, Value]) => ({ SceneName, ID, Value })) } });
  const med = SP.EXTRAS.findIndex((x) => x[0] === 'rosary-cache' && x[3] === 'Dock_01' && JSON.stringify(x[2]).includes('rosary_string_medium'));
  const half = SP.EXTRAS.findIndex((x) => x[0] === 'rosary-cache' && x[3] === 'Dock_01' && JSON.stringify(x[2]).includes('rosary_string_small_half'));
  assert.ok(med > 0 && half > 0 && SP.XY['extra:' + med] && SP.XY['extra:' + half], 'each at its point in Dock_01');
  // Emptied at 3 and 2 in every 1.0.30000 save of the author's that entered Dock_01; below, it still pays.
  const both = ints(['Dock_01', 'rosary_string_medium', 3], ['Dock_01', 'rosary_string_small_half', 2]);
  assert.ok(F.game(base, both).extras.includes(med) && F.game(base, both).extras.includes(half));
  assert.ok(!F.game(base, ints(['Dock_01', 'rosary_string_medium', 1])).extras.includes(med));
  // The completionist's, and Bay_Fort_04's (Scourer's Fort) the game's own. Not Under_20's, 91 units off its room.
  assert.equal(SP.EXTRAS.filter((x) => x[0] === 'silkeater').length, 10);
  assert.ok(!SP.EXTRAS.some((x) => ['silkeater', 'silk-cocoon'].includes(x[0]) && x[3] === 'Under_20'));
  const fort = SP.EXTRAS.findIndex((x) => x[0] === 'silkeater' && x[3] === 'Bay_Fort_04');
  assert.ok(fort > 0 && SP.EXTRAS[fort][1] === null && done({}, bools(['Bay_Fort_04', 'Silk Grub Large Cocoon']), fort), 'its room\'s Act, broken by its own bool');
});

test('the Diving Bell Key and its door are Act 3\'s, the Ruined Tool Act 1\'s', () => {
  const key = SP.EXTRAS.find((x) => x[0] === 'key' && x[4] && x[4].key === 'INV_NAME_DOCK_KEY');
  const door = SP.EXTRAS.find((x) => x[0] === 'lock' && x[3] === 'Dock_12');
  const ruined = SP.EXTRAS.find((x) => x[0] === 'keyitem' && x[4] && x[4].key === 'INV_NAME_BROKEN_SILKSHOT');
  assert.equal(key[1], 3);
  assert.equal(door[1], 3, 'a door takes its key\'s Act');
  assert.equal(ruined[1], 1);
  // The doors whose keys have no Act of their own keep none.
  for (const sc of Q.LOCKS['Simple Key']) {
    const x = SP.EXTRAS.find((y) => y[0] === 'lock' && y[3].toLowerCase() === sc.toLowerCase());
    if (x) assert.ok(!x[1], sc);
  }
});

test('the Skull Tyrant\'s return to Bone Bottom: coming, beaten, and its own mark outside the completionist\'s list', () => {
  const b = SP.BOSSES.find((x) => x[0] === 'skull-tyrant-bone-bottom');
  assert.ok(b && b[4] && b[4].of === 'skull-tyrant' && b[4].gone === 'act3' && b[3] === 2);
  assert.ok(SP.XY['boss:skull-tyrant-bone-bottom'], 'where the game has it in bonetown_boss');
  const g = (pd) => F.game({ ...base, ...pd });
  assert.deepEqual(g({}).coming, []);
  assert.deepEqual(g({ skullKingWillInvade: true }).coming, ['skull-tyrant-bone-bottom']);
  assert.deepEqual(g({ skullKingInvaded: true }).coming, ['skull-tyrant-bone-bottom']);
  assert.ok(g({ skullKingKilled: true }).bosses.includes('skull-tyrant-bone-bottom'));
  assert.ok(!g({ skullKingKilled: true }).bosses.includes('skull-tyrant'), 'the first fight is its own flag');
  const back = F.gameOf(F.toSnapshot({ ...base, skullKingWillInvade: true }));
  assert.deepEqual(back.coming, ['skull-tyrant-bone-bottom']);
  assert.equal(back.comingRead, true);
  assert.equal(F.gameOf({}).comingRead, false, 'a slot kept before says nothing');
});

test('no mark for what lies wholly off its room, what never saves, or what tools/gating.js says nothing gives', () => {
  const G = require('../tools/gating.js'), items = G.load('test').items;
  const at = new Map(Object.entries(items).map(([k, v]) => [k.toLowerCase(), v]));
  const leaves = (c) => (['bool', 'int', 'geo'].includes(c[0]) ? [c] : ['any', 'all'].includes(c[0]) ? c.slice(1).flatMap(leaves) : []);
  for (const [i, x] of SP.EXTRAS.entries()) {
    const gs = leaves(x[2]).map((c) => at.get((c[1] + '|' + c[2]).toLowerCase()) || {});
    if (gs.length) assert.ok(gs.some((g) => !g.never && (!g.outside || x[3] === 'Dust_02')), `extra:${i} ${JSON.stringify(x[2])}`);
    // A hidden room asks for no cover that can't tell, unless something else tells for it (an 'any').
    if (x[0] !== 'masked') continue;
    for (const c of x[2][0] === 'all' ? x[2].slice(1) : [x[2]]) {
      const g = c[0] === 'bool' ? at.get((c[1] + '|' + c[2]).toLowerCase()) || {} : {};
      assert.ok(!g.unsaved && !g.outside && !g.never, `extra:${i} ${JSON.stringify(c)}`);
    }
  }
  assert.ok(gate('Slab_03', 'Slab Lock (3)').outside && gate('Song_05', 'Remasker New').unsaved);
});

test('a thing another one breaks without saving it is done with that one', () => {
  const wall = extraOf('wall', 'Bone_East_20', 'explode_wall_norck');
  assert.ok(wall >= 0 && done({}, bools(['Bone_East_20', 'DropBomb Rock']), wall) && done({}, bools(['Bone_East_20', 'explode_wall_norck']), wall));
  const twig = extraOf('masked', 'Shellwood_11', 'Remasker New Twig Wall');
  assert.ok(twig >= 0 && done({}, bools(['Shellwood_11', 'Shellwood Twig Wall start']), twig) && !done({}, null, twig));
  assert.ok(!SP.EXTRAS.some((x) => x[0] === 'wall' && x[2][2] === 'Remasker New Twig Wall'), 'a cover, not a wall');
});

test('the Ventrica Hub\'s second wall goes with Act 3, and its hidden corners ask no more of it', () => {
  const wall = extraOf('wall', 'Tube_Hub', 'Breakable Wall_Silhouette');
  assert.equal(SP.EXTRAS[wall][5].gone, 'act3');
  const room = extraOf('masked', 'Tube_Hub', 'Remasker New Sharp Ultra (1)');
  const leaf = SP.EXTRAS[room][2].slice(1).find((c) => JSON.stringify(c).includes('Ultra (1)'));
  assert.deepEqual(leaf[leaf.length - 1], ['flag', 'blackThreadWorld']);
});

test('Garmond\'s duel goes once he rests in Songclave, and the bosses Act 3 takes away say so', () => {
  const gone = SP.BOSSES.filter((b) => b[4] && b[4].gone === 'act3').map((b) => b[0]);
  for (const id of ['garmond-and-zaza', 'great-conchfly', 'moss-mother-ruined-chapel', 'skull-tyrant-bone-bottom']) assert.ok(gone.includes(id), id);
  for (const id of ['savage-beastfly-far-fields', 'lost-garmond', 'moorwing']) assert.ok(!gone.includes(id), id);
  assert.deepEqual(SP.JOURNAL.NAME_GARMOND_ZAZA, { Library_09: [1, 0] }, 'nor is his entry there in Act 3');
  const rests = F.game({ ...base, garmondInEnclave: true });
  assert.deepEqual(rests.lostBosses, ['garmond-and-zaza']);
  assert.deepEqual(F.gameOf(F.toSnapshot({ ...base, garmondInEnclave: true })).lostBosses, rests.lostBosses, 'the slot keeps it');
  assert.deepEqual(F.game(base).lostBosses, []);
  const won = { ...base, garmondInEnclave: true, EnemyJournalKillData: { list: [{ Name: 'Garmond_Zaza', Record: { Kills: 1 } }] } };
  assert.ok(F.game(won).bosses.includes('garmond-and-zaza') && !F.game(won).lostBosses.length, 'beaten: had');
});

test('who offers wishes before Act 3 only: Crull and Benjin, Mooshka\'s first camp, Bone Bottom\'s Wishwall; and two deliveries', () => {
  assert.deepEqual([...SP.WISH_GONE].sort(), ['board:bonetown', 'giver:bone_10', 'giver:dust_shack',
    'wish:Courier Delivery Bonebottom', 'wish:Courier Delivery Pilgrims Rest']);
});

test('a delivery only one mode or the Acts before the third have says so (a player\'s report)', () => {
  const at = Object.fromEntries(SP.TASKS.filter((x) => x[0] === 'wspot' && /^Courier Delivery/.test(x[1])).map((x) => [x[1].slice(17), [x[6], x[8]]]));
  assert.deepEqual(at, { Bonebottom: [null, 'act3'], 'Pilgrims Rest': [null, 'act3'], 'Dustpens Slave': ['classic', null],
    Fixer: [null, null], Fleatopia: [null, null], 'Mask Maker': [null, null], Songclave: [null, null], Bay: [null, null] });
});

test('no hidden corner asks for an inverse mask: it hides nothing (Dock_02b\'s great gate)', () => {
  const at = new Map(Object.entries(require('../tools/gating.js').load('test').items).map(([k, v]) => [k.toLowerCase(), v]));
  const leaves = (c) => (c[0] === 'bool' ? [c] : ['any', 'all'].includes(c[0]) ? c.slice(1).flatMap(leaves) : []);
  for (const x of SP.EXTRAS) if (x[0] === 'masked') for (const c of leaves(x[2])) assert.ok(!(at.get((c[1] + '|' + c[2]).toLowerCase()) || {}).inverse, JSON.stringify(c));
  const dock = SP.EXTRAS.findIndex((x) => x[0] === 'masked' && x[3] === 'Dock_02b');
  // As every save has it once the gate's lever is pulled: its two masks never uncovered.
  const bools = ['Remasker New', 'Remasker New (1)', 'Remasker New (2)'].map((ID) => ({ SceneName: 'Dock_02b', ID, Value: true }))
    .concat(['Remasker New Sharp Ultra', 'Remasker New Sharp Ultra (1)'].map((ID) => ({ SceneName: 'Dock_02b', ID, Value: false })));
  const g = F.game({ silk: 0, silkMax: 9 }, { persistentBools: { serializedList: bools } });
  assert.ok(g.extras.includes(dock));
});

test('what lies behind two interiors is at the door the Map draws: the Crawbell, in the Craw Lake', () => {
  const bell = SP.EXTRAS.findIndex((x) => x[0] === 'keyitem' && x[4].key === 'INV_NAME_CRAWBELL');
  const door = require('../tools/map-point.js')(require('../kb/data/game/pickups.json').sizes);
  assert.deepEqual(SP.XY['extra:' + bell], door.doorAt('Room_CrowCourt'));
  assert.deepEqual(SP.XY['boss:crawfather'], SP.XY['extra:' + bell]);
});

/* What a player's save showed on 13-Dec-2026 (design/03-redesign.md, step 6k): marks that asked for
   something the game had opened another way, or had taken away for good. */
const taken = (...qs) => ({ QuestCompletionData: { savedData: qs.map((Name) => ({ Name, Data: { IsAccepted: true, IsCompleted: false } })) } });

test('6k: a way a wish opens is open once that wish is taken, though the save never says so', () => {
  for (const [kind, scene, id, quest] of [['wall', 'Shellwood_04b', 'Shellwood Twig Wall (1)', 'Save Courier Short'], ['wall', 'Shellwood_08c', 'Shellwood Twig Wall', 'Save Courier Short'],
    ['lever', 'Greymoor_07', 'greymoor_lever_simple', 'Save Courier Tall'], ['lever', 'Song_27', 'song_27_opened', 'Save City Merchant'],
    ['wall', 'Bone_East_16', 'Breakable Wall', 'Beastfly Hunt']]) {
    const i = extraOf(kind, scene, id);
    assert.ok(i >= 0 && !done({}, null, i), `${scene} ${id}: shut before`);
    assert.ok(done(taken(quest), null, i), `${scene} ${id}: open with ${quest}`);
    assert.ok(F.gameOf(F.toSnapshot({ ...base, ...taken(quest) })).extras.includes(i), `${scene} ${id}: the slot keeps it`);
    // A slot kept under any check it had before still has it.
    const c = SP.EXTRAS[i][2];
    for (const old of [SP.EXTRAS[i][5].was, c.length > 3 ? c.slice(0, -1) : c[1]]) {
      assert.ok(F.gameOf({ 'pharloom.progress': JSON.stringify({ extras: [kind + ' ' + JSON.stringify(old)] }) }).extras.includes(i), `${scene} ${id}: ${JSON.stringify(old)}`);
    }
  }
});

test('6k: Slab_03\'s corner is uncovered once its rubbish is cleared', () => {
  const i = extraOf('masked', 'Slab_03', 'Secret Mask New');
  const rest = bools(['Slab_03', 'Remasker New'], ['Slab_03', 'Remasker New Sharp Ultra']);
  assert.ok(!done({}, rest, i) && done({ slab_03_rubbishCleared: true }, rest, i));
});

test('6k: Bone_01\'s corners are open once its fight is won, though the save takes one back', () => {
  const i = extraOf('masked', 'Bone_01', 'Remasker New');
  const pd = { greatBoneGateOpened: true };
  assert.ok(!done(pd, null, i) && done(pd, bools(['Bone_01', 'Battle Scene']), i));
  assert.ok(done(pd, bools(['Bone_01', 'Remasker New']), i));
});

test('6k: what\'s left in the High Halls\' bank goes once its Snitchfly comes', () => {
  const i = extraOf('rosary-cache', 'Hang_06_bank', 'Chest');
  const robbed = { ...base, rosaryThievesInBank: true };
  assert.ok(F.game(robbed).lostExtras.includes(i) && !F.game(base).lostExtras.includes(i));
  assert.ok(F.gameOf(F.toSnapshot(robbed)).lostExtras.includes(i), 'the slot keeps it');
  const had = F.game(robbed, bools(['Hang_06_bank', 'Chest']));
  assert.ok(had.extras.includes(i) && !had.lostExtras.includes(i), 'had first: had');
});

test('the bank\'s corner doesn\'t ask for the cover under the hatch that opens only from below', () => {
  // Players' reports (19-Dec-2026): the four others uncovered, the corner stayed missing in every save.
  const i = extraOf('masked', 'Hang_06_bank', 'Secret Mask New');
  assert.ok(i >= 0 && !JSON.stringify(SP.EXTRAS[i][2]).includes('Remasker New Sharp (2)'));
  const four = ['Remasker New Sharp', 'Remasker New Sharp Ultra', 'Remasker New Sharp Ultra (1)', 'Secret Mask New'].map((id) => ['Hang_06_bank', id]);
  assert.ok(done({}, bools(...four), i), 'the four others: done');
  assert.ok(!done({}, bools(...four.slice(1)), i), 'one of the four missing: not done');
  // A slot kept with the five still has it, by its old check.
  const old = 'masked ' + JSON.stringify(['all', ...['Remasker New Sharp', 'Remasker New Sharp (2)', 'Remasker New Sharp Ultra', 'Remasker New Sharp Ultra (1)', 'Secret Mask New'].map((id) => ['bool', 'Hang_06_bank', id])]);
  assert.ok(F.gameOf({ 'pharloom.progress': JSON.stringify({ extras: [old] }) }).extras.includes(i));
});

test('what\'s left in a Crest\'s chapel is gone once Hornet leaves it with the Crest', () => {
  // Each chapel's one door shuts for good as she comes out with its Crest: a player's report, 18-Dec-2026.
  const CHAPELS = { Greymoor_20c: 'reaper', Chapel_Wanderer: 'wanderer', Ant_19: 'beast', Under_20: 'architect' };
  for (const [scene, crest] of Object.entries(CHAPELS)) {
    const inside = SP.EXTRAS.filter((x) => x[3] === scene);
    assert.ok(inside.length && inside.every((x) => x[5].person === 'CHAPEL' && x[5].crest === crest), scene);
  }
  // The Reaper's, the Wanderer's and the Beast's: the flag their door sets as it shuts.
  const bead = extraOf('bead', 'Chapel_Wanderer', 'Geo Small Persistent (2)');
  assert.ok(bead >= 0);
  assert.ok(!F.game(base).lostExtras.includes(bead), 'not shut: still there');
  assert.ok(F.game({ ...base, chapelClosed_wanderer: true }).lostExtras.includes(bead), 'shut: gone');
  const kept = F.game({ ...base, chapelClosed_wanderer: true }, bools(['Chapel_Wanderer', 'Geo Small Persistent (2)']));
  assert.ok(kept.extras.includes(bead) && !kept.lostExtras.includes(bead), 'had first: had');
  // The Architect's sets none: the Crest had, unless the save was made inside.
  const wall = extraOf('wall', 'Under_20', 'Breakable Wall'), corner = extraOf('masked', 'Under_20', 'Remasker New Sharp Ultra');
  assert.ok(wall >= 0 && corner >= 0);
  const crest = { ...base, ToolEquips: { savedData: [{ Name: 'Toolmaster', Data: { IsUnlocked: true } }] } };
  assert.ok(!F.game(base).lostExtras.includes(wall), 'no Crest yet: still there');
  assert.ok([wall, corner].every((i) => F.game(crest).lostExtras.includes(i)), 'the Crest had: gone');
  assert.ok(!F.game({ ...crest, respawnScene: 'Under_20' }).lostExtras.includes(wall), 'saved inside: not passed the door yet');
  const had = F.game(crest, bools(['Under_20', 'Breakable Wall']));
  assert.ok(had.extras.includes(wall) && !had.lostExtras.includes(wall), 'broken first: had');
  assert.ok(F.gameOf(F.toSnapshot(crest)).lostExtras.includes(corner), 'the slot keeps it');
});

test('6k: what the Far Fields\' gauntlet leaves under its lava is gone once it\'s won', () => {
  const room = 'Bone_East_LavaChallenge', won = { ...base, completedLavaChallenge: true };
  const wall = extraOf('wall', room, 'explode_wall (3)'), all = SP.EXTRAS.flatMap((x, i) => (x[3] === room ? [i] : []));
  assert.equal(all.length, 5, 'three walls, the shards and the corner');
  assert.ok(all.every((i) => F.game(won).lostExtras.includes(i) && !F.game(base).lostExtras.includes(i)));
  assert.ok(F.gameOf(F.toSnapshot(won)).lostExtras.includes(wall), 'the slot keeps it');
  const had = F.game(won, bools([room, 'explode_wall (3)']));
  assert.ok(had.extras.includes(wall) && !had.lostExtras.includes(wall), 'broken first: had');
  // The Abyss's climb is still open from below once its lava is up.
  assert.ok(!SP.EXTRAS.some((x) => x[3] === 'Abyss_09' && x[5] && x[5].lost));
});

test('6k: the Sands of Karak\'s wall the game leaves switched off has no mark, its hidden corner does', () => {
  assert.equal(extraOf('wall', 'Coral_23', 'Breakable Wall'), -1);
  assert.ok(extraOf('masked', 'Coral_23', 'Remasker New') >= 0);
});

test('6k: what was left in the rooms Act 3 swaps for their ruins is gone with them', () => {
  const gone = (scene, kind, id) => (SP.EXTRAS[extraOf(kind, scene, id)][5] || {}).gone;
  assert.equal(SP.EXTRAS.filter((x) => /^(cradle_0\db?|song_tower_01|cog_09)$/i.test(x[3] || '')).every((x) => x[5].gone === 'act3'), true);
  assert.equal(gone('Cradle_03', 'shard-cache', 'Shell Shard Fossil Mid Variant'), 'act3');
  assert.equal(gone('Cradle_03', 'masked', 'Remasker New Sharp Ultra'), 'act3');
  assert.equal(gone('Tube_Hub', 'gate', 'cradle_pipe_trapdoor'), 'act3');
  // Still open in Act 3: the Ventrica's hub and Cog_10, the ruins themselves.
  assert.ok(!(SP.EXTRAS[extraOf('silkeater', 'Tube_Hub', 'Silk Grub Large Cocoon')][5] || {}).gone);
  assert.ok(!(SP.EXTRAS.find((x) => x[3] === 'Cog_10')[5] || {}).gone);
  assert.ok(!(SP.EXTRAS.find((x) => x[3] === 'Cradle_03_Destroyed')[5] || {}).gone);
});

test('6k: Hunter\'s March\'s fifth gauntlet is lost once the game can\'t put it there', () => {
  const id = 'hunters-march-5';
  const lost = (pd) => F.game({ ...base, ...pd }).lostGauntlets.includes(id);
  const tool = (Name) => ({ Tools: { savedData: [{ Name, Data: { IsUnlocked: true } }] } });
  assert.ok(!lost({}), 'it may still come');
  for (const n of ['Curve Claws', 'Curve Claws Upgraded']) assert.ok(lost(tool(n)), n + ' had first');
  assert.ok(lost({ antMerchantKilled: true }), 'he died without it');
  assert.ok(!lost({ antMerchantKilled: true, ant21_ExtraBattleAdded: true }), 'it\'s there, to be fought');
  assert.ok(!lost({ ...tool('Curve Claws'), ant21_ExtraBattleAdded: true }), 'there, whatever Tool is had after');
  const pd = { ...base, antMerchantKilled: true };
  assert.deepEqual(F.gameOf(F.toSnapshot(pd)).lostGauntlets, [id], 'the slot keeps it');
});

test('6k: each memory with something marked inside closes with the boss fought in it', () => {
  assert.equal(SP.MEMORIES.clover_16, 'clover-dancers');
  assert.ok(!SP.MEMORIES.clover_01, 'the Green Prince\'s room isn\'t in it');
  for (const s of G.memories.filter((m) => SP.EXTRAS.some((x) => x[3].toLowerCase() === m))) assert.ok(SP.MEMORIES[s], s);
  for (const b of new Set(Object.values(SP.MEMORIES))) assert.equal(SP.MEMORIES[SP.BOSSES.find((x) => x[0] === b)[1].toLowerCase()], b);
});
