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
   With CONFIG.premium off (the master switch, off until Team Cherry answers) none of this exists:
   no lock, no plate, no counting, and the site is exactly as before.
   The key is sold by Polar (merchant of record: it charges each country's VAT) as a License Keys
   benefit with an activation limit, and the page checks it itself with Polar's customer-portal
   License Key API, which needs no secret and answers any origin, `null` included (a page opened
   over file://): Access-Control-Allow-Origin: *, checked 21-Dec-2026. Every call goes through
   api(), so a proxy (a small Worker) could take its place in one line if that ever changed.
     activate   { key, organization_id, label } → 200 { id: the activation, license_key: { status,
                benefit_id… } }; 403 revoked, disabled, expired or the activation limit reached;
                404 no such key; 422 a malformed request.
     validate   { key, organization_id, activation_id[, benefit_id] } → 200 { status: 'granted' };
                404 gone (revoked, disabled, expired, or the activation deleted).
     deactivate { key, organization_id, activation_id } → 204.
   A key that activated is kept with what Polar answered (the key, its id, this browser's
   activation, its status, when it was last confirmed) and works offline; it's validated again
   every CONFIG.recheck, a clear «gone» (404, another status, another activation) locks it at once,
   and a key not confirmed for CONFIG.grace waits for the next check. Its activation limit (3
   browsers) is the License Keys benefit's, set in Polar.
   Where it's checked (Albert, 21-Dec-2026: hard to get round): each extra where it runs, never only
   on its button. Following, in js/app-saves.js liveStart and each save taken in (onData); the QR
   code, where it's made (js/app-handoff.js make); Free mode's marks, where they're written
   (js/app-saves.js setFreeGame). Hiding a lock or a plate opens nothing. The master switch is the
   constant below, read nowhere else: no address, flag or stored value turns it on. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});

  const CONFIG = Object.freeze({
    premium: false,            // the master switch: keep it off until Team Cherry answers
    price: 3.99, currency: 'EUR',
    cap: 100,                  // Free mode's free marks
    benches: 10,               // saves followed for free
    near: 20,                  // marks left from which the header says how many
    recheck: 3 * 24 * 3600 * 1000,   // a kept key is checked online again every few days
    grace: 14 * 24 * 3600 * 1000,     // and works offline this long after its last check
    polar: Object.freeze({
      api: 'https://api.polar.sh/v1/customer-portal/license-keys',
      organization: 'POLAR_ORGANIZATION_ID',     // the organization's id (a UUID), from Polar's settings
      benefit: '',                               // the License Keys benefit's id; empty: any key of the organization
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
    try { other = db ? await db.get('state') : null; } catch (e) { other = null; }
    const st = merge(read(store), other);
    await write(store, st);
    return st;
  }

  const on = (cfg = CONFIG) => !!cfg.premium;
  /* Unlocked: a key Polar granted to this browser, confirmed online within the grace (a clock set
     back past the last check doesn't count). Offline longer than that, it waits for the next check. */
  const unlocked = (st, now = Date.now(), cfg = CONFIG) => !!(st && st.key && st.act && st.status === 'granted'
    && st.at > 0 && st.at <= now + DAY && now - st.at <= cfg.grace);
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
  // A key kept and not confirmed online for a few days: checked again (also once the grace is over).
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
  // The one call out: { status, body } (status 0 when it never got an answer).
  async function api(fetchFn, path, body, cfg = CONFIG) {
    try {
      const r = await fetchFn(cfg.polar.api + '/' + path, {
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
  const benefitOk = (lk, cfg) => !cfg.polar.benefit || !lk || lk.benefit_id === cfg.polar.benefit;
  /* A key typed in: activated for this browser. → { result: 'ok', key, keyId, act, status } or { result } of
     'empty', 'bad' (no such key), 'limit' (used in as many browsers as it allows), 'revoked'
     (refunded, disabled or expired) or 'offline' (no answer: try again). */
  async function activate(fetchFn, raw, label, cfg = CONFIG) {
    const key = normKey(raw);
    if (!key) return { result: 'empty' };
    const r = await api(fetchFn, 'activate', { key, organization_id: cfg.polar.organization, label: String(label || 'browser').slice(0, 60) }, cfg);
    if (r.status === 200 && r.body && r.body.id) {
      const lk = r.body.license_key || {};
      if (lk.status && lk.status !== 'granted') return { result: 'revoked' };
      if (!benefitOk(lk, cfg)) return { result: 'bad' };
      return { result: 'ok', key, keyId: str(lk.id) || str(r.body.license_key_id), act: String(r.body.id), status: 'granted' };
    }
    if (r.status === 403) return { result: /limit/i.test(JSON.stringify(r.body || '')) ? 'limit' : 'revoked' };
    if (r.status === 404 || r.status === 422) return { result: 'bad' };
    return { result: 'offline' };
  }
  /* The key kept, checked again: 'ok', 'gone' (404: the key or this browser's activation no longer
     holds) or 'offline' (no answer, or an answer that says nothing: it stays as it was). */
  async function validate(fetchFn, st, cfg = CONFIG) {
    const body = { key: st.key, organization_id: cfg.polar.organization, activation_id: st.act };
    if (cfg.polar.benefit) body.benefit_id = cfg.polar.benefit;
    const r = await api(fetchFn, 'validate', body, cfg);
    if (r.status === 200 && r.body) {
      if (r.body.status !== 'granted' || !benefitOk(r.body, cfg)) return 'gone';
      if (r.body.activation && r.body.activation.id && r.body.activation.id !== st.act) return 'gone';
      return 'ok';
    }
    if (r.status === 404) return 'gone';
    return 'offline';
  }
  // The state once a key activated (activate's answer), or after a check (validate's): ok renews it, gone clears it.
  const granted = (st, r, now) => ({ ...clean(st), key: r.key, keyId: r.keyId || '', act: r.act, status: 'granted', at: now });
  const checked = (st, verdict, now) => (verdict === 'ok' ? { ...clean(st), status: 'granted', at: now }
    : verdict === 'gone' ? { ...clean(st), key: '', keyId: '', act: '', status: 'gone', at: now } : clean(st));
  // This browser's activation given back (the key can then go to another browser): 'ok' or 'offline'.
  async function deactivate(fetchFn, st, cfg = CONFIG) {
    const r = await api(fetchFn, 'deactivate', { key: st.key, organization_id: cfg.polar.organization, activation_id: st.act }, cfg);
    return r.status === 204 || r.status === 200 || r.status === 404 ? 'ok' : 'offline';
  }
  // The price in the page's language: «3,99 €», "€3.99".
  function price(locale, cfg = CONFIG) {
    try { return new Intl.NumberFormat(locale, { style: 'currency', currency: cfg.currency }).format(cfg.price); } catch (e) { return cfg.price + ' ' + cfg.currency; }
  }

  SS.premium = { CONFIG, KEY, read, write, load, merge, on, unlocked, can, trial, benchesLeft, due, useBench, useQr,
    countMarks, marksLeft, canMark, api, activate, validate, deactivate, granted, checked, price };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.premium;
})();
