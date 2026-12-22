#!/usr/bin/env node
/* tools/gen-spots.js — generates js/spots.js: where the Map draws each thing (npm run data runs it
   after tools/gen-how.js). Offline: it reads the site's generated data (js/collectibles.js,
   js/how.js, js/shop.js, js/quests.js, js/journal-rooms.js, js/enemies.js), kb/data/completionist/
   and kb/data/game/pickups.json, wishes.json and hunts.json (tools/extract-pickups.py,
   tools/extract-wishes.py, tools/extract-hunts.py, from the game's own files).

   Where a thing of the 100% is drawn, by its first way (js/how.js HOW) that has a room:
     found      the room its check names (a piece's sceneData bool), else where the game has its
                pickup lying (pickups.json: a CollectableItemPickup of its save name)
     shop       the vendor's room (js/shop.js VENDORS; Shakra walks, so never hers)
     wish       who hands it over when the game ends the wish in person in another room (js/how.js
                way.by, kb/data/game/wishes.json ends), else the Wishwall that lists it, else who
                offers it (js/quests.js FROM)
     boss       the boss's arena: the room of its Journal entry (js/journal-rooms.js)
     npc, challenge, fleas   where that person is (PEOPLE below)
   HAND overrides that for what the game gives from a script (a shrine, an NPC's FSM) rather than a
   pickup: each is the scene pickups.json lists for it, chosen by hand, and the generator stops if
   the scene stops being one of those (a patch moved it).

   The rest the Map shows:
     EXTRAS   what doesn't count for the 100%, from kb/data/completionist/: relics, Mossberries,
              Silkeaters, Mementos, the Bellhome's furnishings, unique spawns, rosary and shell
              shard caches and breakable walls, each [kind, act, check, scene, name?]: the scene
              the check names, or the pickup's (relics, Mementos), or HAND_EXTRA's. Then, from the
              game's scenes (pickups.json doors), what opens a way: lever, plate, gate, lock,
              shortcut, silkwall, each ['bool', Scene, id] as the save keeps it. Then the 28 area
              maps (map, by their Has<Area>Map flag: Shakra's spot or where the map lies), and the
              rosaries and shell shards lying in a room (rosaries, shards: pickups.json lying; a
              "cache" of the completionist's that is one of them goes there too), and, last, the
              ones given (GIVEN_PURSE: the Fixer's Statuette, the Sprintmaster's prizes).
     BOSSES   [foe id, scene, check, act]: each boss of the completionist's list, its arena and whether
              it's beaten (a playerData flag, or its Journal entry listed), then the second fights
              it folds into one entry (BOSS_MORE), each with what the save keeps of it; act the
              first Act it can be fought in (the completionist's whichAct, BOSS_MORE's own, BOSS_ACT's fix);
              last, a boss that may come back (BOSS_BACK), with a fifth element.
     VENDORS  vendor id → its rooms (js/shop.js), Shakra's among them
     PEOPLE   npc id → its room: the people who give something of the 100%, and Scrounge, who
              buys the relics
     BELLS    [playerData field, scene (, name)]: the six Bellshrines (the Grand Gate asks for five)
     KEYS     a key's save name (js/quests.js LOCKS) → its name, the game's
     SEATS    where the game wakes Hornet, each respawn marker on the ground under it (below) */
'use strict';
const fs = require('fs');
const path = require('path');
const { write } = require('./emit.js');
const { names } = require('./names.js');
const C = require('./completionist.js');
require('../js/data.js');
require('../js/journal.js');
require('../js/enemies.js');
require('../js/collectibles.js');
require('../js/shop.js');
require('../js/quests.js');
require('../js/how.js');
require('../js/journal-rooms.js');
require('../js/gauntlets.js');
require('../js/map.js');
require('../js/graph.js');
const R = require('../js/rooms.js');
const SS = globalThis.SS;
const D = SS.data, J = SS.journal, E = SS.enemies, CO = SS.collectibles, SH = SS.shop, Q = SS.quests, H = SS.how;

const OUT = path.join(__dirname, '..', 'js', 'spots.js');
const PICKUPS = path.join(__dirname, '..', 'kb', 'data', 'game', 'pickups.json');
function fail(msg) { throw new Error('gen-spots: ' + msg); }
const P = JSON.parse(fs.readFileSync(PICKUPS, 'utf8'));
/* What decides whether each thing the save keeps per room can be had (kb/data/game/gating.json,
   tools/extract-gating.py, design/03-redesign.md, step 6, the save checks): the flags a way's own
   components set, the other lock of a door, what the game takes away and when, what only one mode
   or the demo has, what the scenes never switch on. By "Scene|ID" as the save writes them. */
const GATING = require('./gating.js').load('gen-spots');   // stops unless pickups.json is of the same patch
const GATE = new Map(Object.entries(GATING.items).map(([k, v]) => [k.toLowerCase(), v]));
const gateOf = (scene, id) => GATE.get((scene + '|' + id).toLowerCase()) || {};
// A check's sceneData bools, wherever they are in it; its saved items of any kind (a cache's int, a rock's hits).
const boolsOf = (c) => (c[0] === 'bool' ? [c] : c[0] === 'any' || c[0] === 'all' ? c.slice(1).flatMap(boolsOf) : []);
const savedOf = (c) => (['bool', 'int', 'geo'].includes(c[0]) ? [c] : c[0] === 'any' || c[0] === 'all' ? c.slice(1).flatMap(savedOf) : []);
/* A thing the game never has (11 A): only in the demo (a demo gate, "Demo States/Demo"), switched
   off in its scene with nothing there that switches it on (none of the author's saves has one of
   these bools, though their rooms were entered 8 to 73 times), wholly off its scene (gating.json
   outside, 13-Dec-2026: Slab_03's third lock, Under_20's cocoons), or one read by hand
   (tools/gating.js NEVER). Left out of the Map. ON_ITS_WAY: one the file has off its scene that
   does come in (Dust_02's gate, open in every save that entered it). */
const ON_ITS_WAY = new Set(['dust_02|dust_02gate']);
const goesNowhere = (scene, id) => { const g = gateOf(scene, id); return !!(g.never || g.demo || (g.outside && !ON_ITS_WAY.has((scene + '|' + id).toLowerCase()))); };
const neverHad = (c) => { const b = savedOf(c); return b.length > 0 && b.every((x) => goesNowhere(x[1], x[2])); };
const leftOut = [];
const norm = (s) => String(s).toLowerCase().replace(/[’']/g, "'").trim();
const onMap = (scene) => !!(scene && R.roomOf(scene));
// One rule for the generators (tools/map-point.js): a scene loaded over its room has the room's
// coordinates, an interior is at its door, one just outside its room is brought in to the edge.
const { hostOf, toMap, toRoom, doorAt, ROOM_OF } = require('./map-point.js')(P.sizes, P.patch);

/* ── Where the game has a thing: the scenes whose components point at its save name ── */
const LYING = /^(CollectableItemPickup|SilkGrubCocoon|SprintRaceController)$/;
const lying = (save) => {
  const x = P.items[save];
  return x ? [...new Set(x.at.filter(([, comp]) => LYING.test(comp)).map(([s]) => s))].filter(onMap) : [];
};
const given = (save) => { const x = P.items[save]; return x ? [...new Set(x.at.map(([s]) => s))] : []; };

/* HAND: what the game gives from a script, by hand among the scenes pickups.json lists for it
   (given() for an item, P.fields for an ability's flag, P.npcs for a person), with why. */
const HAND = {
  crests: {
    // Each Crest's own shrine (Crest Get Shrine), by its chapel's area (the completionist's): the
    // Reaper's in Greymoor, the Wanderer's by Bonegrave, the Architect's in the Underworks, the
    // Shaman's with the Snail Shamans in Moss Grotto.
    // The Seafarer's at the top of Scourer's Fort, where the wish Strength of the Sea ends.
    seafarer: ['Seafarer', 'bay_fort_08'],
    reaper: ['Reaper', 'greymoor_20c'], wanderer: ['Wanderer', 'chapel_wanderer'],
    architect: ['Toolmaster', 'under_20'], shaman: ['Spell', 'tut_04'],
  },
  skills: {
    // The Weaver shrines (Shrine Weaver Ability), by their areas: Silkspear in Mosshome, Thread
    // Storm in Greymoor, Sharpdart in the Wormways; Pale Nails where the Cradle's fight ends.
    silkspear: ['Silk Spear', 'mosstown_02'], 'thread-storm': ['Thread Sphere', 'greymoor_22'],
    sharpdart: ['Silk Charge', 'crawl_05'], 'pale-nails': ['Silk Boss Needle', 'cradle_03_destroyed'],
  },
  arts: {
    // The rooms whose scripts set the ability's flag, by their areas: Swift Step's shrine in the
    // Deep Docks, Clawline's in the Underworks (Shrine Weaver HarpoonDash), Silk Soar's in the
    // Abyss, Cling Grip's in Shellwood (the room past Sister Splinter's, not her arena), the
    // Drifter's Cloak from the Seamstress, the Faydown Cloak atop Mount Fay.
    'swift-step': ['hasDash', 'bone_east_05'], clawline: ['hasHarpoonDash', 'under_18'], 'cling-grip': ['hasWalljump', 'shellwood_10'],
    'silk-soar': ['hasSuperJump', 'abyss_08'], 'drifters-cloak': ['hasBrolly', 'bone_east_umbrella'],
    'faydown-cloak': ['hasDoubleJump', 'peak_08b'],
    // The two Needolin melodies outside the 100%, both Act 3's (their wiki pages): the Beastling
    // Call from the Bell Beast once the Bell Eater is beaten, in its arena under Bellhart; the
    // Elegy of the Deep from the Snail Shamans in the Ruined Chapel. Third: the Act.
    'beastling-call': ['UnlockedFastTravelTeleport', 'belltown_basement', 3], 'elegy-of-the-deep': ['hasNeedolinMemoryPowerup', 'tut_04', 3],
  },
  tools: {
    // The craft pickups (Craft Pickup).
    cogfly: ['Cogwork Flier', 'hang_09'], pimpillo: ['Pimpilo', 'wisp_06'],
    // Grishkin, at the caravan's first stop with a brew (its others: PLACES, below).
    'flea-brew': ['Flea Brew', 'greymoor_08_caravan'],
  },
};
/* The people (by js/how.js NPCS id, and Scrounge) and the object that stands for them in the
   game's scenes (pickups.json npcs); Plinney's has no name of its own there, so his room is the
   one his wish is offered in (js/quests.js FROM, A Pinsmith's Tools). Jubilana sells in three rooms
   (js/shop.js VENDORS), Songclave being her home: the other two she only scavenges in. */
const PEOPLE_OBJ = {
  eva: 'Crest Upgrade Shrine', pinstress: 'Pinstress Interior NPC', loddie: 'Ladybug Craft Pickup', lumble: 'Dice Pilgrim',
  mooshka: 'Caravan Troupe Leader Fleatopia NPC', scrounge: 'Relic Dealer NPC',
};
const PEOPLE_ROOM = { plinney: 'Belltown_Room_pinsmith', jubilana: 'song_enclave',
  scratch: 'Bay_Mansion_Interior' };   // Sea of Sorrow's, of Saltbreak Manor (his point: WHO)
// The 34 area maps (js/savefile.js MAP_FLAGS, Has<X>Map) → the area each draws (js/collectibles.js
// AREAS), by the game's map names (its Areas page and the flags' own words); Sea of Sorrow's six as
// the game's own zones have them (js/map.js ZONES' bool and name), the Undersea's one map of six islands.
const MAPS = {
  MossGrotto: 'MOSSCAVE', Wilds: 'WILDS', Boneforest: 'BONEFOREST', Docks: 'DOCKS', Greymoor: 'GREYMOOR', Bellhart: 'BELLHART',
  Shellwood: 'SHELLWOOD', Crawl: 'CRAWL', HuntersNest: 'HUNTERS_MARCH', JudgeSteps: 'CORAL_STEPS', Dustpens: 'DUSTPENS',
  Slab: 'SLAB', Peak: 'MOUNTAIN', CitadelUnderstore: 'UNDERSTORE', Coral: 'CORAL_RIVER', Swamp: 'SHADOW', Clover: 'GROVE',
  Abyss: 'ABYSS', Hang: 'HANG', SongGate: 'GRANDGATE', Halls: 'HALLS', Ward: 'WARD', Cog: 'COGWORK_CORE', Library: 'LIBRARY',
  Cradle: 'CRADLE', Arborium: 'ARBORIUM', Aqueduct: 'AQUEDUCTS', Weavehome: 'WEAVE_PRIME', BayTown: 'PHARLOOM_BAY',
};
for (const flag of ['HasBaySeaMap', 'HasBlueIslandMap', 'HasBayFortMap', 'HasBayGalleonMap', 'HasBayKelpForestMap']) {
  const isles = Object.values(SS.map.ZONES).filter((z) => z.bool === flag && z.name).map((z) => z.name);
  if (!isles.length) fail(`no zone of the map shows by ${flag} (js/map.js ZONES)`);
  MAPS[flag.slice(3, -3)] = isles.length > 1 ? isles : isles[0];
}
// The completionist's bosses whose names aren't a foe's (js/enemies.js), and the extras whose check
// is a flag with no room: each placed where the completionist's own sentence says it is, but the
// Mosshome Mossberry: the pickup that sets its flag is in Bone_05b, beside Mosshome (pickups.json
// fields, 13-Oct-2026; Albert's hand fix had put it there too).
const BOSS_ALIAS = { 'great conchflies': 'great-conchfly', 'raging conchfly': 'raging-conchfly' };
const HAND_EXTRA = {
  bonetownAspidBerryCollected: 'Bonetown', mosstownAspidBerryCollected: 'Bone_05b',
  bonegraveAspidBerryCollected: 'Bonegrave', churchRhinoKilled: 'Bone_East_10_Church', silkFarmAbyssCoresCleared: 'Dust_11',
};
/* The pieces with no way of their own (js/how.js HOW lists those of the 100%'s counters), by the
   check's flag or wish: where the scene that sets it is (read in the game's scenes on
   28-Sep-2026: the cage of the Huge Flea, Kratt strung up in Greymoor, the wild troupe hunter by
   the Putrified Ducts' Bellway, the Architect's cylinder puzzle, the Last Conductor, the Flea
   Games at Fleatopia's festival, the Snail Shamans who take the Old Hearts), and Mooshka's Spool
   Fragment, given at the caravan's Blasted Steps camp, the Last Judge's arena (gen-collectibles
   PIECE_FIX), not at Fleatopia where js/how.js has him stand. */
const HAND_PIECE = {
  tamedGiantFlea: 'Arborium_08', CaravanLechReturnedToCaravan: 'Greymoor_24', MetTroupeHunterWild: 'Bellway_Aqueduct',
  MetCaravanTroupeLeaderJudge: 'Coral_Judge_Arena',
  HasMelodyArchitect: 'Cog_09', HasMelodyConductor: 'Hang_12', 'Flea Games': 'Aqueduct_05_festival',
  // Cardinius plays the Vaultkeeper's Melody in Library_08 once brought the Sacred Cylinder of
  // library_10 (Albert's choice, 21-Oct-2026; tools/gen-how.js MELODY_BY): there, not on the cylinder.
  HasMelodyLibrarian: 'Library_08',
};
const EVERBLOOM = 'Tut_04';
// Bosses whose Journal entry is another's (the Raging Conchfly is the Great Conchfly fought alone),
// and the fights that aren't in their entry's first room: the first Moss Mother in Tut_03 (its
// Battle Scene; Tut_02 holds the Act 3 one, in the lower Moss Grotto), the Moss Mothers' pair in
// Weavenest Atla (where the Weavelight lies), Lace's second fight atop the Cradle's tower, the
// Savage Beastfly of the wish in the Far Fields (its boss scene's room). Then the bosses whose entry
// is in several rooms, none with more of it than the rest (the generator stops on a new one): the
// first fight of each (Lace's in the Deep Docks, the Beastfly's in its chapel, the Skull Tyrant's in
// the Marrow); Moorwing's at Bellhart's east entrance (greymoor_08_boss, Garmond and Zaza's help in
// it; greymoor_05_boss is the Act 2 rematch by the Bellway, its wiki page); the Second Sentinel's
// arena in the High Halls (Hang_17b, where the Reserve Bind it gives lies: Hang_07 and the Choral
// Chambers are where it wanders); the Bell Eater, called to any Bellway in Act 3, at Bellhart's,
// under which the Bell Beast gives the Beastling Call once it's beaten.
const GAME_FOES = require('./journal-game.js').FOES;
const BOSS_ROOM = { 'raging-conchfly': 'Coral_27', 'moss-mother-ruined-chapel': 'Tut_03', 'lace-the-cradle': 'Song_Tower_01', 'moss-mother-weavenest-atla': 'Weave_03',
  'moss-mother-act-3-moss-grotto': 'Tut_02', 'savage-beastfly-far-fields': 'Bone_East_08',
  lace: 'Bone_East_12', 'savage-beastfly-chapel-of-the-beast': 'Ant_19', 'skull-tyrant': 'Bone_15', moorwing: 'greymoor_08_boss',
  'second-sentinel': 'Hang_17b', 'bell-eater': 'Belltown_basement',
  // Sea of Sorrow's (read in the scenes, 12-Dec-2026): Abersham at his nest, The Pillars (his Boss
  // Scene and wiki page; in The Salty Shell he only attacks the tavern till he's driven off), and
  // Captain Blueblood in Pharloom Bay's assault (bay_01_boss, Battle Scene's fourth wave).
  'abersham-the-insatiable': 'Bay_Island_Pillars', 'captain-blueblood': 'bay_01_boss' };
/* The fights the completionist folds into its boss's entry (its check is the first fight's), each
   with what the save keeps once it's won, read in the scene that fights it (11-Oct-2026): the
   flag Song_Tower_01's boss scene tests, Weave_03's Boss Scene bool, the flag the Far Fields
   Beastfly's death sets. The Act 3 Moss Mother (Tut_02's "Mossbone Mother Ambient") keeps nothing
   of her own: no PersistentBoolItem (never in any of the 77 files of the author's saves, though
   Tut_02 was entered in 73), and no scene names defeatedMossEvolver (wokeMossEvolver is set when
   she wakes). Her death counts for the Journal's Mossbone Mother (EnemyDeathEffects), whose
   other fights are the Ruined Chapel's one and Weavenest Atla's two (killsRequired 3): she's
   beaten once its kills pass theirs (design/03-redesign.md, step 6, the save checks, 6 A). Then
   the first Act it can be fought in, from its wiki page: Lace atop the Cradle closes Act 2, the
   pair in Weavenest Atla guards the Weavelight (Act 1), the Far Fields Beastfly is its Act 2 wish's
   (the completionist's tasks.ts). */
const BOSS_MORE = [
  ['lace-the-cradle', ['flag', 'defeatedLaceTower'], 2],
  ['moss-mother-weavenest-atla', ['bool', 'Weave_03', 'Boss Scene'], 1],
  ['moss-mother-act-3-moss-grotto', ['any', ['all', ['not', ['bool', 'Weave_03', 'Boss Scene']], ['kills', 'Mossbone Mother', 2]],
    ['kills', 'Mossbone Mother', 4]], 3],
  ['savage-beastfly-far-fields', ['flag', 'defeatedBoneFlyerGiantGolemScene'], 2],
  /* Sea of Sorrow's bosses (12-Dec-2026), which the completionist hasn't: the flag each one's scene
     sets and tests, read in it; Plasmalax keeps only blueWhale_encountered, so his Journal's kill.
     Act 2, the Bay's rooms' first (ROOM_ACT). Captain Blueblood's second fight, at Hatchery Rock
     (bay_treasure_island), has no room on the Map: no mark. */
  ['abersham-the-insatiable', ['flag', 'defeatedBayGull'], 2],
  ['captain-blueblood', ['flag', 'defeatedBayTownAssault'], 2],
  ['dreadclaw', ['flag', 'defeatedKelpPirateCrew'], 2],
  ['plasmalax', ['kills', 'Blueblood Whale', 1], 2],
  ['plasmidia', ['flag', 'defeatedBlueAngel'], 2],
];
/* A boss whose Act the completionist has wrong: the Summoned Saviour, Steel Soul's, is Act 3 there,
   but its wish (A Vassal Lost) is taken in Act 2 and the author's Steel Soul game beat it then
   (Restore_Points3/restoreData24: act2Started, not blackThreadWorld; checked 14-Oct-2026). The
   Craggler is Act 2 there, but it waits in the Wormways' lower entrance from the start (wiki
   Wormways: that room, reached from Mosshome with the Swift Step, «and later, by several Cragglites
   in Act 2»; Crawl_04's Roof Crab goes only with roofCrabDefeated, read in the scene on 18-Oct-2026). */
const BOSS_ACT = { 'summoned-saviour': 2, craggler: 1 };
// Relics an NPC hands over: Jubilana's Choral Commandment, Grindle's Psalm Cylinder.
const RELIC_ROOM = { 'Seal Chit City Merchant': 'song_enclave', 'Psalm Cylinder Grindle': 'coral_42',
  // In several rooms (the generator stops on a new one): the Hero's Memento where Lost Garmond drops
  // it, his Blasted Steps arena; the Guardian's Memento from Seth at Fleatopia's festival (beating his
  // scores), not from Mooshka at the caravan.
  'Memento Garmond': 'coral_33', 'Memento Seth': 'aqueduct_05_festival' };
// The Bellhome, where its furnishings go (Pavo's house in Bellhart); those Frey sells, at Frey
// (Albert's choice, 21-Oct-2026: Desk, Gleamlights, Bell Lacquer, Personal Spa, Gramophone, by their
// ShopItem's name in js/shop.js SHOP), with their price (more.vendor, more.price).
const BELLHOME = 'Belltown_Room_Spare';
const FURNISHER = 'frey';

(async () => {
const N = await names();
const placed = [], unplaced = [];
const chosen = (scene, from, what) => {
  if (!from.includes(scene)) fail(`${what}: ${scene} isn't among the game's scenes for it (${from.join(', ') || 'none'}): HAND needs reading again`);
  if (!onMap(scene)) fail(`${what}: ${scene} isn't on the map`);
  return scene;
};

/* ── People and vendors ── */
const VENDORS = {};
for (const [v, scenes] of Object.entries(SH.VENDORS)) VENDORS[v] = scenes.filter(onMap);
const PEOPLE = {};
for (const [id, obj] of Object.entries(PEOPLE_OBJ)) {
  const at = [...new Set((P.npcs[obj] || []).map(([s]) => s))].filter(onMap);
  if (!at.length) fail(`nobody named ${obj} (${id}) on the map: PEOPLE_OBJ needs reading again`);
  PEOPLE[id] = at[0];
}
for (const [id, scene] of Object.entries(PEOPLE_ROOM)) PEOPLE[id] = onMap(scene) ? scene : fail(`${scene} (${id}) isn't on the map`);
const personScene = (npc) => PEOPLE[npc] || (VENDORS[npc] && npc !== 'shakra' ? VENDORS[npc][0] : null);

/* ── The bosses ── */
// A name's first foe (js/enemies.js lists a boss's first fight before its others): the fight the
// completionist's entry checks (Moss Mother's Ruined Chapel, Lace's Deep Docks).
const foeBy = new Map();
for (const f of E.FOES) if (!foeBy.has(norm(f.name.en))) foeBy.set(norm(f.name.en), f.id);
const bookBy = new Map(J.BOOK.map((e) => [e.id, e]));
const bookN = new Map(J.BOOK.map((e) => [e.n, e]));
const foeOf = new Map(E.FOES.map((f) => [f.id, f]));
// A foe's Journal entry (a later fight's is its first's).
const bookOf = (foe) => bookBy.get(foe) || bookBy.get(foe.replace(/-(the-cradle|far-fields|chapel-of-the-beast|weavenest-atla|coral-tower)$/, ''))
  || (foeOf.has(foe) && bookN.get(foeOf.get(foe).hj)) || null;
const arena = (foe) => {
  const e = bookOf(foe);
  const rooms = ((e && SS.journalRooms[e.key]) || []).filter(([s]) => onMap(s));
  if (BOSS_ROOM[foe]) {
    // A room by hand has to be one where the game has its entry (or something naming its record).
    const room = (s) => (R.roomOf(s) || {}).scene;
    // Or where its foe of that health stands, when that fight gives no entry (Captain Blueblood flees).
    const has = [...rooms.map(([s]) => s), ...((e && P.records[e.key]) || []).map(([s]) => s),
      ...((e && GAME_FOES[e.key]) || []).flatMap((x) => x.scenes)].map(room);
    if (!has.includes(room(BOSS_ROOM[foe]))) fail(`${foe}: BOSS_ROOM's ${BOSS_ROOM[foe]} isn't among the rooms of its Journal entry: read it again`);
    return BOSS_ROOM[foe];
  }
  // Several rooms with as much of the entry as the first: which is the fight is a choice (BOSS_ROOM).
  if (rooms.length > 1 && rooms[1][1] === rooms[0][1]) fail(`${foe} is in ${rooms.map(([s]) => s).join(', ')} alike: choose its arena in BOSS_ROOM`);
  return rooms.length ? rooms[0][0] : null;
};
/* A boss whose check the completionist has wrong (Albert's choice, 21-Oct-2026, from the Map's
   audit): the Bell Eater was beaten as soon as it appeared (bellCentipedeAppeared, which
   Bellway_Centipede_additive's FSM sets in «Set Location», before the fight). It's beaten once the
   Beastling Call is had (UnlockedFastTravelTeleport: PlayerData.BellCentipedeLocked is
   bellCentipedeAppeared and not that) or its Journal entry has a kill; over the 89 files of the
   author's saves the two agree in every one. The run stops if the completionist's check changes. */
const BOSS_CHECK = { 'bell-eater': [['flag', 'bellCentipedeAppeared'], ['any', ['flag', 'UnlockedFastTravelTeleport'], ['kills', 'Giant Centipede', 1]]] };
const BOSSES = [];
for (const it of C.load('bosses.ts')) {
  const foe = BOSS_ALIAS[norm(it.name)] || foeBy.get(norm(it.name)) || fail(`no foe named ${it.name}`);
  const scene = arena(foe);
  if (!scene) { unplaced.push('boss ' + foe); continue; }
  if (BOSS_ACT[foe] && BOSS_ACT[foe] === it.whichAct) fail(`BOSS_ACT: the completionist gives ${foe} Act ${it.whichAct} already: the fix goes`);
  let check = C.check(it.parsingInfo, fail);
  if (BOSS_CHECK[foe]) {
    if (JSON.stringify(check) !== JSON.stringify(BOSS_CHECK[foe][0])) fail(`BOSS_CHECK: the completionist's check for ${foe} is ${JSON.stringify(check)} now: read it again`);
    check = BOSS_CHECK[foe][1];
  }
  BOSSES.push([foe, scene, check, BOSS_ACT[foe] || it.whichAct || fail(`${it.name} has no Act`)]);
}
for (const [foe, check, act] of BOSS_MORE) {
  if (!foeOf.has(foe) || BOSSES.some((b) => b[0] === foe)) fail(`BOSS_MORE: ${foe} isn't a foe of its own`);
  if (!onMap(arena(foe))) fail(`BOSS_MORE: ${foe}'s arena isn't on the map`);
  BOSSES.push([foe, arena(foe), check, act]);
}
/* A boss that may come back, with no foe of its own (Albert's choice, 21-Oct-2026): the Skull Tyrant
   to Bone Bottom. Bonetown's «Boss Loader» loads bonetown_boss while skullKingKilled is false,
   skullKingWillInvade or skullKingInvaded is true and blackThreadWorld false; GameManager.TimePasses
   sets skullKingWillInvade (the wiki: a chance once the Blasted Steps, the Citadel or Sinner's Road
   is reached; never once Silk and Soul is taken). In the author's saves WillInvade is set first in
   Act 2 (game 1's NODELrestoreData12, its Steel Soul game's restoreData19, user4's restoreData14)
   and skullKingKilled only after it (game 1, from restoreData22). Each [id, of: the foe it is,
   scene, its check, Act, coming: the check that it's on its way]; BOSSES gets it as
   [id, scene, check, act, { of, coming, gone: 'act3' }]: outside the completionist's list, shown
   with a save only while it's coming or once beaten, gone in Act 3 if not beaten. */
const BOSS_BACK = [
  ['skull-tyrant-bone-bottom', 'skull-tyrant', 'bonetown_boss', ['flag', 'skullKingKilled'], 2, ['any', ['flag', 'skullKingWillInvade'], ['flag', 'skullKingInvaded']]],
];
for (const [id, of, scene, check, act, coming] of BOSS_BACK) {
  if (!foeOf.has(of) || foeOf.has(id) || BOSSES.some((b) => b[0] === id)) fail(`BOSS_BACK: ${id} isn't ${of}'s return`);
  const e = bookOf(of), rooms = ((e && SS.journalRooms[e.key]) || []).map(([sc]) => sc.toLowerCase());
  if (!rooms.includes(scene.toLowerCase()) || !onMap(scene)) fail(`BOSS_BACK: ${of}'s Journal entry isn't in ${scene}, or it isn't on the map`);
  BOSSES.push([id, scene, check, act, { of, coming, gone: 'act3' }]);
}

/* ── The 100%: each thing's room, by its ways ── */
const quests = Q.FROM;
const wishScene = (quest) => { const f = quests[quest]; return f ? (f.board && onMap(f.board) ? f.board : (f.npc || []).find(onMap)) || null : null; };
/* Where the game hands a wish's reward over when it ends the wish in person in another room (js/how.js
   way.by, tools/gen-how.js endBy: Shakra in Shadow_24, the Pinstress in Peak_07, Sherma in Ward_09;
   Albert's choice, 21-Oct-2026): that room, and the point of who ends it (kb/data/game/wishes.json ends). */
const ENDS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'wishes.json'), 'utf8')).ends || {};
const endScene = (quest) => ((ENDS[quest] || []).find(([s]) => onMap(s)) || [])[0] || null;
// The way each thing's room came from (key → a js/how.js way), for its point in the room (WHO below).
const WAY_OF = {};
function byWays(ways, found, key) {
  for (const w of ways || []) {
    let s = null;
    if (w.kind === 'found' || w.kind === 'craft') s = found();
    else if (w.kind === 'shop') s = w.vendor === 'shakra' ? 'Belltown' : personScene(w.vendor);   // Shakra: where she rests
    else if (w.kind === 'wish') s = found() || (w.by && endScene(w.quest)) || wishScene(w.quest);   // a reward lying in the world, where it lies (the Reserve Bind, in the Second Sentinel's arena); one handed over elsewhere, there
    else if (w.kind === 'boss') s = found() || arena(w.foe);   // what the boss opens the way to, where it lies (Conchcutter, past the Raging Conchfly)
    else if (['npc', 'challenge', 'fleas'].includes(w.kind)) s = personScene(w.npc);
    if (s && onMap(s)) { if (key) WAY_OF[key] = w; return s; }
  }
  return null;
}
const AT = { pieces: {}, tools: {}, crests: {}, skills: {}, arts: {} };
const put = (cat, id, scene, what) => { if (scene) { AT[cat][id] = scene; placed.push(what); } else unplaced.push(what); };
/* What Act 3 moves (Albert's, 18-Oct-2026): a piece or another collectible whose own object lies
   in another room once Act 3 begins, under that room's «Black Thread World», while the first one
   goes with its own room's «Normal World» or with what the save says. ALSO too (below): that room,
   the save check that says the game has it there now or had it there, and { kind: 'moved', act: 3, foe | wish }
   for its card (js/app-map.js: why it moved); its first room and point go by its own check. Read in
   the game's scenes (patch 1.0.30000), with the wiki (Mossberry, Memory Locket) and a sweep of every
   pickup pickups.json lists, by the world its scene puts it in (only these two move; the Cradle
   Map's machine and its Act 3 pickup are two extras already, Bone_18's locket is in both worlds):
   - Mossberry no. 3 (bonetownAspidBerryCollected): the Aknid that carries it, «Aspid Collector (3)»
     under Bonetown's Normal World, is in Bone_01b's Black Thread World in Act 3, with the same
     DeactivateIfPlayerdataTrue and its Mossberry Pickup's «PD Bool» the same flag. No bool says
     which room it was had in: had, it stays in Bonetown.
   - The Memory Locket of «Volatile Flintbeetles» (tools/completionist.js PIECE_FIX): Bone_10's own,
     there while the quest isn't done; its bool says it was had there.
   Each stops the run if its thing, its pickup there or the room's Act 3 side is gone (a patch). */
const MOVED = [
  { list: 'extra', kind: 'mossberry', own: ['flag', 'bonetownAspidBerryCollected'], item: 'Mossberry', scene: 'Bone_01b',
    there: ['all', ['flag', 'blackThreadWorld'], ['not', ['flag', 'bonetownAspidBerryCollected']]], more: { foe: 'NAME_ASPID_COLLECTOR' } },
  { list: 'piece', kind: 'memory-locket', own: ['quest', 'Rock Rollers'], item: 'Crest Socket Unlocker', scene: 'Bone_10',
    bool: 'Collectable Item Pickup Locket', more: { wish: 'Rock Rollers' } },
];
// Whether a check is that one, or takes it among others (['any', …]).
const takes = (c, own) => JSON.stringify(c) === JSON.stringify(own) || (c[0] === 'any' && c.slice(1).some((x) => JSON.stringify(x) === JSON.stringify(own)));
const movedOwn = (list, x) => (MOVED.find((m) => m.list === list && m.kind === x[0] && takes(x[2], m.own)) || {}).own;
// Pieces: the room the check names first (what lies there), then the ways.
const OLD_HEARTS = { CollectedHeartFlower: 'Flower Heart', CollectedHeartCoral: 'Coral Heart', CollectedHeartHunter: 'Hunter Heart',
  CollectedHeartClover: 'Clover Heart' };
CO.PIECES.forEach((p, i) => {
  const own = R.sceneOf(movedOwn('piece', p) || p[2]);
  // A piece sold with no counter of its own (js/shop.js SHOP gives it), from the vendor of the
  // earliest Act; one a wish gives (REWARDS), where the wish is taken.
  const seller = SH.SHOP.filter((x) => x.piece === i).sort((a, b) => (a.act || 0) - (b.act || 0)).find((x) => onMap(personScene(x.vendor)));
  const wish = Object.entries(SH.REWARDS).filter(([, r]) => [].concat(r).some((x) => x.piece === i)).map(([q]) => q).find((q) => onMap(wishScene(q)));
  const sold = seller && personScene(seller.vendor), reward = wish && wishScene(wish);
  const s = onMap(own) ? own
    : HAND_PIECE[p[2][1]] ? HAND_PIECE[p[2][1]]
      : OLD_HEARTS[p[2][1]] ? lying(OLD_HEARTS[p[2][1]])[0] || null
        : byWays(H.HOW.pieces[i], () => null, 'piece:' + i) || sold || reward || null;
  if (s && !WAY_OF['piece:' + i] && s === sold) WAY_OF['piece:' + i] = { kind: 'shop', vendor: seller.vendor };
  else if (s && !WAY_OF['piece:' + i] && s === reward) WAY_OF['piece:' + i] = { kind: 'wish', quest: wish };
  put('pieces', i, s, `piece ${i} ${p[0]} ${JSON.stringify(p[2])}`);
});
for (const ids of CO.COUNTED) {
  const id = ids[0], hand = HAND.tools[id];
  const s = hand ? chosen(hand[1], given(hand[0]), 'tool ' + id)
    : byWays(H.HOW.tools[id], () => ids.flatMap((x) => CO.TOOLS[x]).map((n) => lying(n)[0]).find(Boolean) || null, 'tools:' + id);
  put('tools', id, s, 'tool ' + id);
}
/* The six Tools outside the 100% (js/collectibles.js TOOLS, none a COUNTED group's first: four
   Tools' upgrades, and two a wish lends and takes back): where each lies, else by hand. */
const FIRST_TOOL = new Set(CO.COUNTED.map((ids) => ids[0]));
const OTHER_TOOLS = Object.keys(CO.TOOLS).filter((id) => !FIRST_TOOL.has(id));
if (OTHER_TOOLS.length !== 6) fail(`${OTHER_TOOLS.length} Tools outside the 100%, not 6: js/collectibles.js TOOLS or COUNTED changed`);
// The Moss Druid trades Druid's Eyes for Mossberries; Zylotol lends the Needle Phial at either of
// his wishes (hollowknight.wiki, Needle Phial), so it's where those are taken.
const OTHER_HAND = { 'druids-eyes': ['Mosscreep Tool 2', 'mosstown_02c'] };
const OTHER_WISH = { 'needle-phial': 'Extractor Blue' };
for (const id of OTHER_TOOLS) {
  const hand = OTHER_HAND[id];
  const s = hand ? chosen(hand[1], given(hand[0]), 'tool ' + id)
    : OTHER_WISH[id] ? wishScene(OTHER_WISH[id]) : CO.TOOLS[id].map((n) => lying(n)[0]).find(Boolean) || null;
  if (OTHER_WISH[id]) WAY_OF['tools:' + id] = { kind: 'wish', quest: OTHER_WISH[id] };
  put('tools', id, s, 'tool ' + id);
}
/* A Tool sold that lies in another room once its seller is gone (its ways a shop and 'found', the
   pickup in a room other than the vendor's): ALSO, that room and the save check that says the
   game has it there, its 'found' way's when (tools/gen-how.js WHEN, read in the game's scenes:
   the Curveclaw in Ant_21 once the Mottled Skarr is dead, the Weighted Belt by Mort's corpse).
   One with no when stops the run: its scene is read again. */
const ALSO = {};
{
  const room = (s) => (R.roomOf(s) || {}).scene;
  for (const ids of CO.COUNTED) {
    const id = ids[0], ways = H.HOW.tools[id] || [], scene = AT.tools[id];
    if (!ways.some((w) => w.kind === 'shop') || !ways.some((w) => w.kind === 'found')) continue;
    const apart = [...new Set(CO.TOOLS[id].flatMap(lying))].filter((s) => room(s) !== room(scene));
    if (!apart.length) continue;
    if (apart.length > 1) fail(`tools ${id} lies in ${apart.join(', ')} apart from its seller: choose one`);
    const when = ways.find((w) => w.kind === 'found').when;
    ALSO['tools:' + id] = [apart[0], when || fail(`tools ${id} lies in ${apart[0]} once its seller is gone: read its scene for the check that says so (tools/gen-how.js WHEN)`)];
  }
  /* A thing a vendor sells only in Act 3 (js/shop.js act 3), had elsewhere before: ALSO too, that
     vendor's room, the check blackThreadWorld (the save's Act 3) and the way, { kind: 'shop',
     vendor, price, act: 3, from }, from who had it before. Grindle's, in the Blasted Steps: Pebb's
     Mask Shard, Craftmetal and Magnetite Brooch, Mort's Memory Locket and Tool Pouch, Lumble's
     Magnetite Dice (his Simple Key has no mark: the sold keys have none). Read in the game's scenes
     (18-Oct-2026): Bonetown's Bonechurch_Shop (Pebb), Bone_East_10_Room's Pilgrims Rest Shop (Mort)
     and Coral_33's Dice Game (Lumble, his corpse too) are under each room's «Normal World», which
     its «Black Thread States» (TestGameObjectActivator blackThreadWorld) switches off: in Act 3
     only Grindle has them. One whose earlier source isn't among those stops the run: its scene is
     read again (GONE_ACT3). */
  const GONE_ACT3 = new Set(['pebb', 'mort', 'lumble']);
  for (const x of SH.SHOP) {
    if (x.act !== 3 || !(x.tool || x.piece != null)) continue;
    const key = x.tool ? 'tools:' + x.tool : 'piece:' + x.piece, scene = x.tool ? AT.tools[x.tool] : AT.pieces[x.piece];
    const there = VENDORS[x.vendor] && VENDORS[x.vendor][0];
    if (!scene || !there || room(scene) === room(there)) continue;
    const w = WAY_OF[key] || {}, from = w.vendor || w.npc;
    if (!GONE_ACT3.has(from)) fail(`${key}: ${x.vendor} sells it in Act 3, and ${from || 'nothing'} had it in ${scene} before: is that one gone in Act 3? (GONE_ACT3)`);
    if (ALSO[key]) fail(`${key} has two other rooms (${ALSO[key][0]}, ${there}): ALSO holds one`);
    ALSO[key] = [there, ['flag', 'blackThreadWorld'], { kind: 'shop', vendor: x.vendor, price: x.price, act: 3, from }];
  }
}
// The key of a thing's mark in its other room (ALSO): '<key>:found', or '<key>:<vendor>' for a shop's.
const alsoKey = (key, also) => key + ':' + (also[2] && also[2].kind === 'shop' ? also[2].vendor : 'found');
for (const cat of ['crests', 'skills', 'arts']) {
  for (const id of Object.keys(CO.WHERE[cat])) {
    const hand = HAND[cat][id];
    const from = hand ? (cat === 'arts' ? (P.fields[hand[0]] || []).map(([s]) => s) : given(hand[0])) : [];
    const s = hand ? chosen(hand[1], from, cat + ' ' + id) : byWays(H.HOW[cat][id], () => null, cat + ':' + id);
    put(cat, id, s, cat + ' ' + id);
  }
}
// The abilities outside the 100% (js/data.js ARTS the completionist doesn't list), by hand, with
// their Act (AT.act: js/collectibles.js WHERE has none for them).
AT.act = {};
for (const a of D.ARTS) {
  if (CO.WHERE.arts[a.id]) continue;
  const hand = HAND.arts[a.id] || fail(`ability ${a.id} outside the 100% has no room in HAND.arts`);
  put('arts', a.id, chosen(hand[1], (P.fields[hand[0]] || []).map(([sc]) => sc), 'arts ' + a.id), 'arts ' + a.id);
  AT.act['arts:' + a.id] = hand[2];
}
AT.everbloom = byWays(H.HOW.everbloom, () => null, 'everbloom') || EVERBLOOM;
(AT.everbloom ? placed : unplaced).push('everbloom');

/* ── What doesn't count: the completionist's extras ── */
const RELIC_KIND = { 'Bone Scrolls': 'bone-scroll', 'Weaver Effigies': 'weaver-effigy', 'Choral Commandments': 'choral-commandment',
  'Rune Harps': 'rune-harp', 'Psalm Cylinders': 'psalm-cylinder', 'Arcane Egg': 'arcane-egg' };
const CACHE_KIND = { 'Rosary Caches': 'rosary-cache', 'Shell Shard Caches': 'shard-cache', 'Breakable Walls': 'wall' };
const SPAWN_KIND = { Rhinogrunds: 'NAME_RHINO', 'Covetous Pilgrims': 'NAME_ROSARY_PILGRIM', Shardillards: 'NAME_SHELL_FOSSIL_MIMIC',
  'Void Masses': 'NAME_BLACK_THREAD_CORE' };
const RELIC_LAYERS = new Set(Object.values(RELIC_KIND));
const EXTRAS = [];
const roomOfCheck = (c) => {
  const s = R.sceneOf(c);
  if (onMap(s)) return s;
  if (c[0] === 'flag' && HAND_EXTRA[c[1]]) return HAND_EXTRA[c[1]];
  if (c[0] === 'relic' || c[0] === 'memento') {
    const hand = RELIC_ROOM[c[1]], all = given(c[1]);
    if (hand && all.length && !all.includes(hand.toLowerCase())) fail(`${c[1]}: RELIC_ROOM's ${hand} isn't among the game's scenes for it (${all.join(', ')})`);
    if (hand) return hand;
    const where = lying(c[1]).length ? lying(c[1]) : given(c[1]).filter(onMap);
    if (where.length > 1) fail(`${c[1]} is in ${where.join(', ')}: choose its room in RELIC_ROOM`);
    return where[0] || null;
  }
  if (c[0] === 'any') for (const x of c.slice(1)) { const r = roomOfCheck(x); if (r) return r; }
  return null;
};
/* A cache's int as the game keeps it (pickups.json caches, from its scenes): a shell shard cache's
   or an ant rosary string's hits left (BreakableHolder: 0 once broken), a rosary cache's state
   (-1 untouched, a step up each hit; emptied from its emptied step to its last). The completionist,
   whose caches are still a work in progress, gives every one -1: an untouched rosary cache, and
   a value a BreakableHolder never holds. Done is any of its emptied values. */
const CACHE = new Map((P.caches || []).map(([s, id, comp, from, to]) => [s + '\u0000' + id, { comp, from, to }]));
/* The completionist's rosary caches whose int isn't a cache's (read in the game's scenes,
   12-Oct-2026): the Covetous Pilgrims' (Rosary Pilgrim, an enemy whose int is the rosaries it
   carries, the same once it's beaten) are left out, as the same list has each by the bool its
   defeat sets. The Underworks' Hero Treadmill (Under_03d) isn't a cache but a wheel that pays as
   Hornet runs it: its int is the needle's FSM's Value, one up each time the needle tops out and
   spits; while Value is at most Max Payout (50) a spit pays (always the visit's first, then five
   in six), past it it fails (unless it's the visit's first). So it's spent at 50: the completionist's
   -1 is a value it never holds (0 on every save). */
const NOT_CACHE = { 'Rosary Pilgrim': 'out', 'Hero Treadmill Rosaries Paid': ['int', 'Under_03d', 'Hero Treadmill Rosaries Paid', 50, 'min'] };
const cacheCheck = (c) => {
  const x = CACHE.get(c[1] + '\u0000' + c[2]);
  if (!x) return NOT_CACHE[c[2]] ? (NOT_CACHE[c[2]] === 'out' ? null : NOT_CACHE[c[2]]) : fail(`${c[1]} ${c[2]}: no cache of that name in pickups.json`);
  const at = [];
  for (let v = x.from; v <= x.to; v++) at.push(['int', c[1], c[2], v]);
  return at.length === 1 ? at[0] : ['any', ...at];
};
/* A thing whose completionist check stops holding once it's had (placed where that check says):
   Bone_East_17b's breakable wall is gone once the Savage Beastfly wish is taken: a
   TestGameObjectActivator on it turns it off while Beastfly Hunt IsAccepted (Assembly-CSharp
   1.0.30000; IsAccepted stays true once it's done), and its bool, broken or not, no longer says
   (false in 40 of the author's saves past the wish). */
const CHECK_OF = {
  'Breakable Wall (Bone_East_17b)': ['any', ['bool', 'Bone_East_17b', 'Breakable Wall'], ['accepted', 'Beastfly Hunt']],
};
/* The completionist lists some things twice: twelve breakable walls (one of them three times) by the
   same bool in the same scene, one wall at one point. Each goes in once (design/03-redesign.md,
   step 6, the switches' contents, 8 A). */
const EXTRA_SEEN = new Set();
/* An extra whose Act the completionist has wrong (the Map's Acts, checked one by one on
   18-Oct-2026), by its name there: the first Act it can be had in. The Slab's Weaver Effigy lies
   below the First Sinner's cell, behind the door the Key of Apostate opens (wiki Weaver Effigy), and
   that key is the Putrified Ducts' (wiki Slab Keys; every one of the author's saves that entered
   Slab_12 holds HasSlabKeyC): Act 2, not 1. Whiteward's second Choral Commandment takes the Silk Soar
   or a precise jump with the Faydown Cloak (wiki Choral Commandment), Act 2's: not Act 3 only. The
   run stops on one the completionist already agrees with, or no longer names. */
const EXTRA_ACT = { 'Weaver Effigy · The Slab': 2, 'Choral Commandment · Whiteward (#2)': 2 };
const EXTRA_ACT_USED = new Set();
const extra = (kind, it, name) => {
  let c = C.check(it.parsingInfo, fail);
  if ((kind === 'rosary-cache' || kind === 'shard-cache') && c[0] === 'int' && !(c = cacheCheck(c))) return;
  const sold = kind === 'bellhome' && name && SH.SHOP.find((x) => x.vendor === FURNISHER && x.name === name.key);
  const s = sold ? VENDORS[FURNISHER][0] : kind === 'bellhome' ? BELLHOME : roomOfCheck(c);
  if (!s || !onMap(s)) { unplaced.push(`${kind} ${it.name}`); return; }
  if (CHECK_OF[it.name]) c = CHECK_OF[it.name];
  if (neverHad(c)) { leftOut.push(`${kind} ${s} ${it.name}`); return; }
  // A hidden corner's cover the completionist lists as a wall (Shellwood_11's): among the corners already.
  if (kind === 'wall' && c[0] === 'bool' && /^Remasker/.test(c[2])) { leftOut.push(`${kind} ${s} ${c[2]}`); return; }
  const seen = JSON.stringify([kind, c, s.toLowerCase()]);
  if (EXTRA_SEEN.has(seen)) return;
  EXTRA_SEEN.add(seen);
  /* A "cache" that is an item lying in its room (Coral_36's Beast Shard: a CollectableItemPickup,
     pickups.json lying) goes in the rosaries' or shards' layer, by its own bool, in its place in
     the list (js/map-fixes.js keys by it). */
  const purse = /-cache$/.test(kind) && c[0] === 'bool' && lyingPurse(c);
  if (purse) { EXTRAS.push([purse[2] === 'rosaries' ? 'rosaries' : 'shards', null, c, s, purse[3].name, { item: purse[0] }]); return; }
  const held = /-cache$/.test(kind) && heldItem(c);
  if (held) { HELD.push([held, s, it.name]); return; }
  if (EXTRA_ACT[it.name] !== undefined) {
    if (EXTRA_ACT[it.name] === it.whichAct) fail(`EXTRA_ACT: the completionist gives ${it.name} Act ${it.whichAct} already: the fix goes`);
    EXTRA_ACT_USED.add(it.name);
  }
  EXTRAS.push([kind, EXTRA_ACT[it.name] || it.whichAct || 0, c, s, name, ...(sold ? [{ vendor: FURNISHER, price: sold.price }] : [])]);
};
/* A "cache" that only holds an item isn't one: the four ant_item_strings the completionist files
   among the rosary caches (Ant_04_left, Ant_21, Bone_East_18b, Bone_East_24) pay nothing (read in
   the game's scenes, 18-Oct-2026: a BreakableHolder with no holdingGameObjects, where the ant_rosary
   _strings beside them hold rosaries), nor does Dock_03's City Shard Chest among the shell shard
   caches (its Chest Control's Shards and Geo counts are 0, where Bone_19's Bone Chest has 8 and
   20); each only lets fall the item it keeps, which lies on its own point (pickups.json objects and
   lying). That item has its own mark where it lies (a Rosary Necklace among the rosaries, the Ant
   Trapper's item among the wishes', the Craftmetal among the 100%'s, the Curveclaw among the
   Tools: ALSO, below), so the holder is left out, not drawn twice on two layers.
   The item on a cache's point → its save name, else null. */
const HELD = [];
function heldItem(c) {
  if (!['bool', 'int'].includes(c[0])) return null;
  const o = (P.objects[c[1].toLowerCase()] || {})[c[2]];
  if (!o) return null;
  for (const [save, at] of Object.entries(P.lying || {})) {
    if (at.some(([sc, , x, y]) => sc.toLowerCase() === c[1].toLowerCase() && Math.abs(x - o[0]) < 0.1 && Math.abs(y - o[1]) < 0.1)) return save;
  }
  return null;
}
// A sceneData bool → [item id, save name, 'rosaries' or 'shards', the item] if it's a PURSE pickup lying there.
function lyingPurse(c) {
  for (const [id, save, cur] of CO.PURSE) {
    if (((P.lying || {})[save] || []).some(([sc, bid]) => sc.toLowerCase() === c[1].toLowerCase() && bid === c[2])) {
      return [id, save, cur, D.ITEMS.find((x) => x.id === id) || fail(`no item ${id}`)];
    }
  }
  return null;
}
/* The Sacred Cylinder (Librarian Melody Cylinder) is a relic of its own, not one of the five Psalm
   Cylinders: it lies in library_10 and Cardinius takes it to play the Vaultkeeper's Melody (js/how.js,
   the melody's way). Its name and icon are the game's (INV_NAME_R_PSALM_CYL_MELODY; collectableitems.bundle,
   «R Librarian Melody Cylinder» typeIcon), and more.melody is the melody it leads to (CO.PIECES), so
   each card points at the other. */
const SACRED = 'Librarian Melody Cylinder';
for (const sec of C.sections('relics.ts')) for (const it of sec.items) {
  extra(RELIC_KIND[sec.name] || fail(`relic kind ${sec.name}`), it, it.parsingInfo.internalId === SACRED ? N.text('INV_NAME_R_PSALM_CYL_MELODY') : undefined);
}
{
  const x = EXTRAS.find((y) => y[2][0] === 'relic' && y[2][1] === SACRED) || fail(`no relic ${SACRED} in relics.ts`);
  const melody = CO.PIECES.findIndex((p) => p[0] === 'melody' && p[2][1] === 'HasMelodyLibrarian');
  if (melody < 0) fail('no melody checked by HasMelodyLibrarian');
  x[5] = { ...(x[5] || {}), icon: 'hornet_icon_0000_r_psalm_cylinder_white', melody };
}
for (const it of C.load('mossberries.ts')) extra('mossberry', it);
for (const it of C.load('silkeaters.ts')) extra('silkeater', it);
/* The Heart Memento isn't found anywhere: it's whichever of the four Old Hearts The Old Hearts
   doesn't take, so it has no room and no mark of its own (the Old Hearts' marks are where they lie;
   design/03-redesign.md, step 6, the switches' contents, 11 A). */
for (const it of C.load('mementos.ts')) if (it.name !== 'Heart Memento') extra('memento', it, N.gameName(it.name) || undefined);
for (const it of C.load('bellhome.ts')) extra('bellhome', it, N.gameName(it.name) || { es: it.name, en: it.name, key: undefined });
for (const sec of C.sections('uniqueSpawns.ts')) for (const it of sec.items) extra('spawn', it, N.text(SPAWN_KIND[sec.name] || fail(`spawn kind ${sec.name}`)));
for (const sec of C.sections('cachesAndSecrets.ts')) for (const it of sec.items) extra(CACHE_KIND[sec.name] || fail(`cache kind ${sec.name}`), it);
for (const n of Object.keys(EXTRA_ACT)) if (!EXTRA_ACT_USED.has(n)) fail(`EXTRA_ACT: the completionist has no ${n} any more`);

/* What opens a way and stays open (pickups.json doors, from the game's scenes): levers and
   pressure plates, gates, doors a key opens, shortcuts and silk walls, each by the bool the save
   keeps once it's opened, after the completionist's (whose order js/map-fixes.js keys by). One
   already there under the same check (a one-way wall among the breakable walls) isn't twice. One
   whose bool the game never sets goes by its playerData flag instead (PD_WAYS, below): Song_27's
   lever (unset in all 44 of the author's saves that keep it, read on 12-Oct-2026; song_27_opened
   in 25). Left out (kb/data/game/gating.json): what the game never switches on (neverHad:
   Clover_04b's two gates, worked by a pressure plate nothing switches on), and a gate a battle
   shuts and opens again (a BattleScene's gates, a "BG Control" FSM's), which isn't a way that
   stays open. Bone_12's two cell doors, struck open with no key (pickups.json doors breakable), go
   among the breakable walls ('wall'). */
const DOOR_KINDS = ['lever', 'plate', 'gate', 'lock', 'shortcut', 'silkwall', 'breakable'];
const MARK_KIND = { breakable: 'wall' };
/* Three doors filed as doors a key opens until 16-Oct-2026 (design/03-redesign.md, step 6, the
   leftovers, 1 A and 3 A): Slab_16's jail gate (a Gate struck open from above) and Bone_12's two cell
   doors. A slot kept before has them under that kind (more.wasKind, js/savefile.js). */
const KIND_WAS = new Set(['slab_16|jail gate door - persistent', 'bone_12|jail_door (1)', 'bone_12|jail_door (2)']);
// What opens a way: the doors and the breakable walls (the save checks' rules, below, are for these).
const WAY_KINDS = new Set([...DOOR_KINDS, 'wall']);
const DOOR_BY_FLAG = new Set(['song_27/song_lever_side']);
/* A way whose object is only the holder of its parts, at its scene's origin (the room's corner): the
   part that stands for it, its point in the scene (read on 12-Dec-2026). Bay_Island_Test's «Chime
   Sequence»: the spyglass its four chimes raise. Any other at its origin stops the run (below). */
const HOLDER = { 'Bay_Island_Test/Chime Sequence': [739.48, 13.74] };
const SCENE_AT = new Map();
{
  const doors = P.doors || fail('pickups.json has no doors: run tools/extract-pickups.py again');
  const had = new Set(EXTRAS.map((x) => JSON.stringify(x[2]).toLowerCase()));
  /* A gate a key opens is that key's lock (gating.json receptacles, below), not a gate too: the
     Scourer's Fort's bay_simple_key_gate, the two on one point until 12-Dec-2026. */
  const keyed = new Set((GATING.receptacles || []).filter((r) => r[2]).map((r) => `${r[0]}/${r[2]}`.toLowerCase()));
  for (const kind of DOOR_KINDS) {
    for (const [scene, id, x, y] of doors[kind] || fail(`pickups.json has no ${kind}`)) {
      const c = ['bool', scene, id], k = JSON.stringify(c).toLowerCase();
      if (had.has(k) || DOOR_BY_FLAG.has(`${scene}/${id}`.toLowerCase()) || (kind === 'gate' && keyed.has(`${scene}/${id}`.toLowerCase()))) continue;
      if (!onMap(scene)) { unplaced.push(`${kind} ${scene} ${id}`); continue; }
      if (neverHad(c) || gateOf(scene, id).battle) { leftOut.push(`${kind} ${scene} ${id}`); continue; }
      had.add(k);
      if (typeof x === 'number') SCENE_AT.set(EXTRAS.length, HOLDER[`${scene}/${id}`] || [x, y]);
      EXTRAS.push([MARK_KIND[kind] || kind, 0, c, scene, ...(KIND_WAS.has(`${scene}|${id}`.toLowerCase()) ? [null, { wasKind: 'lock' }] : [])]);
    }
  }
  const kept = EXTRAS.filter((x) => x[5] && x[5].wasKind).length;
  if (kept !== KIND_WAS.size) fail(`KIND_WAS names ${KIND_WAS.size} doors, ${kept} are marks: it needs reading again`);
}

/* How each of Sea of Sorrow's islands is reached, for its stop's card and its area's: the Boatbug's
   fare (js/shop.js BOAT, by the island's name; she doesn't go to the Pillars, the Drowned Depths or
   Hatchery Rock), and, read in the game's scenes on 12-Dec-2026 (each Telescope Control's Island
   Event: REEF in Bay_Island_Twins, BLUE in Bay_Island_Clam, FORT in Bay_Island_Test behind its four
   chimes, MANSION in Bay_Fort_15), the island whose spyglass finds it. The Dauntilus is boarded from
   Hatchery Rock (Bay_Armada), a stop with no room on the map. */
const SPYGLASS = { BAY_LOCATION_REEF: 'BAY_LOCATION_TWINS', BAY_LOCATION_BLUEISLAND: 'BAY_LOCATION_CLAM', BAY_LOCATION_FORT: 'BAY_LOCATION_REEF', BAY_LOCATION_MANSION: 'BAY_LOCATION_FORT' };
const SEA = {};
for (const x of SH.BOAT) SEA[x.name] = { price: x.price, ...(SPYGLASS[x.name] ? { spy: SPYGLASS[x.name] } : {}), ...(CO.AREAS[x.name] ? {} : { name: N.text(x.name) }) };
for (const id of Object.keys(SPYGLASS)) if (!SEA[id]) fail(`SPYGLASS: the Boatbug doesn't go to ${id} any more (js/shop.js BOAT)`);
SEA.AREA_PIRATE_FLAGSHIP = { from: N.text('BAY_LOCATION_ARMADA') };

/* The area maps, after the doors: each of the 34 Has<Area>Map flags (MAPS) where it's had. Shakra
   sells 14 (js/shop.js SHOP: its price, the game's name for it), each marked at her spot in that
   map's area whose scripts set a SeenMapper<Area> flag (her stock opens with them; Shellwood_01's
   and Greymoor_08's set none); the Mosslands have no spot of hers, and their map is sold from the
   start: where she's first met, in the Marrow (MAP_SHAKRA). Squill sells two in her shop (Pharloom
   Bay's and the Undersea's, marked there). The other 18 are had in a room
   (pickups.json maps: a fake collectable that sets the flag, its words the name the game shows on
   getting it), marked where the game gives it: a map lying there or on a sign
   (CollectableItemPickup: found), or a Citadel map machine (its FSM), which sells it (js/shop.js
   MACHINES: its price; read on 18-Oct-2026). The Choral Chambers' are two machines, a mark each.
   A map the game lays in a room only in Act 3 (its pickup under the room's Black Thread World,
   gating.json world 'act3') is that spot's Act, 3, and its other spots are the ones before it,
   gone once Act 3 begins (MAP_BEFORE_ACT3: their Act). The Cradle's: its machine in Cradle_02,
   sold in Act 2 (the wiki's Map and Quill: «Obtained from a map machine in Act 2»), then found
   free in Tube_Hub, by the broken machine (map_and_junk) of its Act 3 collapse (read on
   18-Oct-2026): Act 3 swaps Cradle_01 and Cradle_03, Cradle_02's only ways in, for their
   _Destroyed scenes, which have no door to it, and roofs Tube_Hub's way up to them over. Each
   ['map', act, ['flag', Has<Area>Map], scene, name, { shop: the vendor, price } or { machine: true,
   price } or { found: true }, and { gone: 'act3' } for one before an Act 3 spot]; act null but
   for those. */
const MAP_SHAKRA = { MossGrotto: 'bone_04' };
const MAP_BEFORE_ACT3 = { HasCradleMap: 2 };
/* A map's pickup copied into a scene whose rooms don't reach it: the Dauntilus Map's (252.7, 116.5 in
   all three) is Bay_Ship_01's, on its deck (y 103 to 130); Bay_Ship_06's rooms are at 70 to 90 and
   Bay_Ship_08's end at 182 across (read on 12-Dec-2026). */
const MAP_STRAY = { BayGalleonMap: ['bay_ship_06', 'bay_ship_08'] };
const LATE_XY = new Map();   // an extra's index → its point on the map, worked out with the rest (XY below)
{
  const lower = (x) => String(x).toLowerCase();
  const seen = new Set(Object.entries(P.fields).filter(([f]) => f.startsWith('SeenMapper')).flatMap(([, at]) => at.map(([sc]) => lower(sc))));
  // One that lies nowhere (the Drowned Depths' first, «Kelp Forest Map») isn't had.
  const found = new Map(Object.entries(P.maps || fail('pickups.json has no maps: run tools/extract-pickups.py again'))
    .filter(([item]) => given(item).length).map(([item, [flag, key]]) => [flag, { item, key }]));
  for (const [item, rooms] of Object.entries(MAP_STRAY)) for (const sc of rooms) if (!given(item).includes(sc)) fail(`MAP_STRAY: ${item} isn't in ${sc} any more`);
  const shakraAt = (scene) => entryAt([...(P.npcs['Mapper NPC'] || []), ...(P.npcs['Mapper Sit NPC'] || [])], scene);
  for (const [area, region] of Object.entries(MAPS)) {
    const flag = 'Has' + area + 'Map', sold = SH.SHOP.find((x) => x.flag === flag), f = found.get(flag);
    if (!!sold === !!f) fail(`${flag} is ${sold ? 'both sold and found' : 'neither sold nor found'}: MAPS needs reading again`);
    if (sold && sold.vendor !== 'shakra') {
      // Squill's two, at her shop.
      const scene = VENDORS[sold.vendor][0];
      EXTRAS.push(['map', null, ['flag', flag], scene, N.text(sold.name), { shop: sold.vendor, price: sold.price }]);
    } else if (sold) {
      const spots = VENDORS.shakra.filter((sc) => R.areaOf(sc) === region && seen.has(lower(sc)));
      const scene = spots[0] || (MAP_SHAKRA[area] && VENDORS.shakra.includes(MAP_SHAKRA[area]) ? MAP_SHAKRA[area] : fail(`no spot of Shakra's sells ${flag}`));
      LATE_XY.set(EXTRAS.length, () => shakraAt(scene));
      EXTRAS.push(['map', null, ['flag', flag], scene, N.text(sold.name), { shop: 'shakra', price: sold.price }]);
    } else {
      const scenes = given(f.item).filter((sc) => onMap(sc) && !(MAP_STRAY[f.item] || []).includes(sc));
      if (!scenes.length) fail(`${f.item} (${flag}) is had in no room on the map`);
      const at = (scene) => P.items[f.item].at.filter(([sc]) => sc === scene);
      // Only in Act 3: every pickup of it in that room under its Black Thread World.
      const act3 = new Set(scenes.filter((sc) => at(sc).every(([, comp, obj]) => comp === 'CollectableItemPickup' && gateOf(sc, obj).world === 'act3')));
      if (act3.size && !MAP_BEFORE_ACT3[flag]) fail(`${f.item} lies in ${[...act3].join(', ')} only in Act 3: MAP_BEFORE_ACT3 needs its other spots' Act`);
      if (!act3.size && MAP_BEFORE_ACT3[flag]) fail(`${f.item} has no Act 3 spot any more: MAP_BEFORE_ACT3 needs reading again`);
      for (const scene of scenes) {
        const how = at(scene).some(([, comp]) => comp === 'PlayMakerFSM')
          ? { machine: true, price: (SH.MACHINES.find((m) => m.item === f.item && m.scene === scene) || fail(`${f.item} is given by an FSM in ${scene} that is no map machine of js/shop.js`)).price }
          : { found: true };
        const act = act3.size ? (act3.has(scene) ? 3 : MAP_BEFORE_ACT3[flag]) : null;
        if (act3.size && !act3.has(scene)) how.gone = 'act3';
        LATE_XY.set(EXTRAS.length, () => entryAt((P.items[f.item] || {}).at, scene));
        EXTRAS.push(['map', act, ['flag', flag], scene, N.text(f.key || fail(`${f.item} has no words`)), how]);
      }
    }
  }
}
/* The rosaries and shell shards lying in a room (js/collectibles.js PURSE: strings, necklaces, Shard
   Bundles, Great Shards, Pristine Cores), after the maps: each pickup that keeps a bool of its own
   (pickups.json lying), by it. Each ['rosaries' or 'shards', null, ['bool', Scene, id], scene, the
   item's name, { item: its id }]. The Flea Games' prizes (Aqueduct_05_festival's "… Reward <n>")
   are a prize, not a thing lying, and the save keeps them under Aqueduct_05 (the author's): left out. */
const PRIZE = / Reward \d+$/;
/* The gauntlet whose arena drops a pickup (gating.json inside: the pickup sits in the arena's object,
   which switches it on once won; the arena by pickups.json battles, as its mark is placed below):
   Cog_07's Pristine Core is the Cogwork Core's third (design/03-redesign.md, step 6, the leftovers,
   2 A). Its card says so. */
function arenaDropping(scene, id) {
  const inside = gateOf(scene, id).inside;
  if (!inside) return null;
  const flat = (c) => (c[0] === 'any' || c[0] === 'all' ? c.slice(1).flatMap(flat) : [c]);
  const all = P.battles[scene.toLowerCase()] || [];
  const arena = all.find((b) => b[0] === inside);
  if (!arena) return null;
  const g = SS.gauntlets.GAUNTLETS.filter((x) => x.scene.toLowerCase() === scene.toLowerCase()
    && flat(x.done).some((c) => (c[0] === 'bool' && c[2] === arena[0]) || (c[0] === 'flag' && c[1] === arena[3])));
  if (g.length > 1) fail(`${scene} ${id}: ${g.length} gauntlets drop it`);
  return g.length ? g[0].id : null;
}
{
  const had = new Set(EXTRAS.map((x) => JSON.stringify(x[2]).toLowerCase()));
  for (const [id, save, cur] of CO.PURSE) {
    if (id === 'pearl-cluster') continue;   // Sea of Sorrow's, after the rest (SEA_EXTRAS)
    const item = D.ITEMS.find((x) => x.id === id) || fail(`no item ${id}`);
    for (const [scene, bid, x, y] of (P.lying || fail('pickups.json has no lying: run tools/extract-pickups.py again'))[save] || []) {
      const c = ['bool', scene, bid], k = JSON.stringify(c).toLowerCase();
      if (had.has(k) || PRIZE.test(bid)) continue;
      if (!onMap(scene)) { unplaced.push(`${id} ${scene} ${bid}`); continue; }
      if (neverHad(c)) { leftOut.push(`${id} ${scene} ${bid}`); continue; }
      had.add(k);
      if (typeof x === 'number') SCENE_AT.set(EXTRAS.length, [x, y]);
      const fight = arenaDropping(scene, bid);
      EXTRAS.push([cur === 'rosaries' ? 'rosaries' : 'shards', null, c, scene, item.name, fight ? { item: id, fight } : { item: id }]);
    }
  }
}

/* What opens a way that the save keeps in playerData rather than in sceneData (pickups.json pd,
   tools/extract-pickups.py PD_WAYS; read against all of the author's saves, 11-Oct-2026), after the
   rosaries and shards, in the Passages layers: each flag by hand → [kind, scene, the object that
   carries it there], the lever (Lever_tk2d, Lever, the Cogwork Core's cog_lever), the pressure
   plate, the gate, the Bellhome's door (the lock its key opens: its old mark goes), the wall or
   one-way way. Each [kind, null, ['flag', field], scene]; one whose object also keeps a bool of its
   own is among the doors or breakable walls already, by it, and isn't twice. Left out: slab_05_gateOpen and
   slab_17_openedGateLeft, the Slab's locks the doors already have by their bools. */
const PD_WAYS = {
  openedCitadelSpaLeft: ['lever', 'song_10', 'Song_lever_side'], openedCitadelSpaRight: ['lever', 'song_10', 'Pipe_Cog_Lever'],
  greatBoneGateOpened: ['lever', 'bone_01', 'Bone Lever'], bone01shortcutPlat: ['lever', 'bone_04', 'Song_lever_side'],
  mosstown01_shortcut: ['lever', 'mosstown_01', 'Bone Lever'], bone03_openedTrapdoor: ['lever', 'bone_03', 'Song_lever_side'],
  openedGeyserShaft: ['lever', 'bone_east_11', 'Song_lever_side'], docks_02_shortcut_right: ['lever', 'dock_02b', 'Song_lever_side'],
  rhinoChurchUnlocked: ['lever', 'bone_east_10_church', 'Song_lever_side'], droppedFloorBreakerPlat: ['lever', 'under_02', 'Song_lever_side (3)'],
  libraryRoofShortcut: ['lever', 'library_09', 'Song_lever_side'], song_27_opened: ['lever', 'song_27', 'Song_lever_side'],
  bankOpened: ['lever', 'hang_06_bank', 'Song_lever_side'], openedDust05Gate: ['lever', 'dust_05', 'greymoor_lever_simple'],
  opened_cog_06_door: ['lever', 'cog_06', 'cog_lever'], cog7_gateOpened: ['lever', 'cog_07', 'cog_lever'],
  // The Seaswimmer's, in Gamorga's basement (Sea of Sorrow).
  UnlockedBaySubmersible: ['lever', 'bay_island_basement_03', 'bay_lever'],
  // The brig's lock in Scourer's Fort, by its key (the fourth, by its save name): it frees the Boatbug.
  BoatbugReturned: ['lock', 'bay_fort_11', 'Bay Fort Lock', 'Fort Cell Key'],
  BonePlazaOpened: ['plate', 'bone_11b', 'Plate'],
  openedTallGeyser: ['gate', 'bone_east_07', 'Song Trapdoor'], bonegraveOpen: ['gate', 'bonegrave', 'bone_gate_02004'],
  laceTowerDoorOpened: ['gate', 'song_tower_01', 'song_tower_right_gate'], wardBossHatchOpened: ['gate', 'ward_02', 'Pipe_Vent_Hatch'],
  BelltownHouseUnlocked: ['lock', 'belltown', 'Door Lock'],
  boneEast07_openedMidRoof: ['shortcut', 'bone_east_07', 'explode_wall (7) - boneEast07_openedMidRoof'],
  openedDocksBackEntrance: ['shortcut', 'dock_03b', 'Breakable Wall'], explodeWallMosstown3: ['shortcut', 'mosstown_03', 'explode_wall'],
  Bone_East_04b_ExplodeWall: ['shortcut', 'bone_east_04b', 'explode_wall'], explodeWallBoneEast18c: ['shortcut', 'bone_east_18c', 'explode_wall'],
  crawl03_oneWayWall: ['shortcut', 'crawl_03', 'Breakable Wall (1)'], shellwoodTwigShortcut: ['shortcut', 'shellwood_15', 'Shellwood Twig Wall (1)'],
  shellwood13_BellWall: ['shortcut', 'shellwood_13', 'Bell Wall Tall'], shellwoodBellshrineTwigWall: ['shortcut', 'shellwood_04b', 'Shellwood Twig Wall (1)'],
  sethShortcut: ['shortcut', 'under_27', 'Shellwood Twig Wall (1)'], antMerchantShortcut: ['shortcut', 'bone_east_16', 'Breakable Wall'],
  openedCauldronShortcut: ['shortcut', 'bone_east_09b', 'explode_wall'], song_11_oneway: ['shortcut', 'song_11', 'Plug_Gate'],
  arborium_09_oneWay: ['shortcut', 'arborium_09', 'Moss Vine Cluster'], arborium_08_oneWay: ['shortcut', 'arborium_08', 'One Way Wall'],
};
{
const hadBool = new Set(EXTRAS.map((x) => JSON.stringify(x[2]).toLowerCase()));
let same = 0;
for (const [field, [kind, scene, obj, key]] of Object.entries(PD_WAYS)) {
  // The same object may keep a bool of its own too, and be among the doors or the breakable walls
  // already: then it's there, by that bool.
  if (hadBool.has(JSON.stringify(['bool', scene, obj]).toLowerCase())) { same++; continue; }
  const e = ((P.pd || fail('pickups.json has no pd: run tools/extract-pickups.py again'))[field] || []).find((x) => x[0] === scene && x[2] === obj)
    || fail(`${field}: no ${obj} in ${scene} names it (pickups.json pd): PD_WAYS needs reading again`);
  if (!onMap(scene)) fail(`${field}: ${scene} isn't on the map`);
  if (typeof e[3] === 'number') SCENE_AT.set(EXTRAS.length, [e[3], e[4]]);
  EXTRAS.push([kind, null, ['flag', field], scene, ...(key ? [null, { lockKey: key }] : [])]);
}
console.log(`playerData ways: ${Object.keys(PD_WAYS).length - same} new, ${same} already marked by their object's own bool`);
}

/* The keys and the key items lying in a room (pickups.json lying and items): each item where its
   pickup is, a mark per room, checked by its pickup's bool (two in a room: either), or for the
   Slab's three keys (fake collectables) by their HasSlabKey flag. Its name and icon the item's own
   (the inventory's: tools/extract-map-icons.py). Three pickups' bools no save of the author's ever
   sets, though every later game holds the key: those are checked by the flag the game sets when the
   key is picked up (KEY_FLAG: the Sinner's Road cage's Simple Key, and the Whiteward's two, whose
   uniqueCollectBool is that flag). The Cogheart Pieces' music boxes (their rooms'
   "Music Box Sequence" ints) are the puzzle that drops each: the piece's own bool says it's had.
   Each ['key' or 'keyitem', null, check, scene, name, { icon }]. */
const KEY_ITEMS = [
  ['key', 'Simple Key', 'INV_NAME_TOKEN_FAITH', 'i_token_of_faith'], ['key', 'Slab Key A', null, 'i_slab_key'],
  ['key', 'Slab Key B', null, 'i_slab_key_gold'], ['key', 'Slab Key C', null, 'i_slab_key_brass'],
  ['key', 'Ward Key', 'INV_NAME_WARD_KEY', 'i_key_whiteward'], ['key', 'Ward Boss Key', 'INV_NAME_WARD_BOSS_KEY', 'i_chute_key_whiteward'],
  ['keyitem', 'Cog Heart Pieces', 'INV_NAME_COG_HEART_PIECE', 'cog_heart_pieces'], ['keyitem', 'Broken SilkShot', 'INV_NAME_BROKEN_SILKSHOT', '_0000_t_web_shot_broken'],
  ['keyitem', 'Farsight', 'INV_NAME_FARSIGHT', 'farsight'], ['keyitem', 'Materium', 'INV_NAME_MATERIUM', 'materium'],
];
const KEY_FLAG = { 'Simple Key dust_06': 'CollectedDustCageKey', 'Ward Key song_enclave': 'collectedWardKey', 'Ward Boss Key ward_07': 'collectedWardBossKey' };
/* A key or key item's Act, where it has one of its own: the Ruined Tool lies in Weavenest Murglin,
   behind a Needolin door in Bilewater, which Act 1 reaches through Sinner's Road's breakable wall
   (wiki Ruined Tool; its pickup has no condition in Shadow_Weavehome, read on 21-Oct-2026): the
   Silkshot's own Act (js/collectibles.js WHERE). The run stops if they part. */
const KEY_ACT = { 'Broken SilkShot': CO.WHERE.tools.silkshot[0] };
if (KEY_ACT['Broken SilkShot'] !== 1) fail('KEY_ACT: the Silkshot is no longer Act 1: read the Ruined Tool\'s Act again');
// Each key's marks' Acts, by its save name (a lock takes its key's, below).
const KEY_MARK_ACT = new Map();
const keyMark = (item, act) => KEY_MARK_ACT.set(item, [...(KEY_MARK_ACT.get(item) || []), act]);
for (const [kind, item, text, icon] of KEY_ITEMS) {
  const fake = (P.maps || {})[item];
  const name = N.text(fake ? fake[1] : text);
  if (!fs.existsSync(path.join(__dirname, '..', 'assets', 'map', 'icons', icon + '.webp'))) fail(`assets/map/icons/${icon}.webp is missing`);
  const rooms = new Map();
  const bools = fake ? [] : (P.lying[item] || []);
  const scenes = fake ? (P.items[item] || { at: [] }).at.filter(([, comp]) => comp === 'CollectableItemPickup').map(([sc, , , x, y]) => [sc, null, x, y]) : bools;
  for (const [scene, bid, x, y] of scenes) {
    const k = scene.toLowerCase();
    if (!rooms.has(k)) rooms.set(k, { scene, ids: [], at: typeof x === 'number' ? [x, y] : null });
    if (bid) rooms.get(k).ids.push(bid);
  }
  if (!rooms.size) fail(`${item} lies in no room`);
  for (const { scene, ids, at } of rooms.values()) {
    if (!onMap(scene)) { unplaced.push(`${kind} ${item} ${scene}`); continue; }
    const flag = KEY_FLAG[item + ' ' + scene.toLowerCase()];
    const check = fake ? ['flag', fake[0]] : flag ? ['flag', flag] : ids.length > 1 ? ['any', ...ids.map((id) => ['bool', scene, id])] : ['bool', scene, ids[0]];
    if (at) SCENE_AT.set(EXTRAS.length, at);
    keyMark(item, KEY_ACT[item] || null);
    EXTRAS.push([kind, KEY_ACT[item] || null, check, scene, name, { icon }]);
  }
}

/* The rest the save keeps per room (pickups.json kept), each by its own bool:
   (the kinds as the Map calls them: silk-cocoon, masked)
     bead     the loose rosaries ("Geo Small/Med Persistent", a GeoControl that stays picked up)
     cocoon   the small silk cocoons beside the Silkeaters' large ones (the large are the Silkeaters)
     lift     the lifts and the Bone Carriage, by the bool their lift keeps once it's been called
              (the int beside it is where it stands; the Whispering Vaults' lift keeps only that int,
              and Organ_01's bool is set in none of the author's saves, 100% ones included: both
              left out, LIFT_OUT)
     hidden   what hides part of a room until Hornet walks in (Remasker, and the Unmasker of the
              "Secret Mask" rooms), one mark per room, had once all of them are uncovered: a room
              has from one to ten, so one each would bury the map. The inverse ones (they darken the
              rest of the room while she's inside a place: gating.json inverse, by the component, not
              its name, since 14-Dec-2026), the glow rims and the sound regions aren't a hidden place,
              and neither is a name two objects of the room share: the save keeps one bool for them,
              whichever wrote last (Aqueduct_04's two Remasker New Sharp Ultra: true, then false
              again, in the author's saves; 14-Oct-2026).
   Each [kind, null, ['bool', Scene, id] (hidden: all of the room's), scene]. */
const NOT_HIDDEN = /Inverse|Inverted|glow|Glow|Sound Region|vent_mask/;
const LIFT_OUT = new Set(['Organ_01 Hornet_cage_rect_lift_organ (1)']);
{
  const had = new Set(EXTRAS.map((x) => JSON.stringify(x[2]).toLowerCase()));
  const kept = P.kept || fail('pickups.json has no kept: run tools/extract-pickups.py again');
  for (const kind of ['bead', 'cocoon', 'lift']) {
    const as = kind === 'cocoon' ? 'silk-cocoon' : kind;
    for (const [scene, id, type, x, y] of kept[kind] || fail(`pickups.json has no ${kind}`)) {
      if (type !== 'bool' || (kind === 'cocoon' && !/Small Cocoon/.test(id)) || (kind === 'lift' && LIFT_OUT.has(scene + ' ' + id))) continue;
      const c = ['bool', scene, id], k = JSON.stringify(c).toLowerCase();
      if (had.has(k) || DOOR_BY_FLAG.has(`${scene}/${id}`.toLowerCase())) continue;
      if (!onMap(scene)) { unplaced.push(`${kind} ${scene} ${id}`); continue; }
      if (neverHad(c)) { leftOut.push(`${as} ${scene} ${id}`); continue; }
      had.add(k);
      if (typeof x === 'number') SCENE_AT.set(EXTRAS.length, [x, y]);
      EXTRAS.push([as, null, c, scene]);
    }
  }
  const rooms = new Map(), twice = new Map();
  for (const [scene, id] of kept.hidden || fail('pickups.json has no hidden')) twice.set(scene + '\u0000' + id, (twice.get(scene + '\u0000' + id) || 0) + 1);
  for (const [scene, id, type, x, y] of kept.hidden) {
    if (type !== 'bool' || NOT_HIDDEN.test(id) || !onMap(scene) || twice.get(scene + '\u0000' + id) > 1) continue;
    if (!rooms.has(scene)) rooms.set(scene, []);
    rooms.get(scene).push([id, x, y]);
  }
  /* Each mask as the save can say it's uncovered (design/03-redesign.md, step 6, the save checks,
     5 A; kb/data/game/gating.json): by its own bool, or the bool of the way it sits inside (a mask
     in a one-way wall's Solid, a crust wall's collider: broken from outside, the wall takes the mask
     with it and the mask never saves; 16 of those 30 were ever set in the author's saves), or a flag
     that takes it away (Bone_01's Secret Mask goes once its gate is opened). A mask the game never
     switches on, the demo's, or one only one mode has (Coral_37's Steel Soul mask) isn't asked for:
     the room is uncovered once the rest are. Nor (13-Dec-2026) is one off its scene, or one whose
     cover never tells its bool (gating.json unsaved), unless something else the save keeps says it;
     nor (14-Dec-2026) an inverse one, which hides nothing (Dock_02b's two kept its corner on the Map
     for good once the great gate's lever took them away: a player's report);
     and one only there before Act 3 (world 'normal') is no longer asked for once it begins. */
  const ways = new Set([...EXTRAS.filter((x) => WAY_KINDS.has(x[0])).flatMap((x) => boolsOf(x[2])), ...P.doors.wall.map(([s, id]) => ['bool', s, id])]
    .map((c) => (c[1] + '|' + c[2]).toLowerCase()));
  if (![...GATE.values()].some((g) => g.inverse)) fail('gating.json has no inverse masks: run tools/extract-gating.py again');
  for (const [scene, list] of rooms) {
    const leaves = [], asked = [];
    for (const r of list) {
      const id = r[0];
      const g = gateOf(scene, id);
      const also = [...(g.inside && ways.has((scene + '|' + g.inside).toLowerCase()) ? [['bool', scene, g.inside]] : []), ...(g.removedBy || []).map((f) => ['flag', f]),
        ...(g.openedBy || []).map((o) => ['bool', scene, o])];
      if (goesNowhere(scene, id) || g.mode || g.inverse || (g.unsaved && !also.length)) { leftOut.push(`mask ${scene} ${id}`); continue; }
      if (g.world === 'normal') also.push(['flag', 'blackThreadWorld']);
      leaves.push(also.length ? ['any', ['bool', scene, id], ...also] : ['bool', scene, id]);
      asked.push(r);
    }
    if (!leaves.length) continue;
    // The middle of those asked for, on the map (tools/map-point.js). One well off its scene doesn't count: Under_23's
    // second covers the rock above the room, 54 units off its side.
    const placed = asked.filter((r) => typeof r[1] === 'number'), seen = placed.filter((r) => toMap(scene, r[1], r[2]));
    const pts = seen.length ? seen : placed;
    if (pts.length) SCENE_AT.set(EXTRAS.length, [pts.reduce((a, r) => a + r[1], 0) / pts.length, pts.reduce((a, r) => a + r[2], 0) / pts.length]);
    const check = leaves.length > 1 ? ['all', ...leaves] : leaves[0];
    // The room's check before the save checks (every mask by its own bool), for slots kept before (WAS).
    const bools = list.map(([id]) => ['bool', scene, id]), was = bools.length > 1 ? ['all', ...bools] : bools[0];
    EXTRAS.push(JSON.stringify(was) === JSON.stringify(check) ? ['masked', null, check, scene] : ['masked', null, check, scene, null, { was }]);
  }
}

/* Eva's rewards besides Sylphsong (a piece of the 100%), in her room, last: the Hunter Crest's two
   evolutions (the save's Crest list: Hunter_v2, Hunter_v3) and the Vesticrest's yellow and blue
   slots (UnlockedExtraYellowSlot, UnlockedExtraBlueSlot), each with the slots it needs, in the
   wiki's order (kb/data/raw/Eva.wiki: "Unlock <n> slots"; the first evolution on meeting her, 0).
   Each ['eva', null, check, scene, null, { reward, slots }], on her point (the map spreads them). */
{
  const wiki = fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'raw', 'Eva.wiki'), 'utf8');
  const needs = [...wiki.matchAll(/^! Unlock (\d+) slots/gm)].map((m) => Number(m[1]));
  const at = D.VESTICREST.at;
  if (JSON.stringify(needs) !== JSON.stringify([at.yellow, at.blue, at.hunter3, at.sylphsong])) fail(`Eva.wiki gives ${needs.join(', ')} slots, js/data.js VESTICREST another: EVA needs reading again`);
  const EVA = [['hunter-2', ['crest', 'Hunter_v2'], 0], ['vest-yellow', ['flag', 'UnlockedExtraYellowSlot'], needs[0]],
    ['vest-blue', ['flag', 'UnlockedExtraBlueSlot'], needs[1]], ['hunter-3', ['crest', 'Hunter_v3'], needs[2]]];
  const scene = PEOPLE.eva;
  for (const [reward, check, slots] of EVA) {
    LATE_XY.set(EXTRAS.length, () => entryAt(P.npcs[PEOPLE_OBJ.eva], scene));
    EXTRAS.push(['eva', null, check, scene, null, { reward, slots }]);
  }
}

/* The keys an NPC gives and the Crawbell, last (the Map's fixes, js/map-fixes.js, name an extra by
   its index: these go after every other, so nothing before them moves). All are pushed as the keys
   above are, ['key' or 'keyitem', null, check, scene, name, { icon }]; the name and icon the item's.
     Keys an NPC gives (no pickup lies for them): each at the NPC's own spot, as the game's scenes
       have it (pickups.json items: the PlayMakerFSM that hands it over, in the room whose lock it
       opens). Had once the save says it was given, or the key is held: Ballow's BallowGivenKey (set
       with his Diving Bell Key, in 29 of the author's saves), Pavo's BelltownGreeterHouseFullDlg (the
       dialogue that gives the Bellhome Key, which js/savefile.js bellhomeKey reads), the door it
       unlocked (BelltownHouseUnlocked) or the key held. Left out: the Architect's Key and the
       Simple Keys (sold: the shop cards cover them), and the Dock Demo Key (cut content).
     The Crawbell, lying in Room_CrowCourt_02 after the Court of Craws: its pickup's bool is set in
       none of the author's saves (the four that reached the room are one game, patched: it wasn't
       picked up), so it's also had once held, or installed in the Bellhome (CrawbellInstalled). */
{
  const iconOk = (icon) => fs.existsSync(path.join(__dirname, '..', 'assets', 'map', 'icons', icon + '.webp')) || fail(`assets/map/icons/${icon}.webp is missing`);
  /* Then its Act: Ballow gives the Diving Bell Key only in Act 3, once the Snail Shamans have sent
     Hornet down (wiki Diving Bell Key, «The Dark Below»): BallowGivenKey is false in every Act 1
     and 2 save of the author's and turns true only in Act 3 (Restore_Points1/restoreData25,
     Restore_Points3/restoreData28; read on 21-Oct-2026). Pavo's has none of its own. */
  const NPC_KEYS = [
    ['Dock Key', 'INV_NAME_DOCK_KEY', 'dock_key', 'Ballow Diving Bell NPC', ['any', ['flag', 'BallowGivenKey'], ['held', 'Dock Key']], 3],
    ['Belltown House Key', 'INV_NAME_BELL_HOUSE_KEY', 'belltown_house_key', 'Belltown Greeter NPC',
      ['any', ['flag', 'BelltownGreeterHouseFullDlg'], ['flag', 'BelltownHouseUnlocked'], ['held', 'Belltown House Key']], null],
  ];
  for (const [item, text, icon, npc, check, act] of NPC_KEYS) {
    iconOk(icon);
    const e = ((P.items[item] || {}).at || []).find(([, comp, obj]) => comp === 'PlayMakerFSM' && obj === npc)
      || fail(`${item}: no ${npc} gives it in pickups.json items: NPC_KEYS needs reading again`);
    if (!onMap(e[0])) fail(`${item}: ${e[0]} isn't on the map`);
    if (typeof e[3] === 'number') SCENE_AT.set(EXTRAS.length, [e[3], e[4]]);
    keyMark(item, act);
    EXTRAS.push(['key', act, check, e[0], N.text(text), { icon }]);
  }
  iconOk('crawbell');
  const [scene, id, x, y] = (P.lying.Crawbell || fail('the Crawbell lies in no room: pickups.json lying')).find(([sc]) => onMap(sc)) || fail('the Crawbell\'s room isn\'t on the map');
  if (typeof x === 'number') SCENE_AT.set(EXTRAS.length, [x, y]);
  EXTRAS.push(['keyitem', null, ['any', ['bool', scene, id], ['held', 'Crawbell'], ['flag', 'CrawbellInstalled']], scene, N.text('INV_NAME_CRAWBELL'), { icon: 'crawbell' }]);
  /* The Plasmium Gland, what Zylotol's second wish gives (Advanced Alchemy, Act 3: js/shop.js), at him
     as the Plasmium Phial his first one gives is (13-Dec-2026, from Albert's list). Its icon is the
     item's (assets/icons/items/). */
  iconOk('plasmium-gland');
  LATE_XY.set(EXTRAS.length, () => entryAt((P.items['Plasmium Gland'] || fail('pickups.json has no Plasmium Gland')).at, 'Crawl_08'));
  EXTRAS.push(['keyitem', 3, ['any', ['held', 'Plasmium Gland'], ['quest', 'Extractor Blue Worms']], 'Crawl_08', N.text('INV_NAME_PLASMIUM_GLAND'), { icon: 'plasmium-gland' }]);
}
/* The rosaries and shards given rather than lying, after the keys an NPC gives (so no index
   js/map-fixes.js keys moves), in the rosaries' and shards' layers, each by what the save keeps
   once it's given (read in the game's scenes and Assembly-CSharp, 12-Oct-2026, against all of the author's saves):
   the Fixer's Hornet Statuette for the statue built (his FSM's "Statue Reward" sets
   fixerStatueConvo as it hands it over: set in exactly the saves that hold the idol), and the
   Sprintmaster's prizes, a race's SprintRaceController reward: his FSM's "Give Reward" stores the
   next track's index in SprintMasterCurrentRace, its Tracks being Track 1, 2 and 3 (Track 1's
   prize a Rosary Necklace, Track 2's a Beast Shard; Track 3 gives none, the extra race the
   Memento). Each [the item's id, its save name, the scene, the component that gives it, the
   check]; the Statuette on the Fixer, the prizes in the room (their controllers have no point). */
const GIVEN_PURSE = [
  ['hornet-statuette', 'Fixer Idol', 'bonetown', 'PlayMakerFSM', ['flag', 'fixerStatueConvo']],
  ['rosary-necklace', 'Rosary_Set_Medium', 'sprintmaster_cave', 'SprintRaceController', ['min', 'SprintMasterCurrentRace', 1]],
  ['beast-shard', 'Great Shard', 'sprintmaster_cave', 'SprintRaceController', ['min', 'SprintMasterCurrentRace', 2]],
];
for (const [id, save, scene, comp, check] of GIVEN_PURSE) {
  const [, , cur] = CO.PURSE.find((p) => p[0] === id && p[1] === save) || fail(`${id} (${save}) isn't in js/collectibles.js PURSE`);
  const item = D.ITEMS.find((x) => x.id === id) || fail(`no item ${id}`);
  const from = (P.items[save] || { at: [] }).at.filter((e) => e[1] === comp);
  chosen(scene, from.map(([s]) => s), `${id} given`);
  if (comp !== 'SprintRaceController') LATE_XY.set(EXTRAS.length, () => entryAt(from, scene));
  EXTRAS.push([cur === 'rosaries' ? 'rosaries' : 'shards', null, check, R.roomOf(scene).scene, item.name, { item: id }]);
}

/* The doors a key opens that no mark has yet (kb/data/game/gating.json receptacles), last of the
   extras: by the bool the key's ItemReceptacle writes (its `persistent`) or the flag it sets.
   Ward_01's White Key machine writes the lift's own bool (under_lift_large): the door and the lift
   are had together. A demo's receptacle (Bone_East_12's, the Dock Demo Key's) isn't a door of the
   game (design/03-redesign.md, step 6, the save checks, 9 A). Each ['lock', null, check, scene]. */
{
  const hasLock = new Set(EXTRAS.filter((x) => x[0] === 'lock').map((x) => x[3].toLowerCase()));
  for (const [scene, obj, target, flag, demo] of GATING.receptacles || fail('gating.json has no receptacles: run tools/extract-gating.py again')) {
    if (demo || hasLock.has(scene.toLowerCase())) continue;
    const parts = [...(target ? [['bool', scene, target]] : []), ...(flag ? [['flag', flag]] : [])];
    if (!parts.length) fail(`${scene} ${obj}: a key's door that keeps nothing`);
    if (!onMap(scene)) { unplaced.push(`lock ${scene} ${obj}`); continue; }
    const at = ((P.locks || {})[scene.toLowerCase()] || []).find((e) => e[0] === obj);
    if (at && typeof at[1] === 'number') SCENE_AT.set(EXTRAS.length, [at[1], at[2]]);
    hasLock.add(scene.toLowerCase());
    EXTRAS.push(['lock', null, parts.length > 1 ? ['any', ...parts] : parts[0], scene]);
  }
  const demoOnly = new Set((GATING.receptacles || []).filter((r) => r[4]).map((r) => r[0].toLowerCase()));
  for (const [k, scenes] of Object.entries(Q.LOCKS)) for (const sc of scenes) {
    if (!onMap(sc)) continue;   // a room the site doesn't draw: its lock is in `unplaced`
    if (!hasLock.has(sc.toLowerCase()) && !demoOnly.has(sc.toLowerCase())) fail(`${k}'s door in ${sc} has no mark: gating.json receptacles need reading again`);
  }
}

/* What the completionist's list lacks of what the save keeps, after every other extra (so no index
   js/map-fixes.js keys moves; read in the game's scenes and the author's saves on 21-Oct-2026):
     caches     a rosary cache or string the save keeps (pickups.json caches, a RosaryCache or
                RosaryCacheString, with hits to give) that no extra has: Dock_01's two rosary
                strings, new in patch 1.0.30000 (in no save of an earlier patch; emptied, 3 and 2,
                in every 1.0.30000 save that entered Dock_01). Not the BreakableHolders the list
                lacks (the ant_item_strings, which only hold an item: HELD) nor the hanging
                «scissor_string»s of the Chapel of the Reaper, whose hit states are empty (nothing
                to give: their last state is their first).
     silkeater  a Silkeater lying in its room (pickups.json kept, a «Silk Grub Large Cocoon»'s own
                bool) that no extra has: Under_20's, beside the three small cocoons there, in the
                Chapel of the Architect (the Architect's Key: Act 2, js/collectibles.js WHERE's
                Architect Crest), and Bay_Fort_04's, in Scourer's Fort (Sea of Sorrow: no Act of its
                own, its room's, as the open sea's other marks). An interior goes at the room's point. */
{
  const lc = (x) => String(x).toLowerCase();
  const has = new Set(EXTRAS.flatMap((x) => savedOf(x[2]).map(([, sc, id]) => lc(sc) + '|' + id)));
  const added = [];
  for (const [scene, id, comp, from, to, x, y] of P.caches || []) {
    if (has.has(lc(scene) + '|' + id) || !/^RosaryCache(String)?$/.test(comp) || to < 1) continue;
    if (!onMap(scene)) { unplaced.push(`rosary-cache ${scene} ${id}`); continue; }
    const c = cacheCheck(['int', scene, id]);
    if (typeof x === 'number') SCENE_AT.set(EXTRAS.length, [x, y]);
    EXTRAS.push(['rosary-cache', 0, c, scene]);
    added.push(`${scene} ${id}`);
  }
  for (const [scene, id, type, x, y] of (P.kept || {}).cocoon || []) {
    if (type !== 'bool' || !/Large Cocoon/.test(id) || has.has(lc(scene) + '|' + id)) continue;
    if (!onMap(scene)) { unplaced.push(`silkeater ${scene} ${id}`); continue; }
    if (neverHad(['bool', scene, id])) { leftOut.push(`silkeater ${scene} ${id}`); continue; }
    const act = /^bay_/.test(lc(scene)) ? null : fail(`a Silkeater in ${scene} the completionist lacks: read its Act`);
    if (typeof x === 'number') SCENE_AT.set(EXTRAS.length, [x, y]);
    EXTRAS.push(['silkeater', act, ['bool', scene, id], scene, null]);
    added.push(`${scene} ${id}`);
  }
  const want = ['Dock_01 rosary_string_medium', 'Dock_01 rosary_string_small_half', 'Bay_Fort_04 Silk Grub Large Cocoon'];
  if (JSON.stringify(added) !== JSON.stringify(want)) fail(`the game's own caches and Silkeaters the completionist lacks are now ${added.join(', ') || 'none'}: read them again`);
}

/* Sea of Sorrow's things the completionist doesn't list, in the layers the base game's have, last of
   all (so no index js/map-fixes.js keys moves; read in the game's scenes, 12-Dec-2026, 1.1.33339).
   Each [layer, the item's save name, the scene, its name's key, the check (null: the pickup's own
   bool), { what its card takes }]; the place is where pickups.json has it lying, or Saltservant
   Scratch, who hands over the Bedchamber Key, the Lava Lure and the Memento for the reelbugs brought
   to him («Give Key?» at 36 kinds, the Lava Lure at 22, the Memento with every one). The Lifeblood
   Lure is the «Mansion Locket» in the bedchamber that key opens (no item asset of its own: HasLocketLure
   is what its pickup sets). A Relic by its name, as the base game's. None has an Act of its own: its
   room's, as the open sea's other marks. */
const SEA_EXTRAS = [
  ['bone-scroll', 'Bone Record Bay Fort', 'Bay_Fort_07'],
  ['psalm-cylinder', 'Psalm Cylinder Bay Kelp Caves', 'Bay_Cave_07'],
  ['choral-commandment', 'Seal Chit Bay Mansion Basement', 'Bay_Mansion_Basement'],
  ['key', 'Bay Island Lab Key', 'Bay_Island_Lab', 'INV_NAME_BAY_LAB_KEY', null, { icon: 'bay_lab_key' }],
  ['key', 'Fort Cell Key', 'Bay_Island_Test', 'INV_NAME_FORT_CELL_KEY', ['flag', 'collectedFortCellKey'], { icon: 'i_fort_cell_key' }],
  ['key', 'Mansion Bedroom Key', 'Bay_Mansion_Interior', 'INV_NAME_MANSION_BEDROOM_KEY', ['flag', 'BayMansionAttendantGaveKey'], { icon: 'bay_mansion_key' }],
  ['keyitem', null, 'Bay_Mansion_Interior', 'INV_NAME_LAVA_LURE', ['flag', 'hasLavaLure'], { icon: 't_cast_reel_lure_lava' }],
  ['keyitem', null, 'Bay_Mansion_Interior_top', 'INV_NAME_LOCKET_LURE', ['flag', 'HasLocketLure'], { icon: 't_cast_reel_lure_locket' }, [410.44, 84.73]],
  ['memento', 'Reelbug Memento', 'Bay_Mansion_Interior', 'INV_NAME_MEMENTO_REELBUG'],
  ['rosaries', 'Rosary_Set_Huge_Pearl', 'Bay_Cave_05', 'INV_NAME_COIN_SET_PEARL', null, { item: 'pearl-cluster' }],
];
{
  for (const [kind, save, scene, text, check, more, at] of SEA_EXTRAS) {
    const name = text ? N.text(text) : undefined;
    if (save && EXTRAS.some((x) => (x[2][0] === 'relic' || x[2][0] === 'memento') && x[2][1] === save)) fail(`SEA_EXTRAS: the completionist lists ${save} now: its row goes`);
    if (more && more.icon && !fs.existsSync(path.join(__dirname, '..', 'assets', 'map', 'icons', more.icon + '.webp'))) fail(`assets/map/icons/${more.icon}.webp is missing`);
    if (!onMap(scene)) fail(`SEA_EXTRAS: ${scene} isn't on the map`);
    const lie = ((save && P.lying[save]) || []).find(([s]) => s === scene);
    // Scratch hands it over: where he stands, as the game has the thing given there (the Lava Lure, the Linecaster's).
    const by = ((P.items[save || 'Linecaster'] || {}).at || []).find(([s, , obj]) => s.toLowerCase() === scene.toLowerCase() && obj === 'Bay Mansion Attendant');
    const own = lie ? [lie[2], lie[3]] : at || (by && [by[3], by[4]]);
    if (!own) fail(`SEA_EXTRAS: ${save || text} neither lies in ${scene} nor is Scratch's there`);
    SCENE_AT.set(EXTRAS.length, own);
    const c = check || (RELIC_LAYERS.has(kind) ? ['relic', save] : kind === 'memento' ? ['memento', save] : lie ? ['bool', scene, lie[1]] : fail(`SEA_EXTRAS: ${save || text} has no check`));
    if (kind === 'key') keyMark(save, null);
    EXTRAS.push([kind, null, c, scene, name, ...(more ? [more] : [])]);
  }
}

/* The breakable walls and caches the save keeps that the completionist's list lacks, last of all (so
   no index js/map-fixes.js keys moves; read in the game's scenes and against the author's saves,
   12-Dec-2026, 1.1.33339):
     wall          pickups.json doors wall: Sea of Sorrow's, all of them (the list has none), each its
                   own mark even where one breaks the next, as the base game's
     rosary-cache  Sea of Sorrow's strings, barnacles and pearl clams (a clam's is the big pearl a
                   barnacle's large one gives), its nest piles and a chest; and the base game's four
                   rosary shrines (RosaryCacheShrine: the list had none, 2 once emptied)
     shard-cache   Sea of Sorrow's fossils and barrels, and a chest
   Left out: what the list leaves out of the base game too, what pays nothing and only holds an item
   (an «item_string»: HELD, above; the Chapel of the Reaper's scissor_strings, whose last
   state is their first), what is off its scene (Ant_05b's fifth shrine, 18 units above the room,
   untouched in all 88 of the author's saves that entered it) and The Forgotten Sea's wall (Aqueduct_05), which that wish's mark stands on. */
{
  const lc = (x) => String(x).toLowerCase();
  // Not a hidden corner's: its check names the wall it sits in too.
  const has = new Set(EXTRAS.filter((x) => x[0] !== 'masked').flatMap((x) => savedOf(x[2]).map(([, sc, id]) => lc(sc) + '|' + lc(id))));
  const WISHED = new Set(['aqueduct_05|breakable wall']);
  const base = [], n = {};
  const put = (kind, c, scene, id, x, y) => {
    const k = lc(scene) + '|' + lc(id);
    if (has.has(k) || WISHED.has(k)) return;
    has.add(k);
    if (!onMap(scene)) { unplaced.push(`${kind} ${scene} ${id}`); return; }
    const size = P.sizes[lc(scene)];
    if (neverHad(c) || (size && (x < 0 || y < 0 || x > size[0] || y > size[1]))) { leftOut.push(`${kind} ${scene} ${id}`); return; }
    if (!/^bay_/.test(lc(scene))) base.push(`${scene} ${id}`);
    if (typeof x === 'number') SCENE_AT.set(EXTRAS.length, [x, y]);
    EXTRAS.push([kind, 0, c, scene]);
    n[kind] = (n[kind] || 0) + 1;
  };
  for (const [scene, id, x, y] of P.doors.wall) put('wall', ['bool', scene, id], scene, id, x, y);
  for (const [scene, id, comp, , to, x, y] of P.caches) {
    if ((comp !== 'BreakableHolder' && to < 1) || /_item_string/.test(id)) continue;
    put(/Fossil|Barrel/.test(id) ? 'shard-cache' : 'rosary-cache', cacheCheck(['int', scene, id]), scene, id, x, y);
  }
  for (const [scene, id, pays, x, y] of P.stashes) put(pays === 'rosaries' ? 'rosary-cache' : 'shard-cache', ['bool', scene, id], scene, id, x, y);
  const want = ['Bone_01b', 'Bone_10', 'Bonetown', 'Greymoor_07'].map((s) => s + ' rosary_shrine_small');
  if (JSON.stringify(base) !== JSON.stringify(want)) fail(`the base game's walls and caches the completionist lacks are now ${base.join(', ') || 'none'}: read them again`);
  console.log(`walls and caches of the game's own: ${Object.entries(n).map(([k, v]) => `${v} ${k}`).join(', ')}`);
}

/* A door a key opens takes its key's Act when every mark of that key has one (the key's marks, above:
   the Diving Bell Key's Act 3 dates Dock_12's Diving Bell door). */
for (const x of EXTRAS) {
  if (x[0] !== 'lock' || x[1]) continue;
  const lc = (v) => String(v).toLowerCase();
  const key = Object.keys(Q.LOCKS).find((k) => Q.LOCKS[k].some((sc) => lc(sc) === lc(x[3])));
  const acts = key ? KEY_MARK_ACT.get(key) || [] : [];
  if (acts.length && acts.every(Boolean)) x[1] = Math.min(...acts);
}

/* ── What the save really keeps for each way, and what the game takes away (design/03-redesign.md,
   step 6, the save checks), over every extra, after they're all in (their indices don't move):
     2 A  a way (DOOR_KINDS and the breakable walls) is open by its own bool or by what the save
          keeps instead (kb/data/game/gating.json): the flags its own components set (a Lever's
          playerDataBool, which never writes the lever's bool: Ant_17, Dust_05, Room_CrowCourt), the
          other lock of its door (the Slab's cells: only the side used saves), what breaks it
          without setting its bool (tools/gating.js OPENED_BY), a flag that takes it
          away (Mosshome's silk vines go with defeatedBellBeast, so a game cuts one, the other or
          neither, and both are open after the beast), and the playerData flags its scripts set
          (pickups.json pd: the Docks' back entrance seen from three rooms, the ant merchant's and
          the Shellwood Bellshrine's walls, two each where a game breaks one), and the wish that
          opens it or takes it away (wish: Song_27's lever, Bone_East_16's wall). A door a key opens
          isn't opened by a flag that only takes it away (Bone_12's second cell door goes with
          IsPinGallerySetup: left for a later look).
     3 A  a thing the game swaps out when Act 3 begins (every bool of its check under the room's
          «Normal World», or a DeactivateIfPlayerdataTrue blackThreadWorld): { gone: 'act3' }, and
          js/app-map.js draws it as taken away in an Act 3 game that doesn't have it.
     4 A  a thing only one mode has (a TestGameObjectActivator on permadeathMode): { mode: 'steel'
          or 'normal' }, and js/app-map.js leaves it out of the other mode's games. */
{
  const NOT_OPENING = new Set(['DeactivateIfPlayerdataFalse', 'ActivateIfPlayerdataTrue', 'ActivateIfPlayerdataFalse', 'DeactivatePlayerDataTest', 'TestGameObjectActivator']);
  const PD_OF = new Map();
  for (const [flag, hits] of Object.entries(P.pd || {})) {
    for (const [scene, comp, obj] of hits) {
      if (!obj || NOT_OPENING.has(comp)) continue;
      const k = (scene + '|' + obj).toLowerCase();
      PD_OF.set(k, [...(PD_OF.get(k) || []), flag]);
    }
  }
  /* What opens a way that no component of its own says, from its room's FSM (read on 16-Oct-2026):
     Slab_16's jail gate is its Event Control's «Battle Completed» state's, shown from the
     Cloakless fight won until the Broodmother's hunt is taken; then the room keeps the Broodmother's
     state for good, no gate at all, the way open (design/03-redesign.md, step 6, the leftovers, 1 A). */
  const OPEN_WITH = { 'slab_16|jail gate door - persistent': [['accepted', 'Broodmother Hunt']] };
  for (const cs of Object.values(OPEN_WITH)) for (const c of cs) if (c[0] === 'accepted' && !Q.CHAIN[c[1]]) fail(`OPEN_WITH: no wish ${c[1]} in js/quests.js`);
  /* A wish that opens a way, or takes it away, without its bool (gating.json wish: Shellwood's twig
     walls, open every time the room loads once Save Courier Short is taken and never saved so). */
  const wishOpens = (g) => {
    if (!g.wish) return [];
    const [quest, test] = g.wish;
    if (!Q.CHAIN[quest]) fail(`a way goes with ${quest}, no wish in js/quests.js`);
    return [test === 'accepted' ? ['accepted', quest] : test === 'completed' ? ['quest', quest] : fail(`a way goes with ${quest} ${test}: no check says so`)];
  };
  // The ways kept by a playerData flag alone (PD_WAYS): each by its object too, for the wish.
  const WAY_OF = new Map(Object.entries(PD_WAYS).map(([field, [, scene, obj]]) => [field, [scene, obj]]));
  /* Who a way's removedBy takes with it (gating.json withPerson): then it's gone, not opened, and
     its card says why (js/app-map.js, by the person). Bone_12's second cell door goes with Grindle's
     cell, Grindle getting out by himself (design/03-redesign.md, step 6, the leftovers, 3 A). */
  const PEOPLE_GONE = new Set(['GRINDLE']);
  let opened = 0, gone = 0, mode = 0, lost = 0;
  for (const x of EXTRAS) {
    const bools = boolsOf(x[2]);
    let takenBy = null;
    if (WAY_KINDS.has(x[0]) && bools.length && (x[2][0] === 'bool' || x[2][0] === 'any')) {
      const more = [];
      for (const [, s, id] of bools) {
        const g = gateOf(s, id);
        const away = x[0] !== 'lock' && !g.withPerson ? g.removedBy || [] : [];
        for (const f of [...(g.flags || []), ...away, ...(PD_OF.get((s + '|' + id).toLowerCase()) || [])]) more.push(['flag', f]);
        if (g.partner) more.push(['bool', s, g.partner]);
        for (const o of g.openedBy || []) more.push(['bool', s, o]);
        more.push(...(OPEN_WITH[(s + '|' + id).toLowerCase()] || []), ...wishOpens(g));
        if (g.withPerson && (g.removedBy || []).length && x[0] !== 'lock') {
          if (!PEOPLE_GONE.has(g.withPerson)) fail(`${s} ${id} goes with ${g.withPerson}: its card needs words (js/app-map.js, PEOPLE_GONE)`);
          takenBy = { lost: g.removedBy.length > 1 ? ['any', ...g.removedBy.map((f) => ['flag', f])] : ['flag', g.removedBy[0]], person: g.withPerson };
        }
      }
      const had = new Set((x[2][0] === 'any' ? x[2].slice(1) : [x[2]]).map((c) => JSON.stringify(c)));
      const add = more.filter((c) => { const k = JSON.stringify(c); if (had.has(k)) return false; had.add(k); return true; });
      if (add.length) {
        const was = x[2];
        x[2] = ['any', ...(x[2][0] === 'any' ? x[2].slice(1) : [x[2]]), ...add];
        while (x.length < 5) x.push(null);
        x[5] = { ...(x[5] || {}), was };
        opened++;
      }
    }
    const byFlag = WAY_KINDS.has(x[0]) && x[2][0] === 'flag' && WAY_OF.get(x[2][1]);
    if (byFlag) {
      const add = wishOpens(gateOf(...byFlag));
      if (add.length) {
        while (x.length < 5) x.push(null);
        x[5] = { ...(x[5] || {}), was: x[2] };
        x[2] = ['any', x[2], ...add];
        opened++;
      }
    }
    const saved = [...new Map(savedOf(x[2]).map((c) => [(c[1] + '|' + c[2]).toLowerCase(), c])).values()];
    /* A Void Mass kept by the flag its arena sets once won (Dust_11's two, silkFarmAbyssCoresCleared):
       the arena's own place in the scene says (pickups.json battles; gating.json: Dust_11's «Battle
       Scene Act3» is under Steel Soul States/Regular, so normal games only. The 19 Steel Soul saves
       that entered Dust_11 have none of its cores' bools, the 26 others all; the wishes' audit,
       21-Oct-2026). */
    const arena = !saved.length && x[0] === 'spawn' && x[2][0] === 'flag' ? (P.battles[x[3].toLowerCase()] || []).find((b) => b[3] === x[2][1]) : null;
    if (arena && gateOf(x[3], arena[0]).mode) {
      while (x.length < 5) x.push(null);
      x[5] = { ...(x[5] || {}), mode: gateOf(x[3], arena[0]).mode };
      mode++;
    }
    if (!saved.length || x[0] === 'masked') continue;
    const gs = saved.map(([, s, id]) => gateOf(s, id));
    const extraMore = {};
    if (gs.every((g) => g.world === 'normal')) { extraMore.gone = 'act3'; gone++; }
    if (gs.every((g) => g.mode) && new Set(gs.map((g) => g.mode)).size === 1) { extraMore.mode = gs[0].mode; mode++; }
    if (takenBy) { Object.assign(extraMore, takenBy); lost++; }
    if (Object.keys(extraMore).length) {
      while (x.length < 5) x.push(null);
      x[5] = { ...(x[5] || {}), ...extraMore };
    }
  }
  console.log(`save checks: ${opened} ways also open by what the save keeps instead, ${gone} things taken away in Act 3, ${lost} with someone who leaves, ${mode} of one mode only, ${leftOut.length} left out (never had): ${leftOut.join('; ')}`);
}

/* ── What only Act 3 has: its Act (the Map's Acts, checked one by one on 18-Oct-2026) ──
   An extra with no Act of its own (null, or the completionist's 0) says Act 3 when it can only be
   had then: every saved item of its check is under its room's «Black Thread World» (gating.json
   world 'act3': the beads in Mort's room once he's gone, Bellway_01's wall, Cog_07's Pristine
   Core…), or its room is one only Act 3 has. Those rooms: the map's Act 3 pieces (js/map.js
   PIECES act3: the Cradle, Cogwork Core and Ventrica hub destroyed), the rooms the game's doors
   reach only through them (js/graph.js from Tut_01, the game's first room: the Border Caves and the
   Nameless Town above) or through a door only Act 3 opens (tools/room-gates.js: the Silk Soar's, as
   Brightvein's), and the areas the game opens only in Act 3 (ACT3_AREAS). A mark with an
   Act below 3 in such a place stops the run: its Act needs reading. */
const ACT3_AREAS = {
  ABYSS: 'wiki The Abyss: the diving bell takes the Diving Bell Key, Ballow\'s during «The Dark Below», in Act 3',
  GROVE: 'wiki Verdania: its entrance in Craw Lake opens upon reaching Act 3',
};
const GATES = require('./room-gates.js');
for (const [a, b, act, needs] of GATES.GATES) {
  if (!(GATES.doors(SS.graph).get(a.toLowerCase()) || new Set()).has(b.toLowerCase())) fail(`room-gates: js/graph.js has no door ${a} ↔ ${b} any more`);
  if (needs.includes('art:silk-soar') && act !== 3) fail(`room-gates: ${a} ↔ ${b} asks the Silk Soar, Act 3's, and says Act ${act}`);
}
const ACT3_ROOMS = (() => {
  const low = (s) => String(s).toLowerCase();
  const G = SS.graph, M = SS.map;
  const late = new Set(M.PIECES.filter((e) => e.act3).map((e) => low(e.s)));
  const isLate = (s) => late.has(low((R.roomOf(s) || {}).scene || s)) || /_destroyed/.test(low(s));
  const adj = GATES.doors(G);
  if (!adj.has('tut_01')) fail('Tut_01 has no doors in js/graph.js: ACT3_ROOMS needs reading again');
  const reached = GATES.reached(adj, GATES.GATES.filter((g) => g[2] === 3), isLate);
  const out = new Set([...adj.keys()].filter((s) => !reached.has(s)));
  for (const s of late) out.add(s);
  // Scenes of their own no door leads to, Act 3's too: the camp's bench in the Marrow (Bone_10's, under its
  // «Black Thread World»), Khann's memory (the Elegy of the Deep) and the Festival of the Flea (its wishes).
  for (const s of ['bone_10_act3_bench', 'memory_coral_tower', 'shellwood_11b_memory', 'aqueduct_05_festival']) out.add(s);
  // The parts of those rooms the map has apart (Bone_East_27_top, with its bench).
  for (const s of Object.keys(M.ROOMS)) if (!adj.has(low(s)) && out.has(GATES.roomOfPart(s, adj))) out.add(low(s));
  return out;
})();
const act3Only = (scene) => !!scene && (ACT3_ROOMS.has(String(scene).toLowerCase()) || ACT3_ROOMS.has(String((R.roomOf(scene) || {}).scene).toLowerCase())
  || !!ACT3_AREAS[R.areaOf(scene)]);
{
  let late = 0;
  /* A piece of the 100% only Act 3 has: in a room only Act 3 has, or every way of its check under
     Black Thread World (an 'any' only if all its ways are; a quest, a flag or a count could be had
     before). A thing Act 3 moves (MOVED) takes a bool of its Act 3 room under Black Thread World
     (the Memory Locket of «Volatile Flintbeetles», Bone_10's, beside its quest): that room's mark
     says Act 3 (its ALSO way), the thing keeps its own Act, read by its own check. So does the
     Ladybugs' Tool Pouch (Bone_12's Act 3 pickup, or the pin galleries before). */
  const only3By = (c) => (c[0] === 'bool' || c[0] === 'int' || c[0] === 'geo' ? gateOf(c[1], c[2]).world === 'act3'
    : c[0] === 'any' ? c.slice(1).every(only3By) : c[0] === 'all' ? c.slice(1).some(only3By) : false);
  CO.PIECES.forEach((p, i) => {
    if (p[1] !== 3 && (act3Only(AT.pieces[i]) || only3By(movedOwn('piece', p) || p[2]))) fail(`piece ${i} ${p[0]} is Act ${p[1]} where only Act 3 has it: read its Act again`);
  });
  for (const x of EXTRAS) {
    const saved = savedOf(movedOwn('extra', x) || x[2]);
    const only3 = act3Only(x[3]) || (saved.length > 0 && saved.every(([, s, id]) => gateOf(s, id).world === 'act3'));
    if (!only3) continue;
    if (x[1] === 3) continue;
    if (x[1]) fail(`${x[0]} ${x[3]} ${JSON.stringify(x[2])} is Act ${x[1]} where only Act 3 has it: read its Act again`);
    x[1] = 3;
    late++;
  }
  for (const [foe, scene, , act] of BOSSES) if (act < 3 && act3Only(scene)) fail(`boss ${foe} is Act ${act} in ${scene}, where only Act 3 has it`);
  console.log(`Act 3 only: ${late} extras with no Act of their own now say Act 3 (${ACT3_ROOMS.size} rooms only Act 3 has, and ${Object.keys(ACT3_AREAS).join(', ')})`);
}

/* ── What Act 3 shuts: its Act 2 rooms, gone with what wasn't had in them (14-Dec-2026, a player's report) ──
   A room the game's map leaves out in Act 3 (js/map.js PIECES hide act3MapUpdated) and that has a _Destroyed
   scene in its place (Cradle_01, Cradle_03, Cog_09, Song_Tower_01), and what is only reached through them
   (js/graph.js, from Tut_01 and Tube_Hub, where the Ventrica still stops: Cradle_02 and 02b). Cog_10 keeps both: the map still draws it, and three of the
   author's games had its shards in Act 3. And what Act 3's rock cuts off in a room still open (ACT3_CUT). */
const ACT3_CUT = {
  'Tube_Hub|cradle_pipe_trapdoor': 'struck from inside the shaft up to the Cradle, at 96: Act 3\'s «Roof Collider_Basic (2)» shuts it at 63 to 71',
};
{
  const low = (s) => String(s).toLowerCase();
  const doors = new Map();
  const link = (a, b) => { if (!doors.has(a)) doors.set(a, new Set()); doors.get(a).add(b); };
  for (const [a, bs] of Object.entries(SS.graph)) for (const b of bs) { link(low(a), low(b)); link(low(b), low(a)); }
  const reach = (shut) => {
    const todo = ['tut_01', 'tube_hub'], seen = new Set(todo);
    while (todo.length) for (const n of doors.get(todo.pop()) || []) if (!seen.has(n) && !shut.has(n)) { seen.add(n); todo.push(n); }
    return seen;
  };
  const swapped = new Set(SS.map.PIECES.filter((e) => JSON.stringify(e.hide) === '["flag","act3MapUpdated"]').map((e) => low(e.s))
    .filter((s) => doors.has(s + '_destroyed') || doors.has(s.replace(/_\d+$/, '') + '_destroyed')));
  const before = reach(new Set()), after = reach(swapped), shut = new Set([...before].filter((s) => !after.has(s)));
  for (const s of ['cradle_01', 'cradle_02', 'cradle_02b', 'cradle_03', 'song_tower_01']) if (!shut.has(s)) fail(`${s} isn't shut in Act 3 any more: the rule needs reading again`);
  if (shut.size !== 6) fail(`Act 3 shuts ${[...shut].join(', ')}: another room than the ones read`);
  const cut = new Set();
  let n = 0;
  for (const x of EXTRAS) {
    const key = savedOf(x[2]).map(([, s, id]) => `${s}|${id}`).find((k) => ACT3_CUT[k]);
    if (key) cut.add(key);
    if (!key && !shut.has(low(x[3]))) continue;
    if (x[5] && x[5].gone) continue;
    if (x[5] && x[5].lost) fail(`${x[0]} ${x[3]} goes before Act 3 shuts its room: which says it?`);
    while (x.length < 5) x.push(null);
    x[5] = { ...(x[5] || {}), gone: 'act3' };
    n++;
  }
  for (const k of Object.keys(ACT3_CUT)) if (!cut.has(k)) fail(`ACT3_CUT ${k} is no mark`);
  console.log(`Act 3 shuts ${[...shut].join(', ')}: ${n} more extras gone with them`);
}

/* ── The Bellshrines and the keys ── */
/* Each Bellshrine's room: the two whose flag a scene names (Far Fields' in Bellshrine_05, Bellhart's
   in Widow's arena, where its bell is rung), and the other three by their area (js/map.js). */
const BELL_HAND = { bellShrineBoneForest: 'Bellshrine', bellShrineWilds: 'Bellshrine_05', bellShrineGreymoor: 'Bellshrine_02',
  bellShrineBellhart: 'Belltown_Shrine', bellShrineShellwood: 'Bellshrine_03', bellShrineEnclave: 'Bellshrine_Enclave' };
// The Songclave's «First Shrine» is a sixth the Grand Gate doesn't ask for (QU.BELLSHRINES has five):
// it carries its own name (the area's, ENCLAVE) as the third element.
const BELL_EXTRA = [{ field: 'bellShrineEnclave', name: N.text('ENCLAVE') }];
const BELLS = [...Q.BELLSHRINES, ...BELL_EXTRA].map((b) => {
  const s = BELL_HAND[b.field] || fail(`no room for ${b.field}`);
  const named = (P.fields[b.field] || []).map(([x]) => x);
  if (named.length && !named.includes(s.toLowerCase())) fail(`${b.field} is named in ${named.join(', ')}, not ${s}`);
  if (!onMap(s)) fail(`${s} isn't on the map`);
  return b.field === BELL_EXTRA[0].field ? [b.field, s, b.name] : [b.field, s];
});
const KEY_TEXT = { 'Simple Key': 'INV_NAME_TOKEN_FAITH', 'Belltown House Key': 'INV_NAME_BELL_HOUSE_KEY', 'Dock Key': 'INV_NAME_DOCK_KEY',
  'Ward Key': 'INV_NAME_WARD_KEY', 'Ward Boss Key': 'INV_NAME_WARD_BOSS_KEY', 'Dock Demo Key': 'INV_NAME_DOCK_DEMO_KEY',
  'Architect Key': 'INV_NAME_ARCHITECT_KEY',
  // Sea of Sorrow's (1.1.33339)
  'Bay Island Lab Key': 'INV_NAME_BAY_LAB_KEY', 'Mansion Bedroom Key': 'INV_NAME_MANSION_BEDROOM_KEY', 'Fort Cell Key': 'INV_NAME_FORT_CELL_KEY' };
const KEYS = {};
// The doors' of js/quests.js LOCKS, and the ones a lock of PD_WAYS names.
for (const k of [...Object.keys(Q.LOCKS), ...EXTRAS.filter((x) => x[0] === 'lock' && x[5] && x[5].lockKey).map((x) => x[5].lockKey)]) KEYS[k] = N.text(KEY_TEXT[k] || fail(`no text for the key ${k}`));

/* ── Where in its room: each thing's point on the map ──
   As the game places a point of a scene on its map (GameMap.GetMapPosition, js/rooms.js mapPoint):
   x / width across its room's box and y / height up it, the scene's size its tk2dTileMap's
   (pickups.json sizes). Checked on the benches: each RestBench, placed so, has to fall by the
   bench pin the map itself draws (js/map.js PINS; the game sets those by hand, a few pixels off). */
const M = SS.map;
{
  const errs = [];
  for (const pin of M.PINS) {
    if (pin[0] !== 'bench') continue;
    const b = P.benches[pin[3].toLowerCase()], at = b && toRoom(pin[3], b[0], b[1]);
    if (at) errs.push([Math.hypot(at[0] - pin[1], at[1] - pin[2]), pin[3]]);
  }
  errs.sort((a, b) => a[0] - b[0]);
  const med = errs[Math.floor(errs.length / 2)][0];
  if (errs.length < 40 || med > 10) fail(`the benches don't fall by their pins (${errs.length} benches, median ${med.toFixed(1)} px): how a scene's point goes on the map needs reading again`);
  console.log(`benches against their pins: ${errs.length}, median ${med.toFixed(1)} px, worst ${errs.slice(-3).map(([e, s]) => s + ' ' + e.toFixed(0)).join(', ')}`);
}
/* ── Where the game wakes Hornet: SEATS ──
   Each respawn marker of pickups.json (tools/extract-pickups.py respawns: a bench's RestBench, a
   room's Death Respawn Marker), at its x and the ground her feet go on, placed as above. An
   additive scene (the Flea Caravan's) has no tilemap of its own and goes on its host's room, the
   scene without its last part, under its own name and, when no other scene loaded there names a
   marker the same, under the host's too (the save names the scene it's in). A marker in a room the
   map doesn't draw (an interior) has none: js/rooms.js restPoint takes the game's own pin for its
   bench, or the room's middle. The bench pins, which the game sets by hand, have to fall by their
   RestBenches' feet, as the RestBenches by them above. */
const SEATS = {};
{
  const toHost = new Map();   // host scene → marker name → its point (null: more than one scene names it)
  for (const [scene, marks] of Object.entries(P.respawns)) {
    // An interior has a tilemap of its own and isn't moved: only a scene without one takes a host.
    let host = scene;
    if (!P.sizes[scene]) while (host.includes('_') && !(P.sizes[host] && ROOM_OF.get(host))) host = host.slice(0, host.lastIndexOf('_'));
    for (const [name, [x, y, feet]] of Object.entries(marks)) {
      const at = toRoom(host, x, feet == null ? y : feet);
      if (!at) continue;
      (SEATS[scene] || (SEATS[scene] = {}))[name] = at;
      if (host === scene) continue;
      if (!toHost.has(host)) toHost.set(host, new Map());
      const m = toHost.get(host);
      m.set(name, m.has(name) ? null : at);
    }
  }
  for (const [host, m] of toHost) for (const [name, at] of m) if (at && !(SEATS[host] || {})[name]) (SEATS[host] || (SEATS[host] = {}))[name] = at;
  for (const k of Object.keys(SEATS).sort()) { const v = SEATS[k]; delete SEATS[k]; SEATS[k] = v; }
  const errs = [];
  for (const pin of M.PINS) {
    // A room with two benches (Slab_16, the Underworks' three) has a pin for each: the nearest.
    const seat = pin[0] === 'bench' && SEATS[R.roomPiece(pin[3]).toLowerCase()];
    const d = Object.entries(seat || {}).filter(([n]) => /^RestBench/.test(n)).map(([, p]) => Math.hypot(p[0] - pin[1], p[1] - pin[2]));
    if (d.length) errs.push([Math.min(...d), pin[3]]);
  }
  errs.sort((a, b) => a[0] - b[0]);
  const med = errs[Math.floor(errs.length / 2)][0];
  if (errs.length < 40 || med > 10) fail(`the benches' feet don't fall by their pins (${errs.length} benches, median ${med.toFixed(1)} px): pickups.json respawns need reading again`);
  console.log(`where Hornet wakes: ${Object.values(SEATS).reduce((n, s) => n + Object.keys(s).length, 0)} markers in ${Object.keys(SEATS).length} rooms; `
    + `the benches' feet against their pins: median ${med.toFixed(1)} px, worst ${errs.slice(-4).map(([e, s]) => s + ' ' + e.toFixed(0)).join(', ')}`);
}
// A thing's point: the first of its entries in pickups.json (…, x, y at the end) in that scene.
const lower = (s) => String(s || '').toLowerCase();
const entryAt = (entries, scene, want = () => true) => {
  for (const e of entries || []) {
    if (lower(e[0]) !== lower(scene) || !want(e)) continue;
    const [x, y] = e.slice(-2);
    const p = typeof x === 'number' ? toMap(scene, x, y) : null;
    if (p) return p;
  }
  return null;
};
const lyingAt = (save, scene) => entryAt((P.items[save] || {}).at, scene, (e) => LYING.test(e[1]));
const itemAt = (save, scene) => lyingAt(save, scene) || entryAt((P.items[save] || {}).at, scene);
const objectAt = (c) => {
  if (!Array.isArray(c)) return null;
  if (c[0] === 'any') { for (const x of c.slice(1)) { const p = objectAt(x); if (p) return p; } return null; }
  if (!['bool', 'int', 'geo'].includes(c[0])) return null;
  const o = (P.objects[lower(c[1])] || {})[c[2]];
  if (o && o.length) return toMap(c[1], o[0], o[1]);
  // A person's own bool (Mooshka's at Fleatopia): the person, in the room or a scene loaded over it.
  const n = (P.npcs[c[2]] || []).find((e) => hostOf(e[0]) === hostOf(c[1]) && typeof e[2] === 'number');
  return n ? toMap(n[0], n[2], n[3]) : null;
};
// What Act 3 moves (MOVED, above): each in ALSO, its key → its own check.
const MOVED_FROM = {};   // a moved thing's key → its own check, the one its first room's point goes by
for (const x of MOVED) {
  const items = x.list === 'piece' ? CO.PIECES : EXTRAS, same = JSON.stringify(x.own);
  const at = items.map((y, i) => (y[0] === x.kind && takes(y[2], x.own) ? i : -1)).filter((i) => i >= 0);
  if (at.length !== 1) fail(`MOVED ${x.kind} ${same}: ${at.length} entries have it`);
  const key = x.list + ':' + at[0], check = items[at[0]][2], first = x.list === 'piece' ? AT.pieces[at[0]] : items[at[0]][3];
  const room = (s) => (R.roomOf(s) || {}).scene;
  if (!room(x.scene) || room(x.scene) === room(first)) fail(`MOVED ${key}: ${x.scene} isn't another room of the map's than ${first}`);
  if (!(P.items[x.item] || {}).at || !P.items[x.item].at.some((e) => lower(e[0]) === lower(x.scene))) fail(`MOVED ${key}: no ${x.item} in ${x.scene} any more`);
  let there = x.there;
  if (x.bool) {
    // Its own bool there: under Black Thread World (gating.json), and in the thing's check, so the mark syncs.
    if (gateOf(x.scene, x.bool).world !== 'act3') fail(`MOVED ${key}: ${x.scene} ${x.bool} isn't Act 3's any more`);
    const b = ['bool', x.scene, x.bool];
    if (!boolsOf(check).some((c) => JSON.stringify(c) === JSON.stringify(b))) fail(`MOVED ${key}: its check doesn't take ${x.scene}'s bool (tools/completionist.js PIECE_FIX)`);
    there = ['any', b, ['all', ['flag', 'blackThreadWorld'], ['not', check]]];
  }
  const more = { kind: 'moved', act: 3 };
  if (x.more.foe) more.foe = N.text(x.more.foe);
  if (x.more.wish) more.wish = Q.CHAIN[x.more.wish] ? x.more.wish : fail(`MOVED ${key}: no wish ${x.more.wish}`);
  if (ALSO[key]) fail(`MOVED ${key} has another room already (${ALSO[key][0]}): ALSO holds one`);
  ALSO[key] = [x.scene, there, more];
  MOVED_FROM[key] = x.own;
}
/* What a person or a boss takes to another room (Albert's choices, 21-Oct-2026, from the Map's
   audit), in ALSO as what Act 3 moves, its point that person's or that boss's there (below):
   - Plinney (piece:<the four Needle upgrades> and person:plinney): Belltown's
     «hanging_bell_house_Pinsmith» opens on (!blackThreadWorld && spinnerDefeated) || (savedPlinney
     && blackThreadWorld), so in Act 3 his house is shut until he's rescued in Shellgrave, whose
     «Event Control» FSM («Plinney?») puts him in a battle there while blackThreadWorld, not
     savedPlinney and sawPlinneyLeft (set by Bellhart's Black Thread World). GameManager.StartAct3
     sets savedPlinney when he was never met (PinsmithMetBelltown false). 17 of the author's Act 3
     files had him away (Restore_Points1 23-34, Restore_Points3 26-30). A Needle upgrade had stays
     at Bellhart.
   - Moorwing (boss:moorwing): Greymoor_08's «Boss Scene Loader» loads its first arena only while
     visitedBellhart is false; once Bellhart is entered unbeaten, Greymoor_05's «Scene Control»
     («Boss Check») brings it to the Bellway's arena, greymoor_05_boss, from Act 2
     (VampireGnatBossInAltLoc). Restore_Points1 NODELrestoreData12 and restoreData16-17 have it so. */
const MOVED_BY = [
  ...CO.PIECES.map((p, i) => (p[0] === 'needle' ? ['piece:' + i, 'Shellgrave', { npc: 'plinney', person: 'PINSMITH' }] : null)).filter(Boolean),
  ['person:plinney', 'Shellgrave', { npc: 'plinney', person: 'PINSMITH' }],
  ['boss:moorwing', 'greymoor_05_boss', { foe: 'moorwing' }],
];
const MOVED_THERE = {
  plinney: { act: 3, there: ['all', ['flag', 'blackThreadWorld'], ['not', ['flag', 'savedPlinney']]], more: { npc: 'plinney', from: 'BELLHART' } },
  moorwing: { act: 2, there: ['all', ['flag', 'visitedBellhart'], ['not', ['flag', 'defeatedVampireGnatBoss']]], more: { skipped: 'BELLHART' } },
};
if (MOVED_BY.filter(([k]) => k.startsWith('piece:')).length !== 4) fail('MOVED_BY: the Needle has four upgrades');
if (!BOSSES.some((b) => b[0] === 'moorwing' && JSON.stringify(b[2]) === JSON.stringify(['flag', 'defeatedVampireGnatBoss']))) fail('MOVED_BY: Moorwing\'s check changed');
for (const [key, scene, who] of MOVED_BY) {
  const m = MOVED_THERE[who.npc || who.foe];
  if (!onMap(scene)) fail(`MOVED_BY ${key}: ${scene} isn't on the map`);
  if (ALSO[key]) fail(`MOVED_BY ${key} has another room already (${ALSO[key][0]}): ALSO holds one`);
  // A piece goes there only while not had (had, it stays where it was: Bellhart).
  const own = key.startsWith('piece:') ? CO.PIECES[+key.slice(6)][2] : null;
  ALSO[key] = [scene, own ? ['all', ...m.there.slice(1), ['not', own]] : m.there, { kind: 'moved', act: m.act, ...m.more }];
}
/* A thing at the place a playerData value names (Albert's choices, 21-Oct-2026, from the Map's
   audit): PLACES, key → { at: [[scene, check, act?]], guide, why }: the other places it may be at, each
   with the check that says the game has it there now (and the Act it's there from, when later than
   the thing's: the caravan reaches the Blasted Steps and Fleatopia in Act 2); with a save that says none, its own room; guide:
   Free mode shows them all too; why, what moves it, for its card (js/app-map.js mapPlace…_<why>).
   - The Flea Brew (tools:flea-brew): Grishkin gives it at the caravan's later stops, its «Give
     Brew» in greymoor_08_caravan (its own room, AT), coral_judge_arena and aqueduct_05_caravan, by
     CaravanTroupeLocation (1 Greymoor, 2 the Blasted Steps, 3 Fleatopia; 0, the Marrow, has no
     brew: Greymoor's, where it goes next). Over the 88 files: 0 in 35 (none holds it), 1 in 10, 2
     in 4, 3 in 39 (all hold it).
   - The Bell Eater (boss:bell-eater): once it has appeared and until it's beaten, it waits at the
     Bellway FastTravelNPCLocation names (Bellway_Centipede_additive's «This Scene?»), the station
     the Bellbeast's pins name by the same values (below, with the tasks). Free mode: its arena only. */
const PLACES = {
  'tools:flea-brew': { at: [['coral_judge_arena', ['all', ['min', 'CaravanTroupeLocation', 2], ['not', ['min', 'CaravanTroupeLocation', 3]]], 2],
    ['aqueduct_05_caravan', ['min', 'CaravanTroupeLocation', 3], 2]], guide: true, why: 'caravan' },
};
const XY = {};
const STATION_AT = new Map();   // FastTravelNPCLocation → [its Bellway's scene, its pin] (the Bellbeast's pins, with the tasks below)
const put2 = (key, p) => { if (p) XY[key] = p; };
CO.PIECES.forEach((p, i) => {
  const scene = AT.pieces[i], c = movedOwn('piece', p) || p[2];
  put2('piece:' + i, objectAt(c) || (OLD_HEARTS[c[1]] ? itemAt(OLD_HEARTS[c[1]], scene) : null));
});
/* A Tool lying in its room is where it lies. One a shop sells, lying nowhere there, waits for its
   vendor's point (wayAt, below): what else in the room names it is no place of its own (the
   Snitchflies' FSMs at the Blasted Steps, which stop hiding from whoever wears the Thief's Mark
   Grindle sells there). */
const soldOnly = (id, names, scene) => (WAY_OF['tools:' + id] || {}).kind === 'shop' && !names.some((n) => lyingAt(n, scene));
for (const ids of CO.COUNTED) {
  const id = ids[0], scene = AT.tools[id], hand = HAND.tools[id], names = ids.flatMap((x) => CO.TOOLS[x]);
  if (!hand && soldOnly(id, names, scene)) continue;
  put2('tools:' + id, hand ? entryAt((P.items[hand[0]] || {}).at, scene) : names.map((n) => itemAt(n, scene)).find(Boolean));
}
for (const id of OTHER_TOOLS) {
  const scene = AT.tools[id], hand = OTHER_HAND[id];
  if (!hand && soldOnly(id, CO.TOOLS[id], scene)) continue;
  put2('tools:' + id, hand ? entryAt((P.items[hand[0]] || {}).at, scene) : CO.TOOLS[id].map((n) => itemAt(n, scene)).find(Boolean));
}
// A thing's other room (ALSO): where it lies there (a Tool by its save names, what Act 3 moves by its
// item; a shop's, at its vendor: below).
for (const [key, [scene, , way]] of Object.entries(ALSO)) {
  if (way && (way.kind === 'shop' || way.npc || way.skipped)) continue;   // at the vendor, the person, the boss: below
  const names = key.startsWith('tools:') ? CO.TOOLS[key.slice(6)] : [MOVED.find((x) => MOVED_FROM[key] === x.own).item];
  put2(key + ':found', names.map((n) => itemAt(n, scene)).find(Boolean) || fail(`${key} has no point in ${scene}`));
}
/* Silkshot's three repairs (js/how.js TRAPS, its variants), read in the game's files (18-Oct-2026):
   the Ruined Tool (Broken SilkShot, a keyitem extra, lying in Shadow_Weavehome) is taken by one of
   three, and the Silkshot is that one's: Peak_12's «Webshot Scene» (its «Repair webshot» FSM, a rune
   desk: WEB_SHOT_WORKSHOP_PROMPT «Repair the Ruined Tool?», then WebShot Weaver), and the ShopItems
   «Forge SilkShot» and «Architect SilkShot» (each upgradeFromItem Broken SilkShot, requiredItem one
   Tool Metal; shown once the Forge Daughter or the Twelfth Architect has mentioned it, which they do
   to whoever holds the Ruined Tool: ForgeDaughterMentionedWebShot, ArchitectMentionedWebShot). The
   first repair takes the Ruined Tool (its Amount 0 after), so the other two can't follow; a vendor
   gone (LEFT, below) closes theirs before it.
   VARIANTS  key → { item: the Ruined Tool's EXTRAS index, at: [[variant, save name, scene, act]] }:
   variant the js/data.js attack id, act the first Act it can be done in there; each at the point of what takes the Ruined Tool there
   (pickups.json items: the FSM), XY key in the thing's own AT room, key + ':' + variant in the
   others.
   LEFT  a vendor the game takes away for good → the check that says it has: the Twelfth Architect
   (Under_17's «Architect Scene Control», a PlayerDataTestResponse on ArchitectLeft, switches off
   «Architect Scene», him and his shop, for «Architect Final_Scene»; 21 of the author's saves). His
   shop's pin goes, and his Silkshot. */
const LEFT = { 'twelfth-architect': ['flag', 'ArchitectLeft'] };
for (const v of Object.keys(LEFT)) if (!VENDORS[v]) fail(`LEFT: ${v} is no vendor`);
const VARIANTS = {};
{
  const ID = { 'WebShot Weaver': 'original', 'WebShot Architect': 'architect', 'WebShot Forge': 'forge' };
  const ITEM = 'Broken SilkShot';
  const trap = H.TRAPS.find((x) => x.variants), key = 'tools:' + trap.thing[1];
  const attacks = (D.TOOLS.find((x) => x.id === trap.thing[1]).attacks || []).filter((a) => a.variant).map((a) => a.id);
  const item = EXTRAS.findIndex((x) => x[0] === 'keyitem' && x[4] && x[4].key === 'INV_NAME_BROKEN_SILKSHOT');
  if (item < 0) fail(`the ${ITEM} has no keyitem extra`);
  const room = (s) => (R.roomOf(s) || {}).scene;
  /* Its Act: the earliest of the 100%'s things in that room, else in its area (js/collectibles.js
     WHERE, the Map's Acts): the Forge Daughter's Act 1, the Architect's and Mount Fay's Act 2. */
  const hundred = [...Object.entries(AT.tools).map(([id, sc]) => [sc, (CO.WHERE.tools[id] || [])[0]]),
    ...['crests', 'skills', 'arts'].flatMap((cat) => Object.entries(AT[cat]).map(([id, sc]) => [sc, (CO.WHERE[cat][id] || [])[0]])),
    ...CO.PIECES.map((x, i) => [AT.pieces[i], x[1]])].filter(([sc, a]) => sc && a);
  const actAt = (scene) => {
    for (const same of [(sc) => room(sc) === scene, (sc) => R.areaOf(sc) === R.areaOf(scene)]) {
      const acts = hundred.filter(([sc]) => same(sc)).map(([, a]) => a);
      if (acts.length) return Math.min(...acts);
    }
    return fail(`${scene}: no Act for a repair there`);
  };
  const at = trap.variants.map((v) => {
    const id = ID[v.save] || fail(`${v.save}: no variant id`);
    if (!attacks.includes(id)) fail(`${v.save}: ${id} isn't one of js/data.js ${trap.thing[1]}'s variants`);
    const scenes = v.way.kind === 'shop' ? [personScene(v.way.vendor)] : given(v.save);
    if (scenes.length !== 1 || !onMap(scenes[0])) fail(`${v.save} is repaired in ${scenes.join(', ') || 'no room'}: read its scene again`);
    const scene = room(scenes[0]);
    const p = entryAt((P.items[ITEM] || {}).at, scene) || fail(`nothing takes the ${ITEM} in ${scene}`);
    put2(room(AT.tools[trap.thing[1]]) === scene ? key : key + ':' + id, p);
    return [id, v.save, scene, actAt(scene)];
  });
  if (!at.some(([, , s]) => s === room(AT.tools[trap.thing[1]]))) fail(`${key}'s own room isn't one of its repairs`);
  VARIANTS[key] = { item, at };
}
for (const cat of ['crests', 'skills', 'arts']) {
  for (const [id, hand] of Object.entries(HAND[cat])) {
    const scene = AT[cat][id];
    put2(cat + ':' + id, cat === 'arts' ? entryAt(P.fields[hand[0]], scene) : entryAt((P.items[hand[0]] || {}).at, scene));
  }
}
EXTRAS.forEach((x, i) => {
  const c = x[2];
  if (LATE_XY.has(i)) { put2('extra:' + i, LATE_XY.get(i)()); return; }
  const door = SCENE_AT.get(i);
  if (door && !door[0] && !door[1]) {
    /* At its scene's origin: where the game drops it, the arena that gives it once won (below:
       Cog_07's Pristine Core), not the room's corner. */
    if (!(x[5] && x[5].fight)) fail(`${x[3]} ${JSON.stringify(c)} is at its scene's origin: read where it stands (HOLDER)`);
    return;
  }
  put2('extra:' + i, objectAt(c) || (c[0] === 'relic' || c[0] === 'memento' ? itemAt(c[1], x[3]) : door ? toMap(x[3], door[0], door[1]) : null));
});
/* An extra whose own object is in a room the map draws, yet off its scene: parked until the game
   moves it, at its room's middle. Since its parents' turns count (tools/scene_place.py, 16-Oct-2026)
   these are the only ones; a new one is read again (a turn missed, or a patch that moved it). */
// Read on 16-Oct-2026: Aqueduct_04's planks, under its floor (the others it had, Slab_21's lock
// among them, are wholly off their scenes: out of the Map since 13-Dec-2026, neverHad).
const PARKED = new Set(['Aqueduct_04/drop_planks']);
{
  const parked = [];
  EXTRAS.forEach((x, i) => {
    if (XY['extra:' + i] || LATE_XY.has(i) || (x[5] && x[5].fight)) return;
    // A way whose check also takes the save's flags (any) is still named by its own object.
    const c = x[2][0] === 'any' ? x[2].slice(1).find((y) => ['bool', 'int', 'geo'].includes(y[0])) || x[2] : x[2], door = SCENE_AT.get(i);
    const own = door || (['bool', 'int', 'geo'].includes(c[0]) && (P.objects[lower(c[1])] || {})[c[2]]);
    const r = R.roomOf(x[3]), box = r && r.exact && M.ROOMS[r.scene];
    if (own && own.length && box && box[2]) parked.push(`${x[3]}/${c[0] === 'bool' || c[0] === 'int' || c[0] === 'geo' ? c[2] : x[4] && x[4].en}`);
  });
  const fresh = parked.filter((k) => !PARKED.has(k));
  if (fresh.length) fail(`off their scene, in a room the map draws: ${fresh.join('; ')}: read them again (PARKED)`);
  console.log(`parked off their scene (their room's middle): ${parked.length}`);
}
for (const [id, obj] of Object.entries(PEOPLE_OBJ)) put2('person:' + id, entryAt(P.npcs[obj], PEOPLE[id]));
for (const [field, scene] of BELLS) { const b = P.benches[lower(scene)]; put2('bell:' + field, b && toMap(scene, b[0], b[1])); }
for (const [quest, f] of Object.entries(Q.FROM)) {
  // The Bay's has no pivot: the board itself («Quest_Board Bay Variant», the same before and after the assault).
  if (f.board) put2('board:' + lower(f.board), entryAt(P.npcs['Quest Board Pivot'], f.board) || entryAt(P.npcs['Quest_Board Bay Variant'], f.board) || fail(`no Wishwall in ${f.board} (pickups.json npcs)`));
}

/* ── What has no object of its own: where whoever stands for it is (Albert's choice, 13-Oct-2026,
   the Map's hand fixes dropped). Each at its point in its room, as the rest:
     a vendor and Shakra   the person who sells (WHO: their NpcDialogueTitle key, people.json), and
                           what a vendor sells, there too (its way: js/how.js shop, js/shop.js SHOP)
     who offers a wish     the person (GIVER), and what a wish gives, at its Wishwall or giver
     a person's gift       that person (js/how.js npc, challenge, fleas)
     a boss and its drop   the boss in its arena: what in the scene points at its Journal record
                           (pickups.json records: the enemy carrying it, else its fight's FSM),
                           brought to the scene's edge when it waits just off it
     a gauntlet            its arena, the middle of its BattleScene's waves (pickups.json battles):
                           the one its check names (its object, or the flag it sets once won), else
                           the only one
     a lost flea           the flea in its room (pickups.json fleas), or the script that sets its
                           flag (fields: the Huge Flea, Kratt, Vog), as the melodies and the extras
                           whose flag has no room (HAND_PIECE, HAND_EXTRA)
     a key's door          its ItemReceptacle, when its room has only one (pickups.json locks)
   A point at its scene's origin or off it is something parked until the game moves it: not used.
   An interior the map doesn't draw (a point, or none) keeps its room's point: the game puts nothing
   of it anywhere else. Every person named here has to stand in that room (people.json), or the
   generator stops: a patch moved them. */
const PP = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'people.json'), 'utf8'));
const WHO = { grindle: 'GRINDLE', pebb: 'BB_SHOPKEEP', frey: 'BELLHART_SHOPKEEP', mort: 'PILGRIM_REST_SHOP', 'twelfth-architect': 'ARCHITECT',
  jubilana: 'CITY_MERCHANT', shakra: 'MAPPER', plinney: 'PINSMITH', eva: 'CREST_UPG_SHRINE', pinstress: 'PINSTRESS', loddie: 'LADYBUG_LARGE',
  lumble: 'DICE_PILGRIM', mooshka: 'FLEAMASTER', 'forge-daughter': 'FORGEDAUGHTER', 'mottled-skarr': 'ANT_MERCHANT', scrounge: 'BELLHART_RELICDEALER',
  squill: 'BAY_SHOPKEEP', scratch: 'BAY_MANSION_ATTENDANT' };
// Who offers the wishes of each room js/quests.js FROM names (one mark per room): the Couriers in
// Bellhart, the Bartender at the Halfway House (Nuu's is the Journal's), the Caretaker in the Songclave…
// Fleatopia's Mr Mushroom (Aqueduct_05) has nobody of his in the room (null): the wish is taken at
// the object whose script offers it, the Mr Mushroom Tablet (kb/data/game/wishes.json offers).
const GIVER = { Belltown_Room_pinsmith: 'PINSMITH', Bone_East_Umbrella: 'SEAMSTRESS', Belltown: 'COURIERS_SHOP', Halfway_01: 'HH_BARTENDER',
  Belltown_Room_doctor: 'DOCTOR', Crawl_08: 'BLUE_SCIENTIST', aqueduct_05_festival: 'FLEAMASTER', Song_09b: 'GOURMAND_SERVANT',
  Room_Huntress: 'HUNTRESS', Mosstown_02c: 'MOSSCREEP', Aqueduct_05: null, Room_Pinstress: 'PINSTRESS', Dust_Shack: 'DUST_TRADERS_1',
  Bone_10: 'FLEAMASTER', Room_Witch: 'SHELLWOOD_WITCH', Song_Enclave: 'CHURCHKEEPER', Sprintmaster_Cave: 'SPEEDMASTER',
  Coral_37: 'STEEL_SENTINEL', Bone_Steel_Servant: 'STEEL_SERVANT',
  // Sea of Sorrow's: Meego atop the Scourer's Fort, Saltservant Scratch, Peep outside the Salty Shell and Gurly inside.
  Bay_Fort_12: 'BAY_SMEEBUG', Bay_Mansion_Interior: 'BAY_MANSION_ATTENDANT', Bay_Island_Tavern: 'BAY_TAVERN_LOOKOUT',
  Bay_Island_Tavern_Interior: 'BAY_TAVERN_BARTENDER' };
// A wish someone else than the room's GIVER offers there, a mark of their own: Nuu's (the Journal) in
// Creige's Halfway House.
const GIVER_QUEST = { Journal: 'HUNTER_FAN' };
for (const f of Object.values(Q.FROM)) for (const n of f.npc || []) if (!(n in GIVER)) fail(`nobody stands for the wishes offered in ${n}: GIVER needs reading again`);
// The first of a person's spots in a room, where the game places it (null in an interior); they have to stand there.
const personAt = (key, scene) => {
  const spots = ((PP.people[key] || fail(`${key} isn't in people.json`)).spots).filter(([sc]) => lower(sc) === lower(scene));
  if (!spots.length) fail(`${key} doesn't stand in ${scene} (people.json): WHO or GIVER needs reading again`);
  for (const [, , x, y] of spots) { const p = typeof x === 'number' ? toMap(scene, x, y) : null; if (p) return p; }
  return null;
};
// Each point whoAt gives → [who, scene], so what's placed at a vendor follows them in Act 3 (SHOP_ACT3, below).
const AT_WHO = new WeakMap();
const whoAt = (npc, scene) => {
  const p = WHO[npc] ? personAt(WHO[npc], scene) : fail(`no person for ${npc} in WHO`);
  if (p) AT_WHO.set(p, [npc, lower(scene)]);
  return p;
};
/* Where a wish nobody offers in person is taken: the object whose FSM offers a wish of that room
   (tools/extract-wishes.py offers), or the generator stops: there's always one, or a patch moved it. */
const OFFERS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'wishes.json'), 'utf8')).offers
  || fail('wishes.json has no offers: run tools/extract-wishes.py again');
const offerAt = (scene) => {
  const at = Object.entries(Q.FROM).filter(([, f]) => (f.npc || []).some((n) => lower(n) === lower(scene)))
    .flatMap(([q]) => (OFFERS[q] || []).filter(([sc]) => lower(sc) === lower(scene)));
  if (!at.length) fail(`nobody offers the wishes of ${scene} (GIVER null), and no object of the scene does: GIVER needs reading again`);
  return at.map(([sc, , x, y]) => toMap(sc, x, y)).find(Boolean) || null;
};
const giverAt = (scene) => (GIVER[scene] ? personAt(GIVER[scene], scene) : offerAt(scene));
// A point inside its scene: one at the scene's origin, or off it, is parked until the game moves it.
const inScene = (scene, x, y) => {
  const size = P.sizes[lower(scene)];
  return typeof x === 'number' && size && (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) && x > 0 && y > 0 && x < size[0] && y < size[1];
};
// A boss where it is in its arena: the first enemy carrying its Journal record there, else what names
// it. One waiting just off its scene (the Widow above, Groal under the swamp) comes in where it waits:
// its point is brought to the scene's edge. One at the scene's origin is parked: not used.
const foeAt = (foe, scene) => {
  const at = FOE_POINT[foe];
  return at && lower(at[0]) === lower(scene) ? toMap(hostOf(scene), at[1], at[2]) : recordAt(bookOf(foe), scene);
};
/* A Journal entry's enemy in a scene: the first carrying its record there, else what names it. When
   only something parked at the scene's origin names it, the scene's one arena (its BattleScene's
   point, pickups.json battles): Weave_03's pair of Moss Mothers, whose EnemyDeathEffects carry no
   record (the «Battle End» FSM under «Boss Scene», at the origin, counts their kill), fight in its
   arena at the room's west end, not at the room's middle the Map otherwise falls back to (read in
   the scene, 24-Oct-2026). A boss the game makes from its prefab (SS.journalHow 'spawn': nothing in
   the scene names its record) in a room where one other boss's record is: that boss's arena, the
   one they share. Tormented Trobbio, on Trobbio's stage in Library_13 (his spawner at (77.1, 16.3),
   Trobbio at (73.8, 16.4), read in the scene on 24-Oct-2026), not at the room's middle. Left at
   their room's middle, which is in their arena (read in the scenes the same day):
     · the Last Judge, made from its prefab too, alone in Coral_Judge_Arena, its arena whole (its
       object waits off the scene above the Great Gate and leaps in: brought to the edge, it would
       sit in the room's corner);
     · the Far Fields' Savage Beastfly, whose record only bone_east_08_boss_beastfly carries (loaded
       over Bone_East_08 by its «Boss Beastfly Loader»), on the Beastfly itself waiting in the lava
       under the floor (81, 0.5): brought to the edge, it would sit on the room's bottom, farther
       from the arena it shares with the Fourth Chorus (its Home Point at (80.8, 14.7)) than the
       middle is.
   A record in a scene the Map can't place (Lost Lace's cocoon) is placed below (BOSS_PIN). */
/* Two of Sea of Sorrow's bosses whose record nothing in their room carries (read in the scenes,
   12-Dec-2026): Captain Blueblood in the Bay's assault (he flees; his object), and Plasmidia, whose
   record her Extract sequence gives (her object). */
const FOE_POINT = { 'captain-blueblood': ['bay_01_boss', 124.78, 11.96], plasmidia: ['Bay_Cave_10', 35, 17.28] };
const BOSS_KEYS = new Set(BOSSES.map(([foe, , , , more]) => (bookOf((more && more.of) || foe) || {}).key).filter(Boolean));
const recordAt = (e, scene) => {
  const host = hostOf(scene);   // a boss scene's room (toMap)
  const size = P.sizes[host];
  const named = ((e && P.records[e.key]) || []).filter(([sc]) => lower(sc) === lower(scene));
  if (!named.length && e && BOSS_KEYS.has(e.key) && SS.journalHow[e.key] === 'spawn') {
    const others = [...BOSS_KEYS].filter((k) => k !== e.key && (P.records[k] || []).some(([sc]) => lower(sc) === lower(scene)));
    if (others.length === 1) return recordAt(J.BOOK.find((x) => x.key === others[0]), scene);
  }
  const hits = named.filter(([, , , x, y]) => typeof x === 'number' && (Math.abs(x) > 0.5 || Math.abs(y) > 0.5));
  const first = (l) => l.find(([, comp]) => /^EnemyDeathEffects/.test(comp)) || l[0];
  const hit = first(hits.filter(([, , , x, y]) => inScene(host, x, y))) || first(hits);
  const arenas = P.battles[lower(scene)] || [];
  if (!hit && named.length && arenas.length === 1 && inScene(host, arenas[0][1], arenas[0][2])) return toMap(host, arenas[0][1], arenas[0][2]);
  if (!hit || !size) return null;
  const clamp = (v, n) => Math.min(Math.max(v, 1), n - 1);
  return toMap(host, clamp(hit[3], size[0]), clamp(hit[4], size[1]));
};
// What a wish gives: at the Wishwall it's on, else at who offers it.
const wishAt = (quest, scene) => {
  const f = Q.FROM[quest] || {};
  if (f.board && lower(f.board) === lower(scene)) return XY['board:' + lower(f.board)] || null;
  const n = (f.npc || []).find((x) => lower(x) === lower(scene));
  return n ? (GIVER_QUEST[quest] ? personAt(GIVER_QUEST[quest], n) : giverAt(n)) : null;
};
// A thing's point by the way its room came from (WAY_OF).
const wayAt = (key, scene) => {
  const w = WAY_OF[key];
  if (!w || !scene) return null;
  if (w.kind === 'shop') return whoAt(w.vendor, w.vendor === 'shakra' ? 'Belltown' : scene);
  if (w.kind === 'wish' && w.by && lower(endScene(w.quest)) === lower(scene)) return entryAt(ENDS[w.quest], scene);
  if (w.kind === 'wish') return wishAt(w.quest, scene);
  if (w.kind === 'boss') return foeAt(w.foe, scene);
  if (['npc', 'challenge', 'fleas'].includes(w.kind)) return XY['person:' + w.npc] && lower(PEOPLE[w.npc]) === lower(scene) ? XY['person:' + w.npc] : whoAt(w.npc, scene);
  return null;
};
// A flag's script in a room (pickups.json fields).
const fieldAt = (flag, scene) => entryAt(P.fields[flag], scene);
// Kratt, strung up in Greymoor_24: no script there names his flag, he stands there himself; and
// Mooshka at the Blasted Steps, who gives his Spool Fragment there; Cardinius, who plays the Vaultkeeper's Melody.
// Or the piece itself lying there once it's won (the Flea Games' Pale Oil, on the festival's piñata
// in aqueduct_05_festival, a scene loaded over Aqueduct_05 that shares its place).
const PIECE_SAVE = { 'pale-oil': 'Pale_Oil' };
const PIECE_WHO = { CaravanLechReturnedToCaravan: 'FLEA_LECH', MetCaravanTroupeLeaderJudge: 'FLEAMASTER', HasMelodyLibrarian: 'LIBRARIAN_RELIC' };
// A room's lost flea: the flea itself (in its cage, barrel, branches, asleep…), else what wakes it.
const fleaIn = (scene) => {
  const all = (P.fleas[lower(scene)] || []).filter((f) => f[1] || f[2]);
  return all.find((f) => !/ (Activation|Scene)$/.test(f[0])) || all[0] || null;
};
// The people of PEOPLE with no object of theirs placed (PEOPLE_ROOM's, or none there).
for (const id of Object.keys(PEOPLE)) if (!XY['person:' + id] && WHO[id]) put2('person:' + id, whoAt(id, PEOPLE[id]));
// The vendors, Shakra and who offers a wish.
for (const [v, scenes] of Object.entries(VENDORS)) scenes.forEach((sc, i) => put2((v === 'shakra' ? 'shakra:' : 'shop:' + v + ':') + i, whoAt(v, sc)));
/* A vendor who stands elsewhere in the room in Act 3 (its scene's Black Thread World object), by
   vendor and scene: the object (pickups.json npcs) and its point in the scene, read in the game's
   files on 30-Oct-2026. Jubilana's Songclave stall moves to the room's east corner (the Black
   Thread World «City Merchant Enclave»; the Normal World one, at 78.99, 8.14, is people.json's).
   XY key + ':act3': the Map takes it in a game in Act 3. Her shop's mark, and everything placed at
   her there (what she sells, the Seal Chit she hands over: whoAt's points, AT_WHO), below, once
   every point is in: not at her Act 2 stall, by the Songclave's Wishwall, while she stands at the
   east corner (Albert's save 4, 30-Oct-2026). Read again in every vendor's and trader's scenes
   (each object with their NpcDialogueTitle, 30-Oct-2026): she is the only one the game moves within
   a room in Act 3; the others are switched on or off where they stand (tools/gen-people.js SHOPS). */
const SHOP_ACT3 = { jubilana: { song_enclave: ['City Merchant Enclave', 101.47, 7.59] } };
const ACT3_AT = new Map();   // 'vendor:scene' → their Act 3 point on the map
for (const [v, at] of Object.entries(SHOP_ACT3)) for (const [sc, [obj, x, y]] of Object.entries(at)) {
  const i = (VENDORS[v] || []).indexOf(sc);
  if (i < 0) fail(`SHOP_ACT3: ${v} doesn't sell in ${sc}`);
  if (!(P.npcs[obj] || []).some((e) => lower(e[0]) === sc && Math.abs(e[2] - x) < 0.01 && Math.abs(e[3] - y) < 0.01)) fail(`SHOP_ACT3: no ${obj} at ${x}, ${y} in ${sc} (pickups.json): read it again`);
  ACT3_AT.set(v + ':' + sc, toMap(sc, x, y) || fail(`SHOP_ACT3: ${v}'s point in ${sc} is off the scene`));
}
// A thing's other room when a vendor sells it there (ALSO): at the vendor, as what it sells there already.
for (const [key, also] of Object.entries(ALSO)) if (also[2] && also[2].kind === 'shop') put2(alsoKey(key, also), whoAt(also[2].vendor, also[0]) || fail(`${key}: no point for ${also[2].vendor} in ${also[0]}`));
for (const n of Object.keys(GIVER)) put2('giver:' + lower(n), giverAt(n));
// What a person or a boss takes to another room (MOVED_BY): where that person stands there, where that boss is fought.
for (const [key, scene, who] of MOVED_BY) {
  put2(key + ':found', (who.person ? personAt(who.person, scene) : foeAt(who.foe, scene)) || fail(`${key}: no point in ${scene}`));
}
// What a vendor sells that isn't of the 100% (EXTRAS more.vendor: Frey's furnishings), at the vendor.
EXTRAS.forEach((x, i) => { if (x[5] && x[5].vendor) put2('extra:' + i, whoAt(x[5].vendor, x[3])); });
// The places a thing may be at (PLACES): Grishkin at each caravan stop.
for (const [scene] of PLACES['tools:flea-brew'].at) put2('tools:flea-brew:' + lower(scene), entryAt(P.items['Flea Brew'].at, scene) || fail(`no Grishkin in ${scene}`));
/* Who offers the wishes of each room, by name, and the mark that stands for them there already, if
   any (Albert's choice, 15-Oct-2026: each person once in a room): a person of PEOPLE, a vendor of
   VENDORS, or one of the traders js/people.js adds to the shops (tools/gen-people.js TRADERS, the
   first of their spots). The Map lists the wishes on that mark instead of drawing another. */
const TRADER = { COURIERS_SHOP: 'couriers', MOSSCREEP: 'druid', HH_BARTENDER: 'creige', BAY_TAVERN_BARTENDER: 'gurly' };
const sameRoom = (a, b) => !!(a && b) && lower((R.roomOf(a) || {}).scene || a) === lower((R.roomOf(b) || {}).scene || b);
/* Whose name a giver's mark carries, when it isn't their people.json key's: Songclave's «Enclave
   Caretaker» object is filed under CHURCHKEEPER (the Chapel Maid's title), but the wish it offers
   says who asks (Silk and Soul's line, Q_SOUL_SNARE_LOC: «Caretaker of Songclave») and the wiki's
   Caretaker page gives him Silk and Soul (31-Oct-2026: the mark was named «Chapel Maid»). */
const GIVER_NAME = { Song_Enclave: 'CARETAKER' };
const GIVERS = {};
/* Who offers wishes, and the Wishwalls, the game takes away when Act 3 begins (kb/data/game/gating.json
   people: every one of them in that scene is under its «Normal World»; 13-Dec-2026): 'giver:<scene>' or
   'board:<scene>', the Map's keys. Crull and Benjin, dead in their shack, Mooshka's first camp in the
   Marrow and Bone Bottom's Wishwall. STAYS: one whose place another takes there, in Act 3: the Runt,
   the Huntress's (Runtfeast). */
const WISH_GONE = [];
{
  const STAYS = { Room_Huntress: 'HUNTRESS_RUNT' };
  const world = (scene, who) => ((GATING.people || fail('gating.json has no people: run tools/extract-gating.py again'))[lower(scene)] || {})[who];
  for (const [scene, key] of Object.entries(GIVER)) {
    if (!key || world(scene, key) !== 'normal') continue;
    if (STAYS[scene]) { if (world(scene, STAYS[scene]) !== 'act3') fail(`${STAYS[scene]} no longer takes ${key}'s place in ${scene}: STAYS needs reading again`); continue; }
    WISH_GONE.push('giver:' + lower(scene));
  }
  for (const scene of new Set(Object.values(Q.FROM).map((f) => f.board).filter(Boolean))) if (world(scene, 'QUEST_BOARD') === 'normal') WISH_GONE.push('board:' + lower(scene));
  /* And the wishes offered only before it (js/quests.js when: every group of its tests asks for
     blackThreadWorld false), as 'wish:<quest>': Pilgrim's Rest Supplies, Mort gone, and Bone Bottom
     Supplies, Flick moved to the Survivors' Camp (14-Dec-2026, a player's report). */
  for (const [q, e] of Object.entries(Q.CHAIN)) if (e.when && e.when.every((all) => all.some((t) => t.field === 'blackThreadWorld' && t.op === '==' && t.value === false))) WISH_GONE.push('wish:' + q);
  for (const k of ['giver:dust_shack', 'board:bonetown', 'wish:Courier Delivery Pilgrims Rest']) if (!WISH_GONE.includes(k)) fail(`${k} stays in Act 3 now: the people of gating.json (a wish: js/quests.js when) need reading again`);
}
for (const [scene, key] of Object.entries(GIVER)) {
  if (!key) { GIVERS[scene] = null; continue; }
  const named = GIVER_NAME[scene] || key;
  const ks = [named + '_SUPER', named + '_MAIN', named + '_SUB'].filter((k) => k in N.EN || k in N.ES);
  const id = Object.keys(WHO).find((x) => WHO[x] === key);
  const shop = id && (VENDORS[id] || []).findIndex((sc) => sameRoom(sc, scene));
  const mark = id && sameRoom(PEOPLE[id], scene) ? 'person:' + id : id && shop >= 0 ? (id === 'shakra' ? 'shakra:' : 'shop:' + id + ':') + shop
    : TRADER[key] ? 'shop:' + TRADER[key] + ':0' : null;
  GIVERS[scene] = [key, ks.length ? N.text(ks.join('+')) : fail(`no name for ${key} (GIVER)`), mark];
}
// GIVER_QUEST's, under 'room:who' (QUEST_GIVER: the wish → that id), with their own mark and point.
const QUEST_GIVER = {};
for (const [quest, key] of Object.entries(GIVER_QUEST)) {
  const scene = ((Q.FROM[quest] || {}).npc || [])[0] || fail(`${quest} isn't offered by anyone (GIVER_QUEST)`);
  const id = scene + ':' + lower(key), ks = [key + '_SUPER', key + '_MAIN', key + '_SUB'].filter((k) => k in N.EN || k in N.ES);
  QUEST_GIVER[quest] = id;
  GIVERS[id] = [key, ks.length ? N.text(ks.join('+')) : fail(`no name for ${key} (GIVER_QUEST)`), null];
  put2('giver:' + lower(id), personAt(key, scene));
}
// The 100% with no point of its own: by its way, the flea, or the script setting its flag.
CO.PIECES.forEach((p, i) => {
  const key = 'piece:' + i, scene = AT.pieces[i];
  if (XY[key] || !scene) return;
  const flea = p[2][0] === 'flag' && /^SavedFlea_/.test(p[2][1]) ? fleaIn(scene) : null;
  put2(key, flea ? toMap(scene, flea[1], flea[2]) : HAND_PIECE[p[2][1]] ? fieldAt(p[2][1], scene) || (PIECE_WHO[p[2][1]] && personAt(PIECE_WHO[p[2][1]], scene))
    || (PIECE_SAVE[p[0]] && lyingAt(PIECE_SAVE[p[0]], scene))
    : wayAt(key, scene));
});
for (const cat of ['tools', 'crests', 'skills', 'arts']) for (const [id, scene] of Object.entries(AT[cat])) if (!XY[cat + ':' + id]) put2(cat + ':' + id, wayAt(cat + ':' + id, scene));
put2('everbloom', wayAt('everbloom', AT.everbloom));
// The extras whose flag has no room (HAND_EXTRA), and the relics an NPC hands over (RELIC_ROOM: Jubilana, Grindle).
const RELIC_WHO = { 'Seal Chit City Merchant': 'jubilana', 'Psalm Cylinder Grindle': 'grindle' };
/* A Void Mass kept by the flag an arena sets once won (Dust_11's two, silkFarmAbyssCoresCleared): at
   the middle of the Void Masses its waves hold (pickups.json battles' cores), where the game draws
   them, not at the script that names the flag (Styx). It has to have them, or the generator stops. */
const coresOf = (flag, scene) => {
  const b = (P.battles[lower(scene)] || []).find((x) => x[3] === flag);
  return b && b[4] && b[4].length ? b[4] : null;
};
EXTRAS.forEach((x, i) => {
  const c = x[2];
  if (XY['extra:' + i]) return;
  const core = x[0] === 'spawn' && x[4] && x[4].key === 'NAME_BLACK_THREAD_CORE';
  if (core && c[0] === 'flag') {
    const cores = coresOf(c[1], x[3]) || fail(`the Void Mass of ${c[1]} (${x[3]}): no arena that sets it holds Void Masses (pickups.json battles)`);
    const mid = (k) => cores.reduce((t, p) => t + p[k], 0) / cores.length;
    put2('extra:' + i, toMap(x[3], mid(0), mid(1)));
  } else if (c[0] === 'flag' && HAND_EXTRA[c[1]]) put2('extra:' + i, fieldAt(c[1], x[3]));
  else if (c[0] === 'relic' && RELIC_WHO[c[1]]) put2('extra:' + i, whoAt(RELIC_WHO[c[1]], x[3]));
});
// The bosses in their arenas, the gauntlets at theirs, the key doors at their lock.
for (const [foe, scene, , , more] of BOSSES) put2('boss:' + foe, foeAt((more && more.of) || foe, scene));
// The Journal's entries (the Map's layer of those still missing): where the enemy is in the first
// room the Map gives the entry (js/app-map.js, its first room on the map).
for (const e of J.BOOK) {
  const scene = ((SS.journalRooms[e.key] || []).map(([s]) => s)).find(onMap);
  if (scene) put2('journal:' + e.id, foeOf.has(e.id) ? foeAt(e.id, scene) : recordAt(e, scene));
}
const flat = (c) => (c[0] === 'any' || c[0] === 'all' ? c.slice(1).flatMap(flat) : [c]);
for (const g of SS.gauntlets.GAUNTLETS) {
  const all = P.battles[lower(g.scene)] || [];
  const named = flat(g.done).map((c) => all.find((b) => (c[0] === 'bool' && lower(c[1]) === lower(g.scene) && b[0] === c[2]) || (c[0] === 'flag' && b[3] === c[1]))).find(Boolean);
  const b = named || (all.length === 1 ? all[0] : null);
  const host = hostOf(g.scene);   // a boss scene's room (bay_01_boss)
  put2('gaunt:' + g.id, b && inScene(host, b[1], b[2]) ? toMap(host, b[1], b[2]) : null);
}
// What an arena drops once won, with no place of its own until then: in it.
EXTRAS.forEach((x, i) => { if (x[5] && x[5].fight && !XY['extra:' + i]) put2('extra:' + i, XY['gaunt:' + x[5].fight] || fail(`${x[3]}: no point for the arena ${x[5].fight}`)); });
// Whatever stands at a vendor who moves in Act 3 (SHOP_ACT3): its ':act3' point, theirs there.
{
  let moved = 0;
  for (const [key, p] of Object.entries(XY)) {
    const who = AT_WHO.get(p), p3 = who && ACT3_AT.get(who.join(':'));
    if (p3) { put2(key + ':act3', p3); moved++; }
  }
  for (const [v, at] of Object.entries(SHOP_ACT3)) for (const sc of Object.keys(at)) {
    if (!XY['shop:' + v + ':' + VENDORS[v].indexOf(sc) + ':act3']) fail(`SHOP_ACT3: ${v}'s shop in ${sc} has no Act 3 point`);
  }
  console.log(`at a vendor who moves in Act 3, with their point there: ${moved}`);
}
console.log(`${Object.keys(XY).length} things with their own point in their room`);

/* ── The wishes and the main objectives (TASKS), from kb/data/game/wishes.json ──
   (tools/extract-wishes.py, the game's own files; design/03-redesign.md, step 6, Albert's choice)
     qitem  what a wish asks for, where it lies (a pickup, the flower that gives it, the Flintbeetle
            that drops it, the Plasmium bud the Needle Phial draws it from, the spots the Silver
            Bells drop at), who gives it, or who hosts it (a Flea Game, done by its own test): done once its
            sceneData flag is set, it's held (when it lies in one spot only), or its wish is done
            (a drop spot: its wish only)
     wspot  where a wish is done: the map's own pins for the deliveries and the Steel Sentinel's
            spots (the save chooses three of six, SteelQuestSpots), the Herald's seven spots
            (MushroomQuestFound<n>), and the one room where the game ends a wish that isn't where
            it's taken (a rescue, a fight, the Roach Guts delivered)
     goal   the main objectives where the map's own pins put them, but the Bellshrines' (a layer of
            their own) and the Old Hearts' and Melodies' (pieces of the 100%); done once complete or
            a later step is (LATER: Pale Monarch stays incomplete when Act 3 opens through the Soul
            Snare, as the author's 100% save shows) */
const WI = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'wishes.json'), 'utf8'));
// The Twisted Bud no target names: the Wood Witch takes it for Rite of Rebirth (her FSM ends that wish).
const WISH_OF = { 'Wood Witch Item': 'Wood Witch Curse' };
const LATER = { 'Citadel Ascent Silk Defeat': ['Black Thread Pt0'] };
/* The playerData bool that says which of its places an enemy is in, → what it stands for in the
   Map's card (js/app-map.js ALT_BY): bone03_openedTrapdoorForRockRoller, the shortcut whose lever
   in Bone_03 opens the trapdoor after the Bell Beast (its flag bone03_openedTrapdoor; the two are
   equal in each of the author's 87 saves). */
const PICKED_BY = { bone03_openedTrapdoorForRockRoller: 'shortcut' };
const TASKS = [], HUNTS = {}, ASKS = {};
{
  // The scenes as the game names them (a sceneData flag is kept under that name); one nobody enters
  // by a door keeps the bundle's lower case (js/rooms.js finds its room either way), and no flag.
  const PROPER = new Map();
  for (const [k, v] of Object.entries(SS.graph)) for (const s of [k, ...v]) PROPER.set(s.toLowerCase(), s);
  for (const s of Object.keys(M.ROOMS)) PROPER.set(s.toLowerCase(), s);
  const proper = (s) => PROPER.get(s.toLowerCase()) || null;
  const isWish = (q) => CO.WISHES.some((w) => w[2][0] === 'quest' && w[2][1] === q);
  // A wish's earlier stage that asks for a thing (Sea of Sorrow's Lodestone): the wish is its last stage.
  const isStage = (q) => { for (let n = q; n; n = Object.keys(Q.CHAIN).find((x) => Q.CHAIN[x].prev === n)) if (isWish(n)) return true; return false; };
  const art = (n) => { if (!fs.existsSync(path.join(__dirname, '..', 'assets', 'map', n + '.webp'))) fail(`assets/map/${n}.webp is missing`); return n; };
  // The mode a wish is only in: the Steel Sentinel's, and the wiki's (js/collectibles.js WISHES: Queen's Egg, 'classic', as Styx is dead in Steel Soul).
  const modeOf = (q) => (WI.quests[q] || {}).type === 'Steel Sentinel' ? 'steel' : (CO.WISHES.find((w) => w[2][0] === 'quest' && w[2][1] === q) || [])[5] || null;
  const task = (kind, quest, check, scene, x, y, icon, name, pick, alt) => {
    if (!onMap(scene)) { unplaced.push(`${kind} ${quest} ${scene}`); return; }
    const i = TASKS.length;
    // What the game swaps out when Act 3 begins (its pickup under the room's «Normal World»), and a wish offered only before it (WISH_GONE): 'act3'.
    const bs = savedOf(check), gone = bs.length && bs.every(([, s, id]) => gateOf(s, id).world === 'normal') || WISH_GONE.includes('wish:' + quest) ? 'act3' : null;
    TASKS.push([kind, quest, check, proper(scene) || scene, icon, name || null, modeOf(quest), pick || null, gone, ...(alt ? [alt] : [])]);
    const p = x == null ? null : Array.isArray(x) ? x : toMap(scene, x, y);
    if (p) XY['task:' + i] = p;
  };
  /* The flag the one who takes a wish's thing sets for it, by the thing (the Gourmand's servant,
     song_09b's «Gourmand Servant», Get Collected: one GourmandGiven<x> per dish, set as it's handed
     over and read by its Hint; read on 21-Oct-2026). A dish handed over is no longer held, and the
     Vintage Nectar's pickup keeps no bool in any save: without it the dish would read as missing
     until the wish is done. Every one of the Great Gourmand's targets has to be here. */
  const GIVEN = { 'Courier Supplies Gourmand': 'GourmandGivenMeat', 'Pickled Roach Egg': 'GourmandGivenEgg', 'Vintage Nectar': 'GourmandGivenNectar',
    'Mossberry Stew': 'GourmandGivenStew', 'Coral Ingredient': 'GourmandGivenCoral' };
  for (const t of (WI.quests['Great Gourmand'] || fail('no Great Gourmand in wishes.json')).targets) if (!GIVEN[t]) fail(`the Great Gourmand asks for ${t}: GIVEN needs its flag`);
  /* A wish of Pharloom's whose thing Sea of Sorrow has in the Bay as well (13-Dec-2026, from Albert's
     list: the plasmium buds and the infected creatures of Gamorga, for Zylotol's two): the wish sends
     Hornet to the Wormways, and it's older than the Bay, so only its places out of the Bay are shown. */
  const inBay = (scene) => /^bay_/i.test(scene);
  const offBay = (q, scene) => { const f = Q.FROM[q]; return inBay(scene) && !!f && ![f.board, ...(f.npc || [])].some((s) => s && inBay(s)); };
  // What a wish asks for.
  const wants = (save) => WISH_OF[save] ? [WISH_OF[save]] : Object.keys(WI.quests).filter((q) => !WI.quests[q].main && WI.quests[q].targets.includes(save));
  for (const [save, at] of Object.entries(WI.items)) {
    const q = wants(save).find(isWish) || wants(save).find(isStage) || fail(`no wish asks for ${save}`);
    const name = N.text(WI.names[save] || fail(`no name for ${save}`)), icon = art('icons/' + WI.icons[save]);
    const seen = new Set();
    /* One enemy in two places (tools/extract-wishes.py's { dead, needs }: the Flintbeetle whose
       death sets rockRollerDefeated_bone06 is in Bone_04 while the shortcut's trapdoor in Bone_03 is
       shut, bone03_openedTrapdoorForRockRoller false, and in Bone_06 once it's open): its places by
       that bool. */
    const sameFoe = new Map();
    for (const x of at) if (x[6] && x[6].dead) sameFoe.set(x[6].dead, [...(sameFoe.get(x[6].dead) || []), x]);
    // Held says which spot only when there's one: one Pollip Heart held isn't the six flowers, nor
    // one Flintgem the three Flintbeetles (each spot keeps its own flag).
    const spots = new Set(at.filter(([scene]) => !offBay(q, scene)).map(([scene, , obj, flag, , , foe]) => (foe && foe.dead) || scene + (flag || obj))).size;
    /* A pickup's own bool, and the playerData flags that take it away once set (gating.json
       removedBy): those say it was picked up too. Dust_Chef's «Return Pickup», the Pickled
       Muckmaggot laid back after a death, goes with gotPickledRoachEgg, which the first one picked
       up sets; its own bool is set in none of the author's saves (read on 21-Oct-2026). */
    const own = (scene, flag) => (flag && proper(scene) ? [['bool', proper(scene), flag], ...(gateOf(proper(scene), flag).removedBy || []).map((f) => ['flag', f])] : []);
    // Given to who asks for it (GIVEN): a dish handed to the Gourmand's servant is no longer held.
    const given = GIVEN[save] ? [['flag', GIVEN[save]]] : [];
    for (const [scene, comp, obj, flag, x, y, foe] of at) {
      const one = scene + (flag || obj);
      if (offBay(q, scene)) continue;
      if (seen.has(one)) continue;   // the Crown Fragment lies twice in its room, under one flag
      seen.add(one);
      const pair = foe && foe.dead && sameFoe.get(foe.dead).length > 1 ? sameFoe.get(foe.dead) : null;
      /* A spot where it drops by chance (the Silver Bells'): done with its wish, a bell held says
         nothing of the other spots. One enemy's places share one check (either place's drop picked
         up, else its wish done) and so count once, each with the check that it's the place this
         game has it in (alt.at): its drop picked up here, else not there and this place's bools as
         the save has them; alt.by and alt.open name what picks, alt.foe the enemy by its Journal
         name (NAME_ and its object's: NAME_ROCK_ROLLER), for the Map's card (js/app-map.js). */
      const check = comp === 'QuestDropper' ? ['quest', q]
        : ['any', ...(pair ? pair.flatMap(([s, , , f]) => own(s, f)) : own(scene, flag)), ...given, ...(spots === 1 ? [['held', save]] : []), ['quest', q]];
      let alt = null;
      if (pair) {
        const others = pair.filter((p) => p[0] !== scene), by = Object.entries(foe.needs).filter(([f, v]) => others.every((p) => p[6].needs[f] === !v));
        if (by.length !== 1 || !PICKED_BY[by[0][0]]) fail(`${save} in ${scene}: its places should part by one known bool (PICKED_BY), not ${JSON.stringify(by)}`);
        const [f, v] = by[0];
        alt = { at: ['any', ...own(scene, flag), ['all', ...others.flatMap(([s, , , fl]) => own(s, fl)).map((c) => ['not', c]), v ? ['flag', f] : ['not', ['flag', f]]]],
          by: PICKED_BY[f], open: v, foe: N.text('NAME_' + obj.toUpperCase().replace(/\W+/g, '_')) };
      }
      task('qitem', q, check, scene, x, y, icon, name, null, alt);
    }
  }
  /* What a wish asks for that the game tracks by a playerData test alone (tools/extract-wishes.py
     alts: Ecstasy of the End's three Flea Games, each done once Hornet is its champion, which
     PlayerData's getter reads off the game's highscore, fleaGames_juggling_highscore > 30): at the
     host of that game, with the picture and the name the pane «Tareas» counts it by (read on
     21-Oct-2026; no save of the author's is caught mid-festival: the 16 with the wish done have the
     three highscores past it, the others none). */
  for (const [q, xs] of Object.entries(WI.alts || {})) {
    if (!isWish(q)) fail(`${q}: alts of a quest that isn't a wish`);
    for (const a of xs) {
      const [scene, , x, y] = a.at;
      task('qitem', q, ['any', a.test, ['quest', q]], scene, x, y, art('icons/' + a.icon), N.text(a.name));
    }
  }
  // The map's own pins, on the map by its bench pins (their median offset; the bench pins are the
  // game's, so they agree to the pixel).
  const off = [];
  for (const pin of M.PINS) {
    const b = pin[0] === 'bench' && WI.benches[pin[3].toLowerCase()];
    if (b) off.push([b[0] - pin[1] / M.PPU, b[1] + pin[2] / M.PPU]);
  }
  const med = (a) => a.slice().sort((p, q) => p - q)[Math.floor(a.length / 2)];
  const ox = med(off.map((o) => o[0])), oy = med(off.map((o) => o[1]));
  const bad = off.filter((o) => Math.hypot(o[0] - ox, o[1] - oy) * M.PPU > 2).length;
  if (off.length < 40 || bad > off.length / 10) fail(`the map's quest pins don't line up by its bench pins (${off.length} benches, ${bad} off)`);
  // The room a pin falls in: the smallest box holding it, as the scene it's a part of (Bellway_Aqueduct_top
  // is Bellway_Aqueduct's: a part is no scene, and which part holds a pin can turn on a hair). A box
  // holds what lies within PIN_MARGIN px of its edge: the game sets its pins by hand, and Last Dive's
  // falls a pixel below Abyss_05, where The Dark Below's is and Lost Lace waits, into the tall box of
  // Abyss_09_top; the same margin files the Snail Shamans' three pins under Tut_04, the chapel they stand in
  // (1.6 px from its point), and the Mask Maker's delivery under his house (read on 21-Oct-2026: five of the pins move).
  const PIN_MARGIN = 3;
  const isScene = (s) => !!P.sizes[lower(s)];
  const sceneOfPart = (s) => { let x = s; while (!isScene(x) && x.lastIndexOf('_') > 0) x = x.slice(0, x.lastIndexOf('_')); return isScene(x) && M.ROOMS[x] ? x : s; };
  const inRoom = ([px, py], d = PIN_MARGIN) => Object.entries(M.ROOMS).filter(([, r]) => px >= r[0] - d && px <= r[0] + r[2] + d && py >= r[1] - d && py <= r[1] + r[3] + d)
    .sort(([, a], [, b]) => a[2] * a[3] - b[2] * b[3]).map(([s]) => sceneOfPart(s))[0];
  const byItem = (save) => Object.keys(WI.quests).find((q) => WI.quests[q].targets.includes(save));
  const pinned = new Set();
  /* The Bellbeast's pins (Beast in the Bells), one per Bellway station: the game shows one only
     while the beast waits at that station (each pin's DeactivatePlayerDataTest turns it off when
     FastTravelNPCLocation isn't its station's). One whose room has no station never shows: the
     Waterwheel's, FastTravelNPCLocation 7, a value the game's FastTravelLocations doesn't have (a
     station cut from the game), under Greymoor_17 in the black. Each of the others carries its
     station's value (alt.at, as a Flintbeetle's places): a save with the wish taken and not done
     shows only the one the beast is at; before it's taken and in Free mode, all twelve (one check,
     so one thing on the layer's count); once it's done, none (alt.vanish: the pins go, the wish
     stays counted as had; Albert's choice, 24-Oct-2026). */
  const stations = new Set(M.PINS.filter((x) => x[0] === 'bellway').map((x) => sceneOfPart(x[3])));
  let unstationed = 0;
  const STATION = 'FastTravelNPCLocation';
  STATION_AT.clear();
  const stationOf = (off, name) => {
    const [g] = off || [];
    // Off while the field isn't its value: one test, an enum (Type 3), NotEqual (NumType 1).
    if (!off || off.length !== 1 || g.length !== 1 || g[0][0] !== STATION || g[0][1] !== 3 || g[0][2] !== 1) fail(`${name}: a Bellbeast pin switched off by something else than ${STATION} (${JSON.stringify(off)})`);
    return g[0][3];
  };
  for (const [pinName, sprite, quest, item, target, wx, wy, off] of WI.pins) {
    const q = quest || byItem(item);
    const info = WI.quests[q];
    if (!info) continue;   // a step of a main objective (an Old Heart, a Melody): a piece of the 100%
    const p = [Math.round((wx - ox) * M.PPU * 10) / 10, Math.round((oy - wy) * M.PPU * 10) / 10];
    const scene = target || inRoom(p);
    if (!scene) { unplaced.push(`pin ${q}`); continue; }
    if (sprite === 'quest_map_icon_bellbeast' && !stations.has(scene)) { unstationed++; continue; }
    if (info.main) {
      if (sprite === 'quest_map_icon_songshrines') continue;   // the Bellshrines' layer
      const later = [...(LATER[q] || [])];
      for (let grow = true; grow;) {   // every main objective that comes after it
        grow = false;
        for (const [n, c] of Object.entries(Q.CHAIN)) if (c.main && (c.prev === q || later.includes(c.prev)) && !later.includes(n)) { later.push(n); grow = true; }
      }
      /* The objective's wish (js/collectibles.js WISHES, by the quest's name) when the save says it
         another way: Last Dive's quest is never completed, not even after the Act 3 ending (both of
         the author's finished games), and its wish is had by Lost Lace in the Journal (design/03-
         redesign.md, step 6, the save checks, 7 A). */
      const wish = CO.WISHES.find((w) => w[0] === 'main-objectives' && w[4] && w[4].key === (Q.CHAIN[q] || {}).name?.key);
      // Only a check of another kind than a quest (a step's name is often its objective's: Pharloom's Crown's three).
      const own = wish && wish[2][0] !== 'quest' ? [wish[2]] : [];
      const check = ['any', ['quest', q], ...later.map((n) => ['quest', n]), ...own];
      let alt = null;
      if (sprite === 'quest_map_icon_bellbeast') {
        const v = stationOf(off, pinName);
        STATION_AT.set(v, [scene, M.PINS.find((x) => x[0] === 'bellway' && sceneOfPart(x[3]) === scene)]);
        // Not taken yet, or not done and the beast waits at its station (the value, as 'min' reads an int).
        alt = { at: ['any', ['not', ['accepted', q]], ['all', ['not', check], ['min', STATION, v], ['not', ['min', STATION, v + 1]]]], vanish: true };
      }
      task('goal', q, check, scene, p, null, art('pins/' + sprite), null, null, alt);
    } else {
      if (!isWish(q) && !isWish(Object.keys(Q.CHAIN).find((n) => Q.CHAIN[n].prev === q))) continue;
      pinned.add(q);
      const spot = target && (proper(target) || fail(`no scene named ${target}`));
      /* A delivery's pin is done once delivered (GIVEN: the flag the one who takes it sets), not
         only once its wish is: the Courier's Rasher for the Great Gourmand, GourmandGivenMeat. */
      const given = GIVEN[item] && sprite === 'quest_map_icon_courier' ? [['flag', GIVEN[item]]] : [];
      const check = spot ? ['any', ['steel', spot], ['quest', q]] : given.length ? ['any', ...given, ['quest', q]] : ['quest', q];
      // The Courier's Rasher is a delivery the Great Gourmand's wish asks for: the couriers' emblem.
      const emblem = sprite === 'quest_map_icon_courier' ? Object.values(WI.quests).find((x) => x.type === 'Courier').emblem : info.emblem;
      task('wspot', q, check, scene, p, null, art('icons/' + emblem), null, spot);
    }
  }
  /* The Herald's spots, each its own flag. The game shows one at a time (Albert's choice,
     21-Oct-2026, from the Map's audit): each «Mr Mushroom NPC» FSM (Control, «Check») is there only
     while the wish is on, its own MushroomQuestFound<n> false and the spots found reach its Location
     Index (n - 1: Tut_03 first, the Cradle's last). So with the wish taken and not done, only the
     next spot (alt.at: the ones before it found, its own not); before it's taken, once it's done and
     in Free mode, all seven. */
  const HERALD = Object.keys(WI.fields).filter((f) => /^MushroomQuestFound\d+$/.test(f)).sort((a, b) => parseInt(a.slice(18), 10) - parseInt(b.slice(18), 10));
  if (HERALD.length !== 7 || HERALD.some((f, i) => f !== 'MushroomQuestFound' + (i + 1))) fail(`the Herald's spots aren't MushroomQuestFound1..7: ${HERALD.join(', ')}`);
  for (const [n, field] of HERALD.entries()) {
    const at = WI.fields[field];
    const [scene, , x, y] = at.find((e) => /NPC/.test(e[1])) || at[0];
    const q = 'Mr Mushroom', next = ['all', ...HERALD.slice(0, n).map((f) => ['flag', f]), ['not', ['flag', field]]];
    task('wspot', q, ['any', ['flag', field], ['quest', q]], scene, x, y, art('icons/' + WI.quests[q].emblem), null, null,
      { at: ['any', ['not', ['accepted', q]], ['quest', q], next] });
  }
  /* The one room where the game ends a wish, when it isn't where the wish is taken. A wish its
     boss's corpse ends (tools/extract-wishes.py 'corpse': Pain, Anguish and Misery, Final
     Audience, Hero's Call) is done where that fight is, whatever else may end it (Hero's Call's
     Memento Pickups, which Zaza carries along her trail while Garmond is undefeated); of several
     rooms, the boss's arena (BOSSES: the Second Sentinel's prefab is also its Act 3 resting place
     in Hang_07, which shares its corpse). The Map folds it into that boss's card (js/app-map.js
     WISH_FIGHT). */
  const arenas = new Set(BOSSES.map((b) => lower(b[1])));
  for (const [q, all] of Object.entries(WI.ends)) {
    if (!isWish(q) || WI.quests[q].main || pinned.has(q) || WI.quests[q].type === 'Herald') continue;
    const fights = all.filter((e) => e[4] === 'corpse'), inArena = fights.filter((e) => arenas.has(e[0]));
    const at = inArena.length ? inArena : fights.length ? fights : all;
    const scenes = [...new Set(at.map((e) => e[0]))].filter(onMap);
    const from = Q.FROM[q] || {}, taken = [from.board, ...(from.npc || [])].filter(Boolean).map((s) => s.toLowerCase());
    if (scenes.length !== 1 || taken.includes(scenes[0])) continue;
    const [scene, , x, y] = at.find((e) => e[0] === scenes[0]);
    task('wspot', q, ['quest', q], scene, x, y, art('icons/' + WI.quests[q].emblem));
  }
  /* Sea of Sorrow's, which the game's map draws no pin for (none of wishes.json pins is the Bay's),
     where its scenes do each step (read on 12-Dec-2026):
       Strength of the Sea  the riddle in the scourers' camp on the landward isle (Bay_Island_Test's
         «Inspect Region Pirate Riddle Variant», which begins Pt2); the four chimes it speaks of (its
         «Chime Sequence», a HitSequence of 2, 3, 1 and 1 hits whose bool is saved once it's right),
         each named by the riddle's own line, the last beside the telescope they raise, which begins
         Pt3; and the shrine in Bay_Fort_08 whose Crest ends it («Crest Get Shrine», Finish Quest)
       The Forgotten Sea    the wall out of Fleatopia (Aqueduct_05 right1, to Bay_05), what the wish
         is after; done once the Bay is entered (bayIntroSequenceCompleted, its first scene's end)
       Bugs Adrift          the raft is out on the open sea, on no map: the Boatbug who takes Hornet
         there, as the wish says. Not here: the last stage of Sea of Sorrow, Hatchery Rock, on no map
         either and reached from any of the Seaswimmer's docks. */
  const line = (i) => { const t = Q.CHAIN['Bay Crest Pt2'].desc, at = (x) => x.split('\n')[i + 2] || fail('MQ_BAY_CREST_PT2_DESC is no longer the riddle of four chimes'); return { es: at(t.es), en: at(t.en), key: t.key, line: i + 2 }; };
  const CHIMES = ['bool', 'Bay_Island_Test', 'Chime Sequence'];
  const from = (...qs) => ['any', ...qs.map((q) => ['quest', Q.CHAIN[q] ? q : fail(`no quest ${q}`)])];
  const crest = art('pins/quest_map_icon_round_style');
  task('goal', 'Bay Crest', from('Bay Crest', 'Bay Crest Pt2', 'Bay Crest Pt3'), 'Bay_Island_Test', 566.3, 19.21, crest);
  [[308.84, 64.54], [535.74, 56.96], [402.17, 36.98]].forEach(([x, y], i) => task('goal', 'Bay Crest Pt2', ['any', CHIMES, ...from('Bay Crest Pt2', 'Bay Crest Pt3').slice(1)], 'Bay_Island_Test', x, y, crest, line(i)));
  task('goal', 'Bay Crest Pt2', from('Bay Crest Pt2', 'Bay Crest Pt3'), 'Bay_Island_Test', 737.89, 17.55, crest, line(3));
  task('goal', 'Bay Crest Pt3', from('Bay Crest Pt3'), 'Bay_Fort_08', 57.05, 38.15, crest);
  const ways = ['any', ['flag', 'bayIntroSequenceCompleted'], ['quest', 'Courier Bay Access Pt2'], ['flag', 'BelltownCouriersOpenedBay']];
  task('wspot', 'Courier Bay Access', ways, 'Aqueduct_05', 331.5, 17, art('icons/' + WI.quests['Courier Bay Access'].emblem));
  task('wspot', 'Obtain Lightning Shield', ['any', ['flag', 'pickedUpLightningBulb'], ['quest', 'Obtain Lightning Shield']], 'Bay_01',
    personAt('BAY_BOATBUG', 'Bay_01') || fail('the Boatbug no longer waits in Bay_01'), null, art('icons/' + WI.quests['Obtain Lightning Shield'].emblem));
  // More than the Waterwheel's: a station's pin no longer falls in its station's room.
  if (unstationed > 1) fail(`${unstationed} Bellbeast pins in no Bellway station's room`);
  const n = (k) => TASKS.filter((x) => x[0] === k).length;
  console.log(`tasks: ${n('qitem')} wish items, ${n('wspot')} places where a wish is done, ${n('goal')} objective pins (${unstationed} Bellbeast pin off any station left out)`);
  /* The hunts (design/03-redesign.md, the wishes on the Map, design/103, 1 A): a hunt or gather wish
     whose thing only enemies give while it's on (kb/data/game/hunts.json, tools/extract-hunts.py)
     has no mark: the Map's «Where to hunt» focuses the Journal's rooms of those enemies. One the
     Map marks already (a Flintbeetle's drop: qitem) is left out, and so are the wishes of other
     kinds whose boss's corpse names them (Garmond's, the Second Sentinel's). */
  const HU = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'hunts.json'), 'utf8'));
  for (const [q, es] of Object.entries(HU)) {
    const w = CO.WISHES.find((x) => x[2][0] === 'quest' && x[2][1] === q);
    if (!w || !['hunt', 'gather'].includes(w[0]) || TASKS.some((x) => x[0] === 'qitem' && x[1] === q)) continue;
    const ask = ((Q.CHAIN[q] || {}).asks || []).find((a) => a.kind === 'item') || fail(`the hunt ${q} asks for no item in js/quests.js`);
    const at = [];
    for (const [key, scenes] of Object.entries(es)) {
      if (!J.BOOK.some((e) => e.key === key)) fail(`the hunt ${q}: no Journal entry ${key}`);
      const rooms = new Map((SS.journalRooms[key] || []).map(([s]) => [lower(s), s]));
      for (const [s, [count]] of Object.entries(scenes)) {
        if (!rooms.has(s)) fail(`the hunt ${q}: ${key} in ${s}, which js/journal-rooms.js doesn't have: run tools/extract-journal-rooms.py again`);
        if (onMap(rooms.get(s)) && !offBay(q, s)) at.push([key, rooms.get(s), count]);
      }
    }
    if (!at.length) fail(`the hunt ${q} has no room on the map`);
    HUNTS[q] = [ask.save, at.sort((a, b) => b[2] - a[2] || a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]))];
  }
  console.log(`hunts: ${Object.entries(HUNTS).map(([q, [, at]]) => `${q} ${new Set(at.map((x) => x[1])).size} rooms`).join(', ')}`);
  /* What a wish asks for that the Map marks on another layer (ASKS; the wishes' audit, 21-Oct-2026):
     its pin opens those marks too while the wish is short of it (js/app-progress.js taskPin). By
     the target (kb/data/game/wishes.json, tools/extract-wishes.py): Pinmaster's Oil's Pale Oil, the
     three pieces of the 100% (any one will do: Library_03's, the Great Gourmand's, the Flea
     Games'); Berry Picking's Mossberries, their own layer; Silk and Soul's Snare Setter and the
     Alchemist's Needle Phial, their Tools; The Lost Fleas' five fleas (its FleasCollected Target
     counts every SavedFlea_ bool, Kratt's, Vog's and the giant flea's), the Fleas; Dark Hearts'
     twelve Black Thread Cores, the Void Masses, whose every core with a bool of its own
     (wishes.json kills) has to be a mark of that layer. Each { save, n, keys, held }: held, met by
     n of the thing held (js/savefile.js carried); else by n of its marks had. */
  const ASK_LAYER = {
    Pale_Oil: () => CO.PIECES.flatMap((p, i) => (p[0] === 'pale-oil' ? ['piece:' + i] : [])),
    Mossberry: () => EXTRAS.flatMap((x, i) => (x[0] === 'mossberry' ? ['extra:' + i] : [])),
    'FleasCollected Target': () => CO.PIECES.flatMap((p, i) => (p[0] === 'flea' ? ['piece:' + i] : [])),
  };
  const HELD = new Set(['Pale_Oil', 'Mossberry']);
  for (const [q, info] of Object.entries(WI.quests)) {
    if (!isWish(q) && !isWish(Object.keys(Q.CHAIN).find((n) => Q.CHAIN[n].prev === q))) continue;
    info.targets.forEach((t, j) => {
      const n = (info.counts || [])[j] || fail(`wishes.json: no count for ${q}'s ${t}: run tools/extract-wishes.py again`);
      const tool = Object.keys(CO.TOOLS).find((id) => CO.TOOLS[id].includes(t) && AT.tools[id]);
      let keys = null, held = false;
      if (tool) { keys = ['tools:' + tool]; held = true; }
      else if (ASK_LAYER[t]) { keys = ASK_LAYER[t](); held = HELD.has(t); }
      else if ((WI.kills || {})[t]) {
        const k = WI.kills[t], of = EXTRAS.map((x, i) => [x, i]).filter(([x]) => x[4] && x[4].key === k.name);
        const bools = new Set(of.flatMap(([x]) => savedOf(x[2]).map((c) => lower(c[1] + '|' + c[2])))), rooms = new Set(of.map(([x]) => lower(x[3])));
        const left = k.at.filter(([s, , b]) => !bools.has(lower(s + '|' + b)) && !rooms.has(lower(s)));
        if (left.length) fail(`${q}: ${left.length} of its ${t}s are no mark of the Map: ${left.map((x) => x[0]).join(', ')}`);
        keys = of.map(([, i]) => 'extra:' + i);
      }
      if (!keys) return;
      if (!keys.length) fail(`${q} asks for ${t}, whose layer has no marks`);
      (ASKS[q] = ASKS[q] || []).push({ save: t, n, keys, held });
    });
  }
  console.log(`asks: ${Object.entries(ASKS).map(([q, a]) => `${q} ${a.map((x) => x.keys.length).join('+')}`).join(', ')}`);
}
/* The Bell Eater's stations (PLACES): the Bellway of each FastTravelNPCLocation value, as the
   Bellbeast's pins name them (STATION_AT, with the tasks above), at that station's pin. */
{
  const beaten = (BOSSES.find((b) => b[0] === 'bell-eater') || fail('no Bell Eater among the bosses'))[2];
  if (STATION_AT.size < 10) fail(`only ${STATION_AT.size} Bellway stations by their FastTravelNPCLocation`);
  const at = [];
  for (const [v, [scene, pin]] of [...STATION_AT].sort((a, b) => a[0] - b[0])) {
    if (!pin) fail(`no Bellway pin in ${scene}`);
    at.push([scene, ['all', ['flag', 'bellCentipedeAppeared'], ['not', beaten], ['min', 'FastTravelNPCLocation', v], ['not', ['min', 'FastTravelNPCLocation', v + 1]]]]);
    put2('boss:bell-eater:' + lower(scene), [pin[1], pin[2]]);
  }
  PLACES['boss:bell-eater'] = { at, guide: false, why: 'bellway' };
}
for (const key of Object.keys(PLACES)) if (ALSO[key]) fail(`${key} is in both PLACES and ALSO`);
/* Last, what's in an interior with no point of its own yet (a flag's furnishing, a person, a vendor):
   at the door it's entered by (tools/map-point.js doorAt; Albert's choice, 21-Oct-2026), as the rest
   of the interior. */
{
  let n = 0;
  const door = (key, scene) => { if (!XY[key] && scene) { const p = doorAt(scene); if (p) { XY[key] = p; n++; } } };
  CO.PIECES.forEach((p, i) => door('piece:' + i, AT.pieces[i]));
  for (const cat of ['tools', 'crests', 'skills', 'arts']) for (const [id, sc] of Object.entries(AT[cat])) door(cat + ':' + id, sc);
  door('everbloom', AT.everbloom);
  EXTRAS.forEach((x, i) => door('extra:' + i, x[3]));
  for (const [foe, sc] of BOSSES) door('boss:' + foe, sc);
  TASKS.forEach((x, i) => door('task:' + i, x[3]));
  for (const [v, scenes] of Object.entries(VENDORS)) scenes.forEach((sc, i) => door((v === 'shakra' ? 'shakra:' : 'shop:' + v + ':') + i, sc));
  for (const [id, sc] of Object.entries(PEOPLE)) door('person:' + id, sc);
  for (const sc of Object.keys(GIVER)) door('giver:' + lower(sc), sc);
  console.log(`in an interior, at its door: ${n} more`);
}
// The caches that only hold an item (HELD, above): that item has a mark of its own in that room, by
// its pickup's bool (a piece of the 100%, a rosary item, a wish's item) or as a Tool's other room.
for (const [save, scene, name] of HELD) {
  const bids = new Set(P.lying[save].filter(([s]) => lower(s) === lower(scene)).map(([, b]) => b));
  const names = (c) => boolsOf(c).some(([, s, b]) => lower(s) === lower(scene) && bids.has(b));
  const own = CO.PIECES.some((p) => names(p[2])) || EXTRAS.some((x) => names(x[2])) || TASKS.some((x) => names(x[2]))
    || Object.entries(ALSO).some(([k, [s, , way]]) => !way && lower(s) === lower(scene) && k.startsWith('tools:') && CO.TOOLS[k.slice(6)].includes(save));
  if (!own) fail(`${name} holds ${save}, which has no mark of its own in ${scene}`);
}
console.log(`caches that only hold an item, left out: ${HELD.map(([save, scene]) => scene + ' ' + save).join(', ')}`);
/* What only Act 3 has lying in a room (gating.json world 'act3', a CollectableItemPickup of
   pickups.json items) is a mark's: its check names that bool, or a mark of that item is in that
   room (its check names the item or its map's flag, or a Tool's save names do). One that isn't is a
   thing Act 3 moves there (MOVED, above: the Memory Locket of «Volatile Flintbeetles» was one,
   before its check took Bone_10's bool), or a new one: read its scene. A move with no bool of its
   own (Mossberry no. 3's Aknid) can't be told this way: a sweep of the scenes found it. */
{
  const named = new Set(savedOf(['any', ...CO.PIECES.map((p) => p[2]), ...EXTRAS.map((x) => x[2]), ...TASKS.map((x) => x[2])]).map((b) => lower(b[1] + '|' + b[2])));
  const room = (s) => lower((R.roomOf(s) || {}).scene || s);
  const marked = (scene, item) => {
    const r = room(scene), names = [item, ...((P.maps[item] || []).slice(0, 1))].map((n) => JSON.stringify(n));
    const of = (c) => names.some((n) => JSON.stringify(c).includes(n));
    return CO.PIECES.some((p, i) => room(AT.pieces[i]) === r && of(p[2])) || EXTRAS.some((x) => room(x[3]) === r && of(x[2]))
      || TASKS.some((x) => room(x[3]) === r && of(x[2])) || Object.entries(AT.tools).some(([id, s]) => room(s) === r && (CO.TOOLS[id] || []).includes(item));
  };
  let n = 0;
  for (const [item, it] of Object.entries(P.items)) {
    for (const e of it.at) {
      if (e[1] !== 'CollectableItemPickup' || gateOf(e[0], e[2]).world !== 'act3') continue;
      n++;
      if (!named.has(lower(e[0] + '|' + e[2])) && !marked(e[0], item)) fail(`${item} lies in ${e[0]} (${e[2]}) only in Act 3 and no mark has it there: a thing Act 3 moves (MOVED)?`);
    }
  }
  console.log(`only in Act 3, lying: ${n} pickups, each a mark's; moved there: ${MOVED.map((x) => x.kind + ' to ' + x.scene).join(', ')}`);
}

/* ── The Journal by Act (21-Oct-2026, Albert's D25) ──
   Each entry's rooms, in each Act: SS.journalWhen (tools/extract-journal-rooms.py) says which of its
   enemies there are before Act 3 only, Act 3 only, or only in an arena's waves; the room says the
   rest: one only Act 3 has (act3Only: the destroyed Cradle and Cogwork Core, the Abyss, Verdania…)
   or a memory (the Elegy of the Deep's, Act 3) has nothing before it, one act3MapUpdated takes away
   (js/map.js PIECES hide: Cog_08, the Cradle, the Ventrica hub) nothing in Act 3. JOURNAL: entry →
   room → [before Act 3, Act 3], each 1 (roaming), 0 (not there) or the gauntlets (js/gauntlets.js
   ids, '' an arena that's none of them) whose waves alone bring it; only the rooms that aren't 1 in
   both. JOURNAL_ACT3: the entries no room has before Act 3. */
const JOURNAL = {}, JOURNAL_ACT3 = [];
{
  const hidden3 = new Set(SS.map.PIECES.filter((p) => JSON.stringify(p.hide) === '["flag","act3MapUpdated"]').map((p) => lower(p.s)));
  const MEMORY = /^memory_|_memory$/i;
  const flat = (c) => (c[0] === 'any' || c[0] === 'all' ? c.slice(1).flatMap(flat) : [c]);
  // An arena's gauntlet: by the bool the save keeps for it or the flag it sets, else the scene's only one (or ones that save alike).
  const gauntletOf = (scene, arena, pd) => {
    const here = SS.gauntlets.GAUNTLETS.filter((g) => lower(g.scene) === lower(scene));
    const hit = here.find((g) => flat(g.done).some((c) => (c[0] === 'bool' && lower(c[1]) === lower(scene) && c[2] === arena) || (pd && c[0] === 'flag' && c[1] === pd)));
    if (hit) return hit.id;
    return here.length && here.every((g) => JSON.stringify(g.done) === JSON.stringify(here[0].done)) ? here[0].id : '';
  };
  const when = SS.journalWhen || {};
  /* Garmond's duel (Library_09): its fighter isn't an enemy the extractor can date (journalHow
     'duel'), but he stands under that room's «Normal World» (gating.json people; 13-Dec-2026). */
  if (((GATING.people || {}).library_09 || {}).GARMOND !== 'normal') fail('Library_09 no longer has Garmond before Act 3 only: his duel needs reading again');
  const DUEL = { NAME_GARMOND_ZAZA: { Library_09: [[1, 1]] } };
  for (const e of J.BOOK) {
    const out = {};
    let before = false;
    for (const [scene] of SS.journalRooms[e.key] || []) {
      const groups = ((DUEL[e.key] || when[e.key]) || {})[scene] || [[0, 1]];
      const side = (want) => {
        const gs = groups.filter((g) => g[0] === 0 || g[0] === want);
        if (!gs.length) return 0;
        if (gs.some((g) => g.length === 2)) return 1;
        return [...new Set(gs.map((g) => gauntletOf(scene, g[2], g[3])))].sort();
      };
      const pre = act3Only(scene) || MEMORY.test(scene) ? 0 : side(1);
      const late = hidden3.has(lower(scene)) ? 0 : side(3);
      if (pre) before = true;
      if (pre !== 1 || late !== 1) out[scene] = [pre, late];
    }
    if (Object.keys(out).length) JOURNAL[e.key] = out;
    if (!before && (SS.journalRooms[e.key] || []).length) JOURNAL_ACT3.push(e.key);
    /* Where the enemy is in each other room the Map may give the entry (js/app-map.js: in an Act, the
       first room it roams, else a room of a gauntlet's waves, else its first there), as XY
       'journal:<entry>:<room, lower case>'; 'journal:<entry>' stays its first room's. */
    const on = (SS.journalRooms[e.key] || []).map(([s]) => s).filter(onMap);
    const pick = new Set();
    for (const k of [0, 1]) {
      const side = (sc) => (out[sc] || [1, 1])[k];
      [on.find((sc) => side(sc) === 1), ...on.filter((sc) => Array.isArray(side(sc))), on.find((sc) => side(sc))].forEach((sc) => sc && pick.add(sc));
    }
    for (const sc of pick) if (sc !== on[0]) put2('journal:' + e.id + ':' + lower(sc), recordAt(e, sc));
  }
}
/* A boss whose entry has nothing in its arena once Act 3 begins (JOURNAL) is gone if it wasn't beaten
   (13-Dec-2026, from Albert's list: Garmond and Zaza stayed over Songclave in an Act 3 game): BOSSES
   gets { gone: 'act3' }. The Great Conchflies, with them; the others are beaten to reach Act 3 at all.
   BOSS_LOST: one the game takes away before that too, by the flag that does, and whose words its card
   says (js/app-map.js LOST_WITH): Library_09's Scene Control has Garmond only while garmondInEnclave
   is false, which GameManager.TimePasses sets with the Threefold Melody and Fine Pins done (he rests
   in Songclave and duels no more) and StartAct3 sets at the latest. */
const BOSS_LOST = { 'garmond-and-zaza': { lost: ['flag', 'garmondInEnclave'], person: 'GARMOND' } };
{
  const gone = [];
  for (const b of BOSSES) {
    const e = bookOf(b[0]), rooms = e && JOURNAL[e.key], side = rooms && rooms[Object.keys(rooms).find((s) => lower(s) === lower(b[1]))];
    if (!b[4] && side && side[0] && side[1] === 0) { b.push({ gone: 'act3', ...(BOSS_LOST[b[0]] || {}) }); gone.push(b[0]); }
  }
  for (const id of ['great-conchfly', ...Object.keys(BOSS_LOST)]) if (!gone.includes(id)) fail(`${id} is in its arena in Act 3 now: read it again`);
  console.log(`bosses gone in Act 3: ${gone.join(', ')}; who offers wishes: ${WISH_GONE.join(', ')}`);
}

/* ── What opens a fight (21-Oct-2026, Albert's D27), read in the game's scenes on 21-Oct-2026 ──
   A boss or gauntlet the game only puts there once something holds: OPENS key → { wish (taken),
   after (granted), art (had), freed (a Journal entry's name) }, and check, what the save keeps of it.
   The Broodmother's passage opens once The Wailing Mother is taken (wiki Broodmother); Bone_East_08
   loads the Far Fields Beastfly while Savage Beastfly is taken and not done (its loader's quest
   test); Gurr waits behind The Hidden Hunter, Lost Garmond behind Hero's Call, Tormented Trobbio
   behind Pain, Anguish and Misery, the Second Sentinel's arena behind Final Audience (their wiki
   pages); Greymoor_08 loads Shakra's duel only once Trail's End is granted (Mapper Sparring Scene
   Loader); Bone_East_08 loads the Fourth Chorus only with the Drifter's Cloak (hasBrolly); Library_02
   holds the Acolytes' arena only once scholarAcolytesReleased (TimePassesElsewhere sets
   scholarAcolytesInLibrary_02 then; StartAct3 sets it); Peak_07's «Pinstress Control» puts the
   Pinstress atop Mount Fay only in Act 3 with Fatal Resolve tracked (CheckQuestState of Pinstress
   Battle, the quest her NPC ends), which the note she leaves in her home offers (Room_Pinstress's
   «Pinstress States», Add Quest Note: read on 30-Oct-2026); its Pre on Bellhart's board only sends
   you there. Their wishes' places are these fights (js/app-map.js WISH_FIGHT). */
const OPENS = {};
{
  const ART_PD = require('../js/savefile.js').ART_PD;
  const HAND = {
    'boss:broodmother': { wish: 'Broodmother Hunt' }, 'boss:savage-beastfly-far-fields': { wish: 'Beastfly Hunt' },
    'boss:gurr-the-outcast': { wish: 'Ant Trapper' }, 'boss:lost-garmond': { wish: 'Garmond Black Threaded' },
    'boss:tormented-trobbio': { wish: 'Tormented Trobbio' }, 'boss:second-sentinel': { wish: 'Song Knight' }, 'boss:pinstress': { wish: 'Pinstress Battle' },
    'boss:shakra': { after: 'Shakra Final Quest' }, 'boss:fourth-chorus': { art: 'drifters-cloak' },
    'gaunt:whispering-vaults-2': { freed: 'NAME_SCHOLAR', flag: 'scholarAcolytesReleased' },
  };
  for (const [key, o] of Object.entries(HAND)) {
    const [kind, id] = key.split(':');
    if (kind === 'boss' ? !BOSSES.some((b) => b[0] === id) : !SS.gauntlets.GAUNTLETS.some((g) => g.id === id)) fail(`OPENS: no ${key}`);
    const q = o.wish || o.after;
    if (q && !Q.CHAIN[q]) fail(`OPENS: ${key}'s wish ${q} isn't one of js/quests.js`);
    if (o.art && !ART_PD[o.art]) fail(`OPENS: ${key}'s ${o.art} has no save flag`);
    if (o.freed && !J.BOOK.some((e) => e.key === o.freed)) fail(`OPENS: ${key}'s ${o.freed} isn't a Journal entry`);
    const check = o.wish ? ['accepted', o.wish] : o.after ? ['quest', o.after] : o.art ? ['flag', ART_PD[o.art]] : ['flag', o.flag];
    OPENS[key] = { ...(o.wish ? { wish: o.wish } : o.after ? { after: o.after } : o.art ? { art: o.art } : { freed: o.freed }), check };
  }
}
/* What lies in a room every door into which a wish shuts (kb/data/game/gating.json doors,
   tools/extract-gating.py; the doors into each room, entrances.json) takes that wish's opening, said
   of its room: OPENS key → { wish, room: true, check } (js/app-map.js). Read on 30-Oct-2026: Hang_17b,
   the Second Sentinel's arena, behind Hang_08's wall until Final Audience is taken (the Reserve Bind it
   gives there: with game 4, Albert followed the Map to a wall), and Ward_09 behind Ward_03's door
   until Balm for the Wounded is (the Spool Fragment Sherma gives there). Neither room was entered
   before its wish was taken in any of the author's saves. A door that opens only once its wish can be
   handed in (Bonegrave's, to the Summoned Saviour, Steel Sentinel's) has no check in the save: left
   out. What is the wish's own there (where it's done) keeps its own card; a fight there must have that
   wish's opening already (above), and another room's mark (ALSO, PLACES, VARIANTS) in a shut room
   stops the run, as does a shut room the scan no longer finds. */
{
  const E = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'entrances.json'), 'utf8'));
  if (E.patch !== P.patch) fail(`entrances.json is of patch ${E.patch}, pickups.json of ${P.patch}: run tools/extract-entrances.py again`);
  const DOORS = GATING.doors || fail('gating.json has no doors: run tools/extract-gating.py again');
  const SHUT = new Map();   // a room (lower case) → the wish whose taking opens its every door
  for (const [room, ins] of Object.entries(E.doors)) {
    const by = ins.map(([sc, door]) => DOORS[`${sc}|${door}`.toLowerCase()]);
    if (by.length && by.every((x) => x && x[1] === 'accepted' && x[0] === by[0][0])) SHUT.set(room, by[0][0]);
  }
  if (SHUT.get('hang_17b') !== 'Song Knight') fail('SHUT: Hang_17b is no longer shut by Final Audience alone: read gating.json doors again');
  let n = 0;
  const shut = (scene, key, own) => {
    const q = SHUT.get(lower(scene));
    if (!q || q === own) return;
    if (!Q.CHAIN[q]) fail(`SHUT: ${scene}'s wish ${q} isn't one of js/quests.js`);
    if (OPENS[key]) { if (OPENS[key].wish !== q) fail(`SHUT: ${key} opens with ${OPENS[key].wish || '?'}, its room with ${q}`); return; }
    OPENS[key] = { wish: q, room: true, check: ['accepted', q] };
    n++;
  };
  for (const cat of ['pieces', 'tools', 'crests', 'skills', 'arts']) for (const [id, sc] of Object.entries(AT[cat])) shut(sc, (cat === 'pieces' ? 'piece' : cat) + ':' + id);
  EXTRAS.forEach((x, i) => shut(x[3], 'extra:' + i));
  TASKS.forEach((x, i) => shut(x[3], 'task:' + i, x[1]));
  for (const b of BOSSES) if (SHUT.has(lower(b[1])) && !OPENS['boss:' + b[0]]) fail(`SHUT: ${b[0]}'s arena ${b[1]} is shut by ${SHUT.get(lower(b[1]))}, but OPENS has no word of it`);
  const elsewhere = [...Object.entries(ALSO).map(([k, v]) => [k, v[0]]), ...Object.entries(PLACES).flatMap(([k, v]) => v.at.map((a) => [k, a[0]])),
    ...Object.entries(VARIANTS).flatMap(([k, v]) => v.at.map((a) => [k, a[2]]))];
  for (const [k, sc] of elsewhere) if (SHUT.has(lower(sc))) fail(`SHUT: ${k} has a place in ${sc}, which a wish shuts: give it its opening`);
  console.log(`rooms a wish shuts: ${[...SHUT].map(([r, q]) => `${r} (${q})`).join(', ')}; ${n} marks in them take its opening`);
}

/* A boss fought in a scene the Map can't place, which only its room loads, with no door into it
   (SS.sceneHosts): where the game pins the main objective its beating ends, in that room (a goal
   whose check holds the boss's own), not at the room's middle. Lost Lace's cocoon, abyss_cocoon,
   which Abyss_05's «Abyss Dive Cutscene» loads (through Last_Dive) at the dive, in the room's lower
   west end (37.9, 8.1): the Act 3 finale's pin (Black Thread Pt6 Flower, done once Lost Lace is in
   the Journal) is there (read in the scene, 24-Oct-2026). Its Journal entry's mark goes with it.
   The run stops if such a boss has no such pin. The Bell Eater's arena, which every Bellway station
   loads, keeps the room it's called to (Belltown_basement, a point on the map). */
const BOSS_PIN = [];
for (const [foe, scene, check, , more] of BOSSES) {
  const e = bookOf((more && more.of) || foe);
  const recs = (e && P.records[e.key]) || [];
  if (XY['boss:' + foe] || !recs.length || !recs.every(([sc]) => (SS.sceneHosts[lower(sc)] || []).map(lower).join() === lower(scene))) continue;
  const has = (c) => JSON.stringify(c) === JSON.stringify(check) || ((c[0] === 'any' || c[0] === 'all') && c.slice(1).some(has));
  const pins = TASKS.map((t, i) => i).filter((i) => TASKS[i][0] === 'goal' && sameRoom(TASKS[i][3], scene) && has(TASKS[i][2]) && XY['task:' + i]);
  if (pins.length !== 1) fail(`${foe} is fought in ${recs.map(([sc]) => sc).join(', ')}, off the map, and ${pins.length} objectives' pins in ${scene} end it: BOSS_PIN needs reading again`);
  put2('boss:' + foe, XY['task:' + pins[0]]);
  if (!XY['journal:' + e.id] && lower(((SS.journalRooms[e.key] || []).map(([s]) => s)).find(onMap)) === lower(scene)) put2('journal:' + e.id, XY['task:' + pins[0]]);
  BOSS_PIN.push(foe);
}
console.log(`bosses at their objective's pin, their arena off the map: ${BOSS_PIN.join(', ') || 'none'}`);

/* ── Objective steps on one point (21-Oct-2026, Albert's D32) ──
   The game draws one objective's pin at a time (QuestMapMarker); the steps whose pins fall on the
   same point (within 3 px) are one mark: STEPS, each group of TASKS indices in the objectives'
   order (js/quests.js CHAIN prev), and GOAL_ACT, every objective pin's Act (not only a group's: the
   Bellbeast's twelve stations had none, so the Map filed them under their rooms' Act 1 or 2): 3 past
   After the Fall (Black Thread Pt0, the Act 3 objective all the others follow), 2 past The Great
   Citadel (Citadel Seeker, which entering the Citadel ends), else 1, or its Act in the pane «Tareas»
   (js/collectibles.js WISHES) when that is later (Beast in the Bells: 3, though no chain leads to it). */
const STEPS = [], GOAL_ACT = {};
{
  const goals = TASKS.map((x, i) => i).filter((i) => TASKS[i][0] === 'goal' && XY['task:' + i]);
  const depth = (q) => { let n = 0; for (let c = Q.CHAIN[q]; c && c.prev; c = Q.CHAIN[c.prev]) n++; return n; };
  const past = (q, root) => { for (let k = (Q.CHAIN[q] || {}).prev; k; k = (Q.CHAIN[k] || {}).prev) if (k === root) return true; return q === root && root === 'Black Thread Pt0'; };
  const own = (q) => (CO.WISHES.find((w) => JSON.stringify(w[2]) === JSON.stringify(['quest', q])) || [])[1];
  // A stage with no row of its own takes its objective's, the next stage of the same name (Strength of the Sea's three).
  const next = (q) => Object.keys(Q.CHAIN).find((n) => Q.CHAIN[n].prev === q && Q.CHAIN[n].name.key === Q.CHAIN[q].name.key);
  const wish = (q) => { for (let n = q; n; n = next(n)) if (own(n)) return own(n); return 1; };
  for (const j of goals) GOAL_ACT[j] = Math.max(past(TASKS[j][1], 'Black Thread Pt0') ? 3 : past(TASKS[j][1], 'Citadel Seeker') ? 2 : 1, wish(TASKS[j][1]));
  const used = new Set();
  for (const i of goals) {
    if (used.has(i)) continue;
    const p = XY['task:' + i];
    const g = goals.filter((j) => !used.has(j) && Math.hypot(XY['task:' + j][0] - p[0], XY['task:' + j][1] - p[1]) <= 3);
    if (g.length < 2) continue;
    g.forEach((j) => used.add(j));
    g.sort((a, b) => depth(TASKS[a][1]) - depth(TASKS[b][1]) || a - b);
    STEPS.push(g);
  }
}

/* What stays aboard the Dauntilus: she's boarded once, from Hatchery Rock, a stop the Seaswimmer loses
   with upgradedSeafarerCrest (design/00-study.md), so what wasn't had by then is gone with her. */
{
  const aboard = EXTRAS.filter((x) => /^bay_ship_\d/i.test(x[3]));
  if (!aboard.length) fail('nothing aboard the Dauntilus: its rooms have another name');
  for (const x of aboard) {
    if (x[5] && (x[5].lost || x[5].gone)) fail(`${x[0]} ${x[3]} goes before the Dauntilus does: which says it?`);
    while (x.length < 5) x.push(null);
    x[5] = { ...(x[5] || {}), lost: ['flag', 'upgradedSeafarerCrest'], person: 'DAUNTILUS' };
  }
}

/* What was left in the High Halls' bank when its thieves came (tools/gating.js STOLEN). */
{
  const { flag, scene, ids } = require('./gating.js').STOLEN;
  for (const id of ids) {
    const of = EXTRAS.filter((x) => savedOf(x[2]).some((c) => c[1] === scene && c[2] === id));
    if (of.length !== 1) fail(`${scene} ${id}: ${of.length} marks, the bank's thieves take one`);
    while (of[0].length < 5) of[0].push(null);
    of[0][5] = { ...(of[0][5] || {}), lost: ['flag', flag], person: 'ROSARY_THIEF' };
  }
}

/* What was left in a Crest's chapel once its Crest is had (19-Dec-2026, a player's report): each of these
   chapels is entered by one door (entrances.json), and the door shuts for good once Hornet comes out with
   the Crest (the scenes' FSMs, read on 19-Dec-2026):
   - the Reaper's, the Wanderer's and the Beast's: «Chapel Door Control» (Greymoor_20b, Bonegrave, Ant_20;
     its Crest Type 1, 2, 3) shuts it as she comes out with the Crest unlocked and sets chapelClosed_<crest>,
     which the save keeps;
   - the Architect's: Under_17's «Architect Shrine Door» locks once the Crest is unlocked (GetIsCrestUnlocked
     Toolmaster: «Got Crest?» → Lock as she comes out, «Got Crest? 2» → Locked at every other entry) and sets
     no flag: the Crest had, unless the save was made inside (respawnScene Under_20, the door not yet passed).
   Over the saves: chapelClosed_<crest> unset only in those made inside the chapel; the Wanderer's bead «Geo Small Persistent (2)»
   missed in 22 of the 72 shut, the Architect's wall and corner in 38 of 49, never had after. */
{
  const CHAPELS = [
    ['Greymoor_20c', 'greymoor_20b', 'reaper', ['flag', 'chapelClosed_reaper']],
    ['Chapel_Wanderer', 'bonegrave', 'wanderer', ['flag', 'chapelClosed_wanderer']],
    ['Ant_19', 'ant_20', 'beast', ['flag', 'chapelClosed_beast']],
    ['Under_20', 'under_17', 'architect', ['all', ['crest', 'Toolmaster'], ['not', ['is', 'respawnScene', 'Under_20']]]],
  ];
  if (CO.CRESTS.architect !== 'Toolmaster') fail(`the Architect Crest's save name is ${CO.CRESTS.architect}: the shrine door tests Toolmaster`);
  const { doors } = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'entrances.json'), 'utf8'));
  for (const [chapel, from, crest, lost] of CHAPELS) {
    const ways = doors[lower(chapel)] || [];
    if (ways.length !== 1 || ways[0][0] !== from || ways[0][1] !== 'door1') fail(`${chapel} is entered by ${JSON.stringify(ways)}, not ${from}'s door alone: which shuts now?`);
    if (!D.CRESTS.some((c) => c.id === crest)) fail(`no Crest ${crest} for ${chapel}`);
    const inside = EXTRAS.filter((x) => lower(x[3]) === lower(chapel));
    if (!inside.length) fail(`nothing in ${chapel}, the ${crest} chapel: has it another name?`);
    for (const x of inside) {
      if (x[5] && (x[5].lost || x[5].gone)) fail(`${x[0]} ${x[3]} goes before the chapel shuts: which says it?`);
      while (x.length < 5) x.push(null);
      x[5] = { ...(x[5] || {}), lost, person: 'CHAPEL', crest };
    }
  }
}

/* What lava covers for good: the lava a gauntlet raises stays where it stops (reelbugs.json, a lava whose
   `when` is one flag: tools/extract-reelbugs.py RISEN), so what lies under it and wasn't had by then is gone:
   the Far Fields' gauntlet leaves it at 241.8 of Bone_East_LavaChallenge, over the hidden chamber at 190 (14-Dec-2026).
   Not the climb out of the Abyss: its lava is only there coming in from the church above («Check Entry», top1),
   and from below, by Abyss_13, the shaft is as it was till Spell Seeker is done, when rubble shuts it (js/rooms.js ABYSS). */
{
  const FROM_BELOW = new Set(['Abyss_09']);
  const { waters } = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'reelbugs.json'), 'utf8'));
  const risen = Object.entries(waters).flatMap(([scene, ws]) => ws.filter((w) => w.kind === 'lava' && (w.when || []).length === 1 && w.when[0][1] === true).map((w) => [scene, w.y, w.when[0][0]]));
  for (const scene of FROM_BELOW) if (!risen.some((r) => r[0] === scene)) fail(`${scene} has no risen lava any more (FROM_BELOW)`);
  const hidden = new Map(P.kept.hidden.map(([s, id, , , y]) => [(s + '|' + id).toLowerCase(), y]));
  for (const [scene, top, flag] of risen) {
    if (FROM_BELOW.has(scene)) continue;
    let under = 0;
    for (const x of EXTRAS) {
      if (x[3] !== scene) continue;
      const ys = savedOf(x[2]).map(([, s, id]) => ((P.objects[s.toLowerCase()] || {})[id] || [])[1] ?? hidden.get((s + '|' + id).toLowerCase()));
      if (!ys.length || ys.some((y) => typeof y !== 'number')) fail(`${scene} ${JSON.stringify(x[2])}: no height, so whether its lava covers it isn't known`);
      if (ys.some((y) => y >= top)) continue;
      if (x[5] && (x[5].lost || x[5].gone)) fail(`${x[0]} ${scene} goes before its lava rises: which says it?`);
      while (x.length < 5) x.push(null);
      x[5] = { ...(x[5] || {}), lost: ['flag', flag], person: 'RISEN_LAVA' };
      under++;
    }
    if (!under) fail(`${scene}: nothing under its risen lava, where there was a chamber`);
  }
}

/* The memories (gating.json memories: GameManager.IsMemoryScene) with something marked in them, and
   the boss whose fall closes each for good: what takes Hornet in is switched off with it (the
   thread_memory of Clover_01, Ant_Queen, Shellwood_11b and Coral_Tower_01, by their defeated flags;
   read on 13-Dec-2026). What wasn't had inside can't be any more (js/app-map.js, m.lost.memory). */
const MEMORIES = {};
{
  const CLOSED_BY = [[/^clover_/, 'clover-dancers'], [/^memory_coral_tower$/, 'crust-king-khann'], [/^memory_ant_queen$/, 'skarrsinger-karmelita'], [/^shellwood_11b_memory$/, 'nyleth']];
  // Those the story passes through once, with nothing of the Map's inside.
  const PASSED = /^memory_(first_sinner|needolin|red|silk_heart_\w+)$/;
  for (const scene of require('./gating.js').load('gen-spots').memories || fail('gating.json has no memories: run tools/extract-gating.py again')) {
    const by = CLOSED_BY.find(([re]) => re.test(scene));
    if (by) MEMORIES[scene] = by[1];
    else if (!PASSED.test(scene) || EXTRAS.some((x) => x[3].toLowerCase() === scene)) fail(`${scene} is a memory: which boss closes it? (MEMORIES)`);
  }
  for (const foe of Object.values(MEMORIES)) if (!BOSSES.some((b) => b[0] === foe && MEMORIES[b[1].toLowerCase()] === foe)) fail(`MEMORIES: ${foe} isn't fought in the memory it closes`);
}

/* ── How an extra is had, on its card (21-Oct-2026, Albert's D16) ──
   An extra a vendor sells (js/shop.js SHOP, by the thing it gives or its name: Jubilana's Choral
   Commandment, Grindle's Psalm Cylinder, Frey's furnishings): more { shop, price, after (the wishes
   first), needs (what else the shop waits for: NEEDS below) }. Then HOW: the ones a fight drops, a
   person gives or a challenge awards (read in their scenes, design/00-study.md, 21 Oct): more.how
   { kind: 'boss', foe } | { kind: 'npc' | 'challenge', who } | { kind: 'speed' } (the Weavenest's
   timed run in the Far Fields) | { kind: 'reelbugs', who, n } (Scratch's, for n species) | { kind: 'chapel', place, wish } (Shellwood's Weaver Effigy, reached
   through the Chapel of the Witch after Rite of Rebirth: wiki Weaver Effigy) | { kind: 'high' } (HIGH,
   below: easy to miss, and where to strike it from). */
{
  // What Frey's furnishings wait for that the site names (js/shop.js needs): the Bellhome entered, a
  // relic sold to Scrounge, the Vaultkeeper's collection complete, the Desk; BelltownFurnishingSpaAvailable
  // isn't read anywhere the site can say what sets it, so it's left out.
  const NEEDS = ['BelltownHouseVisited', 'IsAnyRelicsDeposited', 'LibrarianCollectionComplete', 'BelltownFurnishingDesk'];
  const shopList = Array.isArray(SH.SHOP) ? SH.SHOP : Object.values(SH.SHOP).flat();
  let sold = 0;
  for (const x of EXTRAS) {
    // A relic by its name, a furnishing by its flag or its name (the Bell Lacquer's flag isn't the thing Frey sells).
    if (x[0] !== 'bellhome' && x[2] && x[2][0] !== 'relic') continue;
    const s = shopList.find((w) => w.thing && (w.thing === x[2][1] || w.flag === x[2][1] || (x[0] === 'bellhome' && x[4] && x[4].key === w.name)));
    if (!s) continue;
    const after = (s.after || []).filter((q) => Q.CHAIN[q] || fail(`${s.item}: its wish ${q} isn't one of js/quests.js`));
    const needs = (s.needs || []).filter((f) => NEEDS.includes(f));
    x[5] = { ...(x[5] || {}), shop: s.vendor, price: s.price, ...(after.length ? { after } : {}), ...(needs.length ? { needs } : {}) };
    sold++;
  }
  const witch = Object.keys(Q.CHAIN).find((q) => Q.CHAIN[q].name && Q.CHAIN[q].name.key === 'QUEST_WITCH_CURSE_TITLE') || fail('no quest named QUEST_WITCH_CURSE_TITLE');
  const HOW_EXTRA = {
    'Grey Memento': { kind: 'boss', foe: 'watcher-at-the-edge' },      // Coral_39: DeactivateIfPlayerdataFalse defeatedGreyWarrior
    'Memento Garmond': { kind: 'boss', foe: 'lost-garmond' },          // Coral_33: Garmond Defeated Scene, garmondBlackThreadDefeated
    'Crowman Memento': { kind: 'boss', foe: 'crawfather' },            // Room_CrowCourt_02: the Battle Scene's drop
    'Memento Seth': { kind: 'challenge', who: N.text('SETH_NPC_MAIN') },   // Aqueduct_05_festival: once SethJoinedFleatopia, his scores beaten
    'Hunter Memento': { kind: 'npc', who: N.text('HUNTER_FAN_MAIN') },     // Halfway_01: Nuu, the Journal complete
    'Sprintmaster Memento': { kind: 'challenge', who: N.text('SPEEDMASTER_SUPER+SPEEDMASTER_MAIN') },   // his last race
    // Scratch's, for the species of reelbug brought to him (Bay_Mansion_Interior «Give Lure», «Give Key?», «Completed Boards?»).
    hasLavaLure: { kind: 'reelbugs', who: N.text('BAY_MANSION_ATTENDANT_MAIN'), n: 22 },
    BayMansionAttendantGaveKey: { kind: 'reelbugs', who: N.text('BAY_MANSION_ATTENDANT_MAIN'), n: 36 },
    'Reelbug Memento': { kind: 'reelbugs', who: N.text('BAY_MANSION_ATTENDANT_MAIN'), n: 60 },   // every one
    'Weaver Record Sprint_Challenge': { kind: 'speed' },               // Bone_East_Weavehome: it rises once the run is won
    'Weaver Totem Witch': { kind: 'chapel', place: N.text('CHAPEL_WITCH_SUPER+CHAPEL_WITCH_MAIN'), wish: witch },   // Shellwood_25
  };
  for (const [thing, how] of Object.entries(HOW_EXTRA)) {
    const x = EXTRAS.find((y) => y[2] && y[2][1] === thing) || fail(`HOW_EXTRA: no extra ${thing}`);
    if (how.foe && !BOSSES.some((b) => b[0] === how.foe)) fail(`HOW_EXTRA: no boss ${how.foe}`);
    x[5] = { ...(x[5] || {}), how };
  }
  /* Easy to miss (19-Dec-2026, design/03-redesign.md): Shellwood_26's fossil hangs at the top of a cave, at
     the screen's top edge. Unbroken in all 86 saves that entered the room, though 71 had been in the cave
     (its twig wall broken), 16 of them before Act 3 with the Faydown Cloak. Read in the scene: its «Control»
     (one hit of any kind) is on from the start, under «Normal World» (gone in Act 3), in a notch of the
     cave's dome open below, and nothing in the room switches it off. The camera stops at y 111.6 there
     (its view's top edge near 120.3); the fossil's trigger spans y 117.6 to 119.4. From the ledge on its
     right (x 54 to 60, y 108, a hazard respawn spot), a full jump (HeroController.Jump: 18.6 for 9 steps
     of 0.02 s, gravity 60: 5.48 up) and an upward slash near its top (the Hunter's reaches 3.19 over
     Hornet's middle, 1.55 over her feet) get to y 118.2 under it: so does every Crest's but the
     Shaman's. With the Faydown Cloak's second jump (about 4 more), from anywhere under it. */
  const HIGH = [['Shellwood_26', 'Shell Shard Fossil Shellwood (2)']];
  for (const [scene, id] of HIGH) {
    const x = EXTRAS.find((y) => y[2] && y[2][0] === 'bool' && y[2][1] === scene && y[2][2] === id) || fail(`HIGH: no extra ${scene}|${id}`);
    x[5] = { ...(x[5] || {}), how: { kind: 'high' } };
  }
  console.log(`how they're had: ${sold} extras sold by a vendor, ${Object.keys(HOW_EXTRA).length} by a fight, a person or a challenge; `
    + `${Object.keys(JOURNAL).length} Journal entries with rooms by Act (${JOURNAL_ACT3.length} Act 3 only); ${Object.keys(OPENS).length} fights opened by something; `
    + `objective steps on one point: ${STEPS.map((g) => g.join('+')).join(', ')}`);
}

/* ── Each room's first Act: the Map's Act filter (design/03-redesign.md, step 6, the Act filter) ──
   A mark is filtered by its own Act or its room's, the later (js/app-map.js). Most marks have no Act
   of their own (the benches, the people, the caches, walls and levers: 1,525 of 2,066 in Free mode);
   their room's is the first Act it can be entered in, worked out on the game's doors (js/graph.js):
     3  what only Act 3 has (act3Only above: the map's Act 3 pieces, the rooms only reached through
        them, the Abyss and Lost Verdania)
     1  every room the doors reach from the first room (Tut_01), or from a room that holds a thing of
        Act 1 of its own (it proves the room open then: the Slab's, reached through its cell), without
        going through a door of ACT2_DOORS or into a room of Act 3
     2  the rest: the Citadel, where Act 2 begins (the Acts page: «The second Act begins upon entering
        the Citadel»), and what only an ability of Act 2 opens (the Clawline, the Faydown Cloak: both
        Act 2's, js/collectibles.js WHERE)
   ACT2_DOORS: each way in, [one side, the other, why], both ways. A door whose far side the run finds
   open in Act 1 anyway (a thing of Act 1 there, or another way round) stops it: the table needs reading.
   Out: ROOM_ACT, scene (lower case) → 2 or 3; a room not in it is Act 1. A scene the doors don't
   know (a room of its own on the map with no door read: the Ventrica hub's station) takes its
   area's (AREA_ACT, area → 2 or 3, when every room of it the doors know is that Act or later). */
const ACT2_DOORS = [
  ['Coral_10', 'Song_19_entrance', 'the Grand Gate (wiki Acts: Act 2 begins upon entering the Citadel, after the Last Judge)'],
  ['Organ_01', 'Library_12', 'the Phantom\'s way into the Citadel (wiki Acts: after defeating the Phantom)'],
  ['Shadow_22', 'Library_07', 'Bilewater into the Whispering Vaults: the Citadel'],
  ['Slab_01', 'Song_04', 'the Slab into the Choral Chambers: the Citadel'],
  ['Peak_01', 'Peak_02', 'wiki Mount Fay: «The Clawline is needed to access it»'],
  ['Peak_01', 'Peak_07', 'wiki Mount Fay: «The Clawline is needed to access it»'],
  ['Coral_34', 'Coral_25', 'wiki Sands of Karak: the Clawline\'s rings are «the only entry point», the shortcuts open from within'],
  ['Coral_32', 'Coral_38', 'wiki Sands of Karak: the Clawline\'s rings are «the only entry point», the shortcuts open from within'],
  ['Coral_35', 'Coral_35b', 'wiki Sands of Karak: the Clawline\'s rings are «the only entry point», the shortcuts open from within'],
  ['Greymoor_06', 'Wisp_04', 'wiki Wisp Thicket: «The Faydown Cloak is required to enter this area»'],
  ['Shadow_01', 'Aqueduct_04', 'wiki Putrified Ducts: the Bilewater way is opened from within, «the rest ... through the Memorium entrance»'],
  ['Shadow_23', 'Bay_04', 'the one-way wall breaks from the Bay\'s side alone (its bool, bay04_brokeReturnWall, is the one Bay_04 sets: read in both scenes, 12-Dec-2026)'],
  ['Room_Caravan_Spa', 'aqueduct_05_caravan', 'the Flea Caravan settles in Fleatopia only once Hornet has seen it (js/acts.js)'],
  ...GATES.GATES.filter((g) => g[2] === 2).map(([a, b, , , why]) => [a, b, why]),
];
const ROOM_ACT = {}, AREA_ACT = {};
{
  const low = (s) => String(s).toLowerCase();
  const adj = new Map();
  const link = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); };
  for (const [a, bs] of Object.entries(SS.graph)) for (const b of bs) { link(low(a), low(b)); link(low(b), low(a)); }
  const shut = new Set();
  for (const [a, b] of ACT2_DOORS) {
    if (!(adj.get(low(a)) || new Set()).has(low(b))) fail(`ACT2_DOORS: js/graph.js has no door ${a} ↔ ${b} any more`);
    shut.add(low(a) + '|' + low(b)); shut.add(low(b) + '|' + low(a));
  }
  // The rooms that hold a thing of Act 1 of its own.
  const ones = [];
  CO.PIECES.forEach((p, i) => { if (p[1] === 1) ones.push(AT.pieces[i]); });
  for (const cat of ['tools', 'crests', 'skills', 'arts']) for (const [id, w] of Object.entries(CO.WHERE[cat])) if (w[0] === 1) ones.push(AT[cat][id]);
  for (const [, scene, , act] of BOSSES) if (act === 1) ones.push(scene);
  for (const g of SS.gauntlets.GAUNTLETS) if (g.act === 1) ones.push(g.scene);
  for (const x of EXTRAS) if (x[1] === 1) ones.push(x[3]);
  TASKS.forEach((x, i) => {
    // A thing a wish of Act 1 asks for may lie in the Bay too (Alchemist's Assistant's Plasmium, under Gamorga): no proof the room is open then.
    if (/^bay_/i.test(x[3]) && !(Q.CHAIN[x[1]] || {}).expansion) return;
    const w = CO.WISHES.find((v) => JSON.stringify(v[2]).includes(JSON.stringify(x[1])));
    if ((x[0] === 'goal' ? GOAL_ACT[i] : w && w[1]) === 1) ones.push(x[3]);
  });
  const seeds = new Set(['tut_01']);
  for (const s of ones) {
    // Nor from one (Gamorga's Plasmium, for Act 1's Alchemist's Assistant).
    if (!s || /^bay_/i.test(s)) continue;
    const k = adj.has(low(s)) ? low(s) : low((R.roomOf(s) || {}).scene || s);
    if (adj.has(k) && !act3Only(k)) seeds.add(k);
  }
  const one = new Set(seeds), todo = [...seeds];
  while (todo.length) {
    const n = todo.pop();
    for (const m of adj.get(n) || []) if (!one.has(m) && !shut.has(n + '|' + m) && !act3Only(m)) { one.add(m); todo.push(m); }
  }
  for (const [a, b, why] of ACT2_DOORS) if (one.has(low(a)) && one.has(low(b))) fail(`ACT2_DOORS: ${a} ↔ ${b} (${why}) is open in Act 1 on both sides: read it again`);
  for (const s of [...adj.keys()].sort()) { const v = act3Only(s) ? 3 : one.has(s) ? 1 : 2; if (v > 1) ROOM_ACT[s] = v; }
  for (const s of [...ACT3_ROOMS].sort()) ROOM_ACT[s] = 3;
  const lowest = {};
  for (const s of adj.keys()) { const a = R.areaOf(s); if (a) lowest[a] = Math.min(lowest[a] || 3, ROOM_ACT[s] || 1); }
  for (const [a, v] of Object.entries(lowest).sort()) if (v > 1) AREA_ACT[a] = v;
  const n2 = Object.values(ROOM_ACT).filter((v) => v === 2).length;
  console.log(`rooms by first Act: ${one.size} Act 1, ${n2} Act 2, ${Object.keys(ROOM_ACT).length - n2} Act 3 (${ACT2_DOORS.length} doors of Act 2, ${seeds.size} rooms holding a thing of Act 1)`);
}

// The Map admin's fixes keyed by an index of these lists follow their marks (stops the run if one can't).
require('./follow-fixes.js').run('spots', { EXTRAS, TASKS, VENDORS, XY });

const size = write(OUT, `js/spots.js — where the Map draws each thing, and what it shows beyond the 100%.
   GENERATED by tools/gen-spots.js from the site's data, kb/data/completionist/ and
   kb/data/game/pickups.json, wishes.json, entrances.json and hunts.json (tools/extract-pickups.py,
   tools/extract-wishes.py, tools/extract-entrances.py, tools/extract-hunts.py, the game's own files):
   not edited by hand.
   Change the generator and run npm run data. Scenes as the game names them (js/rooms.js places
   them in either case).

     AT       { pieces: { PIECES index: scene }, tools: { COUNTED group's first id, and the six
              outside the 100%: scene }, crests, skills, arts: { id: scene }, everbloom: scene,
              act: { key: Act } for what's outside the 100% and js/collectibles.js WHERE lacks }:
              where each thing of the 100% is had (its pickup, its vendor, its Wishwall, its
              boss's arena, its giver, who ends its wish in person elsewhere)
     ALSO     a thing's key ('tools:<id>', 'piece:<i>', 'extra:<i>', 'person:<id>', 'boss:<foe>') → [scene, check, way?]: its other
              room, and the check that says the game has it there. A Tool sold that lies there once
              its seller is gone (the Curveclaw once the Mottled Skarr dies, the Weighted Belt once
              Mort does; its point XY '<key>:found'); with way { kind: 'shop', vendor, price, act: 3,
              from }, what a vendor sells only in Act 3 once from (who had it before) is gone
              (Grindle's: Pebb's, Mort's and Lumble's wares; its point XY '<key>:<vendor>'); with way
              { kind: 'moved', act: 3, foe | wish }, what Act 3 moves to another room (MOVED:
              Mossberry no. 3, the Memory Locket of «Volatile Flintbeetles»; its point XY
              '<key>:found'); { kind: 'moved', act, npc, from } what someone takes away (Plinney
              and the Needle upgrades not had, in Shellgrave in Act 3 till rescued), { kind:
              'moved', act: 2, skipped } a boss met elsewhere once that area is entered unbeaten
              (Moorwing at the Greymoor Bellway): MOVED_BY; check as EXTRAS', plus ['tool', name]
              (that Tool unlocked) and ['not', check]
     PLACES   a thing's key → { at: [[scene, check, act?]], guide, why }: the places a value of the save puts
              it at instead of its own room (the Flea Brew at the caravan's stop, the Bell Eater at
              its Bellway), each with the check that it's there now; guide, Free mode shows them;
              why, its card's reason ('caravan', 'bellway'); its point XY '<key>:<scene>'
     VARIANTS a thing's key ('tools:silkshot') → { item, at: [[variant, save name, scene, act]] }:
              the places one of its variants is had (the Silkshot's three repairs: the rune desk in
              Mount Fay, the Twelfth Architect, the Forge Daughter), each the js/data.js attack id,
              the save's name for it, its room (its point: XY key in the thing's own AT room, else
              key + ':' + variant) and the first Act it can be done in there; item the EXTRAS index of what each repair takes (the
              Ruined Tool)
     LEFT     a vendor the game takes away for good → the check that says it has (the Twelfth
              Architect, ArchitectLeft): its shop and what it repairs go
     EXTRAS   [kind, act, check, scene, name?, more?]: what doesn't count (relics by kind, mossberry,
              silkeater, memento, bellhome, spawn, rosary-cache, shard-cache, wall, then lever,
              plate, gate, lock, shortcut, silkwall from the game's scenes, then map, rosaries,
              shards, the doors a key opens no mark had yet); act null when the thing has no Act of
              its own; more { shop, price } for a map Shakra sells, { machine, price } for one a
              map machine sells, { found } for one found, { item } for a rosary or shard item
              ({ item, fight } for one an arena drops: that gauntlet's id), { vendor, price } for
              one a vendor sells (Frey's furnishings), { icon, melody } for the Sacred Cylinder
              (its picture in assets/map/icons/, the CO.PIECES melody it leads to), { gone: 'act3' }
              for what the game takes away when Act 3 begins, { lost: check, person } for what the game takes away with someone once that check holds
              (Grindle's cell door; the Dauntilus and what's aboard; the bank's rosaries; what a gauntlet's lava covers; what's left in a Crest's chapel), { mode: 'steel' or 'normal' } for what only that mode has,
              { was } the check it had before the save checks and { wasKind } the kind it had
              before (a slot kept before has its marks by those, js/savefile.js gameOf: had then
              is had now, as the new check takes in the old); check as
              js/collectibles.js's, plus ['relic', name], ['memento', name], ['int', scene, id,
              value] (['int', scene, id, value, 'min']: at least value), ['geo', scene, id] and
              ['accepted', quest] (the wish taken, done or not)
     BOSSES   [foe id, scene, check, act, more?]: each boss fight's arena, whether it's beaten and
              the first Act it can be fought in; check also ['kills', Journal name, n] (at least n
              of it beaten); more { of, coming, gone } for a boss that may come back (the Skull
              Tyrant to Bone Bottom): of the foe it is, coming the check that it's on its way,
              gone 'act3' when Act 3 takes it away unbeaten
     VENDORS  vendor id → the rooms it sells in; PEOPLE  npc id → its room
     BELLS    [playerData field, scene (, name)]: the six Bellshrines (the Grand Gate asks for five)
     KEYS     a lock's key (js/quests.js LOCKS, or the extra's own lockKey) → its name
     MAPS     a map's flag (Has<X>Map, without Has and Map) → the area it draws (or areas: the islands' one map)
     SEA      Sea of Sorrow's islands, how each is reached: area → { price (the Boatbug's fare, js/shop.js
              BOAT; none: the Seaswimmer alone), spy (the island whose spyglass finds it), from (the stop
              it's boarded from, with no room on the map), name (one the map doesn't draw: Reelers' Raft) }
     TASKS    [kind, quest, check, scene, picture, name?, mode?, steel?, gone?, alt?]: the wishes and the main
              objectives (kind 'qitem' what a wish asks for, 'wspot' where a wish is done, 'goal' a
              main objective's pin), quest its save name (js/quests.js), check as EXTRAS' plus
              ['held', collectable] and ['steel', scene] (a Steel Sentinel spot seen), picture
              under assets/map/, name the thing's (a wish's and an objective's are the quest's),
              mode 'steel' when only Steel Soul has it, 'classic' when it doesn't, steel the spot's scene when the save
              chooses it (SteelQuestSpots), gone 'act3' when the game takes it away as Act 3 begins,
              alt { at, by, open, foe, vanish } for one of the places one thing may be in (a Flintbeetle's
              two, the Bellbeast's twelve stations): at the check that it's this one in this game,
              by what picks ('shortcut'), open whether it's this one once that's open, foe the
              enemy's name; vanish: once the thing is done and this isn't the place, it has no pin
              but counts as had (the Bellbeast's; it and the Herald's have no by, open or foe)
     HUNTS    a hunt or gather wish whose thing only enemies give while it's on → [the thing's save
              name (its js/quests.js CHAIN asks), [[Journal entry key, scene, how many], ...]]: the
              rooms on the map where those enemies are, the most first (the Map's «Where to hunt»)
     ASKS     a wish's quest → [{ save, n, keys, held }]: what it asks for that the Map marks on
              another layer (Pale Oil, Mossberries, a Tool, the Fleas, the Void Masses: those
              marks' keys), n of it; held when the thing held says it's met (js/savefile.js
              carried), else n of those marks had. The wish's pin opens them until it's met
     XY       a thing's key ('piece:<i>', 'tools:<id>', '<key>:found', '<key>:<vendor>', 'tools:<id>:<variant>', 'arts:<id>', 'extra:<i>'…, 'person:<id>',
              'board:<scene>', 'bell:<field>', 'task:<i>', 'shakra:<i>', 'shop:<vendor>:<i>', 'giver:<scene>', 'boss:<foe>', 'journal:<entry>', 'gaunt:<id>',
              'everbloom') → its point on the map, in the image's pixels: where
              the game has it in its room (the object's place in the scene, or whoever stands for it,
              placed as the game places a point: js/rooms.js mapPoint); in an interior, the door
              it's entered by (tools/map-point.js); '<key>:act3', where a thing at a vendor
              is in a game in Act 3, when the game moves that vendor within the room then
              (SHOP_ACT3: Jubilana in the Songclave, her shop and what she sells there)
     SEATS    scene (lower case) → { respawn marker's name → its point on the map }: where the game
              wakes Hornet when a save names that marker (respawnScene, respawnMarkerName: a bench's
              RestBench, a room's Death Respawn Marker), her feet on the ground under it (a bench's
              own foot, the terrain under a marker), in the image's pixels; js/rooms.js restPoint
     MEMORIES a memory's scene (lower case) → the boss whose fall closes it for good
     GIVER    scene a wish is offered in (js/quests.js FROM) → [the person who stands for it there
              (their key in people.json), their name (the game's), the key of the mark that is them
              in that room already, or null], or null, nobody: the Map names the mark by them or
              lists the wishes on theirs; tools/gen-people.js doesn't draw them again. 'room:who'
              for a wish someone else offers in that room
     QUEST_GIVER  such a wish → its 'room:who'
     WISH_GONE  the givers, Wishwalls and wishes ('giver:<scene>', 'board:<scene>', 'wish:<quest>') gone once Act 3 begins
     JOURNAL  a Journal entry's key → { room: [before Act 3, Act 3] }: 1 its enemies roam there, 0 none
              there then, or [gauntlet ids]: only in their waves ('' an arena that's none of the 49);
              only the rooms that aren't 1 in both (js/journal-rooms.js has them all)
     JOURNAL_ACT3  the entries no room has before Act 3
     OPENS    'boss:<foe>' or 'gaunt:<id>' → { wish | after | art | freed, check }: what the game waits
              for before it puts that fight there (a wish taken, a wish granted, an ability, a Journal
              entry's enemies freed), and the save's check that it holds; also 'tools:<id>',
              'piece:<i>', 'extra:<i>' or 'task:<i>' → { wish, room: true, check }: a thing in a room
              every door into which that wish shuts until it's taken (the Reserve Bind, in Hang_17b)
     STEPS    [[TASKS index, …]]: a main objective's steps the game pins on one point, in its order
     GOAL_ACT TASKS index → the first Act each objective pin can be on (its chain, or its wish's)
     ROOM_ACT a room's scene (lower case) → its first Act, 2 or 3 (a room not in it is Act 1): the
              Map's Act filter for the marks with no Act of their own (ACT2_DOORS, act3Only)
     AREA_ACT an area → 2 or 3 when every room of it the doors know is: a scene they don't know
              takes it`,
'spots', [['AT', AT], ['ALSO', ALSO], ['PLACES', PLACES], ['VARIANTS', VARIANTS], ['LEFT', LEFT], ['EXTRAS', EXTRAS], ['BOSSES', BOSSES], ['VENDORS', VENDORS], ['PEOPLE', PEOPLE], ['BELLS', BELLS], ['KEYS', KEYS], ['MAPS', MAPS], ['SEA', SEA], ['TASKS', TASKS], ['HUNTS', HUNTS], ['ASKS', ASKS], ['XY', XY], ['SEATS', SEATS], ['GIVER', GIVERS], ['QUEST_GIVER', QUEST_GIVER], ['WISH_GONE', WISH_GONE],
  ['MEMORIES', MEMORIES], ['JOURNAL', JOURNAL], ['JOURNAL_ACT3', JOURNAL_ACT3], ['OPENS', OPENS], ['STEPS', STEPS], ['GOAL_ACT', GOAL_ACT], ['ROOM_ACT', ROOM_ACT], ['AREA_ACT', AREA_ACT]]);
const kinds = {};
for (const x of EXTRAS) kinds[x[0]] = (kinds[x[0]] || 0) + 1;
console.log(`js/spots.js  ${placed.length} things of the 100% placed, ${EXTRAS.length} extras (${Object.entries(kinds).map(([k, n]) => n + ' ' + k).join(', ')}), `
  + `${BOSSES.length} bosses  (${size} bytes)`);
if (unplaced.length) console.log(`not placed (${unplaced.length}): ${unplaced.join('; ')}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
