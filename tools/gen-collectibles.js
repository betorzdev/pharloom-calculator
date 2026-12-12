#!/usr/bin/env node
/* tools/gen-collectibles.js — generates js/collectibles.js: where each thing lives in the save.
     node tools/gen-collectibles.js     (npm run data runs it with the other generators)
   Offline: it reads kb/data/completionist/ (npm run collectibles) and the site's own js/data.js
   and js/journal.js, and joins them by the game's English name, which both carry.

   What it writes, all facts about the save (the completionist's prose isn't taken):
     TOOLS      the site's Tool id → the names the save gives it in playerData.Tools (Threefold
                Pin is "Tri Pin"; Silkshot has three, one per maker)
     COUNTED    the Tools that count for the % (51, and 56 with Sea of Sorrow), as groups of site ids: a Tool and its
                upgrade (Curveclaw and Curvesickle) are one point
     CRESTS     the site's Crest id → its name in playerData.ToolEquips (the Beast is "Warrior")
     JOURNAL    the site's Journal id → its name in playerData.EnemyJournalKillData
     PIECES     each loose piece with its Act, its check and its area: [kind, act, check, area], the
                check being ['bool', scene, id] (sceneData.persistentBools), ['flag', name],
                ['min', name, n], ['quest', name] (QuestCompletionData completed), ['any', check…]
     AREAS      the game's areas by their own ids (playerData.currentArea: CRADLE, HUNTERS_MARCH…)
                with the game's name: the id's text, or its title split in <X>_SUPER + <X>_MAIN
                ("Hunter's" + "March"). A piece's area is the one its entry is filed under in the
                completionist ("Wormways (Bottom-right): …"), joined by that name: only the area is
                taken, not the sentence.
   The 100% itself isn't counted from PIECES: the game counts whole masks and spools, and its
   counters (js/completion.js, checked on 92 real saves). The pieces say which one is missing. */
'use strict';
const fs = require('fs');
const path = require('path');
const { write } = require('./emit.js');
require('../js/data.js');
require('../js/journal.js');
const { names } = require('./names.js');
const { load: loadText } = require('./game-text.js');
const D = globalThis.SS.data;
const J = globalThis.SS.journal;

const C = require('./completionist.js');
const SRC = C.SRC;
const OUT = path.join(__dirname, '..', 'js', 'collectibles.js');
function fail(msg) { throw new Error('gen-collectibles: ' + msg); }
const { sections, load } = C;

// The completionist's typos in names, against the game's own (its "Wispfire Latern").
const ALIAS = { 'wispfire latern': 'wispfire lantern' };
const norm = (s) => { const n = s.toLowerCase().replace(/[’']/g, "'").trim(); return ALIAS[n] || n; };

(async () => {
const N = await names();
const { EN } = await loadText();
/* ── Tools ── */
const toolByName = new Map(D.TOOLS.map((t) => [norm(t.name.en), t.id]));
const TOOLS = {}, COUNTED = [];
for (const it of load('tools.ts')) {
  const names = it.name.split(' / ');
  const ids = names.map((n) => toolByName.get(norm(n)) || fail(`no Tool named ${n}`));
  const save = it.parsingInfo.internalId;
  // Pairs: the save names go with the site ids in order (Curve Claws, Curve Claws Upgraded).
  if (ids.length > 1) {
    if (save.length !== ids.length) fail(`${it.name}: ${ids.length} ids, ${save.length} save names`);
    ids.forEach((id, i) => { TOOLS[id] = [save[i]]; });
  } else TOOLS[ids[0]] = save.slice();
  if (it.completionPercent) COUNTED.push(ids);
}
/* The Tools the completionist doesn't list yet (Sea of Sorrow's five, 12-Dec-2026): their save
   names from the game's own list (kb/data/game/tools.json, tools/extract-tools.py), by the key
   js/data.js gave them. Then the count is checked against the game's: every Tool it counts, an
   upgrade as its base, the Silk Skills aside. */
const GAME = require('../kb/data/game/tools.json');
for (const t of D.TOOLS) {
  if (TOOLS[t.id]) continue;
  const g = GAME.tools.find((x) => x.key === t.key + '_NAME');
  if (!g) fail(`${t.name.en}: neither the completionist nor the game's Tools have it`);
  if (g.countsAs) fail(`${t.name.en}: counts as ${g.countsAs}, a pair the completionist should carry`);
  TOOLS[t.id] = [g.save];
  if (g.counted) COUNTED.push([t.id]);
}
const units = new Set(GAME.tools.filter((t) => t.counted && t.color !== 'skill').map((t) => t.countsAs || t.save));
if (COUNTED.length !== units.size) fail(`${COUNTED.length} Tools count for the %, the game counts ${units.size}`);

/* ── Crests ── */
const crestByName = new Map(D.CRESTS.map((c) => [norm(c.name.en.replace(/ Crest$/, '')), c.id]));
const CRESTS = {};
for (const it of load('crests.ts')) {
  if (it.parsingInfo.type !== 'crest' || /_v\d$/.test(it.parsingInfo.internalId)) continue;
  const id = crestByName.get(norm(it.name.replace(/ Crest$/, ''))) || fail(`no Crest named ${it.name}`);
  CRESTS[id] = it.parsingInfo.internalId;
}
// The Crests the completionist doesn't list yet (Sea of Sorrow's Seafarer), by the key js/data.js
// gave them, from the game's own Crests; then checked against the game's: every Crest that isn't
// hidden or an evolution (the Hunter's included, as the save lists it).
for (const c of D.CRESTS) {
  if (CRESTS[c.id]) continue;
  const g = GAME.crests.find((x) => x.key === c.key + '_NAME' && !x.previous && !x.hidden);
  if (!g) fail(`${c.name.en}: neither the completionist nor the game's Crests have it`);
  CRESTS[c.id] = g.save;
}
const gameCrests = GAME.crests.filter((x) => !x.previous && !x.hidden).length;
if (Object.keys(CRESTS).length !== gameCrests) fail(`${Object.keys(CRESTS).length} Crests, the game has ${gameCrests}`);

/* ── The Journal ── */
const bookByName = new Map(J.BOOK.map((e) => [norm(e.name.en), e.id]));
const JOURNAL = {};
for (const it of load('huntersJournal.ts')) {
  const id = bookByName.get(norm(it.name)) || fail(`no Journal entry named ${it.name}`);
  JOURNAL[id] = it.parsingInfo.internalId;
}
// The entries the completionist doesn't list yet (Sea of Sorrow's 28, 12-Dec-2026): their save names
// from the game's own records (kb/data/game/journal.json, tools/extract-journal.py), by key; and the
// ones it lists, checked against them.
const RECORD = require('./journal-game.js').BY_KEY;
for (const e of J.BOOK) {
  if (!JOURNAL[e.id]) JOURNAL[e.id] = RECORD.get(e.key).save;
  else if (JOURNAL[e.id] !== RECORD.get(e.key).save) fail(`${e.name.en}: the completionist's save name is ${JOURNAL[e.id]}, the game's ${RECORD.get(e.key).save}`);
}
const lost = J.BOOK.filter((e) => !JOURNAL[e.id]).map((e) => e.id);
if (lost.length) fail(`Journal entries with no save name: ${lost.join(', ')}`);

/* ── Areas ── */
// The ids the save uses (currentArea), and every title the game splits for an area card.
const ZONES = new Set(['ABYSS', 'BELLHART', 'BONEBOTTOM', 'COGWORK_CORE', 'CORAL_TOWER', 'CRADLE', 'CRAWL', 'DOCKS',
  'GRANDGATE', 'GREYMOOR', 'GROVE', 'HALLS', 'HANG', 'HUNTERS_MARCH', 'LIBRARY', 'MEMORY_RED', 'MISTMAZE', 'MOSSCAVE',
  'MOSSTOWN', 'MOUNTAIN', 'SHELLWOOD', 'SLAB', 'UNDERSTORE', 'WILDS']);
for (const k of Object.keys(EN)) { const m = /^([A-Z][A-Z_]*)_MAIN$/.exec(k); if (m) ZONES.add(m[1]); }
/* An area's name, the game's own: the id's text; or else, for a title the map card splits in
   <X>_SUPER + <X>_MAIN, the whole title under another key that says the same in English (the
   Spanish dump lacks many _SUPER halves, and the halves go the other way round in Spanish:
   "Blasted" + "Steps" is «Escalones Ajados», JUDGE_STEPS); plain keys before the ones of a
   station, a courier or a quest. Only if the game has none, the title's own halves, each
   language's (tools/names.js text(): Lost Verdania is GROVE_SUPER + GROVE_MAIN in English and
   GROVE_MAIN + GROVE_SUB in Spanish, «Verdania Perdida»). */
const { ES } = N;
const PREFIXED = /^(STATION_NAME_|QUEST_|THUNTER_|SQ_|MQ_|TUBE_NAME_)/;
function zoneText(z) {
  if (EN[z] != null && !/\n/.test(EN[z])) return N.text(z);
  if (EN[z + '_MAIN'] == null) return null;
  if (EN[z + '_SUPER'] == null) return N.text(z + '_MAIN');
  const whole = norm(EN[z + '_SUPER'] + ' ' + EN[z + '_MAIN']);
  const same = Object.keys(EN).filter((k) => norm(EN[k]) === whole && ES[k] != null)
    .sort((a, b) => PREFIXED.test(a) - PREFIXED.test(b) || a.localeCompare(b));
  if (same.length) return N.text(same[0]);
  const sub = EN[z + '_SUB'] != null || ES[z + '_SUB'] != null;
  return N.text(z + '_SUPER+' + z + '_MAIN' + (sub ? '+' + z + '_SUB' : ''));
}
const zoneByEn = new Map();
for (const z of [...ZONES].sort()) {
  const x = zoneText(z);
  if (!x) continue;
  const en = norm(x.en);
  // The save's own ids first: CRADLE before a map card that says the same.
  if (!zoneByEn.has(en) || ['ABYSS', 'BELLHART', 'BONEBOTTOM', 'CRADLE', 'CRAWL', 'DOCKS', 'GRANDGATE', 'GREYMOOR', 'HANG',
    'HUNTERS_MARCH', 'LIBRARY', 'MOSSCAVE', 'MOSSTOWN', 'MOUNTAIN', 'SHELLWOOD', 'SLAB', 'UNDERSTORE', 'WILDS'].includes(z)) zoneByEn.set(en, z);
}
// The completionist's spellings that aren't the game's.
const AREA_ALIAS = { 'weavnest atla': 'weavenest atla' };
const AREAS = {};
/* strict: a piece's heading must be an area (the generator stops otherwise); a wish's may name a
   place that isn't one ("Grand Bellway"), and then it has no area. Details with no heading may be
   the area alone ("Deep Docks", "Memorium (Top-right)": Voltvessels, Swift Step and 17 more of the
   100% once had no area for it); any other sentence is no area. */
function areaOf(details, strict = true) {
  const head = /^([^:]{2,60}):/.exec(details || '');
  if (!head) {
    const bareArea = norm(String(details || '').split(' (')[0]);
    const z = zoneByEn.get(AREA_ALIAS[bareArea] || bareArea);
    if (z) AREAS[z] = zoneText(z);
    return z || null;
  }
  let en = norm(head[1].split(' (')[0].split(' / ')[0]);
  en = AREA_ALIAS[en] || en;
  const z = zoneByEn.get(en);
  if (!z && !strict) return null;
  if (!z) fail(`no area of the game named "${head[1]}"`);
  AREAS[z] = zoneText(z);
  return z;
}

/* ── Loose pieces ── */
const check = (p) => C.check(p, fail);
/* Every thing the site groups by Act (the Progress tab's lists, the Map's "later" marks) carries the
   completionist's whichAct, and it has to be one of the game's three: a 0 or a missing one stops
   the run (its caches and secrets, "0", aren't read here). Checked against the wiki where it says
   (actsAgainstWiki, below) and on real saves (npm run check-pack: nothing held in an earlier Act). */
const actOf = (it) => ([1, 2, 3].includes(it.whichAct) ? it.whichAct : fail(`${it.name}: no Act (whichAct ${it.whichAct})`));
const KINDS = [
  ['mask-shard', 'maskShards.ts'], ['spool-fragment', 'spoolFragments.ts'],
  ['memory-locket', 'memoryLockets.ts'], ['craftmetal', 'craftmetals.ts'], ['pale-oil', 'paleOil.ts'],
  ['flea', 'fleas.ts'],
];
// A piece the completionist has wrong: the game's check and area (tools/completionist.js PIECE_FIX).
const PIECE_FIX = C.PIECE_FIX;
const fixed = new Set();
const piece = (kind, it) => {
  const c = check(it.parsingInfo), fix = PIECE_FIX[JSON.stringify(c)];
  if (fix) { fixed.add(JSON.stringify(c)); AREAS[fix[1]] = zoneText(fix[1]) || fail(`PIECE_FIX: no area ${fix[1]}`); }
  return fix ? [kind, actOf(it), fix[0], fix[1]] : [kind, actOf(it), c, areaOf(it.completionDetails)];
};
const PIECES = [];
for (const [kind, file] of KINDS) for (const it of load(file)) PIECES.push(piece(kind, it));
for (const k of Object.keys(PIECE_FIX)) if (!fixed.has(k)) fail(`PIECE_FIX ${k}: no such piece in the completionist any more`);
// The upgrades one by one, and the Silk Hearts: their sections of the dictionary.
const SECTION_KINDS = [['upgrades.ts', 'Needle Upgrades', 'needle'], ['upgrades.ts', 'Tool Pouch Upgrades', 'tool-pouch'],
  ['upgrades.ts', 'Crafting Kit Upgrades', 'crafting-kit'], ['abilities.ts', 'Silk Hearts', 'silk-heart']];
for (const [file, name, kind] of SECTION_KINDS) {
  const sec = sections(file).find((x) => x.name === name) || fail(`no section ${name} in ${file}`);
  for (const it of sec.items) PIECES.push([kind, actOf(it), check(it.parsingInfo), areaOf(it.completionDetails)]);
}

/* The pieces the completionist doesn't list and the save keeps as flags, each with its own name:
   the four Old Hearts that open the Red Memory (the Everbloom) and the three melodies that open
   the Cradle. Their flags and Acts were found on the author's restore points (GAINED_HEART_*,
   GAINED_MELODY_*: the flag that turned true, in the Act the event happened). The flag isn't a
   place: their area is the wiki's (each page's mapshot: «Location in Grand Gate», «Conductor's
   Melody location in the High Halls»…), the same the game's scene where each is had falls in
   (js/spots.js, js/rooms.js areaOf). */
for (const [flag, key, kind, act, area] of [
  ['CollectedHeartFlower', 'INV_NAME_HEART_BLOOM', 'old-heart', 3, 'GRANDGATE'], ['CollectedHeartCoral', 'INV_NAME_HEART_CORAL', 'old-heart', 3, 'CORAL_RIVER'],
  ['CollectedHeartHunter', 'INV_NAME_HEART_HUNTER', 'old-heart', 3, 'WILDS'], ['CollectedHeartClover', 'INV_NAME_HEART_CLOVER', 'old-heart', 3, 'GROVE'],
  ['HasMelodyArchitect', 'SQ_MELODY_ARCHITECT_NAME', 'melody', 2, 'COGWORK_CORE'], ['HasMelodyLibrarian', 'SQ_MELODY_LIBRARIAN_NAME', 'melody', 2, 'LIBRARY'],
  ['HasMelodyConductor', 'SQ_MELODY_CONDUCTOR_NAME', 'melody', 2, 'HANG'],
]) {
  // Their description, the game's: the heart's inventory text, or the melody's wish ("Search the…").
  const desc = N.text(key.startsWith('INV_NAME_') ? key.replace('INV_NAME_', 'INV_DESC_') : key.replace(/_NAME$/, '_DESC'));
  PIECES.push([kind, act, ['flag', flag], area, N.text(key), desc]);
}
/* Sea of Sorrow's three Memory Lockets (1.1.33339), which the completionist doesn't have, read in
   the game's files, after the rest so that no index moves: the one Squill sells in Pharloom Bay
   (shopitems.bundle «Bay Memory Locket», the flag its purchase sets), the one that lies in
   Bay_Fort_Sub, in Scourer's Fort, and Reeler's Rite's, which the guest of Saltbreak Manor gives
   (Quest «Bay Linecaster» rewardItem). Act 2, as every area of the Bay (js/spots.js AREA_ACT). */
for (const [c, area] of [
  [['flag', 'PurchasedBayMemoryLocket'], 'PHARLOOM_BAY'], [['bool', 'Bay_Fort_Sub', 'BayFortMemoryLocket'], 'BAY_LOCATION_FORT'],
  [['quest', 'Bay Linecaster'], 'BAY_LOCATION_MANSION'],
]) PIECES.push(['memory-locket', 2, c, area]);

/* ── The Wishes (the pane «Tareas»): the main objectives and the wishes by type, as the
   completionist lists them, each with the game's own name. The name is looked up by its English
   among the game's quest titles (QUEST_<X>_TITLE, MQ_<X>_NAME, SQ_<X>_NAME…); a type's among its
   TYPE_<X>_TITLE. "Broodfeast / Runtfeast (ACT 3)" is one wish with two names: the first. ── */
const QUEST_KEY = /^(QUEST_.*_TITLE|MQ_.*_NAME(_\w+)?|SQ_.*_NAME)$/;
const questByEn = new Map();
// Compared without commas: the completionist's "Pain, Anguish, and Misery" is the game's "Pain, Anguish and Misery".
const qnorm = (x) => norm(x).replace(/,/g, '');
for (const k of Object.keys(EN).sort()) if (QUEST_KEY.test(k)) { const n = qnorm(EN[k]); if (!questByEn.has(n)) questByEn.set(n, k); }
const WISH_TYPE_KEY = { 'Main Objectives': null, Wayfarer: 'TYPE_WAYFARER_1_TITLE', Gather: 'TYPE_GATHER_1_TITLE', Donate: 'TYPE_DONATE_1_TITLE',
  Hunt: 'TYPE_HUNT_1_TITLE', 'Grand Hunt': 'TYPE_HUNT_2_TITLE', Delivery: 'TYPE_COURIER_TITLE', Learn: 'TYPE_JOURNAL_TITLE',
  Collect: null, Sprint: 'TYPE_SPRINT_TITLE', Witness: 'TYPE_HERALD_TITLE', Steel: 'TYPE_STEELSENTINEL_TITLE' };
/* Sea of Sorrow's, which the completionist doesn't list: type → [act, check, area, title key], each
   after its type's. The check is the quest (js/quests.js CHAIN) that ends the wish, its area the
   one it's done or handed in, as the completionist files the others; their Act is the first they
   can be done in, the wiki's Wishes page too (actsAgainstWiki below). Read in the game's files on
   12-Dec-2026.
     The Forgotten Sea: whoever enters the Bay without taking it can't take it any more (its
       Wishwall asks for bayIntroSequenceCompleted to be false), and Tipp and Pill hear of the Bay
       all the same (their talk sets BelltownCouriersOpenedBay, as the wish's end does): done too.
     Reeler's Rite is the one wish of a type of its own, Catch, put after the rest but Steel's.
     Not here, and on no list of the site: Rebuilding the Bay (Bay Donation 2, «Reconstrucción de la
       bahía»). The game has it whole, but no board lists it and no one offers it: both of the Bay's
       Wishwalls, before the scourers' attack and after, show the same five wishes without it. Nor
       is it on the wiki's page. The run stops the day the game offers it. */
const BAY_WISHES = {
  'Main Objectives': [[2, ['quest', 'Bay Crest Pt3'], 'BAY_LOCATION_FORT', 'MQ_BAY_CREST_NAME']],
  Wayfarer: [
    [2, ['quest', 'Bay Final Treasure Final'], 'PHARLOOM_BAY', 'QUEST_BAY_FINAL_TREASURE'],
    [2, ['quest', 'Obtain Lightning Shield'], 'BAY_LOCATION_TAVERN', 'QUEST_OBTAIN_LIGHTNING_SHIELD_NAME'],
    [3, ['any', ['quest', 'Courier Bay Access Pt2'], ['flag', 'BelltownCouriersOpenedBay']], 'BELLHART', 'QUEST_COURIER_BAY_ACCESS_TITLE'],
  ],
  Gather: [
    [2, ['quest', 'Bay Gull Eggs'], 'PHARLOOM_BAY', 'QUEST_GULLEGGS_TITLE'],
    [2, ['quest', 'Retrieve Fishing Hooks'], 'PHARLOOM_BAY', 'QUEST_FISHERGEAR_TITLE'],
  ],
  Donate: [[2, ['quest', 'Bay Donation 1'], 'PHARLOOM_BAY', 'QUEST_BAY_DONATE_1_TITLE']],
  'Grand Hunt': [[2, ['quest', 'Giant Gull Hunt'], 'BAY_LOCATION_PILLARS', 'QUEST_GIANT_GULL_TITLE']],
  Delivery: [[2, ['quest', 'Courier Delivery Bay'], 'PHARLOOM_BAY', 'QUEST_COURIER_BAY_NAME']],
  Catch: [[2, ['quest', 'Bay Linecaster'], 'BAY_LOCATION_MANSION', 'QUEST_ROD_TITLE']],
};
const QT = require('../js/quests.js') && globalThis.SS.quests;
if (QT.FROM['Bay Donation 2']) fail('Rebuilding the Bay (Bay Donation 2) is offered now: give it its row in BAY_WISHES');
const WISH_TYPES = [], WISHES = [], usedWishFix = new Set();
const typeId = (type) => type.toLowerCase().replace(/[^a-z]+/g, '-');
const bayWishes = (type) => {
  for (const [act, c, area, key] of BAY_WISHES[type] || []) {
    const quest = c[0] === 'quest' ? c[1] : c[1][1];
    if (!(QT.CHAIN[quest] || {}).expansion) fail(`BAY_WISHES: ${quest} isn't a Sea of Sorrow quest (js/quests.js)`);
    WISHES.push([typeId(type), act, c, area, N.text(key)]);
  }
};
const catches = () => { WISH_TYPES.push({ id: 'catch', name: N.text('QUEST_TYPE_CATCH_TITLE') }); bayWishes('Catch'); };
for (const sec of sections('tasks.ts')) {
  const type = sec.name.replace(/^Wishes · /, '');
  if (!(type in WISH_TYPE_KEY)) fail(`a wish type the generator doesn't know: ${type}`);
  if (type === 'Steel') catches();
  const id = typeId(type);
  WISH_TYPES.push({ id, name: WISH_TYPE_KEY[type] ? N.text(WISH_TYPE_KEY[type]) : undefined });
  for (const it of sec.items) {
    const en = it.name.split(' / ')[0].replace(/\s*\(ACT \d\)$/i, '');
    const key = questByEn.get(qnorm(en));
    // With no quest title of the game's (a few main objectives), the game's own name elsewhere.
    const name = key ? N.text(key) : N.gameName(en) || { es: en, en, key: undefined };
    const mode = it.onlyFoundInSteelSoulMode ? 'steel' : it.onlyFoundInClassicMode ? 'classic' : undefined;
    const c = check(it.parsingInfo), fix = C.WISH_FIX[JSON.stringify(c)];
    if (fix) usedWishFix.add(JSON.stringify(c));
    WISHES.push([id, actOf(it), fix || c, areaOf(it.completionDetails, false), name, mode]);
  }
  bayWishes(type);
}
for (const type of Object.keys(BAY_WISHES)) if (!WISH_TYPES.some((t) => t.id === typeId(type))) fail(`BAY_WISHES: no type ${type}`);
for (const k of Object.keys(C.WISH_FIX)) if (!usedWishFix.has(k)) fail(`WISH_FIX ${k}: no wish has that check now (tools/completionist.js)`);
const unnamed = WISHES.filter((w) => !w[4].key).map((w) => w[4].en);

/* ── Where the rest of the 100% is: Tools, Crests, Silk Skills, abilities, the Everbloom ──
   site id → [act, area], by the game's English name ("Swift Step (Dash / Sprint)" is Swift
   Step; "Curveclaw / Curvesickle" both). */
const bare = (x) => norm(x.replace(/\s*\(.*\)$/, '').replace(/ Crest$/, ''));
const WHERE = { tools: {}, crests: {}, skills: {}, arts: {} };
for (const it of load('tools.ts')) for (const n of it.name.split(' / ')) WHERE.tools[toolByName.get(norm(n))] = [actOf(it), areaOf(it.completionDetails)];
const byName = (list) => new Map(list.map((x) => [bare(x.name.en), x.id]));
const skillBy = byName(D.SKILLS), artBy = byName(D.ARTS);
for (const it of load('crests.ts')) { const id = crestByName.get(bare(it.name)); if (id && it.completionPercent) WHERE.crests[id] = [actOf(it), areaOf(it.completionDetails)]; }
for (const it of load('abilities.ts')) {
  const k = bare(it.name);
  if (skillBy.has(k)) WHERE.skills[skillBy.get(k)] = [actOf(it), areaOf(it.completionDetails)];
  else if (artBy.has(k)) WHERE.arts[artBy.get(k)] = [actOf(it), areaOf(it.completionDetails)];
  else if (k === 'everbloom') WHERE.everbloom = [actOf(it), areaOf(it.completionDetails)];
}
/* The Acts the completionist has wrong (the Map's Acts, checked one by one on 18-Oct-2026): the
   first Act each can be had in. An upgrade it files with its Tool ("Curveclaw / Curvesickle") takes
   the Tool's Act there; and two it puts later than the game lets them be had. Each with its source;
   the run stops on one the completionist already agrees with (the fix goes then).
     curvesickle    the Far Fields targets room hands it over only in Act 3 (wiki Curveclaw)
     claw-mirrors   the Dark Mirror is Tormented Trobbio's, an Act 3 fight (wiki Claw Mirror)
     druids-eyes    the Moss Druid's second, for all the Mossberries (wiki Druid's Eye: 7 in all):
                    the last of them to be had, by the completionist's own Acts (the Memorium's, 2)
     silkshot       the Ruined Tool lies in Bilewater from Act 1 (wiki Ruined Tool: «obtainable in
                    Act 1»), and the Forge Daughter repairs it (js/shop.js: once she's mentioned it)
     sharpdart      Weavenest Karn's spire is reached with the Drifter's Cloak and Swift Step, Act 1's
                    (wiki Sharpdart: the Clawline only makes it easier) */
const BERRIES = load('mossberries.ts');
if (BERRIES.length !== 7) fail(`${BERRIES.length} Mossberries, the wiki's Druid's Eye says 7: WHERE_ACT needs reading again`);
const WHERE_ACT = {
  tools: { curvesickle: 3, 'claw-mirrors': 3, 'druids-eyes': Math.max(...BERRIES.map(actOf)), silkshot: 1 },
  skills: { sharpdart: 1 },
};
for (const [k, fix] of Object.entries(WHERE_ACT)) {
  for (const [id, act] of Object.entries(fix)) {
    const w = WHERE[k][id] || fail(`WHERE_ACT: no ${k} ${id}`);
    if (w[0] === act) fail(`WHERE_ACT: the completionist gives ${k} ${id} Act ${act} already: the fix goes`);
    w[0] = act;
  }
}
/* The areas the completionist has wrong: where the game hands each over, as the run stops on one
   it already agrees with.
     witch   Yarnaby cures the curse in her house at the top of Greymoor, entered from Wisp_03
             (kb/data/game/entrances.json; the game's «Yarnaby of Greymoor», QUEST_DOCTOR_CURSE_CURE_LOC,
             and its wish's area in WISHES): the completionist says Bellhart, where she's from */
const WHERE_AREA = { crests: { witch: 'GREYMOOR' } };
for (const [k, fix] of Object.entries(WHERE_AREA)) {
  for (const [id, area] of Object.entries(fix)) {
    const w = WHERE[k][id] || fail(`WHERE_AREA: no ${k} ${id}`);
    if (w[1] === area) fail(`WHERE_AREA: the completionist gives ${k} ${id} ${area} already: the fix goes`);
    w[1] = area;
  }
}
/* Sea of Sorrow's, which the completionist doesn't list: where the game hands each over (read in its
   scenes, 12-Dec-2026; the way and the room are tools/gen-how.js HAND's and tools/gen-spots.js
   HAND's). The Act is the Bay's, 2, as every mark of it (tools/gen-spots.js): none of them waits for
   Act 3 (no blackThreadWorld test on its giver, its pickup or its wish). Should the completionist
   list one, the run stops: its own goes first.
     saltpillo      lies in Bay_Fort_11        linecaster   Saltservant Scratch's, Bay_Mansion_Interior
     deep-pearl     Plasmidia's, Bay_Cave_10   salt-satchel the wish of Pharloom Bay's Wishwall (Bay_01)
     trextant       Squill sells it, Bay_Shop  seafarer     the shrine of Bay_Fort_08 */
const WHERE_SEA = {
  tools: { saltpillo: [2, 'BAY_LOCATION_FORT'], linecaster: [2, 'BAY_LOCATION_MANSION'], 'deep-pearl': [2, 'BAY_DEEPCAVE'],
    'salt-satchel': [2, 'PHARLOOM_BAY'], trextant: [2, 'PHARLOOM_BAY'] },
  crests: { seafarer: [2, 'BAY_LOCATION_FORT'] },
};
for (const [k, fix] of Object.entries(WHERE_SEA)) {
  for (const [id, at] of Object.entries(fix)) {
    if (WHERE[k][id]) fail(`WHERE_SEA: the completionist lists ${k} ${id} now (${WHERE[k][id].join(', ')}): the fix goes`);
    if (!D[k.toUpperCase()].some((x) => x.id === id && x.expansion)) fail(`WHERE_SEA: ${k} ${id} isn't the expansion's`);
    WHERE[k][id] = at;
  }
}
for (const [k, want] of [['tools', Object.keys(TOOLS).length], ['crests', 7], ['skills', 6], ['arts', 9]]) {
  const got = Object.keys(WHERE[k]).length;
  if (got < want) fail(`WHERE.${k}: ${got} of ${want} (${(k === 'tools' ? Object.keys(TOOLS) : []).filter((id) => !WHERE.tools[id]).join(', ')})`);
}
const n = (k) => PIECES.filter((p) => p[0] === k).length;
// The wiki's counts (design/00-study.md §3.5); the Memory Lockets, its 20 and Sea of Sorrow's three.
for (const [k, want] of [['mask-shard', 20], ['spool-fragment', 18], ['memory-locket', 23], ['craftmetal', 8], ['pale-oil', 3], ['flea', 30],
  ['needle', 4], ['tool-pouch', 4], ['crafting-kit', 4], ['silk-heart', 3]]) {
  if (n(k) !== want) fail(`${n(k)} ${k}, the wiki says ${want}`);
}

for (const z of ['ABYSS', 'BELLHART', 'BONEBOTTOM', 'COGWORK_CORE', 'CORAL_TOWER', 'CRADLE', 'CRAWL', 'DOCKS', 'GRANDGATE',
  'GREYMOOR', 'GROVE', 'HALLS', 'HANG', 'HUNTERS_MARCH', 'LIBRARY', 'MEMORY_RED', 'MISTMAZE', 'MOSSCAVE', 'MOSSTOWN',
  'MOUNTAIN', 'SHELLWOOD', 'SLAB', 'UNDERSTORE', 'WILDS']) if (!AREAS[z]) AREAS[z] = zoneText(z) || fail(`no name for the area ${z}`);
/* Sea of Sorrow's (1.1.33339): Pharloom Bay, which joins the rest of the map (its MapZone,
   PHARLOOM_BAY), and the open sea's ten islands, each named by its own map (js/map.js ZONES' name,
   tools/extract-map.py: BAY_LOCATION_TWINS…, AREA_PIRATE_FLAGSHIP, BAY_DEEPCAVE); js/rooms.js
   areaOf names their rooms so. */
const ISLES = Object.values(require('../js/map.js').ZONES).map((z) => z.name).filter(Boolean);
for (const z of ['PHARLOOM_BAY', ...ISLES]) if (!AREAS[z]) AREAS[z] = zoneText(z) || fail(`no name for the area ${z}`);
for (const [, , area] of Object.values(BAY_WISHES).flat()) if (!AREAS[area]) fail(`BAY_WISHES: no area ${area}`);

/* ── The purse: what breaks into rosaries or shell shards ──
   [site item id, the Collectable's name in playerData.Collectables, the wiki page]. The save names
   are the game's own item assets: each is checked against kb/data/game/pickups.json (items, read
   from the game's files, tools/extract-pickups.py), and the five rosary strings are paired with
   the wiki's by size and by count (28-Sep-2026: 19 Frayed pickups in the game against the wiki's 19
   Frayed Rosary Strings, 2 Huge_White against 2 Pale Rosary Necklaces, 2 Pristine Cores against
   2). The Growstone (a Steel Soul gift, no pickup in a room) is the one with no asset to check; its
   name is the save's (seen in a real save's Collectables). Worth and max come from each page's
   infobox ("Provides {{S|140}}", "max = 9"); the Statuette has no max (one gift from Flick the
   Fixer: 1) and the Growstone no worth (it reforms when shattered). */
const PURSE_SRC = [
  ['beast-shard', 'Great Shard', 'Beast Shard'], ['shard-bundle', 'Shard Pouch', 'Shard Bundle'],
  ['pristine-core', 'Pristine Core', 'Pristine Core'], ['hornet-statuette', 'Fixer Idol', 'Hornet Statuette'],
  ['growstone', 'Growstone', 'Growstone'],
  ['frayed-rosary-string', 'Rosary_Set_Frayed', 'Frayed Rosary String'], ['rosary-string', 'Rosary_Set_Small', 'Rosary String'],
  ['rosary-necklace', 'Rosary_Set_Medium', 'Rosary Necklace'], ['heavy-rosary-necklace', 'Rosary_Set_Large', 'Heavy Rosary Necklace'],
  ['pale-rosary-necklace', 'Rosary_Set_Huge_White', 'Pale Rosary Necklace'],
  ['pearl-cluster', 'Rosary_Set_Huge_Pearl', 'Pearl Cluster'],   // Sea of Sorrow's
];
const WL = require('./wiki.js');
const assets = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'pickups.json'), 'utf8')).items;
const PURSE = PURSE_SRC.map(([id, save, page]) => {
  if (!D.ITEMS.some((x) => x.id === id)) fail(`no item ${id} in js/data.js`);
  if (id !== 'growstone' && !assets[save]) fail(`the game has no item asset ${save}`);
  const t = WL.page(page);
  const eff = /\|\s*effects\s*=\s*Provides \{\{([SR])\|(\d+)\}\}/.exec(t);
  const max = /\|\s*max\s*=\s*(\d+)/.exec(t);
  if (!eff && id !== 'growstone') fail(`${page}: no "Provides" in its infobox`);
  if (!max && id !== 'hornet-statuette' && id !== 'growstone') fail(`${page}: no max in its infobox`);
  return [id, save, eff ? (eff[1] === 'R' ? 'rosaries' : 'shards') : 'shards', eff ? Number(eff[2]) : 0, max ? Number(max[1]) : 1];
});

/* ── The Acts against the wiki, where it gives one per thing ──
   The Mask Shard and Spool Fragment pages split their tables under "Accessible in Act N" (6, 10
   and 4 Mask Shards; 6 and 12 Spool Fragments): the completionist's must split the same. The
   Wishes page files each wish under an Act too, the Act it can be taken in: the completionist's
   is the Act it can be done in, which is the same but for WISH_ACT_ASIDE. The main objectives
   aren't on it (the Acts page lists them by the Act they belong to, as the completionist does),
   and nor is A Vassal Lost's Act (filed under Steel Soul Mode: done in Act 2 in the author's
   Steel Soul game, restoreData24). Tools, Crests, skills and abilities have no Act on the wiki's
   pages; those are checked on real saves (npm run check-pack). */
const WISH_ACT_ASIDE = {
  // Plinney offers it in Act 1, but no Pale Oil is had before Act 2 (the three are Act 2, 2 and 3).
  "pinmaster's oil": 2,
};
function actsAgainstWiki() {
  for (const [kind, title] of [['mask-shard', 'Mask Shard (Silksong)'], ['spool-fragment', 'Spool Fragment']]) {
    const wiki = [0, 0, 0, 0];
    let act = 0;
    for (const line of WL.page(title).split('\n')) {
      const h = /Accessible in \[\[(?:Acts\|)?Act (\d)\]\]/.exec(line);
      if (h) act = +h[1];
      else if (act && /^!\s*(rowspan="\d+"\s*\|\s*)?\d+\s*$/.test(line)) wiki[act]++;
    }
    const ours = [0, 1, 2, 3].map((a) => PIECES.filter((p) => p[0] === kind && p[1] === a).length);
    if (ours.join() !== wiki.join()) fail(`${kind} by Act ${ours.slice(1).join('/')}, the wiki's ${title} says ${wiki.slice(1).join('/')}`);
  }
  const wishAct = new Map();
  let act = null;
  for (const block of WL.page('Wishes').split('{{TaskEntry').slice(1)) {
    const h = /\|\s*header\s*=(.*)/.exec(block);
    if (h) act = /Act (\d)/.test(h[1]) ? +/Act (\d)/.exec(h[1])[1] : null;
    const id = /\|\s*id\s*=\s*(.+)/.exec(block);
    if (id) wishAct.set(qnorm(id[1]), act);
  }
  for (const w of WISHES) {
    if (w[0] === 'main-objectives') continue;
    const n = qnorm(w[4].en);
    if (!wishAct.has(n)) fail(`the wish ${w[4].en} isn't on the wiki's Wishes page`);
    const wiki = WISH_ACT_ASIDE[n] || wishAct.get(n);
    if (wiki && wiki !== w[1]) fail(`the wish ${w[4].en} is Act ${w[1]}, the wiki's Wishes page says ${wiki}`);
  }
}
actsAgainstWiki();

const src = fs.readFileSync(path.join(SRC, 'SOURCE'), 'utf8').trim();
// The Map admin's fixes keyed by a PIECES index follow their marks (stops the run if one can't).
require('./follow-fixes.js').run('collectibles', { PIECES });

const size = write(OUT, `js/collectibles.js — where each thing lives in Silksong's save.
   GENERATED by tools/gen-collectibles.js from kb/data/completionist/ (${src},
   MIT) joined to js/data.js and js/journal.js by the game's English name: not edited by hand.
   Change the generator and run npm run data.

     TOOLS     site Tool id → its names in playerData.Tools.savedData (owned when IsUnlocked)
     COUNTED   the Tools of the % (56 with Sea of Sorrow), as groups of site ids (a Tool and its upgrade: one point)
     CRESTS    site Crest id → its name in playerData.ToolEquips.savedData (owned when IsUnlocked)
     JOURNAL   site Journal id → its name in playerData.EnemyJournalKillData.list
     AREAS     the game's area ids (playerData.currentArea) → the game's name for them
     WHERE     { tools, crests, skills, arts: { site id: [act, area] }, everbloom: [act, area] }
     WISH_TYPES the pane «Tareas»'s groups: { id, name } (the main objectives, then each wish type)
     WISHES    [type id, act, check, area, name, mode?]: check as a piece's (a quest, a flag, or
               ['journal', entry] listed in the Journal); mode 'steel' or 'classic' when only one has it
     PIECES    [kind, act, check, area, name?, desc?]: a piece's own name and text (an Old Heart,
               a melody); area
               an AREAS id (or null); check is ['bool', scene, id] (sceneData.persistentBools),
               ['flag', name], ['min', name, n], ['quest', name] (QuestCompletionData
               IsCompleted), ['visited', scene] (playerData.scenesVisited) or ['any', check…].
               Act 0 = there from the start.
     PURSE     [site item id, its name in playerData.Collectables (Amount: how many are held),
               'rosaries' or 'shards' (what it breaks into), how many, the most the game has]`,
'collectibles', [['TOOLS', TOOLS], ['COUNTED', COUNTED], ['CRESTS', CRESTS], ['JOURNAL', JOURNAL], ['AREAS', AREAS], ['WHERE', WHERE], ['PIECES', PIECES], ['WISH_TYPES', WISH_TYPES], ['PURSE', PURSE], ['WISHES', WISHES]]);
console.log(`js/collectibles.js  ${Object.keys(TOOLS).length} Tools (${COUNTED.length} counted), ${Object.keys(CRESTS).length} Crests, `
  + `${Object.keys(JOURNAL).length} Journal entries, ${Object.keys(AREAS).length} areas, ${PIECES.length} pieces, ${WISHES.length} wishes`
  + ` (${unnamed.length} with no game name: ${unnamed.join(', ') || 'none'})  (${size} bytes)`);
})().catch((e) => { console.error(e.message); process.exit(1); });
