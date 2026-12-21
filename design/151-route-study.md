# 151: a drawn route to 100%, study

Phase 1 of "Nearest first, drawn": a numbered path on the Map from Hornet's bench through what is
still missing, over the game's own room graph, the stations the save has opened, and the doors.
Studied on 21 December 2026 on all 94 of Albert's saves (the four slots, their patch copies and
every restore point), with the route worked out both in Node and live in the page. Why: the Map is
half of all screen views (Footworn, 13 to 21 December 2026), and the players at 70 to 99% are the
ones still hunting. The options page (`design/151-route-variants.html`, on two of Albert's saves),
the doors spike and the scripts that gave every figure here were working material, never
committed; Albert picked A in all four decisions (§7) and the route is built (§9).

## 0. The short version

1. **The site already has almost everything.** `js/rooms.js` walks the game's doors (`js/graph.js`,
   directed) and the save's open Bellway and Ventrica stations and the sea's rides (`walk`, `steps`,
   `path`); Progress's "Nearest first" sorts by those room counts; the Map's group pins already open a
   *focus* (only those marks, fitted, ‹ i of n ›) ordered nearest first. A route is that focus with a
   better order and a thread drawn through it.
2. **Order: greedy nearest, then Or-opt, time-boxed.** Over the 94 saves, Or-opt (moving runs of 1 to
   3 stops, never reversing, so a drop stays one way) shortens greedy's route by 5.7 to 6.5% in rooms;
   a full asymmetric 2-opt gains one more point but costs up to 0.8 s at 120 stops. Or-opt on the
   biggest route (130 stops) is 355 ms in Node, on the usual "open now" route (median 17 stops, max
   43) 11 ms or less. In the page, live: 20 to 70 ms for the stops, 2 to 36 ms for the order.
3. **Most of what is missing waits on something.** Of 5,290 missing things over the saves, 3,668
   (69%) have an unmet requirement (`js/requires.js`, the Map card's "Needs"): a wish (1,662
   requirements), a boss (1,419), an ability (1,294), an Act (1,147), an event (744), a key (643),
   an item (533). A route through them sends the player to a Wishwall reward or a locked chest they
   can't take yet. So the route goes through **what is open now**, and, for what waits, through
   **its first step**: the mark where the thing it waits on is had or done (the Wishwall, the boss,
   the key, the person), which `requires.js` already names (`to`). On the 82% save that is 5 open
   things plus 10 first steps (Songclave's Wishwall alone is the step for 6 of the 22 that wait).
4. **The doors can be drawn where they are.** `js/graph.js` has no positions, but the game's
   TransitionPoints do: a spike read all 662 scene bundles (6 minutes with UnityPy), 1,607 doors,
   1,519 of them placed on the map with `js/rooms.js mapPoint` and the scenes' sizes
   (`kb/data/game/pickups.json`). 87% of the graph's ways have a door point, and the two sides of a
   doorway land 2.1 map px apart (median; 6.4 at p90): the thread passes through the real gaps
   between rooms. Where there is no door point, the middle of the two rooms' shared edge stands in.
5. **Not every way is a walk.** Station rides (2.6% of the room-to-room steps), the sea's rides, and
   graph ways between rooms the map draws apart (the Flea Caravan carried between its stops, 4.7%
   "apart" before this was handled) are drawn as a dotted arc between two rings, never a line
   across the map.
6. **Failures seen:** the Sea of Sorrow islands with no Seaswimmer or Boatbug ride open have no way
   (4 things in 89 saves: they wait, rightly); a Wishwall's own "Needs" lists every wish on it, so
   "can I take *this* wish" has to be asked per wish (`requires.js WISHES`), not per mark; fitting the
   view to the next five stops leaves Hornet out when she is far from them.

## 1. What the site already has

| Piece | Where | What the route takes from it |
|---|---|---|
| Room graph | `js/graph.js` (tools/extract-graph.py) | 1,510 directed ways between scenes: doors, edges, drops, the lifts that ride both ways, the caravan's scenes loaded on top of another |
| Stations and the sea | `js/rooms.js` `stationsOf`, `seaRides`, `walk` | every open Bellway and Ventrica station rides to every other of its kind for one room; the Boatbug and the Seaswimmer by the save's flags |
| Where Hornet is | `js/rooms.js` `sceneIn`, `mapScene`, `restPoint` | the start: her bench (or the Seaswimmer's mooring), her point on the map |
| Room counts | `js/rooms.js` `steps`, `path` | breadth first: one room per door or ride |
| Nearest first | `js/app-progress.js` `nearFirst`, `js/app-map.js` `focusGroup` | today's order: each thing by its own distance from the bench, not a path |
| A focus | `js/app-map.js` `App.mapFocus`, `focusBar` | only the given marks, fitted, ‹ i of n ›, "Return to the map"; the first one ringed |
| What waits | `js/requires.js` MARKS, AREAS; `mapApi.needsOf` | per mark, each requirement met or not by the save, and the mark (`to`) where it's had |
| Points | `mapApi.pointOf`, `js/rooms.js mapPoint` | a mark's point; a point in a scene's own units placed as the game places it |

"Only what I can reach now" was a Map filter until 14 October 2026 (44 marks had needs then); the
requirements are far richer now (`js/requires.js`, 10k lines), so the route can lean on them.

## 2. Which stops

The stops are the 100%'s marks (the Map's `HUNDRED` layers) **that the legend shows and the Act
filter lets through** (`passes`): one switch per kind of thing already exists, so "one category"
is the legend's own switches, and "this Act" is "Up to Act N". Marks that share one save check
(`chk`: a thing in two places) are one stop with several places; the order picks the place that
costs least where it stands.

Then the requirements split them (per save, Act 3 saves in the late rows):

| Save | % | Act | Missing (legend default, up to its Act) | Open now | First steps of what waits |
|---|---|---|---|---|---|
| Restore_Points2 restoreData5 | 5 | 1 | 51 | 18 | not measured in Node |
| Restore_Points1 restoreData20 (page "mid") | 56 | 2 | 51 | 25 | 12 (page: 37 stops) |
| Restore_Points3 restoreData24 | 61 | 2 | 41 | 28 | |
| Restore_Points1 restoreData26 | 71 | 3 | 42 | 21 | |
| Restore_Points4 restoreData26 (page "late") | 82 | 3 | 27 | 5 | 10 (page: 15 stops) |
| Restore_Points1 restoreData35 | 95 | 3 | 11 | 4 | |
| Restore_Points4 restoreData33 | 99 | 3 | 7 | 2 | |

The late saves are where "open now" alone gets thin, and where the first steps matter most: of the
82% save's 22 waiting things, 6 wait on The Lost Merchant (Songclave's Wishwall), 3 on the Boatbug,
and the rest on a boss, a key or a person each. A first step is honest about what it is: going there
takes the wish or beats the boss; the reward may still be elsewhere (a wish's hunt). Its own mark
(the Wishwall, the boss) says that by its picture, and its card already lists what it is for.

Left for later, measured: precedence-aware ordering (a stop after the stop that opens it). 1,002
requirements over the saves point at another stop of the same route; the "first steps" route gets
most of the value without it, since the opened thing isn't on the route until the save says it's
open (the route is worked out again on every save sync).

## 3. Ordering

**Cost.** Rooms, as `walk` counts them: one per door, one per station ride (Bellway or Ventrica,
whatever the distance), the sea's rides the same. It is directed (`js/graph.js` keeps drops one
way), so the problem is an asymmetric open path from the bench. Respawning at the bench is not a
move the route uses: dying to travel is not a plan, and resting moves the start (the route is
worked out again from the new bench). A ride's real cost (the toll, the walk to the station) could
weigh more than a room; with rides at one room the route happily crosses the kingdom by Bellway,
which is how players move. Kept at one, as `walk` and Progress do; a weight would need 0-1-2 BFS
instead of BFS, cheap if wanted.

**Methods**, over the 94 saves and three subsets:

| Subset | Saves with stops | Stops | Or-opt vs greedy | 2-opt vs greedy | Worst time (Node): greedy, Or-opt, 2-opt |
|---|---|---|---|---|---|
| Everything missing | 92 | 1 to 130 (mean 56) | 6.5% shorter | 7.6% (82 saves ≤ 120 stops) | 55 ms, 355 ms, 805 ms |
| Up to the save's Act | 92 | 1 to 110 | 5.8% | 6.8% | 4 ms, 175 ms, 685 ms |
| Open now | 87 | 1 to 43 (median 17) | 5.7% | 5.8% | 0.4 ms, 11 ms, 26 ms |

Legs (stop to stop) on the open-now routes: median 5 rooms, p90 10, max 20; 17% are 0 (the next
thing is in the same room: Songclave's stall, a shop's shelf). The distances need one BFS per
distinct scene among the stops (106 at most), each a fraction of a millisecond.

**Recommended:** greedy nearest, then Or-opt with a 200 ms budget (it stops improving well before
that on any open-now route). It keeps the direction of every leg, re-picks each stop's place, and
needs nothing but `steps`. 2-opt's extra point isn't worth its time on a phone. In the page the
whole thing (stops, order, ways) took 20 to 100 ms on the desktop, live.

**How sensible it looks.** Read stop by stop on a dozen saves (`--detail`): things in one room come
together (the 82% save's three Underworks Tools, Songclave's four), a Bellway hop is taken when it
saves rooms, a far straggler is left to the end rather than visited first. Its weak spot is the one
any nearest-first order has: it can zigzag between two clusters when they're equally near; Or-opt
mends most of that.

## 4. Locks and requirements

`mapApi.needsOf(key)` gives each requirement of a mark with `met` by the save (its `needs` checks),
and `to`, the mark where it's had. The route uses three of its facts:

- a mark with no unmet requirement is **open**;
- an unmet requirement of kind `act` keeps its thing off the route (no step can open it);
- for any other, the `to` mark, if it can be reached now (and, for a wish, if *that wish* can be
  taken: `requires.js WISHES[quest]`, not the Wishwall's card, which lists all its wishes), is a
  **first step**, counted once however many things it opens.

What the save can't say (`check: null`) counts as met, as the card does. Area requirements
(`requires.js AREAS`) come through `needsOf` already (a card adds its area's).

## 5. Drawing it

**Where it goes.** Between two stops the route is `path(from, to)`: the scenes in order. Each step
from scene A to scene B crosses at A's door to B and B's door back to A (the doors spike: the
game's TransitionPoint positions, now `js/doors.js`, in map pixels by `mapPoint` and the scene
sizes); the two points are a couple of pixels apart on the map, the gap between the rooms. No door
point: the middle of the edge the two rooms' boxes share. Doors more than 15 px apart, or rooms
with no point and no shared edge, or a station or sea ride: the thread stops at a ring and goes on
from another, a dotted arc between. The points are joined by a Catmull-Rom curve, so the thread
sags through the rooms rather than turning in corners.

**On the screen.** The thread lives in the Map's SVG, under the marks, in map pixels, with
`vector-effect: non-scaling-stroke` so it keeps its width at any zoom. Each stop's number goes
*inside its own mark's group* (as the ring of `ringOn` does), so it follows the mark's grid shift
and the zoom without a second layout; a stop whose mark isn't drawn (past the next five in a focus)
has a small numbered knot on the thread instead, sized in pins (`--k`). The thread's ends are read
from the marks as drawn (their transform), not from the data point, so it meets them exactly.

**Across areas and Acts.** Everything is in the map's pixel space, as the marks are; areas the map
moves aside (`mapView` zones) would need the same move applied to the door points (none moved in
the two saves drawn; to check in phase 2 on all). Act 3's destroyed rooms are their own scenes in
the graph and the doors file. The open sea's islands are only on the route once a ride reaches
them (`seaRides`); before that their things wait.

**Making it real (phase 2).** `tools/extract-graph.py` already opens every TransitionPoint; it can
write each one's position (its Transform up the parents, rotation ignored, checked fine on the
spike) next to its target, into `js/graph.js` or a `js/doors.js` of its own (55 KB as map points),
regenerated by `npm run refresh` like the rest.

## 6. The test, on every save

A script (not kept) loads each of the 94 saves into the real site in headless Chrome
(port 9454, the site's own import), takes the Map's 100% marks with `needsOf`, the first-step marks
and Hornet's place; `study.js` orders them three ways. Failures and oddities found:

- **The islands.** 4 things (Saltpillo, Linecaster, Deep Pearl and the Seafarer Crest) have
  no way from any bench of 89 saves without the boat: they wait, and say why (`event: Boatbug`).
- **Teleports in the graph.** The caravan's scenes are joined both ways wherever it stands; drawn as
  a line they crossed the map. Now a ride.
- **Rooms not on the map.** 85 doors are in interiors the map doesn't draw; the thread goes to the
  room their door opens into (`roomOf`), as the marks do.
- **Wishwall cards.** Their "Needs" are every wish's: asked per wish in phase 2.
- **100% saves.** No stops: the route's button isn't there (Albert's own slot is 107%).
- **Phones.** Fitting the whole route makes it unreadable at 390 px; the next five fit well, but the
  fit should take Hornet's point too, so the first leg shows.

## 7. Decisions (the options page)

The options page (removed once built): the real Map with the 82% (Act 3) or the 56% (Act 2) save, the
route worked out live; the bar switches every option, the save, the screen (Map, Map at stop 1,
Progress) and the width (1440, 390).

1. **Look.** A ★ a silk thread: white (`--silk`, measured from the game's spool), glowing as the
   game's silk does, through the doors; numbers on the marks. B a running stitch: the same thread
   sewn in and out of the map. C numbered plates, larger, with a faint dotted way. A because it is
   Hornet's own thing, striking on the dark map, and needs no key: a thread from Hornet to the marks.
2. **Switch.** A ★ the route is a focus (the Map's own, as Progress's group pins): only its marks,
   fitted, ‹ i of n ›, "Return to the map"; on from a thread button in the Map's tools and from a
   round pin beside Progress's "Nearest first". B a switch in the legend; the whole map stays, the
   marks off the route dimmed. A reuses what players already know, keeps the map calm, and on a
   phone the focus line is the only control.
3. **How much.** A ★ the next five with their marks, the rest a faint thread with numbered knots;
   B only the next five; C all of it lit. A because five is what a session reaches, the view can fit
   them on a phone, and the faint rest still says where it goes after.
4. **Which.** A ★ what's open now and the first step of what waits; B only what's open now; C
   everything missing up to the Act shown. A because at 70 to 99% "open now" is a handful (5 on
   the 82% save) while the first steps turn the 22 that wait into 10 places to go; C sends players
   to things they can't take.

## 8. Phase 2, as planned

- `js/route.js`, pure (Node and page): stops from the marks and `needsOf`, `order` (greedy + Or-opt,
  budget), `ways` (door points, rides). Tests: on fixtures, an Or-opt never longer than greedy, every
  leg's path valid in `js/graph.js`, a drop never walked up.
- `tools/extract-graph.py`: the doors' positions; `npm run refresh` runs it already.
- `js/app-map.js`: the thread layer and the numbers in the marks; the focus with the route's order;
  the fit taking Hornet's point; the button in the tools; `js/app-progress.js`: the pin beside
  "Nearest first".
- Strings through `/game-text` (the game's `CTRL_NEXT` for "Next" is there already); a Footworn
  event `route` mirrored in the sibling if it gets one; `docs/guide.md`.

## 9. Built (21 December 2026, feat/route-100)

As §8, with what the sweep over the real page changed:

- **Doors.** `tools/extract-graph.py` writes `js/doors.js` with `js/graph.js` (the `graph` step of
  `npm run refresh`): 1,510 of 1,607 TransitionPoints on the map, 1,319 ways. A point well past its
  own room (10 px) is dropped: the sea's scenes and Bay_Fort_07's floor of trapdoors have triggers
  hundreds of pixels off. Read from patch 1.1.33404 (the installed game); `js/graph.js` came out the
  same, and the points match the spike's to 0.1 px.
- **Where the map and the scenes disagree.** Abyss_09, the long shaft, has its door to Dock_06_Church
  at its top while the map draws the church by its foot: when a doorway's two sides are far apart and
  one is drawn inside the other's room, the thread crosses there. A door of one side only that lies
  further from where the thread is than the room it's walked through is wide (the caravan's spa, a
  scene the map has no room for) is a ride. Before these, 25 saves had a straight piece of 400 to
  1,627 px across the map; after, the longest is 339 px, inside Sharpshoal Reef's open water.
- **Hornet nowhere on the Map.** Four Act 3 restore points wake her in Tut_05, which the map doesn't
  draw (no bench point either): the route starts at the first stop and frames the next five.
- **The buttons' cost.** Working the route out on every drawing of the Map to hide its button when it
  has no stop cost 60 ms on a desktop and 180 to 270 on a phone (`npm run perf -- map`, the 13% save).
  The buttons show with anything of the 100% the switches show; the route is worked out at the click
  (once per game, switches and Act), and with everything waiting it's a plain focus on what's left.
  The Map's open and layer switches are now within 6 to 15 ms (desktop) and 20 to 36 ms (phone) of
  before.
- **First steps per wish.** A wish's Wishwall or giver is a stop only once the wish can be taken
  (`js/requires.js` WISHES met by the save's flags, the wishes it waits for done, not shut for this
  game); a taken wish's stop is its errand (what it asks for), else whoever takes it back.

**The sweep** (headless Chrome, port 9454, the 94 saves through the site's own import, the route
opened from the Map's button): 92 routes (the two 107% saves have no button), no page or console
error, no duplicate stop, no leg without a way, Hornet in the framed view every time she's drawn, five
numbered marks on every route of five or more. Stops: 1 to 73, median 25; waiting: 1 to 78, median
21. Stops, order and ways together: median 57 ms, worst 133 ms (59 + 66 + 8, 73 stops).

