#!/usr/bin/env node
/* tools/gen-how.js: generates js/how.js: how to get each thing of the 100%, as data, no prose.
     node tools/gen-how.js     (npm run data runs it with the other generators)
   Offline. The things are the Progress screen's (js/app-progress.js things()): the 51 counted
   Tools (js/collectibles.js COUNTED, by each group's first id), the Crests, Silk Skills and
   abilities of js/completion.js, the pieces of js/collectibles.js PIECES that count (Mask
   Shards, Spool Fragments, Crafting Kit, Tool Pouch, Needle, Silk Hearts), the Vaultkeeper's Melody (learned from Cardinius) and the Everbloom.

   Each gets its ways, best source first:
     1. the game's files (js/shop.js, tools/extract-shops.py): what a vendor sells, and what a
        wish gives by itself (a Quest's rewardItem);
     2. the save's own checks (js/collectibles.js PIECES, from the completionist): a piece checked
        by a wish is that wish's; by a Purchased… flag, the SHOP item that sets it; by a room's
        persistent bool (Heart Piece, Silk Spool), lying in that room;
     3. the wiki: the bosses' infobox drops (js/enemies.js BOSSES) and the Wishes page's rewards
        ({{TaskEntry}} reward =), joined by the game's names;
     4. HAND, below: what no structured source says (a Weaver spire's Silk Skill is "found", a
        craft table's Tool is "craft"), each read from the wiki's "How to Acquire" or its Tools
        table and the completionist, and noted.
   The sources are set against each other: the completionist's prices ("Sold by X for N
   Rosaries") against the game's, the wiki's wish rewards against the game's, the wiki's Needle
   prices against costs.bundle. A disagreement is printed; a name that doesn't join stops it.

   What it writes (all ids are the site's):
     NPCS    npc id → the game's name { es, en, key } (the vendors and the NPCs who give things)
     HOW     { tools, crests, skills, arts: { id: [way…] }, pieces: { PIECES index: [way…] },
             everbloom: [way…] }, the ways in the order to show them, each one of:
               { kind: 'shop', vendor, price, item, craftmetal?, paleOil?, act?, after?, needs? }
                 price in rosaries; item the game's ShopItem (js/shop.js SHOP); craftmetal and
                 paleOil what it also takes; act 3 when sold only then; after: the wishes (WISHES
                 indices) to be done first; needs: playerData flags for it to show
               { kind: 'wish', wish, quest, act?, by?, after? }  wish a js/collectibles.js WISHES index, quest
                 its save name (Broodfeast has two: the Runt's is Act 3's); by the NPCS id of who
                 hands the reward over when the game ends the wish in person in another room;
                 after the wishes (WISHES indices) to be done before it's offered (WAITS)
               { kind: 'boss', foe }  a js/enemies.js FOES id
               { kind: 'found', act?, when? }  lying in a room (from that Act on, when act is given)
                 when: the save check that says it lies there now (its owner dead), which
                 replaces act when the save says (js/completion.js wayOf)
               { kind: 'craft', craftmetal }  made at a craft table
               { kind: 'npc', npc, bring? }  given by an NPC, for nothing; bring { name, scene }
                 what to bring them first and where it lies (Cardinius plays the Vaultkeeper's
                 Melody from the Sacred Cylinder)
               { kind: 'challenge', npc }  won from an NPC (Loddie's pins, Lumble's dice)
               { kind: 'fleas', npc, fleas }  Mooshka's reward for that many Lost Fleas
     TRAPS   the three ways to lose a point or a wish, with the save's state that shows each
     KEYS    key id → { save, name, locks? }: the key's collectable (its save name), its game
             name, and the scenes of its doors (js/quests.js LOCKS, read from the game)
     NEEDS   { tools, crests, skills, arts: { id: need }, pieces: { index: need } }, need
             { keys: [key id], arts?, or? }: the keys a thing lies behind, the abilities it waits
             on (ARTS ids), or an ability that goes round the keys (an ARTS id) */
'use strict';
const fs = require('fs');
const path = require('path');
const { write } = require('./emit.js');
const { names } = require('./names.js');
const W = require('./wiki.js');
const D = require('../js/data.js');
const E = require('../js/enemies.js');
const CO = require('../js/collectibles.js');
const CP = require('../js/completion.js');
const S = require('../js/shop.js');
const Q = require('../js/quests.js');
require('../js/map.js');
require('../js/graph.js');
const R = require('../js/rooms.js');

const OUT = path.join(__dirname, '..', 'js', 'how.js');
const SRC = path.join(__dirname, '..', 'kb', 'data', 'completionist');
const { PIECE_FIX } = require('./completionist.js');
function fail(msg) { throw new Error('gen-how: ' + msg); }
const warnings = [];
const warn = (m) => warnings.push(m);

/* The NPCs, by the key of the name the game shows over their dialogue. Two have a title split in
   halves, which each language puts where it likes: English <X>_SUPER + <X>_MAIN ("Forge" +
   "Daughter"), Spanish <X>_MAIN + <X>_SUB («Hija» + «de la Forja», «Skarr» + «Moteado»). */
const NPC_KEYS = {
  grindle: 'GRINDLE_MAIN', pebb: 'BB_SHOPKEEP_MAIN', frey: 'BELLHART_SHOPKEEP_MAIN', mort: 'PILGRIM_REST_SHOP_MAIN',
  'twelfth-architect': 'ARCHITECT_SHOP_TITLE', jubilana: 'CITY_MERCHANT_MAIN', shakra: 'MAPPER_MAIN',
  plinney: 'PINSMITH_MAIN', eva: 'CREST_UPG_SHRINE_MAIN', pinstress: 'PINSTRESS_MAIN', loddie: 'LADYBUG_LARGE_MAIN',
  lumble: 'DICE_PILGRIM_MAIN', mooshka: 'FLEAMASTER_MAIN', sherma: 'SHERMA_MAIN', grishkin: 'FLEAMEMBER_SHORT_MAIN',
  cardinius: 'LIBRARIAN_RELIC_MAIN',
  'forge-daughter': 'FORGEDAUGHTER_SUPER+FORGEDAUGHTER_MAIN+FORGEDAUGHTER_SUB',
  'mottled-skarr': 'ANT_MERCHANT_SUPER+ANT_MERCHANT_MAIN+ANT_MERCHANT_SUB', squill: 'BAY_SHOPKEEP_MAIN', boatbug: 'BAY_BOATBUG_MAIN',
  // Sea of Sorrow's: the one of Saltbreak Manor, whom the wiki calls by the whole title.
  scratch: 'BAY_MANSION_ATTENDANT_MAIN',
};

/* A boss page with several fights (js/enemies.js FOES of one page): the one that gives it. */
const FIGHT = {
  lace: 'lace-the-cradle', 'savage-beastfly': 'savage-beastfly-chapel-of-the-beast', 'moss-mother': 'moss-mother-weavenest-atla',
};
/* The Silk Hearts' memory scenes (PIECES ['visited', scene]) → the boss page that opens each
   (the completionist's "Defeat X", checked against BOSSES: each drops a Silk Heart). */
const HEART = { Memory_Silk_Heart_BellBeast: 'bell-beast', Memory_Silk_Heart_WardBoss: 'the-unravelled', Memory_Silk_Heart_LaceTower: 'lace' };
/* How many Lost Fleas the caravan waits for before it moves on, giving its reward (the game's
   files, read on 13-Oct-2026: the Troupe Leader's Dialogue FSM compares the FleasCollected
   Target's CompletedCount, the 27 SavedFlea_ flags with Kratt, Vog and the Huge Flea, against 12
   in Greymoor_08_caravan, "Convo Choice", and 22 in Coral_Judge_Arena, "Met?": below it, "Need
   More Fleas"). Leaving Greymoor earns a Spool Fragment, given at the next stop (Coral_Judge_Arena's
   "Award Spool Piece", which sets MetCaravanTroupeLeaderJudge: tools/gen-collectibles.js
   PIECE_FIX), leaving the Blasted Steps for Fleatopia the Tool Pouch, as the wiki's Fleas page
   says. The completionist's 14 and 20 were wrong. */
const FLEAS = { greymoor: 12, judge: 22 };
/* A PIECES bool that isn't a pickup lying in the room: what it is. */
const BOOL = {
  'Aqueduct_05 Caravan Troupe Leader Fleatopia NPC': { kind: 'fleas', npc: 'mooshka', fleas: FLEAS.judge },
  'Bone_12 Ladybug Craft Pickup': { kind: 'found', act: 3 },  // wiki Tools: left on the ground in Act 3
};
const PICKUP = /^(Heart Piece|Silk Spool)( \(\d+\))?$/;
/* The rest, by hand (the wiki's "How to Acquire" and its Tools table's per-Act lines; the
   completionist where the wiki is silent). Added after the ways the sources give. */
/* A 'found' way that isn't the Act's to say (when): the save check that says the thing lies
   there now, its owner dead, read in the game's scenes (18-Oct-2026). With a save that says, it
   replaces the way's act (js/completion.js wayOf): the way is that one while it holds, and one of
   the others while it doesn't; the Act only decides with no such word (an older slot, Free mode).
     curveclaw       Ant_21's ant_item_string, which holds it, is on once the Mottled Skarr is
                     dead (DeactivateIfPlayerdataFalse antMerchantKilled) and while Curve Claws
                     isn't unlocked (ToolGameObjectActivator); its bool is set once it's struck
                     down: found there. Bought before he died, it was his.
     weighted-belt   Bone_East_07's «Mort Death Scene», the pickup by his corpse, is on only when
                     Mort kept it (DeactivateIfPlayerdataFalse mortKeptWeightedAnklet), which Act 3
                     sets when it wasn't bought.
     magnetite-dice  Coral_33's «Dice Game Corpse», the pickup by Lumble's body, is what its
                     Control FSM switches on when dicePilgrimState is 1 (0 he plays, 2 departed),
                     under the room's «Normal World», which Act 3 (blackThreadWorld) switches off:
                     then Grindle sells it.
     fractured-mask  Ant_Merchant's «Ant Merchant Dead», with the pickup on the Skarr's body, is
                     what «Ant Merchant States» (TestGameObjectActivator antMerchantKilled) switches
                     on instead of the Skarr and his shop: found there (read on 21-Oct-2026; three
                     Act 2 saves have him alive and the mask unbought). */
const WHEN = {
  curveclaw: ['all', ['flag', 'antMerchantKilled'], ['any', ['bool', 'Ant_21', 'ant_item_string'], ['not', ['tool', 'Curve Claws']]]],
  'weighted-belt': ['flag', 'mortKeptWeightedAnklet'],
  'magnetite-dice': ['all', ['min', 'dicePilgrimState', 1], ['not', ['min', 'dicePilgrimState', 2]], ['not', ['flag', 'blackThreadWorld']]],
  'fractured-mask': ['flag', 'antMerchantKilled'],
};
/* A Tool its wish names as reward but somebody else hands over (Albert's choice, 21-Oct-2026, from
   the Map's audit): the Flea Brew, the reward of The Lost Fleas (Save the Fleas' rewardItem), is
   given by Grishkin, the troupe's short member, at the caravan's later stops: his «Behaviour» FSM,
   state «Give Brew» (SetToolUnlocked), in greymoor_08_caravan, coral_judge_arena and
   aqueduct_05_caravan, never in Bone_10 (read on 21-Oct-2026; the wiki: "talking to Grishkin" once
   the caravan is in Greymoor). Its way is his, not the wish's (HAND below). */
const NOT_REWARD = { 'flea-brew': 'Save the Fleas' };
const HAND = {
  tools: {
    'flea-brew': [{ kind: 'npc', npc: 'grishkin' }],
    'straight-pin': [{ kind: 'found' }], 'threefold-pin': [{ kind: 'found' }], longpin: [{ kind: 'found' }],
    curveclaw: [{ kind: 'found', act: 2, when: WHEN.curveclaw }],  // Tools: behind a gauntlet once the Mottled Skarr dies
    pimpillo: [{ kind: 'craft', craftmetal: 1 }],  // Pimpillo: a crafting bench above Yarnaby's home
    silkshot: [{ kind: 'craft', craftmetal: 1 }],  // Silkshot: the Weaver variant, repaired at Mount Fay's table
    'delvers-drill': [{ kind: 'found' }], cogfly: [{ kind: 'craft', craftmetal: 1 }], 'rosary-cannon': [{ kind: 'found' }],
    voltvessels: [{ kind: 'found' }], flintslate: [{ kind: 'found' }], 'warding-bell': [{ kind: 'found' }],
    'fractured-mask': [{ kind: 'found', act: 2, when: WHEN['fractured-mask'] }],  // Tools: beside the Mottled Skarr's corpse
    'injector-band': [{ kind: 'found' }], 'memory-crystal': [{ kind: 'found' }], 'quick-sling': [{ kind: 'found' }],
    'wreath-of-purity': [{ kind: 'found' }], 'egg-of-flealia': [{ kind: 'fleas', npc: 'mooshka', fleas: 'all' }],
    'shard-pendant': [{ kind: 'found' }], 'weighted-belt': [{ kind: 'found', act: 3, when: WHEN['weighted-belt'] }],  // Tools: next to Mort's body
    'barbed-bracelet': [{ kind: 'found' }], 'dead-bugs-purse': [{ kind: 'found' }], 'silkspeed-anklets': [{ kind: 'found' }],
    'magnetite-dice': [{ kind: 'challenge', npc: 'lumble' }, { kind: 'found', act: 2, when: WHEN['magnetite-dice'] }],  // Tools: 5 wins; then by his corpse
    tacks: [{ kind: 'found', act: 3 }],  // completionist: on the hut's floor in Act 3
    /* Sea of Sorrow's (read in the game's scenes, 12-Dec-2026). The Saltpillo lies in Bay_Fort_11.
       Scratch gives the Linecaster on taking Reeler's Rite, not at its end («Bay Mansion Attendant»,
       «Get Linecaster»). The Deep Pearl is what Plasmidia leaves (Bay_Cave_10, «Boss Scene/Pickup
       Return»): her fight once js/enemies.js has her, as found where it lies until then. The Salt
       Satchel's way is its wish's (SHOP's REWARDS) and the Trextant's Squill's (SHOP): PENDING. */
    saltpillo: [{ kind: 'found' }], linecaster: [{ kind: 'npc', npc: 'scratch' }],
    'deep-pearl': [E.FOES.some((f) => f.boss && f.id === 'plasmidia') ? { kind: 'boss', foe: 'plasmidia' } : { kind: 'found' }],
  },
  crests: {
    reaper: [{ kind: 'found' }], wanderer: [{ kind: 'found' }], architect: [{ kind: 'found' }], shaman: [{ kind: 'found' }],
    seafarer: [{ kind: 'found' }],  // bound at Bay_Fort_08's shrine («Crest Get Shrine»), atop Scourer's Fort
  },
  skills: {
    silkspear: [{ kind: 'found' }], 'thread-storm': [{ kind: 'found' }], sharpdart: [{ kind: 'found' }], 'pale-nails': [{ kind: 'found' }],
  },
  arts: {
    'swift-step': [{ kind: 'found' }], clawline: [{ kind: 'found' }], 'silk-soar': [{ kind: 'found' }],
    sylphsong: [{ kind: 'npc', npc: 'eva' }], 'needle-strike': [{ kind: 'npc', npc: 'pinstress' }],
  },
};
/* Sea of Sorrow's Tools whose way is a source of the game's the site doesn't read yet: said, and had
   from it once it does (the wish in js/collectibles.js WISHES, the seller in js/shop.js SHOP). */
const PENDING = { 'salt-satchel': 'the wish Retrieve Fishing Hooks', trextant: "Squill's shop, Bay_Shop" };
/* The Everbloom: the White Lady gives it in the Red Memory, at the end of The Old Hearts. */
const EVERBLOOM_QUEST = 'Black Thread Pt5 Heart';

/* The keys, by the collectable the game's locks take (js/quests.js LOCKS) and the name its
   inventory shows. The Slab's three are one collectable, 'Slab Key', shown by three names; its
   doors aren't ItemReceptacles, so LOCKS has none of them. */
const KEY = {
  simple: ['Simple Key', 'INV_NAME_TOKEN_FAITH'], architect: ['Architect Key', 'INV_NAME_ARCHITECT_KEY'],
  white: ['Ward Key', 'INV_NAME_WARD_KEY'], surgeon: ['Ward Boss Key', 'INV_NAME_WARD_BOSS_KEY'],
  indolent: ['Slab Key', 'INV_NAME_SLAB_KEY_A'], heretic: ['Slab Key', 'INV_NAME_SLAB_KEY_B'], apostate: ['Slab Key', 'INV_NAME_SLAB_KEY_C'],
};
/* What of the 100% lies behind a key: the wiki's pages (each item's "How to Acquire", the keys'
   "Use"), each checked against the game's own lock where it has one (lock: the scene of the last
   key's door in LOCKS).
   The four Simple Key doors (Crawl_02, Dust_02, Hang_06, Room_Forge) are the wiki's four; behind
   the Wormways' and the Green Prince's cell nothing of the 100%. A piece by its save check. */
const BEHIND = [
  // Architect Crest: the Chapel of the Architect (the shrine of Under_20, which only Under_17 leads to).
  { thing: ['crests', 'architect'], keys: ['architect'], lock: 'Under_17' },
  // Rosary Cannon: the Rosary Bank (Hang_06_bank, which only Hang_06 leads to).
  { thing: ['tools', 'rosary-cannon'], keys: ['simple'], lock: 'Hang_06' },
  // Flintslate: the lower Deep Docks, beyond the door south of the Forge Daughter; Deep Docks:
  // or from Far Fields with the Clawline.
  { thing: ['tools', 'flintslate'], keys: ['simple'], lock: 'Room_Forge', or: 'clawline' },
  // The Whiteward: its lift takes the White Key (Whiteward). The Injector Band, the Spool
  // Fragment under the lift, Sherma's (she waits inside), and the Unravelled's Silk Heart, whose
  // sluice takes the Surgeon's Key too (The Unravelled).
  { thing: ['tools', 'injector-band'], keys: ['white'], lock: 'Ward_01' },
  { thing: ['pieces', ['bool', 'Ward_01', 'Silk Spool']], keys: ['white'], lock: 'Ward_01' },
  { thing: ['pieces', ['quest', 'Save Sherma']], keys: ['white'], lock: 'Ward_01' },
  { thing: ['pieces', ['visited', 'Memory_Silk_Heart_WardBoss']], keys: ['white', 'surgeon'], lock: 'Ward_02' },
  // The Slab: the Mask Shard in its northeast (Key of Apostate); Rune Rage, bound after the
  // First Sinner (all three keys).
  { thing: ['pieces', ['bool', 'Slab_17', 'Heart Piece']], keys: ['apostate'] },
  { thing: ['skills', 'rune-rage'], keys: ['indolent', 'heretic', 'apostate'] },
  /* And what lies behind an ability, read in the game's scenes (arts: ARTS ids). The Threefold Pin:
     Greymoor_15b's pickup sits in a Group that «Memory Orb Challenge/Needolin Memory» switches off
     at Init and on only in its Complete state, once the Needolin has been played there (read on
     21-Oct-2026). */
  { thing: ['tools', 'threefold-pin'], keys: [], arts: ['needolin'] },
];

// The completionist's categories (as tools/gen-collectibles.js reads them): only to cross-check.
function load(file) {
  const src = fs.readFileSync(path.join(SRC, file), 'utf8')
    .replace(/^import .*$/mg, '').replace(/export const \w+: \w+ =/, 'module.exports =');
  const m = { exports: {} };
  new Function('module', src)(m);
  return m.exports.sections.flatMap((s) => s.items);
}

(async () => {
const N = await names();
const norm = (s) => String(s).toLowerCase().replace(/[’']/g, "'").trim();

/* ── NPCs ── */
const NPCS = {};
for (const [id, key] of Object.entries(NPC_KEYS)) NPCS[id] = N.text(key);
for (const v of Object.keys(S.VENDORS)) if (!NPCS[v]) fail(`the vendor ${v} has no name`);

/* ── Joins ── */
const wishOf = new Map();  // quest save name → WISHES index
CO.WISHES.forEach((w, i) => {
  const qs = w[2][0] === 'quest' ? [w[2][1]] : w[2][0] === 'any' ? w[2].slice(1).filter((c) => c[0] === 'quest').map((c) => c[1]) : [];
  qs.forEach((q) => wishOf.set(q, i));
});
/* Who hands a wish's reward over, when the game ends the wish in person in another room than the
   one it's taken in (Albert's choice, 21-Oct-2026, from the Map's audit): its way says by whom
   (by, an NPCS id), and the Map draws it there (tools/gen-spots.js). Where the game ends each wish:
   kb/data/game/wishes.json ends (tools/extract-wishes.py: the FSM that runs EndQuest), joined to
   the person standing at that object (kb/data/game/people.json). Read on 21-Oct-2026: Trail's End
   ends with Shakra in Bilewater (Shadow_24), Fatal Resolve with the Pinstress atop Mount Fay
   (Peak_07), Balm for the Wounded with Sherma in the Whiteward (Ward_09, «Get Spool Piece»), each
   with canTurnInAtBoard 0 on its quest. */
const WI = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'wishes.json'), 'utf8'));
const PP = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'kb', 'data', 'game', 'people.json'), 'utf8'));
const roomOf = (s) => (s && (R.roomOf(s) || {}).scene) || null;
const endBy = (quest) => {
  // A boss's corpse that ends it (wishes.json 'corpse': Final Audience, Tormented Trobbio) is its fight, on the boss's card: nobody hands it over.
  const ends = (WI.ends[quest] || []).filter(([s, , , , how]) => roomOf(s) && how !== 'corpse');
  const from = Q.FROM[quest] || {}, taken = [from.board, ...(from.npc || [])].map(roomOf).filter(Boolean);
  if (!ends.length || !taken.length || ends.some(([s]) => taken.includes(roomOf(s)))) return null;
  const [scene, obj] = ends[0];
  const who = Object.keys(PP.people).find((k) => PP.people[k].spots.some(([s, o]) => s === scene && o === obj));
  const id = who && Object.keys(NPC_KEYS).find((x) => NPC_KEYS[x].split('+').includes(who + '_MAIN'));
  return id || fail(`${quest} ends with ${obj} in ${scene} (${who || 'nobody'}): name them in NPC_KEYS`);
};
const wishIndex = (quest) => (wishOf.has(quest) ? wishOf.get(quest) : fail(`the wish ${quest} isn't in js/collectibles.js WISHES`));
/* The wishes a wish waits for, done before it's offered (Albert's save 4, 30-Oct-2026: the Map sent
   him to Yarnaby for the Witch Crest, and she didn't open). The game's own (js/quests.js CHAIN
   needs: Dark Hearts after the Shamans' objective), and by hand those whose giver's script waits
   for another wish, which the quest's data doesn't say:
     Infestation Operation  Yarnaby's door (Wisp_03, «Doctor Door Inspect», read 30-Oct-2026) only
                            opens while Hornet IsAnyCursed: else DOCTOR_CLOSED (or _ACT3), «Leave
                            the great Yarnaby in peace!». The curse is Rite of Rebirth's end (the
                            Twisted Bud bound at the Wood Witch's): in all of Albert's saves and
                            restore points, Doctor Curse Cure is never taken before Wood Witch Curse
                            is complete; the wiki's prerequisite, «Complete Rite of Rebirth».
   A stage before it (prev) is the same wish: not here. */
const WAITS = { 'Doctor Curse Cure': ['Wood Witch Curse'] };
for (const [q, after] of Object.entries(WAITS)) {
  if (!(WI.offers[q] || []).length) fail(`WAITS: nobody offers ${q} in the game's scenes any more (wishes.json offers): read its giver again`);
  after.forEach((a) => Q.CHAIN[a] || fail(`WAITS: ${q} waits for ${a}, which isn't a quest`));
}
const waitsFor = (quest) => [...new Set([...((Q.CHAIN[quest] || {}).needs || []).filter((q) => wishOf.has(q)), ...(WAITS[quest] || [])])];
// A wish as the way a thing is had: its reward, who hands it over when it isn't where it's taken,
// and the wishes it waits for.
const wish = (quest, act) => {
  const i = wishIndex(quest), by = endBy(quest), after = waitsFor(quest).map(wishIndex);
  return { kind: 'wish', wish: i, quest, ...(act ? { act } : {}), ...(by ? { by } : {}), ...(after.length ? { after } : {}) };
};
const wishByTitle = new Map(CO.WISHES.map((w, i) => [norm(w[4].en), i]));
const foe = (page) => {
  const fights = E.FOES.filter((f) => f.boss && (f.page === page || f.id === page));
  if (FIGHT[page]) { if (!fights.some((f) => f.id === FIGHT[page])) fail(`${FIGHT[page]} isn't a fight of ${page}`); return FIGHT[page]; }
  if (fights.length !== 1) fail(`the boss page ${page} has ${fights.length} fights: say which in FIGHT`);
  return fights[0].id;
};
const shopWay = (x) => {
  const w = { kind: 'shop', vendor: x.vendor, price: x.price, item: x.item };
  if (x.craftmetal) w.craftmetal = x.craftmetal;
  if (x.act) w.act = x.act;
  if (x.after) w.after = x.after.map((q) => wishIndex(q));
  if (x.needs) w.needs = x.needs;
  return w;
};
const byAct = (a, b) => (a.act || 0) - (b.act || 0);

// What each site thing is called, to join the wiki's and the bosses' names and keys.
const tool = (id) => D.TOOLS.find((t) => t.id === id);
const things = {
  tools: CO.COUNTED.map((g) => g[0]),
  crests: [...CP.CRESTS], skills: [...CP.SKILLS], arts: [...CP.ARTS],
};
const list = { tools: D.TOOLS, crests: D.CRESTS, skills: D.SKILLS, arts: D.ARTS };
const byName = new Map(), byKey = new Map();
for (const [cat, ids] of Object.entries(things)) {
  for (const id of ids) {
    const x = list[cat].find((y) => y.id === id) || fail(`no ${cat} ${id} in js/data.js`);
    const en = norm(x.name.en), bare = norm(x.name.en.replace(/ Crest$/, ''));
    for (const k of [en, bare, norm(x.name.en + ' Crest')]) byName.set(k, [cat, id]);
    byKey.set(x.name.key, [cat, id]);
  }
}
// A group's other ids (Curvesickle, Druid's Eyes…) point to the group's first.
CO.COUNTED.forEach((g) => g.slice(1).forEach((id) => { const t = tool(id); byName.set(norm(t.name.en), ['up', id]); byKey.set(t.name.key, ['up', id]); }));

const HOW = { tools: {}, crests: {}, skills: {}, arts: {}, pieces: {}, everbloom: [] };
for (const [cat, ids] of Object.entries(things)) ids.forEach((id) => { HOW[cat][id] = []; });
const add = (cat, id, way) => {
  const ways = HOW[cat][id];
  const same = ways.find((w) => JSON.stringify(w) === JSON.stringify(way));
  if (!same) ways.push(way);
};

/* 1. The game: SHOP and REWARDS. */
for (const x of S.SHOP) if (x.tool) {
  const cat = things.tools.includes(x.tool) ? 'tools' : null;
  if (cat) add('tools', x.tool, shopWay(x));
}
for (const [q, r] of Object.entries(S.REWARDS)) if (r.tool && things.tools.includes(r.tool) && NOT_REWARD[r.tool] !== q) {
  // Sea of Sorrow's wishes aren't the site's yet (js/collectibles.js WISHES is the base game's):
  // said, and left for when they are.
  if (!wishOf.has(q) && (Q.CHAIN[q] || {}).expansion) {
    console.log(`  ${r.tool}: by ${q}, a Sea of Sorrow wish the site doesn't list yet`);
    continue;
  }
  add('tools', r.tool, wish(q, /Runt$/.test(q) ? 3 : undefined));
}

/* 3. The wiki: the bosses' drops, and the wishes' rewards. */
for (const [page, b] of Object.entries(E.BOSSES)) {
  for (const d of b.drops || []) {
    const at = byKey.get(d.key) || byName.get(norm(d.en));
    if (!at || at[0] === 'up') continue;
    add(at[0], at[1], { kind: 'boss', foe: foe(page) });
  }
}
const rewardOf = new Map();  // the wiki's: WISHES index → the thing
for (const b of W.templates(W.page('Wishes'), 'TaskEntry')) {
  const f = W.fields(b);
  const i = wishByTitle.get(norm(f.id || ''));
  const target = W.linkTarget((f.reward || '').split('<br>')[0]);
  const at = byName.get(norm(target));
  if (i === undefined || !at || at[0] === 'up') continue;
  rewardOf.set(i, at);
  const quest = CO.WISHES[i][2][0] === 'quest' ? CO.WISHES[i][2][1] : null;
  if (!quest) continue;  // Broodfeast's two: the game's REWARDS already gave them
  const game = S.REWARDS[quest];
  if (game && !(game.tool === at[1])) warn(`${f.id}: the wiki's reward is ${at[1]}, the game's ${JSON.stringify(game)}`);
  if (NOT_REWARD[at[1]] === quest) continue;
  add(at[0], at[1], wish(quest));
}

/* 4. By hand. */
for (const [cat, m] of Object.entries(HAND)) {
  for (const [id, ways] of Object.entries(m)) {
    if (!HOW[cat][id]) fail(`HAND.${cat}.${id} isn't a thing of the 100%`);
    ways.forEach((w) => add(cat, id, w));
  }
}
for (const cat of Object.keys(things)) for (const id of things[cat]) HOW[cat][id].sort(byAct);

/* 2. The pieces, by their save check. */
const COUNTS = new Set(['mask-shard', 'spool-fragment', 'crafting-kit', 'tool-pouch', 'needle', 'silk-heart']);
const needle = D.NEEDLES;
const needleWays = {
  1: [{ kind: 'npc', npc: 'plinney' }],
  2: [{ kind: 'shop', vendor: 'plinney', price: 0, item: 'Nail Upgrade', paleOil: 1 }],
  3: [{ kind: 'shop', vendor: 'plinney', price: S.NEEDLE.further, item: 'Nail Upgrade Further Cost', paleOil: 1 }],
  4: [{ kind: 'shop', vendor: 'plinney', price: S.NEEDLE.final, item: 'Nail Upgrade Final Cost', paleOil: 1 }],
};
function pieceWays(i, check) {
  const [t, a, b] = check;
  if (t === 'any') return check.slice(1).flatMap((c) => pieceWays(i, c));
  if (t === 'quest') return [wish(a)];
  if (t === 'flag' && a === 'MetCaravanTroupeLeaderJudge') return [{ kind: 'fleas', npc: 'mooshka', fleas: FLEAS.greymoor }];
  if (t === 'flag') {
    const sold = S.SHOP.filter((x) => x.piece === i);
    if (!sold.length) fail(`PIECES[${i}] (${a}) is bought, and no SHOP item sets it`);
    sold.forEach((x) => { if (x.flag !== a) fail(`SHOP ${x.item} sets ${x.flag}, PIECES[${i}] checks ${a}`); });
    return sold.map(shopWay).sort(byAct);
  }
  if (t === 'bool') {
    if (PICKUP.test(b)) return [{ kind: 'found' }];
    const w = BOOL[a + ' ' + b];
    return w ? [w] : fail(`PIECES[${i}]: what is the bool ${a} ${b}? (BOOL)`);
  }
  if (t === 'visited' && HEART[a]) {
    const page = HEART[a];
    if (!(E.BOSSES[page].drops || []).some((d) => d.key === 'MEMORY_MSG_TITLE_SILKHEART')) fail(`${page} drops no Silk Heart`);
    return [{ kind: 'boss', foe: foe(page) }];
  }
  if (t === 'min' && a === 'nailUpgrades') return needleWays[b] || fail(`no Needle upgrade ${b}`);
  if (t === 'min' && a === 'pinGalleriesCompleted') return [{ kind: 'challenge', npc: 'loddie' }];  // Loddie's first pin gallery
  return fail(`PIECES[${i}]: no way for the check ${JSON.stringify(check)}`);
}
CO.PIECES.forEach((p, i) => { if (COUNTS.has(p[0])) HOW.pieces[i] = pieceWays(i, p[2]); });
// Not counted, the Memory Lockets a shop sells (Mort's, Frey's, Squill's): who and for how much.
CO.PIECES.forEach((p, i) => { if (p[0] === 'memory-locket' && S.SHOP.some((x) => x.piece === i)) HOW.pieces[i] = pieceWays(i, p[2]); });
/* A melody learned from someone (Albert's choice, 21-Oct-2026): the Vaultkeeper's, which Cardinius
   plays once he has the Sacred Cylinder that lies in library_10 (Library_08's «Librarian Scene/
   Librarian», FSM «Dialogue», the only one setting HasMelodyLibrarian; read on 21-Oct-2026): its
   way is his, with what to bring him first and where it lies (bring: the item's name, its scene). */
const MELODY_BY = { HasMelodyLibrarian: { npc: 'cardinius', item: 'INV_NAME_R_PSALM_CYL_MELODY', scene: 'library_10' } };
CO.PIECES.forEach((p, i) => {
  const m = p[0] === 'melody' && MELODY_BY[p[2][1]];
  if (m) HOW.pieces[i] = [{ kind: 'npc', npc: m.npc, bring: { name: N.text(m.item), scene: m.scene } }];
});
for (const f of Object.keys(MELODY_BY)) if (!CO.PIECES.some((p) => p[0] === 'melody' && p[2][1] === f)) fail(`MELODY_BY: no melody checked by ${f}`);
if (needle.length !== 5) fail('js/data.js NEEDLES is not five');

/* The keys and what lies behind them. */
const KEYS = {};
for (const [id, [save, key]] of Object.entries(KEY)) {
  KEYS[id] = { save, name: N.text(key) };
  if (Q.LOCKS[save]) KEYS[id].locks = Q.LOCKS[save];
}
const NEEDS = { tools: {}, crests: {}, skills: {}, arts: {}, pieces: {} };
for (const b of BEHIND) {
  const [cat, at] = b.thing;
  const id = cat === 'pieces' ? CO.PIECES.findIndex((p) => JSON.stringify(p[2]) === JSON.stringify(at)) : at;
  if (cat === 'pieces' ? id < 0 || !HOW.pieces[id] : !HOW[cat][id]) fail(`BEHIND: ${cat} ${JSON.stringify(at)} isn't a thing of the 100%`);
  b.keys.forEach((k) => { if (!KEYS[k]) fail(`BEHIND: no key ${k}`); });
  if (b.lock && !(KEYS[b.keys[b.keys.length - 1]].locks || []).includes(b.lock)) fail(`BEHIND: the game has no ${KEYS[b.keys[b.keys.length - 1]].save} lock in ${b.lock}`);
  if (b.or && !D.ARTS.some((x) => x.id === b.or)) fail(`BEHIND: no ability ${b.or}`);
  (b.arts || []).forEach((a) => { if (!D.ARTS.some((x) => x.id === a)) fail(`BEHIND: no ability ${a}`); });
  if (!b.keys.length && !(b.arts || []).length) fail(`BEHIND: ${cat} ${JSON.stringify(at)} needs nothing`);
  NEEDS[cat][id] = { keys: b.keys, ...(b.arts ? { arts: b.arts } : {}), ...(b.or ? { or: b.or } : {}) };
}

/* The Everbloom. */
HOW.everbloom = [wish(EVERBLOOM_QUEST)];

/* Every thing has a way; every npc a name; every foe is a fight. */
const allWays = [];
for (const cat of ['tools', 'crests', 'skills', 'arts', 'pieces']) {
  for (const [id, ways] of Object.entries(HOW[cat])) {
    if (!ways.length && cat === 'tools' && PENDING[id]) { console.log(`  ${cat}.${id}: no way until the site has ${PENDING[id]}`); continue; }
    if (!ways.length) fail(`${cat}.${id}: no way to get it`);
    ways.forEach((w) => allWays.push([cat + '.' + id, w]));
  }
}
HOW.everbloom.forEach((w) => allWays.push(['everbloom', w]));
for (const [where, w] of allWays) {
  if ((w.vendor && !NPCS[w.vendor]) || (w.npc && !NPCS[w.npc])) fail(`${where}: no NPC ${w.vendor || w.npc}`);
  if (w.foe && !E.FOES.some((f) => f.id === w.foe)) fail(`${where}: no foe ${w.foe}`);
}

/* The traps. The save's states are read on the 92 real saves (npm run check-pack's) and the
   game's code: the 100% counts a Tool unlocked and not hidden (ToolItemManager.GetCount over
   GetUnlockedTools, IsUnlockedNotHidden), once per CountKey. */
const TRAPS = [
  {
    // Curveclaw: hitting every target in the Far Fields room in Act 3 hands it to the Unnamed
    // Skarr; the Curvesickle is on the ground there after a bench. In between, 'Curve Claws' is
    // hidden and 'Curve Claws Upgraded' not unlocked: no Tool of the pair counts. Every
    // upgraded save shows Curve Claws { IsUnlocked, IsHidden } beside the Upgraded one.
    id: 'curveclaw', thing: ['tools', 'curveclaw'], act: 3,
    lost: { hidden: 'Curve Claws', locked: 'Curve Claws Upgraded' },
    back: { tool: 'curvesickle', way: { kind: 'found', act: 3 } },
  },
  {
    // Silkshot: the Ruined Tool is repaired once, by one of three; the other two are gone.
    id: 'silkshot', thing: ['tools', 'silkshot'],
    variants: [
      { save: 'WebShot Forge', way: HOW.tools.silkshot.find((w) => w.vendor === 'forge-daughter') },
      { save: 'WebShot Architect', way: HOW.tools.silkshot.find((w) => w.vendor === 'twelfth-architect') },
      { save: 'WebShot Weaver', way: { kind: 'craft', craftmetal: 1 } },
    ],
  },
  {
    // Broodfeast done as the Runt's (Act 3's Runtfeast): Longclaw all the same, but the wish
    // the Act 3 rule counts is 'Huntress Quest', and this is 'Huntress Quest Runt'.
    id: 'broodfeast-runt', thing: ['tools', 'longclaw'], wish: wishOf.get('Huntress Quest'),
    counts: 'Huntress Quest', instead: 'Huntress Quest Runt',
  },
];
for (const t of TRAPS) {
  if (!HOW[t.thing[0]][t.thing[1]]) fail(`the trap ${t.id} is on no thing`);
  (t.variants || []).forEach((v) => { if (!v.way) fail(`${t.id}: ${v.save} has no way`); if (!CO.TOOLS.silkshot.includes(v.save)) fail(`${v.save} isn't Silkshot's`); });
}
if (!CO.TOOLS.curveclaw.includes(TRAPS[0].lost.hidden) || !CO.TOOLS.curvesickle.includes(TRAPS[0].lost.locked)) fail('Curveclaw\'s save names moved');

/* ── Cross-checks against the completionist ── */
const vendorEn = new Map(Object.entries(NPCS).map(([id, n]) => [norm(n.en), id]));
vendorEn.set('forge daughter', 'forge-daughter'); vendorEn.set('twelfth architect', 'twelfth-architect');
const sold = (txt) => [...String(txt).matchAll(/(?:[Ss]old by|bought from|purchased from) +([A-Z][\w' ]*?)(?: \([^)]*\))? +(?:in ACT 3 )?for (\d+) Rosaries(?:,? and (\d+) Craftmetal)?/g)]
  .map((m) => ({ vendor: vendorEn.get(norm(m[1])), price: +m[2], craftmetal: m[3] ? +m[3] : undefined }));
let checked = 0;
const checkPrices = (where, txt, ways) => {
  for (const s of sold(txt)) {
    checked += 1;
    if (!s.vendor) { warn(`${where}: the completionist names a vendor the site doesn't know`); continue; }
    const w = ways.find((x) => x.kind === 'shop' && x.vendor === s.vendor);
    if (!w) warn(`${where}: the completionist says ${s.vendor} sells it, the game's stock doesn't`);
    else if (s.craftmetal && w.craftmetal !== s.craftmetal) warn(`${where}: ${s.vendor} takes ${w.craftmetal || 0} Craftmetal in the game, ${s.craftmetal} in the completionist`);
    else if (w.price !== s.price) warn(`${where}: ${s.vendor} ${w.price} rosaries in the game, ${s.price} in the completionist`);
  }
};
const toolIdOf = new Map(Object.entries(CO.TOOLS).flatMap(([id, ns]) => ns.map((n) => [n, id])));
for (const it of load('tools.ts')) {
  const id = toolIdOf.get(it.parsingInfo.internalId[0]);
  if (HOW.tools[id]) checkPrices('tools.' + id, it.completionDetails, HOW.tools[id]);
}
const pieceByCheck = new Map(CO.PIECES.map((p, i) => [JSON.stringify(p[2]), i]));
for (const f of ['maskShards.ts', 'spoolFragments.ts', 'upgrades.ts']) {
  for (const it of load(f)) {
    const pi = it.parsingInfo;
    const one = (x) => (x.type === 'flag' ? ['flag', x.internalId] : x.type === 'quest' ? ['quest', x.internalId]
      : x.type === 'flagMin' ? ['min', ...x.internalId] : x.type === 'sceneDataBool' ? ['bool', ...x.internalId] : null);
    const check = Array.isArray(pi) ? ['any', ...pi.map(one)] : one(pi);
    const fix = PIECE_FIX[JSON.stringify(check)];
    const i = pieceByCheck.get(JSON.stringify(fix ? fix[0] : check));
    if (i === undefined) fail(`${f} ${it.name}: no PIECES entry checks ${JSON.stringify(check)}`);
    checkPrices(`pieces.${i} (${it.name})`, it.completionDetails, HOW.pieces[i]);
  }
}
// The wiki's Needle prices against costs.bundle.
const nf = W.fields(W.templates(W.page('Needle'), 'SS Infobox Item')[0]);
for (const lvl of [2, 3, 4, 5]) {
  const buy = nf['buy' + lvl] || '';
  const r = /\{\{[Rr]\|(\d+)/.exec(buy);
  const w = needleWays[lvl - 1][0];
  const price = r ? +r[1] : 0;
  if (w.kind === 'shop' && w.price !== price) warn(`Needle ${lvl - 1}: ${w.price} rosaries in the game, ${price} on the wiki`);
  if (w.kind === 'shop' && !/Pale Oil/.test(buy)) warn(`Needle ${lvl - 1}: the wiki takes no Pale Oil`);
}

write(OUT, `js/how.js: how to get each thing of the 100%, as data (no prose): its ways, best first.
   GENERATED by tools/gen-how.js from js/shop.js (the game's shops and wish rewards), js/quests.js
   (the game's key locks), the save's
   checks (js/collectibles.js PIECES), the wiki's boss drops (js/enemies.js BOSSES) and wish
   rewards (kb/data/raw/Wishes.wiki), and a short table by hand (the generator's HAND): not
   edited by hand. Change the generator and run npm run data.

     NPCS    npc id → the game's name (the vendors and the NPCs who give things)
     HOW     { tools, crests, skills, arts: { site id: [way…] }, pieces: { PIECES index: [way…] },
             everbloom: [way…] }. The Tools by their COUNTED group's first id; the pieces those
             that count (Mask Shards, Spool Fragments, Crafting Kit, Tool Pouch, Needle, Silk
             Hearts) and the Vaultkeeper's Melody. A way is one of:
               { kind: 'shop', vendor, price, item, craftmetal?, paleOil?, act?, after?, needs? }
                 price in rosaries; item the ShopItem in js/shop.js SHOP (Plinney's Needle: its
                 cost's name); craftmetal, paleOil what it also takes; act 3 sold only then;
                 after the WISHES indices to be done first; needs the playerData flags it waits on
               { kind: 'wish', wish, quest, act?, by?, after? }  wish a WISHES index, quest its save name, by
                 who hands it over in person in another room than the wish is taken in; after
                 the WISHES indices to be done before it's offered
               { kind: 'boss', foe }  a js/enemies.js FOES id
               { kind: 'found', act?, when? }  lying in a room (from that Act on)
                 when: the save check that says it lies there now (its owner dead), which
                 replaces act when the save says (js/completion.js wayOf)
               { kind: 'craft', craftmetal }  made at a craft table
               { kind: 'npc', npc, bring? }  given for nothing; bring { name, scene }: what to bring
                 them first and where it lies
               { kind: 'challenge', npc }  won from the NPC
               { kind: 'fleas', npc, fleas }  Mooshka's, for that many Lost Fleas ('all')
     TRAPS   the ways to lose a point or a wish: curveclaw (lost: the save names hidden and
             locked while it's gone; back: how it returns), silkshot (variants: the save's name
             and way of each; the first repaired locks the others), broodfeast-runt (the wish
             done as counts or as instead: only counts is Act 3's)
     KEYS    key id → { save, name, locks? }: the collectable the game's locks take, its name,
             and the scenes of its doors (js/quests.js LOCKS; the Slab's have none there)
     NEEDS   { tools, crests, skills, arts: { id: need }, pieces: { PIECES index: need } }: the
             keys a thing lies behind, need { keys: [key id], arts?, or? }: the abilities (ARTS
             ids) it waits on too, or an ability that goes round the keys`, 'how', [['NPCS', NPCS], ['HOW', HOW], ['TRAPS', TRAPS], ['KEYS', KEYS], ['NEEDS', NEEDS]]);

const n = Object.values(HOW).reduce((a, m) => a + (Array.isArray(m) ? 1 : Object.keys(m).length), 0);
console.log(`${n} things with their ways → js/how.js (${checked} of the completionist's prices checked against the game's)`);
warnings.forEach((w) => console.log('  ! ' + w));
})().catch((e) => { console.error(e.message); process.exit(1); });
