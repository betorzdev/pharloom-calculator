/* js/app-map.js — the Map: Pharloom as the game's map screen draws it for your game, piece by
   piece with the game's own rules (assets/map/pieces.webp, extracted from the game's files by
   tools/extract-map.py; js/rooms.js mapView): the areas whose map you've bought, each room's
   parts as the game has mapped them, whole, or the rough sketch of those it hasn't, in Act 3 the
   Cradle, Cogwork Core and the Ventrica hub destroyed and the Abyss's diving bell as your game
   has it. The site being a guide, what the game doesn't draw yet is there too, faint (the areas
   whose map isn't bought, the rooms not mapped); turning "Whole map" off leaves it out (the
   switch is on while prefs.mapGame is false, so the stored choice reads as it did). In
   Free mode, the whole map before Act 3. On it, everything the game has for each room (js/spots.js, from the game's
   own files), in layers grouped as the selector under the map shows them:
     Upgrades       Mask Shards, Spool Fragments, Silk Hearts, the Needle, Pouch and Kit upgrades
                    and the abilities (one switch, its caret opening the seven of the 100% and the
                    four outside it), where each is had: lying in its room, its vendor's, its
                    Wishwall's, its boss's arena
     Crest          the Tools (one switch, its caret opening them by slot colour, and the six
                    outside the 100%: four upgrades, two a wish lends), Crests, Eva's rewards and
                    Silk Skills
     Places         benches, Bellway and Ventrica stations (the game's own pins, dimmed while your
                    game hasn't opened them), the Flea Caravan, the shops (the game's map key) and
                    your cocoon
     Passages       what opens a way and stays open, each gone once your save has it open: levers
                    and pressure plates, gates, the doors a key opens and the keys lying, shortcuts
                    (the one-way walls among them), silk walls and the lifts (off at first;
                    design/03-redesign.md, step 6), whether the save keeps them per room or in playerData
     Fights         the gauntlets and bosses not beaten, the Void Masses' cores, the Journal's
                    entries still missing
     People         Shakra's spots, the people who give a thing of the 100%, and everyone else
     Tasks          the Wishwalls and who offers a wish still open, where a wish is done, what a
                    wish asks for, the main objectives where the game's map pins them, and the
                    Bellshrines (the Grand Gate objective's steps)
     Collectibles   Memory Lockets, Lost Fleas, the Old Hearts, Melodies and the Everbloom, the
                    relics (one switch, its caret opening the six), Mementos and the Bellhome's
                    furnishings
     Items          Craftmetal, Pale Oil, Mossberries, Silkeaters, the area maps where each is had
                    (Shakra's spot in its area, or where it lies), the key items, and the two
                    currencies, each one switch whose caret opens its kinds: the Rosaries (strings
                    and necklaces lying in a room or given, the caches, the loose ones) and the
                    Shell Shards (bundles lying or given, the caches)
     Secrets        breakable walls and each room's hidden corners (off at first; from afar, a count
                    per room), and the small silk cocoons
   Your cocoon and the wishes in progress show only with a save (OWN_ONLY, saveOnly): in Free mode
   their switches aren't there (design/03-redesign.md, step 6, the legend's groups). The Journal's is
   there too, from its marks (App.journalNow; step 7, Free mode's marks).
   Each layer's switch is the game's own picture, with had of total (in Free mode, the total),
   counted by thing: marks that share one save check count once; "Only the 100%" turns on just
   the layers that count (design/03-redesign.md, step 6, the switches' contents).
   "Up to" an Act shows what can be had by then (prefs.mapActPick, per slot; the save's Act at
   first: design/03-redesign.md, step 6, the Act filter); Act 3 is everything.
   In a save (or Free mode's marks) what's had is left out; "Show Completed" (prefs.mapHad) brings
   it back, dimmed and ticked (design/03-redesign.md, step 6). A tap
   on a mark, or on an area's name, opens its card. Hornet sits at your bench, or stands where the
   game respawns her when the save says she isn't at one (js/app-hornet.js
   walks her there from the previous one). Other screens open the Map on a thing (App.mapShow).
   The marks are placed in percentages of the image, so they follow its zoom. Shares SS.app with
   js/app.js (see there). */
(() => {
  'use strict';
  const SS = globalThis.SS;
  const M = SS.map, R = SS.rooms, CO = SS.collectibles, D = SS.data, SP = SS.spots, J = SS.journal, QU = SS.quests, HW = SS.how;
  const PE = SS.people || { PEOPLE: [], TRADE: [] };
  const App = SS.app;
  const { t, pick, esc, NT, brackets, screenHead, prefs, savePrefs, render, actions } = App;

  const num = (n) => App.NF[0].format(n);
  const FOE = new Map(SS.enemies.FOES.map((f) => [f.id, f]));
  const BOOK = new Map(J.BOOK.map((e) => [e.id, e]));
  const BOOK_KEY = new Map(J.BOOK.map((e) => [e.key, e]));
  const areaName = (a) => (a && CO.AREAS[a] ? pick(CO.AREAS[a]) : '');
  const itemName = (id) => pick(D.ITEMS.find((x) => x.id === id).name);
  const lower = (s) => String(s || '').toLowerCase();
  const pinKey = SS.savefile.pinKey;
  // Who offers a wish in a room, as js/spots.js GIVER keys it: the room, or 'room:who' when someone
  // else than the room's giver offers it (QUEST_GIVER: Nuu in Creige's Halfway House).
  const giverOf = (quest, scene) => (SP.QUEST_GIVER && SP.QUEST_GIVER[quest]) || scene;
  /* Their mark: the one that is them in that room already when there is one (js/spots.js GIVER's
     third: Plinney, the Couriers, Creige, Mooshka at the festival, the Moss Druid, the Pinstress,
     whose wishes go on it; the wishes' audit, 21-Oct-2026: their wishes' pins and «To who asks»
     looked for a giver: mark that isn't drawn), else their own. */
  App.giverMark = (quest, scene) => { const gid = giverOf(quest, scene); return ((SP.GIVER || {})[gid] || [])[2] || 'giver:' + lower(gid); };
  /* Where a wish is taken now (js/quests.js FROM, the game's), by the quests done and taken: the
     first stage not done (a board's Pre); once a board's Pre is taken, the stage after it, offered
     in person where the Pre sends you (each Pre's «Tareas» line says to go and see who offers the
     next one, and the game completes the Pre there as that one is taken: the author's saves have
     Crow Feathers Pre complete with Crow Feathers taken; Fatal Resolve's Pre ends at the note the
     Pinstress leaves in her home, Room_Pinstress). Steel Sentinel's first part is a wish of its
     own, done before its second is offered. { quest, scene, board, mark, handoff }: handoff, a
     board's Pre taken and not yet handed on. */
  App.wishFrom = (quest, done, taken) => {
    const chain = [quest];
    while (QU.CHAIN[chain[0]] && QU.CHAIN[chain[0]].prev && !done.has(QU.CHAIN[chain[0]].prev)) chain.unshift(QU.CHAIN[chain[0]].prev);
    const handoff = chain.length > 1 && !!taken && taken.has(chain[0]) && !!(QU.FROM[chain[0]] || {}).board && !!((QU.FROM[chain[1]] || {}).npc || []).length;
    const q = handoff ? chain[1] : chain[0];
    const f = QU.FROM[q] || QU.FROM[quest] || {};
    const scene = f.board || (f.npc || [])[0] || null;
    return { quest: q, scene, board: !!f.board, handoff, mark: scene ? (f.board ? 'board:' + lower(scene) : App.giverMark(q, scene)) : null };
  };

  /* A wish this game can't have: only the other mode has it (js/collectibles.js WISHES: Queen's
     Egg, never in Steel Soul), or it's offered only before Act 3 (js/spots.js WISH_GONE:
     Pilgrim's Rest Supplies). Free mode has them all. */
  App.wishShut = (quest, own) => {
    if (!own) return false;
    const mode = (CO.WISHES[wishOf(quest)] || [])[5];
    return (!!mode && (mode === 'steel') !== !!(App.gameMeta() || {}).steel) || (own.act === 3 && (SP.WISH_GONE || []).includes('wish:' + quest));
  };

  /* ── The layers ──
     Each: its group, its name, and its mark in the legend. The pieces' kinds keep their colour
     token on the map (css, .mp-dot.is-<layer>). */
  const HEART_ICON = { CollectedHeartFlower: 'heart-bloom', CollectedHeartCoral: 'heart-coral', CollectedHeartHunter: 'heart-hunter',
    CollectedHeartClover: 'heart-clover', HasMelodyArchitect: 'melody-architect', HasMelodyLibrarian: 'melody-librarian', HasMelodyConductor: 'melody-conductor' };
  const PIECE_ICON = { flea: 'pieces/flea', 'silk-heart': 'pieces/silk-heart', needle: 'items/needle', 'old-heart': 'pieces/heart-bloom', melody: 'pieces/melody-architect' };
  const pieceIcon = (k, p) => `assets/icons/${p && HEART_ICON[p[2][1]] ? 'pieces/' + HEART_ICON[p[2][1]] : PIECE_ICON[k] || 'items/' + k}.webp`;
  const RELICS = ['bone-scroll', 'weaver-effigy', 'choral-commandment', 'rune-harp', 'psalm-cylinder', 'arcane-egg'];
  const MEMENTO_ICON = { 'Grey Memento': 'grey-memento', 'Memento Garmond': 'heros-memento', 'Memento Surface': 'surface-memento',
    'Hunter Memento': 'hunters-memento', 'Crowman Memento': 'craw-memento', 'Sprintmaster Memento': 'sprintmaster-memento', 'Memento Seth': 'guardians-memento',
    'Reelbug Memento': 'reelers-memento' };
  const SPAWN_ICON = { NAME_RHINO: 'rhinogrund', NAME_ROSARY_PILGRIM: 'covetous-pilgrim', NAME_SHELL_FOSSIL_MIMIC: 'shardillard', NAME_BLACK_THREAD_CORE: 'void-mass' };

  /* Each layer: its id, its name and its picture in the selector under the map, the game's own
     art: the thing's, its map pin, a Journal portrait, or one of the game's menu and wish icons
     (assets/map/icons/, tools/extract-map-icons.py). The breakable walls keep the site's glyph:
     the game's walls don't read that small. */
  const PIN = (n) => `assets/map/pins/${n}.webp`, ICON = (n) => `assets/map/icons/${n}.webp`, FACE = (id) => `assets/icons/journal/${id}.webp`;
  const L = (id, name, art) => ({ id, name, art });
  // A lure's mark among js/spots.js EXTRAS, by the flag that has it (hasLavaLure, HasLocketLure): its name, the game's.
  const lureAt = (flag) => SP.EXTRAS.findIndex((x) => x[2][0] === 'flag' && x[2][1] === flag);
  const PIECE_NAME = { flea: 'kind_flea', needle: 'cat_needle', 'silk-heart': 'kind_silkHeart', 'old-heart': 'kind_oldHearts', melody: 'kind_melodies' };
  const piece = (k) => L(k, () => (PIECE_NAME[k] ? t(PIECE_NAME[k]) : itemName(k)), pieceIcon(k));
  const LAYERS = [
    ...['mask-shard', 'spool-fragment', 'needle', 'tool-pouch', 'crafting-kit', 'silk-heart'].map(piece),
    // The Tools, by slot colour (the set 'tools'), and the six outside the 100%.
    L('tools-red', () => t('ct_red'), 'assets/icons/tools/straight-pin.webp'),
    L('tools-blue', () => t('ct_blue'), 'assets/icons/tools/druids-eye.webp'),
    L('tools-yellow', () => t('ct_yellow'), 'assets/icons/tools/compass.webp'),
    L('tools-other', () => t('mapToolsOut'), 'assets/icons/tools/snare-setter.webp'),
    /* The Crests and the Silk Skills in the game's lit pictures (design/109, C): the pause menu's
       Crest tab and the Silk Skill's solid inventory sprite; their line art is hairlines at 28 px,
       barely changed when off. */
    L('crests', () => t('cat_crests'), ICON('hornet_inv_pane_icons_0001_crest')),
    L('skills', () => t('cat_skills'), 'assets/icons/skills-inv/silkspear.webp'),
    // The abilities: the seven of the 100% (js/completion.js ARTS) and the four outside it.
    L('arts', () => t('mapArtsIn'), 'assets/icons/arts/swift-step.webp'),
    L('arts-other', () => t('mapToolsOut'), 'assets/icons/arts/drifters-cloak.webp'),
    ...['memory-locket', 'craftmetal', 'pale-oil', 'flea', 'old-heart', 'melody'].map(piece),
    L('everbloom', () => t('cat_items'), 'assets/icons/items/everbloom.webp'),
    L('bench', () => t('mapPlace_bench1'), PIN('pin_bench')),
    L('bellway', () => t('mapPlace_bellway'), PIN('pin_stag_station')),
    L('ventrica', () => t('mapPlace_ventrica'), PIN('pin_tube_station')),
    L('caravan', () => t('mapLayer_caravan'), PIN('pin_flea')),   // the game's map key has it apart (KEY_CARAVAN)
    L('seaswimmer', () => t('mapPlace_seaswimmer'), PIN('pin_sub')),   // the Seaswimmer's stops (Sea of Sorrow)
    L('bellshrine', () => t('mapLayer_bells'), PIN('quest_map_icon_grand_gate_final')),
    L('shop', () => t('mapLayer_shops'), PIN('pin_shop')),
    L('lift', () => t('mapLayer_lifts'), null),   // the glyph
    L('lever', () => t('mapLayer_levers'), ICON('_0005_core_lever_02')),
    L('gate', () => t('mapLayer_gates'), null),   // the glyph
    L('lock', () => t('mapLayer_locks'), null),   // the glyph
    L('key', () => t('mapLayer_keys'), ICON('i_token_of_faith')),
    L('shortcut', () => t('mapLayer_shortcuts'), null),   // the glyph
    L('silkwall', () => t('mapLayer_silkwalls'), null),   // the glyph
    L('gauntlet', () => t('ftModeGauntlets'), null),   // the first gauntlet's champion (legendArt)
    L('boss', () => t('mapLayer_boss'), FACE('lace')),
    L('void-mass', () => t('mapExtra_voidMass'), FACE('void-mass')),
    L('shakra', () => t('mapLayer_shakra'), FACE('shakra')),
    L('wishwall', () => t('mapLayer_wishwall1'), ICON('hornet_inv_pane_icons_0002_wish')),
    L('giver', () => t('mapLayer_givers'), ICON('quest_icon_large__0008_gather')),
    L('person', () => t('mapLayer_people'), ICON('quest_icon_large_0006_herald')),
    L('npc', () => t('mapLayer_npc'), 'assets/map/people/bellhart-greeter.webp'),
    ...RELICS.map((k) => L(k, () => t('mapExtra_' + k), `assets/icons/extras/${k}.webp`)),
    L('mossberry', () => t('mapExtra_mossberry'), 'assets/icons/extras/mossberry.webp'),
    L('silkeater', () => t('mapExtra_silkeater'), 'assets/icons/extras/silkeater.webp'),
    L('memento', () => t('mapExtra_memento'), 'assets/icons/extras/grey-memento.webp'),
    L('bellhome', () => t('mapExtra_bellhome'), PIN('pin_bench_bell')),
    // The area maps (the inventory's rolled map), and the rosaries and shell shards lying in a room.
    L('map', () => t('mapExtra_map'), ICON('i_map')),
    /* Inside their set the strings and bundles take the game's item for them (`legend`), the set
       having the currency's name; a mark's card and the search keep the currency's. */
    { ...L('rosaries', () => t('mapExtra_rosaries'), 'assets/icons/items/rosary-string.webp'), legend: () => t('mapLayer_strings') },
    { ...L('shards', () => t('mapExtra_shards'), 'assets/icons/items/shard-bundle.webp'), legend: () => t('mapLayer_bundles') },
    L('keyitem', () => t('mapExtra_keyitems'), ICON('cog_heart_pieces')),
    L('silk-cocoon', () => t('mapExtra_cocoons'), ICON('silk_grub_small_cocoon')),
    L('eva', () => t('mapExtra_eva', { npc: pick(HW.NPCS.eva) }), 'assets/crests/hunter-3.webp'),
    L('rosary-cache', () => t('mapExtra_rosary'), 'assets/icons/extras/rosary-cache.webp'),
    L('shard-cache', () => t('mapExtra_shard'), 'assets/icons/extras/shard-cache.webp'),
    L('wall', () => t('mapExtra_wall'), null),   // the glyph
    L('bead', () => t('mapExtra_beads'), 'assets/icons/extras/rosary-bead.webp'),
    L('masked', () => t('mapExtra_hidden'), null),   // the glyph
    /* Sea of Sorrow's fishing, each species at its best water, and what isn't a species, once each (js/app-reelbugs.js reelMarks):
       the species by the lure they bite (design/03-redesign.md, step 6o), a layer each in the set Reelbugs, each named
       there by its lure (`legend`) and elsewhere (a search's line) as Reelbugs. */
    ...[['base', () => t('lureBase'), 'assets/map/icons/t_cast_reel_lure_basic.webp'], ['lava', () => pick(SP.EXTRAS[lureAt('hasLavaLure')][4]), 'assets/map/icons/t_cast_reel_lure_lava.webp'],
      ['lifeblood', () => pick(SP.EXTRAS[lureAt('HasLocketLure')][4]), 'assets/map/icons/t_cast_reel_lure_locket.webp']].map(([k, name, art]) => ({ ...L('reel-' + k, () => t('navReelbugs'), art), legend: name })),
    L('reelonce', () => t('rbOther'), 'assets/icons/items/pristine-core.webp'),
    L('cocoon', () => t('mapLayer_cocoon'), PIN('shade_pin')),
    L('journal', () => t('mapLayer_journal'), ICON('hornet_inv_pane_icons_0003_journal')),
    // The wishes and the main objectives (js/spots.js TASKS): a wish's emblem, a thing it asks for,
    // the map's own objective pin.
    L('wspot', () => t('mapLayer_wspots'), ICON('qi_wayfarer')),
    L('qitem', () => t('mapLayer_qitems'), ICON('_0007_shell_flower_purple_icon')),
    L('goal', () => t('mapLayer_goals'), PIN('quest_map_icon_citadel_seeker')),
    // What your wishes taken still ask for (inProgress): the things, and the hunts' best rooms.
    L('doing', () => t('mapLayer_doing'), 'assets/icons/wishes/hunt.webp'),
  ];
  const LAYER = new Map(LAYERS.map((l) => [l.id, l]));
  const REEL_LAYERS = ['reel-base', 'reel-lava', 'reel-lifeblood'];
  /* The sets: one switch in the selector for several layers, its caret opening them one by one
     (the sibling's, design/24 there). */
  const SETS = { relics: { name: () => t('mapSet_relics'), art: 'assets/icons/extras/bone-scroll.webp', layers: RELICS },
    tools: { name: () => t('cat_tools'), art: 'assets/icons/tools/straight-pin.webp', layers: ['tools-red', 'tools-blue', 'tools-yellow', 'tools-other'] },
    // The two currencies, each with its caches (and the rosaries' loose beads).
    coin: { name: () => t('mapExtra_rosaries'), art: 'assets/icons/items/rosary-string.webp', layers: ['rosaries', 'rosary-cache', 'bead'] },
    shard: { name: () => t('mapExtra_shards'), art: 'assets/icons/items/shard-bundle.webp', layers: ['shards', 'shard-cache'] },
    abilities: { name: () => t('cat_arts'), art: 'assets/icons/arts/swift-step.webp', layers: ['arts', 'arts-other'] },
    // The reelbugs, by the lure they bite (step 6o, 4 A).
    reelbug: { name: () => t('navReelbugs'), art: 'assets/icons/tools/linecaster.webp', layers: REEL_LAYERS } };
  /* The selector's groups, in this order (design/03-redesign.md, step 6, the groups and the
     switches' contents, and the legend's groups: Albert's choices); what counts for the 100% in the
     first two and the Everbloom. Eva's rewards are the Crest pane's; Places is the game's map key
     (KEY_BENCH, KEY_BELLWAY, KEY_TUBE, KEY_CARAVAN, KEY_SHOP) and your cocoon; Shakra, with no pin
     in the game and following the save from spot to spot, is among the people; the Bellshrines,
     the Grand Gate objective's steps on its own pin, a task; a lift, gone once called, a passage;
     the small silk cocoons, struck for a little silk, a secret. The layers kept their ids when
     they moved, so a stored list of switches (prefs.mapLayers) reads as it did. */
  const GROUPS = [
    ['upgrades', ['mask-shard', 'spool-fragment', 'silk-heart', 'needle', 'tool-pouch', 'crafting-kit', 'abilities']],
    ['crest', ['tools', 'crests', 'eva', 'skills']],   // PANE_TOOLS
    ['extras', ['memory-locket', 'flea', 'old-heart', 'melody', 'everbloom', 'relics', 'memento', 'bellhome', 'reelbug']],
    ['items', ['craftmetal', 'pale-oil', 'mossberry', 'silkeater', 'map', 'keyitem', 'coin', 'shard', 'reelonce']],
    ['places', ['bench', 'bellway', 'ventrica', 'seaswimmer', 'caravan', 'shop', 'cocoon']],
    ['passage', ['lever', 'gate', 'lock', 'key', 'shortcut', 'silkwall', 'lift']],   // design/03-redesign.md, step 6, Passages
    ['fights', ['gauntlet', 'boss', 'void-mass', 'journal']],
    ['people', ['shakra', 'person', 'npc']],
    // The game's Tasks (PANE_QUESTS): the wishes and the main objectives (design/03-redesign.md, step 6).
    ['quests', ['wishwall', 'giver', 'doing', 'qitem', 'wspot', 'goal', 'bellshrine']],
    ['secrets', ['wall', 'masked', 'silk-cocoon']],
  ];
  // A group's switches as the legend shows them: without a save, none of the layers only a save has.
  const shownIds = (ids, own) => (own ? ids : ids.filter((k) => !saveOnly(k)));
  const layersOf = (ids) => ids.flatMap((k) => (SETS[k] ? SETS[k].layers : [k]));
  const GROUP_OF = new Map(GROUPS.flatMap(([g, ids]) => layersOf(ids).map((k) => [k, g])));
  const groupName = (g) => t('mapGroup_' + g);
  // The layers that count for the 100% ("Only the 100%"): the ten categories of js/completion.js.
  const HUNDRED = ['mask-shard', 'spool-fragment', 'silk-heart', 'needle', 'tool-pouch', 'crafting-kit', 'arts', 'tools-red', 'tools-blue',
    'tools-yellow', 'crests', 'skills', 'everbloom'];
  /* On at first: the whole 100%, the abilities outside it, what leads to it (Memory Lockets, Lost
     Fleas, Old Hearts, Melodies, Craftmetal, Pale Oil), the stations (the Seaswimmer's stops among
     them), the Flea Caravan, the gauntlets and bosses, your cocoon and what your wishes ask for. */
  const FIRST_ON = [...HUNDRED, 'arts-other', 'memory-locket', 'flea', 'old-heart', 'melody', 'craftmetal', 'pale-oil', 'bellway', 'ventrica', 'seaswimmer', 'caravan', 'gauntlet', 'boss', 'cocoon', 'doing'];
  // So many they'd hide the map: drawn only close up; from afar, a count per room.
  const FINE = new Set(['rosary-cache', 'shard-cache', 'wall', 'bead', 'masked']);
  // The layers that only a save can say anything about.
  const OWN_ONLY = new Set(['cocoon', 'journal', 'doing']);
  // Of those, the ones Free mode hasn't: its Journal is its marks (js/app-journal.js App.journalNow).
  const saveOnly = (k) => OWN_ONLY.has(k) && k !== 'journal';
  /* Passages: the extras that open a way (js/spots.js EXTRAS, from the game's scenes), each drawn
     as its layer's: the mark's name, and the game's art where it reads at a mark's size, else the
     glyph (design/03-redesign.md, step 6). A pressure plate goes among the levers; a one-way wall the completionist
     lists among the breakable walls goes among the shortcuts. A Void Mass's core has its own layer. */
  const DOOR = { lever: { name: 'mapLever', art: '_0005_core_lever_02' }, gate: { name: 'mapGate' }, lock: { name: 'mapLock' },
    shortcut: { name: 'mapShortcut' }, silkwall: { name: 'mapSilkwall' } };
  const ONE_WAY = /^One Way|Shortcut/;
  const layerOf = (x) => (x[0] === 'plate' ? 'lever' : x[0] === 'wall' && ONE_WAY.test(x[2][2]) ? 'shortcut'
    : x[0] === 'spawn' && x[4] && x[4].key === 'NAME_BLACK_THREAD_CORE' ? 'void-mass' : x[0]);
  // The doors a key opens that the save keeps (a 'lock' extra), by scene → the key (js/quests.js LOCKS).
  const LOCK_AT = new Map();
  for (const x of SP.EXTRAS) {
    if (x[0] !== 'lock') continue;
    const k = (x[5] && x[5].lockKey) || Object.keys(QU.LOCKS).find((key) => QU.LOCKS[key].some((s) => lower(s) === lower(x[3])));
    if (k) LOCK_AT.set(lower(x[3]), k);
  }
  /* Eva's rewards (js/spots.js EXTRAS 'eva'): the Hunter Crest at its evolution, or the Vesticrest's
     slot in its colour (the Crest pane's own slot frame). */
  const evaArt = (r) => (/^hunter-/.test(r) ? `assets/crests/${r}.webp` : (SS.crestFrames || {})[r.slice(5)] || null);
  const evaName = (r) => (/^hunter-/.test(r) ? t('mapEvaHunter', { crest: pick(D.CRESTS.find((c) => c.id === 'hunter').name), n: r.slice(7) })
    : t(r === 'vest-yellow' ? 'mapEvaYellow' : 'mapEvaBlue', { vest: pick(D.VESTICREST.name) }));
  // The Ventrica stations by their scene: each is named as the game names it (TUBE_NAME_*), «Ventrica» under it.
  const TUBE = { arborium_tube: 'mapTube_arborium', bellway_city: 'mapTube_city', hang_06b: 'mapTube_hang', song_01b: 'mapTube_song',
    song_enclave_tube: 'mapTube_enclave', tube_hub_right: 'mapTube_hub', tube_hub_destroyed: 'mapTube_hub', under_22: 'mapTube_under' };
  // A mark's own name where its layer's is a plural.
  const ONE = { lift: 'mapLift', 'silk-cocoon': 'mapCocoon', bead: 'mapBead', masked: 'mapHidden' };
  // The Tools outside the 100% (js/collectibles.js TOOLS, none a COUNTED group's first).
  const OTHER_TOOLS = Object.keys(CO.TOOLS).filter((id) => !CO.COUNTED.some((ids) => ids[0] === id));
  /* A Tool outside the 100% found and handed over for good, not lent: the Snare Setter, lying in
     Weavenest Atla (Weave_14), which the Caretaker takes for Silk and Soul (its wish, js/quests.js). */
  const GIVEN_UP = { 'snare-setter': 'Soul Snare' };
  const SHAKRA_MAPS = SP.EXTRAS.filter((x) => x[0] === 'map' && x[5] && x[5].shop === 'shakra');
  const silkNote = () => t('mapSilkwallNote', { skill: pick(D.SKILLS.find((s) => s.id === 'silkspear').name) });
  function layersOn() {
    // The Tools were one layer before they went by colour.
    // The Void Masses were among the unique enemies (a layer gone) before they had one: on where those were.
    if (Array.isArray(prefs.mapLayers) && !prefs.mapVoidMass) {
      if (prefs.mapLayers.includes('spawn') && !prefs.mapLayers.includes('void-mass')) prefs.mapLayers = [...prefs.mapLayers, 'void-mass'];
      prefs.mapVoidMass = true;
      savePrefs();
    }
    /* The abilities were one layer of eleven before the four outside the 100% had theirs: on where it
       was. A list stored from now on (no list yet: nothing to carry) already knows. */
    if (!Array.isArray(prefs.mapLayers)) prefs.mapArtsOut = true;
    else if (!prefs.mapArtsOut) {
      if (prefs.mapLayers.includes('arts') && !prefs.mapLayers.includes('arts-other')) prefs.mapLayers = [...prefs.mapLayers, 'arts-other'];
      prefs.mapArtsOut = true;
      savePrefs();
    }
    // The Flea Caravan came after the lists stored before it: on in them once, as it is at first.
    if (!Array.isArray(prefs.mapLayers)) prefs.mapCaravan = true;
    else if (!prefs.mapCaravan) {
      if (!prefs.mapLayers.includes('caravan')) prefs.mapLayers = [...prefs.mapLayers, 'caravan'];
      prefs.mapCaravan = true;
      savePrefs();
    }
    // The Seaswimmer's stops (Sea of Sorrow, 1.1) as well: on in a stored list once, with the stations.
    if (!Array.isArray(prefs.mapLayers)) prefs.mapSeaswimmer = true;
    else if (!prefs.mapSeaswimmer) {
      if (!prefs.mapLayers.includes('seaswimmer')) prefs.mapLayers = [...prefs.mapLayers, 'seaswimmer'];
      prefs.mapSeaswimmer = true;
      savePrefs();
    }
    // The wishes in progress came after the lists stored before them: on in them once.
    if (!Array.isArray(prefs.mapLayers)) prefs.mapDoing = true;
    else if (!prefs.mapDoing) {
      if (!prefs.mapLayers.includes('doing')) prefs.mapLayers = [...prefs.mapLayers, 'doing'];
      prefs.mapDoing = true;
      savePrefs();
    }
    // The reelbugs were one layer before they went by lure (step 6o): the three where it was.
    if (Array.isArray(prefs.mapLayers)) return prefs.mapLayers.flatMap((k) => (k === 'tools' ? ['tools-red', 'tools-blue', 'tools-yellow'] : k === 'reelbug' ? REEL_LAYERS : [k])).filter((k) => LAYER.has(k));
    // The earlier switches (mapKinds, mapPlaces), kept where they said something.
    const on = new Set(FIRST_ON);
    if (Array.isArray(prefs.mapKinds)) for (const k of ['mask-shard', 'spool-fragment', 'memory-locket', 'craftmetal', 'pale-oil', 'flea']) if (!prefs.mapKinds.includes(k)) on.delete(k);
    if (Array.isArray(prefs.mapPlaces)) for (const k of ['bench', 'bellway', 'ventrica', 'gauntlet']) { if (prefs.mapPlaces.includes(k)) on.add(k); else on.delete(k); }
    return [...on];
  }

  /* The glyphs, drawn in currentColor on a 14-unit grid: the breakable walls', and what stands in
     for a portrait that isn't there. */
  const svg = (d) => `<svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const GLYPH = {
    gauntlet: svg('<path d="M2.5 2.5l9 9M11.5 2.5l-9 9"/>'),
    boss: svg('<path d="M2.5 11.5V5l2.5 2 2-4 2 4 2.5-2v6.5z"/>'),
    wall: svg('<path d="M2 3h10v8H2zM2 7h10M5 3v4M9 7v4"/>'),
    // A gate's bars, a way through a wall, three threads of silk.
    gate: svg('<path d="M3 12V3M6 12V3M9 12V3M12 12V3M2 3h11"/>'),
    shortcut: svg('<path d="M2 7h7M6.5 4L9.5 7 6.5 10M11.5 2.5v9"/>'),
    silkwall: svg('<path d="M3 2c2 3-1 7 1 10M7 2c2 3-1 7 1 10M11 2c2 3-1 7 1 10"/>'),
    // A folded map: an area's card.
    map: svg('<path d="M2 3.5l3.3-1 3.4 1.5 3.3-1v8l-3.3 1-3.4-1.5-3.3 1z"/><path d="M5.3 2.5v8M8.7 4v8"/>'),
    spawn: svg('<path d="M7 2l1.5 3.2 3.5.4-2.6 2.4.7 3.5L7 9.8 3.9 11.5l.7-3.5L2 5.6l3.5-.4z"/>'),
    // A padlock (a locked door: the Slab's key is the Key of Indolent's); a lift's cage on its cable; a room's hidden corner, dashed.
    // A fish hook: on what a water of the reelbugs' gives once.
    hook: svg('<circle cx="9.2" cy="2.2" r="1.3"/><path d="M9.2 3.6V9.2A3.1 3.1 0 0 1 3 9.2V6.6L5 8.6"/>'),
    lock: svg('<path d="M3.5 6.5h7v6h-7zM5 6.5V4.5a2 2 0 0 1 4 0v2M7 8.8v1.6"/>'),
    lift: svg('<path d="M7 1.5v3M3.5 4.5h7v8h-7zM7 7v3.5M5.5 8.5L7 7l1.5 1.5"/>'),
    masked: svg('<path d="M2 4.5V2h2.5M9.5 2H12v2.5M12 9.5V12H9.5M4.5 12H2V9.5M6 7h2"/>'),
  };

  /* ── The marks ──
     A mark with a key (data-mk) is a button: a tap opens its card. `style` places it on the map;
     without one it sits in a line (legend, lists). */
  let picked = '';   // the key of the mark whose card is open
  const tap = (key, title) => (key ? ` data-mk="${esc(key)}" role="button" tabindex="0" aria-label="${esc(title)}"` : '');
  const sel = (key) => (key && key === picked ? ' is-sel' : '');
  const attrs = (style, title, key) => `${style ? ` style="${style}"` : ''}${title ? ` title="${esc(title)}"` : ' aria-hidden="true"'}${tap(key, title)}`;
  /* Every picture at the same visible size (design/03-redesign.md, step 6, the marks' size, all A):
     its opaque box (js/mark-fit.js, tools/fit-marks.py) centred, its longest side MARK_BOX of the
     disc, shrunk just enough that no opaque pixel crosses MARK_RIM (the pale plate is r 0.47); in
     the selector, bare, ART_BOX of its square and no rim. In disc units (the disc 1 across): the
     scale (s, per pixel), where the picture's canvas goes (x, y, w, h), and for an <img> that fills
     the disc, its scale (k) and shift (dx, dy) as shares of it. null: a picture not measured. */
  const MARK_BOX = 0.8, MARK_RIM = 0.45, ART_BOX = 0.86;
  const FIT = SS.markFit || {};
  const fitKey = (src) => (src.startsWith('data:') ? 'crest:' + (Object.entries(SS.crestFrames || {}).find(([, v]) => v === src) || [''])[0] : src);
  function fitOf(src, box = MARK_BOX, rim = MARK_RIM) {
    const f = src && FIT[fitKey(src)];
    if (!f) return null;
    const [W, H, cx, cy, L, R, Lturned] = f;
    let s = box / (Lturned || L);
    if (rim) s = Math.min(s, rim / R);
    return { s, x: -cx * s, y: -cy * s, w: W * s, h: H * s, k: s * Math.max(W, H), dx: -(cx - W / 2) * s, dy: -(cy - H / 2) * s };
  }
  // An <img> that fills its disc (or the selector's square), placed by its fit (css .mp-fit).
  const n3 = (x) => +x.toFixed(3);
  function img(src, box, rim) {
    const f = fitOf(src, box, rim);
    return f ? `<img class="mp-fit" src="${src}" alt="" loading="lazy" style="--fs:${n3(f.k)};--fx:${n3(f.dx)};--fy:${n3(f.dy)}">`
      : `<img src="${src}" alt="" loading="lazy">`;
  }
  // A piece or a thing: a dark disc with a rim in its layer's colour and the game's picture.
  const dot = (layer, src, style = '', title = '', key = '', cls = '') =>
    `<i class="mp-dot is-${layer}${cls}${sel(key)}"${attrs(style, title, key)}>${img(src)}</i>`;
  // A place: the game's own map pin.
  const pin = (layer, file, style = '', title = '', key = '', cls = '') =>
    `<img class="mp-pin is-${layer}${cls}${sel(key)}" src="assets/map/pins/${file}.webp" alt=""${attrs(style, title, key)}>`;
  // A badge: a creature's Journal portrait (a gauntlet's champion, a boss), or a glyph.
  const badge = (layer, inner, style = '', title = '', key = '', cls = '') =>
    `<span class="mp-pin is-badge is-${layer}${cls}${sel(key)}"${attrs(style, title, key)}>${inner}</span>`;
  const portrait = (id) => (id ? img(`assets/icons/journal/${id}.webp`) : '');
  // A layer's (or a set's) picture in the selector: the game's art, bare.
  function legendArt(id) {
    const x = SETS[id] || LAYER.get(id);
    const src = id === 'gauntlet' ? FACE(champion(SS.gauntlets.GAUNTLETS[0])) : x.art;
    return `<span class="mp-art${id === 'needle' ? ' is-needle' : ''}">${src ? img(src, ART_BOX, 0) : GLYPH[id]}</span>`;
  }
  /* A gauntlet: its champion, the Journal's portrait of its last wave's enemy, on the badge's rim. */
  const champion = (x) => { const w = x && x.waves[x.waves.length - 1]; return w && w[0] ? w[0][0] : null; };
  // A boss's entry: its own id, its place-suffixed id's, or the entry the foe counts for (hj: the
  // Raging Conchfly is the Great Conchfly's).
  const BOOK_N = new Map(J.BOOK.map((e) => [e.n, e]));
  const bookOfFoe = (foe) => BOOK.get(foe) || BOOK.get(String(foe).replace(/-(the-cradle|far-fields|chapel-of-the-beast|weavenest-atla|coral-tower)$/, ''))
    || (FOE.get(foe) && BOOK_N.get(FOE.get(foe).hj));

  /* ── What the map holds: every mark of every layer, for a game (null: Free mode with nothing) ──
     { key, layer, scene, act, got, name, sub, draw(style, title, key, cls) } */
  /* The wish of a quest (index in CO.WISHES, or -1): the wish whose check is the quest, or an `any`
     of several (Broodfeast and Runtfeast, the Lost Fleas), or else the wish of the quest that
     follows it in the chain (QU.CHAIN prev): a «Pre» stage, Steel Sentinel's first offer. */
  const WISH_OF = new Map();
  const checksQuest = (c, quest) => c[0] === 'quest' ? c[1] === quest : (c[0] === 'any' || c[0] === 'all') && c.slice(1).some((x) => checksQuest(x, quest));
  function wishOf(quest) {
    if (WISH_OF.has(quest)) return WISH_OF.get(quest);
    let i = CO.WISHES.findIndex((w) => checksQuest(w[2], quest));
    if (i < 0) {
      const next = Object.keys(QU.CHAIN).find((q) => QU.CHAIN[q].prev === quest);
      if (next) i = wishOf(next);
    }
    WISH_OF.set(quest, i);
    return i;
  }
  const wishDone = (g, quest) => { const i = wishOf(quest); return !!g && i >= 0 && g.wishes.includes(i); };
  const complete = (g, e) => !!g && SS.completion.journalDone(e, g.journal);
  /* A person of js/people.js in a save (own): met (true, false, or null when the save has no word
     for it), gone, and where: the scenes they're in now (null: every spot, as in Free mode). A
     field the save doesn't carry (a slot kept before) says nothing. */
  const truthy = (v) => v === true || (typeof v === 'number' && v > 0);
  const HERALD = ICON('quest_icon_large_0006_herald');
  // The herald on a giver's figure, in a list or a card (css .mp-giver; on the Map, GIVER_DISC).
  const GIVER_HERALD = `<span class="mp-giver" aria-hidden="true"><img src="${HERALD}" alt="" loading="lazy"></span>`;
  const personArt = (x) => (x.art ? `assets/${x.art.startsWith('journal/') ? 'icons' : 'map'}/${x.art}.webp` : HERALD);
  function personNow(x, own) {
    const v = own && own.peopleVars;
    if (!v) return { met: null, gone: false, where: null };
    const known = (fs) => !!fs && fs.some((f) => v[f] !== undefined);
    const met = known(x.met) ? x.met.some((f) => truthy(v[f])) : null;
    const gone = !!x.gone && x.gone.some((f) => v[f] === true);
    if (x.unsure) return { met, gone, where: null, unsure: true };
    if (!x.at || !known(x.at.map((r) => r[0]))) return { met, gone, where: null };
    const hit = x.at.find(([f, val]) => v[f] === val);
    const named = new Set(x.at.map((r) => lower(r[2])));
    const where = hit ? new Set([lower(hit[2])]) : new Set(x.spots.map((s) => lower(s[0])).filter((s) => !named.has(s)));
    return { met, gone, where: where.size ? where : null };
  }
  /* Whether a spot that goes by the save (js/people.js here and HERE: Shakra's, the shops') has them now
     (js/savefile.js peopleHere); with no save, or no word of it in the slot, it's shown. */
  const hereNow = (own, id, scene) => {
    const h = own && own.peopleHere, k = id + ':' + lower(scene);
    return !h || !(k in h) || h[k] === true;
  };
  // The Journal entries whose things have a switch of their own (the Void Masses' cores).
  const OWN_SWITCH = new Set(SP.EXTRAS.filter((x) => layerOf(x) === 'void-mass').map((x) => x[4] && x[4].key).filter(Boolean));
  // A mark folded into another's card (a wish's place that is a boss's fight) → that mark's key.
  let folded = new Map();
  /* The wishes done by a boss's fight, by quest → the boss (the wiki: the Pinstress is fought for
     Fatal Resolve; the Summoned Saviour appears at the end of A Vassal Lost; the game's files: the
     corpses of Tormented Trobbio, the Second Sentinel and Lost Garmond end Pain, Anguish and
     Misery, Final Audience and Hero's Call, tools/extract-wishes.py). A place of theirs in that
     boss's own scene is the fight. */
  const WISH_FIGHT = { 'Pinstress Battle': 'pinstress', 'Steel Sentinel': 'summoned-saviour', 'Tormented Trobbio': 'tormented-trobbio',
    'Song Knight': 'second-sentinel', 'Garmond Black Threaded': 'lost-garmond' };
  /* The Journal as its own tab counts it, had of total (design/64, 1 A): every entry of this game's
     mode and version, the bosses' included, whose marks are their boss's. */
  function journalTally(own) {
    const m = App.gameMeta(), es = J.BOOK.filter((e) => SS.completion.inBook(e, m)), had = es.filter((e) => complete(own, e)).length;
    return { all: es.length, had, shown: es.length - had };
  }
  /* What the game has taken away from this game (design/03-redesign.md, step 6, the save checks, 3 A):
     a thing it swaps out when Act 3 begins, in an Act 3 game ({ act3 }), or the other arena of a pair
     once this game has fought that one ({ arena: its id }), or what was left in a memory once its boss
     falls and it closes for good (js/spots.js MEMORIES: { memory: the boss }). Only with a save, and only while the thing
     isn't had (m.lost): it's drawn with what's done, crossed, and its card says why. */
  const goneAct3 = (own) => (own && own.act === 3 ? { act3: true } : null);
  // A gauntlet the game has taken away (js/gauntlets.js gone, lost), for Progress too.
  const goneGauntlet = (x, own) => (!own ? null : own.lostGauntlets.includes(x.id) ? { person: x.person }
    : x.gone === 'act3' ? goneAct3(own) : x.gone && own.gauntlets.includes(x.gone.gauntlet) ? { arena: x.gone.gauntlet }
      : own.bosses.includes(SP.MEMORIES[lower(x.scene)]) ? { memory: SP.MEMORIES[lower(x.scene)] } : null);
  App.gauntletGone = (x, own) => !!own && !own.gauntlets.includes(x.id) && !!goneGauntlet(x, own);
  // Why it went with someone (js/spots.js EXTRAS more.person; tools/gen-spots.js PEOPLE_GONE): its words.
  const LOST_WITH = { GRINDLE: () => t('mapLostCell', { npc: pick(HW.NPCS.grindle), a: pick(CO.AREAS.SHELLWOOD), b: pick(CO.AREAS.WILDS),
    boss: pick(FOE.get('widow').name) }), GARMOND: () => t('mapLostGarmond', { a: pick(CO.AREAS.ENCLAVE) }), DAUNTILUS: () => t('mapLostShip'),
    ROSARY_THIEF: () => t('mapLostBank', { foe: pick(FOE.get('snitchfly').name) }), RISEN_LAVA: () => t('mapLostLava'),
    CHAPEL: (lost) => t('mapLostChapel', { crest: pick(D.CRESTS.find((x) => x.id === lost.crest).name) }),
    MOTTLED_SKARR: () => t('mapLostSkarr', { npc: pick(HW.NPCS['mottled-skarr']), tool: pick(D.TOOLS.find((x) => x.id === 'curveclaw').name) }) };
  // What picks among the places one thing may be in (js/spots.js TASKS alt.by) → its card's words, [shut, open].
  const ALT_BY = { shortcut: ['mapAltShortcutShut', 'mapAltShortcutOpen'] };
  // A thing's ways (js/how.js HOW), by its mark's key ('piece:<i>', 'tools:<id>'…).
  const waysOf = (key) => { const [cat, id] = key.split(':'); return (cat === 'piece' ? HW.HOW.pieces[id] : (HW.HOW[cat] || {})[id]) || []; };
  /* A thing's other room (js/spots.js ALSO), on its card: why it's there, by the one who sold it;
     a vendor's Act 3 stock (way), by who sells it, for how much, and who had it before. */
  const alsoNote = (key, way, saved) => {
    if (way) return t(saved ? 'mapAlsoSoldNow' : 'mapAlsoSoldIf', { from: pick(HW.NPCS[way.from]) });   // who sells it and the price: the card's pictures
    const w = waysOf(key).find((x) => x.kind === 'shop');
    return w ? t(saved ? 'mapAlsoNow' : 'mapAlsoIf', { npc: pick(HW.NPCS[w.vendor]) }) : '';
  };
  // What Act 3 moves (js/spots.js ALSO's way { kind: 'moved' }), on its card in its Act 3 room: why it's there.
  const movedNote = (way) => (way.foe ? t('mapMovedFoe', { foe: pick(way.foe) })
    : way.wish && QU.CHAIN[way.wish] ? t('mapMovedWish', { wish: pick(QU.CHAIN[way.wish].name) })
      // Who leaves for there (Plinney, rescued in Shellgrave), or a boss met there when its first arena was passed by (Moorwing).
      : way.npc ? t('mapMovedNpc', { npc: pick(HW.NPCS[way.npc]), area: areaName(way.from) })
        : way.skipped ? t('mapMovedSkipped', { area: areaName(way.skipped), n: num(way.act) }) : '');
  /* A thing with another room (js/spots.js ALSO). A Tool sold that lies there once its seller is
     gone: a save says which room it's in (savefile foundNow), and the mark is there alone. What a
     vendor sells only in Act 3 and was had elsewhere before (way { kind: 'shop' }: Grindle's, Pebb's,
     Mort's and Lumble's wares, whose rooms the game empties in Act 3): with a save, at the vendor
     while the game is in Act 3 and hasn't it, where it was before otherwise. What Act 3 moves to
     another room (way { kind: 'moved' }: Mossberry no. 3, the Memory Locket of «Volatile
     Flintbeetles»; Plinney and his Needle upgrades in Shellgrave, Moorwing at the Greymoor Bellway):
     with a save, there while the save says so (foundNow: not had yet, or had there), in its first
     room otherwise. With none (Free mode too, or a slot kept before
     it said), both, one thing (chk), the other's card saying when it's there. */
  function withAlso(add, mark, own) {
    // One of several places, a variant each (VARIANTS, below).
    const vars = (SP.VARIANTS || {})[mark.key];
    if (vars) { variantMarks(add, mark, vars, own); return; }
    // At the place a value of the save names (js/spots.js PLACES: the Flea Brew at the caravan's stop, the Bell Eater at its Bellway).
    const places = (SP.PLACES || {})[mark.key];
    if (places) { placeMarks(add, mark, places, own); return; }
    const also = (SP.ALSO || {})[mark.key];
    if (!also) { add(mark); return; }
    const [scene, , way] = also, shop = !!way && way.kind === 'shop', moved = !!way && way.kind === 'moved';
    const key = mark.key + ':' + (shop ? way.vendor : 'found'), xy = SP.XY[key];
    // There from the Act its seller dies in (js/how.js, its 'found' way's), or the vendor's, or Act 3; in that room's area.
    const from = way || waysOf(mark.key).find((x) => x.kind === 'found') || {};
    const there = { scene, at: xy && { x: xy[0], y: xy[1] }, area: R.areaOf(scene) || mark.area, act: from.act || mark.act,
      note: moved ? movedNote(way) : alsoNote(mark.key, shop ? way : null, !!own), alsoWay: shop ? way : undefined };
    if (own && shop) { add(own.act >= way.act && !mark.got ? { ...mark, ...there } : mark); return; }
    if (own && own.foundRead) { add(own.foundNow.includes(mark.key) ? { ...mark, ...there } : mark); return; }
    add(mark);
    add({ ...mark, ...there, key, chk: mark.chk || mark.key });
  }
  /* A thing at the place a value of the save names (js/spots.js PLACES): with a save that says
     (savefile placesNow), there alone while not had, its own room otherwise; with none, its own
     room, and the other places too when they're a guide's (guide: the Flea Brew's three stops, not
     the Bell Eater's twelve Bellways). One thing (chk), each place's card saying the game has it there. */
  function placeMarks(add, mark, places, own) {
    const now = own && own.placesRead && !mark.got ? places.at.findIndex((x, i) => own.placesNow.includes(mark.key + '@' + i)) : -1;
    // Its card: how it's had (a Tool's way), then why it's here; the place's own Act when it has one (the caravan's later stops).
    const at = ([scene, , act]) => { const key = mark.key + ':' + lower(scene), xy = SP.XY[key];
      return { ...mark, key, chk: mark.key, scene, at: xy && { x: xy[0], y: xy[1] }, area: R.areaOf(scene) || mark.area, act: act || mark.act,
        noteAfter: t((own ? 'mapPlaceNow_' : 'mapPlaceIf_') + places.why) }; };
    if (now >= 0) { add(at(places.at[now])); return; }
    add(mark);
    if (!(own && own.placesRead) && places.guide) places.at.forEach((p) => add(at(p)));
  }
  /* A Tool had at one of several places, a variant each (js/spots.js VARIANTS: the Silkshot's three
     repairs of the Ruined Tool, design/99, all A). With a save that has repaired it, only the place
     of the one it holds, had (savefile silkshot); with none yet, every place, one thing (chk), the
     one the game has closed crossed (savefile left: the Twelfth Architect gone); Free mode, every
     place. Each with its variant's picture and name, its card that place's way. */
  const variantName = (id, v) => pick(((D.TOOLS.find((x) => x.id === id) || {}).attacks || []).find((a) => a.id === v).name);
  // A vendor the game has taken away for good, as the save says (savefile left; js/spots.js LEFT).
  const vendorGone = (own, v) => !!own && own.leftRead && own.left.includes(v);
  const trapOf = (id) => HW.TRAPS.find((x) => x.variants && x.thing[1] === id);
  // Where a variant is had, in a few words: who repairs it, or the rune in its area.
  const variantPlace = (id, i, scene) => {
    const w = (trapOf(id).variants[i] || {}).way || {};
    return w.kind === 'shop' ? pick(HW.NPCS[w.vendor]) : t('mapShotRune', { area: areaName(R.areaOf(scene)) });
  };
  function variantMarks(add, mark, vars, own) {
    const id = mark.key.slice(6), held = own ? own.silkshot : '', trap = trapOf(id);
    const home = (R.roomOf(SP.AT.tools[id]) || {}).scene;
    vars.at.forEach(([v, , scene, act], i) => {
      if (held && held !== v) return;
      const key = R.roomOf(scene).scene === home ? mark.key : mark.key + ':' + v, xy = SP.XY[key], way = trap.variants[i].way;
      const lost = !held && way.vendor && vendorGone(own, way.vendor) ? { left: way.vendor } : null;
      const art = SS.engine.toolArt(id, { silkshot: v }).art;
      add({ ...mark, key, chk: mark.key, scene, at: xy && { x: xy[0], y: xy[1] }, area: R.areaOf(scene), act: act || mark.act, got: own ? held === v : mark.got, lost,
        sub: variantName(id, v), howWays: [way], noteAfter: t('mapShotFirst'),
        draw: (s, ti, k, c) => dot('tools', `assets/icons/tools/${art}.webp`, s, ti, k, c) });
    });
  }
  /* How an extra is had, on its card (design/00-study.md, 21 Oct: D16; js/spots.js EXTRAS more), when
     no picture says it (cardHtml draws who sells it, the fight that drops it, the gauntlet it's the
     reward of; its Needs the wishes first and what else the shop waits for): the person who gives
     it, the challenge that awards it, the speed run, the way through the chapel, where to strike one
     hanging out of sight from (tools/gen-spots.js HIGH). */
  const howExtra = (h) => (h.kind === 'boss' || h.kind === 'reelbugs' ? '' : h.kind === 'npc' ? t('howGift', { npc: pick(h.who) })
    : h.kind === 'challenge' ? t('howChallenge', { npc: pick(h.who) }) : h.kind === 'speed' ? t('mapSpeedPrize')
      : h.kind === 'chapel' ? t('mapThroughChapel', { place: pick(h.place), wish: pick(QU.CHAIN[h.wish].name) })
        : h.kind === 'high' ? t('mapHighUp') : '');
  // Nothing left to do with a mark: had, or taken away.
  const closed = (m, g) => !!g && (m.got || !!m.lost);
  function things(g, own) {
    const out = [];
    /* A mark at a vendor the game moves within the room in Act 3 (js/spots.js XY key + ':act3':
       Jubilana's Songclave stall, her shop and what she sells there) is at their Act 3 point in a
       game in Act 3, with them, not where they stood before. */
    const add = (m) => {
      if (m.got || !own) m.lost = null;
      else if (!m.lost && m.scene && m.layer !== 'npc') { const by = SP.MEMORIES[lower(m.scene)]; if (by && own.bosses.includes(by)) m.lost = { memory: by }; }
      const xy3 = own && own.act === 3 && !m.at && SP.XY[m.key + ':act3'];
      if (xy3) m.at = { x: xy3[0], y: xy3[1] };
      if (m.scene && R.roomOf(m.scene)) out.push(m);
    };
    // The 100%.
    CO.PIECES.forEach((p, i) => {
      const scene = SP.AT.pieces[i];
      // A Needle upgrade by the Needle it gives (check: ['min', 'nailUpgrades', level]).
      const needle = p[0] === 'needle' && p[2][0] === 'min' ? D.NEEDLES[p[2][2]] : null;
      withAlso(add, { key: 'piece:' + i, layer: p[0], scene, act: p[1], got: !!g && g.pieces.includes(i), area: p[3],
        name: p[4] ? pick(p[4]) : needle ? pick(needle.name) : LAYER.get(p[0]).name(), draw: (s, ti, k, c) => dot(p[0], pieceIcon(p[0], p), s, ti, k, c) }, own);
    });
    for (const ids of CO.COUNTED) {
      const id = ids[0], tool = D.TOOLS.find((x) => x.id === id), w = CO.WHERE.tools[id] || [];
      /* The Tool Steel Soul has instead (js/data.js replaces: the Shell Satchel for the Dead Bug's
         Purse, Crawl_01's «Tool Conditions» by permadeathMode), as Progress: in a Steel Soul game
         the mark is that one; in Free mode the other's, its card naming Steel Soul's. */
      const instead = ids.map((x) => D.TOOLS.find((y) => y.id === x)).find((x) => x && x.replaces);
      const shown = instead && own && (App.gameMeta() || {}).steel ? instead : tool;
      withAlso(add, { key: 'tools:' + id, layer: 'tools-' + tool.color, scene: SP.AT.tools[id], act: w[0], area: w[1], got: !!g && ids.some((x) => g.tools.includes(x)),
        name: pick(shown.name), noteAfter: instead && !own ? t('mapSteelInstead', { mode: t('steelSoul'), tool: pick(instead.name) }) : undefined,
        draw: (s, ti, k, c) => dot('tools', `assets/icons/tools/${shown.id}.webp`, s, ti, k, c) }, own);
    }
    /* Those outside the 100%: a Tool's upgrade, the one a wish lends and takes back (the Needle
       Phial), the one found and given up for a wish (the Snare Setter, for Silk and Soul). One
       Steel Soul has instead of another is that one's mark (above). */
    for (const id of OTHER_TOOLS) {
      const tool = D.TOOLS.find((x) => x.id === id), w = CO.WHERE.tools[id] || [], of = CO.COUNTED.find((ids) => ids.includes(id));
      if (tool.replaces) continue;
      // One a wish lent and took back, or one given up, was found: it shows found (savefile gaveBack).
      const up = GIVEN_UP[id] && QU.CHAIN[GIVEN_UP[id]];
      add({ key: 'tools:' + id, layer: 'tools-other', scene: SP.AT.tools[id], act: w[0], area: w[1], got: !!g && (g.tools.includes(id) || (!of && g.gaveBack.includes(id))),
        name: pick(tool.name), out: true, note: of ? t('mapToolUpgrade', { tool: pick(D.TOOLS.find((x) => x.id === of[0]).name) }) : up ? t('mapToolGivenUp', { wish: pick(up.name) }) : t('mapToolLent'),
        draw: (s, ti, k, c) => dot('tools', `assets/icons/tools/${id}.webp`, s, ti, k, c) });
    }
    // An ability outside the 100% (the two cloaks; js/completion.js ARTS) is in a layer of its own.
    const artOut = (cat, id) => cat === 'arts' && !SS.completion.ARTS.includes(id);
    for (const [cat, list] of [['crests', D.CRESTS], ['skills', D.SKILLS], ['arts', D.ARTS]]) {
      for (const [id, w] of Object.entries(CO.WHERE[cat])) {
        const x = list.find((y) => y.id === id), out1 = artOut(cat, id);
        add({ key: cat + ':' + id, layer: out1 ? 'arts-other' : cat, scene: SP.AT[cat][id], act: w[0], area: w[1], got: !!g && g[cat].includes(id),
          name: x ? pick(x.name) : id, out: out1 || undefined, draw: (s, ti, k, c) => dot(cat, `assets/icons/${cat}/${id}.webp`, s, ti, k, c) });
      }
    }
    // The abilities the completionist doesn't list (the two Needolin melodies), with their Act from js/spots.js.
    for (const x of D.ARTS) {
      if (CO.WHERE.arts[x.id]) continue;
      add({ key: 'arts:' + x.id, layer: 'arts-other', scene: SP.AT.arts[x.id], act: SP.AT.act['arts:' + x.id], got: !!g && g.arts.includes(x.id),
        name: pick(x.name), out: true, draw: (s, ti, k, c) => dot('arts', `assets/icons/arts/${x.id}.webp`, s, ti, k, c) });
    }
    add({ key: 'everbloom', layer: 'everbloom', scene: SP.AT.everbloom, act: (CO.WHERE.everbloom || [])[0], got: !!g && g.everbloom,
      name: t('cat_items'), draw: (s, ti, k, c) => dot('everbloom', 'assets/icons/items/everbloom.webp', s, ti, k, c) });
    // Places: the pins (a station not open, a toll not paid, the Flea Caravan not seen yet: dimmed,
    // cls ' is-off'). A bench with a seat rests on its floor, where Hornet sits (js/rooms.js
    // benchSeat; rests: layout). The caravan's is at the stop your save has it at (js/rooms.js pinsOn).
    const lit = new Set(own ? own.lit : []);
    const PIN_ART = { bench: 'pin_bench', bellway: 'pin_stag_station', ventrica: 'pin_tube_station', caravan: 'pin_flea', seaswimmer: 'pin_sub' };
    R.pinsOn(own).forEach((p) => {
      const open = !p[4] || !own || lit.has(pinKey(p));
      const tube = p[0] === 'ventrica' && TUBE[lower(p[3])];
      // A Seaswimmer stop goes by its island's name, as the Seaswimmer's travel map names it.
      const stop = p[0] === 'seaswimmer' && areaName(R.areaOf(p[3]));
      const name = stop || t(tube || (p[0] === 'bench' ? 'mapPlace_bench1' : p[0] === 'caravan' ? 'mapLayer_caravan' : 'mapPlace_' + p[0]));
      const shut = open ? '' : t(p[0] === 'caravan' ? 'mapNotMet' : p[0] === 'seaswimmer' ? 'mapNotFound' : p[0] === 'bench' && /bell_toll_machine/.test(JSON.stringify(p[4])) ? 'mapToll' : 'mapClosed');
      const seat = R.benchSeat(p);
      out.push({ key: 'pin:' + M.PINS.indexOf(p), layer: p[0], scene: p[3], at: seat || { x: p[1], y: p[2] }, rests: !!seat, got: false, off: !open, pinData: p,
        name, shut, sub: [tube ? t('mapPlace_ventrica') : stop ? t('mapPlace_seaswimmer') : '', shut].filter(Boolean).join(' · '),
        draw: (s, ti, k, c) => pin(p[0], PIN_ART[p[0]], s, ti, k, c + (open ? '' : ' is-off')) });
    });
    /* A gauntlet won by beating its boss (its check is the boss's: Lugoli's, the Coral Tower's four
       ending in Khann…) is that boss's fight: on the boss's card, not a mark of its own (Albert's
       choice, 15-Oct-2026: each thing once). */
    const bossCheck = new Map(SP.BOSSES.map(([foe, , check]) => [JSON.stringify(check), foe]));
    const fightsOf = new Map();
    for (const x of SS.gauntlets.GAUNTLETS) {
      const foe = bossCheck.get(JSON.stringify(x.done));
      if (foe) { fightsOf.set(foe, (fightsOf.get(foe) || []).concat(x)); continue; }
      add({ key: 'gaunt:' + x.id, layer: 'gauntlet', scene: x.scene, act: x.act, got: !!g && g.gauntlets.includes(x.id), lost: goneGauntlet(x, own), area: x.area, gauntlet: x,
        name: App.gauntletName(x.id), draw: (s, ti, k, c) => badge('gauntlet', portrait(champion(x)) || GLYPH.gauntlet, s, ti, k, c) });
    }
    // Steel Soul's own (the Summoned Saviour, its fight and its Journal entry) only in Steel Soul;
    // with no save, all of it, as a guide.
    const steelGame = !own || !!(App.gameMeta() || {}).steel;
    for (const [foe, scene, , act, more] of SP.BOSSES) {
      // A boss that may come back (more: the Skull Tyrant to Bone Bottom) is the foe it is (more.of).
      const of = (more && more.of) || foe, f = FOE.get(of), e = bookOfFoe(of);
      if (e && e.steel && !steelGame) continue;
      /* With a save, only while the game has it on its way (savefile coming) or once beaten, and in
         Act 3 crossed if unbeaten («No longer there»: the game no longer loads it, and clears its
         coming). A slot kept before says nothing yet: shown. */
      if (more && more.coming && own && own.comingRead && !own.coming.includes(foe) && !g.bosses.includes(foe) && !goneAct3(own)) continue;
      withAlso(add, { key: 'boss:' + foe, layer: 'boss', scene, act, got: !!g && g.bosses.includes(foe), name: f ? pick(f.name) : foe, foe: of, entry: e && e.id, gauntlets: fightsOf.get(foe),
        lost: !more || more.gone !== 'act3' ? null : more.person ? ((goneAct3(own) || (own && own.lostBosses.includes(foe))) ? { person: more.person } : null) : goneAct3(own), note: more && more.coming && !own ? t('mapBossBack', { area: areaName(R.areaOf(scene)) }) : undefined,
        draw: (s, ti, k, c) => badge('boss', portrait(e && e.id) || GLYPH.boss, s, ti, k, c) }, own);
    }
    for (const [field, scene, own] of SP.BELLS) {
      const b = own ? { name: own } : QU.BELLSHRINES.find((x) => x.field === field);
      add({ key: 'bell:' + field, layer: 'bellshrine', scene, got: !!g && g.bells.includes(field), name: t('mapBell', { area: pick(b.name) }),
        draw: (s, ti, k, c) => pin('bellshrine', 'quest_map_icon_grand_gate_final', s, ti, k, c) });
    }
    for (const [v, scenes] of Object.entries(SP.VENDORS)) {
      if (vendorGone(own, v)) continue;   // taken away for good (js/spots.js LEFT: the Twelfth Architect)
      // Shakra only where your game has her now (she moves on as Hornet does: js/people.js HERE).
      if (v === 'shakra') { scenes.forEach((scene, i) => hereNow(own, 'shakra', scene) && add({ key: 'shakra:' + i, layer: 'shakra', scene, got: false, name: pick(HW.NPCS.shakra), npc: 'shakra',
        draw: (s, ti, k, c) => badge('shakra', portrait('shakra'), s, ti, k, c) })); continue; }
      /* The others too where the game decides it (js/people.js HERE: Jubilana out scavenging or at
         the Memorium, Pebb and Mort gone in Act 3, the Mottled Skarr once killed, Frey from the
         Widow's fall), at their Act 3 point in a game in Act 3 (add, above). */
      scenes.forEach((scene, i) => hereNow(own, v, scene) && add({ key: 'shop:' + v + ':' + i, layer: 'shop', scene, got: false, name: pick(HW.NPCS[v]), npc: v,
        draw: (s, ti, k, c) => pin('shop', 'pin_shop', s, ti, k, c) }));
    }
    // Who buys or sells outside the game's shops (js/people.js TRADE): the Couriers (once both found: HERE), the Moss Druid, Creige.
    for (const x of PE.TRADE) x.spots.forEach(([scene, px, py], i) => hereNow(own, x.id, scene) && add({ key: 'shop:' + x.id + ':' + i, layer: 'shop', scene,
      at: px != null ? { x: px, y: py } : undefined, got: false, name: pick(x.name), trade: x.note, draw: (s, ti, k, c) => pin('shop', 'pin_shop', s, ti, k, c) }));
    // People: the Wishwalls and who offers a wish, each with the wishes still open there.
    const boards = new Map(), givers = new Map();
    for (const [quest, f] of Object.entries(QU.FROM)) {
      const wi = wishOf(quest);
      if (wi < 0 || App.wishShut(quest, own)) continue;
      if (f.board) { const k = lower(f.board); if (!boards.has(k)) boards.set(k, { scene: f.board, quests: [] }); boards.get(k).quests.push(quest); }
      for (const n of f.npc || []) {
        const gid = giverOf(quest, n), k = lower(gid);
        if (!givers.has(k)) givers.set(k, { scene: n, gid, quests: [] });
        givers.get(k).quests.push(quest);
      }
    }
    // A Wishwall's or a giver's Act: its first wish's (Mister Mushroom's, in an Act 2 room, offers only in Act 3).
    // With a save, its first wish's still open (Zylotol's second, Act 3's, once his first is done).
    const firstAct = (quests) => { const open = g ? quests.filter((q) => !wishDone(g, q)) : []; return Math.min(...(open.length ? open : quests).map((q) => CO.WISHES[wishOf(q)][1] || 1)); };
    // Who offers a wish only before Act 3 (js/spots.js WISH_GONE: Crull and Benjin, Bone Bottom's Wishwall): gone once it begins.
    const wishGone = (key) => ((SP.WISH_GONE || []).includes(key) ? goneAct3(own) : null);
    for (const [k, b] of boards) add({ key: 'board:' + k, layer: 'wishwall', scene: b.scene, act: firstAct(b.quests), quests: b.quests, got: !!g && b.quests.every((q) => wishDone(g, q)), lost: wishGone('board:' + k),
      name: t('mapLayer_wishwall1'), draw: (s, ti, kk, c) => badge('wishwall', img(ICON('hornet_inv_pane_icons_0002_wish')), s, ti, kk, c) });
    /* The wishes and the main objectives (js/spots.js TASKS): what a wish asks for, where a wish is
       done, the main objectives' pins. A wish only one mode has, only in that mode, and of the Steel
       Sentinel's six spots the three this game chose. A wish's and an objective's name is its quest's. */
    /* Where a wish is done that is a boss's own fight (Fatal Resolve, the Pinstress on Mount Fay; A
       Vassal Lost's end, the Summoned Saviour; Pain, Anguish and Misery, Final Audience and Hero's
       Call, WISH_FIGHT): on the boss's card, not a mark of its own (each
       thing once; design/03-redesign.md, step 6, the switches' contents, 12 A). */
    // By scene and boss: Library_13 has two (Trobbio, and Tormented Trobbio in Act 3).
    const bossAt = new Map(out.filter((m) => m.layer === 'boss').map((m) => [lower(m.scene) + '|' + m.foe, m]));
    folded = new Map();
    const stepsOf = new Map((SP.STEPS || []).flatMap((st) => st.map((j) => [j, st])));
    SP.TASKS.forEach((x, i) => {
      const [kind, quest, check, scene, art, name, mode, spot, gone, alt] = x;
      if (own && ((mode && (mode === 'steel') !== steelGame) || (spot && !own.steelSpots.includes(spot)))) return;
      /* Of the places one thing may be in (alt: a Flintbeetle's two, by the shortcut; the Bellbeast's
         twelve stations while its wish is on), only the one this game has it in; all in Free mode
         or when the slot can't say (kept before it). A wish done (alt.vanish: the Bellbeast's) has
         no pin at all, yet its marks stay in the list: it counts as had, once (layout). */
      const doneStep = (j) => !!g && (g.tasks || []).includes(j);
      const vanish = !!(alt && alt.vanish && own && (own.elsewhere || []).includes(i) && doneStep(i));
      if (alt && own && (own.elsewhere || []).includes(i) && !vanish) return;
      const boss = kind === 'wspot' && WISH_FIGHT[quest] && bossAt.get(lower(scene) + '|' + WISH_FIGHT[quest]);
      if (boss) { boss.quests = (boss.quests || []).concat(quest); folded.set('task:' + i, boss.key); return; }
      /* An objective's steps the game pins on one point (js/spots.js STEPS: D32) are one mark, the
         first step's: done once all are, named by the step this game is on, its Act the first's. */
      const steps = stepsOf.get(i);
      if (steps && steps[0] !== i) { folded.set('task:' + i, 'task:' + steps[0]); return; }
      const now = steps ? steps.find((j) => !doneStep(j)) : i;
      const w = CO.WISHES[wishOf(quest)], q = steps && now != null ? SP.TASKS[now][1] : quest;
      add({ key: 'task:' + i, layer: kind, scene, act: kind === 'goal' ? (SP.GOAL_ACT || {})[i] : w && w[1], got: steps ? steps.every(doneStep) : doneStep(i), lost: gone === 'act3' ? goneAct3(own) : null, quest: q, chk: JSON.stringify(check), alt, steps, vanish,
        name: name ? pick(name) : pick(QU.CHAIN[q].name), sub: name ? pick(QU.CHAIN[quest].name) : '',
        draw: (s, ti, k, c) => dot(kind, `assets/map/${art}.webp`, s, ti, k, c) });
    });
    // Who gives a thing of the 100%, but where they sell it: their shop is them (Jubilana in the Songclave).
    const sameRoom = (a, b) => lower((R.roomOf(a) || {}).scene || a) === lower((R.roomOf(b) || {}).scene || b);
    /* Each one their own figure, the herald small on its lower right (design/03-redesign.md, step 6,
       round 108, C): it still says «gives a thing of the 100%». With no figure (Eva), the herald. */
    const fig = (id) => (PE.GIVERS || {})[id];
    // Scrounge, who only buys the relics, goes among the shops, his key kept (js/map-fixes.js).
    for (const [id, scene] of Object.entries(SP.PEOPLE)) {
      if ((SP.VENDORS[id] || []).some((sc) => sameRoom(sc, scene))) continue;
      if (id === 'scrounge') { add({ key: 'person:' + id, layer: 'shop', scene, got: false, npc: id, name: t('mapScrounge'), draw: (s, ti, k, c) => pin('shop', 'pin_shop', s, ti, k, c) }); continue; }
      withAlso(add, { key: 'person:' + id, layer: 'person', scene, got: false, npc: id, name: pick(HW.NPCS[id]), giver: !!fig(id),
        draw: (s, ti, k, c) => badge('person', fig(id) ? img(`assets/map/${fig(id)}.webp`) + GIVER_HERALD : img(HERALD), s, ti, k, c) }, own);
    }
    /* Who offers a wish (js/spots.js GIVER), by name: on the mark that is them in that room already
       (a vendor, who gives a thing of the 100%) their wishes go on it; else a mark of its own. */
    for (const [k, b] of givers) {
      const [, who, mark] = SP.GIVER[b.gid] || [];
      const theirs = mark && out.find((x) => x.key === mark);
      if (theirs) { theirs.quests = (theirs.quests || []).concat(b.quests); continue; }
      add({ key: 'giver:' + k, layer: 'giver', scene: b.scene, act: firstAct(b.quests), quests: b.quests, got: !!g && b.quests.every((q) => wishDone(g, q)), lost: wishGone('giver:' + k),
        name: who ? pick(who) : t('mapLayer_giver1'), sub: who ? t('mapLayer_giver1') : '', draw: (s, ti, kk, c) => badge('giver', img(ICON('quest_icon_large__0008_gather')), s, ti, kk, c) });
    }
    /* Everyone else (js/people.js), each at their own point in the room: in a save, only where it
       says they are now, gone once they've left, and dimmed until you've met (personNow). */
    for (const x of PE.PEOPLE) {
      const now = personNow(x, own);
      if (now.gone) continue;
      for (const [scene, px, py] of x.spots) {
        if (now.where && !now.where.has(lower(scene))) continue;
        if (!hereNow(own, x.id, scene)) continue;
        add({ key: 'npc:' + x.id + ':' + lower(scene), layer: 'npc', scene, act: (x.act3 || []).includes(scene) ? 3 : undefined, at: px != null ? { x: px, y: py } : undefined, got: false,
          off: now.met === false, person: x, now, name: pick(x.name), draw: (s, ti, k, c) => badge('npc', img(personArt(x)), s, ti, k, c) });
      }
    }
    // Other collectibles.
    SP.EXTRAS.forEach((x, i) => {
      const [kind, act, check, scene, name] = x;
      // The maps Shakra sells aren't marks of their own: they'd sit on her, and her card lists them.
      if (kind === 'map' && x[5] && x[5].shop === 'shakra') return;
      /* What only one mode has (Coral_37's silkeater outside Steel Soul, Dust_11's wall in it): not
         in the other mode's games (design/03-redesign.md, step 6, the save checks, 4 A). */
      if (own && x[5] && x[5].mode && (x[5].mode === 'steel') !== !!(App.gameMeta() || {}).steel) return;
      /* What the game takes away with someone (more.lost: Grindle's cell door, design/89-map-leftovers, 3 A), as the
         save says (js/savefile.js lostExtras), or when Act 3 begins. */
      const lost = x[5] && x[5].lost && own && own.lostExtras.includes(i) ? { person: x[5].person, crest: x[5].crest }
        : x[5] && x[5].gone === 'act3' ? goneAct3(own) : null;
      // The other unique enemies (Rhinogrunds, Covetous Pilgrims, Shardillards) are found from their
      // Journal entry, every room they're in (App.mapBeast).
      if (kind === 'spawn' && layerOf(x) !== 'void-mass') return;
      if (DOOR[layerOf(x)]) {
        const layer = layerOf(x), d = DOOR[layer], k = kind === 'lock' && LOCK_AT.get(lower(scene));
        add({ key: 'extra:' + i, layer, scene, act, got: !!g && g.extras.includes(i), lost, chk: JSON.stringify(check),
          name: t(kind === 'plate' ? 'mapPlate' : d.name), sub: k ? t('mapLockKey', { key: pick(SP.KEYS[k]) }) : layer === 'silkwall' ? silkNote() : check[1] === 'UnlockedBaySubmersible' ? t('mapSeaLever') : '', lockKey: k || undefined,
          draw: (s, ti, kk, c) => badge(layer, d.art ? img(ICON(kind === 'plate' ? 'dock_door_bottom_pressure_plate' : d.art)) : GLYPH[layer], s, ti, kk, c) });
        return;
      }
      const layer = layerOf(x);
      /* An area map (js/spots.js EXTRAS' last field: Shakra's price, a map machine's, or found lying), a rosary or
         shell shard item lying in its room (its item). */
      const more = x[5] || {};
      const icon = kind === 'map' ? ICON('i_map') : more.item ? `assets/icons/items/${more.item}.webp` : more.icon ? ICON(more.icon)
        : kind === 'bead' ? 'assets/icons/extras/rosary-bead.webp' : kind === 'silk-cocoon' ? ICON('silk_grub_small_cocoon')
          : kind === 'eva' ? evaArt(more.reward) : kind === 'lift' || kind === 'masked' ? null
        : kind === 'memento' ? (MEMENTO_ICON[check[1]] ? `assets/icons/extras/${MEMENTO_ICON[check[1]]}.webp` : 'assets/icons/pieces/heart-bloom.webp')
        : kind === 'spawn' || kind === 'bellhome' || kind === 'wall' ? null : `assets/icons/extras/${kind}.webp`;
      const spawn = kind === 'spawn' ? BOOK_KEY.get(name && name.key) : null;
      /* What a Tool's variants are made from (js/spots.js VARIANTS item: the Ruined Tool) goes with
         that Tool (its layer, one thing with it: design/99, 1 A), its card naming the places. */
      const of = Object.entries(SP.VARIANTS || {}).find(([, v]) => v.item === i);
      if (of) {
        const tid = of[0].slice(6), tl = D.TOOLS.find((x) => x.id === tid);
        const ids = CO.COUNTED.find((x) => x[0] === tid) || [tid];
        add({ key: 'extra:' + i, layer: 'tools-' + tl.color, scene, act, got: !!g && (g.extras.includes(i) || ids.some((x) => g.tools.includes(x))), chk: of[0],
          name: pick(name), note: t('mapShotRuined', { tool: pick(tl.name) }), ruinedOf: of[0],
          draw: (s, ti, k, c) => dot(layer, icon, s, ti, k, c) });
        return;
      }
      withAlso(add, { key: 'extra:' + i, layer, scene, act, got: !!g && g.extras.includes(i), lost, chk: JSON.stringify(check),
        name: name ? pick(name) : kind === 'eva' ? evaName(more.reward) : ONE[kind] ? t(ONE[kind]) : LAYER.get(layer).name(), eva: kind === 'eva' ? more : null, melody: more.melody, more, fight: more.fight,
        note: kind === 'masked' ? t('mapHiddenNote', { n: num(check[0] === 'all' ? check.length - 1 : 1) }) : more.shop || more.vendor ? '' : more.how ? howExtra(more.how) : more.machine ? t('mapMapMachine', { price: num(more.price) }) : '',
        draw: (s, ti, k, c) => (kind === 'spawn' ? badge(layer, portrait(spawn && spawn.id) || GLYPH.spawn, s, ti, k, c)
          : kind === 'bellhome' ? pin('bellhome', 'pin_bench_bell', s, ti, k, c)
            : icon ? dot(layer, icon, s, ti, k, c) : badge(layer, GLYPH[layer] || GLYPH.wall, s, ti, k, c)) }, own);
    });
    // Your game: the cocoon, where the game's map marks it (js/rooms.js mapPoint, by where Hornet fell
    // in the scene; else its room's middle), and the Journal's entries still missing.
    /* A cocoon in a scene the map can't place (an arena off the map: the Bell Eater's, Lost Lace's)
       goes to the room that loads it (js/journal-rooms.js sceneHosts), else one its doors lead to
       (js/graph.js), at that room's middle (design/00-study.md, 21 Oct: D29). */
    if (own && own.cocoon) {
      const placed1 = !!R.roomOf(own.cocoon);
      const host = placed1 ? own.cocoon : [...((SS.sceneHosts || {})[lower(own.cocoon)] || []), ...((SS.graph || {})[own.cocoon] || [])].find((sc) => R.roomOf(sc));
      const at = placed1 && own.cocoonAt && own.cocoonAt.length === 4 ? R.mapPoint(own.cocoon, ...own.cocoonAt) : null;
      add({ key: 'cocoon', layer: 'cocoon', scene: host, at: at || undefined, got: false, name: t('mapLayer_cocoon'), sub: t('mapCocoonNote'),
        note: own.cocoonRosaries > 0 ? t('mapCocoonRosaries', { n: num(own.cocoonRosaries) }) : '',
        draw: (s, ti, k, c) => pin('cocoon', 'shade_pin', s, ti, k, c) });
    }
    /* The Journal by Act (design/00-study.md, 21 Oct: D25): each entry's room in this game's Act
       (js/spots.js JOURNAL: 1 its enemies roam there, 0 none then, or the gauntlets whose waves alone
       bring them). An entry's mark goes where it roams in this Act, else to a gauntlet not yet won
       whose waves bring it, else its first room there; it says Act 3 when no earlier room has it. */
    const JW = SP.JOURNAL || {}, J3 = new Set(SP.JOURNAL_ACT3 || []);
    const inAct = (key, scene, act3) => ((JW[key] || {})[scene] || [1, 1])[act3 ? 1 : 0];
    const wavesWon = (ids) => !!own && ids.every((id) => id && own.gauntlets.includes(id));
    /* A boss's entry is its boss mark's already (its "See in the Journal"): not again; nor an entry
       whose cores have a switch of their own (the Void Mass). The layer still counts the whole
       Journal (journalTally). */
    const bossEntries = new Set(SP.BOSSES.map(([foe]) => (bookOfFoe(foe) || {}).id).filter(Boolean));
    const jg = own || (App.freeGame ? App.freeGame() : null);   // in Free mode, its Journal's marks
    if (jg) for (const e of J.BOOK) {
      if (!SS.completion.inBook(e, App.gameMeta()) || bossEntries.has(e.id) || OWN_SWITCH.has(e.key)) continue;
      const rooms = (SS.journalRooms[e.key] || []).map(([sc]) => sc).filter((sc) => R.roomOf(sc));
      const side = (sc) => inAct(e.key, sc, (jg.act || 1) >= 3);
      const scene = rooms.find((sc) => side(sc) === 1) || rooms.find((sc) => Array.isArray(side(sc)) && !wavesWon(side(sc)))
        || rooms.find((sc) => side(sc)) || rooms[0];
      const xy = scene && scene !== rooms[0] ? SP.XY['journal:' + e.id + ':' + lower(scene)] : null;
      add({ key: 'journal:' + e.id, layer: 'journal', scene, at: xy ? { x: xy[0], y: xy[1] } : undefined, act: J3.has(e.key) ? 3 : undefined,
        got: complete(jg, e), name: pick(e.name), entry: e.id, waves: Array.isArray(side(scene)) ? side(scene) : null,
        draw: (s, ti, k, c) => badge('journal', portrait(e.id), s, ti, k, c) });
    }
    /* Every room each Journal entry's enemies are in (js/journal-rooms.js) and how many: shown only
       through a focus (App.mapBeast), never by a switch. A room this game's Act doesn't have them in,
       or only in the waves of a gauntlet won, is dimmed; its card says why (D25). */
    for (const e of J.BOOK) {
      if (own && !SS.completion.inBook(e, App.gameMeta())) continue;
      for (const [scene, n] of SS.journalRooms[e.key] || []) {
        const w = (JW[e.key] || {})[scene] || [1, 1], now = own ? w[own.act >= 3 ? 1 : 0] : null;
        const waves = own ? (Array.isArray(now) ? now : null) : [w[0], w[1]].find(Array.isArray) || null;
        add({ key: 'beast:' + e.id + ':' + lower(scene), layer: 'beast', scene, got: false, name: pick(e.name), entry: e.id, n,
          act: w[0] === 0 ? 3 : undefined, before3: w[1] === 0 && w[0] !== 0, waves, off: own ? now === 0 || (!!waves && wavesWon(waves)) : false,
          draw: (s, ti, k, c) => badge('journal', portrait(e.id), s, ti, k, c) });
      }
    }
    // The reelbugs; the other waters they bite in, close up; and each one's own waters, which show only in a focus.
    if (App.reelMarks) App.reelMarks(add, own, dot);
    return inProgress(fixed(out), g, own);
  }
  /* The wishes taken and still short (design/03-redesign.md, step 6i): what each asks for leaves the
     layer «What a wish asks for» for its own, on at first; and a hunt (js/spots.js HUNTS) gets a mark
     in its HUNT_BEST rooms with most enemies, as this Act has them, the thing it asks for and how many
     enemies are there (the rest, by the card's «Hunt»). Gone once Hornet has enough, or the wish is
     done. After the fixes, so a mark moved by hand stays where it was moved. */
  const HUNT_BEST = 5;
  const wishSlug = (q) => lower(q).replace(/ /g, '-');
  const huntAsk = (q) => QU.CHAIN[q].asks.find((a) => a.save === HUNTS[q][0]);
  function inProgress(list, g, own) {
    if (!own) return list;
    const doing = new Set((own.taken || []).filter((q) => QU.CHAIN[q] && !wishDone(g, q)));
    const lacks = (a) => ((own.carried || {})[a.save] || 0) < a.n;
    for (const m of list) {
      if (m.layer !== 'qitem' || m.got || m.lost || !doing.has(m.quest)) continue;
      const asks = (QU.CHAIN[m.quest].asks || []).filter((a) => a.kind === 'item' && a.save);
      if (!asks.length || asks.some(lacks)) m.layer = 'doing';
    }
    const beasts = new Map(list.filter((m) => m.layer === 'beast').map((m) => [m.key, m]));
    for (const q of Object.keys(HUNTS)) {
      if (!doing.has(q) || !lacks(huntAsk(q))) continue;
      const rooms = new Map();
      for (const [key, scene, n] of HUNTS[q][1]) {
        const e = J.BOOK.find((x) => x.key === key), b = e && beasts.get('beast:' + e.id + ':' + lower(scene));
        if (!b || b.off) continue;
        const r = rooms.get(lower(scene)) || { b, n: 0, foes: [] };
        r.n += n; r.foes.push([e.id, n]); rooms.set(lower(scene), r);
      }
      const best = [...rooms.values()].sort((x, y) => y.n - x.n);
      for (const r of best) r.foes.sort((x, y) => y[1] - x[1]);
      for (const { b, n, foes } of best.slice(0, HUNT_BEST)) {
        list.push({ key: 'hunt:' + wishSlug(q) + ':' + lower(b.scene), layer: 'doing', scene: b.scene, at: b.at, fix: b.fix, got: false, lost: null,
          name: pick(huntAsk(q).name), sub: pick(QU.CHAIN[q].name), quest: q, n, foes, rest: best.length > HUNT_BEST,
          draw: (s, ti, k, c) => dot('doing', `assets/map/icons/hunts/${wishSlug(q)}.webp`, s, ti, k, c) });
      }
    }
    return list;
  }
  /* js/map-fixes.js, last of all (and in the admin mode, js/app-map-admin.js, its unsaved
     changes): a mark moved where it really goes (fix), one hidden (in the admin mode kept,
     flagged). A fix whose scene isn't its mark's any more (a list regenerated in another order)
     is left alone. */
  const MF = SS.mapFixes || { FIXES: {} };
  function fixed(out) {
    const F = App.mapFixes ? App.mapFixes() : MF.FIXES, moved = F.moved || {}, hidden = F.hidden || {}, keep = !!App.admin;
    const list = [];
    for (const m of out) {
      if (OWN_ONLY.has(m.layer)) { list.push(m); continue; }
      const mv = moved[m.key];
      if (mv && mv[2] === m.scene) m.fix = { x: mv[0], y: mv[1] };
      if (hidden[m.key] === m.scene) { if (!keep) continue; m.hidden = true; }
      list.push(m);
    }
    return list;
  }
  // Where a thing of the map is, by its key, for the other screens (Progress, the Journal).
  let cache = null;
  function all() {
    const own = App.game(), from = own || (App.freeGame ? App.freeGame() : null);
    // The very game it was made from (a render's one reading, js/app-saves.js): nothing to compare.
    if (cache && from && cache.from === from && cache.lang === prefs.lang) return cache;
    const stamp = JSON.stringify([own ? [(App.gameMeta() || {}).saved, own.bench, own.pieces.length, own.extras.length, own.visited.length, own.reelGiven.length, own.reelNet.length, (own.reelOnce || []).length, own.lure]
      : from, prefs.lang]);
    if (!cache || cache.stamp !== stamp) {
      const g = own || (App.freeView ? App.freeView() : null);
      cache = { stamp, list: things(g, own), g, own };
    }
    cache.from = from; cache.lang = prefs.lang;
    return cache;
  }
  // The same marks by their keys, worked out once: Progress looks one up for every row and step.
  const byKey = () => { const c = all(); return c.by || (c.by = new Map(c.list.map((m) => [m.key, m]))); };
  App.mapHas = (key) => byKey().has(key);
  // The mark that stands for a key folded into another's card (else the key itself).
  App.mapKeyOf = (key) => (all(), folded.get(key) || key);

  /* Which marks show: the layer on, up to the Act chosen, and in a save (or Free mode's marks) not
     had yet. The pins show open or not; the Journal's and the save's own layers need a save. («What
     I can reach now» was here until 14-Oct-2026, which only 44 marks had any needs for, js/spots.js
     NEEDS; Progress says what a thing waits on.)
     The Act filter (design/03-redesign.md, step 6, the Act filter: design/98, all A): «Up to Act N»
     shows what can be had by Act N, nothing of a later one. A mark's Act is its own (its card and
     title say it) or its room's first (js/spots.js ROOM_ACT: the Citadel and what the Clawline or
     the Faydown Cloak opens are Act 2's, what only Act 3 has Act 3's), the later. Nothing is later
     than Act 3, so up to Act 3 is everything: an «All» beside it showed the same (design/112, 1 A).
     (An earlier filter, until 14-Oct-2026, showed only what first appears in an Act, and most marks
     had no Act.) */
  let doored = null;   // the scenes js/graph.js knows; one it doesn't takes its area's (js/spots.js AREA_ACT)
  function roomAct(scene) {
    const r = SP.ROOM_ACT || {}, k = lower(scene), room = lower((R.roomOf(scene) || {}).scene);
    if (r[k] || r[room]) return r[k] || r[room];
    if (!doored) doored = new Set(Object.entries(SS.graph || {}).flatMap(([a, bs]) => [a, ...bs]).map(lower));
    return doored.has(k) || doored.has(room) ? 1 : (SP.AREA_ACT || {})[R.areaOf(scene)] || 1;
  }
  const markAct = (m) => Math.max(m.act || 0, m.scene ? roomAct(m.scene) : 1);
  /* The Act shown: a pick, kept per slot (prefs.mapActPick, slot → { n, at }), while its game stays in
     the Act it was picked in (at); else the game's own Act, so a save that reaches the next Act shows
     it; Free mode, the Act its marks are in (design/144: the road's change of Act marked), as a save's,
     once anything is marked on its road or Tasks (until then everything, as the guide it was). A pick
     of 0 is the «All» there was, Act 3. */
  const actOf = (own) => { const g = own || (App.freeGame ? App.freeGame() : null); return g ? g.act || 1 : 0; };
  const roadMarked = (g) => !!g && (g.act > 1 || g.phantom || g.lastJudge || g.bellshrines.length > 0 || g.quests.length > 0 || g.wishes.length > 0);
  function actShown(own) {
    const at = actOf(own);
    const p = (prefs.mapActPick || {})[App.slotNow ? App.slotNow() : 0];
    // (A pick Free mode kept before it had an Act was at 0: a New Game's, Act 1, now.)
    if (p && (p.at === at || (!own && p.at === 0 && at === 1)) && p.n >= 0 && p.n <= 3) return p.n || 3;
    return own || roadMarked(App.freeGame ? App.freeGame() : null) ? at || 3 : 3;
  }
  function passes(m, g, own, act = actShown(own)) {
    if (saveOnly(m.layer) && !own) return false;
    return m.layer === 'cocoon' || markAct(m) <= act;
  }

  /* ── The map, in SVG in the image's own pixels (M.W × M.H): the view is its viewBox, as the
     sibling's (hallownest-calculator js/app-map.js). ── */
  const n2 = (v) => (Math.round(v * 100) / 100).toString();
  /* The map's pieces as the game draws them for this game (js/rooms.js mapView), on a canvas
     under the SVG: composed once from assets/map/pieces.webp (js/map-paint.js), with a half and a
     quarter of it, and close up from pieces-hd.webp, twice as fine; the view is drawn from the one
     nearest above what the screen needs. A window per piece let a hairline of black through where
     two pieces met. */
  const MP = SS.mapPaint;
  const SHEET_SRC = { 1: 'assets/map/pieces.webp', 2: 'assets/map/pieces-hd.webp' };
  const sheets = {};   // scale → { img (the picture, once kept), file (its bytes), wait }
  /* Calls `then` with the sheet's picture, to draw from it there and then. A sheet is big (the fine
     one 4096 × 3162), and the browser decodes an <img> in the page's own thread the first time a canvas
     draws it: a quarter of a second with nothing answering, a whole one on a phone, as the Map opened
     and just after Your game showed with a save (13-Dec-2026). Read as a file and decoded apart
     (createImageBitmap of a Blob, not of an <img>, which decodes here too) it's the same pixels, and
     the page goes on meanwhile. The coarse one stays decoded; of the fine one, 50 MB that way and
     drawn from once a game, only the file. The fine one goes at low priority: a fetch goes before the
     pictures by default, and it's 3.4 MB. Over file://, where fetch() is refused, or where any of it
     fails, the <img>. */
  let asImage = location.protocol === 'file:' || typeof createImageBitmap !== 'function' || typeof fetch !== 'function';
  function sheet(scale, then) {
    const s = sheets[scale] || (sheets[scale] = { img: null, file: null, wait: [] });
    if (s.img) { then(s.img); return; }
    s.wait.push(then);
    if (s.wait.length > 1) return;   // on its way
    const ready = (img) => { for (const f of s.wait.splice(0)) try { f(img); } catch (e) { console.error(e); } };
    const image = () => { const img = new Image(); img.onload = () => { s.img = img; ready(img); }; img.src = SHEET_SRC[scale]; };
    if (asImage) { image(); return; }
    s.file = s.file || fetch(SHEET_SRC[scale], { priority: scale === 2 ? 'low' : 'auto' }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); });
    s.file.then((file) => createImageBitmap(file)).then((img) => {
      if (scale === 1) s.img = img;
      ready(img);
      if (scale !== 1) img.close();
    }, () => { asImage = true; image(); });
  }
  let shown = null, shownKey = '', shownStamp = 0, wantFine = false;
  // The composed maps for what's shown (shownStamp `at`): the map's own pixels with its half and
  // quarter, and the fine one, made the first time the view needs it. The ones before stay until
  // these are ready.
  let coarse = { at: -1, list: [] }, fine = { at: -1, comp: null };
  const faintOf = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--map-faint')) || 0.45;
  const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /* A canvas in memory and not on the graphics card, for what takes a corner of the fine sheet (Your
     game's backdrop): on the card, the whole sheet went up to it first, 50 MB for a few rooms. */
  const memoryCanvas = (w, h) => { const c = makeCanvas(w, h); c.getContext('2d', { willReadFrequently: true }); return c; };
  function composeMap(r) {
    if (!shown) return;
    const at = shownStamp;
    if (coarse.at !== at) {
      sheet(1, (img) => {
        if (shownStamp !== at || coarse.at === at) return;   // something newer is on its way, or it's done
        coarse = { at, list: MP.levels(MP.compose(shown, img, 1, faintOf(), makeCanvas), makeCanvas) };
        paintMap();
      });
    }
    if (fine.at !== at && wantFine) {
      sheet(2, (img) => {
        if (shownStamp !== at || fine.at === at) return;
        fine = { at, comp: MP.compose(shown, img, 2, faintOf(), makeCanvas) };
        paintMap();
      });
    } else if (fine.at !== at) fine = { at: -1, comp: null };   // another game's: made again when needed
    paintMap(r);
  }
  /* While the view moves (a drag, a pinch, the wheel), the map is drawn with the plain smoothing,
     and once it has been still for SETTLE ms, again as at rest. Drawn at its finest at every
     frame, the browser made the map's mipmaps again each time: twice the GPU memory, and most of a
     frame's work on a slow device (14-Oct-2026). At rest it's the same pixels as before. */
  const SETTLE = 150;
  let movedAt = -Infinity, settle = 0;
  // `r`: the view's box, when the caller has just measured it (the canvas has the SVG's).
  function paintMap(r) {
    const { v } = nodes(), cv = v && v.querySelector('.mp-canvas');
    if (!cv || !vb) return;
    const [w, h] = canvasPixels(cv, r);
    if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const moving = performance.now() - movedAt < SETTLE;
    MP.paint(cv.getContext('2d'), [...coarse.list, fine.comp], vb, w, h, moving ? 'low' : 'high');
    if (moving) { clearTimeout(settle); settle = setTimeout(() => paintMap(), SETTLE); }
  }
  /* The canvas as many pixels as the screen has under it: as the browser measures them where it
     can (ResizeObserver's device-pixel-content-box). Rounded from its CSS size × devicePixelRatio
     it can be a pixel off at a fractional ratio (a zoomed page, a 125% screen), and the browser
     then stretches the whole map by that pixel and smooths it over. */
  let seen = null, watched = null;   // seen: { cv, w, h }, the canvas's size as last measured
  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver((es) => {
    const e = es[es.length - 1], s = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
    if (s) { seen = { cv: e.target, w: s.inlineSize, h: s.blockSize }; paintMap(); }
  }) : null;
  function canvasPixels(cv, r = cv.getBoundingClientRect()) {
    if (watch && watched !== cv) {
      watched = cv;
      watch.disconnect();
      try { watch.observe(cv, { box: 'device-pixel-content-box' }); } catch (e) { /* a browser without it */ }
    }
    const dpr = window.devicePixelRatio || 1, w = r.width * dpr, h = r.height * dpr;
    // The measure only settles the rounding: one that disagrees by more (an emulated screen) isn't taken.
    if (seen && seen.cv === cv && Math.abs(seen.w - w) <= 1 && Math.abs(seen.h - h) <= 1) return [seen.w, seen.h];
    return [Math.round(w), Math.round(h)];
  }
  /* A mark on the map, as the sibling's pins: a dark disc with a thin rim, the thing's picture
     (its own art, the game's pin, a Journal portrait) at the same visible size as every other's,
     whole inside the disc (fitOf), or the site's glyph. It keeps
     its size on screen (--k: a pin's size in the image's pixels) and sits on its point (--px,
     --py), shifted within its point's grid (--ox, --oy, in pins). The picture is the one its
     list mark has (m.draw). */
  function artOf(m) {
    const html = m.draw('', '', '', '');
    const src = /src="([^"]+)"/.exec(html);
    // The Needle is a long thin line: laid across the disc, it's seen.
    const turn = src && /items\/needle\./.test(src[1]) ? ' transform="rotate(35)"' : '';
    // Its opaque box centred and the same visible size as every other (fitOf); a picture not measured as before.
    const f = src && fitOf(src[1]);
    if (f) return `<image href="${src[1]}" x="${n3(f.x)}" y="${n3(f.y)}" width="${n3(f.w)}" height="${n3(f.h)}" preserveAspectRatio="none"${turn}/>`;
    if (turn) return `<image href="${src[1]}" x="-0.54" y="-0.54" width="1.08" height="1.08"${turn}/>`;
    if (src) return `<image href="${src[1]}" x="-0.46" y="-0.46" width="0.92" height="0.92"/>`;
    const g = /<svg[^>]*>([\s\S]*?)<\/svg>/.exec(html);
    // The glyph keeps its stroke (svg()'s attributes): without them its lines fill black.
    return g ? `<svg class="mp-glyph" x="-0.3" y="-0.3" width="0.6" height="0.6" viewBox="0 0 14 14" fill="none" stroke="currentColor"
        stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${g[1]}</svg>` : '';
  }
  /* `m.size`: a mark drawn bigger or smaller than the rest, `m.tag` a figure under it, `m.lit` its rim lit
     (a reelbug's waters, js/app-reelbugs.js); `m.others` how many more you lack there (a water's; never
     `more`, which is an extra's own data). */
  const pinSvg = (m, p, title, cls) => `<g class="mp-mk is-${m.layer}${cls}${m.lit ? ' is-lit' : ''}${focusSet && focusSet.route && focusSet.route.hold.includes(m.key) ? ' is-wait' : ''}${m.off ? ' is-off' : ''}${m.fix ? ' is-fixed' : ''}${m.hidden ? ' is-hidden' : ''}${sel(m.key)}" style="--px:${n2(p.x)}px;--py:${n2(p.y)}px;--ox:${n2(p.ox || 0)}px;--oy:${n2(p.oy || 0)}px"
        data-mk="${esc(m.key)}" role="button" tabindex="0" aria-label="${esc(title)}"><title>${esc(title)}</title>${m.size ? `<g class="mp-sized" transform="scale(${n2(m.size)})">` : ''}<circle r="0.5"/><circle class="mp-plate" r="0.47"/>${artOf(m)}${m.size ? '</g>' : ''}${m.tag ? `<text class="mp-tag" y="${n2((m.size || 1) / 2 + 0.34)}">${esc(m.tag)}</text>` : ''}${m.giver ? GIVER_DISC : m.fished ? HOOK_DISC : ''}${m.foes ? COUNT_DISC(num(m.n)) : m.others && !cls.includes(' is-had') ? COUNT_DISC('+' + num(m.others)) : ''}${cls.includes(' is-had') ? HAD_TICK : cls.includes(' is-lost') ? LOST_CROSS : ''}${routeNum(m.key) + wayName(m.key)}${ringOf(m.key)}</g>`;
  // A had mark's tick (design/77, 3 A): a small disc on its upper right, the site's tick in --good (css .mp-tick).
  // One shape in the mark's units, drawn round a point (TICK_AT); the card's seal draws it centred (design/120, 1 A).
  const TICK_AT = (x, y) => `<circle${x || y ? ` cx="${n2(x)}" cy="${n2(y)}"` : ''} r="0.22"/><path d="M${n2(x - 0.11)} ${n2(y)} L${n2(x - 0.03)} ${n2(y + 0.08)} L${n2(x + 0.12)} ${n2(y - 0.09)}"/>`;
  const TICK_SHAPE = TICK_AT(0, 0);
  /* On the mark, the same shape drawn at its upper right (TICK_AT), not moved there by a transform:
     each transform in a mark is one more piece the browser sorts out at every frame, and with every
     layer and «Show Completed» on, two thousand ticks made a phone's drag several times slower (16-Dec-2026). */
  const HAD_TICK = `<g class="mp-tick" aria-hidden="true">${TICK_AT(0.36, -0.36)}</g>`;
  /* A giver's herald (round 108, C): the tick's disc mirrored onto the lower right, so it never meets
     the tick, the cross or a cluster's count (all on the upper right), the herald inside. */
  const GIVER_DISC = `<g class="mp-giver" aria-hidden="true"><circle cx="0.36" cy="0.36" r="0.22"/><image href="${HERALD}" x="0.2" y="0.2" width="0.32" height="0.32"/></g>`;
  // What a water gives once (js/app-reelbugs.js): the same disc, the hook inside.
  const HOOK_DISC = `<g class="mp-giver is-hook" aria-hidden="true"><circle cx="0.36" cy="0.36" r="0.22"/><svg class="mp-glyph" x="0.23" y="0.23" width="0.26" height="0.26" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${GLYPH.hook.replace(/<\/?svg[^>]*>/g, '')}</svg></g>`;
  // How many enemies a hunt's room has (step 6i), how many more reelbugs you lack in a water (6j): a cluster's count, where the tick goes (neither is had).
  const COUNT_DISC = (n) => `<g class="mp-count" aria-hidden="true"><circle cx="0.36" cy="-0.36" r="0.22"/><text x="0.36" y="-0.35">${n}</text></g>`;
  // What the game took away (design/86, 1 A): the tick's disc in --muted, a cross where the tick goes.
  const LOST_CROSS = '<g class="mp-cross" aria-hidden="true"><circle cx="0.36" cy="-0.36" r="0.22"/><path d="M0.29 -0.43 L0.43 -0.29 M0.43 -0.43 L0.29 -0.29"/></g>';
  const markTitle = (m) => [m.name, m.sub, m.act ? t('saveAct', { n: m.act }) : ''].filter(Boolean).join(' · ');
  /* Each mark on its point: the pin the game draws, else where the game has the thing (js/spots.js
     XY), else its room's middle; those on one point in a grid around it. The marks the legend has
     on (`on`) and the filters let show, as { count per layer, items: [{ m, p }], fine: the caches
     and walls' counts per room, placed: key → point }. The Map screen reads it. */
  // Per layer: how many there are, how many had, how many show. REST: a resting mark's lift.
  const REST = 0.53;
  function layout(list, g, own, on) {
    const count = {}, items = [], fine = new Map(), placed = new Map(), act = actShown(own), waters = new Set();
    for (const m of list) {
      const inFocus = !!focusSet && focusSet.keys.includes(m.key);
      if (!inFocus && !passes(m, g, own, act)) continue;
      const c = count[m.layer] || (count[m.layer] = { all: 0, had: 0, shown: 0, seen: new Set() });
      // What's had: counted, and on the map only with "Show Completed" (prefs.mapHad), dimmed and ticked.
      // What the game took away goes with it, crossed (design/03-redesign.md, step 6, the save checks, 3 A).
      // In a focus, its marks whatever the filter, had and lost ones dimmed as always (the sibling's).
      const had = !!(g && m.got), lost = !had && closed(m, g), hide = !prefs.mapHad && !inFocus;
      /* Counted by thing: marks that share one save check (two places for one map, a wish's Silver
         Bells, the Bell Beast's spots) count once (design/03-redesign.md, step 6, the switches' contents).
         What the game took away isn't missing any more: out of the total too, as Progress leaves out the
         gauntlets gone (19-Dec-2026: hidden with Show Completed off, it was still counted as missing). */
      const id = m.chk || m.key, first = !lost && !m.uncounted && !c.seen.has(id);
      if (first) { c.seen.add(id); c.all++; }
      if (had) { if (first) c.had++; if (hide) continue; } else if (lost) { if (hide) continue; } else if (first) c.shown++;
      if (m.vanish) continue;   // counted as had (the Bellbeast's wish, done), but no pin
      const p = m.fix || pointOf(m);
      if (!p) continue;
      placed.set(m.key, { x: p.x, y: p.y, lift: m.rests ? REST : 0 });
      if (focusSet ? !inFocus : !on.has(m.under || m.layer)) continue;   // under: the layer whose switch shows it
      /* One mark per water of the fishing's (js/app-reelbugs.js reelMarks, `spotOf`): a species' own best
         mark takes it; a water's own mark shows only where nothing shown has taken it yet. */
      if (m.spotOf != null && !focusSet) { if (m.layer === 'reelspot' && waters.has(m.spotOf)) continue; waters.add(m.spotOf); }
      if (FINE.has(m.layer) && !had && !lost) { const k = ((R.roomOf(m.scene) || {}).scene || m.key) + '|' + m.layer; const f = fine.get(k) || { ...p, m, n: 0 }; f.n++; fine.set(k, f); }
      items.push({ m, p: { x: p.x, y: p.y }, had, lost });
    }
    arrange(items);
    // A mark that rests on a floor (a bench on its seat) has its point at its bottom: up by its
    // radius, in pins (the disc's r 0.5 and half its rim), so it sits on the floor at any zoom
    // rather than sinking into it; moved by hand (m.fix, js/app-map-admin.js), on the point it was
    // moved to.
    for (const { m, p } of items) if (m.rests) p.oy = (p.oy || 0) - REST;
    return { count, items, fine, placed };
  }
  /* Things on the same point (within SAME pixels: a room's middle, a shop's stock) are laid out
     around it in a small grid, in pins, so it keeps its shape at any zoom. */
  const SAME = 6;
  function arrange(list) {
    /* Each joins the first group made (its first thing's point) within SAME of it, else starts one:
       the groups looked for in the cells of SAME round it, not one by one (with every layer on, the
       list's walk took a phone 20 ms a render). */
    const groups = [], cells = new Map(), cellOf = (x, y) => Math.floor(x / SAME) * 65536 + Math.floor(y / SAME);
    for (const it of list) {
      const cx = Math.floor(it.p.x / SAME), cy = Math.floor(it.p.y / SAME);
      let g = null;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const x of cells.get((cx + dx) * 65536 + cy + dy) || []) {
        if ((!g || x.i < g.i) && Math.abs(x.x - it.p.x) < SAME && Math.abs(x.y - it.p.y) < SAME) g = x;
      }
      if (g) { g.list.push(it); continue; }
      g = { i: groups.length, x: it.p.x, y: it.p.y, list: [it] };
      groups.push(g);
      const c = cellOf(g.x, g.y), l = cells.get(c);
      if (l) l.push(g); else cells.set(c, [g]);
    }
    for (const g of groups) {
      const n = g.list.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
      g.list.forEach((it, i) => {
        const c = i % cols, r = Math.floor(i / cols), inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
        it.p = { x: g.x, y: g.y, ox: n < 2 ? 0 : (c - (inRow - 1) / 2) * 1.08, oy: n < 2 ? 0 : (r - (rows - 1) / 2) * 1.08 };
      });
    }
  }

  /* Each area's name at the middle of its drawn rooms, for the areas with more than three, and a
     smaller one that holds a thing of the 100% (the Songclave: its card's «For 100%», so the cards
     add up to what «Only the 100%» draws; Albert's choice, 18-Oct-2026); with the rooms it has (for
     its card). Worked out once. */
  let areaNames = null;
  function AREA_NAMES() {
    if (areaNames) return areaNames;
    const hundred = new Set([...CO.PIECES.flatMap((p, i) => (HUNDRED.includes(p[0]) ? [SP.AT.pieces[i]] : [])),
      ...CO.COUNTED.map((ids) => SP.AT.tools[ids[0]]),
      ...['crests', 'skills', 'arts'].flatMap((cat) => Object.keys(CO.WHERE[cat]).filter((id) => cat !== 'arts' || SS.completion.ARTS.includes(id)).map((id) => SP.AT[cat][id])),
      SP.AT.everbloom].filter(Boolean).map((s) => R.areaOf(s)));
    const sum = {};
    for (const [scene, r] of Object.entries(M.ROOMS)) {
      const a = R.areaOf(scene);
      if (!a || !r[2] || !CO.AREAS[a]) continue;
      const s = sum[a] || (sum[a] = [0, 0, 0, []]);
      s[0] += r[0] + r[2] / 2; s[1] += r[1] + r[3] / 2; s[2]++; s[3].push(scene);
    }
    /* The open sea's islands are named however few their rooms (The Pillars has two), each over its
       island's drawing (over: the name's foot on its top; a room's box reaches past what's drawn),
       clear of its rooms and of its Seaswimmer stop at the waterline below. */
    const ink = (id) => {
      const zone = Object.keys(M.ZONES).find((z) => M.ZONES[z].name === id), b = [Infinity, Infinity, -Infinity];
      for (const e of M.PIECES) {
        if (e.a !== zone) continue;
        for (const c of [...e.w.flat(), e.r]) if (c >= 0) { const [x, y, w] = M.CELLS[c]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x + w); }
      }
      return b;
    };
    return (areaNames = Object.entries(sum).filter(([id, s]) => s[2] > 3 || hundred.has(id) || ISLE_MAP[id])
      .map(([id, s]) => {
        if (!ISLE_MAP[id] || id === 'PHARLOOM_BAY') return { id, x: s[0] / s[2], y: s[1] / s[2], rooms: s[3] };
        const b = ink(id);
        return { id, x: (b[0] + b[2]) / 2, y: b[1] - 4, over: true, rooms: s[3] };
      }));
  }
  const mapped = (own) => new Set((own ? own.maps : []).flatMap((f) => SP.MAPS[f] || []));
  const MAPPABLE = new Set(Object.values(SP.MAPS).flat());
  /* The Bay and the islands, whose names go by their ink: each named area → its map, as the save
     keeps it (savefile MAP_FLAGS, without Has and Map). */
  const ISLE_MAP = Object.fromEntries(Object.values(M.ZONES).filter((z) => z.name && z.bool).map((z) => [z.name, z.bool.slice(3, -3)])
    .concat(M.ZONES.Pharloom_Bay && M.ZONES.Pharloom_Bay.bool ? [['PHARLOOM_BAY', M.ZONES.Pharloom_Bay.bool.slice(3, -3)]] : []));

  /* The map's own marks, for Your game's lists (js/app-home.js): a piece's disc, a gauntlet's
     badge with its champion, a wish's. */
  App.mapMark = {
    piece: (i) => { const p = CO.PIECES[i]; return p ? dot(p[0], pieceIcon(p[0], p)) : ''; },
    gauntlet: (id) => badge('gauntlet', portrait(champion(SS.gauntlets.GAUNTLETS.find((x) => x.id === id))) || GLYPH.gauntlet),
    wish: () => badge('wishwall', img(ICON('hornet_inv_pane_icons_0002_wish'))),
  };

  /* ── The area you rest in, for Your game (App.mapAreaHtml, App.mapAreaPaint) ──
     The sibling's "area map" idea (hallownest-calculator js/app-home.js, areaMapHtml), with this
     map's own drawing: the same view as the Map screen (js/rooms.js mapView, "Only what the game
     shows" included), composed by the same painter (js/map-paint.js) but cropped to the box of
     the rooms of the bench's branch of the map. Since the calm round (design/03-redesign.md, step
     3) it's the scene's backdrop, faint behind the area's name: a picture with no marks and no
     Hornet (she's on her bench in front), not a way in (the Map tab is). Since the map round
     (design/03-redesign.md, step 3, 14 Oct 2026) it fills the scene around her bench: the frame's
     shape cut from the area's box, the bench's room right under her, and never smaller than the
     map's own size (on a phone, the rooms round her rather than the whole area shrunk). */
  const AREA_BOX = new Map();
  // The branch's rooms' box in the map's pixels: [x, y, w, h], or null when it draws none (Surface).
  function branchBox(branch) {
    if (!AREA_BOX.has(branch)) {
      let b = null;
      for (const r of Object.values(M.ROOMS)) {
        if (r[4] !== branch || !r[2] || !r[3]) continue;
        b = b ? [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[0] + r[2]), Math.max(b[3], r[1] + r[3])] : [r[0], r[1], r[0] + r[2], r[1] + r[3]];
      }
      AREA_BOX.set(branch, b);
    }
    return AREA_BOX.get(branch);
  }
  /* The view of that box: moved with its branch when a rule moves it (Slab with the Cloakless
     Crest), padded, and no smaller than a few rooms so that a small area isn't blown up. */
  const AREA_MIN = [360, 220];
  function areaView(branch, view) {
    const b = branchBox(branch);
    if (!b) return null;
    let [x0, y0, x1, y1] = b;
    const z = view.zones[branch];
    if (z) { const mv = (v, c, s, d) => (v - c) * s + c + d; x0 = mv(x0, z.at[0], z.sx, z.dx); x1 = mv(x1, z.at[0], z.sx, z.dx); y0 = mv(y0, z.at[1], z.sy, z.dy); y1 = mv(y1, z.at[1], z.sy, z.dy); }
    const pad = Math.max(x1 - x0, y1 - y0) * 0.08;
    const w = Math.max(x1 - x0 + 2 * pad, AREA_MIN[0]), h = Math.max(y1 - y0 + 2 * pad, AREA_MIN[1]);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }
  let areaCtx = null;   // { view, box, at }: what the figure on screen draws, and her bench's point
  App.mapAreaHtml = (g) => {
    areaCtx = null;
    const room = R.roomOf(R.mapScene(R.sceneIn(g)));
    if (!room) return '';
    const view = R.mapView(g, { all: !prefs.mapGame });
    const box = areaView(room.area, view);
    if (!box) return '';
    const z = view.zones[room.area];
    const at = z ? [(room.x - z.at[0]) * z.sx + z.at[0] + z.dx, (room.y - z.at[1]) * z.sy + z.at[1] + z.dy] : [room.x, room.y];
    areaCtx = { area: room.area, view, box, at, key: MP.keyOf(view, 0) };
    return '<figure class="hmB-map" aria-hidden="true"><canvas class="hmB-canvas"></canvas></figure>';
  };
  /* The part of the area's box the figure shows (`r`, its box on screen): the figure's shape, as
     wide (or tall) as the area, no wider than the figure in map pixels, placed so that her bench's
     point falls under Hornet (.hm-rest), kept inside the area's box. */
  function areaCut(r) {
    const { box, at } = areaCtx, k = r.width / r.height;
    let w = box.w, h = box.w / k;
    if (h > box.h) { h = box.h; w = box.h * k; }
    if (w > r.width) { h *= r.width / w; w = r.width; }
    const her = (document.querySelector('.hm-scene .hm-rest') || document.querySelector('.hmB-canvas')).getBoundingClientRect();
    const fx = (her.left + her.width / 2 - r.left) / r.width, fy = (her.top + her.height / 2 - r.top) / r.height;
    return {
      x: Math.min(Math.max(at[0] - w * fx, box.x), box.x + box.w - w),
      y: Math.min(Math.max(at[1] - h * fy, box.y), box.y + box.h - h),
      w, h,
    };
  }
  /* Paints the figure just placed on the page (the screen is built whole each time, so this runs
     after every render): the pieces composed again only when what's shown changes, at the finer
     scale when the area is drawn larger than the map's own pixels. */
  let areaComp = null, areaCompKey = '', areaCompOf = '';
  function areaPaint() {
    const cv = document.querySelector('.hmB-canvas');
    if (!cv || !areaCtx) return;
    const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (!w || !h) return;
    const { view, key, box: area, area: of } = areaCtx, box = areaCut(r);
    // Composed for the area's box only (MP.compose's clip): another area is composed again.
    const scale = w / box.w > 1.1 ? 2 : 1, ck = key + '@' + scale + '@' + [area.x, area.y, area.w, area.h].join(',');
    const draw = () => {
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      MP.paint(cv.getContext('2d'), areaComp, box, w, h);
    };
    // The same area with another room mapped (a save that came in): the one before stays until the sheet is read.
    if (areaCompKey === ck || areaCompOf === of) draw();
    if (areaCompKey === ck) return;
    sheet(scale, (img) => {
      if (!cv.isConnected) return;
      areaComp = MP.compose(view, img, scale, faintOf(), memoryCanvas, area);
      areaCompKey = ck; areaCompOf = of;
      draw();
    });
  }
  App.mapAreaPaint = () => requestAnimationFrame(areaPaint);
  window.addEventListener('resize', () => { if (document.querySelector('.hmB-canvas')) areaPaint(); });

  /* The layers Free mode's marks can say are had (js/app-progress.js freeView: the Inventory's levels and
     counts, the Tools, Crests, Silk Skills and abilities, the Everbloom, the Mementos): in Free mode their
     count is had of total, as with a save. Bosses, gauntlets, the relics (the Inventory only counts them: no
     mark of its own says which) and the rest keep their total. */
  const FREE_HAD = new Set([...HUNDRED, 'tools-other', 'arts-other', 'memory-locket', 'craftmetal', 'pale-oil', 'flea', 'old-heart', 'melody', 'memento']);
  /* The layers whose things aren't had (a bench, a shop, a person): a count, not had of total. */
  const PLAIN = new Set(['bench', 'bellway', 'ventrica', 'seaswimmer', 'caravan', 'shop', 'shakra', 'person', 'npc', 'cocoon', 'doing']);
  const CARET = '<svg class="mp-caret" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1 L8 5 L3 9 Z" fill="currentColor"/></svg>';
  // The groups open: as left (prefs.mapOpen); at first all of them, on a phone the first two.
  /* «Your game» (the cocoon and the Journal) was a group before they went to Places and Fights: its
     fold left out of a stored choice, once, silently. */
  function openGroups() {
    const stored = prefs.mapOpen && !Array.isArray(prefs.mapOpen);
    if (stored && 'game' in prefs.mapOpen) { delete prefs.mapOpen.game; savePrefs(); }
    return stored ? Object.keys(prefs.mapOpen).filter((k) => prefs.mapOpen[k])
      : matchMedia('(max-width: 599px)').matches ? ['upgrades', 'crest'] : GROUPS.map(([g]) => g);
  }
  const inside = new Set();   // the sets whose caret is open, while the page is
  const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let finds = [], placed = new Map(), pending = '';
  // A mark's point as the data has it: the game's pin, else where the game has the thing
  // (js/spots.js XY), else its room's middle.
  function pointOf(m) {
    const own1 = (SP.XY || {})[m.key];
    const xy = m.at || (own1 && { x: own1[0], y: own1[1] });
    const room = xy ? null : R.roomOf(m.scene);
    return xy || (room && { x: room.x, y: room.y });
  }

  /* The screen drawn (`frame`, given the view, the area names, the marks and the legend): whole the
     first time and whenever anything else in it changed; else only those three, and of the marks
     only the ones whose drawing changed (each known by its HTML), the rest left as they are. Drawn
     whole, a switch of the legend with every layer on made, styled and laid out 2,500 marks anew: a
     second on a phone (16-Dec-2026). What's put into the drawn marks later (a ring, ringOn) leaves
     them to be made again; the admin's pieces (js/app-map-admin.js), the whole screen. */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function paintScreen(sec, frame, viewBox, namesHtml, parts, legendHtml) {
    const shell = frame('', '', '', '');
    const svg = sec.querySelector('.mp-svg'), mg = svg && svg.querySelector(':scope > .mp-marks'), ng = svg && svg.querySelector(':scope > .mp-names');
    const lg = sec.querySelector('.mp-legend');
    if (sec._shell !== shell || !mg || !ng || !lg || sec.querySelector('.mp-adm')) {
      sec.innerHTML = frame(viewBox, namesHtml, parts.join(''), legendHtml);
      sec._shell = shell;
      const m = sec.querySelector('.mp-svg');
      [...m.querySelector('.mp-marks').children].forEach((el, i) => { el._html = parts[i]; });
      m.querySelector('.mp-names')._html = namesHtml;
      sec.querySelector('.mp-legend')._html = legendHtml;
      return;
    }
    if (ng._html !== namesHtml) { ng.innerHTML = namesHtml; ng._html = namesHtml; svg._clutter = ''; }
    if (lg._html !== legendHtml) { lg.outerHTML = legendHtml; sec.querySelector('.mp-legend')._html = legendHtml; }
    // The marks kept, by their HTML; the rest gone, the new ones made in one go and put in order.
    const old = new Map();
    for (const el of mg.children) { const l = old.get(el._html); if (l) l.push(el); else old.set(el._html, [el]); }
    const want = parts.map((h) => { const l = old.get(h); return l && l.length ? l.shift() : null; });
    for (const l of old.values()) for (const el of l) el.remove();
    const fresh = parts.filter((h, i) => !want[i]);
    if (fresh.length) {
      const tmp = document.createElementNS(SVG_NS, 'g');
      tmp.innerHTML = fresh.join('');
      const made = tmp.children;
      let j = 0;
      want.forEach((el, i) => { if (!el) { want[i] = made[j++]; } });
      want.forEach((el, i) => { el._html = parts[i]; });
    }
    let at = mg.firstChild;
    for (const el of want) { if (el === at) at = at.nextSibling; else mg.insertBefore(el, at); }
    // Listed again (marksOf) and spread again (spread) at the next applyView, the open card drawn again (paintCard).
    svg._marks = null; svg._spread = ''; svg._drawn = null;
    const card = sec.querySelector('.mp-card-wrap');
    if (card) card.dataset.key = '';
  }
  // Full screen's button: the four corners of a frame, opening out, and closing in to leave it.
  const corners = (d) => `<svg class="ic is-lg" width="16" height="16" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const FULL_IN = corners('M1.5 4.5 V1.5 H4.5 M7.5 1.5 H10.5 V4.5 M10.5 7.5 V10.5 H7.5 M4.5 10.5 H1.5 V7.5');
  const FULL_OUT = corners('M4.5 1.5 V4.5 H1.5 M10.5 4.5 H7.5 V1.5 M7.5 10.5 V7.5 H10.5 M1.5 7.5 H4.5 V10.5');
  // The route's button (design/151, 2 A): a needle and its silk thread.
  const THREAD = '<svg class="ic" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M13.5 2.5 L5 11"/><ellipse cx="13" cy="3" rx="1.1" ry="1.8" transform="rotate(45 13 3)"/><path d="M5 11 C2 14 1.5 9 4.5 9.5 S8 14 3 14.5"/></svg>';

  App.screens.map = (sec) => {
    delete prefs.mapAct; delete prefs.mapReach;   // the two filters' choices, from before they went: gone with the next save of the prefs
    // The route worked out again for another game (a save read again, another slot, the language).
    if (focusSet && focusSet.route && focusSet.route.list !== all().list) { const gr = focusSet.route.group, r = gr ? routeOf(gr.legend ? legendGroup() : gr) : routeNow(); focusSet = r ? routeFocus(r) : null; }
    if (focusSet && focusSet.way && focusSet.way.list !== all().list) { const w = wayOf(focusSet.way.key); focusSet = w && { ...wayFocus(w), fit: false }; }
    const { list, g, own } = all();
    // «Your run» (js/app-run.js): the map as the game drew it at a moment of the run, with no marks.
    const runG = own && App.runMap ? App.runMap(own) : null, mapG = runG || own;
    const on = new Set(layersOn());
    const names = prefs.mapNames !== false;
    const lay = layout(list, g, own, on);
    placed = lay.placed;
    const { count, items, fine } = lay;
    // The Journal switch counts as the Journal does, whatever of it the layer draws (design/64, 1 A).
    const jg = own || (App.freeGame ? App.freeGame() : null);
    if (jg) count.journal = journalTally(jg);
    const marks = items.map(({ m, p, had, lost }) => pinSvg(m, p, markTitle(m), (FINE.has(m.layer) ? ' is-fine' : '') + (had ? ' is-had' : lost ? ' is-lost' : '')));
    // From afar, the caches and walls of a room one mark per layer: its picture, how many in a corner.
    const clusters = [...fine.values()].map((f) => `<g class="mp-mk mp-cluster is-${f.m.layer}" style="--px:${n2(f.x)}px;--py:${n2(f.y)}px" aria-hidden="true"><circle r="0.5"/><circle class="mp-plate" r="0.47"/>${artOf(f.m)}`
      + `${f.n > 1 ? `<g class="mp-count"><circle cx="0.36" cy="-0.36" r="0.21"/><text x="0.36" y="-0.34">${num(f.n)}</text></g>` : ''}</g>`);
    const exact = !!own && (!!prefs.mapGame || !!runG), view = R.mapView(mapG, { all: !exact }), shownPins = R.pinsOn(own);
    const bench = mapG ? R.restPoint(mapG, shownPins) : null;
    // Hornet at her bench, sitting, or standing where the game respawns her: the page's own sprite
    // (.hn), over the map at her point (placeOver).
    const hereName = esc(t(mapG && !mapG.rested ? 'mapRespawn' : 'mapBench'));
    const hornet = bench ? `<span class="mp-hornet hn${mapG.rested ? ' is-sit' : ''}" role="img" aria-label="${hereName}" title="${hereName}" data-x="${bench.x}" data-y="${bench.y}"></span>` : '';
    const bought = mapped(mapG);
    // An area whose map isn't bought: its name struck through; with only what the game shows,
    // not there, as in the game.
    const namesSvg = names ? AREA_NAMES().map((a) => {
      const unmapped = own && MAPPABLE.has(a.id) && !bought.has(a.id);
      if (unmapped && exact) return '';
      return `<text class="mp-name${a.over ? ' is-over' : ''}${unmapped ? ' is-unmapped' : ''}${sel('area:' + a.id)}"x="${n2(a.x)}" y="${n2(a.y)}" data-mk="area:${a.id}" data-rooms="${a.rooms.length}" role="button" tabindex="0"${NT}>`
        + `${unmapped ? `<title>${esc(t('mapUnmapped'))}</title>` : ''}${esc(areaName(a.id))}</text>`;
    }).join('') : '';

    /* The selector under the map (design/03-redesign.md, step 6, the selector; the sibling's
       filter): its head (title, show all · hide all and the choices), then the
       groups, each folding (prefs.mapOpen), its title its switch, with its count; each layer's
       picture its switch, in grey when off, with its count; a set's caret opens its layers. */
    const open = openGroups();
    // How many: of a layer whose things are had, had of total in a save (in Free mode, those its
    // marks can say: FREE_HAD, else all of them); of the rest (places, people), how many show. A layer complete in --good.
    const tally = (ids) => {
      // A group counts its layers but the cocoon and the wishes in progress, which aren't had; the Journal's switch
      // counts as the Journal does, had of total (design/64, 1 A).
      if (ids.length > 1) ids = ids.filter((k) => k !== 'cocoon' && k !== 'doing');
      const cs = ids.map((k) => count[k] || { all: 0, had: 0, shown: 0 });
      const sum = (f) => cs.reduce((a, c) => a + c[f], 0);
      // Free mode: had of total where its marks can say, else the total; a group only when every layer in it can.
      if (!own) return ids.every((k) => FREE_HAD.has(k)) ? [sum('had'), sum('all')] : [null, sum('all')];
      return ids.some((k) => PLAIN.has(k)) ? [null, sum('shown')] : [sum('had'), sum('all')];
    };
    const nOf = ([had, all]) => (had == null ? (all ? `<span class="mp-n"><b>${num(all)}</b></span>` : '')
      : all ? `<span class="mp-n${had === all ? ' is-full' : ''}"><b>${num(had)}</b><i>/${num(all)}</i></span>` : '');
    /* Under an Act before the last, a layer with nothing up to it is greyed, its count 0 (design/98):
       it's there, only later. */
    const actNow = actShown(own);
    const none = (ids) => actNow < 3 && ids.every((k) => !(count[k] && count[k].all));
    const chip = (id, ids, act, extra = '') => {
      const nOn = ids.filter((k) => on.has(k)).length, isOn = nOn > 0, empty = none(ids);
      const name = SETS[id] ? SETS[id].name() : (LAYER.get(id).legend || LAYER.get(id).name)();
      return `<button type="button" class="mp-kind${isOn ? '' : ' is-off'}${isOn && nOn < ids.length ? ' is-some' : ''}${empty ? ' is-empty' : ''}" data-act="${act}" data-value="${id}" aria-pressed="${isOn}">
        ${legendArt(id)}<span class="mp-kind-t"${NT}>${esc(name)}</span>${empty ? `<span class="mp-n"><b>${num(0)}</b></span>` : nOf(tally(ids))}</button>${extra}`;
    };
    const kinds = (id) => {
      if (!SETS[id]) return chip(id, [id], 'mapLayer');
      const ids = SETS[id].layers, isOpen = inside.has(id), label = t('mapSetChoose') + ': ' + SETS[id].name();
      return `<span class="mp-set">${chip(id, ids, 'mapSet', `<button type="button" class="mp-more" data-act="mapInside" data-value="${id}" aria-expanded="${isOpen}" aria-label="${esc(label)}" title="${esc(label)}">${CARET}</button>`)}</span>`
        + (isOpen ? `<div class="mp-inside" role="group" aria-label="${esc(label)}">${ids.map((k) => chip(k, [k], 'mapLayer')).join('')}</div>` : '');
    };
    const groups = GROUPS.map(([gr, ids]) => [gr, shownIds(ids, own)]).filter(([, ids]) => ids.length).map(([gr, ids]) => {
      const all = layersOf(ids), nOn = all.filter((k) => on.has(k)).length, isOpen = open.includes(gr);
      const allOn = nOn === all.length, title = groupName(gr);
      return `<section class="mp-sec${isOpen ? ' is-open' : ''}">
          <div class="mp-sec-h">
            <button type="button" class="mp-fold" data-act="mapOpen" data-value="${gr}" aria-expanded="${isOpen}" aria-label="${esc(t(isOpen ? 'mapFoldClose' : 'mapFoldOpen', { g: title }))}">${CARET}</button>
            <button type="button" class="mp-sec-sw ${allOn ? 'is-all' : nOn ? 'is-some' : 'is-none'}" role="switch" aria-checked="${allOn}" data-act="mapGroup" data-value="${gr}" title="${esc(t(allOn ? 'mapGroupHide' : 'mapGroupShow'))}">
              <span class="mp-sec-t">${esc(title)}</span>${nOf(tally(all))}</button>
          </div>
          ${isOpen ? `<div class="mp-kinds" role="group" aria-label="${esc(title)}">${ids.map(kinds).join('')}</div>` : ''}
        </section>`;
    }).join('');
    const check = (actName, pressed, label, tip = '') => `<button type="button" class="check" role="switch" aria-checked="${pressed}" data-act="${actName}"${tip ? ` title="${esc(tip)}"` : ''}>
        <span class="check-box" aria-hidden="true">${App.tick}</span><span>${esc(label)}</span></button>`;
    const legend = `<section class="mp-legend" aria-labelledby="mp-legend-t">
        <div class="mp-legend-h">
          <h3 class="mp-legend-t" id="mp-legend-t">${esc(t('mapShows'))}</h3>
          <span class="mp-all"><button type="button" class="text-btn" data-act="mapAll" data-value="1">${esc(t('mapShowAll'))}</button><button type="button" class="text-btn" data-act="mapAll" data-value="0">${esc(t('mapHideAll'))}</button><button type="button" class="text-btn" data-act="mapHundred">${esc(t('mapOnlyHundred'))}</button></span>
          <div class="mp-opts">
            <div class="mp-acts"><span class="mp-acts-t" id="mp-acts-t">${esc(t('mapActUpTo'))}</span><div class="mp-thread" role="group" aria-labelledby="mp-acts-t">${[1, 2, 3].map((n) =>
              `${n > 1 ? `<i class="mp-thread-line${n <= actNow ? ' is-in' : ''}" aria-hidden="true"></i>` : ''}<button type="button" class="${[n <= actNow ? 'is-in' : '', actOf(own) === n ? 'is-own' : ''].join(' ').trim()}" data-act="mapAct" data-value="${n}" aria-pressed="${actNow === n}"${actOf(own) === n ? ` title="${esc(t('pgHere'))}"` : ''}><i aria-hidden="true"></i>${esc(t('saveAct', { n: num(n) }))}</button>`).join('')}</div></div>
            <div class="mp-checks">${own ? check('mapGame', !exact, t('mapWhole'), t('mapWholeTip')) : ''}${check('mapNames', names, t('mapNames'))}${g ? check('mapHad', !!prefs.mapHad, t('mapHad')) : ''}</div>
          </div>
        </div>
        <div class="mp-secs">${groups}</div>
      </section>`;
    const big = !!prefs.mapBig;
    const fsTitle = esc(t(full ? 'mapFullExit' : 'mapFullScreen'));
    const routeCan = App.mapRouteCan(), routeSays = t(ofHundred() ? 'mapRoute' : 'mapRouteGo');
    const tools = `<div class="mp-tools" role="group" aria-label="${esc(t('mapZoom'))}">${own && App.runTool ? App.runTool(!!runG) : ''}
        <button type="button" data-act="mapZoom" data-value="in" aria-label="${esc(t('mapCloser'))}" title="${esc(t('mapCloser'))}">+</button>
        <button type="button" data-act="mapZoom" data-value="out" aria-label="${esc(t('mapFurther'))}" title="${esc(t('mapFurther'))}">−</button>
        <button type="button" class="mp-big" data-act="mapBig" aria-pressed="${big}" aria-label="${esc(t(big ? 'mapSmall' : 'mapFull'))}" title="${esc(t(big ? 'mapSmall' : 'mapFull'))}">${big ? '⤡' : '⤢'}</button>
        <button type="button" class="mp-full" data-act="mapFull" aria-pressed="${full}" aria-label="${esc(t('mapFullScreen'))}" title="${fsTitle}">${full ? FULL_OUT : FULL_IN}</button>${routeCan ? `
        <button type="button" class="mp-route" data-act="mapRoute" aria-pressed="${!!(focusSet && focusSet.route && !focusSet.all)}" aria-label="${esc(routeSays)}" title="${esc(routeSays)}">${THREAD}</button>` : ''}</div>`;
    const search = focusSet ? focusBar() : `<div class="mp-find"><label class="search">${App.lens}<input type="search" data-change="mapFind" placeholder="${esc(t(matchMedia('(max-width: 599px)').matches ? 'mapFindShort' : 'mapFind'))}" aria-label="${esc(t('mapFind'))}" autocomplete="off"></label>
        <ul class="mp-found" hidden></ul></div>`;
    const frame = (viewBox, namesHtml, marksHtml, legendHtml) => `<div class="mp${big ? ' is-big' : ''}${full ? ' is-full' : ''}${routeCan ? ' has-route' : ''}">${brackets}${screenHead(esc(t('navMap')))}
      <div class="mp-stage">
        <div class="mp-view">
          <canvas class="mp-canvas" aria-hidden="true"></canvas>
          <div class="mp-move"><svg class="mp-svg" viewBox="${viewBox}" role="img" aria-label="${esc(t('mapAlt'))}">
            <defs><radialGradient id="mp-plate"><stop offset="0"/><stop offset="0.6"/><stop offset="1"/></radialGradient></defs>
            <g class="mp-names">${namesHtml}</g>${focusSet && (focusSet.route || focusSet.way) ? '<g class="rt" aria-hidden="true"></g>' : ''}<g class="mp-marks">${marksHtml}</g>
          </svg>${hornet}</div>
        </div>
        ${search}${tools}
      </div>
      ${legendHtml}</div>`;
    paintScreen(sec, frame, vb ? `${vb.x} ${vb.y} ${vb.w} ${vb.h}` : `0 0 ${M.W} ${M.H}`, namesSvg, runG ? [] : [...clusters, ...marks], runG ? App.runPanel(own) : legend);
    if (App.runAfter) App.runAfter(sec, runG);
    cardCtx = { g, own };
    // The pieces: composed again only when what's shown changes.
    const viewKey = MP.keyOf(view, 0);
    if (!shown || viewKey !== shownKey) { shownKey = viewKey; shownStamp++; }
    shown = view;
    // The view as it was, once the screen shows; or the thing another screen asked for.
    requestAnimationFrame(() => {
      applyView();
      if (focusSet && focusSet.fit) { focusSet.fit = false; fitTo(focusSet.route ? focusSet.keys.slice(0, focusSet.route.next) : focusSet.keys, focusSet.route ? [focusSet.route.start].filter(Boolean) : focusSet.way ? focusSet.way.pts : []); ringOn(focusSet.i < 0 ? focusSet.keys : [focusSet.keys[0]]); tidyTags(); }
      if (pending) { const k = pending; pending = ''; focusOn(k); }
    });
  };
  // A mark centred close up, its card open and a ring pulsing on it.
  function focusOn(key) {
    const p = placed.get(key) || (key.startsWith('area:') ? AREA_NAMES().find((a) => 'area:' + a.id === key) : null);
    if (!p) return;
    // A mark of a layer drawn only close up (FINE) needs the view past that, or its card has no mark to sit on.
    const mk = all().list.find((x) => x.key === key);
    centreOn(p.x, p.y, mk && FINE.has(mk.layer) ? 4 : 3);
    // The mark isn't drawn on its point: its grid (arrange()), a bench's lift (REST) and, close up,
    // spread() move it a little. Centred again on its disc as drawn, at the same zoom (so the
    // spread stays as it is).
    const { m } = nodes(), el = m && m.querySelector(`.mp-mk[data-mk="${CSS.escape(key)}"]`);
    const r = el && el.querySelector('circle').getBoundingClientRect();
    if (r && r.width && vb) {
      const [x, y] = toMap(r.left + r.width / 2, r.top + r.height / 2);
      vb = { ...vb, x: vb.x + x - (vb.x + vb.w / 2), y: vb.y + y - (vb.y + vb.h / 2) };
      applyView();
    }
    ringOn([key]);
    pick1(key);
  }
  /* The marks you came to see (another screen's pin, a search's result, a focus's step) ring
     out three times (css .mp-arrive), a ring in each mark's own <g>, so it stays on the mark
     wherever its grid or the zoom put it; while ARRIVE_MS lasts a render carries the rings on
     where they were (the sibling's arrive, hallownest-calculator js/app-map.js). An area's
     name (not a mark) has its ring at its point, in the names' layer. */
  let arrive = null;   // { keys: Set, at }
  const ARRIVE_MS = 3600;   // the ring's three pulses (css .mp-arrive)
  const RING = '<circle class="mp-arrive" r="1.1" aria-hidden="true"';
  function ringOf(key) {
    const since = arrive ? performance.now() - arrive.at : 0;
    if (arrive && since > ARRIVE_MS) arrive = null;
    return arrive && arrive.keys.has(key) ? `${RING} style="animation-delay:${-Math.round(since)}ms"/>` : '';
  }
  function ringOn(keys) {
    arrive = { keys: new Set(keys), at: performance.now() };
    const { m } = nodes();
    if (!m) return;
    // What's changed here no longer matches its HTML: made again at the next render (paintScreen).
    for (const x of m.querySelectorAll('.mp-arrive, .mp-arrive-at')) { const p = x.parentNode.closest('.mp-mk, .mp-names'); if (p) p._html = ''; x.remove(); }
    for (const el of m.querySelectorAll('.mp-mk[data-mk]')) if (arrive.keys.has(el.dataset.mk)) { el.insertAdjacentHTML('beforeend', `${RING}/>`); el._html = ''; }
    const names = m.querySelector('.mp-names');
    for (const k of keys) {
      const a = k.startsWith('area:') && names && AREA_NAMES().find((x) => 'area:' + x.id === k);
      if (a) { names.insertAdjacentHTML('beforeend', `<g class="mp-arrive-at" style="transform:translate(${n2(a.x)}px,${n2(a.y)}px) scale(var(--k,1))">${RING}/></g>`); names._html = ''; }
    }
  }
  /* Another screen's "on the map" (Progress, the Journal) and the search's result: the Map shows
     only that thing, as a search would (a focus of one: its name in the search's place and its ×
     back to the whole map), centred on it, its card open and its ring. The layers stay as they
     were: going back is the map as you had it, that thing's layer off if it was (switching it on
     left «Only the 100%» showing every wish giver after one look at a wish). */
  App.mapShow = (key) => {
    const m = all().list.find((x) => x.key === key);
    if (!m) return;
    focusMarks([key], m.name, areaName(R.areaOf(m.scene) || m.area));
  };
  // The Map on these marks alone, whatever its layers and filters: one centred with its card, several fitted.
  function focusMarks(keys, name, area = '', first = false) {
    if (App.runOff) App.runOff();   // a thing to see takes the Map out of «Your run», whose marks step aside
    focusSet = { keys, name, area, i: keys.length > 1 && !first ? -1 : 0, fit: keys.length > 1 };
    pick1('');
    pending = keys.length > 1 ? '' : keys[0];
    if (prefs.view === 'map') render(); else App.go('map');
  }
  /* Several marks at once (Progress's «Ver los n en el mapa», design/28, 3 A; the sibling's focus,
     hallownest-calculator js/app-map.js showOnMap): the Map shows only them, whatever its layers
     and filters, fitted to them, and a line in the search's place says what they are, with ‹ i of
     n › to go through them in the order given (the nearest to the bench first: the caller's) and
     its × back to the whole map; each of them rings (`first`: only the first, the one to go to).
     One mark is App.mapShow's. */
  let focusSet = null;   // { keys, name, area (one thing's), i (-1: none picked yet), fit } while it lasts
  App.mapFocus = (keys, name, first = false) => {
    const list = all().list, ok = [...new Set(keys)].filter((k) => list.some((m) => m.key === k));
    if (ok.length < 2) { if (ok.length) App.mapShow(ok[0]); return; }
    focusMarks(ok, name, '', first);
  };
  /* A Journal entry's rooms (the 'beast' marks), the most first, from its pin in the Journal
     (design/84, A); one room is a focus of one. */
  App.mapBeastKeys = (id) => all().list.filter((m) => m.layer === 'beast' && m.entry === id).map((m) => m.key);
  /* A hunt's grounds (design/103, 1 A): the wishes whose thing only enemies give while they're on
     (js/spots.js HUNTS) have no mark; «Where to hunt» focuses the Journal's rooms of those enemies,
     one portrait per room (the entry with the most there), the room with the most first. */
  const HUNTS = SP.HUNTS || {};
  // A thing a wish asks for, whichever layer it's in (a hunt's room isn't one).
  const isAsked = (m) => (m.layer === 'qitem' || m.layer === 'doing') && !m.foes;
  App.mapHuntKeys = (quest) => {
    const at = (HUNTS[quest] || [])[1] || [], list = all().list, room = new Map(), total = new Map();
    for (const [key, scene, n] of at) {
      const e = J.BOOK.find((x) => x.key === key), k = e && 'beast:' + e.id + ':' + lower(scene);
      if (!k || !list.some((m) => m.key === k)) continue;
      if (!room.has(lower(scene))) room.set(lower(scene), k);
      total.set(lower(scene), (total.get(lower(scene)) || 0) + n);
    }
    return [...room].sort((a, b) => total.get(b[0]) - total.get(a[0])).map(([, k]) => k);
  };
  App.mapHunt = (quest) => {
    const keys = App.mapHuntKeys(quest);
    if (!keys.length || !QU.CHAIN[quest]) return;
    focusMarks(keys, t('mapHuntFocus', { wish: pick(QU.CHAIN[quest].name) }));
  };
  App.mapBeast = (id) => {
    const keys = App.mapBeastKeys(id), e = BOOK.get(id);
    if (!keys.length || !e) return;
    focusMarks(keys, pick(e.name));
  };
  /* A whole group's pin (design/106-group-pins-variants.html, all A): Progress's rows, the
     Inventory's shelves and loose pieces, the Journal's areas. The pin opens the focus on what's
     missing of the group that the Map has, the nearest to your bench first (js/rooms.js; with no
     bench, in the order given); with nothing of it left on the Map, no pin. Each screen names its
     marks, by key or by layer (App.mapLayerKeys), and the group by an id kept for the click. */
  const groupFocus = new Map();
  const left = (m) => m && !m.got && !m.lost && !m.hidden;
  App.mapLayerKeys = (layers) => all().list.filter((m) => layers.includes(m.layer) && left(m)).map((m) => m.key);
  App.groupPin = (id, keys, name, cls = '') => {
    const by = byKey();
    const ok = [...new Set(keys)].filter((k) => left(by.get(k)));
    if (!ok.length) return '';
    groupFocus.set(id, { keys: ok, name });
    // Plain «See on the map»: a count of marks isn't the group's (an entry met in several rooms).
    const label = t('mapOnMap');
    return `<button type="button" class="map-group${cls ? ' ' + cls : ''}" data-act="mapFocusGroup" data-value="${esc(id)}" aria-label="${esc(name + ': ' + label)}" title="${esc(label)}">${App.pin}</button>`;
  };
  // How far a mark is from Hornet in a game, by the way there (js/paths.js farFrom); null with none.
  App.markFar = (m, g) => { const far = m && m.scene && PT ? PT.farFrom(g) : null; return far ? far(m.scene, markPlace(m)) : null; };
  function focusGroup(id) {
    const f = groupFocus.get(id), own = App.game();
    if (!f) return;
    let keys = f.keys;
    const from = R.sceneIn(own);
    if (from) {
      const by = byKey(), d = (k) => App.markFar(by.get(k), own);
      keys = keys.map((k, n) => ({ k, n, d: d(k) })).sort((a, b) => (a.d ?? Infinity) - (b.d ?? Infinity) || a.n - b.n).map((e) => e.k);
    }
    App.mapFocusWay(keys, f.name);
  }
  /* ── The route to 100% (design/151-route-study.md; Albert's picks, all A) ──
     A focus (the Map's own): what of the 100% the legend and the Act let through can be had now,
     and the first step of what waits (the Wishwall or the person a wish is taken from, the boss,
     the key), ordered from Hornet's point by js/route.js: the next NEXT with their marks, numbered,
     a silk thread along the way Hornet would take (js/paths.js: through the doors, inside each room
     as the Map draws it); the rest a faint thread with numbered knots.
     What has no way there yet (an island with no boat) waits. On from the thread in the Map's
     tools and Progress's round pin beside «Nearest first»; with nothing of the 100% left, neither. */
  const RT = SS.route, PT = SS.paths, RQS = (SS.requires || {}).WISHES || {};
  // A wish that can be taken now: not this game's to miss, the wishes it waits for done, and what
  // js/requires.js says it waits for met (as the cards check it: by the save's own flag).
  function wishOpen(q, g, own) {
    if (App.wishShut(q, own) || (App.wishWaits && App.wishWaits(wishOf(q), g).length)) return false;
    const met = (r) => !!own.needsRead && r.check != null && (own.needs || []).includes(r.check);
    const reqs = RQS[q] || [], alts = new Map();
    for (const r of reqs) if (r.alt) alts.set(r.alt, (alts.get(r.alt) || false) || met(r));
    return reqs.every((r) => (r.alt ? alts.get(r.alt) : met(r)));
  }
  // What can be gone and had: every kind but the places and the people.
  const TO_GET = new Set(GROUPS.filter(([g]) => g !== 'places' && g !== 'people').flatMap(([, ids]) => layersOf(ids)));
  // What the route is about: of the 100%, what the switches and the Act show, still to have; with none of its kinds on, what's on.
  const routeMarks = (list, g, own) => {
    const on = new Set(layersOn()), act = actShown(own), some = ofHundred();
    return list.filter((m) => (some ? HUNDRED.includes(m.layer) : TO_GET.has(m.layer)) && on.has(m.layer) && left(m) && m.scene && passes(m, g, own, act));
  };
  // Where a mark is on the map, for the way to it: its fixed point, else its own, else its room's middle.
  function markPlace(m) {
    const q = m.fix || pointOf(m) || R.roomOf(m.scene);
    return q ? { x: q.x, y: q.y } : {};
  }
  function routeStops(list, g, own) {
    const by = byKey(), stops = new Map(), wait = [];
    for (const m of routeMarks(list, g, own)) {
      const id = m.chk || m.key, s = stops.get(id) || { id, places: [], wait: [] };
      stops.set(id, s);
      const needs = needsOf(m.key, own).filter((n) => !n.met);
      (needs.length ? s.wait : s.places).push({ key: m.key, scene: m.scene, needs, ...markPlace(m) });
    }
    for (const s of stops.values()) if (!s.places.length) { wait.push(s); stops.delete(s.id); }
    // A waiting thing's first step: where what it waits for is had or done, a mark that can be had now.
    const can = (k) => { const x = by.get(k); return left(x) && x.scene && !needsOf(k, own).some((n) => !n.met) ? k : null; };
    const firsts = new Map();
    for (const s of wait) {
      for (const n of s.wait[0].needs) {
        let ks = [];
        if (n.kind === 'act') continue;
        if (n.kind === 'wish' && n.q) {
          // Taken: its errand's marks (what it asks for), else whoever takes it back; else where it's taken, once it can be.
          const errand = list.filter((x) => x.quest === n.q && (x.layer === 'doing' || x.layer === 'qitem') && left(x) && x.scene).map((x) => x.key);
          if ((own.taken || []).includes(n.q)) ks = errand.length ? errand : [n.to].filter((k) => left(by.get(k)));
          else if (wishOpen(n.q, g, own)) ks = [n.to].filter((k) => left(by.get(k)) && by.get(k).scene);
        } else ks = String(n.to || '').split(',').map(can).filter(Boolean).slice(0, 1);
        if (!ks.length) continue;
        const id = 'u:' + ks.join(',');
        if (!stops.has(id) && !firsts.has(id)) firsts.set(id, { id, places: ks.map((k) => ({ key: k, scene: by.get(k).scene, ...markPlace(by.get(k)) })) });
      }
    }
    // A first step that is a stop already (a boss that is both) goes once.
    const keys = new Set([...stops.values()].flatMap((s) => s.places.map((p) => p.key)));
    for (const f of firsts.values()) if (!f.places.some((p) => keys.has(p.key))) stops.set(f.id, f);
    return { stops: [...stops.values()], waiting: wait.length };
  }
  /* A group's stops (step 6r): what's missing of it, a thing in several places once (one save check,
     or a Journal entry's rooms), at whichever is nearest. What can't be had yet waits, no
     stop: what it needs isn't met, or it isn't there now (a creature of a gauntlet won, or of another Act). */
  function groupStops(keys, own) {
    const by = byKey(), stops = new Map(), hold = [];
    for (const k of keys) {
      const m = by.get(k);
      if (!left(m) || !m.scene) continue;
      const id = m.entry ? 'e:' + m.entry : m.chk || m.key;
      const place = { key: k, scene: m.scene, ...markPlace(m) };
      const s = stops.get(id) || { id, places: [], wait: [] };
      stops.set(id, s);
      (m.off || needsOf(k, own).some((n) => !n.met) ? s.wait : s.places).push(place);
    }
    for (const s of stops.values()) if (!s.places.length) { hold.push(...s.wait.map((x) => x.key)); stops.delete(s.id); }
    return { stops: [...stops.values()], waiting: hold.length, hold };
  }
  function routeOf(group) {
    const { list, g, own } = all();
    // From Hornet as the Map draws her; where it draws her nowhere (Act 3's waking, Tut_05), from her
    // scene's room, else from the first stop.
    const from = own && R.sceneIn(own), start = own && (R.restPoint(own, R.pinsOn(own)) || R.roomOf(from));
    if (!RT || !PT || !from) return null;
    const t0 = performance.now();
    const { stops, waiting, hold = [] } = group ? groupStops(group.keys, own) : routeStops(list, g, own);
    for (const s of stops) s.places = s.places.filter((p) => Number.isFinite(p.x));
    const t1 = performance.now();
    const first = stops.find((s) => s.places.length);
    const here = start ? { scene: from, x: start.x, y: start.y } : first && first.places[0];
    if (!here) return null;
    const D = RT.distances(R.litOf(own), R.mapView(own).off, shutOf(list, own).ids), near = RT.nearest(here, stops.filter((s) => s.places.length), D.dist), { legs, none } = RT.order(here, near.stops, D.dist);
    const t2 = performance.now();
    if (!legs.length) return null;
    let at = start ? here : null;
    const out = legs.map(({ place }) => {
      const to = { x: place.x, y: place.y };
      const leg = { key: place.key, from: at && { x: at.x, y: at.y }, to, way: { runs: [], rides: [] } };
      const w = at && D.from(at).way(place);
      if (w) {
        // The way's ends are the leg's own points, so the Map can move them where the marks are drawn.
        const same = (p, q) => p.x === q.x && p.y === q.y;
        w.runs.forEach((r) => { if (same(r[0], at)) r[0] = leg.from; if (same(r[r.length - 1], place)) r[r.length - 1] = to; });
        w.rides.forEach((r) => { if (same(r[0], at)) r[0] = leg.from; if (same(r[1], place)) r[1] = to; });
        leg.way = w;
      }
      at = place;
      return leg;
    });
    if (!out.length) return null;
    // ms: how long its stops, order and ways took (for a check in the browser, App.mapApi.route()).
    return { list, legs: out, group, cut: near.cut, next: group ? out.length : RT.NEXT, hold: [...hold, ...none.flatMap((s) => s.places.slice(0, 1).map((x) => x.key))], waiting: waiting + none.length, start: start && { x: start.x, y: start.y }, ms: [t1 - t0, t2 - t1, performance.now() - t2].map(Math.round) };
  }
  /* The route as it stands, worked out once per game, switches and Act, at the click (20 to 100 ms on
     a desktop, four times that on a phone: too much for every drawing of the Map). The buttons show
     with anything of the 100% left that the switches show; with all of it waiting (nothing to have
     now, no first step to take), the route is a plain focus on what's left, each card saying why. */
  let routeMemo = null;
  function routeNow() {
    const c = all(), stamp = layersOn().join() + '|' + actShown(c.own);
    if (!routeMemo || routeMemo.list !== c.list || routeMemo.stamp !== stamp) routeMemo = { list: c.list, stamp, r: routeOf() };
    return routeMemo.r;
  }
  // A route's focus: its numbered marks and, after them, a group's that wait (faint, no number).
  const routeFocus = (r) => ({ keys: [...r.legs.slice(0, r.next).map((l) => l.key), ...(r.group ? r.hold : [])], name: r.group ? r.group.name : t('mapRoute'), area: '', i: 0, fit: true, route: r, all: !!r.group && !r.group.legend });
  /* ── A group's route (step 6r, design/153; Albert's picks: 1 B, 2 A, 3 A, 4 A) ──
     A group of things all to be had (a pin of Progress, the Inventory, the Journal or Reelbugs, a
     step's) opens its focus with a thread in the line: pressed, its route from Hornet, every stop
     numbered, what can't be had yet faint; again, the marks alone. Not where any one of the marks
     will do (an entry's rooms, a hunt's, a reelbug's waters): App.mapFocus. */
  App.mapFocusWay = (keys, name) => {
    App.mapFocus(keys, name);
    const own = all().own;
    if (focusSet && focusSet.keys.length > 1 && own && PT && RT && groupStops(focusSet.keys, own).stops.length) { focusSet.all = true; if (prefs.view === 'map') render(); }
  };
  function groupOn(group) {
    const r = routeOf(group);
    if (App.runOff) App.runOff();
    // With no way to any of it (an island with no boat), the line says so.
    if (r) focusSet = routeFocus(r); else focusMarks(group.keys, t('mapWayNone', { name: group.name }));
    pick1('');
    pending = '';
    if (prefs.view === 'map') render(); else App.go('map');
  }
  /* The Map's thread with nothing of the 100% switched on: the route of what is, a group named by
     its kinds (up to two). */
  const ofHundred = () => { const on = new Set(layersOn()); return HUNDRED.some((k) => on.has(k)); };
  function legendGroup() {
    const { list, g, own } = all(), ms = routeMarks(list, g, own), kinds = [...new Set(ms.map((m) => m.layer))];
    return { keys: ms.map((m) => m.key), name: kinds.length > 2 ? t('mapRouteOf') : kinds.map((k) => LAYER.get(k).name()).join(' · '), legend: true };
  }
  App.mapRouteCan = (hundred) => { const { list, g, own } = all(); return !!RT && !!own && (!hundred || ofHundred()) && routeMarks(list, g, own).length > 0; };
  // The way finder's rooms (js/shapes.js) come in at the first click; meanwhile the button waits.
  function routeOn() {
    if (!PT) return;
    PT.ready(() => routeNow1());
  }
  function routeNow1() {
    if (!ofHundred()) { groupOn(legendGroup()); return; }
    const r = routeNow();
    if (!r) { const { list, g, own } = all(); App.mapFocus(own ? routeMarks(list, g, own).map((m) => m.key) : [], t('mapRoute')); return; }
    if (App.runOff) App.runOff();   // the route needs its marks: out of «Your run», as focusMarks does
    focusSet = routeFocus(r);
    pick1('');
    pending = '';
    if (prefs.view === 'map') render(); else App.go('map');
  }
  // A mark's number on the route, inside its own <g>, so it stays on the mark wherever the grid puts it.
  const routeNum = (key) => {
    const i = focusSet && focusSet.route ? focusSet.route.legs.findIndex((l) => l.key === key) : -1;
    return i < 0 ? '' : `<g class="rt-n" aria-hidden="true"><circle cx="-0.44" cy="-0.44" r="0.3"/><text x="-0.44" y="-0.42">${num(i + 1)}</text></g>`;
  };
  /* The thread, at each settled view (applyView): from Hornet through the doors to each mark as it's
     drawn (its grid and spread move it a little); rides dotted between two rings. */
  function drawRoute(m) {
    const gr = m.querySelector(':scope > .rt'), r = focusSet && focusSet.route;
    if (!gr || !r) return;
    const drawn = (key) => {
      const el = m.querySelector(`.mp-mk[data-mk="${CSS.escape(key)}"]`), a = el && el._at;
      if (!a) return null;
      const b = baseOf(el);
      return { x: b.x + a.k * a.ox, y: b.y + a.k * a.oy };
    };
    const pts = r.legs.map((l, i) => (i < r.next && drawn(l.key)) || l.to);
    const stamp = pts.map((p) => `${n2(p.x)},${n2(p.y)}`).join(' ');
    if (gr._stamp === stamp) return;
    gr._stamp = stamp;
    let ways = '', rides = '', rings = '', knots = '';
    r.legs.forEach((l, i) => {
      const later = i >= r.next ? ' is-later' : '', from = i ? pts[i - 1] : r.start, to = pts[i];
      // Its ends where the marks are drawn (the way was worked out from their points).
      const at = (p) => (p === l.from ? from : p === l.to ? to : p);
      for (const run of l.way.runs) ways += `<path class="rt-way${later}" d="${PT.svg(run.map(at))}"/>`;
      for (const [a, b] of l.way.rides) { rides += `<path class="rt-ride${later}" d="${arcOf(at(a), at(b))}"/>`; rings += (a === l.from ? '' : stnRing(at(a))) + (b === l.to ? '' : stnRing(at(b))); }
      if (later) knots += `<g class="rt-n rt-knot" style="transform:translate(${n2(to.x)}px,${n2(to.y)}px) scale(var(--k,1))"><circle r="0.24"/><text y="0.015">${num(i + 1)}</text></g>`;
    });
    gr.innerHTML = rides + ways + rings + knots;
  }
  /* ── The way to a mark (step 6q, design/152; Albert's picks: 1 A, 2 A, 3 A, 4 A, 5 B) ──
     A focus on one mark and what's on the way to it: the silk thread from Hornet (js/paths.js) with
     the stations it rides, named, and what the save still has shut. The engine goes round what's
     shut if it can; where it can't, the thread is bright up to the first shut thing and faint after.
     A wall she breaks as she goes, or a lever on her side, stands on the thread without dimming it.
     With no save it asks where you are, and a tap on the map says it (again, to move it). */
  let hereIs = null;   // where you said you are, with no save: { scene, x, y }, while the page is open
  const canWay = (m) => !!PT && !!m.scene && !!SS.graph[R.graphScene(m.scene)] && Number.isFinite(markPlace(m).x);
  const SHUT_LAYERS = new Set(['wall', 'shortcut', 'gate', 'lock', 'lever', 'silkwall']);
  const boolsOf = (c) => (!Array.isArray(c) ? [] : c[0] === 'bool' ? [c] : c[0] === 'any' ? c.slice(1).flatMap(boolsOf) : []);
  // What the save still has shut, as js/paths.js from() asks for it, and the mark of each.
  let shutMemo = null;
  function shutOf(list, own) {
    if (shutMemo && shutMemo.list === list) return shutMemo;
    const ids = new Map(), marks = new Map(), silk = !!own && (own.skills || []).includes('silkspear');
    if (own) for (const m of list) {
      if (!SHUT_LAYERS.has(m.layer) || m.got || m.lost || !m.key.startsWith('extra:')) continue;
      const x = SP.EXTRAS[+m.key.slice(6)], p = markPlace(m);
      const act = m.layer === 'wall' || (m.layer === 'silkwall' && silk) ? 'break' : m.layer === 'lever' ? 'pull' : 'shut';
      for (const [, scene, id] of boolsOf(x && x[2])) { const k = lower(scene) + '|' + id; ids.set(k, { act, x: p.x, y: p.y }); marks.set(k, m.key); }
    }
    shutMemo = { list, ids, marks };
    return shutMemo;
  }
  const STATION = new Set(['bellway', 'ventrica', 'seaswimmer', 'caravan']);
  // A station's name on the thread: its own, a Bellway's its area's (the Grand Bellway's is its Ventrica's).
  function stationName(m, list) {
    if (m.layer !== 'bellway') return m.name;
    const twin = list.find((x) => x.layer === 'ventrica' && x.scene === m.scene);
    return twin ? twin.name : areaName(R.areaOf(m.scene)) || m.name;
  }
  function wayOf(key) {
    const { list, own } = all(), m = byKey().get(key);
    if (!m) return null;
    const from = own && R.sceneIn(own), at = from && (R.restPoint(own, R.pinsOn(own)) || R.roomOf(from));
    const start = at ? { scene: from, x: at.x, y: at.y } : hereIs, out = { list, key, name: m.name, free: !at, start, pts: [], keys: [key], tags: new Map() };
    if (!start) return { ...out, ask: true };
    const shut = shutOf(list, own), off = R.mapView(own).off, w = PT.from(start, R.litOf(own), off, shut.ids).way({ scene: m.scene, ...markPlace(m) });
    if (!w) return { ...out, none: true, pts: [start] };
    out.pts = [start, ...w.runs.flat(), ...w.rides.flat()];
    // The stations of each ride: both its ends' marks, of one kind (a doorway drawn apart has none).
    for (const [a, b] of w.rides) {
      const near = (p, layer) => list.filter((x) => x.layer === layer && x.scene && R.graphScene(x.scene) === p.scene).sort((x, y) => apart(markPlace(x), p) - apart(markPlace(y), p))[0];
      for (const layer of STATION) {
        const x = near(a, layer), y = near(b, layer);
        if (!x || !y || x === y) continue;
        for (const k of [x, y]) { out.tags.set(k.key, { name: stationName(k, list) }); out.keys.push(k.key); }
        break;
      }
    }
    // What's shut on it, up to the first she can't open; past it, faint.
    for (const s of w.stops) {
      const k = shut.marks.get(s.id), sm = k && byKey().get(k);
      if (sm && k !== key) { out.tags.set(k, { name: sm.name }); out.keys.push(k); }
      if (!s.open) { out.shut = s; break; }
    }
    // Two of a name side by side say it once; one with another at its right says it on its left.
    const tags = [...out.tags].map(([k, tag]) => ({ k, tag, p: markPlace(byKey().get(k)) }));
    for (const x of tags) for (const y of tags) {
      if (x === y || apart(x.p, y.p) > 60 || x.p.x > y.p.x || (x.p.x === y.p.x && x.k > y.k)) continue;
      x.tag.left = true;
      if (x.tag.name === y.tag.name) y.tag.name = '';
    }
    const goal = markPlace(m);
    for (const x of tags) if (apart(x.p, goal) < 60 && x.p.x <= goal.x) x.tag.left = true;
    return { ...out, keys: [...new Set(out.keys)], w };
  }
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const wayFocus = (w) => ({ keys: w.keys, name: t(w.ask ? 'mapWayAsk' : w.none ? 'mapWayNone' : 'mapWayTo', { name: w.name }), area: '', i: 0, fit: true, way: w });
  function wayTo(key) {
    const w = wayOf(key);
    if (!w) return;
    if (App.runOff) App.runOff();
    focusSet = wayFocus(w);
    pick1('');
    pending = '';
    if (prefs.view === 'map') render(); else App.go('map');
  }
  // With no save, a tap on the map says where you are.
  function wayTap(e) {
    if (!focusSet || !focusSet.way || !focusSet.way.free || picked) return false;
    const [x, y] = toMap(e.clientX, e.clientY), at = PT.sceneAt({ x, y }, R.mapView(all().own).off);
    if (!at) return false;
    hereIs = at;
    wayTo(focusSet.way.key);
    return true;
  }
  // A name beside its mark, inside the mark's own <g>, so it follows it.
  const wayName = (key) => {
    const x = focusSet && focusSet.way && focusSet.way.tags.get(key);
    return x && x.name ? `<text class="rt-name" x="${x.left ? -0.68 : 0.68}" y="0.02"${x.left ? ' text-anchor="end"' : ''}${NT} aria-hidden="true">${esc(x.name)}</text>` : '';
  };
  function drawWay(m) {
    const gr = m.querySelector(':scope > .rt'), f = focusSet && focusSet.way;
    if (!gr || !f || gr._way === f) return;
    gr._way = f;
    if (!f.start || !f.w) { gr.innerHTML = f.start && f.free ? hereMark(f.start) : ''; return; }
    const { runs, rides } = f.w;
    // Where the first shut thing is on the thread: the run's nearest point to it.
    let cut = null;
    if (f.shut) runs.forEach((run, i) => { for (let j = 1; j < run.length; j++) {
      const a = run[j - 1], b = run[j], dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((f.shut.x - a.x) * dx + (f.shut.y - a.y) * dy) / l)) : 0;
      const p = { x: a.x + k * dx, y: a.y + k * dy }, d = apart(p, f.shut);
      if (!cut || d < cut.d) cut = { d, i, j, p };
    } });
    const line = (pts, later) => (pts.length > 1 ? `<path class="rt-way${later ? ' is-later' : ''}" d="${PT.svg(pts)}"/>` : '');
    let ways = '', dots = '', rings = '';
    runs.forEach((run, i) => {
      if (cut && i === cut.i) ways += line([...run.slice(0, cut.j), cut.p], false) + line([cut.p, ...run.slice(cut.j)], true);
      else ways += line(run, !!cut && i > cut.i);
    });
    // A ride is past the cut when the run it leaves from is.
    const past = (p) => !!cut && runs.some((run, i) => i >= cut.i && apart(run[run.length - 1], p) < 0.5);
    for (const [a, b] of rides) {
      dots += `<path class="rt-ride${past(a) ? ' is-later' : ''}" d="${arcOf(a, b)}"/>`;
      rings += stnRing(a) + stnRing(b);
    }
    gr.innerHTML = dots + ways + rings + (f.free ? hereMark(f.start) : '');
  }
  const hereMark = (p) => `<g class="rt-here" style="transform:translate(${n2(p.x)}px,${n2(p.y)}px) scale(var(--k,1))"><circle r="0.34"/><circle r="0.14"/></g>`;
  const stnRing = (p) => `<g class="rt-stn" style="transform:translate(${n2(p.x)}px,${n2(p.y)}px) scale(var(--k,1))"><circle r="0.16"/></g>`;
  // A ride's arc, dotted.
  const arcOf = (a, b) => {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y;
    return `M${n2(a.x)},${n2(a.y)} Q${n2(mx - dy * 0.2)},${n2(my + dx * 0.2)} ${n2(b.x)},${n2(b.y)}`;
  };
  function focusBar() {
    const f = focusSet, n = f.way ? 1 : f.keys.length;
    const b = (dir, label, glyph) => `<button type="button" class="mp-focus-go" data-act="mapFocusStep" data-value="${dir}" aria-label="${esc(label)}" title="${esc(label)}">${glyph}</button>`;
    // One thing (App.mapShow) has nothing to go through: its name and the way out. The way out
    // says what it does (design/96, 1 A): a labelled button at the line's end, under the name on a phone.
    // One thing's area comes apart from its name: «name · area» on one line, under the name on a
    // phone, where the name wraps whole (design/107, A).
    const area = f.area ? `<span class="mp-focus-a"><span class="mp-focus-dot"> · </span>${esc(f.area)}</span>` : '';
    // The route's: its thread, and how many stops and how many things wait.
    const what = f.route ? `<span class="rt-what">${esc(t(f.route.cut ? 'mapRouteCut' : f.route.legs.length === 1 ? 'mapRouteStop' : 'mapRouteStops', { n: num(f.route.legs.length), m: num(f.route.cut) }))}${f.route.waiting ? ' · ' + esc(t('mapRouteWait', { n: num(f.route.waiting) })) : ''}</span>` : '';
    return `<div class="mp-find mp-focus${n < 2 ? ' is-one' : ''}" role="group" aria-label="${esc([f.name, f.area].filter(Boolean).join(' · '))}"><span class="mp-focus-t">${(f.route && !f.all) || f.way ? THREAD : App.pin}<span>${esc(f.name)}${area}</span></span>
        ${what}${f.all ? `<button type="button" class="mp-focus-go rt-go" data-act="mapGroupWay" aria-pressed="${!!f.route}" aria-label="${esc(t('mapRouteGo'))}" title="${esc(t('mapRouteGo'))}">${THREAD}</button>` : ''}${n < 2 ? '' : `${b(-1, t('mapFocusPrev'), '‹')}<span class="mp-focus-n">${esc(t('mapFocusOf', { i: f.i < 0 ? '–' : num(f.i + 1), n: num(n) }))}</span>${b(1, t('mapFocusNext'), '›')}`}
        <button type="button" class="mp-focus-x" data-act="mapFocusOff">${esc(t('mapFocusOff'))}</button></div>`;
  }
  // The view around the focus's marks (and the route's start, Hornet), a little room round them, never closer than a quarter of the map.
  function fitTo(keys, also = []) {
    const { m } = nodes(), pts = [...keys.map((k) => placed.get(k)), ...also].filter(Boolean);
    if (!m || !pts.length) return;
    const r = boxOf(m), fit = fitView(r.width, r.height), ratio = r.height / r.width;
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), pad = fit.w / 10;
    const w = Math.min(fit.w, Math.max(fit.w / 4, Math.max(...xs) - Math.min(...xs) + 2 * pad, (Math.max(...ys) - Math.min(...ys) + 2 * pad) / ratio));
    vb = { x: (Math.max(...xs) + Math.min(...xs)) / 2 - w / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 - (w * ratio) / 2, w, h: w * ratio };
    applyView();
  }

  /* ── Moving around, as the sibling's map (hallownest-calculator js/app-map.js) ──
     The view is the SVG's viewBox, in the image's pixels: dragging moves it, the wheel or a pinch
     zooms at the pointer, + and − at the middle. The whole map fitted to the box is the furthest;
     eight times closer the closest. The pins keep about the same size on screen (--k), a little
     more close up. The view lasts while the page is open; it isn't saved. */
  let vb = null;   // { x, y, w, h }: the viewBox; null = fitted
  let pinPx = 22;  // a pin's size on screen (applyView)
  let full = false;   // the map in full screen (setFull)
  const nodes = () => { const sec = App.screenOf('map'); return sec ? { v: sec.querySelector('.mp-view'), m: sec.querySelector('.mp-svg') } : {}; };
  // The whole map fitted to a box of that shape: a wide box shows it all (by its height, or by its
  // width once the open sea made the map wider than the box); a tall one (a phone) fills its height,
  // to be slid sideways.
  function fitView(bw, bh) {
    const ratio = bw / bh;
    if (ratio >= M.W / M.H) { const w = M.H * ratio; return { x: -(w - M.W) / 2, y: 0, w, h: M.H }; }
    if (ratio >= 1) { const h = M.W / ratio; return { x: 0, y: -(h - M.H) / 2, w: M.W, h }; }
    const h = M.H * 0.92, w = h * ratio;
    return { x: (M.W - w) / 2, y: (M.H - h) / 2, w, h };
  }
  let zoom = 1;   // how many times closer than the whole map
  /* The marks that touch at this zoom pushed apart, each a little: a pin's size (k, in the
     image's pixels) is what they need between them. Each starts on its point and its grid
     (arrange()) and moves at most `max` pins from it: none with the whole map (spread, a crowd
     would cover it), SPREAD_MAX from four times closer, so close up every mark stands clear near
     its own place. Again whenever the pins' size or the
     marks change; the caches and walls only when they show (close), else their rooms' counts.
     Each mark's transform is written whole (its point, the pins' size, its shift), and only when
     it changes: read from a --k the SVG passed down, every zoom step restyled every node of every
     mark, most of a frame with every layer shown (14-Oct-2026). */
  const SPREAD_GAP = 1.04, SPREAD_MAX = 1.2;
  // The marks of a map drawn (a render makes a new SVG), listed once: all, from afar, close up.
  function marksOf(m) {
    if (!m._marks) {
      const all = [...m.querySelectorAll('.mp-mk[data-mk], .mp-cluster')];
      const far = all.filter((el) => !el.classList.contains('is-fine'));
      m._marks = { all, whole: far.filter((el) => !el.classList.contains('is-reelspot')), far, close: all.filter((el) => !el.classList.contains('mp-cluster')) };
    }
    return m._marks;
  }
  // A mark's point and its grid's shift (arrange()), as the page wrote them.
  const styleNum = (el, p) => parseFloat(el.style.getPropertyValue(p)) || 0;
  const baseOf = (el) => el._base || (el._base = { x: styleNum(el, '--px'), y: styleNum(el, '--py'), ox: styleNum(el, '--ox'), oy: styleNum(el, '--oy') });
  // A mark at its point, `k` image pixels a pin, shifted (ox, oy) pins.
  function placeMark(el, k, ox, oy) {
    const b = baseOf(el), t = `translate(${b.x}px,${b.y}px) scale(${k}) translate(${n2(ox)}px,${n2(oy)}px)`;
    el._at = { k, ox, oy };
    if (el._t !== t) { el._t = t; el.style.transform = t; }
  }
  function spread(m, k, near, close, max) {
    const els = close ? marksOf(m).close : near ? marksOf(m).far : marksOf(m).whole;
    const stamp = `${k.toFixed(4)}|${close}|${near}|${max.toFixed(3)}`;
    if (stamp === m._spread) return;
    m._spread = stamp;
    spreadOver(els, k, max);
  }
  // How far a mark may be pushed, in pins, at a zoom.
  const spreadMax = (z) => SPREAD_MAX * Math.min(1, Math.max(0, (z - 1.5) / 2.5));
  // `place`, if given, says which of them to place now (zoomMarks): the rest still push them.
  function spreadOver(els, k, max, place = null) {
    // In pins: where each starts (x0, y0) and where it's pushed to (x, y).
    const n = els.length, x0 = new Float64Array(n), y0 = new Float64Array(n), x = new Float64Array(n), y = new Float64Array(n);
    els.forEach((el, i) => { const b = baseOf(el); x0[i] = x[i] = b.x / k + b.ox; y0[i] = y[i] = b.y / k + b.oy; });
    const G = SPREAD_GAP, cell = (cx, cy) => cx * 65536 + cy;
    for (let pass = 0; max > 0 && pass < 10; pass++) {
      const cells = new Map();
      for (let i = 0; i < n; i++) { const c = cell(Math.floor(x[i] / G), Math.floor(y[i] / G)), l = cells.get(c); if (l) l.push(i); else cells.set(c, [i]); }
      let moved = false;
      for (let i = 0; i < n; i++) {
        const cx = Math.floor(x[i] / G), cy = Math.floor(y[i] / G);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const j of cells.get(cell(cx + dx, cy + dy)) || []) {
          if (j <= i) continue;
          let ux = x[j] - x[i], uy = y[j] - y[i], d = Math.hypot(ux, uy);
          if (d >= G) continue;
          // Two on one point: apart sideways, the later one to the right.
          if (d < 1e-6) { ux = 1; uy = 0; d = 1; } else { ux /= d; uy /= d; }
          const push = (G - Math.min(d, G)) / 2;
          x[i] -= ux * push; y[i] -= uy * push; x[j] += ux * push; y[j] += uy * push;
          moved = true;
        }
      }
      for (let i = 0; i < n; i++) {
        const ex = x[i] - x0[i], ey = y[i] - y0[i], e = Math.hypot(ex, ey);
        if (e > max) { x[i] = x0[i] + (e ? ex / e * max : 0); y[i] = y0[i] + (e ? ey / e * max : 0); }
      }
      if (!moved) break;
    }
    els.forEach((el, i) => { const b = baseOf(el); if (!place || place(el, b)) placeMark(el, k, b.ox + x[i] - x0[i], b.oy + y[i] - y0[i]); });
  }
  /* Close up, the marks well outside the view (a quarter of it past each edge) leave the layout
     (.is-away): a move then lays out and paints the marks near the view, not every mark of every
     layer (14-Oct-2026). Up to 1.5 times closer than the whole map they all stay, so Tab goes
     through all of them. */
  const AWAY = 0.25;
  function cull(m, on) {
    const ax = vb.w * AWAY, ay = vb.h * AWAY;
    for (const el of marksOf(m).all) {
      const b = baseOf(el);
      const away = on && (b.x < vb.x - ax || b.x > vb.x + vb.w + ax || b.y < vb.y - ay || b.y > vb.y + vb.h + ay);
      if (!!el._away !== away) { el._away = away; el.classList.toggle('is-away', away); }
    }
  }
  /* Sea of Sorrow's page (tools/pages-text.js, <html data-area="sea">), the line under the site's title
     and the front page's band (actions.sea) open the Map on the Bay and its islands, once: its button, or coming out of the whole window, fits the whole map as on any other. */
  let opensOn = document.documentElement.dataset.area || '';
  function firstView(r) {
    const sea = opensOn === 'sea';
    opensOn = '';
    const boxes = sea ? Object.entries(M.ROOMS).filter(([scene, b]) => /^Bay_/.test(scene) && b[2] && b[3]).map(([, b]) => b) : [];
    if (!boxes.length) return null;
    const x0 = Math.min(...boxes.map((b) => b[0])), y0 = Math.min(...boxes.map((b) => b[1]));
    const x1 = Math.max(...boxes.map((b) => b[0] + b[2])), y1 = Math.max(...boxes.map((b) => b[1] + b[3]));
    const k = r.height / r.width, w = Math.max(x1 - x0, (y1 - y0) / k) * 1.06, h = w * k;
    return { x: (x0 + x1 - w) / 2, y: (y0 + y1 - h) / 2, w, h };
  }
  /* The fitted view, slid sideways until Hornet is in it: a tall box (a phone) cuts the map's sides,
     and with the open sea on it she may rest on an island past its edge. */
  function withHornet(fit, v) {
    const h = v.querySelector('.mp-hornet'), x = h ? +h.dataset.x : NaN, edge = fit.w * 0.08;
    if (!Number.isFinite(x) || fit.w >= M.W || (x >= fit.x + edge && x <= fit.x + fit.w - edge)) return { ...fit };
    return { ...fit, x: Math.min(M.W - fit.w, Math.max(0, x - fit.w / 2)) };
  }
  const NEAR = 1.8;   // how close the waters that are no reelbug's best show: over a hundred, from afar they'd cover the map
  /* With many marks laid out (every layer on, «Show Completed»), placing each again at every step of
     a drag, a pinch or the wheel took a phone 100 to 200 ms a step (16-Dec-2026): while a drag
     moves the view, the SVG as last drawn slides whole, Hornet with it (.mp-move, a transform on its
     own layer; the map's canvas is drawn at the view as always), and it's drawn at the view once the
     move ends (the pointer up, or SETTLE ms still). Moved apart, her glow (a filter) had the browser
     sort out every piece of the page again at every frame. A zoom isn't slid: scaled whole, the pins
     grew with it (21 to 48 px in six steps of the wheel), blurred (the layer is scaled as a picture)
     and shrank back once it ended (19-Dec-2026). It sets the view instead and places only the marks
     in it (zoomMarks), all of them once it ends. With fewer marks, every step is drawn as it was. */
  const SLIDE_MANY = 800;
  let slideEnd = 0;
  // The SVG's box as laid out: while it slides, the canvas's (the same box, never moved).
  const boxOf = (m) => (m._slid && m.closest('.mp-view').querySelector('.mp-canvas') || m).getBoundingClientRect();
  function slideEnded() {
    clearTimeout(slideEnd);
    const { m } = nodes();
    if (m && m._slid) applyView(true);
  }
  function applyView(still = false) {
    const { v, m } = nodes();
    if (!v || !m) return;
    const r = boxOf(m);
    if (!r.width) return;
    const fit = fitView(r.width, r.height);
    if (!vb) vb = firstView(r) || withHornet(fit, v);
    // The view keeps the box's shape, and between the whole map and eight times closer.
    const w = Math.min(fit.w * 1.1, Math.max(fit.w / 8, vb.w)), h = w * (r.height / r.width);
    vb = { x: vb.x + (vb.w - w) / 2, y: vb.y + (vb.h - h) / 2, w, h };
    // It doesn't wander off the map: its middle stays over it.
    vb.x = Math.min(M.W - vb.w / 2, Math.max(-vb.w / 2, vb.x));
    vb.y = Math.min(M.H - vb.h / 2, Math.max(-vb.h / 2, vb.y));
    zoom = fit.w / vb.w;
    const d = m._drawn;
    if (!still && d && d.many && performance.now() - movedAt < SETTLE && Math.abs(d.rw - r.width) < 1 && Math.abs(d.rh - r.height) < 1
      && (!d.near || (vb.x >= d.near.x0 && vb.y >= d.near.y0 && vb.x + vb.w <= d.near.x1 && vb.y + vb.h <= d.near.y1))) {
      m._slid = true;
      const zooming = Math.abs(d.w - vb.w) > d.w * 1e-6;
      m.parentNode.classList.toggle('is-sliding', !zooming);
      if (zooming) zoomMarks(v, m, r, d);
      // The drawing as it was at d, put where the view is now: a point at (x - d.x) / d.w of the box goes to (x - vb.x) / vb.w.
      else m.parentNode.style.transform = `translate(${(d.x - vb.x) / vb.w * r.width}px, ${(d.y - vb.y) / vb.h * r.height}px)`;
      composeMap(r);
      paintCard();
      clearTimeout(slideEnd);
      slideEnd = setTimeout(slideEnded, SETTLE);
      return;
    }
    if (m._slid) { m._slid = false; m.parentNode.style.transform = ''; m.parentNode.classList.remove('is-sliding'); }
    m.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    // The pins' size on screen: about 22 px with the whole map (18 on a phone), up to a quarter
    // more close up, so zooming in makes room between them rather than making them bigger.
    const k = pinsAt(m, r);
    showLevels(v);
    spread(m, k, zoom > NEAR, zoom > 3, spreadMax(zoom));
    cull(m, zoom > 1.5);
    /* What a slide may show of this drawing: with the marks far off culled (cull), as far as they're
       laid out; past that, it's drawn again. */
    const ax = vb.w * AWAY, ay = vb.h * AWAY;
    m._drawn = { x: vb.x, y: vb.y, w: vb.w, rw: r.width, rh: r.height, many: marksOf(m).all.length > SLIDE_MANY,
      near: zoom > 1.5 ? { x0: vb.x - ax, y0: vb.y - ay, x1: vb.x + vb.w + ax, y1: vb.y + vb.h + ay } : null };
    // The box measured above serves the rest: measured again, the marks just moved would be laid
    // out there and then, in the middle of the frame.
    unclutter(m, zoom > 1.5, r);
    tidyTags();
    // Close up, the map at twice the resolution (assets/map/pieces-hd.webp, tools/extract-map.py):
    // loaded the first time the screen has more pixels than the map, and kept.
    if (r.width * (window.devicePixelRatio || 1) / vb.w > 1) wantFine = true;
    composeMap(r);
    for (const el of v.querySelectorAll('.mp-hornet')) placeOver(el, r);
    drawRoute(m);
    drawWay(m);
    paintCard();
  }
  /* The pins' size on screen: about 22 px with the whole map (18 on a phone), up to a quarter more
     close up, so zooming in makes room between them rather than making them bigger. Set on the
     names (and whatever else on the map isn't a mark), which take it from --k; the pins' size in
     the image's pixels is returned, for the marks. */
  // What shows at this zoom, and which of the marks (marksOf) are laid out: from afar, close up.
  function showLevels(v) {
    v.classList.toggle('is-zoomed', zoom > 1.5);
    v.classList.toggle('is-near', zoom > NEAR);   // the reelbugs' other waters
    v.classList.toggle('is-close', zoom > 3);   // the caches and walls, one by one
    return zoom > 3 ? 'close' : zoom > NEAR ? 'far' : 'whole';
  }
  function pinsAt(m, r) {
    const px = (r.width < 600 ? 18 : 22) * Math.min(1.25, Math.max(1, Math.pow(zoom, 0.15)));
    pinPx = px;
    const k = vb.w / r.width * px;
    for (const g of m.querySelectorAll(':scope > g:not(.mp-marks)')) g.style.setProperty('--k', String(k));
    return k;
  }
  /* A step of a zoom with many marks (applyView): the view set, and the marks in it and a little past
     its edges (a pin and the most a mark is shifted) at the pins' size and pushed apart as at rest
     (spreadOver, all of them pushing: a crowd's pushes, by passes, carry far, and taken in part they
     came out elsewhere), the ones that show at this zoom. The rest wait for the end of the move,
     which places them all (spread, made to run again). The drawing is then at this view, so a drag
     next slides from here. */
  function zoomMarks(v, m, r, d) {
    if (m.parentNode.style.transform) m.parentNode.style.transform = '';
    m.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    const k = pinsAt(m, r), pad = k * (1 + SPREAD_MAX) + 2;
    const x0 = vb.x - pad, y0 = vb.y - pad, x1 = vb.x + vb.w + pad, y1 = vb.y + vb.h + pad;
    spreadOver(marksOf(m)[showLevels(v)], k, spreadMax(zoom), (el, b) => !el._away && b.x >= x0 && b.x <= x1 && b.y >= y0 && b.y <= y1);
    m._spread = '';
    d.x = vb.x; d.y = vb.y; d.w = vb.w;
    for (const el of v.querySelectorAll('.mp-hornet')) placeOver(el, r);
    drawRoute(m);
    drawWay(m);
  }
  /* The marks' figures (m.tag): of those that meet, or would cover another mark, the first in the
     focus's order stays; closer up there's room for the rest. Once a frame, once the view has settled. */
  let tidying = 0;
  function tidyTags() {
    cancelAnimationFrame(tidying);
    const { m } = nodes();
    if (!focusSet || !m || !m.querySelector('.mp-tag')) return;
    tidying = requestAnimationFrame(() => {
      const meet = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const order = new Map(focusSet ? focusSet.keys.map((k, i) => [k, i]) : []);
      const tags = [...m.querySelectorAll('.mp-tag')].map((el) => ({ el, i: order.get(el.parentNode.dataset.mk) ?? Infinity })).sort((a, b) => a.i - b.i);
      for (const x of tags) x.el.classList.remove('is-hid');
      for (const x of tags) { x.box = x.el.getBoundingClientRect(); x.disc = x.el.parentNode.querySelector('circle').getBoundingClientRect(); }
      const kept = [];
      for (const x of tags) {
        if (kept.some((b) => meet(b, x.box)) || tags.some((y) => y !== x && meet(y.disc, x.box))) x.el.classList.add('is-hid'); else kept.push(x.box);
      }
    });
  }
  /* The area names, from afar (design/64, 2 A): one that would overlap another waits for the zoom,
     the larger area's (by its rooms) staying; zoomed in, all of them. Their size on screen is the
     same at any zoom, so only the view's size and the names shown change it. */
  function unclutter(m, zoomed, r0 = boxOf(m)) {
    // Worked out again only when the map (a render makes a new one), its size or the zoom change.
    const stamp = `${zoomed}|${Math.round(r0.width)}x${Math.round(r0.height)}`;
    if (m._clutter === stamp) return;
    m._clutter = stamp;
    const names = [...m.querySelectorAll('.mp-name')];
    for (const x of names) x.classList.remove('is-crowded');
    if (zoomed) return;
    const kept = [];
    for (const x of names.slice().sort((a, b) => Number(b.dataset.rooms) - Number(a.dataset.rooms))) {
      const r = x.getBoundingClientRect();
      if (!r.width) continue;
      if (kept.some((k) => r.left < k.right + 4 && r.right > k.left - 4 && r.top < k.bottom + 2 && r.bottom > k.top - 2)) x.classList.add('is-crowded');
      else kept.push(r);
    }
  }
  /* Full screen, a state and not a pref (the browser wants a tap to go in): the map's stage over
     the whole window with the search and the zoom on it (css: .mp.is-full), and the page itself
     full screen where the browser can; where it can't (an iPhone, an iframe), it fills the
     window. Out by its button, by Esc, or by leaving the Map (setView, js/app.js). As the
     sibling's (hallownest-calculator js/app-map.js). */
  const root = document.documentElement;
  const fsEnter = root.requestFullscreen || root.webkitRequestFullscreen;
  const fsExit = document.exitFullscreen || document.webkitExitFullscreen;
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const fsCan = !!(fsEnter && fsExit && (document.fullscreenEnabled || document.webkitFullscreenEnabled));
  const quiet = (f) => { try { const p = f(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* refused: it fills the window */ } };
  // Out of it without painting: whoever calls paints.
  function fullOff() {
    if (!full) return;
    full = false; vb = null;
    const mp = document.querySelector('.mp.is-full');
    if (mp) mp.classList.remove('is-full');
    if (fsCan && fsOn()) quiet(() => fsExit.call(document));
  }
  function setFull(on) {
    if (on === full) return;
    if (on) { full = true; vb = null; if (fsCan) quiet(() => fsEnter.call(root)); } else fullOff();
    render();
    const sec = App.screenOf('map'), btn = sec && sec.querySelector('.mp-full');
    if (btn) btn.focus({ preventScroll: true });
  }
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => {
    if (full && !fsOn()) setFull(false);                          // Esc, or the browser's own way out
    else if (prefs.view === 'map') { vb = null; applyView(); }    // in, or out by its button: fitted to the window as it is now
  });
  // Esc where the browser doesn't take it (filling the window); an open card takes the first Esc.
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && full && !e.defaultPrevented) { e.preventDefault(); setFull(false); } });
  App.mapFullOff = fullOff;

  /* What sits over the map in the page (Hornet): at its map point (data-x, -y),
     raised by data-lift pins where the mark rests on it (a bench on its floor: layout's REST). */
  function placeOver(el, r) {
    const { m } = nodes();
    if (!m || !vb || el.dataset.x === undefined) return;
    r = r || boxOf(m);
    el.style.left = ((el.dataset.x - vb.x) / vb.w * r.width) + 'px';
    el.style.top = ((el.dataset.y - vb.y) / vb.h * r.height - (Number(el.dataset.lift) || 0) * pinPx) + 'px';
  }
  // A point on screen → the image's pixels.
  function toMap(clientX, clientY) {
    const r = boxOf(nodes().m);
    return [vb.x + ((clientX - r.left) / r.width) * vb.w, vb.y + ((clientY - r.top) / r.height) * vb.h];
  }

  /* ── The card of the mark tapped, over the map, as the sibling's (drawn anew: design/119, all A):
     its picture and name, where it is, how it's had as pictures and names, what it still needs
     (needsOf, the «Needs» chips), what's still open there; in Free mode a piece can be marked had
     from it (a ladder's leads to the Inventory); a gauntlet or a boss takes you to fight it, a boss
     or an entry to the Journal. It follows its mark as the map moves (on a phone it lies along the
     map's foot); ×, Escape or a tap on the empty map close it. ── */
  let cardCtx = null;
  /* The things of the 100% a person gives or sells (js/how.js HOW), by the map's keys. With a save,
     only those the game has them sell now (js/completion.js wayOf, the Act's way, as Progress says
     it): Pebb's and Mort's wares are Grindle's in Act 3 and not before; Free mode, every one. */
  function givenBy(id, own) {
    const keys = [];
    const theirs = (w) => !!w && ((w.kind === 'shop' && w.vendor === id) || w.npc === id);
    // key: the map's; the way's key is HOW's ('tools:curveclaw', what savefile foundNow names).
    const scan = (cat, id, ways, key) => {
      if (own ? theirs(SS.completion.wayOf(ways, own, {}, cat + ':' + id).way) : (ways || []).some(theirs)) keys.push(key);
    };
    for (const [i, ways] of Object.entries(HW.HOW.pieces)) scan('pieces', i, ways, 'piece:' + i);
    for (const cat of ['tools', 'crests', 'skills', 'arts']) for (const [k, ways] of Object.entries(HW.HOW[cat])) scan(cat, k, ways, cat + ':' + k);
    // The area maps she sells (Squill; Shakra's are her card's list, js/spots.js EXTRAS).
    if (id !== 'shakra') SP.EXTRAS.forEach((x, i) => { if (x[0] === 'map' && x[5] && x[5].shop === id) keys.push('extra:' + i); });
    return keys;
  }
  // The pieces Free mode takes from the Inventory's ladders (js/app-progress.js freeView, LADDER).
  const LADDER_KINDS = ['mask-shard', 'spool-fragment', 'silk-heart', 'needle', 'crafting-kit', 'tool-pouch'];
  // The Seaswimmer had, as a save's open stations say it (js/rooms.js SEA).
  const SWIMS = 'seaswimmer Bay_Submersible';
  // Who trades outside the shops (js/people.js TRADE) whose trade is a way to something: their card says it.
  const TRADE_NOTE = ['couriers', 'druid', 'boatbug'];
  const listOf = (names, more) => names.slice(0, 6).join(', ') + (names.length > 6 ? ' ' + t('mapMore', { n: num(names.length - 6) }) : '') + (more || '');
  /* ── The card's parts (design/03-redesign.md, step 6, the card: design/119, all A) ──
     Who sells or gives a thing, by their figure (js/people.js GIVERS and the shops' keepers, from
     the game's files); Grindle has none yet: the shop's pin. Shakra her Journal portrait, Eva the
     herald. */
  const VENDOR_FIG = { pebb: 'people/bb-shopkeep', frey: 'people/bellhart-shopkeep', mort: 'people/pilgrim-rest-shop', 'twelfth-architect': 'people/architect',
    jubilana: 'people/city-merchant', sherma: 'people/sherma', grishkin: 'people/fleamember-short', cardinius: 'people/librarian-relic',
    'forge-daughter': 'people/forgedaughter', 'mottled-skarr': 'people/ant-merchant', scrounge: 'people/bellhart-relicdealer',
    squill: 'people/bay-shopkeep', boatbug: 'people/bay-boatbug' };
  const figOf = (id) => { const f = VENDOR_FIG[id] || (PE.GIVERS || {})[id];
    return f ? `assets/map/${f}.webp` : id === 'shakra' ? FACE('shakra') : id === 'eva' ? HERALD : PIN('pin_shop'); };
  // Who is someone of js/people.js rather than a shop or a giver of their own (Cardinius plays the melody).
  const PERSON_OF = { cardinius: 'librarian-relic' };
  // A vendor's or a giver's mark on the Map now (their first), or null.
  const whoMark = (id, list) => { const p = PERSON_OF[id];
    const m = list.find((x) => x.key === 'person:' + id || x.key.startsWith('person:' + id + ':') || x.key.startsWith('shop:' + id + ':')
      || (id === 'shakra' && x.layer === 'shakra') || x.key.startsWith('npc:' + (p || id) + ':'));
    return m ? m.key : null; };
  // The game's picture of a thing by its name's key (a gauntlet's reward): an item, a Crest, a Tool, a Silk Skill.
  const iconByKey = (k) => {
    if (!k) return null;
    for (const [xs, dir] of [[D.ITEMS, 'items'], [D.CRESTS, 'crests'], [D.TOOLS, 'tools'], [D.SKILLS, 'skills']]) {
      const x = (xs || []).find((y) => y.name && y.name.key === k);
      if (x) return `assets/icons/${dir}/${x.id}.webp`;
    }
    return null;
  };
  // A mark's own picture (its draw's first image), for a chip or a ware that leads to it.
  const markSrc = (m) => { const s = m && /src="([^"]+)"/.exec(m.draw('', '', '', '')); return s ? s[1] : null; };
  // An area's light: its map line (css/tokens.css --area-*), the spotlight's bone where none was measured.
  const areaVar = (a, part) => `var(--area-${String(a).toLowerCase().replace(/_/g, '-')}-${part}, var(${part === 'line' ? '--spotlight' : '--scene-glow'}))`;
  // A block lit by its area (its --area-line and --area-fill): Your game, Progress's walls and people.
  App.areaLight = (a) => ` style="--area-line:${areaVar(a, 'line')};--area-fill:${areaVar(a, 'fill')}"`;
  // The card's seal: the map's tick (TICK_SHAPE), scaled to its picture as a mark (design/120, 1 A).
  const SEAL = `<svg class="mp-card-seal" viewBox="-0.25 -0.25 0.5 0.5" aria-hidden="true">${TICK_SHAPE}</svg>`;
  // A wish's emblem, as the pane «Tareas» draws it (js/app-progress.js App.wishIcon).
  const wishIcon = (i) => (App.wishIcon && i >= 0 ? App.wishIcon(i) : 'assets/icons/wishes/board.webp');
  // Where a way leads: one mark shown, several as a focus (the first one's name).
  const toAttrs = (to) => (to.includes(',') ? `data-act="mapShotSee" data-value="${esc(to)}"` : `data-act="mapShow" data-value="${esc(to)}"`);
  const picOf = (src) => (src === 'dia' ? '<span class="mp-dia" aria-hidden="true"></span>' : src ? `<img src="${esc(src)}" alt="" loading="lazy">` : '');
  /* An item of how it's had (design/119, 2 A): its picture and name, a way to its mark when it has
     one; the full words as its tooltip. */
  const hiHtml = (x) => {
    const w = `${picOf(x.icon)}<span${x.nt === false ? '' : NT}>${esc(x.name)}</span>`;
    return x.to ? `<button type="button" class="mp-hi" ${toAttrs(x.to)} title="${esc(t('mapOnMapOf', { name: x.name }))}">${w}</button>`
      : `<span class="mp-hi"${x.tip ? ` title="${esc(x.tip)}"` : ''}>${w}</span>`;
  };
  // A price or a cost: the item's picture and the figure, its name for a screen reader.
  const costHtml = (icon, n, word) => `<span class="mp-price"><img src="${icon}" alt="">${esc(num(n))}<span class="sr-only"> ${esc(word)}</span></span>`;
  /* A requirement's chip (design/119, 5 A): its picture and name, a way to where it's had; one with
     no mark (an Act, the enemies freed) dashed and still. A verb or the words round the name
     (tpl: «take {name}») muted, the name as the game says it. */
  function chipHtml(n) {
    const name = `<span${NT}>${esc(n.name)}</span>`;
    let words = name;
    if (n.tpl) {
      const [a, b = ''] = t(n.tpl, { name: '\u0001', place: '\u0001', npc: '\u0001' }).split('\u0001');
      words = `${a ? `<span class="mp-chip-v">${esc(a)}</span>` : ''}${name}${b ? `<span class="mp-chip-v">${esc(b)}</span>` : ''}`;
    }
    if (n.n > 1) words += ` <span class="mp-chip-n">×${esc(num(n.n))}</span>`;
    const inner = picOf(n.icon || 'dia') + `<span class="mp-chip-w">${words}</span>`;
    return n.to ? `<button type="button" class="mp-chip" ${toAttrs(n.to)} title="${esc(t('mapOnMapOf', { name: n.name }))}">${inner}</button>`
      : `<span class="mp-chip is-plain">${inner}</span>`;
  }
  /* The «Needs» block: a chip per requirement; the ways of an «or» side by side, «or» before the
     second, a bracket on their left (design/119, 6 A). With a save only what's still missing (an
     «or» one of whose ways is met is met), none: no block; Free mode, every one. */
  const groupMet = (xs) => { const a = xs.filter((x) => x.alt !== 'b'), b = xs.filter((x) => x.alt === 'b');
    return (a.length && a.every((x) => x.met)) || (b.length && b.every((x) => x.met)); };
  function needsHtml(ns, own) {
    const shown = own ? ns.filter((n) => (n.grp ? !groupMet(ns.filter((x) => x.grp === n.grp)) : !n.met)) : ns;
    if (!shown.length) return '';
    const out = [], done = new Set();
    for (const n of shown) {
      if (!n.grp) { out.push(chipHtml(n)); continue; }
      if (done.has(n.grp)) continue;
      done.add(n.grp);
      const xs = shown.filter((x) => x.grp === n.grp), sides = [xs.filter((x) => x.alt !== 'b'), xs.filter((x) => x.alt === 'b')].filter((s) => s.length);
      out.push(sides.length < 2 ? sides[0].map(chipHtml).join('')
        : `<span class="mp-or">${sides.map((s, i) => `<span class="mp-alt">${i ? `<i>${esc(t('mapOr'))}</i>` : ''}${s.map(chipHtml).join('')}</span>`).join('')}</span>`);
    }
    return `<div class="mp-card-needs" role="group" aria-label="${esc(t('mapNeeds'))}"><span class="mp-needs-l" aria-hidden="true">${esc(t('mapNeeds'))}</span><span class="mp-needs-c">${out.join('')}</span></div>`;
  }
  // A wish's quest, by its WISHES index (its check's own, or the first of several).
  const questOf = (i) => { const c = CO.WISHES[i][2]; return c[0] === 'quest' ? c[1] : (c.slice(1).find((x) => x[0] === 'quest') || [])[1]; };
  /* Where a wish is had now, as a way to its mark: its first step while the save shows it there
     (js/people.js STEP, peopleHere: the Second Sentinel inert in Cog_10 until it's woken), else
     where it's taken (App.wishFrom: its Wishwall or who asks, the part still to take). */
  function wishTo(q, list, g, own) {
    const has = (k) => list.some((x) => x.key === k);
    const st = (PE.STEP || {})[q], mk = st && 'npc:' + st;
    if (st && own && own.peopleHere && own.peopleHere[st] === true && has(mk)) return mk;
    const f = App.wishFrom(q, new Set(g ? g.quests : []), new Set((own && own.taken) || []));
    return f.mark && has(f.mark) ? f.mark : null;
  }
  // The marks of a key (js/how.js KEYS, js/spots.js KEYS: the extras of its name), and its picture.
  const keyMarks = (nameKey, list) => list.filter((x) => x.key.startsWith('extra:') && ((SP.EXTRAS[+x.key.slice(6)] || [])[4] || {}).key === nameKey);
  const keyIcon = (nameKey) => { const x = SP.EXTRAS.find((e) => e[4] && e[4].key === nameKey && e[5] && e[5].icon); return x ? ICON(x[5].icon) : 'dia'; };
  /* What each of a shop's other conditions is (js/spots.js EXTRAS more.needs, the game's
     playerData flags: Frey's furnishings), as a chip: its words, its mark, and whether a save says
     it's met (the thing it is had; else the save's own field, when it keeps it). */
  const NEED_CHIP = {
    BelltownHouseVisited: () => ({ name: t('mapBellhome'), tpl: 'mapNeedVisited', key: 'INV_NAME_BELL_HOUSE_KEY' }),
    IsAnyRelicsDeposited: () => ({ name: t('mapScrounge'), tpl: 'mapNeedRelic', who: 'scrounge' }),
    LibrarianCollectionComplete: () => ({ name: t('mapCardinius'), tpl: 'mapNeedCollection', who: 'cardinius' }),
    BelltownFurnishingDesk: () => ({ extra: SP.EXTRAS.findIndex((x) => x[2] && x[2][1] === 'BelltownFurnishingDesk') }),
  };
  /* Everything a mark's thing waits for (design/119, 5 A), gathered from the data the site has:
     js/how.js (the way's wishes first, the abilities a shop asks for, its Act, what to bring; the
     keys a thing lies behind and the ability that goes round them), js/spots.js (OPENS: a wish
     taken or granted, an ability, the enemies freed; EXTRAS more: a shop's wishes and conditions;
     VARIANTS: the Ruined Tool; the key a lock takes, the Silkspear a silk wall), the wishes a
     wish on the card waits for (App.wishWaits), and js/requires.js when it's there (AREAS of the
     mark's area, MARKS of it, WISHES of each wish still open on the card), each once.
     → [{ kind: 'wish'|'item'|'key'|'ability'|'boss'|'event'|'act'|'other', name, icon, to (a mark
     key, several joined by commas, or null), alt ('a'|'b' within its grp, an «or»), grp, met, tpl, n }].
     met only with a save; a thing had (or taken away) waits for nothing. */
  function needsOf(key, own = all().own) {
    const { list, g } = all();
    const m = list.find((x) => x.key === key);
    if (!m || (g && m.got) || (own && m.lost)) return [];
    const out = [];
    const has = (k) => !!k && list.some((x) => x.key === k);
    const seen = new Set();
    const add = (n) => {
      const id = n.kind + '|' + lower(n.name);
      if (seen.has(id)) return;
      seen.add(id);
      out.push({ alt: null, grp: null, met: false, ...n, met: !!own && !!n.met });
    };
    // A wish, by its quest; to take (tpl) or done first. One by its WISHES index (a main objective checked by a flag has no quest).
    const wishNeed = (q, tpl) => { const i = wishOf(q);
      add({ kind: 'wish', q, name: i >= 0 ? pick(CO.WISHES[i][4]) : pick(QU.CHAIN[q].name), icon: wishIcon(i), to: wishTo(q, list, g, own), tpl,
        met: tpl ? (own && ((own.taken || []).includes(q) || (own.quests || []).includes(q))) : wishDone(g, q) }); };
    const wishNeedAt = (i) => { const q = questOf(i);
      if (q && QU.CHAIN[q]) wishNeed(q); else add({ kind: 'wish', name: pick(CO.WISHES[i][4]), icon: wishIcon(i), to: null, met: !!g && g.wishes.includes(i) }); };
    const artNeed = (id, extra = {}) => { const x = D.ARTS.find((a) => a.id === id);
      add({ kind: 'ability', name: pick(x.name), icon: `assets/icons/arts/${id}.webp`, to: has('arts:' + id) ? 'arts:' + id : null, met: own && (own.arts || []).includes(id), ...extra }); };
    const keyNeed = (nameKey, name, extra = {}) => { const ks = keyMarks(nameKey, list);
      add({ kind: 'key', name, icon: keyIcon(nameKey), to: ks.length ? ks.map((x) => x.key).join(',') : null, met: ks.some((x) => x.got), ...extra }); };
    const [cat, id] = key.split(':');
    // The thing's ways and keys (js/how.js), unless this mark is its other room (its note says why it's there).
    const HOWS = ['piece', 'tools', 'crests', 'skills', 'arts', 'everbloom'];
    if (HOWS.includes(cat) && !(m.note && !m.howWays)) {
      const ways = m.howWays || (cat === 'everbloom' ? HW.HOW.everbloom : waysOf(key));
      const { way, first, arts } = SS.completion.wayOf(ways, own, SS.savefile.ART_PD, cat === 'piece' ? 'pieces:' + id : cat + ':' + id);
      for (const i of first) wishNeedAt(i);
      for (const a of arts) artNeed(a);
      if (way && way.act && !(own && own.act >= way.act)) add({ kind: 'act', name: t('saveAct', { n: way.act }), icon: 'dia', to: null });
      if (way && way.bring) {
        const cyl = list.find((x) => x.melody === +id);
        add({ kind: 'item', name: pick(way.bring.name), icon: cyl ? markSrc(cyl) : 'dia', to: cyl ? cyl.key : null, tpl: 'mapNeedBring', met: cyl && cyl.got });
      }
      const need = cat === 'everbloom' ? null : ((HW.NEEDS[cat === 'piece' ? 'pieces' : cat] || {})[id]);
      if (need) {
        const grp = need.or ? 'how' : null;
        for (const k of need.keys) keyNeed(HW.KEYS[k].name.key, pick(HW.KEYS[k].name), grp ? { alt: 'a', grp } : {});
        for (const a of need.arts || []) artNeed(a);
        if (need.or) artNeed(need.or, { alt: 'b', grp });
      }
    }
    // Its other room a vendor's from an Act (js/spots.js ALSO: Pebb's, Mort's and Lumble's wares at Grindle's in Act 3).
    const aw = m.alsoWay;
    if (aw && aw.act && !(own && own.act >= aw.act)) add({ kind: 'act', name: t('saveAct', { n: aw.act }), icon: 'dia', to: null });
    // A Tool of several places (js/spots.js VARIANTS): the Ruined Tool repaired at one of them.
    const vars = cat === 'tools' && (SP.VARIANTS || {})['tools:' + id];
    if (vars) {
      const r = list.find((x) => x.key === 'extra:' + vars.item);
      add({ kind: 'item', name: pick(SP.EXTRAS[vars.item][4]), icon: r ? markSrc(r) : 'dia', to: r ? r.key : null, met: !!g && g.extras.includes(vars.item) });
    }
    // An extra a shop sells (js/spots.js EXTRAS more): the wishes first, its other conditions.
    const more = m.more || {};
    for (const q of more.after || []) wishNeed(q);
    for (const f of more.needs || []) {
      const c = NEED_CHIP[f] && NEED_CHIP[f]();
      if (!c) continue;
      const pv = own && own.peopleVars && f in own.peopleVars ? truthy(own.peopleVars[f]) : false;
      if (c.extra >= 0) {
        const x = list.find((y) => y.key === 'extra:' + c.extra);
        add({ kind: 'item', name: pick(SP.EXTRAS[c.extra][4]), icon: x ? markSrc(x) : 'dia', to: x ? x.key : null, met: pv || (!!g && g.extras.includes(c.extra)) });
      } else if (c.key) {
        const ks = keyMarks(c.key, list);
        add({ kind: 'event', name: c.name, tpl: c.tpl, icon: keyIcon(c.key), to: ks.length ? ks.map((x) => x.key).join(',') : null, met: pv });
      } else add({ kind: 'event', name: c.name, tpl: c.tpl, icon: figOf(c.who), to: whoMark(c.who, list), met: pv });
    }
    // A door a key opens, a silk wall Silkspear cuts.
    if (m.lockKey && SP.KEYS[m.lockKey]) keyNeed(SP.KEYS[m.lockKey].key, pick(SP.KEYS[m.lockKey]));
    if (m.layer === 'silkwall') {
      const s = D.SKILLS.find((x) => x.id === 'silkspear');
      add({ kind: 'ability', name: pick(s.name), icon: 'assets/icons/skills/silkspear.webp', to: has('skills:silkspear') ? 'skills:silkspear' : null, met: !!g && (g.skills || []).includes('silkspear') });
    }
    /* What the game waits for before it puts this there (js/spots.js OPENS): a wish taken (a room
       whose only door it opens too), a wish granted, an ability, the enemies freed. With a save
       that read it, met once the game has it. */
    const o = (SP.OPENS || {})[key];
    if (o) {
      const read = own && own.opensRead, yes = read && own.opens.includes(key);
      const n0 = out.length;
      if (o.wish) wishNeed(o.wish, 'mapNeedTake');
      else if (o.after) wishNeed(o.after);
      else if (o.art) artNeed(o.art);
      else if (o.freed) { const e = BOOK_KEY.get(o.freed); add({ kind: 'event', name: pick(e.name), tpl: 'mapNeedFree', icon: FACE(e.id), to: null }); }
      if (read) for (const n of out.slice(n0)) n.met = !!yes;
    }
    if (m.water) App.reelNeeds(m, own).forEach((n) => add({ ...n, to: has(n.to) ? n.to : null }));
    // The wishes still open on the card: the ones each waits for (App.wishWaits; a Wishwall's own steps say them).
    const quests = [...new Set([...(m.quests || []), ...(m.quest ? [m.quest] : [])])].filter((q) => !wishDone(g, q));
    if (App.wishWaits && m.layer !== 'wishwall') {
      for (const q of quests) for (const j of App.wishWaits(wishOf(q), g)) wishNeedAt(j);
    }
    /* js/requires.js, when the build carries it: its requirements of the area, of this mark and of
       the card's open wishes; on the card of who offers them (not a wish's own item or place, nor a
       boss's fight), the things each asks to be brought, each a way to where it lies (ASKS). */
    const RQ = SS.requires;
    if (RQ) {
      const area = R.areaOf(m.scene) || m.area, base = key.split(':').slice(0, 2).join(':');
      const offers = cat !== 'task' && cat !== 'boss' ? quests : [];
      const lists = [(RQ.AREAS || {})[area], (RQ.MARKS || {})[key] || (RQ.MARKS || {})[base] || (m.chk && (RQ.MARKS || {})[m.chk]), ...quests.map((q) => (RQ.WISHES || {})[q]),
        ...offers.map((q) => ((RQ.ASKS || {})[q] || []).map((r) => ({ ...r, tpl: 'mapNeedBring' })))];
      // Of two Acts (the area's and the thing's own) only the later: Act 3 has Act 2 behind it.
      const actOfReq = (r) => (r.kind === 'act' && !r.alt ? Number((/^ACT_(\d)/.exec((r.name || {}).key) || [])[1]) || 0 : 0);
      const lastAct = Math.max(0, ...lists.flatMap((l) => (l || []).map(actOfReq)));
      lists.forEach((l, li) => (l || []).forEach((r) => {
        if (actOfReq(r) && actOfReq(r) < lastAct) return;
        const name = r.name && typeof r.name === 'object' ? pick(r.name) : String(r.name || '');
        if (!name) return;
        const tos = String(r.to || '').split(',').filter(has);
        if (r.tpl && tos.includes(key)) return;
        // Nor a wish this game can't have: Liquid Lacquer waits for Queen's Egg, but not in Steel Soul (Liquid_Lacquer_(Wish).wiki).
        if (r.kind === 'wish' && CO.WISHES.some((w, i) => w[4].en === r.name.en && App.wishShut(questOf(i), own))) return;
        const wi = r.kind === 'wish' ? CO.WISHES.findIndex((w) => w[4].en === r.name.en) : -1;
        add({ kind: r.kind || 'other', q: wi >= 0 ? questOf(wi) : undefined, name, icon: reqIcon(r, tos[0] && list.find((x) => x.key === tos[0])), to: tos.length ? tos.join(',') : null, n: r.n, tpl: r.tpl,
          alt: r.alt || null, grp: r.alt ? 'rq' + li : null, met: !!own && !!own.needsRead && r.check != null && (own.needs || []).includes(r.check) });
      }));
    }
    return out;
  }
  // A js/requires.js requirement's picture: by its kind and the game's key of its name, else its mark's.
  function reqIcon(r, mark) {
    const k = (r.name || {}).key, en = (r.name || {}).en;
    const same = (n) => n && ((k && n.key === k) || (en && n.en === en));
    if (r.kind === 'wish') { const i = CO.WISHES.findIndex((w) => same(w[4])); if (i >= 0) return wishIcon(i); }
    if (r.kind === 'ability') {
      const a = D.ARTS.find((x) => same(x.name)); if (a) return `assets/icons/arts/${a.id}.webp`;
      const s = D.SKILLS.find((x) => same(x.name)); if (s) return `assets/icons/skills/${s.id}.webp`;
    }
    if (r.kind === 'key' && k) { const ic = keyIcon(k); if (ic !== 'dia') return ic; }
    if (r.kind === 'boss') { const f = SS.enemies.FOES.find((x) => same(x.name)), e = f && bookOfFoe(f.id); if (e) return FACE(e.id); }
    return markSrc(mark) || 'dia';
  }
  function cardHtml(key) {
    const c = cardCtx || {};
    const { list } = all();
    const own = c.own, g = c.g;
    const state = (x) => `<span class="mp-card-state">${esc(x)}</span>`;
    // What how it's had names already: the Needs don't name a wish again, nor the line of where a name (design/118's fixes: each thing once).
    const said = new Set();
    const hi = (x) => { said.add(x.name); return hiHtml(x); };
    /* An action (design/119, 4 A): its picture and one word, the full words as its accessible name
       and tooltip. */
    const ab = (icon, word, long, act, value, more = '') => `<button type="button" class="mp-ab" data-act="${act}" data-value="${esc(value)}" aria-label="${esc(long)}" title="${esc(long)}"${more}>${icon}<span aria-hidden="true">${esc(word)}</span></button>`;
    const abImg = (src, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="${src}" alt="">`;
    const fightAb = (act, value, word = t('mapFightShort'), long = t('mapFight')) => (App.VIEWS.includes('fight') ? ab(abImg('assets/needles/4.png', 'is-needle'), word, long, act, value) : '');
    const journalAb = (id) => ab(abImg(ICON('hornet_inv_pane_icons_0003_journal')), t('navJournal'), t('mapToJournal'), 'mapJournal', id);
    // The wishes still open of those asked here, one name per wish (Broodfeast's two quests, a «Pre» and its own are one).
    const openWishes = (quests) => [...new Set(quests.filter((q) => !wishDone(g, q)).map((q) => wishOf(q)))].filter((i) => i >= 0);
    // Each as its emblem and name (design/119, 2 A); to: a way to where it's taken, when it's not here.
    const wishItems = (quests, to = false) => openWishes(quests).map((i) => {
      const q = questOf(i);
      return { i, icon: wishIcon(i), name: pick(CO.WISHES[i][4]), to: to && q ? wishTo(q, list, g, own) : null };
    });
    /* Each wish of who offers it, with its own round pin to where it's done (step 6i, 3 A): a hunt's
       rooms, or the things it asks for. Only once it can be: taken, or nothing known to be missing
       before it's offered (its Act, what posts it, js/requires.js WISHES: the wish before it…). */
    const offered = (i, q) => {
      const n = App.wishNext ? App.wishNext(q, own) : null;
      if (CO.WISHES[i][1] > own.act || (n && !n.posted && !n.free)) return false;
      const rs = own.needsRead ? (((SS.requires || {}).WISHES || {})[q] || []).filter((r) => r.check != null).map((r) => ({ alt: r.alt, met: (own.needs || []).includes(r.check) })) : [];
      const either = rs.filter((r) => r.alt);
      return rs.every((r) => r.alt || r.met) && (!either.length || groupMet(either));
    };
    const wishRow = (x, quests) => {
      const q = quests.filter((k) => wishOf(k) === x.i && !wishDone(g, k)).find((k) => HUNTS[k] || list.some((y) => y.quest === k && isAsked(y)));
      const can = q && (!own || (own.taken || []).includes(q) || offered(x.i, q));
      let pin = '';
      if (can && HUNTS[q]) pin = App.mapHuntKeys(q).length ? `<button type="button" class="hj-pin" data-act="mapHunt" data-value="${esc(q)}" aria-label="${esc(t('mapHuntGo', { wish: x.name }))}" title="${esc(t('mapHuntGo', { wish: x.name }))}">${App.pin}</button>` : '';
      else if (can) pin = App.groupPin('wish:' + q, list.filter((y) => y.quest === q && isAsked(y)).map((y) => y.key), x.name, 'hj-pin');
      return `<span class="mp-wish">${hi(x)}${pin}</span>`;
    };
    /* A step as the Tasks tab draws it (js/app-progress.js stepHtml; design/118, 2 A): its picture,
       its words a way to its marks on the Map (one shown, several as a focus; a wish, to where it's
       taken), its count with a save, how many it takes in Free mode. */
    const stepLine = (s, live) => {
      const pic = `<img class="pg-step-ic" src="${s.icon}" alt="" loading="lazy">`;
      let to = null;
      if (s.wish != null) {
        const q = questOf(s.wish), mk = q && wishTo(q, list, g, own);
        to = mk ? { act: 'mapShow', value: mk } : null;
      } else if (s.keys && s.keys.length) to = s.keys.length === 1 ? { act: 'mapShow', value: s.keys[0] } : { act: 'mapShotSee', value: s.keys.join(',') };
      const words = `${pic}<span${s.wish != null ? NT : ''}>${esc(s.text)}</span>`;
      const count = !s.of ? '' : live ? `<span class="pg-step-n"><b>${num(Math.min(s.n || 0, s.of))}</b>/${num(s.of)}</span>` : s.said ? '' : `<span class="pg-step-n">${num(s.of)}</span>`;
      return (s.wish != null ? `<span class="pg-step-w">${esc(t('pgAfter'))}</span> ` : '')
        + (to ? `<button type="button" class="pg-step" data-act="${to.act}" data-value="${esc(to.value)}">${words}</button>` : `<span class="pg-step is-plain">${words}</span>`) + count;
    };
    /* Each wish here not on its Wishwall yet, its next step (App.wishNext, as the Tasks tab's rows:
       design/117, design/118 2 A); in Free mode, its first. */
    const wishSteps = (quests) => {
      if (!App.wishNext) return '';
      const out = [];
      for (const i of openWishes(quests)) {
        const q = questOf(i), n = q && App.wishNext(q, own || null);
        if (!n || n.posted || !n.steps.length) continue;
        const k = n.free ? 0 : n.next;
        out.push(`<span><span${NT}>${esc(pick(CO.WISHES[i][4]))}:</span> ${stepLine(n.steps[k], !n.free)}</span>`);
      }
      return out.length ? `<span class="mp-card-steps">${out.join('')}</span>` : '';
    };
    // The hunts still open among the wishes asked here: a way to each one's grounds (design/103, 1 A).
    const huntAbs = (quests) => [...new Set(quests)].filter((q) => HUNTS[q] && !wishDone(g, q) && App.mapHuntKeys(q).length)
      .map((q) => ab(abImg('assets/icons/wishes/hunt.webp'), t('mapHuntShort'), t('mapHuntGo', { wish: pick(QU.CHAIN[q].name) }), 'mapHunt', q)).join('');
    // A count in the state row, as the Progress meters and the Cogheart Pieces read it: «Ragpelt 3/25» (design/118, 3 A).
    const count = (what, n, of) => `${what} ${num(Math.min(n, of))}/${num(of)}`;
    // An entry's state with a save or Free mode's marks: not encountered, its kills of those the Journal asks, or encountered.
    const jn = App.journalNow ? App.journalNow() : null;
    const killsState = (e, k) => (!jn ? '' : state(k === undefined ? t('hjState_unseen') : e.kills != null ? count(t('mapDefeated'), k, e.kills) : t('hjState_seen')));
    // Two sentences of a card's note, one after the other.
    const then = (a, b) => (a && b ? a + (/[.!?)]$/.test(a) ? ' ' : '. ') + b : a || b);
    // Only in a gauntlet's waves (js/spots.js JOURNAL): which ones, and whether this game has won them all.
    const wavesNote = (ids) => {
      if (!ids || !ids.length) return '';
      const named = ids.filter(Boolean);
      if (!named.length) return t('mapBeastWavesAny');
      return t('mapBeastWaves', { fight: listOf(named.map((id) => App.gauntletName(id))) })
        + (g && named.every((id) => g.gauntlets.includes(id)) ? ` (${t('mapDone')})` : '');
    };
    const npcName = (id) => (HW.NPCS[id] ? pick(HW.NPCS[id]) : id);
    const whoItem = (id, name = npcName(id)) => ({ icon: figOf(id), name, to: whoMark(id, list), nt: name === npcName(id) });
    const bossItem = (foe) => { const f = FOE.get(foe), e = bookOfFoe(foe), mk = list.find((x) => x.layer === 'boss' && (x.foe === foe || x.key === 'boss:' + foe));
      return { icon: e ? FACE(e.id) : null, name: f ? pick(f.name) : foe, to: mk && mk.key !== key ? mk.key : null }; };
    /* A gauntlet's reward: the thing it drops (an extra's mark: more.fight), or the mark of that name
       in its room, else in its area; with none, its name and the game's picture of it. */
    const rewardItem = (x) => {
      const nm = pick(x.reward), ar = R.areaOf(x.scene) || x.area;
      const r = list.find((y) => y.fight === x.id) || list.find((y) => y.key !== key && y.name === nm && lower(y.scene) === lower(x.scene))
        || list.find((y) => y.key !== key && y.name === nm && (R.areaOf(y.scene) || y.area) === ar);
      return r ? { icon: markSrc(r), name: r.name, to: r.key } : { icon: iconByKey(x.reward.key), name: nm, tip: t('ftReward') };
    };
    // How a thing of js/how.js is had: the way wayOf picks for this game, as pictures and names and its price.
    const wayHtml = (w) => {
      if (!w) return '';
      const xs = [];
      if (w.kind === 'shop') xs.push(whoItem(w.vendor));
      else if (w.kind === 'wish') { xs.push({ icon: wishIcon(w.wish), name: pick(CO.WISHES[w.wish][4]), to: wishTo(w.quest, list, g, own) }); if (w.by) xs.push(whoItem(w.by)); }
      else if (w.kind === 'boss') xs.push(bossItem(w.foe));
      else if (w.kind === 'craft') xs.push({ icon: null, name: t('howCraft'), nt: false });
      else if (w.kind === 'npc') xs.push(whoItem(w.npc));
      else if (w.kind === 'challenge') xs.push(whoItem(w.npc, t('howChallenge', { npc: npcName(w.npc) })));
      else if (w.kind === 'fleas') xs.push(whoItem(w.npc, w.fleas === 'all' ? t('howFleasAll', { npc: npcName(w.npc) }) : t('howFleas', { npc: npcName(w.npc), n: num(w.fleas) })));
      return xs.map(hi).join('') + (w.price ? costHtml('assets/icons/items/rosaries.webp', w.price, t('rosaries')) : '')
        + (w.craftmetal ? costHtml('assets/icons/items/craftmetal.webp', w.craftmetal, itemName('craftmetal')) : '')
        + (w.paleOil ? costHtml('assets/icons/items/pale-oil.webp', w.paleOil, itemName('pale-oil')) : '');
    };
    /* How one of Sea of Sorrow's islands is reached (js/spots.js SEA), on its stop's card and its
       area's: the Boatbug and her fare, until a save has the Seaswimmer (free), her own Needs
       chip then said already; that another island's spyglass finds it (which, in Needs), until it's found; the stop the Dauntilus is boarded from. */
    const seaWay = (c, area, open) => {
      const x = SP.SEA[area];
      if (!x) return;
      if (x.price && !(own && own.lit.includes(SWIMS))) { c.boat = true; c.how += wayHtml({ kind: 'shop', vendor: 'boatbug', price: x.price }); }
      if (x.spy && !open) c.note = then(c.note, t('mapSeaSpy'));
      if (x.from) c.note = then(c.note, t('mapSeaFrom', { place: pick(x.from), swim: t('mapPlace_seaswimmer') }));
    };
    const notBoat = (c) => (n) => !(c.boat && n.to === 'shop:boatbug:0');
    const card = { art: '', name: '', area: '', tags: [], subs: [], had: null, sr: '', how: '', note: '', steps: '', needs: '', states: '', acts: '' };
    if (key.startsWith('area:')) {
      const id = key.slice(5), a = AREA_NAMES().find((x) => x.id === id);
      if (!a) return '';
      card.name = areaName(id);
      card.art = badge('maps', GLYPH.map);
      card.area = id;
      const inArea = list.filter((m) => m.scene && R.areaOf(m.scene) === id);
      const hundred = inArea.filter((m) => HUNDRED.includes(m.layer) && !closed(m, g)).length;
      const visited = own ? a.rooms.filter((s) => own.visited.some((v) => lower(v) === lower(s))).length : null;
      card.area = '';
      card.subs = [visited != null ? t('mapAreaRooms', { n: num(visited), m: num(a.rooms.length) }) : t('mapAreaRoomsAll', { m: num(a.rooms.length) }),
        own && MAPPABLE.has(id) && !mapped(own).has(id) ? t('mapUnmapped') : ''];
      card.glow = id;
      // Its counts, a zero left out (design/118, 7 A).
      const journal = own ? inArea.filter((m) => m.layer === 'journal' && !closed(m, g)).length : 0;
      const gauntlets = inArea.filter((m) => m.layer === 'gauntlet' && !closed(m, g)).length;
      card.note = [hundred ? t('mapAreaHundred', { n: num(hundred) }) : '', journal ? t('mapAreaJournal', { n: num(journal) }) : '',
        gauntlets ? t('mapAreaGauntlets', { n: num(gauntlets) }) : ''].filter(Boolean).join(' · ');
      seaWay(card, id, own && list.some((m) => m.layer === 'seaswimmer' && !m.off && R.areaOf(m.scene) === id));
      card.needs = needsHtml(areaNeeds(id, own).filter(notBoat(card)), own);
      return cardShell(card);
    }
    const m = list.find((x) => x.key === key);
    if (!m) return '';
    card.art = m.draw('', '', '', '');
    card.name = m.name;
    // The area of the room the mark is in, as the area cards count it (the Progress tab keeps its own, js/collectibles.js WHERE).
    const area = R.areaOf(m.scene) || m.area;
    card.area = area;
    const kind = key.split(':')[0];
    // Under the name, where: the Act and what the mark is beside its name (a giver's «Makes a wish» goes, their wishes saying it).
    const act = m.act ? t('saveAct', { n: m.act }) : '';
    card.tags = [act];
    // A lock's key and a silk wall's Silkspear are Needs chips; a task's wish is how it's had.
    card.subs = [kind === 'giver' || kind === 'task' || kind === 'hunt' || m.lockKey || m.layer === 'silkwall' ? '' : m.sub];
    // Had, with a save (or Free mode's marks): a tick on the picture, the words for a screen reader.
    const hadIs = (no = 'invMissing', yes = 'pgGot') => { if (g) { card.had = !!m.got; card.sr = t(m.got ? yes : no); } };
    if (kind === 'piece') {
      const i = Number(key.split(':')[1]);   // its other room's too ('piece:<i>:<vendor>')
      card.how = m.alsoWay ? wayHtml(m.alsoWay) : m.note ? '' : wayHtml(SS.completion.wayOf(HW.HOW.pieces[i], own, SS.savefile.ART_PD, 'pieces:' + i).way);
      card.note = m.note || '';
      hadIs();
      /* In Free mode a piece is marked here, but those of a ladder (masks, silk, the Silk Hearts, the
         Needle, the Kit, the Pouch) follow the Inventory's levels, as on Progress: the way there. */
      if (!own && LADDER_KINDS.includes(m.layer)) card.acts = `<a class="mp-ab" href="${App.here(App.hashFor('game'))}" data-act="view" data-value="game" aria-label="${esc(t('mapSetInInv'))}" title="${esc(t('mapSetInInv'))}">${abImg('assets/hud/mask.png')}<span aria-hidden="true">${esc(t('navGame'))}</span></a>`;
      else if (!own) {
        card.acts = ab('<span class="mp-ab-box" aria-hidden="true"></span>', t('pgGot'), t('mapMark'), 'mapMark', i, ` aria-pressed="${!!m.got}"`);
      }
      // The melody's cylinder is a Needs chip («bring the Sacred Cylinder»).
    } else if (['tools', 'crests', 'skills', 'arts', 'everbloom'].includes(kind)) {
      // A variant's place (js/spots.js VARIANTS): its own way, then what it takes.
      const ways = m.howWays || (kind === 'everbloom' ? HW.HOW.everbloom : waysOf(key));
      card.how = m.alsoWay ? wayHtml(m.alsoWay) : m.note && !m.howWays ? '' : wayHtml(SS.completion.wayOf(ways, own, SS.savefile.ART_PD, kind === 'everbloom' ? 'everbloom' : key.split(':').slice(0, 2).join(':')).way);
      card.note = [m.note, m.noteAfter].filter(Boolean).join(' · ');
      hadIs();
      // Outside the 100% (an upgrade, a lent or given-up Tool, the abilities it doesn't list): a state (design/118, 5 A).
      if (m.out) card.states += state(t('mapToolsOut'));
      /* In Free mode it's marked here too, the Inventory's own marks (App.freeMark): a variant's or
         another room's mark is the one thing (chk). A Tool sharing its slot with its upgrade
         (js/collectibles.js COUNTED) is that slot, none, had, upgraded, and the card says which.
         The Hunter Crest is always had. */
      const [, id] = (m.chk || m.key).split(':');
      if (!own && g && !(kind === 'crests' && id === 'hunter')) {
        const twin = kind === 'tools' ? CO.COUNTED.find((ids) => ids.length > 1 && ids.includes(id)) : null;
        const on = twin ? twin.some((x) => g.tools.includes(x)) : !!m.got;
        if (twin && !D.TOOLS.find((x) => x.id === twin[1]).replaces && on) {
          const up = g.tools.includes(twin[1]), x = D.TOOLS.find((y) => y.id === twin[up ? 1 : 0]);
          card.states += state(t(up ? 'mapTwinUp' : 'mapTwinHad', { tool: pick(x.name) }));
        }
        card.acts = ab('<span class="mp-ab-box" aria-hidden="true"></span>', t('pgGot'), t('mapMark'), 'mapMark', kind === 'everbloom' ? kind : kind + ':' + id, ` aria-pressed="${on}"`);
      }
    } else if (kind === 'pin') {
      if (m.off) card.states = state(m.shut);
      card.tags = [];
      card.subs = [m.layer === 'ventrica' || m.layer === 'seaswimmer' ? t('mapPlace_' + m.layer) : ''];
      if (m.layer === 'seaswimmer') seaWay(card, area, own && !m.off);
    } else if (kind === 'gaunt') {
      const x = m.gauntlet, n = x.waves.length;
      card.tags = [t(n === 1 ? 'ftWaves1' : 'ftWaves', { n: num(n) })];
      if (x.reward) card.how = hi(rewardItem(x));
      hadIs('mapNotDone', 'mapDone');
      card.acts = fightAb('mapFight', x.id);
    } else if (kind === 'boss') {
      hadIs('mapNotBeaten', 'mapBeaten');
      card.note = m.note || m.noteAfter || '';   // where it waits now (js/spots.js ALSO, PLACES), or where it may come back to
      // Its gauntlets, if its fight is one (or several): their waves, their reward, each on Fight.
      const xs = m.gauntlets || [], n = xs.reduce((k, x) => k + x.waves.length, 0), rx = xs.find((x) => x.reward);
      if (xs.length) card.tags = [act, t(n === 1 ? 'ftWaves1' : 'ftWaves', { n: num(n) })];
      /* The wish whose place is this fight (Fatal Resolve, A Vassal Lost, Hero's Call... WISH_FIGHT),
         while it's open, its emblem a way to where it's taken; unless what brings the fight is that
         wish (OPENS), whose chip says it once (design/118's fixes: its wish once, one way). */
      const opens = (SP.OPENS || {})[key], said = opens && (opens.wish || opens.after);
      const wishes = m.quests && !(said && m.quests.every((q) => wishOf(q) === wishOf(said))) ? wishItems(m.quests, true) : [];
      card.how = [rx ? hi(rewardItem(rx)) : '', ...wishes.map(hi)].join('');
      card.acts = (!App.VIEWS.includes('fight') ? '' : xs.length ? xs.map((x) => fightAb('mapFight', x.id, xs.length > 1 ? App.gauntletName(x.id) : t('mapFightShort'),
        xs.length > 1 ? `${t('mapFight')}: ${App.gauntletName(x.id)}` : t('mapFight'))).join('') : fightAb('mapFoe', m.foe))
        + (m.entry ? journalAb(m.entry) : '');
    } else if (kind === 'bell') {
      hadIs('mapNotRung', 'mapRung');
    } else if (kind === 'npc') {
      /* Everyone else: their name and where. The game's own prompt on a spot (js/people.js notes:
         the Second Sentinel inert in Cog_10, «Insert Cogwork Heart?») in quotes, as the game's
         (design/118, 4 A), and there, with a save, the Cogheart Pieces held. */
      const x = m.person;
      const lines = (x.notes || {})[lower(m.scene)];
      if (lines) {
        const sn = own && own.sentinel;
        card.note = lines.map((l) => t('mapPrompt', { text: pick(l) })).join(' ');
        card.states = x.id === 'song-knight' && sn && sn.read && !sn.woke ? state(`${t('roadCogPieces')} ${num(Math.min(3, sn.pieces))}/3`) : '';
      }
    } else if (kind === 'shop' || kind === 'person' || kind === 'shakra') {
      const id = m.npc;
      /* What's left here for you: the wares as their pictures, each a way to its mark (design/119,
         2 A); with a save, nothing left (all its things had, its wishes done) is one state (design/118,
         6 A). What they trade says what they're for when it's a way (TRADE_NOTE). */
      let left = false;
      if (m.trade) {
        card.note = TRADE_NOTE.includes(m.trade) ? t('mapTrade_' + m.trade) : '';
        // The Boatbug: her fares, and where only she goes; in the brig, how she's back; back, her game.
        if (m.trade === 'boatbug' && m.scene !== 'bay_01') card.note = t('mapTrade_boatbugCell');
        else if (m.trade === 'boatbug') {
          const fares = Object.values(SP.SEA).map((x) => x.price).filter(Boolean), raft = SP.SEA.BAY_LOCATION_RAFT, wish = QU.CHAIN['Obtain Lightning Shield'];
          card.note = own && own.lit.includes(SWIMS) ? t('mapTrade_boatbugBack')
            : then(t('mapTrade_boatbug', { a: num(Math.min(...fares)), b: num(Math.max(...fares)) }), t('mapSeaRaft', { place: pick(raft.name), n: num(raft.price), wish: pick(wish.name) }));
        }
      } else if (id === 'shakra') {
        // Her maps (js/spots.js EXTRAS: the maps with a price), by their areas.
        const bought = new Set(own ? own.maps : []), hers = SHAKRA_MAPS.map((x) => x[2][1].slice(3, -3));
        const maps = hers.filter((f) => !bought.has(f)).map((f) => areaName(SP.MAPS[f])).filter(Boolean);
        card.note = own ? (maps.length ? t('mapShakraLeft', { list: listOf(maps) }) : '') : t('mapShakraNote', { n: num(hers.length) });
        left = !own || maps.length > 0;
      } else if (id === 'scrounge') {
        card.note = t('mapScroungeNote');
        left = true;
      } else {
        const things = givenBy(id, own).map((k) => list.find((x) => x.key === k)).filter((x) => x && (!g || !x.got));
        card.how = things.length ? `<span class="mp-wares" role="group" aria-label="${esc(t(g ? 'mapSellsLeftL' : 'mapSellsL'))}">${things.map((x) =>
          `<button type="button" class="mp-ware" data-act="mapShow" data-value="${esc(x.key)}" aria-label="${esc(x.name)}" title="${esc(x.name)}">${picOf(markSrc(x) || 'dia').replace('<img ', x.layer === 'needle' ? '<img class="is-needle" ' : '<img ')}</button>`).join('')}</span>` : '';
        left = things.length > 0;
      }
      // Where they are now (js/spots.js ALSO: Plinney, gone from Bellhart in Act 3).
      if (m.note) card.note = card.note ? m.note + '. ' + card.note : m.note;
      if (m.quests) { const ws = wishItems(m.quests); card.how += ws.map((x) => wishRow(x, m.quests)).join(''); left = left || ws.length > 0; }
      if (g && !left && !m.trade) card.states = state(t('mapNothingLeft'));
    } else if (kind === 'board' || kind === 'giver') {
      /* A Wishwall: the wishes still open, and each one not on it yet with its next step, a way to
         it (wishSteps: design/118, 2 A). Who asks in person: their wishes, what each waits for in
         Needs. None left: a state. */
      const wall = kind === 'board', ws = wishItems(m.quests);
      card.how = ws.slice(0, 6).map((x) => wishRow(x, m.quests)).join('') + (ws.length > 6 ? `<span class="mp-hi-more">${esc(t('mapMore', { n: num(ws.length - 6) }))}</span>` : '');
      if (wall) card.steps = wishSteps(m.quests);
      if (g && !ws.length) card.states = state(t('mapNothingLeft'));
    } else if (kind === 'hunt') {
      // Which wish, who drops it here (more than two kinds, as a dozen of pilgrims: their portraits
      // alone, on one line), how many Hornet has; the rooms that have no mark, by «Hunt».
      const few = m.foes.length <= 2, foeName = (id) => esc(pick(BOOK.get(id).name));
      card.how = hi({ icon: wishIcon(wishOf(m.quest)), name: pick(QU.CHAIN[m.quest].name), to: wishTo(m.quest, list, g, own) });
      card.steps = `<span class="mp-card-steps mp-foes">${m.foes.map(([id, n]) => `<span class="mp-foe" title="${foeName(id)}">${portrait(id)}<span class="${few ? '' : 'sr-only'}"${NT}>${foeName(id)}</span><span class="pg-step-n">×${num(n)}</span></span>`).join('')}</span>`;
      card.states = state(count(m.name, (own.carried || {})[HUNTS[m.quest][0]] || 0, huntAsk(m.quest).n));
      if (m.rest) card.acts = huntAbs([m.quest]);
    } else if (kind === 'task') {
      // What it's for (the wish, a way to where it's taken: the Wishwall, or who asks), whether it's done.
      if (!m.steps && QU.CHAIN[m.quest]) { const i = wishOf(m.quest);
        card.how = hi({ icon: wishIcon(i), name: i >= 0 ? pick(CO.WISHES[i][4]) : pick(QU.CHAIN[m.quest].name), to: wishTo(m.quest, list, g, own) }); }
      if (m.alt && ALT_BY[m.alt.by]) card.note = t(ALT_BY[m.alt.by][+m.alt.open], { foe: pick(m.alt.foe) });
      /* An objective's steps on this point, in order: each objective once (two steps of one share its
         name), with a save done or the one this game is on. */
      if (m.steps) {
        const names = [];
        for (const j of m.steps) {
          const nm = pick(QU.CHAIN[SP.TASKS[j][1]].name), done = !!g && (g.tasks || []).includes(j);
          const prev = names.find((x) => x.nm === nm);
          if (prev) prev.done = prev.done && done; else names.push({ nm, done });
        }
        const cur = g ? names.find((x) => !x.done) : null;
        card.note = t('mapSteps', { list: names.map((x) => (g && x.done ? `${x.nm} (${t('mapDone')})` : x === cur ? `${x.nm} (${t('mapStepNow')})` : x.nm)).join(', ') });
      }
      if (isAsked(m)) hadIs(); else if (m.layer === 'wspot') hadIs('mapNotDone', 'mapWishGranted'); else hadIs('mapNotDone', 'mapDone');
    } else if (kind === 'extra') {
      const more = m.more || {};
      // How it's had: who sells it and the price, the fight that drops it, the gauntlet it's the reward of.
      if (more.shop) card.how = wayHtml({ kind: 'shop', vendor: more.shop, price: more.price });
      else if (more.vendor) card.how = wayHtml({ kind: 'shop', vendor: more.vendor, price: more.price });
      else if (more.how && more.how.kind === 'reelbugs' && App.reelWho) card.how = hi(App.reelWho());
      else if (more.how && more.how.kind === 'boss') card.how = hi(bossItem(more.how.foe));
      else if (more.fight) { const gx = list.find((y) => y.key === 'gaunt:' + more.fight);
        card.how = hi({ icon: gx ? markSrc(gx) : null, name: App.gauntletName(more.fight), to: gx ? gx.key : null }); }
      card.note = m.note || '';
      // Eva's: the slots it needs, and with a save how many are open.
      if (m.eva) card.note = m.eva.slots ? t('mapEvaSlots', { npc: pick(HW.NPCS.eva), n: num(m.eva.slots), crest: pick(D.CRESTS.find((c) => c.id === 'hunter').name) }) : t('mapEvaMeet', { npc: pick(HW.NPCS.eva) });
      hadIs();
      // With a save, the slots open as a count, as the others (design/118, 3 A).
      if (own && m.eva && m.eva.slots && !m.got) card.states += state(count(t('mapEvaOpen'), own.evaSlots || 0, m.eva.slots));
      // The Sacred Cylinder: who takes it, and the melody it teaches, each a way to its mark.
      if (m.melody != null) {
        const mel = list.find((x) => x.key === 'piece:' + m.melody);
        card.how += hi(whoItem('cardinius', t('mapCardinius'))) + hi({ icon: mel ? markSrc(mel) : null, name: pick(CO.PIECES[m.melody][4]), to: mel ? mel.key : null });
      }
      // What a Tool's variants are made from: the places it's repaired in, each a way to it.
      if (m.ruinedOf) {
        const tid = m.ruinedOf.slice(6), ks = list.filter((x) => x.chk === m.ruinedOf && x.key !== key);
        card.how = ks.map((x) => { const i = SP.VARIANTS[m.ruinedOf].at.findIndex(([, , s]) => s === x.scene);
          const w = ((trapOf(tid).variants[i] || {}).way) || {};
          return hi(w.kind === 'shop' ? { ...whoItem(w.vendor), to: x.key } : { icon: markSrc(x), name: variantPlace(tid, i, x.scene), to: x.key, nt: false }); }).join('');
      }
    } else if (kind === 'beast') {
      const e = BOOK.get(m.entry), k = jn ? jn.journal[e.id] : undefined;
      card.note = [t('mapBeastHere', { n: num(m.n) }), m.before3 ? t('mapLostAct3') : '', wavesNote(m.waves)].filter(Boolean).join(' · ');
      /* What it gives here for a hunt still open (js/spots.js HUNTS), and with the wish taken how
         many Hornet has of how many (js/savefile.js carried: the quest's count, the thing held). */
      let counts = '';
      for (const [q, [item, at]] of Object.entries(HUNTS)) {
        const a = ((QU.CHAIN[q] || {}).asks || []).find((x) => x.save === item);
        if (!a || wishDone(g, q) || !at.some(([k2, s]) => k2 === e.key && lower(s) === lower(m.scene))) continue;
        card.note = then(card.note, t('mapHuntDrops', { wish: pick(QU.CHAIN[q].name), item: pick(a.name) }));
        // With the wish taken, how many Hornet has, as a count (design/118, 3 A).
        if (own && (own.taken || []).includes(q)) counts += state(count(pick(a.name), (own.carried || {})[item] || 0, a.n));
      }
      card.states = killsState(e, k) + counts;
      card.acts = journalAb(e.id);
    } else if (kind === 'journal') {
      const e = BOOK.get(m.entry), k = jn ? jn.journal[e.id] : undefined;
      card.note = wavesNote(m.waves);
      card.states = killsState(e, k);
      card.acts = journalAb(e.id);
    } else if (m.water) {
      App.reelCard(m, card, own, state);
    } else if (kind === 'cocoon') {
      card.note = m.note || '';
    }
    /* Taken away (design/86, 2 A): «No longer there», and why, from the save: the Act, or the other
       arena of the pair, fought. A gauntlet keeps its way to Fight. */
    if (own && m.lost) {
      const why = m.lost.person ? LOST_WITH[m.lost.person](m.lost) : m.lost.left ? t('mapShotLeft', { npc: pick(HW.NPCS[m.lost.left]) }) : m.lost.arena ? t('mapLostArena', { name: App.gauntletName(m.lost.arena) })
        : m.lost.memory ? t('mapLostMemory', { boss: pick(FOE.get(m.lost.memory).name) }) : t('mapLostAct3');
      card.note = card.note ? card.note + (/[.!?]$/.test(card.note) ? ' ' : '. ') + why : why;
      card.states = state(t('mapLost'));
      card.had = null;
      if (kind !== 'gaunt') card.acts = '';
    }
    card.subs = card.subs.filter((x) => !said.has(x));
    card.needs = needsHtml(needsOf(key, own).filter((n) => !(n.kind === 'wish' && said.has(n.name)) && notBoat(card)(n)), own);
    // A water's, before what else bites in it: the lure is what you need there first.
    if (m.water) { card.steps = card.needs + card.steps; card.needs = ''; }
    // Scratch's rewards: how many he has of how many, a way to the list; on his own card, what's in the net for him.
    if (App.reelPrize) card.acts += App.reelPrize(key, own);
    const sc = App.reelScratch && App.reelScratch(key, own, state);
    if (sc) { card.states = sc.states; card.acts += sc.acts; }
    // The way to it (step 6q): from Hornet, or from where you say you are.
    if (canWay(m) && !(focusSet && focusSet.way && focusSet.way.key === key)) card.acts += ab(THREAD, t('mapWayGo'), t('mapWayTo', { name: m.name }), 'mapWay', key);
    return cardShell(card);
  }
  // What an area's card waits for: js/requires.js AREAS, when the build carries it.
  function areaNeeds(id, own) {
    const RQ = SS.requires, l = RQ && (RQ.AREAS || {})[id];
    if (!l) return [];
    const { list } = all(), has = (k) => list.some((x) => x.key === k);
    return l.map((r) => { const tos = String(r.to || '').split(',').filter(has);
      return { kind: r.kind || 'other', name: r.name && typeof r.name === 'object' ? pick(r.name) : String(r.name || ''), icon: reqIcon(r, tos[0] && list.find((x) => x.key === tos[0])),
        to: tos.length ? tos.join(',') : null, n: r.n, alt: r.alt || null, grp: r.alt ? 'rq' : null, met: !!own && !!own.needsRead && r.check != null && (own.needs || []).includes(r.check) }; })
      .filter((n) => n.name);
  }
  /* The card (design/119, all A): the head (the picture, a light of its area behind it, the tick
     once had; the name, the state for a screen reader; one line of where), then how it's had, the
     rest of the note, a Wishwall's steps, the Needs under a hairline, and the foot: states and
     actions. */
  const cardShell = (c) => {
    const where = [c.area && areaName(c.area) ? `<span class="mp-card-area"${NT}><i class="mp-card-sw" style="--sw-fill:${areaVar(c.area, 'fill')};--sw-line:${areaVar(c.area, 'line')}" aria-hidden="true"></i>${esc(areaName(c.area))}</span>` : '',
      ...c.tags.filter(Boolean).map((x) => `<span class="mp-card-tag">${esc(x)}</span>`), ...c.subs.filter(Boolean).map((x) => `<span class="mp-card-sub">${esc(x)}</span>`)].join('');
    const seal = c.had ? SEAL : '';
    const foot = c.states || c.acts ? `<div class="mp-card-foot">${c.states ? `<span class="mp-card-states">${c.states}</span>` : ''}${c.acts ? `<span class="mp-card-acts">${c.acts}</span>` : ''}</div>` : '';
    const body = (c.how ? `<div class="mp-card-how">${c.how}</div>` : '') + (c.note ? `<p class="mp-card-note">${esc(c.note)}</p>` : '') + c.steps + c.needs + foot;
    return `<div class="mp-card" role="dialog" aria-label="${esc(c.name)}">
        <div class="mp-card-head"><span class="mp-card-pic" style="--glow:${c.glow || c.area ? areaVar(c.glow || c.area, 'line') : 'var(--spotlight)'}">${c.art}${seal}</span>
          <div class="mp-card-t"><h3 class="mp-card-name"><span${NT}>${esc(c.name)}</span>${c.sr && c.had != null ? `<span class="sr-only">, ${esc(c.sr)}</span>` : ''}</h3>${where ? `<div class="mp-card-where">${where}</div>` : ''}</div></div>
        ${body ? `<div class="mp-card-body">${body}</div>` : ''}
        <button type="button" class="icon-btn mp-card-x" data-act="mapPick" data-value="" aria-label="${esc(t('mapCardClose'))}" title="${esc(t('mapCardClose'))}">${App.cross}</button>
      </div>`;
  };
  function paintCard() {
    const sec = App.screenOf('map'), stage = sec && sec.querySelector('.mp-stage');
    if (!stage) return;
    let c = stage.querySelector('.mp-card-wrap');
    const el = picked && stage.querySelector(`[data-mk="${CSS.escape(picked)}"]`);
    if (!el) { if (c) c.remove(); return; }
    if (!c) { c = document.createElement('div'); c.className = 'mp-card-wrap'; stage.appendChild(c); }
    if (c.dataset.key !== picked) { c.innerHTML = cardHtml(picked); c.dataset.key = picked; }
    // Its mark far out of the view (cull), and so out of the layout: the card waits for it.
    c.hidden = !!el._away;
    if (c.hidden) return;
    const r = el.getBoundingClientRect(), br = stage.getBoundingClientRect();
    const view = stage.querySelector('.mp-view'), vr = view ? view.getBoundingClientRect() : br;
    /* On a phone the map is too small to float a card by its mark: it lies along the map's foot, up to
       a little over half its height, scrolling inside, the mark kept above it (keepClear). */
    const sheet = SHEET();
    c.classList.toggle('is-sheet', sheet);
    if (sheet) {
      c.classList.remove('is-below');
      c.style.left = ''; c.style.top = '';
      c.style.bottom = Math.max(0, br.bottom - vr.bottom + 8) + 'px';
      c.style.setProperty('--card-max', Math.floor(vr.height * 0.55) + 'px');
      return;
    }
    c.style.bottom = '';
    // No wider than the box; no taller than the room on its side of the mark, scrolling inside (design/119).
    c.style.setProperty('--card-w', Math.max(0, br.width - 16) + 'px');
    const sx = r.left + r.width / 2 - br.left, sy = r.top - br.top;
    const card = c.firstElementChild;
    const half = card ? card.offsetWidth / 2 + 8 : 0;
    c.style.left = (half * 2 > br.width ? br.width / 2 : Math.max(half, Math.min(br.width - half, sx))) + 'px';
    c.style.top = sy + 'px';
    /* Above its mark, unless it doesn't fit there and has more room below, or would cover the search
       or the zoom (design/64, 3 A): then below it. */
    const ch = card ? card.scrollHeight + 2 : 0, cw = card ? card.offsetWidth : 0;
    const left = parseFloat(c.style.left) - cw / 2, top = sy - ch - 16;
    const above = sy - 16 - (vr.top - br.top), below = (vr.bottom - br.top) - (sy + 40);
    const covers = [...stage.querySelectorAll('.mp-find, .mp-tools')].some((x) => {
      const b = x.getBoundingClientRect(), bx = b.left - br.left, by = b.top - br.top;
      return b.width && left < bx + b.width && left + cw > bx && top < by + b.height && sy > by;
    });
    const under = covers || (ch > above && below > above);
    c.classList.toggle('is-below', under);
    c.style.setProperty('--card-max', Math.max(160, Math.floor(under ? below : above)) + 'px');
  }
  const SHEET = () => matchMedia('(max-width: 599px)').matches;
  /* With the card along a phone's map foot, a mark it would cover (or one under the focus's line)
     moves up into the room above it: the map pans, once, as the card opens. */
  function keepClear(key) {
    const { v, m } = nodes(), sec = App.screenOf('map'), c = sec && sec.querySelector('.mp-card-wrap:not([hidden]) .mp-card');
    const el = key && m && m.querySelector(`[data-mk="${CSS.escape(key)}"]`);
    if (!c || !el || !v || !vb) return;
    const r = el.getBoundingClientRect(), vr = v.getBoundingClientRect(), cr = c.getBoundingClientRect();
    const bar = sec.querySelector('.mp-find'), br = bar && bar.getBoundingClientRect();
    const top = br && br.bottom > vr.top && br.top < vr.top + vr.height / 2 ? br.bottom : vr.top;
    const y = r.top + r.height / 2;
    if (y > top + 16 && y < cr.top - 24) return;
    const [, from] = toMap(r.left, y), [, to] = toMap(r.left, (top + cr.top) / 2);
    vb = { ...vb, y: vb.y + from - to };
    applyView();
  }
  const pick1 = (key) => { picked = key; const { m } = nodes(); if (m) for (const x of m.querySelectorAll('.is-sel')) x.classList.remove('is-sel');
    const el = key && m && m.querySelector(`[data-mk="${CSS.escape(key)}"]`); if (el) el.classList.add('is-sel');
    const sec = App.screenOf('map'), c = sec && sec.querySelector('.mp-card-wrap'); if (c) c.dataset.key = ''; paintCard();
    if (key && SHEET()) keepClear(key); };
  // f above 1 goes further, below 1 closer, round a map point.
  function zoomAt(f, cx, cy) {
    if (!vb) return;
    const w = vb.w * f, h = vb.h * f;
    vb = { x: cx - (cx - vb.x) * f, y: cy - (cy - vb.y) * f, w, h };
    applyView();
  }
  // A map point centred at so many times closer than the whole map.
  function centreOn(px, py, times) {
    const { m } = nodes();
    if (!m) return;
    const r = boxOf(m), fit = fitView(r.width, r.height);
    const w = fit.w / times, h = w * (r.height / r.width);
    vb = { x: px - w / 2, y: py - h / 2, w, h };
    applyView();
  }
  const touches = new Map();
  let drag = null, pinch = null, moved = false;
  // A tap (not the end of a drag): on a mark, its card; on the empty map, the card closes.
  document.addEventListener('click', (e) => {
    const v = inView(e);
    if (!v || e.target.closest('.mp-card-wrap')) return;
    if (moved) { moved = false; return; }
    const mk = e.target.closest('[data-mk]');
    if (!mk && wayTap(e)) return;
    pick1(mk && mk.dataset.mk !== picked ? mk.dataset.mk : '');
  });
  document.addEventListener('keydown', (e) => {
    const mk = e.target.closest && e.target.closest('.mp-svg [data-mk]');
    if (mk && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick1(mk.dataset.mk); }
    else if (e.key === 'Escape' && picked) { e.preventDefault(); pick1(''); }   // (full screen's Esc waits for the next one)
  });
  const inView = (e) => { const { v } = nodes(); return v && v.contains(e.target) && !e.target.closest('.mp-find, .mp-tools, .mp-card-wrap') ? v : null; };
  document.addEventListener('pointerdown', (e) => {
    const v = inView(e);
    if (!v || !vb || (e.pointerType === 'mouse' && e.button !== 0)) return;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 1) { drag = { x: e.clientX, y: e.clientY, vb: { ...vb } }; moved = false; v.classList.add('is-grabbing'); }
    else if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), vb: { ...vb }, c: toMap((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) };
      drag = null;
    }
  });
  window.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId) || !vb) return;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    const { m } = nodes();
    if (!m) return;
    const r = boxOf(m);
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      vb = { ...drag.vb, x: drag.vb.x - (dx / r.width) * drag.vb.w, y: drag.vb.y - (dy / r.height) * drag.vb.h };
      movedAt = performance.now();
      applyView();
    } else if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()];
      moved = true;
      movedAt = performance.now();
      vb = { ...pinch.vb };
      zoomAt(pinch.d / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1), pinch.c[0], pinch.c[1]);
    }
  });
  const end = (e) => {
    if (!touches.delete(e.pointerId)) return;
    if (!touches.size) { drag = null; pinch = null; const { v } = nodes(); if (v) v.classList.remove('is-grabbing'); slideEnded(); }
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  document.addEventListener('wheel', (e) => {
    const v = inView(e);
    if (!v || !vb) return;
    e.preventDefault();
    const [cx, cy] = toMap(e.clientX, e.clientY);
    movedAt = performance.now();
    zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, cx, cy);
  }, { passive: false });
  document.addEventListener('dblclick', (e) => { const v = inView(e); if (v && vb) { const [cx, cy] = toMap(e.clientX, e.clientY); zoomAt(1 / 1.8, cx, cy); } });
  // The large map takes the window's width; 100vw would count the scrollbar.
  const pageWidth = () => document.documentElement.style.setProperty('--page-w', document.documentElement.clientWidth + 'px');
  pageWidth();
  window.addEventListener('resize', () => { pageWidth(); applyView(); });
  // The names' sizes once the typeface is in (unclutter measures them).
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const { m } = nodes(); if (m) { m._clutter = ''; applyView(); } });

  /* Typing in the search lists what matches under it, up to ten: the areas, then every thing the
     map can show (whatever layer it's on; in a save, what's missing), each with its layer's name;
     the caches and walls, nameless, aren't looked in. */
  function findables() {
    const { list, g, own } = all();
    const out = AREA_NAMES().map((a) => ({ name: areaName(a.id), sub: t('mapArea'), key: 'area:' + a.id }));
    const seen = new Set();
    for (const m of list) {
      // What the map can show: in a save, only what's missing (whatever its layer or the filters), and what's had with "Show Completed".
      if (FINE.has(m.layer) || m.layer === 'bench' || m.layer === 'beast' || m.layer === 'reelwater' || m.layer === 'reelspot' || (saveOnly(m.layer) && !own) || (closed(m, g) && !prefs.mapHad)) continue;
      // One result per name, layer and area (Shakra's many spots in one area are one).
      const area = areaName(R.areaOf(m.scene) || m.area);
      const id = m.name + '|' + m.layer + '|' + area;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ name: m.name, sub: LAYER.get(m.under || m.layer).name() + (area ? ' · ' + area : ''), key: m.key });
    }
    return out;
  }
  document.addEventListener('input', (e) => {
    const inp = e.target.closest && e.target.closest('[data-change="mapFind"]');
    if (!inp) return;
    const list = inp.closest('.mp-find').querySelector('.mp-found');
    const q = fold(inp.value.trim());
    finds = q ? findables().filter((x) => fold(x.name).includes(q)).slice(0, 10) : [];
    list.hidden = !q;
    list.innerHTML = finds.length ? finds.map((x, i) => `<li><button type="button" data-act="mapGo" data-value="${i}"><span${NT}>${esc(x.name)}</span><small${NT}>${esc(x.sub)}</small></button></li>`).join('')
      : `<li class="mp-found-none">${esc(t('mapFindNone'))}</li>`;
  });

  /* The legend's switches draw the Map again, not every screen (js/app.js renderOnly: the others
     took a quarter of each switch, far more on a phone; 14-Oct-2026). An app.js from before it
     (GitHub Pages caches each file on its own) draws them all, as it did. */
  const redraw = () => (App.renderOnly ? App.renderOnly('map') : render());
  // Several layers at once: all on, or (when they're all on already, or `off`) all off.
  function switchAll(ids, off = ids.every((k) => layersOn().includes(k))) {
    const cur = layersOn();
    prefs.mapLayers = off ? cur.filter((k) => !ids.includes(k)) : [...new Set([...cur, ...ids])];
    savePrefs(); redraw();
  }
  Object.assign(actions, {
    mapLayer(node) {
      const k = node.dataset.value, cur = layersOn();
      prefs.mapLayers = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k];
      savePrefs(); redraw();
    },
    // A group's switch: all of it on, or, when it's all on already, all of it off.
    mapGroup(node) { switchAll(layersOf(shownIds(GROUPS.find(([g]) => g === node.dataset.value)[1], cardCtx && cardCtx.own))); },
    // A set's switch: all of its layers on, or, when any is on, all of them off.
    mapSet(node) { const ids = SETS[node.dataset.value].layers; switchAll(ids, ids.some((k) => layersOn().includes(k))); },
    mapInside(node) { const k = node.dataset.value; if (inside.has(k)) inside.delete(k); else inside.add(k); redraw(); },
    // Show all · hide all.
    mapAll(node) { prefs.mapLayers = node.dataset.value === '1' ? LAYERS.map((l) => l.id) : []; savePrefs(); redraw(); },
    // Only the 100%: just the layers that count.
    mapHundred() { prefs.mapLayers = [...HUNDRED]; savePrefs(); redraw(); },
    mapOpen(node) {
      const gr = node.dataset.value, open = Object.fromEntries(openGroups().map((k) => [k, true]));
      open[gr] = !open[gr];
      prefs.mapOpen = open; savePrefs(); redraw();
    },
    mapGame() { prefs.mapGame = !prefs.mapGame; savePrefs(); render(); },
    sea(node) {
      App.track('sea', { at: node.closest('#masthead') ? 'header' : 'home' });
      opensOn = 'sea'; vb = null;
      if (prefs.view === 'map') { applyView(); window.scrollTo({ top: 0 }); } else App.go('map', true);
    },
    mapZoom(node) { if (vb) zoomAt(node.dataset.value === 'in' ? 1 / 1.4 : 1.4, vb.x + vb.w / 2, vb.y + vb.h / 2); },
    // The large map, a choice (prefs.mapBig), as the sibling's: refitted and brought under the bar.
    mapBig() {
      prefs.mapBig = !prefs.mapBig; savePrefs(); vb = null; render();
      const sec = App.screenOf('map'), b = sec && sec.querySelector('.mp-big'), st = sec && sec.querySelector('.mp-stage');
      if (b) b.focus({ preventScroll: true });
      if (prefs.mapBig && st) st.scrollIntoView({ block: 'start' });
    },
    mapFull() { setFull(!full); },
    mapPick() { pick1(''); },
    /* Free mode: a piece ('<i>'), a Tool, Crest, Silk Skill or ability ('tools:<id>'…) or the
       Everbloom marked had or not from its card (the Inventory's marks, a New Game until you mark).
       A Tool and its upgrade on one slot go none, had, upgraded, as the Inventory's invTwin; the
       Steel Soul twin on and off. */
    mapMark(node) {
      const v = node.dataset.value, [kind, id] = v.split(':');
      const flip = (arr, x) => (arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x]);
      App.freeMark((m) => {
        if (!id && kind !== 'everbloom') { m.pieces = flip(m.pieces, Number(v)); return; }
        if (kind === 'everbloom') { m.everbloom = !m.everbloom; return; }
        const grp = kind === 'tools' ? CO.COUNTED.find((ids) => ids.length > 1 && ids.includes(id)) : null;
        if (!grp) { m[kind] = flip(m[kind], id); return; }
        const [a, z] = grp, steel = !!D.TOOLS.find((x) => x.id === z).replaces;
        const now = m.tools.includes(z) ? 2 : m.tools.includes(a) ? 1 : 0, next = steel ? (now ? 0 : 1) : (now + 1) % 3;
        m.tools = [...m.tools.filter((x) => !grp.includes(x)), ...(next === 1 ? [a] : next === 2 ? [z] : [])];
      });
    },
    // A gauntlet's card: to Combat, that gauntlet chosen; a boss's: that boss.
    mapFight(node) { prefs.ftMode = 'gauntlets'; prefs.gauntlet = node.dataset.value; savePrefs(); App.go('fight'); },
    mapFoe(node) { prefs.ftMode = 'foe'; prefs.foe = node.dataset.value; savePrefs(); App.go('fight'); },
    // A boss's or an entry's card: the Journal, that entry open.
    mapJournal(node) { if (App.journalOpen) App.journalOpen(node.dataset.value); App.go('journal'); },
    mapNames() { prefs.mapNames = prefs.mapNames === false; savePrefs(); redraw(); },
    // What's had, back on the map (design/77): a choice of yours, kept in the prefs.
    mapHad() { prefs.mapHad = !prefs.mapHad; savePrefs(); redraw(); },
    // The Act filter: the pick kept for this slot while its game is in the Act it was picked in (actShown).
    mapAct(node) {
      const own = App.game(), slot = App.slotNow ? App.slotNow() : 0;
      prefs.mapActPick = { ...(prefs.mapActPick || {}), [slot]: { n: Number(node.dataset.value) || 3, at: actOf(own) } };
      savePrefs();
      redraw();
    },
    // A search result: its layer on, the view close on it, its card open.
    mapGo(node) {
      const x = finds[Number(node.dataset.value)];
      if (!x) return;
      const sec = App.screenOf('map'), list = sec && sec.querySelector('.mp-found');
      if (list) list.hidden = true;
      if (x.key.startsWith('area:')) { if (prefs.mapNames === false) { prefs.mapNames = true; savePrefs(); pending = x.key; render(); } else focusOn(x.key); return; }
      App.mapShow(x.key);
    },
    // Another screen's "on the map" button.
    mapShow(node) { App.mapShow(node.dataset.value); },
    mapFocusGroup(node) { focusGroup(node.dataset.value); },
    // The way to a mark, from its card.
    mapWay(node) {
      const m = byKey().get(node.dataset.value);
      if (!m || !canWay(m)) return;
      App.track('way', { layer: m.layer, save: all().own ? 1 : 0 });
      PT.ready(() => wayTo(m.key));
    },
    // The route to 100%: on, or off when it's on (the Map's thread button pressed again).
    mapRoute(node) {
      if (focusSet && focusSet.route && !focusSet.all && prefs.view === 'map') { actions.mapFocusOff(); return; }
      App.track('route', { from: node.closest('.mp') ? 'map' : 'progress' });
      routeOn();
    },
    // The Ruined Tool's card: the places it's repaired in, as a focus (js/spots.js VARIANTS).
    mapShotSee(node) { const ks = node.dataset.value.split(','), m = all().list.find((x) => x.key === ks[0]); App.mapFocus(ks, m ? m.name : ''); },
    mapBeast(node) { App.mapBeast(node.dataset.value); },
    mapHunt(node) { App.mapHunt(node.dataset.value); },
    // The focus: the next or previous of its marks, centred with its card; or back to the whole map.
    mapFocusStep(node) {
      if (!focusSet) return;
      const n = focusSet.keys.length, d = Number(node.dataset.value) < 0 ? -1 : 1;
      focusSet.i = focusSet.i < 0 ? (d > 0 ? 0 : n - 1) : (focusSet.i + d + n) % n;
      pending = focusSet.keys[focusSet.i];
      render();
    },
// A group's thread: its route drawn, or the marks alone again.
    mapGroupWay() {
      const f = focusSet;
      if (!f || !f.all) return;
      if (f.route) { const { keys, name } = f.route.group; focusMarks(keys, name); focusSet.all = true; render(); return; }
      App.track('route', { from: 'group' });
      PT.ready((ok) => { if (ok && focusSet === f) groupOn({ keys: f.keys, name: f.name }); });
    },
    mapFocusOff() { focusSet = null; arrive = null; pick1(''); render(); },
  });
  // Whatever changes what the Map shows ends the focus, so a switch never seems to do nothing.
  for (const k of ['mapLayer', 'mapGroup', 'mapSet', 'mapAll', 'mapHundred', 'mapGame', 'mapHad', 'mapAct']) {
    const f = actions[k];
    actions[k] = (node) => { focusSet = null; arrive = null; f(node); };
  }
  /* The focus's other ways out (design/96, 3 A): the Map's tab while on the Map, and Esc once
     nothing nearer takes it (an open card, full screen: their handlers run first and claim it). */
  const toView = actions.view;
  actions.view = (node) => { if (focusSet && node.dataset.value === 'map' && prefs.view === 'map') { focusSet = null; arrive = null; pick1(''); } toView(node); };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && focusSet && prefs.view === 'map') { e.preventDefault(); actions.mapFocusOff(); }
  });

  // For the admin mode (js/app-map-admin.js): what it reads of the Map, and the list worked out
  // again once a fix changes.
  // A mark moved by hand (the admin's drag) to a point of the image, keeping its size and shift.
  function moveMark(el, p) {
    const b = baseOf(el), at = el._at || { k: 1, ox: b.ox, oy: b.oy };
    b.x = p.x; b.y = p.y;
    el.style.setProperty('--px', p.x + 'px');
    el.style.setProperty('--py', p.y + 'px');
    placeMark(el, at.k, at.ox, at.oy);
  }
  App.mapApi = { LAYER, LAYERS, OWN_ONLY, layersOn, pointOf, toMap, nodes, focusOn, needsOf, pick: pick1, picked: () => picked, list: () => all().list, byKey, placed: () => placed, route: () => focusSet && focusSet.route,
    view: () => vb, dirty: () => { cache = null; }, moveMark, bookOf: bookOfFoe,
    // The view moved to a point at the zoom it has (js/app-run.js follows the run on a phone).
    centre: (x, y) => { if (!vb) return; vb = { ...vb, x: x - vb.w / 2, y: y - vb.h / 2 }; applyView(); },
    // The view on a box of the map, with room around it (the ways tool's audit, a room at a time).
    frame: (x, y, w, h) => { if (!vb) return; const k = Math.max(w / vb.w, h / vb.h) * 1.5; vb = { x: x + w / 2 - vb.w * k / 2, y: y + h / 2 - vb.h * k / 2, w: vb.w * k, h: vb.h * k }; applyView(); } };
})();
