/* js/handoff.js: a slot's game in one QR code, from the computer to a phone (design/03-redesign.md,
   the phone hand-off). Pure: no DOM, no storage; js/app-handoff.js draws and reads it.
   A phone has no save file (it's on the computer, or a console), so the computer hands it the game
   the site read: what gameOf() makes of the slot, in as few bytes as a single code holds.
     · Every list of things the site knows by its own data goes as one bit per thing, in the order
       of that data: the pieces, wishes, ways and tasks (js/collectibles.js, js/spots.js), the
       checks (js/requires.js), the reelbugs and the waters' one-offs (js/reelbugs.js), the rooms visited and mapped
       (js/map.js), the Tools, Crests, skills, wishes taken and done, bosses, gauntlets, lit
       stations, openings and maps. What a
       list has that the data doesn't goes by its name in the rest, but for the rooms visited and
       mapped: the site reads those only against the Map's rooms (js/rooms.js mapView, and the
       area's rooms counted in js/app-map.js, which ignores case), so a room the Map doesn't have
       in any case (a memory, a cutscene, a room of a room: 42 of them in a game at 100%, a
       quarter of the code) stays behind. kept() says which go.
       They come back in the data's order, which is the order game() gives them (the rooms by
       name, as game() sorts them).
     · The fields kept as an object by known keys (the people's and the Map's playerData fields,
       the purse, the held items, the posting board, the Second Sentinel) as one bit per key, and
       their values in the rest.
     · The Journal's kills as short numbers (varints), one per entry in js/collectibles.js's order.
     · The people seen here and there (savefile HERE_KEYS) as two bits each: kept, and its value.
     · The rest as JSON, by position (savefile's EMPTY gives the order), with the profile (meta()).
   Then deflate-raw (CompressionStream), behind ten bytes nobody compresses: the format, the
   fingerprint of every list above (both ends must have the same data to agree on what a bit is:
   a page opened before the site changed can't be read by today's, and the phone says so), and the
   game's id (four bytes of the computer's own, kept in its storage, and the slot's number: the
   same game handed again goes back to the profile it went to the first time). Slot 0 is Free
   mode's marks (freeKeys: its keys as gameOf reads them), packed the same way, which go to the
   phone's Free mode (toFree).
   Measured on the author's 94 saves (30-Nov-2026): 238 to 1,302 bytes, against 2 to 24 KB for the
   slot's keys deflated. In the QR code the bytes go as decimal digits (QR numeric mode: 7 bytes →
   17 digits, as dense as binary), a code of version 10 to 26 at the lowest correction; in a link,
   as base64url (shorter to paste: 350 to 1,800 characters).
   Where the code leads: always the site online (SITE), also when the computer opens it over
   file:// or a local server; a phone can only open an address. The game travels in the hash,
   which the browser never sends to any server (GitHub Pages, Footworn): #n=<digits> from the
   code, #g=<base64url> from a copied link. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const F = SS.savefile || require('./savefile.js');
  const CO = SS.collectibles || require('./collectibles.js');
  const D = SS.data || require('./data.js');
  const MAP = SS.map || require('./map.js');
  const QU = SS.quests || require('./quests.js');
  const GA = SS.gauntlets || require('./gauntlets.js');
  const SP = SS.spots || require('./spots.js');
  const RQ = SS.requires || require('./requires.js');
  const PE = SS.people || require('./people.js');
  const RB = SS.reelbugs || require('./reelbugs.js');

  const FORMAT = 1;
  const HEAD = 10;                       // format, fingerprint (4), id (5)
  const MAX_BODY = 1 << 20;              // a body that inflates past this is no game of ours
  const SITE = 'https://pharloomcalculator.com/';

  /* What each field is, by its name in savefile's EMPTY; a field not here goes as JSON. Built at
     first use: the data scripts are all loaded by then. */
  let SCHEMA = null;
  function schema() {
    if (SCHEMA) return SCHEMA;
    const ids = (list) => list.map((x) => x.id);
    const tools = Object.keys(CO.TOOLS), tasks = SP.TASKS.length, extras = SP.EXTRAS.length, bosses = SP.BOSSES.map((b) => b[0]);
    const rooms = Object.keys(MAP.ROOMS), quests = Object.keys(QU.CHAIN);
    const lower = new Set(rooms.map((x) => x.toLowerCase()));
    const codecs = {
      pieces: { n: CO.PIECES.length }, wishes: { n: CO.WISHES.length }, extras: { n: extras }, lostExtras: { n: extras },
      tasks: { n: tasks }, elsewhere: { n: tasks }, needs: { n: RQ.CHECKS.length },
      tools: { u: tools }, gaveBack: { u: tools }, crests: { u: Object.keys(CO.CRESTS) }, skills: { u: ids(D.SKILLS) }, arts: { u: ids(D.ARTS) },
      quests: { u: quests }, taken: { u: quests }, bosses: { u: bosses }, coming: { u: bosses }, lostBosses: { u: bosses }, gauntlets: { u: ids(GA.GAUNTLETS) }, lostGauntlets: { u: ids(GA.GAUNTLETS) },
      lit: { u: F.LIGHTS }, opens: { u: Object.keys(SP.OPENS || {}) }, maps: { u: F.MAP_AREAS },
      visited: { u: rooms, rooms: lower }, mapped: { u: rooms, rooms: lower }, steelSpots: { u: rooms },
      reelGiven: { u: ids(RB.BUGS) }, reelNet: { u: ids(RB.BUGS) }, reelOnce: { u: RB.ONCE.map((o) => o[0]) },
      journal: { kills: Object.keys(CO.JOURNAL) }, peopleHere: { here: F.HERE_KEYS },
      peopleVars: { dict: PE.VARS }, mapVars: { dict: MAP.VARS }, purse: { dict: CO.PURSE.map((p) => p[0]) }, items: { dict: F.HELD },
      posting: { dict: F.POSTING }, sentinel: { dict: F.SENTINEL },
    };
    const fields = Object.keys(F.EMPTY);
    for (const c of Object.values(codecs)) if (c.u) c.at = new Map(c.u.map((x, i) => [x, i]));
    const rest = fields.filter((f) => !codecs[f]);
    // The fingerprint: every list a bit stands for, by its keys, and the fields' order.
    const dicts = fields.filter((f) => codecs[f] && codecs[f].dict);
    const keyed = [FORMAT, fields, CO.PIECES.map(F.pieceKey), CO.WISHES.map(F.pieceKey), SP.EXTRAS.map(F.pieceKey),
      SP.TASKS.map((x) => x[0] + ' ' + x[3] + ' ' + JSON.stringify(x[2])), RQ.CHECKS,
      ...fields.filter((f) => codecs[f] && !codecs[f].n).map((f) => [f, codecs[f].u || codecs[f].kills || codecs[f].here || codecs[f].dict])];
    SCHEMA = { codecs, fields, rest, dicts, print: fnv(JSON.stringify(keyed)) };
    return SCHEMA;
  }
  // FNV-1a, 32 bits.
  function fnv(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }

  /* ── Bytes ── */
  class Out {
    constructor() { this.parts = []; }
    bits(n, on) { const b = new Uint8Array(Math.ceil(n / 8)); for (const i of on) if (Number.isInteger(i) && i >= 0 && i < n) b[i >> 3] |= 1 << (i & 7); this.parts.push(b); }
    varint(v) { const o = []; v = Math.max(0, Math.floor(v)); while (v > 127) { o.push((v % 128) | 128); v = Math.floor(v / 128); } o.push(v); this.parts.push(Uint8Array.from(o)); }
    raw(b) { this.parts.push(b); }
    bytes() { const n = this.parts.reduce((a, p) => a + p.length, 0); const o = new Uint8Array(n); let at = 0; for (const p of this.parts) { o.set(p, at); at += p.length; } return o; }
  }
  class In {
    constructor(b) { this.b = b; this.at = 0; }
    bits(n) { const len = Math.ceil(n / 8); if (this.at + len > this.b.length) throw new Error('short'); const on = []; for (let i = 0; i < n; i++) if (this.b[this.at + (i >> 3)] & (1 << (i & 7))) on.push(i); this.at += len; return on; }
    varint() { let v = 0, m = 1; for (;;) { if (this.at >= this.b.length || m > 2 ** 49) throw new Error('short'); const x = this.b[this.at++]; v += (x & 127) * m; if (!(x & 128)) return v; m *= 128; } }
    rest() { const r = this.b.subarray(this.at); this.at = this.b.length; return r; }
  }
  const utf8 = (s) => new TextEncoder().encode(s);
  const text = (b) => new TextDecoder().decode(b);

  /* A slot's keys → the body (not compressed). */
  function body(snap) {
    const S = schema();
    const g = F.gameOf(snap), m = F.metaOf(snap);
    const out = new Out(), left = {}, vals = [];
    for (const f of S.fields) {
      const c = S.codecs[f];
      if (!c) continue;
      const v = g[f];
      if (c.n) out.bits(c.n, v);
      else if (c.u) {
        out.bits(c.u.length, v.filter((x) => c.at.has(x)).map((x) => c.at.get(x)));
        const off = v.filter((x) => !c.at.has(x) && (!c.rooms || c.rooms.has(x.toLowerCase())));
        if (off.length) left[f] = off;
      } else if (c.kills) {
        for (const id of c.kills) out.varint(Number.isInteger(v[id]) ? v[id] + 1 : 0);
        const off = Object.entries(v).filter(([id]) => !(id in CO.JOURNAL));
        if (off.length) left[f] = Object.fromEntries(off);
      } else if (c.here) {
        out.bits(c.here.length, c.here.map((k, i) => (k in v ? i : -1)));
        out.bits(c.here.length, c.here.map((k, i) => (v[k] === true ? i : -1)));
      } else if (c.dict) {
        out.bits(c.dict.length, c.dict.map((k, i) => (k in v ? i : -1)));
        vals.push(c.dict.filter((k) => k in v).map((k) => v[k]));
        const off = Object.entries(v).filter(([k]) => !c.dict.includes(k));
        if (off.length) left[f] = Object.fromEntries(off);
      }
    }
    const { handoff, ...profile } = m;
    out.raw(utf8(JSON.stringify([profile, left, vals, ...S.rest.map((f) => g[f])])));
    return out.bytes();
  }
  /* The body → the slot's keys (savefile's snapOf), or an Error. */
  function unbody(bytes) {
    const S = schema();
    const inp = new In(bytes), g = {}, has = {};
    for (const f of S.fields) {
      const c = S.codecs[f];
      if (!c) continue;
      if (c.n) g[f] = inp.bits(c.n);
      else if (c.u) g[f] = inp.bits(c.u.length).map((i) => c.u[i]);
      else if (c.kills) { g[f] = {}; for (const id of c.kills) { const v = inp.varint(); if (v) g[f][id] = v - 1; } }
      else if (c.here) { const has = inp.bits(c.here.length), on = new Set(inp.bits(c.here.length)); g[f] = Object.fromEntries(has.map((i) => [c.here[i], on.has(i)])); }
      else if (c.dict) has[f] = inp.bits(c.dict.length);
    }
    const tail = JSON.parse(text(inp.rest()));
    if (!Array.isArray(tail) || tail.length !== S.rest.length + 3 || !Array.isArray(tail[2]) || tail[2].length !== S.dicts.length) throw new Error('shape');
    const [profile, left, vals] = tail;
    S.dicts.forEach((f, j) => { const keys = has[f].map((i) => S.codecs[f].dict[i]); g[f] = Object.fromEntries(keys.map((k, i) => [k, (vals[j] || [])[i]])); });
    S.rest.forEach((f, i) => { g[f] = tail[i + 3]; });
    for (const [f, off] of Object.entries(left || {})) {
      if (!S.codecs[f]) continue;
      if (Array.isArray(off) && Array.isArray(g[f])) g[f] = [...g[f], ...off];
      else if (off && typeof off === 'object' && g[f] && typeof g[f] === 'object') Object.assign(g[f], off);
    }
    // The rooms come back as game() lists them, by name.
    for (const f of ['visited', 'mapped', 'steelSpots']) g[f].sort();
    // snapOf writes the lists by their keys; gameOf reads them back with every check it makes on a slot.
    return F.snapOf(g, profile && typeof profile === 'object' ? profile : {});
  }

  /* ── deflate-raw, in the browser and in Node alike ── */
  async function through(bytes, stream, cap = Infinity) {
    const s = new Blob([bytes]).stream().pipeThrough(stream);
    const r = s.getReader(), parts = [];
    let n = 0;
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      n += value.length;
      if (n > cap) { try { r.cancel(); } catch (e) { /* gone */ } throw new Error('big'); }
      parts.push(value);
    }
    const o = new Uint8Array(n); let at = 0;
    for (const p of parts) { o.set(p, at); at += p.length; }
    return o;
  }
  const canInflate = () => typeof DecompressionStream === 'function' && typeof Blob === 'function';
  const canDeflate = () => typeof CompressionStream === 'function' && typeof Blob === 'function';

  /* A slot's keys and its id (5 bytes: the computer's 4 and the slot) → the bytes to hand over. */
  async function encode(snap, id) {
    const z = await through(body(snap), new CompressionStream('deflate-raw'));
    const out = new Uint8Array(HEAD + z.length);
    const p = schema().print;
    out[0] = FORMAT; out[1] = p >>> 24; out[2] = (p >>> 16) & 255; out[3] = (p >>> 8) & 255; out[4] = p & 255;
    out.set(Uint8Array.from(id).subarray(0, 5), 5);
    out.set(z, HEAD);
    return out;
  }
  /* The bytes → { ok: true, snap, id } or { ok: false, why }: 'stale' (another version of the
     site's data, or another format), 'bad' (not a game of ours), 'old' (the browser can't inflate). */
  async function decode(bytes) {
    if (!bytes || bytes.length <= HEAD) return { ok: false, why: 'bad' };
    const p = ((bytes[1] << 24) | (bytes[2] << 16) | (bytes[3] << 8) | bytes[4]) >>> 0;
    if (bytes[0] !== FORMAT || p !== schema().print) return { ok: false, why: 'stale' };
    if (!canInflate()) return { ok: false, why: 'old' };
    try {
      const raw = await through(bytes.subarray(HEAD), new DecompressionStream('deflate-raw'), MAX_BODY);
      return { ok: true, snap: unbody(raw), id: idText(bytes.subarray(5, HEAD)) };
    } catch (e) {
      return { ok: false, why: 'bad' };
    }
  }
  const idText = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

  /* ── Bytes as text ── */
  const LEN = [0, 3, 5, 8, 10, 13, 15, 17];   // digits for 0..7 bytes
  function toDigits(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 7) {
      const c = bytes.subarray(i, i + 7);
      let n = 0n;
      for (const x of c) n = (n << 8n) | BigInt(x);
      s += n.toString().padStart(LEN[c.length], '0');
    }
    return s;
  }
  function fromDigits(s) {
    if (!/^\d+$/.test(s)) return null;
    const full = Math.floor(s.length / 17), tail = LEN.indexOf(s.length % 17);
    if (tail < 0) return null;
    const out = new Uint8Array(full * 7 + tail);
    let at = 0;
    for (let i = 0; i < s.length; i += 17) {
      const chunk = s.slice(i, i + 17), len = chunk.length === 17 ? 7 : tail;
      let n = BigInt(chunk);
      if (n >= 1n << BigInt(8 * len)) return null;
      for (let k = len - 1; k >= 0; k--) { out[at + k] = Number(n & 255n); n >>= 8n; }
      at += len;
    }
    return out;
  }
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function toB64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0), k = Math.min(3, bytes.length - i);
      s += B64[n >> 18] + B64[(n >> 12) & 63] + (k > 1 ? B64[(n >> 6) & 63] : '') + (k > 2 ? B64[n & 63] : '');
    }
    return s;
  }
  function fromB64(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) return null;
    const out = new Uint8Array(Math.floor(s.length * 3 / 4));
    let at = 0;
    for (let i = 0; i < s.length; i += 4) {
      const q = s.slice(i, i + 4), n = [...q].reduce((a, ch, k) => a | (B64.indexOf(ch) << (18 - 6 * k)), 0);
      out[at++] = n >> 16;
      if (q.length > 2) out[at++] = (n >> 8) & 255;
      if (q.length > 3) out[at++] = n & 255;
    }
    return out;
  }

  /* ── The address ── */
  // A hash → { via: 'qr' | 'link', bytes } (bytes null when the text isn't the code's), or null when it carries no game.
  function fromHash(hash) {
    const m = /^#?(n|g)=([^&]*)$/.exec(String(hash || ''));
    if (!m) return null;
    return { via: m[1] === 'n' ? 'qr' : 'link', bytes: m[1] === 'n' ? fromDigits(m[2]) : fromB64(m[2]) };
  }
  // The site online in the page's language: where both the code and the link lead.
  const siteFor = (lang) => SITE + (lang === 'es' ? 'es/' : '');
  const linkFor = (lang, bytes) => siteFor(lang) + '#g=' + toB64(bytes);
  // The code's text in two parts: the address (QR byte mode) and the game's digits (numeric mode).
  const codeFor = (lang, bytes) => ({ prefix: siteFor(lang) + '#n=', digits: toDigits(bytes) });

  /* ── On the phone: where the game goes ──
     Over a Storage-like store and js/saves.js (S), no DOM. found is fromHash()'s. The game goes
     back to the profile it went to before (its id in that slot's pharloom.meta, handoff), read
     again there as the live link reads a new save (S.sync: what changed shows as "since last
     time"); else into the first empty profile; else nowhere yet: all four hold other games, and
     the page asks which one it replaces (pick). It's always the profile you're in afterwards.
     → { result, via, n?, snap?, from? }: result 'ok' (into an empty profile), 'same' (its own again),
     'ask' (snap waits for pick), or decode()'s why: 'stale', 'bad', 'old'. Free mode's marks
     (from: 'free') go to Free mode instead (toFree, below). */
  async function arrive(found, { store, S, now = Date.now(), blank = null }) {
    const via = found.via;
    if (!found.bytes) return { result: 'bad', via };
    const d = await decode(found.bytes);
    if (!d.ok) return { result: d.why, via };
    if (d.id.endsWith('00')) return toFree(freeKeys(d.snap), via, { store, S, blank });
    const snap = withId(d.snap, d.id, now);
    const slots = S.list(store).filter((x) => x.n !== S.FREE);
    const own = slots.find((x) => x.snap && handoffOf(x.snap).id === d.id);
    if (own) { S.sync(store, own.n, snap); S.select(store, own.n); return { result: 'same', via, n: own.n }; }
    const empty = slots.find((x) => !x.snap);
    if (empty) { S.importTo(store, empty.n, snap); S.select(store, empty.n); return { result: 'ok', via, n: empty.n }; }
    return { result: 'ask', via, snap };
  }
  /* Free mode's marks (the game's id ends in slot 0, S.FREE): they go to the phone's Free mode,
     replacing its marks, and the phone is left in Free mode. Its marks are what gameOf reads of
     its keys (MARKS), so whatever Free mode keeps there in a save's shape travels with no more
     code: the bits for every list the data has, the rest as JSON. A phone whose Free mode holds
     more than a New Game (blank: js/app-saves.js App.newGame) is asked first ('ask'), unless it
     holds the same marks already ('same'). Its profiles are never touched, nor the Crest
     screen's build to try (pharloom.build), nobody's game. */
  const MARKS = ['pharloom.owned', 'pharloom.progress', 'pharloom.journal'];
  const freeKeys = (snap) => Object.fromEntries(MARKS.filter((k) => typeof (snap || {})[k] === 'string').map((k) => [k, snap[k]]));
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  // Whether a Free mode's keys hold more than a New Game: with no pharloom.owned they're the New Game itself.
  function marked(snap, blank) {
    const keys = freeKeys(snap);
    if (!keys['pharloom.owned']) return false;
    return !blank || !same(body(keys), body(freeKeys(F.snapOf(blank, {}))));
  }
  function putFree(keys, { store, S }) {
    S.select(store, S.FREE);
    for (const k of MARKS) try { if (k in keys) store.setItem(k, keys[k]); else store.removeItem(k); } catch (e) { /* no storage */ }
  }
  function toFree(keys, via, { store, S, blank }) {
    const free = S.list(store).find((x) => x.n === S.FREE);
    const here = freeKeys(free && free.snap);
    if (marked(here, blank) && !same(body(here), body(keys))) return { result: 'ask', via, from: 'free', snap: keys };
    const result = marked(here, blank) ? 'same' : 'ok';
    putFree(keys, { store, S });
    return { result, via, from: 'free', n: S.FREE };
  }
  // All four held other games: the one picked takes it. Or Free mode held marks: n is S.FREE, and they're replaced.
  function pick(asked, n, { store, S }) {
    if (asked && asked.from === 'free') { if (n !== S.FREE || !asked.snap) return null; putFree(asked.snap, { store, S }); return { result: 'pick', via: asked.via, from: 'free', n }; }
    if (!S.SLOT_IDS.includes(n) || !asked || !asked.snap) return null;
    S.importTo(store, n, asked.snap);
    S.select(store, n);
    return { result: 'pick', via: asked.via, n };
  }
  // The Footworn event an outcome is told as: what happened and how it came, never the game.
  // Free mode's marks add from: 'free' (the hand-off is this site's own: no sibling to keep in step).
  const eventOf = (o) => { const from = o.from === 'free' ? { from: 'free' } : {};
    return o.result === 'pick' ? ['phone-pick', { via: o.via, ...from }] : ['phone-arrive', { result: o.result, via: o.via, ...from }]; };
  // A slot handed over keeps where it came from: { id, at } (the game's id, when it arrived).
  const parse = (v) => { try { const x = JSON.parse(v || 'null'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } };
  function withId(snap, id, at) {
    return { ...snap, 'pharloom.meta': JSON.stringify({ ...parse(snap['pharloom.meta']), handoff: { id, at } }) };
  }
  function handoffOf(snap) {
    const h = parse((snap || {})['pharloom.meta']).handoff;
    return h && typeof h.id === 'string' && /^[0-9a-f]{10}$/.test(h.id) ? { id: h.id, at: Number.isFinite(h.at) ? h.at : null } : {};
  }

  // The rooms of a visited or mapped list that travel (the rest stay behind, as above).
  const kept = (list) => { const c = schema().codecs.visited; return list.filter((x) => c.at.has(x) || c.rooms.has(String(x).toLowerCase())); };

  SS.handoff = { FORMAT, SITE, MARKS, kept, freeKeys, marked, arrive, pick, eventOf, handoffOf, fingerprint: () => schema().print, body, unbody, encode, decode, canDeflate, canInflate,
    toDigits, fromDigits, toB64, fromB64, fromHash, siteFor, linkFor, codeFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.handoff;
})();
