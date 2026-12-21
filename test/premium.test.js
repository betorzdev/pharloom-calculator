/* test/premium.test.js: the paid extras' rules (js/premium.js): the master switch off by default,
   the free tries, Free mode's marks counted against the cap, and the key with Polar's License Key
   API answering as its documentation says (mocked: no request leaves the test). */
'use strict';
const test = require('node:test');
const assert = require('node:assert');

globalThis.SS = globalThis.SS || {};
const P = require('../js/premium.js');

const ON = { ...P.CONFIG, premium: true };
const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };

test('the master switch is off: nothing is locked, nothing counted', () => {
  assert.equal(P.CONFIG.premium, false, 'keep it off until Team Cherry answers');
  const st = { ...P.read(null), benches: 99, qr: true };
  for (const what of ['live', 'qr', 'marks']) assert.equal(P.can(what, st), true);
  assert.equal(P.trial('live', st), 0);
  assert.equal(P.canMark(0, 5000, st), true);
});

const BLANK = { benches: 0, qr: false, key: '', keyId: '', act: '', status: '', at: 0 };
const NOW = Date.UTC(2026, 11, 21);
const KEYED = { key: 'KEY', keyId: 'lk-1', act: 'act-1', status: 'granted', at: NOW };

test('the state lives in pharloom.premium and again in IndexedDB, read as the most of both', async () => {
  const s = memory();
  assert.equal(P.KEY, 'pharloom.premium');
  assert.deepEqual(P.read(s), BLANK);
  s.setItem(P.KEY, '{not json');
  assert.deepEqual(P.read(s), BLANK);
  // IndexedDB's copy (js/live.js premium), here a map.
  const idb = new Map();
  globalThis.SS.live = { premium: { get: async (k) => idb.get(k) || null, put: async (k, v) => { idb.set(k, v); return true; } } };
  try {
    await P.write(s, { benches: 3, qr: true });
    assert.deepEqual(JSON.parse(s.getItem(P.KEY)), { ...BLANK, benches: 3, qr: true });
    assert.deepEqual(idb.get('state'), { ...BLANK, benches: 3, qr: true });
    // localStorage cleared (the page's own copy too, as on a new visit): IndexedDB gives the tries back as used.
    s.m.clear();
    await P.write(s, BLANK);
    idb.set('state', { ...BLANK, benches: 7, qr: true });
    s.m.clear();
    assert.deepEqual(await P.load(s), { ...BLANK, benches: 7, qr: true });
    assert.deepEqual(JSON.parse(s.getItem(P.KEY)), { ...BLANK, benches: 7, qr: true }, 'and both copies hold it again');
    // The other way round: IndexedDB cleared, localStorage keeps them.
    idb.clear();
    assert.deepEqual(await P.load(s), { ...BLANK, benches: 7, qr: true });
  } finally { delete globalThis.SS.live; await P.write(null, BLANK); }
  // The tries only grow; the key is the copy checked last.
  assert.deepEqual(P.merge({ benches: 9, qr: false, ...KEYED, at: 5 }, { benches: 2, qr: true, key: 'OLD', act: 'a0', status: 'granted', at: 4 }),
    { benches: 9, qr: true, ...KEYED, at: 5 });
  // A storage that throws (file:// can) breaks nothing: the page keeps its own copy.
  const bad = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  await P.write(bad, { benches: 2 });
  assert.equal(P.read(bad).benches, 2);
  await P.write(null, BLANK);
});

test('a key is what Polar answered, confirmed online within the grace; never a plain flag', () => {
  assert.equal(P.unlocked({ ...BLANK, key: 'K', act: 'A' }, NOW), false, 'no status, no check');
  assert.equal(P.unlocked({ ...BLANK, unlocked: true, premium: true }, NOW), false);
  assert.equal(P.unlocked(KEYED, NOW), true);
  assert.equal(P.unlocked(KEYED, NOW + P.CONFIG.grace), true);
  assert.equal(P.unlocked(KEYED, NOW + P.CONFIG.grace + 1), false, 'offline past the grace: it waits for a check');
  assert.equal(P.unlocked({ ...KEYED, at: NOW + 3 * 24 * 3600 * 1000 }, NOW), false, 'a check dated in the future');
  assert.equal(P.unlocked({ ...KEYED, status: 'gone' }, NOW), false);
  assert.equal(P.due(KEYED, NOW + P.CONFIG.recheck + 1), true);
  assert.equal(P.due(KEYED, NOW + 1000), false);
  assert.equal(P.due({ ...KEYED, at: NOW + 3 * 24 * 3600 * 1000 }, NOW), true);
  assert.deepEqual(P.checked(KEYED, 'gone', NOW + 9), { ...BLANK, status: 'gone', at: NOW + 9 });
  assert.deepEqual(P.checked(KEYED, 'ok', NOW + 9), { ...BLANK, ...KEYED, at: NOW + 9 });
  assert.deepEqual(P.checked(KEYED, 'offline', NOW + 9), { ...BLANK, ...KEYED });
  assert.deepEqual(P.granted({ ...BLANK, benches: 10 }, { key: 'K', keyId: 'i', act: 'a' }, NOW), { ...BLANK, benches: 10, key: 'K', keyId: 'i', act: 'a', status: 'granted', at: NOW });
});

test('following is free for the first ten saves, the QR code for the first one', () => {
  const st = P.read(null);
  assert.equal(P.can('live', st, ON), true);
  assert.equal(P.trial('live', st, ON), 10);
  assert.equal(P.trial('live', { ...st, benches: 9 }, ON), 1);
  assert.equal(P.can('live', { ...st, benches: 10 }, ON), false);
  assert.equal(P.trial('live', { ...st, benches: 10 }, ON), 0);
  assert.equal(P.can('qr', st, ON), true);
  assert.equal(P.trial('qr', st, ON), 1);
  assert.equal(P.can('qr', { ...st, qr: true }, ON), false);
  // A key opens all three, and no try is said any more.
  const paid = { ...st, benches: 10, qr: true, ...KEYED, at: Date.now() };
  for (const what of ['live', 'qr', 'marks']) assert.equal(P.can(what, paid, ON), true);
  assert.equal(P.trial('live', paid, ON), 0);
});

test('Free mode\'s marks: counted beyond a New Game, refused only when adding past the cap', () => {
  const base = {
    'pharloom.owned': JSON.stringify({ tools: [], crests: ['hunter'], skills: [], arts: [] }),
    'pharloom.progress': JSON.stringify({ needle: 0, kit: 0, pouch: 0, masks: 0, spools: 0, hearts: 0, build: { hunterStage: 1 }, everbloom: false,
      pieces: [], purse: {}, silkeaters: 0, rosaries: 0, shards: 0, farsight: false, hasJournal: false, items: {}, extras: [], reelGiven: [],
      act: 1, quests: [], wishes: [], bellshrines: [], lastJudge: false, endings: [], caravan: 0 }),
    'pharloom.journal': '{}',
  };
  assert.equal(P.countMarks(base, base), 0);
  assert.equal(P.countMarks(null, base), 0);
  const snap = {
    // two Tools and a Crest (the Hunter's is the New Game's)
    'pharloom.owned': JSON.stringify({ tools: ['straight-pin', 'compass'], crests: ['hunter', 'reaper'], skills: [], arts: [] }),
    // the Needle at 2 (two levels), the Hunter evolved once, the Everbloom, three pieces, rosaries typed in, a held count, Act 2
    'pharloom.progress': JSON.stringify({ needle: 2, kit: 0, pouch: 0, masks: 0, spools: 0, hearts: 0, build: { hunterStage: 2 }, everbloom: true,
      pieces: ['a', 'b', 'c'], purse: {}, silkeaters: 0, rosaries: 950, shards: 0, farsight: false, hasJournal: false, items: { 'simple-key': 2 }, extras: [], reelGiven: [],
      act: 2, quests: [], wishes: [], bellshrines: [], lastJudge: false, endings: [], caravan: 0 }),
    // two entries: one encountered (0 kills), one complete
    'pharloom.journal': JSON.stringify({ MOSSBONE_CRAWLER: 0, SKARRSINGER: 12 }),
  };
  assert.equal(P.countMarks(snap, base), 3 + 2 + 1 + 1 + 3 + 1 + 1 + 1 + 2);
  assert.equal(P.marksLeft(80, ON), 20);
  const st = P.read(null);
  assert.equal(P.canMark(99, 100, st, ON), true, 'up to the cap');
  assert.equal(P.canMark(100, 101, st, ON), false, 'past it, refused');
  assert.equal(P.canMark(150, 149, st, ON), true, 'unmarking always allowed, even past the cap');
  assert.equal(P.canMark(150, 150, st, ON), true, 'a change that adds nothing');
  assert.equal(P.canMark(100, 101, { ...st, ...KEYED, at: Date.now() }, ON), true, 'with a key, no cap');
});

/* A fetch that answers as Polar does, and keeps what was asked. */
function polar(status, body, seen = []) {
  return async (url, init) => {
    seen.push({ url, body: JSON.parse(init.body), init });
    if (status === 'down') throw new TypeError('Failed to fetch');
    return { status, json: async () => { if (body === undefined) throw new Error('no body'); return body; } };
  };
}

test('a key activates with Polar\'s customer-portal API, no secret sent', async () => {
  const seen = [];
  const r = await P.activate(polar(200, { id: 'act-1', license_key_id: 'lk-9', license_key: { id: 'lk-9', status: 'granted', benefit_id: 'b-1' } }, seen), '  KEY-123  ', 'Linux', ON);
  assert.deepEqual(r, { result: 'ok', key: 'KEY-123', keyId: 'lk-9', act: 'act-1', status: 'granted' });
  assert.equal(seen[0].url, 'https://api.polar.sh/v1/customer-portal/license-keys/activate');
  assert.deepEqual(seen[0].body, { key: 'KEY-123', organization_id: ON.polar.organization, label: 'Linux' });
  assert.equal(seen[0].init.method, 'POST');
  assert.ok(!('Authorization' in seen[0].init.headers), 'the public API needs no token');
});

test('a key that doesn\'t activate says why', async () => {
  assert.deepEqual(await P.activate(polar(404, { detail: 'License key not found' }), 'X', 'l', ON), { result: 'bad' });
  assert.deepEqual(await P.activate(polar(422, { detail: [] }), 'X', 'l', ON), { result: 'bad' });
  assert.deepEqual(await P.activate(polar(403, { error: 'NotPermitted', detail: 'License key activation limit already reached' }), 'X', 'l', ON), { result: 'limit' });
  assert.deepEqual(await P.activate(polar(403, { error: 'NotPermitted', detail: 'License key is revoked' }), 'X', 'l', ON), { result: 'revoked' });
  assert.deepEqual(await P.activate(polar('down'), 'X', 'l', ON), { result: 'offline' });
  assert.deepEqual(await P.activate(polar(500, undefined), 'X', 'l', ON), { result: 'offline' });
  assert.deepEqual(await P.activate(polar(429, {}), 'X', 'l', ON), { result: 'offline' });
  assert.deepEqual(await P.activate(polar(200, {}), '   ', 'l', ON), { result: 'empty' });
  // A key of another product (its benefit), when the benefit is set.
  const one = { ...ON, polar: { ...ON.polar, benefit: 'b-1' } };
  assert.deepEqual(await P.activate(polar(200, { id: 'a', license_key: { status: 'granted', benefit_id: 'b-2' } }), 'X', 'l', one), { result: 'bad' });
});

test('a kept key is validated now and then; a clear «gone» locks it', async () => {
  const st = { ...BLANK, benches: 10, qr: true, ...KEYED };
  const seen = [];
  assert.equal(await P.validate(polar(200, { status: 'granted', activation: { id: 'act-1' } }, seen), st, ON), 'ok');
  assert.deepEqual(seen[0].body, { key: 'KEY', organization_id: ON.polar.organization, activation_id: 'act-1' });
  assert.ok(seen[0].url.endsWith('/validate'));
  assert.equal(await P.validate(polar(200, { status: 'revoked' }), st, ON), 'gone');
  assert.equal(await P.validate(polar(200, { status: 'granted', activation: { id: 'act-2' } }), st, ON), 'gone', 'another browser\'s activation');
  assert.equal(await P.validate(polar(404, { error: 'ResourceNotFound' }), st, ON), 'gone');
  assert.equal(await P.validate(polar('down'), st, ON), 'offline');
  assert.equal(await P.validate(polar(503, undefined), st, ON), 'offline');
  assert.equal(await P.deactivate(polar(204, undefined), st, ON), 'ok');
  assert.equal(await P.deactivate(polar('down'), st, ON), 'offline');
});

test('no address, flag or stored value turns the switch on', () => {
  assert.ok(Object.isFrozen(P.CONFIG) && Object.isFrozen(P.CONFIG.polar));
  const src = require('fs').readFileSync(require('path').join(__dirname, '../js/premium.js'), 'utf8');
  assert.ok(!/location|URLSearchParams|sessionStorage/.test(src), 'premium.js reads no address nor session');
  for (const f of ['js/app-premium.js', 'js/app-saves.js', 'js/app-handoff.js']) {
    const code = require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8');
    assert.ok(!/CONFIG\.premium\s*=|premium:\s*true/.test(code), `${f} doesn't set the switch`);
  }
});

test('the price in each language', () => {
  assert.equal(P.price('es-ES').replace(/\s/g, ' '), '3,99 €');
  assert.equal(P.price('en-GB'), '€3.99');
});

test('the free tries are used one by one, and not past their end', async () => {
  const s = memory();
  await P.write(s, BLANK);
  for (let i = 0; i < 12; i++) P.useBench(s, ON);
  assert.equal(P.read(s).benches, 10);
  assert.equal(P.can('live', P.read(s), ON), false);
  P.useQr(s, ON);
  assert.equal(P.read(s).qr, true);
  // With the switch off nothing is counted.
  await P.write(s, BLANK);
  P.useBench(s); P.useQr(s);
  assert.deepEqual(P.read(s), BLANK);
  await P.write(null, BLANK);
});
