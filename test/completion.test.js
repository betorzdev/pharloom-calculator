/* test/completion.test.js, the completion: the wiki's ten categories, and the way the game counts
   them (found on 92 real saves, which don't go in the repo: npm run check-pack runs on them), to
   107 with Sea of Sorrow (the game's CountGameCompletion, 12-Dec-2026; its 1.1.33339 saves, 100% to 106%). */
'use strict';
const test = require('node:test');
const assert = require('node:assert');

require('../js/data.js');
const CO = require('../js/collectibles.js');
const CP = require('../js/completion.js');
const F = require('../js/savefile.js');

// The wiki's table ("Completion (Silksong)", design/00-study.md §3.4), in its order; Sea of
// Sorrow's seven in their categories: five Tools, the Seafarer Crest and its evolution.
const WIKI = { tools: 51 + 5, spools: 9, upgrades: 8, arts: 7, skills: 6, crests: 6 + 2, masks: 5, needle: 4, hearts: 3, items: 1 };
const cat = (r, id) => r.categories.find((c) => c.id === id);

test("the categories are the wiki's, and they add up to 107", () => {
  const r = CP.count({});
  assert.deepEqual(Object.fromEntries(r.categories.map((c) => [c.id, c.max])), WIKI);
  assert.equal(r.categories.reduce((a, c) => a + c.max, 0), 107);
  assert.equal(r.max, 107);
  assert.equal(r.total, 0);
});

test('everything is 107%, and nothing counts twice or past its maximum', () => {
  const all = {
    tools: Object.keys(CO.TOOLS), crests: ['hunter', ...CP.CRESTS], skills: CP.SKILLS.slice(),
    arts: [...CP.ARTS, 'drifters-cloak', 'faydown-cloak'], masks: 5, spools: 9, hearts: 3, needle: 4, kit: 4, pouch: 4, everbloom: true, seafarerUp: true,
  };
  assert.equal(CP.count(all).total, 107);
  assert.equal(CP.count({ ...all, masks: 9, spools: 12, needle: 7 }).total, 107);
  // The base game whole, before Sea of Sorrow: 100.
  const sea = new Set(['saltpillo', 'linecaster', 'salt-satchel', 'deep-pearl', 'trextant']);
  assert.equal(CP.count({ ...all, tools: all.tools.filter((id) => !sea.has(id)), crests: all.crests.filter((id) => id !== 'seafarer'), seafarerUp: false }).total, 100);
});



test('a Tool and its upgrade are one point; the Hunter Crest and the cloaks are none', () => {
  assert.equal(cat(CP.count({ tools: ['curveclaw', 'curvesickle'] }), 'tools').got, 1);
  assert.equal(cat(CP.count({ tools: ['curvesickle'] }), 'tools').got, 1);
  assert.equal(cat(CP.count({ tools: ['snare-setter', 'needle-phial'] }), 'tools').got, 0);
  assert.equal(cat(CP.count({ crests: ['hunter'] }), 'crests').got, 0);
  assert.equal(cat(CP.count({ arts: ['drifters-cloak', 'faydown-cloak'] }), 'arts').got, 0);
});

// Hornet as a save carries her: the scalars, and the collections as { savedData: [{ Name, Data }] }.
const saved = (entries) => ({ savedData: entries.map(([Name, Data]) => ({ Name, Data })) });
const PD = {
  silk: 0, maxHealthBase: 6, silkMax: 10, silkRegenMax: 1, nailUpgrades: 1, ToolKitUpgrades: 1, ToolPouchUpgrades: 0,
  heartPieces: 2, silkSpoolParts: 1, hasNeedleThrow: true, hasDash: true, hasBrolly: true, act2Started: true,
  respawnScene: 'Bellway_City', currentArea: 'GRANDGATE',
  Tools: saved([['Tri Pin', { IsUnlocked: true }], ['Curve Claws Upgraded', { IsUnlocked: true }], ['Compass', { IsUnlocked: false }]]),
  ToolEquips: saved([['Hunter', { IsUnlocked: true }], ['Warrior', { IsUnlocked: true }]]),
  Collectables: saved([['White Flower', { Amount: 0 }]]),
  QuestCompletionData: saved([['Beastfly Hunt', { IsCompleted: true }]]),
  EnemyJournalKillData: { list: [{ Name: 'MossBone Crawler', Record: { Kills: 29 } }] },
};
const SD = { persistentBools: { serializedList: [{ SceneName: 'Crawl_02', ID: 'Heart Piece', Value: true }] } };

test("Sea of Sorrow's points: one a Tool, one the Seafarer Crest, one its evolution (upgradedSeafarerCrest)", () => {
  const sea = { Tools: saved([['Treasure Tracker', { IsUnlocked: true }], ['Dustpilo', { IsUnlocked: true }], ['Deep Pearl', { IsUnlocked: true, IsHidden: true }]]),
    ToolEquips: saved([['Hunter', { IsUnlocked: true }], ['Seafarer', { IsUnlocked: true }], ['Seafarer_v2', { IsUnlocked: true }]]), upgradedSeafarerCrest: true };
  const g = F.game({ ...PD, ...sea }, SD);
  assert.deepEqual(g.tools.filter((id) => ['trextant', 'saltpillo', 'deep-pearl'].includes(id)).sort(), ['saltpillo', 'trextant']);
  assert.ok(g.crests.includes('seafarer'));
  assert.equal(g.seafarerUp, true);
  assert.equal(cat(CP.count(g), 'crests').got, 2);
  assert.equal(F.game({ ...PD, ...sea, upgradedSeafarerCrest: false }, SD).seafarerUp, false);
});

test("a save in the site's ids: Tools and Crests by their save names, whole masks and spools", () => {
  const g = F.game(PD, SD);
  assert.deepEqual(g.tools, ['threefold-pin', 'curvesickle']);
  assert.deepEqual(g.crests, ['hunter', 'beast']);
  assert.deepEqual(g.skills, ['silkspear']);
  assert.deepEqual(g.arts, ['swift-step', 'drifters-cloak']);
  assert.deepEqual([g.masks, g.spools, g.hearts, g.needle, g.kit, g.pouch], [1, 1, 1, 1, 1, 0]);
  assert.equal(g.everbloom, false);
  assert.deepEqual(g.journal, { mossgrub: 29 });
  assert.deepEqual([g.act, g.bench, g.area], [2, 'Bellway_City', 'GRANDGATE']);
  // Three pieces found: the shard on the floor in Crawl_02, the one from the Beastfly Hunt wish
  // and the first Needle upgrade (nailUpgrades 1).
  assert.deepEqual(g.pieces.map((i) => CO.PIECES[i][0]), ['mask-shard', 'mask-shard', 'needle']);
  // The loose pieces (2 shards, 1 fragment) don't count: only the whole mask and spool do.
  assert.equal(CP.count(g).total, 2 + 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1);
});

test('the Act: 1, then act2Started, then the black-threaded world', () => {
  assert.equal(F.game({ silk: 0 }).act, 1);
  assert.equal(F.game({ silk: 0, act2Started: true, blackThreadWorld: true }).act, 3);
});

test('a Journal entry is complete when listed with its kills; one with no count (a tablet) once listed', () => {
  const J = require('../js/journal.js');
  const vt = J.BOOK.find((e) => e.id === 'void-tendrils');
  const mg = J.BOOK.find((e) => e.id === 'mossgrub');
  assert.equal(vt.kills, null);
  assert.equal(CP.journalDone(vt, {}), false);   // not seen: not complete (0 >= null is true in JS)
  assert.equal(CP.journalDone(vt, { 'void-tendrils': 0 }), true);
  assert.equal(CP.journalDone(mg, { mossgrub: 24 }), false);
  assert.equal(CP.journalDone(mg, { mossgrub: 25 }), true);
});

test('93% is the most before Act 3: its 7 points, as the wiki names them; with Sea of Sorrow, 7 more', () => {
  // Every thing of the 100% whose Act is 1 or 2, counted as the game counts it.
  const upTo2 = (ids, where) => ids.filter((id) => where[id] && where[id][0] <= 2);
  const pieces = (kind) => CO.PIECES.filter((p) => p[0] === kind && p[1] <= 2).length;
  const g = {
    tools: upTo2(CO.COUNTED.map((ids) => ids[0]), CO.WHERE.tools), crests: upTo2(CP.CRESTS, CO.WHERE.crests),
    skills: upTo2(CP.SKILLS, CO.WHERE.skills), arts: upTo2(CP.ARTS, CO.WHERE.arts),
    masks: Math.floor(pieces('mask-shard') / 4), spools: Math.floor(pieces('spool-fragment') / 2), hearts: pieces('silk-heart'),
    needle: pieces('needle'), kit: pieces('crafting-kit'), pouch: pieces('tool-pouch'), everbloom: CO.WHERE.everbloom[0] <= 2,
  };
  const sea = (list, id) => !!SS.data[list].find((x) => x.id === id).expansion;
  assert.equal(CP.count({ ...g, tools: g.tools.filter((id) => !sea('TOOLS', id)), crests: g.crests.filter((id) => !sea('CRESTS', id)) }).total, 93);
  // Sea of Sorrow's five Tools, its Crest and the evolution wait for no Act 3: the Bay's Act, 2.
  assert.equal(CP.count({ ...g, seafarerUp: true }).total, 100);
  // A mask, the Pale Steel Needle, the Pin Badge, Pale Nails, the Shaman Crest, Silk Soar and the Everbloom.
  assert.deepEqual([g.masks, g.needle, g.tools.includes('pin-badge'), g.skills.includes('pale-nails'), g.crests.includes('shaman'),
    g.arts.includes('silk-soar'), g.everbloom], [4, 3, false, false, false, false, false]);
});

test("every thing of the 100% says the area it is in (the Everbloom is a wish's)", () => {
  // Details that are the area alone ("Deep Docks", "Memorium (Top-right)") once gave none.
  for (const k of ['tools', 'crests', 'skills', 'arts']) for (const [id, w] of Object.entries(CO.WHERE[k])) assert.ok(CO.AREAS[w[1]], `${k} ${id}`);
  for (const [i, p] of CO.PIECES.entries()) if (!['old-heart', 'melody'].includes(p[0])) assert.ok(CO.AREAS[p[3]], `PIECES[${i}] ${p[0]}`);
  assert.deepEqual([CO.WHERE.tools.voltvessels[1], CO.WHERE.arts['swift-step'][1], CO.WHERE.skills.silkspear[1]], ['ARBORIUM', 'DOCKS', 'MOSSCAVE']);
});

test('every thing the 100% tab groups by Act has one of the three, split as the wiki splits it', () => {
  // The Progress tab heads each list by Act (js/app-progress.js things()): none may be missing or 0.
  const isAct = (a) => [1, 2, 3].includes(a);
  for (const ids of CO.COUNTED) assert.ok(CO.WHERE.tools[ids[0]] && isAct(CO.WHERE.tools[ids[0]][0]), `tools ${ids[0]}`);
  for (const [k, ids] of [['crests', CP.CRESTS], ['skills', CP.SKILLS], ['arts', CP.ARTS]]) {
    for (const id of ids) assert.ok(CO.WHERE[k][id] && isAct(CO.WHERE[k][id][0]), `${k} ${id}`);
  }
  assert.ok(CO.WHERE.everbloom && isAct(CO.WHERE.everbloom[0]), 'everbloom');
  // Every piece (the 100%'s and the ones beyond it: Memory Lockets, Craftmetal, fleas…) and every wish.
  for (const [i, p] of CO.PIECES.entries()) assert.ok(isAct(p[1]), `PIECES[${i}] ${p[0]}`);
  for (const [i, w] of CO.WISHES.entries()) assert.ok(isAct(w[1]), `WISHES[${i}] ${w[4].en}`);
  // The wiki's own split, where it gives one per thing (tools/gen-collectibles.js actsAgainstWiki).
  const byAct = (kind) => [1, 2, 3].map((a) => CO.PIECES.filter((p) => p[0] === kind && p[1] === a).length);
  assert.deepEqual(byAct('mask-shard'), [6, 10, 4]);
  assert.deepEqual(byAct('spool-fragment'), [6, 12, 0]);
  // The Silk Hearts: the Bell Beast's (Act 1), the Unravelled's and Lace's at the Cradle (Act 2).
  assert.deepEqual(byAct('silk-heart'), [1, 2, 0]);
  // A piece a wish gives comes in that wish's Act, never before it.
  const quests = (c) => (c[0] === 'quest' ? [c[1]] : c[0] === 'any' ? c.slice(1).flatMap(quests) : []);
  for (const [i, p] of CO.PIECES.entries()) {
    for (const q of quests(p[2])) {
      const w = CO.WISHES.find((x) => quests(x[2]).includes(q));
      if (w) assert.ok(p[1] >= w[1], `PIECES[${i}] ${p[0]} is Act ${p[1]}, its wish ${w[4].en} Act ${w[1]}`);
    }
  }
});

test('how to get it: the way a game has reached, and what a shop still waits on', () => {
  const H = require('../js/how.js');
  const way = (ways, g) => CP.wayOf(ways, g, F.ART_PD);
  const game = (o) => ({ act: 1, wishes: [], arts: [], ...o });
  // No game: the first way. A game: the last way its Act has reached (Pebb, then Grindle in Act 3).
  const brooch = H.HOW.tools['magnetite-brooch'];
  assert.equal(way(brooch, null).way.vendor, 'pebb');
  assert.equal(way(brooch, game({ act: 2 })).way.vendor, 'pebb');
  assert.equal(way(brooch, game({ act: 3 })).way.vendor, 'grindle');
  assert.equal(way(H.HOW.tools.curveclaw, game({ act: 2 })).way.kind, 'found');
  // Frey's Multibinder waits for My Missing Courier; Grindle's Snitch Pick for the Clawline.
  const multi = H.HOW.tools.multibinder;
  assert.equal(way(multi, null).first.length, 1);
  assert.deepEqual(way(multi, game({ wishes: multi[0].after })).first, []);
  assert.deepEqual(way(H.HOW.tools['snitch-pick'], game()).arts, ['clawline']);
  assert.deepEqual(way(H.HOW.tools['snitch-pick'], game({ arts: ['clawline'] })).arts, []);
  assert.deepEqual(CP.wayOf(undefined, null), { way: null, first: [], arts: [] });
});

test("the flea caravan's rewards wait for the game's counts: 12 fleas in Greymoor, 22 in the Blasted Steps", () => {
  // The Troupe Leader's FSM (tools/gen-how.js FLEAS), as the wiki's Fleas page says; the completionist's 14 and 20 were wrong.
  const H = require('../js/how.js');
  const at = (kind, text) => CO.PIECES.findIndex((p) => p[0] === kind && JSON.stringify(p[2]).includes(text));
  assert.deepEqual(H.HOW.pieces[at('spool-fragment', 'MetCaravanTroupeLeaderJudge')], [{ kind: 'fleas', npc: 'mooshka', fleas: 12 }]);
  assert.deepEqual(H.HOW.pieces[at('tool-pouch', 'Fleatopia')], [{ kind: 'fleas', npc: 'mooshka', fleas: 22 }]);
});

test("Mooshka's Spool Fragment is given at the caravan's Blasted Steps camp, not in Greymoor", () => {
  // The Judge arena's Troupe Leader FSM ("Award Spool Piece", setting MetCaravanTroupeLeaderJudge;
  // tools/completionist.js PIECE_FIX): its check, its area and its Map room are that camp's.
  const S = require('../js/spots.js');
  const i = CO.PIECES.findIndex((p) => p[0] === 'spool-fragment' && p[2][1] === 'MetCaravanTroupeLeaderJudge');
  assert.ok(i >= 0);
  assert.deepEqual(CO.PIECES[i].slice(1, 4), [2, ['flag', 'MetCaravanTroupeLeaderJudge'], 'CORAL_STEPS']);
  assert.equal(S.AT.pieces[i], 'Coral_Judge_Arena');
  assert.ok(!CO.PIECES.some((p) => p[2][1] === 'CaravanTroupeLocation'));
});

test('a way found by its owner\'s corpse is the save\'s to say, not the Act\'s: the Curveclaw, the Fractured Mask, the Weighted Belt, the Magnetite Dice', () => {
  const H = require('../js/how.js');
  const base = { silk: 0, silkMax: 9, maxHealth: 5 };
  const way = (cat, id, pd, sd) => CP.wayOf(H.HOW[cat][id], F.game({ ...base, ...pd }, sd), {}, cat + ':' + id).way;
  const kind = (w) => w.kind + (w.vendor ? ':' + w.vendor : w.npc ? ':' + w.npc : '');
  // An Act 2 game with the Mottled Skarr alive: his shop, though the Act alone says found.
  assert.equal(kind(way('tools', 'curveclaw', { act2Started: true })), 'shop:mottled-skarr');
  assert.equal(kind(CP.wayOf(H.HOW.tools.curveclaw, { act: 2 }).way), 'found');   // no word from a save: the Act
  assert.equal(kind(way('tools', 'curveclaw', { act2Started: true, antMerchantKilled: true })), 'found');
  // The Fractured Mask the same: on his body (Ant_Merchant's «Ant Merchant Dead») only once he's dead.
  assert.equal(kind(way('tools', 'fractured-mask', { act2Started: true })), 'shop:mottled-skarr');
  assert.equal(kind(way('tools', 'fractured-mask', { act2Started: true, antMerchantKilled: true })), 'found');
  // Lumble alive in Act 2: his game. Dead (state 1): by his body. Act 3: Grindle sells it.
  assert.equal(kind(way('tools', 'magnetite-dice', { act2Started: true })), 'challenge:lumble');
  assert.equal(kind(way('tools', 'magnetite-dice', { act2Started: true, dicePilgrimState: 1 })), 'found');
  assert.equal(kind(way('tools', 'magnetite-dice', { act2Started: true, blackThreadWorld: true, dicePilgrimState: 1 })), 'shop:grindle');
  assert.equal(kind(way('tools', 'weighted-belt', { act2Started: true, blackThreadWorld: true, mortKeptWeightedAnklet: true })), 'found');
  // A slot kept before the save said: the Act, as before.
  assert.equal(kind(CP.wayOf(H.HOW.tools.curveclaw, F.gameOf({ 'pharloom.progress': JSON.stringify({ act: 2 }) }), {}, 'tools:curveclaw').way), 'found');
  // Every way with a when is a 'found' one, and only these four have one.
  const whens = [];
  for (const cat of ['tools', 'crests', 'skills', 'arts']) for (const [id, ws] of Object.entries(H.HOW[cat])) for (const w of ws) if (w.when) whens.push(cat + ':' + id + ':' + w.kind);
  for (const [i, ws] of Object.entries(H.HOW.pieces)) for (const w of ws) if (w.when) whens.push('piece:' + i);
  assert.deepEqual(whens.sort(), ['tools:curveclaw:found', 'tools:fractured-mask:found', 'tools:magnetite-dice:found', 'tools:weighted-belt:found']);
});

test('Pebb\'s, Mort\'s and Lumble\'s wares are Grindle\'s once the game is in Act 3, theirs before: the Act says, with a save or none', () => {
  const H = require('../js/how.js');
  const base = { silk: 0, silkMax: 9, maxHealth: 5 };
  const act2 = F.game({ ...base, act2Started: true }), act3 = F.game({ ...base, act2Started: true, blackThreadWorld: true });
  const seller = (ways, g, key) => { const w = CP.wayOf(ways, g, {}, key).way; return w.vendor || w.npc || w.kind; };
  for (const [key, ways, before] of [['piece:0', H.HOW.pieces[0], 'pebb'], ['piece:103', H.HOW.pieces[103], 'mort'],
    ['tools:magnetite-brooch', H.HOW.tools['magnetite-brooch'], 'pebb'], ['tools:magnetite-dice', H.HOW.tools['magnetite-dice'], 'lumble']]) {
    assert.equal(seller(ways, act2, key), before, `${key} in Act 2`);
    assert.equal(seller(ways, act3, key), 'grindle', `${key} in Act 3`);
    assert.equal(seller(ways, { act: 3 }, key), 'grindle', `${key} in Free mode's Act 3`);
    assert.equal(seller(ways, null, key), before, `${key} with no game: the first way`);
  }
});

test("the Witch Crest's wish waits for Rite of Rebirth: Yarnaby opens her door only to a cursed Hornet", () => {
  // Albert's save 4 (30-Oct-2026): Act 3, never cursed, sent to Yarnaby, who didn't open (tools/gen-how.js WAITS).
  const H = require('../js/how.js');
  const Q = require('../js/quests.js');
  const base = { silk: 0, silkMax: 9, maxHealth: 5, act2Started: true, blackThreadWorld: true };
  const idx = (q) => CO.WISHES.findIndex((w) => w[2][0] === 'quest' && w[2][1] === q);
  const rite = idx('Wood Witch Curse'), cure = idx('Doctor Curse Cure');
  const witch = H.HOW.crests.witch;
  assert.deepEqual(witch, [{ kind: 'wish', wish: cure, quest: 'Doctor Curse Cure', after: [rite] }]);
  const quest = (Name) => ({ Name, Data: { HasBeenSeen: true, IsAccepted: true, CompletedCount: 0, IsCompleted: true, WasEverCompleted: true } });
  const first = (pd) => CP.wayOf(witch, F.game({ ...base, ...pd }), F.ART_PD, 'crests:witch').first;
  assert.deepEqual(first({}), [rite]);   // save 4: the Wood Witch met, the bud never bound
  assert.deepEqual(first({ gainedCurse: true, QuestCompletionData: { savedData: [quest('Wood Witch Curse')] } }), []);
  assert.deepEqual(CP.wayOf(witch, null).first, [rite]);   // no game: said too
  // Every wish way says the wishes its quest waits for in the game's data (CHAIN needs): Dark Hearts, the Shamans' objective.
  for (const ws of Object.values(H.HOW).flatMap((m) => (Array.isArray(m) ? [m] : Object.values(m)))) {
    for (const w of ws) {
      if (w.kind !== 'wish') continue;
      for (const q of (Q.CHAIN[w.quest] || {}).needs || []) if (idx(q) >= 0) assert.ok((w.after || []).includes(idx(q)), `${w.quest} waits for ${q}`);
    }
  }
  assert.deepEqual(H.HOW.pieces[CO.PIECES.findIndex((p) => p[2][1] === 'Destroy Thread Cores')][0].after, [idx('Black Thread Pt1 Shamans')]);
});
