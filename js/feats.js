/* js/feats.js: the game's achievements (js/achievements.js) against a save: which this game has
   earned, how far it is with the rest, and which only another game can earn. Read in the game's
   code where it awards them (GameManager.CheckCompletionAchievements, CheckBellwayAchievements…,
   HeroController.AddToMaxHealth…, ToolItemManager.ReportToolUnlocked, FullQuestBase.TryEndQuest)
   and, for those a scene awards, in the flag it sets; checked on Albert's 97 saves against his
   shared.dat, where the game itself writes them (design/149-achievements-study.md, §4 and §5;
   npm run check-pack does it again).
     read(pd)       the fields of playerData the site keeps for them and nowhere else (game()'s
                    feats, in the slot): the flags of FLAGS that are true and two counters
     clean(x)       a slot's feats, each field of its type; {} for one kept before (read false)
     state(g, m)    each achievement by its key → { got, have, of, left, boss, quest, clock, newGame }:
                      got      earned in this game (as far as its save says: §6 of the study)
                      have/of  how far, in the condition's own units (Mask Shards, maps, %…)
                      left     what's missing, by name, when it's a few things (Tools, Crests, skills)
                      boss     the boss it asks for (js/spots.js BOSSES' id): its place and its pin
                      quest    the wish it asks for (js/quests.js CHAIN's name)
                      clock    { now, limit } in seconds: the time it must be done in, still running
                      newGame  'time' (this game is past the time) or 'steel' (a Steel Soul one,
                               and this game isn't one, or is lost): only another game earns it
   The account's (shared.dat, js/app-feats.js) counts as earned whatever this says. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const need = (k, f) => SS[k] || (typeof require === 'function' ? require('./' + f) : {});

  // The ten Bellways and six Ventrica Stations, as GameManager.CheckBellwayAchievements and CheckTubeAchievements count them.
  const STATIONS = ['Docks', 'BoneforestEast', 'Greymoor', 'Belltown', 'CoralTower', 'City', 'Peak', 'Shellwood', 'Shadow', 'Aqueduct'].map((s) => `Unlocked${s}Station`);
  const TUBES = ['Song', 'Under', 'CityBellway', 'Hang', 'Enclave', 'Arborium'].map((s) => `Unlocked${s}Tube`);
  // The Citadel's three melodies; the Herald's seven finds (the wish's own progress).
  const MELODIES = ['HasMelodyArchitect', 'HasMelodyLibrarian', 'HasMelodyConductor'];
  const MUSHROOMS = [1, 2, 3, 4, 5, 6, 7].map((i) => 'MushroomQuestFound' + i);
  /* The bosses, by the flag the save sets when beaten and the boss's id in js/spots.js BOSSES (its
     place and pin). Captain Blueblood is the Map's mark, defeatedBayTownAssault (§6 of the study). */
  const BOSSES = {
    DEFEATED_BELLBEAST: ['defeatedBellBeast', 'bell-beast'], DEFEATED_LACE_1: ['defeatedLace1', 'lace'],
    DEFEATED_SONG_GOLEM: ['defeatedSongGolem', 'fourth-chorus'], DEFEATED_WIDOW: ['spinnerDefeated', 'widow'],
    DEFEATED_LAST_JUDGE_1: ['defeatedLastJudge', 'last-judge'], DEFEATED_COGWORK_DANCERS: ['defeatedCogworkDancers', 'cogwork-dancers'],
    DEFEATED_TROBBIO: ['defeatedTrobbio', 'trobbio'], DEFEATED_LACE_2: ['defeatedLaceTower', 'lace-the-cradle'],
    DEFEATED_PHANTOM_1: ['defeatedPhantom', 'phantom'], DEFEATED_FIRST_SINNER: ['defeatedFirstWeaver', 'first-sinner'],
    DEFEATED_CORAL_KING: ['defeatedCoralKing', 'crust-king-khann'], DEFEATED_FLOWER_QUEEN: ['defeatedFlowerQueen', 'nyleth'],
    DEFEATED_HUNTER_QUEEN: ['defeatedAntQueen', 'skarrsinger-karmelita'], DEFEATED_GREEN_PRINCE: ['defeatedCloverDancers', 'clover-dancers'],
    BAY_DEFEAT_BLUEBLOOD: ['defeatedBayTownAssault', 'captain-blueblood'], BAY_DEFEAT_ANGEL: ['defeatedBlueAngel', 'plasmidia'],
  };
  /* The wishes that award one when completed (each quest's awardAchievementOnComplete, quests.bundle),
     and the Herald's, completed as the game ends. Two are fights: their boss's pin. */
  const WISHES = {
    JOURNAL_HALF: ['Journal'], GOURMAND_WISH: ['Great Gourmand'], SHAKRA_FINAL_QUEST: ['Shakra Final Quest'],
    GARMOND_FINAL_QUEST: ['Garmond Black Threaded', 'lost-garmond'], PINSTRESS_WISH: ['Pinstress Battle', 'pinstress'],
    HERALD_WISH: ['Mr Mushroom'],
  };
  const FLAGS = Object.freeze([...STATIONS, ...TUBES, ...MELODIES, ...MUSHROOMS, 'UnlockedFastTravelTeleport', 'nuuMementoAwarded',
    'BelltownHouseUnlocked', 'UnlockedBaySubmersible', 'mapAllRooms', ...Object.values(BOSSES).map(([f]) => f)]);
  const MAPS = 33, MAPS_1_0 = 28;   // PlayerData.MapCount's whole (GameMap); 28 before Sea of Sorrow
  const SPEEDRUN = 5 * 3600, SPEED_COMPLETION = 30 * 3600;   // CheckCompletionAchievements: playTime <= these
  // The endings by the game's letter (js/savefile.js ENDINGS ids).
  const ENDING = { ENDING_A: 'weaver-queen', ENDING_C: 'snared-silk', ENDING_D: 'twisted-child', ENDING_E: 'sister-of-the-void' };

  const whole = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
  function read(pd) {
    const n = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0);
    return { read: true, flags: FLAGS.filter((f) => pd[f] === true), shards: n(pd.heartPieces), frags: n(pd.silkSpoolParts) };
  }
  function clean(x) {
    if (!x || x.read !== true) return {};
    return { read: true, flags: (Array.isArray(x.flags) ? x.flags : []).filter((f) => FLAGS.includes(f)), shards: whole(x.shards), frags: whole(x.frags) };
  }

  function state(g, m) {
    const D = need('data', 'data.js'), CO = need('collectibles', 'collectibles.js'), CP = need('completion', 'completion.js');
    const RB = need('reelbugs', 'reelbugs.js');
    const f = clean(g.feats), on = new Set(f.flags || []), meta = m || {};
    const old = CP.beforeSos(meta);   // a 1.0 game earned them against the base game's counts
    const steel = !!meta.steel, time = Math.max(0, Number(meta.time) || 0), pct = Math.max(0, Number(meta.completion) || 0);
    const ended = (g.endings || []).length > 0, done = new Set(g.quests || []);
    const S = {};
    const put = (k, got, more = {}) => { S[k] = { got: !!got, ...more }; };
    const count = (k, have, of, more = {}) => put(k, have >= of, { have: Math.min(have, of), of, ...more });
    const missing = (list, has) => list.filter((x) => !has(x)).map((x) => ({ id: x.id, name: x.name }));

    // Tools: every one but the Silk Skills, of this mode (Dead Bug's Purse or Shell Satchel), handed back or not.
    const held = new Set([...(g.tools || []), ...(g.gaveBack || [])]);
    const tools = D.TOOLS.filter((x) => x.id !== (steel ? 'dead-bugs-purse' : 'shell-satchel') && !(old && x.expansion));
    put('FIRST_TOOL', held.size > 0);
    count('ALL_TOOLS', tools.filter((x) => held.has(x.id)).length, tools.length, { left: missing(tools, (x) => held.has(x.id)) });
    const skills = new Set(g.skills || []);
    put('FIRST_SILK_SKILL', skills.size > 0);
    count('ALL_SILK_SKILLS', D.SKILLS.filter((x) => skills.has(x.id)).length, D.SKILLS.length, { left: missing(D.SKILLS, (x) => skills.has(x.id)) });
    // Crests: the Hunter's is had from the start; the hidden ones (Cloakless, Cursed) and Eva's upgrades don't count.
    const crests = new Set(g.crests || []), base = D.CRESTS.filter((x) => CO.CRESTS[x.id] && !(old && x.expansion));
    put('FIRST_CREST', [...crests].some((id) => id !== 'hunter' && CO.CRESTS[id]));
    count('ALL_CRESTS', base.filter((x) => crests.has(x.id)).length, base.length, { left: missing(base, (x) => crests.has(x.id)) });
    // Masks and spools: whole ones and the shards or fragments toward the next.
    const shards = (g.masks || 0) * 4 + (f.shards || 0), frags = (g.spools || 0) * 2 + (f.frags || 0);
    put('FIRST_MASK', g.masks >= 1, { have: Math.min(shards, 4), of: 4 });
    put('ALL_MASKS', g.masks >= 5, { have: Math.min(shards, 20), of: 20 });
    put('FIRST_SILK_SPOOL', g.spools >= 1, { have: Math.min(frags, 2), of: 2 });
    put('ALL_SILK_SPOOLS', g.spools >= 9, { have: Math.min(frags, 18), of: 18 });
    count('ALL_SILK_HEARTS', g.hearts || 0, 3);
    const maps = old ? MAPS_1_0 : MAPS;
    put('ALL_MAPS', on.has('mapAllRooms') || (g.maps || []).length >= maps, { have: on.has('mapAllRooms') ? maps : Math.min((g.maps || []).length, maps), of: maps });
    count('BELLWAYS_FULL', STATIONS.filter((x) => on.has(x)).length, STATIONS.length);
    put('BELLWAY_MELODY', on.has('UnlockedFastTravelTeleport'));
    count('TUBES_FULL', TUBES.filter((x) => on.has(x)).length, TUBES.length);
    // Nuu's wish, then her Memento: the entries she asks for, of this game's mode and version.
    put('JOURNAL_HALF', done.has('Journal'), { quest: 'Journal' });
    put('JOURNAL_FULL', on.has('nuuMementoAwarded'), { have: Math.min(CP.bookDone(g.journal || {}, meta), CP.bookNeed(meta)), of: CP.bookNeed(meta) });
    const fleas = (g.pieces || []).filter((i) => CO.PIECES[i] && CO.PIECES[i][0] === 'flea').length, allFleas = CO.PIECES.filter((p) => p[0] === 'flea').length;
    put('FLEAS_HALF', fleas >= Math.ceil(allFleas / 2), { have: Math.min(fleas, Math.ceil(allFleas / 2)), of: Math.ceil(allFleas / 2) });
    put('FLEAS_ALL', held.has('egg-of-flealia'), { have: fleas, of: allFleas });
    for (const [k, [flag, boss]] of Object.entries(BOSSES)) put(k, on.has(flag), { boss });
    put('FIRST_WISH', done.size > 0);
    for (const [k, [quest, boss]] of Object.entries(WISHES)) if (!S[k]) put(k, done.has(quest), { quest, ...(boss ? { boss } : {}) });
    S.HERALD_WISH.have = MUSHROOMS.filter((x) => on.has(x)).length; S.HERALD_WISH.of = MUSHROOMS.length;
    put('EVA_FINAL_QUEST', (g.arts || []).includes('sylphsong'));
    put('BELLHOME', on.has('BelltownHouseUnlocked'));
    count('CITADEL_SONG', MELODIES.filter((x) => on.has(x)).length, MELODIES.length);
    put('WHITE_FLOWER_GAINED', !!g.everbloom);
    for (const [k, id] of Object.entries(ENDING)) put(k, (g.endings || []).includes(id));
    // At an ending: the game's completion then, which the save no longer says (today's stands in for it).
    const full = Math.min(100, Math.floor(pct)), lost = !!meta.dead;
    put('COMPLETION', ended && pct >= 100, { have: full, of: 100 });
    const clocked = (k, limit, got, more) => put(k, got, got ? more : time > limit ? { newGame: 'time', limit } : { clock: { now: time, limit }, ...more });
    clocked('SPEEDRUN_1', SPEEDRUN, ended && time <= SPEEDRUN, {});
    clocked('SPEED_COMPLETION', SPEED_COMPLETION, ended && pct >= 100 && time <= SPEED_COMPLETION, { have: full, of: 100 });
    put('STEEL_SOUL', ended && steel, steel && !lost ? {} : { newGame: 'steel' });
    put('STEEL_SOUL_FULL', ended && steel && pct >= 100, steel && !lost ? { have: full, of: 100 } : { newGame: 'steel' });
    put('BAY_GET_SUB', on.has('UnlockedBaySubmersible'));
    // The Reeler's Memento: every reelbug given (the memento's own save name wasn't seen yet).
    count('BAY_GET_MEMENTO', (g.reelGiven || []).length, RB.BUGS ? RB.BUGS.length : 60);
    return S;
  }

  // A picture's file: the key in lower case with dashes (tools/extract-achievements.py).
  const icon = (key) => `assets/icons/achievements/${key.toLowerCase().replace(/_/g, '-')}.webp`;

  SS.feats = { FLAGS, BOSSES, read, clean, state, icon };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.feats;
})();
