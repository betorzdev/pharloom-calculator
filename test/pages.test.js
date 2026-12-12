/* test/pages.test.js — the site's pages (tools/pages.js): one per search intent and language,
   each index.html with its own head and About block, never behind it. Whoever edits index.html
   or tools/pages-text.js runs `npm run pages`; otherwise a page would load an old copy. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const P = require('../tools/pages.js');
const { BRAND } = require('../tools/pages-text.js');
const { PAGES } = P;   // the intents' pages and the bosses'
const I = require('../js/i18n.js');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const EVERY = PAGES.flatMap((page) => P.LANGS.map((lang) => ({ page, lang })));

test('every page, the sitemap, robots.txt and CNAME are up to date with index.html (npm run pages)', () => {
  for (const [file, text] of Object.entries(P.all(read('index.html')))) assert.strictEqual(read(file), text, file);
});

test('each page points at itself and at its other language, both ways', () => {
  for (const { page, lang } of EVERY) {
    const html = read(P.file(page, lang));
    assert.match(html, new RegExp(`<link rel="canonical" href="${P.url(page, lang)}">`), P.file(page, lang));
    for (const l of P.LANGS) assert.match(html, new RegExp(`hreflang="${l}" href="${P.url(page, l)}"`), P.file(page, lang));
    assert.match(html, new RegExp(`<html lang="${lang}"`), P.file(page, lang));
  }
});

test('each page opens on a real screen, and its base reaches the root', () => {
  const VIEWS = ['home', 'game', 'progress', 'map', 'journal', 'reelbugs', 'tools', 'saves'];   // js/app.js's, without OFF
  for (const { page, lang } of EVERY) {
    const html = read(P.file(page, lang));
    const view = (html.match(/<html [^>]*data-view="([a-z]+)"/) || [])[1] || null;
    assert.strictEqual(view, page.view, P.file(page, lang));
    if (page.view) assert.ok(VIEWS.includes(page.view), page.id);
    const depth = P.rel(page, lang).split('/').length - 1;
    const base = (html.match(/<base href="([^"]*)">/) || [])[1] || '';
    assert.strictEqual(base, '../'.repeat(depth), P.file(page, lang));
  }
});

test('titles lead with the search, fit, and each page has one h1 of its own', () => {
  const seen = new Set();
  for (const { page, lang } of EVERY) {
    assert.ok(page.title[lang].length <= 70, `${page.id}/${lang}: title of ${page.title[lang].length} characters`);
    assert.ok(/Silksong/.test(page.title[lang]), `${page.id}/${lang}: the title doesn't say Silksong`);
    assert.ok(page.description[lang].length <= 200, `${page.id}/${lang}: description of ${page.description[lang].length}`);
    assert.ok(!seen.has(page.title[lang]), `${page.id}/${lang}: title repeated`);
    seen.add(page.title[lang]);
    const html = read(P.file(page, lang));
    assert.strictEqual((html.match(/<h1[ >]/g) || []).length, 1, `${P.file(page, lang)}: one h1`);
    assert.ok(page.faq.length > 0 && page.body.length > 0, page.id);
  }
});

test("the home's title is the one the site puts on the tab in the other language", () => {
  const home = PAGES.find((p) => !p.view);
  for (const lang of P.LANGS) {
    assert.strictEqual(I.UI.docTitle[lang], home.title[lang] + ' · ' + BRAND[lang], lang);
    assert.strictEqual(I.UI.metaDescription[lang], home.description[lang], lang);
  }
});

test('the texts carry only the tags they may, and their links go to real pages', () => {
  const all = JSON.stringify(PAGES);
  for (const tag of all.match(/<\/?([a-z]+)/g) || []) assert.ok(/^<\/?(code|strong|em|a)$/.test(tag), `tag ${tag} in pages-text.js`);
  // A link in the texts goes out (the Ko-fi one, design/94b): the site's own pages are linked by tools/pages.js.
  for (const [, href] of all.matchAll(/<a href=\\"([^\\]*)\\"/g)) assert.ok(/^https:\/\//.test(href), `link ${href} in pages-text.js`);
  for (const { page, lang } of EVERY) {
    const html = read(P.file(page, lang));
    for (const [, href] of html.matchAll(/<a href="([^"]*)" data-page>/g)) {
      const target = href === './' ? 'index.html' : href + 'index.html';
      assert.ok(fs.existsSync(path.join(ROOT, target)), `${P.file(page, lang)} links to ${href}`);
    }
  }
});

test('the sitemap lists every page', () => {
  const xml = read('sitemap.xml');
  for (const { page, lang } of EVERY) assert.ok(xml.includes(`<loc>${P.url(page, lang)}</loc>`), P.url(page, lang));
});

test('a page per boss, in each language: it opens Combat on that boss, and the calculator lists them all', () => {
  const EN = require('../js/enemies.js');
  const { BOSS_PAGES: bosses } = require('../tools/pages-bosses.js');
  assert.strictEqual(bosses.length, Object.keys(EN.ATTACKS).length, 'one page per boss page of the wiki');
  const damage = require('../tools/pages-text.js').PAGES.find((p) => p.id === 'damage');
  // With Combat hidden (js/app.js, OFF) none of them is written, and none is left behind.
  if (P.OFF.includes('fight')) {
    for (const p of [damage, ...bosses]) for (const lang of P.LANGS) {
      assert.ok(!PAGES.includes(p), p.id);
      assert.ok(!fs.existsSync(path.join(ROOT, P.file(p, lang))), `${P.file(p, lang)} is left behind`);
    }
  } else for (const lang of P.LANGS) {
    const calc = read(P.file(damage, lang));
    for (const b of bosses) {
      const html = read(P.file(b, lang));
      const foe = (html.match(/<html [^>]*data-foe="([a-z0-9-]+)"/) || [])[1];
      assert.ok(foe && EN.FOES.some((f) => f.id === foe && f.boss), `${P.file(b, lang)}: data-foe ${foe}`);
      assert.match(html, /data-view="fight"/, P.file(b, lang));
      assert.ok(calc.includes(`href="${P.rel(b, lang)}" data-page`), `the calculator (${lang}) links to ${b.id}`);
    }
  }
  // The figures are the engine's: Lace's 250 health takes 50 bare slashes, 12 with the last Needle.
  const lace = bosses.find((p) => p.id === 'boss-lace');
  assert.match(lace.body.map((x) => x.en).join(' '), /Lace: 50, 28, 20, 15 and 12 slashes/);
  assert.match(lace.faq[1].a.es, /de 50 tajos con la Aguja a 12 con la Aguja de acero pálido/);
  // No Spanish in the English: accents and «» only in the Spanish.
  for (const b of bosses) for (const x of [b.title, b.description, b.h1, ...b.body, ...b.faq.flatMap((f) => [f.q, f.a])]) {
    assert.ok(!/[áéíóúñ¿¡«»]/i.test(x.en.replace(/Hunter's Journal says: "[^"]*"/, '')), `${b.id}: ${x.en}`);
  }
});

/* The expansion's page says figures and names in prose: each is the site's own data. */
test("Sea of Sorrow's page says what the data says", () => {
  for (const f of ['data', 'enemies', 'collectibles', 'journal', 'completion', 'shop', 'map', 'rooms', 'spots']) require(`../js/${f}.js`);
  const { data, collectibles: C, journal, completion, shop, spots } = globalThis.SS;
  const page = PAGES.find((p) => p.id === 'sos');
  for (const lang of P.LANGS) {
    const body = page.body.map((x) => x[lang]).join(' '), faq = page.faq.map((f) => f.a[lang]);
    const [start, islands, maps, bosses, counts] = faq;
    const has = (text, name) => assert.ok(text.toLowerCase().includes(name[lang].toLowerCase()), `${lang}: ${name[lang]}`);
    for (const t of data.TOOLS.filter((x) => x.expansion)) has(body, t.name);
    has(body, data.CRESTS.find((c) => c.id === 'seafarer').name);
    for (const [id, name] of Object.entries(C.AREAS)) if (/^BAY_LOCATION|^BAY_DEEPCAVE$|^AREA_PIRATE_FLAGSHIP$|^PHARLOOM_BAY$/.test(id)) has(body, name);
    assert.ok(body.includes(`${journal.BOOK.filter((e) => e.expansion).length} `), `${lang}: the Journal's entries`);
    // The Boatbug's fares, each beside its island (but the raft's, no island of the map).
    for (const b of shop.BOAT) if (C.AREAS[b.name]) assert.ok(islands.toLowerCase().includes(`${C.AREAS[b.name][lang].toLowerCase()} (${b.price})`), `${lang}: ${b.name} (${b.price})`);
    for (const x of shop.SHOP) if (x.vendor === 'squill' && /Map$/.test(x.item)) assert.ok(maps.includes(`(${x.price}`), `${lang}: ${x.item}`);
    const foes = spots.BOSSES.filter((b) => /^bay_/i.test(b[1]));
    assert.strictEqual(foes.length, 5);
    assert.ok(start && bosses && counts.includes(String(completion.MAX)), lang);
  }
  for (const lang of P.LANGS) assert.match(read(P.file(page, lang)), /<html lang="(en|es)" data-view="map" data-area="sea">/);
});

/* The fishing's: its figures and names by hand are the data's, and every species is in the text. */
test("the reelbugs' page says what the data says, and lists the sixty", () => {
  for (const f of ['data', 'collectibles', 'completion', 'shop', 'reelbugs']) require(`../js/${f}.js`);
  const { data, collectibles: C, completion, shop, reelbugs: RB } = globalThis.SS;
  const PR = require('../tools/pages-reelbugs.js');
  const page = PAGES.find((p) => p.id === 'reelbugs');
  assert.deepStrictEqual(RB.GIFTS.map((x) => x.n), [12, 22, 36, 60]);
  assert.strictEqual(RB.BUGS.length, 60);
  assert.deepStrictEqual(['lava', 'lifeblood', 'base'].map((k) => PR.takes(k).length), [8, 5, 47]);
  const manor = shop.BOAT.find((b) => b.name === 'BAY_LOCATION_MANSION');
  for (const lang of P.LANGS) {
    const html = read(P.file(page, lang)), has = (text, x) => assert.ok(text.includes(x), `${lang}: ${x}`);
    assert.match(html, /<html lang="(en|es)" data-view="reelbugs">/);
    const bugs = html.slice(html.indexOf('class="about-bugs"'), html.indexOf('about-faq'));
    assert.strictEqual((bugs.match(/<li>/g) || []).length, 60, lang);
    for (const b of RB.BUGS) {
      const w = RB.watersOf(b.id)[0];
      has(bugs, `<li><b>${b.name[lang]}</b> <span>${C.AREAS[w.area][lang]}, ${Math.round(w.chance * 100)}`);
    }
    const [unlock, gifts, lures, need, counts] = page.faq.map((f) => f.a[lang]);
    for (const x of [C.AREAS.BAY_LOCATION_MANSION[lang], String(manor.price), C.WISHES.find((w) => w[2][1] === 'Bay Linecaster')[4][lang], data.TOOLS.find((t) => t.id === 'linecaster').name[lang]]) has(unlock, x);
    for (const n of [12, 22, 36, 60]) has(gifts, ` ${n}`);
    has(lures, '22'); has(lures, '36');
    for (const b of RB.BUGS) assert.strictEqual(need.split(/: |, | y |\. | and /).includes(b.name[lang]), RB.lureOf(b.id) !== 'base', `${lang}: ${b.name[lang]}`);
    has(page.faq[4].q[lang], String(completion.MAX)); assert.match(counts, /^No\./);
    // Sea of Sorrow's page says the sixty and leads here.
    has(read(P.file(PAGES.find((p) => p.id === 'sos'), lang)), `<a href="${P.rel(page, lang)}" data-page>60 `);
  }
});
