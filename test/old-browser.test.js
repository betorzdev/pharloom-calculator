/* test/old-browser.test.js: a browser without structuredClone (Chrome for Android before 98, an
   app's old webview). Footworn caught it in Dec 2026: gameOf threw and the page drew nothing.
   Here the global is taken away before js/savefile.js loads, so its fallback copy is the one used. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
delete globalThis.structuredClone;
const F = require('../js/savefile.js');

test('with no structuredClone, gameOf still reads a game and gives each caller its own copy', () => {
  const snap = F.toSnapshot({});
  const a = F.gameOf(snap), b = F.gameOf(snap);
  assert.deepEqual(a, b);
  a.tools.push('x');
  a.sentinel.y = 1;
  assert.deepEqual(F.gameOf(snap), b, 'a change to one copy reaches no other');
});

test('the fallback copy keeps what JSON would lose', () => {
  const v = { a: [1, { b: Infinity, c: undefined }], d: null, e: 'x' };
  const c = F.clone(v);
  assert.notStrictEqual(c.a[1], v.a[1]);
  assert.strictEqual(c.a[1].b, Infinity);
  assert.ok('c' in c.a[1]);
  assert.deepEqual(c, v);
});
