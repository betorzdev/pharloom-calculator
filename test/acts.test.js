/* test/acts.test.js: the road to the next Act (js/acts.js) and the game's rules it reads
   (js/quests.js, extracted from the game's files). The real saves don't go in the repo:
   npm run check-pack runs the road on them. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');

const Q = require('../js/quests.js');
const A = require('../js/acts.js');
const CO = require('../js/collectibles.js');
const F = require('../js/savefile.js');

const snare = Q.GROUPS['Soul Snare'];
const REQUIRED = snare.quests.filter((q) => q.required).map((q) => q.quest);
const step = (road, id) => road.steps.find((s) => s.id === id);

test("the rule for Act 3 is the game's: 10 required wishes, 17 of 25 points (33.5 with Sea of Sorrow's), four checks", () => {
  assert.equal(REQUIRED.length, 10);
  // Since 1.1.33339 nine of Sea of Sorrow's wishes count too (8.5 points): 17 of 33.5.
  const sea = (q) => !!(Q.CHAIN[q.quest] || {}).expansion;
  assert.equal(snare.quests.filter((q) => !sea(q)).reduce((a, q) => a + q.value, 0), 25);
  assert.equal(snare.quests.filter((q) => !sea(q) && q.value === 0.5).length, 6);
  assert.equal(snare.quests.filter(sea).length, 9);
  assert.equal(snare.quests.filter(sea).reduce((a, q) => a + q.value, 0), 8.5);
  assert.ok(snare.quests.filter(sea).every((q) => !q.required));
  assert.equal(snare.target, 17);
  assert.equal(snare.tests.length, 1);
  assert.deepEqual(snare.tests[0].map((t) => [t.field, t.op, t.value]), [
    ['CaravanTroupeLocation', '==', 3], ['hasDoubleJump', '==', true], ['defeatedLaceTower', '==', true], ['BelltownGreeterHouseFullDlg', '==', true]]);
  // Pavo's key: 2 of the group's wishes (the game's asset lists five, one of them empty).
  const key = Q.GROUPS['Belltown House Key'];
  assert.equal(key.target, 2);
  assert.equal(key.quests.length, 4);
  assert.deepEqual(Q.BELLSHRINES.length, 5);
  assert.deepEqual(Q.SNARE.map((x) => x.kind), ['collectable', 'collectable', 'collectable', 'tool']);
});

test('every field a rule tests is one the site reads, and every wish in a rule joins the pane «Tareas»', () => {
  for (const g of Object.values(Q.GROUPS)) {
    for (const t of g.tests.flat()) assert.ok(A.FIELDS[t.field], t.field);
    for (const q of g.quests) {
      assert.ok(Q.CHAIN[q.quest] && Q.CHAIN[q.quest].name, q.quest);
      // All but the one the game has and nobody offers: Sea of Sorrow's Rebuilding the Bay.
      assert.strictEqual(A.missing(q.quest, new Set()).wish >= 0, q.quest !== 'Bay Donation 2', q.quest);
      assert.strictEqual(A.offered(q.quest), q.quest !== 'Bay Donation 2', q.quest);
    }
  }
  for (const b of Q.BELLSHRINES) assert.ok(CO.AREAS[b.field.replace(/^bellShrine/, '').toUpperCase()], b.field);
});

test('a new game has the road to Act 2 ahead, and none in Act 3', () => {
  const road = A.next(F.game({ silk: 0 }));
  assert.deepEqual([road.act, road.done, road.total], [2, 0, 3]);
  assert.deepEqual(road.steps.map((s) => s.id), ['bellshrines', 'grand-gate', 'citadel']);
  assert.deepEqual(road.alt.map((w) => [w.id, w.ok, w.open, w.skips, w.joins]), [['phantom', false, false, ['bellshrines', 'grand-gate'], 'citadel']]);
  assert.deepEqual(step(road, 'bellshrines').shrines.map((b) => b.area), ['BONEFOREST', 'WILDS', 'GREYMOOR', 'BELLHART', 'SHELLWOOD']);
  assert.equal(A.next({ act: 3 }), null);
  assert.equal(A.next(F.game({ silk: 0, blackThreadWorld: true })), null);
});

test('Act 1: the Bellshrines, then the Grand Gate with the Last Judge; the Phantom goes round them', () => {
  const pd = { silk: 0, bellShrineWilds: true, bellShrineGreymoor: true, bellShrineEnclave: true };
  let road = A.next(F.game(pd));
  assert.deepEqual([step(road, 'bellshrines').done, step(road, 'bellshrines').total], [2, 5], "the Songclave's shrine isn't one of them");
  // Rung, but the Judge not yet beaten: the Gate isn't open (its objective ends as the door opens).
  const rung = { ...pd, bellShrineBoneForest: true, bellShrineBellhart: true, bellShrineShellwood: true };
  road = A.next(F.game(rung));
  assert.deepEqual(road.steps.map((s) => s.ok), [true, false, false]);
  road = A.next(F.game({ ...rung, defeatedLastJudge: true,
    QuestCompletionData: { savedData: [{ Name: 'Grand Gate Bellshrines', Data: { IsCompleted: true } }] } }));
  assert.deepEqual([road.done, road.total], [2, 3]);
  // The Phantom's way is open with the Needolin and the Cling Grip, whatever the Bellshrines.
  assert.equal(A.next(F.game({ ...pd, hasNeedolin: true })).alt[0].open, false);
  assert.equal(A.next(F.game({ ...pd, hasNeedolin: true, hasWalljump: true })).alt[0].open, true);
  road = A.next(F.game({ ...pd, defeatedPhantom: true }));
  assert.deepEqual(road.steps.map((s) => [s.id, s.ok, !!s.bypassed]), [['bellshrines', false, true], ['grand-gate', false, true], ['citadel', false, false]]);
  assert.equal(road.alt[0].ok, true);
  assert.equal(road.done, 2);
});

// Restore_Points3/restoreData25 of the author's Steel Soul game (1.0.28891): Act 2, everything
// for Act 3 but Pavo's talk. Its fields as game() reads them.
const RP25 = {
  act: 2, caravan: 3, doubleJump: true, laceTower: true, bellhomeKey: false, snareOffered: false, snareReady: false,
  snarePieces: ['Snare Soul Swamp Bug'], bellshrines: Q.BELLSHRINES.map((b) => b.field), lastJudge: true, phantom: true,
  quests: ['A Pinsmiths Tools', 'Beastfly Hunt', 'Belltown House Mid', 'Belltown House Start', 'Brolly Get', 'Broodmother Hunt',
    'Building Materials', 'Building Materials (Bridge)', 'Building Materials (Statue)', 'Citadel Ascent', 'Citadel Ascent Lift',
    'Citadel Ascent Melodies', 'Citadel Investigate', 'Citadel Seeker', 'Crow Feathers', 'Crow Feathers Pre', 'Doctor Curse Cure',
    'Extractor Blue', 'Fine Pins', 'Grand Gate Bellshrines', 'Great Gourmand', 'Huntress Quest', 'Journal', 'Mossberry Collection 1',
    'Mossberry Collection Pre', 'Pilgrim Rags', 'Roach Killing', 'Rock Rollers', 'Save City Merchant', 'Save City Merchant Bridge',
    'Save Courier Short', 'Save Courier Tall', 'Save Sherma', 'Save the Fleas', 'Save the Fleas Pre', 'Shakra Final Quest', 'Shell Flowers',
    'Shiny Bell Goomba', 'Skull King', 'Song Pilgrim Cloaks', 'Songclave Donation 1', 'Songclave Donation 2', 'Steel Sentinel',
    'Steel Sentinel Pt2', 'The Threadspun Town', 'Wood Witch Curse'],
};

test("a real Act 2 save with all but Pavo's talk: the key is the one check left, and it's ready", () => {
  const road = A.next(RP25);
  assert.deepEqual([road.act, road.done, road.total], [3, 0, 5]);
  assert.deepEqual(road.steps.map((s) => s.id), ['unlock', 'offer', 'pieces', 'ready', 'silk']);
  const u = step(road, 'unlock');
  assert.deepEqual([u.ok, u.done, u.total], [false, 14, 15]);
  // The max is what can be had: 25 points of the base game's wishes and 7.5 of Sea of Sorrow's, the
  // game's 8.5 without Rebuilding the Bay's, which nobody offers (1.1.33339).
  assert.deepEqual([u.required.done, u.required.total, u.points.got, u.points.need, u.points.max], [10, 10, 21, 17, 32.5]);
  assert.deepEqual(u.tests.map((t) => [t.id, t.ok]), [['caravan', true], ['doubleJump', true], ['laceTower', true], ['bellhomeKey', false]]);
  const key = u.tests[3].key;
  assert.deepEqual([key.glory, key.got, key.need, key.ready], [true, 4, 2, true]);
  assert.deepEqual(step(road, 'pieces').pieces.map((p) => p.ok), [false, false, true, false]);
  // Once Pavo talks, the rule holds: the step is done, though the wish isn't offered yet.
  const after = A.next({ ...RP25, bellhomeKey: true });
  assert.equal(step(after, 'unlock').ok, true);
  assert.equal(A.group('Soul Snare', { ...RP25, bellhomeKey: true }).ok, true);
  assert.deepEqual([after.done, step(after, 'offer').ok], [1, false]);
  assert.equal(road.cursed, false);
});

test('the Cursed Crest worn blocks the road to Act 3: Pavo keeps the key, and the road says so', () => {
  // Restore_Points3's restoreData24 is this one, cursed (CurrentCrestID "Cursed"): Pavo's FSM gives
  // only his cursed talk while IsAnyCursed, and Grand Mother Silk's Death Type sends her to Twisted Child.
  const cursed = { ...RP25, build: { ...(RP25.build || {}), cursed: true } };
  const road = A.next(cursed);
  assert.equal(road.cursed, true);
  const key = step(road, 'unlock').tests.find((t) => t.id === 'bellhomeKey').key;
  assert.deepEqual([key.ready, key.cursed], [true, true]);
  assert.equal(A.next({ ...cursed, act: 1 }).cursed, undefined);
  assert.equal(A.next({ ...cursed, act: 3 }), null);
});

test('a missing wish says what comes first; Broodfeast done the Runt way gives no point', () => {
  const road = A.next({ act: 2, quests: [] });
  const u = step(road, 'unlock');
  assert.equal(u.required.missing.length, 10);
  const statue = u.points.missing.find((m) => m.quest === 'Building Materials (Statue)');
  assert.deepEqual(statue.before, ['Building Materials', 'Building Materials (Bridge)']);
  assert.equal(CO.WISHES[statue.wish][2][1], 'Building Materials (Statue)');
  // Crawbug Clearing's first stage (Crow Feathers Pre) has its own title: it's the same wish.
  assert.deepEqual(u.required.missing.find((m) => m.quest === 'Crow Feathers').before, []);
  const runt = A.group('Soul Snare', { quests: ['Huntress Quest Runt'] });
  const broodfeast = A.group('Soul Snare', { quests: ['Huntress Quest'] });
  assert.deepEqual([runt.points.got, broodfeast.points.got], [0, 1]);
});

test('Act 2 to 3: the offer, the pieces (held, or given), the snare; a delivery is worth half a point', () => {
  // Accepted: Soul Snare begun, which completes its first stage (Soul Snare Pre).
  const base = { ...RP25, bellhomeKey: true, snareOffered: true, quests: [...RP25.quests, 'Soul Snare Pre'] };
  let road = A.next(base);
  assert.deepEqual(road.steps.map((s) => s.ok), [true, true, false, false, false]);
  assert.equal(step(road, 'offer').declined, false);
  road = A.next({ ...base, snarePieces: Q.SNARE.map((x) => x.save) });
  assert.equal(step(road, 'pieces').ok, true);
  road = A.next({ ...base, snarePieces: [], snareReady: true, quests: [...base.quests, 'Soul Snare Pre', 'Soul Snare'] });
  assert.deepEqual([road.done, road.total], [4, 5]);
  const half = A.group('Soul Snare', { quests: ['Courier Delivery Songclave'] });
  assert.equal(half.points.got, 0.5);
});

test('offered is not accepted: the Caretaker sets his flag as he asks, so a wish turned down is still to take', () => {
  // CaretakerOfferedSnareQuest set, Soul Snare not begun: the rule held (unlock done), the wish not taken.
  const road = A.next({ ...RP25, bellhomeKey: true, snareOffered: true });
  assert.deepEqual(road.steps.map((s) => s.ok), [true, false, false, false, false]);
  assert.equal(step(road, 'offer').declined, true);
  assert.equal(road.done, 1);
  // The pieces held before (the Seeker's Soul, the Snare Setter) still count while it's to take.
  assert.deepEqual(step(road, 'pieces').pieces.map((p) => p.ok), [false, false, true, false]);
});

test("the caravan's check says where it stands, the fleas rescued and what its next move asks", () => {
  const fleas = CO.PIECES.map((p, i) => (p[0] === 'flea' ? i : -1)).filter((i) => i >= 0);
  assert.equal(fleas.length, 30);
  // Mooshka's FSM at each stop: 5 to leave the Marrow, 12 to leave Greymoor, 22 to leave the Blasted Steps.
  assert.deepEqual(A.LEGS.map((l) => [l.fleas, l.asks]), [[5, []], [12, ['judge', 'gate', 'rest']], [22, ['lake', 'rest']]]);
  const caravan = (g) => step(A.next({ act: 2, ...g }), 'unlock').tests.find((t) => t.id === 'caravan');
  assert.deepEqual(caravan({ caravan: 0, pieces: fleas.slice(0, 3) }).caravan, { at: 0, fleas: 3, need: 5, asks: [] });
  // Greymoor's leg: the Judge from the save's lastJudge; the gate and the rest from caravanFlags.
  assert.deepEqual(caravan({ caravan: 1, pieces: fleas.slice(0, 14), lastJudge: true, caravanRead: true, caravanFlags: ['SeenLastJudgeGateOpen'] }).caravan,
    { at: 1, fleas: 14, need: 12, asks: [{ id: 'judge', ok: true }, { id: 'gate', ok: true }, { id: 'rest', ok: false }] });
  // Its rest is Greymoor's flag, not the Blasted Steps'.
  assert.equal(caravan({ caravan: 1, caravanRead: true, caravanFlags: ['CaravanTroupeLeaderCanLeaveJudge'] }).caravan.asks[2].ok, false);
  assert.deepEqual(caravan({ caravan: 2, pieces: fleas.slice(0, 21), caravanRead: true, caravanFlags: ['CaravanTroupeLeaderCanLeaveJudge'] }).caravan,
    { at: 2, fleas: 21, need: 22, asks: [{ id: 'lake', ok: false }, { id: 'rest', ok: true }] });
  // A slot kept before the flags were read doesn't say (null), but the Judge it always knows.
  assert.deepEqual(caravan({ caravan: 1 }).caravan.asks.map((x) => x.ok), [false, null, null]);
  assert.equal(caravan({ caravan: 3, pieces: fleas }).ok, true);
  assert.equal(caravan({}).caravan.at, 0);
});

test('each quest of the rule carries the line the game writes under its title (who asks for it), in both languages', () => {
  // The one with none of its own: Berry Picking takes its first stage's. Bugs of Pharloom's asset
  // leaves it out, and its title's own line is in the text (QUEST_JOURNAL_LOC: Nuu, who offers it).
  const without = Q.GROUPS['Soul Snare'].quests.filter((q) => !Q.CHAIN[q.quest].loc).map((q) => q.quest);
  // Sea of Sorrow's Reeler's Rite (QUEST_ROD_) and Bugs Adrift (QUEST_OBTAIN_LIGHTNING_SHIELD_) have
  // no line in the game's text either (1.1.33339).
  assert.deepEqual(without, ['Mossberry Collection 1', 'Bay Linecaster', 'Obtain Lightning Shield']);
  assert.deepEqual(Q.CHAIN.Journal.loc, { es: 'Nuu en Hogar a medio camino', en: 'Nuu at the Halfway Home', key: 'QUEST_JOURNAL_LOC' });
  assert.deepEqual(Q.FROM.Journal, { npc: ['Halfway_01'] });
  assert.equal(Q.CHAIN['Mossberry Collection Pre'].loc.key, 'QUEST_MOSSBERRY1_PRE_LOC');
  assert.deepEqual(Q.CHAIN['Crow Feathers'].loc, { es: 'Creige de Hogar a medio camino', en: 'Creige of the Halfway Home', key: 'QUEST_CROW_LOC' });
  assert.equal(Q.CHAIN['Soul Snare'].loc.key, 'Q_SOUL_SNARE_LOC');
});

test('what each wish asks to be brought, from its targets: the donations\' rosaries and shell shards, the Journal, the things', () => {
  const asks = (q) => Q.CHAIN[q].asks;
  // The four required donations: 1,450 rosaries in all (the game's Count on its Rosary Quest Target).
  const donations = { 'Belltown House Start': 250, 'Belltown House Mid': 400, 'Songclave Donation 1': 300, 'Songclave Donation 2': 500 };
  for (const [q, n] of Object.entries(donations)) {
    assert.deepEqual(asks(q), [{ kind: 'rosaries', n }], q);
    assert.ok(Q.GROUPS['Soul Snare'].quests.find((x) => x.quest === q).required, q);
  }
  // Flick's three, in shell shards: the first two required.
  assert.deepEqual(['Building Materials', 'Building Materials (Bridge)', 'Building Materials (Statue)'].map((q) => asks(q)[0]),
    [{ kind: 'shards', n: 200 }, { kind: 'shards', n: 300 }, { kind: 'shards', n: 440 }]);
  assert.deepEqual(asks('Journal'), [{ kind: 'journal', n: 100 }]);
  assert.deepEqual(asks('Crow Feathers'), [{ kind: 'item', save: 'Crow Feather', n: 25, name: { es: 'Piel zaparrastrosa', en: 'Ragpelt', key: 'INV_NAME_CROW_FEATHER' } }]);
  // A delivery's thing is one, carried; the other counters (fleas, races) aren't asked.
  assert.deepEqual(asks('Courier Delivery Bonebottom').map((a) => [a.n, a.delivery]), [[1, true]]);
  assert.equal(asks('Great Gourmand').length, 5);
  assert.equal(Q.CHAIN['Save the Fleas'].asks, undefined);
  // Every thing asked carries its game name.
  for (const e of Object.values(Q.CHAIN)) for (const a of e.asks || []) if (a.kind === 'item') assert.ok(a.name && a.name.key, a.save);
});

test('game() reads the fields of the road, and a slot keeps them', () => {
  const pd = { silk: 0, CaravanTroupeLocation: 3, SeenFleatopiaEmpty: true, CaravanTroupeLeaderCanLeaveJudge: true, hasDoubleJump: true, defeatedLaceTower: true, BelltownGreeterHouseFullDlg: true,
    CaretakerOfferedSnareQuest: true, soulSnareReady: false, bellShrineWilds: true, visitedGrandGate: true, defeatedPhantom: true,
    Collectables: { savedData: [{ Name: 'Snare Soul Churchkeeper', Data: { Amount: 1 } }, { Name: 'Snare Soul Bell Hermit', Data: { Amount: 0 } }] },
    Tools: { savedData: [{ Name: 'Silk Snare', Data: { IsUnlocked: true } }] },
    QuestCompletionData: { savedData: [{ Name: 'Journal', Data: { IsCompleted: true } }, { Name: 'Skull King', Data: { IsAccepted: true } }] } };
  const g = F.game(pd);
  assert.deepEqual([g.caravan, g.doubleJump, g.laceTower, g.bellhomeKey, g.snareOffered, g.snareReady, g.phantom, g.lastJudge],
    [3, true, true, true, true, false, true, false]);
  assert.deepEqual([g.caravanFlags, g.caravanRead], [['CaravanTroupeLeaderCanLeaveJudge', 'SeenFleatopiaEmpty'], true]);
  assert.deepEqual(g.snarePieces, ['Snare Soul Churchkeeper', 'Silk Snare']);
  assert.deepEqual(g.bellshrines, ['bellShrineWilds']);
  assert.deepEqual(g.quests, ['Journal']);
  // Accepted and not done: the pane «Tareas» shows it (Progress picks its text, not its Wishwall's).
  assert.deepEqual(g.taken, ['Skull King']);
  assert.deepEqual(F.gameOf(F.toSnapshot(pd)), g);
});

test("each step of the roads has the game's own text where the game has one, with its key", () => {
  const keys = (q) => ['desc', 'ready', 'wall'].map((k) => (Q.CHAIN[q][k] || {}).key || null);
  // The Grand Gate: while the Bellshrines ring, then back to the Gate (design/28).
  assert.deepEqual(keys('Grand Gate Bellshrines'), ['MQ_BELLSHRINES_DESC', 'MQ_BELLSHRINES_DESC_READY', null]);
  assert.deepEqual(keys('Citadel Seeker'), ['MQ_CITADEL_SEEKER_DESC', null, null]);
  assert.deepEqual(keys('Soul Snare Pre'), ['Q_SOUL_SNARE_PRE_DESC', null, 'Q_SOUL_SNARE_PRE_DESC_WALL']);
  assert.deepEqual(keys('Soul Snare'), ['Q_SOUL_SNARE_DESC', 'Q_SOUL_SNARE_DESC_GOT', null]);
  assert.deepEqual(keys('Silk Defeat Snare'), ['MQ_SILK_SNARE_DESC', null, null]);
  assert.deepEqual(keys('Citadel Ascent Melodies'), ['MQ_CITADEL_ASCENT_DESC_MELODY', 'MQ_CITADEL_ASCENT_DESC_MELODY_COMPLETABLE', null]);
  // Every wish the rule counts says something in the pane, in both languages; its paragraphs a line each.
  for (const q of snare.quests) {
    const d = Q.CHAIN[q.quest].desc;
    assert.ok(d && d.es && d.en, q.quest);
    assert.ok(!/\n\s*\n/.test(d.en + d.es), q.quest);
  }
});

test('where each wish is taken: the game\'s Wishwalls and the NPCs who offer them, as the wiki says', () => {
  const R = require('../js/rooms.js');
  const W = require('../tools/wiki.js');
  const quests = (w) => (w[2][0] === 'quest' ? [w[2][1]] : w[2][0] === 'any' ? w[2].slice(1).filter((c) => c[0] === 'quest').map((c) => c[1]) : []);
  const chain = (q) => { const out = []; for (let x = q; x; x = Q.CHAIN[x] && Q.CHAIN[x].prev) out.unshift(x); return out; };
  // Every scene is a room the graph knows, so it has rooms from a bench.
  for (const [q, f] of Object.entries(Q.FROM)) {
    assert.ok(Q.CHAIN[q] && !Q.CHAIN[q].main, `${q}: not a wish`);
    for (const s of [f.board, ...(f.npc || [])].filter(Boolean)) assert.ok(R.graphScene(s), `${q}: ${s} isn't in js/graph.js`);
  }
  // The four Wishwalls: Bellhart's, Bone Bottom's, Songclave's and, since Sea of Sorrow, the Bay's.
  assert.deepEqual([...new Set(Object.values(Q.FROM).map((f) => f.board).filter(Boolean))].sort(), ['Bay_01', 'Belltown', 'Bonetown', 'Song_Enclave']);
  // Every wish that isn't a main objective is taken somewhere, itself or the wish before it.
  const wishes = CO.WISHES.filter((w) => w[0] !== 'main-objectives').flatMap(quests);
  for (const q of wishes) assert.ok(chain(q).some((x) => Q.FROM[x]), `${q}: taken nowhere`);
  // The wiki's "location": a Wishwall exactly when the game's board lists the wish or its Pre.
  const low = (s) => String(s || '').toLowerCase().replace(/’/g, "'");
  const byTitle = new Map(CO.WISHES.map((w) => [low(w[4].en), w]));
  const extra = { Runtfeast: ['Huntress Quest Runt'] };
  let checked = 0;
  for (const b of W.templates(W.page('Wishes'), 'TaskEntry')) {
    const f = W.fields(b);
    const w = byTitle.get(low(f.id));
    for (const q of extra[f.id] || (w ? quests(w).slice(0, 1) : [])) {
      checked += 1;
      const board = chain(q).some((x) => Q.FROM[x] && Q.FROM[x].board);
      assert.equal(board, /Wishwall/.test(f.location), `${f.id} (${q}): ${f.location}`);
    }
  }
  assert.equal(checked, 63);   // the wiki's 62 entries that are the pane's, nine of them Sea of Sorrow's, and Runtfeast
  // A few by name: Creige after Bellhart's board; Zylotol's two, through his FSM template; the
  // Huntress's through hers; the couriers' deliveries; Mergwin's, not the couriers'.
  assert.deepEqual(Q.FROM['Crow Feathers Pre'], { board: 'Belltown' });
  assert.deepEqual(Q.FROM['Crow Feathers'], { npc: ['Halfway_01'] });
  assert.deepEqual(Q.FROM['Extractor Blue'], { npc: ['Crawl_08'] });
  assert.deepEqual(Q.FROM['Huntress Quest'], { npc: ['Room_Huntress'] });
  assert.deepEqual(Q.FROM['Courier Delivery Songclave'], { npc: ['Belltown'] });
  assert.deepEqual(Q.FROM['Great Gourmand'], { npc: ['Song_09b'] });
  // Sea of Sorrow's later stages: Gurly and Meego begin theirs as they name a place; reaching the Bay begins the couriers' last, and nobody stands for it.
  assert.deepEqual(Q.FROM['Giant Gull Hunt'], { npc: ['Bay_Island_Tavern_Interior'] });
  assert.deepEqual(Q.FROM['Bay Final Treasure Final'], { npc: ['Bay_Fort_12'] });
  assert.equal(Q.FROM['Courier Bay Access Pt2'], undefined);
});

test("Act 3's road to the end: the main objectives in the game's order, the Old Hearts any three", () => {
  assert.equal(A.end({ act: 2 }), null);
  let road = A.end({ act: 3 });
  assert.deepEqual([road.act, road.end, road.done, road.total], [3, 'sister-of-the-void', 0, 8]);
  assert.deepEqual(road.steps.map((s) => s.id), ['fall', 'chapel', 'bell-eater', 'dark-below', 'escape', 'shamans', 'hearts', 'last-dive']);
  // Every stage is a main objective the save keeps.
  for (const s of road.steps) assert.ok(Q.CHAIN[s.quest] && Q.CHAIN[s.quest].main, s.quest);
  // Two stages of The Dark Below done: it counts them, and its words are the third's.
  const dark = ['Black Thread Pt0', 'Black Thread Pt1 Shamans', 'Bellbeast Rescue', 'Diving Bell Pt1 Inspect', 'Diving Bell Pt2 Ballow'];
  road = A.end({ act: 3, quests: dark });
  assert.deepEqual([road.done, step(road, 'dark-below').done, step(road, 'dark-below').quest], [3, 2, 'Diving Bell Pt3 Descend']);
  // The hearts: any three of four, then the Shamans.
  const hearts = CO.PIECES.map((p, i) => (p[0] === 'old-heart' ? i : -1)).filter((i) => i >= 0);
  assert.equal(hearts.length, 4);
  const h = step(A.end({ act: 3, pieces: hearts }), 'hearts');
  assert.deepEqual([h.held, h.need, h.ok, h.done, h.total], [3, 3, false, 3, 4]);
  assert.equal(step(A.end({ act: 3, quests: ['Black Thread Pt5 Heart'] }), 'hearts').ok, true);
  // Last Dive: the Everbloom, then the ending (its quest is never marked complete).
  assert.deepEqual([step(A.end({ act: 3, everbloom: true }), 'last-dive').done, step(A.end({ act: 3, everbloom: true }), 'last-dive').ok], [1, false]);
  road = A.end({ act: 3, endings: ['sister-of-the-void'] });
  assert.deepEqual([road.done, road.total], [8, 8]);
});

/* Free mode's road marked by hand (design/144, all A): a step marks the ones before it, unmarking
   clears the ones after, the Phantom's way stands for the Bellshrines and the Gate, and a step that
   is a main objective is the same mark as its wish on Tasks. */
const marked = (g) => A.FREE_ORDER.filter((k) => A.freeHas(g, k));
const wishOf = (q) => CO.WISHES.findIndex((w) => w[2][0] === 'quest' && w[2][1] === q);

test('Free mode: a step marked marks every step before it, and the Act is the change of Act marked', () => {
  const g = A.freeMark({}, 'step:3:pieces');
  assert.equal(g.act, 2);
  assert.deepEqual(marked(g), ['2:bellshrines', '2:grand-gate', '2:citadel', '3:unlock', '3:offer', '3:pieces']);
  assert.equal(g.bellshrines.length, 5);
  assert.ok(g.lastJudge && g.snareOffered);
  // Its road is the one to Act 3, on its fourth step; the road to Act 2 is walked, whole.
  const { walked, road } = A.freeRoads(g);
  assert.equal(road.act, 3);
  assert.equal(road.steps.findIndex((s) => !s.ok), 3);
  assert.equal(walked.length, 1);
  assert.equal(walked[0].done, walked[0].total);
  assert.equal(A.freeMark(g, 'step:3:silk').act, 3);
});

test('Free mode: unmarking a step clears the ones after it, across roads', () => {
  const g = A.freeMark(A.freeMark({}, 'step:end:escape'), 'step:2:grand-gate');
  assert.equal(g.act, 1);
  assert.deepEqual(marked(g), ['2:bellshrines']);
  assert.deepEqual(g.quests, []);
});

test("Free mode: the Phantom's way skips the Bellshrines and the Gate", () => {
  let g = A.freeMark(A.freeMark({}, 'step:2:phantom'), 'step:2:citadel');
  assert.equal(g.act, 2);
  assert.deepEqual(g.bellshrines, []);
  assert.equal(g.lastJudge, false);
  const walked = A.freeRoads(g).walked[0];
  assert.ok(step(walked, 'bellshrines').bypassed && step(walked, 'grand-gate').bypassed);
  // Unmarked with neither step marked, the Citadel goes too.
  g = A.freeMark(g, 'step:2:phantom');
  assert.equal(g.act, 1);
  // Marked with no way at all, the Citadel marks the Bellshrines and the Gate.
  assert.deepEqual(marked(A.freeMark({}, 'step:2:citadel')), ['2:bellshrines', '2:grand-gate', '2:citadel']);
});

test('Free mode: a main objective is its step, and a wish its quest', () => {
  const gate = wishOf('Grand Gate Bellshrines');
  const g = A.freeMark({}, 'wish:' + gate);
  assert.ok(g.wishes.includes(gate));
  assert.deepEqual(marked(g), ['2:bellshrines', '2:grand-gate']);
  assert.ok(A.freeMark({}, 'step:2:citadel').wishes.includes(wishOf('Citadel Seeker')));
  // The Dark Below is its third stage's wish; the last step, the ending and the Everbloom.
  const end = A.freeMark({}, 'step:end:last-dive');
  assert.ok(end.wishes.includes(wishOf('Diving Bell Pt3 Descend')));
  assert.ok(end.endings.includes('sister-of-the-void') && end.everbloom);
  assert.equal(A.freeRoads(end).road.done, A.freeRoads(end).road.total);
  // A wish that isn't a step: its own mark and its quest, and back.
  const fleas = CO.WISHES.findIndex((w) => w[4].en === 'The Lost Fleas');
  const w = A.freeMark({}, 'wish:' + fleas);
  assert.deepEqual([w.wishes, w.act], [[fleas], 1]);
  assert.ok(w.quests.length > 0);
  assert.deepEqual(A.freeMark(w, 'wish:' + fleas).quests, []);
});

test("Free mode's marks keep a save's shape: gameOf reads them back", () => {
  const g = A.freeMark({}, 'step:3:ready');
  const snap = { 'pharloom.progress': JSON.stringify({ ...g, wishes: g.wishes.map((i) => F.pieceKey(CO.WISHES[i])) }) };
  const back = F.gameOf(snap);
  for (const k of ['act', 'quests', 'bellshrines', 'lastJudge', 'snareOffered', 'snarePieces', 'snareReady']) assert.deepEqual(back[k], g[k], k);
  assert.deepEqual(back.wishes.sort((a, b) => a - b), [...g.wishes].sort((a, b) => a - b));
});
