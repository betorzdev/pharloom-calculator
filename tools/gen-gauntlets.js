#!/usr/bin/env node
/* tools/gen-gauntlets.js: generates js/gauntlets.js: the 56 enemy gauntlets (the wiki's 49 and
   seven of Sea of Sorrow's, from the game: SEA, below), each with its area,
   its place, its reward and its waves.
     node tools/gen-gauntlets.js       (npm run data runs it with the other generators)
   Offline: it reads kb/data/raw/ (npm run kb) and the game's text dump.

   Where each thing comes from: the wiki's "Enemy Gauntlets (Silksong)" page lists them in order,
   under each area's heading (== [[Bilewater]] ==) and, for some, a place's (=== [[Bilehaven]]
   ===), each transcluded from a subpage; the subpage's table has the reward and one row per wave,
   its enemies as links (with "x2" when there are several). The enemies are joined to
   js/enemies.js by the game's Journal name; the names of places and rewards are the game's
   (tools/names.js), and the area's is js/collectibles.js's. The prose (where each one spawns,
   what triggers the next) isn't taken.

   Whether a save has cleared each one (DONE, below) isn't on the wiki: it's the game's. Its arenas
   are BattleScene components in the scenes' bundles (tools/extract-battles.py lists the 59 with
   their waves and what each saves), paired by hand to the wiki's by area and waves, and each
   condition checked on the author's 92 saves (design/00-study.md §9, phase 7). */
'use strict';
const path = require('path');
const W = require('./wiki.js');
const { names } = require('./names.js');
const { write } = require('./emit.js');
require('../js/enemies.js');
require('../js/collectibles.js');
require('../js/journal-rooms.js');
require('../js/map.js');
const EN = globalThis.SS.enemies;
const CO = globalThis.SS.collectibles;

const OUT = path.join(__dirname, '..', 'js', 'gauntlets.js');
const INDEX = 'Enemy Gauntlets (Silksong)';
function fail(msg) { throw new Error('gen-gauntlets: ' + msg); }
/* How a save says each gauntlet is cleared, in js/collectibles.js's conditions (js/savefile.js
   reads them): the arena's own flag when it has one, 'bool' (sceneData, the component's object
   name) or 'flag' (playerData, its setPDBoolOnEnd). A few aren't a BattleScene, or save nothing:
   those take what the fight leaves behind, the boss defeated or the reward's pickup. */
// Subpages the wiki renamed (December 2026: "Sinner's Road 1" and "Whiteward 1" lost their number
// once each area was left with one): the site keeps their ids, which saved progress and js/requires.js
// carry.
const KEPT = { "Sinner's Road": 'sinners-road-1', Whiteward: 'whiteward-1' };
const DONE = {
  groal: ['flag', 'DefeatedSwampShaman'],
  'bone-bottom': ['bool', 'Chapel_Wanderer', 'Battle Scene'],
  'choral-chambers': ['flag', 'song_04_battleCompleted'],
  'cogwork-core-1': ['bool', 'Cog_05', 'Battle Scene'],
  'cogwork-core-2': ['flag', 'completedCog10_abyssBattle'],
  'cogwork-core-3': ['bool', 'Cog_07', 'Battle Scene'],
  'deep-docks-1': ['bool', 'Room_Forge', 'Battle Scene'],
  'deep-docks-2': ['bool', 'Dock_08', 'Battle Scene'],
  'deep-docks-3': ['bool', 'Dock_03c', 'Battle Scene'],
  'far-fields-1': ['flag', 'completedLavaChallenge'],   // Bone_East_LavaChallenge's arena saves nothing
  karmelita: ['flag', 'defeatedAntQueen'],              // her gauntlet is a memory (Memory_Ant_Queen)
  'far-fields-2': ['bool', 'Bone_East_25', 'Battle Scene'],
  'greymoor-1': ['flag', 'greymoor_04_battleCompleted'],
  'greymoor-2': ['bool', 'Greymoor_04', 'Black Thread Battle Scene'],
  'greymoor-3': ['bool', 'Room_CrowCourt', 'Battle Scene'],
  crawfather: ['flag', 'defeatedCrowCourt'],
  // Ant_08's arena saves nothing; picking the Vintage Nectar up starts it (checked with GourmandGivenNectar).
  'greymoor-4': ['bool', 'Ant_08', 'Collectable Item Pickup'],
  'greymoor-5': ['bool', 'Greymoor_20c', 'Battle Scene'],
  'high-halls-1': ['flag', 'hang04Battle'],
  'high-halls-2': ['bool', 'Hang_04', 'Battle Scene Act3'],
  'hunters-march-1': ['bool', 'Ant_02', 'Battle Scene'],
  'hunters-march-2': ['flag', 'ant04_battleCompleted'],
  'hunters-march-3': ['bool', 'Ant_05b', 'Battle Scene'],
  'hunters-march-4': ['flag', 'ant21_InitBattleCompleted'],
  'hunters-march-5': ['bool', 'Ant_21', 'Battle Scene Extra'],
  'hunters-march-6': ['bool', 'Ant_04_mid', 'Battle Scene Black Thread'],
  'the-marrow-1': ['bool', 'Bone_01', 'Battle Scene'],
  'the-marrow-2': ['bool', 'Bone_18', 'Battle Scene'],   // its Act 3 arena saves under the same name
  memorium: ['bool', 'Arborium_07', 'Battle Scene'],
  // The Coral Tower is a memory (Memory_Coral_Tower) whose four floors save nothing: Khann ends it.
  'coral-tower-1': ['flag', 'defeatedCoralKing'],
  'coral-tower-2': ['flag', 'defeatedCoralKing'],
  'coral-tower-3': ['flag', 'defeatedCoralKing'],
  khann: ['flag', 'defeatedCoralKing'],
  'shellwood-1': ['bool', 'Shellwood_01b', 'Battle Scene'],
  'shellwood-2': ['flag', 'savedPlinney'],
  /* Not a BattleScene: the Roachkeeper in Dust_06 drops the Simple Key. The key's pickup and the
     Roachkeeper go once CollectedDustCageKey is set, so the pickup's bool is never written (unset in
     all 77 of the author's saves): the flag that removes it says (REMOVED, below). */
  'sinners-road-1': ['bool', 'Dust_06', 'Collectable Item SimpleKey'],
  lugoli: ['flag', 'defeatedRoachkeeperChef'],
  'the-slab-1': ['bool', 'Slab_23', 'Battle Scene'],
  /* Slab_16 has two arenas, and both set slab_cloak_battle_completed: its FSM picks one on the
     way in by whether Hornet wears the Cloakless Crest, that is, whether a Wardenfly caught her.
     The Cloaked one's own sceneData flag isn't in any of the 92 saves, so what tells them apart
     is Slab_03's door_slabCaged (set in 3 of the author's 4 games that did it). */
  'the-slab-2': ['all', ['flag', 'slab_cloak_battle_completed'], ['bool', 'Slab_03', 'door_slabCaged']],
  'the-slab-3': ['all', ['flag', 'slab_cloak_battle_completed'], ['not', ['bool', 'Slab_03', 'door_slabCaged']]],
  broodmother: ['flag', 'defeatedBroodMother'],
  'underworks-1': ['flag', 'under07_battleCompleted'],
  'underworks-2': ['bool', 'Under_10', 'Battle Scene'],
  'underworks-3': ['bool', 'Under_18', 'Battle Scene'],
  verdania: ['flag', 'aspid06_battleComplete'],
  'whispering-vaults-1': ['flag', 'completedLibraryEntryBattle'],
  'whispering-vaults-2': ['flag', 'completedLibraryAcolyteBattle'],
  'whiteward-1': ['quest', 'Save Sherma'],   // Ward_09's arena saves nothing; it's Sherma's wish
  unravelled: ['flag', 'wardBossDefeated'],
};
/* Where each one is fought: the arena's scene (tools/extract-battles.py), or the boss's, the
   pickup's, the Roachkeeper's. js/rooms.js places it on the map. */
const SCENE = {
  groal: 'Shadow_18', 'bone-bottom': 'Chapel_Wanderer', 'choral-chambers': 'Song_04', 'cogwork-core-1': 'Cog_05',
  'cogwork-core-2': 'Cog_10_Destroyed', 'cogwork-core-3': 'Cog_07', 'deep-docks-1': 'Room_Forge', 'deep-docks-2': 'Dock_08',
  'deep-docks-3': 'Dock_03c', 'far-fields-1': 'Bone_East_LavaChallenge', karmelita: 'Memory_Ant_Queen', 'far-fields-2': 'Bone_East_25',
  'greymoor-1': 'Greymoor_04', 'greymoor-2': 'Greymoor_04', 'greymoor-3': 'Room_CrowCourt', crawfather: 'Room_CrowCourt_02',
  'greymoor-4': 'Ant_08', 'greymoor-5': 'Greymoor_20c', 'high-halls-1': 'Hang_04_Boss', 'high-halls-2': 'Hang_04',
  'hunters-march-1': 'Ant_02', 'hunters-march-2': 'Ant_04_mid', 'hunters-march-3': 'Ant_05b', 'hunters-march-4': 'Ant_21',
  'hunters-march-5': 'Ant_21', 'hunters-march-6': 'Ant_04_mid', 'the-marrow-1': 'Bone_01', 'the-marrow-2': 'Bone_18',
  memorium: 'Arborium_07', 'coral-tower-1': 'Memory_Coral_Tower', 'coral-tower-2': 'Memory_Coral_Tower',
  'coral-tower-3': 'Memory_Coral_Tower', khann: 'Memory_Coral_Tower', 'shellwood-1': 'Shellwood_01b', 'shellwood-2': 'Shellgrave',
  'sinners-road-1': 'Dust_06', lugoli: 'Dust_Chef', 'the-slab-1': 'Slab_23', 'the-slab-2': 'Slab_16', 'the-slab-3': 'Slab_16',
  broodmother: 'Slab_16b', 'underworks-1': 'Under_07', 'underworks-2': 'Under_10', 'underworks-3': 'Under_18', verdania: 'Clover_04b',
  'whispering-vaults-1': 'Library_02', 'whispering-vaults-2': 'Library_02', 'whiteward-1': 'Ward_09', unravelled: 'Ward_02_Boss',
};
/* A gauntlet that can't be fought any more, and what says so (js/app-map.js draws it as one the game
   has taken away, design/03-redesign.md, step 6, the save checks, 3 A): the other arena of a pair
   (Slab_16's FSM picks one on the way in, by the Cloakless Crest: a game fights one; the author's
   first game fought the second, its Steel Soul game the third), or an arena the game swaps out when
   Act 3 begins (its object under the room's «Normal World»: kb/data/game/gating.json world
   'normal'). Each { gauntlet: the other's id } or 'act3'. */
const PAIRS = { 'the-slab-2': 'the-slab-3', 'the-slab-3': 'the-slab-2' };
const GATING = require('./gating.js').load('gen-gauntlets').items;   // stops unless pickups.json is of the same patch
const GATING_LC = new Map(Object.entries(GATING).map(([k, v]) => [k.toLowerCase(), v]));
// An arena saved by a playerData flag (its setPDBoolOnEnd): its object, by kb/data/game/pickups.json battles.
const PICKUPS = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'pickups.json'), 'utf8'));
const BATTLES = PICKUPS.battles;
/* An arena's own object in its scene (pickups.json battles): the one its done check names, by its
   bool or the flag it sets once won, else the scene's only one. [object, x, y, flag] or null. */
const flatOf = (c) => (c[0] === 'any' || c[0] === 'all' ? c.slice(1).flatMap(flatOf) : [c]);
function arenaOf(scene, done) {
  const all = BATTLES[scene.toLowerCase()] || [];
  return flatOf(done).map((c) => all.find((b) => (c[0] === 'bool' && c[1].toLowerCase() === scene.toLowerCase() && b[0] === c[2])
    || (c[0] === 'flag' && b[3] === c[1]))).find(Boolean) || (all.length === 1 ? all[0] : null);
}
/* What an arena drops, from the game when the wiki gives no reward: the pickup lying in its scene
   inside the arena's object (gating.json inside; the arena switches it on once won), unless nothing
   ever lays it (tools/gating.js NEVER: the Heavy Rosary Necklace of Library_02's Acolytes, the wiki's
   «Nothing» being right; read on 16-Oct-2026 as dropped, on 13-Dec-2026 as not). Its name the game's (js/data.js ITEMS, by js/collectibles.js PURSE). */
function droppedBy(scene, done, D) {
  const arena = arenaOf(scene, done);
  if (!arena) return null;
  const got = [];
  for (const [save, at] of Object.entries(PICKUPS.lying || {})) {
    for (const [sc, id] of at) {
      if ((GATING_LC.get((sc + '|' + id).toLowerCase()) || {}).never) continue;
      if (sc.toLowerCase() !== scene.toLowerCase() || (GATING_LC.get((sc + '|' + id).toLowerCase()) || {}).inside !== arena[0]) continue;
      const p = CO.PURSE.find((x) => x[1] === save) || fail(`${scene}: its arena drops ${save}, which js/collectibles.js PURSE doesn't name`);
      got.push((D.ITEMS.find((x) => x.id === p[0]) || fail(`no item ${p[0]}`)).name);
    }
  }
  if (got.length > 1) fail(`${scene}: its arena drops ${got.length} things: droppedBy needs reading again`);
  return got[0] || null;
}
const gatingOf = (c) => {
  if (c && c[0] === 'bool') return GATING_LC.get((c[1] + '|' + c[2]).toLowerCase()) || {};
  if (c && c[0] === 'flag') {
    for (const [scene, list] of Object.entries(BATTLES)) for (const [obj, , , flag] of list) if (flag === c[1]) return GATING_LC.get((scene + '|' + obj).toLowerCase()) || {};
  }
  return {};
};
/* A reward's pickup that the game takes away once a flag is set (gating.json removedBy) is had by
   that flag too: it never writes its own bool then. Only a pickup's, not an arena's (an arena the
   game switches off is closed, not won). */
const REMOVED = (c) => (c[0] === 'bool' && !/Battle Scene/.test(c[2]) && (gatingOf(c).removedBy || []).length
  ? ['any', c, ...gatingOf(c).removedBy.map((f) => ['flag', f])] : c);
/* One that may never appear at all, and the check that it won't (read in the game's code on
   13-Dec-2026, GameManager.TimePasses): Hunter's March's fifth. As the game kills the Mottled Skarr
   it sets ant21_ExtraBattleAdded, and only then is «Battle Scene Extra» there (its
   DeactivateIfPlayerdataFalse), if the room's first fight is won and neither the Curveclaw nor the
   Curvesickle is held. So once he's dead without it, or the Tool is had first, never. */
const LOST = {
  'hunters-march-5': { person: 'MOTTLED_SKARR', lost: ['all', ['not', ['flag', 'ant21_ExtraBattleAdded']],
    ['any', ['flag', 'antMerchantKilled'], ['tool', 'Curve Claws'], ['tool', 'Curve Claws Upgraded']]] },
};
const goneOf = (id, c) => (PAIRS[id] ? { gauntlet: PAIRS[id] } : gatingOf(c).world === 'normal' ? 'act3' : undefined);
/* The first Act each can be fought in, read in its wiki subpage (11-Oct-2026): Act 3's own ("appears
   in Act 3", black-threaded, Silk Soar, Elegy of the Deep's Coral Tower and Karmelita, the
   Crawfather's), Act 2's by what it asks for (Clawline, Faydown Cloak, an Act 2 wish: the
   completionist's tasks.ts) or its area (the Citadel's, the boss's own Act in bosses.ts), the rest
   Act 1. The Choral Chambers' closes when Act 3 begins; the Slab's third is reached from the
   Choral Chambers. Hunter's March's fifth appears only once the Mottled Skarr is dead (its subpage),
   and he dies only after the Cogwork Dancers, the First Shrine's bell or the Clawline (wiki Tools,
   its Curveclaw note): Act 2 (read again on 18-Oct-2026; it was Act 1 here). */
const ACT = {
  groal: 2, 'bone-bottom': 1, 'choral-chambers': 2, 'cogwork-core-1': 2, 'cogwork-core-2': 3, 'cogwork-core-3': 3,
  'deep-docks-1': 1, 'deep-docks-2': 1, 'deep-docks-3': 2, 'far-fields-1': 2, karmelita: 3, 'far-fields-2': 3,
  'greymoor-1': 1, 'greymoor-2': 3, 'greymoor-3': 1, crawfather: 3, 'greymoor-4': 2, 'greymoor-5': 1,
  'high-halls-1': 2, 'high-halls-2': 3, 'hunters-march-1': 1, 'hunters-march-2': 1, 'hunters-march-3': 1,
  'hunters-march-4': 1, 'hunters-march-5': 2, 'hunters-march-6': 3, 'the-marrow-1': 1, 'the-marrow-2': 1,
  memorium: 2, 'coral-tower-1': 3, 'coral-tower-2': 3, 'coral-tower-3': 3, khann: 3, 'shellwood-1': 1, 'shellwood-2': 3,
  'sinners-road-1': 1, lugoli: 2, 'the-slab-1': 1, 'the-slab-2': 1, 'the-slab-3': 2, broodmother: 2,
  'underworks-1': 2, 'underworks-2': 2, 'underworks-3': 2, verdania: 3, 'whispering-vaults-1': 2,
  'whispering-vaults-2': 2, 'whiteward-1': 2, unravelled: 2,
};
/* Sea of Sorrow's, which the wiki's page hasn't (12-Dec-2026): the BattleScenes of its rooms with
   something of the save's to say they're won, their waves as tools/extract-battles.py lists them and
   the enemies under each wave by their Journal record (patch 1.1.33339, read the same day). In the
   Fort's first (Bay_Fort_04), the two crews of the cannons are its first two waves. Act 2, as the
   Bay's rooms (js/spots.js ROOM_ACT). Left out, since the save keeps nothing that tells them:
   Bay_Fort_12's (on the way out of the Fort) and Hatchery Rock's two (bay_armada, off the map); and the
   Reelers' Raft's (bay_raft, off the map). The run stops if the wiki lists them, so they're its then. */
const SEA = [
  { id: 'captain-blueblood', scene: 'bay_01_boss', done: ['flag', 'defeatedBayTownAssault'],
    unused: { 'scourer-hookswain': 1, 'scourer-cannoneer': 1 },   // under its switched off «Unused», in no wave
    waves: [{ 'scourer-hookswain': 1, 'scourer-rigfly': 1 }, { 'scourer-cannoneer': 2 }, { 'scourer-cannoneer': 1, 'scourer-rigfly': 1 }, { 'captain-blueblood': 1 }] },
  { id: 'scourers-fort-1', scene: 'Bay_Fort_04', done: ['flag', 'Bay_Fort_04_completedBattle'],
    waves: [{ 'scourer-hookswain': 1, 'scourer-rigfly': 1 }, { 'scourer-cannoneer': 2 }, { 'scourer-hookswain': 2, 'scourer-rigfly': 1 },
      { 'scourer-hookswain': 1, 'scourer-rigfly': 1, 'scourer-cannoneer': 1 }] },
  { id: 'scourers-fort-2', scene: 'Bay_Fort_08', done: ['flag', 'bayFort08_battleCompleted'],
    waves: [{ 'scourer-hookswain': 2 }, { 'scourer-hookswain': 1, 'scourer-cannoneer': 1 }, { 'scourer-bosun': 1 }] },
  { id: 'sharpshoal-reef', scene: 'Bay_Island_Test', done: ['flag', 'bayCrashedAirshipBattleCompleted'],
    waves: [{ 'scourer-cannoneer': 1, 'scourer-rigfly': 1 }, { 'scourer-breacher': 1 }, { 'scourer-pinchclaw': 1 }, { 'scourer-cannoneer': 1 },
      { 'scourer-breacher': 1 }, { 'scourer-pinchclaw': 1 }, { 'scourer-rigfly': 2 }, { 'scourer-breacher': 1 }] },
  { id: 'the-dauntilus-1', scene: 'Bay_Ship_06', done: ['bool', 'Bay_Ship_06', 'Battle Scene'],
    waves: [{ 'scourer-hookswain': 1, 'scourer-cannoneer': 1 }, { 'scourer-rigfly': 1, 'scourer-pinchclaw': 1 }, { 'scourer-breacher': 1 },
      { 'scourer-hookswain': 1, 'scourer-pinchclaw': 1 }, { 'scourer-breacher': 1 }, { 'scourer-hookswain': 1, 'scourer-rigfly': 1, 'scourer-cannoneer': 1 }] },
  { id: 'the-dauntilus-2', scene: 'Bay_Ship_08', done: ['bool', 'Bay_Ship_08', 'Battle Scene'],
    waves: [{ 'scourer-rigfly': 1, 'scourer-cannoneer': 1 }, { 'scourer-breacher': 1 }, { 'scourer-hookswain': 1, 'scourer-rigfly': 1 },
      { 'scourer-breacher': 2 }, { 'scourer-cannoneer': 1, 'scourer-pinchclaw': 1 }, { 'scourer-breacher': 1 }] },
  { id: 'dreadclaw', scene: 'Bay_Cave_11', done: ['flag', 'defeatedKelpPirateCrew'],
    waves: [{ 'scourer-hookswain': 1, 'scourer-rigfly': 1, 'scourer-cannoneer': 1 }, { 'scourer-rigfly': 1, 'scourer-pinchclaw': 1 }, { 'scourer-cannoneer': 1 }, { dreadclaw: 1 }] },
];
const norm = (x) => String(x).toLowerCase().replace(/[’']/g, "'").replace(/ \(silksong\)$/, '').trim();

(async () => {
  const N = await names();
  // An enemy by the name its link carries: the plain row (no circumstance), else the first.
  const foeByName = new Map();
  for (const f of EN.FOES) {
    const k = norm(f.name.en);
    if (!foeByName.has(k) || (foeByName.get(k).variant && !f.variant)) foeByName.set(k, f);
  }
  const areaByEn = new Map(Object.entries(CO.AREAS).map(([id, a]) => [norm(a.en), id]));
  areaByEn.set('verdania', 'GROVE');   // the map calls it Lost Verdania
  require('../js/data.js');
  const D = globalThis.SS.data;
  const { EN: TEN, ES: TES } = N;
  /* A reward's name, the game's: a Crest by js/data.js ("Wanderer Crest" is «Errante»), a flea as
     the game names a Lost Flea, else the game's name for it, but never a title glued from two
     halves the Spanish lacks («Forge Hija»): then the whole title under another key, or English. */
  const OTHER = { 'Forge Daughter': { pt: 'Filha da Forja', ru: 'Дочь Кузни' } };
  function rewardName(en) {
    const c = D.CRESTS.find((x) => norm(x.name.en + ' Crest') === norm(en));
    if (c) return c.name;
    if (/^fleas?$/i.test(en)) return N.text('KEY_FLEA');
    const g = N.gameName(en);
    if (!g || !g.key.includes('+')) return g;
    const whole = Object.keys(TEN).find((k) => !k.includes('+') && norm(TEN[k]) === norm(en) && TES[k] != null);
    // The Forge Daughter: her title card lacks a half in Spanish and Portuguese; the desc's and the
    // dialogue's words for her (SILKSHOT_DESC_FORGE, FORGE_DAUGHTER_MEET_2) in the other languages.
    if (whole) return N.text(whole);
    return Object.assign({ es: en, en }, OTHER[en] || {});
  }

  let area = null, place = null;
  const out = [];
  for (const line of W.page(INDEX).split('\n')) {
    const h2 = /^==\s*\[\[([^\]|]+)/.exec(line), h3 = /^===\s*\[\[([^\]|]+)/.exec(line);
    if (h3) { place = h3[1]; continue; }
    if (h2) { area = h2[1]; place = null; continue; }
    const inc = /^\{\{:Enemy Gauntlets \(Silksong\)\/([^}]+)\}\}/.exec(line);
    if (!inc) continue;
    const sub = inc[1];
    const text = W.page(`${INDEX}/${sub}`);
    const rows = text.split(/\n\|-\s*\n/);
    // The reward: the row after the "! Reward" header, its first cell.
    const ri = rows.findIndex((r) => /^!\s*Reward/m.test(r));
    const rewardCell = ri >= 0 ? rows[ri + 1].split('\n').find((l) => l.startsWith('|')) : '';
    const rewardText = W.plain((rewardCell || '').replace(/^\|\s*/, '').replace(/<\/?center>/g, '')).trim();
    const rewardLink = /\[\[([^\]|]+)/.exec(rewardCell || '');
    /* What it gives, when it's a thing the game names (an item, a Tool, a Crest, an area); a
       sentence ("Access to the east half of Hunter's March") is the wiki's prose: none. */
    const reward = !rewardText || /^nothing$/i.test(rewardText) ? null
      : (rewardLink && rewardName(rewardLink[1].replace(/ \(Silksong\)$/, ''))) || rewardName(rewardText) || null;
    // The waves: every row after the reward's with enemies linked in it.
    const waves = [];
    for (const r of rows.slice(ri + 2)) {
      const foes = [...r.matchAll(/link=([^\]|]+)\]\]\s*(?:\[\[[^\]]+\]\]|[^,<\n]*?)(?:\s*x(\d+))?[,<\n]/g)];
      if (!foes.length) continue;
      const wave = [];
      for (const m of foes) {
        const f = foeByName.get(norm(m[1]));
        if (!f) fail(`${sub}: no enemy named "${m[1]}" in js/enemies.js`);
        const n = Number(m[2]) || 1;
        const same = wave.find((x) => x[0] === f.id);
        if (same) same[1] += n; else wave.push([f.id, n]);
      }
      waves.push(wave);
    }
    if (!waves.length) fail(`${sub}: no waves`);
    const areaId = areaByEn.get(norm(area));
    const id = KEPT[sub] || W.slug(sub);
    out.push({
      id, area: areaId || undefined,
      place: place ? (N.gameName(place) || { es: place, en: place }) : undefined,
      reward: reward || droppedBy(SCENE[id] || fail(`${sub}: no scene in SCENE`), DONE[id] || fail(`${sub}: no condition in DONE`), D) || undefined, waves, done: REMOVED(DONE[id] || fail(`${sub}: no condition in DONE`)),
      gone: goneOf(id, DONE[id]),
      scene: SCENE[id] || fail(`${sub}: no scene in SCENE`),
      act: ACT[id] || fail(`${sub}: no Act in ACT`), ...(LOST[id] || {}),
    });
  }
  if (out.length !== 49) fail(`${out.length} gauntlets, the wiki says 49`);
  for (const id of [...Object.keys(DONE), ...Object.keys(SCENE), ...Object.keys(ACT), ...Object.keys(LOST)]) if (!out.some((g) => g.id === id)) fail(`"${id}" isn't one of the wiki's`);
  require('../js/rooms.js');
  for (const g of SEA) {
    if (out.some((x) => x.id === g.id)) fail(`the wiki lists ${g.id} now: SEA's goes`);
    const b = arenaOf(g.scene, g.done);
    // Every wave's enemies against the scan's count for that arena (js/journal-rooms.js WHEN).
    const n = {};
    for (const w of g.waves) for (const [f, k] of Object.entries(w)) n[f] = (n[f] || 0) + k;
    for (const [f, k] of Object.entries(n)) {
      const foe = EN.FOES.find((x) => x.id === f) || fail(`${g.id}: no enemy ${f}`);
      const when = ((globalThis.SS.journalWhen || {})[foe.key] || {})[g.scene];
      const read = when && when.filter((x) => x[2]).reduce((t, x) => t + x[1], 0);
      if (read != null && read !== k + ((g.unused || {})[f] || 0)) fail(`${g.id}: ${k} ${f}, the game's arena has ${read}`);
    }
    out.push({ id: g.id, area: globalThis.SS.rooms.areaOf(g.scene) || fail(`${g.id}: ${g.scene} has no area`),
      reward: (b && droppedBy(g.scene, g.done, D)) || undefined, waves: g.waves.map((w) => Object.entries(w)),
      done: g.done, scene: g.scene, act: 2, expansion: true });
  }
  const size = write(OUT, `js/gauntlets.js — the enemy gauntlets: an arena's waves, each an enemy and how many.
   GENERATED by tools/gen-gauntlets.js from kb/data/raw/ (hollowknight.wiki's "Enemy Gauntlets
   (Silksong)" and its subpages), Sea of Sorrow's from the game's files, and the game's text: not edited by hand. Change the generator and
   run npm run data.

     id        the wiki's subpage, as a slug          area    js/collectibles.js's AREAS id
     place     the game's name for where it is, when the wiki names one
     reward    the game's name for what it gives, when it gives something
     waves     [[enemy id (js/enemies.js FOES), how many], …] per wave, in order
     done      how a save says it's cleared, as js/collectibles.js's conditions (js/savefile.js)
     scene     the game's scene it's fought in (js/rooms.js places it on the map)
     act       the first Act it can be fought in
     expansion Sea of Sorrow's, from the game's scenes (tools/gen-gauntlets.js SEA), not the wiki
     gone      when it can't be fought any more: { gauntlet: the other of its pair, once that one's
               done } or 'act3' (the game swaps its arena out when Act 3 begins); none: always there
     lost      the check that the game will never put it there any more, and person, who it went with
               (js/app-map.js LOST_WITH: Hunter's March's fifth, by how the Mottled Skarr dies)`,
  'gauntlets', [['GAUNTLETS', out]]);
  const foes = out.reduce((a, g) => a + g.waves.reduce((b, w) => b + w.reduce((c, x) => c + x[1], 0), 0), 0);
  console.log(`js/gauntlets.js: ${out.length} gauntlets, ${out.reduce((a, g) => a + g.waves.length, 0)} waves, ${foes} enemies (${size} bytes)`);
})().catch((e) => { console.error(e.message); process.exit(1); });
