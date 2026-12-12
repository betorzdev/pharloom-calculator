/* Sea of Sorrow's links (the header's line, the front page's band): what they say is the site's own
   data, and the address they carry exists in both languages. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
global.SS = global.SS || {};
for (const f of ['collectibles', 'journal', 'completion']) require(`../js/${f}.js`);

test('the band counts the expansion\'s entries, and its page is there in both languages', () => {
  const n = SS.journal.BOOK.filter((e) => e.expansion && SS.completion.inBook(e, null)).length;
  assert.strictEqual(n, 28);
  for (const p of ['sea-of-sorrow', 'es/sea-of-sorrow']) {
    assert.match(fs.readFileSync(path.join(ROOT, p, 'index.html'), 'utf8'), /data-area="sea"/);
  }
  for (const f of ['poster', 'compass']) assert.ok(fs.existsSync(path.join(ROOT, 'assets/sea-of-sorrow', f + '.webp')), f);
});
