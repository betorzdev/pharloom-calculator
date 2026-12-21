#!/usr/bin/env node
/* tools/gen-reelbugs.js: generates js/reelbugs.js, Sea of Sorrow's fishing: the sixty reelbugs and the
   waters that hold them (npm run data runs it after tools/gen-requires.js). Offline: it reads
   kb/data/game/reelbugs.json (tools/extract-reelbugs.py, whose header says how the game catches), the
   dump's names, and where a point of a scene is on the Map (tools/map-point.js, the one rule; its
   scenes' sizes from kb/data/game/pickups.json, what the Map draws from map-drawn.json).
   A water with no reelbug in what bites (only junk, rosaries) is left out, but for the one thing it
   may give once (ONCE, below): that one has a place whatever else bites. The waters of one room
   that hold the same are one, where the Map draws most of it. Each is on its own surface, in the
   open (waterAt); one that can't be stops the run, unless it's named by hand with its reason (AS,
   TOP, OPEN, AT, DRY), and so does one that waits for something WAITS doesn't say. A species that no room of the Map holds stops the run, and so does a ReelbugRegion that
   PLACE doesn't name. */
'use strict';
const fs = require('fs');
const path = require('path');
const { write } = require('./emit.js');
const { names } = require('./names.js');
require('../js/map.js');
require('../js/graph.js');
const R = require('../js/rooms.js');
const CO = require('../js/collectibles.js');

const OUT = path.join(__dirname, '..', 'js', 'reelbugs.js');
const GAME = path.join(__dirname, '..', 'kb', 'data', 'game');
const RB = JSON.parse(fs.readFileSync(path.join(GAME, 'reelbugs.json'), 'utf8'));
const { sizes: SIZES, patch: PATCH } = JSON.parse(fs.readFileSync(path.join(GAME, 'pickups.json'), 'utf8'));
const P = require('./map-point.js')(SIZES, PATCH);
function fail(msg) { throw new Error('gen-reelbugs: ' + msg); }

/* Where each of the game's regions is, by the game's own name for the place (a text key): the region
   has a hint, never a name. The two Plasmified ones are their neighbour's waters with the Lifeblood
   Lure (same hint, one line more), so they share its place. Read against the rooms each one's
   species are in (12-Dec-2026). */
const PLACE = {
  Undersea: 'UNDERSEA', Gamorga: 'BAY_LOCATION_BLUEISLAND', 'Kelp Caves': 'BAY_DEEPCAVE', 'Kelp Caves Plasmified': 'BAY_DEEPCAVE',
  'Deep Cave': 'BAY_DEEPCAVE', 'Deep Cave Plasmified': 'BAY_DEEPCAVE',
  Moss: 'MOSSCAVE_MAIN', Marrow: 'PATH_OF_BONE', Docks: 'DOCKS', 'Far Fields': 'WILDS', 'Sprintmaster Cave': 'WILDS', Greymoor: 'GREYMOOR', Wisp: 'WISP',
  Shellwood: 'SHELLWOOD_MAIN', Weave: 'WEAVER_SHRINE', Citadel: 'CITY_OF_SONG', Understore: 'UNDERSTORE', Slab: 'THE_SLAB', Peak: 'PEAK',
  'Sinners Road': 'DUSTPENS', Swamp: 'SHADOW_MAIN', Aqueduct: 'AQUEDUCT', 'White Lake': 'AQUEDUCT', Verdania: 'GROVE_SUPER+GROVE_MAIN+GROVE_SUB',
};
/* The Map's areas each place takes in (js/collectibles.js AREAS): of two waters as likely, a
   species' best is the one in its own place (watersOf, below). Undersea is the sea all round the
   islands, no area of its own. */
const AREAS = { UNDERSEA: [], MOSSCAVE_MAIN: ['MOSSCAVE', 'MOSSTOWN'], PATH_OF_BONE: ['BONEFOREST'], SHELLWOOD_MAIN: ['SHELLWOOD'], WEAVER_SHRINE: ['WEAVE_PRIME'],
  CITY_OF_SONG: ['HANG', 'HALLS'], THE_SLAB: ['SLAB'], PEAK: ['MOUNTAIN'], SHADOW_MAIN: ['SHADOW'], AQUEDUCT: ['AQUEDUCTS'],
  'GROVE_SUPER+GROVE_MAIN+GROVE_SUB': ['GROVE'] };   // the rest carry their area's own key
const LURE = { '-1': '', 2: 'lifeblood' };   // Reelbug.requiredLureType; lava asks for none: the water does (a kind)

/* A water's place on the Map. Its surface is the game's box (the middle of its top and how wide),
   often far wider than its scene (a sea's, 5252 wide) or than the pool it fills. Cut to the scene,
   its stretches in the open (kb/data/game/reelbugs.json open: free over it and out of the terrain)
   are cut again to where the Map draws the room open (map-point.js drawn) a couple of units over the
   surface, and at the surface too where it can (two pixels of grace): the Map draws a pool with a
   wavy floor, and the box often runs on under the ground beside it (Bay_Cave_10). With nothing
   SLIVER wide so, over it alone (a drawing that sits a little high, Shellwood_01); with nothing
   still, the open ones as they are (Slab_12's pit, which it doesn't draw). Of those at least half as
   wide as the widest, the one nearest the
   middle of the surface in the scene; in it, the point nearest that middle, a quarter of it in from
   its ends at least. The Map draws some surfaces a little off: a point outside its drawing goes to the
   nearest drawn one of its room, no more than NEAR pixels away.
   → { p: [x, y] (the map's pixels), w (how wide that stretch is, in units) }, or { why } */
const STEP = 0.5, SLIVER = 8, OVER = [1.5, 2.5, 4], NEAR = 12;
function waterAt(scene, src) {
  const w = { ...src, open: OPEN[scene] || src.open };
  const size = SIZES[P.hostOf(scene)];
  if (!size || P.interior(scene)) return { why: 'no room of its own' };
  const at = (src.when && TOP[scene]) || AS[scene], box = at && P.ROOM_OF.get(at.toLowerCase()), as = at || scene;   // AS, TOP: the same scene, on that drawing
  const to = (x, y) => { if (!box) return P.toRoom(scene, x, y); const p = R.mapPoint(at, x, y, size[0], size[1]); return [p.x, p.y]; };
  const x0 = Math.max(0, w.x - w.w / 2), x1 = Math.min(size[0], w.x + w.w / 2), mid = (x0 + x1) / 2;
  if (!(x1 > x0) || w.y < 0 || w.y > size[1]) return { why: `outside its scene (${size})` };
  if (!to(mid, w.y) || P.drawn(as, 0, 0) == null) return { why: 'the Map draws nothing of it' };
  if (!w.open.length) return { why: 'under the terrain' };
  const at0 = (x) => { const p = to(x, w.y); return [0, 1, 2].some((d) => P.drawn(as, p[0], p[1] - d)); };
  const over = (x) => OVER.some((h) => P.drawn(as, ...to(x, Math.min(w.y + h, size[1]))));
  const cut = (open) => {
    const runs = [];
    for (const [a, b] of w.open) {
      const n = Math.max(1, Math.round((b - a) / STEP));
      for (let i = 0, from = null, last = null; i <= n + 1; i++) {
        const x = a + (b - a) * i / n;
        if (i <= n && open(x)) { if (from == null) from = x; last = x; } else if (from != null) { runs.push([from, last]); from = null; }
      }
    }
    return runs;
  };
  const wide = (xs) => Math.max(0, ...xs.map(([a, b]) => b - a));
  const most = Math.min(SLIVER, wide(w.open));
  const runs = [cut((x) => at0(x) && over(x)), cut(over), w.open].find((xs) => xs.length && wide(xs) >= most) || w.open;
  const best = runs.filter(([a, b]) => b - a >= wide(runs) / 2).map(([a, b]) => ({ w: b - a, x: Math.min(Math.max(mid, a + (b - a) / 4), b - (b - a) / 4) }))
    .sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid) || b.w - a.w)[0];
  const p = nearest(as, to(best.x, w.y));
  return p ? { p, w: Math.round(best.w), x: best.x } : { why: `over ${NEAR} px off what the Map draws` };
}
// The nearest point the Map draws of the room, no more than NEAR pixels away: p itself if it does.
function nearest(scene, p) {
  if (P.drawn(scene, ...p)) return p;
  let best = null;
  for (let dy = -NEAR; dy <= NEAR; dy++) for (let dx = -NEAR; dx <= NEAR; dx++) {
    const d = Math.hypot(dx, dy);
    if (d <= NEAR && (!best || d < best.d) && P.drawn(scene, p[0] + dx, p[1] + dy)) best = { d, p: [p[0] + dx, p[1] + dy] };
  }
  return best && best.p;
}
/* By hand, read one by one in the scenes and on the Map's drawing (12-Dec-2026).
   AS: a scene the Map draws under another name, in the same place and at the same scale:
   the Cauldron, whose own room is a point (its parts carry its box; the lava is its bottom one's). */
const AS = { Under_13: 'Under_13_bot' };
/* TOP: the same for a water that waits (WAITS) alone, and the scene it's written under: the climb out of
   the Abyss, whose upper end the Map draws apart, in the Deep Docks, under the church it leads to. */
const TOP = { Abyss_09: 'Abyss_09_top' };
/* OPEN: where a surface is open against what its terrain says: the Lifeblood pool under the Bay, with
   a box over it from wall to wall (the Map draws the pool there, waves and all); and the gauntlet's shaft,
   whose floor (explode_wall) its first blow breaks for good. */
const OPEN = { Bay_Cave_10: [[17, 48]], Bone_East_LavaChallenge: [[13, 17]] };
/* AT: a room the Map draws nothing of, where the game itself puts every point of it at one
   (GameMap.GetMapPosition; its room's point); and the two at a door (map-point.js doorAt): the Far
   Fields' gauntlet over rising lava, in Bone_East_14b, and the Craw Lake's second room, behind its
   first, in Greymoor_15b, as the Crawbell's mark. */
const AT = { Bone_East_LavaChallenge: 'Bone_East_LavaChallenge', Peak_06: 'room', Sprintmaster_Cave: 'room', Room_CrowCourt_02: 'Room_CrowCourt_02' };
/* WAITS: what the game asks before a water is there (kb/data/game/reelbugs.json when), as the site says it: a wish
   or a gauntlet of the Map's, and the first Act it can be. The lava the climb out of the Abyss leaves by its exit
   (nothing opens the church's floor from above before it), and the one the gauntlet leaves at its entrance. */
const WAITS = {
  completedAbyssAscent: { act: 3, wish: 'Black Thread Pt3 Escape' },
  completedLavaChallenge: { act: 2, gaunt: 'far-fields-1' },
};
/* DRY: sources no lure reaches, every one of that scene's of that kind that waits for nothing. Checked again one by
   one on 13-Dec-2026: nothing in their scenes moves them, switches them or opens the ground over them. */
const DRY = {
  'Abyss_03|lava': 'under the floor',
  'Abyss_09|lava': "the shaft out of the Abyss, up to 905 of its 1023: under the lava that rises behind Hornet and stays by the exit (that one waits, and is there)",
  'Clover_01|water': 'under the floor: only in the memory is it open (Clover_01b, where nothing caught is kept)',
  'Dock_03d|lava': 'under the floor, beside the shaft down',
  'Dock_05|lava': 'far to the right of the scene (107 to 175, of a room 30 wide), with nothing around it',
  'Dock_08|lava': 'under the floor',
  'Dock_09|lava': "under the floor: two stretches of it open in the Foremen's last phase, and close for good after it",
  'Weave_08|lava': 'under the floor',
};
/* Of those, the ones open in the file, and drawn by the Map since the shaft goes between its ends
   (map-point.js ENDS): covered by something else, so dry wherever they're drawn. */
const SUNK = new Set(['Abyss_09|lava']);
/* OFF: waters with no room on the Map, and the game's name for the place if one can go and fish there:
   Reelers' Raft, the Boatbug's stop. The others: the open sea of the Boatbug's game of catching Flinn, where
   no Tool can be used (its Game Control sets ToolsActiveStates.Disabled), and the last shore of Hatchery Rock,
   with no way back once Hornet leaves it. No species lives in these alone. */
const OFF = { Bay_Raft: 'BAY_LOCATION_RAFT', Bay_Open_Sea: '', Bay_Treasure_Island: '' };
function handAt(scene) {
  const to = AT[scene], room = R.roomOf(scene);
  return !to ? null : to === 'room' ? [room.x, room.y] : P.toMap(to, 0, 0);
}

const slug = (asset) => asset.toLowerCase().replace('reelbug ', '').replace(/[^a-z0-9]+/g, '-');

/* How much of what bites in a group is each catch, fishing a while: the game's own draw
   (ReelbugGroup.GetReelbug, tools/extract-reelbugs.py's header) played DRAWS times. Each draw picks by
   weight, what asks for another lure than `lure` weighing 0; then everything but what came weighs 1.4
   times more and what came goes back to its own, until the game goes back to the main menu (the only
   ResetProbabilities). With the Lifeblood Lure (2) what doesn't ask for it is drawn, thrown away and drawn
   again (Locket Retry), so it moves the weights but never bites. The first cast's odds (a weight over the
   sum) are far from it: what bites often loses to the 1.4 (Muckbaby 62% of a first cast, 43% of the bites).
   A fixed seed, so the same data give the same file. `asks`: the lure each entry asks for (-1 none). */
const DRAWS = 500000;
function longRun(what, asks, lure) {
  let seed = 0x5eed;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const keys = Object.keys(what), own = keys.map((k) => what[k]), w = [...own], ask = keys.map((k) => asks(k));
  const bites = keys.map(() => 0);
  for (let n = 0, tries = 0; n < DRAWS; ) {
    if (++tries > DRAWS * 100) return null;   // nothing here bites this lure
    let sum = 0;
    for (let i = 0; i < keys.length; i++) if (ask[i] < 0 || ask[i] === lure) sum += w[i];
    if (!sum) return null;
    let x = rnd() * sum, at = 0;
    for (; at < keys.length - 1; at++) { if (ask[at] >= 0 && ask[at] !== lure) continue; if (x < w[at]) break; x -= w[at]; }
    while (ask[at] >= 0 && ask[at] !== lure) at--;   // a float's last crumb: the last that weighs
    for (let i = 0; i < keys.length; i++) w[i] = i === at ? own[i] : w[i] * 1.4;
    if (lure === 2 && ask[at] !== 2) continue;
    bites[at]++; n++;
  }
  return Object.fromEntries(keys.map((k, i) => [k, bites[i] / DRAWS]));
}
const toolOf = (save) => Object.keys(CO.TOOLS).find((id) => CO.TOOLS[id].includes(save)) || fail(`a Tool js/collectibles.js doesn't know: ${save}`);

(async () => {
  const { text } = await names();
  const say = (k) => { const x = text(k); return { ...x, es: x.es.replace(/\s+/g, ' '), en: x.en.replace(/\s+/g, ' ') }; };
  const id = new Map(RB.species.map((s) => [s.asset, slug(s.asset)]));
  if (new Set(id.values()).size !== RB.species.length) fail('two species with one id');

  const thing = new Map(Object.entries(RB.things).map(([k, x]) => [k, say(x.name).en.toLowerCase().replace(/[^a-z0-9]+/g, '-')]));

  /* The groups: what each species weighs, and the rest (junk, rosaries) together; and `share`, of the
     bites fishing a while, each species' and each thing's (longRun), the Lifeblood ones' with that lure on
     and the rest with the Linecaster's own or the Lava Lure (the same: no catch asks for the Lava Lure). */
  const asks = (k) => { const sp = RB.species.find((x) => x.asset === k); return sp ? sp.lure : -1; };
  const groups = {};
  for (const [g, what] of Object.entries(RB.groups)) {
    const bugs = {};
    let rest = 0;
    for (const [k, w] of Object.entries(what)) { if (id.has(k)) { if (w > 0) bugs[id.get(k)] = w; } else rest += w; }
    const loot = Object.fromEntries(Object.entries(what).filter(([k]) => RB.things[k]).map(([k, w]) => [thing.get(k), w]));
    if (!Object.keys(bugs).length) { if (Object.keys(loot).length) fail(`${g} gives ${Object.keys(loot).join()} and no reelbug: its waters aren't in WATERS`); continue; }
    const plain = longRun(what, asks, 0), blue = Object.keys(what).some((k) => asks(k) === 2) ? longRun(what, asks, 2) : null;
    const share = {};
    for (const [k, w] of Object.entries(what)) {
      const to = id.get(k) || thing.get(k), p = to && w > 0 && (asks(k) === 2 ? blue : plain);
      if (p && p[k]) share[to] = Math.round(p[k] * 1000) / 1000;
    }
    groups[slug(g)] = { bugs, rest: Math.round(rest * 100) / 100, ...(Object.keys(loot).length && { loot }), share };
  }
  // What isn't a reelbug and is kept as an item, the dearest first of each currency; and the waters that give one once.
  const catches = Object.entries(RB.things).map(([k, x]) => ({ id: thing.get(k), name: say(x.name), gives: x.gives[0], n: x.gives[1] }))
    .sort((a, b) => (a.gives < b.gives ? -1 : a.gives > b.gives ? 1 : b.n - a.n));
  const once = [];
  for (const [scene, list] of Object.entries(RB.waters)) for (const w of list) {
    if (!w.once) continue;
    const [what, c, object] = w.once, at = waterAt(scene, w);
    if (!at.p) fail(`${scene}: ${what}, had once, has no place on the Map: ${at.why}`);
    if (w.act || w.when) fail(`${scene}: ${what}, had once, waits for something: say it before placing it`);
    once.push([scene, Math.round(at.p[0] * 10) / 10, Math.round(at.p[1] * 10) / 10, w.kind, slug(w.group), thing.get(what), c, object]);
  }

  const waters = [], off = [], away = [], lost = [], used = new Set(), count = new Map();
  for (const [scene, list] of Object.entries(RB.waters)) {
    const by = new Map();
    for (const w of list) {
      const g = slug(w.group);
      if (!groups[g]) continue;
      const k = JSON.stringify([w.kind === 'lava' ? 'lava' : 'water', g, w.when || 0]);
      by.set(k, [...(by.get(k) || []), w]);
    }
    for (const [k, ws] of by) {
      const [kind, g, when] = JSON.parse(k);
      const room = R.roomOf(scene);
      if (!room) { if (!(scene in OFF)) fail(`${scene} has a water and no room on the Map: say it in OFF`); off.push(scene); if (OFF[scene]) away.push({ name: say(OFF[scene]), group: g }); continue; }
      const wait = when && when.map(([f, v]) => (v === true && WAITS[f]) || null);
      const dry = `${scene}|${kind}${wait && wait[0] ? '|waits' : ''}`;
      if (SUNK.has(dry) && DRY[dry]) { used.add(dry); continue; }
      const at = ws.map((w) => waterAt(scene, w)).filter((x) => x.p).sort((a, b) => b.w - a.w)[0], p = at ? at.p : handAt(scene);
      if (at && (AT[scene] || DRY[dry])) fail(`${scene} has a ${kind} in the open now: read AT and DRY again`);
      if (!p) { if (DRY[dry]) used.add(dry); else lost.push(`${scene} ${kind} ${g}: ${ws.map((w) => `${w.x},${w.y} w${w.w}: ${waterAt(scene, w).why}`).join('; ')}`); continue; }
      if (!at) used.add(scene);
      if (AS[scene] || OPEN[scene] || (when && TOP[scene])) used.add(scene);
      const r1 = (v) => Math.round(v * 10) / 10;
      waters.push([(when && TOP[scene]) || scene, r1(p[0]), r1(p[1]), kind, g, at ? at.w : Math.round(Math.max(...ws.map((w) => (OPEN[scene] || w.open).reduce((n, [a, b]) => Math.max(n, b - a), 0)))), when ? (wait.length === 1 && wait[0]) || true : ws.every((x) => x.act)]);   // the last: something has to hold for it, said or not
      for (const b of Object.keys(groups[g].bugs)) count.set(b, (count.get(b) || new Set()).add(room.scene));
    }
  }
  if (lost.length) fail('waters with no place on the Map (waterAt): read them and say them in AS, OPEN, AT or DRY:\n  ' + lost.join('\n  '));
  const idle = [AS, TOP, OPEN, AT, DRY].flatMap(Object.keys).filter((k) => !used.has(k));
  if (idle.length) fail(`named by hand for nothing: ${idle.join(', ')}`);
  // One of a room's that hold the same: its own scene's, with nothing to ask (a festival's copy of the lake, the Phantom's two waters).
  const seen = new Set();
  waters.sort((a, b) => !!a[6] - !!b[6] || (R.roomOf(b[0]).scene === b[0]) - (R.roomOf(a[0]).scene === a[0]) || b[5] - a[5] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  for (let i = 0; i < waters.length; i++) {
    const w = waters[i], k = [R.roomOf(w[0]).scene, w[3], w[4]].join('|');
    if (seen.has(k)) waters.splice(i--, 1); else seen.add(k);
    if (waters[i] !== w) continue;
    const wait = w.pop();
    if (wait === true) fail(`${w[0]}: its water waits for something (kb/data/game/reelbugs.json when, act): say it in WAITS, for its card, before placing it`);
    if (wait) w.push(wait);
  }
  const none = RB.species.filter((s) => !count.has(id.get(s.asset)));
  if (none.length) fail(`in no room of the Map: ${none.map((s) => s.asset).join(', ')}`);

  const bugs = RB.species.map((s) => {
    if (!PLACE[s.region]) fail(`a region without its place: ${s.region}`);
    if (!(s.lure in LURE)) fail(`${s.asset} asks for lure ${s.lure}`);
    if (![1, 2, 3].includes(s.difficulty)) fail(`${s.asset}: difficulty ${s.difficulty}`);
    return { id: id.get(s.asset), save: s.asset, name: say(s.name), desc: say(s.desc), place: PLACE[s.region], hint: RB.regions[s.region].hint,
      ...(LURE[s.lure] && { lure: LURE[s.lure] }), hard: s.difficulty,
      ...(s.likes.length && { likes: s.likes.map(toolOf) }), ...(s.dislikes.length && { dislikes: s.dislikes.map(toolOf) }) };
  });
  const spots = [...new Set(bugs.map((b) => b.place))];
  const places = Object.fromEntries(spots.map((k) => {
    const areas = AREAS[k] || [k], odd = areas.find((a) => !CO.AREAS[a]);
    if (odd) fail(`${k}: not an area of the Map: ${odd}`);
    return [k, { ...say(k), areas }];
  }));
  const hints = Object.fromEntries([...new Set(bugs.map((b) => b.hint))].map((k) => [k, say(k)]));
  const hues = Object.fromEntries(Object.values(RB.regions).filter((r) => hints[r.hint]).map((r) => [r.hint, r.hue]));

  const size = write(OUT, `js/reelbugs.js: Sea of Sorrow's fishing (patch ${RB.patch}): the reelbugs the Linecaster catches and
   the waters that hold them. GENERATED by tools/gen-reelbugs.js from the game's own files (npm run
   data); how the game draws one is in tools/extract-reelbugs.py's header.
     BUGS     the sixty, in the game's order: { id, save (its name in the save), name, desc, place
              (a PLACES key), hint (a HINTS key, what the game says of where it is), lure?
              ('lifeblood': it bites the Lifeblood Lure alone), hard (1 easy, 2, 3: the time to
              strike and the pulls it takes), likes?, dislikes? (Tools: sooner or later to bite) }
     PLACES   the places' names, and the areas of the Map in each; HINTS the hints' texts; HUES a hint's
              colour, its empty ring's on Scratch's board, which has the sixty in BUGS' order, four to a row
     WATERS   [scene, x, y, kind, group, w, waits?]: x, y in the map's pixels, on its surface, in the open
              (the generator's waterAt), kind 'water' or 'lava' (the Lava Lure's), w how wide that
              stretch of it is, in the scene's units; waits, what comes first: { act (the first it can
              be in), wish (its quest) or gaunt (a js/gauntlets.js id) }. Only the rooms of the Map
     OFF      waters on no room of the Map, but a place to go: { name, group }
     GROUPS   id → { bugs: { id: weight }, rest: the weight of junk and rosaries, loot?: { a CATCHES id:
              its weight, in rest too }, share: { a species or CATCHES id: its share of the bites fishing a
              while, with the lure it asks for (longRun in tools/gen-reelbugs.js) } }
     CATCHES  what isn't a reelbug and is kept: { id (its picture, assets/icons/items), name, gives
              ('rosaries' or 'shards'), n (how many, used) }
     ONCE     what a water gives once: [scene, x, y, kind, group, what (a CATCHES id), its chance in 100 of
              each bite, rolled before the rest, the save's ID of it (sceneData.persistentBools, with the
              scene: true once it has bitten, caught or lost)]
     GIFTS    Saltservant Scratch's rewards: how many species delivered give each
     chance(id, group)  how much of what bites there a species, or a thing of CATCHES, is, fishing a while
                        with the lure it asks for (0 to 1: its share); what a water gives once has its own
                        chance, in ONCE
     lureOf(id)         the lure it takes: 'lifeblood', 'lava' (it lives in lava alone) or 'base'
     lureIn(id, kind)   the lure it bites in a water of that kind ('water', 'lava'); luresOf(id) every one it
                        bites somewhere, in LURES' order ('base' the Linecaster's own, 'lava', 'lifeblood')
     watersOf(id, { lava, open, away })  its waters, the best first: [{ i (in WATERS), scene, x, y, kind,
                        group, waits, chance, area }]. Lava waits for the Lava Lure (lava: the game has it)
                        while there's water to be had, and one that waits for something (open(waits): the
                        game has it) goes after the rest; then the likeliest, its own place's, the fewest
                        rooms away (away(scene), with a save), and the widest`, 'reelbugs', [
    ['BUGS', bugs], ['PLACES', places], ['HINTS', hints], ['HUES', hues], ['GROUPS', groups], ['WATERS', waters], ['CATCHES', catches], ['ONCE', once], ['OFF', away], ['GIFTS', gifts()]]);
  addCode();
  const rooms = new Set(waters.map((w) => R.roomOf(w[0]).scene));
  console.log(`js/reelbugs.js: ${bugs.length} reelbugs, ${waters.length} waters in ${rooms.size} rooms, ${Math.round(size / 1024)} KB; off the map: ${[...new Set(off)].join(', ')}`);
})().catch((e) => { console.error(e.message || e); process.exit(1); });

/* What Scratch gives, from js/spots.js EXTRAS (its how, kind 'reelbugs', read in Bay_Mansion_Interior's
   FSMs by tools/gen-spots.js SEA_EXTRAS), and the two it doesn't: Reeler's Rite's Memory Locket, at 12. */
function gifts() {
  const SP = require('../js/spots.js');
  const out = [{ n: 12, quest: 'Bay Linecaster' }];
  SP.EXTRAS.forEach((x) => { const h = x[5] && x[5].how; if (h && h.kind === 'reelbugs') out.push({ n: h.n, check: x[2] }); });
  out.sort((a, b) => a.n - b.n);
  if (out.map((g) => g.n).join() !== '12,22,36,60') fail(`Scratch's rewards at ${out.map((g) => g.n).join()}: read them again`);
  return out;
}

/* The two functions, beside the data: pure, no state. */
function addCode() {
  const src = fs.readFileSync(OUT, 'utf8');
  const code = `
  const BY_ID = new Map(BUGS.map((b) => [b.id, b]));
  /* How much of what bites there it is, fishing a while with the lure it asks for: the game's draw played
     over and over (tools/gen-reelbugs.js longRun), not a first cast's odds. */
  const chance = (id, group) => ((GROUPS[group] || {}).share || {})[id] || 0;
  const lureOf = (id) => (BY_ID.get(id).lure ? 'lifeblood' : WATERS.every((w) => w[3] === 'lava' || !chance(id, w[4])) ? 'lava' : 'base');
  /* The lure a species bites in a water of this kind (tools/extract-reelbugs.py: one lure in a water):
     the Lifeblood Lure for the five that ask for it, else the Lava Lure in lava and the Linecaster's own in water. */
  const lureIn = (id, kind) => (BY_ID.get(id).lure ? 'lifeblood' : kind === 'lava' ? 'lava' : 'base');
  // Every lure it bites somewhere, in LURES' order: one, but for Chask (water and lava).
  const LURES = ['base', 'lava', 'lifeblood'];
  const luresOf = (id) => LURES.filter((k) => WATERS.some((w) => chance(id, w[4]) && lureIn(id, w[3]) === k));
  function watersOf(id, { lava = false, open = () => false, away = () => 0 } = {}) {
    const home = PLACES[BY_ID.get(id).place].areas;
    const xs = WATERS.map(([scene, x, y, kind, group, w, waits], i) => ({ i, scene, x, y, kind, group, w, waits, chance: chance(id, group), area: SS.rooms.areaOf(scene) })).filter((w) => w.chance > 0);
    const dry = !lava && xs.some((w) => w.kind === 'water'), ok = (w) => !dry || w.kind === 'water';
    const rank = new Map(xs.map((w) => [w, [ok(w) ? 0 : 1, !w.waits || open(w.waits) ? 0 : 1, -Math.round(w.chance * 100), home.includes(w.area) ? 0 : 1, away(w.scene) ?? Infinity, -w.w]]));
    return xs.sort((a, b) => { const p = rank.get(a), q = rank.get(b), n = p.findIndex((x, k) => x !== q[k]); return n < 0 ? 0 : p[n] - q[n]; });
  }
`;
  fs.writeFileSync(OUT, src.replace('\n  SS.reelbugs = {', `${code}\n  SS.reelbugs = {`).replace('GIFTS };', 'GIFTS, BY_ID, LURES, chance, lureOf, lureIn, luresOf, watersOf };'));
}
