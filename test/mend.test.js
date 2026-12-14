/* test/mend.test.js: a screen that throws has the page's files downloaded again past the cache and
   the page reloaded, once a session (js/app.js mend): the cure for an old script next to a new one. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8');
const code = /const MENDED = [\s\S]*?\n  async function mend\(\) \{[\s\S]*?\n  \}\n/.exec(src)[0];

// mend() in a page of its own: what it fetched and how many times it reloaded.
function page({ protocol = 'https:', storage = true, ok = () => true } = {}) {
  const kept = {}, log = { fetched: [], modes: new Set(), reloads: 0 };
  const origin = 'https://site.test';
  const document = { querySelectorAll: () => [{ src: origin + '/js/a.js' }, { src: 'https://elsewhere.test/footworn.js' }, { href: origin + '/css/app.css' }] };
  const location = { protocol, origin, reload: () => { log.reloads++; } };
  const sessionStorage = storage ? { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }
    : { getItem() { throw new Error('no storage'); }, setItem() { throw new Error('no storage'); } };
  const fetch = async (u, o) => { log.fetched.push(u); log.modes.add(o.cache); return { ok: ok(u), blob: async () => null }; };
  return { log, mend: new Function('document', 'location', 'sessionStorage', 'fetch', code + 'return mend;')(document, location, sessionStorage, fetch) };
}

test('a painter that throws mends the page', () => {
  assert.match(/function safely\([\s\S]*?\n  \}\n/.exec(src)[0], /catch \(e\) \{[\s\S]*mend\(\);/);
});

test('it downloads the site\'s own files past the cache and reloads, once a session', async () => {
  const { log, mend } = page();
  await Promise.all([mend(), mend()]);
  await mend();
  assert.deepEqual(log.fetched, ['https://site.test/js/a.js', 'https://site.test/css/app.css']);
  assert.deepEqual([...log.modes], ['reload']);
  assert.equal(log.reloads, 1);
});

test('it leaves the page alone over file://, with no storage, or if a file doesn\'t come', async () => {
  for (const o of [{ protocol: 'file:' }, { storage: false }, { ok: (u) => !u.endsWith('a.js') }]) {
    const { log, mend } = page(o);
    await mend();
    assert.equal(log.reloads, 0);
  }
});
