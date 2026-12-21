---
name: game-text
description: Add or change a visible string on the site - find its Spanish and English (and Portuguese and Russian) from the game's own text, then the wiki, write what the game doesn't say, and check it with the audit and the tests. Use whenever a game name (Tool, Crest, item, enemy, area, menu label) or any new { es, en } pair goes into the page.
---

# Visible text

CLAUDE.md, "Translations", is the source. A game word is never translated by hand, in any language.

1. **The game's text first**: `npm run text -- "<English name>"`, or `npm run text -- --key <PREFIX_>`
   (`CREST_`, `INV_NAME_`, `PANE_`, `NAME_`…). Copy it as is, capitals and typos included; curly
   quotes become straight. Put the key in a comment next to the string (`// PANE_JOURNAL`).
2. **Then the English wiki**: `https://hollowknight.wiki/w/<Page>?action=raw`, the `ESname` in its
   `{{Localisation}}` block (its `CODEname` joins it to the dump). If the wiki and the game
   disagree, the game wins.
3. **No source**: keep it in English and say so in the comment.
4. **Site's own text** (what the game doesn't say): written for the context in each language, not
   word for word. Labels copying a game element carry its text. Numbers: «50 %», «0,25 s» in
   Spanish; "50%", "0.25 s" in English. Same `{x}` placeholders in both.
5. An element showing only a game name carries `${NT}` (`translate="no"`).
6. Generated files (`js/data.js`, `js/enemies.js`, `js/journal.js`): change `tools/gen-*.js`, each
   text as `{ es, en, key }`, then `npm run data`.
7. **The other languages** (Brazilian Portuguese, Russian; `js/i18n.js` `LANGS`):
   - A game text with its key (`{ es, en, key }`, or a `// KEY` string of `js/i18n.js`) needs nothing
     more: `npm run data` puts it in `js/lang/<id>-game.js` from the dump.
   - A string the site writes goes into `js/lang/pt.js` and `ru.js` under the same id, in the same
     PR: written for the context and reviewed thoroughly, every game word in it from `npm run text`
     (its PT and RU line), the same `{x}` placeholders, a count as `{ one, few, many, other }` where
     the language needs it (`by: 'price'` when the count isn't `{n}`). Russian: put a game name where
     its case doesn't change (the dump has the nominative only): after a colon, or after a noun that
     classifies it («персонаж {npc}», «предмет «{tool}»»). Reuse the terms already in the pack (grep
     it) so a concept keeps one word. No note anywhere that it's written.
   - A label written in a generator carries `pt` and `ru` beside `es` and `en`.
   - A language in the selector carries every string: `test/languages.test.js` fails otherwise.
8. Check: `npm test` (accents or Spanish in the English, placeholders, the languages' packs) and
   `npm run text -- --audit` (which also checks the packs against the dump).
