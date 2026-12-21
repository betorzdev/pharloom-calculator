# 148: More languages, Brazilian Portuguese and Russian first (research and plan)

Status (21 December 2026): researched, decided (§0) and **built, phases A to C**: the engine
speaks any number of languages, the game's text in pt and ru comes from the dump, and the site's
own strings are written in both and reviewed (§8); both are in the selector and the browser's
choice. Russian's titles take Cormorant SC's Cyrillic (D6, picked on a variants page since
deleted). Next: two weeks of numbers (D7).

## 0. Albert's decisions (21 December 2026)

- **D1, the site's own strings**: written by Claude and **thoroughly reviewed**, with **no notice
  anywhere**: no footer line asking for corrections, nothing on the page or in the packs' headers
  saying they're written. The game's words inside them always come from the dump.
- **D2, choosing**: the browser's language on the first visit, and pt and ru in the selector; any
  Portuguese browser (pt-PT too) gets the game's Brazilian Portuguese.
- **D3**: no pt or ru landing pages for now.
- **D4**: everything visible is translated, the privacy and legal notices included.
- **D5, strict**: a test fails if a string lacks pt or ru (for a language in the selector); a new
  string is written in all four languages in the same PR.
- **D6**: a variants page for Russian's title face (two or three Cyrillic faces on the header, the
  tabs and the plaques; Spectral's Cyrillic cut for the body), and on it the language's name in
  the selector («Português (Brasil)» as the game writes it, or «Português»).
- **D7**: after pt and ru, two weeks of numbers, then the next language (French, likely).

The options as they were put are kept in §7.

## 1. Why

From Footworn, 13 to 21 December 2026: **31% of screen views come from browsers in languages the
site doesn't speak**, and all of them see English. By visitors: Portuguese 7%, Russian 6%, then
French, Polish, Italian, German, Korean and Chinese. Russian-browser visitors import their save
the most of any group (28%). The game ships in 11 languages, so every game name the site shows
already has a real translation in the dump (`kb/data/all_text.json`, patch 1.1.33339).

## 2. What the game's text gives

**Languages in the dump**: DE, EN, ES, FR, IT, JA, KO, PT, RU, ZH (simplified), ZH_TW
(traditional), about 6,300 to 6,380 keys each. Each language's own name, as the game's menu
writes it (`LANG_CURRENT`): Deutsch, English, Español, Français, Italiano, 日本語, 한국어,
**Português (Brasil)**, **Русский**, 简体中文, 繁體中文.

- **PT is Brazilian Portuguese** (its `LANG_CURRENT` says so). There is no European Portuguese.
- **There is no Polish.** Silksong isn't translated into Polish, so a Polish site would have no
  source for a single game name. Polish visitors can only be served English (or Russian).

**Coverage, checked key by key.** Every `{ es, en, key }` text in the generated data
(`js/data.js`, `enemies.js`, `journal.js`, `collectibles.js`, `gauntlets.js`, `quests.js`,
`how.js`, `requires.js`, `people.js`, `reelbugs.js`, `spots.js`) plus every `js/i18n.js` string
that carries its key in a `// KEY` comment: **1,907 distinct keys** (1,909 single keys once the
split titles are cut into parts).

| Language | Keys present | Missing | Text identical to English |
|---|---|---|---|
| PT | 1,907 | 0 | 58 (proper names: Alita, Maestro, Memorium, Materium…) |
| RU | 1,907 | 0 | 0 |
| FR / DE / IT / KO / ZH / ZH_TW / JA | 1,907 | 0 | proper names only |

The only "gaps" are the split titles (`X_SUPER` + `X_MAIN` + `X_SUB`): each language puts the
halves in different keys, exactly as Spanish already does, and `tools/names.js text()` already
joins whatever parts a language has. PT lacks the same `_SUPER` halves Spanish does; RU lacks the
`_SUB` ones, as English. So the generator's existing rule works unchanged for both.

Samples (EN / PT / RU): Crest `PANE_TOOLS` Crest / Brasão / Знак; Inventory `PANE_INVENTORY`
Inventory / Inventário / Предметы; Wanderer `CREST_PILGRIM_NAME` Wanderer / Viajante /
Странница; Straight Pin / Pino Reto / Прямая булавка; Barbed Bracelet / Bracelete Farpado /
Колючий браслет; Rosaries / Rosários / Бусины; Completion / Conclusão / Завершение; Steel Soul /
Alma de Aço / Стальная душа; Sea of Sorrow / Mar da Mágoa / Море скорби; Reelbugs / Insetos de
Linha / Удильные жуки; Act 1 `ACT_1_SUPER` ATO 1 / АКТ 1.

**The wiki's `{{Localisation}}` blocks also carry `PTname` and `RUname`** (612 of the 694 pages
in `kb/data/raw/` have an `RUname` line), so source 2 of the translation rule works for both.

**Size.** The 1,909 keys' text is 102 KB in English, 118 KB in Spanish, **117 KB in Portuguese
and 213 KB in Russian** (UTF-8: Cyrillic takes two bytes a letter), most of it the Journal's
descriptions and notes. That matters for how the text is loaded (§4).

## 3. Inventory

### 3.1 Visible strings, by kind

| Kind | Where | Count | Size (English) | Source for pt/ru |
|---|---|---|---|---|
| Game names and texts, keyed | generated data (`{ es, en, key }`) | ~3,800 uses of 1,804 keys | ~100 KB | the dump, automatic |
| Interface strings that copy the game | `js/i18n.js` with `// KEY` | 103 | 1.1 K chars | the dump, automatic |
| Interface strings the site writes | `js/i18n.js` without a key | ~860 | ~25 K chars, ~5,000 words | **none** |
| of which insert a game name into a sentence | `{npc}`, `{foe}`, `{area}`… | ~150 | | (Russian cases, §6) |
| of which long (privacy, legal, notes, over 120 chars) | footer, notes | 24 | 4.8 K chars | none |
| of which carry a singular variant (`key1`) | counts | 11 | | (Russian plurals, §6) |
| Site-written texts inside the generated data | `tools/gen-enemies.js` (variant labels: "fighting Garmond", "Greymoor arena"), `gen-data.js` ("one spike", "full hit") | ~45 | ~0.5 K chars | none |
| Wiki fan names (bosses' attacks), already English in Spanish | `js/enemies.js` | 238 | | stay English (rule 3) |
| Riddle lines cut from a game text | `js/spots.js` (`PIRATES_WAY_NOTE`) | 4 | | the dump, by key and line |
| Inline `{ es, en }` in the screens | `app-fight.js` (3), `app-journal.js` (1), `app-tools.js` (1) | 5 | | none |
| Landing pages: titles, descriptions, About text, FAQ, labels | `tools/pages-text.js` | 9 pages + 9 labels | 13 K chars, 2,332 words | none (game names inside from the dump) |
| Boss pages | `tools/pages-bosses.js` | 53, switched off with Combat | | not needed while off |
| `docs/guide.md` | repo documentation, English only, not on the page | 26 K words | | not translated (repo text) |

So the game gives **every game word**, and the site's own words are **about 5,000 English words
in the app plus 2,300 on the landing pages**, per language.

### 3.2 What assumes exactly two languages

**The engine (`js/i18n.js`)**

- `pick(v)` falls back to `v.es` when the language is missing: a third language would show
  Spanish. Has to fall back to English.
- `t(key, vars)`: the singular rule is `UI[key + '1']` when `n` is 1. Russian has three forms
  (1, 2 to 4, 5 and up, with 21 and 22 back to the first two); Portuguese has two like English.
- `locale()`: `en-GB` or else `es-ES`. Needs a per-language table (`pt-BR`, `ru-RU`).
- `LANGS`: two rows (`en`, `es`); "a new language starts with a row here" is already the intent.

**The core and the screens**

- `js/app.js`: `PAGE_LANG` (es or en from `<html lang>`), `pctSpace` (es `" %"`, else `"%"`;
  ru wants a space, pt-BR none), `loadPrefs` and `splitHash` accept only `['es', 'en']`,
  `browserLang()` matches only es and en, `shareLink` and `seaPage` add `es/` for Spanish only,
  `langPage()` goes through the page's `hreflang` links (works for any language with a page,
  changes in place without one).
- `js/app-boot.js`: the page's own language is "en, or es".
- `js/app-saves.js` and `js/app-handoff.js`: dates through `es-ES` / `en-GB`.
- `js/app-home.js`: `Intl.RelativeTimeFormat(App.prefs.lang)` already takes any tag.
- `js/app-sister.js`: the Hollow Knight site's link adds `es/`; that site has no pt or ru
  (English is right for them).
- `js/handoff.js`: the QR code's address (`siteFor`) is the root or `es/`.
- Search boxes (`app-fight.js`, `app-journal.js`, `app-reelbugs.js`): the haystack is the
  Spanish name plus the English one; it needs the active language's too. Their `fold()` (NFD,
  marks removed) already handles Portuguese and folds Russian `ё` to `е`, `й` to `и`, which is
  what a search wants.
- `app-fight.js` builds `{ es, en }` pairs from the dictionary (`pair()`, line 300).
- `app-map.js` matches marks by `name.en` or `name.key`: language-neutral, unaffected.

**The generators**

- `tools/names.js text()` returns `{ es, en, key }`, built from `EN` and `ES` only.
- `tools/game-text.js` loads `EN` and `ES` only (search and `--audit`).
- `tools/gen-enemies.js` and `tools/gen-data.js` write a few site-made `{ es, en }` labels.
- `tools/pages.js`: `LANGS = ['en', 'es']`, paths with an `es/` prefix only, the `hreflang`
  rewrites in `index.html`'s head (en, es, x-default), the sitemap's alternates, the preview
  card per language (`card.jpg`, `card-es.jpg`, from `tools/site-card.py`); `MASKS`, `PHASE`.
- `404.html` shows both languages at once (no address to tell which).

**Tests**

- `test/i18n.test.js`: every entry has `es` and `en` with the same placeholders, the English has
  no Spanish accents or words, `pick()` falls back to Spanish. A Portuguese check can't reuse
  the Spanish-word net (de, para, com…: the languages share words).
- `test/pages.test.js`: the generated pages, hreflang and sitemap for two languages.
- Other tests read `.es` / `.en` of data (data, spots, acts, savefile…): unaffected as long as
  the data keeps its shape.

**Fonts (`css/tokens.css`)**: every face is cut to the Latin range (`U+0000-00FF` plus a few).
Portuguese needs nothing more (ã õ ç â ê ô à are all in it). **Russian has no glyphs**: Cinzel
(the display face: titles, tabs, plaques) has no Cyrillic at all, Spectral (the body) has a
Cyrillic cut available under the same licence, Patrick Hand SC has none. Without work, Russian
falls back to Georgia or Times.

**Storage**: only `pharloom.prefs.lang`; any id that `speaks()` accepts is fine. No cache is per
language.

**Rules and docs**: CLAUDE.md's "Translations" (every string `{ es, en }`, nothing by hand), the
`/game-text` skill, `docs/guide.md`'s language section, `design/00-study.md` §9.

## 4. The approach

**Language packs, loaded only for the language in use.** The data keeps its `{ es, en, key }`
shape. A pack per language holds the rest:

- `js/lang/pt-game.js`, `js/lang/ru-game.js`: **generated** from the dump, `{ KEY: text }` for
  every key the site uses (about 117 KB and 213 KB), plus the 103 `// KEY` interface strings
  and the riddle lines. Written by `npm run data` (a new `tools/gen-lang.js`) and part of
  `npm run refresh`, so a patch regenerates them with everything else.
- `js/lang/pt.js`, `js/lang/ru.js`: the interface strings the site writes, `{ uiKey: text }`,
  and the site-made labels the generators write today (moved to keyed entries).
- `pick(v)` looks for `v[lang]`, then the pack by `v.key` (a split title joins the parts that
  language has, as `names.js` does), then `v.en`. `t()` looks for the dictionary's entry, then
  the pack, then English.

Why packs and not two more fields everywhere: four languages inline would make every visitor
load all of them (about 330 KB more before compression, on a site where 42% of visits are
phones), and `requires.js` alone repeats the same key over a thousand times. A pack is loaded
with a `<script>` element added at boot, which works over `file://` (only `fetch()` and modules
don't). Boot waits for it before the first render; if it fails, the site renders in English.

## 5. Phases, each shippable alone

| Phase | What | Visible to users | Cost |
|---|---|---|---|
| **A. Engine for N languages** (built) | `pick()` and `t()` fall back to English; the pack loader in `app-boot.js`; per-language locale, percent sign, dates; plurals through `Intl.PluralRules` (entries can hold `{ one, few, many, other }`); every `'es'`/`'en'` check in §3.2 read from `LANGS`; search haystacks with the active language; tests for N languages | Nothing changes (English and Spanish only) | ~1 day |
| **B. Game names in pt and ru** (built) | `tools/gen-lang.js` writes the game packs from the dump; `names.js` and `game-text.js` load every language; `--audit` checks the packs and the `// KEY` strings in pt and ru; `npm run text` shows pt and ru columns | Only through `#lang=pt` / `#lang=ru` (not in the selector): for checking | ~0.5 to 1 day |
| **C. The interface in pt and ru** | ~860 interface strings, ~45 generator labels and 5 inline pairs, in each language (source per D1); Russian written around cases and plurals (§6); Cyrillic fonts (D6); the selector gets the two rows; browser language picks them (D2); every screen driven at 1440 and 390 with real saves in both, for overflow (`npm run drive`) | **Yes: Portuguese and Russian go live** | ~2 to 3 days |
| **D. Landing pages** (D3) | `tools/pages.js` for N languages: `pt/` and `ru/` with their slugs, About text and FAQ, hreflang and sitemap, preview cards, `404.html`, `test/pages.test.js` | New addresses for search engines | ~1 day per language, +0.5 for the cards |
| **E. Next languages** (D7) | French, Italian, German, Korean, Chinese: the game packs are free after B; each language costs its interface strings | | ~1 day each |

A and B can merge while C is still being written: nothing a visitor sees changes. If D1 is "game
names only", B is the phase that goes live (with the selector rows).

**Measuring.** Footworn already splits visits and imports by the browser's language (that's
where the 28% came from), and the `screen` event carries the site's: compare the import rate
and the screens opened by pt and ru browsers for two weeks before and after C.

## 6. Pitfalls

- **Russian cases.** A game name dropped into a sentence (`Talk to {npc}`, `Defeat {foe}`) is in
  the nominative in the dump, and Russian needs the accusative, genitive or instrumental there.
  About 150 strings do that. The way round, without inventing declensions of game names: write
  the Russian so the name stands alone (`{npc}: поговорить`, `Босс: {foe}`, a name after a
  colon or as a label). This is the bulk of C's care in Russian. Portuguese has the Spanish
  problem only (o/a before a name), which the Spanish strings already solve the same way.
- **Russian plurals.** `{n} masks`, `{n} of {need} fleas`: one, few and many forms. Same way
  round where possible (`маски: {n}`), `Intl.PluralRules` where not.
- **Length.** Portuguese runs about 20% longer than English, Russian about 15% with longer
  words. Tight spots: the tab bar (Inventário, Insetos de Linha; Предметы, Удильные жуки), the
  header's language name on a wide screen ("Português (Brasil)"), plaques in capitals.
- **Fonts.** See §3.2: Russian needs a Cyrillic display face (D6).
- **The translation rule.** CLAUDE.md says nothing is translated by hand; D1 decides what replaces
  it for pt and ru, and the rule, the `/game-text` skill and the tests change to match.
- **Maintenance.** From then on every new interface string is four strings (D5).
- **Stale scripts after a release.** The packs are more scripts that can be cached apart from
  the rest: they should follow whatever versioning the other scripts get.

## 7. Decisions for Albert

Each with the recommended option first, as they were put (what he chose is §0; D1 went another
way: written and thoroughly reviewed, and no notice).

**D1. Where the site's own strings come from in pt and ru** (game names always from the dump)

1. **Written by Claude from the English (Spanish as a cross-check), marked as such** (recommended).
   Every game word inside comes from the dump; the packs say in their header that the text is
   written, not the game's; one line in the footer, in that language, says the translation is
   machine-assisted and asks for corrections at the address that's already there ("A wrong
   number, an odd translation or a bug?"). Why: it's the only way to ship in days; the words a
   player recognises (the game's) are exact; corrections can land later string by string.
2. **Only the game names**: pt and ru get every game name and text from the dump; the site's own
   sentences stay English. Keeps the rule untouched and costs phases A and B only, but the page
   mixes languages (`Talk to Паво`), and a Russian reader without English gets little.
3. **Written by Claude, reviewed by a native volunteer before it goes live.** Best quality, but
   waits on someone who may not turn up (a call on Reddit, the Ko-fi page or the players who
   write by email).

**D2. How a language is chosen**

1. **As today, both: the browser's language on the first visit, and the selector lists pt and ru**
   (recommended). Any Portuguese browser (pt-PT too) gets the game's Brazilian Portuguese, as the
   game has only one. Why: it's exactly how Spanish works now; the 31% see English only because
   their language isn't on the list.
2. **The selector only**: browsers still land in English; pt and ru only by choosing. Safer if
   the translation is weak, but few will find it.
3. **Browser language, but only for an exact match** (pt-BR and ru), pt-PT stays English.

**D3. Landing pages in pt and ru**

1. **Not now** (recommended): the app speaks pt and ru at the addresses it has; pages later, if
   the import numbers justify it. Why: SEO is paused at your call (the map page gets no Google
   visits), it's a day or more per language, and these visitors arrive anyway.
2. **Only the home page in each** (`pt/`, `ru/`): one address per language for search engines.
3. **All eight pages in each language**, with slugs, About text, FAQ, cards and sitemap.

**D4. The long texts inside the app** (privacy, legal notice, notes and hints; `docs/guide.md`
is repo documentation and stays English either way; the About blocks follow D3)

1. **Everything visible in the app, the notices included** (recommended). Why: a half-translated
   footer looks like a bug, and the notices are plain.
2. **All but the privacy and legal notices**, which stay in English with a line saying so.
3. **Short interface only**: buttons, labels, cards; every explanation over a sentence in English.

**D5. Strings added after this**

1. **Strict**: a test fails if an interface string lacks pt or ru; whoever adds a string writes
   the four in the same PR (recommended). Why: the page never mixes languages, and for an agent
   two more strings cost little.
2. **Lenient**: a missing pt or ru shows English; a test lists them as a warning, and a sweep
   fills them from time to time.

**D6. Russian's display face** (Cinzel has no Cyrillic; needs a variants page, number 148)

1. **Decide on a page** (recommended): the Russian header, tab bar, plaques and a card drawn with
   two or three Cyrillic display faces (open licence, close to Cinzel's carved capitals, and one
   matched to the game's own Russian menus), Spectral's Cyrillic cut for the body. The same page
   settles the language list's labels ("Português (Brasil)" as the game writes it, or
   "Português").
2. **The system serif** (Georgia, Times) for Russian titles: no work, but off the look.

The language switch itself doesn't change shape: it's the same list with two more rows (the
code on a phone: PT, RU).

**D7. After pt and ru**

1. **Measure two weeks first**, then pick by the numbers (French is next by visitors)
   (recommended).
2. **French, Italian and German with pt and ru**, in one go (phase C three times more).
3. **Stop at pt and ru.**

Polish isn't an option: the game has no Polish text.

## 8. What A and B built

- `js/i18n.js`: `LANGS` rows carry `locale`, `pct`, `packs` and `live`; `pick()` looks for the
  language, then its pack by the game's key (a split title joins the parts the language has), then
  English; `t()` the dictionary, then the pack (`ui`, then `gameUi`), then English, with
  `Intl.PluralRules` for a pack's `{ one, few, many, other }`; `ready(id, done)` adds the packs'
  `<script>`s once; `fromBrowser()` picks only a live language, by the tag's base.
- `js/app-boot.js` starts the page once the language's packs are in (or without them, telling
  Footworn once, if they fail); the selector, a `#lang=` link and Back and Forward wait for them too.
- The `'es'`/`'en'` checks of §3.2 read `LANGS` (the page's language, the hash, the saved
  preference, the percent sign, the dates); the Journal's and the reelbugs' searches also look in
  the language in use. Share, the Sea of Sorrow page, the sister's link and the QR code keep their
  `es/` or root: pt and ru have no pages. Combat's `pair()` still builds `{ es, en }` (the screen
  is hidden).
- `tools/gen-lang.js` (last in `npm run data`) writes `js/lang/pt-game.js` (180 KB) and
  `ru-game.js` (274 KB): 1,884 game texts each (the other 23 keys are split-title halves the
  language puts elsewhere) and the 103 `// KEY` strings. `tools/game-text.js` loads every language,
  its search shows PT and RU, and `--audit` sets the packs against the dump.
- `test/languages.test.js`: the rows, the browser's choice, the packs' coverage of every keyed
  text and `// KEY` string, the fallbacks and plurals, and the strict check for live languages.
- Known for phase C: the game's PT `GAME_LANGUAGE` is «Idioma:» with its colon, and the header
  adds another (`langGroup`); the pack's `ui` overrides it. Russian's DONATE is «Подарить» (to
  gift): check it in context. Areas with no key (Reelers' Raft) and the wiki's names stay English
  until their `PTname` / `RUname` are carried.

## 8b. What C built, and its review (21 December 2026)

**Built.** `js/lang/pt.js` and `ru.js` carry the 862 strings the site writes (every id of
`js/i18n.js` the game's text doesn't give, plus four that say the game's words better in context:
`langGroup` without PT's colon, `support` «Поддержать», since RU's DONATE «Подарить» is to gift).
A count takes `{ one, few, many, other }` (Russian) or `{ one, other }` (Portuguese), counted by
`{n}` or by the placeholder its `by` names (`{ by: 'price' }`: «70 бусин», «41 бусина»).
Portuguese joins a preposition and a name's article (`contract` in its pack, `js/i18n.js`
`contract()`): «Templo do Campanário da Medula», «Entre no Berço». pt and ru are `live`; the
Cyrillic subsets (Spectral 300 to 600 and its italic, Cormorant SC 500 to 700) are self-hosted
and reached only by Cyrillic letters; the Hunter's notes, in Patrick Hand (no Cyrillic), fall to
Spectral in Russian. Labels written in generators carry pt and ru (`tools/gen-data.js`
MODE_NAMES and VARIANTS, the Forge Daughter in `tools/gen-gauntlets.js`); the Bay Crest riddle's
four lines on the Map are now `{ key, line }`, so each language shows the game's own line; the
four places no area names (`js/rooms.js` PLACE: Border Caves, Reelers' Raft, Hatchery Rock,
Undersea) carry their keys. The Inventory's Silk Hearts and Lost Fleas rows and two screen-reader
mask counts («10 Маски») went through `t()`.

**How it was reviewed.** Every string was written from its English and Spanish and the comment
beside it in `js/i18n.js`, then read again on the page: a crawler (CDP, port 9450) opened every
screen in pt, ru and en, with Albert's save (107%, Act 3, 390 px) and in Free mode (1440 px),
clicked through the Inventory's items, Progress's three tabs and their folds, about 900 Map cards
(a sample of every layer), 40 Journal entries, every reelbug, the Crest screen's options, the
import dialog for each system, Clear's question, Share, the language menu and the phone hand-off,
and gathered every line of visible text and every title, aria-label, placeholder and alt. The
lines that aren't a game text were read one by one in each language, and the screens looked at
at 1440 and 390. Checked: each game word against the dump (`npm run text` PT and RU lines), one
term per concept (§ CLAUDE.md "The other languages"), Russian names kept in the nominative,
plurals with Intl.PluralRules, «50%» / «50 %» and the decimal comma, tab and header length at
390.

**What the review changed.**
- Russian: a name after a verb or a preposition rephrased so it stands in the nominative
  («Что даёт Ева», «Путь: {place}», «Руна ({area})», «Мушка, спасено блох: 12»); «Подарить» never
  used for Ko-fi; the game's «ловушка» for the Soul Snare (not «силок»), «Блошетопия» as the game
  spells it; a rosary price by its own plural; «лучшие воды из {n}». At 390 the masthead puts the
  profile on a second row in Russian (the title, «Калькулятор Фарлума», is wider than the others):
  a shorter expansion line didn't change it, so the natural one stays; the layout wraps cleanly.
- Portuguese: «Teia» for the Soul Snare and «Entrelace» for snaring Grand Mother Silk, as the
  game; «Com o Mar da Mágoa»; the article contraction above (it read «Templo do Campanário de A
  Medula»).
- Both: the riddle lines, the four keyless places and the Inventory's two English rows above.

**Not covered, or left as is.**
- Combat is hidden: its enemy variants and the wiki's attack names stay English (rule 3), and
  its `pair()` builds only `{ es, en }`. When it comes back, those need a pass.
- The SEO landing block (`index.html` about, `es/`) stays English and Spanish (D3): the page hides
  it in pt and ru.
- `Cloakless Crest` and `Cursed Crest` have no game text in any language and stay English.
- A Cyrillic hand for the Hunter's notes is a design choice for Albert (today Spectral).

## 9. Once decided

- CLAUDE.md, "Translations": the pt and ru rule from D1, and the packs' place.
- `/game-text` skill: pt and ru lookups, and where a written string goes.
- `docs/guide.md`: the language section.
- `design/00-study.md` §9: the phase line.
- The sibling (Hollow Knight) ships Portuguese and Russian too: `/port` once this one has numbers.
