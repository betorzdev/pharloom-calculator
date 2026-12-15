/* test/handoff.test.js: a slot's game to a phone in one QR code (js/handoff.js): the game comes
   back as the slot had it, the text forms round-trip, a code from other data or broken says so,
   the phone puts the game where it belongs, and each way it ends is told to Footworn with what
   happened and how it came, never the game. Over the author's real saves too, when they're on
   this machine (read only; skipped elsewhere, as in CI). */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const F = require('../js/savefile.js');
const S = require('../js/saves.js');
const H = require('../js/handoff.js');
const CO = require('../js/collectibles.js');
const SP = require('../js/spots.js');
const RQ = require('../js/requires.js');
const MAP = require('../js/map.js');
const QU = require('../js/quests.js');
const RB = require('../js/reelbugs.js');

const ID = [0xde, 0xad, 0xbe, 0xef, 2];
const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
// What the phone must show: the slot's game as gameOf reads it, with the rooms the site reads (H.kept).
const expected = (snap) => { const g = F.gameOf(snap); return { ...g, visited: H.kept(g.visited), mapped: H.kept(g.mapped) }; };
const every = (list, step) => list.filter((_, i) => i % step === 0);

// A game with something in every list, and things the data doesn't have: no save needed.
function fixture() {
  const rooms = Object.keys(MAP.ROOMS);
  const g = {
    ...structuredClone(F.EMPTY),
    tools: every(Object.keys(CO.TOOLS), 2), gaveBack: ['curveclaw'], crests: ['hunter', 'reaper'], skills: ['silkspear'], arts: ['swift-step', 'needolin'],
    journal: Object.fromEntries(every(Object.keys(CO.JOURNAL), 3).map((id, i) => [id, i * 37 % 500])),
    masks: 3, spools: 4, hearts: 1, needle: 2, kit: 1, pouch: 2, rosaries: 1234, shards: 56, act: 2, bench: 'Belltown', area: 'BELLHART',
    pieces: every(CO.PIECES.map((_, i) => i), 3), wishes: every(CO.WISHES.map((_, i) => i), 4), extras: every(SP.EXTRAS.map((_, i) => i), 5),
    tasks: every(SP.TASKS.map((_, i) => i), 6), needs: every(RQ.CHECKS.map((_, i) => i), 2),
    quests: every(Object.keys(QU.CHAIN), 3),
    visited: [...every(rooms, 4), 'Abandoned_town', 'Memory_Red'].sort(), mapped: every(rooms, 8), mappedRead: true,
    maps: F.MAP_AREAS.slice(0, 5), lit: F.LIGHTS.slice(0, 3), peopleHere: Object.fromEntries(F.HERE_KEYS.slice(0, 6).map((k, i) => [k, i % 2 === 0])),
    purse: { 'beast-shard': 2 }, mapVars: { CurrentCrestID: 'Reaper' },
    reelGiven: every(RB.BUGS.map((b) => b.id), 3), reelOnce: every(RB.ONCE.map((o) => o[0]), 2), reelRead: true,
  };
  const m = { version: '1.0.30000', time: 4321.5, completion: 37, rosaries: 1234, shards: 56, steel: true, dead: false, saved: 1764500000000 };
  return F.snapOf(g, m);
}

test('a game made up of every list comes back as the slot had it', async () => {
  const snap = fixture();
  const bytes = await H.encode(snap, ID);
  const d = await H.decode(bytes);
  assert.strictEqual(d.ok, true);
  assert.strictEqual(d.id, 'deadbeef02');
  assert.deepStrictEqual(F.gameOf(d.snap), expected(snap));
  assert.deepStrictEqual(F.metaOf(d.snap), F.metaOf(snap));
  // The room the Map has under another case travels; the memory nothing reads stays behind.
  assert.ok(F.gameOf(d.snap).visited.includes('Abandoned_town'));
  assert.ok(!F.gameOf(d.snap).visited.includes('Memory_Red'));
});

test('the bytes go as digits and as base64url and come back the same', () => {
  for (let n = 1; n <= 30; n++) {
    const b = Uint8Array.from({ length: n }, (_, i) => (i * 97 + n * 13) & 255);
    if (n === 7) b.fill(255);
    assert.deepStrictEqual(H.fromDigits(H.toDigits(b)), b, `digits, ${n} bytes`);
    assert.deepStrictEqual(H.fromB64(H.toB64(b)), b, `base64url, ${n} bytes`);
    assert.strictEqual(H.toB64(b), Buffer.from(b).toString('base64url'));
  }
  assert.strictEqual(H.fromDigits('12a'), null);
  assert.strictEqual(H.fromDigits('99999999999999999999'), null, 'a chunk past its bytes');
  assert.strictEqual(H.fromB64('a'), null);
});

test('the address: the code and the link lead to the site online, the game in the hash', async () => {
  const bytes = await H.encode(fixture(), ID);
  const code = H.codeFor('en', bytes);
  assert.strictEqual(code.prefix, 'https://pharloomcalculator.com/#n=');
  assert.strictEqual(H.codeFor('es', bytes).prefix, 'https://pharloomcalculator.com/es/#n=');
  assert.match(code.digits, /^\d+$/);
  const link = H.linkFor('es', bytes);
  assert.ok(link.startsWith('https://pharloomcalculator.com/es/#g='));
  assert.deepStrictEqual(H.fromHash('#n=' + code.digits), { via: 'qr', bytes });
  assert.deepStrictEqual(H.fromHash(new URL(link).hash), { via: 'link', bytes });
  assert.strictEqual(H.fromHash('#view=map'), null);
  assert.strictEqual(H.fromHash(''), null);
  assert.deepStrictEqual(H.fromHash('#n=12a'), { via: 'qr', bytes: null });
});

test('a code from other data, broken, or too short says why', async () => {
  const bytes = await H.encode(fixture(), ID);
  const other = bytes.slice(); other[2] ^= 1;
  assert.deepStrictEqual(await H.decode(other), { ok: false, why: 'stale' });
  const format = bytes.slice(); format[0] = 9;
  assert.deepStrictEqual(await H.decode(format), { ok: false, why: 'stale' });
  const broken = bytes.slice(0, 40);
  assert.deepStrictEqual(await H.decode(broken), { ok: false, why: 'bad' });
  assert.deepStrictEqual(await H.decode(bytes.slice(0, 5)), { ok: false, why: 'bad' });
});

// js/app.js's track(), lifted out and run with a stub Footworn, as the page runs it.
function trackOf() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  const m = /function track\(name, props\) \{([\s\S]*?)\n  \}/.exec(src);
  assert.ok(m, 'js/app.js has track');
  const sent = [];
  const window = { footworn: { event: (name, props) => sent.push({ name, props }) } };
  const track = new Function('window', 'footworn', 'progressProps', `return function track(name, props) {${m[1]}\n};`)(window, window.footworn, () => null);
  return { track, sent };
}

test('the phone: an empty profile, the same game again, four full and the pick, each told to Footworn', async () => {
  const snap = fixture();
  const qr = H.fromHash('#n=' + H.toDigits(await H.encode(snap, ID)));
  const store = memory();
  const { track, sent } = trackOf();
  const tell = (o) => { const [name, props] = H.eventOf(o); track(name, props); };

  const first = await H.arrive(qr, { store, S, now: 1 });
  assert.deepStrictEqual(first, { result: 'ok', via: 'qr', n: 1 });
  tell(first);
  assert.strictEqual(S.read(store).active, 1);
  assert.deepStrictEqual(H.handoffOf(S.snapshot(store)), { id: 'deadbeef02', at: 1 });

  const again = await H.arrive(qr, { store, S, now: 2 });
  assert.deepStrictEqual(again, { result: 'same', via: 'qr', n: 1 });
  tell(again);
  assert.deepStrictEqual(Object.keys(S.read(store).slots).filter((k) => k !== '0'), [], 'still one profile');

  // Three other games in 2 to 4 (another computer's), then a new one from a third: all four full.
  for (const n of [2, 3, 4]) S.importTo(store, n, F.snapOf(F.gameOf(snap), { ...F.metaOf(snap), handoff: { id: 'aaaaaaaaa' + n, at: 0 } }));
  const link = H.fromHash('#g=' + H.toB64(await H.encode(snap, [1, 1, 1, 1, 1])));
  const full = await H.arrive(link, { store, S, now: 3 });
  assert.strictEqual(full.result, 'ask');
  assert.strictEqual(full.via, 'link');
  tell(full);
  const picked = H.pick(full, 3, { store, S });
  assert.deepStrictEqual(picked, { result: 'pick', via: 'link', n: 3 });
  tell(picked);
  assert.strictEqual(S.read(store).active, 3);
  assert.strictEqual(H.handoffOf(S.snapshot(store)).id, '0101010101');

  const other = qr.bytes.slice(); other[3] ^= 1;
  const stale = await H.arrive({ via: 'qr', bytes: other }, { store, S });
  tell(stale);
  const bad = await H.arrive({ via: 'link', bytes: null }, { store, S });
  tell(bad);
  const broken = await H.arrive({ via: 'qr', bytes: qr.bytes.slice(0, 30) }, { store, S });
  tell(broken);

  assert.deepStrictEqual(sent, [
    { name: 'phone-arrive', props: { result: 'ok', via: 'qr' } },
    { name: 'phone-arrive', props: { result: 'same', via: 'qr' } },
    { name: 'phone-arrive', props: { result: 'ask', via: 'link' } },
    { name: 'phone-pick', props: { via: 'link' } },
    { name: 'phone-arrive', props: { result: 'stale', via: 'qr' } },
    { name: 'phone-arrive', props: { result: 'bad', via: 'link' } },
    { name: 'phone-arrive', props: { result: 'bad', via: 'qr' } },
  ]);
});

/* Free mode's marks (slot 0 in the id): to the phone's Free mode, replacing its marks, asked first
   when it has its own. Its keys as js/app-saves.js setFreeGame writes them; NEW is its New Game. */
const NEW = { ...F.gameOf({}), tools: [], crests: ['hunter'], skills: [], arts: [], needle: 0, kit: 0, pouch: 0, masks: 0, spools: 0, hearts: 0, build: { hunterStage: 1 } };
const freeOf = (g) => ({
  'pharloom.owned': JSON.stringify({ tools: g.tools, crests: g.crests, skills: g.skills, arts: g.arts }),
  'pharloom.progress': JSON.stringify({ needle: g.needle, kit: g.kit, pouch: g.pouch, masks: g.masks, spools: g.spools, hearts: g.hearts, build: g.build,
    everbloom: !!g.everbloom, pieces: g.pieces.map((i) => F.pieceKey(CO.PIECES[i])), purse: {}, items: {} }),
});
test("Free mode's marks: to the phone's Free mode, asked first when it has its own, told as from: 'free'", async () => {
  const marks = freeOf({ ...NEW, tools: every(Object.keys(CO.TOOLS), 2), crests: ['hunter', 'reaper'], needle: 2, masks: 3, pieces: every(CO.PIECES.map((_, i) => i), 3) });
  assert.strictEqual(H.marked({}, NEW), false, 'never marked');
  assert.strictEqual(H.marked(freeOf(NEW), NEW), false, 'a New Game written');
  assert.strictEqual(H.marked({ ...marks, 'pharloom.build': 'v=1' }, NEW), true);
  assert.deepStrictEqual(Object.keys(H.freeKeys({ ...marks, 'pharloom.build': 'v=1', 'pharloom.run': '{}' })).sort(), ['pharloom.owned', 'pharloom.progress']);

  const bytes = await H.encode(marks, [0xde, 0xad, 0xbe, 0xef, 0]);
  assert.ok(bytes.length < 300, `a Free mode code stays small (${bytes.length} bytes)`);
  const qr = H.fromHash('#n=' + H.toDigits(bytes));
  const { track, sent } = trackOf();
  const tell = (o) => { const [name, props] = H.eventOf(o); track(name, props); };

  // A phone that never marked anything: straight in.
  const store = memory();
  const first = await H.arrive(qr, { store, S, blank: NEW });
  assert.deepStrictEqual(first, { result: 'ok', via: 'qr', from: 'free', n: 0 });
  tell(first);
  assert.strictEqual(S.read(store).active, 0);
  assert.deepStrictEqual(F.gameOf(S.snapshot(store)), F.gameOf(marks));
  assert.strictEqual(store.getItem('pharloom.meta'), null, 'Free mode carries no profile');
  const again = await H.arrive(qr, { store, S, blank: NEW });
  assert.deepStrictEqual(again, { result: 'same', via: 'qr', from: 'free', n: 0 });
  tell(again);

  // A phone in profile 2, its Free mode with marks of its own (and a build to try): asked; the profiles untouched.
  const phone = memory();
  const own = F.snapOf(F.gameOf(fixture()), F.metaOf(fixture()));
  S.importTo(phone, 2, own);
  S.select(phone, 2);
  S.select(phone, 0);
  for (const [k, v] of Object.entries({ ...freeOf({ ...NEW, tools: ['straight-pin'] }), 'pharloom.build': 'v=1&crest=reaper' })) phone.setItem(k, v);
  S.select(phone, 2);
  const link = H.fromHash('#g=' + H.toB64(bytes));
  const asked = await H.arrive(link, { store: phone, S, blank: NEW });
  assert.strictEqual(asked.result, 'ask');
  assert.strictEqual(asked.from, 'free');
  tell(asked);
  assert.strictEqual(S.read(phone).active, 2, 'nothing changed before the answer');
  assert.strictEqual(H.pick(asked, 1, { store: phone, S }), null, 'Free mode\'s marks never go into a profile');
  const picked = H.pick(asked, 0, { store: phone, S });
  assert.deepStrictEqual(picked, { result: 'pick', via: 'link', from: 'free', n: 0 });
  tell(picked);
  assert.strictEqual(S.read(phone).active, 0);
  assert.deepStrictEqual(F.gameOf(S.snapshot(phone)), F.gameOf(marks));
  assert.strictEqual(phone.getItem('pharloom.build'), 'v=1&crest=reaper', 'the build to try stays');
  assert.deepStrictEqual(F.gameOf(S.list(phone).find((x) => x.n === 2).snap), F.gameOf(own), 'profile 2 untouched');

  assert.deepStrictEqual(sent, [
    { name: 'phone-arrive', props: { result: 'ok', via: 'qr', from: 'free' } },
    { name: 'phone-arrive', props: { result: 'same', via: 'qr', from: 'free' } },
    { name: 'phone-arrive', props: { result: 'ask', via: 'link', from: 'free' } },
    { name: 'phone-pick', props: { via: 'link', from: 'free' } },
  ]);
});

test("a browser that can't inflate says so, and Footworn hears 'old'", async () => {
  const bytes = await H.encode(fixture(), ID);
  const keep = globalThis.DecompressionStream;
  globalThis.DecompressionStream = undefined;
  try {
    const o = await H.arrive({ via: 'qr', bytes }, { store: memory(), S });
    assert.deepStrictEqual(o, { result: 'old', via: 'qr' });
    assert.deepStrictEqual(H.eventOf(o), ['phone-arrive', { result: 'old', via: 'qr' }]);
  } finally { globalThis.DecompressionStream = keep; }
});

// The author's saves (tools/check-pack.js's folder), when this machine has them.
const SAVES = path.join(require('os').homedir(), '.config/unity3d/Team Cherry/Hollow Knight Silksong/1049278056');
const SAVE = /^(user\d+(_[\d.]+)?|(NODEL)?restoreData\d+)\.dat$/;
function saves(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...saves(p));
    else if (SAVE.test(e.name)) out.push(p);
  }
  return out;
}
test('every real save comes back as the slot had it, in one QR code', { skip: !fs.existsSync(SAVES) && 'no saves on this machine' }, async () => {
  let n = 0, most = 0;
  for (const file of saves(SAVES)) {
    const r = F.read(new Uint8Array(fs.readFileSync(file)));
    if (!r.ok) continue;
    const snap = F.toSnapshot(r.pd, r.sd, fs.statSync(file).mtimeMs);
    const bytes = await H.encode(snap, ID);
    const d = await H.decode(H.fromDigits(H.toDigits(bytes)));
    assert.strictEqual(d.ok, true, file);
    assert.deepStrictEqual(F.gameOf(d.snap), expected(snap), file);
    assert.deepStrictEqual(F.metaOf(d.snap), F.metaOf(snap), file);
    most = Math.max(most, bytes.length);
    n++;
  }
  assert.ok(n > 0);
  // A QR code of version 40 at the lowest correction holds 2,953 bytes; ours stay well under it.
  assert.ok(most < 2000, `the largest game is ${most} bytes`);
});
