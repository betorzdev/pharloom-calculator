# Combat knowledge base — Hollow Knight: Silksong

The wiki's knowledge, kept here so the site's data can be regenerated without going back to the
wiki by hand. It isn't part of the site (`index.html` doesn't load it). Built in phase 1 of the
plan (`design/00-study.md` §9).

## `data/`

| File | What it is |
|---|---|
| `pages.txt` | The pages `kb/` is built from: the Silksong categories (Tools, Crests, bosses, enemies, skills, areas, items), the gauntlets' subpages, the damage page, the Journal, Completion, Save Data and the rest. `Category:` and `Prefix:` lines expand |
| `fetch-wiki.py` | Downloads the raw wikitext into `raw/`: `npm run kb` (every page in `pages.txt`), or `python3 kb/data/fetch-wiki.py "Page name"`. Redirects are saved under the title asked for |
| `raw/` | 665 pages of wikitext, `<Title>.wiki` with `/` and spaces as `_`. Committed, so the generators run offline and a re-fetch after a patch shows up as a diff. The last 143 (31 October 2026: `Category:Wishes`, `Category:NPCs (Silksong)` and the places the Map's requirements cite, Bellway, Songclave, Ventrica, Wishwall…) are what `tools/gen-requires.js` reads and cites |
| `completionist/` | Br3zzly/silksong-completionist's dictionary (MIT, its `LICENSE` beside it), at the commit in `SOURCE`: `npm run collectibles`. Only its facts are used (each thing's save field and Act), not its prose |
| `game/pickups.json` | Where the game has each item picked up or given, which scenes' scripts name an ability's flag, where each NPC stands, each of those objects' place in its scene, each scene's size and each bench: `tools/extract-pickups.py` from the game's own scene bundles (needs the game installed; committed, so `npm run data` runs offline). `tools/gen-spots.js` reads it |
| `game/gating.json` | What decides whether each thing the save keeps per room can be had: the flags a way's own components set instead of its bool, the other lock of a door, what the game takes away (Act 3, a flag), what only Steel Soul or the normal game has, what only the demo has or the scenes never switch on, the doors a key opens, what lies wholly off its room, the covers the save never keeps, the wish that opens a way each time its room loads (`wish`), the scenes that are memories (`memories`), and which world (before Act 3 or in it) each person and Wishwall is in: `tools/extract-gating.py` from the same scene bundles (needs the game installed; committed). `tools/gen-spots.js` and `tools/gen-gauntlets.js` read it |
| `game/entrances.json` | Every TransitionPoint (a door, an edge, a drop) by the scene it leads into, with its place in its own scene: `tools/extract-entrances.py` from the same scene bundles (needs the game installed; committed). `tools/map-point.js` puts what's inside an interior at its door |
| `game/reelbugs.json` | Sea of Sorrow's fishing: the sixty reelbugs, what each water and lava holds with its weights, where each is and the stretches of its surface in the open: `tools/extract-reelbugs.py`, whose header says how the game catches (which also makes their pictures) |
| `game/map-drawn.json` | Where the Map draws each room open, a bit per pixel: `tools/map-drawn.py` from `js/map.js` and its sheet (`npm run refresh`'s `map` step; committed). `tools/map-point.js` `drawn` reads it, so a water isn't put in the rock |
| `game/wanted.json` | The scene objects a save's checks name, whose place the extractor keeps: `node tools/spots-wanted.js`, run before the extractor |
| `all_text.json` | The game's text dump, downloaded by `npm run text` (not committed; `.gitignore`), or made from the game by `tools/extract-text.py` (below) |
| `art/` | The sprites `npm run palette` measures for `design/02-silksong.md` (not committed: Team Cherry's art) |

## From here to the site

`npm run data` runs the generators in `tools/`, which read `raw/` and the dump and write
the site's data files. None is edited by hand:

| Generator | Writes | From |
|---|---|---|
| `tools/gen-data.js` | `js/data.js` | The Tools page and each Tool's infobox, each Crest's infobox, Eva's page, the damage page's Needle, Needle Strike, Tools, Silk Skills and Modifiers tables |
| `tools/gen-enemies.js` | `js/enemies.js` | The damage page's two master tables (health, black-threaded health, five modifiers per row) and each boss page's *Behaviour and Tactics* (attacks, `{{Damage}}`, `{{Stagger}}`) |
| `tools/gen-journal.js` | `js/journal.js` | The *Hunter's Journal (Silksong)* table (order, kills, notes) and the game's `NAME_`, `DESC_`, `NOTE_` texts |
| `tools/gen-collectibles.js` | `js/collectibles.js` | `completionist/`, joined to `js/data.js` and `js/journal.js` by the game's English name: the save's names for the Tools, Crests and Journal entries, and the loose pieces with their checks |
| `tools/gen-spots.js` | `js/spots.js` | `game/pickups.json`, `completionist/` and the site's generated data: the room where the Map draws each thing, the extras beyond the 100% with their checks, the bosses, vendors, people, Bellshrines and maps |
| `tools/gen-requires.js` | `js/requires.js` | The site's generated data (each wish's test and what it waits for, each thing's way and keys, what a fight waits for, the Acts), the areas' "How to Access", the wishes' prerequisites and the things' location tables, and its hand table with each row's page: what each Map mark, area and wish asks first (`design/00-study.md` §4.10) |
| `tools/gen-reelbugs.js` | `js/reelbugs.js` | `game/reelbugs.json` (`tools/extract-reelbugs.py`, the game's files), `game/map-drawn.json`: the sixty reelbugs, the waters that hold them and how likely each is there |
| `tools/gen-achievements.js` | `js/achievements.js` | `game/achievements.json` (`tools/extract-achievements.py`, the game's Achievements List) and the dump's `<KEY>_NAME`, `<KEY>_DESC`: the 56 achievements in the game's order, which are hidden; what each asks of a save is `js/feats.js`, by hand |

Shared by them: `tools/wiki.js` (pages, templates, `{{Localisation}}`, tables with rowspans),
`tools/names.js` (the game's names by key, by English, and a page's Journal key),
`tools/gating.js` (`game/gating.json`, checked against `game/pickups.json`) and
`tools/emit.js` (the output files).

## After a game patch: `npm run refresh`

One command brings every generated file to the installed game's patch (`tools/refresh.js`, its
header has the options): the text dump, the wiki, the completionist's dictionary, the
extractors that read the game's files (`tools/extract-*.py`), the wiki's art, the Map marks'
sizes, `npm run data` and `npm run pages`, in the order their inputs ask for
(`npm run refresh -- --list` prints each step with what it reads and writes). It needs the game
installed (Steam's folder is found by itself; else `--game=<dir>`) and a Python with UnityPy:

```sh
uv venv /tmp/unitypy && uv pip install --python /tmp/unitypy/bin/python UnityPy numpy scipy Pillow dnfile dncil pycryptodome
npm run refresh                          # about an hour; --python=<file> for another venv
```

The order, and why:

1. `text`, `wiki`, `completionist`: the network sources (`--offline` skips them).
2. `items`, then `wiki-data`: `tools/extract-tools.py` lists the game's own Tools and Crests
   (`kb/data/game/tools.json`: save names, name keys, colours, which count for the %, and the figures the wiki leaves
   TBD for Sea of Sorrow's), which the
   generators fall back on when the wiki or the completionist trails a patch (Sea of Sorrow's five
   Tools, 12-Dec-2026), and `tools/extract-journal.py` its Journal (`kb/data/game/journal.json`: the
   entries in order, the kills each needs, which Nuu's reward needs, and the health and modifiers of
   the expansion's enemies), for the same reason. Then `js/data.js`, `enemies.js`, `journal.js`, `collectibles.js`, since
   the extractors read them (Crests' slots, the Journal's keys, the enemies' health, the save names).
3. `wanted`, then `scenes`: `tools/spots-wanted.js` lists the objects the save checks name, which
   `tools/extract-pickups.py` places; then `extract-gating.py` and `extract-entrances.py`, which
   must be of the same patch (each writes `patch`; `tools/gating.js` and `tools/map-point.js`
   stop `npm run data` while they differ: one patch's checks are never joined to another's places).
4. `map` (reads pickups.json), `graph` (reads `js/map.js`), `journal-rooms` (reads the map and the
   graph), `quests` (the graph, the map, the dump), `shops` (`js/collectibles.js`), `people`,
   `wishes` (and the hunts), `combat` (hero, stagger, phases, enemy damage).
5. `wiki-art`, `game-art` (the Crests read the icons' sizes; the benches the wiki's bench art),
   `marks` (`tools/fit-marks.py` measures every picture a mark shows).
6. `data`, `pages` and `clean-map` (`tools/clean-map.js`: the whole Map with no marks, served at
   `/map/pharloom-map.png` for whoever asks for the clean map; needs Chrome); then it checks the one loop in the chain: if `npm run data` changed
   `wanted.json`, the scenes were read with an old list, and it says to run again `--from=wanted`.

A step that stops is the run doing its job on a new patch (a Tool the wiki's tables don't know, a
fix in `js/map-fixes.js` or a row in `tools/gen-requires.js` whose mark can't follow its list): fix what it says, then `npm run refresh -- --from=<step>`; `--cache=<dir>`
keeps the slow scans of that patch (under `<dir>/<patch>/`) so the rerun is quick. When it ends,
read the diff, run `npm test` and `npm run text -- --audit`, and `npm run check-pack` on new saves.
Left out on purpose: `extract-battles.py` (prints, writes nothing), `extract-knight.py` (Hollow
Knight's), `site-icons.py`, `site-card.py` and `measure-palette.py` (the site's own look, not the game's data).

**The text dump's plan B.** The dump is pinned to the translator's commit for 1.1.33339
(`tools/game-text.js` `DUMP`, `PATCH` and `SHA`; `npm run text` flags a local file that isn't it), and the run stops when the game is another patch. If
stradivari96/silksong-translator has the new patch, move the pin (with the new file's `SHA`) and delete `all_text.json`; if
not, `npm run refresh -- --text=game` makes the dump from the game with `tools/extract-text.py`
(the same TextAssets, cipher and shape the translator uses). On 1.0.30000 it reproduces the
pinned `all_text.json` byte for byte (11 languages, 5,597 English keys).

**Rehearsed on 30 November 2026** (1.0.30000, before Sea of Sorrow): see `design/00-study.md`
§9, "The update rehearsed", for what ran, how long each step took and what came out different.

## Source and reliability

Everything comes from **`hollowknight.wiki`** as raw wikitext, fetched on 27 September 2026 for
patch 1.0.30000. The wiki disagrees with itself in a few places (`design/00-study.md` §8): the
generators take the damage page's numbers. Its own disclaimer applies to the master tables:
enemies with several health values (a summon inside a boss fight) aren't fully explored. The
Spanish names are the game's own, by key, not the wiki's `ESname` where they differ (Moss
Mother: «Madremusgo», not «Madre Musgo»).
