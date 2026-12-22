/* js/app.js — Pharloom's core: preferences, URL, header, screen bar, general render and events.
   The page is made of screens, like the game's pause menu: the header, the screen bar
   and, one at a time, the screens (design/00-study.md §9 says which and in what order they're
   built). The screen travels in the URL ("view="), and so does the language ("lang=") when it
   isn't the page's own; so does Free mode's build (js/codec.js), which splitHash keeps apart.
   Every state change repaints from templates; a single listener delegated by data-act handles
   the clicks. The language comes from js/i18n.js and applies to the whole render.
   Each screen has its own classic script (js/app-*.js), loaded after this one; they share
   SS.app ("App"). What changes value lives in App and is read as App.state; what doesn't is
   exported once with Object.assign(App, …) and each script takes it at the top from the
   scripts before it. A screen registers its painter in App.screens[view]; with none, the core
   paints the screen's head and says which phase brings it. A script reaches what's defined in
   a later one as App.name, which only happens at run time. js/app-boot.js, the last one,
   starts the page. */
(() => {
  'use strict';
  const SS = globalThis.SS;
  const I = SS.i18n;
  const App = SS.app = {};

  const t = (k, v) => I.t(k, v);
  const pick = (v) => I.pick(v);

  /* The paid extras' master switch (js/premium.js, docs/guide.md «Paid extras»): keep it off until
     Team Cherry answers. It lives here, in the core, and so do the two gates every extra goes
     through where it runs (js/app-saves.js, js/app-handoff.js): with it on and the premium's own
     scripts missing (blocked, or failed to load) they answer «locked», never «open». Fixed on App,
     so neither the switch nor the gates can be replaced from the console. */
  const PAID = false;
  const fixed = (name, value) => Object.defineProperty(App, name, { value, enumerable: true, writable: false, configurable: false });
  fixed('PAID', PAID);
  // Whether an extra (live, qr) works now.
  fixed('paid', (what) => !PAID || (!!App.premium && App.premium.can(what)));
  // Whether Free mode's marks may go from the snapshot `before` to `after` (refused: the plate opens).
  fixed('paidMarks', (before, after) => !PAID || (!!App.premium && App.premium.allowMarks(before, after)));

  // Every key starts with pharloom.: the Hollow Knight site shares this origin (CLAUDE.md).
  const KEY = { prefs: 'pharloom.prefs' };
  /* The page's own language: es/index.html is the Spanish copy, with its own address so that
     search engines index the Spanish too (the other languages have no pages: they speak at
     these addresses). Read before setLang() rewrites <html lang>. */
  const PAGE_LANG = (I.LANGS.find((l) => l.tag === document.documentElement.lang) || I.LANGS[0]).id;
  /* The page's own screen: each search intent will have a page of its own (phase 8), the whole
     site opened on one screen, and <html data-view> says which. The root pages have none. */
  const PAGE_VIEW = document.documentElement.dataset.view || null;
  const BARE_VIEW = PAGE_VIEW || 'home';
  const PAGE_HEAD = { title: document.title, description: (document.querySelector('meta[name="description"]') || {}).content || '' };
  const $ = (sel) => document.querySelector(sel);
  const el = {
    page: $('.page'), masthead: $('#masthead'), colophon: $('#colophon'), about: $('#about'), nav: $('#nav'),
    screens: $('.screens'), banner: $('#banner'), toast: $('#toast'),
  };
  const hoverable = matchMedia('(hover: hover) and (pointer: fine)');

  /* The screens, in two groups: your game as the save says it (Your game, the Inventory,
     Progress, the Map, the Journal, the Reelbugs) and the tools (the Crest screen and Combat). And the save
     slots, which aren't in the bar: the header opens them.
     The screens in OFF are hidden for now: the site is about following your game, and Combat may
     come back. Out of VIEWS no tab, link, hash or saved preference reaches them, and index.html
     doesn't load what only they use: Combat's are js/enemy-damage.js, phases.js, stagger.js, fight.js
     and app-fight.js, which go back there and in js/app-boot.js's PARTS with it (test/boot.test.js).
     tools/pages.js leaves their pages out the same way (its own OFF). */
  const OFF = ['fight'];
  const VIEWS = ['home', 'game', 'progress', 'map', 'reelbugs', 'journal', 'tools', 'fight', 'saves'].filter((v) => !OFF.includes(v));
  const TOOLS = ['tools', 'fight'].filter((v) => !OFF.includes(v));
  // Which phase of the plan (design/00-study.md §9) brings each screen, while it isn't built.
  const PHASE = { home: 2, game: 2, progress: 2, map: 6, journal: 4, reelbugs: 8, tools: 3, fight: 5, saves: 2 };
  const VIEW_KEY = { home: 'navHome', game: 'navGame', progress: 'navProgress', map: 'navMap', journal: 'navJournal', reelbugs: 'navReelbugs',
    tools: 'navTools', fight: 'navFight', saves: 'savesTitle' };

  /* ── Utilities ───────────────────────────────────────────────────────── */
  /* Game names stay as the game says them even if a browser translator translates the page. */
  const NT = ' translate="no"';
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const load = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const save = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* no storage */ } };
  App.NF = {};
  const rebuildNF = () => { App.NF = { 0: I.nf(0), 1: I.nf(1), 2: I.nf(2), 3: I.nf(3) }; };
  const pctSpace = () => I.pct();

  /* ── Preferences ─────────────────────────────────────────────────────── */
  let prefs = { lang: 'en', langChosen: false, view: 'home', tool: 'tools' };
  function loadPrefs() {
    try { Object.assign(prefs, JSON.parse(load(KEY.prefs) || '{}')); } catch (e) { /* corrupt prefs */ }
    // Until someone chooses (selector or link), the browser's language.
    if (!prefs.langChosen || !I.speaks(prefs.lang)) prefs.lang = browserLang();
    if (!VIEWS.includes(prefs.view)) prefs.view = 'home';
    if (!TOOLS.includes(prefs.tool)) prefs.tool = 'tools';
  }
  const savePrefs = () => save(KEY.prefs, JSON.stringify(prefs));
  // The first of the browser's languages the selector lists (js/i18n.js fromBrowser), else English.
  function browserLang() {
    let list = [];
    try { list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]; } catch (e) { /* no navigator */ }
    return I.fromBrowser(list);
  }

  /* ── The URL and the history ─────────────────────────────────────────── */
  /* The language and the screen travel in the hash with the build, but aren't part of it; nor
     is admin=1, the Map's admin mode (js/app-map-admin.js), nor ways=1, its way finder's test
     (js/app-map-ways.js), which a reload keeps. */
  function splitHash(hash) {
    const text = String(hash || '').replace(/^#/, '');
    const keep = [];
    let lang = null, view = null, admin = false, ways = false;
    for (const pair of text.split('&')) {
      if (/^lang=/.test(pair)) lang = pair.slice(5);
      else if (/^view=/.test(pair)) view = pair.slice(5);
      else if (pair === 'admin=1') admin = true;
      else if (pair === 'ways=1') ways = true;
      // A game handed from the computer (js/handoff.js: #n= from its QR code, #g= from its link) is js/app-handoff.js's.
      else if (/^[ng]=/.test(pair)) continue;
      else if (pair) keep.push(pair);
    }
    return { build: keep.join('&'), lang: I.speaks(lang) ? lang : null, view: VIEWS.includes(view) ? view : null, admin, ways };
  }
  App.build = '';   // the build's share of the hash, as it came (phase 3 encodes it)
  const hashFor = (view = prefs.view) => '#' + App.build + (prefs.lang !== PAGE_LANG ? '&lang=' + prefs.lang : '')
    + (view && view !== BARE_VIEW ? '&view=' + view : '') + (App.admin ? '&admin=1' : '') + (App.ways ? '&ways=1' : '');
  const here = (hash) => location.pathname + location.search + (hash === '#' ? '' : hash.replace(/^#&/, '#'));
  /* Where you are, which is the screen and what each screen's script registers in
     App.navParts as { get, set }. Back and Forward walk through these; the build isn't a
     place and stays as it is. */
  App.navParts = {};
  function navNow() {
    const nav = { view: prefs.view };
    for (const k of Object.keys(App.navParts)) nav[k] = App.navParts[k].get();
    return nav;
  }
  const navKey = (nav) => JSON.stringify(nav);
  function applyNav(nav) {
    const was = navKey(navNow());
    const viewChanged = !!nav.view && nav.view !== prefs.view;
    if (viewChanged) setView(nav.view);
    for (const k of Object.keys(App.navParts)) if (nav[k] !== undefined) App.navParts[k].set(nav[k]);
    return { viewChanged, changed: was !== navKey(navNow()) };
  }
  /* Every change of place leaves a history entry ({ss: 1}, the place and where it was pushed
     from); build changes rewrite the entry you're on. */
  function writeUrl(push) {
    const url = hashFor();
    const nav = navNow(), key = navKey(nav);
    const cur = history.state && history.state.ss ? history.state : null;
    try {
      if (push) history.pushState({ ss: 1, nav, key, from: cur ? cur.key : null }, '', here(url));
      else if (location.hash !== url.replace(/^#&/, '#') || !cur || cur.key !== key) history.replaceState({ ss: 1, nav, key, from: cur ? cur.from : null }, '', here(url));
    } catch (e) { if (location.hash !== url) location.hash = url; }
  }
  function navTo(back) {
    const key = navKey(navNow());
    const cur = history.state && history.state.ss ? history.state : null;
    if (back && cur && cur.from === key) { try { history.back(); return; } catch (e) { /* stays as a new entry */ } }
    if (!cur || cur.key !== key) writeUrl(true);
  }
  /* A Footworn event (index.html loads it): a name and, at most, a few short properties. Only
     those travel, never the hash. Without the script (blocked, offline, file://) it does
     nothing. Every event also carries the active save's progress, only with a real save loaded
     (none in Free mode): `pct`, the completion as the game shows it (the whole number of the
     Progress figure on the bar), and `act`, its Act (1, 2 or 3; Silksong's only, the sibling has
     no Acts and sends `pct` alone). Footworn keeps at most 10 properties per event: these are two
     and the busiest event (`error`) has three of its own. A caller's own property wins a
     collision (none has these names). */
  function progressProps() {
    const g = App.game ? App.game() : null;
    if (!g) return null;
    return { pct: Math.floor(SS.completion.count(g).total), act: g.act };
  }
  function track(name, props) {
    try {
      if (!(window.footworn && footworn.event)) return;
      let p = props;
      try {
        const pr = progressProps();
        if (pr) p = Object.assign({}, pr, props);
      } catch (e) { /* the event goes without the progress */ }
      footworn.event(name, p);
    } catch (e) {}
  }
  const persist = () => { writeUrl(false); };

  /* ── Header and screen bar ───────────────────────────────────────────── */
  /* The atmosphere behind the whole page (css/app.css, .atmos): the main menu's red light, its
     vignette and 40 embers rising, in fixed places spread without randomness so that two loads come
     out the same. Put in once and never repainted. */
  const MOTES = Array.from({ length: 40 }, (_, i) => {
    const r = (n) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
    const dx = (r(6) - 0.5) * 160;
    return `<i style="--x:${(4 + r(1) * 88).toFixed(1)}%;--s:${(1.5 + r(2) * 2).toFixed(1)}px;--t:${(22 + r(3) * 20).toFixed(1)}s;--d:${(-r(4) * 42).toFixed(1)}s;--o:${(0.35 + r(5) * 0.55).toFixed(2)};--dx:${dx.toFixed(0)}px;--tilt:${(dx / 12).toFixed(1)}deg"></i>`;
  }).join('');
  el.page.insertAdjacentHTML('afterbegin', `<div class="atmos" aria-hidden="true">${MOTES}</div>`);

  /* The filigree over the title, in the pause menu's white: two curls either side of the
     needle's diamond. The sibling crowns its title with the Hall of Gods tablet; Silksong has no
     such piece, so it's drawn (design/03-redesign.md, step 1). */
  const CROWN_HALF = '<path d="M93 14 C84 14 78 7 69 7 C61 7 58 13 62 16.5 C65 19 69.5 16.5 68 13.5"/><path d="M62 16.5 C50 22 30 21 10 14"/><path d="M10 14 C6 12 5.5 8.5 9 8 C11.5 7.8 12 10.5 10.5 11.5"/><path d="M78 9 C74 3 66 1.5 58 3.5"/>';
  const CROWN = `<svg class="mh-crown" width="200" height="28" viewBox="0 0 200 28" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true">${CROWN_HALF}<g transform="translate(200 0) scale(-1 1)">${CROWN_HALF}</g><path d="M100 5 L105 14 L100 23 L95 14 Z"/><path d="M100 1 V5 M100 23 V27"/></svg>`;
  // The same filigree under a part's title (Progress, design/75, 6 B), with its own class.
  App.crown = (cls) => CROWN.replace('mh-crown', cls);
  function renderMasthead() {
    const own = prefs.lang === PAGE_LANG && prefs.view === (PAGE_VIEW || 'home');
    document.title = own ? PAGE_HEAD.title : prefs.view === 'home' ? t('docTitle') : t(VIEW_KEY[prefs.view]) + ' · ' + t('title');
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', own ? PAGE_HEAD.description : t('metaDescription'));
    for (const v of VIEWS) { const sec = screenOf(v); if (sec) sec.setAttribute('aria-label', t(VIEW_KEY[v])); }
    /* The language (the sibling's design/29-language-selector.html): what's chosen and a chevron
       (its name on a wide screen, its code on a phone), and under it the site's languages
       (I.LANGS: the live ones, and the one in use if a link brought one that isn't yet), each by its own name and a link to this page in it (langPage; inside a frame,
       where the language changes in place, to where you are). */
    const now = I.LANGS.find((l) => l.id === prefs.lang) || I.LANGS[0];
    const langItem = (l) => `<li><a href="${esc(langPage(l.id) || here(hashFor()))}" lang="${l.tag}" hreflang="${l.tag}"${NT} data-act="lang" data-value="${l.id}"${l === now ? ' aria-current="true"' : ''}>${esc(l.name)}</a></li>`;
    el.masthead.classList.toggle('is-menu-open', !!menuOpen);
    const langOpen = menuOpen === 'lang';
    // In the page's order the sister's link, the language and Share, the title and the save: the
    // keyboard walks the header left to right, and a phone's second row in its own order (css).
    el.masthead.innerHTML = `
      ${App.sister ? App.sister.linkHtml() : ''}
      <div class="mh-tools">
        <div class="langsel">
          <button type="button" class="text-btn lang-btn" data-act="langMenu" aria-haspopup="true" aria-expanded="${langOpen}" aria-controls="lang-menu" aria-label="${esc(t('langGroup') + ': ' + now.name)}" title="${esc(t('langGroup'))}"><span class="lang-name" lang="${now.tag}"${NT}>${esc(now.name)}</span><span class="lang-code" aria-hidden="true">${now.code}</span>${chevron(langOpen)}</button>
          <ul class="mh-menu" id="lang-menu"${langOpen ? '' : ' hidden'}>${I.LANGS.filter((l) => l.live || l === now).map(langItem).join('')}</ul>
        </div>
        <div class="sharesel">
          <button type="button" class="text-btn mh-link share-btn" data-act="share" aria-haspopup="${!shareSheet()}" aria-expanded="${menuOpen === 'share'}" aria-controls="share-menu" title="${esc(t('shareHint'))}">${esc(t('share'))}</button>
          <ul class="mh-menu is-share" id="share-menu"${menuOpen === 'share' ? '' : ' hidden'}>
            <li><button type="button" data-act="shareCopy">${SHARE_ICON.copy}${esc(t('copyLink'))}</button></li>
            ${shareApps().map((a) => a.copy
              ? `<li><button type="button" data-act="shareCopy" data-share="${a.id}"${NT}>${SHARE_ICON[a.id]}${a.name}</button></li>`
              : `<li><a href="${esc(a.href)}" target="_blank" rel="noopener" data-share="${a.id}"${NT}>${SHARE_ICON[a.id]}${a.name}</a></li>`).join('')}
          </ul>
        </div>
        <a class="text-btn mh-link mh-git" href="${REPO}" target="_blank" rel="noopener" title="${esc(t('footCode'))}"${NT}>${GITHUB}GitHub</a>
        <a class="text-btn mh-link mh-support" href="${KOFI}" target="_blank" rel="noopener" title="${esc(t('supportHint'))}">${esc(t('support'))}</a>
      </div>
      <div class="brand">
        <a class="brand-home" href="${here(hashFor('home'))}" data-act="view" data-value="home" title="${esc(t('goHome'))}">
          ${CROWN}
          <p class="title">${esc(t('title'))}</p>
        </a>
        <a class="mh-sea" href="${seaPage()}" data-act="sea" title="${esc(t('sosWithHint'))}"><img src="assets/sea-of-sorrow/compass.webp" alt="" width="46" height="46"><span${NT}>${esc(t('sosWith', { name: t('sosName') }))}</span></a>
      </div>
      ${App.handoffWrap ? App.handoffWrap(App.saveLink ? App.saveLink() : '') : App.saveLink ? App.saveLink() : ''}`;
  }

  /* The header's two lists, the language's and Share's: one open at a time, opened and closed without
     repainting the header (the focus would be lost). Open, the header rises over the screen bar
     (css: .is-menu-open) and the focus goes to the chosen language, or to Share's first; closed from
     the keyboard, back to its button. */
  const MENUS = { lang: '.langsel', share: '.sharesel' };
  let menuOpen = '';
  function headMenu(name, byKey) {
    const was = menuOpen;
    menuOpen = name;
    el.masthead.classList.toggle('is-menu-open', !!name);
    for (const m of Object.keys(MENUS)) {
      const box = el.masthead.querySelector(MENUS[m]);
      if (!box) continue;
      const btn = box.querySelector('button'), menu = box.querySelector('.mh-menu'), on = m === name;
      btn.setAttribute('aria-expanded', String(on));
      const chev = btn.querySelector('.chev');
      if (chev) chev.classList.toggle('up', on);
      menu.hidden = !on;
      if (on) (menu.querySelector('[aria-current]') || menu.querySelector('a, button')).focus();
      else if (byKey && m === was) btn.focus();
    }
  }

  /* Share sends the site to someone (design/03-redesign.md, step 1k): its front page in the language
     you read it in (tools/pages.js's SITE), so that the link's picture and title come in it too; no
     screen, no build. On a phone or a tablet, the device's own sheet, with the apps it has; on a
     computer, or where the browser has no sheet, a short list: copy the link, and the apps that take
     one in an address (Discord doesn't: the copy is for it). */
  const SITE = 'https://pharloomcalculator.com/';
  const shareLink = () => SITE + (prefs.lang === 'es' ? 'es/' : '');
  const shareSheet = () => !!navigator.share && !!App.isDesktop && !App.isDesktop();
  const shareApps = () => {
    const url = encodeURIComponent(shareLink()), title = encodeURIComponent(t('docTitle'));
    return [
      { id: 'whatsapp', name: 'WhatsApp', href: 'https://wa.me/?text=' + url },
      { id: 'telegram', name: 'Telegram', href: 'https://t.me/share/url?url=' + url },
      { id: 'discord', name: 'Discord', copy: true },
      { id: 'reddit', name: 'Reddit', href: `https://www.reddit.com/submit?url=${url}&title=${title}` },
      { id: 'x', name: 'X', href: `https://x.com/intent/post?url=${url}&text=${title}` },
    ];
  };
  // The apps' marks (Simple Icons, CC0), in currentColor.
  const SHARE_ICON = {
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>',
    discord: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>',
    reddit: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>',
  };

  /* The About block: the page's text for search engines. It's in the page's language and about
     its own screen, so it only shows there. */
  let aboutLinks = false;
  /* On Your game, and on any screen with a save loaded, the block folds behind a disclosure
     (design/03-redesign.md, step 3): it stays in the page for search engines, and opens in place.
     Your game's page comes folded (tools/pages.js), so that it isn't seen open for a moment. */
  let aboutOpen = false;
  function renderAbout() {
    if (!el.about) return;
    el.about.hidden = prefs.lang !== PAGE_LANG || prefs.view !== (PAGE_VIEW || 'home');
    const folded = !aboutOpen && (prefs.view === 'home' || !!(App.activeSlot && App.activeSlot()));
    let btn = el.about.querySelector(':scope > .about-fold');
    if (folded && !btn) {
      el.about.insertAdjacentHTML('afterbegin', `<button type="button" class="disc-btn about-fold" aria-expanded="false" data-act="aboutFold"><span></span><span class="disc-ring">${chevron(false)}</span></button>`);
      btn = el.about.firstElementChild;
    }
    if (btn) { btn.hidden = !folded; btn.firstElementChild.textContent = t('aboutFold'); }
    el.about.classList.toggle('is-folded', folded);
    if (aboutLinks || location.protocol !== 'file:') return;
    aboutLinks = true;
    for (const a of el.about.querySelectorAll('a[data-page]')) a.setAttribute('href', a.getAttribute('href').replace(/\.\/$/, '') + 'index.html');
  }
  // Sea of Sorrow's page in the language (tools/pages-text.js, `sos`): where its links lead with no
  // script or in a new tab; pressed, they open the Map here (js/app-map.js, actions.sea).
  const seaPage = () => (prefs.lang === 'es' ? 'es/' : '') + 'sea-of-sorrow/' + (location.protocol === 'file:' ? 'index.html' : '');
  /* The same page in the other language, when it exists (phase 8 writes each page in both,
     and its hreflang links say where): choosing a language goes there. Without one, or inside
     a frame, the language changes in place. */
  function langPage(lang) {
    try {
      if (window.top !== window.self) return null;
      const alt = document.querySelector(`link[rel="alternate"][hreflang="${lang}"]`);
      const canon = document.querySelector('link[rel="canonical"]');
      if (!alt || !canon) return null;
      const base = document.querySelector('base');
      const root = new URL(base ? base.getAttribute('href') : './', canon.href).href;
      if (alt.href.indexOf(root) !== 0) return null;
      const path = alt.href.slice(root.length) + (location.protocol === 'file:' ? 'index.html' : '');
      return new URL(path || './', document.baseURI).href + hashFor().replace(/&lang=\w+/, '');
    } catch (e) { return null; }
  }

  // Where donations go: a plain link, never Ko-fi's widget (it loads third-party scripts; docs/guide.md, "Privacy").
  const KOFI = 'https://ko-fi.com/betorzdev';
  // The site's code, linked from the header (a wide screen's) and the footer (design/03-redesign.md, step 1j).
  const REPO = 'https://github.com/betorzdev/pharloom-calculator';
  // GitHub's mark (Octicons mark-github), in currentColor so it takes the links' accent.
  const GITHUB = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';
  /* The ask (design/03-redesign.md, step 1d): a small plaque that says «Donar» and what for, with
     the game's rosaries (its money). It's at the right of the tabs on every screen, in the bar that
     stays on top, and under Your 100% on the first visit to Your game after a save is read (the
     import sets FRESH_KEY, which the reload carries; leaving Your game spends it) and on every visit
     from Act 3 or once at 100%, when those who click are. Where that one shows, the bar's steps
     aside: one ask at a time. Under 900px it's a stop at the end of the tabs (stopLink), and from 900
     to 1099px, where the bar has no room for either, the header's link (css/app.css). */
  const FRESH_KEY = 'pharloom.fresh';
  let fresh = false;
  try { if (sessionStorage.getItem(FRESH_KEY)) { sessionStorage.removeItem(FRESH_KEY); fresh = true; } } catch (e) { /* no ask for the import */ }
  // An import that enters without reloading (it follows the file) says so here instead.
  App.freshSave = () => { fresh = true; };
  function asking() {
    if (prefs.view !== 'home') return false;
    const pr = progressProps();
    return !!pr && (fresh || pr.act >= 3 || pr.pct >= 100);
  }
  const askLink = (cls) => `<a class="ask${cls}" href="${KOFI}" target="_blank" rel="noopener" title="${esc(t('supportHint'))}">
      <img src="assets/icons/items/rosaries.webp" alt="" width="111" height="114"><span class="ask-t"><b>${esc(t('support'))}</b><span>${esc(t('supportWhy'))}</span></span></a>`;
  App.askHtml = () => (asking() ? askLink(' hm-ask is-hop') : '');
  /* On a phone (under 900px) the bar's ask is a stop at the end of its tab row instead: the
     rosaries over the word, in the plaque's thin frame, what for in its hover text (design/03-redesign.md,
     step 1d, fifth round). Only one of the two shows, by the width (css/app.css). */
  const stopLink = (cls) => `<a class="nav-stop${cls}" href="${KOFI}" target="_blank" rel="noopener" title="${esc(t('supportHint'))}">
      <img src="assets/icons/items/rosaries.webp" alt="" width="111" height="114"><span>${esc(t('support'))}</span></a>`;
  /* The bar's: its rosaries hop once when the page opens, not again on each change of screen. It's
     only rewritten when the language changes, so the focus and the motion aren't lost. */
  let barHopped = false;
  function renderBarAsk() {
    const tabs = el.nav.querySelector('.nav-tabs');
    const old = el.nav.querySelector('.nav-ask'), oldStop = el.nav.querySelector('.nav-stop');
    if (asking()) { if (old) old.remove(); if (oldStop) oldStop.remove(); return; }
    if (old && old.dataset.lang === prefs.lang) return;
    if (old) old.remove();
    if (oldStop) oldStop.remove();
    const hop = barHopped ? '' : ' is-hop';
    el.nav.insertAdjacentHTML('beforeend', askLink(' nav-ask' + hop));
    el.nav.lastElementChild.dataset.lang = prefs.lang;
    if (tabs) tabs.insertAdjacentHTML('beforeend', stopLink(hop));
    barHopped = true;
  }
  // Who runs the site, for the legal notice (LSSI art. 10).
  const OWNER = 'betorzdev';
  /* The footer, under every screen: a fan project with Team Cherry's artwork, where the numbers
     come from (docs/guide.md, "Credits and licences") and who to write to. Last, the privacy
     notice folded in a <details> (docs/guide.md, "Privacy"): no cookies, so no banner, but the
     counter must be told. */
  function renderColophon() {
    const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${esc(text)}</a>`;
    el.colophon.setAttribute('aria-label', t('footLabel'));
    el.colophon.innerHTML = `
      <p>${t('footFan', { tc: ext('https://www.teamcherry.com.au/', 'Team Cherry') })}</p>
      <p>${t('footData', { wiki: ext('https://hollowknight.wiki/', 'hollowknight.wiki'), lic: ext('https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 3.0') })}</p>
      <p>${t('footMade', { mail: '<a href="mailto:betorzdev@gmail.com">betorzdev@gmail.com</a>', issue: ext(REPO + '/issues', t('footIssue')) })}</p>
      <p>${t('footSupport', { kofi: ext(KOFI, 'Ko-fi'), star: ext(REPO + '#readme', t('footStar')) })}</p>
      <div class="colophon-row">
      <a class="gh" href="${REPO}" target="_blank" rel="noopener">${GITHUB}<span>${esc(t('footCode'))}</span></a>
      ${App.premium ? App.premium.footLink() : ''}
      <details class="colophon-privacy">
        <summary>${esc(t('footPrivacy'))}</summary>
        <ul>
          <li>${t('footPrivNone')}</li>
          <li>${t('footPrivLocal')}</li>
          <li>${t('footPrivSaves')}</li>
          <li>${t('footPrivCount', { gc: ext('https://footworn.betorzdev.workers.dev/privacy', 'Footworn') })}</li>
          <li>${t('footPrivHost', { gh: ext('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement', 'GitHub Pages') })}</li>
          <li>${t('footPrivErase')}</li>
        </ul>
      </details>
      <details class="colophon-privacy">
        <summary>${esc(t('footLegal'))}</summary>
        <ul>
          <li>${t('footLegalOwner', { name: esc(OWNER), mail: '<a href="mailto:betorzdev@gmail.com">betorzdev@gmail.com</a>' })}</li>
          <li>${t('footLegalKofi', { kofi: ext(KOFI, 'Ko-fi') })}</li>
        </ul>
      </details>
      </div>`;
  }

  /* The screen bar: Your game, the Map, Progress, the Reelbugs, the Journal, the Inventory and the Crest
     screen, in a row (with Combat hidden, see OFF, the tools are one and no longer a group of
     their own). On a phone they don't fit, so the Inventory folds under Your game, as the
     sibling's do, and the Reelbugs under the Journal: while you're in either of a pair a second row
     switches between its two (#nav-sub-game, #nav-sub-hj), and the Journal's tab, two things in one,
     carries no count there.
     With Combat back, the tools fold into one tab, Build (#nav-tools, #nav-sub), the same way. With a save,
     Progress carries your completion, the Journal the entries Nuu counts and the Reelbugs those given
     to Scratch. It lives in
     index.html and here only its texts and which one is active change: repainted whole, the
     focus would be lost when switching screens. */
  function renderNav() {
    el.nav.setAttribute('aria-label', t('navLabel'));
    const fold = el.nav.querySelector('#nav-tools');
    if (fold) fold.dataset.value = prefs.tool;
    for (const a of el.nav.querySelectorAll('[data-act="view"]')) {
      const v = a.dataset.value;
      const lbl = a.querySelector('.nav-lbl');
      (lbl || a).textContent = a === fold ? t('navBuild') : t(VIEW_KEY[v]);
      a.setAttribute('href', here(hashFor(v)));
      const on = a === fold ? TOOLS.includes(prefs.view) : v === prefs.view;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    const home = el.nav.querySelector('#nav-home');
    if (home) home.classList.toggle('is-parent', prefs.view === 'game');
    const hj = el.nav.querySelector('#nav-hj'), subHj = el.nav.querySelector('#nav-sub-hj');
    if (hj) hj.classList.toggle('is-parent', prefs.view === 'reelbugs');
    if (subHj) { subHj.hidden = prefs.view !== 'journal' && prefs.view !== 'reelbugs'; subHj.setAttribute('aria-label', t('navJournal')); }
    const sub = el.nav.querySelector('#nav-sub'), subGame = el.nav.querySelector('#nav-sub-game');
    if (sub) { sub.hidden = !TOOLS.includes(prefs.view); sub.setAttribute('aria-label', t('navBuild')); }
    if (subGame) { subGame.hidden = prefs.view !== 'home' && prefs.view !== 'game'; subGame.setAttribute('aria-label', t('navHome')); }
    paintNavNums();
  }
  /* The figures on the bar: with a save; in free mode only Progress's, once something is marked
     (design/03-redesign.md, step 3, Free mode's marks), counted as Progress counts it. */
  function paintNavNums() {
    const g = App.game ? App.game() : null, m = g && App.gameMeta ? App.gameMeta() : null;
    const free = !g && App.freeMarked && App.freeView && App.freeMarked() ? App.freeView() : null;
    const pg = el.nav.querySelector('#nav-pg .nav-num'), hj = el.nav.querySelector('#nav-hj .nav-num'), rb = el.nav.querySelector('#nav-rb .nav-num');
    if (pg) pg.textContent = g || free ? App.NF[0].format(Math.floor(SS.completion.count(g || free).total)) + pctSpace() : '';
    if (hj) hj.textContent = g && m ? SS.completion.bookDone(g.journal, m) + '/' + SS.completion.bookNeed(m) : '';
    if (rb) rb.textContent = g && g.reelRead ? g.reelGiven.length + g.reelNet.length + '/' + SS.reelbugs.BUGS.length : '';
  }

  /* ── Ornaments ───────────────────────────────────────────────────────── */
  /* Every screen's frame, the pause menu's (design/03-redesign.md, step 1): a thin filigree line
     inset all round and a curl at each corner (one drawing, mirrored by css). */
  const CORNER = '<svg class="bk-art" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><path d="M4 46 V18 C4 10 10 4 18 4 H46"/><path d="M10 30 C10 16 16 10 30 10"/><path d="M18 18 C21 14 26 15 25 19 C24 22 20 21 21 18.5"/><path d="M4 4 L8 8"/></svg>';
  const brackets = '<span class="frame-line" aria-hidden="true"></span>' + ['tl', 'tr', 'bl', 'br'].map((c) => `<span class="bk ${c}" aria-hidden="true">${CORNER}</span>`).join('');
  const chevron = (up) => `<svg class="ic chev ${up ? 'up' : ''}" width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1.5 L6 6 L11 1.5"/></svg>`;
  const lens = '<svg class="ic" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="5" r="3.6"/><path d="M7.8 7.8 L10.8 10.8"/></svg>';
  const tick = '<svg class="ic" width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 5.2 L4.6 8.2 L10.5 1.8"/></svg>';
  // A map pin: a thing's way onto the Map, from any screen (App.mapShow).
  const pin = '<svg class="ic" width="12" height="16" viewBox="0 0 12 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 15 C6 15 11 9 11 6 A5 5 0 0 0 1 6 C1 9 6 15 6 15 Z"/><circle cx="6" cy="6" r="1.8"/></svg>';
  const cross = '<svg class="ic" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 2 L10 10 M10 2 L2 10"/></svg>';
  /* The pointers of the game's menus, either side of the item you're on (drawn: the wiki doesn't
     have the sprite). The slots' buttons on Saves and the header's save selector carry them. */
  const FLEUR = '<svg viewBox="0 0 12 20" fill="currentColor" aria-hidden="true"><path d="M1 10 C4.5 9.4 7.2 7.2 8.6 2.4 C9 6.4 10 8.8 11.6 10 C10 11.2 9 13.6 8.6 17.6 C7.2 12.8 4.5 10.6 1 10 Z"/><circle cx="2.4" cy="10" r="1.3"/></svg>';
  const FLEURS = `<span class="save-fleur is-l">${FLEUR}</span><span class="save-fleur is-r">${FLEUR}</span>`;
  // The game's sprites (tools/fetch-art.js, npm run art).
  const ART = {
    mask: 'assets/hud/mask.png', spool: 'assets/hud/spool.png', spoolEmpty: 'assets/hud/spool-empty.png',
    resting: 'assets/hornet/resting.png', idle: 'assets/hornet/idle.png', corpse: 'assets/hornet/corpse.png',
    needle: (n) => `assets/needles/${Math.max(0, Math.min(4, n | 0))}.png`,
  };
  const rule = `<svg class="rule" width="220" height="12" viewBox="0 0 220 12" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M0 6 H92"/><path d="M128 6 H220"/><path d="M110 1 L116 6 L110 11 L104 6 Z"/></svg>`;
  // An empty state (css: .empty): the rule, the text and, if there is one, the action that solves it.
  const emptyHtml = (text, act = '', { tag = 'p', cls = '' } = {}) =>
    `<${tag} class="empty${cls ? ' ' + cls : ''}"${tag === 'li' ? ' role="presentation"' : ''}>${rule}<span>${text}</span>${act}</${tag}>`;
  /* Each screen's header: the title in Cinzel, set into the frame's top edge between two
     diamonds, as the pause menu titles its panes; what goes with it (a note, a choice, Share)
     under it, centred, inside the black. The title gets focus when arriving from another screen. */
  /* The plaque round the title (design/11-title-variants.html, A3): a thin double outline with
     pointed ends, stretched to the title; the frame's top line stops at its points (sizeTitles). */
  const PLAQUE = '<svg class="screen-plaque" viewBox="0 0 100 30" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><polygon points="6,1 94,1 99.5,15 94,29 6,29 0.5,15" vector-effect="non-scaling-stroke"/><polygon class="is-inner" points="8,4 92,4 96.5,15 92,26 8,26 3.5,15" vector-effect="non-scaling-stroke"/></svg>';
  const screenHead = (title, after = '') => `<header class="screen-head">${PLAQUE}<h2 class="sec-title screen-title" tabindex="-1">${title}</h2></header>${after ? `<div class="screen-lead">${after}</div>` : ''}`;
  /* A detail card's (a reelbug's, a Journal entry's: design/03-redesign.md, step 6n): a small screen
     of its own, its name on the same plaque, its frame lit in its tab's colour. */
  const sheetHead = (title, attrs = '') => `${brackets}<header class="screen-head sheet-head">${PLAQUE}<h3 class="sec-title"${attrs}>${title}</h3></header>`;
  /* Where the frame's top line stops either side of the title: half the plaque's width, set on
     the screen that shows (the others have no width while hidden). On the line itself and not on
     the screen: a custom property is passed down, so set there every node of the screen had its
     style worked out a second time, and the whole of it was laid out twice (13-Dec-2026). */
  const FRAMED = '.hj-sheet, .saves-body, .screen';   // a detail card's frame is its own, inside its screen's
  function sizeTitles() {
    for (const h of el.screens.querySelectorAll('.screen:not([hidden]) .screen-head')) {
      const box = h.parentElement.closest(FRAMED), half = h.offsetWidth;
      if (box && half) for (const line of box.querySelectorAll('.frame-line')) if (line.parentElement.closest(FRAMED) === box) line.style.setProperty('--title-half', Math.ceil(half / 2) + 'px');
    }
  }
  addEventListener('resize', sizeTitles);
  try { document.fonts.ready.then(sizeTitles); } catch (e) { /* no font loading API: the CSS fallback holds */ }

  /* ── The screens ─────────────────────────────────────────────────────── */
  App.screens = {};   // view → painter, registered by each screen's script (js/app-*.js)
  const screenOf = (v) => el.screens.querySelector(`.screen[data-view="${v}"]`);
  /* Only the screen that shows is drawn: every render ends in showScreen(), so a hidden one is
     drawn when it's shown (go, render). Drawing all eight at every render took most of the first
     paint (22-Oct-2026: 0.7 s of 0.9 s on a phone's CPU) and fetched the hidden screens' pictures.
     A render for one screen's own switches (the Map's legend): that screen drawn again, if it shows. */
  let only = null;
  App.renderOnly = (v) => { only = v; try { render(); } finally { only = null; } };
  function renderScreens() {
    for (const v of VIEWS) {
      if (v !== prefs.view || (only && v !== only)) continue;
      const sec = screenOf(v);
      if (!sec) continue;
      if (App.screens[v]) { safely('screen-' + v, () => App.screens[v](sec)); continue; }
      const study = `<a class="text-btn" href="https://github.com/betorzdev/pharloom-calculator/blob/main/design/00-study.md" target="_blank" rel="noopener">${esc(t('soonStudy'))}</a>`;
      sec.innerHTML = brackets + screenHead(esc(t(VIEW_KEY[v]))) + emptyHtml(esc(t('soon', { n: PHASE[v] })), study);
    }
  }
  function showScreen() {
    for (const v of VIEWS) { const sec = screenOf(v); if (sec) sec.hidden = v !== prefs.view; }
    sizeTitles();
  }

  /* ── General render ──────────────────────────────────────────────────── */
  App.refocusing = false;
  function restoreFocus(desc) {
    if (!desc) return;
    const node = document.querySelector(desc.sel);
    if (!node) return;
    App.refocusing = true;
    node.focus({ preventScroll: true });
    App.refocusing = false;
  }
  function focusDescriptor() {
    const node = document.activeElement;
    if (!node || !node.dataset || !node.dataset.act) return null;
    const parts = [`[data-act="${node.dataset.act}"]`];
    for (const k of ['id', 'key', 'value']) if (node.dataset[k] !== undefined) parts.push(`[data-${k}="${node.dataset[k]}"]`);
    return { sel: parts.join('') };
  }
  function renderBanner() {
    if (el.banner) el.banner.innerHTML = App.liveBanner ? App.liveBanner() : '';
  }
  /* One painter that throws mustn't take the rest down with it: every screen starts hidden
     (index.html) and only showScreen(), at the end of render(), shows one, so an error before it
     left the header and the bar with no screen. Right after a deploy GitHub Pages can serve an old
     app.js next to a new app-*.js (each file is cached on its own for 10 minutes), and the new one
     calls what the old one lacks. */
  function safely(name, fn) {
    try { fn(); } catch (e) {
      console.error(e);
      track('error', errorProps(name, e));
      mend();
    }
  }
  /* The cure for that mix: a painter that throws has every script and style of the page downloaded
     again past the cache (cache: 'reload' leaves the new ones in it) and the page reloaded, once a
     session (a sessionStorage flag, as js/app-boot.js's), so an error of our own never loops. With no
     storage, or over file://, where nothing is cached that way, it does nothing. If a download fails
     the page stays as it is: the rest of it works, and a reload offline would lose that too.
     (14-Dec-2026: a spots.js of the day before under that day's app-map.js, and no Map.) */
  const MENDED = 'pharloom.mended';
  async function mend() {
    if (!/^https?:$/.test(location.protocol)) return;
    try {
      if (sessionStorage.getItem(MENDED)) return;
      sessionStorage.setItem(MENDED, '1');
    } catch (e) { return; }
    const files = [...document.querySelectorAll('script[src], link[rel="stylesheet"]')].map((n) => n.src || n.href)
      .filter((u) => u.startsWith(location.origin + '/'));
    try {
      await Promise.all(files.map(async (u) => {
        const r = await fetch(u, { cache: 'reload' });
        if (!r.ok) throw new Error(u);
        await r.blob();   // read whole, or it isn't kept
      }));
    } catch (e) { return; }
    location.reload();
  }
  /* What the counter gets of it, enough to find it: the part, the message's first 64 characters
     (all Footworn keeps of a value) and the script and line it was thrown from. */
  function errorProps(part, e) {
    const at = /([\w.-]+\.js):(\d+)/.exec(String((e && e.stack) || ''));
    return { part, msg: String((e && e.message) || e).slice(0, 64), at: at ? at[1] + ':' + at[2] : '' };
  }
  // Everything a render draws reads the game once (js/app-saves.js oneReading).
  function render() { if (App.oneReading) App.oneReading(renderAll); else renderAll(); }
  function renderAll() {
    const focus = focusDescriptor();
    safely('masthead', renderMasthead);
    safely('about', renderAbout);
    safely('colophon', renderColophon);
    safely('nav', renderNav);
    safely('ask', renderBarAsk);
    renderScreens();                        // each screen on its own (safely, above)
    safely('banner', renderBanner);
    showScreen();
    restoreFocus(focus);
    if (App.hornet) safely('hornet', () => App.hornet.sync());   // Hornet takes her place on what was just painted (js/app-hornet.js)
    if (App.sister) safely('sister', () => App.sister.sync());   // and the Knight on the sister site's link (js/app-sister.js)
  }

  /* ── Switching screens ───────────────────────────────────────────────── */
  function setView(v) {
    const was = prefs.view;
    prefs.view = VIEWS.includes(v) ? v : 'home';
    if (TOOLS.includes(prefs.view)) prefs.tool = prefs.view;
    // Nor is the Map's full screen: leaving the Map leaves it (js/app-map.js).
    if (prefs.view !== was && App.mapFullOff) App.mapFullOff();
    // Leaving Your game spends the ask that came with an import (asking, above).
    if (was === 'home' && prefs.view !== 'home') fresh = false;
    /* Nor is a screen's modal (the Journal's entry, which also stops drawing it off its screen):
       «See on the map» changes screens through the history API, which fires no hashchange, and a
       modal left open in a hidden screen keeps the rest of the page inert (the Map's card
       couldn't be closed). */
    if (prefs.view !== was) for (const d of document.querySelectorAll('dialog[open]')) if (!d.closest(`.screen[data-view="${prefs.view}"]`)) d.close();
    savePrefs();
  }
  /* Leaves a history entry and scrolls up to the top of the screen, which sits just below the
     bar. Arriving from inside another screen, focus goes to its title. */
  function go(v, focusHead) {
    const changed = v !== prefs.view;
    setView(v);
    navTo(false);
    render();
    if (changed) { track('screen', { view: prefs.view, lang: prefs.lang }); fadeIn(screenOf(prefs.view)); }
    if (changed) {
      const start = el.masthead.offsetTop + el.masthead.offsetHeight;
      if (scrollY > start) scrollTo(0, start);
    }
    if (focusHead) {
      const h = screenOf(prefs.view).querySelector('.screen-title');
      if (h) h.focus({ preventScroll: true });
    }
  }
  const fadeIn = (node) => { if (!node) return; node.classList.remove('is-entering'); void node.offsetWidth; node.classList.add('is-entering'); };

  /* A notice, like the game's on-screen messages: the text between two short rules with their
     diamond, over a soft dark veil, fading in and out (css: .toast), just under the screen bar. */
  const TOAST_RULE = '<svg class="toast-rule" width="44" height="10" viewBox="0 0 44 10" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M0 5 H17"/><path d="M27 5 H44"/><path d="M22 1.5 L25.5 5 L22 8.5 L18.5 5 Z"/></svg>';
  let toastTimer = 0, toastGone = 0;
  function toast(msg, art = '') {
    clearTimeout(toastTimer); clearTimeout(toastGone);
    el.toast.hidden = false;
    const text = String(msg).split(/(\d+(?:[.,]\d+)?)/).map((part, i) => (i % 2 ? `<b class="toast-num">${part}</b>` : esc(part))).join('');
    el.toast.innerHTML = `${TOAST_RULE}${art ? `<img class="toast-art" src="${art}" alt="">` : ''}<span class="toast-t">${text}</span>${TOAST_RULE}`;
    const edge = Math.max(0, el.nav.getBoundingClientRect().bottom);
    el.toast.style.top = `calc(${Math.round(edge)}px + var(--sp-3))`;
    el.toast.classList.remove('is-on'); void el.toast.offsetWidth; el.toast.classList.add('is-on');
    const hold = 2400 + Math.max(0, String(msg).split(/\s+/).length - 10) * 200;
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('is-on');
      toastGone = setTimeout(() => { el.toast.hidden = true; }, 400);
    }, hold);
  }

  /* ── Actions ─────────────────────────────────────────────────────────── */
  /* What each data-act does. Here, the header's and the bar's; each screen's script adds its
     own with Object.assign(actions, …). */
  const actions = {
    langMenu() { headMenu(menuOpen === 'lang' ? '' : 'lang'); },
    lang(node) {
      const next = node.dataset.value;
      headMenu('');
      if (next === prefs.lang) return;
      const page = langPage(next);
      prefs.lang = I.setLang(next);
      prefs.langChosen = true;
      track('lang', { lang: prefs.lang });
      savePrefs();
      if (page) { persist(); location.href = page; return; }
      // Its packs first (js/i18n.js ready): at once for English and Spanish.
      I.ready(prefs.lang, () => {
        rebuildNF();
        persist();
        render();
      });
    },
    /* Footworn's `share` says how it was sent (`via`: sheet, copy or the app), once it was: opening
       the list, or closing the phone's sheet, isn't one. */
    share() {
      if (menuOpen === 'share') { headMenu(''); return; }
      if (!shareSheet()) { headMenu('share'); return; }
      headMenu('');
      navigator.share({ title: t('docTitle'), url: shareLink() }).then(() => track('share', { via: 'sheet' }),
        (e) => { if (!e || e.name !== 'AbortError') headMenu('share'); });
    },
    shareCopy(node) {
      const link = shareLink(), app = node && node.dataset.share;
      headMenu('', true);
      // Discord's entry is `via: discord`, tracked by the click handler below; the plain copy is `copy`.
      if (!app) track('share', { via: 'copy' });
      const done = () => toast(t(app === 'discord' ? 'linkCopiedDiscord' : 'linkCopied'));
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, () => prompt(t('copyThis'), link));
      else prompt(t('copyThis'), link);
    },
    view(node) { go(node.dataset.value, !node.closest('#nav, .masthead')); },
    // The About block's button (tools/pages.js): up to the screen it's about.
    aboutUp() { const m = document.querySelector('.screens'); if (m) m.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    aboutFold() { aboutOpen = true; renderAbout(); const h = el.about.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } },
  };
  // The header's lists are dropdowns: a tap anywhere else closes them (and still does what it was for).
  document.addEventListener('click', (ev) => {
    if (menuOpen && !ev.target.closest(MENUS[menuOpen])) headMenu('');
    const app = ev.target.closest('[data-share]');
    if (app) { track('share', { via: app.dataset.share }); if (!app.dataset.act) headMenu(''); }
    /* The donation link, wherever it is: `at` says which (header, bar: the plaque at the right of the
       tabs, ask: the one under Your 100%, footer, about: the About block's answer), and `other` one
       placed nowhere of those. */
    const kofi = ev.target.closest(`a[href="${KOFI}"]`);
    if (kofi) track('support', { at: kofi.closest('#masthead') ? 'header' : kofi.closest('.nav-ask') ? 'bar' : kofi.closest('.nav-stop') ? 'tabs'
      : kofi.closest('.hm-ask') ? 'ask' : kofi.closest('#colophon') ? 'footer' : kofi.closest('#about') ? 'about' : 'other' });
    // The repo's links: the header's, and the footer's three (its code, the star and where to report a bug).
    const git = ev.target.closest(`a[href^="${REPO}"]`);
    if (git) track('github', { at: git.closest('#masthead') ? 'header' : !git.closest('#colophon') ? 'other'
      : git.matches('.gh') ? 'footer' : git.href.endsWith('/issues') ? 'issue' : 'star' });
    const node = ev.target.closest('[data-act]');
    if (!node) return;
    if (node.tagName === 'A' && (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || ev.button)) return;
    const act = node.dataset.act;
    if (actions[act]) { ev.preventDefault(); actions[act](node); }
  });
  // The header's lists: Esc closes the open one and up and down walk it, as a menu.
  document.addEventListener('keydown', (ev) => {
    if (!menuOpen) return;
    if (ev.key === 'Escape') { headMenu('', true); ev.preventDefault(); return; }
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
    const items = [...el.masthead.querySelectorAll('.mh-menu:not([hidden]) :is(a, button)')];
    const at = items.indexOf(document.activeElement), step = ev.key === 'ArrowDown' ? 1 : -1;
    items[(at + step + items.length) % items.length].focus();
    ev.preventDefault();
  });
  /* Back and Forward. The entries the site leaves (marked {ss: 1}) only change the place; a
     link typed or pasted by hand brings its language and its screen. */
  function onHistory() {
    const h = splitHash(location.hash);
    if (history.state && history.state.ss) {
      const { viewChanged, changed } = applyNav(history.state.nav || { view: h.view || BARE_VIEW });
      writeUrl(false);
      if (!changed) return;
      render();
      if (viewChanged) fadeIn(screenOf(prefs.view));
      return;
    }
    if (h.lang && h.lang !== prefs.lang) { prefs.lang = I.setLang(h.lang); prefs.langChosen = true; savePrefs(); rebuildNF(); }
    // A link pasted by hand may bring a build: the same as on arriving (js/app-tools.js).
    if (h.build && h.build !== App.build) { App.build = h.build; if (App.adoptBuild) App.adoptBuild(); }
    setView(h.view || BARE_VIEW);
    writeUrl(false);
    I.ready(prefs.lang, () => render());
  }
  window.addEventListener('popstate', onHistory);
  window.addEventListener('hashchange', onHistory);

  Object.assign(App, { t, pick, KEY, PAGE_LANG, PAGE_VIEW, $, el, hoverable, VIEWS, TOOLS, NT, esc, load, save, rebuildNF, pctSpace,
    prefs, loadPrefs, savePrefs, splitHash, hashFor, here, seaPage, persist, navNow, applyNav, writeUrl, navTo, track,
    brackets, chevron, lens, tick, cross, pin, rule, FLEURS, ART, emptyHtml, screenHead, sheetHead, screenOf, VIEW_KEY, render, go, toast, actions, restoreFocus, focusDescriptor });
})();
