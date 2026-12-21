/* js/app-saves.js — the Saves screen: free mode, and the four slots like the game's profile
   screen, with what each game carries and the game's own buttons: Import from the game on an
   empty one (a save only comes from the game's file: there's no New Game, since a save isn't
   changed here), Clear with the game's own question on a full one. Any slot can take a game
   imported from the real one: its Import button opens the import view in place of the list,
   which explains how to find the game's file (by system, with the folder to copy), takes it by
   drag and drop or with the picker, and shows what it read before anything is written
   (js/savefile.js reads it; a restore point too). The rules (what goes in a slot, switching,
   clearing) are in js/saves.js. Where the browser can (js/live.js), the picker keeps a handle to
   the file and the slot can stay linked to it: it catches up each time the game saves.
   Carried over from hallownest-calculator's js/app-saves.js; what changed is what a slot
   shows (Hornet's masks and Needle, the Act, the 100% and the Journal) and where Silksong keeps
   its saves. Shares SS.app with js/app.js (see there). */
(() => {
  'use strict';
  const SS = globalThis.SS;
  const S = SS.saves, F = SS.savefile, L = SS.live, CP = SS.completion, D = SS.data;
  const App = SS.app;
  const { t, pick, NT, esc, FLEURS, ART, prefs, savePrefs, brackets, screenHead, render, actions, here, PAGE_LANG, toast, track, pctSpace, screenOf } = App;
  const el = { get saves() { return screenOf('saves'); }, get home() { return screenOf('home'); } };

  let store = null;
  try { store = localStorage; } catch (e) { store = null; }
  // The slot whose Clear is asking for confirmation, or 0.
  let clearing = 0;
  /* The slot just cleared, whose Import comes in fading, or 0. After clearing the game you
     were in the page reloads, so it's handed over in sessionStorage with the row's height and
     where it was on the screen: the new page puts it back in the same place (land). */
  const CLEARED_KEY = 'pharloom.cleared';
  let justCleared = 0, landing = null;
  try {
    const h = JSON.parse(sessionStorage.getItem(CLEARED_KEY) || 'null');
    sessionStorage.removeItem(CLEARED_KEY);
    if (h && typeof h === 'object' && Number(h.n)) { justCleared = Number(h.n); landing = h; }
  } catch (e) { justCleared = 0; landing = null; }
  if (landing) { try { history.scrollRestoration = 'auto'; } catch (e) { /* nothing to put back */ } }
  // The page came in veiled (index.html). If it doesn't land on the row, the veil goes all the same.
  const unveil = () => document.documentElement.classList.remove('is-landing');
  if (document.documentElement.classList.contains('is-landing')) setTimeout(unveil, 2000);
  // Entering a game (leave) veils the page too: the new one comes in with a fade once painted.
  const ENTERED_KEY = 'pharloom.entered';
  try {
    if (sessionStorage.getItem(ENTERED_KEY)) {
      sessionStorage.removeItem(ENTERED_KEY);
      requestAnimationFrame(() => requestAnimationFrame(unveil));
    }
  } catch (e) { /* it came in unveiled */ }
  if (justCleared) setTimeout(() => { justCleared = 0; }, 1000);
  /* The import view: the slot it's for (0: the list shows), the system whose steps it shows,
     and the file: 'idle', 'reading', 'ready' (read: { name, snap, meta, restore }), 'shared' (it was
     shared.dat, kept as the account's achievements: shared, how many) or 'error'. */
  const imp = { n: 0, os: 'win', state: 'idle', shared: 0, file: null, fresh: false, copied: 0, sync: true, chosen: false };
  /* The link with the game (js/live.js): the linked slots ({ n: file name }), and the active
     slot's watcher and what it says: '' (not linked), 'live', 'paused', 'blocked' or 'lost'. */
  const live = { links: {}, ready: false, n: 0, name: '', state: '', watcher: null, locked: 0 };
  /* Following is a paid extra once its free benches are used (js/app-premium.js): `locked` is the
     linked slot left unfollowed then. The link stays stored, so a key brings it back as it was. */
  const paid = App.paid, paidMarks = App.paidMarks;   // js/app.js: fixed there, taken once here
  const liveLocked = () => !paid('live');
  const PM = () => App.premium;   // missing (blocked or failed): the gates above say locked, and nothing is drawn
  /* The game's file picker. Game Pass keeps a profile as a file with a long name and no extension
     (see SYSTEMS below), which a .dat/.json filter hides, so on that tab it takes any file. */
  const pickSave = (any = false) => any ? showOpenFilePicker({ id: 'ss-gamepass', multiple: false })
    : showOpenFilePicker({ id: 'ss-save', multiple: false,
      types: [{ description: 'Hollow Knight: Silksong', accept: { 'application/octet-stream': ['.dat'], 'application/json': ['.json'] } }] });

  /* ── What a slot carries ─────────────────────────────────────────────── */
  const num = (n) => App.NF[0].format(n);
  // A restore point's day (yyyy/mm/dd) in the language's own way: «6 sept 2026», "6 Sept 2026".
  const dayOf = (ymd) => {
    const [y, m, d] = ymd.split('/').map(Number);
    try { return new Date(y, m - 1, d).toLocaleDateString(SS.i18n.locale(), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ymd; }
  };
  /* The Hunter's Journal as Nuu counts it: the required entries with their kills done, of the ones
     the save's own game asks for (js/completion.js inBook: its mode and version). */
  function summary(snap) {
    const g = F.gameOf(snap), m = F.metaOf(snap);
    return { g, m, masks: 5 + g.masks, done: CP.count(g).total, journal: CP.bookDone(g.journal, m), bookMax: CP.bookNeed(m) };
  }
  const needleName = (n) => pick(D.NEEDLES[Math.max(0, Math.min(4, n))].name);
  const masksHtml = (n) => Array.from({ length: n }, (_, i) => `<img src="${ART.mask}" alt="" style="--r:${n - 1 - i}">`).join('');
  const fact = (k, v, max, pct) => `<span class="save-fact"><span class="save-k">${esc(k)}</span><b>${num(v)}${pct ? pctSpace() : ''}</b><i class="u">${max != null ? '/' + num(max) : ''}</i></span>`;

  function card(slot) {
    const n = slot.n, free = n === S.FREE;
    const label = free ? t('freeMode') : t('saveSlot', { n });
    // An empty slot's one way in is the game's file: importing is its whole row.
    if (!slot.snap) {
      return `<li class="save is-empty${justCleared === n ? ' is-cleared' : ''}" data-slot="${n}">
        <button type="button" class="save-main" data-act="saveImport" data-value="${n}" aria-label="${esc(label + ': ' + t('saveImport'))}">
          <span class="save-n">${n}</span>
          <span class="save-new">${FLEURS}${ICON_IMPORT}<span class="save-act-long">${esc(t('saveImport'))}</span><span class="save-act-short">${esc(t('saveImportShort'))}</span></span>
        </button>
      </li>`;
    }
    const here_ = slot.active ? `<span class="save-tag">${esc(t('saveCurrent'))}</span>` : '';
    if (free) {
      /* Once something is marked, its masks, completion and Needle as a save's row shows them
         (design/03-redesign.md, step 3, Free mode's marks, 4 A); a New Game, only its name. */
      const g = slot.active ? App.freeGame() : slot.snap['pharloom.owned'] != null ? F.gameOf(slot.snap) : App.newGame();
      const marked = App.freeMarked(g), view = marked && App.freeView ? App.freeView(g) : null;
      const sum = !view ? '' : `<span class="save-hud"><span class="save-masks">${masksHtml(5 + g.masks)}</span></span>
          <span class="save-nail"><img src="${ART.needle(g.needle)}" alt="" width="80" height="600"><span${NT}>${esc(needleName(g.needle))}</span></span>
          <span class="save-facts">${fact(t('completion'), Math.floor(CP.count(view).total), null, true)}</span>`;
      return `<li class="save is-free${slot.active ? ' is-active' : ''}" data-slot="0">
        <button type="button" class="save-main" data-act="savePick" data-value="0"${slot.active ? ' aria-current="true"' : ''}
          aria-label="${esc(label + (slot.active ? ', ' + t('saveCurrent') : ''))}" title="${esc(slot.active ? t('saveContinue') : t('saveLoad'))}">
          <span class="save-n"><img src="${ART.idle}" alt=""></span>
          <span class="save-name"><b>${esc(label)}</b>${here_}</span>
          ${sum}
        </button>
        <span class="save-foot save-note">${esc(t('freeModeNote'))}</span>
      </li>`;
    }
    const s = summary(slot.snap);
    const facts = [
      fact(t('completion'), s.done, null, true),
      fact(t('homeJournal'), s.journal, s.bookMax),
    ].join('');
    const act = `<span class="save-where">${esc(t('saveAct', { n: s.g.act }))}${s.m.steel ? ` · <span${NT}>${esc(t(s.m.dead ? 'saveDefeated' : 'steelSoul'))}</span>` : ''}</span>`;
    const shut = live.links[n] != null && liveLocked();   // linked, its free benches used: not followed
    const linked = live.links[n] != null ? `<span class="save-link${slot.active && live.state ? ' is-' + live.state : ''}">
        <span class="save-link-t">${esc(t('liveFollows', { file: live.links[n] }))}${slot.active && live.state ? ` · <b>${esc(t('liveState_' + live.state))}</b>` : shut ? ` · <b>${esc(t('premiumNotFollowing'))}</b>` : ''}</span>
        <button type="button" class="text-btn" data-act="liveUnlink" data-value="${n}">${esc(t('liveUnlink'))}</button>
      </span>` : '';
    const confirm = clearing === n ? ask('saveClearAsk', 'saveClear', n, 'saveClearNote')
      : `${App.handoffAct ? App.handoffAct(n, slot.snap) : ''}${linked && !shut ? '' : followBtn(n)}${importBtn(n)}<button type="button" class="save-act is-clear" data-act="saveClear" data-value="${n}">
          ${FLEURS}${ICON_CLEAR}<span class="save-act-t">${esc(t('saveClear'))}</span></button>`;
    return `<li class="save${slot.active ? ' is-active' : ''}${s.m.dead ? ' is-dead' : ''}" data-slot="${n}">
      <button type="button" class="save-main" data-act="savePick" data-value="${n}"${slot.active ? ' aria-current="true"' : ''}
        aria-label="${esc(label + (slot.active ? ', ' + t('saveCurrent') : ''))}" title="${esc(slot.active ? t('saveContinue') : t('saveLoad'))}">
        <span class="save-n">${n}</span>
        ${here_}
        <span class="save-hud"><span class="save-masks">${masksHtml(s.masks)}</span></span>
        <span class="save-nail"><img src="${ART.needle(s.g.needle)}" alt="" width="80" height="600"><span${NT}>${esc(needleName(s.g.needle))}</span></span>
        <span class="save-facts">${act}${facts}</span>
      </button>
      <span class="save-foot">${App.handoffFrom ? App.handoffFrom(slot.snap) : ''}${linked}${confirm}</span>
    </li>`;
  }

  /* A slot's buttons are the game's menu items: its capitals, and on hover or focus the menu's
     pointers either side. Their icons: a tray with an arrow coming in, a bin, two arrows turning. */
  const ICON_IMPORT = '<svg class="save-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12.5 V16.5 H17 V12.5"/><g class="save-ico-arrow"><path d="M10 2.5 V11.5"/><path d="M6.2 8 L10 11.8 L13.8 8"/></g></svg>';
  const ICON_CLEAR = '<svg class="save-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="save-ico-lid"><path d="M3 5.5 H17"/><path d="M7.8 5.5 V3.5 H12.2 V5.5"/></g><path d="M4.8 5.5 L5.8 17.5 H14.2 L15.2 5.5"/><path d="M8.3 8.8 V14.2"/><path d="M11.7 8.8 V14.2"/></svg>';
  const ICON_FOLLOW = '<svg class="save-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="save-ico-turn"><path d="M16 8.5 A6.2 6.2 0 0 0 4.6 6.4"/><path d="M4.2 3.2 V6.8 H7.8"/><path d="M4 11.5 A6.2 6.2 0 0 0 15.4 13.6"/><path d="M15.8 16.8 V13.2 H12.2"/></g></svg>';
  /* Its icon carries the lock once following is a paid extra, and «Free try» while the free benches last (js/app-premium.js). */
  const followBtn = (n) => (live.ready && L.canLive() ? `<button type="button" class="save-act is-follow" data-act="liveFollow" data-value="${n}"
    aria-label="${esc(t('saveSlot', { n }) + ': ' + t('liveFollow') + (App.premium ? App.premium.lockedSays('live') : ''))}" title="${esc(t('liveFollowHint'))}">${FLEURS}${App.premium ? App.premium.lockIcon('live', ICON_FOLLOW) : ICON_FOLLOW}<span class="save-act-t"><span class="save-act-long">${esc(t('liveFollow'))}</span><span class="save-act-short">${esc(t('liveFollowShort'))}</span>${App.premium && App.premium.trial('live') ? App.premium.tryTag(t('premiumTry')) : ''}</span></button>` : '');
  const importBtn = (n) => `<button type="button" class="save-act is-import" data-act="saveImport" data-value="${n}"
    aria-label="${esc(t('saveSlot', { n }) + ': ' + t('saveImport'))}">${FLEURS}${ICON_IMPORT}<span class="save-act-t"><span class="save-act-long">${esc(t('saveImport'))}</span><span class="save-act-short">${esc(t('saveImportShort'))}</span></span></button>`;
  // The question before clearing, the game's own, with a note under it: yes, no.
  const ask = (q, act, n, note) => `<span class="save-ask" role="group" aria-label="${esc(t(q) + (note ? ' ' + t(note) : ''))}">
      <span class="save-ask-q">${esc(t(q))}</span>
      ${note ? `<span class="save-ask-note">${esc(t(note))}</span>` : ''}
      <span class="save-ask-yn"><button type="button" class="save-act" data-act="${act}Yes" data-value="${n}">${FLEURS}<span class="save-act-t">${esc(t('yes'))}</span></button>
      <button type="button" class="save-act" data-act="${act}No" data-value="${n}">${FLEURS}<span class="save-act-t">${esc(t('no'))}</span></button></span>
    </span>`;

  /* ── The import view ──────────────────────────────────────────────────
     Where each system keeps the game's saves (the wiki's Save Data (Silksong); the Linux one
     checked on the author's machine), and how its file picker takes a pasted folder: Windows
     expands %USERPROFILE% in the name box, macOS opens "Go to folder" with ⇧⌘G and GTK/KDE the
     location bar with Ctrl+L. keys: what to press after «Choose file», the paste among them, shown
     in a row (design/121: the steps say it with keys, not sentences). Folders and keys aren't
     translated: they're what's on the disk. */
  const SYSTEMS = {
    win:   { name: 'Windows', dir: '%USERPROFILE%\\AppData\\LocalLow\\Team Cherry\\Hollow Knight Silksong', keys: ['Ctrl+V'] },
    mac:   { name: 'macOS', dir: '~/Library/Application Support/unity.Team-Cherry.Silksong', keys: ['⇧⌘G', '⌘V'] },
    linux: { name: 'Linux', dir: '~/.config/unity3d/Team Cherry/Hollow Knight Silksong', keys: ['Ctrl+L', 'Ctrl+V'] },
    /* Game Pass for PC (Microsoft Store build). From community reports, NOT checked here (no Game Pass
       save to hand): Steam thread 1030300/598537454201523913 (Sep 2025) gives the package
       TeamCherry.HollowKnightSilksong_y4jvztpgccj42 (the suffix may differ) and, under wgs\<id>\<folder>,
       container.<n> plus one file with a long hex name and no extension; copying that one renamed to
       user1.dat is said to work (and once reported "cannot be read"), so it is read as it is, with no
       change to js/savefile.js. The Xbox GDK likely writes a new GUID-named file on each save, so it is
       imported once and never followed (readFile). Chosen by hand: detectOs never returns it. */
    gp:    { name: 'Game Pass', dir: '%LOCALAPPDATA%\\Packages\\TeamCherry.HollowKnightSilksong_y4jvztpgccj42\\SystemAppData\\wgs', keys: ['Ctrl+V'], files: 'gp' },
  };
  const ua = () => { try { return ((navigator.userAgentData && navigator.userAgentData.platform) || '') + ' ' + navigator.userAgent; } catch (e) { return ''; } };
  const isMobile = () => /Android|iPhone|iPad|iPod|Mobile/i.test(ua());
  const detectOs = () => { const u = ua(); return /Mac/i.test(u) && !isMobile() ? 'mac' : /Linux|X11|CrOS/i.test(u) && !isMobile() ? 'linux' : 'win'; };
  const isDesktop = () => { try { return !isMobile() && !(/Mac/i.test(ua()) && navigator.maxTouchPoints > 1); } catch (e) { return false; } };

  const kbd = (k) => `<kbd translate="no">${esc(k)}</kbd>`;
  const NEXT = '<svg class="imp-next" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 1.5 L6.5 5 L3 8.5"/></svg>';
  const FILE_ICON = '<svg class="imp-ficon" width="14" height="18" viewBox="0 0 14 18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><path d="M1 1 H9 L13 5 V17 H1 Z"/><path d="M9 1 V5 H13"/></svg>';
  const DIR_ICON = '<svg class="imp-ficon" width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><path d="M1 2 H6 L7.5 3.5 H15 V13 H1 Z"/></svg>';
  const BACK = '<svg class="ic" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 1.5 L3.5 6 L8 10.5"/></svg>';

  function steps() {
    const sys = SYSTEMS[imp.os];
    // «Choose file» as a small plate of the button, then the keys and Enter.
    const how = [`<span class="imp-plate">${esc(t('impChoose'))}</span>`, ...sys.keys.map(kbd), kbd(t('impEnter'))].join(NEXT);
    const tabs = Object.entries(SYSTEMS).map(([id, x]) =>
      `<button type="button"${NT} data-act="importOs" data-value="${id}" aria-pressed="${id === imp.os}">${x.name}</button>`).join('');
    // What's in the folder: the account's folder, and in it the profiles and the restore points.
    // On Game Pass: the long-numbered folders, the profile (a long name, no extension) and container.1, which isn't one.
    const gp = sys.files === 'gp';
    const files = gp
      ? `<li translate="no">${DIR_ICON}000900000000…</li><li translate="no">${DIR_ICON}3E7A91C0D4B2…</li>`
        + `<li translate="no" class="is-pick">${FILE_ICON}7F1C02A9E8D35B64…</li><li translate="no" class="is-bak">${FILE_ICON}container.1</li>`
      : `<li translate="no">${DIR_ICON}123456789</li>`
        + [1, 2, 3, 4].map((k) => `<li translate="no">${FILE_ICON}user${k}.dat</li>`).join('')
        + `<li>${DIR_ICON}<span translate="no">Restore_Points1</span><span class="imp-sub">${esc(t('impAuto'))}</span></li>`;
    return `<ol class="imp-steps">
      <li class="imp-step" style="--i:0">
        <span class="imp-num" aria-hidden="true">1</span>
        <div class="imp-step-body">
          <h3 class="imp-step-title">${esc(t('impStep1'))}</h3>
          <div class="seg sm imp-os" role="group" aria-label="${esc(t('impOs'))}">${tabs}</div>
          <div class="imp-path">
            <code translate="no">${esc(sys.dir)}</code>
            <button type="button" class="text-btn imp-copy${imp.copied ? ' is-done' : ''}" data-act="importCopy">${esc(t(imp.copied ? 'impCopied' : 'impCopy'))}</button>
          </div>
        </div>
      </li>
      <li class="imp-step" style="--i:1">
        <span class="imp-num" aria-hidden="true">2</span>
        <div class="imp-step-body">
          <h3 class="imp-step-title">${esc(t('impStep2'))}</h3>
          <p class="imp-keys">${how}</p>
        </div>
      </li>
      <li class="imp-step" style="--i:2">
        <span class="imp-num" aria-hidden="true">3</span>
        <div class="imp-step-body">
          <h3 class="imp-step-title">${esc(t('impStep3'))}</h3>
          <ul class="imp-files" aria-hidden="true">${files}</ul>
          <p class="imp-text">${esc(t(gp ? 'impFilesGp' : 'impFiles'))}</p>
        </div>
      </li>
    </ol>`;
  }

  // What the drop zone holds in each state. The file's contents go in the preview, as a slot's card would show them.
  function dropInner() {
    const choose = (key, primary) => `<button type="button" class="btn${primary ? ' btn-primary' : ''}" data-act="importPick">${esc(t(key))}</button>`;
    if (imp.state === 'ready') {
      const f = imp.file, s = summary(f.snap), m = f.meta;
      const img = (src, i) => `<img src="${src}" alt="" style="--i:${i}">`;
      const masks = Array.from({ length: s.masks }, (_, i) => img(ART.mask, i)).join('');
      const h = Math.floor(m.time / 3600), min = Math.floor((m.time % 3600) / 60);
      const metaBits = [
        `<span>${esc(t('impTime', { h: num(h), m: num(min) }))}</span>`,
        `<span><span class="save-k">${esc(t('completion'))}</span> <b>${num(Math.floor(m.completion))}${pctSpace()}</b></span>`,
        `<span><span class="save-k"${NT}>${esc(t('rosaries'))}</span> <b>${num(m.rosaries)}</b></span>`,
      ].join('');
      const verText = [m.version ? t('impVersion', { v: m.version }) : '', f.restore && f.restore.date ? t('impRestore', { date: dayOf(f.restore.date) }) : '']
        .filter(Boolean).join(' · ');
      const ver = verText ? `<span class="imp-ver" translate="no">${esc(verText)}</span>` : '';
      const facts = [
        fact(t('saveAct', { n: s.g.act }).replace(/\s*\d+$/, ''), s.g.act),
        fact(t('homeJournal'), s.journal, s.bookMax),
        fact(t('cat_tools'), CP.count(s.g).categories[0].got, 51),
      ].join('');
      const full = store && S.list(store)[imp.n].snap;
      return `<div class="imp-found" role="status">
          <p class="imp-fname" translate="no">${FILE_ICON}${esc(f.name)}${m.steel ? `<span class="tag imp-steel"${NT}>${esc(t(m.dead ? 'saveDefeated' : 'steelSoul'))}</span>` : ''}</p>
          <div class="imp-hud"><span class="save-masks">${masks}</span></div>
          <div class="imp-nail"><img src="${ART.needle(s.g.needle)}" alt="" width="80" height="600"><span${NT}>${esc(needleName(s.g.needle))}</span></div>
          <p class="imp-meta">${metaBits}${ver}</p>
          <p class="save-facts imp-facts">${facts}</p>
          ${full ? `<p class="imp-warn">${esc(t('impReplace', { n: imp.n }))}</p>` : ''}
          ${f.handle ? syncOpt() : ''}
          <div class="imp-actions">
            <button type="button" class="btn btn-primary" data-act="importDo">${esc(t('impTitle', { n: imp.n }))}</button>
            <button type="button" class="text-btn" data-act="importPick">${esc(t('impOther'))}</button>
          </div>
        </div>`;
    }
    if (imp.state === 'shared') {
      return `<div class="imp-still">
          <img class="imp-figure is-feat" src="${SS.feats.icon('COMPLETION')}" alt="" width="128" height="128">
          <p class="imp-hint" role="status">${esc(t('impShared', { n: num(imp.shared), max: num(SS.achievements.LIST.length) }))}</p>
          ${choose('impChoose', true)}
        </div>`;
    }
    if (imp.state === 'error') {
      return `<div class="imp-still">
          <img class="imp-figure is-fallen" src="${ART.corpse}" alt="" width="92" height="108">
          <p class="imp-err" role="alert">${esc(t('saveImportBad'))}</p>
          <p class="imp-hint">${esc(t(SYSTEMS[imp.os].files === 'gp' ? 'saveImportHintGp' : 'saveImportHint'))}</p>
          ${choose('impOther', true)}
        </div>`;
    }
    return `<div class="imp-still">
        <img class="imp-figure" src="${ART.idle}" alt="" width="186" height="216">
        <p class="imp-drop-title">${esc(t(imp.state === 'reading' ? 'impReading' : 'impDrop'))}</p>
        <p class="imp-drop-drag" aria-hidden="true">${esc(t('impDropping'))}</p>
        ${imp.state === 'reading' ? '' : `<p class="imp-or">${esc(t('impOr'))}</p>${choose('impChoose', true)}${bench()}`}
      </div>`;
  }
  /* Following the game, shown before a file (design/121): Hornet resting at her bench, the turning
     arrows, the profile, and one line. Where this browser can't follow the file (js/live.js
     canLive(): Firefox, Safari, any browser on Linux), the picture greyed and where it can, as
     tags. Not on a phone, nor on the Game Pass tab (its file is never followed). */
  // Bone Bottom's bench (js/benches.js: 210 × 139, its seat at row 78) with Hornet resting on it (ART.resting: 207 × 186, her hem at 154): a box of 210 × 215.
  const REST = `<span class="imp-rest" aria-hidden="true"><img src="assets/benches/bone-bottom.png" alt="" style="left:0;top:35.35%;width:100%"><img src="${ART.resting}" alt="" style="left:0.71%;top:0;width:98.57%"></span>`;
  function bench() {
    if (!isDesktop() || SYSTEMS[imp.os].files === 'gp') return '';
    const off = !L.canLive();
    const tag = (s) => `<span class="tag" translate="no">${s}</span>`;
    const prof = esc(t('saveSlot', { n: '\u0001' })).replace('\u0001', `<b>${imp.n}</b>`);
    const where = off ? `<div class="imp-where">
        ${detectOs() === 'linux' ? `<span class="imp-where-row"><span class="save-k">${esc(t('impNotLinux'))}</span></span>` : ''}
        <span class="imp-where-row"><span class="save-k">${esc(t('impOnlyIn'))}</span>${tag('Chrome')}${tag('Edge')}${tag('Opera')}<span class="save-k">${esc(t('impOnOs'))}</span>${tag('Windows')}${tag('macOS')}</span>
      </div>` : '';
    return `<div class="imp-bench${off ? ' is-off' : ''}">
        <div class="imp-bench-pic">${REST}<span class="imp-bench-flow" aria-hidden="true">${ICON_FOLLOW}${!off && liveLocked() && PM() ? PM().badge() : ''}</span><span class="imp-bench-prof" aria-hidden="true">${prof}</span></div>
        <p class="imp-bench-t">${esc(t('impBench', { n: imp.n }))}</p>
        ${!off && App.premium && App.premium.trial('live') ? `<p class="imp-bench-try">${App.premium.tryTag(App.premium.benchesTry(App.premium.trial('live')))}</p>` : ''}
        ${where}
      </div>`;
  }
  // Following the game: one line on the site's on/off box (what it gives is drawn before the file, bench()). A press switches it.
  const syncOpt = () => `<div class="imp-sync">
      <button type="button" class="check imp-sync-v" role="switch" aria-checked="${imp.sync && !liveLocked()}"
        data-act="importSync"${liveLocked() && PM() ? ` aria-label="${esc(t('impSync') + PM().lockedSays('live'))}"` : ''}><span class="check-box" aria-hidden="true">${App.tick}</span><span class="imp-sync-t">${esc(t('impSync'))}</span>${liveLocked() ? App.premium.badge() : ''}</button>
    </div>`;
  const drop = () => `<div class="imp-drop" data-state="${imp.state}">
      <div class="imp-light" aria-hidden="true"></div>
      <div class="imp-drop-in">${dropInner()}</div>
      <p class="imp-private">${esc(t('impPrivate'))}</p>
    </div>`;
  // Only the drop zone changes with the file: the steps stay put.
  function paintDrop() {
    const z = el.saves.querySelector('.imp-drop');
    if (!z) { render(); return; }
    z.dataset.state = imp.state;
    z.querySelector('.imp-drop-in').innerHTML = dropInner();
  }

  function importView() {
    const fresh = imp.fresh;
    imp.fresh = false;
    return `<div class="saves-body imp${fresh ? ' is-fresh' : ''}">${brackets}
      <div class="imp-bar"><button type="button" class="text-btn imp-back" data-act="importClose">${BACK}${esc(t('savesTitle'))}</button></div>
      ${screenHead(esc(t('impTitle', { n: imp.n })))}
      ${isMobile() ? `<p class="imp-mobile">${esc(t('impMobile'))}</p>` : ''}
      <p class="imp-console">${esc(t('impConsole')).replace('{inv}', `<a class="text-btn" href="${App.here(App.hashFor('game'))}" data-act="view" data-value="game">${esc(t('navGame'))}</a>`)}</p>
      <div class="imp-grid">${steps()}${drop()}</div>
    </div>`;
  }

  function renderSaves(sec) {
    if (prefs.view !== 'saves') { imp.n = 0; sec.innerHTML = ''; return; }
    if (imp.n) { sec.innerHTML = importView(); return; }
    const [free, ...slots] = store ? S.list(store) : [{ n: S.FREE, active: true, snap: {} }];
    sec.innerHTML = `<div class="saves-body">${brackets}
      ${screenHead(esc(t('savesTitle')))}
      <div class="saves-lists">
        <ul class="saves-list is-free">${card(free)}</ul>
        ${slots.length ? `<ol class="saves-list">${slots.map(card).join('')}</ol>` : ''}
      </div>
    </div>`;
    if (landing) { const h = landing; landing = null; queueMicrotask(() => land(h)); }
  }
  App.screens.saves = renderSaves;

  /* Back from the reload after clearing the game you were in: the row where it was, the veil
     lifts once the fonts are in, then the row shrinks to the empty row's height. */
  function land(h) {
    const li = el.saves.querySelector(`.save[data-slot="${h.n}"]`);
    if (!li) { unveil(); return; }
    const from = Number(h.from) || 0, to = li.offsetHeight, shrinks = from > 0 && from !== to;
    if (shrinks) { li.style.height = from + 'px'; li.style.overflow = 'hidden'; }
    const at = () => { if (Number.isFinite(h.top)) window.scrollBy({ top: li.getBoundingClientRect().top - h.top, behavior: 'instant' }); };
    at();
    let fonts = Promise.resolve();
    try { if (document.fonts) fonts = document.fonts.ready; } catch (e) { /* no wait */ }
    Promise.race([fonts, new Promise((ok) => setTimeout(ok, 800))]).then(() => {
      at();
      unveil();
      // From the keyboard, the focus where it was before the reload: on the row, now its Import (as clearing another save leaves it).
      const imp = h.keys ? li.querySelector('[data-act="saveImport"]') : null;
      if (imp) imp.focus({ preventScroll: true });
      if (shrinks) setTimeout(() => shrink(li, to), 400);
    });
  }

  /* Entering another game reloads the page, like the game's own loading screen: every screen
     reads its slot again from scratch. It lands on Your game (or on Saves, after clearing). */
  function enter(view = 'home', swap = null) {
    prefs.view = view;
    savePrefs();
    const hash = [prefs.lang !== PAGE_LANG ? 'lang=' + prefs.lang : '', view !== 'home' ? 'view=' + view : '']
      .filter(Boolean).map((x, i) => (i ? '&' : '#') + x).join('');
    try { history.replaceState(null, '', here(hash)); } catch (e) { location.hash = hash; }
    if (!swap) { location.reload(); return; }
    swap();
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('is-leaving')));
  }
  /* Into the game without reloading, after an import that follows the file: the read permission
     just given lasts as long as this page, so the watcher takes the very handle that was granted. */
  function enterHere(rec) {
    imp.n = 0;
    stopLive();
    App.build = '';   // Free mode's, never a save's: left in the URL, a reload takes it for a link and goes back to Free mode (App.adoptBuild)
    scrollTo(0, 0);
    App.go('home', true);
    liveStart(rec);
  }

  /* Links a slot to the game's file: the handle is stored, and the read permission is asked on
     the stored copy, inside the click (the browser doesn't carry the picker's grant over to the
     copy read back from IndexedDB). Where the browser won't read the stored copy even so (a file
     dragged in from ~/Library: js/live.js), this page follows the handle it was given, which it
     does read; a later visit can't. → the record for liveStart, or null. */
  async function link(n, handle, name, stamp, askNow) {
    const stored = { handle, name, stamp };
    if (!(await L.links.put(n, stored))) return null;
    live.links[n] = name;
    track('save-link');
    const rec = await L.links.get(n);
    if (!rec || !rec.handle) return stored;
    if (askNow) try { await rec.handle.requestPermission({ mode: 'read' }); } catch (e) { /* the watcher says paused */ }
    return (await L.fileSource(rec.handle, parseSave).read(stamp)).state === 'blocked' ? { ...rec, handle } : rec;
  }

  /* Going into a game, seen: the slot's Needle catches the light and its masks glow; then the
     page fades to black and reloads (enter). Without motion, at once. */
  function leave(n, swap = null) {
    let still = false;
    try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { still = false; }
    if (still) { enter('home', swap); return; }
    if (!swap) try { sessionStorage.setItem(ENTERED_KEY, '1'); } catch (e) { /* it comes in without fading */ }
    const li = n ? el.saves.querySelector(`.save[data-slot="${n}"]`) : null;
    if (li) { li.classList.add('is-loading'); li.setAttribute('aria-busy', 'true'); }
    setTimeout(() => {
      document.documentElement.classList.add('is-leaving');
      setTimeout(() => enter('home', swap), 250);
    }, li ? 350 : 0);
  }

  Object.assign(actions, {
    savePick(node) {
      const n = Number(node.dataset.value);
      if (!store) { toast(t('savesNoStorage')); return; }
      track('save-pick', { slot: n === S.FREE ? 'free' : 'save' });
      if (S.read(store).active === n) { App.go('home', true); return; }
      if (S.select(store, n)) leave(n);
    },
    async saveImport(node) {
      if (!store) { toast(t('savesNoStorage')); return; }
      const n = Number(node.dataset.value);
      // The slot follows the file and only lost the permission: this click asks for it and the slot catches up; refused, the import as ever.
      if (n === live.n && live.state === 'paused' && await tryResume('import')) return;
      Object.assign(imp, { n, state: 'idle', file: null, fresh: true, copied: 0, sync: !liveLocked() });
      if (!imp.chosen) imp.os = detectOs();
      clearing = 0;
      if (prefs.view !== 'saves') App.go('saves'); else render();
      // After the move: from Your game, App.go sends the `screen` of the saves first, as it happens.
      track('import-open');
      if (el.saves.getBoundingClientRect().top < 0) el.saves.scrollIntoView({ block: 'start' });
      focusIn('.screen-title');
    },
    importClose() {
      const n = imp.n;
      imp.n = 0;
      render();
      focusIn(`[data-act="saveImport"][data-value="${n}"]`);
    },
    importOs(node) {
      if (imp.os !== node.dataset.value) track('import-os', { os: node.dataset.value, detected: detectOs() });
      imp.os = node.dataset.value; imp.chosen = true; imp.copied = 0;
      render();
      focusIn(`[data-act="importOs"][data-value="${imp.os}"]`);
    },
    importCopy() { copyPath(); },
    // With a handle where the browser gives one (the slot can then follow the file), with the hidden input where it doesn't.
    async importPick() {
      const any = SYSTEMS[imp.os].files === 'gp';
      picker.accept = any ? '' : '.dat,.json';
      /* A Game Pass profile is never followed (noFollow below), so it needs no handle, and its folder
         (AppData\Local\Packages) is one Chromium blocks: Opera hands the picked file over and then
         refuses to read it (Footworn, Dec 2026: 175 failed reads from 8 players, none on Chrome or
         Edge). The plain input has no such list. */
      if (any || !L.canLive()) { picker.value = ''; picker.click(); return; }
      let h;
      try { [h] = await pickSave(any); } catch (e) {
        if (!e || e.name !== 'AbortError') { picker.value = ''; picker.click(); }
        return;
      }
      readHandle(h);
    },
    importSync(node) {
      if (liveLocked()) { if (PM()) PM().plate('live', () => { imp.sync = true; render(); }); return; }
      imp.sync = !imp.sync;
      node.setAttribute('aria-checked', String(imp.sync));
    },
    async importDo() {
      const n = imp.n, f = imp.file;
      if (!f || !store) return;
      S.importTo(store, n, f.snap);
      await L.games.put(n, { now: f.raw, prev: null });
      track('save-import');
      let rec = null;
      if (f.handle && imp.sync && !liveLocked()) rec = await link(n, f.handle, f.name, f.stamp, true);
      else if (live.links[n] != null) { await L.links.drop(n); delete live.links[n]; }
      if (S.read(store).active !== n) S.select(store, n);
      // Your game asks for a donation on the visit this import lands on (js/app.js, askHtml).
      if (rec) { if (App.freshSave) App.freshSave(); } else try { sessionStorage.setItem('pharloom.fresh', '1'); } catch (e) { /* no ask this time */ }
      leave(0, rec ? () => enterHere(rec) : null);
    },
    // Following a slot that follows nothing: the file is picked, the slot takes it in at once, and follows it from then on.
    async liveFollow(node) {
      const n = Number(node.dataset.value);
      if (!store) return;
      // A paid extra once its free benches are used: the plate, and after the key, on as asked.
      if (liveLocked()) { if (PM()) PM().plate('live', () => actions.liveFollow(node)); return; }
      // Linked already (left unfollowed while locked): followed again from the link kept.
      if (live.links[n] != null) { if (n === activeSlot()) { stopLive(); live.locked = 0; await liveStart(); } render(); return; }
      let h, file, r;
      try { [h] = await pickSave(); } catch (e) { return; }
      try { file = await h.getFile(); r = F.read(new Uint8Array(await file.arrayBuffer())); } catch (e) { r = null; }
      if (!r || !r.ok) { toast(t('saveImportBad')); return; }
      await keep(n, rawOf(r, file), S.sync(store, n, F.toSnapshot(r.pd, r.sd, file.lastModified)));
      const active = n === activeSlot();
      const rec = await link(n, h, file.name, L.stampOf(file), active);
      if (!rec) { toast(t('liveFollowNo')); return; }
      if (active) { stopLive(); render(); await liveStart(rec); } else render();
      toast(t('liveFollowing', { n, file: file.name }));
      focusIn(`.save[data-slot="${n}"] [data-act="liveUnlink"]`);
    },
    async liveUnlink(node) {
      const n = Number(node.dataset.value);
      await L.links.drop(n);
      delete live.links[n];
      if (n === live.n) stopLive();
      render();
      focusIn(`.save[data-slot="${n}"] .save-main`);
    },
    async liveResume() {
      if (!live.watcher) return;
      if (!(await tryResume('banner'))) toast(t('liveResumeNo'));
    },
    liveRelink() {
      App.go('saves');
      actions.saveImport({ dataset: { value: String(live.n) } });
    },
    saveClear(node) { clearing = Number(node.dataset.value); render(); focusIn('[data-act="saveClearNo"]'); },
    saveClearNo(node) { const n = clearing; clearing = 0; render(); focusIn(`[data-act="saveClear"][data-value="${n || node.dataset.value}"]`); },
    saveClearYes(node) {
      const n = Number(node.dataset.value);
      clearing = 0;
      if (!store || !S.list(store)[n].snap) { render(); return; }
      shatter(n, () => {
        const wasActive = S.read(store).active === n;
        if (!S.clear(store, n)) { render(); return; }
        if (live.links[n] != null) { L.links.drop(n); delete live.links[n]; if (n === live.n) stopLive(); }
        L.games.drop(n);
        justCleared = n;
        const was = el.saves.querySelector(`.save[data-slot="${n}"]`);
        const from = was ? was.offsetHeight : 0;
        // Clearing the game you're in drops you into free mode: the page reloads, but stays here, with the row where it was.
        if (wasActive) {
          let keys = false;
          try { keys = document.activeElement.matches(':focus-visible'); } catch (e) { keys = false; }
          try {
            sessionStorage.setItem(CLEARED_KEY, JSON.stringify({ n, from, top: was ? was.getBoundingClientRect().top : null, keys }));
            history.scrollRestoration = 'manual';
          } catch (e) { /* it comes in without fading */ }
          document.documentElement.classList.add('is-leaving');
          setTimeout(() => enter('saves'), 250);
          return;
        }
        render();
        settle(n, from);
        focusIn(`[data-act="saveImport"][data-value="${n}"]`);
        setTimeout(() => { justCleared = 0; }, 1000);
      });
    },
  });
  /* Clearing, seen: the masks break one by one from the right, as health is lost on the HUD,
     and the rest of the slot fades away as embers rising. Without motion, at once. */
  function shatter(n, done) {
    const li = el.saves.querySelector(`.save[data-slot="${n}"]`);
    let still = false;
    try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { still = false; }
    if (!li || still) { done(); return; }
    const masks = li.querySelectorAll('.save-masks img').length;
    li.style.setProperty('--masks', masks);
    const dust = Array.from({ length: 18 }, () => {
      const r = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
      return `<i style="--x:${r(4, 96)}%;--y:${r(15, 85)}%;--dx:${r(-24, 24)}px;--s:${r(2, 4)}px;--d:${r(0.35, 0.8)}s;--o:${r(0.4, 0.9)}"></i>`;
    }).join('');
    li.insertAdjacentHTML('beforeend', `<span class="save-dust" aria-hidden="true">${dust}</span>`);
    li.classList.add('is-clearing');
    li.setAttribute('aria-busy', 'true');
    setTimeout(done, masks * 70 + 900);
  }
  // The emptied slot is shorter than the full one: the row shrinks from the height it had.
  function settle(n, from) {
    const li = el.saves.querySelector(`.save[data-slot="${n}"]`);
    if (!li || !from) return;
    const to = li.offsetHeight;
    if (to === from) return;
    li.style.height = from + 'px';
    li.style.overflow = 'hidden';
    shrink(li, to);
  }
  function shrink(li, to) {
    void li.offsetHeight;
    li.style.transition = 'height var(--dur-slow) var(--ease)';
    li.style.height = to + 'px';
    const end = () => { li.style.height = li.style.overflow = li.style.transition = ''; };
    li.addEventListener('transitionend', end, { once: true });
    setTimeout(end, 600);
  }

  /* The file picker lives outside the screen (which is redrawn whole) and is opened from the
     click itself, as browsers require. The file is read in the browser: it isn't sent anywhere. */
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = '.dat,.json';
  picker.hidden = true;
  document.body.appendChild(picker);
  picker.addEventListener('change', () => { if (picker.files && picker.files[0]) readFile(picker.files[0]); });

  /* A handle the browser won't read (a folder on Chromium's blocklist) falls back to the plain
     file, which has no such list: the one dropped beside it, or, while the click that picked it
     still counts, the hidden input. */
  async function readHandle(h, dropped = null) {
    if (!imp.n || !h || h.kind !== 'file') return;
    let file;
    try { file = await h.getFile(); } catch (e) {
      if (dropped) { readFile(dropped); return; }
      if (navigator.userActivation && navigator.userActivation.isActive) { picker.value = ''; picker.click(); return; }
      imp.state = 'error'; imp.file = null; paintDrop(); track('import-bad', F.importProps('', 'io')); return;
    }
    readFile(file, h);
  }
  // A Game Pass profile is imported once, never followed: its file has no extension and, as far as is known, is replaced by a new one on each save.
  const noFollow = (file) => SYSTEMS[imp.os].files === 'gp' || F.importProps(file.name, 'x').ext === 'none';
  function readFile(file, handle = null) {
    if (!imp.n) return;
    imp.state = 'reading'; imp.file = null; imp.sync = true;
    paintDrop();
    const reader = new FileReader();
    reader.onload = () => {
      const r = F.read(new Uint8Array(reader.result));
      if (!r.ok) {
        /* shared.dat where a profile goes (40 of December's import-bad): the account's achievements,
           kept for Progress (js/app-feats.js), and the profile still asked for. */
        const sh = r.error === 'notSave' && App.takeShared ? App.takeShared(new Uint8Array(reader.result), file.lastModified, 'import') : null;
        if (sh && sh.ok) { imp.state = 'shared'; imp.shared = sh.n; paintDrop(); return; }
        imp.state = 'error'; paintDrop(); track('import-bad', F.importProps(file.name, r.error)); return;
      }
      // A restore point isn't the game's live file: it can be imported, not followed.
      imp.file = { name: file.name, snap: F.toSnapshot(r.pd, r.sd, file.lastModified), meta: F.meta(r.pd), raw: rawOf(r, file),
        restore: r.restore || null, handle: r.restore || noFollow(file) ? null : handle, stamp: L.stampOf(file) };
      imp.state = 'ready';
      paintDrop();
      track('import-read');
      focusIn('[data-act="importDo"]');
    };
    reader.onerror = () => { imp.state = 'error'; paintDrop(); track('import-bad', F.importProps(file.name, 'io')); };
    reader.readAsArrayBuffer(file);
  }

  /* Dragging a file anywhere over the import view lights the zone up, and letting go anywhere
     there reads it. dragenter and dragleave come for every child crossed, hence the count. */
  let dragDepth = 0;
  const hasFiles = (e) => !!e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
  const setDrag = (on) => { const z = el.saves.querySelector('.imp-drop'); if (z) z.classList.toggle('is-drag', on); };
  el.saves.addEventListener('dragenter', (e) => { if (!imp.n || !hasFiles(e)) return; e.preventDefault(); dragDepth++; setDrag(true); });
  el.saves.addEventListener('dragover', (e) => { if (!imp.n || !hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  el.saves.addEventListener('dragleave', () => { if (!imp.n) return; dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) setDrag(false); });
  el.saves.addEventListener('drop', (e) => {
    if (!imp.n || !hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0; setDrag(false);
    const item = e.dataTransfer.items && e.dataTransfer.items[0];
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (L.canLive() && item && item.getAsFileSystemHandle) {
      item.getAsFileSystemHandle().then((h) => readHandle(h, file), () => { if (file) readFile(file); });
      return;
    }
    if (file) readFile(file);
  });
  // The same over Your game's invitation (js/app-home.js): into the first empty save, already reading it.
  let homeDepth = 0;
  const inviting = (e) => prefs.view === 'home' && !activeSlot() && hasFiles(e);
  const setHomeDrag = (on) => { const z = el.home.querySelector('.hm-invite'); if (z) z.classList.toggle('is-drag', on); };
  el.home.addEventListener('dragenter', (e) => { if (!inviting(e)) return; e.preventDefault(); homeDepth++; setHomeDrag(true); });
  el.home.addEventListener('dragover', (e) => { if (!inviting(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  el.home.addEventListener('dragleave', () => { homeDepth = Math.max(0, homeDepth - 1); if (!homeDepth) setHomeDrag(false); });
  el.home.addEventListener('drop', (e) => {
    if (!inviting(e)) return;
    e.preventDefault();
    homeDepth = 0; setHomeDrag(false);
    const item = e.dataTransfer.items && e.dataTransfer.items[0];
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    const handle = L.canLive() && item && item.getAsFileSystemHandle ? item.getAsFileSystemHandle() : null;
    App.importFirstEmpty();
    if (handle) handle.then((h) => readHandle(h, file), () => { if (file) readFile(file); });
    else if (file) readFile(file);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && imp.n && prefs.view === 'saves') actions.importClose();
  });

  // Copy the folder: the clipboard API, or selecting the text and the old copy command.
  function copyPath() {
    const text = SYSTEMS[imp.os].dir;
    const done = () => {
      imp.copied++;
      const k = imp.copied, b = el.saves.querySelector('.imp-copy');
      if (b) { b.textContent = t('impCopied'); b.classList.add('is-done'); }
      setTimeout(() => {
        if (imp.copied !== k) return;
        imp.copied = 0;
        const x = el.saves.querySelector('.imp-copy');
        if (x) { x.textContent = t('impCopy'); x.classList.remove('is-done'); }
      }, 2000);
    };
    const fallback = () => {
      const code = el.saves.querySelector('.imp-path code');
      try {
        const range = document.createRange(); range.selectNodeContents(code);
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
        if (document.execCommand('copy')) done();
      } catch (e) { /* the text stays selected: it can be copied by hand */ }
    };
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
  }
  const focusIn = (sel) => { const b = el.saves.querySelector(sel); if (b) b.focus(); };

  // The slot you're playing, or 0 (S.FREE) in free mode; and its game, as the screens read it.
  const activeSlot = () => (store ? S.read(store).active : S.FREE);
  // The slot the site shows (js/saves.js FREE in Free mode): the Map keeps its Act filter's pick per slot.
  App.slotNow = activeSlot;
  /* One reading for everything a render draws (App.oneReading, js/app.js render): its painters ask for
     the game, its profile and Free mode's marks over and over (the Journal, two or three times an
     entry), and each answer was a copy of the whole game made anew, 0.5 ms on a phone's CPU. Nothing
     changes a game in the middle of a render, so they share one, to read and not to change; out of a
     render each call reads it again, its own copy. */
  let reading = null;
  App.oneReading = (fn) => { const outer = reading; reading = {}; try { return fn(); } finally { reading = outer; } };
  const read = (what, how) => { if (!reading) return how(); if (!(what in reading)) reading[what] = how(); return reading[what]; };
  App.game = () => read('game', () => (store && activeSlot() ? F.gameOf(S.snapshot(store)) : null));
  App.gameMeta = () => read('meta', () => (store && activeSlot() ? F.metaOf(S.snapshot(store)) : null));
  /* Free mode's own marks (design/03-redesign.md, step 4): your game, marked by hand, in the same
     keys a save uses (slot 0's, so they stay with Free mode): pharloom.owned for the Tools, Crests,
     Silk Skills and abilities, pharloom.progress for the ladders (the Needle, the Kit, the Pouch,
     masks, silk, Silk Hearts), the Hunter's evolution (build.hunterStage), the Everbloom, the
     pieces, the purse (the held counts and the two currencies), the Farsight, the Journal and the
     Relics and Mementos; pharloom.journal for the Hunter's Journal, its kills by entry as a save
     keeps them (js/app-journal.js marks them). With nothing marked it's a New Game (design/42, 1 A): Hornet as the game
     starts her, the Hunter Crest and nothing else. App.game() stays null, so the screens that
     read only a save are Free mode's; the Inventory, Progress, the Map and the Crest screen's
     «What I have» read this. The Crest screen's own build (pharloom.build) is apart: to try. */
  const NEW_GAME = Object.freeze({ tools: [], crests: ['hunter'], skills: [], arts: [], needle: 0, kit: 0, pouch: 0, masks: 0, spools: 0, hearts: 0,
    build: { hunterStage: 1 } });
  let memFree;   // where the marks live while the page is open if the browser keeps nothing
  const freeSnap = () => {
    if (!store || memFree !== undefined) return memFree || null;
    try { return store.getItem('pharloom.owned') != null ? S.snapshot(store) : null; } catch (e) { return null; }
  };
  App.freeGame = () => read('free', () => {
    if (activeSlot() !== S.FREE) return null;
    const snap = freeSnap();
    return snap ? F.gameOf(snap) : { ...F.gameOf({}), ...NEW_GAME };
  });
  App.newGame = () => ({ ...F.gameOf({}), ...NEW_GAME });
  /* Whether Free mode has anything marked beyond a New Game (design/03-redesign.md, step 3, Free
     mode's marks): then Your game, the screen bar and Profiles show it as they show a save. Every
     field of the game against a New Game's, an empty value (0, false, [], {}) the same as none, so
     unmarking everything is a New Game again, and a field the game gains later counts by itself. */
  const blank = (v) => v == null || v === false || v === 0 || v === '' || (typeof v === 'object' && Object.values(v).every(blank));
  App.freeMarked = (g = App.freeGame()) => {
    if (!g) return false;
    const b = App.newGame();
    return [...new Set([...Object.keys(g), ...Object.keys(b)])].some((k) => JSON.stringify(g[k]) !== JSON.stringify(b[k]) && !(blank(g[k]) && blank(b[k])));
  };
  const JOURNAL_IDS = new Set(SS.journal.BOOK.map((e) => e.id));
  /* Free mode's road and Tasks (design/144): the fields of a save that js/acts.js freeMark sets,
     the wishes by their keys as a save keeps them. A New Game's are Act 1 with nothing marked. */
  const freeRoad = (g) => ({ act: Math.max(1, Math.min(3, g.act | 0 || 1)), quests: g.quests || [], wishes: (g.wishes || []).map((i) => F.pieceKey(SS.collectibles.WISHES[i])),
    bellshrines: g.bellshrines || [], lastJudge: !!g.lastJudge, phantom: !!g.phantom, snareOffered: !!g.snareOffered, snarePieces: g.snarePieces || [],
    snareReady: !!g.snareReady, endings: g.endings || [], caravan: g.caravan | 0, laceTower: !!g.laceTower, bellhomeKey: !!g.bellhomeKey });
  /* Free mode's keys for a game, as setFreeGame writes them (and js/app-premium.js counts them). */
  App.freeSnapOf = (g) => {
    const int = (v, max) => Math.max(0, Math.min(max, Number.isInteger(v) ? v : 0));
    const top = S.LADDER_TOP;
    const stage = g && g.build && Number.isInteger(g.build.hunterStage) ? Math.max(1, Math.min(3, g.build.hunterStage)) : 1;
    const snap = !g ? null : {
      'pharloom.owned': JSON.stringify({ tools: g.tools, crests: g.crests, skills: g.skills, arts: g.arts }),
      'pharloom.progress': JSON.stringify({ needle: int(g.needle, top.needle), kit: int(g.kit, top.kit), pouch: int(g.pouch, top.pouch),
        masks: int(g.masks, top.masks), spools: int(g.spools, top.spools), hearts: int(g.hearts, top.hearts), build: { hunterStage: stage },
        everbloom: !!g.everbloom, pieces: g.pieces.map((i) => F.pieceKey(SS.collectibles.PIECES[i])),
        purse: g.purse || {}, silkeaters: g.silkeaters || 0, rosaries: g.rosaries || 0, shards: g.shards || 0, farsight: !!g.farsight, hasJournal: !!g.hasJournal, items: g.items || {},
        extras: (g.extras || []).map((i) => F.pieceKey(SS.spots.EXTRAS[i])), reelGiven: g.reelGiven || [],
        // The road and the Tasks marked by hand (js/acts.js freeMark), as a save keeps them.
        ...freeRoad(g) }),
      'pharloom.journal': JSON.stringify(Object.fromEntries(Object.entries(g.journal || {})
        .filter(([id, k]) => JOURNAL_IDS.has(id) && Number.isInteger(k) && k >= 0))),
    };
    return snap;
  };
  /* Free mode's marks written: → false when they weren't, a change past the free marks
     (js/app-premium.js allowMarks, which opens the plate; with the switch off it never refuses). */
  App.setFreeGame = (g) => {
    if (activeSlot() !== S.FREE) return false;
    const snap = App.freeSnapOf(g);
    if (snap && !paidMarks(freeSnap(), snap)) return false;
    if (!store || memFree !== undefined) { memFree = snap; return true; }
    try {
      for (const k of ['pharloom.owned', 'pharloom.progress', 'pharloom.journal']) if (snap) store.setItem(k, snap[k]); else store.removeItem(k);
    } catch (e) { memFree = snap; }
    return true;
  };
  /* Free mode's marks from an older visit, when the ladders were the build's (js/saves.js
     migrateFree, design/42, 4 A): moved over once, on load, without a notice (Albert, 13 Oct
     2026: no «New» notices). The notice's old flag, pharloom.freeNote, is cleared. */
  if (store) {
    // Its marks count as any (the bypass audit, B8); with the premium's scripts missing it waits.
    const fits = (before, after) => !App.PAID || (!!PM() && PM().fits(before, after));
    try { S.migrateFree(store, fits); store.removeItem('pharloom.freeNote'); } catch (e) { /* left as it was */ }
  }

  /* ── Following the game ───────────────────────────────────────────────
     Only the slot you're in watches its file; another linked one catches up on entering it.
     When the game saves, the slot takes the file in and every screen repaints. The stamp is
     kept with the link, so that a reload doesn't take in again a file already taken in. */
  const parseSave = (bytes) => { const r = F.read(bytes); return r.ok ? r : null; };

  /* The save each slot was read from, kept (js/live.js games) so that the slot is read again by
     today's code: a mark, a check or a count the site learned after the import shows as the game
     has it, with no need to import it again. As sync keeps pharloom.prev, the copy keeps the save
     before when the game changed (S.sync said 'game'). */
  const rawOf = (r, file) => ({ pd: r.pd, sd: r.sd, saved: file.lastModified });
  async function keep(n, now, changed) {
    const was = await L.games.get(n);
    await L.games.put(n, { now, prev: changed === 'game' ? (was && was.now) || null : (was && was.prev) || null });
  }
  // At startup, every slot with its save kept is read again (S.refresh changes nothing when it's the same).
  async function refreshSlots() {
    if (!store) return;
    const all = await L.games.all();
    let shown = false;
    for (const [k, g] of Object.entries(all)) {
      const n = Number(k);
      if (!g || !g.now || !g.now.pd) continue;
      let changed = false;
      try {
        const snapOf = (x) => F.toSnapshot(x.pd, x.sd || null, x.saved);
        changed = S.refresh(store, n, snapOf(g.now), g.prev && g.prev.pd ? snapOf(g.prev) : null);
      } catch (e) { changed = false; }
      if (changed && (n === activeSlot() || prefs.view === 'saves')) shown = true;
    }
    if (shown) render();
  }
  function stopLive() {
    if (live.watcher) live.watcher.stop();
    Object.assign(live, { n: 0, name: '', state: '', watcher: null });
    held = false;
  }
  /* What changed is told to whoever is looking: a save that comes in while the page is hidden
     (the player is in the game) keeps its notice until the page shows again. It's the latest
     save's, as App.gainedLine reads it then (pharloom.prev is the save before that one). */
  let held = false;
  const gainedToast = () => toast((App.gainedLine && App.gainedLine()) || t('liveUpdated'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !held) return;
    held = false;
    if (live.n && activeSlot() === live.n) gainedToast();
  });
  /* Another tab of the site writes the same localStorage (the same game followed twice: the
     first tab to read the file takes it in, and this one's S.sync then finds nothing new). Its
     pharloom.* keys repaint this page; its preferences (screen, language) stay its own. If the
     other tab entered another game (or cleared this one), the page reloads, as entering a game
     does here: every screen reads the new slot from scratch, never a mix of two. hollow.* is the
     sister site's and isn't looked at. */
  let repaint = 0;
  const activeIn = (v) => S.read({ getItem: () => v }).active;
  window.addEventListener('storage', (e) => {
    if (!store || e.storageArea !== store) return;
    if (e.key != null && (!e.key.startsWith('pharloom.') || e.key === 'pharloom.prefs')) return;
    if (e.key == null || (e.key === S.SAVES_KEY && activeIn(e.oldValue) !== activeIn(e.newValue))) { location.reload(); return; }
    clearTimeout(repaint);
    repaint = setTimeout(render, 50);
  });
  let synced = false;
  /* For the live-pause and live-resume events: when this watcher went live (0 until it does,
     so a page that starts paused never reports a drop), whether it ever has, the state before
     this one, and which click is asking to resume (empty: the watcher went on by itself). */
  let liveAt = 0, liveEver = false, liveWas = '', resumeVia = '';
  const afterBucket = (ms) => { const m = ms / 60000; return m < 5 ? '<5' : m < 15 ? '5-15' : m < 60 ? '15-60' : '60+'; };
  const resumeAt = () => (liveEver ? 'mid' : 'start');
  function trackLiveState(s) {
    const was = liveWas;
    liveWas = s;
    if (s === 'live') {
      // Paused and now live again, whichever way (the notice's button, Import, or the permission coming back).
      if (was === 'paused') track('live-resume', { result: 'ok', at: resumeAt(), via: resumeVia || 'auto' });
      liveAt = Date.now(); liveEver = true;
      return;
    }
    if (!liveAt) return;
    track('live-pause', { state: s, after: afterBucket(Date.now() - liveAt), hidden: document.hidden ? '1' : '0' });
    liveAt = 0;
  }
  // A click asking for the permission again: the one place a refusal is seen (a success shows as paused to live).
  async function tryResume(via) {
    if (!live.watcher) return false;
    resumeVia = via;
    const ok = await live.watcher.resume();
    resumeVia = '';
    if (!ok) track('live-resume', { result: 'no', at: resumeAt(), via });
    return ok;
  }
  async function liveStart(given = null) {
    if (!store) return;
    if (!L.canLive()) { L.dropHandheld(); return; }
    live.links = await L.links.all();
    live.ready = true;
    const n = activeSlot();
    const rec = n === S.FREE ? null : given || await L.links.get(n);
    if (!rec || !rec.handle) { if (prefs.view === 'saves') render(); return; }
    if (App.premium) await App.premium.ready;
    if (liveLocked()) { live.locked = n; render(); return; }
    live.locked = 0;
    let stamp = rec.stamp || null;
    Object.assign(live, { n, name: rec.name || rec.handle.name, state: '' });
    liveAt = 0; liveEver = false; liveWas = ''; resumeVia = '';
    live.watcher = L.watch({
      source: L.fileSource(rec.handle, parseSave),
      since: stamp,
      async onData(r, next) {
        // Checked where the save is taken in, not only where following starts.
        if (liveLocked()) { stopLive(); live.locked = n; render(); return; }
        stamp = next;
        const changed = S.sync(store, n, F.toSnapshot(r.pd, r.sd, next.lastModified));
        await keep(n, rawOf(r, next), changed);
        await L.links.put(n, { ...rec, stamp });
        // A save taken in uses one of the free benches; the last one ends the following.
        if (changed && PM() && !PM().useBench()) {
          stopLive();
          live.locked = n;
          render();
          toast(t('premiumTryOver', { n }));
          return;
        }
        if (!changed || activeSlot() !== n) return;
        render();
        if (changed === 'game') { if (document.hidden) held = true; else gainedToast(); }
        if (!synced) { synced = true; track('save-sync'); }
      },
      onState(s) { live.state = s; trackLiveState(s); render(); },
    });
  }
  /* A save the site read before it knew Sea of Sorrow (patch 1.1, 11-Dec-2026; the site caught up
     on 12-Dec): the published site kept a 1.1 save without the expansion's Tools and Crest, and the
     file isn't kept, so only importing it again brings them. Such a slot has no seafarerUp (every
     import since writes it) and the game's own figure is above the site's; a notice above the
     screen asks for the import, into this profile, and goes once it's done. */
  const staleSos = () => {
    const n = activeSlot();
    if (!store || !n) return null;
    const snap = S.snapshot(store);
    let p = {};
    try { p = JSON.parse(snap['pharloom.progress'] || '{}') || {}; } catch (e) { return null; }
    if ('seafarerUp' in p) return null;
    const m = F.metaOf(snap), g = F.gameOf(snap);
    const game = Math.floor(Number(m && m.completion) || 0), site = Math.floor(CP.count(g).total);
    return game > site ? { n, game, site } : null;
  };
  /* The same for what the site learnt to read later of a 1.1 save: the Journal's entries (12-Dec-2026;
     every import since writes how many it read, pharloom.meta book) and, with the Linecaster in hand,
     the reelbugs (reelRead). One notice for both. */
  const staleBook = () => {
    const n = activeSlot();
    if (!store || !n) return null;
    const snap = S.snapshot(store), m = F.metaOf(snap);
    if (!m.version || CP.beforeSos(m)) return null;
    const g = F.gameOf(snap);
    return !Number.isInteger(m.book) || (g.tools.includes('linecaster') && !g.reelRead) ? { n } : null;
  };
  const staleBanner = () => {
    const s = staleSos(), b = s || staleBook(), name = `<span${NT}>${esc(t('sosName'))}</span>`;
    if (!b) return '';
    const text = s ? t('sosStale', { name, game: num(s.game) + pctSpace(), site: num(s.site) + pctSpace() }) : t('sosStaleBook', { name });
    return `<div class="banner is-hint" role="status">
      <span class="banner-tag"${NT}>${esc(t('sosName'))}</span>
      <span class="banner-text">${text}</span>
      <button type="button" class="btn btn-primary" data-act="saveImport" data-value="${b.n}">${esc(t('saveImportShort'))}</button>
    </div>`;
  };
  /* The notice above the screen when the link needs you: paused (a click to go on), the file gone,
     or one the browser won't let the site read by itself (only dragging it in again brings it). */
  App.liveBanner = () => {
    if (live.state === 'blocked') return `<div class="banner is-hint" role="status">
      <span class="banner-tag">${esc(t('liveTag'))}</span>
      <span class="banner-text">${esc(t('liveBlocked', { file: live.name }))}</span>
      <button type="button" class="btn btn-primary" data-act="liveRelink">${esc(t('saveImportShort'))}</button>
    </div>`;
    if (live.state !== 'paused' && live.state !== 'lost') return staleBanner();
    const paused = live.state === 'paused';
    return `<div class="banner is-hint" role="status">
      <span class="banner-tag">${esc(t('liveTag'))}</span>
      <span class="banner-text">${esc(t(paused ? 'livePaused' : 'liveLost', { file: live.name }))}</span>
      <button type="button" class="btn btn-primary" data-act="${paused ? 'liveResume' : 'liveRelink'}">${esc(t(paused ? 'liveResume' : 'liveRelink'))}</button>
    </div>`;
  };
  // From Your game's invitation: into the first empty save, importing. With the four full, the Saves screen, to choose.
  const firstEmpty = () => (store ? S.SLOT_IDS.find((n) => { const x = S.read(store); return n !== x.active && !x.slots[n]; }) : null);
  App.importFirstEmpty = () => {
    const n = firstEmpty();
    if (n) actions.saveImport({ dataset: { value: String(n) } });
    else App.go('saves');
  };

  /* The header's save selector: Hornet at a bench under a lamp that breathes, and the save
     you're playing, or «Select Profile» in free mode. When the save follows the game's file, a
     line under the label says how: live, paused or file missing. */
  App.saveLink = () => {
    const n = activeSlot();
    const label = n ? t('saveSlot', { n }) : t('saveSelect');
    const lv = live.watcher && live.state ? { state: live.state, name: live.name } : null;
    const st = lv ? t('liveState_' + lv.state) : '';
    // The free try said while it lasts (the benches left), the link locked once it's over, Free mode's marks left near the cap.
    const left = lv && App.premium ? App.premium.trial('live') : 0;
    const tried = left ? ` · ${App.premium.benchesText(left)}` : '';
    const shut = !lv && n && live.locked === n;
    const marks = !n && App.premium ? App.premium.marksLine(freeSnap()) : '';
    const liveHtml = lv ? `<span class="mh-live" aria-hidden="true"><i class="mh-live-dot"></i><span class="mh-live-t">${esc(st)}${tried ? `<span class="pm-left">${esc(tried)}</span>` : ''}</span></span>`
      : shut ? `<span class="mh-live is-locked" aria-hidden="true">${App.premium ? App.premium.PADLOCK : ""}<span class="mh-live-t">${esc(t('premiumNotFollowing'))}</span></span>`
        : marks ? `<span class="mh-live pm-count" aria-hidden="true">${esc(marks)}</span>` : '';
    const title = lv ? t('liveFollows', { file: lv.name }) + ' · ' + st : t('saveBtnHint');
    // A copy handed over from the computer (js/app-handoff.js): a small phone by its name.
    const phone = n && App.handoffMark ? App.handoffMark() : '';
    return `<a class="mh-save${lv ? ' is-' + lv.state : ''}" href="${here(App.hashFor('saves'))}" data-act="view" data-value="saves"${prefs.view === 'saves' ? ' aria-current="page"' : ''}
      aria-label="${esc(label + (lv ? ', ' + st + tried : shut ? ', ' + t('premiumNotFollowing') : marks ? ', ' + marks : ''))}" title="${esc(title)}"><span class="mh-save-fig"><span class="mh-save-light" aria-hidden="true"></span><img src="${ART.resting}" alt="">${phone}</span><span class="mh-save-lbl">${FLEURS}${phone}${esc(label)}${liveHtml}</span><span class="mh-save-short" aria-hidden="true">${esc(n ? label : t('savesTitle'))}${marks ? `<span class="pm-count">${esc(marks)}</span>` : ''}</span></a>`;
  };
  // A key just activated (js/app-premium.js): the linked slot left unfollowed is followed again.
  App.liveUnlocked = async () => { if (live.locked && live.locked === activeSlot()) { live.locked = 0; await liveStart(); } };
  Object.assign(App, { activeSlot, liveStart, refreshSlots, isDesktop });
})();
