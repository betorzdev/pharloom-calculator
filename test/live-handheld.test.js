/* test/live-handheld.test.js: following the game's save file is never offered on phones and
   tablets (their imported copy never changes), and stays as it was on desktop Chromium. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');

function canLiveWith(ua, touch = 0) {
  const keep = { window: globalThis.window, navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator') };
  const win = { showOpenFilePicker() {}, indexedDB: {} }; win.top = win;
  globalThis.window = win;
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: ua, maxTouchPoints: touch }, configurable: true });
  delete require.cache[require.resolve('../js/live.js')];
  delete globalThis.SS;
  try { require('../js/live.js'); return globalThis.SS.live.canLive(); } finally {
    globalThis.window = keep.window;
    if (keep.navigator) Object.defineProperty(globalThis, 'navigator', keep.navigator); else delete globalThis.navigator;
    delete globalThis.SS;
  }
}

const WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0 Safari/537.36';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36';

test('desktop Chromium on Windows and macOS can follow', () => {
  assert.strictEqual(canLiveWith(WIN), true);
  assert.strictEqual(canLiveWith(MAC, 0), true);
});

test('phones and tablets never follow, an iPad posing as a Mac included', () => {
  assert.strictEqual(canLiveWith(ANDROID, 5), false);
  assert.strictEqual(canLiveWith(MAC, 5), false);
});
