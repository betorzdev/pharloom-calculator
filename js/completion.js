/* js/completion.js — your game's completion: the 100% the game counts, and what it's made of.
   Pure: no DOM and no language. The names come with the screen.

   The rules are the wiki's ("Completion (Silksong)"): ten categories that add up to 100. The
   way the game counts them was found on real saves, not taken from a tracker: set against
   playerData.completionPercentage in 92 saves of the author's (three Classic games and one
   Steel Soul, 0% to 100%, patches 1.0.28891 to 1.0.30000, restore points included), this
   matches all 92 (npm run check-pack). Two things the trackers count otherwise:
     · masks and spools count WHOLE: maxHealthBase − 5 and silkMax − 9. Two loose Mask Shards
       and one Spool Fragment are 0%, not 0.5 + 0.5.
     · the Silk Skills count by their has* flag (js/savefile.js), which a restore point already
       has when the Tools list doesn't yet.
   And one the game's text says and a tracker could miss: a Tool and its upgrade (Curveclaw and
   Curvesickle, Druid's Eye and Eyes, Claw Mirror and Mirrors, Dead Bug's Purse and Shell
   Satchel) are one point (js/collectibles.js, COUNTED).

   Sea of Sorrow (1.1.33339, 11-Dec-2026) took it past 100: the game's PlayerData.CountGameCompletion,
   read in its code on 12-Dec-2026, adds one per new Tool (five: Trextant, Salt Satchel, Deep Pearl,
   Linecaster, Saltpillo, js/collectibles.js COUNTED), one for the Seafarer Crest (a Crest like the
   rest) and one for evolving it (upgradedSeafarerCrest): 107 in all. The six 1.1.33339 saves of
   the author's (100% to 106%) match. Each point goes in its category, as the game counts it and as
   the Hollow Knight site does its 112 (design/03-redesign.md, step 1g: Tools 56, Crests 8 with the evolution), and the
   whole is out of 107 (max).

   The input is js/savefile.js's game(): { tools, crests, skills, arts, masks, spools, hearts,
   needle, kit, pouch, everbloom, seafarerUp }. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const CO = SS.collectibles || require('./collectibles.js');
  const J = SS.journal || (typeof require === 'function' ? require('./journal.js') : null);

  // The Crests that count: every one but the Hunter's, which Hornet starts with.
  const CRESTS = Object.freeze(['reaper', 'wanderer', 'beast', 'witch', 'architect', 'shaman', 'seafarer']);
  const SKILLS = Object.freeze(['silkspear', 'thread-storm', 'cross-stitch', 'sharpdart', 'rune-rage', 'pale-nails']);
  // The seven abilities of the 100% (the cloaks aren't among them: Drifter's and Faydown).
  const ARTS = Object.freeze(['needolin', 'swift-step', 'cling-grip', 'clawline', 'silk-soar', 'sylphsong', 'needle-strike']);

  const upTo = (v, max) => Math.max(0, Math.min(max, Number(v) || 0));
  /* The categories in the wiki's order: id, what it's out of, and what the game counts. */
  const CATEGORIES = Object.freeze([
    { id: 'tools', max: CO.COUNTED.length, got: (g) => CO.COUNTED.filter((ids) => ids.some((id) => g.tools.includes(id))).length },
    { id: 'spools', max: 9, got: (g) => upTo(g.spools, 9) },
    { id: 'upgrades', max: 8, got: (g) => upTo(g.kit, 4) + upTo(g.pouch, 4) },
    { id: 'arts', max: 7, got: (g) => ARTS.filter((id) => g.arts.includes(id)).length },
    { id: 'skills', max: 6, got: (g) => SKILLS.filter((id) => g.skills.includes(id)).length },
    // The Crests, and the Seafarer's evolution: its own point (the game's upgradedSeafarerCrest).
    { id: 'crests', max: CRESTS.length + 1, got: (g) => CRESTS.filter((id) => g.crests.includes(id)).length + (g.seafarerUp ? 1 : 0) },
    { id: 'masks', max: 5, got: (g) => upTo(g.masks, 5) },
    { id: 'needle', max: 4, got: (g) => upTo(g.needle, 4) },
    { id: 'hearts', max: 3, got: (g) => upTo(g.hearts, 3) },
    { id: 'items', max: 1, got: (g) => (g.everbloom ? 1 : 0) },
  ]);

  const EMPTY = { tools: [], crests: [], skills: [], arts: [], masks: 0, spools: 0, hearts: 0, needle: 0, kit: 0, pouch: 0, everbloom: false, seafarerUp: false };

  // What the game's % goes up to: 107 with Sea of Sorrow (100 before it).
  const MAX = CATEGORIES.reduce((a, c) => a + c.max, 0);

  /* A game → { total, max, categories: [{ id, got, max }] }. */
  function count(game) {
    const g = { ...EMPTY, ...(game || {}) };
    const categories = CATEGORIES.map((c) => ({ id: c.id, got: c.got(g), max: c.max }));
    return { total: categories.reduce((a, c) => a + c.got, 0), max: MAX, categories };
  }

  /* A Hunter's Journal entry is complete when the save lists it with its kills done. An entry
     with no kill count (the Void Tendrils, completed by reading its tablet) is complete once
     listed: the game lists it then. Not listed is never complete (0 >= null is true in
     JavaScript, which once counted the Void Tendrils before they were seen). */
  const journalDone = (e, journal) => journal[e.id] !== undefined && journal[e.id] >= (e.kills || 0);

  /* How to get a missing thing (js/how.js HOW: its ways, best first), for a game or none:
     { way, first, arts }. A way tagged with an Act replaces the ones before it from then on
     (Pebb's and Mort's wares at Grindle's in Act 3, the Curveclaw by the Mottled Skarr's corpse
     in Act 2), so a game gets the last one its Act has reached, and no game the first. first: the
     wishes (WISHES indices) a shop waits on that the game hasn't done (Frey's Multibinder after My
     Missing Courier); arts: the abilities it asks for (playerData has* flags, as js/savefile.js
     ART_PD) that the game lacks (Grindle's Snitch Pick, the Clawline). */
  /* A 'found' way with a when (its owner dead: the Curveclaw in Ant_21, the Weighted Belt by Mort,
     the Magnetite Dice by Lumble) is the save's to say, not the Act's: key (the thing's 'cat:id')
     in a game whose save has said (foundRead) takes that way while it lies there (foundNow), and
     one of the others, by the Act, while it doesn't. With no word (Free mode, a slot kept before),
     the Act decides alone. */
  function wayOf(ways, game, artPd = {}, key = '') {
    const g = game || null;
    let pool = ways;
    if (g && g.foundRead && key && ways && ways.some((x) => x.when)) {
      pool = (g.foundNow || []).includes(key) ? ways.filter((x) => x.when) : ways.filter((x) => !x.when);
    }
    const way = (pool && ((g && pool.filter((x) => x.act && x.act <= g.act).pop()) || pool[0])) || null;
    if (!way) return { way: null, first: [], arts: [] };
    const artOf = Object.fromEntries(Object.entries(artPd).map(([id, f]) => [f, id]));
    return {
      way,
      first: (way.after || []).filter((i) => !(g && (g.wishes || []).includes(i))),
      arts: (way.needs || []).map((f) => artOf[f]).filter((id) => id && !(g && (g.arts || []).includes(id))),
    };
  }

  /* The Hunter's Journal a game has, by its profile (js/savefile.js metaOf: its mode and the version
     that saved it): the Summoned Saviour only in Steel Soul, and Sea of Sorrow's entries only since
     1.1, which asks every game for them (js/journal.js REQUIRED: 258, 259 in Steel Soul; before it,
     230 and 231). With no version known, the game's as it is today. bookNeed: how many Nuu asks for;
     bookDone: how many of those are complete. */
  const beforeSos = (m) => /^1\.0(\.|$)/.test((m && m.version) || '');
  const inBook = (e, m) => (!e.steel || !!(m && m.steel)) && (!e.expansion || !beforeSos(m));
  const asked = (m) => J.BOOK.filter((e) => !e.optional && inBook(e, m));
  const bookNeed = (m) => asked(m).length;
  const bookDone = (journal, m) => asked(m).filter((e) => journalDone(e, journal)).length;

  SS.completion = { CATEGORIES, CRESTS, SKILLS, ARTS, MAX, count, journalDone, beforeSos, inBook, bookNeed, bookDone, wayOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.completion;
})();
