/* js/app-boot.js — startup, once every screen's script is loaded: preferences, the link's
   language and screen, and the first render. Shares SS.app with js/app.js (see there). */
(() => {
  'use strict';
  /* A script that fails to load (a network hiccup, an extension, a stale cache) leaves the page
     half built. Before starting, check that each one registered what it should: PARTS is one entry
     per script in index.html (test/boot.test.js fails if the page gains one this list lacks), with
     a path under SS that its file defines. If something is missing, reload once (a sessionStorage
     flag, so it never loops); if it's still missing, boot as before and tell the counter once. */
  const PARTS = [
    ['js/i18n.js', 'i18n'], ['js/data.js', 'data'], ['js/journal.js', 'journal'], ['js/journal-rooms.js', 'journalRooms'],
    ['js/enemies.js', 'enemies'], ['js/gauntlets.js', 'gauntlets'], ['js/collectibles.js', 'collectibles'], ['js/map.js', 'map'], ['js/graph.js', 'graph'],
    ['js/rooms.js', 'rooms'], ['js/doors.js', 'doors'], ['js/way-fixes.js', 'wayFixes'], ['js/paths.js', 'paths'], ['js/route.js', 'route'], ['js/map-paint.js', 'mapPaint'], ['js/benches.js', 'benches'], ['js/completion.js', 'completion'],
    ['js/changes.js', 'changes'], ['js/hero.js', 'hero'], ['js/crest-slots.js', 'crestSlots'], ['js/engine.js', 'engine'],
    ['js/codec.js', 'codec'], ['js/saves.js', 'saves'], ['js/quests.js', 'quests'], ['js/acts.js', 'acts'], ['js/how.js', 'how'], ['js/spots.js', 'spots'],
    ['js/people.js', 'people'], ['js/requires.js', 'requires'], ['js/reelbugs.js', 'reelbugs'], ['js/achievements.js', 'achievements'], ['js/feats.js', 'feats'], ['js/map-fixes.js', 'mapFixes'], ['js/mark-fit.js', 'markFit'],
    ['js/savefile.js', 'savefile'], ['js/story.js', 'story'], ['js/live.js', 'live'], ['js/handoff.js', 'handoff'], ['js/premium.js', 'premium'], ['js/app.js', 'app'], ['js/app-premium.js', 'app.premium'],
    ['js/app-saves.js', 'app.activeSlot'], ['js/app-home.js', 'app.screens.home'], ['js/app-game.js', 'app.screens.game'],
    ['js/app-progress.js', 'app.freeMark'], ['js/app-feats.js', 'app.featsPanel'], ['js/app-tools.js', 'app.adoptBuild'], ['js/app-journal.js', 'app.screens.journal'],
    ['js/app-map.js', 'app.mapHas'], ['js/app-run.js', 'app.runMap'], ['js/app-reelbugs.js', 'app.reelMarks'], ['js/app-map-admin.js', 'app.mapFixes'], ['js/app-map-ways.js', 'app.waysOn'],
    ['js/app-hornet.js', 'app.hornet'], ['js/knight-moves.js', 'KNIGHT'], ['js/app-sister.js', 'app.sister'],
    ['js/app-handoff.js', 'app.handoffMark'],
  ];
  const missing = PARTS.filter(([, path]) => {
    let o = globalThis.SS;
    for (const k of path.split('.')) o = o == null ? undefined : o[k];
    return o == null;
  }).map(([file]) => file);
  if (!missing.length) {
    try { sessionStorage.removeItem('pharloom.reloaded'); } catch (e) { /* no storage */ }
  } else {
    const FLAG = 'pharloom.reloaded';
    let again = false;
    try { again = !!sessionStorage.getItem(FLAG); } catch (e) { again = true; }   // no storage: never reload
    if (!again) {
      try { sessionStorage.setItem(FLAG, '1'); location.reload(); return; } catch (e) { /* boot as it is */ }
    } else {
      const A = globalThis.SS && globalThis.SS.app;
      if (A && A.track) A.track('error', { part: 'boot', msg: ('missing ' + missing.join(' ')).slice(0, 64), at: missing[0] });
    }
  }
  const SS = globalThis.SS;
  const I = SS.i18n;
  const App = SS.app;
  const { PAGE_LANG, PAGE_VIEW, prefs, loadPrefs, splitHash, rebuildNF, persist, render } = App;

  loadPrefs();
  // The link's language; without one, the Spanish page speaks Spanish (and that counts as choosing it).
  const urlHash = splitHash(location.hash);
  const fromUrl = urlHash.lang || (PAGE_LANG === 'en' ? null : PAGE_LANG);
  // The screen: the link's; without it, the page's own; and with no link, wherever you left it.
  prefs.view = urlHash.view || PAGE_VIEW || prefs.view;
  App.build = urlHash.build;
  App.admin = urlHash.admin;   // #…&admin=1: the Map's admin mode (js/app-map-admin.js)
  App.ways = urlHash.ways;     // #…&ways=1: the Map's way finder test (js/app-map-ways.js)
  I.setLang(fromUrl || prefs.lang);
  prefs.lang = I.current;
  if (fromUrl) prefs.langChosen = true;   // a link with a language counts as choosing it
  rebuildNF();
  /* A language past English and Spanish brings its words in packs (js/lang/, js/i18n.js ready):
     the page starts once they're here, or without them (English where they'd go) if they fail. */
  I.ready(I.current, (ok) => {
    if (!ok && App.track) App.track('error', { part: 'lang', msg: 'no pack for ' + I.current, at: 'js/lang/' + I.current });
    start();
  });
  function start() {
    // A build in the link goes to Free mode (js/app-tools.js); without one, Free mode's own shows in the URL.
    if (App.adoptBuild) App.adoptBuild();
    // A boss's page opens Combat on that boss (js/app-fight.js).
    if (App.adoptFoe) App.adoptFoe(urlHash.view);
    persist();
    render();
    if (App.hornet) App.hornet.start();    // Hornet on the page, from now on (js/app-hornet.js)
    if (App.sister) App.sister.start();    // and the Knight on the sister site's link (js/app-sister.js)
    // The saves read again by today's code (js/app-saves.js), and the one you're in, if it follows the game's file, starts watching it.
    if (App.refreshSlots) App.refreshSlots();
    if (App.liveStart) App.liveStart();
    /* The Map's marks, some three thousand, that the Map, Progress, the Journal and the Inventory ask for:
       made once the page is at rest, so the first of them you open doesn't wait for it (half of that
       visit's time on a phone, 13-Dec-2026). A browser without requestIdleCallback (Safari) makes them then. */
    if (window.requestIdleCallback && App.oneReading && App.mapApi && App.mapApi.byKey) {
      addEventListener('load', () => requestIdleCallback(() => { try { App.oneReading(App.mapApi.byKey); } catch (e) { /* the screen that asks will say */ } }));
    }
  }
})();
