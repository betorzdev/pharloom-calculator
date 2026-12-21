/* js/live.js — a save slot kept in step with the real game (hallownest-calculator's
   design/08-live-sync.md; carried over with its own database name, plus the games store).
   The page keeps a handle to the game's save file (File System Access) and reads it again each
   time the game writes it, which is on resting at a bench and on quitting: "at each bench", not
   real time. No DOM and no language: js/app-saves.js paints what this says.
   Three pieces:
     canLive()             whether this browser can do it here (the picker, IndexedDB, not inside
                           a cross-origin iframe, which can't open the picker)
     links                 the handles, one per slot, in IndexedDB (a handle can't go in
                           localStorage), each with the file's stamp when it was last taken in
     games                 the save each slot was last read from, and the one before it, so the
                           slot is read again when the site learns something new (js/app-saves.js
                           refreshSlots); IndexedDB, as a save is too big for localStorage
     watch(opts)           a generic watcher: asks opts.read() every 2 s, also while the tab is hidden
                           (playing full screen hides it: the site is up to date when you come back)
                           (and at once on coming back to it) and reports what it finds. The file
                           is the first source (fileSource); our own mod's socket will be a second
                           one with the same shape. A missing file isn't 'lost' at once: the game
                           (or Steam Cloud) may be replacing it as it saves, so it's 'lost' only
                           once the misses in a row span LOST_AFTER, and then it's still looked
                           for every SLOW (and on coming back to the tab), 'live' again when found.
   The permission to read the file is short-lived: Chrome takes it back once the page has been
   5 minutes in the background (another tab or the window minimised, which is how one plays) or
   its site's last tab closes, and after 16 h at most; after a reload it's 'prompt' (checked on
   Windows, Chrome 154). The next request on a kept handle offers "Allow on every visit", and once
   chosen the grant stays: queryPermission says 'granted' on later visits (Chrome's blog, "Persistent
   permissions for the File System Access API"). So the watcher starts from queryPermission, paused
   without it; resume() asks again, which only works from a click; and while paused, coming back to
   the tab or the window asks queryPermission again (no prompt without a click) and goes on if it's
   'granted' (given in another tab, or for every visit). Nor does the picker's grant reach the copy
   read back from IndexedDB, even on the same page: whoever stores a handle asks on the stored
   copy, in the click, and hands that copy to the watcher (js/app-saves.js, link()).
   The permission isn't all: since Chrome 159 getFile() also refuses, with the permission granted, a
   file in one of the folders it keeps sites out of (~/Library, where the game saves on macOS; on
   Windows AppData\Local and Program Files, but not LocalLow, where the game saves there), as its
   picker did. Only the handle of a file dragged in is let through, not its stored copy. Asking again
   can't help, so that's 'blocked', never 'paused' (14-Dec-2026: a player on a Mac pressed Resume 60
   times). */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});

  const MS = 2000;
  const LOST_AFTER = 10000, SLOW = 12000;
  const DB = 'pharloom-live', LINKS = 'links', GAMES = 'games', PREMIUM = 'premium';

  function topLevel() {
    try { return window.top === window || !!window.top.location.href; } catch (e) { return false; }
  }
  /* Chrome's file picker refuses ~/.config on Linux ("it contains system files"), and that's where
     the game keeps its saves there, so on Linux the file is read once through the plain file input,
     which has no such rule, and isn't followed. */
  const linux = () => { try { return /Linux|X11/i.test(navigator.userAgent) && !/Android|CrOS/i.test(navigator.userAgent); } catch (e) { return false; } };
  /* Phones and tablets (Chrome Android has the picker since M132, iPad says Mac but has touch) never
     follow: the copy a phone imports never changes, so a link would only ask for permission again. */
  const handheld = () => { try { const u = navigator.userAgent + ' ' + ((navigator.userAgentData && navigator.userAgentData.platform) || ''); return /Android|iPhone|iPad|iPod|Mobile/i.test(u) || (/Mac/i.test(u) && navigator.maxTouchPoints > 1); } catch (e) { return false; } };
  function canLive() {
    try { return 'showOpenFilePicker' in window && 'indexedDB' in window && topLevel() && !linux() && !handheld(); } catch (e) { return false; }
  }

  /* ── The handles and the saves, in IndexedDB ──────────────────────────
     links.get(n) → { handle, name, stamp } or null; stamp = { lastModified, size } of the file
     the slot last took in. games.get(n) → { now, prev } or null, each { pd, sd, saved } as
     js/savefile.js read() and toSnapshot() take them (prev null until the game saves again).
     Every failure resolves to nothing: without IndexedDB there's no link and no copy. */
  let dbp = null;
  function db() {
    if (!dbp) {
      dbp = new Promise((ok, ko) => {
        let r;
        // 3: the paid extras' copy of their state (js/premium.js), beside the one in localStorage.
        try { r = indexedDB.open(DB, 3); } catch (e) { ko(e); return; }
        r.onupgradeneeded = () => {
          for (const s of [LINKS, GAMES, PREMIUM]) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s);
        };
        // A newer page in another tab upgrading the database gets it: this one opens it again when it next needs it.
        r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; ok(r.result); };
        r.onerror = () => ko(r.error);
      });
      dbp.catch(() => { dbp = null; });
    }
    return dbp;
  }
  async function idb(store, mode, fn) {
    const d = await db();
    return new Promise((ok, ko) => {
      const tx = d.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      tx.oncomplete = () => ok(req && req.result);
      tx.onerror = () => ko(tx.error);
      tx.onabort = () => ko(tx.error);
    });
  }
  const safe = (p, def) => p.then((v) => v, () => def);
  // Every record of a store, as { n: what(record) }.
  const every = (store, what) => safe(new Promise((ok, ko) => {
    db().then((d) => {
      const out = {};
      const tx = d.transaction(store, 'readonly');
      const req = tx.objectStore(store).openCursor();
      req.onsuccess = () => {
        const c = req.result;
        if (!c) return;
        out[c.key] = what(c.value);
        c.continue();
      };
      tx.oncomplete = () => ok(out);
      tx.onerror = () => ko(tx.error);
    }, ko);
  }), {});
  const table = (store) => ({
    get: (n) => safe(idb(store, 'readonly', (s) => s.get(n)), null).then((v) => v || null),
    put: (n, rec) => safe(idb(store, 'readwrite', (s) => s.put(rec, n)).then(() => true), false),
    drop: (n) => safe(idb(store, 'readwrite', (s) => s.delete(n)).then(() => true), false),
  });
  // links.all(): the slots that are linked, as { n: name }.
  const links = { ...table(LINKS), all: () => every(LINKS, (v) => (v && v.name) || '') };
  // dropHandheld(): on a phone or tablet, forget any link stored before (silently).
  async function dropHandheld() {
    if (!handheld() || !('indexedDB' in window)) return;
    const all = await links.all();
    for (const n of Object.keys(all)) await links.drop(isNaN(+n) ? n : +n);
  }
  const games = { ...table(GAMES), all: () => every(GAMES, (v) => v) };
  // premium.get('state') / put('state', …): js/premium.js keeps a second copy of its state here.
  const premium = table(PREMIUM);

  const stampOf = (file) => ({ lastModified: file.lastModified, size: file.size });
  const sameStamp = (a, b) => !!a && !!b && a.lastModified === b.lastModified && a.size === b.size;

  /* ── The file as a source ─────────────────────────────────────────────
     read(since) → { state: 'live' } when nothing changed since that stamp; { state: 'live', stamp,
     data } when it did and parse() took it; { state: 'paused' } without permission; { state: 'blocked' }
     when the browser refuses the file with the permission granted; { state: 'lost' } when it's gone.
     A file that can't be read or that parse() refuses (caught mid-write) counts as unchanged: the
     next tick tries again. */
  function fileSource(handle, parse) {
    const permission = async () => { try { return await handle.queryPermission({ mode: 'read' }); } catch (e) { return 'denied'; } };
    return {
      name: handle.name,
      permission,
      async request() {
        try { return await handle.requestPermission({ mode: 'read' }); } catch (e) { return 'denied'; }
      },
      async read(since) {
        let file;
        // Gone, or no permission; anything else (the game holding the file while it writes) is tried again.
        try { file = await handle.getFile(); } catch (e) {
          const why = e && e.name;
          if (why === 'NotAllowedError' || why === 'SecurityError') return { state: await permission() === 'granted' ? 'blocked' : 'paused' };
          return { state: why === 'NotFoundError' ? 'lost' : 'live' };
        }
        const stamp = stampOf(file);
        if (sameStamp(stamp, since)) return { state: 'live' };
        let data = null;
        try { data = parse(new Uint8Array(await file.arrayBuffer())); } catch (e) { data = null; }
        return data == null ? { state: 'live' } : { state: 'live', stamp, data };
      },
    };
  }

  /* ── The watcher ──────────────────────────────────────────────────────
     watch({ source, since, onData(data, stamp), onState(state) }) → { resume(), stop(), check() }.
     state: 'live' | 'paused' | 'blocked' | 'lost'; paused goes back to live by itself when the
     permission comes back (wake); blocked is only read again on coming back to the tab. onData is
     awaited before the next check, and whatever it does with the stamp is its business: the watcher
     only remembers it to compare. A miss (the
     file not there) turns 'lost' only once the misses in a row span lostAfter; while lost it
     checks every slow, and the file found again is 'live' and taken in. ms, slow, lostAfter and
     now are there for the tests. */
  function watch({ source, since = null, onData, onState, ms = MS, slow = SLOW, lostAfter = LOST_AFTER, now = () => Date.now() }) {
    let state = '', timer = 0, busy = false, stopped = false, missedAt = null;
    const every = (gap) => { clearInterval(timer); timer = gap ? setInterval(check, gap) : 0; };
    const set = (s) => {
      if (s === state) return;
      state = s;
      every(s === 'live' ? ms : s === 'lost' ? slow : 0);
      try { onState(s); } catch (e) { /* the page's problem */ }
    };
    async function check() {
      if (stopped || busy || (state !== 'live' && state !== 'lost' && state !== 'blocked')) return;
      busy = true;
      try {
        const r = await source.read(since);
        if (stopped) return;
        if (r.state === 'lost') {
          if (missedAt == null) missedAt = now();
          if (now() - missedAt >= lostAfter) set('lost');
          return;
        }
        missedAt = null;
        set(r.state);
        if (r.state !== 'live') return;
        if (r.stamp) {
          since = r.stamp;
          try { await onData(r.data, r.stamp); } catch (e) { /* the next change will try again */ }
        }
      } finally { busy = false; }
    }
    function run() {
      missedAt = null;
      if (state === 'live') every(ms); else set('live');
      check();
    }
    // Back on the tab: a read at once if live, lost or blocked; if paused, a look at the permission (asking needs a click).
    const wake = () => {
      if (state === 'live' || state === 'lost' || state === 'blocked') { check(); return; }
      if (state !== 'paused' || document.visibilityState === 'hidden') return;
      source.permission().then((p) => { if (!stopped && state === 'paused' && p === 'granted') run(); });
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('focus', wake);
    source.permission().then((p) => { if (!stopped) { if (p === 'granted') run(); else set('paused'); } });
    return {
      // From a click: the browser asks, and on yes it watches again (and reads at once).
      async resume() {
        if (stopped) return false;
        const p = await source.request();
        if (p === 'granted') { run(); return true; }
        return false;
      },
      stop() {
        stopped = true;
        every(0);
        document.removeEventListener('visibilitychange', wake);
        window.removeEventListener('focus', wake);
      },
      check,
      get state() { return state; },
    };
  }

  SS.live = { MS, LOST_AFTER, SLOW, canLive, dropHandheld, links, games, premium, fileSource, watch, stampOf, sameStamp };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.live;
})();
