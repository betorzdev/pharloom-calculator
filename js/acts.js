/* js/acts.js: the road to the next Act: what's done and what's left, from a save.
   Pure: no DOM and no language. The names come with the data ({ es, en, key }, the game's text).

   The input is js/savefile.js's game(). The rules are the game's own (js/quests.js, extracted
   from its files), checked on the author's 92 saves (npm run check-pack): every Act 3 save meets
   all of Act 3's road, and no earlier save does.

   Act 1 → 2 (the wiki's Acts page and the main objective Grand Gate): ring the five Bellshrines,
   open the Grand Gate and walk into the Citadel (act2Started). The Gate is one step with the Last
   Judge: the Needolin played before the great door calls her, and the objective is complete only
   once she's beaten and the door opens (the scene's Gate Quest Ender, on SeenLastJudgeGateOpen).
   Defeating the Phantom is the other way in, open from the start once Hornet has the Needolin (to
   cross the Mist) and the Cling Grip (to reach Sinner's Road): it takes the place of the
   Bellshrines and the Gate.
   Act 2 → 3:
     1. unlock    the game's group 'Soul Snare': its 10 required wishes, 17 of its 25 points (a
                  delivery is worth ½), and four checks on the save: the flea caravan at Fleatopia,
                  the Faydown Cloak, Lace beaten atop the Cradle's tower, and the Bellhome's key.
                  Pavo gives that key when Bellhart's Glory is done and 2 of the group 'Belltown
                  House Key''s wishes are (read from his FSM: the Belltown Greeter's). The
                  caravan gets to Fleatopia in three moves, each asking its own (LEGS, below):
                  5 fleas to leave the Marrow, 12 and the Last Judge to leave Greymoor, 22 and
                  the empty Pale Lake to leave the Blasted Steps.
                  While Hornet wears the Cursed Crest (PlayerData.IsAnyCursed: CurrentCrestID is
                  it), Pavo gives only his cursed talk, never the key (his FSM's Convo state:
                  IsAnyCursed and not soulSnareReady), and Grand Mother Silk's Death Type state
                  (cradle_03, Silk Boss) sends a cursed Hornet to Twisted Child, never the snare:
                  the road says so (cursed, from savefile's build).
     2. offer     the wish Silk and Soul accepted from the Caretaker (his FSM: Enclave Caretaker).
                  He offers it once the group holds (CaretakerOfferedSnareQuest, set as he offers
                  it, before the answer); taken from Bellhart's board, it still sends you to him.
                  Accepting begins Soul Snare, which completes its first stage, Soul Snare Pre
                  (a step begun completes the one before it, on every save read).
     3. pieces    the Soul Snare's four pieces: three souls and the Snare Setter.
     4. ready     the pieces given, the snare built (soulSnareReady).
     5. silk      Grand Mother Silk, snared with the Needolin: the world turns black-threaded.
   The last step of each road is the change of Act itself, so it's never done while the road shows. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const QU = SS.quests || require('./quests.js');
  const CO = SS.collectibles || require('./collectibles.js');

  /* The playerData fields the groups' tests read, as game() keeps them: field → [id, value]. A
     field the site doesn't read yet (after a patch) makes its test fail, and test/acts.test.js. */
  const FIELDS = {
    CaravanTroupeLocation: ['caravan', (g) => g.caravan],
    hasDoubleJump: ['doubleJump', (g) => g.doubleJump],
    defeatedLaceTower: ['laceTower', (g) => g.laceTower],
    BelltownGreeterHouseFullDlg: ['bellhomeKey', (g) => g.bellhomeKey],
  };
  const OPS = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b };
  const holds = (t, g) => !!FIELDS[t.field] && OPS[t.op](FIELDS[t.field][1](g), t.value);

  // The wish of the pane «Tareas» (js/collectibles.js WISHES) that a quest completes, or -1.
  const names = (c) => (c[0] === 'quest' ? [c[1]] : c[0] === 'any' || c[0] === 'all' ? c.slice(1).flatMap(names) : []);
  const WISH = new Map();
  CO.WISHES.forEach((w, i) => { for (const n of names(w[2])) if (!WISH.has(n)) WISH.set(n, i); });

  /* A quest not done → { quest, name, value?, wish, before }: its save name, its title, the
     index of its wish in js/collectibles.js WISHES (-1 if the pane doesn't list it), and the
     quests it waits for that aren't done, the first to do first (its previous steps and the
     quests it needs, walked back). A previous step with its own title is the same wish's first
     stage (taken from a board), and isn't listed. */
  function missing(quest, done, value) {
    const before = [], seen = new Set();
    const walk = (n) => {
      const e = QU.CHAIN[n];
      if (!e || seen.has(n)) return;
      seen.add(n);
      for (const p of [...(e.prev ? [e.prev] : []), ...(e.needs || [])]) {
        if (done.has(p)) continue;
        walk(p);
        const pe = QU.CHAIN[p];
        if (pe && !(p === e.prev && pe.name && e.name && pe.name.key === e.name.key)) before.push(p);
      }
    };
    walk(quest);
    const e = QU.CHAIN[quest] || {};
    return { quest, name: e.name || null, ...(value !== undefined ? { value } : {}), wish: WISH.has(quest) ? WISH.get(quest) : -1,
      before: [...new Set(before)] };
  }

  /* Whether anyone offers a quest (js/quests.js FROM: a Wishwall or a person, for it or a stage
     before it). Sea of Sorrow's Rebuilding the Bay (Bay Donation 2) counts in the game's Soul Snare
     group, but nothing in the game offers it (1.1.33339): its point can't be had, so it isn't
     counted in the most there is nor listed as one to do. */
  function offered(quest) {
    for (let q = quest; q; q = (QU.CHAIN[q] || {}).prev) if (QU.FROM[q]) return true;
    return false;
  }

  /* One of the game's groups (js/quests.js GROUPS) against a game → { ok, required: { done,
     total, missing }, points: { got, need, max, missing }, tests: [{ field, id, ok }] }. ok as
     the game's IsFulfilled: the tests, every required quest, and the points. Only the first
     group of tests is listed (the game's groups have one). */
  function group(name, g) {
    const G = QU.GROUPS[name];
    const done = new Set(g.quests || []);
    const req = G.quests.filter((q) => q.required);
    const pts = G.quests.filter((q) => !q.required && (offered(q.quest) || done.has(q.quest)));
    const got = G.quests.filter((q) => done.has(q.quest)).reduce((a, q) => a + q.value, 0);
    const tests = (G.tests[0] || []).map((t) => ({ field: t.field, id: FIELDS[t.field] ? FIELDS[t.field][0] : null, ok: holds(t, g) }));
    const required = { done: req.filter((q) => done.has(q.quest)).length, total: req.length,
      missing: req.filter((q) => !done.has(q.quest)).map((q) => missing(q.quest, done)) };
    const points = { got, need: G.target, max: [...req, ...pts].reduce((a, q) => a + q.value, 0),
      missing: pts.filter((q) => !done.has(q.quest)).map((q) => missing(q.quest, done, q.value)) };
    const testsOk = !G.tests.length || G.tests.some((grp) => grp.every((t) => holds(t, g)));
    return { ok: testsOk && required.missing.length === 0 && got >= G.target, required, points, tests };
  }

  const EMPTY = { quests: [], arts: [], bellshrines: [], lastJudge: false, phantom: false, caravan: 0, doubleJump: false,
    laceTower: false, bellhomeKey: false, snareOffered: false, snarePieces: [], snareReady: false, act: 1, pieces: [] };
  /* The Flea Caravan: CaravanTroupeLocation 0 the Marrow, 1 Greymoor, 2 the Blasted Steps, 3
     Fleatopia. It moves only when Mooshka is spoken to at its stop, and each move, a leg, asks
     its own (LEGS[stop]; read on 24-Oct-2026, patch 1.0.30000, from his Dialogue FSM at each stop):
       0 → 1  the Marrow (Bone_10, Caravan Troupe Leader Bone NPC): the wish The Lost Fleas can end
              (CanEndQuest on Save the Fleas, whose one target is 5 of the FleasCollected Target;
              its template caravan_troupe_leader_quest1_tryend ends it, then offers the ride).
              Nothing else, no wait: with 5 fleas the first talk is enough.
       1 → 2  Greymoor (Greymoor_08_caravan, Caravan Troupe Leader Greymoor NPC, Convo Choice): Fleas
              Saved 12 or more (below it: Need More Fleas), defeatedLastJudge, SeenLastJudgeGateOpen
              (the Grand Gate seen open) and CaravanTroupeLeaderCanLeaveGreymoor.
       2 → 3  the Blasted Steps (Coral_Judge_Arena, Caravan Troupe Leader Judge NPC, Met?): Fleas
              Saved 22 or more, CaravanTroupeLeaderCanLeaveJudge, then SeenFleatopiaEmpty (the
              empty Pale Lake seen, Enough Fleas: without it he only hears there's no place yet).
     The two CanLeave flags are GameManager.TimePasses's: it sets each once Mooshka has been met at
     that stop (MetCaravanTroupeLeaderGreymoor, MetCaravanTroupeLeaderJudge, set at the first talk
     or on arriving with him) and time passes away from its room (not in Greymoor_08 or
     Coral_Judge_Arena): a bench's rest, its Bench Control FSM's Save Game state.
     Fleas Saved is the FleasCollected Target's CompletedCount: the 27 SavedFlea_<room> flags plus
     CaravanLechSaved (Kratt), MetTroupeHunterWild (Vog) and tamedGiantFlea (the Huge Flea). The
     site's flea pieces read Kratt by CaravanLechReturnedToCaravan, which TimePasses sets after
     CaravanLechSaved; both are true at once in every save of the author's folder (88), and so is
     the site's count with the game's.
     The wiki (Flea Caravan, Fleamaster Mooshka) agrees on 5, 12 with the Last Judge and the Grand
     Gate, and 22 with the Pale Lake; it doesn't name the bench's rest. Each leg's asks besides the
     fleas: judge (defeatedLastJudge), gate, lake and rest (savefile's caravanFlags). */
  const FLEATOPIA = 3;
  const LEGS = [
    { fleas: 5, asks: [] },
    { fleas: 12, asks: ['judge', 'gate', 'rest'] },
    { fleas: 22, asks: ['lake', 'rest'] },
  ];
  const ASK_FLAG = { gate: () => 'SeenLastJudgeGateOpen', lake: () => 'SeenFleatopiaEmpty',
    rest: (at) => (at === 1 ? 'CaravanTroupeLeaderCanLeaveGreymoor' : 'CaravanTroupeLeaderCanLeaveJudge') };
  const FLEA_AT = CO.PIECES.map((p, i) => (p[0] === 'flea' ? i : -1)).filter((i) => i >= 0);
  /* The caravan → { at (its stop, 0 to 3), fleas (rescued), need (what its next move asks; 0 at
     Fleatopia), asks: [{ id, ok }] }: ok true or false, or null when the slot was kept before the
     site read the caravan's flags (caravanRead). */
  function caravanOf(g) {
    const at = Math.max(0, Math.min(FLEATOPIA, g.caravan | 0));
    const fleas = FLEA_AT.filter((i) => g.pieces.includes(i)).length;
    const leg = LEGS[at] || { fleas: 0, asks: [] };
    const flags = new Set(g.caravanFlags || []);
    const ok = (id) => (id === 'judge' ? !!g.lastJudge : g.caravanRead ? flags.has(ASK_FLAG[id](at)) : null);
    return { at, fleas, need: leg.fleas, asks: leg.asks.map((id) => ({ id, ok: ok(id) })) };
  }
  const step = (id, done, total, extra) => ({ id, ok: done >= total, done, total, ...extra });

  // The abilities the Phantom's way asks: the Needolin for the Mist, the Cling Grip for Sinner's Road.
  const PHANTOM_NEEDS = ['needolin', 'cling-grip'];
  function toAct2(g) {
    const done = new Set(g.quests);
    const rung = QU.BELLSHRINES.map((b) => ({ field: b.field, name: b.name, area: b.field.replace(/^bellShrine/, '').toUpperCase(),
      ok: g.bellshrines.includes(b.field) }));
    const bypassed = g.phantom;
    return [
      step('bellshrines', rung.filter((b) => b.ok).length, rung.length, { bypassed, shrines: rung }),
      step('grand-gate', done.has('Grand Gate Bellshrines') || g.lastJudge ? 1 : 0, 1, { bypassed, quest: 'Grand Gate Bellshrines' }),
      step('citadel', 0, 1),
    ];
  }
  // The other way in: the Phantom, in place of the steps it skips.
  function altAct2(g) {
    const needs = PHANTOM_NEEDS.map((id) => ({ id, ok: (g.arts || []).includes(id) }));
    return [{ id: 'phantom', ok: g.phantom, open: needs.every((x) => x.ok), needs, skips: ['bellshrines', 'grand-gate'], joins: 'citadel' }];
  }

  // The Cursed Crest worn (js/savefile.js build.cursed: CurrentCrestID "Cursed").
  const cursed = (g) => !!(g.build && g.build.cursed);

  function toAct3(g) {
    const done = new Set(g.quests);
    const rule = group('Soul Snare', g);
    const key = group('Belltown House Key', g);
    const glory = missing('Belltown House Mid', done);
    // The Bellhome's key, under its check: Bellhart's Glory and 2 of the group's wishes.
    const tests = rule.tests.map((t) => (t.id === 'bellhomeKey' ? { ...t, key: {
      glory: done.has('Belltown House Mid'), gloryQuest: glory, got: key.points.got, need: key.points.need,
      missing: key.points.missing, ready: done.has('Belltown House Mid') && key.points.got >= key.points.need, cursed: cursed(g) } }
      // The caravan: where it stands, the fleas rescued, and what its next move asks.
      : t.id === 'caravan' ? { ...t, caravan: caravanOf(g) } : t));
    const unlockTotal = rule.required.total + 1 + tests.length;
    const unlockDone = rule.required.done + (rule.points.got >= rule.points.need ? 1 : 0) + tests.filter((t) => t.ok).length;
    const wished = g.snareOffered || done.has('Soul Snare Pre');
    // Accepted: Soul Snare begun (its Pre done), done, or the snare built. Offered and turned down isn't.
    const taken = done.has('Soul Snare Pre') || done.has('Soul Snare') || g.snareReady;
    const given = done.has('Soul Snare') || g.snareReady;
    const pieces = QU.SNARE.map((x) => ({ kind: x.kind, save: x.save, name: x.name, ok: given || g.snarePieces.includes(x.save) }));
    return [
      // unlock is done once the Caretaker offers the wish, whatever the save says now.
      step('unlock', wished ? unlockTotal : unlockDone, unlockTotal,
        { required: rule.required, points: rule.points, tests }),
      step('offer', taken ? 1 : 0, 1, { quest: 'Soul Snare Pre', declined: g.snareOffered && !taken }),
      step('pieces', pieces.filter((p) => p.ok).length, pieces.length, { pieces }),
      step('ready', g.snareReady ? 1 : 0, 1, { quest: 'Soul Snare' }),
      step('silk', 0, 1),
    ];
  }

  /* A game → the road to the next Act, or null in Act 3:
       { act: 2 or 3 (the Act it leads to), done, total (steps ok, of all), steps: [step], alt: [way],
         cursed (the road to Act 3 only: the Cursed Crest worn, which blocks it) }
     Each step is { id, ok, done, total } with its own parts:
       bellshrines  shrines: [{ field, name, area (an AREAS id), ok }], bypassed (the Phantom's way)
       grand-gate   quest ('Grand Gate Bellshrines', the main objective; done with the Last
                    Judge beaten), bypassed
       citadel      (the change of Act)
       unlock       required: { done, total, missing: [wish] }, points: { got, need, max,
                    missing: [wish with its value] }, tests: [{ field, id, ok }] (id: 'caravan',
                    'doubleJump', 'laceTower', 'bellhomeKey'); the bellhomeKey test carries key:
                    { glory, gloryQuest (a wish: Bellhart's Glory), got, need, missing: [wish],
                    ready (go and talk to Pavo), cursed (he won't, while she's cursed) }; the
                    caravan test carries caravan: caravanOf()'s { at, fleas, need, asks }
       offer        quest ('Soul Snare Pre': the wish Silk and Soul), declined (offered, and
                    turned down: talk to the Caretaker again)
       pieces       pieces: [{ kind, save, name, ok }]
       ready        quest ('Soul Snare')
       silk         (the change of Act)
     A wish is missing()'s { quest, name, value?, wish, before }.
     alt is the other ways in, beside the steps (none on the road to Act 3): { id ('phantom'), ok
     (taken), open (what it asks is held), needs: [{ id (an Ability), ok }], skips: [step id], joins
     (the step it leads back to) }. A step it skips is bypassed once it's taken. */
  function next(game) {
    const g = { ...EMPTY, ...(game || {}) };
    if (g.act >= 3) return null;
    const steps = g.act === 2 ? toAct3(g) : toAct2(g);
    const ok = steps.filter((s) => s.ok || s.bypassed).length;
    return { act: g.act + 1, done: ok, total: steps.length, steps, alt: g.act === 2 ? [] : altAct2(g), ...(g.act === 2 ? { cursed: cursed(g) } : {}) };
  }

  /* Act 3 → the end (the wiki's Acts page, the main objectives of «Tareas», js/quests.js CHAIN):
     a step per objective the game names, in its order, each done once its last stage is.
       fall        After the Fall (Black Thread Pt0): out of the Cradle.
       chapel      Awaiting the End (Pt1 Shamans): the Ruined Chapel.
       bell-eater  Beast in the Bells (Bellbeast Rescue): offered beside Awaiting the End.
       dark-below  The Dark Below, four stages: the diving bell found, Ballow, the descent, the
                   Abyss reached (Diving Bell Pt1 to Pt3, Black Thread Pt2 Abyss).
       escape      Return to Pharloom (Pt3 Escape).
       shamans     Spell Seeker (Pt4 Return).
       hearts      The Old Hearts (Pt5 Heart): three of the four Old Hearts (the pieces 'old-heart',
                   CollectedHeart*: a heart stays collected once given), then to the Shamans.
       last-dive   Last Dive (Pt6 Flower): the Everbloom from the Red Memory, then Lost Lace. Its
                   quest is never marked complete (seen on every save past it, 25-Oct-2026): the
                   ending Sister of the Void is. */
  const END_STEPS = [
    ['fall', ['Black Thread Pt0']],
    ['chapel', ['Black Thread Pt1 Shamans']],
    ['bell-eater', ['Bellbeast Rescue']],
    ['dark-below', ['Diving Bell Pt1 Inspect', 'Diving Bell Pt2 Ballow', 'Diving Bell Pt3 Descend', 'Black Thread Pt2 Abyss']],
    ['escape', ['Black Thread Pt3 Escape']],
    ['shamans', ['Black Thread Pt4 Return']],
  ];
  const HEARTS = CO.PIECES.map((p, i) => (p[0] === 'old-heart' ? i : -1)).filter((i) => i >= 0);
  const HEARTS_NEED = 3;
  function toEnd(g) {
    const done = new Set(g.quests);
    const ended = (g.endings || []).includes('sister-of-the-void');
    const steps = END_STEPS.map(([id, stages]) => {
      const n = stages.filter((q) => done.has(q)).length;
      // The stage on: the first not done (its words are «Tareas»'s now).
      return step(id, ended || done.has(stages[stages.length - 1]) ? stages.length : n, stages.length,
        { quest: stages.find((q) => !done.has(q)) || stages[stages.length - 1], stages: stages.map((q) => ({ quest: q, ok: ended || done.has(q) })) });
    });
    const given = ended || done.has('Black Thread Pt5 Heart');
    const hearts = HEARTS.map((i) => ({ piece: i, name: CO.PIECES[i][4], area: CO.PIECES[i][3], ok: g.pieces.includes(i) }));
    const held = Math.min(HEARTS_NEED, hearts.filter((h) => h.ok).length);
    steps.push(step('hearts', given ? HEARTS_NEED + 1 : held, HEARTS_NEED + 1,
      { quest: 'Black Thread Pt5 Heart', hearts, need: HEARTS_NEED, held, given }));
    const bloom = ended || !!g.everbloom;
    steps.push(step('last-dive', (bloom ? 1 : 0) + (ended ? 1 : 0), 2, { quest: 'Black Thread Pt6 Flower', everbloom: bloom, ended }));
    return steps;
  }
  /* A game in Act 3 → its road to the end, or null before Act 3: { act: 3, end: 'sister-of-the-void'
     (the ending it leads to, js/savefile.js ENDINGS), done, total, steps, alt: [] }. Each step is
     { id, ok, done, total, quest (its stage on) } with its own parts:
       a step of stages   stages: [{ quest, ok }]
       hearts             hearts: [{ piece, name, area, ok }], need (3), held (up to 3), given
       last-dive          everbloom, ended */
  function end(game) {
    const g = { ...EMPTY, ...(game || {}) };
    if (g.act < 3) return null;
    const steps = toEnd(g);
    return { act: 3, end: 'sister-of-the-void', done: steps.filter((s) => s.ok).length, total: steps.length, steps, alt: [] };
  }

  /* ── Free mode's road, marked by hand (design/03-redesign.md, Free mode gets an Act; design/144,
     all A) ──
     Each step has a box, and so has every wish and main objective. What a box marks is kept in the
     fields a save has (the ones next() and end() read), so the roads, the Tasks and the Map read
     Free mode's marks as they read a save:
       bellshrines  the five rung (bellshrines)      grand-gate  Grand Gate Bellshrines, the Last Judge
       phantom      phantom                          citadel     act 2
       unlock       snareOffered                     offer       Soul Snare Pre (the wish Silk and Soul)
       pieces       the four snarePieces             ready       snareReady, Soul Snare
       silk         act 3, Silk Defeat Snare (Pale Monarch)
       Act 3's      their stages' quests; hearts, Black Thread Pt5 Heart; last-dive, the Everbloom and
                    Sister of the Void (endings), its quest Black Thread Pt6 Flower
     A step that is a main objective is the same mark as its wish on Tasks (wishes). Marking a step
     marks every step before it, on its road and the roads before; unmarking one unmarks every step
     after it. The Phantom's way: marked, it stands for the Bellshrines and the Gate (they're
     bypassed, as in a save, and a later step marked doesn't mark them); unmarked, the steps after it
     go too unless the Bellshrines and the Gate are marked. The Act is the change of Act's step:
     Act 2 once the Citadel is marked, Act 3 once Grand Mother Silk is. */
  const FREE_ROAD = [['2', ['bellshrines', 'grand-gate', 'citadel']], ['3', ['unlock', 'offer', 'pieces', 'ready', 'silk']],
    ['end', [...END_STEPS.map(([id]) => id), 'hearts', 'last-dive']]];
  const FREE_ORDER = FREE_ROAD.flatMap(([r, ids]) => ids.map((id) => r + ':' + id));
  const SKIPPED = ['2:bellshrines', '2:grand-gate'];
  const LAST_DIVE = CO.WISHES.findIndex((w) => w[2][0] === 'journal' && w[2][1] === 'Lost Lace');
  // The quests a step's box marks (its objective's among them), and the wish of «Tareas» it is.
  const STEP_QUESTS = { 'grand-gate': ['Grand Gate Bellshrines'], citadel: ['Citadel Seeker'], offer: ['Soul Snare Pre'], ready: ['Soul Snare'],
    silk: ['Silk Defeat Snare'], ...Object.fromEntries(END_STEPS), hearts: ['Black Thread Pt5 Heart'], 'last-dive': ['Black Thread Pt6 Flower'] };
  // (The Dark Below's is its third stage, Diving Bell Pt3 Descend: the last stage, the Abyss reached, has no wish.)
  const stepWish = (id) => (id === 'last-dive' ? LAST_DIVE : [...(STEP_QUESTS[id] || [])].reverse().map((q) => WISH.get(q)).find((i) => i !== undefined) ?? -1);
  const WISH_STEP = new Map(FREE_ORDER.map((k) => [stepWish(k.split(':')[1]), k]).filter(([i]) => i >= 0));
  // The fields Free mode's road and Tasks keep (the Inventory's «Start from» leaves them as they are).
  const FREE_FIELDS = ['act', 'quests', 'wishes', 'bellshrines', 'lastJudge', 'phantom', 'snareOffered', 'snarePieces', 'snareReady', 'endings', 'caravan', 'laceTower', 'bellhomeKey'];
  // The road's fields of a game, copied, to change.
  const roadOf = (g) => ({ act: g.act || 1, quests: [...(g.quests || [])], wishes: [...(g.wishes || [])], bellshrines: [...(g.bellshrines || [])],
    lastJudge: !!g.lastJudge, phantom: !!g.phantom, snareOffered: !!g.snareOffered, snarePieces: [...(g.snarePieces || [])], snareReady: !!g.snareReady,
    endings: [...(g.endings || [])], everbloom: !!g.everbloom, caravan: g.caravan | 0, laceTower: !!g.laceTower, bellhomeKey: !!g.bellhomeKey });
  const put = (arr, x, on) => { const i = arr.indexOf(x); if (on && i < 0) arr.push(x); if (!on && i >= 0) arr.splice(i, 1); };
  // Whether a step is marked: as the roads read it, the change of Act by the Act.
  function freeHas(g, key) {
    const [r, id] = key.split(':');
    if (id === 'citadel') return g.act >= 2;
    if (id === 'silk') return g.act >= 3;
    if (id === 'phantom') return !!g.phantom;
    const x = { ...EMPTY, ...g };
    const steps = r === '2' ? toAct2(x) : r === '3' ? toAct3(x) : toEnd(x);
    return !!steps.find((s) => s.id === id).ok;
  }
  // One step's box, alone.
  function freeSet(g, key, on) {
    const id = key.split(':')[1];
    for (const q of STEP_QUESTS[id] || []) put(g.quests, q, on);
    const w = stepWish(id);
    if (w >= 0) put(g.wishes, w, on);
    if (id === 'bellshrines') g.bellshrines = on ? QU.BELLSHRINES.map((b) => b.field) : [];
    else if (id === 'grand-gate') g.lastJudge = on;
    else if (id === 'phantom') g.phantom = on;
    else if (id === 'citadel') g.act = on ? Math.max(2, g.act) : 1;
    else if (id === 'unlock') g.snareOffered = on;
    else if (id === 'pieces') g.snarePieces = on ? QU.SNARE.map((x) => x.save) : [];
    else if (id === 'ready') g.snareReady = on;
    else if (id === 'silk') g.act = on ? 3 : Math.min(g.act, 2);
    else if (id === 'last-dive') { put(g.endings, 'sister-of-the-void', on); if (on) g.everbloom = true; }
  }
  function freeStep(g, key, on) {
    if (key === '2:phantom') {
      freeSet(g, key, on);
      if (!on && !SKIPPED.every((k) => freeHas(g, k))) for (const k of FREE_ORDER.slice(FREE_ORDER.indexOf('2:citadel'))) freeSet(g, k, false);
      return;
    }
    const at = FREE_ORDER.indexOf(key);
    if (at < 0) return;
    if (on) { for (const k of FREE_ORDER.slice(0, at + 1)) if ((k === key || !(g.phantom && SKIPPED.includes(k))) && !freeHas(g, k)) freeSet(g, k, true); }
    else for (const k of FREE_ORDER.slice(at)) freeSet(g, k, false);
  }
  /* A box of Free mode's road or Tasks, toggled: the game's road fields after it. what:
       step:<road>:<id>  a step (2, 3 or end; its id as next() and end() name it)
       wish:<i>          a wish or main objective (js/collectibles.js WISHES); one that is a step, as the step
       bell:<field>      one Bellshrine     snare:<save>  one piece of the snare
       test:<id>         one of the four conditions Silk and Soul asks: caravan (at Fleatopia),
                         laceTower, bellhomeKey (the Faydown Cloak is the Inventory's mark) */
  function freeMark(game, what) {
    const g = roadOf(game || {});
    const [kind, ...rest] = String(what).split(':');
    const v = rest.join(':');
    if (kind === 'step') freeStep(g, v, !freeHas(g, v));
    else if (kind === 'wish') {
      const i = Number(v), w = CO.WISHES[i];
      if (!w) return g;
      if (WISH_STEP.has(i)) { const k = WISH_STEP.get(i); freeStep(g, k, !freeHas(g, k)); return g; }
      const on = !g.wishes.includes(i);
      put(g.wishes, i, on);
      for (const q of names(w[2])) put(g.quests, q, on);
    } else if (kind === 'bell') put(g.bellshrines, v, !g.bellshrines.includes(v));
    else if (kind === 'snare') put(g.snarePieces, v, !g.snarePieces.includes(v));
    else if (kind === 'test' && v === 'caravan') g.caravan = g.caravan >= FLEATOPIA ? 0 : FLEATOPIA;
    else if (kind === 'test' && (v === 'laceTower' || v === 'bellhomeKey')) g[v] = !g[v];
    return g;
  }
  /* Free mode's roads (design/144, 3 A): the one its marks are on, and before it those walked, each
     whole (its change of Act done). */
  function freeRoads(game) {
    const g = { ...EMPTY, ...(game || {}) };
    const act = Math.max(1, Math.min(3, g.act | 0));
    const whole = (r) => ({ ...r, done: r.total, steps: r.steps.map((s, i) => (i === r.steps.length - 1 ? { ...s, ok: true, done: s.total } : s)) });
    const walked = [next({ ...g, act: 1 }), next({ ...g, act: 2 })].slice(0, act - 1).map(whole);
    return { walked, road: act >= 3 ? end(g) : next(g) };
  }

  SS.acts = { offered, FIELDS, LEGS, group, missing, next, end, FREE_ORDER, FREE_FIELDS, freeHas, freeMark, freeRoads };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.acts;
})();
