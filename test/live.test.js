/* test/live.test.js — the watcher (js/live.js watch) over a fake source and fake timers: a file
   the game replaces as it saves (missing for a tick or two) doesn't turn the link 'lost'; one
   gone for longer does, is still looked for slowly, and comes back 'live' (and is taken in) when
   it's there again. And fileSource over a fake handle: what each failure of getFile() means. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');

// The watcher listens to the tab coming back (visibilitychange, focus): a stand-in for both.
const heard = { document: {}, window: {} };
for (const k of Object.keys(heard)) {
  globalThis[k] = {
    addEventListener: (type, fn) => { (heard[k][type] = heard[k][type] || new Set()).add(fn); },
    removeEventListener: (type, fn) => { if (heard[k][type]) heard[k][type].delete(fn); },
  };
}
const fire = (k, type) => { for (const fn of heard[k][type] || []) fn(); };

const L = require('../js/live.js');

const flush = () => new Promise((ok) => setImmediate(ok));

/* A source whose file is there or not (present), with a stamp that moves when the game saves
   (save()), and a count of reads. */
function fakeSource() {
  const src = {
    present: true, stamp: { lastModified: 1, size: 10 }, reads: 0, perm: 'granted',
    save() { src.stamp = { lastModified: src.stamp.lastModified + 1, size: 10 }; },
    permission: async () => src.perm,
    request: async () => src.perm,
    async read(since) {
      src.reads++;
      if (!src.present) return { state: 'lost' };
      if (L.sameStamp(src.stamp, since)) return { state: 'live' };
      return { state: 'live', stamp: src.stamp, data: { at: src.stamp.lastModified } };
    },
  };
  return src;
}

// A watcher on fake time: clock() moves the timers and the watcher's now() together.
async function start(t, src) {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  let at = 0;
  const states = [], data = [];
  const w = L.watch({ source: src, since: src.stamp, now: () => at,
    onData: (d) => { data.push(d.at); }, onState: (s) => { states.push(s); } });
  await flush(); await flush();
  const clock = async (ms) => {
    for (let i = 0; i < ms; i += 500) { at += 500; t.mock.timers.tick(500); await flush(); await flush(); }
  };
  t.after(() => w.stop());
  return { w, states, data, clock };
}

test('a file missing for a moment (the game replacing it) stays live and is taken in when back', async (t) => {
  const src = fakeSource();
  const { w, states, data, clock } = await start(t, src);
  assert.deepEqual(states, ['live']);
  src.present = false;
  await clock(6000);                      // three misses, 4 s apart from the first
  assert.equal(w.state, 'live');
  src.present = true; src.save();
  await clock(2000);
  assert.equal(w.state, 'live');
  assert.deepEqual(states, ['live']);
  assert.deepEqual(data, [2]);
  // The misses start counting again from nothing: another short gap stays live too.
  src.present = false;
  await clock(8000);
  src.present = true;
  await clock(4000);
  assert.deepEqual(states, ['live']);
});

test('a file missing for ~10 s is lost, still looked for slowly, and live again when back', async (t) => {
  const src = fakeSource();
  const { w, states, data, clock } = await start(t, src);
  src.present = false;
  await clock(10000);                     // five misses, from 2 s to 10 s: 8 s apart
  assert.equal(w.state, 'live');
  await clock(2000);                      // the sixth, 10 s after the first
  assert.equal(w.state, 'lost');
  assert.deepEqual(states, ['live', 'lost']);
  // While lost it checks every SLOW, not every 2 s.
  const before = src.reads;
  await clock(L.SLOW * 2);
  assert.equal(src.reads - before, 2);
  assert.equal(w.state, 'lost');
  // Back (the game saved it again): live at the next slow check, and the new save is taken in.
  src.present = true; src.save();
  await clock(L.SLOW);
  assert.equal(w.state, 'live');
  assert.deepEqual(states, ['live', 'lost', 'live']);
  assert.deepEqual(data, [2]);
  // And it watches every 2 s again.
  const live = src.reads;
  await clock(L.MS * 3);
  assert.equal(src.reads - live, 3);
});

test('while lost, coming back to the tab looks for the file at once', async (t) => {
  const src = fakeSource();
  const { w, states, clock } = await start(t, src);
  src.present = false;
  await clock(12000);
  assert.equal(w.state, 'lost');
  src.present = true;
  fire('window', 'focus');
  await flush(); await flush();
  assert.equal(w.state, 'live');
  assert.deepEqual(states, ['live', 'lost', 'live']);
});

test('no permission pauses at once and stopping stops reading', async (t) => {
  const src = fakeSource();
  const { w, states, clock } = await start(t, src);
  src.perm = 'denied';
  src.read = async () => { src.reads++; return { state: 'paused' }; };
  await clock(2000);
  assert.equal(w.state, 'paused');
  const reads = src.reads;
  await clock(30000);
  assert.equal(src.reads, reads);
  assert.deepEqual(states, ['live', 'paused']);
  w.stop();
  fire('document', 'visibilitychange');
  await clock(30000);
  assert.equal(src.reads, reads);
});

test('a file the browser refuses with the permission granted is blocked, with no going back and forth', async (t) => {
  const src = fakeSource(), read = src.read;
  src.read = async () => { src.reads++; return { state: 'blocked' }; };
  const { w, states, data, clock } = await start(t, src);
  assert.deepEqual(states, ['live', 'blocked']);
  const reads = src.reads;
  await clock(30000);
  assert.equal(src.reads, reads);          // not read every 2 s
  for (let i = 0; i < 3; i++) { fire('window', 'focus'); await flush(); await flush(); }
  assert.equal(src.reads, reads + 3);      // looked at on coming back, and nothing is said again
  assert.deepEqual(states, ['live', 'blocked']);
  src.read = read; src.save();
  fire('window', 'focus'); await flush(); await flush();
  assert.equal(w.state, 'live');
  assert.deepEqual(data, [2]);
});

test('fileSource: a missing file is lost, no permission paused, anything else tried again', async () => {
  const handle = (getFile, perm = 'prompt') => ({ name: 'user1.dat', getFile, queryPermission: async () => perm });
  const err = (name) => async () => { const e = new Error(name); e.name = name; throw e; };
  const parse = (bytes) => ({ n: bytes.length });
  assert.deepEqual(await L.fileSource(handle(err('NotFoundError')), parse).read(null), { state: 'lost' });
  assert.deepEqual(await L.fileSource(handle(err('NotAllowedError')), parse).read(null), { state: 'paused' });
  assert.deepEqual(await L.fileSource(handle(err('NotReadableError')), parse).read(null), { state: 'live' });
  // Refused with the permission granted (Chrome 159, a file in ~/Library): asking again wouldn't help.
  assert.deepEqual(await L.fileSource(handle(err('SecurityError'), 'granted'), parse).read(null), { state: 'blocked' });
  assert.deepEqual(await L.fileSource(handle(err('NotAllowedError'), 'granted'), parse).read(null), { state: 'blocked' });
  const file = { lastModified: 5, size: 3, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer };
  const src = L.fileSource(handle(async () => file), parse);
  assert.deepEqual(await src.read(null), { state: 'live', stamp: { lastModified: 5, size: 3 }, data: { n: 3 } });
  assert.deepEqual(await src.read({ lastModified: 5, size: 3 }), { state: 'live' });
});
