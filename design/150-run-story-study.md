# 150. The story of your run: study

Phase 1 of "the story of your run" (21 December 2026): what the game's auto saves carry, what
the site could tell from them, how a player would hand them over, and the decisions for the look
(a variants page, `design/150-run-story-variants.html`, since removed). Built in phase 2 (section 7).
Every figure below was read on
this machine from Albert's save folder
(`~/.config/unity3d/Team Cherry/Hollow Knight Silksong/<id>/`), with `js/savefile.js` in
node, unless it says otherwise.

**Why.** On Footworn, 13 to 21 December 2026, 45% of the players who load a save are at 100% or
more, and they keep coming back. For them the 100% is done; what the site can still give is
their own game told back to them.

## 1. What an auto save is

The game calls them **Auto Saves** (`RESTORE_SAVE_SELECTION_TITLE`, «Guardados automáticos»; the
prompt is `RESTORE_AUTOSAVE_PROMPT`, "Revert to auto save?"). On disk each one is
`Restore_Points<N>/restoreData<k>.dat` (or `NODELrestoreData<k>.dat`), beside `user<N>.dat`.

**The file.** The same .NET header and AES-ECB as `user#.dat`, around a JSON
`{ data, date, version, number, identifier }`; `data` is a whole `user#.dat` in base64, encrypted
again, whose JSON is `{ saveGameData: { playerData, sceneData }, date, version, autoSaveName }`.
`read()` already unwraps both layers (`js/savefile.js`, "A restore point").

- `number`: its place in the folder's count (1, 2, 3...), per profile.
- `date`: the day it was written, `yyyy/mm/dd`, **the player's local day** (83 of 83 match the
  file's modification day in Europe/Madrid). No time of day. The file's own
  `lastModified` (which a browser `File` gives) has the minute, as long as the file wasn't copied
  in a way that resets it.
- `identifier`: the event that wrote it, as a name of the game's `AutoSaveName` enum, and
  `autoSaveName` inside: the same event as the enum's number (27 = `GAINED_HEART_BLOOM`).
- The save inside is whole: `playTime` (seconds, to the millisecond), `completionPercentage`,
  `version`, `respawnScene` and `currentArea`, every list and flag `user#.dat` has.

**When the game writes one.** Only at one of 41 milestones, read from the game's own
`Assembly-CSharp.dll` (the `AutoSaveName` enum, `NONE` aside):

| Kind | Events |
|---|---|
| Acts | `ACT_1`, `ACT_2`, `ACT_3` (the protected ones, `NODEL...`) |
| Silk Skills | `GAINED_SILKSPEAR`, `_THREADSPHERE`, `_SILKCHARGE`, `_PARRY`, `_RUNE_BOMB`, `_SILKNEEDLE` |
| Abilities | `GAINED_SPRINT`, `_BROLLY`, `_WALLJUMP`, `_HARPOON`, `_SUPER_JUMP`, `_DOUBLE_JUMP`, `_NEEDOLIN`, `_SLYTHSONG`, `_MELODY_BEAST`, `_MELODY_DEEP` |
| Crests | `GAINED_REAPER`, `_WANDERER`, `_BEAST`, `_WITCH`, `_TOOMASTER`, `_SHAMAN`, `_CURSE`, `_SEAFARER`, `UPGRADED_SEAFARER` |
| Melodies | `GAINED_MELODY_CONDUCTOR`, `_LIBRARIAN`, `_ARCHITECT`, `UNLOCKED_MELODY_LIFT` |
| Hearts | `GAINED_HEART_CORAL`, `_BLOOM`, `_HUNTER`, `_CLOVER` (Khann, Nyleth, Karmelita, the Clover Dancers) |
| Others | `GAINED_WHITE_FLOWER` (the Everbloom), `SAVED_BELLHART`, `SLAB_CAPTURED`, `OCEAN_BEGINNING`, `PRE_ARMADA` |

None is "a boss beaten" in general, "a Tool", "a bench" or "a new day": the auto saves are the
game's big steps, not a diary. `SAVED_BELLHART` and `SLAB_CAPTURED` were never written in these
games. An event can repeat (game 3 has `GAINED_RUNE_BOMB` twice, the second after the 1.0.29242
patch).

**What the game itself calls each one.** The text dump has every identifier as a key, in all 11
languages: `GAINED_WITCH` → "GotWitchCrest" / «ObtBlasónBruja», `PRE_ARMADA` → "PreHatcheryRock" /
«PreRocaEclosión», `ACT_2` → "Act2Start" / «Acto2Inicio». Those are the labels of the game's own
Auto Saves menu: genuine game text, but squashed words, not names. For a page, each event maps to
the thing it gives, with its own name and picture, all already on the site:

| Event | Name (key) | Picture |
|---|---|---|
| Silk Skills | `INV_NAME_SKILL_*` (js/data.js SKILLS) | `assets/icons/skills-inv/<id>.webp` |
| Abilities | `INV_NAME_*` (js/data.js ARTS) | `assets/icons/arts/<id>.webp` |
| Crests | `CREST_*_NAME` (js/data.js CRESTS); the Cursed Crest has no game name (OTHER_CRESTS) | `assets/icons/crests/<id>.webp`, `seafarer-2.webp` when evolved, `assets/crests/cursed.webp` |
| Melodies | `SQ_MELODY_CONDUCTOR_NAME` "Conductor's Melody", `_LIBRARIAN_` "Vaultkeeper's Melody", `_ARCHITECT_` "Architect's Melody" | `assets/icons/pieces/melody-*.webp` |
| Hearts | `INV_NAME_HEART_CORAL` "Encrusted Heart", `_BLOOM` "Pollen Heart", `_HUNTER` "Hunter's Heart", `_CLOVER` "Conjoined Heart" | `assets/icons/pieces/heart-*.webp` |
| Everbloom | `INV_NAME_WHITE_FLOWER` | `assets/icons/items/everbloom.webp` |
| Acts | `ACT_<n>_SUPER` + `ACT_<n>_NAME` ("ACT 2", "CITADEL OF SONG") | the site's Act diamond |
| The sea | `UI_MENU_EXTRA_SOS` "Sea of Sorrow", `BAY_ARMADA` "Hatchery Rock" | none of its own yet (the page borrows the masthead's compass) |
| `UNLOCKED_MELODY_LIFT` | no name of its own: "OpenCradleLift" means the Cradle's lift; written for the context | the three melodies' |

## 2. What Albert's folder holds

Four folders, **83 auto saves** (40.9 MB: 91 KB to 802 KB each, a median of 568 KB):

| Folder | Files | Numbers kept | Span | Belongs to |
|---|---|---|---|---|
| Restore_Points1 | 23 | 1, 12 (NODEL), 20 to 40 (23 NODEL) | 14 Oct 2025 to 12 Dec 2026, 0 to 64 h, 0 to 106% | user1.dat (68 h, 107%), checked |
| Restore_Points2 | 14 | 1, 2 to 14 (9 NODEL) | 25 to 27 Oct 2025, 0 to 3 h, 0 to 14% | user2.dat (15%), checked |
| Restore_Points3 | 23 | 1, 10 (NODEL), 17 to 37 (26 NODEL) | 28 Oct to 7 Nov 2025, Steel Soul, 0 to 97% | user3.dat (100%), checked |
| Restore_Points4 | 23 | 1, 8 (NODEL), 14 to 34 (21 NODEL) | 14 to 31 Oct 2026, 0 to 100% | **not** user4.dat (another player's save since 14 Dec) |

**The game keeps only the last 20.** In the three full folders exactly 20 ordinary auto saves
remain, the newest, plus every protected one (the three Acts). Game 1 lost numbers 2 to 11 and 13
to 19: from Act 2's start (14 h) to the Witch Crest (28.5 h) there is nothing, and before that
only Act 1's start. Observed, not read in the game's code; the number in the name goes on
counting. So for a finished game, which writes some 35 to 40 events, **the clock covers roughly
the second half** (most of Act 3 and the sea), and the first half has only the Acts' starts.
This is the 45% at 100%: their story's first half will always be told without hours.

**Folder N is profile N, until it isn't.** The game names the folder after the slot, but a save
copied into a slot (user4.dat here) doesn't bring its auto saves, and the old ones stay. The site
can't trust the number: it has to check that the auto saves are earlier states of that save. The
test that works on all 83: every auto save's `scenesVisited` is a prefix of the save's (and its
`playTime` is lower). Restore_Points1 to 3 pass against their user#.dat; Restore_Points4 fails
against user4.dat (5 rooms of the auto saves aren't in it), as it should. The `user#.dat.bak1`
and `user#_<patch>.dat` copies beside them are extra points of the same game when they pass the
same test (user1_1.1.33339.dat: 66.6 h, 13 Dec 2026), and not when they don't (user1.dat.bak1
is another game of slot 1).

## 3. The find that changes the scope: the save's lists keep their order

Every list in the save grows at its end and never reorders. Checked on all 79 steps between
consecutive auto saves of the four folders:

| List | In order of | Holds on |
|---|---|---|
| `scenesVisited` | the first time Hornet walked into each room | 78 of 79 (once a memory scene left the list: Memory_First_Sinner) |
| `scenesMapped` | each room's first mapping | 79 of 79 |
| `Tools.savedData` | each Tool unlocked (Silk Skills included, as Tools) | 79 of 79; no Tool is listed before it's had |
| `ToolEquips.savedData` | each Crest | 79 of 79 |
| `EnemyJournalKillData.list` | each Journal entry's first kill (bosses included) | 78 of 79 |
| `QuestCompletionData`, `Collectables`, `Relics` | each wish taken, thing picked up, relic | 79 of 79 |

So **any save alone** (the `user1.dat` a player already imports, on any browser, phones too)
already says the order of everything: the route through the 961 rooms, the order of the Tools,
the Crests and the Journal (so the bosses, by their entries). What it can't say is **when**. The
auto saves add the clock: at each, the hours, the %, the day, and how far along each list Hornet
was. Since the lists only grow, any earlier state is a **prefix** of the newest save: a past
moment is the newest save cut at those lengths.

## 4. What can and can't be told

**Reliably, from the save alone**
- The route: every room in the order she first walked in. 615 of the 960 steps in game 1 go
  through a door of `js/graph.js`, 242 more through up to four rooms already seen (she walked
  back), and 103 are rides (a Bellway, the Ventrica, the Seaswimmer): the thread breaks there.
- The order of the Tools, Crests, Journal entries (bosses with an entry), wishes, relics.
- The abilities (`has*` flags) have no list. Their place in the order can be guessed from the room
  where each is had (its map mark in `js/spots.js`): its first visit.

**Reliably, with the auto saves**
- Per auto save: the event, the day, the hours played, the %, the Act, the bench, and the whole
  state. Between two of them, exactly what came: Tools, Crests, Silk Skills, abilities, bosses
  (their `defeated*` flags, `js/spots.js BOSSES`), maps bought, Masks, Spools, the Needle. In game
  1: 14 Tools, 3 Crests and 10 bosses between Act 1 and Act 2; the Architect Crest with 6 Tools
  at 46 h, +7%.
- The Map as the game drew it then: `js/rooms.js mapView` with the `scenesMapped` prefix, the
  maps bought and the 9 `VARS` of that auto save; Hornet on that bench. The variants page does it
  with the site's own render and it reads true (Act 2 without the Abyss and the sea, the sea
  appearing at 60 h).
- The % climbing: 0, 31 (14 h), 56 (28.5 h)... 100 (49.4 h), 103 to 107 with the sea.

**Not at all, or only roughly**
- When inside an interval: rooms and Tools between two auto saves are in order but not in time
  (the page spreads them evenly).
- The first half of a finished game's clock (the game deleted those auto saves): only the Acts.
- The time of day (only the file's `lastModified`, when kept), deaths, cocoons, how often she
  went back somewhere, how long a boss took: none of it is in the save.
- The exact room of the event. `respawnScene` is the bench she'd wake at, which is the event's
  room for most (Weave_10 for Sylphsong, Ant_Queen for Karmelita) and a bench nearby for others
  (the Elegy of the Deep at Tut_04). The thing's own map mark is the right place, and the site
  has it for every one.

## 5. How a player hands them over

From the imports of 13 to 21 December 2026 (Footworn, `save-import`, 2,166 imports):

| | Imports | Share | The folder picker (`showDirectoryPicker`) | A multiple-file input |
|---|---|---|---|---|
| Windows, Chrome / Opera / Edge | 1,468 | 68% | yes | yes |
| Windows, Firefox | 315 | 15% | no | yes |
| Linux (Firefox 116, Chrome 65, others 10) | 191 | 9% | Chrome refuses `~/.config` (the live link's note in `js/live.js`) | yes |
| macOS (Safari 36, Chrome 32, others 4) | 72 | 3% | Chrome 159+ refuses `~/Library` (the live link's `blocked`) | yes |
| Android | 91 | 4% | rarely has the folder | |
| iOS | 27 | 1% | no folders | |
| ChromeOS | 2 | | | |

Every PC game (Steam and GOG on Windows, macOS and Linux, patch 1.0 onwards) writes the auto
saves. Game Pass keeps its files in `wgs` containers with long hashed names: whether its auto
saves are there and readable is **not checked** (no Game Pass save here). Consoles: none. Whether
Steam Cloud carries `Restore_Points*` to another machine is **not checked** either
(`steam_autocloud.vdf` is there; the folders' own dates moved on 12 December).

**So the way that works for everyone is a multiple-file input**, `<input type="file" multiple>`:
in the folder the import screen already sends them to, one more step into `Restore_Points1`,
Ctrl+A (Cmd+A), Open. It works over `file://`, in Firefox and Safari, and on Linux and macOS
where the picker is refused. Two additions, each with its cost:
- `webkitdirectory` (pick the folder itself) also works everywhere, but Chrome then asks "Upload
  23 files to this site?", which reads as the opposite of what the site promises.
- `showDirectoryPicker` on Windows Chromium (68%) could take the account folder once and follow
  it, new auto saves included, as the live link follows `user#.dat`. A later step.
- Drag and drop of the folder (`webkitGetAsEntry`) works in all desktop browsers, over `file://`
  too, as an extra.

The import screen could also take them in the same pick as the save: select `user1.dat` and the
auto saves together (it reads each file and tells them apart already: `read()` returns `restore`).

**Size and speed.** Game 1's 23 auto saves are 14.2 MB. Each is decrypted twice (the wrapper,
then the save inside): 185 ms each in node, **4.2 s for the 23**; `game()` on each is 3 ms. In a
browser on a desktop that's the same order; on a phone three or four times more. Three ways to
keep the page responsive, in order of value: read them one by one with a yield between, so the
story fills in as it's read (that's the animation for free); a T-table AES (the textbook one, 5 to
10 times faster than the byte-wise one `js/savefile.js` has); a worker, which over `file://` has to
be built from a Blob of the function's own source.

**What the site keeps.** Not the 23 saves: per auto save its event, day, hours, %, bench, and the
lengths of each ordered list (section 3), plus the bosses' flags, the maps bought and the Map's 9
`VARS`. About 200 bytes each, 5 KB a game, a new key of the slot (`pharloom.story` in
`js/saves.js KEYS`). The past is rebuilt from the newest save and those cuts.

## 6. The decisions (variants page)

`design/150-run-story-variants.html` (removed once built), drawn in English with the site's real
scripts and Albert's slot 1 (a seed file, never committed: it carried his saves), 24 moments (23
auto saves and user1.dat). Recommended first. **Albert picked A in all four** (21 December 2026).

1. **Where it lives.**
   - **A ★ A mode of the Map.** A switch beside the zoom, "Your run": the marks step aside, the Map
     is the game's own as it was at that auto save (it grows across the run, the sea appearing at
     60 h), Hornet on that bench, her silk thread through every room in the order she walked in
     (the last stretch bright, the rest faint), each event's picture where it happened. Under the
     map, the track. The Map is the site's key part, and the story is a story of places.
   - B Its own screen, "Your run": the place in its area's colour, huge, as Your game says
     "Resting at"; the moment; the climb under it. Striking, no map.
   - C A thin strip on Your game: the track only, a bead opening the Map at that moment. Calm,
     as Albert wants Your game, but the least of the three.
2. **How a moment reads.**
   - **A ★ The thing's own picture, its game name, the area, the hours, the % and the day**, and
     what else came since the last auto save as pictures (Tools, the bosses' Journal drawings).
   - B The picture and the hours only (the name on hover).
   - C The game's own Auto Saves label and day ("DefeatedKhann · 2025/10/20"): the game's words,
     but squashed and not names.
3. **Whether it plays.**
   - **A ★ On a press**: a second per auto save; on the Map the thread runs room by room and the
     map grows. It respects reduced motion (it jumps).
   - B Never: drag along the track or tap a bead.
   - C By itself, once, when opened, then a replay button.
4. **Before the auto saves are added.**
   - **A ★ The thread from the save alone** (every room in order, no clock) and the ask beside it:
     "Add your Auto Saves", the folder named.
   - B Only the ask.

## 7. Built (phase 2, 21 December 2026)

As picked: a mode of the Map, the thing's picture and name with the rest of the moment, play on a
press, the thread from the save before the auto saves. What it came to:

- **`js/story.js`** (no DOM): the order (`trailOf`, kept by `js/savefile.js toSnapshot` in a new slot
  key, `pharloom.trail`, each list as two base-36 digits per room over the sorted list
  `pharloom.progress` keeps: 3.8 KB at 961 rooms); the 41 events with their labels and the names of
  what they were for, each `{ es, en, key }` and checked by `npm run text -- --audit`; the cut of an
  auto save (`pointOf`); the store (`read`, `write`, `merge`, `keep`); and the thread (`links`, `path`,
  from `js/graph.js` both ways, a jump where no way of five rooms or less joins two).
- **Belonging** (`fits`): the save's first rooms are the auto save's, and at most three of its rooms
  are past them (the game takes a memory's room off the list when it ends and puts it back at the end
  when Hornet goes in again: Memory_First_Sinner on slot 3); no later than the save; and the game's
  slot (`profileID`, now in `meta`) the same. On every save here against every folder: slot 1 23 of
  23 of its own and 0 of the others', slot 2 14 of 14, slot 3 23 of 23 (22 before the memory rule),
  slot 4 (another player's) only `Restore_Points4`'s act 1 start, which every game shares: when only
  act starts fit and the rest don't, the screen keeps none.
- **The store**: `pharloom.story`, a site key of the slot (kept by a live read and by importing the same
  game again, `js/saves.js importTo`, dropped by another game's). 10.9 KB for slot 1's 23 auto saves
  (the things had and the maps bought as bits over lists kept once, the Map's 9 `VARS` as values in
  their order); twice section 5's guess, mostly the things' ids.
- **The screen**, `js/app-run.js`: the Map asks it for its switch, the game to draw, the panel in the
  legend's place, and after painting draws the thread and the beads (at a pin's size, the marks' `--k`),
  the track and the moment. A step to another auto save redraws the Map (about 20 ms at 1440); between
  them only the thread grows. On a phone the map follows the moment while it plays.
- **The pick**: a multiple-file input, in every browser and over `file://`; in headless Chrome the 38
  files of `Restore_Points1` and `Restore_Points2` with `user1.dat` were read in 4.3 s and sorted 23
  kept, 14 another game's, the save skipped. The folder picker (`showDirectoryPicker`) wasn't added:
  Chrome refuses `~/.config` and `~/Library` in it, and the file picker reaches the same files.
