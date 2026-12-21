/* test/languages.test.js: the languages past English and Spanish (design/148-languages-plan.md).
   Each brings the game's text in a pack generated from the dump (js/lang/<id>-game.js,
   tools/gen-lang.js) and, once it's in the selector, the site's own strings (js/lang/<id>.js).
   Here: the packs cover every game text the data carries, the engine finds them and falls back
   to English, and a language in the selector says every string of the dictionary (strict, CLAUDE.md
   "Translations"). tools/game-text.js --audit checks the packs say what the game says. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const I = require('../js/i18n.js');
const MORE = I.LANGS.filter((l) => l.packs);
const packFile = (id, part) => path.join(ROOT, 'js', 'lang', `${id}${part}.js`);
const packOf = (id) => {
  for (const part of ['-game', '']) if (fs.existsSync(packFile(id, part))) require(packFile(id, part));
  return (globalThis.SS.langPacks || {})[id] || {};
};

/* Every { es, en, key } of the modules the page loads, as tools/gen-lang.js gathers them. */
function keyedTexts() {
  const out = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter((x) => x.endsWith('.js') && !/^app[-.]/.test(x) && x !== 'i18n.js').sort()) {
    let M;
    try { M = require(path.join(ROOT, 'js', f)); } catch (e) { continue; }
    if (!M || typeof M !== 'object') continue;
    const seen = new Set();
    const walk = (v) => {
      if (!v || typeof v !== 'object' || seen.has(v)) return;
      seen.add(v);
      if (typeof v.key === 'string' && typeof v.es === 'string' && typeof v.en === 'string') { out.push(v); return; }
      for (const x of Object.values(v)) walk(x);
    };
    walk(M);
  }
  return out;
}

test('every language has its own name, a locale and a percent sign; English and Spanish need no pack', () => {
  const ids = I.LANGS.map((l) => l.id);
  assert.deepEqual(ids.slice(0, 2), ['en', 'es'], 'English first (the default), then Spanish');
  assert.equal(new Set(ids).size, ids.length);
  for (const l of I.LANGS) {
    assert.ok(l.name && l.code && l.tag && l.locale && typeof l.pct === 'string', `${l.id} has name, code, tag, locale and pct`);
    assert.doesNotThrow(() => new Intl.NumberFormat(l.locale), `${l.id}: ${l.locale} is a locale`);
  }
  for (const l of I.LANGS.slice(0, 2)) assert.ok(!l.packs, `${l.id} carries its words in the files themselves`);
  assert.deepEqual(MORE.map((l) => l.id), ['pt', 'ru'], 'Brazilian Portuguese and Russian come in packs');
});

test('a browser\'s language picks only a language in the selector, by its base (pt-PT gets Brazil\'s)', () => {
  assert.equal(I.fromBrowser(['es-MX', 'en']), 'es');
  assert.equal(I.fromBrowser(['de-DE', 'en-US']), 'en');
  assert.equal(I.fromBrowser([]), 'en');
  for (const l of MORE) {
    const tags = l.id === 'pt' ? ['pt-PT', 'pt-BR'] : [l.id + '-' + l.id.toUpperCase()];
    for (const tag of tags) assert.equal(I.fromBrowser([tag, 'es']), l.live ? l.id : 'es', `${tag} → ${l.live ? l.id : 'the next one'}`);
  }
});

test('each pack holds the game\'s text for every key the data carries', () => {
  const texts = keyedTexts();
  assert.ok(texts.length > 3000, `found the data's game texts (${texts.length})`);
  for (const l of MORE) {
    assert.ok(fs.existsSync(packFile(l.id, '-game')), `js/lang/${l.id}-game.js exists: npm run data`);
    assert.ok(l.packs.includes(`js/lang/${l.id}-game.js`), `${l.id} loads its game pack`);
    const game = packOf(l.id).game || {};
    const lacking = new Set();
    for (const v of texts) {
      const ks = v.key.split('+');
      // A split title has its halves where each language puts them: one of them is enough.
      if (ks.length > 1 ? !ks.some((k) => game[k] != null) : game[v.key] == null) lacking.add(v.key);
    }
    assert.deepEqual([...lacking], [], `js/lang/${l.id}-game.js lacks keys the data carries: npm run data`);
  }
});

test('each pack carries the dictionary\'s strings that copy the game', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'i18n.js'), 'utf8');
  const keyed = [...src.matchAll(/^\s*'?([\w-]+)'?:\s*\{ es: '(?:[^'\\]|\\.)*',\s*en: '(?:[^'\\]|\\.)*' \},[ \t]*\/\/[ \t]*[A-Z][A-Z0-9_]+[ \t]*$/gm)].map((m) => m[1]);
  assert.ok(keyed.length > 50);
  for (const l of MORE) {
    const ui = packOf(l.id).gameUi || {};
    for (const id of keyed) assert.equal(typeof ui[id], 'string', `${l.id}: UI.${id} (it copies the game) is in js/lang/${l.id}-game.js`);
  }
});

test('pick() and t() find a pack\'s words, and English where it has none', () => {
  const pt = packOf('pt'), ru = packOf('ru');
  const pin = require('../js/data.js').TOOLS.find((x) => x.id === 'straight-pin');
  assert.ok(pin && pin.name.key, 'the Straight Pin carries its key');
  I.setLang('ru');
  assert.equal(I.pick(pin.name), ru.game[pin.name.key]);
  assert.match(I.pick(pin.name), /[а-яё]/i, 'in Cyrillic');
  assert.equal(I.pick({ es: 'hola', en: 'hi' }), 'hi', 'with no key and no Russian, the English');
  assert.equal(I.pick({ es: 'hola', en: 'hi', key: 'NOT_A_KEY' }), 'hi');
  assert.equal(I.t('navMap'), ru.gameUi.navMap, 'the Map\'s tab, as the game\'s menu says it');
  const kept = ru.ui.saveClear;
  delete ru.ui.saveClear;
  assert.equal(I.t('saveClear'), I.UI.saveClear.en, 'a string the site writes, in English if the pack lacks it');
  ru.ui.saveClear = kept;
  assert.equal(I.t('saveClear'), kept);
  assert.equal(I.locale(), 'ru-RU');
  I.setLang('pt');
  assert.equal(I.pick(pin.name), pt.game[pin.name.key]);
  assert.equal(I.locale(), 'pt-BR');
  // A title split in parts joins the ones the language has.
  const split = keyedTexts().find((v) => v.key.split('+').length > 1);
  assert.ok(split, 'the data has a split title');
  assert.equal(I.pick(split), split.key.split('+').filter((k) => pt.game[k] != null).map((k) => pt.game[k]).join(' '));
  // A pack's count in its plural forms (Russian has three): Intl.PluralRules picks one, by {n} or
  // by the placeholder its `by` names.
  I.setLang('ru');
  assert.equal(I.t('ftWaves', { n: '1' }), '1 волна');
  assert.equal(I.t('ftWaves', { n: '3' }), '3 волны');
  assert.equal(I.t('ftWaves', { n: '5' }), '5 волн');
  assert.equal(I.t('ftWaves', { n: '21' }), '21 волна');
  assert.equal(I.t('ftWaves', { n: '1,5' }), '1,5 волны', 'a decimal comma, read as a number');
  assert.equal(I.t('howShop', { vendor: 'Фрея', price: '1 200' }), 'Фрея: 1 200 бусин');
  assert.equal(I.t('howShop', { vendor: 'Фрея', price: '41' }), 'Фрея: 41 бусина');
  I.setLang('pt');
  // Portuguese joins a preposition and the name's article: «de» + «A Medula» is «da Medula».
  assert.equal(I.t('mapBell', { area: 'A Medula' }), 'Templo do Campanário da Medula');
  assert.equal(I.t('pgStepEnter', { area: 'O Berço' }), 'Entre no Berço');
  assert.equal(I.t('mapBell', { area: 'Campânula' }), 'Templo do Campanário de Campânula');
  assert.equal(I.t('ftWaves', { n: '1' }), '1 onda');
  assert.equal(I.t('ftWaves', { n: '2' }), '2 ondas');
  I.setLang('en');
});

/* Strict (design/148, D5): a language in the selector says every string, with the same placeholders. */
test('a language in the selector carries every string of the dictionary', () => {
  for (const l of MORE.filter((x) => x.live)) {
    const P = packOf(l.id);
    const slots = (s) => (String(s).match(/\{[a-zA-Z]+\}/g) || []).sort().join(',');
    for (const [key, v] of Object.entries(I.UI)) {
      const own = (P.ui && P.ui[key]) != null ? P.ui[key] : (P.gameUi || {})[key];
      assert.ok(own != null, `UI.${key} has no ${l.name} (js/lang/${l.id}.js)`);
      if (typeof own !== 'string') {
        const cats = Object.keys(own).filter((c) => c !== 'by');
        assert.ok(cats.includes('other') && cats.every((c) => ['zero', 'one', 'two', 'few', 'many', 'other'].includes(c)), `UI.${key}: ${l.id}'s plural forms are Intl.PluralRules categories, other among them`);
        if (own.by) assert.ok(String(v.en).includes('{' + own.by + '}'), `UI.${key}: ${l.id} counts by {${own.by}}, a placeholder of the string`);
        else assert.ok(String(v.en).includes('{n}'), `UI.${key}: ${l.id} counts by {n}, so the string needs it (or a by)`);
      }
      for (const form of typeof own === 'string' ? [own] : Object.entries(own).filter(([c]) => c !== 'by').map(([, x]) => x)) {
        assert.equal(slots(form), slots(v.en), `UI.${key}: the ${l.id} has other placeholders than the English`);
      }
    }
  }
});

test('the packs are only loaded for their language: index.html doesn\'t carry them', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(!/js\/lang\//.test(html), 'no pack in index.html');
});
