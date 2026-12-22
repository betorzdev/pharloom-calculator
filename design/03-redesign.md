# The UI and UX review: plan and status

A review of the whole site's look and behaviour, started on 28 September 2026 at Albert's
request. It goes **from the most global to each tab**, one step at a time, and every step is
decided by Albert between options, never assumed. This file is the thread: any agent picking
the work up reads it first, then the step it's on.

## How each step goes

`/design-round` (`.claude/skills/design-round/`) runs these steps as a checklist.

1. **Look at the site as it is.** Screenshots of the step's screens at 1440 px and 390 px
   (headless Chrome over `file://`: `google-chrome --headless=new --window-size=1440,2200
   --screenshot=… "file://…/index.html#view=<v>"`), and the code behind them (`css/app.css`,
   `js/app*.js`).
2. **Think the redesign through**: what's wrong or weak, against `01-web.md` (the rules) and
   `02-silksong.md` (the game's measured visual language), and what the game itself does on the
   equivalent screen.
3. **Look at the sibling**, hallownest-calculator (`../hollownest-calculator/`, live at
   betorzdev.github.io/hallownest-calculator/): what it solved on the same piece, and whether it's
   worth bringing over. Its `design/` has the earlier rounds (`10-restructure.md`,
   `11-components.md` and the `*-variants.html`).
4. **Draw the options** in `design/NN-<step>-variants.html`: the site's real CSS
   (`<base href="../">`, `css/tokens.css`, `css/app.css`), real data from a save, and a bar at the
   bottom where every open decision is a numbered row (1, 2, 3...) and every option a lettered
   button (A, B, C...), the recommended one marked ★, switching live, plus the width; the choice in
   the URL (`?v=b&w=390`). Every option checked by screenshot at both widths. Not part of the site:
   `index.html` doesn't load it, as `kb/` and the rest of `design/`. The page is a working tool:
   it isn't committed, and it's deleted once the step is built (pages 04 to 25 predate this).
5. **Propose with the option selector** (AskUserQuestion, not plan mode): open the page in the
   browser, name its file, say in one line what each decision is about, the recommended option
   first. Albert decides.
6. **Build what was decided**, update `docs/guide.md` if the page changed, `npm test`, and mark
   the step here (status, decision and date). Then a branch and a PR (`/finish`).

## The steps

| # | Step | Status | Variants |
|---|---|---|---|
| 1 | **The shell**: header, screen bar (desktop and phone), the screen's frame and title, footer and About, the atmosphere | **Built** (28 Sep) | [`04-shell-variants.html`](04-shell-variants.html) |
| 2 | **The components**: the four buttons, choose-one, on/off, search, lists and rows, tags, notices, empty states, the toast | **Built** (28 Sep) | [`05-components-variants.html`](05-components-variants.html) |
| 3 | Your game (`home`) and Saves (`saves`) | **Built** (28 Sep; the lists, 11 Oct; the calm round, its light and its map, 14 Oct; the summary, 16 Oct; the doors without a save, 12 Dec; Free mode's marks, 15 Dec) | [`06-home-variants.html`](06-home-variants.html), `26-game-lists-variants.html`, `71-your-game-variants.html`, `73-your-game-light-variants.html`, `76-your-game-map-variants.html`, `89-your-game-summary-variants.html`, `132-home-free-variants.html` (kept out of the repo), `143-free-marks-variants.html` (drawn, not kept) |
| 3b | Game Pass in Saves' import view: a fourth system tab, the picker without its filter there, the error's hint | **Built** (30 Nov; Albert chose 1A, 2C, 3C) | `125-gamepass-import-variants.html` (kept out of the repo) |
| 3c | Saves' import view in few words, and following the game told by what it gives: the steps as keys in a row (no lead, no folder paragraph), under «Choose file» Hornet resting at her bench → the profile with one line («updates itself every time you rest at a bench»), greyed where the browser can't follow the file with where it can as tags (Chrome, Edge, Opera on Windows, macOS; «Not on Linux»); the preview's on/off one line | **Built** (1 Dec; first round, 120, none; second round Albert chose 1A, 2A, 3A, 4A) | `120-live-unsupported-variants.html`, `121-live-unsupported-variants.html` (kept out of the repo) |
| 4 | Inventory (`game`) | **Built** (28 Sep; purse, masks and silk 11 Oct; Free mode's start 13 Oct; third round 13 Oct; the materials and the lent Tools 14 Oct; the review's round 14 Oct; the Silkeater 18 Oct) | [`07-inventory-variants.html`](07-inventory-variants.html), `29-inventory-variants.html`, `42-free-mode-start-variants.html`, `43-inventory-round3-variants.html`, `49-inventory-materials-variants.html`, `51-lent-tools-variants.html`, `62-inventory-variants.html`, `91-silkeater-variants.html` |
| 5 | Progress (`progress`) | **Built** (28 Sep; two tabs 11 Oct; at first sight, the leftovers and the steps in the game's words 13 Oct; the 100%'s look and a Tasks tab 14 Oct; the task's picture on the road, Tasks' pins to the Map and the main objectives' head 15 Oct; each wish's state from the save 15 Oct; the road's one list 15 Oct; the road to Act 2 as the whole route 16 Oct; Act 3's too 16 Oct; the guide's too 16 Oct; the road to Act 2 fixed, with the Phantom's way beside it, 16 Oct; the Silk and Soul step lighter, 21 Oct; Tasks as the three Wishwalls 21 Oct; every closed row's pictures 22 Oct; a pin per group, here and on the Inventory and the Journal, 22 Oct; the wishes for points open in place, 24 Oct; Tasks' people as rows, 24 Oct; Act 3's road to the end, 25 Oct; why a wish isn't posted yet, 31 Oct; a guide, not lore, 31 Oct; the bar's second round open) | [`10-progress-variants.html`](10-progress-variants.html), `75-progress-100-variants.html`, `78-task-pins-variants.html`, `79-road-task-variants.html`, `80-main-objectives-emblem-variants.html`, `81-task-states-variants.html`, `82-road-list-variants.html`, `83-road-route-variants.html`, `84-road-route-act3-variants.html`, `90c-act2-road-variants.html`, `103-silk-soul-step-variants.html`, `104-tasks-variants.html`, `104b-tasks-look-variants.html`, `105-progress-strip-variants.html`, `106-group-pins-variants.html`, `97-road-points-links-variants.html`, `110-tasks-givers-variants.html`, `111-act3-road-variants.html`, `117-tasks-why-variants.html`, `118-guide-not-lore-variants.html` |
| 6 | Map (`map`) | **Built** (28 Sep; the selector 11 Oct; Passages, the wishes and objectives 11 Oct; the groups 12 Oct; its ground 14 Oct; counts, names and the card 14 Oct; the marks' size 14 Oct; a room's parts not mapped 14 Oct; what you already have 15 Oct; the Journal's enemies, every room 16 Oct; the switches' contents 16 Oct; the save checks 16 Oct; their leftovers 16 Oct; the way out of a pin's focus 24 Oct; the Act filter 24 Oct; the focus's long name 24 Oct; the switches off 24 Oct; the givers' figures 25 Oct; the Act filter's «All» 25 Oct; the legend's groups 30 Oct; a guide, not lore, 31 Oct; the card, 31 Oct; the done tick, 31 Oct) | [`12-map-variants.html`](12-map-variants.html), `50-map-ground-variants.html`, `64-map-variants.html`, `70-mark-size-variants.html`, `74-map-parts-variants.html`, `77-map-had-variants.html`, `87-map-contents-variants.html`, `86-map-save-checks-variants.html`, `89-map-leftovers-variants.html`, `96-map-pin-exit-variants.html`, `98-map-act-filter-variants.html`, `107-focus-name-variants.html`, `109-legend-contrast-variants.html`, `108-giver-figures-variants.html`, `112-act-filter-variants.html`, `113-map-legend-groups-variants.html`, `118-guide-not-lore-variants.html`, `119-map-card-variants.html`, `120-map-tick-variants.html` |
| 7 | Journal (`journal`) | **Built** (28 Sep, three rounds; the controls 13 Oct; the pin to the Map 14 Oct; every room of an entry 16 Oct; Free mode's marks 15 Dec) | [`15-journal-variants.html`](15-journal-variants.html), `48-journal-controls-variants.html`, `69-map-button-variants.html`, `145-journal-marks-variants.html` (drawn, not kept) |
| 8 | Crest (`tools`) | **Built** (28 Sep; the slots as the game draws them, 13 Oct; middle widths 14 Oct) | [`18-crest-variants.html`](18-crest-variants.html), `43-crest-review-variants.html`, `52-crest-hud-variants.html` (kept out of the repo) |
| 9 | Combat (`fight`) | **Built** (28 Sep) | [`21-combat-variants.html`](21-combat-variants.html) |
| 10 | **Built** (28 Sep) · The static pages (`tools/pages*.js`: `bosses/`, `es/jefes/`, the landing folders): they inherit steps 1 and 2; only what's theirs | To do | |
| 6c | The Map's people: everyone in the world and every place that sells | **Built** (11 Oct) | `30-map-people-variants.html` (kept out of the repo) |
| 6b | The Map's admin mode (`#view=map&admin=1`): the panel, adding, the save check, hide and delete, the marks | **Built** (11 Oct) | `30-map-admin-variants.html` (kept out of the repo) |
| 1c | The site's icon: the favicon, the home-screen icon | **Built** (14 Oct) | `72-site-icon-variants.html` (kept out of the repo) |
| 1d | The donation link (Ko-fi) | **Built** (18 Oct; the caravan flea, 24 Oct; the ask under Your 100%, 30 Nov; the ask in the bar, no flea, 12 Dec; a stop on a phone's bar, 21 Dec) | `94-donate-variants.html`, `94b-donate-variants.html`, `99-support-nudge-variants.html`, `121-kofi-ask-variants.html`, `128-kofi-clear-variants.html`, `128b-kofi-bar-variants.html`, `147-kofi-phone-variants.html` (kept out of the repo) |
| 1e | Sea of Sorrow's notice (Silksong's free expansion) | **Built** (30 Nov), gone 12 Dec (its place went to the donation's ask, step 1d) | `122-sos-notice-variants.html` (kept out of the repo) |
| 1f | Your game on your phone: the save from the computer to a phone in a QR code | **Built** (30 Nov) | `124-phone-handoff-variants.html` (kept out of the repo) |
| 1g | Sea of Sorrow's completion past 100% (107): where its seven points go and how the figure shows (Your game, Progress's ring, card and split bar) | **Built** (12 Dec; Albert chose 1A, 2A) | `126-completion-above-100-variants.html` (kept out of the repo) |
| 6d | Sea of Sorrow's open sea on the Map: where the ten islands go, «Whole map» off over them, the Seaswimmer's stops | **Built** (12 Dec; Albert chose 1A, 2A, 3A) | `127-open-sea-map-variants.html` (kept out of the repo) |
| 1h | Sea of Sorrow being added: a notice on the screens that still lack it | **Built** (12 Dec; Albert chose 1A, 2A, text A) | `129-sos-in-progress-variants.html` (kept out of the repo). Gone the same day, with phase 2 in |
| 1j | The repo's links: in the header, the footer's last row, the star and where to report a bug | **Built** (14 Dec; Albert chose 1A, 2A, 3A, 4A) | `140-github-link-variants.html` (drawn, not kept) |
| 1k | Share: sending the site to someone, and the picture its link shows | **Built** (14 Dec; Albert chose 1A, 2A) | `141-share-variants.html` (drawn, not kept) |
| 6f | A reelbug's waters: the best or all of them, and what the % is | **Built** (13 Dec; Albert chose 1A, 2A, 3A, 4A; then 1A, 2B) | `133-reelbug-waters-variants.html`, `133b` (drawn, not kept) |
| 6g | What else bites: the strings, bundles and the core, where they're listed, how the Map shows the ones had once | **Built** (13 Dec; Albert chose 1A, 2A, 3A) | `134-fishing-catches-variants.html` (drawn, not kept) |
| 6h | Reelbugs before the Journal on the screen bar (it matters more, Albert); on a phone the Journal's tab still holds both, Reelbugs first in its second row, with no count as it stands for two things | **Built** (13 Dec; his own answer, over A, B and C) | `135-phone-tabs-variants.html` (drawn, not kept) |
| 6i | A wish in progress on the Map: what it asks for and a hunt's best rooms, on by themselves; each wish its own pin on the giver's card | **Built** (13 Dec) | `136-hunt-marks-variants.html` (deleted once built) |
| 6j | The fishing made clearer: what's caught and not given, the marks of a water, the things that aren't reelbugs, the lure | **Built** (13 Dec; Albert chose 1A, 3B, 5A; then 1A, 2A, 3A, 4A) | `137-fishing-clarity-variants.html`, `137b` (drawn, not kept) |
| 6k | Marks a player's save showed wrong: ways a wish opens, a closed memory, a gauntlet that can't come, map pieces nobody reaches | **Built** (13 Dec; no options drawn, the game's rules) | |
| 6l | The reelbugs' best waters on the Map: their marks no bigger than the rest | **Built** (13 Dec; Albert chose 1A, 2A) | `139-best-water-variants.html` (drawn, not kept) |
| 6m | The reelbugs in the game's own order, to find which one is missing | **Built** (14 Dec; Albert chose 1A, 2A, 3A; then 4A) | `141-reelbug-board-variants` (drawn, not kept) |
| 6n | The reelbugs marked by hand in Free mode: how a box and the species' page share a tap, Scratch's board, the Map card | **Built** (15 Dec; Albert chose 1A, 2B, 3A, 4A, 5A) | `146-free-reelbugs-variants.html` (drawn, not kept) |
| 1i | Sea of Sorrow is in: a band on the front page, a line under the title | **Built** (13 Dec; Albert chose 1A, 2A, 3C) | `132-sea-mark-variants.html` (drawn, not kept) |
| 6n | The detail cards, a reelbug's and a Journal entry's: a small screen framed as its tab with its name on the plaque, the picture never larger than its own pixels and beside where it stands, the guide under it | **Built** (15 Dec; first round, 142, set aside: a reelbug's picture blown up twice blurred; second round Albert chose 1A, 2A, 3A, 4A, 5A) | `142-detail-cards-variants.html`, `142b` (drawn, not kept) |
| 5a | Free mode gets an Act: a box on every road step, main objective and wish; the Act from what's marked, the Map on it | **Built** (15 Dec; Albert chose 1A, 2A, 3A, 4A, 5A, 6A) | `144-free-act-variants.html` (drawn, not kept) |
| 6o | The Linecaster's three lures: which one each reelbug bites, the one the save has on, a water's card by lure, the Map's Reelbugs switch by lure | **Built** (21 Dec; Albert chose 1A, 2A, 3A, 4A) | `147-lures-variants.html` (drawn, not kept) |
| 6q | The way to one mark, from its card: the thread, the stations, what's shut, with no save | **Built** (22 Dec; Albert chose 1 A, 2 A, 3 A, 4 A, 5 B) | `152-way-to-variants.html` (drawn, not kept) |
| 6r | A group's route: from its pin's focus, and the Map's thread with nothing of the 100% on | **Built** (22 Dec; Albert chose 1 B, 2 A, 3 A, 4 A) | `153-group-route-variants.html` (drawn, not kept) |
| 5b | The game's achievements in Progress: where they live, the list, the secret ones, Speed Completion's 30 hours, shared.dat | **Built** (21 Dec; Albert chose 1A, 2A, 3A, 4A, 5A) | `149-achievements-variants.html` (drawn, not kept; the research in [`149-achievements-study.md`](149-achievements-study.md)) |

## Step 1 · The shell

### What there is (28 September 2026)

- **Header**: the language on the left (EN ES), the title centred in Cinzel 900, the save
  selector on the right (Hornet at a bench and «Select save»). Nothing above the title. About
  150 px of header and bar before any content.
- **Screen bar**: seven tabs in Spectral, lowercase, `Your game · Inventory · Progress · Map ·
  Journal | Crest · Combat`, sticky, Hornet walking to the current one. No figures on it.
- **The screen**: a black plate (`--inv-bg`) with four L-shaped corner brackets, and the tab's
  own name repeated as its title (Cinzel caps over the rule with the diamond): about 90 px on
  every screen that the bar already says.
- **Footer**: three centred lines under a hairline. **About** (only on the page's own screen
  and language): the SEO text, the FAQ and the links to the landing pages.
- **Atmosphere**: the main menu's red light from the bottom, the vignette, 40 embers, the grain.
- **Phone (390 px)**: the title on the left, Hornet with «Saves» and the language on the right;
  the seven tabs wrap into two rows and **Combat is left alone on the second one**
  (`css/app.css` already says the fold into one tab "waits for the screens to exist": they
  exist now).

### What the sibling has that this doesn't

- A **filigree over the title** (the Hall of Gods tablet's header, the game's own art) that
  lights up on hover: the header has a crown and the title reads as the way home.
- **Share** next to the language, in the header, instead of inside one screen.
- **Figures on the bar**: `Progress 65%`, `Journal 2/146`, when a save is loaded.
- **On a phone, the tools fold into one tab** with a second row for its screens (and Your game
  / Inventory the same way), so the bar is always one row.

### What's weak

1. The header spends a lot of height and says little; the title has no ornament where every
   screen below is framed in filigree.
2. The screen's title repeats the tab. The frame's L brackets are the generic ones; the game's
   pause menu frame is a filigree, not a bracket.
3. The phone bar wraps; one tab alone on a second row reads as a bug.
4. The bar doesn't tell you anything about your game (the sibling's figures).

### The options (drawn in `04-shell-variants.html`)

- **Header**: A · as now, tighter, with a drawn filigree over the title (the sibling's crown in
  the pause menu's white); B · one row, the title small on the left, the tabs, the language and
  the save on the right: one sticky bar of 64 px; C · the pause menu: the tabs as the game's
  pane names, in Cinzel capitals, centred, the current one lit between the menu's pointers.
- **The screen's frame and title**: A · as now; B · no repeated title (the bar says it): the
  frame keeps its corners and the head only holds the screen's own controls; C · a drawn
  filigree frame with the title set into its top edge, as the pause menu's.
- **The phone's bar**: A · wrap (as now); B · the tools folded into one tab with a second row
  (the sibling); C · a bar at the bottom with the game's icons, in reach of the thumb;
  D · one row that scrolls sideways, faded at the edges.
- **Figures on the bar** (the sibling's): on or off.

### Decision (28 September 2026)

Albert chose **header A**, **frame C**, **phone bar B** and **figures on**. Built:

- **Header**: the drawn crown (`CROWN` in `js/app.js`, `.mh-crown`) over the title, in two rows
  as the sibling's (the brand spans both, subgrid); it lights up on hover and hides on a phone.
- **Frame**: `App.brackets` is now the inset filigree line (`.frame-line`) and the curl at each
  corner (`.bk`, one drawing mirrored with `scale`); `App.screenHead` sets the title on the line
  between two diamonds, and what went under the title (notes, choices, Share) opens the screen in
  `.screen-lead`. Tokens: `--lamp-frame`, `--frame-inset`, `--frame-corner`. Saves draws its own
  plate, so its `.screen` has no padding.
- **Phone bar**: the sibling's fold, ported (`index.html`, `renderNav`): `#nav-tools` («Build»:
  "Tools" would be the game's Tools; the site already says «build» in both languages),
  `#nav-sub` and `#nav-sub-game`, `--sticky-h` by `:has()` while a second row shows.
- **Figures**: `paintNavNums` in `js/app.js`, from `SS.completion.count` and `App.bookDone` /
  `App.bookTotal`; empty (and hidden) in Free mode.

Left for later steps: the footer and the About block weren't touched (step 3, Your game, is
where the About shows); the gap between the header and the bar could still shrink.

### Retouch, the screen's title (28 September 2026)

Albert likes the title on the frame's line, but it reads as sitting on a black rectangle: its
knock-out box (the plate's black, to cut the line) shows its upper half on the page's red, and
the plate itself runs a few pixels past the line, a black band above it. Drawn in
[`11-title-variants.html`](11-title-variants.html), all with the plate only inside the line:
A · the line cut, no box; B · inside the plate, under the whole line; C · a cartouche (the title
in its own small filigree frame); D · the soft cut (the box fading out); E · on the page, above
the frame, with its rule.

Albert liked A but wants it with a frame of its own; a second round on A's base, in the same page:
A1 · the needle's ends (the cut line ends in the button's filled diamonds); A2 · the curls (a
small filigree curl either side, the crown's); A3 · the plaque (a thin double outline with
pointed ends, the line meeting its points); A4 · the arch (the line rises over the title and
back down); A5 · the pointers (the game's menu fleurs either side).

Albert chose **A3 · the plaque**. Built: `App.screenHead` carries the plaque (an inline SVG, two
hexagon outlines stretched to the title); the plate's black is drawn by `.frame-line` itself, so
nothing black shows past the line; the top line is two halves stopping at the plaque's points,
`--title-half` measured per shown screen by `sizeTitles()` in `js/app.js` (on render, resize and
font load). Saves' own plate (`.saves-body`) works the same way.

## Step 2 · The components

### What there is (28 September 2026)

The component system came over from the sibling as it was (its `design/11-components.md`, six
rounds): four buttons (`.btn`, `.text-btn`, `.icon-btn`, `.disc-btn`), choose one (`.seg`),
on/off (`.check`), search (`.search`), tag (`.tag`), notice (`.banner`), empty (`.empty`) and the
toast. The tokens hold: no loose colour, tracking or font size in `css/app.css`. In use:
`.btn` 15 times, `.check` 11, `.text-btn` 10, `.seg` 8; `.icon-btn`, `.disc-btn` and `.chip`
never.

### What's weak

1. **Choose one, small**: the Crest screen's levels (0 1 2 3 4, five of them in a column) and the
   Map's zoom are words over four-pixel marks: they barely read as controls and are small to hit.
2. **On/off in a row**: the Map's ten layers are ten filled bone squares, the brightest thing
   above the map.
3. **The menu button** is Hollow Knight's box with its corner brackets. Silksong's menus are
   unboxed capitals between pointers (the site already does it for the save selector and the
   slots) and its frames end in diamonds.
4. **Section heads**: the block title (`.ct-h`) is used on every screen, and the label over a
   control has two classes that say the same (`.lbl` at `--track-label`, `.ct-k` at
   `--track-caps`).

### The options (drawn in `05-components-variants.html`)

- **Choose one**: A · as now; B · the game's selection, white on a bone plate; C · the upgrade
  pips, a hollow diamond under each, filled and lit on the chosen one.
- **On/off**: A · as now; B · the diamond, hollow off and lit on; C · a quiet tick, the square
  unfilled.
- **Menu button**: A · as now; B · the game's menu item (no box, the pointers); C · the needle's
  frame (two rules closed by a diamond at each end).
- **Section heads**: A · as now; B · led by the diamond, the rule fading out; C · centred between
  two short rules.

Whatever is chosen, two fixes go with it: `.ct-k` becomes `.lbl` (one label class, one tracking),
and the small choose-one gets a `--ctl-sm` wide hit area.

### Decision (28 September 2026)

Albert chose **choose one C**, **on/off B**, **menu button C** and **section heads B**. Built,
all in `css/app.css` on the existing classes:

- **`.seg`**: the pip is each button's `::after` (`--diamond` on the accent's line), filled with
  `--accent` and `--glow` on the chosen one; `min-width: var(--ctl-sm)` for the hit area. The
  header's language (`.langsel`) keeps the plain underline.
- **`.check`**: `.check-box` is the diamond (12 px, rotated), no tick (its `svg` is hidden), filled
  and lit when on.
- **`.btn`**: rules above and below only; `::before` / `::after` are the end diamonds on `--bk`,
  filled on `.btn-primary` and under the finger. The corner brackets (`--bk-len`) are gone.
- **`.ct-h`**: the hollow diamond in front and the rule fading out (`::before`, `::after`).
- **One label class**: the Crest screen's `.ct-k` is `.lbl` now.

Seen after building: with every Map layer on, the ten lit diamonds are still the brightest thing
over the map, though smaller than the squares were; step 6 (the Map) can decide whether the
layers' row wants less glow.

## Step 3 · Your game and Saves

### What there is (28 September 2026)

Seen with the author's four real saves loaded (15% to 100%, one Steel Soul) and in Free mode.

- **Your game, with a save**: a line with the Act, the time and the rosaries; the 100% large,
  checked against the game's own figure; the ten categories as bars; the Journal count; "Since
  the previous save" when the followed file brought a new one; the road to the next Act as a
  link. Under the screen, the About block (the page's SEO text) always shows on this screen.
- **Your game, Free mode**: Hornet resting, «Bring your game», Import and Saves.
- **Saves**: the game's profile screen, four slots and Free mode; each slot with its masks, Act,
  completion, Journal, Needle and its two actions. It reads well and follows the game.

### What the sibling has

The start screen was rebuilt around the save (`design/10-restructure.md`, variant C, "the
bench"): the area's title card ("Resting at City of Tears") on the area's own light, the Knight
at the bench, four figures, *Since last time*, the shade, *missing near your bench*, and cards
into the other screens; with no game, the invitation beside an example of what a save shows.

### What's weak

1. With a save the screen is only figures: no Hornet, no place, no way on. The data is there
   (`g.bench`, `g.area`, `SS.rooms.areaOf`, the Map's *missing near you*, `CO.AREAS` for the
   names, the area lines measured in `02-silksong.md` §4) and unused here.
2. The ten categories are bars that lead nowhere and don't say what's missing.
3. The About block (long SEO text) sits under your own game every visit.
4. Free mode says what to do but not what you'll get, nor what works without a save.

### The options (drawn in `06-home-variants.html`, sample figures from Save 4)

- **With a save**: A · the profile, refined (the categories as ways into Progress with what
  each lacks; *since last time*, *near your bench* and the Journal beside); B · the bench (the
  sibling's: the area's title card on its map light, Hornet, four figures, then three columns);
  C · the HUD (the Crest wheel, masks and spool as the game draws them, the 100% as ten tiles
  with the game's pictures and pips).
- **Without a save**: A · as now; B · the invitation in three steps beside an example (the
  sibling's); C · the invitation and the four ways in that need no save.
- **Where next** (cards into Progress, Map, Journal, Crest): on or off.
- **About**: always open, or folded behind a disclosure when a save is loaded.

### Decision (28 September 2026)

Albert chose **with a save B · the bench**, **where next on** and **About folded with a save**.
For Free mode none of the three: «Bring your game» is too much text and not attractive, so a
second round was drawn (below). Saves reads well and stays as it is.

Built (with a save):

- **Area light**: `--area-<id>-fill` / `--area-<id>-line` in `css/tokens.css` for the save's area
  ids, from `02-silksong.md` §4; Coral Tower takes the Sands of Karak's; Songclave, the Exhaust
  Organ, the Red Memory and Wisp Thicket's line (not measured) fall back to the spotlight.
- **`js/app-home.js`**: the card («Resting at», the area of the bench by `SS.rooms.areaOf`, the
  room's own area under it when it differs, the Act, the time, Hornet, four figures and the
  game's own figure checked), the road to the next Act, then three columns (*since the
  previous save*, *closest to your bench*, *your 100% by part*, each part a link to Progress)
  and the four ways on. The Map's list is shared: `App.nearList` / `App.nearRow` in
  `js/app-map.js`. A lone column keeps a list's measure.
- **About**: folded behind a `.disc-btn` («About this site») while a save is loaded
  (`renderAbout` in `js/app.js`); open without one, as search engines see it.
- Seen: Save 2 (The Cradle) gets no *closest to your bench*: its bench (`Tube_Hub`) finds
  nothing on the room graph. For step 6 (the Map).

### Free mode, second round (in `06-home-variants.html`, D to F)

- **D · the empty slot**: the game's profile slot with nothing in it: Hornet, «Drop your save
  here», the file names, Import; the whole slot takes the file.
- **E · the ghost bench**: the bench card unlit, «Resting at Pharloom», Hornet in silhouette,
  the four figures waiting, «Your game goes here» and Import.
- **F · behind glass**: a sample game's bench screen under a veil, «This could be your game».

Albert chose **E · the ghost bench**. Built: `invite()` in `js/app-home.js` is the bench card
with `.is-ghost` («Resting at» over «Pharloom», the game's `MQ_BELLSHRINES_LOC`, «Telalejana» in
Spanish; Hornet as a silhouette; the four figures as «?»; «Your game goes here», Import and
Saves). It keeps `.hm-invite`, so the dropped file still lights it. The long invitation line is
gone.

### Retouch, Hornet's bench (28 September 2026)

The card said «Resting at» and Hornet sat on nothing (`resting.png` has no bench). Every
Silksong bench the wiki draws was put under her in `18-bench-variants.html`; Albert asked for
**the very bench the save rests at**, only on Your game (the header's selector stays as it is).
It can be known: each bench room in the game's files has a `RestBench` whose sprite names its
style. Built: `tools/extract-benches.py` reads them into `js/benches.js` (the room → the wiki's
picture in `assets/benches/`, with the row of its seat), `rest()` in `js/app-home.js` sits her hem
on that seat (`.hm-rest`, `--hn-rest`); a room it doesn't know, and Free mode, get Bone Bottom's,
the first bench. The bench's states (broken in Act 3, under cloth, snowed) aren't told apart.

### Retouch: the lists (11 October 2026)

Albert: the lists under the card should look much better. They were plain text. *Since the
previous save* was up to 29 bulleted names (Save 3 against its 1.0.28891 backup), with the +12% as
a small figure. *Closest to your bench* had tiny marks. *By part* was ten rows of "Tools 31/51"
with no picture and no gauge. The sibling gives each change its picture, closes the list with
the completion on a bar (its design/34 A) and fades the rows in. Four looks were drawn in
`26-game-lists-variants.html` (Save 3's changes and nearest things, Save 4's parts):

- **A · clean rows**: Progress's list rows on all three.
- **B · ledger and mosaic**: the parts as Progress's ledger, what you gained as pictures.
- **C · three plates**: each list on its own framed plate, lit by the screen it leads to.
- **D · the board**: the parts as ring tiles across the top, the other two below.

The page also had two switches: how a long *since* list shows (capped, everything, folded by
kind) and whether *closest* shows the distance in rooms.

Albert chose **A**, the since list **capped at 8 with «Show all n»**, **no distance**, and the
rows **fading in one by one** (none with reduced motion). Built (`js/app-home.js`, `.hm-*`):

- Every row is `.hm-row`: `.hm-art` (`--hm-art`), the name in Cinzel and its area under it.
- A Tool sits on its slot's diamond. Pieces, wishes and gauntlets use the Map's own marks
  (`App.mapMark` in `js/app-map.js`, which replaces `App.nearRow`).
- *Since* opens with the completion's gain on a gauge (`.hm-gain`, `.hm-bar`). Its rows are
  grouped by kind with `.hm-kind` heads; the new heads are `homeKindUpgrades` and
  `homeKindPieces`, and the rest reuse existing strings. The Journal shows as portraits.
  `homeSinceAll` / `homeSinceFewer` toggle the cap; a list of at most ten rows isn't capped.
- *By part* gives each part a picture, a count and a gauge; a full part lights its diamond.
- The rows fade in (`.hm.is-enter`, `--dur-step` apart) when the screen is arrived at or
  another save shows, not on a plain repaint.

### The calm round (14 October 2026)

Albert: «haz algunos diseños para enfocar la pantalla YOUR GAME de otras maneras». A first round in
`71-your-game-variants.html` drew five whole-screen approaches over the real screen and six saves
(0%, 15%, 55% at a respawn point, Steel Soul 100%, 100%, Free mode): A · what next (the road's step
leading), B · the pause menu (the area map as the scene, the HUD, the panes), C · a journey (the
Acts as a road, the bosses beaten), D · a dashboard (every count as a tile), E · calm (the card,
one call to action, the rest folded). Albert: «en la mayoría veo exceso de cosas. tiene que ser un
sitio agradable y tranquilo. Y no es muy conveniente poner demasiada información que ya la tenemos
en otras tabs». The second round, in the same page, started from less (only what this screen
alone says) with four options: A · the scene (the area's name in its light, its map faint
behind, Hornet at her bench, Act and time, the 100% as one figure; under it what changed, short),
B · the bench and one sentence (no map, what changed as one line by kind), C · the postcard (the
area's name between the game's filigree, what changed as a row of pictures), D · what changed
(the card beside the list); and a second row: no next step here, or one quiet line to Progress.

Albert chose **A, without the line «Coincide con el {n} % que muestra el juego»**, and **no next
step**. Free mode keeps the ghost bench. Built:

- `js/app-home.js`: the save's card is the scene (`.hm-scene`): «Resting at» or «Your respawn
  point», the area, Act and time, Hornet, and the 100% as one figure (`.hm-pct`) into Progress,
  «What's missing for 100%» (`homeGoProgress`), «Everything in Progress» (`homeAllParts`) at 100.
  Under it, *Since the previous save* alone, capped at five rows (`CAP`) with «Show all n».
- Gone from the screen, each to the tab that owns it: the parts of the 100% and the road line
  (Progress), the Journal's count (the Journal and the bar), masks and rosaries (the Inventory),
  *Closest to your bench* (the Map), the four ways on (the tab bar), and the matching line.
  The check itself stays in `npm run check-pack`; Progress still says when a save's own figure
  differs (`homeDiffers`), and no other screen showed the matching line.
- `js/app-map.js`: `App.mapAreaHtml` is a bare picture now (no marks, no Hornet, not a link,
  `aria-hidden`), set faint behind the scene; `App.nearList` is gone, and so is
  `App.roadNow` (`js/app-progress.js`), which only fed Your game's line. The strings only these
  used went with them (`homeMatches`, `homeParts`, `homeGoLabel`, `homeGoMap`, `homeGoJournal*`,
  `homeGoCrest`, `homeRoad*`, `homeNearMap`, `homeMapLabel`, `mapNear*`).
- The README's screenshots of Your game were taken again.

### Retouch: one light (14 October 2026)

Albert: «se mezclan dos difuminados y no queda del todo bien», the screen's own (the frame's red
light from the top, `.screen .frame-line`, `--tab-home`) and the bench area's (`.hm-card::before`,
`--area-<id>-fill`). Both lit the top half: the area's oval was cut by two red crescents at the
corners and the blend went muddy (brown over Deep Docks, mauve over The Cradle), with the lower
third black. Drawn in `73-your-game-light-variants.html` (kept out of the repo), the
real screen captured from seven saves (Deep Docks, Bellhart, The Cradle, Mount Fay, The Abyss,
Hunter's March, Bone Bottom) and Free mode, with the area switchable: A · one light, the area's
(the frame, corners, plaque and the light from the top in the area's colour, no glow of the
scene's own); B · two zones (the red only along the top edge, the area's low behind Hornet);
C · the frame red, one light inside in the area's colour; D · the red kept, the area only in its
name.

Albert chose **A** (14 October 2026). Built: `js/app-home.js` sets `--area-line` / `--area-fill`
on `.hm` instead of the card, so the frame inside it reads them; `css/app.css`
`.screen .hm:has(.hm-scene)` sets `--tab` to the area's line mixed into its fill as every tab's is
(`--tab-area`, 55%, `css/tokens.css`), and `.screen .hm .frame-line` lights it from the top a
little taller (90% × 78%), down to her bench. `.hm-card::before` is gone, and the ghost bench's
glow with it: Free mode keeps the red, one light. Seen on the way: on a phone a tall area's map
(The Abyss) ran about 120 px past the card and the frame, the grid row as tall as the map; the
map's figure is now a size container and the map fits it both ways (`100cqw`, `100cqh × --r`).

### Retouch: the map seen (14 October 2026)

Albert, on Save 4 (Deep Docks, 5%): «el mapa dibujado de fondo prácticamente no se ve». It had
been that faint since the calm round, not since the one light. The causes, together: what the game
doesn't draw yet was faded twice (to `--map-faint` inside the canvas, then the whole figure to
`--map-faint` × 0.7, about 0.14 in all, and 43 of Deep Docks' 46 pieces are that guide in Save 4;
Save 2 hasn't bought The Cradle's map, so all of it is); `--map-tone` darkened pieces that are dark
already (the game's fill, a median of 57/255); the one light from the top leaves the lower half
black, and up top the map's fill is the very colour the light is mixed from; and the whole area
fitted in the card drew a tall one (Deep Docks, 559 × 995 map pixels) at about half its size, its
middle under the title and Hornet, its edges in the mask. Drawn in `76-your-game-map-variants.html`
(kept out of the repo), the real screen over seven saves (Deep Docks, The Cradle, Mount Fay at a
respawn point, Bilewater, The Slab, The Abyss, Bellhart) and Free mode, two rows: 1, how it's
drawn (A as now, B stronger with the same look, C in the area's light, the map traced in its line
colour, D what she has walked lit and the guide grey); 2, its size and place (A as now, B the
whole area as large as the frame, C around her bench, filling the frame).

Albert chose **1 B** and **2 C** (14 October 2026). Built: the figure at `--hm-map-opacity`
(`css/tokens.css`, the guide's strength × 1.4, twice what it was), the Map's own tone kept; it
fills the scene (`.hmB-map`, no more `.hmB-view` or `--r`), its mask strongest round her and fading
to the sides, the foot and under the title; `js/app-map.js` (`areaCut`, inside `areaPaint`) cuts
the frame's shape from the area's box, as wide (or tall) as the area but never smaller than the
map's own size (on a phone, the rooms round her), with her bench's room right under Hornet
(`.hm-rest`), kept inside the area. Free mode, with no map, is as it was.

### The summary round (16 October 2026)

Albert: «quizás un poco de resumen de tu partida pero muy visual (nada sobrecargado), cosas como
las máscaras, tu carrete, el blasón con los items, el acto en el que estás». Drawn in
`89-your-game-summary-variants.html` over two real saves (Act 3 at 100%, Act 1 early), four rows:
1, where it goes (A the corners, the HUD where the game puts it; B one shelf under her bench; C
either side of her); 2, the Crest (A drawn with its Tools in their slots, B its emblem and the
worn as slot diamonds, C none); 3, the Act (A in the line as before, B three pips, C the game's act
card); 4, anything more (A nothing, B the Needle, C the Needle and the Silk Hearts).

Albert chose **1 C, 2 A, 3 C, 4 A**. Built:

- `js/app-home.js` (`worn`): Hornet between `.hm-self` (the act card, `saveAct` over
  `pgActName<n>`, from ACT_<n>_SUPER and ACT_<n>_NAME; the masks and the spool as the HUD) and
  `.hm-worn`, the Crest, a link to the Crest tab. The Act left the line under the area.
- `js/app-tools.js`: `App.wornNow()` gives the worn Crest as the Crest screen draws it, still
  (`crestHtml(…, still)`: the slots are spans, no arrows), and the masks and silk from the engine.
- `css/tokens.css`: `--hm-crest-k` (24 px, 19 on a phone) and `--hm-mask` (26 px, 20).

### The doors without a save (12 December 2026)

Albert: in Free mode, what's under the card is too much: a huge text, a drawing of Hornet and a
second Import button (the About block). `132-home-free-variants.html`: 1 · what goes there: **B ·
four doors** with the game's art (Map, Progress, Journal, Crest), chosen; A nothing, C nothing and
the map of Pharloom behind the card, D a thin row of links. 2 · the text search engines read: **A ·
folded in one line**, as it was with a save, chosen; B gone, C only the questions. Then, on seeing
it: no heading over the doors, no Needle in Progress's. Built: `doors()` in `js/app-home.js`
(`.hm-doors`), `tools/door-map.py` (a step of `npm run refresh`), the block on Your game's two pages
with only its words (`tools/pages.js`, `.about.is-plain`), folded from the first paint.

### Free mode's marks (15 December 2026)

Albert: Free mode's marks showed only in Progress. With 25 things marked Progress said 24%, but
Your game's card still had «?» everywhere and «Your game goes here», the screen bar carried no
figure, and Profiles' Free mode row no summary. Decided before drawing: once anything beyond a New
Game is marked, the card fills Completion, Masks and Rosaries from the marks (the Journal stays
«?» until it can be marked by hand), Progress on the bar carries the % as with a save, and the
Free mode row shows its masks and %; a New Game keeps today's look. Drawn in
`143-free-marks-variants.html` (the site's own Free mode with those 25 marks), four rows: 1, how
lit (**A · Hornet lit on her bench, the place still faint**, chosen; B still a ghost, only the
figures; C lit whole, as a save's); 2, Import (A a quiet text link; **B · the button as before**,
chosen; C gone; «Your game goes here» goes in all three); 3, the title (A «Resting at» over
«Pharloom»; **B · «Free mode» over «Pharloom»**, chosen; C «Pharloom» alone); 4, the Profiles row
(**A · a save's row: the masks as the HUD draws them, Completion and the Needle**, chosen, the
note kept; B masks and Completion; C two figures, no pictures).

Built: `App.freeMarked` (`js/app-saves.js`: every field of the game against a New Game's, empty
values alike, so unmarking all is a New Game again); `invite()` in `js/app-home.js` (`.is-marked`,
the figures `.is-on`, the Journal's behind `freeBook`); `paintNavNums` in `js/app.js`;
`card(free)` in `js/app-saves.js`; `App.freeView` takes a game (`js/app-progress.js`), so the
card, the bar and the row count as Progress does.

## Step 4 · Inventory

### What there is (28 September 2026)

Three columns, as the game's pane: the Needle, the masks and the spool on the left; the icons in
grids in the middle (Tools, Crests, Silk Skills beside the abilities, items); the description of
what you point at on the right (under 1100 px, stuck to the bottom of the window). What you
lack is a dimmed silhouette; each Tool carries its slot colour as a thin rule.

### What the sibling has

Its Inventory ("Your Knight") is a sheet, not a pane: the nail's five levels with their
damage, spells and arts with their levels, masks, vessels and notches as rows of figures, the
charms found with All · None, and the items by name with "Not found" or a stepper.

### What's weak

1. The section heads (`.inv-h`) are the old full hairline, not step 2's diamond heads, and say
   no count: nowhere does it say 31 of 51 Tools.
2. The Tools are one grid of 57 sorted by colour, told apart only by the thin rule.
3. The abilities' icons fill their cells and look twice the size of the rest.
4. The items' counts sit over the icons.
5. The description column stays empty until you point at something: a quarter of the width
   says «Point at something…».

### The options (drawn in `07-inventory-variants.html`, over Save 4's real inventory)

- **A · tidy**: today's three columns with step 2's heads and their counts, the Tools in three
  labelled rows by slot colour (red 12/21, blue 10/23, yellow 9/13), the items' counts under
  them, the abilities at the size of the rest.
- **B · the game's pane**: the HUD as a strip on top, one section at a time behind the pips
  (Tools · Crests · Silk Skills · Abilities · Items), larger icons, the description as large as
  the game's beside them.
- **C · shelves**: no fixed description column; the sections full width, and what you tap opens
  under its own shelf.

The mockup counts the 57 Tools in the data; the site would count as the 100% does (51).

### Second round (28 September 2026)

Albert chose none of the three and raised two things: each Tool's colour rule isn't aligned (the
cells grow with their picture, so the rules sit at different heights), and **the sibling's
Inventory in Free mode is editable and very well done**: bring that. The sibling's
`renderGear` (its `js/app-game.js`): «Start from» Base Knight · Everything maxed; the nail as the
focal point (five upright with their damage, the one carried taller and lit, its name under the
row); plates with the art, the name and what each gives; the body as rows of the game's pieces
you tap to set («Masks 9/9 · from 5 to 9»); levels with their own art; what you just got lights
up. In a save the same screen, read-only.

Pharloom's free build (`pharloom.build`) already carries the Needle, the Kit, the Pouch, the
masks, the spools and the Silk Hearts, so all of those can be set from the Inventory. Marking
which Tools, Crests, Skills and abilities you own would need the Crest screen to respect an owned
list: not in this step.

`07-inventory-variants.html` was redrawn with it: Free mode editable (start from Base Hornet or
everything maxed, the five Needles, masks 5 to 10, silk 9 to 18, Silk Hearts, Kit and Pouch as
pips, the Silk Skills with their damage from `js/engine.js`), the same read-only over Save 4;
every cell one fixed square; and a switch for the Tool slot:

- **1 · the aligned rule**: the slot colour at the bottom of one fixed square.
- **2 · the diamond**: each Tool on its slot outlined in the slot colour, as the Crest screen
  draws its slots; what you lack, the locked grey, dashed.
- **3 · the round well**: a medal with a rim in the slot colour.
- **4 · by row**: plain cells, the colour in the row's label and a rule down its side.

The layouts: **A · the sibling's sheet** (what Hornet is on the left, what she carries on the
right), **B · the game's pane** (the Needle and the body on top, one section at a time below),
**C · shelves** (the Needle and the body in a narrow column, every shelf beside it). What you
tap opens its description under its own shelf.

### Decision, and the silk round (28 September 2026)

Albert chose **layout A · the sibling's sheet**, **Tool slot 2 · the diamond** and the editable
Free mode. The silk row as plain white rectangles didn't work for him, so four ways were added
to `07-inventory-variants.html` (the "Silk" switch):

- **1 · the spool**: the HUD's spool, as long as the silk it holds, the rest of the way to 18 a
  dashed outline; tap along it. The sprite stretched shows its own lit and grey halves.
- **2 · beads on a thread**: one silk thread across with eighteen diamonds, lit up to your silk.
- **3 · the Spool Fragments**: the nine fixed as «9 +», the upgrades as the game's Spool
  Fragment pictures.
- **4 · skeins**: a small wound skein per silk, empty ones faint.

Albert chose **silk 2 · beads on a thread**. Built:

- **`js/app-game.js`**: the sheet. Left: the five Needles, Hornet's rows (masks as the game's
  masks, silk as beads on one thread, Silk Hearts, Kit and Pouch as pips), the Silk Skills with
  their totals from `SS.engine.compute` and the abilities (Needle Strike's figure). Right: the
  Tools by colour on the diamond slot, the Crests, the items. The heads count as the 100%
  (`SS.completion.count`). What you tap opens under its shelf (`.inv-open`); the old side pane and
  its hover are gone.
- **Editable in Free mode** through the Crest screen's own `ctLevel` (`js/app-tools.js`), so the
  Crest screen and Combat follow; «Start from» sets every ladder at once (`ctPreset`). In a save
  the controls are still, at full light. `App.currentBuild` gives the build on screen.
- **Follow-up, the same day**: Albert: the Inventory is where you see and set what you've got,
  so in Free mode **everything** is editable, and what you mark reaches the Crest screen. Built:
  Free mode's marks live in slot 0's own `pharloom.owned` and `pharloom.progress` (the shape a save
  uses, `App.freeGame` / `App.setFreeGame` in `js/app-saves.js`; no marks = everything). A tap on
  a Tool, Crest, Skill, ability, the Everbloom, an Old Heart or a melody marks it and opens its
  text; «All · None» per shelf; − N + for what comes in numbers; «Base Hornet» keeps only the
  Hunter Crest, «Everything maxed» clears the marks. The Crest screen shows what you lack as a
  silhouette, disabled, and a mark taken off something worn takes it off the build
  (`App.editFree`). `App.game()` stays null, so Your game, Progress, the Map and the Journal
  stay Free mode's.
- **Retouch, had and missing**: what you lacked (`--missing-art`, 40% light) lost its shape, and on
  the pale pictures had and missing looked alike. Compared in
  [`08-missing-variants.html`](08-missing-variants.html); Albert chose **A + C, light and pip**:
  what you lack a lighter grey at half opacity (`--missing-soft`, `--missing-soft-opacity`), what
  you have in the spotlight's glow, and the game's diamond under every picture, lit had, hollow
  missing.
- **Retouch, the Tools you lack and the click**: the white square on the Tool you tapped is gone
  (the text open under the shelf says which one). A Tool you lack sits on **the game's locked
  slot** (solid grey with its pale rim, `design/02-silksong.md` §3), its picture grey on it; chosen
  from [`09-locked-tool-variants.html`](09-locked-tool-variants.html) (B).
- **Retouch, the purse, Farsight, the Journal, the Relics and the Mementos** (11 October 2026):
  Albert asked what else the game's own pane holds. Drawn in
  `29-inventory-variants.html` over Save 4 and Save 1: **A · the
  purse above Items**, B · a strip across the top, C · with Hornet, D · a ledger. Albert chose
  **A**, the Growstone always shown (dimmed until you hold one), the five rosary strings, the
  Relics one cell per kind, and in Free mode a typed figure for the two currencies and − N + for
  the rest. Built: a «Monedero» section with Rosaries (`geo`) and Shell Shards (`ShellShards`,
  against the Pouch's 400 to 800), under each the strings, bundles and shards that break into it
  (the Collectables' `Amount`, `js/collectibles.js` PURSE) and the sum if you broke them all; the
  Farsight and the Hunter's Journal as cells of Items; the Relics (N of each kind) and the
  Mementos on shelves of their own, read from the Map's EXTRAS. Free mode keeps them in
  `pharloom.progress`. The Rosary_Set_* save names are the game's own item assets (checked
  against `kb/data/game/pickups.json`).
- **Retouch, the masks** (11 October 2026): ten equal columns across the field left each mask
  small at the left of its own, far apart, the row short of the count. Drawn in
  `26-inventory-masks-variants.html` (kept out of the repo): **A · together, as the HUD**, B ·
  edge to edge, C · together and large, D · two fives. Albert chose **A**: a tight row from the
  left, the masks a step larger (`--sp-8`), as the HUD and the save slots draw them.
- **Retouch, the silk** (11 October 2026): under the masks drawn together, the beads spread
  across the field looked loose. Drawn in `26-inventory-silk-variants.html` (kept out of the
  repo): **A · beads together**, B · the HUD's spool, C · nine and nine. Albert chose **A**: the
  same beads on their thread, strung tight from the left, the thread drawn bead by bead.

### Free mode's start (13 October 2026)

Found in the Progress review: in Free mode the Inventory started every ladder at the top («Everything
maxed»), so a first-time player who marked four Tools read 40% on Progress (the Act 2 save's own
marks are 15%; the masks, silk, Silk Hearts, Needle, Kit and Pouch at the top made up the rest). The
ladders were the Crest screen's build (`pharloom.build`, `FREE_START`), so trying builds and keeping
your game by hand shared them. The sibling does the same, and worse: its Free mode opens at 65% with
nothing marked (the Knight maxed and every charm had).

The options (`42-free-mode-start-variants.html`, the real page over a first visit, an older visit
with marks and a game marked by hand, kept out of the repo): 1 where Free mode starts (**A** a New
Game, B everything maxed as it was, C ask once); 2 the Crest screen (**A** a «Try with: Everything ·
What I have» switch, B always everything, C the Inventory's marks as it was, which with a New Game
leaves an empty Hunter); 3 Progress (**A** counts from the start, 0% with its boxes, B the guide
until something is marked); 4 an older visit's marks (**A** the levels left at the top go to a New
Game's, those moved by hand stay, with a notice; B kept as they were).

**Decision: A in all four** (13 October 2026), built:
- Free mode's marks are your game and start as a New Game (`App.freeGame`, `js/app-saves.js`): the
  Hunter Crest and nothing else. The ladders and the Hunter's evolution are the marks', in
  `pharloom.progress` as a save keeps them (`needle`, `kit`, `pouch`, `masks`, `spools`, `hearts`,
  `build.hunterStage`); the Inventory sets them (`invLevel`), Progress and the Map read them.
- The Crest screen's build is apart. «Probar con: Todo · Lo que tengo» (`prefs.ctTry`): Everything
  is the build as it was, every Tool at hand; What I have takes your levels and evolution, the
  Vesticrest Eva would give for the Crests and Memory Lockets marked (`engine.vestOf`), and only what's
  marked, and its level steppers set your game. A link with another build opens on Everything.
- Progress counts in Free mode from the start (0% on a New Game), its boxes always there.
- `saves.migrateFree` moves an older visit's marks once, on load, wherever Free mode's slot is (the
  live keys or its copy while a save is active; a save's keys are never touched). The notice
  («Novedad», `pharloom.freeNote`) showed on the Inventory and Progress until «Entendido»; removed on
  13 October 2026 at Albert's request (no «New» notices), the migration now silent.
- Plain fixes: «Todo al máximo» marks everything (100%) instead of clearing the marks; «Partida nueva»
  (`PROFILE_NEW_GAME`) instead of «Hornet al empezar», and a New Game's Hunter is at evolution 1 with no
  Vesticrest; Progress lets you mark without going to the Inventory first; the Map's first mark no longer
  starts from «everything but the pieces»; on a phone «Empezar desde» takes its own line; the Crest screen
  on «Lo que tengo» with no Tool marked says so, with the way to the Inventory.

### Third round: the whole screen, off and on (13 October 2026)

Albert asked how to reorganise the Inventory now that all its content is in, and how each part
should look when it's off (not had yet) and on. Looked at over Free mode (a New Game, everything
marked) and three real saves (an Act 1 restore point at 10%, an Act 2 one at 55%, user1 at 100%),
at 1440 and 390, and against the sibling's sheet with a save and in Free mode. What was weak:

1. A 100% save showed six grey Tools: the base of the three upgraded ones, Shell Satchel's twin,
   and Snare Setter and Needle Phial, which a wish lends and takes back. Fifty-seven cells for 51
   points.
2. Items was a bag of unnamed icons (loose shards, materials, key items, Old Hearts, melodies,
   fleas): «0/4» under a faint picture says nothing until you tap it.
3. The right column ran about 350 px past the left; on a phone the screen was about 5,500 px.
4. On a New Game the Tools were 57 identical grey diamonds (the locked slot): the three colours
   gone.
5. The colour rows and Items had no maximum; the Crests said 0/6 with the Hunter Crest lit.

The options (`43-inventory-round3-variants.html`, the real shell and data over the five states,
kept out of the repo): 1 the order (**A** each thing beside what it feeds, two columns and a band
under both; B as it was; C three tabs, Hornet · Blasón · Objetos); 2 the heads (**A** n/max
everywhere and the rule as a gauge; B the count only; C a figure at the end); 3 a Tool you lack
(**A** the slot hollow in its colour; B the grey locked slot as it was; C a dark silhouette
rimmed in the colour); 4 the Tools that aren't a point (**A** one slot per point, the lent two
apart; B 57 as it was; C 51 without the lent two); 5 the things (**A** plates with their name; B
icons as they were; C rows); 6 what you lack in a save (**A** faint, as it was; B folded when a
shelf is empty; C only what you have, with a switch).

**Decision: A in all six** (13 October 2026), built in `js/app-game.js` and `css/app.css`:
- Left, Hornet: the Needle with the Pale Oil under it; the masks with the loose Mask Shards under
  them and the silk with the loose Spool Fragments (the game's piece lit up to what you hold, «four
  make a mask», «two make a spool»); the Silk Hearts; the Silk Skills; the abilities. Right, her
  equipment: the Crests with the Memory Lockets, then the Tools with the Kit, the Pouch and the
  Craftmetal on top. Under both (`.inv-bag`): the purse and the items, then the Relics and the
  Mementos. A material shows as a small picture with its count (`mat`), − N + in Free mode.
- Every head counts n/max and its rule is a gauge in bone (`.inv-h.is-gauge`, `--f`); complete,
  the rule glows and its diamond fills. The colour rows say n/max of their points; Items counts
  the Everbloom, Farsight, Journal, Old Hearts and melodies (the fleas have their own count); the
  Crests count the Hunter Crest too (of 7), since it's drawn lit (the 100% counts 6: Progress
  still does).
- A Tool you lack: its slot hollow in its own colour, the picture faint grey (it was design/09's
  grey locked slot).
- One slot per point (`CO.COUNTED`): a Tool and its upgrade share one, showing the one you have
  with two pips (had, upgraded); Shell Satchel shows in Dead Bug's Purse's slot. In Free mode a
  tap on a shared slot goes none, had, upgraded (`invTwin`), as a save keeps them. Snare Setter
  and Needle Phial sit after the colours under «No cuentan para el 100 %».
- The Crests, the items, what's in the purse, the Relics and the Mementos are plates as the Silk
  Skills': picture, pip, name, then the count or «Sin conseguir» (`invNotFound`).
- «All · None» on Items now touches only its shelf (it marked every piece of the game before).

### Retouch: the materials (14 October 2026)

Albert: the Memory Lockets and the Pale Oil «no se ven bien puestos». The third round's `mat` (a
small picture with its name and count beside it) sat badly in both places: under the Needle the
block was centred with the picture to one side, so the name fell off the caption's axis; under
the Crests the locket hung small against the grid's last row. The Craftmetal, the same piece,
looked out of step with the Kit and the Pouch above it.

The options (`49-inventory-materials-variants.html`, the real sections the site renders, in Free
mode, an Act 2 restore point and user1; kept out of the repo): 1 the Pale Oil (**A** a row of the
game's flask lit up to what you hold, as the loose shards, centred under the Needle's name; B a
centred plate; C a row as the Kit's); 2 the Memory Lockets (**A** a row as the Kit's, apart from
the Crests by a rule; B one more plate after the Crests; C one compact line); 3 the Craftmetal
(**A** a third row under the Kit and the Pouch; B as it was).

**Decision: A in all three** (14 October 2026): the Pale Oil goes through `loose` (`is-centre`),
and `mat` draws the Kit's row (picture `--sp-12`, name, count or − N + under it), the Memory
Lockets with a rule above (`is-rule`), the Craftmetal inside `.inv-levels`.

### Retouch: the lent Tools (14 October 2026)

Albert didn't like Snare Setter and Needle Phial, the two reds a wish lends and takes back, set
apart under the three colours («No cuentan para el 100 %»).

The options (`51-lent-tools-variants.html`, the real site with the variant over it; kept out of
the repo): **A** among the reds where the game lists them (Snare Setter after Flintslate, Needle
Phial last), their slot dashed, a line under the row saying why, the count still n/18; B the same
at the end of the reds; C hidden unless the save holds them right now, never in Free mode.

**Decision: A** (14 October 2026): the red row takes them in `D.TOOLS` order, out of the count
(`li.is-lent`, a dashed slot), and `.inv-lent` under the row explains the dashed diamond.

### Retouch: the whole-site review (14 October 2026)

Three things the review of the Inventory found: the abilities' head said n/7 over eleven plates,
with nothing saying which four the 100% leaves out; in Free mode the Memory Lockets, the Craftmetal
and every other − N + showed a figure with no maximum, where a save shows «15/20»; and an evolved
Hunter Crest kept the base Crest's picture, where the game draws the evolved one.

The options (`62-inventory-variants.html`, the site's own render of an Act 3 restore point and of
Free mode marked part way; kept out of the repo): 1 the abilities (**A** the four outside the 100%
under their own sub-head, «Otras habilidades n/4», as the Tools' colour rows; B the head counts all
eleven; C as it was); 2 the maxima (**A** every − N + of a material, the purse, the Relics and the
fleas carries its maximum, «− 6/20 +»; B only the lockets and the Craftmetal, the figure as a
save's beside − +; C as it was); 3 the evolved Hunter (**A** the evolved Crest's own picture; B as
it was).

**Decision: A in all three** (14 October 2026): the abilities split by `completion.ARTS`, the four
under an `.inv-sub` named with Progress's `pgOtherArts` (the game has no name for them); `stepper(x,
true)` adds the maximum in the materials and the plates (the loose shards and fragments keep theirs
in the row beside); the Hunter Crest's art is `assets/crests/hunter-<stage>.webp` from stage 2 (the
wiki's «Hunter Crest Inventory 2/3», the Crest screen's art), its stage from Eva's rewards.

### The Silkeater (18 October 2026)

Albert: the Silkeater (`INV_NAME_SILK_GRUB`, «Devoraseda») is a plain item, consumed to bring the
cocoon back, and it should show in the Inventory; the Map drew it with `pin_grub_location`, a sprite
of the game's map atlas whose name comes from Hollow Knight's grub pin (it's in that game's
`resources.assets` too): nothing in Silksong marks Silkeaters on its map. The save keeps how many
Hornet holds as the Collectables' `"Silk Grub"` Amount (read over the author's 87 saves: 0 to 7;
the wiki's infobox says 10 at most). `91-silkeater-variants.html` (the real Inventory's markup from
a save, the real Map before and after; kept out of the repo) drew 1 · where in the Inventory: **A**
the purse, a row of its own under the two currencies (the wiki's Items page lists it among the
Consumables, with the strings and bundles), B the purse as a big figure, C a plate among the items,
D a row of ten under Hornet's Silk Hearts; 2 · the Map's mark: **A** the item's picture in the
round badge, as the Mossberries', B the pin, as it was.

**Decision: A and A** (Albert, 18 October 2026). `js/savefile.js` reads `silkeaters` (up to
`js/data.js` ITEMS' `max`, from the wiki's infobox); the purse draws it as the Memory Locket's row
(`mat`), − N + in Free mode; its text is the game's two lines in one paragraph
(`INV_DESC_SILK_GRUB+INV_DESC_SILK_GRUB_FUNCTION`). The Map's layer, marks and card use
`assets/icons/extras/silkeater.webp`. Your game is unchanged.

## Step 5 · Progress

### What there is (28 September 2026)

One long column: the road to the next Act (every step with its full lists of wishes, points and
conditions), then the ten categories of the 100% as lists of every piece with its Act, area and
how to get it (three columns on a computer), then the other collectibles and the gauntlets.
With a save, «What's missing · Everything» and «By Act · Nearest first»; without one, the whole
list as a guide. There's no total on the screen, and nothing says at a glance which category is
closest to done: with Save 2 the road alone is two screens before the first category.

### What the sibling has

Its Progress is a ledger: the completion large («65% / 112»), then one row per category with
its pieces as small pictures (or pips), the count and the disclosure's ring; a row opens its
list, where you mark what you get (in Free mode).

### The options (drawn in `10-progress-variants.html`, over Save 2's real 100%)

- **A · the ledger** (the sibling's): the total, the road to the next Act short (its steps and
  counts, «The whole road» opens it), then a row per category with its pictures or pips, its
  count and the disclosure; a row opens its list.
- **B · the board**: the total and the road, then the ten as cards (picture, count, pips and the
  next three missing); a card opens its whole list under the grid.
- **C · three tabs**: the road, the 100% (today's lists in two columns) and the other
  collectibles, one at a time.

### Decision, and the road round (28 September 2026)

Albert likes **A · the ledger**, but not its road summary (the numbered list in a veiled box).
In Free mode, Progress uses the Inventory's marks and lets you mark from its lists too. Three
road summaries were added to `10-progress-variants.html` (the "Road (A)" switch):

- **1 · the journey**: the five steps as diamonds on one thread, the current one larger and lit,
  their names under them, and the current step with its count («2 of 15»).
- **2 · the quest card**: as the game's Tasks pane: «The road to Act 3 · step 1 of 5», the step as
  a headline, its pips and count, and the next step.
- **3 · a ledger row**: the road as the ledger's first row, opening to the whole road.

Albert chose **road 1 · the journey**. Built (`js/app-progress.js`, `css/app.css`):

- The total with the game's check, the journey (`journey()`: step names from the game's text,
  `roadBellshrine`, `roadCitadelName`, `roadSnare`, the wish's and the foes' names; the current
  step's full title with «n of m»), «The whole road» toggling today's full road (`prefs.pgRoad`).
- Every category, the other collectibles and the Tasks as ledger rows (`group()`): the strip of
  the game's pictures (past twelve, smaller and wrapping) or, a thing with none, pips, the count, the disclosure; open rows kept in
  `prefs.pgOpen`. The show and order choices sit just above the rows.
- Free mode with the Inventory's marks counts from them (`App.freeGame`), its ladders (masks,
  silk, Silk Hearts, Needle, Kit, Pouch) from the free build so lists and counts agree
  (`freeView`), and a missing row's box marks it (`pgOwn` through `App.freeMark`); ladder pieces
  are set in the Inventory, not here.

### Retouch: inside the categories (28 September 2026)

Albert: the inside of the drop-downs is awful (a squeezed «See on the map» link breaking each
row, plain small text, no pictures). `25-progress-lists-variants.html`, over Save 4's rows:
A cards, **B clean rows** (chosen), C by area. Built: each row the thing's picture, its name in
Cinzel (a Tool with its slot's diamond) and how to get it under it, how far large with the area
under it on the right, and a round pin button to the Map (`mapShow`); the Acts as small heads
over their rows (`listHtml`), the Act beside the area when sorted by nearest. On a phone the place
goes under the name and the pin stays on the right.

### Retouch: the completion figure (28 September 2026)

Albert: the percentage could be more attractive. Today it's a plain system-font figure with
«Your game» under it. `20-progress-total-variants.html`, at 63 % and 100 %, all in the game's face
(Cinzel) and labelled «Finalización» (`COMPLETION`, the game's word):

- **A · the ring**: inside a large ring that fills with it, as the Journal's Memento.
- **B · engraved**: large and lit between the header's two crown flourishes, as a plaque.
- **C · the spool**: over the HUD's silk spool, filled as far as the game is done.

Decision: **A · the ring**, built: `.pg-ring` (`--pg-ring` 220 px, 180 on a phone), the
Journal's Memento arc (`--ring`, `--ring-track`, `--ring-mask`) doubled, a thin filigree circle
inside, the figure in Cinzel with a soft halo, `pgCompletion` («Finalización», `COMPLETION`) under it.

### The restructure: two tabs (11 October 2026)

Albert: organise the whole screen better; what players value most is what's left for the next
Act. Should the Acts and the 100% be two subtabs? Two rounds, over three real saves (Act 2 at
55%, Act 1 at 10%, Act 3 at 63%).

Round 1 (`27-progress-variants.html`): A two subtabs, B one page with the next Act first, C
three subtabs, D two columns; and how what's left reads, which tab opens, Act 3, Tasks, the ring
and the road on a phone. Albert: two subtabs, but the plaque's tab names wouldn't be noticed;
what's left was too much text; the tab used last opens (the Act's the first time); in Act 3
«Tu partida»; the wishes the next Act requires go in its tab, the rest stay in Tasks; the ring
only on the 100% tab; every step of the road named on a phone.

Round 2 (`27b-progress-variants.html`): the tabs as A the pause menu's bar with L/R arrows, B two
plaques, C a segmented control with figures, **D two cards with a picture** (chosen); what's left
as A medallions, B the road drawn, **C rings** (chosen), D the HUD's masks and silk.

Built (`js/app-progress.js`, `css/app.css`):
- `.pg-tabs`: two cards, `role="tab"`, the open one white on the picked grey. The road's shows the
  step you're on (its picture, «11/15 · paso 1 de 5»); the 100%'s a small ring and what's left. The
  tab is `prefs.pgTab` (`pharloom.prefs`).
- The road's tab: the journey (no title: the card says it), the step with its picture, one ring per
  part of it (`rings()`: required wishes, wish points, the other conditions; the Bellshrines; the
  snare's pieces) with the game's picture inside, the figure under it and only the missing as
  medallions (`medal()`: picture, name, the Map's pin when it has the thing); the points show the
  nearest four wishes, «½» on a delivery. The later steps dim. «El camino entero» still opens the
  full road. (The bridge to the 100%, a count of what you could already get and «Ver el 100 %»,
  was taken out: Albert didn't want it.)
- In Act 3, «Tu partida»: the game's thread, a ring of the endings and one of what only Act 3 holds.
- The wishes' pictures are the game's: each type's large emblem and the Wishes tab, read from its
  files by `tools/extract-wish-icons.py` (QuestType `largeIcon` in `wish.spriteatlas`). The steps'
  are the map's quest medallions, the Journal's portraits and the benches.
- Tasks leaves out the ten wishes Act 3 requires while they're in the road's tab (until 21 October
  2026: the three Wishwalls, below, show every wish on its wall).

Round 3, the rings (`33-road-rings-variants.html`, 11 October 2026). Albert: the rings are pretty
but don't read: what each counts, and what's missing for the next Act. Over Save 2 (Act 2 at 15%,
Silk and Soul): A the rings explained (a line that all three are needed, a + between them, each
one's goal in a sentence), B a list with bars, C what's missing first (a sentence of the three
counts as switches), D rings counting down («9 · faltan»). Albert, then E: the rings on top, and
below as the 100% tab. **Decision: E** (11 October 2026), built:
- `parts()` gives the step's parts, each its ring and its rows; on top `.pg-rings.is-sum`, the rings
  small side by side (`--pg-tab-art` × 2, × 1.5 on a phone), and for Silk and Soul `.pg-lead`, that
  all three are needed. The third ring is «Cuatro condiciones» with a fixed picture (the Bellhome).
- Under them each part is the 100% tab's `group()` with its rows (`row()`): every row, the done
  ones ticked; open at first and folded as left (`prefs.pgShut`); its goal and what's left as the
  group's note. The medallions under the rings are gone (they stay for the later steps and Act 3).
- The road card counts as the rings do (3/31 here, not the step's 2/15, which counted all the points
  as one thing). The Lace check was checked: `defeatedLaceTower` is set only in Song_Tower_01, the
  Cradle's tower, so «Derrota a Lace en la Cuna» is right (Save 2 has the three melodies).

### At first sight (13 October 2026)

Albert: a first-time player must understand the tab at once; people look for guides on getting from
Act 2 to Act 3. Looked at over five real saves (none, Act 1 at 7%, Act 2 at 15% and at 61% just
before Act 3, Act 3 at 72%, 100%) and the sibling's ledger. What a newcomer didn't get: nothing said
what the tab is, nor that the game has three Acts; «Desbloquea el deseo «Seda y alma»» opened it with
no word that this wish opens Act 3; at 61% the three things left sat among 42 ticked rows, three
screens long; the thread's steps were bare nouns («Muro de deseos», «Cuidador»); nothing said how the
100% splits (the Tools are half); without a save the 100% card was an empty ring with a lone «%», and
the guide a long flat list with no word about importing; at 100%, «0 cosas… que ya puedes conseguir».

The options (`40-progress-clarity-variants.html`, the real page over the five saves, each decision
switchable): 1 the top (A the three Acts and a sentence, B the sentence, C as it was); 2 the step
(A «Lo siguiente», only what's missing, numbered, the whole list folded; B the lists without the
done rows; C as it was); 3 the thread (A steps named as actions, B a numbered list down the page, C
as it was); 4 the 100% (A a bar of the split with its legend, B a sentence and «n % to go» per row,
C as it was); 5 no save (A the invitation, the card's figure and both roads with their threads and
lists folded, B the invitation and the card, C as it was).

**Decision: A in all five** (13 October 2026), built (`js/app-progress.js`, `css/app.css`):
- `actsTop()`: `.pg-acts` over the tabs, the three Acts on the journey's thread with `ACT_n_NAME`
  under each, yours marked «Estás aquí», and `.pg-here`: the step and what's left of it in the
  rings' units, or the 100% in Act 3, or what the tab is without a save.
- Steps are read by id (`TITLE`, `SHORT`, from `js/acts.js` next()), so a step the road gains keeps
  its words; the thread shows «n · what to do», the later medallions the same.
- `todoHtml()`: «Lo siguiente» from the parts' own rows, the done left out; the wish points short as
  one line with the four nearest wishes (`byNear`, rooms from the bench); «Talk to Pavo» once the key
  is ready. The parts' groups fold under «Ver la lista entera» (`prefs.pgList`).
- Act 3 keeps only the endings on its thread (`journeyEnds`), the thread unlit: they aren't a
  sequence. The bridge to the 100% is gone when nothing's left to get.
- The 100% tab: `.pg-split`, a bar of a hundred by category, its legend and «La cifra de cada fila
  es cuánto tienes de lo que vale, en puntos del 100 %» (not «each thing is 1%»: masks and spools
  count whole), and a «Tienes / vale (%)» head over the rows.
- No save: `.pg-invite` with «Importar del juego» over either tab, the card «100 % en 10
  categorías», each road with its thread (`journey(r, true)`) and every list under «Ver los n».

### The leftovers (13 October 2026)

What the three Progress PRs of the day left open, looked at over the real saves (none, Act 2 at 15%
and 61%, Act 3 at 76% in Steel Soul with Twisted Child closed, 100%, 100% in Steel Soul with an
ending closed, Free mode with marks) in `41-progress-leftovers-variants.html` (kept out of the repo):
1 the endings ring with one closed (**A** count the ones still within reach, B all four with the
closed share dim, C as it was); 2 long how lines on a phone (A two lines and «more», **B** the
lead and «+n more», C a part a line, D as it was); 3 the step thread on a phone (A names taking
turns above and below, B numbers and only the current step named, **C** down the page, D as it
was); 4 rows that only say their area (**A** a line, «Found in the area», B the area under the
name, C a note in the group, D as it was); 5 Your game's road line (**A** one line with the step's
name, B a small card, C as it was); 6 Free mode with marks (**A** the top says what it counts and
the ladders' groups where they're set, B only the top, C as it was).

**Decision: 1 A, 2 B, 3 C, 4 A, 5 A, 6 A** (13 October 2026), built (`js/app-progress.js`,
`js/app-home.js`, `css/app.css`):
- `endsOf()`: in Act 3 an Act 2 ending never seen is closed; the thread crosses it out with
  «cerrado», the ring is «Finales a tu alcance» over the open ones with a line naming the closed,
  and the tab's card says «n de m finales a tu alcance».
- `howParts()` and the wish rows give each how line its lead (who asks and what it asks, the shop
  and its price, the caravan's stop) and what it waits for (what posts it, the wish first, the Act,
  the keys); `howHtml()` folds the second behind «+n más» (`pgMore`) at 640 px and under.
- `.pg-journey.is-road`: on a phone the road's thread runs down the page, a step a line.
- `isFound()`: a missing thing of the 100% whose way is `found` says «Se encuentra en la zona: el
  alfiler marca dónde» (without the pin's half when the Map has no mark for it).
- `App.roadNow` carries the step's short name; Your game's line reads «Camino al Acto 3 · paso 1 de
  5: Desbloquea «Seda y alma» · 28 de 31».
- Free mode with marks: «Modo libre.» and what it counts over the tabs; the masks', silk's,
  upgrades', Needle's and Silk Hearts' groups say «Esto se fija en el Inventario» with the way there.
- Plain fixes: no «·» head (Act heads only when a list spans two Acts), «Te falta 1», the bridge's
  figure centred on a phone, the tab card's name balanced (no lone «3»).

### Each step in the game's words, and on the Map (13 October 2026)

Albert: clicking a step of the road could explain it (only with the game's own texts and
translations), or put a pin for the Map. Looked at over real saves (Act 1 at 7% and at 10% by the
Phantom, Act 2 at 15%, 42% and 61%, the later steps simulated from them, Free mode) and the sibling's
Map focus. The game has an objective text for every step but two (unlocking Silk and Soul, and the
Last Judge, who has her Journal line), and its own map pins for the Grand Gate, the Citadel and the
Soul Snare. `28-progress-steps-variants.html` (kept out of the repo): 1 the step you're on (**A** its
card under the heading, B folded, C as it was); 2 the other steps (**A** the thread and the medallions
open their card, B a tooltip, C as it was); 3 the Map (**A** all that's left of the step at once, the
sibling's focus, B the nearest mark, C the rows only); 4 each row (**A** «What the game says» folded,
B always, two lines, C as it was); 5 the steps with no objective (**A** the Judge's Journal line, B
none).

**Decision: A in all five** (13 October 2026), built (`js/app-progress.js`, `js/app-map.js`,
`css/app.css`, `tools/extract-quests.py`):
- `stepCard()` under `.pg-now` and under each step of the whole road and the guide: the tag of where
  the game says it («Tareas», «Diario»), the objective's name and line, its description for the
  state the save is in (`STEP_SAYS`: CHAIN `desc`, or `ready` once its targets are met), and
  «Ver los n en el mapa».
- The thread's steps are buttons (`.pg-jstep`), the later medallions too (`.pg-md-peek`):
  `peekHtml()` opens the step's card where it was clicked, one at a time; the step you're on goes
  to its heading.
- `stepMarks()`: the Bellshrines not rung, the objectives' pins by their quest (`goal()`), the Judge
  and the Phantom, the Caretaker and Bellhart's Wishwall, what's next of a step of several things;
  the nearest to the bench first. `App.mapFocus(keys, name)` shows only those, fitted, with a line
  in the search's place (‹ i of n ›, ×); any switch ends it.
- `saysRow()` under the rows: `wishSays()` (the Wishwall's text until the save says it's taken,
  then «Tareas»'s), the Caretaker's directions per piece, the Inventory's lines, `laceSays()`.
  The shrines', Lace's and the key's rows have their pins.

### The 100%'s look, and Tasks (14 October 2026)

Albert, on «For 100%»: the bar split in pieces could be much prettier; the line on what each row's
figure means goes; opening a section shows no intro text (then: nor under a part's title, as «Other
collectibles»); an open section's things should take the whole width; is TASKS the wishes? (Yes:
«Tareas» is the pause menu's pane, PANE_QUESTS, the 21 main objectives and the wishes by type, none
of which counts for completion; it sat in the 100% tab only as the tab of lists.) Could the Tasks have
pictures, if the game has them? (It has, for every one: design/00-study.md §9, «The pane «Tareas»'s
own pictures».) `75-progress-100-variants.html` (kept out of the repo), the real page over six games
(5%, 15%, 55%, 77%, 100%, Free mode), the texts already gone in every option: 1 the bar (**A** one
line in a filigree frame with diamond ends, a notch per category and a taller one where the Tools'
half ends, B a hundred diamonds, C two halves, D finer segments); 2 an open section (A rows to the
full width, **B** one line per thing on a computer, C B to the frame's width); 3 Tasks (**A** a tab of
its own, B where it was, C under the road); 4 its pictures (**A** the pane's, B and the reward's, C
none); 5 the «For 100%» title repeated under the bar (**A** gone, B as it was); 6 the parts' titles
(**B** with the masthead's filigree, A as they were); 7 the Tasks groups' heads (**B** with the type's
emblem, A as they were).

**Decision: 1 A, 2 B, 3 A, 4 A, 5 A, 6 B, 7 B** (14 October 2026), and Free mode's «This is set in the
Inventory» stays (it isn't an intro: it says why those rows have no box). Albert likes the bar as one
line in pieces but wants more designs of it: a second round of the bar alone is open on the same page.
Built (`js/app-progress.js`, `css/app.css`, `tools/extract-wish-icons.py`):
- `splitBar()` and its `.pg-split` block, self-contained so another design can take its place.
- No line under the split, a part's title or an open group (`pgSplit`, `pgBeyondNote`,
  `pgTasksNote*`, the groups' notes `pgWholeNote`, `pgSpoolNote`, `pgToolsTrap`, `pgNote_*` gone; the
  road's notes stay). What they said is in docs/guide.md.
- `.pg-groups.is-wide` (the 100% and Tasks): an open group's rows from the left edge; from 700 px
  each thing one line (picture, name, how, where, pin).
- Three tabs (`TABS`, `prefs.pgTab` 'tasks'): Tasks' card the pause menu's Wishes tab and how many
  are done; on a phone a card keeps its figure and drops the words after it (`.pg-tab-x`).
- `taskIcon()`: the pane's picture by each task (`assets/icons/tasks/`), and each type's group its
  Wishwall emblem (`.pg-emb`; `pips` keeps the head's pips, as its pictures repeat).
- «Other collectibles» under `App.crown()`, the masthead's filigree.

### Retouch: the task's picture on the road (15 October 2026)

Albert: each Act's road can have a task at its top (the card under the step's heading, «Tasks ·
Grand Gate · Pharloom»); its picture would make it prettier. The picture is the one the Tasks tab
draws by it (`taskIcon`): Act 1's steps 1 and 2 the Grand Gate, step 4 The Great Citadel (step 3 is
the Last Judge's Journal entry, not a task); Act 2's steps 2 to 4 Silk and Soul (a Wayfarer wish:
its type's emblem), step 5 Soul Snare, and step 1 (unlocking the wish) none. Act 3 has no road.
`79-road-task-variants.html` (kept out of the repo), the real screen captured from saves in Act 1
(steps 1 and 4) and Act 2 (step 1, with step 5 opened): 1 where (**A** beside the card's words, B
above them, C in place of the step heading's picture); 2 its size (**A** 48, B 64, C 32); 3 a frame
(**A** none, as the Tasks tab, B a medallion, C a diamond); 4 the step with no task (**A** the wish it
opens, Silk and Soul, its picture dim and its name and place, B nothing); 5 which cards (**A** every
task's: the head, a step opened and the whole road, those at 32; B the head only; C also the
Journal's portrait).

**Decision: 1 A, 2 A, 3 A, 4 A, 5 A** (15 October 2026). Built (`js/app-progress.js`, `css/app.css`):
`questSays()` carries the quest's picture (`questIcon()`, through `taskIcon()`), `saysHtml()` puts it
beside the words (`.pg-says-task`, `.pg-says-art`), and `STEP_SAYS.unlock` is the wish Silk and Soul,
dim, with no tag and no line (a step opened still says the game has no text for it).

### Tasks' pins to the Map (15 October 2026)

Albert: pins in Tasks, to go to the Map? The tab's rows had none (no `mark`: the empty slot). Every
task has a place on the Map: who gives it (`board:` or `giver:`, js/quests.js FROM, the Pre first),
54 of the 74, and what it asks for (js/spots.js TASKS by its quest or a stage before it no other
task names; the melodies' and Old Hearts' pieces), every main objective. `78-task-pins-variants.html`
(kept out of the repo), the real tab captured over Save 4 (Act 1), Save 2 (Act 2), Save 1 (Act 3) and
Free mode, each pin opening what the Map would show: 1 the pin (**A** the lists' round pin, B with
how many marks, C the Map's own mark in the circle); 2 where it goes (**A** where the task stands:
not taken, who gives it; taken, what's left of it, then back to who gives it; an objective its pin,
B who gives it and what it asks together, C who gives it only, D two pins); 3 a task with no place
(**A** the empty slot, B a dim pin, C a line «No mark on the map»); 4 a task done (**A** no pin, B a
faint one).

**Decision: A in all four** (15 October 2026), built (`js/app-progress.js`): `taskPin()` gives each
row not done a `focus` key, kept in `FOCUS` as the road's steps are; `row()` sends it to `pgFocus`
(`App.mapFocus`: one mark is `App.mapShow`'s, several the Map on them alone, the nearest to the
bench first). `taskStages()` and `taskTargets()` find the marks; test/spots.test.js checks every task
has a place. Over the 73 saves of Albert's folder and Free mode, every task not done had its pin
(2,898 rows, none left with the empty slot).

### The main objectives' head (15 October 2026)

Albert: in Tasks every type's group has its emblem by its name, but «Main objectives» had an empty
slot, and its row looked gapped. The game has no emblem for them: each MainQuest of
`mainquests.bundle` has a `typeLargeIcon`, empty in every one, and the pause menu's pane
(`_GameCameras/.../Inventory/Quests/Quest List`) puts them on top with no heading, then its «Current
Heading», only a filigree (`completed_quests_spacer`), then the wishes. The Hornet mask that opens
the `QI_Main_*` series in `inventory.spriteatlas` (`QI_Main_0000_1`, and `_weave`) is in no other
bundle: the game never draws it. `80-main-objectives-emblem-variants.html` (kept out of the repo),
the real tab captured over Save 2 (Act 2, 7/21), closed and open: 1 the slot (A the Hornet mask, B
no slot, C the current objective's own picture, D the pane's icon, as on the tab's card, E as the
game: no slot and the pane's filigree between the objectives and the wishes, F the mask with its
weave).

**Decision: 1 E** (15 October 2026), built: `tools/extract-wish-icons.py` also writes the filigree
(`assets/icons/tasks/spacer.webp`, whole and lossless); `tasks()` (`js/app-progress.js`) gives the
main objectives' group no slot and puts `.pg-spacer` between it and the wishes, only when both are
drawn; `css/app.css` centres it in a row's height (`--filigree-art` in the tokens, the plaque's
share).

### Each wish's state from the save (15 October 2026)

Albert: the game's wishes have states (promised, under way with part of it done, done), and Tasks
showed only done or not. The save has them: `QuestCompletionData` keeps `IsAccepted` and
`IsCompleted` for each quest (the site already read the first as `taken`), and what a wish asks to
be brought is a `Collectable` held (its `Amount`; the Needle Phial a Tool unlocked): over the 73
saves, a hunt's `CompletedCount` while open always equals that amount, so the amount is the count.
The game's pane says «Wish Promised» (`WISH_PROMISED`) and, once the targets are met, each quest's
`_DESC_READY` line (js/quests.js CHAIN `ready`). `81-task-states-variants.html` (kept out of the
repo), the real tab's HTML for `Restore_Points3/restoreData22.dat` (nine wishes promised) and
`user1.dat` (a delivery carried), the states read from the same files: 1 the row (A in the how
line: what it asks with what's carried, «Ragpelt 7/25»; B the count in large numerals where the
area was; C a thin bar per thing asked), 2 the order (A first in their group under «Promised»; B a
group of their own on top; C by Act as before), 3 the group's pips (A a promised one half lit; B
as before).

**Decision: 1 A, 2 A, 3 A** (15 October 2026), built: `js/savefile.js` keeps `carried` (every
thing a wish asks for, by its save name, only the held); `wishState()` and `wishLine()` in
`js/app-progress.js` give a promised wish's row its mark (`.pg-promise`, filled when ready), its
line and «Deseo prometido» for a screen reader; `listHtml()` puts the promised first under
«Prometidos» and then always heads the rest; `strip()` lights their pips halfway
(`.pg-pips i.is-promised`). The ten wishes Act 3 requires are the road's, which doesn't count them
yet; the main objectives too.

### The road's one list (15 October 2026)

Albert, over Save 4 (Act 1, the Bellshrines): «Lo siguiente» and the folded «Ver la lista entera, con
lo hecho» repeated the same missing rows; in Act 2 (Save 2, «Seda y alma») the whole list only added
what's done and the 23 wishes for points past the nearest four. `82-road-list-variants.html` (kept
out of the repo), the real panel of both saves: 1 the list (A one list: «Lo siguiente» is the step's
whole list, the done rows ticked and dimmed, the 100% tab's «Lo que falta · Todo» toggle, «y 23 más»
unfolding the rest of the wishes; B by parts, the rings' parts as groups, every wish for points in
full; C «Lo siguiente» as it was and only what's done folded under it); 2 where the done rows go (A
in place, B at the end under «Hecho»); 3 the toggle (A «Lo que falta» first, shared with the 100%
tab's; B its own; C «Todo» first).

**Decision: 1 A, 2 A, 3 A** (15 October 2026), built (`js/app-progress.js`, `css/app.css`):
`todoHtml()` carries the toggle (`prefs.pgAll`, the 100% tab's own) under its title; with «Todo»,
`todo()` keeps each part's done rows in their place, the number's diamond ticked (`.pg-num.is-done`),
and the wishes that gave points as dashed chips among the options. Every wish for points is in the
line, the ones past the nearest four folded under «y n más» (`pgOpts`). The folded groups
(`prefs.pgList`, `prefs.pgShut`) and the parts' goal sentences are gone.

### The road to Act 2 as the whole route (16 October 2026)

Albert, over Save 4 (Act 1, step 1): could the road be «the whole route», with the step you're on
open? The road tab said its four steps up to five times (the sentence on top, the card, the thread,
the dim medallions of the steps to come, and «The whole road» folded under them), the ring under the
step repeated the card's 3/5, and a step of one thing (walking into the Citadel) listed its own title
again as «What's next». The sibling has no road (Hollow Knight has no Acts); its ledger's rows that
open are the 100% tab's. `83-road-route-variants.html` (kept out of the repo), the real screen
captured over Save 4 (step 1) and `Restore_Points2/restoreData8.dat` (step 4, the first two steps
skipped by the Phantom's way): 1 the shape (**A** the route: the thread down the page, a station per
step, yours open; B the ledger: each step a row of the 100% tab's; C the thread on top as an index
and the ledger under it; D as it was); 2 the step open (**A** the game's words and the list, its
count on its line, no ring; B with the ring; C the list first, the words folded); 3 the other steps
(**A** they open too; B their game line always under the name; C only the name); 4 the end (**A**
the Act it opens as the last station; B none).

**Decision: A in all four** (16 October 2026), built for the road to Act 2 only (`js/app-progress.js`
`routeHtml()`, `css/app.css` `.pg-rt`); the road to Act 3 is next. Each station's button
(`pgRoute`) opens or shuts it, kept while the page is (`routeOpen`), the one you're on open at
first: a step done shows the game's words without the Map, a step to come its card
(`stepCard()`), yours its card and `todoHtml()`, unless its one part has no rows. The route ends at
«You reach · Act 2 · CITADEL OF SONG» (`saveAct`, `pgActName2`). The thread, the step's heading,
the ring, the medallions and «The whole road» are gone from it; Albert also asked that design pages
be drawn in English from now on.

### The road to Act 3 as the whole route (16 October 2026)

Albert, after the road to Act 2: show me the road to Act 3, and propose what's worth changing. It
repeated its five steps as the Act 2 road did, and its first step, unlocking Silk and Soul, has three
parts needed at once (the ten required wishes, 17 wish points, four conditions): three large rings
over the list, half a screen even at 30/31 with one row left. `84-road-route-act3-variants.html`
(kept out of the repo, the first page drawn in English), the real screen rendered by the site's own
code over Save 2 (3/31) and `Restore_Points3/restoreData24.dat` (30/31): 1 the shape (**A** the route,
as Act 2; B as it was); 2 the step's parts (**A** one line, each part its picture, name and count,
ticked when met; B the rings inside the station; C the list split under the parts' heads).

**Decision: 1 A, 2 A** (16 October 2026), built: `actHtml()` is the route for both roads;
`routeParts()` gives the step you're on its lead line (`roadAllThree`, the offer's note, the Needolin's)
and, with several parts, `.pg-rt-parts`; the station's count is the parts' sum, as the tab's card's
(3/31). Gone with the old layout: `partsHtml()`, the later medallions' peek, «The whole road»
(`pgRoad`, `roadWhole`, `roadLess`), `.pg-now`, `.pg-later`, `.pg-whole`, `.pg-rings.is-sum`. The
rings stay in Act 3's «Your game»; the guide without a save keeps its thread and the full road.

### The guide as the route (16 October 2026)

Albert: now Free mode, deciding without options or a page. Without a save (and in Free mode, whose
road is the guide), the tab still drew both roads the old way: a thread across and the full road in
numbered steps, every list folded under «See all n». Built (`js/app-progress.js`, `css/app.css`):
`roadHtml()` is each road under its title and note, as `routeHtml(r, null)`: no step yours, no ticks,
each station with what it asks («5», «31», «4»: its parts' sum) and shut at first (its state kept
apart, `guide:`); opened, its card, its parts (`routeParts()` with the targets only) and its whole list
(`todoHtml(…, false)`: no title, no «What's missing · Everything»; each list its own ids). Gone with the
old guide: `journey()` for the road, the step peek (`pgPeek`, `peekHtml()`), the folds (`pgFold`,
`list()`), `toAct2()`, `toAct3()`, `step()`, `subHead()`, their CSS (`.pg-steps`, `.pg-step*`, `.pg-sub`,
`.pg-fold`, `.pg-jstep`, `.pg-peek-*`, `.pg-says.is-step`, `.pg-says.is-peek`, the phone's
`.pg-journey.is-road`) and strings. The Bellhome Key's rule (Bellhart's Glory and 2 of Pavo's wishes)
is now only its row's line: the whole road listed those wishes under it.

### The road to Act 2, fixed, and the Phantom's way beside it (16 October 2026)

Albert: «el camino al acto 2 tiene errores», checked against the wiki (Acts, Grand Gate, Last Judge,
Phantom, Needolin, The Mist, Sinner's Road), the game's files and all his saves. Two were wrong: the
Grand Gate was a step before the Last Judge, but the Needolin played at the great door calls her and
the objective ends only once she's beaten and the door opens (the arena's Gate Quest Ender, on
SeenLastJudgeGateOpen; no save has the Gate without the Judge); and the Phantom read as the Judge's
alternative, when it is open from the start with the Needolin (the Mist) and the Cling Grip (Sinner's
Road), whatever the Bellshrines (his three Phantom games beat it with four). Albert chose to merge
the Gate and the Judge into one step.

Three rounds (`90`, `90b`, `90c-act2-road-variants.html`, over three of his saves). Round 1 drew the
Phantom as its own station, under step 1, or as a panel; Albert liked two ways you can see, «pero lo
has montado mal». Round 2: **A** two threads in one column, B side by side, C a map with the step
under it; he took A, but «no queda claro que sea un paso alternativo». Round 3 kept A and marked the
other way: **A** framed and set in, «or» between the threads, B first where the threads part, C one
box per way. Step 2's title: **A** «Open the Grand Gate: defeat the Last Judge», with her portrait (B
the objective's «Open: Grand Gate»).

**Decision: round 3, 1 A; 2 A** (16 October 2026), built: `js/acts.js` has the road to Act 2 in
three steps (`grand-gate` done with the Judge) and `alt`, the other ways (`phantom`: `ok`, `open`,
`needs` Needolin and Cling Grip, `skips`, `joins`); `js/app-progress.js` `routeHtml()` draws a start
where the threads part («Two ways in», `.pg-rt-start` and its curve), the Phantom's framed station
before the Citadel (`wayHtml()`, `.is-alt`, «or» between the threads, what it needs ticked) and its
thread beside the steps it skips (`.is-beside`) back into the road (`.pg-rt-join`); lit once taken,
the steps it skipped crossed out on a dotted thread instead of ticked, dashed while open, dotted while
not. The guide's two roads share the wider gutter. Gone: the `judge` step and `roadJudge`,
`pgStepJudge`.

### The Silk and Soul step, lighter (21 October 2026)

Albert: the road to Act 3's first step, «Unlock the wish "Silk and Soul"», had too much text, «feo y
lioso». Over Save 2 (3/31) it stacked the wish's card, its way onto the Map, the line that all three
are needed, the three parts, «What's next» and its toggle, then thirteen rows, nine of them «Complete
the wish "…"», each with who asks, what it asks, what posts it, when it shows up and «What the game
says». `103-silk-soul-step-variants.html` (kept out of the repo), the site's own render over Save 2
and `Restore_Points3/restoreData24.dat` (30/31), reshaped live: 1 each row (**A** its name and one
line, who asks and what, «More» at its end unfolding the rest and the game's words; B the name alone,
opening; C as it was); 2 the list (**A** under the three parts as heads, a part met its head alone; B
one list under the parts' line); 3 the top (**A** the card and its way onto the Map on one line, no
«What's next» title, the toggle on the right; B as it was).

**Decision: A in all three** (21 October 2026), built (`js/app-progress.js`, `css/app.css`):
`todoHtml()` draws a step of several parts under its heads (`.pg-todo-h`, `partCount()`), its rows
named bare (`todo()`: no «Complete the wish», no «Get:» there); its rows' how is `foldHtml()`, the lead
and «More» (`pgFold`, `.pg-fold`) holding what it waits for and the game's words, on every step of the
road; the list has no «What's next» title (the section is labelled by it), its toggle on the right; a
step's card with no words of the game is one line (`.pg-says.is-line`). Gone: the parts' line
(`.pg-rt-parts`) and `pgTodoWish`. The 100% tab's rows keep `howHtml()` and «What the game says».

### Tasks as the three Wishwalls (21 October 2026)

Albert: Tasks is useful but muddled and unattractive; what if it were the game's three boards, and
what isn't on a board shown some other way? Explore more. The tab was twelve folded groups by type
of wish with pips: the type says nothing of where to go. From the game's files: `js/quests.js` FROM
posts 33 of the 53 wishes on a Wishwall (Bone Bottom 8, Bellhart 15, the Songclave 10; a board
that sends you on to someone counts as the board's), the other 20 are asked in person (the Couriers'
seven deliveries, the Alchemist's two…; Fleatopia's at Mister Mushroom's tablet, GIVER null), and
the 21 main objectives. The questsystem also has a fourth board, Pilgrim's Rest's, with no wish. The
walls' own figures are sprites (`bonebottom_quest_board` in bonetown, `belltown_quest_board_larger`
in bell, `sc_wishwall` in tents), and the Wishwall screen's backing and filigree are in quest_ui.
`104-tasks-variants.html` (kept out of the repo), the real site captured over four games (Act 1, 2
with nine promised, 3, Free mode), its panel replaced: 1 the shape (**A** the three walls side by
side and then who asks in person, B by state: promised, to take, done; C one wall at a time, picked
by its figure, as the game's screen; D as it was); 2 a wall's head (**A** its figure in town, B the
game's Wishwall screen, C a plain head); 3 a wish on it (**C** what's left as lines, what's done as
emblems; A emblems with a card on tapping; B all lines); 4 those asked in person (**A** a card per
person with their figure; B one list; C under their town's wall); 5 the main objectives (**A** the
one you're on and a thread of all 21; B one more board; C left to the road).

**Decision: 1 A, 2 A, 3 C, 4 A, 5 A** (21 October 2026). Albert: the idea, yes; the look could be
better. A second round on the look alone, `104b-tasks-look-variants.html`: 1 the wall's frame (**A**
no box, the screen's black lit from its top in its area's colour, a hairline between walls, each
section headed as the pane, a centred title over its filigree; B the game's Wishwall screen, its
backing and filigree; C the box); 2 the figure (**A** larger, lit from behind, on a pool of its light;
B white, as the pause menu's pictures; C as before); 3 the lines (**A** air, no rules, larger
pictures, what a promised wish asks counted with the pane's own slim bar or dots; B as before; C a
small plate each); 4 the people (**A** a gallery, each standing over their name, no boxes, in columns
with no holes; B the cards packed; C a row of figures, one picked); 5 the main objectives (**A** the
one you're on as a title, the 21 on a line by Act as the Acts' track; B as before).

**Decision: A in all five** (21 October 2026), and every wish on its wall, the ten Act 3 requires
too, though the road lists them (round 1, 5 had left them out of Tasks: the walls would count less
than the game's). Built (`js/app-progress.js`, `css/app.css`, `tools/extract-wish-icons.py`):
`tasks()` draws `mainHtml()` (`.pg-nows`, `.pg-track`), the walls (`WALLS`, `wishSource()`,
`.pg-walls`, `.pg-wall`, lit by `--area-line` / `--area-fill` as Your game's card, the Songclave
unmeasured on the spotlight's bone) and the people (`giverOf()`, `NO_FIGURE`, `NOBODY`,
`.pg-people` in CSS columns); `taskList()` the lines (`taskRow()`, `wishMeter()`: dots up to
`METER_DOTS`, else the bar; one thing asked, its count alone) and the rows of pictures (`pgTasksLater`,
`pgTasksDone` the pane's «Completados»). The walls and the pane's bar and dots are extracted
(`assets/icons/wishes/wall-*.webp`, `assets/icons/tasks/bar*.webp`, `dot*.webp`). Gone from Tasks:
the type groups and their pips, the «What's missing · Everything» and «By Act · Nearest first»
toggles (the 100% tab keeps them), `.pg-spacer`, `pgTasksCollect`. test/spots.test.js checks every
wish is on one of the three walls or asked by someone named with a figure.

### Every closed row's pictures (22 October 2026)

Albert: a closed row of the 100% tab with more than twelve things (Tools 51, Silk Spools, Masks,
Memory Lockets, the Lost Fleas, the gauntlets) drew diamond pips; the game's pictures would look much
better. Drawn over Save 4's real rows in `105-progress-strip-variants.html`: 1 past twelve (**A**
three quarters of the size, wrapping, two lines at most on a desktop; B full size, as many lines as
it takes; C one line, overlapping); 2 Masks and Silk Spools (**A** a picture per piece, as their
lists; B a picture per point, the HUD's masks); 3 a phone (**A** no strip, as before; B the strip
under the title).

**Decision: A in all three** (22 October 2026). Built (`js/app-progress.js` `strip()`,
`css/app.css` `.pg-strip.is-many`): every row whose things all have a picture draws them, `is-many`
past twelve; the gauntlets draw their champion (`face`, as the Map: the last wave's enemy's Journal
portrait), in the strip only. Pips stay for a list with a thing that has no picture.

### A pin per group (22 October 2026)

Albert: a pin for a whole group, all the Tools say, to see them on the Map; and where else on the
site. The Map's focus already shows a set of marks alone with ‹ i of n › (App.mapFocus, the road's
steps and the Tasks); the sibling has «See all n on the map» per category and pins on its
Inventory's heads. Drawn over the real screens (Save 4) in `106-group-pins-variants.html`: 1
Progress (**A** the lists' round pin at the end of each row's head, in the rows' pins' column; B
«See the n on the map» atop an open list; C both); 2 the Inventory (**A** on each shelf's head and
by each loose piece; B the shelves only; C none); 3 the Journal (**A** on each area's head; B none).
Asked apart, what it opens: **what's missing**, the nearest to the bench first (not the whole group,
nor following «What's missing · Everything»).

**Decision: A in all three, and what's missing** (22 October 2026). Built: `js/app-map.js`
`App.groupPin` (the pin, kept by an id for the click, none when nothing of the group is left on the
Map; titled «See on the map», as a count of marks isn't the group's: an entry is met in several
rooms), `App.mapLayerKeys`, the action `mapFocusGroup` (sorts by rooms from the bench, then
`App.mapFocus`); `js/app-progress.js` `group()` (the rows' marks, a variant's focus keys, the
gauntlets' `gaunt:` marks); `js/app-game.js` `LAYERS_OF`, `mapPin`, `piecePin` (by the Map's
layers; the Silkeater has none); `js/app-journal.js` `areaPin` (the 'beast' marks of the area's
entries not complete in that area's rooms, else all theirs). Not on Your game (calm), the Crest
screen, nor Tasks (each wish has its own pin and a wall's wishes are posted where it stands).

### The wishes for points, opened in place (24 October 2026)

Albert: on the road to Act 3, the wishes listed for the 17 wish points should be clickable, to see
the task or something. They were plain chips under «Get n more wish points» (the nearest four, «and n
more» unfolding the rest), while the required wishes above them are full rows with who asks, «More»
and a pin. `97-road-points-links-variants.html` (kept out of the repo), the real panel over
`Restore_Points3/restoreData22.dat` (Act 2, 10/17 points, 18 wishes left), the real Tasks tab and the
Map its pin opens: 1 what a tap does (**A** it opens in place: the chip a button, its card under the
points' row drawn as a required wish's row, its pin to where the wish stands now; B every wish as a
row, the nearest four and the rest folded; C the name to its row in Tasks, lit, and a pin beside it to
the Map; D the chip is the Map's pin).

**Decision: A** (24 October 2026). Built (`js/app-progress.js` `todoHtml()`, the action `pgOpt`,
`css/app.css` `.pg-opt`, `.pg-opt-li`, `.pg-opt-card`): each chip is a button (`aria-expanded`,
`aria-controls` its card), the cards rendered hidden after the points' row from the rows the step
already has (`wishRow`: who asks, what it asks, «More» with the game's words, its area), their pin
the Tasks tab's (`focus`, `taskPin`). One open at a time, the chip white on grey as the game selects,
kept by its wish while the page is (`optOpen`); folding «and n more» shuts a card of the folded ones.

### Tasks' people, one row each (24 October 2026)

Albert: at the bottom of Tasks there are many characters, and it looks disorganised and chaotic.
Seen over five games (Act 1, 2, 3, late, Free mode) at 1440 and 390: «Who makes a wish» was a
gallery in four CSS columns read top to bottom, so the order (by Act, then name) read as random and
the columns ended ragged; one person was a line, another (the Couriers) seven, a promised wish a
tall box of meters; whoever was done still took a block of «Complete», «Completed» and one picture;
the figures floated at different heights with no ground; in Free mode the line under a wish
repeated the person over it; on a phone each person took a screen. The sibling's Pantheons are one
row per thing, its picture, its name, its marks lined up. `110-tasks-givers-variants.html` (kept
out of the repo), the real rows, figures and meters captured over those games: 1 the layout (**A**
one row per person, read across: figure, name, area, count, then the lines left two side by side
and what's later or done as pictures with no label; B those rows grouped by area; C even cards in a
grid, the wishes as pictures, a tap opening its line; D as it was); 2 who has nothing to take now
(**A** gathered in a strip at the end, figures only, under «Later» or «Completed»; B kept in place
as a short row); 3 the figure (**A** the same slot for all, on a pool of its area's light as the
walls; B plain). Albert then found the promised wish's box ugly (the veil fading behind its whole
line), and a second round on the same page drew 4 a row's ground (**A** no box, the promised one
known by the game's hollow diamond alone, the people parted by a hairline fading at both ends; B no
box, the figure's light carrying the row; C a faint frame line, no fill; D the box).

**Decision: 1 A, 2 A, 3 A, 4 A** (24 October 2026), the box gone on the walls too, and the line
under a wish that only names the person over it dropped. Built (`js/app-progress.js` `tasks()`,
`css/app.css`): the people as `.pg-people` rows (`.pg-person`, `.pg-person-fig` lit by
`--area-line` / `--area-fill` from `giverOf()`'s area `key`, `.pg-person-who`, `.pg-person-wishes`
with the lines in a grid and `.pg-person-pics`, their «Later» and «Completed» kept for screen
readers), whoever has nothing left now in `.pg-folk` under `pgTasksLater` or `pgTasksDone`
(`leftOf()` shared with the walls' `taskList()`); a wish's `loc` goes from a person's row when it
names that person and their area («Greyroot of Shellwood»), not when it names somewhere else
(«Yarnaby of Greymoor»). Gone: the CSS columns, each person's «Complete», and
`.pg-tasks .pg-item.is-promised`'s veil.

### The road to the end, in Act 3 (25 October 2026)

Albert: in Act 3 the road's tab shows something confusing and without much sense, while the game has
a clearly marked path to the end. It drew the four endings on a thread (not a sequence) and two rings,
«Endings within reach» and «Only in Act 3»: nothing said what to do next. The game's path is its
main objectives in «Tasks» (the wiki's Acts page; js/quests.js CHAIN, Black Thread Pt0 to Pt6, the
Diving Bell's three stages, Bellbeast Rescue), and the save keeps each (QuestCompletionData), checked
on the author's 37 Act 3 saves. `111-act3-road-variants.html` (kept out of the repo), the real tab
drawn as the road to the end over `user4.dat` (The Dark Below), `Restore_Points3/restoreData33.dat`
(two Old Hearts) and `user1.dat` (Sister of the Void seen, 100%), and the guide: 1 under the road
(**A** nothing, the road ends at Sister of the Void; B the endings' strip; C the strip and the two
rings), 2 the guide without a save (**A** three roads, to Act 2, Act 3 and the end; B two).

**Decision: 1 A, 2 A** (25 October 2026). Built: `js/acts.js` `end()` (a step per objective, the
Dark Below's four stages counted, the Old Hearts as any three of the four `old-heart` pieces then the
Shamans, Last Dive as the Everbloom and the ending: its quest is never marked complete),
`js/app-progress.js` (the route's stations titled by «Tasks», its words by the stage on, its pins the
objectives' own, the Bell Eater's at every Bellway; the end node «The ending · Sister of the Void»,
lit once seen; the tab's card and the line on top count its steps), `css/app.css` `.pg-rt-end.is-done`.
The endings' strip, the rings and their medallions are gone (`gameHtml`, `ring`, `medal`, their CSS
and tokens).

### Why a wish isn't on its Wishwall yet (31 October 2026)

Albert, after the Map's card for the Reserve Bind (PR #212): the Tasks rows have the same problem,
much text nobody will read, and a player still won't know why a wish isn't there. The rows of the
late wishes said who asks and «More», which unfolded the whole rule in a paragraph (Final Audience's
four lines), the same whether the wish was posted or not: the save says it. Read in the game's files
(each quest's playerDataTest in `questsystem/quests.bundle`, and GameManager.TimePasses and
TimePassesElsewhere in Assembly-CSharp) and checked against the 87 saves: Restoration of Bellhart
also needs a relic sold to Scrounge (BelltownRelicDealerGaveRelic) and a Needle upgrade, Pavo's
part is only talking to him (BelltownGreeterConvo); Trail's End also the Faydown Cloak; Bellhart's
Glory BelltownHouseState 1 (Restoration done, then a rest); Balm Sherma met in Songclave
(metShermaEnclave), not anywhere; Strengthening enclaveLevel 2 too. `117-tasks-why-variants.html`
(kept out of the repo), the real tab captured over `user4.dat` (Act 3), two restore points (Act 2,
Act 1) and Free mode: 1 a wish not posted, with a save (**A** its next step alone, its picture, words
and count, a link to it on the Map, the row's pin too; B every step as pictures, the next ringed;
C «Not on its Wishwall yet · Why» with the steps as a checklist), 2 one that waits for another wish
(**A** «after» it, a jump to its row; B its name, no link; C moved to «Later»), 3 Free mode (**A**
«Posted later · Why» with the steps folded; B nothing). Common to all: a wish the save says is
posted says only who asks; one not posted has its picture dimmed.

**Decision: 1 A, 2 A, 3 A** (31 October 2026; Albert, the same day: people come for a guide, not
lore, so the steps are short and to act on). Built: `js/savefile.js` `posting` (the flags above),
`js/app-progress.js` `wishNext()` (the steps by wish, `STEPS` and `POSTED`; `App.wishNext` for the
Map's Wishwall cards, which still say `App.wishPosts`' rule), `nextHtml()`, `stepHtml()`, the
`pgJump` action and `pgFold`'s own label; `css/app.css` `.pg-task.is-locked`, `.pg-step`,
`.pg-task.is-flash`; the steps' words in `js/i18n.js` (`pgStep*`, `pgAfter`, `pgPostedLater`,
`pgWhy`). Final Audience's step to wake the Sentinel goes to its dormant mark in Cog_10 (PR #212).

## Step 6 · Map

### What there is (28 September 2026)

The game's map with every missing piece in its room, the benches, Bellways, Ventrica stations and
gauntlets as the game's pins, Hornet at the bench and her way from the previous one; above it two
rows of switches (the step 2 diamond, then the kind's dot or glyph, its name and count) and the
zoom as a choose-one (Whole · ×1.5 · ×2.5); under it a long note and *Closest to your bench*.
On a phone the switches take a screen before a small map. With the 76 benches on, the map is
covered in rings. No search, no area names.

### What the sibling has

A search above the map; the zoom as a boxed toolbar floating on the map (+ − full screen); the
area names on the map; the layers under it in groups (Collectibles, Towards 112%, Places, Your
game) with «Show all · Hide all» and «Always show the whole map», «Also show what you have»,
«Show the area names».

### The options (drawn in `12-map-variants.html`, the real map and pins)

In all three the layer's own picture is the switch (off, it dims) instead of a box beside it,
the area names can be on, and the benches start off.

- **A · the sibling's**: the search above, the map with its floating zoom and the area names,
  the layers grouped under it, then what's closest.
- **B · side panel**: the map wide on the left; on the right the search, the layers one per line
  and what's closest.
- **C · the map first**: the map fills the plate, the layers a compact legend floating on its
  corner, the search and zoom on its top edge; the list under it.

### Decision (28 September 2026)

Albert chose **C · the map first**, **area names on, with a switch**, and **Free mode's marks** on
the Map too. Built (`js/app-map.js`, `css/app.css`):

- `.mp-stage`: the view bleeds to the frame's inner edge; whole it's the map's own height, closer
  (`.is-zoomed`, ×1.5 · ×2.5 · ×4) a window that scrolls. On it the search (`.mp-find`), the zoom
  toolbar (`.mp-tools`: +, −, full screen through `requestFullscreen`) and the legend
  (`.mp-legend`, folds, `prefs.mapLegendOff`), whose switches are each layer's own mark
  (`.mp-sw`, `aria-pressed`). Benches start off (`PLACES_ON`).
- Area names (`AREA_NAMES()`: each area's name at the middle of its drawn rooms, those with more
  than three), `prefs.mapNames`; on a phone only when zoomed.
- The search matches areas and gauntlets (accents folded); a result zooms to ×2.5, scrolls there
  and pulses `.mp-ping`.
- Free mode: `App.freeView()` (js/app-progress.js) says what's missing; Hornet, her way and the
  lit pins only with a real save.

### The symbols (28 September 2026)

Albert: the sibling draws each thing as the game does, and mapgenie.io's Silksong map is
attractive (teardrop pins, a colour per group, a white glyph; seen 28 Sep: groups Points of
Interest, Collectibles, Items, Equipment, Enemies, Quests, Other, some 50 categories). The game's
own map pins were read from its files (`hornet_map.spriteatlas.bundle`: `pin_bench`,
`pin_stag_station`, `pin_tube_station`, `pin_flea`, `pin_shop`, `pin_steel_servant`, the quest
icons, the markers), kept for the mockup in `design/map-pins/`. Drawn in
[`13-map-symbols-variants.html`](13-map-symbols-variants.html) on the real map zoomed in: A · as
the game draws it (each piece its own picture, the places the game's pins: the sibling's way);
B · mapgenie's pins; C · the game's round badge (a dark disc with a rim in the kind's colour, the
picture inside).

Albert also noted many things are missing from the map (Tools, Crests, bosses, NPCs, vendors,
wishes…). He chose **C · the game's round badge**, and the missing content as **a step of its
own (11), after the tabs**. Built: the game's own map pins in `assets/map/pins/`
(`tools/extract-map-pins.py`, 24 of them: the three places use `pin_bench`, `pin_stag_station`
and `pin_tube_station`, the rest are for the map's own work, outside this review); in `js/app-map.js` `mark()` draws a piece as
the badge (`--badge`, the kind's colour as its rim, the item's own picture inside) and
`placeMark()` a place as the game's pin, a gauntlet as the badge with its needles; the legend
and the closest list use the same marks. `--mp-s` sets their size (22 px whole, 28 zoomed, 14 on a
phone whole).

### Moving around, the intros, the gauntlets' mark (28 September 2026)

Albert: the map was a still picture; it should move as the sibling's does. Built: the map and its
marks are one layer moved and scaled by a transform (`applyView`, `zoomAt` in `js/app-map.js`):
drag, the wheel and a pinch zoom at the pointer, a double click zooms in, + and − at the middle,
and ⤢ the large map (the window's width and height, `prefs.mapBig`, the sibling's). Marks and
names keep their size on screen (`--k`). Close up the images swap to twice the resolution
(`rooms-hd.webp`, `states-hd.webp`, 5488 × 4369, written by `tools/extract-map.py` at 96 px a
unit; the game draws at 100), and the layer has no `will-change`, which blurred it. Hornet's walk
keeps her in view (`App.mapKeep`).

He also asked to drop the screens' introductory lines («The game's map, with Hornet at your
bench…»): gone from the Map, Saves, Inventory, Progress and the Journal (their keys too). Kept:
the lines that say something about your state or lead somewhere (the Crest screen's note on a
save's build with its Free mode link, Combat's build line, the gauntlets cleared, the import's
steps).

The gauntlets' mark (two strokes crossed, read as an «x»: «queda horroroso»): options in
[`14-gauntlet-mark-variants.html`](14-gauntlet-mark-variants.html): A · the arena's champion (the
Journal's portrait of its last wave's enemy on the red badge), B · the needles drawn, C · a
challenge shield. Albert chose **A · the arena's champion**: built (`placeMark` in
`js/app-map.js`, `champion()`: every one of the 49 has its portrait).

The marks are tappable, as the sibling's (Albert asked): a tap opens a card over the map
(`cardHtml`, `paintCard` in `js/app-map.js`) with the mark's picture, its name, its area and Act,
the rooms from your bench and how it's had (`App.howPiece`, js/app-progress.js); in Free mode a
piece's card marks it had (`mapMark`, the Inventory's marks); a gauntlet's card gives its waves, its
reward and «Fight it in Combat» (`mapFight`: Combat's gauntlets, that one chosen). The card follows
its mark as the map moves; ×, Escape or a tap on the empty map close it; a drag isn't a tap.
The floating legend was in the way (Albert): it's under the map now, in two rows, no fold.

### Progress, retouched (28 September 2026)

Albert missed the timeline: it only showed before Act 3. In Act 3 now the whole game at a glance
(`journeyAll` in `js/app-progress.js`): Act 1, Act 2, Act 3, then the four endings, lit the ones
the save has seen. The save keeps them in `playerData.CompletedEndings`, the game's
`CompletionState` flags (read from `Assembly-CSharp.dll`: Act2Regular 1 = Weaver Queen,
Act2Cursed 2 = Twisted Child, Act2SoulSnare 4 = Snared Silk, Act3Ending 8 = Sister of the Void;
the wiki's Endings page agrees; ENDING_B «Strung to Serve» is cut), read as `g.endings`
(`js/savefile.js` ENDINGS). He also found dull, and so removed: the «Your 100%» label, «It matches
the 63% the game shows» (the line stays only when the figures differ) and the purchase-cost line.

### The selector under the map (11 October 2026)

Albert: improve the whole selector under the map, its sections, and replace the pictures that look
cheap; look at the sibling. What there was: three styles of control in one row (the Acts, two
diamond checks, a loose «Aa»), five groups whose «All · None» sat at the far edge, 33 layers each
the map's 22 px disc with the art shrunk inside (muddy; off, all of it at 30 %), nine hand-drawn
glyphs (padlock, folded map, notice board, figures, house, star, book…), counts of what's
missing only, the six relics as six layers, and a long closing note. The sibling's filter
(hallownest js/app-map.js filterHtml, its design/16 and /24): a head with the title and show all ·
hide all, groups that fold whose title is their switch, the bare art at 28 px greyed when off,
had/total, sets that open. Options drawn over Save 4 and Free mode (a variants page not kept in
the repo): 1 · layout A like the sibling, B columns, C tabs; 2 · pictures A bare with every glyph
replaced from the game's files, B only what the repo had, C the disc; 3 · groups A new, B as
they were; 4 · counts A had/total, B missing; 5 · the note A gone, B one line.

Albert chose **all the A's**. Built (`js/app-map.js` GROUPS, SETS, legendArt and the selector in
the screen; `css/app.css` .mp-legend to .mp-inside):

- The head: «What the map shows», «Show all · Hide all», the Acts and the three choices as the
  step 2 on/off (`.check`).
- Seven groups: Towards 100% (Hornet's upgrades, her gear, then the materials and the rest), Places,
  Fights (gauntlets, bosses, unique enemies), People, Collectibles (the relics one set, its caret
  opening the six), Secrets (caches and walls), Your game. Each folds (`prefs.mapOpen`; all open at
  first, on a phone only the 100%); its title switches all of it.
- Each layer's switch is the game's art, bare, in grey when off (`--missing-art`). The glyphs went:
  Shakra's Journal portrait, Lace's for bosses, a Rhinogrund for unique enemies, the Bellhome's
  bench pin, and five sprites from the game's atlases into `assets/map/icons/`
  (`tools/extract-map-icons.py`, one command): a key (`I_slab_key`) for locked doors, the Wishes and
  Journal tabs of the pause menu, a wish's emblem for who asks for one and the herald's for who
  gives a thing of the 100%. The map's own marks take the same pictures. Only the breakable walls
  keep the bricks: the game's walls (`break_wall`) are tall dark rock that doesn't read that small.
- The counts: had of total in a save (complete in `--good`), a plain count for what isn't had
  (benches, shops, people), the total in Free mode.
- The closing note is gone (`mapNote`, with `mapAll` and `mapNone`).

### Passages: levers, gates, doors, shortcuts (11 October 2026)

Albert, setting the Map beside mapgenie's: things are missing (its Locked Door 89, Lever 58,
Shortcut 26, Needolin Door 5, Silk Wall 2). His rule: only what the save records, so each mark goes
had when the save says it's open. The game's 590 scenes, read with UnityPy, give 87 levers, 16
pressure plates, 37 gates, 25 doors a key opens, 44 shortcuts (31 of them the one-way walls already
among the breakable walls) and 2 silk walls, each an object with a `PersistentBoolItem` of its own
(checked against his two 100% saves). The Needolin's doors keep nothing in the save. Options drawn
in a variants page (not kept in the repo), over the real map
and selector: 1 · where (A a new group, B a set in Places, C in Secrets); 2 · the one-way walls (A
to Shortcuts, B left with the walls); 3 · the plates (A with the levers, B out); 4 · the locked
doors (A grown, with the save's check, B as they were); 5 · the icons (A the game's art where it
reads, a glyph where it doesn't, B glyphs, C all art); 6 · on at first (A none, B levers and gates,
C all).

Albert chose **all the A's**. Built: `tools/extract-pickups.py` writes them (`doors`, with each
scene's own name from `aa/catalog.bin`), `tools/gen-spots.js` appends them to EXTRAS as
`['bool', Scene, id]`, and `js/app-map.js` draws a new group after Places, «Passages» (Levers, Gates, Locked
doors, Shortcuts, Silk walls), off at first; the lever and plate icons come from the game's atlases
(`tools/extract-map-icons.py`), gates, shortcuts and silk walls take glyphs.

### The wishes and the main objectives (11 October 2026)

Albert, setting the Map beside mapgenie's: things are missing. Its Quests group has Quest Item
(66), Objective (21) and Wish (48, each where it's done), and Other has Lore (80) and Point of
Interest (11); the Map had only the Wishwalls and who asks for a wish. His rule: everything added
has to follow the save. Read from the game's files (`tools/extract-wishes.py`): 22 things a wish
asks for, each with its flag, held or its wish granted; 30 places where a wish is done (the map's
own pins for the deliveries and the Steel Sentinel, whose save keeps the three spots it chose and
which were seen; the Herald's seven flags; the room where the game ends a rescue or a fight); the
map's own pins for 19 of the 20 main objectives. The 57 inscriptions keep nothing in the save;
nothing was found for mapgenie's points of interest. Options drawn over the real map, Free mode
and Save 1 (`31-map-quests-variants.html`, not kept in the repo): 1 · the selector A a group
«Tareas» (`PANE_QUESTS`), B inside People, C one set with a caret; 2 · the marks A each thing's own
art (its inventory picture, its wish type's emblem, the map's objective pin), B the map's pins, C
an emblem per layer; 3 · the link to the Wishwall A a button in the card, B and a thread on the
map, C the name only; 4 · the things A only what a wish asks for, B and the key items (Cogheart
Pieces, Pristine Cores, the Ruined Tool, the Crawbell, the Craw Summons); 5 · the inscriptions A
left out, B as places with no state.

Albert chose **all the A's**, with a later step counting an objective done. Built (`js/spots.js`
TASKS, `js/app-map.js` the group «Tasks» and the card, `js/savefile.js` the checks `held` and
`steel`): People keeps Shakra and who gives a thing of the 100%.

### The people (11 October 2026)

Albert, setting the Map against mapgenie's (146 NPC marks, 23 vendors): «faltan cosas». The site
had 7 people (who gives a thing of the 100%, and Scrounge), the wish givers, 10 shop rooms and
Shakra. Read from the game's scenes: 79 title keys on talkers (an NpcDialogueTitle, or the title
a talker's own FSM shows), named by the dump's `<KEY>_SUPER/_MAIN/_SUB`; their figures from their
own tk2d sprites; and for each, the playerData their scripts read. The game's ShopOwners are
exactly js/shop.js's nine vendors; outside them only the Couriers' wish shop, the Moss Druid
(Mossberries for rosaries) and Creige (drinks) trade. Options drawn over three of Albert's saves
(Acts 1, 2 and 3): 1 · the selector (A one more switch «Everyone else», B one switch for all, C by
role); 2 · the mark (A the herald, B their own figure, head and shoulders, C the whole figure with
no disc); 3 · met (A not met yet dimmed, B met dimmed, C met hidden); 4 · who moves (A only where
the save says now, B every spot with the current one lit); 5 · crowded rooms (A each at their own
point, B a count from afar); 6 · vendors (A in Places with the shop pin, B in People).

Albert chose **all the A's**. Built: `tools/extract-people.py` (kb/data/game/people.json and
assets/map/people/), `tools/gen-people.js` (js/people.js, in npm run data: a hand table of met
flags, departures and where-now rules that stops when a field isn't one the person's scripts read
or a room isn't theirs), `js/savefile.js` keeps those fields (`peopleVars`), and js/app-map.js
draws «Everyone else» (54 people) and the three traders. The 29 with no met flag are places with
no state. Garmond is always «comes and goes» (his garmondIn<Room> flags stay set after he moves
on); Sherma, Gilly, the Green Prince, Ballow, Mister Mushroom, Flick, Reed and the Caretaker show
every spot: their numbers or flags aren't tied to rooms yet. Styx and Crull and Benjin were
checked and don't trade, so the vendors are 13 (Scrounge's in People), not the 15 first counted.

### The groups, without «Towards 100%» (12 October 2026)

Albert, setting the Map beside mapgenie's (its 56 Tools against the site's 51): grouping by what
counts for the 100% is the wrong axis; redistribute it. The game has 57 Tools: 51 count, four are
upgrades that replace one that counts (Curvesickle, Druid's Eyes, Claw Mirrors, the Shell
Satchel), and a wish lends two and takes them back (the Snare Setter, the Needle Phial). First
round (a variants page not kept in the repo): 1 · groups A like the Inventory, B like mapgenie
(Equipment, Collectibles, Items), C only an Equipment group; 2 · the six A a layer of their own, B
inside the Tools, C left out; 3 · the 100% in one tap A a button, B nothing. Albert liked B
but not a copy of mapgenie's, so a second round made it ours: 1 · the Tools A in the game's
«Blasón» (PANE_TOOLS), by slot colour, B one layer under «Equipment»; 2 · the upgrades A a group of
their own, B spread as mapgenie does; 2b · its name A «Mejoras», B «Salud, seda y aguja», C «Lo
que te hace crecer» («Hornet» read as confusing); 3 · the six A in their colour, apart, B a layer,
C out; 4 · the 100% A a diamond on each layer that counts and the button, B the button, C nothing.

Albert chose **«Mejoras»**, the **«Blasón» by colour**, the six as a **sub-layer that unfolds**
(as the sibling's sets do), and **only the button**. Built (`js/app-map.js` GROUPS, SETS, HUNDRED,
OTHER_TOOLS; `tools/gen-spots.js` places the six where each lies, Druid's Eyes with the Moss Druid,
the Needle Phial with Zylotol): Upgrades (Mask Shards, Spool Fragments, Silk Hearts, Needle, Pouch,
Kit, abilities), Crest (the Tools, one switch whose caret opens Red, Blue, Yellow and Outside the
100%; Crests; Silk Skills), Collectibles (Lockets, Fleas, Old Hearts, Melodies, Everbloom, the
relics, Mementos, the Bellhome, silk cocoons, Eva's), Items (Craftmetal, Pale Oil, Mossberries,
Silkeaters, maps, key items, rosaries, shell shards), then Places to Secrets as they were. «Only the
100%» beside «Show all · Hide all» turns on just the layers that count. A save's earlier `tools`
layer reads as the three colours.

### Retouch: the map's ground (14 October 2026)

Albert: the map «parece un bloque negro pegado en un fondo difuminado». The stage and the view
painted the scene's black edge to edge of the frame, over the screen's light from the top, so the
Map was the one screen with no light and a hard black rectangle in the frame.

The options (`50-map-ground-variants.html`, the real site with the variant over it; kept out of
the repo): **A** no ground of its own, the screen's light behind the map and, closer up, its edges
fading into the frame; B a window inside the plate's padding, a hairline in the tab's colour and a
soft light inside (narrower on a phone); C no ground, edge to edge, cut where it ends.

**Decision: A** (14 October 2026): `.mp-stage` and `.mp-view` lose their background and
`.mp-canvas` takes a mask that fades its four edges; the large map and full screen, which leave the
frame, keep the black.

### Retouch: counts, names and the card (14 October 2026)

Found in the whole-site review (the Map, agent 4): the «Your game» group's title showed a bare
number (what it shows: the Journal's missing entries plus the cocoon) beside its Journal's own
«233/235»; from afar, area names drew over one another (Cogwork Core over the High Halls, the
Whispering Vaults over the Coral Chambers, Wormways and Moss Grotto by Bone Bottom); and a card
opened on a mark near the top went over the search and the zoom.

The options (`64-map-variants.html`, the real Map of an Act 2 restore point; kept out of the repo):
1 the group's count, **A** had of total as its Journal, B none, C as it was; 2 the names, **A** never
over one another, the larger area's (by its rooms) staying and the rest with the zoom, B over the
marks, C both, D only zoomed in as on a phone, E as they were; 3 the card, **A** below its mark when
above it would cover the search or the zoom, B always at the map's foot, C as it was.

**Decision: 1 A, 2 A, 3 A** (Albert, 14 October 2026). `js/app-map.js`: a group's count leaves the
cocoon out (it's never had, nor many), so «Your game» counts as its Journal; `unclutter()` hides,
from afar (zoom up to 1.5), a name whose box meets a larger area's (`.mp-name.is-crowded`), worked
out again when the map, its size or the zoom changes and once the typeface is in; `paintCard()`
flips the card below its mark when above it would meet `.mp-find` or `.mp-tools`. On a phone the
names already waited for the zoom.

### Retouch: the marks' size (14 October 2026)

Albert: «revisar el tamaño de todos los items en el mapa para que tengan todos un tamaño similar».
Measured over Free mode and his four saves (562 different pictures, alpha over 40): every mark is
one disc (22 px on the whole map, 18 on a phone, up to ×1.25 close up; bosses, places and the fine
layers alike), its picture's canvas in a 0.92 box. Most art already filled 0.85 to 0.92 of the disc;
the outliers were the Mask Shard at 0.50 (its file has a fifth of margin all round, tiny in the
selector too), the Journal's portraits at 0.73 (bosses, gauntlets, unique enemies, Shakra, the
Journal: 323 pictures), the place pins at 0.79, and up to a tenth of a picture past the rim (the
people's busts, keys, levers, Longpin, the Plasmium Phial; the Needle at 1.06). By weight (opaque
area) they go from 0.06 of the disc (Clawline) to 0.96 (a pilgrim's head).

The options (`70-mark-size-variants.html`, the real site on its Map with a sampler of every layer;
kept out of the repo): 1 how to even them, **A** the same visible box, B by visual weight, C as
they were; 2 the disc, **A** one size for all, B by role (bosses ×1.25, places ×1.1, fine ×0.8), C
only the fine ones smaller; 3 the rim, **A** each picture whole inside the disc, B cut by it, C as
it was; 4 **A** the selector and the lists measured the same way, B the map only.

**Decision: 1 A, 2 A, 3 A, 4 A** (Albert, 14 October 2026). `tools/fit-marks.py` (`npm run
mark-fit`) measures every picture a mark can show and writes `js/mark-fit.js` (its canvas, its
opaque box's centre and longest side, its farthest opaque pixel; the Needle's box once turned;
Eva's slot signs from js/crest-slots.js); `test/mark-fit.test.js` fails when a picture has no
measure or a measure no picture. `js/app-map.js` `fitOf()` places each one: its opaque box centred,
its longest side 0.80 of the disc, shrunk just enough that nothing crosses r 0.45 (the plate is
0.47); `artOf()` draws the Map's and Your game's area map's marks from it, and `img()` the HTML
discs (Your game's lists, the card) and the selector's bare pictures (0.86 of their square, no rim)
through `.mp-fit` (css). The glyphs stay as they were: white strokes on black already weigh as much
as a picture.

### Retouch: a room's parts not mapped (14 October 2026)

Albert, on a new game: «veo que está descubierto, pero en el juego no lo he descubierto», a part of
the Marrow (Bone_16_top) in colour with «Whole map», which the game doesn't draw. It came from the
rule that made a room whole in colour once any part of it was mapped (design/00-study.md, «Colour
only where the game draws»). His choice: in colour only what the game draws, piece by piece, and
everything else faint, a room's parts not mapped too.

The options for how those parts look beside the mapped ones (`74-map-parts-variants.html`, the
Map's own composition over three real saves; kept out of the repo): **A** faint as the rest of the
map, B a stronger faint (0.7), C the outline only, D faint with a soft edge at the cut.

**Decision: A** (Albert, 14 October 2026). `js/rooms.js mapView` lost the whole-room rule; nothing
new is drawn, and the game's straight cut shows as a change of tone.

### What you already have (15 October 2026)

Albert: «En Map, añadir botón para ver también lo que ya tienes». In a save (and Free mode's
marks) the Map leaves out what's had, with no way to bring it back; the sibling has «Also show what
you have» among its map's choices, its marks at 0.4. The game has its own switch for the same job
on its Wishes pane: «Show Completed» / «Hide Completed» (`INV_TOGGLE_COMPLETED_ON`, `_OFF`).

The options (`77-map-had-variants.html`, the real site on its Map over three saves, 15 %, 45 % and
79 %, and Free mode; kept out of the repo): 1 where, **A** a `.check` beside «Whole map» and «Area
names», B a text button beside «Show all · Hide all · Only the 100%» flipping its label as the game's
prompt, C a button with the tick on the map's zoom bar; 2 the words, **A** «Mostrar completados» /
"Show Completed" (the game's), B «Ver también lo conseguido» / "Also show what you have" (the
sibling's), C «Completados» / "Completed" (`COMPLETED`); 3 the look, **A** dimmed with a tick in
`--good` on its corner, B dimmed only (the closed benches are already at 0.4), C the tick only, D an
empty ring; 4 Free mode, **A** too, with what's marked, B only with a save.

**Decision: 1 A, 2 A, 3 A, 4 A** (Albert, 15 October 2026). `js/app-map.js`: `prefs.mapHad`
(`mapHad`, off at first) lets `layout()` place what's had too, `is-had` with its tick
(`HAD_TICK`), out of the fine layers' counts per room; the search finds it, and like every switch it
ends a focus. `css/app.css` `.mp-mk.is-had`, `.mp-tick` (`--mp-had-dim` 0.42); whole again on hover
or picked. The counts don't change: had of total as before.

### The Journal's enemies, every room (16 October 2026)

Albert, on the Map's selector: the Void Masses apart from the other unique enemies (their own
switch, «Masa de vacío» / "Void Mass", `NAME_BLACK_THREAD_CORE`), and then «Enemigos únicos» read as
nothing a player would know before turning it on, and only served the Journal: 3 Rhinogrunds (2
asked), 3 Covetous Pilgrims (2), 6 Shardillards (3). His idea: the Journal on the Map instead.
`js/journal-rooms.js` already has every room each of the 237 entries is in and how many (1150 rows,
402 rooms, up to 15 entries in one): too many for a switch. A first page,
`83-unique-enemies-variants.html` (kept out of the repo), split «Enemigos únicos» (A one switch per
enemy, B one with the sets' caret, C one renamed); the idea above replaced it.

The options (`84-journal-map-variants.html`, the real site in Free mode: the entry, the Map's search
and the focus on the Shardillard's 7 rooms; kept out of the repo): **A** from the Journal, the
entry's pin opens the Map's focus on every room, B from the Map, its search finds each entry and
opens the same focus, C both. In all three «Enemigos únicos» leaves the selector.

**Decision: A** (Albert, 16 October 2026), the Void Mass's switch kept. `js/app-map.js`: a 'beast'
mark per entry and room (no switch, never in the search), `App.mapBeast(id)` the focus on them, its
card «{n} en esta sala» / "{n} in this room" with the kills and «Ver en el Diario»; the other
spawns' marks are gone. `js/app-journal.js`: the pin opens it, with a save or without, complete or
not.

### The switches' contents (16 October 2026)

Albert: «haz una revision profunda de todos los interruptores del mapa», in four parts (names and
icons, save checks, contents and grouping, positions); this is the third: is each thing in the right
switch, once, each switch in the right group, on or off at first, counted right? Swept over Free
mode and all 70 of his saves (every mark dumped from the site; same name in the same room across
layers, marks against distinct save checks, `HUNDRED` against `js/completion.js`), with #113 and
#117 in. Found: «Only the 100%» lit six layers that don't count (Memory Lockets, Lost Fleas, Old
Hearts, Melodies, Craftmetal, Pale Oil: 68 marks) and four abilities outside it (the two cloaks,
whose cards didn't say so, and the two melodies); since #113 the Journal switch counted 193 entries,
not the Journal's 236/237 (design/64, 1 A), and the Void Mass sat twice in Dust_11; Eva's rewards
(Crest things) and the small silk cocoons (struck for a bar or two of silk, the wiki's Silkeater)
in Collectibles; Shakra, one of the game's nine ShopOwners, in People; the lifts, gone once called,
in Places; counts by mark (twelve breakable walls listed twice by the completionist at one point,
two places for one map or key, the 14 Silver Bells and the Bell Beast's 13 spots of one check each);
the Heart Memento, found nowhere (whichever Old Heart The Old Hearts doesn't take), marked on the
Pollen Heart; the Pinstress's fight twice in Peak_07 (her boss mark and Fatal Resolve's place).
Checked and right: Pristine Cores and the Hornet Statuette are shell shard items (each breaks into
shards); the three rosary switches never share a save object; the Materium, Farsight and Crawbell
are two steps (found, then built at home).

The options (`87-map-contents-variants.html`, the real selector over Free mode, Save 3 and Save 4,
with the state after «Only the 100%»; kept out of the repo): 1 «Only the 100%» **A** exactly the
100%, B as it was; 2 the abilities **A** a set like the Tools (of the 100%, outside it), B one switch;
3 the Journal's count **A** the whole Journal, the Void Mass left to its switch, B what it draws; 4
Eva's rewards **A** in Crest, B on her card only, C in Collectibles; 5 the small silk cocoons **A** in
Secrets, B in Items, C in Collectibles; 6 Shakra **A** in Places by the Vendors, B inside Vendors, C
in People; 7 **A** the lifts to Passages, B and the Bellshrines to Tasks, C as they were; 8 counts
**A** one per save check, B only the doubled walls, C per mark; 9 the Materium, Farsight and Crawbell
**A** in both, B the key items only, C the Bellhome only; 10 the rosaries **A** as they were, B the
loose ones to Items; 11 the Heart Memento **A** off the map, B kept; 12 the Pinstress's fight **A** on
the boss card, B both.

**Decision: A in all twelve** (Albert, 16 October 2026). `js/app-map.js`: `HUNDRED` the ten
categories; `FIRST_ON` keeps the six on; 'arts' the seven, 'arts-other' the four (`mapArtOut` on
each card), the set `abilities`; a stored layer list with 'arts' gets 'arts-other' once, silently
(`prefs.mapArtsOut`); `journalTally()` counts the Journal switch, and an entry whose things have a
switch (`OWN_SWITCH`, the Void Mass) isn't drawn; the groups as chosen; `layout()` counts by a mark's
`chk` (its save check); `WISH_FIGHT` folds a wish's place in its boss's scene onto the boss's card,
`App.mapKeyOf` sending Progress's task pins there. `tools/gen-spots.js`: an extra of a kind with the
same check in the same scene goes in once, and the Heart Memento has no mark
(`test/spots.test.js`).

«Only the 100%» audited again (18 October 2026): its 124 marks are exactly the 100% in Free mode
and in all 87 of Albert's save files. The area cards added up to 118: the Songclave (two rooms) had
no name, so its six were in no card. The options (`93-only-hundred-variants.html`, kept out of
the repo) also asked whether the button shows it's on, toggles back, or touches «Show Completed»
and the cocoon. **Decision:** only the Songclave's name and card (Albert, 18 October 2026): an area
of three rooms or fewer is named when it holds a thing of the 100% (`AREA_NAMES`); the button
stays as it was.

### The save checks (16 October 2026)

Albert: «haz una revision profunda de todos los interruptores del mapa», part 2: does each mark's
had or done follow the player's real save? Every mark's check was run over the 77 files of the
author's saves (four games: 100%, Steel Soul 100%, 15% and 10%), both through `game()` and through
a slot (`toSnapshot` → `gameOf`, what the page reads), and every mark's object was read in the
game's scenes: what switches it on or off, by which flag, in which Act or mode, and what writes
for it instead of its own bool (`tools/extract-gating.py`). The findings and their options went to Albert with
`86-map-save-checks-variants.html` for the one that changes a look (the live Map with the Steel
Soul save, its marks in the site's own markup over the ground the site drew; kept out of the
repo). **Decision: A in all twelve** (Albert, 16 October 2026):

1. **The Silver Bells**: a slot kept one of the seven drop spots of a room (they share kind, room
   and check, and `TASK_AT` took the last): now a task's key stands for all its marks.
2. **A way is open by what the save keeps**: its own bool, or the flags its own components set
   (a Lever's `playerDataBool` never writes the lever's bool: Ant_17, Dust_05, Room_CrowCourt; a
   pressure plate's, a key door's receptacle, a Slab lock's FSM), the other lock of a cell door
   (only the side used saves), the flag that takes it away (Mosshome's silk vines with
   defeatedBellBeast: a game cuts one, the other or neither), and the flags its scripts set
   (PD_WAYS: the Docks' back entrance seen from three rooms): 48 ways, of which 13 that no save
   ever had now turn, and 19 pending in the 100% save (17 in the Steel Soul one). A key door isn't
   opened by a flag that only takes it away (Bone_12's second cell, left for a later look).
3. **What the game takes away**: what it swaps out when Act 3 begins (35 extras and 5 gauntlets
   under the rooms' «Normal World») and the other arena of the Slab's pair go with what's done, **1 A** hidden
   with it and, with «Show Completed», dimmed with a cross in `--muted` where the tick goes; **2
   A** its card says «Ya no está» / "No longer there" and why (the site's words: the game has none).
   B was faint at 0.4 always, C the tick, D as before.
4. **One mode's things** (Coral_37's silkeater and cocoons outside Steel Soul, Dust_11's wall in
   it) aren't on the other mode's map.
5. **Hidden corners**: a cover inside a breakable is uncovered by the breakable's bool too, one a
   flag takes away by that flag; one never switched on, the demo's or only one mode's isn't asked
   for (61 of 221 rooms could never complete).
6. **The Act 3 Moss Mother** keeps no bool of her own: beaten once the Journal's Mossbone Mother
   kills pass the Chapel's and Weavenest Atla's (`['kills', name, n]`).
7. **Last Dive's pin**: its quest is never completed, even after the ending; done as its wish is,
   by Lost Lace in the Journal.
8. **Sinner's Road's first gauntlet**: by CollectedDustCageKey, which takes its key's pickup away.
9. **Key doors**: every one a mark with a check (Ward_01's White Key machine writes the lift's
   bool), the demo's none.
10. **People**: the Second Sentinel met once woken or fought; Garmond gone once Lost Garmond is beaten.
11. **Never had**: what the scenes never switch on (switched off, with nothing that is on
    pointing at or naming it: Clover_04b's two gates are worked by a plate nothing switches on)
    and the demo's aren't marks: 24 extras and 11 masks, none ever set in the 77 files.
12. The rest never done in these saves is really optional and stays (the courier deliveries,
    Advanced Alchemy, Whispering Vaults' second arena, the spars, Void Masses past Dark Hearts…).

Built: `tools/extract-gating.py` reads the scenes into `kb/data/game/gating.json` (each saved
item's flags, removedBy, partner, world, mode, demo, never, inside, battle, and the key doors'
receptacles); `tools/gen-spots.js` and `tools/gen-gauntlets.js` turn it into checks, `gone` and
`mode`; `tools/gen-people.js` the two rules; `js/savefile.js` the task keys and `kills`;
`js/app-map.js` `m.lost` (`closed()`), the cross (`LOST_CROSS`, `.mp-cross`), the card, the
mode filter, and no more marks for the doors the save didn't keep (`test/save-checks.test.js`).
Left for later: Slab_16's «Jail Gate Door - Persistent» filed as a lock, Library_02's Heavy Rosary
Necklace as an arena's reward, Bone_12's second cell door, Coral_41's chained crust walls.

Then two more of Albert's, **A** both (16 October 2026):

- **A slot kept before this change comes out right, silently** (no notice: migrations run
  silently). A slot whose save the browser keeps (`pharloom-live`'s `games`: every import since
  14 October, and every live-linked slot at each sync) is read again from it at every start by
  `refreshSlots`, so it's recomputed by today's checks. One without (imported before, or with no
  IndexedDB) holds only the old per-mark results: `gameOf` finds each old key by the check it
  had (`{ was }` in `js/spots.js`, 69 extras) and adds what the slot itself proves, read three
  ways (holds, doesn't, can't say): the bool or flag of a mark or boss it had, its wishes, its
  Journal's kills (the other Slab lock, Mosshome's vines once the Bell Beast is beaten, Last Dive
  by Lost Lace, Whiteward's arena by Save Sherma). Over 77 slots made with the old code: nothing
  had is lost, nothing is had that the save hasn't; tasks, bosses and gauntlets equal the save in
  all; the extras only the save can tell (a lever's flag, a plate, a wall seen from another room:
  18 in each 100% game) wait for the next import or live sync. Free mode marks only pieces by hand,
  and is unchanged.
- **The extractors in step**: each writes the game's version it read (`patch`), and
  `npm run data` stops first (`tools/gating.js`) while `gating.json` and `pickups.json` differ or
  one says none (`kb/README.md`: both run after a patch). `npm run drive -- --slot <file>` seeds a
  slot's keys as an older site kept them, to see today's code read it.

### The save checks' four leftovers (16 October 2026)

What the save-checks round left for later, read in the game's scenes and over the 77 files of the
author's saves; the options went to Albert with `89-map-leftovers-variants.html` (the live Map built
with each option, real saves, 1440 and 390; kept out of the repo). **Decision: A in all four**
(Albert, 16 October 2026):

1. **Slab_16's jail gate is a gate**, not a door a key opens: the room's Event Control shows it in
   its «Battle Completed» state, from the Cloakless fight won until the Broodmother's hunt is
   taken, shut, and it opens struck from above (its own FSM sets `slab_cloak_gate_reopened`; a Gate
   component). Once the hunt is taken the room keeps the Broodmother's state, with no gate: open.
   So it's open by its bool, that flag (`tools/extract-gating.py`: a gate's own FSM's
   SetPlayerDataBool) or `['accepted', 'Broodmother Hunt']` (`tools/gen-spots.js` OPEN_WITH). B was
   a shortcut, C a gate by its bool and flag only, D as it was.
2. **Library_02's Heavy Rosary Necklace is the Acolytes' arena's reward**: the arena switches it
   on once won (its activeAfterBattle; gating.json inside). The gauntlet takes it as its reward
   where the wiki says none (`tools/gen-gauntlets.js` droppedBy), and the necklace keeps its mark,
   its card saying «Lo suelta {fight} al ganarlo.» (`{ fight }`; Cog_07's Pristine Core gets the
   same note). B was the arena only, C the note only, D as it was. **Undone on 13 December 2026**:
   the arena is switched off once won, the necklace with it, and no save that won it has it
   (`tools/gating.js` NEVER).
3. **Bone_12's cell doors are breakable walls**, struck open with no key (three hits from the side,
   or one heavy hit; `tools/extract-pickups.py` BREAKABLE). Grindle's, the second, goes with his
   cell once Shellwood or Far Fields is reached or Widow beaten (gating.json withPerson: a
   DeactivateIfPlayerdataTrue above it switches off someone to talk to): gone, not opened, crossed
   «Ya no está» with its reason (`mapLostCell`; `{ lost, person }`, `js/savefile.js` lostExtras).
   Over the 77 saves: broken in 32, gone in 38, still there in 7. B kept them locks, C counted the
   cell gone as done, D as it was.
4. **Coral_41's chained crust walls stay three marks**: Tall (6) passes its break on to Mid (20),
   Mid (20) to Mid (21) (gating.json breaks), each break setting that wall's own bool, and each can
   be struck alone. A test pins it. B was one mark for the chain.

A slot kept while those doors were locks still has them (`{ wasKind: 'lock' }`).

### The way out of a pin's focus (24 October 2026)

Albert: coming to the Map through a pin, the way back to the normal Map wasn't clear. Every
pin that opens it on something (a Progress row's or step's, a group's on Progress, the Inventory or
the Journal's areas, a Journal entry's rooms, a wish's hunting grounds, a search's result) ends in
the same focus (`js/app-map.js` focusMarks): a line in the search's place that looked like the
search, closed by a bare ×. The Map's tab kept the focus, and Esc only closed a card or full screen.
The options went to Albert with `96-map-pin-exit-variants.html` (the real Map screen captured from
Save 2 with each way out over it, 1440 and 390; kept out of the repo). **Decision: A in all three**
(Albert, 24 October 2026):

1. **The way out is a labelled button at the end of the focus's line**, in the site's control line
   (white on grey under the pointer); on a phone the line wraps, the name over ‹ i of n › and the
   button. B was a row of its own above the map, C a prompt line along the map's foot (the game's
   menus), D the site's main button floating over the map.
2. **Its words are «Volver al mapa» / "Return to the map"**, the game's CTRL_RETURN with PANE_MAP
   (`mapFocusOff`). B kept «Volver al mapa entero» / "Back to the whole map" (the site's own, and
   "Whole map" is a legend switch), C «Volver» / "Return" alone (it reads as going back to the
   screen you came from).
3. **Esc and the Map's tab also leave it**: Esc once nothing nearer takes it (an open card, then
   full screen, close first), the tab while on the Map. B was the button alone.

In passing, the phone's line kept room for four zoom buttons where a phone shows three: it keeps
three now, so a long name has one more button's width.

### The focus's long name on a phone (24 October 2026)

Albert: «fix the long name cut off on the phone». At 390 px the focus's line shared its row with
the zoom's three buttons and cut a long name with an ellipsis («Melodía de los Guardianes…»: one
thing's name and area run to 62 characters in Spanish, «Melodía de los Guardianes de las Bóvedas ·
Bóvedas Susurrantes»), and with ‹ i of n › the way out fell to a third row. The options went to
Albert in `107-focus-name-variants.html` (the real line with Save 1 and the longest names the site
carries, each option's CSS in the real page, 390 and 1440, both languages; kept out of the repo).
**Decision: A** (Albert, 24 October 2026): **the name over its area**. On a phone the name wraps
whole, never cut, and one thing's area goes under it on a line of its own, small and grey as the
card writes it (`focusBar` writes the two apart); a group's or a hunt's name has no area and just
wraps. At 1440 the line stays «name · area» on one line. B was one text wrapping (the area wherever
the break fell), C the name alone with the area left to the card.

With it, Albert's ask from the same page: **‹ i of n › and «Return to the map» share one row** on a
phone. The line couldn't hold both beside the zoom's buttons (about 190 px inside, 245 to 290
needed, more with a touch screen's 44 px buttons), so it takes the whole width now, the zoom's
buttons over its top right corner, the name beside them and the row below them (full screen too).

### The Act filter (24 October 2026)

Albert: «a big and important task would be to be able to put an Act filter on the Map». The one
removed on 14 October (`design/00-study.md`) showed only what first appears in an Act, and most marks
had no Act: of the 2,066 marks of Free mode (the Journal's enemies apart), 541 carry an Act of their
own (163 / 192 / 186) and 1,525 none (the benches, the people, the caches, walls and levers). The
options went to Albert in `98-map-act-filter-variants.html` (the live site with a copy of the Map's
code answering each option, three real saves and Free mode, 1440 and 390; kept out of the repo).
**Decision: A in all four** (Albert, 24 October 2026):

1. **Up to Act N**, cumulative: what can be had by Act N, nothing of a later Act (no spoilers,
   nothing out of reach). B was only Act N (the old filter), C everything with the later Acts faint.
2. **A mark with no Act of its own takes its room's first Act**, from the game's doors
   (`tools/gen-spots.js` ROOM_ACT): Act 3 what only Act 3 has (the rule of 18 October); Act 1 every
   room the doors reach from the first room, or from a room holding a thing of Act 1, without a door
   of ACT2_DOORS (the Grand Gate, the Phantom's way, the Citadel's other two doors, Mount Fay's and
   the Sands of Karak's for the Clawline, Wisp Thicket's for the Faydown Cloak, the Ducts' from
   Bilewater, each with its source); Act 2 the rest. 308 / 189 / 46 rooms; every mark then has one
   (1,111 / 757 / 198 in Free mode). A mark goes by the later of its own and its room's. Its card
   still says its own Act only. B was showing them under every Act.
   **22 December 2026** (issue #343: Brightvein's marks said Act 2 and the Clawline): the doors later
   things open are one table now, `tools/room-gates.js`, each with its Act, what it asks and its
   source. A room past one takes its Act (ROOM_ACT) and its marks ask what it asks (js/requires.js).
   Silk Soar's doors, the Ruined Chapel's closed part, the Court of Craws, the diving bell, the Skull
   Cave, Lugoli's kitchen, the lowest Docks and three rooms of the Slab: 85 marks are later than they
   said, none earlier. Checked against 94 saves. Of two Acts a card shows the later alone. Not
   settled, for want of a source, and left as they were: the upper Bilewater (the wiki says the
   Faydown Cloak, not from which door), Greymoor_17, Shadow_14, Hang_14, Hang_15 and Cog_10 (seen only
   in saves with the Silk Soar), and the Worried Pilgrim (the wiki says Act 3, the game's data sooner).
3. **The site's chooser** (`.seg sm`, the diamonds), labelled «Up to / Hasta», first of the legend's
   options; on a phone a line of its own. «Act 1 / Acto 1» is ACT_1_SUPER (`saveAct`), «All /
   Todos» the site's own. B was a boxed line on the map under the zoom, C a select.
4. **It opens on the save's Act** (Free mode: All); a pick is kept per profile
   (`prefs.mapActPick`, slot → the Act picked and the game's Act then) while its game stays in that
   Act, and once the save reaches another Act the Map follows it. B was All with the pick kept for
   good, C the save's Act every time. Under an Act before the last, a layer with nothing up to it is
   greyed with a 0 rather than countless.

Checked in headless Chrome over file:// (npm run drive, port 9458): saves of Act 1, 2 and 3 and Free
mode, every layer on, 1440 and 390, es and en, no console errors; and the follow-through: an Act 1
save with All picked, synced to an Act 2 save of the same profile (the Map on Act 2), Act 1 picked,
synced to Act 3 (on Act 3), a second profile keeping its own pick, Free mode on All and keeping its
pick. test/room-acts.test.js.

**Second round, «All» (25 October 2026).** Albert: «All and Act 3, are they the same?». They were:
no mark's Act is above 3, so «Up to Act 3» showed every mark «All» did, and the four buttons read as
if they did different things. The options went to Albert in `112-act-filter-variants.html` (the
real Map and legend captured with saves of Act 1, 2 and 3 and Free mode, each Act picked, only the
chooser redrawn; 1440 and 390; kept out of the repo). A first look, Progress's road with the Acts'
names and «You are here» under, was turned down: «it takes too much room». **Decision: A in all
three** (Albert, 25 October 2026):

1. **Act 1 · Act 2 · Act 3, no «All»**: up to Act 3 is everything; Free mode opens on Act 3, and a
   pick of All kept from before reads as Act 3. B was Act 1 · Act 2 · All, C «Act 3 · all».
2. **One line, joined by a thread** (`.mp-thread`), as tall as the chooser was: each Act its diamond
   and word, every Act up to the one picked lit (silk), the one picked in the accent, so «up to» is
   seen. B was the chooser as it was, C Progress's road, small, the word under.
3. **Your game's Act ringed**, a thin ring round its diamond, «You are here» (`pgHere`) on hover. B
   was Progress's «You are here» chip under it (one more line), C nothing.

### The switches off (24 October 2026)

Albert: «'Crests' when it's on, you can't really see the difference from when it's off». Off, a
layer's picture was grey at 40% brightness (`--missing-art`) and its name `--muted`. Measured on
the legend's shots with a real save (lightness 0 to 100, the picture's 97th percentile): the name
went only from about 90 to 63 on every switch, and a picture dark in itself barely moved. The
Crests' line art (`crests/reaper.webp`) is hairlines at 28 px, 28 on and 10 off. Eleven were under
42 on: Needle upgrades, Crests, Who makes a wish, Rune Harp, Where a wish is granted, Arcane Egg,
Psalm Cylinder, Levers, Keys, Silk Skills, the Crafting Kit. The options went to Albert in
`109-legend-contrast-variants.html` (the legend captured from a real save, each weak switch on and
off side by side, 1440 and 390; kept out of the repo): A the game's lit pictures where it has one,
B a stronger off for every switch, C both. **Decision: C** (Albert, 24 October 2026):

- **The Crests take the pause menu's Crest tab** (`Hornet_Inv_pane_icons_0001_crest`,
  `tools/extract-map-icons.py`, beside the Wishwall's and the Journal's tabs already there), and
  **the Silk Skills their solid inventory sprite** (`assets/icons/skills-inv/silkspear.webp`).
- **Off, every switch**: its name and count in `--ink-off` (`#857d7a`, 4.9:1, still AA), its picture
  `--layer-off-art` (grey, 30% and half faded); a group's title with all off in `--ink-off`; a layer
  with nothing up to the Act picked the same. No hue: the game selects with white on grey.

Measured again (390): the Crests 100 on, 17 off; the Silk Skills the same; the other nine 26 to 40
on, about 4 off; every name 90 on, 49 off. Checked in headless Chrome over file:// (npm run drive,
port 9467): a real save and Free mode, some layers off, 1440 and 390, es and en, no console errors.

### The givers' figures (25 October 2026)

«Who gives a 100% thing» (`ELSEWHERE: 'person'` in `tools/gen-people.js`) drew every mark with the
herald, the layer's emblem, though Plinney, Pinstress, Loddie and Mooshka had figures all along, and
Lumble got his (PR #192). The options went to Albert in `108-giver-figures-variants.html` (the
givers focused with the «Everyone else» people of their area, a real save and Free mode, 1440 and
390; kept out of the repo): A the herald, as before; B each giver's own figure, as «Everyone else»
draws people; C the figure with a small herald disc on its lower right. **Decision: C** (Albert,
25 October 2026):

- **Each giver's figure**, from `js/people.js GIVERS` (npc id → `people/<id>`, written by
  `tools/gen-people.js` from the title key of `js/how.js NPCS`), **the herald on its lower right**:
  the had tick's disc mirrored (same radius, ringed as the mark's rim, `.mp-giver`), so it never
  meets the tick, the cross or a cluster's count, all on the upper right. The same in the card and
  the lists (the HTML badge, `GIVER_HERALD`).
- **No figure, the herald alone**: Eva. The legend switch keeps the herald.

Checked in headless Chrome over file:// (npm run drive, port 9465): Plinney, Pinstress and Eva
focused with their cards, restoreData21 and Free mode, 1440 and 390, es and en, no console errors.

### The legend's groups (30 October 2026)

Albert: a fresh look at how «What the map shows» is grouped, past choices weighing nothing (what
was built only option A). Grounded in the game's own map key (`KEY_BENCH`, `KEY_BELLWAY`,
`KEY_TUBE`, `KEY_CARAVAN`, `KEY_SHOP`, `KEY_FLEA`; Shakra sells the Vendor Pins with the Bench,
Bellway and Ventrica Pins, `MAPPER_ITEM_PIN_*`, and has no pin of her own), and in use: the Map is
the most viewed screen (Footworn, 16 to 30 October: 719 of about 2,000 screen views, a quarter of
the visits on phones, where only the first two groups open at first). The options went to Albert
in `113-map-legend-groups-variants.html` (every group the site's own markup, captured with
GROUPS swapped per option, over restoreData14 of slot 2, Act 2 with a cocoon lying, and Free mode;
1440 and 390; kept out of the repo): 1 vendors and Shakra (A in Places, B both to People, **C**
Shakra alone to People); 2 the rosaries and shell shards, five switches in two groups (A as they
were, **B** two sets in Items, C a group of their own); 3 the Journal and the cocoon (A «Your
game», B the Journal to Fights and the cocoon alone, **C** the Journal to Fights and the cocoon to
Places); 4 the Bellshrines (A in Places, **B** to Tasks, after Objectives). **Decision: C, B, C, B**
(Albert, 30 October 2026). `js/app-map.js` GROUPS and SETS:

- **Places is the game's map key**: Bench, Bellway, Ventrica, Flea Caravan, Vendor, and your cocoon
  (a spot the game pins itself, counted as Places count). **People**: Shakra, who gives a thing of
  the 100%, everyone else.
- **Items** ends in two sets, **Rosaries** (`INV_NAME_COIN`: the strings and necklaces, inside as
  «Rosary String», `INV_NAME_COIN_SET_S`; the caches; the loose rosaries) and **Shell Shards**
  (`INV_NAME_SHARD`: the bundles, inside as «Shard Bundle», `INV_NAME_SHARD_POUCH`; the caches), the
  layer's `legend` name inside the set, its own on the cards and in the search. **Secrets** keeps the
  breakable walls, hidden corners and silk cocoons.
- **Fights** ends in the Journal; **Tasks** in the Bellshrines, the Grand Gate objective's steps on
  its own pin. «Your game» is gone (`mapGroup_game`); its two layers, only a save's, have no switch
  in Free mode (`shownIds`, also for a group's switch).
- No layer changed its id, so a stored list of switches reads as it did; a stored fold
  (`prefs.mapOpen`) loses its `game` key once, silently.

Checked in headless Chrome over file:// (npm run drive, port 9455): restoreData14 and Free mode,
1440 and 390, es and en, the legend's groups and counts dumped, a group switch and a set switch
toggled in Free mode, a stored fold with `game` dropped; user1 (Act 3) on the Map, Your game,
Progress and the Journal; no console errors.

### A guide, not lore (31 October 2026)

Albert, on the dormant Second Sentinel's card (PR #212: «Un autómata inerte con el pecho vacío.
¿Introducir corazón mecánico? · Piezas de corazón de engranajes: 3 de 3 conseguidas · Aún no os
habéis visto»): «La gente que entra en nuestra web lo que busca es una guía, no lore», for the whole
site, every wish and every Map entry. A sweep of every kind of card and of Progress's rows, in es
and en, Free mode and seven saves (design/00-study.md, §9, «A guide, not lore», with the counts),
found almost no lore on the Map but states and sentences that don't help, and the lore in Progress's
quotes. `118-guide-not-lore-variants.html` (kept out of the repo): each card and row of the site
captured, now and with each option. Map: 1 people's cards (**A** no met state and no place notes;
B only «Not met yet», short notes; C as now), 2 a Wishwall's card (**A** each wish not posted yet
with its next step, a link, App.wishNext as the Tasks tab since PR #213; B the open wishes' names
only; C the paragraph), 3 a count (**A** «what n/m» in the state row; B in the sentence), 4 the
game's prompt (**A** quoted; B a plain line; C framed), 5 outside the 100% (**A** a state, a short
note; B the sentence), 6 nothing left (**A** one «Nothing left here» state; B nothing; C the
sentences), 7 an area's card (**A** zeros hidden; B as now), 8 the Citadel's map machines (**A**
«Map machine: 70 rosaries»; B the game's words and the price; C as now). Progress: 9 a wish's quote
(**A** the «Tasks» line always; B none; C the Wishwall's plea), 10 a wish not posted yet on the road
(**A** its next step, a link, as on Tasks; B its steps under «More»), 11 the road's other quotes
(**A** all go: the Faydown Cloak's and the Bellhome Key's descriptions, the Phantom's Journal entry,
the Caretaker's lines; B only the Caretaker's kept; C as now), 12 the Inventory's and the Journal's
own panels (**A** their game text kept, where the pause menu shows it; B dropped too). And fixes with
no choice: «first» said twice, a boss's card naming its wish twice and giving two ways to it, Creige's
«Sells drinks.», «Had in this room.», «Makes a wish» under a giver's name, the hidden corners' «What
covers parts of this room…», Shakra's Free-mode «…moves around Pharloom; the other 14 are found».

**Decision: all A, and the fixes** (31 October 2026). Built: `js/app-map.js` cardHtml (no met state
nor place notes; `wishSteps`/`stepLine` from `App.wishNext` on a Wishwall's card, `.mp-card-steps`;
`count`/`killsState` in the state row; the prompt through `mapPrompt`; `m.out` and the layer's
«Outside the 100%» as a state; `mapNothingLeft`; the area's zeros; the boss's wish once and one way,
the step the save shows first; `TRADE_NOTE`; no `mapMapFound`; no giver sub), `js/app-progress.js`
(`wishSays` the «Tareas» line only; `wishRow`'s `lead`, the next step from `wishNext` through
`stepFocusOf`, `foldHtml`'s fourth argument; no `SNARE_SAYS`, `ALT_SAYS`, the cloak's and the key's
descriptions), `js/i18n.js` (gone: `mapMet`, `mapNpcSpots`, `mapNpcUnsure`, `mapKills`, `mapEvaHave`,
`mapHuntHave`, `mapSellsNone`, `mapWishesNone`, `mapShakraAll`, `mapMapFound`, `mapArtOut`,
`mapTrade_creige`, `roadKeyDesc`, `roadSays_*`; new: `mapDefeated`, `mapEvaOpen`, `mapNothingLeft`,
`mapPrompt`; shorter: `mapToolUpgrade`, `mapToolLent`, `mapToolGivenUp`, `mapEvaSlots`,
`mapMapMachine`, `mapHiddenNote`, `mapShakraNote`), `css/app.css` `.mp-card-steps` and the count's
figure inside a card, test/guide-not-lore.test.js.

### The card (31 October 2026)

The card a mark opens, as a whole, and one standard place on it for what a thing still waits for:
until now each requirement was a sentence in the note or a loose button of its own («See who asks
for "Rite of Rebirth"», «See where to wake the Second Sentinel», «See the cylinder»), and on a
phone the card (312 px at most) ran past the Map's box. `119-map-card-variants.html` (kept out of
the repo): thirteen real cards of every kind, over the real Map, with Restore_Points1's
NODELrestoreData12 (Act 2, 31%, the Witch Crest missing) and Free mode, 1440 and 390: 1 the head
(**A** the picture left at 48 px, a light of its area's tint behind it, under the name one line of
where; B the picture on top, centred; C as it was), 2 how it's had (**A** pictures and names, who
sells it, the wish's emblem, the boss, each a way to its mark, the price as the rosary and the
figure; B the sentence; C pictures with a label), 3 had or not with a save (**A** a white tick on
the picture, the state in words for a screen reader; B a tag on the where line; C words), 4 the
actions (**A** a picture and one word, the full words as the name and tooltip; B the picture alone;
C words), 5 the Needs' look (**A** a «Needs» label and a chip each, picture and name, a way to its
mark, one with no mark dashed; B a line each, as Tasks' steps; C links in a sentence), 6 an «or»
(**A** side by side, «or» before the second, bracketed; B the other on its own line; C «(or X)»),
7 where the block goes (A above how it's had, **B** under it with a hairline above, the actions
under it; C in the foot). **Decision: all recommended, A A A A A A B** (Albert, 31 October 2026).
Built: `js/app-map.js`

- **needsOf(key, own)** gathers every requirement the site has into [{ kind, name, icon, to, alt,
  grp, met }]: js/how.js (the way's wishes first and the abilities a shop asks for, through
  `SS.completion.wayOf`; its Act; what to bring; NEEDS' keys, abilities and «or»), js/spots.js
  (OPENS: a wish to take, one granted, an ability, the enemies freed; EXTRAS more: a shop's wishes
  first and Frey's conditions; VARIANTS: the Ruined Tool; ALSO: the Act a vendor sells it from;
  the key a lock takes, the Silkspear a silk wall), the wishes a wish on the card waits for
  (App.wishWaits; a Wishwall's step lines say them). When `js/requires.js` is there (another
  branch: `SS.requires` AREAS, MARKS, WISHES), its requirements of the mark's area, of the mark and
  of each wish still open on the card join them, each once, met by `own.needsRead` and
  `own.needs`; absent, nothing breaks. A key is met once one of its marks is picked up; a wish chip
  leads where `wishTo` says (the step the save shows first, as the dormant Second Sentinel, else
  App.wishFrom). In `App.mapApi`.
- The head, how it's had (`wayHtml`, the vendors' figures `VENDOR_FIG`: Grindle the shop's pin),
  the tick (`.mp-card-seal`), the Needs (`needsHtml`, `chipHtml`, `.mp-card-needs`), the actions
  (`.mp-ab`: Fight, Journal, Hunt, Inventory, Got). With a save the Needs lists only what's
  missing (an «or» met by any way), none: no block; Free mode, all. A wish how it's had names
  isn't a chip again.
- Gone: `opensNote`, `opensBtn`, `stepBtn`, `takenAt`, the tools' «See who asks for», the melody's
  «See the cylinder» and the cylinder's «See the melody» (its card pictures Cardinius and the
  melody), the Ruined Tool's «See the three» (its card pictures the three places), `soldNote` and
  `NEED_WORDS` (strings `mapOpens*`, `mapOpenYes/No`, `mapToFirst`, `mapToWake`, `mapToCylinder`,
  `mapToMelody`, `mapToWall`, `mapToGiver`, `mapTaskFor`, `mapCylinderFor`, `mapRewardOf`,
  `mapShotNeeds`, `mapShotSee`, `mapWishes*`, `mapSells*`); new: `mapNeeds`, `mapOr`,
  `mapNeedTake`, `mapNeedBring`, `mapNeedFree`, `mapOnMapOf`, `mapFightShort`, `mapHuntShort`,
  `mapSetInInv`, `mapShotFirst`, `mapSellsL`, `mapSellsLeftL`; shorter: `mapShotRuined`,
  `mapAlsoSoldIf/Now` (who and the price are the pictures). `js/app-progress.js` App.wishIcon.
- On a phone (under 600 px) the card lies along the map's foot, its width, up to 55% of the map's
  height and scrolling inside, and the map pans its mark into the room above it (`keepClear`);
  wider, it sits by its mark, no taller than the room on that side (`--card-max`).

Checked in headless Chrome over file:// (port 9471): NODELrestoreData12 (Act 2), user1 (Act 3)
and Free mode, 1440 and 390, es and en, every card kind (pieces, Tools, Crests, Silk Skills,
bosses, gauntlets, shops, givers, Wishwalls, wish items, relics, furnishings, keys, locks, silk
walls, pins, Bellshrines, people, the Journal, an area), no console errors; test/map-card.test.js.

### The done tick (31 October 2026)

Albert: the tick a done mark carries on the Map and the one on the card it opens didn't match. Not a
bug, but it looked wrong: the map's (design/77, 3 A) is a dark disc with a ring and a tick in
`--good` on the mark's upper right; the card's (design/119, 3 A) was a white ring with a smaller
white tick of its own drawing on the picture's lower right. The sibling has no tick at all (its
marks at 0.4, the card's state in words). `120-map-tick-variants.html` (kept out of the repo): the
real Map with user1.dat (Act 3), Show Completed and Pimpillo's card open, the ticks drawn over a
capture without them, 1440 and 390, and a close-up: 1 the tick, the same on both (**A** the map's,
`--good`; B the card's, white; C new, a filled `--good` disc with the tick in black; D new, a filled
white disc), 2 its place on the card (**A** the picture's upper right, as on the mark; B the lower
right, as it was). **Decision: 1 A, 2 A** (Albert, 31 October 2026).

Built: `js/app-map.js` `TICK_SHAPE`, the tick in the mark's units and centred, drawn by both the
map's `HAD_TICK` (moved onto the mark's upper right) and the card's `SEAL` (an svg half the picture,
scaled with it as a mark scales it); `css/app.css` `.mp-card-seal` in `--good`, at 0.36 of the
48 px picture off its centre, over the picture (a grid item, the disc keeps its z-index even
static). Checked over file:// (port 9451): user1 (Act 3), NODELrestoreData12 (Act 2) and user4,
a Tool's card and a gauntlet's, 1440 and 390, es and en, and Free mode, no console errors.

## Step 7 · Journal

### What there is (28 September 2026)

A grid of every portrait with its kills under it as «10/20», and a side pane that says «Point at
an entry» until you do, with *what's missing closest to your bench*. The entries not seen are
empty dark discs (the silhouette too dark to read); the portraits look alike, and nothing says
at a glance which are complete.

### What the sibling has

A list (search, filters by state with counts, a row per entry with portrait and name) beside a
large entry pane (the portrait on its light, the name, where, the state as a choose-one, and in
Free mode you mark each entry).

### The options (`15-journal-variants.html`, over Save 4's real Journal)

In all three: the kills as a ring round the portrait (lit bone when complete), the entries not
seen as grey silhouettes, the Hunter's note in his hand once complete.

- **A · the game's pane**: the grid with rings, the entry large and always shown beside it.
- **B · the sibling's list**: search, filters, a row per entry (portrait, name, area, kills), the
  entry beside it.
- **C · by area**: a ledger row per area (its portraits and count, as Progress); open, its
  entries and the one picked.

### Decision (28 September 2026)

**A's style, grouped by area** (Albert: A's look, but seeing it by area is very useful). Built:

- Each portrait in a ring that fills with its kills (`--f` = kills / needed, a conic arc of the
  silk's white over `--ring-track`), lit bone with `--glow` once complete. Not seen: the portrait
  in shadow (`--unseen-art`, `grayscale(1) brightness(0.32)`: the portraits are drawn on a dark
  disc, so the flat silhouette of the variants page read as a blank disc) in a dashed ring,
  «???» as its name. No «10/20» under each: the kills are in the entry.
- A choose-one **By area · Journal order** (`prefs.hjBy`, by area by default) beside «What's
  missing · Everything». By area: a `.ct-h` head per area with its count (6/20), the areas with
  the most missing first, «Elsewhere» last for entries with no place. An entry's area is the first
  of its places (`whereOf`, from `js/journal-rooms.js`).
- The entry always shown: the one picked or pointed at, else the first missing in the grid's
  order. The portrait large in its ring, name, its areas, the nearest from your bench, kills,
  description, and the Hunter's note once complete (a quiet line saying so before). *What's
  missing closest to your bench* goes under it. On desktop the pane is sticky (scrolls inside
  when taller than the screen); in one column it sits above the grid with only the three closest,
  and a tap scrolls it into view.
- Free mode unchanged: the whole Journal, complete, with the order choice only.

### Second round: the first view (28 September 2026)

Albert: what you see first on opening the Journal is unattractive and too much text (the count in
words, four word buttons, the entry's long pane, ten closest in text with a paragraph under
them). `16-journal-top-variants.html`, over Save 4:

- **A · quiet**: one figure over a three-length bar (complete, seen, not seen) with a dot legend;
  the switches as two small icon toggles; the entry lean (ring with the kills on it, name, area,
  description); the five closest as portraits with their rooms.
- **B · next hunts**: the Memento as a large ring beside the four closest missing as cards; the
  grid full width, the entry only on a tap.
- **C · areas at a glance**: the Memento and every area as a tile with its ring and count; a tap
  goes to that area; the lean entry beside the grid.

Decision: **B · next hunts**, built. The Memento ring (`.hj-memento`: complete in bone, seen
dimmer) beside the four closest missing (`.hj-hunt`, from `nearest()`); the toggles as icons with
the step 2 pips (`.seg.hj-tog`, the words in `title` and `aria-label`); the grid full width; the
entry in a modal `<dialog>` (`.hj-sheet`: in the top layer, so over the sticky header, which the
screen's `isolation` would otherwise put it under), closed by its ×, Esc, a tap on the dim, or
leaving the screen. Gone: the «of 236 seen» line (in the ring's `aria-label`), the ten-row list
and its paragraph, «Defeated», the «note appears once complete» line. With no bench or nothing
missing, the ring alone, centred.

### Third round: the whole drawing (28 September 2026)

Albert: on tapping an entry, see its whole drawing, to know the bug when you meet it.

**How the game shows an entry** (read from its files): each `EnemyJournalRecord`
(`journalrecords.bundle`) carries an `iconSprite` (the round portrait the site already has) and an
`enemySprite`, the whole drawing, in the `journal_enemy_images` sprite atlas: 237 of them, one per
entry and all matched to the site's keys, transparent, all at 64 px to the unit, from 32 px to
787 px (a Mossgrub 125 × 103, a Pilgrim Guide 257 × 238, the Bell Beast 507 × 352), 2.9 MB as WebP
in all. The pane (`coremanagers_assets__gamecameras.bundle`, "Journal", `PANE_BESTIARY`) is three
columns: the scrolling list of round icons (a frame for complete, `bestiary_icon__0000_frame_full`,
another for not, `__0001_frame_empty`); the drawing as it is (no scaling) on a soft light
(`light_effect_v02`, grey 0.81); then the name, a divider (`Inv_0017_divider`), the description,
and the notes under `hunter_symbol` (Hornet's mask between two filigree strokes), or, until
complete, `NOTES_DEFEAT` «Defeat {0} more to complete the hunter's notes.» / «Derrota {0} más para
completar las notas de caza.». Two counts over the pane: `ENCOUNTERED` and `COMPLETED`, each
amount / total.

`17-journal-entry-variants.html`, seven real drawings inlined, Save 4's kills:

- **A · the game's page**: a wide sheet in the middle, the drawing on its light at the game's
  size (capped), beside it name, divider, kills, description, the notes under the symbol or
  `NOTES_DEFEAT`. On a phone, drawing above text.
- **B · drawing in the sheet**: the side sheet, the drawing in place of the round portrait, every
  drawing fitted to one box; the kills as a thin bar.
- **C · full screen on a tap**: the sheet as it is; a tap on its portrait opens the drawing large.

Decision: **A · the game's page**, built. `tools/extract-journal-art.py` writes the 237 drawings
to `assets/journal/art/<name_key>.webp` (3.4 MB, one loaded per tap) and `hunter_symbol` to
`assets/journal/hunter-symbol.webp`. The sheet (`.hj-sheet`, still the modal `<dialog>`) is wide
and centred: the drawing at its own pixels (capped at 440 px) on `--journal-light`, the text
beside it; on a phone from the foot, drawing above. Not seen yet: the drawing in shadow
(`--unseen-art`), so its shape can be learnt. `hjNotesDefeat` is `NOTES_DEFEAT` with its `{0}`.

### Fourth round: the controls in words (13 October 2026)

Albert: «in the Journal, there are 4 buttons at the top right that can't be understood». They
were the second round's two icon toggles (`.seg.hj-tog`): a dashed circle «What's missing» and a
dotted one «Everything» (only with a save; Free mode had the other two alone), three lines «By
area» and a grid «Journal order». Their words lived only in `title` and `aria-label`, so a phone
never showed them; the glyphs said nothing of filtering or ordering; the step 2 pip under each was
the only sign of which was chosen and, with no word over it, read as ornament (the same diamond
marks the optional entries and the area heads); and the two pairs were told apart only by a gap.
The game's Journal has no filter or order (its pane only counts `ENCOUNTERED` and `COMPLETED`), so
the words are the site's own, the ones Progress already uses. The sibling's Journal labels its
state tabs in words with counts.

`48-journal-controls-variants.html`, the site itself over three real saves (0, 55 and 100%) and
Free mode:

- **1 · How they read**: A · each pair in words with its pips, under a label («Show», «Order»), as
  the Crest screen's «Try with»; B · words with pips and no label, as Progress, a hairline between
  the pairs; C · the glyphs with their word beside them; D · one text button with what's chosen,
  opening a list like the language's.
- **2 · Where**: A · on the search's row, at its right (under it on a phone); B · a row of their
  own under the search; C · above the search, centred.
- **3 · Which**: A · the four, in two pairs; B · «What's missing» as one on/off, «Only what's
  missing»; C · no «Journal order», by area always.

Decision: **1 A, 2 A, 3 A**, built. `.hj-ctl` holds two `.hj-pair`s, each a `.lbl` (`pgShow`,
`hjOrder`) and a `.seg.sm` of words (`pgMissing` / `pgAll`, `hjByArea` / `hjByBook`), the group
named by its label (`aria-labelledby`); Free mode keeps the order pair alone. The icons are gone.

### Retouch: the pin to the Map (14 October 2026)

Albert: change the entry's «See on the map» to the pin symbol, so the look is the same everywhere.
The sheet had the only text-only way onto the Map (`.text-btn.hj-onmap`, under the name);
Your game's and Progress's rows carry the round pin (`.pg-onmap`), Progress's cards the pin with
its words. Neither «Ver en el mapa» nor the Map card's «Ver en el Diario» is game text: both are the
site's (`mapOnMap`, `mapToJournal`). `69-map-button-variants.html` (kept out of the repo), the site
over save 2, Craw's entry and the Map cards of Craw and Sister Splinter:

- **1 · The sheet's button**: A · the lists' round pin, the words in `aria-label` and `title`;
  B · pin and words, as Progress's cards; C · as it was.
- **2 · Where**: A · at the end of the «Nearest» line, where the sheet says where it is; B · under
  the name, as it was; C · in the corner, beside the ×.
- **3 · The Map card's «See in the Journal»**: A · words, as it is (every action of the card is
  words); B · the game's Hunter's Journal picture and the words; C · round, the picture alone.

Decision: **1 A, 2 A, 3 A**, built. `whereHtml()` ends the «Nearest» line with the `.pg-onmap`
pin (`mapOnMap: <name>` as its label); with no bench, the areas' line; with neither, the pin
alone. The pin's circle is the lists' rule, now taking `.hj-sheet` too; `.hj-onmap` is gone. The
Map card is unchanged.

## Step 8 · Crest

### What there is (28 September 2026)

Three columns. On the left, the Crest's icon, name and description, and its slots as rows of
diamonds by colour. In the middle, every control as a list of small-caps labels over pip rows:
Crests, evolution, Needle, Kit, Pouch, «Right now», and in Free mode the 60 Tools and six Silk
Skills in one mass. On the right, a long text column of figures with their formulas (17 × 1.3,
13 + 13 + 13…) and «What the others do», every other Tool's description in full. In a save, an
intro line («What you wear in Save 4…», «To try builds: Free mode») opens it. On a phone it runs
to five screens.

### What the sibling has

A hero band of big figures (the Nail drawn large with its damage, then DPS, range, strongest
attack, hits until you die, soul per hit, healing), the equipped charms and the notches, the charm
grid («one tap equips or removes»), spells and Nail Arts as large art with their damage, effects
as cards, and «See every stat» folded.

### How the game shows it (read from its files)

Each `ToolCrest` in `dataassets/tools/crestitems.bundle` lists its slots: a position in units from
the Crest's centre, a type (0 red, 1 blue, 2 yellow, 3 Silk Skill) and `IsLocked` (a Memory
Locket opens it). The Hunter has three versions (`Hunter`, `Hunter_v2`, `Hunter_v3`, one per
evolution, the slots moving out a little). The art is each Crest's `crestSprite`
(`crest.spriteatlas`: white line art, 430 to 610 px at 100 px to the unit), and the slots are the
game's own frames (`inventory.spriteatlas`: `UI_tool_slot_attack` / `defend` / `explore` /
`weave`, and `UI_tool_slot_locked_fill`), white, tinted by colour. The pane
(`coremanagers_assets__gamecameras.bundle`, «Tools»): the Crest with its slots on the left, the
Vesticrest's extra slots floating beside it, the Crest list and ‹ › to change it, the Tool list
scrolling on the right by colour, and the pointed Tool's description.

### The options (`18-crest-variants.html`, Save 4's build)

In all three: the Crest drawn as the game draws it, its slots where the game puts them; figures as
big numbers without formulas; no intro text; the levels as compact steppers.

- **A · the game's pane**: figures and levels on top; the Crest with its slots, and beside it the
  Tool list by colour with the pointed Tool described under it.
- **B · the sibling's**: a hero band with the Needle large, the Crest and the Tools to tap, the
  Silk Skills as large art with their damage, the rest under «Every figure».
- **C · slot first**: the Crest large; tap a slot and only its colour's Tools open to choose from;
  figures in a column beside it.

### Decision (28 September 2026)

**A · the game's pane**, built. `tools/extract-crests.py` writes each Crest's art to
`assets/crests/<id>.webp` (the Hunter's per evolution, `hunter-1/2/3`) and `js/crest-slots.js`:
the slots (`SS.crestSlots`), each art's size in units (`SS.crestArt`) and the five slot frames
inline (`SS.crestFrames`: a CSS mask won't take an image file over `file://`, it needs CORS). It
stops if a Crest's slots disagree with `js/data.js`, and `test/data.test.js` checks the same.

- The band (`.ct-band`): big numbers, their make-up in the `title`; the levels (`.ct-lv`) as
  − N + steppers, their buttons hidden in a save; the moment's switches beside them.
- The Crest (`.ct-crest`, `--crest-k` 64 px to the unit, 48 on a phone): slots placed at their
  (x, y), each colour's Tools in the game's slot order (open, then locked), a locked slot left
  empty with the locked frame, the Vesticrest's in `.ct-float`, in the box's bottom-right corner
  (no Crest's slots reach it) so the art stays centred over its name; ‹ › cycle the Crests you have.
- The list (`.ct-tools`) by colour and the Silk Skills, each on the Inventory's slot cell
  (`.inv-cell.is-slot`, Albert), only the diamond (no pip), filled and lit when worn; shown in a save too (read); the
  description (`.ct-desc`) of the one pointed at or tapped, else the first worn, with its numbers
  (a Tool not worn computed as if worn).
- Only the Tools and Silk Skills you have in the list (Albert), as the game's pane: a save's,
  or Free mode's marks (all without them); a colour with none is left out.
- Gone: the intro line (`ctLocked`), the formulas, «What the others do», the Silk Skills table.

### Second round: the figures on top (28 September 2026)

Albert: the band of numbers on top looks ugly (six loose figures left-aligned across the width,
tiny labels, steppers of uneven widths under them). `19-crest-figures-variants.html`:

- **A · the game's HUD**: the Needle drawn with the slash large beside it, damage a second and the
  Needle Strike, and Hornet as the HUD shows her (masks as masks, the spool with its silk).
- **B · centred ledger**: one centred row, the slash large in the middle, thin filigree rules.
- **C · under the Crest**: the top keeps only the levels; the figures as a 3 × 2 table under
  the Crest's name.

In all three, the levels as the game's upgrade pips with − and + either side.

Decision: **A · the game's HUD**, built (a second pass, Albert: "badly integrated": the three groups had been pushed to the edges with a hole between, the needle tilted into the figure; now one centred block on one baseline, the Needle upright, thin filigree rules between the groups). `.ct-band` is three groups: `.ct-slash` (the Needle's
art at its level, tilted, the slash at 1.7 × `--fs-2xl`), `.ct-mid` (the split Crests' other
attacks, damage a second, the critical, the Needle Strike) and `.ct-hud` (`assets/hud/mask.png`
per mask, the spool with the silk, «a Bind heals n»). The levels are `.ct-pips`, a pip a level
(Free mode: a pip sets it, the lit top one steps down), − and + only in Free mode.


### Third round: the slots as the game draws them (13 October 2026)

Albert: check that every Crest, Tool and slot looks as in the game, with Tools on too. Read from the
game's files: a full slot's EmptyToFull animation (animations_assets_shared) ends on
`UI_tool_slot_attack0004`, a thin ring, notched up or down for a red or Silk Skill slot fired with
Tool + up or down (each slot's AttackBinding in crestitems.bundle); the empty signs per button
(`Tool_slot_attack_up0000`, `UI_tool_slot_weave_down`...); the Vesticrest's slots in the pane's
"Floating Slots", between white brackets (`UI_tool_slot_extra_sockets`). `43-crest-review-variants.html`
drew five decisions over real saves and full Free-mode builds:

1. A Tool in its slot: **A the game's ring**, the Tool large inside (1.43 and 1.15 units, over the
   art as in the game); B the sign behind a small icon (as it was); C the ring smaller.
2. An empty slot: **A its sign by its button** (up, alone, down); B one sign per colour.
3. A locked slot: **A its sign in grey with the lock ring** (the wiki's Red Tools Icon Locked); B the
   game's small locked dot, a grey ring.
4. The Vesticrest: **A beside the Crest, in its brackets**; B a row under it.
5. A save made while cursed: **A the Cursed Crest** (its art, no slots, a line on the curse, the
   wiki's name in English: the game gives it none); B the Hunter, empty (as it was).

Decision: A in all five, built. `tools/extract-crests.py` writes the buttons into
`SS.crestSlots` (a fifth field), the sprites at their sizes into `SS.crestSprites`, the floating
column into `SS.crestFloat` and the curse's art. Albert, on the page: the Crest's name stays under the
Crest alone, not under the Crest and the Vesticrest's column. The review also fixed what wasn't a
choice: Pale Nails' description (`INV_DESC_SILKBOSS_NEEDLE`), Silkshot as the variant the save holds
(its picture, words, damage and uses), and the Shaman's three Silk Skills.

Reviewing PR #44, Albert saw the lock rings off centre on the signs. Read from the game (13 October
2026), decision 3 A wasn't what the pane draws: the wiki's Red Tools Icon Locked is a composite.
Each slot draws its sign on one renderer, and its Locked animation swaps the sign for
`Tool_slot_lock_ring`, centred, scaled to 0.8, in the slot colour's grey, the slot at half opacity
(`tools/extract-crests.py`'s header). The site now draws that: the ring alone, where the sign was.

Then Albert asked whether the worn Tools weren't too big, against real pictures of the game. Two
screenshots of the Tools pane with Tools on (the Reaper with Straight Pin, Warding Bell and Compass:
deltiasgaming.com's `20250906185754_1.jpg` and Nintendo Life's `equipment-menu.large.jpg`) and the
game's files say the opposite: the slot's "Item Icon" draws the Tool's inventory sprite at its own
size (scale 1, kept by its Icon Idle animation; 100 px to the unit), 1.04 to 1.58 units across,
about the ring's 1.43, so a Tool fills its ring. The site drew every one in a 1.15-unit box, about
80% of the game's (the Warding Bell 1.15 units tall against 1.41). Each now goes at its own size and
centre (`SS.crestIcons`, from `tools/extract-crests.py`); the Crest's box still holds the largest
in every slot (the Barbed Bracelet on the third Hunter, 3.395 of 3.4 units across).

On that comparison Albert asked for the two other things the screenshots show. The Crest's lines are
a dim grey, not white with a glow: `InventoryToolCrest.UpdateListDisplay` colours the Crest by the
pane's state, `DeselectedColor` (0.5, 0.5, 0.5) while you browse it (`EquipStates.None`), 0.3 grey
while placing a Tool, white only for the Crest picked while switching; its "Crest Glow" only plays
when a Crest is put on. The lines in both screenshots peak at 128 of 255; the site's are now
`--crest-tint` (brightness 0.5, the same 129 to 134) with no glow. And a Silk Skill in its slot is
its solid white inventory sprite (`S_needle_throw`...), the same in the pane's list and its
description, where the site had the wiki's line art (the prompt when you get one,
`prompt_hornet_needle_throw`). `tools/extract-crests.py` writes the six into `assets/icons/skills-inv/`;
the slot, the list under the Crest and the Inventory use them, and the Map, Progress, Home and
Combat keep the line art.

### Retouch: middle widths (14 October 2026)

Albert, with the window narrowed: the masks spill out of the screen, and not only the masks.
Measured (every element past the frame, 390 to 1300 px, a 100% save and Free mode): from about
960 px down to 600 the band's one row doesn't fit, so the ten masks run past the frame; at 600 to
640 the whole band does, the Needle on the left too; at 600 the Vesticrest's column beside the
Crest touches the frame. Under 600 the phone's stack already holds.

The options (`52-crest-hud-variants.html`, the real site in a frame of the width chosen; kept out
of the repo): **A** from 1060 px down, Hornet's HUD (masks, silk, Bind) on a row of its own under
the Needle and the figures, centred after a rule, and under 720 px the figures on their own row
too; B the phone's stack from 1060 px down.

**Decision: A** (14 October 2026), in `css/app.css` (two media queries before the phone's): and in
both, under 720 px the Crest with the Vesticrest's column takes `--crest-k-sm`.

## Step 9 · Combat

### What there is (28 September 2026)

A choose-one (one enemy · enemy gauntlets), a line about your build, a search and then the list of
every enemy, 1,300 px tall, before any fight shows. Under it, the enemy's card (portrait, health,
damage by level, stagger, phases) and three text blocks: the quickest way, what you do to it
(a row per attack with its make-up and the uses to kill), what it does to you (a row per attack,
«7 kill you · 10 if you Bind»), and two long paragraphs of how it's worked out. On a desktop the
card is sticky over the lists and covers them (a layout bug: `.ft-body`'s three columns collapse).

### What the sibling has

The duel: the Knight and the enemy face to face, each on its light (the enemy's Journal art), the
hits to win large in the middle and the hits to fall under it, the enemy's health as a bar; the
enemy in a picker; «your attacks» as cards with their art and damage, tappable to play the fight
out (a log, undo); «its attacks» with masks.

### The options (`21-combat-variants.html`, Save 4 against Lace)

In all three: the enemy in a picker with a search (not the long list), Hornet's own frame and the
enemy's whole drawing from the Journal, figures without formulas, the long notes folded.

- **A · the duel**: Hornet and the enemy face to face, slashes to win and its hits you take in
  the middle, the quickest way in one line, your attacks as cards (the quickest marked), its
  attacks with masks.
- **B · the enemy's page**: its drawing large on the Journal's light, beside it its name, health,
  stagger, phases, and your attacks as bars of hits to kill; what it does to you under it.
- **C · choose, then fight**: every enemy as a ringed portrait by area (as the Journal); a tap
  opens the duel in a sheet.

### Decision (28 September 2026)

**A · the duel**, built. The enemy in a dropdown (`<details class="ft-choose">`: the list hangs
from a zero-height relative wrapper, since Chrome doesn't give a `<details>`' content its box as
the containing block); the duel (`.ft-duel`: Hornet's
`ART.idle` and the enemy's `assets/journal/art/<key>.webp` on `--journal-light`, the slash's uses
and the fewest of its hits in the middle, the health bar with a tick per phase from `E.phases`,
the black-thread switch under it); the plan in one line (`.ft-plan`); your attacks as cards
(`.ft-cards`, the fewest uses framed, the make-up in `title`) and its with masks drawn
(`.ft-hits`); the damage-by-level, stagger, phases and every note folded (`.ft-how`). The
gauntlets use the same frame (the dropdown of arenas, a centred summary, the plan, the waves).
The sticky card and the three columns that covered the lists are gone.

Then (Albert: «it should be clickable to simulate the fight, as the sibling»), the basic fight:
`js/sim.js`, pure and tested (`test/sim.test.js`), plays moves on a kit the screen builds from
`E.compute`: damage per use (`rest`), masks, silk (full spool, +1 a landed slash, the Skill's cost,
the Bind's cost and heal), each Tool's uses, the phase thresholds; the cards, its rows and a Bind
button act (`ftAct`), greyed when they can't; a four-line log under the duel with Undo and Start
over. No clock and no stagger, unlike the sibling's arena. Gauntlets aren't played.

Then (29 September; Albert: «the fights work much better on the sibling: bring the whole engine,
minding the differences»; decided in plan mode: the engine and the arena, every Silksong mechanic
family, the stagger read from the game), **the sibling's arena, made Silksong's**. `js/sim.js`
gave way to `js/fight.js`, the sibling's reducer (`apply(f, kit, action, ctx)` → events) with a
clock, and the screen to its arena: HUD animations, the hit's figure and trail, dust, a phase
announced, several bars with a target, an undo stack with Ctrl+Z, a nine-line log in three voices,
the end titled with the fight in figures, the sticky band. What changes from Hollow Knight: Focus
is the Bind (a hit in its window loses the heal and the spool; the Warding Bell), the charms are
Tools and Crests (the Hunter's focus, the Beast's fury, the Reaper's silk, Flea Brew, Flintslate,
the Plasmium Phial, the Fractured Mask, Druid's Eye, the Memory Crystal, the Claw Mirror, the
Wispfire Lantern, Silk Hearts), the combat numbers from the game's files (`js/hero.js` COMBAT), and
the stagger from each boss's Stun Control FSM (`tools/extract-stagger.py` → `js/stagger.js`: a
maximum, a combo within 1 s, 2 s down less 0.25 s a hit, each of Hornet's hits its own stun), not
the wiki's "75 damage, no combos".

Then (Albert: «enemy gauntlets should change, shouldn't they?»; decided in plan mode: played as one
fight), **the gauntlets played**: a wave a phase, an enemy a bar (up to 11, the target list), a kit
per enemy (its own modifiers), its attacks grouped by enemy; masks, silk, uses and the clock carry
over. The waves' list folds under «How it's worked out».

## Step 10 · The static pages

### What there is (28 September 2026)

The 116 generated pages (`tools/pages.js`: the landing folders and one per boss, in each
language) are `index.html` again, opened on their screen; steps 1 to 9 reach them as they are.
What's theirs is the block under the screens (`.about`): the text a search engine reads, on the
page's red with no frame, the boss's facts repeated in long paragraphs, the questions open, the
other pages as underlined links and, on Combat's pages, the 50 bosses as a wrapped row of
underlined names. The sibling has the same block, unchanged.

### The options (`22-static-pages-variants.html`, Lace's page)

The text stays in the page (it's what the search engine reads); only how it shows changes.

- **A · a screen of its own**: the block in the screens' black frame with its plaque title, the
  boss's facts as a card beside the text, the questions folded, the bosses as ringed portraits,
  the other pages as buttons.
- **B · editorial**: on the page's red in two columns (the text at a reading measure; the
  questions folded and the pages as buttons), the bosses as portraits under them.
- **C · folded**: the title, the first line and «Read more»; the pages as buttons and the bosses
  as a strip of small portraits, named on hover.

### Second round (28 September 2026)

Albert: none of the three; more attractive alternatives (another black box isn't it).
`23-static-pages-round2.html`, Lace's page again:

- **D · the boss's page**: a guide page on the main menu's red, no box: its drawing large with
  the title over it and the Journal's quote, a «Try it with your build» button up to the
  calculator, its figures in a row between filigree, its attacks with masks, the phases on a
  bar, the questions folded, every boss as portraits, the other pages with their icon.
- **E · as the Journal**: laid out as the game's Journal entry (the drawing on its light, the
  name under the filigree, the text), the questions as the Hunter's notes under her symbol.
- **F · lit cards**: each part a card of dark glass over the red, in a grid.

Decision: **D · the boss's page**, built. `tools/pages-bosses.js` adds `guide` (the Journal's
drawing and words, the figures, each attack with its masks, each fight's phase marks, the reward,
the portrait); `tools/pages-text.js` gives each landing page `art`, `icon` and `cta`;
`tools/pages.js` `about()` writes the hero (`.about-hero`: art on `--journal-light`, the h1 as
`.about-name` + `.about-sub`, the colon kept in the text but hidden, never split inside «Hollow
Knight: Silksong»), `.about-figs`, `.about-two` (attacks, phase bars, reward), the rest folded in
`.about-details` on boss pages (shown on the others), the questions as `<details>`, every boss as
a ringed portrait, the other pages with their icon, crown flourishes between. The button is
`data-act="aboutUp"` (`js/app.js`: scrolls to the screens; with no script, the top). The body,
questions, one h1 and JSON-LD are unchanged for search engines.

## Step 1, second round · The screens' box

### What there is (28 September 2026)

Albert: every tab has the same shape, the main menu's red and on it a black box with frames
(step 1's pause-menu screen, `.frame-line` and the `.bk` corners), so the tabs look alike and
only what's inside changes.

### The ideas (`24-shell-round2-variants.html`: the real site with each laid over it)

- **A · no box**: the screens straight on the red; the plaque title stays, a filigree line under it.
- **B · an atmosphere per tab**: no box, and the page's light takes the colour of each tab's
  place (the area tokens: the Journal Mount Fay's blue, the Map Greymoor, Progress Bone Bottom's
  green, Crest Bellhart's gold, Inventory the Whispering Vaults, Combat Deep Docks; Your game red).
- **C · the box only on the game's panes**: Inventory, Journal and Crest keep it; Your game,
  Progress, the Map and Combat go on the red.
- **D · a light box**: the box stays, translucent and blurred, the red through it, the frame fainter.

### Round 3: with a box (28 September 2026)

Albert: none of the ones without a box; styles with a box, or close to one. The same page, the
bar now switches in place (the site rewrites the address on boot and dropped `?sv=`, so the idea
is kept in `sessionStorage`):

- **D · a light box** (kept from round 2).
- **E · the box lit in its tab's colour**: the black stays; the frame, the corners, the plaque
  and a light from the top inside take the colour of each tab's place (the area tokens).
- **F · the game's panel**: a double frame (an inner line inset), the top of the black lit as the
  pause menu's header, larger corners.
- **G · a lit plate**: a warm near-black lit from above, lifted off the red by a deep shadow and
  a faint red glow, the frame fading to the sides.
- **H · a window with its light**: D and E together (translucent, doubled frame, the tab's colour).

### Decision (28 September 2026)

**E · the box lit in its tab's colour**, built. `css/tokens.css` `--tab-home … --tab-fight` (each
area's line mixed 55% into its fill; Your game and Saves the red, `#b0463b`), `--tab-light`
(38%) and `--tab-frame` (70%); `css/app.css` gives each `.screen[data-view]` its `--tab` and
tints `.frame-line` (a radial light from the top, the border, a soft glow), its top-edge halves,
the `.bk` corners and the `.screen-plaque`. `CLAUDE.md`'s rule ("no colour per section") now
says the frame's light takes the tab's colour, and only that.

## Step 6b · The Map's admin mode

### What there is (11 October 2026)

Nothing: the sibling's admin mode (hallownest-calculator, `#view=map&admin=1`) only moves pins, in
a panel over the map's top left, where this site has its search. Albert asked for it here, able
to add marks too.

### The options (`30-map-admin-variants.html`, the real Map in Free mode over Shellwood)

Six choices, each A, B or C: 1 the panel (a band under the map · floating over it · a column
beside it); 2 adding (the legend's marks in a grid · a list of names · a menu on the map); 3 the
save check (one line · kind, room and id · the id only); 4 hide and delete (in the panel · on the
mark's card · the keyboard); 5 on the map (a way, a strike and a "+" · the way only · a dashed
rim); 6 the list (by kind · one list · the counts).

### Decision (11 October 2026)

All A: a band between the map and the legend, which covers nothing and stays below in
fullscreen; the legend's marks in a grid, each tap dropping one until Escape; one line for the
check, the room filled in and checked as it's typed; Restore, Hide, Show and Delete in the panel;
the way from the data's point (in the accent while unsaved), the hidden mark faint and struck
through, the added one with a "+"; the fixes listed by kind. Built in `js/app-map-admin.js`.

## The whole-site review · Three things a phone didn't fit

### What there was (14 October 2026)

At 390 px the Spanish title took three lines («Calculadora / de / Telalejana») with any save loaded,
and at 360 px «Beta» sat over «Partida 1». Your game's four figures showed three and one alone. The
Import view's title was cut to «Importar a la …» / "Import into …", losing the save's number.

### The options (`61-phone-header-variants.html`, the site's own HTML for Save 1 in Spanish)

1. The header: A, the language and Share on the second row, right of «Hollow Knight ↗»; B, Share as
   an icon; C, the title a step smaller; D, as it was.
2. The figures: A, two by two; B, as they were.
3. The Import title: A, two lines inside its plaque; B, the plaque says «Importar»; C, as it was.

### Decision (14 October 2026)

All A, phone widths only (≤599 px). Built in `css/app.css`; the header's order in the page is now
the sister's link, the language and Share, the title, the save (`js/app.js`), so the keyboard walks
the desktop header left to right and the phone's second row in its own order.

## Step 1c · The site's icon

### What there was (14 October 2026)

The HUD's mask on the page's plain background (`tools/site-icons.py`). Clean, but at 16 px in a
browser tab it's a white drop that could as well be Hollow Knight's.

### The options

`72-site-icon-variants.html` drew each one where it's seen (a browser tab, dark and light; a
search result; a phone's home screen, square and round; each size alone). 1 · the figure: **A**
Hornet's head with its red collar (`assets/hornet/resting.png`, cut above the cloak), B the mask
(as it was), C the Hunter's Crest (its thin lines vanish at 16 px), D the Straight Pin (clear, but
says little of the site). 2 · the ground: **A** the page's background with the main menu's red light
from below (`--ember-glow`, the same gradient), B plain (as it was), C transparent.

### Decision (14 October 2026)

A and A. `tools/site-icons.py` cuts the head from the sprite and draws `--ember-glow` over `--bg`,
both read from `css/tokens.css`; `npm run site-icons` writes the four files.

## Step 1d · The donation link

### The options (18 October 2026)

Always a plain link to Ko-fi, never its widget (third-party scripts, against the privacy notice).
`94-donate-variants.html` drew it low on the page: 1 · where, A the footer, **B** the footer and
the end of the About block's "Is it free?" answer, C those and a block of its own in About; 2 · its
look, **A** a text link, B with a drawn cup, C a small outlined button. Albert: too low, nobody
scrolls there. `94b-donate-variants.html` (a copy of `index.html` with the options injected)
drew it where it's seen: 1 · **A** the header after Share, B a quiet line under the screen's
frame, C both; 2 · **A** text like Share, B with the cup, C a small button. The footer and the FAQ
carry it in every option.

### Decision (18 October 2026)

A and A: "Support the site" («Apoya la web») after Share, set apart by the same thin rule as the
language, "Ko-fi" alone on a phone; plus the footer line and the FAQ's. Left in a draft PR.

### Second round: few clicks (24 October 2026)

Footworn, 4 to 24 October: 288 visitors, six `support` clicks, every one from the header, none
from the footer or the FAQ; the screens people open are the Map (518) and Progress (353), far ahead
of Your game (160). `99-support-nudge-variants.html` first drew a quiet line at the moment of
value (under Your game's scene or the road) with words on who makes the site and what it pays.
Albert: too much text, nobody stops to read it; it has to catch the eye. The second drawing, in
the game's own pictures and almost no words: 1 · the idea, **A** a flea from the caravan
(`assets/icons/pieces/flea.webp`) perched on the header's link and on the screen, B a rosary string
(the game's money) in a pause-menu plaque with a glint, and hanging from a silk thread on the
screen, C a milestone on Progress once per new tenth of the 100% (the crown, the figure, embers, the
plaque); 2 · where on the screens, **A** the frame's top-right corner on every screen, B the Map's
empty corner and the road's end, C the header only; 3 · motion, **A** every few seconds, B once, C
still.

### Decision (24 October 2026)

A, A and B: the flea perches on the header's link (as the Knight on the sister's) and on every
screen's frame by its top-right corner, sitting on the frame's line, with a soft halo. It hops once
when the page opens (the header's) or a screen is arrived at (the frame's) and on hover; still
otherwise, and never with reduced motion. On hover the frame's shows the link's name in a small
plaque left of it, on the frame's line, in front of everything and clear of every screen's controls
(Albert: the first drawing's label hid behind the Map's zoom bar); "Ko-fi" under 1100px, none on a
phone. No new strings. Its clicks are `support` with `at: 'frame'`, and a Ko-fi link outside the
header, the frame, the footer and the About block counts as `other` instead of `about`.

### Third round: clicks, no donations (30 November 2026)

Footworn, 18 October to 30 November: 82 `support` clicks on both sites (about 60 people once
Albert's own and repeats are out), 3.7 to 3.9% of visitors, and no donation. Of Pharloom's, 36 from
the frame's flea, 7 from the header, none from the footer or the FAQ; those who click have a save
loaded and are mostly past 75%, several at 93 to 100% in Act 3. At Ko-fi's usual 1 to 3% that is one
donation expected at most: the volume is the main cause, but the flea always asks in the same place
and never says what the money is for. `121-kofi-ask-variants.html` (the real site in a frame, its
storage in memory, four real saves) drew: 1 · the ask on Your game, **A** the frame's flea come down
to the bench beside Hornet under the game's own prompt, B a small framed line with the flea under
Your 100%, C a plaque between filigree rules there; 2 · when, **A** the first visit after a save is
read and always from Act 3 or at 100%, B always with a save, C only from Act 3 or at 100%; 3 · the
words, **A** «Donar» (`DONATE`) with «mantiene el mapa al día» under it, B a coffee for the next
patch, C «Mantén el mapa al día»; 4 · which flea goes, **A** the header's, B the frame's, C the
header's whole link.

### Decision (30 November 2026)

B, A, Albert's own words, and A. A small plaque under Your 100% with the flea, «Donar» / "Donate"
(the game's word) and «para mantener la web al día» / "to keep the site up to date" under it (`askHtml` in
`js/app.js`). It shows on the first visit to Your game after an import (the import leaves
`pharloom.fresh` in the session, which the reload carries; leaving Your game spends it) and on every
visit from Act 3 or once at 100%; there the frame has no flea, it came down. The header's link is
«Donar» / "Donate" ("Ko-fi" on a phone), with no flea, and so is the frame's plaque, what for in
their hover text («Donar en Ko-fi para mantener la web al día»; Albert found the long label ugly,
`123-kofi-label-variants.html`); the footer says «Dona en Ko-fi para mantener la web al día». Its clicks are
`support` with `at: 'ask'`.

### Fourth round: the flea says nothing (12 December 2026)

Footworn, 18 October to 12 December, both sites: 213 `support` clicks and still no donation. 161 are
the frame's flea (the sister's, its grub), 28 the plaque under Your 100%, 24 the header's link. The
flea carries no word until it's hovered, and none ever on a phone; on the Map it's the very face of
the Lost Fleas' marks, dozens of them without a save; 39% of its clicks come with no save loaded.
Since 1 December, on Pharloom, the plaque is clicked in about 2% of Your game's visits, the flea in
0.5% of the screens it's on. (Both send most people back within the minute, so Ko-fi's own page may
be part of it.) `128-kofi-clear-variants.html` drew: 1 · on the screens, **A** the whole plaque on
the frame's line, B only the word, C the plaque at the screen's end, D nothing; 2 · its picture,
**A** the rosaries, the game's money, B a cup, C none, D the flea; 3 · the header on a phone, **A**
"Donate", B "Ko-fi". Albert took the rosaries and "Donate", and for the first asked for another
place: Sea of Sorrow's notice goes, the ask takes its spot in the bar, and the header's link goes.
`128b-kofi-bar-variants.html` drew it: 1 · its look, **A** the plaque, B the notice's lettering with
the why on hover, C both lines with no frame; 2 · on a phone (and under 1100px), **A** "Donate" in
the header, B a row under the tabs; 3 · Your game, **A** the plaque stays under Your 100% and the
bar's steps aside, B both, C only the bar's.

### Decision (12 December 2026)

A in every row. One plaque (`askLink` in `js/app.js`, `.ask`), at the right of the tabs from 1100px
and under Your 100%, never both at once; under 1100px the header's "Donate". The bar's rosaries hop
once when the page opens and on hover, not on each screen. Its clicks are `support` with
`at: 'bar'`; `frame` ends here. Sea of Sorrow's notice (step 1e) is gone, code, strings and art.

### Fifth round: phones (21 December 2026)

Footworn, 13 to 21 December: phones are 42% of the visitors but made 12 `support` clicks, against
102 on desktop, about 70 of them the bar's plaque. That plaque works because it's a picture and it's
always on screen; under 1100px it's hidden, and a phone only has the header's "Donate", which the
first scroll takes away, and the plaque under Your 100%. `147-kofi-phone-variants.html` (the real
site, Save 1, at 390, 360 and 1440) drew: 1 · donating on a phone, **A** a stop at the end of the
tab row, B a plaque hanging from the bar on two silk threads once the header has scrolled away, C
the header's word turned into a small plaque, D the title's plaque at the bottom of every screen's
frame. Desktop unchanged in all four.

### Decision (21 December 2026)

A. Under 900px the tab row ends, after a thin rule, with the rosaries over «Donar» / "Donate" in the
plaque's thin frame (`stopLink` in `js/app.js`, `.nav-stop`): the bar keeps its 60px and stays on
top, what for in its hover text. The header's link goes there (one ask at a time) and stays only
from 900 to 1099px, where the bar has room for neither. It steps aside with the bar's when the
plaque under Your 100% shows. At 360px "Your game" takes two lines, as Progress already does. Its
clicks are `support` with `at: 'tabs'`.

## Step 1e · Sea of Sorrow's notice

### The options (30 November 2026)

Team Cherry dated Sea of Sorrow, the free expansion, for 11 December 2026 (Cherry Time, 27 Nov).
Albert asked for a "coming soon" on the site and chose its words first: the name and the date, and
that the map, the 100% and the Journal will be updated once it's out; from the release, that it's
out and the site is catching up, until the site covers it. Albert brought the announcement's art
(Hornet against a golden round window between teal waves): a round medallion cut from it is what
identifies it at a glance. `122-sos-notice-variants.html` drew: 1 · where, **A** on the frame's
top line at the left, as the flea at the right, B a band between the tabs and the screen with the
art faint behind; 2 · the look, **A** the medallion, B words between two filigree waves. Albert:
not on the frame, outside every screen's card and seen from every tab. The second round, the
medallion fixed: **A** at the right of the tabs, B the band.

### Decision (30 November 2026)

A: the medallion and «Sea of Sorrow · 11 de diciembre» / "Sea of Sorrow · 11 December" at the right
of the tabs, in the bar that stays on top, on every screen and in Free mode; what it means for the
site on hover, in a small plaque under it; under 1100px a row of its own under the tabs with both
lines. From 11 December it says «Sea of Sorrow ya ha salido» / "Sea of Sorrow is out" and that the
site is catching up; `SEA.on` in `js/app.js` goes false by hand once the site covers it. Its name
stays in English in both languages (no Spanish in any source yet). A plain link to the wiki's
page; no Footworn event (the two sites keep the same set).

## Step 1f · Your game on your phone

### What there was (30 November 2026)

Footworn, 4 October to 30 November: phones are about a fifth of visitors but open 1.6 screens a
visit against 5 on a computer, and iOS has no save imports at all (Android 17): the save is on the
computer (or a console), so on a phone the site is a dead end. On a computer people keep it open
while they play, a save loaded (72%), the Map (35% of screens), Progress and the Journal.

### Measured first

On the author's 94 saves: the slot's keys (`toSnapshot`) are 6.6 to 196 KB, 2 to 24.5 KB
deflated, 9 codes of version 40 at most; as a link they'd fit, as one code no. Packed against the
site's own data (every list as one bit per thing, the Journal's kills as short numbers, the rest as
JSON, deflated) the same game is 400 to 1,500 bytes, and as decimal digits in the code's numeric mode
(7 bytes, 17 digits) one code of version 14 to 29 at the lowest correction; read back by zxing from a
screenshot at 3 px a module. Several codes would need a scanner in the page (iOS has no
`BarcodeDetector`) and a relay a server, so neither.

### The options (drawn in `124-phone-handoff-variants.html`, the real page with Save 4)

1 · where it starts on the computer, **A** a square button with a QR code's drawing left of the
header's profile, B one more item in the profile's row on Profiles, C a plaque under Your 100%, D a
menu under Share; 2 · what opens, **A** a pause-menu plate under it, B a pane over the dimmed screen;
3 · on the phone, **A** straight in, B pick the profile first; 4 · the copy, **A** says it's from the
computer and when, B nothing. Asked without a page: the payload (**A** packed against the data, B
the whole slot as a link, C several codes), the library (**A** Nayuki's, vendored, B our own), a
relay (**A** none), and Free mode (**A** only profiles imported from a save).

### Decision (30 November 2026)

A in every row. The header's button on every screen, only with a profile imported from a save and
only on a computer, and the profile's row on Profiles too; the plate under it has the code on a bone
plate, Copy link and when the game saved. The phone takes the game from the hash and clears it at
once, puts it back in the profile it went to before (the game's id) or the first empty one, asks
only when all four hold other games, and opens Your game with a toast; the copy's row says «From
your PC», when, and to scan again to update, and the header's profile carries a small phone. A code
from another version of the site's data (the fingerprint) asks to reload the computer's page and
scan again. Footworn hears `phone-open`, `phone-copy`, `phone-arrive` (`result`, `via`) and
`phone-pick` (Albert, 30 Nov: to know whether it's used and whether it works; the sister gets them if
it's ever ported). `js/handoff.js`, `js/app-handoff.js`, `js/vendor/qrcodegen.js`; docs/guide.md,
Profiles. To try by hand: the iOS and Android cameras reading the code off a monitor.

### Free mode too (15 December 2026)

From the Free mode study (Footworn, 15 Nov to 15 Dec: Free mode is about 40% of screens, mostly the
Map, many of them console players marking by hand), Albert reopened row «Free mode»: the header's
button also shows in Free mode once more than a New Game is marked, and its code sends Free mode's
marks to the phone's Free mode, replacing them; a phone whose Free mode has marks of its own is
asked first, in the plate the profile question uses. Computer to phone only. Packed as a game is
(the id's slot byte 0 says it's Free mode), against the same fingerprint: 190 to 250 bytes, a code
of version 10 or 11 with everything marked. Footworn's events carry `from: 'free'`.

## Step 1g · Sea of Sorrow's completion past 100%

### What there was (12 December 2026)

Sea of Sorrow (1.1.33339, out 11 December) took the game's completion past 100: the game's own
`PlayerData.CountGameCompletion`, read in its code, adds one per new Tool (five), one for the
Seafarer Crest and one for evolving it (`upgradedSeafarerCrest`), 107 in all. Albert's save showed
106% in the game and 100% on the site, with Progress's line «your file is from a version that counts
differently». Every screen said «100%» as the whole: Your game's «Your 100%», Progress's card «For
100%», the ring full at 100, the split bar of a hundred with its notch at the Tools' half.

### The options (drawn in `126-completion-above-100-variants.html`, over the real Progress of Albert's 106% save)

1. Where the seven points go. **A** in their categories, as the game counts them and as the Hollow
   Knight site puts Grimm's and Godmaster's in its 112 (Tools 56, Crests 8 with the evolution);
   B a row of its own, «Sea of Sorrow» 7, with its stretch on the bar after a notch at 100.
2. The figure past 100. **A** one scale to 107: the ring fills to 107 («of 107%»), the card says «For
   107%», Your game «Completion» and «What's missing for 107%»; B the ring full at 100 and an outer
   arc for the seven, «Your 100%» kept.

### Decision (12 December 2026)

Albert chose **1A** and **2A**. Built: js/completion.js counts to 107 (`MAX`), its maxima from the
data (Tools from js/collectibles.js COUNTED, 56; the Crests 7 and the evolution); Your game says
«Finalización» (the game's COMPLETION) and «Lo que te falta para el 107 %»; Progress's card «Para el
107 %», the ring to 107, the bar without the Tools' half notch (56 of 107 is no half), and the Crests'
row with «Navegante, evolución 2» (its art, Seafarer_v2's). All 93 of Albert's saves match the
game's figure (npm run check-pack), the six of 1.1.33339 at 100 to 106.

## Step 6d · Sea of Sorrow's open sea on the Map

### What there was (12 December 2026)

Phase 1 of Sea of Sorrow drew Pharloom Bay, which joins the map east of Bilewater, and left the open
sea out (tools/extract-map.py SEA_LATER): ten islands in five zones, each a
`GameMapIsolatedSceneGroup`, whose places lie over one another because the game never shows two.
Its pause map draws only the island Hornet stands on, alone (`GameMap.EnableUnlockedAreas`,
`IsOnIslandMap`), and its overview of the sea is the Seaswimmer's travel map, a chart of its stops
(design/00-study.md §9 has the code read). The save reader also lacked the Bay's and the islands'
maps (`HasBayTownMap`, `HasBaySeaMap`…), so the Bay showed faint for every save.

### The options (drawn in `127-open-sea-map-variants.html`, the real Map with a prototype of the extractor, Albert's 106% save, an earlier one and Free mode)

1. Where the sea goes. **A** one map: the islands in the black east of Pharloom, each at the game's
   scale and named as the game names it, the layout the site's; B the game's way, one island at a
   time, picked from the Seaswimmer's list; C insets in the map's corner; D the Seaswimmer's chart as
   a view of its own (Pharloom / Undersea).
2. «Whole map» off. **A** each island as any area (in colour once its map is bought and its rooms
   mapped); B only the island Hornet stands on, as the game.
3. The Seaswimmer's stops. **A** a mark per stop in Places, faint until found; B none.

### Decision (12 December 2026)

Albert chose **1A**, **2A** and **3A**. Built: tools/extract-map.py reads each island as an area of
its own (root / island / piece), named by its own map's `areaNameOverride` (js/map.js ZONES' name;
js/collectibles.js AREAS has the game's text for each, BAY_LOCATION_TWINS…, and js/rooms.js areaOf
names their rooms by it), and lays it out where SEA_PLACE says, in two columns east of the Bay (the
small isles beside it, Gamorga, Scourer's Fort and the Dauntilus beyond, the Drowned Depths under
both), each named over its drawing and spaced so that, from the whole map, a stop at one island's
waterline clears the next one's name; the map grows east and down (3795 × 2237 px) to hold them and
the widest name, Pharloom's pixels unchanged, and the fitted view holds it all on a wide screen. The stops are the game's own map pin (`Boat Pin`, the Seaswimmer's `pin_sub`, in the
round badge of the Bellway and Ventrica pins) in each mooring room, rather than the chart's ring the
page drew: the game has a pin for them, in the place the ring was being guessed. They're lit as the
travel map shows each stop (`DiscoveredLocation_*`), named by their island, and ridden between like
the Bellway's stations when the site counts rooms to the nearest thing (js/rooms.js walk). Their pins and the
islands' benches come after every other, so no index moves. js/savefile.js reads the six maps. With the islands' rooms on the map, tools/gen-spots.js places
what lies in them: 54 marks (levers, plates, shortcuts, beads, rosaries, remaskers, three key
doors, Scourer's Fort's Silkeater…), each with its save check, and Gamorga's two Plasmium pustules
for Alchemist's Assistant.
The islands' open-air rooms are drawn filled, fading at their edges: that is the game's own drawing
(their full sprites are the open air around the island, with the same material, renderer and tint
rules as every other room).

## Step 6e · Sea of Sorrow's fishing

12 December 2026. The sixty reelbugs had no place on the site: Progress counted Reeler's Rite with
nothing on how it goes, and Scratch's later rewards said only their number. The game keeps them in a
pane of its own with a hint of a region each; which water each bites in, and how often, is only in its files
(design/00-study.md §9, The fishing).

### The options (drawn in `131-fishing-variants.html`, the real site with Albert's save, one with ten in the net and Free mode)

1. Where the list of sixty lives. A a tab of Progress; B inside the Journal, beside its bugs; **C** a
   screen of its own, beside the Journal in the bar and under it on a phone.
2. A mark on the Map. A every water, with the rarest you lack and how many; B every water, one same
   icon and how many; **C** each species once, at its best water.
3. What bites, in a water's card. **A** rows with names and their share; B pictures alone.
4. The layer at first. **A** off; B on.
5. How the list reads. **A** by region, as the game's own hints; B by lure; C the closest first.

Drawn without a choice: Scratch's rewards on a thread, a species' page in the Journal's sheet, Reeler's
Rite counted while it's under way, and Scratch's cards with the save's count.

### Decision (12 December 2026)

Albert chose the recommended one of each: **1C, 2C, 3A, 4A and 5A**. Of the list he took out the pins with
no circle: the area and its share are plain text and the site's round pin (`.pg-onmap`) ends the tile, the
same for «Take it to Scratch»; only the boxed «1 to give» keeps a bare one. And every water's mark goes on
its surface where a cast reaches it, checked room by room against the drawing, not on the room's middle.

Built: `js/app-reelbugs.js` (the screen, the species' page and what the Map's cards say), view `reelbugs`,
tab colour `--tab-reelbugs`. A region with one species left has no pin: it would be the same as the one
under it. The counts are of what's given, everywhere; the ring's dim arc adds the net. A species likelier
at Reelers' Raft than on the Map (Flinnlin) says so first on its page, with the way to the Boatbug.
The front page's band (step 1i) names the sixty too.

## Step 6f · A reelbug's waters

13 December 2026. A species bites in eight waters on average (up to 38), and the site showed only the
best: a lake with no mark looked empty, nothing said the share was of one water among several, and
«All its waters» drew them all alike. Albert asked how to show one or all, and how it's understood.

`133-reelbug-waters-variants.html`: 1 · the Map's layer, **A** each at its best water and the other waters
small, B only the best, C every water with what you lack and how many. 2 · one species on the Map,
**A** all its waters with the share under each, the best bigger and lit, B only the best, C by size with no
figure. 3 · in the list, **A** «best of 10 waters», B not said, C a bar per water. 4 · the %, **A** one line
over the list, B «of bites» on each, C «3 in 10». Albert chose A in all four, but the small dot of 1A was
too small and didn't look like something to tap.

`133b`: 1 · that mark, **A** a hook at 0.86 of a mark, B a hook, full size, with how many you lack, C the
reelbug you lack that bites most. 2 · with the whole map in view, A shown too, **B** hidden until you come
closer (over a hundred). Albert chose A and B. The Linecaster's own icon was tried first: a dark blot at that size.

Built: `js/app-reelbugs.js` reelMarks (layers `reelspot`, under the `reelbug` switch, and `reelwater`),
`js/app-map.js` (a mark's `size`, `tag` and `lit`, `tidyTags`: of two figures that meet, the likelier
stays; `NEAR`). A hook stands where nothing you lack has its mark, so a water whose best you've caught still
shows. And the best is now always the likeliest: `watersOf` used to put the species' own region first when it
was nearly as likely, which named a water that wasn't the best for four (Mosspuggle, Pendralin, Floonid, Greenleaf).

## Step 6g · What else bites

13 December 2026. Asked on Reddit: the odds of the necklaces, the Pristine Core and the shards. Six things,
eleven waters that give one only once and three areas where they bite again and again (design/00-study.md §9, What else bites).

`134-fishing-catches-variants.html`: 1 · the Reelbugs screen, **A** a list of its own behind a switch, the six
things big with a row per place, B six tiles over the species with a page each, C a tile per water at the
list's end. 2 · the Map, **A** the one-offs a mark of their own with the Reelbugs switch, the thing with a small
hook and its % under it, B the same mark among the Rosaries and the Shell Shards, C no mark, a lit hook and the
thing on its card. 3 · the figure, **A** the % alone, as the species, B the % and how many bites it takes.
Albert chose A in the three (B was the recommended one in 3).

Built: `js/app-reelbugs.js` (`loot`, `THINGS`; reelMarks' layer `reelonce`, under the `reelbug` switch, and the
things' waters in `reelwater`), `js/app-map.js` (a mark's `fished`: the hook in the giver's disc). The save says a
one-off has bitten, never that it was caught (it doesn't know), so the row says «has bitten» where its share was.

## Step 6j · The fishing made clearer

13 December 2026. Albert's review of the fishing: a reelbug caught and not given still showed as missing, with
«Take it to Scratch»; on the Map some waters had a hook, some a reelbug and some a necklace, and nothing
said why; turning the Reelbugs on brought things that aren't reelbugs; and the lure a species needs was
the inventory's picture of the net with the lures piled on it, the same dark heap for both at 30 px.

`137-fishing-clarity-variants.html` (the real site with Albert's save and four in the net): 1 · caught, not
given, **A** a box over what's missing, in the game's net, with one way to Scratch, B a filter of its own,
C in its region, dimmed. 3 · what isn't a reelbug on the Map, A a switch beside Reelbugs, **B** a switch among
the Items, C no marks. 4 · reelbug or hook, A as it was with a key on the Map, B every water a hook with how many
you lack, C no hooks: none, «a key for one thing doesn't convince me, and it isn't understood at first sight».
5 · the lure, **A** the lure alone in a ring of its colour, B with its name under the species, C with a light of its colour.

`137b`: 1 · what marks a water, **A** always a reelbug, the one you lack that bites most there and «+2», B the same
with its %, C each at its best water and a tap lights the rest. 2 · the switch's name, the game having none,
**A** «Fished items», B «With the Linecaster», C «Fishing loot». 3 · the count on the tab and the
regions, **A** what's caught, as the Map counts, B what's given. 4 · the net on Scratch's thread (asked by Albert in
between), **A** in dashes after what's given, B in words, C the ring's dim arc alone.

Built: `js/app-reelbugs.js` (`netBox`, `hero`'s `--s`, reelMarks), `js/app-map.js` (layer `reelonce` with a switch
among the Items, a mark's `more`, `others` since it drew «+NaN» on every extra), `--lure-*` in the tokens, the lures and the net from the game
(`tools/extract-map-icons.py`). This replaces 133b's hooks and the one switch of step 6g, 2 A.

## Step 6k · What the game opened another way, or took for good

13 December 2026. A player with 101% reported, over several messages, marks that stayed missing. Each was read
in the game's scenes and code, the rule behind it swept over all 661 scenes, and checked over 94 saves:

- **A wish opens a way and the save never says so** (gating.json `wish`): an FSM that asks whether a wish
  is taken and opens its object each time the room loads. Shellwood's twig walls (Save Courier Short), Song_27's
  lever (Save City Merchant), Greymoor_07's (Save Courier Tall), Bone_East_16's wall (Beastfly Hunt). The
  wish taken now says it's open (`['accepted', quest]`, true once it's done too). 43 of the saves lacked Song_27's.
- **A memory closes with its boss** (gating.json `memories`, js/spots.js `MEMORIES`): what wasn't had inside is
  gone, not missing. The Journal isn't touched: in every save past a memory's boss its entries are complete.
- **Hunter's March's fifth gauntlet** only comes if the Mottled Skarr dies once the room's first is won and with no
  Curveclaw or Curvesickle (`GameManager.TimePasses`); otherwise never (js/gauntlets.js `lost`), in 55 of the saves.
  Off Progress' count as well, as the other arena of the Slab's pair, which it still asked for.
- **The High Halls' bank**: its Snitchfly takes what's left (`rosaryThievesInBank`). **Slab_03's corner**: uncovered
  with its rubbish (`slab_03_rubbishCleared`). **Bone_01's corners**: one is in the floor that drops as its fight is won, and
  the next visit saves it as covered again; the fight won says it now (72 of the saves). The only mark any save had and lost later.
- **Two pieces of the Map for places no game gets to** (tools/extract-map.py `NOWHERE`): Bellhart's shut attic and
  Cog_11_Destroyed, faint for good. Not drawn any more.

- **A gauntlet's lava stays up** (14 December, the same player): the Far Fields' leaves it at 241.8 of
  Bone_East_LavaChallenge, and the walls, the shards and the corner under it are gone once it's won
  (`person: 'RISEN_LAVA'`, from the lava's height in reelbugs.json). The Abyss's climb isn't: from below, the shaft is as it was.

- **Act 3 swaps the Cradle for its ruins** (14 December, the same player): what wasn't had in Cradle_01 to 03, atop
  Lace's tower or up the hub's shaft is gone once it begins (`gone: 'act3'`; `tools/gen-spots.js`, by the rooms the
  game's map drops and their _Destroyed scenes). No save of 54 in Act 3 had anything more there. The Ventrica's hub
  and Cog_10 stay open.
- **The shaft out of the Abyss** (14 December, the same player): Abyss_09 is 1023 high and the map draws its two ends
  alone, so what is in between (four walls, a Skullwing) fell over the Deep Docks. It goes in the gap between the
  two ends now, in order up it, and the top end's points where the game has them (`tools/map-point.js` ENDS). Two of
  the walls are floor rocks a player can leave unbroken: the escape goes past them (read in the scene).

Out of the Map (14 December): the Sands of Karak's wall (Coral_23). It looks whole and solid, but its script is
switched off in the scene (`breakable_wall_v2`, m_Enabled 0) and nothing switches it on: Albert struck it in the game
and nothing happened, and no save of 96 has it broken (`tools/gating.js` NEVER). Every saved thing of every scene was
swept for a switched-off script: no other wall with a mark stays shut by it.

## Step 6l · The best water's mark

13 December 2026. Albert: «some have circles, why? The white ones make the drawings look huge». Close up, a
species' best water was 1.15 of a mark with a rim of 0.1 in white, the other waters 0.95 with 0.06 in the tab's
colour; on one species' own waters the best went up to 1.4.

`139-best-water-variants.html` (the real site, his save): 1 · close up, **A** every water the size of any mark
and its rim as thin, the best's light, B the best no different, C the best as in A and the others at 0.8.
2 · one species, **A** the best the size of any mark with a thin light rim, the rest 0.6 to 0.9 by how much it
bites, B all the same size, the % says it. Albert chose A in both.

Built: `js/app-reelbugs.js` reelMarks (no `size` but for a species' lesser waters), `css/app.css` `.is-lit`. This
replaces the sizes of steps 6f and 6j.

## Step 6m · Scratch's board

14 December 2026. Albert: the list by region is useful, but the game shows the sixty in an order of its own, and
finding there which one is missing was tedious. Read in the game (`CollectionViewBoard`, in Bay_Mansion_Interior):
Scratch's board lays them in the master list's order, which js/reelbugs.js BUGS already had, four to a row
(`RowSplit`); what's given with its picture and, once Reeler's Rite is done, each still to give as an empty ring in
its region's colour (`ReelbugRegion.hintColor`). The site's regions run in that same order; its headings and its seven
columns were what broke the match.

`141-reelbug-board-variants` (the real screen, his save with 15 given and five in the net): 1 · how to compare,
**A** an Order switch as the Journal's, B the place written under each name. 2 · the board, **A** long rows, four to a
row, the picture beside its words, B two halves side by side, C the same with pictures and names alone. 3 · the
region's colour, **A** the game's ring, B none. Then, asked by Albert, the board as the game shows it: 4 · **A** beside
the list and in view as it scrolls, B in the page's margin, C behind a button, D without it. The line over the
list («Each in its place on Scratch's board…») went out: he didn't want it.

Built: `js/app-reelbugs.js` (`board`, `asHis`, `tile`'s slot), `css/app.css` `.rb-board` and `.rb-his`, `HUES` in
js/reelbugs.js (data of the game's, so it isn't in the tokens). His board shows from twelve given, as the game's gaps.

## Step 6n · The reelbugs marked by hand in Free mode

15 December 2026. Free mode is some 40% of the site's views, many of them console players marking their game by
hand, and its Reelbugs were a guide only: no tick, the regions' counts totals, Scratch's rewards still. Albert
chose what to build: a tap marks a species given (its tick, as a save's), and the counts, the rewards, «What's
missing · Everything» and the Map follow. The question was how marking and opening a species share a tap.

`146-free-reelbugs-variants.html` (the real screen in Free mode, a prototype of the marks working, both orders, the
species' page and its Map card, at 1440 and 390): 1 · mark or open, **A** a box of its own where a given one's tick
goes, the picture still opening the page (which has the box too), B the picture marks and the name opens, C only from
the page. 2 · Scratch's board beside the list, A as with a save (from twelve given, a ring opens the page), **B** in
Free mode there from the first, a ring marking its species, to copy his board from the game. 3 · the Map card, **A**
one box in the foot, as a piece's, B also one on each row of «Also bites here». 4 · the box's word, **A** «Given»
(«Entregado»), what a save's tick and Scratch's count say, B «Got». 5 · one marked under «What's missing», **A** stays
in place, ticked, until you leave the screen or change the view (the grid doesn't move under the finger, a wrong tap
is undone there), B leaves at once.

### Decision (15 December 2026)

Albert chose **1A, 2B, 3A, 4A and 5A**.

Built: `js/app-reelbugs.js` (`freeGame`, read as a save's with no net and no one-off said to have bitten; `tile`'s
`.rb-box`, `asHis`, the page's `.rb-mark`, the card's box, `rbMark`, `justMarked`), `css/app.css` `.rb-box`, and
`reelGiven` written in `pharloom.progress` by `App.setFreeGame` (`js/app-saves.js`), the key a save keeps them in, so
the Map and the phone hand-off read it as they read a save's. The fished items stay a guide.

## Step 1h · Sea of Sorrow being added

12 December 2026. Phase 1 of Sea of Sorrow went to the site (the completion to 107%, the 1.1 data)
before its islands and its Journal entries: Albert asked for something that says the DLC's part is
being added, in a notice box with a × and the expansion's medallion (step 1e's art).
`129-sos-in-progress-variants.html` drew: 1 · where, **A** only on the screens that lack something
(the Map, the Journal), each saying what, B the same line on every screen; 2 · the look, **A** the
information notice (`.banner.is-hint`, the live link's) with the medallion and a × that closes it
for good in this browser, B the medallion and a line under the title, C the box alone. The text,
asked without a page, **A** what's missing, with no date: «Mar del Pesar: sus islas y lo que hay en
ellas aún no están en el Mapa. Las estamos añadiendo.» (the Journal's, «sus entradas aún no están en
el Diario»). Albert's choice: 1A, 2A, text A.
With the islands on the Map (step 6d), its text names what's left: «sus Herramientas, su Blasón y sus
deseos aún no están en el Mapa. Los estamos añadiendo.»

Built: `js/app.js` `sosNote(view)` under the Map's and the Journal's title, `SOS_NOTE.on` to drop it
once phase 2 is in; the × stores `pharloom.sosNote`, removes both and sends `sos-close` with `view`.
The name is the game's (`UI_MENU_EXTRA_SOS`). Taken out with phase 2 in, the code too.

**A save kept before it** (same day): the published site read 1.1 saves without the expansion's
Tools and Crest, and keeps no file to read them again, so such a profile showed 100% where the game
says 106%. `130-reimport-variants.html` drew where to ask for the import again: **A** the notice
above every screen, the live link's (`.banner.is-hint`, its button importing into that profile), B
only on Your game under its title. Albert's choice: A. Only a profile with no `seafarerUp` (written by
every import since) whose game figure is above the site's gets it.

## Step 1i · Sea of Sorrow is in

13 December 2026. With the expansion on the site, Albert asked for something that shows it, after
step 1h's notice went. Not a notice: a fixed part of the site, with no × and no "new".
`132-sea-mark-variants.html`, over the real site, with the game's own art for the expansion (its
poster and its icon, from the main menu; its blue, `#49CDD7`, the one ink of both): 1 · the front
page with no save, **A** a band over the four doors, B a fifth door, C nothing; 2 · every screen,
**A** a line under the title, B one more tab (cramped on a phone), C nothing; 3 · the Map, A a named
button that takes the view to the sea, B the icon among the zoom buttons, **C** nothing. Albert's
choice: 1A, 2A, 3C.

Built: `.hm-sea` in `doors()` (`js/app-home.js`), `.mh-sea` in the header (`js/app.js`, hung in the
room over the tabs so the header keeps its height), both `data-act="sea"` (`js/app-map.js`): the Map
opened on the Bay and its islands, as the expansion's own page does, which is also the address they
carry. `--sea` only for what names the expansion. `tools/extract-sea-art.py`, a step of `npm run
refresh`.

## Step 1j · The repo's links

14 December 2026. The repo had 3 stars and nobody reached it: in two weeks of some 3,100 visitors,
GitHub counted 2 coming from the site, whose only link was a 16 px mark with no text in the footer.
The similar trackers that have them (83 and 62) came out with the game and say «GitHub» on their
front page. The footer alone wouldn't do: its Ko-fi link has had none of the 164 donation clicks.
`140-github-link-variants.html`, over the real Your game: 1 · the header on a wide screen, **A** the
mark and «GitHub» after Share, B the mark alone, C nothing; 2 · the footer's link, **A** «Code on
GitHub» in one last row with Privacy and the legal notice, B in the author's sentence, C as it was;
3 · asking for a star, **A** beside Ko-fi, B a line of its own, C not asked; 4 · reporting a bug,
**A** by mail or on GitHub, B by mail only. Albert's choice: A in the four.

Built: `.mh-git` and `.colophon-row` (`css/app.css`), `REPO` and `renderColophon` (`js/app.js`). The
header's shows from 1200 px, not from the 1100 where the donation link leaves: at 1100 it pushed the
Spanish title 18 px off the middle. The event `github` says which link is clicked.

## Step 1k · Share sends the site

14 December 2026. Share copied the root's address and nothing else: 27 clicks from some 5,270
visitors since October, half of them on a phone, where it didn't open the phone's own sheet. A card
of your game to share was proposed and turned down: what it's for is sending the site to someone by
WhatsApp, Discord and the like (Albert), not your game. So two things count: one tap to the app, and
what the link looks like when it arrives, which was a shot from October («BETA», six tabs, no Sea of
Sorrow).

`141-share-variants.html`, over the real Your game, with the link as Discord and WhatsApp show it:
1 · Share on a computer, **A** a short list as the language's, B a plate with the link's picture and
the apps as icons, C only the copy, with the word saying so; 2 · the link's picture, **A** Hornet on
her bench over the Map with the site's name, B Your game as it is today, C the Map in a browser's
window. Albert's choice: A in both. Decided without a page: on a phone, the system's sheet; the link
is the front page in the language you read the site in, so its picture comes in it too.

Built: `headMenu` (`js/app.js`), the header's two lists, one open at a time (css `.mh-menu`);
`tools/site-card.py` draws the picture, without the Map's area names, which half showed behind the
marks. The event `share` says how it was sent (`via`).

## Step 6h · Marks nobody can finish

13 December 2026. A reader sent a save with everything done and a dozen marks still on the Map, and
Albert found four more playing. Each was checked in the game's files and over 96 saves, and the rule
behind it fixed, not the mark:

- **What can't be had isn't asked for**: things wholly off their room (`outside` in gating.json),
  covers the save never keeps (`unsaved`), and what is shut in the rock or never switched on, read
  one by one (`tools/gating.js` NEVER, each with its reason). What goes when something else breaks or
  opens counts as done with it (OPENED_BY).
- **People and boards go with their world** (`people` in gating.json): Bone Bottom's Wishwall, Crull
  and Benjin, and Mooshka's first camp are only in the world before Act 3 (`WISH_GONE`). Garmond &
  Zaza's duel is in the Vaults only until they settle in Songclave.
- **The Court of Craws' second room** stands at the court's door, not mid-air in the Craw Lake
  (`tools/map-point.js` `doorAt`: an interior behind an interior).
- **A wish outside the Bay has no places in the Bay**: Alchemist's Assistant and Advanced Alchemy
  pointed to Gamorga's plasmium. The second's reward, the Plasmium Gland, has its mark at Zylotol's.

**The doubtful corners, settled** (same day, after the merge): Belltown_06's attic only has a door to
Belltown_Room_Fisher, a room the game doesn't have, and Clover_10_web's cover is in the rock: both out,
with the four that only stand in the flight off the Dauntilus. What wasn't had aboard her is lost
(`person: 'DAUNTILUS'`) once `upgradedSeafarerCrest` takes her stop away. Two are real, with a way in
and no save that took it: Bone_East_08's, up the shaft at its right end (the Treasure Tracker points to
it), and Hang_06_bank's, under the hatch in the corridor's floor (struck open from above).

**A player's report** (14 December 2026, Steel Soul in Act 3): four marks that don't go away, three
of them the site's fault.

- **Inverse covers hide nothing** (`inverse` in gating.json): they darken the rest of the room while
  Hornet is inside a place. They were left out by name, and 42, in 32 rooms, aren't named so: Dock_02b's
  two go with the great gate once its lever is pulled, so its corner stayed for good in 39 of the 59
  saves that entered it. Three rooms lose their mark (Bay_01, Bone_East_11, Shadow_19: nothing else
  in them can be had), and a corner's mark is in the middle of the covers it asks for, no others.
- **Deliveries a game can't have**: Pilgrim's Rest Supplies and Bone Bottom Supplies are offered only
  before Act 3 (`WISH_GONE`, from js/quests.js `when`), and Queen's Egg never in Steel Soul, where
  Styx is dead. Off the Map, the Couriers' card, Liquid Lacquer's needs and the Tasks tab.

**Two players' reports** (18 and 19 December 2026, both in Act 3): «pending, and not on the map»,
and the High Halls' bank corner never done.

- **What's gone was still counted as missing**: a mark the game took away is hidden with «Show
  Completed» off, but the layer's count kept it in its total (Enemy gauntlets 42/44, the two gone).
  Now out of the total, as Progress already left the gauntlets gone out of its count; the area's card
  the same.
- **A Crest's chapel shuts behind Hornet**: its one door closes for good as she comes out with the
  Crest, so what wasn't had inside is gone (`person: 'CHAPEL'`, by Crest). The Reaper's, the
  Wanderer's and the Beast's door sets `chapelClosed_<crest>`; the Architect's (Under_17's shrine
  door) sets nothing and locks once the Crest is had, unless the save was made inside. Its wall and
  corner were missed in 38 of the 49 saves that entered it, the Wanderer chapel's bead (2) in 22 of 72.
- **The bank's corner can't be done**: correcting the 14 December note above, the hatch in the
  corridor's floor opens only from below (its «Lever Top», the one struck from above, is switched off
  in the scene and nothing switches it on), and the pocket under it ends in two solid pipe ends. Its
  cover is out (`NEVER`), so the corner is done with the other four, set in all 39 saves that entered
  the bank. Act 3's caved-in ceiling there is elsewhere in the room and covers nothing asked for.
- **Shellwood_26's fossil can be broken** (left open by the above, settled the same day from the game's
  files): «Shell Shard Fossil Shellwood (2)» hangs in a notch at the top of the cave above the room's
  two middle ledges, open below. Nothing above it but rock to the scene's top (the room's only doors are
  `left1` and `bot1`), so it isn't a sealed pocket. Its «Control» FSM breaks it on one hit of any kind
  (`ReceivedDamage`, no damage type ignored) and is on from the start, under «Normal World», so gone in
  Act 3 as the Map already had it. Nothing in the scene refers to it, and the ceiling around it is a
  `ShardRegion` (its `OnNailSlashTerrainThunked` drops shards when the needle strikes the rock there):
  the game expects Hornet's needle up there. The reach, from HeroController and the hero prefab: a full
  jump is 18.6 for 9 steps of 0.02 s under gravity 60, 5.48 up; the Hunter's up-slash reaches 3.19 over
  Hornet's middle, which is 1.55 over her feet. From the ledge on its right (x 54 to 60, y 108, a hazard
  respawn spot) that's y 118.2 under the fossil, whose trigger starts at 117.6: every Crest's up-slash
  reaches it near the jump's top, the Shaman's excepted. The Faydown Cloak's second jump (about 4 more)
  reaches it from anywhere under it. Every save that entered the room had the Cling Grip, which climbs
  the shafts up to the cave. Unbroken in all 86 saves that entered the room (the report's 101-hour game
  too), though 71 had been in the cave (its twig wall broken), 16 of them before Act 3 with the Faydown
  Cloak. The likely reason, not checked in the game: the camera stops at y 111.6 there, so the view's
  top edge is near 120.3 and the fossil sits in its top strip. Its card now says where to strike it from
  (`more.how` kind `high`, tools/gen-spots.js `HIGH`).

## Step 6i · A wish in progress on the Map

13 December 2026. From the plasmium wishes: the first one's buds were on a layer off at first, and
the second (a hunt) had no marks, only one «Hunt» under both wishes on Zylotol's card, which read as
the first's while it was the second's. `136-hunt-marks-variants.html`, captures of a prototype over
real saves (one hunt, three at once, the pilgrims' thirty rooms): 1 · when its marks show, **A** by
themselves, a hunt's five rooms with most enemies, B by themselves, every room, C with the layer's
switch, D only from «Hunt»; 2 · the mark, **A** the thing asked for and how many enemies, B with no
number, C the enemy's portrait; 3 · the giver's card, **A** a round pin at each wish's end, only once
it can be taken, B a labelled button, C as it was. Albert's choice: A in the three.

Built: `inProgress()` (`js/app-map.js`), the layer `doing` («Wishes in progress»), on once in a stored
list of layers; `wishRow()` for the card, which reads what offers a wish from `js/requires.js` WISHES;
the hunts' pictures from the game (`tools/extract-item-icons.py`, `assets/map/icons/hunts/`).

## Step 6n · The detail cards

15 December 2026. Albert didn't quite like the card a reelbug opens, nor a Journal entry's. Looked at: both were a
plain box with a grey line, wide (900 px), with much black round the picture and the text centred in a narrow
column; the reelbug's said nothing of where it stood (to catch, in the net, given) and its picture, 95 to 150 px in
the game, was drawn at 240 to 260, twice its pixels. The sibling's Journal shows the entry beside its list, as the game does.

`142-detail-cards-variants.html` (the real site with his save): 1 · the form, **A** a framed page (the screens' frame,
corners and light in the tab's colour, the name on the plaque), B a side panel the whole height, C a compact card as
the Map's; 2 · a reelbug's card, **A** the guide alone, B with the game's description; 3 · an entry's, **A** the guide
and the game's page, B the guide alone. Albert, on it: the picture so big wasn't a good idea, and it blurred.

`142b`: no picture larger than its own pixels. 1 · **A** framed page, B side panel (C went: the picture beside the
name is that card); 2 · a reelbug's picture, **A** at its size beside the name, B at its size on top; 3 · an entry's
drawing, **A** smaller beside the name, B at the game's size beside it all (as it was); 4 and 5 as 2 and 3 before.
Albert's choice: 1A, 2A, 3A, 4A, 5A.

Built: `sheet()` in `js/app-reelbugs.js` and `js/app-journal.js` (its `whereHtml`: the areas as tags, the nearest
lit), `App.sheetHead` in `js/app.js` (and `sizeTitles`, which now sizes a card's frame by its own plaque),
`.hj-sheet`, `.sh-*`, `.rb-art`, `.rb-waters`, `.rb-facts`, `.hj-areas` in `css/app.css`. The name wraps on the plaque
(«Lugoli, chef caída en desgracia», 31 letters); on a phone the frame's top line sits lower to leave it room.
Three strings: `hjDone` (the game's COMPLETED), `hjUnseen` and `rbRow`, written for context.

## Step 7b · The Journal marked by hand in Free mode

15 December 2026. From the study of Free mode (about 40% of the screens viewed, many of them console
players marking by hand): its Journal showed every entry complete («5/5», «11/11» per area) while Free
mode starts as a New Game, Your game said «?/258», and nothing could be marked. Decided before the page:
Free mode's Journal starts empty, in shadow as a New Game's, the areas and Nuu's ring count the marks, and
they're kept as a save keeps the Journal so every screen reads them.

`145-journal-marks-variants.html` (the real site in Free mode, with Save 2's Journal as marks): 1 · the
mark on an entry's card, **A** «Not encountered · Encountered · Completed» as a choose-one (the game's
ENCOUNTERED and COMPLETED), B the kills, − N +, C one box, Completed; 2 · from the grid, **A** not at all
(a tap opens the card), B a «Mark» switch that makes a tap step it, C holding a portrait, D a box under
each; 3 · in bulk, **A** «All · None» per area and «Start from: New Game · All completed» by the ring, B
per area only, C «Start from» only, D none; 4 · Steel Soul's entry, **A** shown and marked, outside the
258, B marking it makes the ring ask 259; 5 · the card of one not encountered, **A** as a save's (shadow,
no description, the note locked), B everything, as a guide. Albert's choice: A in all five.

Built: `js/app-journal.js` (`marker`, `freeSide`, `areaAll`, the `hjMark`, `hjArea` and `hjStart`
actions, and `App.journalNow` / `App.journalCount`, the one reading of the Journal shown, a save's or
Free mode's, for every screen); `js/app-saves.js` `setFreeGame` writes `pharloom.journal`, kills by
entry; the Map's Journal layer is there in Free mode from the marks (`saveOnly` in `js/app-map.js`) and
its cards say each entry's kills; the Inventory's «Start from» leaves the Journal's marks alone
(`js/app-tools.js`). On the card the choose-one sits under the kills, and on a phone under the drawing
too. Strings: `hjMarkSeen` (the game's ENCOUNTERED), `hjMarkUnseen`, `hjMarkAs`, `hjAllDone` and
`hjFreeLead`, written for context.

## Step 5a · Free mode gets an Act

15 December 2026, from the Free mode study (Footworn, 15 Nov to 15 Dec: Free mode is about 40% of the
screens, many of them console players marking by hand). Free mode had no Act: the Map opened on Act 3,
Progress's road was the guide with no step yours, and Tasks couldn't be marked (0/84 for good, the main
objective always «The Great Citadel», the wishes «Posted later · Why»). Decided before drawing: every
road step, main objective and wish carries a box, as the 100% rows already did in Free mode; the Act
comes from what's marked (walking into the Citadel is Act 2, Grand Mother Silk snared Act 3), the Map
opens on it, the road shows the step you're on, Tasks counts the marks and its main objective is the
first not marked. The marks go in Free mode's slot as a save keeps them (`pharloom.progress`: act,
quests, wishes, bellshrines, lastJudge, phantom, snareOffered, snarePieces, snareReady, endings,
caravan, laceTower, bellhomeKey), so the QR hand-off and `migrateFree` carry them untouched.

`144-free-act-variants.html` (the real site's markup in Free mode, the boxes working): 1 · the box on a
road step, **A** the thread's own diamond, B before the step's picture, C at the row's right end;
2 · a later step marked, **A** marks the earlier ones (unmarking clears the later ones; the Phantom's
way stands for steps 1 and 2), B only itself; 3 · the road tab, **A** only your road, the roads walked
folded above it to one line each, B the three roads always; 4 · the box on Tasks, **A** the row's left
slot (a promised wish's), B the picture is the box, C before the pin; 5 · a wish marked, **A** to the
«Completed» pictures (a tap unmarks), B stays, dimmed; 6 · a later Act's wish, **A** a faded «Later»
picture (a tap marks), B stays a line. Albert's choice: A in all six.

Built: `freeMark`, `freeHas`, `freeRoads` and `FREE_ORDER` in `js/acts.js` (pure, tested in
`test/acts.test.js`): what each box sets in a save's fields, the steps that are main objectives the same
mark as their wish, the cascade and the Phantom's way. Progress (`js/app-progress.js`): the road's
diamond a button (`pgFree`), What's next's number its row's box, `freeRoadHtml` (the walked roads,
`.pg-walked`), the head's line as a save's with Free mode's under it, Tasks' boxes and pictures
(`wishBox`). `App.setFreeGame` writes the fields (`js/app-saves.js`). The Map (`js/app-map.js
actShown`) opens on Free mode's Act, ringed; while nothing is marked on its road or Tasks it keeps
everything, as before (a New Game is Act 1, but most of Free mode's Map visits are guide readers, so
the Map doesn't shrink for them until they mark). The 100% tab still reads Free mode as Act 3, so no
row reads as later. The Inventory's «Start from» (`ctPreset`, `js/app-tools.js`) keeps these
fields as they are (Albert, the same day: it sets only what the Inventory shows). One string reworded: `pgHereFree` («the road is the guide» no longer held).

## Step 6o · The Linecaster's lures

Albert, 21 Dec: the Linecaster has three lures, and Reelbugs and the Map should show which one each
reelbug bites. Read again in the game (1.1.33339; `tools/extract-reelbugs.py`'s header): one lure on at a
time (LinecasterToolState), changed at a bench; the Linecaster's own bites in water, the Lava Lure only in
lava (the other two burn there, its FSM's Lava Enter) and nothing in water (Lava Lure Fails In Water); the
Lifeblood Lure only the five that ask for it (Interest Score → Locket Retry draws again). So a species bites
one lure in a water; Chask bites two, in different waters (its own in water, the Lava Lure in lava). Fourteen
waters (the kelp caves, Saltbreak Manor) bite different species by lure. What the site had wrong: the 46
plain ones said no lure, Chask's lava rows had none, a water's card mixed the shares of two lures in one
list, and a water's mark took a Lifeblood one even without that lure.

`147-lures-variants.html`, over user1.dat's real HTML: 1 · each species' lure, **A** every one in a ring
by its picture, the Linecaster Lure too (grey, T_cast_reel_lure_basic), with the game's EQUIP_BENCH_MSG_LURES
under the list, B the ring only for lava and Lifeblood, the page saying the rest; 2 · the lure on, **A**
by Reelbugs' switches (the Linecaster as the HUD draws it, tiny_tool_icon_cast_reel*) and on a Map card
whose lure isn't it, B Reelbugs only; 3 · a water's card, **A** a list per lure under its lure, B one list,
a lure on each row; 4 · the Map's switch, **A** Reelbugs a set like Tools, its caret opening one per lure,
B three small lure switches beside it. Albert's choice: A in all four.

Built: `js/reelbugs.js` `lureIn`, `luresOf`, `LURES` (`tools/gen-reelbugs.js`); `js/savefile.js` `lure`
(LinecasterToolState, -1 unknown); `js/app-reelbugs.js` rings, the page's «Bites the» for each lure, the
`rbOn` pair, `reelMarks` by lure (layers `reel-base`, `reel-lava`, `reel-lifeblood`; Chask's second best mark
`uncounted`; a water's own mark per lure, `spotOf`), `reelCard` by lure with the lure-on note; `js/app-map.js`
the three layers in the set `reelbug` (a stored `reelbug` turns into the three, silently), one mark per water
(`spotOf` in `layout`). The plain lure's ring is `--lure-base`. Strings: `lureBase` (UI_POPUP_LINECASTERLURE),
`rbBench` (EQUIP_BENCH_MSG_LURES), `rbOr`, `rbLure`, `rbLureOn`. None of Albert's saves has the Lava or the
Lifeblood Lure yet (all LinecasterToolState 0): the lure on is known from the game's code, to check with a real one.

The same day, a review of all the fishing against the game (Albert: «haz una comprobación a fondo de toda la
pesca»): the lures, the 241 odds of a species in a group, the junk, the no-bite group, the boss's group, the one-off
roll (1 to 99), the waters that take no lure and the snagged Psalm Cylinder all read as the site has them. Two
things didn't. The % was a first cast's odds, and the game makes all that didn't come 1.4 times likelier after
each draw, until the main menu: over a while 40 of the 60 move 5 points or more at their best water (Muckbaby 62
to 43) and four best waters change. Albert chose the real share: `tools/gen-reelbugs.js` plays the game's draw
(`longRun`, 500,000 draws, a fixed seed) and `chance` reads it. And the three one-offs in lava said the Lifeblood
Lure loses them, when in lava it burns before any draw.

## Step 6q · The way to a mark

`152-way-to-variants.html`, the real Map with two of Albert's saves and none: 1 · the button, **A** «Way there» in
the card's foot, B round in its head, C none, a faint thread as the card opens; 2 · the other marks, **A** only
the way's, B the map dimmed; 3 · the rides, **A** the stations on the thread, named, B dotted as the route, C listed
in the line; 4 · what's shut, **A** bright up to it and faint after, B every shut thing marked, C a count in the line;
5 · with no save, A from the nearest station, **B** it asks where you are. Albert chose B in 5, A in the rest.

Built in `js/app-map.js` (`wayOf`, `wayTo`, `drawWay`) as a focus. One thing the page didn't tell apart: a wall she
can break, or a lever on her side, is marked but doesn't dim the thread, as she goes through it now.

## Step 6r · A group's route

`153-group-route-variants.html`, the real Map with one of Albert's saves (Lost Fleas, Memory Lockets, Spool
Fragments, a Journal area, the Mossberries): 1 · a group's pin opens A with its route drawn, **B** as before, a
thread in the line draws it; 2 · **A** every stop numbered, B the next five as the route to 100%; 3 · what can't be
had yet, **A** its mark faint with no number, B off the map; 4 · the Map's thread button with nothing of the 100%
on, **A** the route of what is, B not there. Albert chose B in 1, A in the rest.

Built in `js/app-map.js` (`mapFocusWay`, `groupStops`, `groupOn`, `legendGroup`) on the route's own engine.
Found building it: a creature of a gauntlet won or of another Act isn't in its room, so it waits; and 326 stops
(the caches and the walls) took 1.8 s, so a route goes to the nearest 40 (`js/route.js` nearest).

A list of one's own (things added from their cards, one more group) was drawn the same day with the game's map
markers (`154-markers-variants.html`, not kept) and dropped by Albert: too confusing for who visits the site.
