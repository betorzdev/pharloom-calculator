/* js/app-handoff.js: your game on your phone (design/03-redesign.md, the phone hand-off): the
   computer shows a QR code with the slot's game (js/handoff.js), the phone's camera opens the site
   with it, and the phone keeps it in a profile. Shares SS.app with js/app.js (see there).
   On the computer: a square button with a QR code's drawing left of the header's profile (on every
   screen) and one more item in the profile's row on Profiles, only for a profile imported from a
   save (not a copy handed over) and only on a computer (App.isDesktop: a phone is the end it
   arrives at). In Free mode the header's button hands Free mode's marks instead, once there's
   more than a New Game marked (js/handoff.js marked), to the phone's Free mode. It opens a pause-menu plate under it: the code on a bone plate, Copy link
   (the same game as a link, to send yourself), the profile and when the game saved. The code is
   made when the plate opens (Nayuki's library, js/vendor/qrcodegen.js, loaded then) and made again
   whenever the slot changes while it's open (the live link reads a new save).
   On the phone: the game comes in the hash (#n= from the code, #g= from a link), read and cleared
   here, before js/app-boot.js reads the hash and before anything else could keep it; it never
   goes anywhere. It goes into its profile (js/handoff.js arrive) and the page reloads into Your
   game, where the toast says so. All four profiles holding other games, it asks which one it
   replaces. Its row then says it's a copy, from when, and how to bring it up to date. Free mode's
   marks replace the phone's Free mode's, asked first if it has marks of its own.
   Footworn hears phone-open, phone-copy, phone-arrive (result, via) and phone-pick (via): what
   was done and how the game came, never the game (track() adds pct and act, as for every event);
   each with from: 'free' when it's Free mode's marks. */
(() => {
  'use strict';
  const SS = globalThis.SS;
  const App = SS.app;
  const H = SS.handoff, S = SS.saves, F = SS.savefile;
  const { t, esc, prefs, savePrefs, toast, track, actions, FLEURS, cross, brackets } = App;

  // The game in the hash: taken and cleared at once, before js/app-boot.js reads the hash.
  let found = null;
  try { found = H.fromHash(location.hash); } catch (e) { found = null; }
  if (found) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { try { location.hash = ''; } catch (e2) { /* nothing to clear it with */ } }

  let store = null;
  try { store = localStorage; } catch (e) { store = null; }
  const DONE_KEY = 'pharloom.handoff';     // through the reload: where it went and how it came
  const DEVICE_KEY = 'pharloom.device';    // this computer's half of the game's id (js/handoff.js)

  const GLYPH = '<svg class="ho-glyph" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2.75" y="2.75" width="5.5" height="5.5"/><rect x="11.75" y="2.75" width="5.5" height="5.5"/><rect x="2.75" y="11.75" width="5.5" height="5.5"/><g fill="currentColor" stroke="none"><rect x="4.75" y="4.75" width="1.5" height="1.5"/><rect x="13.75" y="4.75" width="1.5" height="1.5"/><rect x="4.75" y="13.75" width="1.5" height="1.5"/><rect x="11" y="11" width="2.5" height="2.5"/><rect x="15" y="11" width="2.5" height="2.5"/><rect x="13" y="13.5" width="2.5" height="2.5"/><rect x="11" y="15.5" width="2.5" height="2.5"/><rect x="15" y="15.5" width="2.5" height="2.5"/></g></svg>';
  const PHONE = '<svg class="ho-phone" viewBox="0 0 10 14" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><rect x="1" y="1" width="8" height="12" rx="1.5"/><path d="M4 11 H6"/></svg>';
  const CAMERA = '<svg class="ho-cam" width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 4 H5 L6.5 1.8 H11.5 L13 4 H16.5 V12.5 H1.5 Z"/><circle cx="9" cy="8.2" r="2.7"/></svg>';
  const CORNERS = brackets.replace(/<span class="frame-line"[^>]*><\/span>/, '');
  const locale = () => (prefs.lang === 'es' ? 'es-ES' : 'en-GB');
  const whenOf = (ms) => { try { return new Date(ms).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  // Footworn loads on its own (async): an event waits for it a few seconds, then goes or is dropped.
  function tell(o) {
    const [name, props] = H.eventOf(o);
    let tries = 0;
    const go = () => { if (window.footworn && window.footworn.event) track(name, props); else if (++tries < 40) setTimeout(go, 250); };
    go();
  }

  /* ── The computer ─────────────────────────────────────────────────────── */
  // A slot's keys; Free mode's, only its marks (js/handoff.js freeKeys: not the Crest screen's build to try).
  const slotSnap = (n) => { if (!store) return null; const x = S.list(store).find((s) => s.n === n); return !x || !x.snap ? null : n === S.FREE ? H.freeKeys(x.snap) : x.snap; };
  // Free mode marked beyond a New Game, asked once per change of its keys (the header asks every render).
  const freeMarked = { key: null, yes: false };
  const isMarked = (snap) => { const k = keyOf(snap); if (freeMarked.key !== k) Object.assign(freeMarked, { key: k, yes: H.marked(snap, App.newGame()) }); return freeMarked.yes; };
  // Offered for a profile imported from a save, or Free mode with marks, on a computer whose browser can compress.
  const offered = (n, snap) => !!snap && (n === S.FREE ? isMarked(snap) : !!snap['pharloom.progress'] && !H.handoffOf(snap).id)
    && !!App.isDesktop && App.isDesktop() && H.canDeflate();
  const fromOf = (n) => (n === S.FREE ? { from: 'free' } : undefined);
  let open = null;   // 'head' (the header's) or a slot's number (its row's): where the plate is
  const openSlot = () => (open === 'head' ? App.activeSlot() : open);
  function device() {
    let d = null;
    try { d = store && store.getItem(DEVICE_KEY); } catch (e) { d = null; }
    if (!/^[0-9a-f]{8}$/.test(d || '')) {
      const b = new Uint8Array(4);
      try { crypto.getRandomValues(b); } catch (e) { for (let i = 0; i < 4; i++) b[i] = Math.floor(Math.random() * 256); }
      d = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
      try { if (store) store.setItem(DEVICE_KEY, d); } catch (e) { /* a new id next time: the phone makes a new profile */ }
    }
    return d.match(/../g).map((h) => parseInt(h, 16));
  }
  /* A paid extra once its free code is used (js/app-premium.js): the lock on its icon's corner,
     and «Free try» on the profile's row while the free one is there. */
  const PM = () => App.premium;
  const paid = App.paid;   // js/app.js: fixed there, taken once here; with the premium's scripts missing it says locked
  const locked = () => !paid('qr');
  // The free code: the game it was shown for (its keys' text), while its plate stays open. Only that one.
  let freeOne = '';
  const button = (where) => {
    const says = PM() ? PM().lockedSays('qr') : '', lock = (icon) => (PM() ? PM().lockIcon('qr', icon) : icon);
    return where === 'head'
      ? `<button type="button" class="ho-btn" data-act="handoff" data-value="head" aria-haspopup="dialog" aria-expanded="${open === 'head'}" title="${esc(t('handoff'))}" aria-label="${esc(t('handoff') + says)}">${lock(GLYPH)}</button>`
      : `<button type="button" class="save-act is-phone" data-act="handoff" data-value="${where}" aria-haspopup="dialog" aria-expanded="${open === where}"
        aria-label="${esc(t('saveSlot', { n: where }) + ': ' + t('handoff') + says)}">${FLEURS}${lock(GLYPH.replace('ho-glyph', 'save-ico'))}<span class="save-act-t">${esc(t('handoffShort'))}${PM() && PM().trial('qr') ? PM().tryTag(t('premiumTry')) : ''}</span></button>`;
  };
  // The code, made once per slot as it is now (its keys' text), and kept until the slot changes.
  const made = { key: '', svg: '', link: '' };
  const keyOf = (snap) => JSON.stringify(snap || {});
  function plate(n, snap) {
    const m = F.metaOf(snap), key = keyOf(snap);
    if (made.key !== key) setTimeout(() => make(n), 0);
    const code = made.key === key ? made.svg : `<span class="ho-wait">${esc(t('handoffMaking'))}</span>`;
    return `<div class="ho-plate" role="dialog" aria-label="${esc(t('handoff'))}">${CORNERS}
      <button type="button" class="ho-close" data-act="handoffClose" aria-label="${esc(t('handoffClose'))}">${cross}</button>
      <p class="ho-h">${esc(t('handoff'))}</p>
      <span class="ho-qr">${code}</span>
      <p class="ho-cap">${CAMERA}${esc(t('handoffScan'))}</p>
      <p class="ho-foot"><button type="button" class="text-btn" data-act="handoffCopy">${esc(t('copyLink'))}</button>
        <span class="ho-when">${esc(n === S.FREE ? t('freeMode') : t('saveSlot', { n }))}${m.saved ? ' · ' + esc(t('handoffSaved', { when: whenOf(m.saved) })) : ''}</span></p>
    </div>`;
  }
  let lib = null;
  function qrLib() {
    if (window.qrcodegen) return Promise.resolve(window.qrcodegen);
    if (!lib) lib = new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = 'js/vendor/qrcodegen.js';
      s.onload = () => (window.qrcodegen ? ok(window.qrcodegen) : ko(new Error('no qrcodegen')));
      s.onerror = () => { lib = null; ko(new Error('qrcodegen not loaded')); };
      document.head.append(s);
    });
    return lib;
  }
  /* The code: the address in byte mode, the game in numeric mode, the lowest correction (a screen
     is sharp and flat; a larger correction makes a denser code), raised when it fits in the same
     size. Three pixels a module, four modules of quiet zone. Always the site online, also from a
     page opened over file:// or a local server (js/handoff.js SITE). */
  let making = '';
  async function make(n) {
    const snap = slotSnap(n), key = keyOf(snap);
    if (!snap || made.key === key || making === key) return;
    // The paid extra checked where the code is made: open (a key, or the switch off), or the free one, for its own game only.
    if (locked() && freeOne !== key) return;
    making = key;
    try {
      const [Q, bytes] = await Promise.all([qrLib(), H.encode(snap, [...device(), n])]);
      const c = H.codeFor(prefs.lang, bytes), seg = Q.QrSegment;
      const qr = Q.QrCode.encodeSegments([seg.makeBytes([...new TextEncoder().encode(c.prefix)]), seg.makeNumeric(c.digits)], Q.QrCode.Ecc.LOW, 1, 40, -1, true);
      const side = qr.size + 8, px = 3;
      let d = '';
      for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) if (qr.getModule(x, y)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
      Object.assign(made, { key, link: H.linkFor(prefs.lang, bytes),
        svg: `<svg viewBox="0 0 ${side} ${side}" width="${side * px}" height="${side * px}" shape-rendering="crispEdges" role="img" aria-label="${esc(t('handoffCodeAlt'))}" data-version="${qr.version}"><rect class="ho-qr-bg" width="${side}" height="${side}"/><path class="ho-qr-on" d="${d}"/></svg>` });
    } catch (e) {
      Object.assign(made, { key, link: '', svg: `<span class="ho-wait">${esc(t('handoffNoCode'))}</span>` });
    } finally { making = ''; }
    for (const q of document.querySelectorAll('.ho-plate .ho-qr')) q.innerHTML = made.svg;
  }
  // Into the header, round the save's link (js/app.js renderMasthead).
  App.handoffWrap = (saveHtml) => {
    const n = App.activeSlot ? App.activeSlot() : S.FREE, snap = slotSnap(n);
    if (!offered(n, snap)) return saveHtml;
    return `<div class="mh-end">${button('head')}${open === 'head' ? plate(n, snap) : ''}${saveHtml}</div>`;
  };
  // Into a profile's row on Profiles (js/app-saves.js card): the item, and the plate when it's this row's.
  App.handoffAct = (n, snap) => (offered(n, snap) ? button(n) + (open === n ? plate(n, snap) : '') : '');
  // A profile that is a copy says where from and when (the game's save), and how to bring it up to date.
  App.handoffFrom = (snap) => {
    const h = H.handoffOf(snap);
    if (!h.id) return '';
    const m = F.metaOf(snap), at = m.saved || h.at;
    return `<span class="save-link ho-from"><span class="save-link-t">${PHONE}<b>${esc(t('handoffFrom'))}</b>${at ? ' · ' + esc(whenOf(at)) : ''}</span>
      <span class="save-link-t ho-from-how">${esc(t('handoffUpdate'))}</span></span>`;
  };
  // And the header's profile, a small phone by its name.
  App.handoffMark = () => {
    const n = App.activeSlot ? App.activeSlot() : 0, snap = n ? slotSnap(n) : null;
    return snap && H.handoffOf(snap).id ? PHONE : '';
  };

  function close(focus) {
    if (open === null) return;
    const was = open;
    open = null;
    freeOne = '';
    Object.assign(made, { key: '', svg: '', link: '' });   // made again next time, through the check
    for (const p of document.querySelectorAll('.ho-plate')) p.remove();
    for (const b of document.querySelectorAll('[data-act="handoff"]')) b.setAttribute('aria-expanded', 'false');
    if (focus) { const b = document.querySelector(`[data-act="handoff"][data-value="${was}"]`); if (b) b.focus(); }
  }
  Object.assign(actions, {
    handoff(node) {
      const v = node.dataset.value === 'head' ? 'head' : Number(node.dataset.value);
      if (open === v) { close(); return; }
      close();
      const n = v === 'head' ? App.activeSlot() : v, snap = slotSnap(n);
      if (!offered(n, snap)) return;
      // Its free code used: the plate, and after the key, the code as asked.
      if (locked()) { if (PM()) PM().plate('qr', () => { App.render(); const b = document.querySelector(`[data-act="handoff"][data-value="${v}"]`); if (b) actions.handoff(b); }); return; }
      // The free one: used now, and good for this game while this plate stays open (a new save in it isn't a second code).
      if (PM() && PM().trial('qr')) { PM().useQr(); freeOne = keyOf(snap); }
      open = v;
      node.setAttribute('aria-expanded', 'true');
      node.insertAdjacentHTML('afterend', plate(n, snap));
      track('phone-open', fromOf(n));
    },
    handoffClose() { close(true); },
    handoffCopy() {
      if (!made.link) return;
      track('phone-copy', fromOf(openSlot()));
      const done = () => toast(t('linkCopied'));
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(made.link).then(done, () => prompt(t('copyThis'), made.link));
      else prompt(t('copyThis'), made.link);
    },
  });
  // A tap outside the plate, or Esc, closes it.
  document.addEventListener('click', (ev) => {
    if (open !== null && !ev.target.closest('.ho-plate, [data-act="handoff"]')) close();
  });
  document.addEventListener('keydown', (ev) => { if (open !== null && ev.key === 'Escape') { close(true); ev.preventDefault(); } });
  // The slot changed while the plate is open (the live link read a new save): its code again.
  setInterval(() => { if (open !== null) { const n = openSlot(), snap = slotSnap(n); if (snap && made.key !== keyOf(snap)) make(n); } }, 2000);

  /* ── The phone ────────────────────────────────────────────────────────── */
  const MSG = { stale: 'handoffStale', bad: 'handoffBad', old: 'handoffOld' };
  // Into the profile it went to: the page reloads into Your game, as entering any game does.
  async function landed(o) {
    const free = o.from === 'free';
    // A file this browser kept for that profile would be read again over it at the next start (js/app-saves.js refreshSlots).
    try { if (SS.live && !free) await Promise.all([SS.live.games.drop(o.n), SS.live.links.drop(o.n)]); } catch (e) { /* none kept */ }
    try {
      sessionStorage.setItem(DONE_KEY, JSON.stringify({ n: o.n, result: o.result, via: o.via, ...(free ? { from: 'free' } : {}) }));
      // Your game asks for a donation on the visit a new game lands on (js/app.js, askHtml), as after an import.
      if (o.result !== 'same' && !free) sessionStorage.setItem('pharloom.fresh', '1');
    } catch (e) { /* no toast after the reload */ }
    prefs.view = 'home';
    savePrefs();
    /* As js/app-saves.js enter() does: no build in the address (Free mode's, written while the game
       was on its way, would take the page back to Free mode), only the language if it isn't the page's. */
    try { history.replaceState(null, '', location.pathname + location.search + (prefs.lang !== App.PAGE_LANG ? '#lang=' + prefs.lang : '')); } catch (e) { /* reloads with it */ }
    location.reload();
  }
  let asked = null;
  function ask(o) {
    asked = o;
    if (o.from === 'free') { askFree(); return; }
    const rows = S.list(store).filter((x) => x.n !== S.FREE).map((x) => {
      const g = F.gameOf(x.snap), m = F.metaOf(x.snap);
      return `<li><button type="button" class="ho-pick" data-act="handoffPick" data-value="${x.n}"><b>${x.n}</b>
        <span>${esc(t('saveAct', { n: g.act }))} · ${App.NF[0].format(Math.floor(SS.completion.count(g).total))}${esc(App.pctSpace())}${m.steel ? ' · ' + esc(t('steelSoul')) : ''}</span></button></li>`;
    }).join('');
    document.body.insertAdjacentHTML('beforeend', `<dialog class="ho-dialog" aria-labelledby="ho-ask-q">${CORNERS}
      <p class="ho-h" id="ho-ask-q">${esc(t('handoffAsk'))}</p><ul class="ho-picks">${rows}</ul>
      <p class="ho-ask-acts"><button type="button" class="save-act" data-act="handoffCancel">${FLEURS}<span class="save-act-t">${esc(t('cancel'))}</span></button></p></dialog>`);
    const box = document.body.lastElementChild;
    box.addEventListener('close', () => { box.remove(); asked = null; });
    try { box.showModal(); } catch (e) { box.setAttribute('open', ''); }
  }
  // Free mode's marks, to a phone whose Free mode has its own: replace them, or leave them be.
  function askFree() {
    document.body.insertAdjacentHTML('beforeend', `<dialog class="ho-dialog" aria-labelledby="ho-ask-q">${CORNERS}
      <p class="ho-h" id="ho-ask-q">${esc(t('handoffFreeAsk'))}</p>
      <p class="ho-ask-acts is-two"><button type="button" class="save-act" data-act="handoffPick" data-value="${S.FREE}">${FLEURS}<span class="save-act-t">${esc(t('handoffFreeReplace'))}</span></button>
        <button type="button" class="save-act" data-act="handoffCancel">${FLEURS}<span class="save-act-t">${esc(t('cancel'))}</span></button></p></dialog>`);
    const box = document.body.lastElementChild;
    box.addEventListener('close', () => { box.remove(); asked = null; });
    try { box.showModal(); } catch (e) { box.setAttribute('open', ''); }
  }
  Object.assign(actions, {
    handoffPick(node) {
      const o = H.pick(asked, Number(node.dataset.value), { store, S });
      if (!o) return;
      const box = document.querySelector('dialog.ho-dialog');
      if (box) box.close();
      landed(o);
    },
    handoffCancel() { const box = document.querySelector('dialog.ho-dialog'); if (box) box.close(); },
  });
  async function arrive() {
    const html = document.documentElement;
    if (!store) { toast(t('savesNoStorage')); return; }
    html.classList.add('is-leaving');
    let o;
    try { o = await H.arrive(found, { store, S, blank: App.newGame() }); } catch (e) { o = { result: 'bad', via: found.via }; }
    if (o.result === 'ok' || o.result === 'same') { await landed(o); return; }
    html.classList.remove('is-leaving');
    tell(o);
    if (o.result === 'ask') ask(o);
    else toast(t(MSG[o.result] || 'handoffBad'));
  }
  // After the reload: what came, and where it went.
  function after() {
    let done = null;
    try { done = JSON.parse(sessionStorage.getItem(DONE_KEY) || 'null'); sessionStorage.removeItem(DONE_KEY); } catch (e) { done = null; }
    const free = !!done && done.from === 'free' && done.n === S.FREE;
    if (!done || !(free || S.SLOT_IDS.includes(done.n)) || !['ok', 'same', 'pick'].includes(done.result) || !['qr', 'link'].includes(done.via)) return;
    toast(free ? t('handoffFreeArrived') : t(done.result === 'same' ? 'handoffUpdated' : 'handoffArrived', { name: t('saveSlot', { n: done.n }) }));
    tell(done);
  }
  // Once js/app-boot.js has painted the page.
  setTimeout(() => { if (found) arrive(); else after(); }, 0);
  // Or later, a code opened in this same tab (only the hash changes: no new page). js/app.js leaves it be.
  window.addEventListener('hashchange', (ev) => {
    let f = null;
    // The hash as it came (js/app.js, listening first, has already written its own over it).
    try { f = H.fromHash(new URL(ev.newURL).hash); } catch (e) { f = null; }
    if (!f) return;
    found = f;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* stays */ }
    arrive();
  });
})();
