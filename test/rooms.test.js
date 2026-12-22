/* test/rooms.test.js — a scene's place on the map (js/map.js, extracted from the game's files):
   its room's middle, or the scene without its last part when the map doesn't draw it. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');

const M = require('../js/map.js');
const R = require('../js/rooms.js');

test('a scene the map draws is its room; one it does not, the room without its last part; else nothing', () => {
  assert.ok(M.W > 1000 && M.H > 1000 && Object.keys(M.ROOMS).length > 700);
  const r = M.ROOMS.Bellway_City;
  assert.deepEqual(R.roomOf('Bellway_City'), { scene: 'Bellway_City', x: r[0] + r[2] / 2, y: r[1] + r[3] / 2, area: r[4], exact: true });
  const pin = R.roomOf('Belltown_Room_pinsmith');   // an interior, not on the map
  assert.equal(pin.scene, 'Belltown');
  assert.equal(pin.exact, false);
  // Yarnaby's house is named after Bellhart, but its only door is in Wisp_03, at the top of Greymoor.
  assert.deepEqual([R.roomOf('Belltown_Room_doctor').scene, R.areaOf('Belltown_Room_doctor')], ['Wisp_03', 'GREYMOOR']);
  assert.equal(R.roomOf('Nowhere'), null);
  assert.equal(R.roomOf(''), null);
});

test('every loose piece on the floor has its room, the fleas by the room their flag names', () => {
  const CO = require('../js/collectibles.js');
  const lost = CO.PIECES.filter((p) => R.sceneOf(p[2]) && !R.roomOf(R.sceneOf(p[2]))).map((p) => R.sceneOf(p[2]));
  assert.deepEqual(lost, []);
  // The fleas saved where they're found; three aren't (the giant one, Lech, the troupe's hunt).
  const fleas = CO.PIECES.filter((p) => p[0] === 'flea');
  assert.deepEqual(fleas.filter((p) => !R.sceneOf(p[2])).map((p) => p[2][1]), ['tamedGiantFlea', 'CaravanLechReturnedToCaravan', 'MetTroupeHunterWild']);
  assert.ok(fleas.length > 20);
  assert.equal(R.sceneOf(['flag', 'SavedFlea_Bone_East_10_Church']), 'Bone_East_10_Church');
  assert.equal(R.sceneOf(['quest', 'Save Sherma']), null);
});

test('a point of a scene goes where the game puts it: across and up its room\'s box, by the scene\'s size', () => {
  const r = M.ROOMS.Bellway_City;
  assert.deepEqual(R.mapPoint('Bellway_City', 0, 0, 50, 20), { x: r[0], y: r[1] + r[3] });   // the scene's bottom left
  assert.deepEqual(R.mapPoint('bellway_city', 50, 20, 50, 20), { x: r[0] + r[2], y: r[1] });  // its top right, either case
  const mid = R.mapPoint('Bellway_City', 25, 10, 50, 20), room = R.roomOf('Bellway_City');
  assert.ok(Math.abs(mid.x - room.x) < 1e-9 && Math.abs(mid.y - room.y) < 1e-9);
  // The room has to be the scene's own (the game finds it by name), and a room that is a point has no box.
  const point = Object.keys(M.ROOMS).find((s) => !M.ROOMS[s][2]);
  assert.equal(R.mapPoint(point, 1, 1, 10, 10), null);
  assert.equal(R.mapPoint('Belltown_Room_doctor', 1, 1, 10, 10), null);
  assert.equal(R.mapPoint('Bellway_City', 1, 1, 0, 10), null);
});

// Every area's map bought, every piece mapped, the Quill, and these values for the map's rules.
const world = (vars) => ({ mapVars: { ...M.FREE, ...vars }, mapped: M.PIECES.map((e) => e.s), mappedRead: true, quill: true,
  maps: Object.values(M.ZONES).map((z) => z.bool).filter(Boolean).map((b) => b.slice(3, -3)), visited: [] });
const drawn = (view) => new Set(view.pieces.filter((p) => !p.faint).map((p) => p.e.s));

test('an interior the map does not draw goes where its door is; every gauntlet and pin has its room', () => {
  for (const [inside, door] of Object.entries(R.ENTRANCE)) {
    assert.ok(M.ROOMS[door], `${inside}: its door ${door} is not on the map`);
    assert.deepEqual(R.roomOf(inside), { ...R.roomOf(door), exact: false });
  }
  const G = require('../js/gauntlets.js').GAUNTLETS;
  assert.deepEqual(G.filter((g) => !R.roomOf(g.scene)).map((g) => g.id), []);
  const kinds = {};
  for (const [kind, x, y, scene] of M.PINS) {
    kinds[kind] = (kinds[kind] || 0) + 1;
    assert.ok(x >= 0 && x <= M.W && y >= 0 && y <= M.H && R.roomOf(scene), `${kind} in ${scene}`);
  }
  // Each state shows its own: the Ventrica hub's bench and station, and the diving bell's bench.
  // Then the Flea Caravan's two benches of its own (Greymoor, the Blasted Steps), Fleatopia's and
  // the Songclave's, the Bellhome's (lit once the house is unlocked) and the Border Caves' (lit in Act 3),
  // then the Flea Caravan's own pin at each of its stops, after the rest so the pins before keep their index (js/map-fixes.js).
  // Pharloom Bay's bench (Bay_01_Main, Sea of Sorrow) is the 85th; then, after every other pin, the
  // open sea's ten benches and the Seaswimmer's stops, the Bay's and one per island but the Dauntilus.
  assert.deepEqual(kinds, { bench: 95, bellway: 12, ventrica: 8, caravan: 4, seaswimmer: 10 });
  assert.deepEqual(M.PINS.slice(99).map((p) => p[3]), ['Aqueduct_05', 'Coral_Judge_Arena', 'Greymoor_08', 'Song_Enclave', 'Belltown_Room_Spare', 'Cradle_Destroyed_Challenge_Bench',
    'Bone_10_left', 'Greymoor_08', 'Coral_Judge_Arena', 'Aqueduct_05', 'Bay_Cave_07_top', 'Bay_Cave_11_bot', 'Bay_Cave_Sub', 'Bay_Fort_12', 'Bay_Fort_14',
    'Bay_Island_Basement', 'Bay_Island_Tavern_Interior', 'Bay_Mansion_Interior_top', 'Bay_Ship_01', 'Bay_Ship_09', 'Bay_01_Main', 'Bay_Island_Pillars',
    'Bay_Island_Tavern_Bot', 'Bay_Island_Twins_Left', 'Bay_Island_Clam_Bot', 'Bay_Island_Test_Left', 'Bay_Mansion_Left', 'Bay_Island_Left', 'Bay_Fort_01_Main', 'Bay_Cave_01']);
  assert.ok(M.PINS.filter((p) => p[0] === 'seaswimmer').every((p) => R.areaOf(p[3])), 'a stop named by its island');
  const count = (g) => R.pinsOn(g).reduce((o, p) => ({ ...o, [p[0]]: (o[p[0]] || 0) + 1 }), {});
  assert.deepEqual(count(null), { bench: 93, bellway: 12, ventrica: 7, caravan: 4, seaswimmer: 10 });
  assert.deepEqual(count(world({ act3MapUpdated: true, SeenDivingBellGoneAbyss: true })), { bench: 90, bellway: 12, ventrica: 7, caravan: 1, seaswimmer: 10 });
  assert.deepEqual(count(world({ act3MapUpdated: true, SeenDivingBellGoneAbyss: true, HasWhiteFlower: true })), { bench: 91, bellway: 12, ventrica: 7, caravan: 1, seaswimmer: 10 });
  // A caravan's bench shows only where your caravan is (CaravanTroupeLocation: 1 Greymoor, 2 the
  // Blasted Steps); with no game, both.
  const caravan = (at, kind = 'bench') => R.pinsOn({ ...world({}), caravan: at }).filter((p) => p[5] && p[0] === kind).map((p) => p[3]);
  assert.deepEqual([0, 1, 2, 3].map((at) => caravan(at)), [[], ['Greymoor_08'], ['Coral_Judge_Arena'], []]);
  assert.deepEqual(R.pinsOn(null).filter((p) => p[5] && p[0] === 'bench').map((p) => p[3]), ['Coral_Judge_Arena', 'Greymoor_08']);
  // The caravan's own pin (the game's "Flea Caravan Pin") only at the stop your save names, dimmed
  // until SeenFleaCaravan; with no game, at its four stops.
  assert.deepEqual([0, 1, 2, 3].map((at) => caravan(at, 'caravan')), [['Bone_10_left'], ['Greymoor_08'], ['Coral_Judge_Arena'], ['Aqueduct_05']]);
  assert.deepEqual(R.pinsOn(null).filter((p) => p[0] === 'caravan').map((p) => p[3]), ['Bone_10_left', 'Greymoor_08', 'Coral_Judge_Arena', 'Aqueduct_05']);
  assert.ok(M.PINS.filter((p) => p[0] === 'caravan').every((p) => JSON.stringify(p[4]) === '["flag","SeenFleaCaravan"]'));
  // A bench pin in a part of its room is that room's (js/rooms.js restPoint finds it by that).
  const parts = { Tube_Hub_right: 'Tube_Hub', Bone_01c_bot: 'Bone_01c', Coral_Tower_01_Bench: 'Coral_Tower_01', Mosstown_03_bot: 'Mosstown_03', Belltown_Shrine: 'Belltown_Shrine' };
  for (const [pin, room] of Object.entries(parts)) assert.equal(R.roomPiece(pin), room, pin);
});

test('the map\'s state: the rooms Act 3 destroys and the diving bell, by the game\'s own rules', () => {
  // Free mode and before Act 3: the Cradle, Cogwork Core and the Ventrica hub standing, the bell broken.
  for (const g of [null, world({}), { act: 2, mapFlags: [], ...world({}), mapVars: undefined }]) {
    const s = drawn(R.mapView(g));
    for (const x of ['Cradle_01', 'Cog_Dancers', 'Tube_Hub', 'Song_Tower_01', 'Abyss_03_bell_broken']) assert.ok(s.has(x), x);
    for (const x of ['Cradle_01_Destroyed', 'Tube_Hub_Destroyed', 'Abyss_03_bell_fixed']) assert.ok(!s.has(x), x);
  }
  // Act 3: the 14 rooms the game hides, and their destroyed rooms in their place.
  assert.equal(M.PIECES.filter((e) => JSON.stringify(e.hide) === '["flag","act3MapUpdated"]').length, 14);
  const a3 = drawn(R.mapView(world({ act3MapUpdated: true, SeenDivingBellGoneAbyss: true })));
  for (const x of ['Cradle_01_Destroyed', 'Cog_Dancers_Destroyed', 'Tube_Hub_Destroyed', 'Song_Tower_Destroyed']) assert.ok(a3.has(x), x);
  for (const x of ['Cradle_01', 'Tube_Hub', 'Abyss_03_bell_broken', 'Abyss_03_bell_fixed']) assert.ok(!a3.has(x), x);
  assert.ok(drawn(R.mapView(world({ act3MapUpdated: true, HasWhiteFlower: true }))).has('Abyss_03_bell_fixed'));
  // A slot kept before the site read the rules' values: its flags, or in Act 3 the Cradle fallen.
  assert.equal(R.mapVars({ act: 3, mapFlags: ['act3MapUpdated'] }).act3MapUpdated, true);
  assert.equal(R.mapVars({ act: 3, mapFlags: [], everbloom: true }).HasWhiteFlower, true);
  assert.equal(R.mapVars({ act: 3, mapRead: true, mapFlags: [] }).act3MapUpdated, false);
});

test('the map piece by piece, as the game draws it', () => {
  // Every drawing is inside the map and inside pieces.webp.
  for (const [x, y, w, h, sx, sy] of M.CELLS) assert.ok(x >= 0 && y >= 0 && x + w <= M.W && y + h <= M.H && sx + w <= M.SW && sy + h <= M.SH);
  for (const e of M.PIECES) for (const c of [...e.w.flat(), e.r].filter((c) => c != null && c >= 0)) assert.ok(M.CELLS[c], e.s);
  // Free mode: every area, and nothing faint.
  const free = R.mapView(null);
  assert.ok(free.pieces.length > 700 && free.pieces.every((p) => !p.faint));
  // An area whose map isn't bought: nothing of it, as in the game; with the whole map, faint.
  const noGrey = { ...world({}), maps: world({}).maps.filter((m) => m !== 'Greymoor') };
  assert.ok(!R.mapView(noGrey).pieces.some((p) => p.e.a === 'Greymoor'));
  assert.ok(R.mapView(noGrey, { all: true }).pieces.filter((p) => p.e.a === 'Greymoor').every((p) => p.faint));
  // A room's parts are each its own: Greymoor_02 mapped, its top part not.
  const part = { ...world({}), mapped: M.PIECES.map((e) => e.s).filter((s) => s !== 'Greymoor_02_top') };
  const v = drawn(R.mapView(part));
  assert.ok(v.has('Greymoor_02') && v.has('Greymoor_02_mid') && !v.has('Greymoor_02_top'));
  // As a guide too, piece by piece: a part the game hasn't mapped stays faint beside the mapped
  // ones, the game's cut a change of tone (Albert's choice, 14-Oct-2026: a room no longer goes
  // whole in colour once any part of it is).
  const guide = R.mapView(part, { all: true }).pieces.find((p) => p.e.s === 'Greymoor_02_top');
  assert.ok(guide && guide.faint);
  // His fresh game's Marrow: Bone_16 and its right part mapped, its top part not walked into yet.
  const marrow = { ...world({}), mapped: ['Bone_16', 'Bone_16_right'], maps: ['Boneforest'] };
  const bone = R.mapView(marrow, { all: true }).pieces.filter((p) => /^Bone_16/.test(p.e.s)).map((p) => [p.e.s, p.faint]);
  assert.deepEqual(bone.sort(), [['Bone_16', false], ['Bone_16_right', false], ['Bone_16_top', true]]);
  // A room drawn only in parts, named after its scene: Under_13's left part mapped, the rest not.
  const under = { ...world({}), mapped: M.PIECES.map((e) => e.s).filter((s) => !/^Under_13_(right|bot)/.test(s)) };
  const parts = R.mapView(under, { all: true }).pieces.filter((p) => /^Under_13_/.test(p.e.s));
  assert.ok(parts.length >= 3 && parts.every((p) => p.faint === (p.e.s !== 'Under_13_left')), JSON.stringify(parts.map((p) => [p.e.s, p.faint])));
  // A room across two areas: its parts in the Slab mapped and bought, Peak_01 in Mount Fay, whose
  // map isn't, stays faint.
  const peak = { ...world({}), mapped: ['Peak_01_right_mid', 'Peak_01_right_top'], maps: ['Slab'] };
  assert.ok(R.mapView(peak, { all: true }).pieces.filter((p) => /^Peak_01($|_top)/.test(p.e.s)).every((p) => p.faint));
  // So with the whole map, in colour is exactly what the game draws whole.
  for (const g of [part, marrow, under, peak]) {
    const game = new Map(R.mapView(g).pieces.map((p) => [p.e, p.cell]));
    for (const p of R.mapView(g, { all: true }).pieces) assert.equal(!p.faint, game.get(p.e) === p.cell, p.e.s);
  }
  // A piece the game maps with others (mappedIfAllMapped): Songclave's bridge, once Song_Enclave
  // and Library_09_top are, though no scene is named after it.
  const bridge = (mapped) => drawn(R.mapView({ ...world({}), mapped })).has('Enclave_bridge_left');
  assert.ok(bridge(['Song_Enclave', 'Library_09_top']) && !bridge(['Song_Enclave']));
  assert.ok(M.PIECES.some((e) => e.parent), 'a mappedParent is read');
  // Not mapped: a Rough piece shows its sketch, a Hidden one nothing; without the Quill, the same.
  const rough = M.PIECES.find((e) => e.st === 1 && e.r != null), hidden = M.PIECES.find((e) => e.st === 0 && !e.hide && !e.off && !e.act3);
  for (const g of [{ ...world({}), mapped: [] }, { ...world({}), quill: false }]) {
    const pcs = R.mapView(g).pieces;
    assert.equal(pcs.find((p) => p.e === rough).cell, rough.r);
    assert.ok(!pcs.some((p) => p.e === hidden));
  }
  // A secret part of a room (behind a breakable or twig wall, or under a mask the game lifts) is
  // mapped only by its own name, which a trigger inside it writes: the game draws it once Hornet
  // has been there, never for its room's other parts. Ten of the eleven the author's 100% save lacks
  // (14-Oct-2026); Coral_37_right and Mosstown_03_top come in the saves that opened their way.
  const secret = ['Bone_East_14_2', 'Coral_19_base', 'Coral_37_join', 'Coral_37_right', 'Dust_11_bot',
    'Dust_Chef_b', 'Greymoor_02_top_right', 'Mosstown_03_top', 'Shadow_18_top', 'Under_14_right'];
  for (const s of secret) assert.ok(M.PIECES.some((e) => e.s === s && e.st === 0 && !e.parent && !e.ifAll), s);
  const full = { ...world({}), mapped: M.PIECES.map((e) => e.s).filter((s) => !secret.includes(s)) };
  const hid = drawn(R.mapView(full));
  for (const s of secret) {
    assert.ok(!hid.has(s), s);
    assert.ok(drawn(R.mapView({ ...full, mapped: [...full.mapped, s] })).has(s), s);
  }
  // The eleventh, Bellhart's shut attic, and Cog_11_Destroyed are for places no game gets to
  // (tools/extract-map.py NOWHERE): never drawn, faint either, as no save could ever fill them in.
  for (const s of ['Belltown_06_fisher', 'Cog_11_Destroyed']) {
    assert.ok(M.PIECES.some((e) => e.s === s && e.dark), s);
    for (const g of [full, null]) assert.ok(!R.mapView(g, { all: true }).pieces.some((p) => p.e.s === s), s);
  }
  // Coral_19_base's trigger writes Coral_19_Base, and the game looks a name up as it's written, so
  // only mapAllRooms draws it.
  assert.ok(!drawn(R.mapView({ ...full, mapped: [...full.mapped, 'Coral_19_Base'] })).has('Coral_19_base'));
  assert.ok(drawn(R.mapView({ ...full, mapAll: true })).has('Coral_19_base'));
  // The Dust Maze and the Surface have no map to buy: the game never shows them.
  assert.ok(!R.mapView(world({})).pieces.some((p) => p.e.a === 'Dust Maze'));
  // The Slab moves with the Cloakless crest.
  assert.ok(R.mapView(world({ CurrentCrestID: 'Cloakless' })).zones.Slab);
  assert.ok(!R.mapView(world({})).zones.Slab);
});

test('getting around: the game\'s doors, and the stations a save has opened; every piece can be reached', () => {
  const G = require('../js/graph.js');
  const CO = require('../js/collectibles.js');
  assert.ok(Object.keys(G).length > 500, 'the graph has the scenes');
  // A map piece of a room walks as its room; an interior as its door.
  assert.strictEqual(R.graphScene('Bone_05_right'), 'Bone_05');
  assert.strictEqual(R.graphScene('Nowhere'), null);
  // From the first room, on foot, every loose piece's room can be reached (Scourer's Fort, once found, by the Boatbug).
  const w = R.walk('Tut_01', ['seaswimmer Bay_Fort_01_Main']);
  const pieces = [...new Set(CO.PIECES.map((p) => R.sceneOf(p[2])).filter(Boolean))];
  assert.deepEqual(pieces.filter((s) => !w.has(R.graphScene(s))), []);
  // The path starts and ends where asked and each step is a door or a ride; stations shorten it.
  const lit = M.PINS.filter((p) => p[4] && p[0] !== 'bench').map((p) => p[0] + ' ' + p[3]);
  const foot = R.steps('Tut_01', 'Bellway_City', []), ride = R.steps('Tut_01', 'Bellway_City', lit);
  assert.ok(foot > ride && ride >= 1, `${foot} on foot, ${ride} riding`);
  const way = R.path('Tut_01', 'Bellway_City', []);
  assert.deepEqual([way[0], way[way.length - 1], way.length - 1], ['Tut_01', 'Bellway_City', foot]);
  for (let i = 1; i < way.length; i++) assert.ok((G[way[i - 1]] || []).includes(way[i]), `${way[i - 1]} → ${way[i]}`);
  assert.strictEqual(R.steps('Tut_01', 'Tut_01', []), 0);
});

test('from every bench, on foot, the rest of Pharloom: the Cradle by the Cogwork Core\'s lift', () => {
  const B = require('../js/benches.js');
  /* The lift is no door but an FSM's ride both ways (tools/extract-graph.py): without it, a game
     resting at the Terminus with no Ventrica station open reached the Cradle's six rooms alone,
     and the Journal, the Map and Progress had nothing nearest. */
  assert.deepEqual(R.path('Tube_Hub', 'Cog_Dancers', []), ['Tube_Hub', 'Song_Tower_01', 'Cog_Dancers']);
  assert.ok(R.steps('Tut_01', 'Cradle_03', []) > 0, 'Grand Mother Silk is reached on foot');
  const benches = [...new Set([...Object.keys(B.scenes), ...M.PINS.filter((p) => p[0] === 'bench').map((p) => p[3])])];
  assert.ok(benches.length > 100, `${benches.length} benches`);
  /* The open sea's islands have no door to the rest: their benches by the Seaswimmer's stops, open.
     The Dauntilus's, by its end: the escape, and the shore where the Seaswimmer waits. */
  const stops = [...M.PINS, ...R.SEA].filter((p) => p[0] === 'seaswimmer').map((p) => 'seaswimmer ' + p[3]);
  const sea = (s) => !R.roomOf(s) || (M.ZONES[R.roomOf(s).area] || {}).name;   // or on no map: the raft, the Seaswimmer…
  // The Abyss's by the diving bell, mended: no door joins it to the rest (js/rooms.js ABYSS).
  // (Out on the open water she's between two islands, through no door the graph knows.)
  assert.deepEqual(benches.filter((s) => s !== 'bay_open_sea' && !R.walk(s, sea(s) ? stops : ['bell mended']).has('Bonetown')), []);
});

test('the open sea: the Boatbug from the Bay and back, then the Seaswimmer from any stop to any other', () => {
  const SH = require('../js/shop.js');
  // Her stops are the game's own list (js/shop.js BOAT): always there, or by the same flag.
  assert.deepEqual(Object.keys(R.BOAT).sort(), SH.BOAT.map((x) => x.scene).sort());
  for (const x of SH.BOAT) {
    const k = R.BOAT[x.scene], p = k && [...M.PINS, ...R.SEA].find((y) => y[0] + ' ' + y[3] === k);
    assert.strictEqual(!!k, !!x.flag, x.scene);
    for (const f of [x.flag, x.needs].filter(Boolean)) assert.ok(JSON.stringify(p[4]).includes(`"${f}"`), `${x.scene} by ${f}`);
  }
  // With nothing found: the three she offers from the start, one ride away, and from one to another by the Bay.
  assert.strictEqual(R.steps('Bay_01', 'Bay_Island_Twins', []), 1);
  assert.strictEqual(R.steps('Bay_Island_Twins', 'Bay_Island_Clam', []), 2);
  assert.strictEqual(R.steps('Bay_01', 'Bay_Island_Test', []), null);
  assert.strictEqual(R.steps('Bay_01', 'Bay_Island_Test', ['seaswimmer Bay_Island_Test_Left']), 1);
  // Gamorga asks for the Lightning Bulb too; the Pillars, the Seaswimmer.
  assert.strictEqual(R.steps('Bay_01', 'Bay_Island', ['seaswimmer Bay_Island_Left']), null);
  assert.strictEqual(R.steps('Bay_01', 'Bay_Island', ['seaswimmer Bay_Island_Left', 'boatbug Bay_Island']), 1);
  assert.strictEqual(R.steps('Bay_01', 'Bay_Island_Pillars', ['seaswimmer Bay_Island_Pillars']), null);
  const sub = ['seaswimmer Bay_Submersible', 'seaswimmer Bay_Island_Pillars'];
  assert.strictEqual(R.steps('Bay_Island_Twins', 'Bay_Island_Pillars', sub), 1);
  // A game saved aboard it starts from there; Hatchery Rock takes Hornet in and doesn't let her back out that way.
  assert.ok(R.steps('Bay_Submersible', 'Bonetown', sub) > 1);
  const all = [...M.PINS, ...R.SEA].filter((p) => p[0] === 'seaswimmer').map((p) => 'seaswimmer ' + p[3]);
  assert.strictEqual(R.steps('Bay_01', 'Bay_Ship_01', sub), null);
  assert.strictEqual(R.steps('Bay_01', 'Bay_Ship_01', all), 2);
  assert.ok(R.path('Bay_Ship_01', 'Bay_01', all).includes('bay_treasure_island'));
});

test('inside the Seaswimmer, Hornet is where it\'s moored: the game\'s thirteen places, and none', () => {
  const CO = require('../js/collectibles.js');
  const inside = (moored) => ({ bench: 'Bay_Submersible', rested: true, marker: 'RestBench', moored, area: 'BAY_FORT' });
  // BaySubTravelLocations (the save's BaySubmersibleLocation) → the scene, and the area its card names.
  const PLACES = [null, ['Bay_01', 'Bahía de Telalejana'], ['Bay_Island_Twins', 'Islas Gemelas'], ['Bay_Island_Tavern', 'La Concha Salada'],
    ['Bay_Island_Clam', 'Cala Mordialmeja'], ['Bay_Island_Test', 'Arrecife Punzante'], ['Bay_Fort_01', 'Fortaleza de los saqueadores'], ['Bay_Island', 'Gamorga'],
    ['Bay_Island_Basement_03', 'Gamorga'], ['Bay_Mansion', 'Mansión Rompesal'], ['Bay_Cave_01', 'Profundidades Ahogadas'], ['Bay_Armada', null],
    ['Bay_Island_Pillars', 'Los pilares'], ['Bay_Treasure_Island', null]];
  assert.deepEqual(R.MOORINGS, PLACES.map((p) => p && p[0]));
  for (const [i, p] of PLACES.entries()) {
    if (!p || !p[1]) continue;
    const g = inside(i), at = R.sceneIn(g), point = R.restPoint(g, M.PINS);
    assert.strictEqual(at, p[0] + '_sub');
    // The game's own point for it, in that island's drawing and by the Seaswimmer's stop there.
    const r = M.ROOMS[at];
    assert.deepEqual([point.x, point.y, r[2], r[3]], [r[0], r[1], 0, 0], at);
    assert.strictEqual(r[4], R.roomOf(p[0]).area, at);
    const stop = M.PINS.find((q) => q[0] === 'seaswimmer' && R.areaOf(q[3]) === R.areaOf(at));
    assert.ok(stop, `${at}: no stop in its area`);
    // Each stop is where the Seaswimmer lies in its scene (tools/extract-map.py SUBMERSIBLE), not at the
    // game's pin, which at the Bay is at the Boatbug's end of the dock, 89 px east.
    if (i !== 8) assert.ok(Math.hypot(stop[1] - point.x, stop[2] - point.y) < 18, `${at}: far from its stop`);
    assert.strictEqual(CO.AREAS[R.areaOf(at)].es, p[1], at);
    assert.strictEqual(R.placeOf(at), null);
    assert.strictEqual(R.steps(at, p[0], []), 0, `${at}: not walked from its scene`);
    assert.ok(R.walk(at, []).size > 1, `${at}: leads nowhere`);
  }
  // Hatchery Rock has no place on the game's map: by the Dauntilus, on its deck where one boards from there; on the last shore, no Hornet.
  assert.strictEqual(R.sceneIn(inside(11)), 'Bay_Armada');
  assert.deepEqual(R.restPoint(inside(11), M.PINS), R.restPoint({ bench: 'Bay_Ship_01', rested: false, marker: 'Death Respawn Marker Entry' }, M.PINS));
  assert.strictEqual(R.roomOf(R.mapScene('Bay_Armada')).scene, 'Bay_Ship_01');
  assert.strictEqual(R.steps('Bay_Armada', 'Bay_Ship_01', []), 1);
  assert.strictEqual(R.sceneIn(inside(13)), 'Bay_Treasure_Island');
  assert.strictEqual(R.restPoint(inside(13), M.PINS), null);
  for (const s of ['Bay_Armada', 'Bay_Treasure_Island']) assert.strictEqual(R.placeOf(s).es, 'Roca Eclosión');
  // None, a place of a patch to come, a slot kept before it was read: as it was, nowhere; and no bench, no scene.
  for (const n of [0, 14, 99, undefined]) {
    assert.strictEqual(R.sceneIn(inside(n)), 'Bay_Submersible');
    assert.strictEqual(R.restPoint(inside(n), M.PINS), null);
    assert.strictEqual(R.areaOf(R.sceneIn(inside(n))), null);
  }
  for (const g of [null, {}, { bench: '' }]) { assert.strictEqual(R.sceneIn(g), ''); assert.strictEqual(R.restPoint(g, M.PINS), null); }
  // It's moored somewhere in every save that has it: resting anywhere else, that bench.
  assert.strictEqual(R.sceneIn({ ...inside(6), bench: 'Bonetown' }), 'Bonetown');
});

test('where each Journal entry is: the game\'s own placements, each scene in one of the game\'s areas', () => {
  const JR = require('../js/journal-rooms.js');
  const J = require('../js/journal.js');
  const CO = require('../js/collectibles.js');
  const keys = new Set(J.BOOK.map((e) => e.key));
  assert.ok(Object.keys(JR).length >= 200, `${Object.keys(JR).length} entries placed`);
  for (const k of Object.keys(JR)) assert.ok(keys.has(k), `${k} isn't a Journal entry`);
  /* Every placement's scene is named by an area the game names, but the map's Surface (it has no
     area of its own) and the Red Memory (not on the map); a boss's arena or a memory by its lower
     case name, as the bundles have it. */
  const scenes = [...new Set(Object.values(JR).flat().map(([s]) => s))];
  const noArea = scenes.filter((s) => !CO.AREAS[R.areaOf(s)]);
  // Rooms of the Bay the map doesn't draw (Reelers' Raft, the Dauntilus's end).
  const later = (s) => /^Bay_/i.test(s);
  assert.ok(noArea.every((s) => s === 'memory_red' || later(s) || (R.roomOf(s) || {}).area === 'Surface'), `no area: ${noArea.join(' ')}`);
  assert.strictEqual(R.roomOf('bone_05_boss').scene, 'Bone_05');
  assert.strictEqual(R.areaOf('Greymoor_04'), 'GREYMOOR');
  assert.strictEqual(R.areaOf('Tut_01'), 'MOSSCAVE');
  /* A piece lying in a room is in its own area, though its branch of the map holds others: the Mask
     Shard in Song_09 is Cogwork Core's, not the High Halls' its branch (Song) takes. */
  const lying = CO.PIECES.filter((p) => R.sceneOf(p[2]) && p[3] && R.roomOf(R.sceneOf(p[2])));
  assert.ok(lying.length >= 80, `${lying.length} pieces lying in a room`);
  assert.deepEqual(lying.filter((p) => R.areaOf(R.sceneOf(p[2])) !== p[3]).map((p) => `${p[0]} ${R.sceneOf(p[2])}`), []);
  assert.strictEqual(R.areaOf('Song_09'), 'COGWORK_CORE');
  assert.strictEqual(R.areaOf('Song_10'), R.areaOf('Song_02'));   // the rest of the branch, by its vote
  // The Songclave's room is the Songclave, as everything it hands you is filed (js/spots.js AT).
  const SP = require('../js/spots.js');
  const handed = CO.PIECES.filter((p, i) => /^song_enclave$/i.test(SP.AT.pieces[i] || ''));
  assert.ok(handed.length >= 3 && handed.every((p) => p[3] === 'ENCLAVE'), JSON.stringify(handed.map((p) => p[3])));
  assert.strictEqual(R.areaOf('Song_Enclave'), 'ENCLAVE');
  assert.strictEqual(R.areaOf('song_enclave'), 'ENCLAVE');
});

test('every Journal entry has a place, the 33 the game makes at run time too, and a way there', () => {
  const JR = require('../js/journal-rooms.js');
  const J = require('../js/journal.js');
  const CO = require('../js/collectibles.js');
  const HOW = globalThis.SS.journalHow, LOADS = globalThis.SS.journalLoads;
  // All 265: 232 placed, 33 by what names or spawns them (tools/extract-journal-rooms.py RUNTIME).
  assert.deepEqual(J.BOOK.filter((e) => !(JR[e.key] || []).length).map((e) => e.key), []);
  assert.strictEqual(Object.keys(HOW).length, 33);
  for (const [k, how] of Object.entries(HOW)) assert.ok(['record', 'spawn', 'duel'].includes(how), `${k}: ${how}`);
  // Every one is reached from the first room with every station open, so "nearest" has an answer.
  // Sea of Sorrow's too, with the Seaswimmer: Captain Blueblood's by the voyage's end, at Hatchery Rock.
  const w = R.walk('Tut_01', R.everyLit());
  const off = Object.keys(HOW).filter((k) => !JR[k].some(([s]) => w.has(R.graphScene(s))));
  assert.deepEqual(off, []);
  // So is every placed one, a memory by the room it's entered from (its lower-case name too); the
  // Red Memory, which no door reaches, by the room that loads it (the Wingmoulds', Tut_04).
  assert.strictEqual(R.graphScene('memory_coral_tower'), 'Coral_Tower_01');
  assert.deepEqual(JR.NAME_WHITE_PALACE_FLY.map(([s]) => s), ['Tut_04']);
  const lost = J.BOOK.filter((e) => !JR[e.key].some(([s]) => w.has(R.graphScene(s)))).map((e) => e.key);
  assert.deepEqual(lost, []);
  const areas = (k) => new Set(JR[k].map(([s]) => R.areaOf(s)).filter(Boolean));
  // Checked against the wiki (kb/data/raw/): the Muckmaggots only where their waters are on
  // (Sinner's Road, Bilewater, Putrified Ducts, Wisp Thicket; Dust_09 is the Exhaust Organ, inside
  // Sinner's Road on the wiki and an area of its own in the game, as its Lost Flea says), the
  // Sandcarvers in the sand. Sea of Sorrow added them to two of Pharloom Bay's rooms (Bay_04, Bay_06:
  // the game's placements; the wiki's page predates it).
  assert.deepEqual([...areas('NAME_MAGGOTS')].sort(), ['AQUEDUCTS', 'DUSTPENS', 'ORGAN', 'PHARLOOM_BAY', 'SHADOW', 'WISP']);
  assert.deepEqual([...areas('NAME_SAND_CENTIPEDE')].sort(), ['CORAL_RIVER', 'CORAL_STEPS']);
  assert.deepEqual([...areas('NAME_SHELLWOOD_GNAT')].sort(), ['ARBORIUM', 'SHELLWOOD']);
  assert.deepEqual([...areas('NAME_LIFEBLOOD_FLY')].sort(), ['BAY_LOCATION_BLUEISLAND', 'BONEBOTTOM', 'CRAWL']);   // Gamorga's: by its Plasmium pustules (Sea of Sorrow)
  assert.deepEqual([...areas('NAME_GLOOMFLY')], ['ABYSS']);
  // A duel only where it's fought; the Void Mass not on the Wishes' board or in the title screen.
  assert.deepEqual(JR.NAME_SHAKRA.map(([s]) => s), ['greymoor_08_mapper']);
  assert.deepEqual(JR.NAME_GARMOND_ZAZA.map(([s]) => s), ['Library_09']);
  assert.ok(!JR.NAME_BLACK_THREAD_CORE.some(([s]) => /^(Belltown|Menu_Title)$/i.test(s)));
  // A boss in its arena; the two arenas off the map by the scenes that load them.
  assert.deepEqual(JR.NAME_SPINNER_BOSS, [['Belltown_Shrine', 1]]);
  assert.deepEqual(LOADS, { NAME_GIANT_CENTIPEDE: 'bellway_centipede_arena', NAME_LOST_LACE: 'abyss_cocoon', NAME_WHITE_PALACE_FLY: 'memory_red' });
  assert.deepEqual(JR.NAME_LOST_LACE.map(([s]) => s), ['Abyss_05']);
  const stations = M.PINS.filter((p) => p[0] === 'bellway').length;
  assert.strictEqual(JR.NAME_GIANT_CENTIPEDE.length, stations);
  // The Garpids are in the Border Caves, which the site's areas don't name (js/app-journal.js does).
  assert.deepEqual(JR.NAME_CENTIPEDE_TRAP.map(([s]) => s), ['Cradle_Destroyed_Challenge_01']);
  assert.strictEqual(R.areaOf('Cradle_Destroyed_Challenge_01'), null);
  assert.ok(Object.keys(CO.AREAS).length > 30);
});
