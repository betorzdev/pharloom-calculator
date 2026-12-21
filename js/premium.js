/* js/premium.js: the paid extras (design/150, Albert's picks of 21-Dec-2026). Pure: no DOM; the
   storage and fetch it uses are passed in, so node tests it (test/premium.test.js); js/app-premium.js
   draws it.
   Three extras, one key, one payment (CONFIG.price, once):
     · live: following the game's file (js/app-saves.js liveStart). Free for the first
       CONFIG.benches saves the game writes while followed (it saves at every bench), counted
       across visits; importing a save once stays free.
     · qr: the computer's QR code to the phone (js/app-handoff.js). The first one is free.
     · marks: Free mode marked by hand past CONFIG.cap things (countMarks). Marks already made are
       never removed or hidden: only a change that adds past the cap is refused, and unmarking is
       always allowed. Profiles from a save are never counted.
   With the master switch off (App.PAID in js/app.js, off until Team Cherry answers) or the store
   not filled in (CONFIG.polar) none of this exists: no lock, no plate, no counting, and the site
   is exactly as before.
   The key is sold by Polar (merchant of record: it charges each country's VAT) as a License Keys
   benefit with an activation limit (5 browsers) and a usage limit (its checks), set in Polar, and
   the page checks it itself with Polar's customer-portal License Key API, which needs no secret
   and answers any origin, `null` included (a page opened over file://):
   Access-Control-Allow-Origin: *, checked 21-Dec-2026. Every call goes through api(), so a proxy
   (a small Worker) could take its place in one line if that ever changed.
     activate   { key, organization_id, label } → 200 { id: the activation, license_key: { id, status,
                benefit_id… } }; 403 revoked, disabled, expired or the activation limit reached
                (one answer: told apart by asking validate); 404 no such key; 422 a malformed request.
     validate   { key, organization_id, activation_id, benefit_id, increment_usage } → 200 { status:
                'granted', benefit_id, activation }; 404 gone (revoked, disabled, expired, or the
                activation deleted); 400 its usage limit reached; 422 an id that isn't Polar's.
     deactivate { key, organization_id, activation_id } → 204 (Polar lets customers do it once the
                seller enables it: «Release this browser» on the plate).
   A key that activated is kept with what Polar answered (the key, its id, this browser's
   activation, its status, when it was last confirmed) and works offline; it's validated again
   every CONFIG.recheck; «gone» or «spent» lock it at once but keep it, so «Check again» (or the
   next check) mends a mistake with no new activation; a key not confirmed for CONFIG.grace waits
   for the next check.
   Where it's checked (Albert, 21-Dec-2026: hard to get round, then the bypass audit of PR #336):
   each extra where it runs, never only on its button, through App.paid and App.paidMarks in
   js/app.js, which say «locked» when the switch is on and this file or js/app-premium.js is
   missing. Following, in js/app-saves.js liveStart and each save taken in (onData); the QR code,
   where it's made (js/app-handoff.js make, only for the game the free one was shown for); Free
   mode's marks, where they're written (js/app-saves.js setFreeGame, and the old format's
   migration). A game handed from another browser lands whole (it's a copy, not marks by hand);
   marks added after it count as any. Hiding a lock or a plate opens nothing. No address, flag or
   stored value turns the switch on, and this object is frozen. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});

  const CONFIG = Object.freeze({
    /* The master switch is App.PAID in js/app.js (the core the page can't run without, so blocking
       this file or js/app-premium.js locks the extras instead of opening them). Read here, never
       set: it's on only when that constant is and the store below is filled in (on()). */
    get premium() { return !!(SS.app && SS.app.PAID === true); },
    price: 3.99, currency: 'EUR',
    cap: 100,                  // Free mode's free marks
    benches: 10,               // saves followed for free
    near: 20,                  // marks left from which the header says how many
    recheck: 3 * 24 * 3600 * 1000,   // a kept key is checked online again every few days
    grace: 14 * 24 * 3600 * 1000,     // and works offline this long after its last check
    polar: Object.freeze({
      api: 'https://api.polar.sh/v1/customer-portal/license-keys',
      organization: 'POLAR_ORGANIZATION_ID',     // the organization's id (a UUID), from Polar's settings
      benefit: 'POLAR_BENEFIT_ID',               // the License Keys benefit's id (a UUID): only its keys open the extras
      checkout: 'https://buy.polar.sh/POLAR_CHECKOUT_LINK',   // the product's checkout link (3.99 EUR, one-time)
    }),
  });

  const KEY = 'pharloom.premium';
  const DAY = 24 * 3600 * 1000;
  /* The state, in localStorage (pharloom.premium) and again in IndexedDB (pharloom-live, its
     `premium` store; js/live.js), read as the most of both: clearing one doesn't give the free
     tries back. The tries only grow (benches the most, the QR code used once is used); the key is
     the copy checked last. A key is what Polar answered, never a flag: the key, its id, this
     browser's activation, its status and when it was last confirmed online. */
  const EMPTY = Object.freeze({ benches: 0, qr: false, key: '', keyId: '', act: '', status: '', at: 0 });
  const str = (v) => (typeof v === 'string' ? v : '');
  function clean(o) {
    if (!o || typeof o !== 'object') return { ...EMPTY };
    return {
      benches: Number.isInteger(o.benches) && o.benches > 0 ? o.benches : 0,
      qr: o.qr === true,
      key: str(o.key), keyId: str(o.keyId), act: str(o.act), status: str(o.status),
      at: Number.isFinite(o.at) && o.at > 0 ? o.at : 0,
    };
  }
  function merge(a, b) {
    const x = clean(a), y = clean(b);
    const k = y.at > x.at ? y : x;
    return { benches: Math.max(x.benches, y.benches), qr: x.qr || y.qr, key: k.key, keyId: k.keyId, act: k.act, status: k.status, at: k.at };
  }
  let mem = { ...EMPTY };   // the page's own copy: where the state lives when the browser keeps nothing
  const parse = (s) => { try { return JSON.parse(s || 'null'); } catch (e) { return null; } };
  function read(store) {
    let o = null;
    try { o = store ? parse(store.getItem(KEY)) : null; } catch (e) { o = null; }
    return merge(o, mem);
  }
  const idb = () => (SS.live && SS.live.premium) || null;
  // Written everywhere it's kept. Resolves once IndexedDB has it too (or can't).
  function write(store, st) {
    mem = clean(st);
    try { if (store) store.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* the page's copy and IndexedDB keep it */ }
    const db = idb();
    return db ? db.put('state', mem).then(() => true, () => false) : Promise.resolve(false);
  }
  // At start: both copies joined, and written back to both.
  async function load(store) {
    const db = idb();
    let other = null;
    // A database that never answers (an upgrade blocked by another tab) holds nothing up for long.
    const late = new Promise((ok) => setTimeout(() => ok(null), 2000));
    try { other = db ? await Promise.race([db.get('state'), late]) : null; } catch (e) { other = null; }
    const st = merge(read(store), other);
    await write(store, st);
    return st;
  }

  /* On: the switch, and the store filled in. With the organization, the benefit or the checkout
     still a placeholder nothing is sold (Polar would answer every key with a 422, read as «no such
     key»), so nothing is locked either. */
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const uuid = (v) => typeof v === 'string' && UUID.test(v);
  const filled = (cfg) => uuid(cfg.polar.organization) && uuid(cfg.polar.benefit) && /^https:\/\/[^\s]+$/.test(cfg.polar.checkout) && !/POLAR_/.test(cfg.polar.checkout);
  const on = (cfg = CONFIG) => !!cfg.premium && filled(cfg);
  /* Unlocked: a key Polar granted to this browser (its ids are Polar's UUIDs), confirmed online
     within the grace (a clock set back past the last check doesn't count). Offline longer than
     that, it waits for the next check. */
  const unlocked = (st, now = Date.now(), cfg = CONFIG) => !!(st && st.key && uuid(st.act) && uuid(st.keyId) && st.status === 'granted'
    && st.at > 0 && st.at <= now + DAY && now - st.at <= cfg.grace);
  // A key kept that no longer opens anything: Polar said gone or spent, or it's waited past the grace.
  const kept = (st, now = Date.now(), cfg = CONFIG) => !!(st && st.key && st.act) && !unlocked(st, now, cfg);
  const benchesLeft = (st, cfg = CONFIG) => Math.max(0, cfg.benches - ((st && st.benches) || 0));
  // Whether an extra works now: always with the switch off or a key; else while its free try lasts.
  function can(what, st, cfg = CONFIG, now = Date.now()) {
    if (!on(cfg) || unlocked(st, now, cfg)) return true;
    if (what === 'live') return benchesLeft(st, cfg) > 0;
    if (what === 'qr') return !st.qr;
    return true;
  }
  // The free try in course (shown while it lasts): how much of it is left, 0 when there's none to show.
  function trial(what, st, cfg = CONFIG, now = Date.now()) {
    if (!on(cfg) || unlocked(st, now, cfg)) return 0;
    if (what === 'live') return benchesLeft(st, cfg);
    if (what === 'qr') return st.qr ? 0 : 1;
    return 0;
  }
  // A key kept and not confirmed online for a few days: checked again (also once the grace is over,
  // and one Polar no longer took: an answer given by mistake mends itself).
  const due = (st, now, cfg = CONFIG) => !!(st && st.key && st.act) && (now - (st.at || 0) > cfg.recheck || st.at > now + DAY);
  // The free tries used: one save followed, the QR code shown. → the state after.
  function useBench(store, cfg = CONFIG) {
    const st = read(store);
    if (!on(cfg) || unlocked(st, Date.now(), cfg)) return st;
    st.benches = Math.min(cfg.benches, st.benches + 1);
    write(store, st);
    return st;
  }
  function useQr(store, cfg = CONFIG) {
    const st = read(store);
    if (!on(cfg) || unlocked(st, Date.now(), cfg) || st.qr) return st;
    st.qr = true;
    write(store, st);
    return st;
  }

  /* ── Free mode's marks ───────────────────────────────────────────────── */
  /* How many things Free mode has marked beyond a New Game, from the keys it keeps (js/app-saves.js
     setFreeGame writes them, handoff.js MARKS names them): one per Tool, Crest, skill, piece, wish,
     task, reelbug given, Journal entry…; a ladder (the Needle, masks, silk…) one per level; a
     figure (rosaries, a held count) one once it isn't the New Game's. A field Free mode gains
     later counts by itself, as these rules read any shape. */
  const LEVELS = new Set(['needle', 'kit', 'pouch', 'masks', 'spools', 'hearts', 'hunterStage']);
  const MARK_KEYS = ['pharloom.owned', 'pharloom.progress', 'pharloom.journal'];
  const json = (s) => { try { const v = JSON.parse(s); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  function count(v, b, key) {
    if (Array.isArray(v)) {
      const base = new Set((Array.isArray(b) ? b : []).map((x) => JSON.stringify(x)));
      return v.filter((x) => !base.has(JSON.stringify(x))).length;
    }
    if (v && typeof v === 'object') {
      const bo = b && typeof b === 'object' ? b : {};
      return Object.keys(v).reduce((s, k) => s + count(v[k], bo[k], k), 0);
    }
    if (typeof v === 'number') {
      const w = typeof b === 'number' ? b : 0;
      return LEVELS.has(key) ? Math.max(0, v - w) : v !== w ? 1 : 0;
    }
    if (typeof v === 'boolean') return v && !b ? 1 : 0;
    if (typeof v === 'string') return v && v !== b ? 1 : 0;
    return 0;
  }
  function countMarks(snap, base) {
    if (!snap) return 0;
    let n = 0;
    for (const k of MARK_KEYS) {
      const v = json(snap[k]), b = json(base && base[k]);
      // The Journal: every entry marked is one, encountered (0 kills) as much as complete.
      n += k === 'pharloom.journal' ? Object.keys(v).filter((id) => !(id in b)).length : count(v, b, '');
    }
    return n;
  }
  const marksLeft = (n, cfg = CONFIG) => cfg.cap - n;
  // A change of Free mode's marks from `before` to `after` things marked: refused only when it adds past the cap.
  const canMark = (before, after, st, cfg = CONFIG, now = Date.now()) => !on(cfg) || unlocked(st, now, cfg) || after <= cfg.cap || after <= before;

  /* ── The key, with Polar ─────────────────────────────────────────────── */
  // The browser's fetch, taken when this file loads: one replaced later from the console isn't used.
  const NET = typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null;
  // The one call out: { status, body } (status 0 when it never got an answer). Tests pass their own fetch.
  async function api(fetchFn, path, body, cfg = CONFIG) {
    const net = fetchFn || NET;
    if (!net) return { status: 0, body: null };
    try {
      const r = await net(cfg.polar.api + '/' + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body),
      });
      let data = null;
      try { data = r.status === 204 ? null : await r.json(); } catch (e) { data = null; }
      return { status: r.status, body: data };
    } catch (e) {
      return { status: 0, body: null };
    }
  }
  const normKey = (s) => String(s || '').trim();
  // Only the benefit's own keys: never another product's key of the same organization.
  const benefitOk = (lk, cfg) => !!lk && lk.benefit_id === cfg.polar.benefit;
  /* A key typed in: activated for this browser. → { result: 'ok', key, keyId, act, status } or { result } of
     'empty', 'bad' (no such key), 'limit' (used in as many browsers as it allows), 'revoked'
     (refunded, disabled or expired), 'denied' (one of those two, Polar not saying which) or
     'offline' (no answer: try again). The label names the browser in Polar's customer portal. */
  async function activate(fetchFn, raw, label, cfg = CONFIG) {
    const key = normKey(raw);
    if (!key) return { result: 'empty' };
    const r = await api(fetchFn, 'activate', { key, organization_id: cfg.polar.organization, label: String(label || 'browser').slice(0, 60) }, cfg);
    if (r.status === 200 && r.body && r.body.id) {
      const lk = r.body.license_key || {};
      if (lk.status && lk.status !== 'granted') return { result: 'revoked' };
      if (!benefitOk(lk, cfg)) return { result: 'bad' };
      const keyId = str(lk.id) || str(r.body.license_key_id), act = String(r.body.id);
      if (!uuid(keyId) || !uuid(act)) return { result: 'offline' };
      return { result: 'ok', key, keyId, act, status: 'granted' };
    }
    /* 403 is the same answer for a key at its limit and a refunded one, told apart only by its
       wording: the key itself is asked instead (validated with no activation and nothing counted). */
    if (r.status === 403) {
      const v = await api(fetchFn, 'validate', { key, organization_id: cfg.polar.organization, benefit_id: cfg.polar.benefit }, cfg);
      if (v.status === 200 && v.body && v.body.status === 'granted' && benefitOk(v.body, cfg)) return { result: 'limit' };
      return { result: v.status === 404 || v.status === 200 ? 'revoked' : 'denied' };
    }
    if (r.status === 404 || r.status === 422) return { result: 'bad' };
    return { result: 'offline' };
  }
  /* The key kept, checked again (each check counted in Polar, `increment_usage`, against the
     benefit's usage limit: a copied record checked from many browsers runs out). → 'ok', 'gone'
     (404 or 422: the key, or this browser's activation, no longer holds, or was never Polar's),
     'spent' (400: checked more times than the benefit allows) or 'offline' (no answer, or one that
     says nothing: it stays as it was). */
  async function validate(fetchFn, st, cfg = CONFIG) {
    if (!uuid(st.act)) return 'gone';
    const body = { key: st.key, organization_id: cfg.polar.organization, activation_id: st.act, benefit_id: cfg.polar.benefit, increment_usage: 1 };
    const r = await api(fetchFn, 'validate', body, cfg);
    if (r.status === 200 && r.body) {
      if (r.body.status !== 'granted' || !benefitOk(r.body, cfg)) return 'gone';
      if (!r.body.activation || r.body.activation.id !== st.act) return 'gone';
      return 'ok';
    }
    if (r.status === 404 || r.status === 422) return 'gone';
    if (r.status === 400) return 'spent';
    return 'offline';
  }
  /* The state once a key activated (activate's answer), or after a check (validate's): ok renews
     it; gone or spent lock it but keep the key, so a mistake (Polar's, or a setting changed) costs
     the buyer nothing: the next check, or «Check again», opens it again with no new activation. */
  const granted = (st, r, now) => ({ ...clean(st), key: r.key, keyId: r.keyId || '', act: r.act, status: 'granted', at: now });
  const checked = (st, verdict, now) => (verdict === 'ok' ? { ...clean(st), status: 'granted', at: now }
    : verdict === 'gone' || verdict === 'spent' ? { ...clean(st), status: verdict, at: now } : clean(st));
  // This browser given back: the key and its activation dropped (the tries stay as they were).
  const released = (st) => ({ ...clean(st), key: '', keyId: '', act: '', status: '', at: 0 });
  // This browser's activation given back (the key can then go to another browser): 'ok' or 'offline'.
  async function deactivate(fetchFn, st, cfg = CONFIG) {
    const r = await api(fetchFn, 'deactivate', { key: st.key, organization_id: cfg.polar.organization, activation_id: st.act }, cfg);
    return r.status === 204 || r.status === 200 || r.status === 404 ? 'ok' : 'offline';
  }
  // The price in the page's language: «3,99 €», "€3.99".
  function price(locale, cfg = CONFIG) {
    try { return new Intl.NumberFormat(locale, { style: 'currency', currency: cfg.currency }).format(cfg.price); } catch (e) { return cfg.price + ' ' + cfg.currency; }
  }

  // Frozen, and fixed on SS: a function here replaced from the console changes nothing.
  const api_ = Object.freeze({ CONFIG, KEY, read, write, load, merge, on, uuid, unlocked, kept, can, trial, benchesLeft, due,
    useBench, useQr, countMarks, marksLeft, canMark, api, activate, validate, deactivate, granted, checked, released, price });
  Object.defineProperty(SS, 'premium', { value: api_, enumerable: true, writable: false, configurable: false });
  if (typeof module !== 'undefined' && module.exports) module.exports = api_;
})();
