/* Sea of Sorrow's links (the header's line, the front page's band): what they say is the site's own
   data, and the address they carry exists in both languages. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
global.SS = global.SS || {};
for (const f of ['collectibles', 'journal', 'completion', 'reelbugs', 'i18n']) require(`../js/${f}.js`);

test('the band counts the expansion\'s entries, and its page is there in both languages', () => {
  const n = SS.journal.BOOK.filter((e) => e.expansion && SS.completion.inBook(e, null)).length;
  assert.strictEqual(n, 28);
  // The reelbugs, by the game's word for them, with their count taken from the data and never typed.
  const r = SS.reelbugs.BUGS.length, word = { es: 'bichos capturables', en: 'reelbugs' };
  assert.strictEqual(r, 60);
  for (const l of ['es', 'en']) {
    const line = SS.i18n.UI.sosHas[l];
    assert.ok(line.includes(`{r} ${word[l]}`) && line.includes('{n} ') && !/\d/.test(line), line);
  }
  assert.match(fs.readFileSync(path.join(ROOT, 'js/app-home.js'), 'utf8'), /r: num\(SS\.reelbugs\.BUGS\.length\)/);
  for (const p of ['sea-of-sorrow', 'es/sea-of-sorrow']) {
    assert.match(fs.readFileSync(path.join(ROOT, p, 'index.html'), 'utf8'), /data-area="sea"/);
  }
  for (const f of ['poster', 'compass']) assert.ok(fs.existsSync(path.join(ROOT, 'assets/sea-of-sorrow', f + '.webp')), f);
});
