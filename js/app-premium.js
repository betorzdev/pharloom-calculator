/* js/app-premium.js: the paid extras on the page (js/premium.js says what they are; design/150,
   Albert's picks of 21-Dec-2026). Shares SS.app with js/app.js (see there).
   With the master switch off (App.PAID in js/app.js), or the store not filled in (js/premium.js
   CONFIG.polar), every function here answers as if everything were open and draws nothing: no
   lock, no plate, no trial counted.
   With it on:
     · a locked button keeps its look and carries a small round lock on its icon's corner (1 A):
       the header's QR square and On your phone (js/app-handoff.js), Follow the game and the bench
       picture on Import (js/app-saves.js). Pressed, it opens the plate.
     · while a free try lasts it says so (3 B): «Free try» by the button, «live · 7 benches left»
       under the header's profile, «Free try: 10 benches» on Import. Following's try is the first
       10 saves the game writes while followed (4 B), counted across visits; the QR code's, the
       first one.
     · Free mode says nothing of its cap until 20 marks are left (5 A): then the header's line under
       Select Profile, «20 marks left», and «no marks left» at 0. A change that adds past the cap
       opens the plate and isn't made; marks already made are never touched.
     · the plate (2 B, a centred pause-menu dialog): «One key, three extras», following and Free
       mode's marks as two tiles and the QR code as a smaller line after them (it weighs less), the
       one asked for lit (white on grey, as the game selects), the price once, Purchase (the
       game's shop word, to the checkout in a new tab) and «I have a key», which swaps the two for
       the key's field (6 A). Activated, «Unlocked» and Continue, which goes on with what was asked,
       and «Release this browser» (Polar's deactivate: the key can then go to another browser).
       A key kept that Polar no longer took says so, with «Check again» (no new activation).
     · the footer, once a key is kept: «Your key», the plate in its state (to release the browser,
       or check the key again).
   A kept key is checked again now and then (js/premium.js due), quietly, at load and every hour.
   Footworn hears premium-plate (at: live, qr, marks or key), premium-buy (at) and premium-key
   (result: ok, bad, limit, revoked, denied, offline, released): never the key. */
(() => {
  'use strict';
  const SS = globalThis.SS;
  const App = SS.app;
  const P = SS.premium;
  // js/premium.js missing (blocked, or failed to load): nothing here; js/app.js's gates say locked.
  if (!P) return;
  const { t, esc, prefs, toast, track, cross, brackets, ART } = App;

  let store = null;
  try { store = localStorage; } catch (e) { store = null; }
  const st = () => P.read(store);
  const on = () => P.on();
  const now = () => Date.now();
  const locale = () => (prefs.lang === 'es' ? 'es-ES' : 'en-GB');
  const can = (what) => P.can(what, st());
  const locked = (what) => !P.can(what, st());
  const trial = (what) => P.trial(what, st());

  const PADLOCK = '<svg class="pm-padlock" viewBox="0 0 12 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M3.4 6.4 V4.4 A2.6 2.6 0 0 1 8.6 4.4 V6.4"/><rect x="1.6" y="6.4" width="8.8" height="6.4" rx="0.8"/><path d="M6 9 V10.4"/></svg>';
  const badge = () => `<span class="pm-badge" aria-hidden="true">${PADLOCK}</span>`;
  // An icon with the lock on its corner, when what it opens is locked.
  const lockIcon = (what, icon) => (on() && locked(what) ? `<span class="pm-ico">${icon}${badge()}</span>` : icon);
  // What a locked button says to a screen reader, after its own name.
  const lockedSays = (what) => (on() && locked(what) ? ' (' + t('premiumLocked', { price: P.price(locale()) }) + ')' : '');
  const tryTag = (text) => `<span class="tag pm-try">${esc(text)}</span>`;

  /* ── Following the game: its free benches ─────────────────────────────── */
  // One save taken in while followed (js/premium.js useBench): → whether following may go on.
  const useBench = () => P.can('live', P.useBench(store));
  const benchesText = (n) => (n === 1 ? t('premiumBenchLeft1') : t('premiumBenchesLeft', { n }));
  const benchesTry = (n) => (n === 1 ? t('premiumTryBench1') : t('premiumTryBenches', { n }));

  /* ── The QR code: its free one ────────────────────────────────────────── */
  const useQr = () => { P.useQr(store); };

  /* ── Free mode's marks ────────────────────────────────────────────────── */
  let base = null;
  const baseSnap = () => base || (base = App.freeSnapOf(App.newGame()));
  const counted = { key: null, n: 0 };
  function marksOf(snap) {
    const k = snap ? JSON.stringify(snap) : '';
    if (counted.key !== k) Object.assign(counted, { key: k, n: P.countMarks(snap, baseSnap()) });
    return counted.n;
  }
  // Whether a change of Free mode's marks stays within what's open (quietly).
  function fits(before, after) {
    if (!on()) return true;
    const s = st();
    if (P.unlocked(s, now())) return true;
    return P.canMark(marksOf(before || baseSnap()), P.countMarks(after, baseSnap()), s);
  }
  // A change of Free mode's marks: allowed, or refused with the plate.
  function allowMarks(before, after) {
    if (fits(before, after)) return true;
    plate('marks');
    return false;
  }
  // The header's line under Select Profile: nothing until 20 marks are left.
  function marksLine(snap) {
    if (!on() || P.unlocked(st(), now())) return '';
    const left = Math.max(0, P.marksLeft(marksOf(snap || baseSnap())));
    if (left > P.CONFIG.near) return '';
    return left === 0 ? t('premiumMarksNone') : left === 1 ? t('premiumMarkLeft1') : t('premiumMarksLeft', { n: left });
  }

  /* ── The plate ────────────────────────────────────────────────────────── */
  const CORNERS = brackets.replace(/<span class="frame-line"[^>]*><\/span>/, '');
  const GLYPH = '<svg class="ho-glyph" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2.75" y="2.75" width="5.5" height="5.5"/><rect x="11.75" y="2.75" width="5.5" height="5.5"/><rect x="2.75" y="11.75" width="5.5" height="5.5"/><g fill="currentColor" stroke="none"><rect x="4.75" y="4.75" width="1.5" height="1.5"/><rect x="13.75" y="4.75" width="1.5" height="1.5"/><rect x="4.75" y="13.75" width="1.5" height="1.5"/><rect x="11" y="11" width="2.5" height="2.5"/><rect x="15" y="11" width="2.5" height="2.5"/><rect x="13" y="13.5" width="2.5" height="2.5"/><rect x="11" y="15.5" width="2.5" height="2.5"/><rect x="15" y="15.5" width="2.5" height="2.5"/></g></svg>';
  const TICK = '<svg viewBox="0 0 18 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 7.5 L6.5 12 L16.5 1.5"/></svg>';
  // Hornet resting at Bone Bottom's bench, as Import draws following (js/app-saves.js REST).
  const ARTS = {
    live: `<span class="pm-art"><span class="imp-rest" aria-hidden="true"><img src="assets/benches/bone-bottom.png" alt="" style="left:0;top:35.35%;width:100%"><img src="${ART.resting}" alt="" style="left:0.71%;top:0;width:98.57%"></span></span>`,
    marks: `<span class="pm-art" aria-hidden="true"><span class="pm-art-marks">${'<i class="is-on"></i>'.repeat(7)}<i></i></span></span>`,
  };
  /* Following the game and Free mode's marks lead, as two tiles; the QR code goes after them as one
     smaller line (Albert, 21-Dec-2026: it weighs less), lit as they are when it's what was asked. */
  const TILES = () => [
    ['live', t('liveFollow'), t('premiumLiveWhat')],
    ['marks', t('freeMode'), t('premiumMarksWhat', { n: P.CONFIG.cap })],
  ];
  // The plate open: what it was asked for, its state, and what Continue does once unlocked.
  let shown = null;
  const MSG = { empty: 'premiumEmpty', bad: 'premiumBad', limit: 'premiumLimit', revoked: 'premiumRevoked', denied: 'premiumDenied', offline: 'premiumOffline' };
  // A kept key that opens nothing: what Polar said, or that it waits for a check.
  const KEPT = { gone: 'premiumGone', spent: 'premiumSpent' };
  const keptSays = (s) => t(KEPT[s.status] || 'premiumStale');
  function body() {
    const { at, state, typed, note } = shown;
    if (state === 'ok' || state === 'releasing') {
      const busy = state === 'releasing';
      return `<div class="pm-ok" role="status"><span class="pm-ok-mark">${TICK}</span><p class="pm-h" id="pm-h">${esc(t('premiumOk'))}</p><p>${esc(t(at === 'key' ? 'premiumMine' : 'premiumThanks'))}</p></div>
        <p class="pm-acts"><button type="button" class="btn btn-primary" data-act="premiumDone">${esc(t('premiumContinue'))}</button>
          <button type="button" class="text-btn" data-act="premiumRelease"${busy ? ' disabled' : ''}>${busy ? '<span class="pm-spin" aria-hidden="true"></span>' : ''}${esc(t('premiumRelease'))}</button></p>
        <p class="pm-key-msg" role="status">${esc(t(note || 'premiumReleaseWhat'))}</p>`;
    }
    if (state === 'released') {
      return `<div class="pm-ok" role="status"><p class="pm-h" id="pm-h">${esc(t('premiumReleased'))}</p><p>${esc(t('premiumReleasedWhat'))}</p></div>
        <p class="pm-acts"><button type="button" class="btn" data-act="premiumClose">${esc(t('handoffClose'))}</button></p>`;
    }
    const tiles = TILES().map(([k, name, what]) => `<li class="pm-tile${k === at ? ' is-on' : ''}">${ARTS[k]}<b>${esc(name)}</b><span>${esc(what)}</span></li>`).join('');
    const also = `<p class="pm-also${at === 'qr' ? ' is-on' : ''}">${GLYPH}<span>${esc(t('premiumAlso'))}</span></p>`;
    const head = `<p class="pm-h" id="pm-h">${esc(t('premiumTitle'))}</p><ul class="pm-three">${tiles}</ul>${also}`;
    if (state === 'kept' || state === 'rechecking') {
      const busy = state === 'rechecking';
      return `${head}<p class="pm-key-msg pm-kept" role="status">${esc(note ? t(note) : keptSays(st()))}</p>
        <p class="pm-acts"><button type="button" class="btn btn-primary" data-act="premiumRecheck"${busy ? ' disabled' : ''}>${busy ? '<span class="pm-spin" aria-hidden="true"></span>' + esc(t('premiumChecking')) : esc(t('premiumCheckAgain'))}</button>
          <button type="button" class="text-btn" data-act="premiumKey">${esc(t('premiumHaveKey'))}</button></p>`;
    }
    if (state === 'offer') {
      return `${head}<p class="pm-price"><b>${esc(P.price(locale()))}</b><span>${esc(t('premiumOnce'))}</span></p>
        <p class="pm-acts"><a class="btn btn-primary" href="${esc(P.CONFIG.polar.checkout)}" target="_blank" rel="noopener" data-pm-buy>${esc(t('premiumBuy'))}</a>
          <button type="button" class="text-btn" data-act="premiumKey">${esc(t('premiumHaveKey'))}</button></p>`;
    }
    const busy = state === 'checking', bad = state === 'bad' || state === 'limit' || state === 'revoked' || state === 'denied' || state === 'empty';
    return `${head}<form class="pm-key${bad ? ' is-bad' : ''}" data-pm-form novalidate>
        <div class="pm-key-row"><input type="text" name="key" value="${esc(typed || '')}" placeholder="${esc(t('premiumKey'))}" aria-label="${esc(t('premiumKey'))}"
          spellcheck="false" autocomplete="off" autocapitalize="off"${busy ? ' disabled' : ''}${bad ? ' aria-invalid="true"' : ''} aria-describedby="pm-key-msg">
          <button type="submit" class="btn"${busy ? ' disabled' : ''}>${busy ? '<span class="pm-spin" aria-hidden="true"></span>' + esc(t('premiumChecking')) : esc(t('premiumActivate'))}</button></div>
        <p class="pm-key-msg" id="pm-key-msg" role="status">${esc(t(MSG[state] || 'premiumKeyWhere'))}</p>
      </form>
      <p class="pm-acts"><button type="button" class="text-btn" data-act="premiumBack">${esc(t('premiumBack'))}</button></p>`;
  }
  function paint(focus) {
    const box = document.querySelector('dialog.pm-plate');
    if (!box || !shown) return;
    box.querySelector('.pm-body').innerHTML = body();
    if (focus) { const f = box.querySelector(focus); if (f) f.focus(); }
  }
  /* Opens the plate for what was asked (live, qr, marks, or key: the footer's «Your key»); `then`
     runs on Continue once unlocked. It opens on the key's own state when one is kept. */
  function plate(at, then = null) {
    if (!on()) return;
    const was = document.querySelector('dialog.pm-plate');
    if (was) was.close();
    const s = st();
    const state = P.unlocked(s, now()) ? 'ok' : P.kept(s, now()) ? 'kept' : 'offer';
    shown = { at, state, typed: '', then, note: '' };
    document.body.insertAdjacentHTML('beforeend', `<dialog class="ho-dialog pm-plate" aria-labelledby="pm-h">${CORNERS}
      <button type="button" class="ho-close" data-act="premiumClose" aria-label="${esc(t('handoffClose'))}">${cross}</button>
      <div class="pm-body">${body()}</div></dialog>`);
    const box = document.body.lastElementChild;
    box.addEventListener('close', () => { box.remove(); shown = null; });
    // A tap on the veil around it closes it, as the other plates.
    box.addEventListener('click', (ev) => { if (ev.target === box) box.close(); });
    box.addEventListener('submit', (ev) => { ev.preventDefault(); keyIn(box.querySelector('input[name="key"]')); });
    try { box.showModal(); } catch (e) { box.setAttribute('open', ''); }
    track('premium-plate', { at });
  }
  /* The browser's name in Polar's customer portal, where the buyer sees and releases activations:
     «Chrome, Windows, 2026-12-21». Nothing else about the device. */
  function label() {
    const ua = navigator.userAgent || '', d = navigator.userAgentData;
    const os = (d && d.platform) || (/Windows/.test(ua) ? 'Windows' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac/.test(ua) ? 'macOS'
      : /Android/.test(ua) ? 'Android' : /Linux/.test(ua) ? 'Linux' : '');
    const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
    return [br, os, new Date().toISOString().slice(0, 10)].filter(Boolean).join(', ') || 'browser';
  }
  // The kept key validated now: its answer written, the page repainted if it opened or closed something.
  async function recheck() {
    const was = P.unlocked(st(), now());
    const r = await P.validate(null, st());
    await P.write(store, P.checked(st(), r, now()));
    const is = P.unlocked(st(), now());
    if (is && !was && App.liveUnlocked) App.liveUnlocked();
    if (is !== was) App.render();
    return r;
  }
  async function keyIn(input) {
    if (!shown || shown.state === 'checking') return;
    const typed = input ? input.value : '';
    Object.assign(shown, { typed, state: 'checking' });
    paint();
    const r = await P.activate(null, typed, label());
    if (r.result !== 'empty') track('premium-key', { result: r.result });
    // Kept even if the plate was closed meanwhile: the key is activated.
    if (r.result === 'ok') await P.write(store, P.granted(st(), r, Date.now()));
    if (r.result === 'ok' && App.liveUnlocked) App.liveUnlocked();
    if (!shown) { if (r.result === 'ok') App.render(); return; }
    if (r.result === 'ok') {
      shown.state = 'ok';
      paint('[data-act="premiumDone"]');
      App.render();
      return;
    }
    shown.state = r.result;
    paint('input[name="key"]');
  }
  App.actions.premiumKey = () => { if (!shown) return; shown.state = 'key'; paint('input[name="key"]'); };
  App.actions.premiumBack = () => { if (!shown) return; shown.state = P.kept(st(), now()) ? 'kept' : 'offer'; shown.note = ''; paint('[data-act="premiumKey"]'); };
  App.actions.premiumOpen = () => plate('key');
  // The kept key, asked again (validate: no new activation).
  App.actions.premiumRecheck = async () => {
    if (!shown || shown.state === 'rechecking') return;
    Object.assign(shown, { state: 'rechecking', note: '' });
    paint();
    const r = await recheck();
    if (!shown) return;
    if (r === 'ok') { shown.state = 'ok'; paint('[data-act="premiumDone"]'); return; }
    Object.assign(shown, { state: 'kept', note: r === 'offline' ? 'premiumOffline' : '' });
    paint('[data-act="premiumRecheck"]');
  };
  // This browser given back (Polar's deactivate): the key can then be activated in another.
  App.actions.premiumRelease = async () => {
    if (!shown || shown.state !== 'ok') return;
    shown.state = 'releasing';
    paint();
    const r = await P.deactivate(null, st());
    if (r === 'ok') { await P.write(store, P.released(st())); track('premium-key', { result: 'released' }); App.render(); }
    if (!shown) return;
    Object.assign(shown, r === 'ok' ? { state: 'released', then: null } : { state: 'ok', note: 'premiumOffline' });
    paint(r === 'ok' ? '[data-act="premiumClose"]' : '[data-act="premiumRelease"]');
  };
  App.actions.premiumClose = () => { const box = document.querySelector('dialog.pm-plate'); if (box) box.close(); };
  App.actions.premiumDone = () => {
    const then = shown && shown.then;
    shown = null;
    const box = document.querySelector('dialog.pm-plate');
    if (box) box.close();
    if (then) then();
  };
  document.addEventListener('click', (ev) => {
    const buy = ev.target.closest('a[data-pm-buy]');
    if (buy && shown) track('premium-buy', { at: shown.at });
  });

  /* Both copies of the state joined first (js/premium.js load); following waits for it
     (js/app-saves.js liveStart). Then a kept key, checked again now and then, quietly: only a clear
     «gone» locks it at once; with no answer it holds until the grace is over. */
  const ready = on() ? P.load(store).catch(() => st()) : Promise.resolve(st());
  let checking = false;
  const maybeCheck = async () => {
    if (!on() || checking || !P.due(st(), now())) return;
    checking = true;
    try { await recheck(); } finally { checking = false; }
  };
  ready.then(maybeCheck);
  // A page left open for days is checked too.
  setInterval(maybeCheck, 3600 * 1000);

  // The footer's «Your key», once one is kept here (js/app.js renderColophon).
  const footLink = () => (on() && st().key ? `<button type="button" class="text-btn colophon-key" data-act="premiumOpen">${esc(t('premiumYourKey'))}</button>` : '');

  // Frozen, and fixed on App (js/app.js reads it through App.paid): nothing here can be swapped from the console.
  Object.defineProperty(App, 'premium', { enumerable: true, writable: false, configurable: false,
    value: Object.freeze({ ready, on, can, locked, trial, useBench, useQr, allowMarks, fits, marksLine, lockIcon, lockedSays, tryTag, badge, benchesText, benchesTry, plate, footLink, PADLOCK }) });
})();
