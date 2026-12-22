/* js/rooms.js — where a scene is on the map (js/map.js): the point to draw it at. Pure.
   A scene the game's map draws is its room's middle, and a point in it goes where the game puts
   it (mapPoint). Some aren't drawn (an interior, a bench's own
   small room: Belltown_Room_pinsmith, Cog_Bench): the scene named without its last part is tried
   next (Belltown_Room_pinsmith → Belltown_Room → Belltown), down to the area's own name; without
   any, null (the site doesn't place it rather than place it wrong). An interior with another name,
   or whose name isn't where it is, goes where its door is (ENTRANCE: the room its door leads to,
   read from the scene's own doors, their targetScene, in the game's files on 28-Sep-2026; Yarnaby's
   house, Belltown_Room_doctor, is entered from Wisp_03 at the top of Greymoor, not in Bellhart:
   kb/data/game/entrances.json, «Yarnaby of Greymoor», QUEST_DOCTOR_CURSE_CURE_LOC). Where Hornet is for a save: on the ground
   where the game wakes her (restPoint, js/spots.js SEATS), and a bench's mark on that same ground
   (benchSeat). And how to get from one room to another:
   js/graph.js's doors, and the stations a save has opened (walk, steps, path). */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const M = SS.map || require('./map.js');
  const G = SS.graph || require('./graph.js');

  const ENTRANCE = {
    Bellway_01: 'Bonetown', Bone_East_LavaChallenge: 'Bone_East_14b', Room_CrowCourt: 'Greymoor_15b', Room_CrowCourt_02: 'Greymoor_15b',
    Memory_Ant_Queen: 'Ant_Queen', Memory_Coral_Tower: 'Coral_Tower_01', Room_Witch: 'Shellwood_Witch',
    Cradle_Destroyed_Challenge_Bench: 'Cradle_Destroyed_Challenge_02', Belltown_Room_doctor: 'Wisp_03',
  };

  /* Scene names by their lower case too: a scene nobody enters by a door (a boss's arena, a memory)
     keeps the bundle's lower-case name in js/graph.js and js/journal-rooms.js, as Unity doesn't care. */
  const LOWER = new Map(Object.keys(M.ROOMS).map((k) => [k.toLowerCase(), k]));
  const ENTRANCE_LOWER = new Map(Object.entries(ENTRANCE).map(([k, v]) => [k.toLowerCase(), v]));
  function roomOf(scene) {
    if (typeof scene !== 'string' || !scene) return null;
    const door = ENTRANCE[scene] || ENTRANCE_LOWER.get(scene.toLowerCase());
    if (door) { const r = roomOf(door); return r && { ...r, exact: false }; }
    let s = scene;
    for (;;) {
      const key = M.ROOMS[s] ? s : LOWER.get(s.toLowerCase());
      const r = key && M.ROOMS[key];
      if (r) return { scene: key, x: r[0] + r[2] / 2, y: r[1] + r[3] / 2, area: r[4], exact: s === scene };
      const cut = s.lastIndexOf('_');
      if (cut <= 0) return null;
      s = s.slice(0, cut);
    }
  }

  /* A point of a scene on the map, as the game places Hornet's compass and her cocoon
     (GameMap.GetMapPosition; tools/extract-map.py bounds_box has the rest): its room's box is the
     game's own (ROOMS), and the point goes x / width across it and y / height up, the scene's size
     being its tilemap's (kb/data/game/pickups.json sizes, a save's HeroDeathSceneSize). The room
     has to be the scene's own, by its name, as the game looks it up: none (an interior, a scene
     the map doesn't draw) gives null, and so does a room that is a point (the game puts every
     point of it there, where the Map puts its room anyway). → { x, y } in the map's pixels. */
  function mapPoint(scene, x, y, w, h) {
    if (typeof scene !== 'string' || ![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null;
    const key = M.ROOMS[scene] ? scene : LOWER.get(scene.toLowerCase());
    const r = key && M.ROOMS[key];
    if (!r || !r[2] || !r[3]) return null;
    return { x: r[0] + (x / w) * r[2], y: r[1] + (1 - y / h) * r[3] };
  }

  /* The scene a piece is in, from its condition (js/collectibles.js): a floor flag's scene, the
     first one among alternatives, or a flea's, which the game names after its room
     (SavedFlea_Bone_East_10_Church). A piece a wish or a shop gives has none. */
  function sceneOf(c) {
    if (!Array.isArray(c)) return null;
    if (c[0] === 'bool' || c[0] === 'int' || c[0] === 'geo') return c[1];
    if (c[0] === 'flag' && /^SavedFlea_/.test(c[1])) return c[1].slice(10);
    if (c[0] === 'any') for (const x of c.slice(1)) { const s = sceneOf(x); if (s) return s; }
    return null;
  }

  /* ── Getting around: js/graph.js, the game's doors ──────────────────────
     A scene as the graph knows it: itself, or the map's piece of a room named after it
     (Bone_05_right is Bone_05), or an interior by its door (ENTRANCE, in any case: a memory is
     memory_coral_tower in js/journal-rooms.js). The map spells some differently: another capital
     (Abandoned_Town), a letter more (Arborium_07b), a space. */
  const IN_GRAPH = new Set([...Object.keys(G), ...Object.values(G).flat()]);
  const GRAPH_LOWER = new Map([...IN_GRAPH].map((k) => [k.toLowerCase(), k]));
  function graphScene(scene) {
    if (typeof scene !== 'string' || !scene) return null;
    scene = scene.replace(/\s+/g, '');
    if (IN_GRAPH.has(scene)) return scene;
    if (GRAPH_LOWER.has(scene.toLowerCase())) return GRAPH_LOWER.get(scene.toLowerCase());
    const door = ENTRANCE[scene] || ENTRANCE_LOWER.get(scene.toLowerCase());
    if (door) return graphScene(door);
    if (/_\d+[a-z]$/.test(scene) && IN_GRAPH.has(scene.slice(0, -1))) return scene.slice(0, -1);
    const cut = scene.lastIndexOf('_');
    return cut > 0 ? graphScene(scene.slice(0, cut)) : null;
  }
  /* Sea of Sorrow's travel (read in the game's files on 12-Dec-2026): the islands have no door to
     the rest. Two take Hornet over: the Boatbug, in Pharloom Bay from the start and for rosaries
     (js/shop.js BOAT), only from the Bay to an island and back; and, once the lever in Gamorga's
     basement drops it (UnlockedBaySubmersible), the Seaswimmer, free, from any of its stops to any
     other, and the Boatbug is gone. What they need that no pin of the map says, as the pins are
     (js/savefile.js LIGHTS: [kind, null, null, scene, check]): the Seaswimmer itself; Hatchery Rock
     (Bay_Armada, the Dauntilus's landing, not drawn on the map), until the Crest is remade; Reelers'
     Raft (bay_raft, not drawn either), the Boatbug's alone while its wish is on; and Gamorga, where
     she won't go without the Lightning Bulb. */
  const SEA = [
    ['seaswimmer', null, null, 'Bay_Submersible', ['flag', 'UnlockedBaySubmersible']],
    ['seaswimmer', null, null, 'Bay_Armada', ['all', ['flag', 'DiscoveredLocation_Armada'], ['not', ['flag', 'upgradedSeafarerCrest']]]],
    ['boatbug', null, null, 'Bay_Raft', ['flag', 'DiscoveredLocation_Raft']],
    ['boatbug', null, null, 'Bay_Island', ['all', ['flag', 'DiscoveredLocation_Blue'], ['flag', 'pickedUpLightningBulb']]],
  ];
  // The Boatbug's stops: the island's room → what lights it (null: from the start).
  const BOAT = { Bay_Island_Twins: null, Bay_Island_Clam: null, Bay_Island_Tavern: null, Bay_Island_Test: 'seaswimmer Bay_Island_Test_Left',
    Bay_Raft: 'boatbug Bay_Raft', Bay_Island: 'boatbug Bay_Island', Bay_Fort_01: 'seaswimmer Bay_Fort_01_Main', Bay_Mansion: 'seaswimmer Bay_Mansion_Left' };
  /* The Seaswimmer won't leave Hatchery Rock (its doorway is js/graph.js's); the way out of the
     Dauntilus is its end: from Bay_Ship_03 its scripts carry Hornet through the escape to the last
     shore, where the Seaswimmer waits. One-way rides, which tools/extract-graph.py leaves out. */
  const SEA_SHUT = { Bay_Armada: 'Bay_Submersible' };
  const SEA_WAYS = { Bay_Ship_03: 'bay_ship_escape', bay_ship_escape: 'bay_treasure_island' };
  function seaRides(lit) {
    const on = (k) => !k || (lit || []).includes(k), ride = new Map();
    const link = (a, b) => ride.set(a, [...(ride.get(a) || []), b]);
    if (on('seaswimmer Bay_Submersible')) {
      const stops = [...new Set([...M.PINS, ...SEA].filter((p) => p[0] === 'seaswimmer' && (!p[4] || on(p[0] + ' ' + p[3]))).map((p) => graphScene(p[3])))].filter((s) => s && s !== 'Bay_Submersible');
      for (const a of ['Bay_Submersible', ...stops]) if (!SEA_SHUT[a]) for (const b of stops) if (b !== a) link(a, b);
    } else {
      for (const [s, k] of Object.entries(BOAT)) if (on(k)) { const g = graphScene(s); link('Bay_01', g); link(g, 'Bay_01'); }
    }
    for (const [a, b] of Object.entries(SEA_WAYS)) link(a, b);
    return ride;
  }
  /* In and out of the Abyss, which no door joins to the rest (read in the game's scenes on
     22-Dec-2026). Each way is open by its key, one of a game's litOf:
       bell down   Dock_12's diving bell, to the broken one it leaves in the Abyss: until Silk Soar is
                   had (hasSuperJump: from then the bell is gone from Abyss_03, and Dock_12's has no
                   door while Ballow mends it)
       bell mended with the Everbloom (HasWhiteFlower) both bells have their door: down and up
       climb       the shaft of the escape, Abyss_09 up to the church in the Deep Docks: until Spell
                   Seeker is done (Black Thread Pt4 Return), when rubble shuts its foot ("Ascent Complete",
                   a wall across the shaft). Never down: who comes in from the church falls on the lava
                   the escape left (Rise Control's Check Entry).
     So the bell is the only way in, and once it's mended the only way out. */
  const ABYSS = [
    ['bell down', 'Room_Diving_Bell', 'Room_Diving_Bell_Abyss'],
    ['bell mended', 'Room_Diving_Bell', 'Room_Diving_Bell_Abyss_Fixed'],
    ['bell mended', 'Room_Diving_Bell_Abyss_Fixed', 'Room_Diving_Bell'],
  ];
  const CLIMB = ['climb', 'Abyss_09', 'Dock_06_Church'];
  // What a game has open to travel by: its pins lit (savefile's lit), its ways of the Abyss, and 'soar',
  // Silk Soar, for the shafts nothing else climbs (js/paths.js DROPS).
  function litOf(g) {
    if (!g) return [];
    const flower = !!g.everbloom, out = [...(g.lit || [])];
    if (flower) out.push('bell mended');
    else if (!(g.arts || []).includes('silk-soar')) out.push('bell down');
    if ((g.arts || []).includes('silk-soar')) out.push('soar');
    if (!flower && !(g.quests || []).includes('Black Thread Pt4 Return')) out.push('climb');
    return out;
  }
  // Every one there is, for the way finder's nodes and its tool with no game. Not the ways only a part
  // of the story has: the bell mended and the climb shut, as the world stays.
  const everyLit = () => [...M.PINS, ...SEA].map((p) => p[0] + ' ' + p[3]).concat(Object.values(BOAT).filter(Boolean), 'bell mended', 'soar');
  /* The scene Hornet is in for a game: her bench's (respawnScene), but inside the Seaswimmer, whose
     own (Bay_Submersible) is on no map, the place it's moored at. By the game's rule (1.1.33339,
     read on 12-Dec-2026): GameMap.GetSceneName takes Bay_Submersible for the scene of the save's
     BaySubmersibleLocation (FastTravelScenes, by the enum BaySubTravelLocations: MOORINGS) with
     "_sub" after it, a point its map has at each island for this (js/map.js ROOMS). It looks at
     BaySubEnteredFromScene first, but every load writes that anew from the location
     (GameManager.FixUpSaveState), so the location says it all. Hatchery Rock's two have no point, nor
     any place on the game's map: their scene as it is. No location (a slot kept before it was read,
     None, one of a patch to come): the Seaswimmer's own, which is nowhere. Everything that starts
     from where Hornet is asks here, never g.bench (but her bench's picture, which is that of the
     Seaswimmer's chair: js/app-home.js). */
  const MOORINGS = [null, 'Bay_01', 'Bay_Island_Twins', 'Bay_Island_Tavern', 'Bay_Island_Clam', 'Bay_Island_Test', 'Bay_Fort_01',
    'Bay_Island', 'Bay_Island_Basement_03', 'Bay_Mansion', 'Bay_Cave_01', 'Bay_Armada', 'Bay_Island_Pillars', 'Bay_Treasure_Island'];
  function sceneIn(g) {
    const scene = (g && g.bench) || '';
    const at = scene.toLowerCase() === 'bay_submersible' && MOORINGS[g.moored];
    if (!at) return scene;
    return M.ROOMS[at + '_sub'] ? at + '_sub' : at;
  }
  /* A scene the map doesn't draw, beside one it does → [that one, its respawn marker]: Hatchery Rock
     where the Dauntilus lies (Bay_Armada), whose only way on is the ship's deck, where its "Death
     Respawn Marker Entry" wakes who boards from there. The game draws no Hornet at Hatchery Rock; here
     she's on the Dauntilus, its map under her. Not its last shore (Bay_Treasure_Island): nothing the
     map draws is beside it, and no Hornet either. */
  const BESIDE = { bay_armada: ['Bay_Ship_01', 'Death Respawn Marker Entry'] };
  const mapScene = (scene) => (BESIDE[String(scene).toLowerCase()] || [scene])[0];
  /* The places no area of the site names (areaOf: null), by the game's names: the map's Surface
     branch holds the Border Caves (their scenes, Cradle_Destroyed_Challenge_*), and Sea of Sorrow
     has the raft, Hatchery Rock's two scenes (both titled so) and the open water, off the Map. */
  const PLACE = [[/^Cradle_Destroyed_Challenge/i, { es: 'Cuevas Fronterizas', en: 'Border Caves', key: 'ABOVE_CRADLE' }],
    [/^bay_raft$/i, { es: 'Balsa de faenantes', en: 'Reelers\' Raft', key: 'BAY_LOCATION_RAFT' }],
    [/^bay_(armada|treasure_island)$/i, { es: 'Roca Eclosión', en: 'Hatchery Rock', key: 'BAY_LOCATION_ARMADA' }],
    [/^bay_open_sea$/i, { es: 'Sotomar', en: 'Undersea', key: 'UNDERSEA' }]];
  const PLACES = PLACE.map(([, name]) => name);   // exported for the text checks (tools/gen-lang.js, --audit)
  const placeOf = (scene) => (PLACE.find(([re]) => re.test(scene)) || [])[1] || null;

  /* The ways out of a scene: its doors, and from a station a save has opened (lit: the map's
     pins by savefile.pinKey, "bellway Bellway_02"), every other open station of its kind; the
     open sea's by its own rules (seaRides). */
  function stationsOf(lit) {
    const by = { bellway: [], ventrica: [] };
    for (const p of M.PINS) {
      if (!by[p[0]] || (p[4] && !(lit || []).includes(p[0] + ' ' + p[3]))) continue;
      const g = graphScene(p[3]);
      if (g && !by[p[0]].includes(g)) by[p[0]].push(g);
    }
    return by;
  }
  // Every ride a save has: scene → the scenes it rides to (the open stations of its kind, the sea's).
  function rides(lit) {
    const ride = seaRides(lit);
    for (const list of Object.values(stationsOf(lit))) for (const a of list) ride.set(a, [...(ride.get(a) || []), ...list.filter((b) => b !== a)]);
    for (const [k, a, b] of [...ABYSS, CLIMB]) if ((lit || []).includes(k)) ride.set(a, [...(ride.get(a) || []), b]);
    return ride;
  }
  // A door that isn't a way (a one-way ride's way back; the Abyss's climb, open by its key: ABYSS).
  const isClimb = (a, b) => (a === CLIMB[1] && b === CLIMB[2]) || (a === CLIMB[2] && b === CLIMB[1]);
  const shut = (a, b) => SEA_SHUT[a] === b || isClimb(a, b);
  /* The Flea Caravan's Spa: one scene with a door at each of its four stops, whose way out goes back
     where Hornet came in (tools/extract-graph.py). The caravan moves three times in a game, each once:
     it's no transport, so a way may end in the Spa, never go through it from a stop to another. */
  const SPA = 'Room_Caravan_Spa';
  const deadEnd = (scene, start) => scene === SPA && start !== SPA;
  /* Breadth first from a scene: every scene reached, with how many rooms away and the one before
     it on the way. One room per door or per station ride, whatever its size: a count of rooms, not
     a distance. */
  function walk(from, lit) {
    const start = graphScene(from);
    const seen = new Map();
    if (!start) return seen;
    const ride = rides(lit);
    seen.set(start, { steps: 0, prev: null });
    const q = [start];
    while (q.length) {
      const x = q.shift(), d = seen.get(x).steps;
      if (deadEnd(x, start)) continue;
      for (const y of [...(G[x] || []).filter((b) => !isClimb(x, b)), ...(ride.get(x) || [])]) {
        if (!seen.has(y) && SEA_SHUT[x] !== y) { seen.set(y, { steps: d + 1, prev: x }); q.push(y); }
      }
    }
    return seen;
  }
  // How many rooms from one scene to another (null: no way there), and the scenes in between.
  function steps(from, to, lit, w = walk(from, lit)) {
    const t = w.get(graphScene(to));
    return t ? t.steps : null;
  }
  function path(from, to, lit, w = walk(from, lit)) {
    let x = graphScene(to);
    if (!w.has(x)) return null;
    const out = [];
    for (; x; x = w.get(x).prev) out.unshift(x);
    return out;
  }

  /* A scene's area as the game names it (js/collectibles.js AREAS, the save's currentArea ids).
     The map's branches (Bone, Crawl…) aren't those ids, and a branch can hold several areas (Song:
     the High Halls, Cogwork Core, the Songclave); the join comes from the data: every piece lying
     in a room, wish and gauntlet has its scene and its area. A scene of theirs takes the area they
     carry there (the most of them, should they differ), so a piece's room is its own area; any
     other scene takes its branch's, the area most of the branch's carry. Four branches carry none
     and are named here; Surface has no area of its own. The Songclave's room
     is named here too: nothing lies in it, but it's an area of its own in the Song branch, and all
     it hands you is filed under it (its shop's Mask Shard and Spool Fragment, Sherma's). Pharloom
     Bay (Sea of Sorrow) carries none yet. The open sea's islands are each named by the game itself
     (js/map.js ZONES' name, its own map's areaNameOverride), whatever lies in them. */
  const AREA_FALLBACK = { Abyss: 'ABYSS', Cradle: 'CRADLE', 'Dust Maze': 'MISTMAZE', Tut: 'MOSSCAVE', Pharloom_Bay: 'PHARLOOM_BAY' };
  const AREA_ROOM = { song_enclave: 'ENCLAVE' };
  let AREA_OF = null, AREA_AT = null;
  const most = (v) => Object.entries(v).sort((a, b) => b[1] - a[1])[0][0];
  function areaOf(scene) {
    if (!AREA_OF) {
      const CO = SS.collectibles || require('./collectibles.js');
      const GA = SS.gauntlets || require('./gauntlets.js');
      const vote = {}, at = {};
      const add = (sc, area) => {
        const r = sc && area && roomOf(sc);
        if (!r) return;
        (vote[r.area] = vote[r.area] || {})[area] = (vote[r.area][area] || 0) + 1;
        const k = sc.toLowerCase();
        (at[k] = at[k] || {})[area] = (at[k][area] || 0) + 1;
      };
      for (const p of [...CO.PIECES, ...CO.WISHES]) add(sceneOf(p[2]), p[3]);
      for (const g of GA.GAUNTLETS) add(g.scene, g.area);
      AREA_OF = { ...AREA_FALLBACK };
      for (const [branch, v] of Object.entries(vote)) AREA_OF[branch] = most(v);
      AREA_AT = new Map([...Object.entries(at).map(([k, v]) => [k, most(v)]), ...Object.entries(AREA_ROOM)]);
    }
    const r = roomOf(scene);
    const isle = r && (M.ZONES[r.area] || {}).name;
    return r ? isle || AREA_AT.get(scene.toLowerCase()) || AREA_OF[r.area] || null : null;
  }

  /* ── The map as the game draws it ─────────────────────────────────────
     Piece by piece (js/map.js PIECES), with the game's own rules (GameMap.SetupMap and
     GameMapScene, read in its code on 3-Oct-2026; tools/extract-map.py's header has them):
     an area shows while its map is bought (ZONES' bool) or mapAllRooms is set; a piece is mapped
     when its scene is in scenesMapped, or every scene of its ifAll is, or its parent is mapped;
     mapped (or Full from the start), and with the Quill, it shows its whole drawing, else a Rough
     one its sketch and a Hidden one nothing. The rules read a few playerData fields (VARS).
     With no game (Free mode): every area, every piece mapped but those of Act 3, FREE's values. */

  // A game's values for the rules (savefile's mapVars). A slot kept before the site read them
  // has its mapFlags, or nothing: in Act 3 its map is taken as fallen (the game sets
  // act3MapUpdated soon after blackThreadWorld, at its first map update), with the bell as its
  // Everbloom says; the rest as with no game.
  function mapVars(g) {
    const v = { ...M.FREE };
    if (!g) return v;
    if (g.mapVars && typeof g.mapVars === 'object' && Object.keys(g.mapVars).length) {
      for (const k of M.VARS) if (k in g.mapVars) v[k] = g.mapVars[k];
      return v;
    }
    const f = Array.isArray(g.mapFlags) ? g.mapFlags : [];
    const fallen = f.length ? f : g.act === 3 && !g.mapRead ? ['act3MapUpdated', ...(g.everbloom ? ['HasWhiteFlower'] : [])] : [];
    for (const k of ['act3MapUpdated', 'HasWhiteFlower', 'SeenDivingBellGoneAbyss']) v[k] = fallen.includes(k);
    return v;
  }
  // A rule (tools/extract-map.py's form) against those values.
  function rule(c, v) {
    if (c === true || c == null) return true;
    if (c === false) return false;
    switch (c[0]) {
      case 'flag': return v[c[1]] === true;
      case 'is': return v[c[1]] === c[2];
      case 'has': return String(v[c[1]] == null ? '' : v[c[1]]).includes(c[2]);
      case 'lt': return Number(v[c[1]]) < c[2];
      case 'gt': return Number(v[c[1]]) > c[2];
      case 'not': return !rule(c[1], v);
      case 'all': return c.slice(1).every((x) => rule(x, v));
      case 'any': return c.slice(1).some((x) => rule(x, v));
      default: return false;
    }
  }
  const PIECE = new Map(M.PIECES.map((e) => [e.s, e]));
  // A piece's whole drawing: the first sprite and the first tint whose rule holds.
  function whole(e, v) {
    const si = (e.ws || []).findIndex((c) => rule(c, v)), ci = (e.wc || []).findIndex((c) => rule(c, v));
    const row = e.w[si < 0 ? e.w.length - 1 : si];
    return row[ci < 0 ? row.length - 1 : ci];
  }
  /* The room a piece is a part of: its own scene, or, for a part (Greymoor_02_top, Library_05_3:
     named after another piece and not a scene of the game, js/graph.js), the room it's a part of;
     the parts of a room the map draws only in parts are named after its scene (Under_13_left,
     _right and _bot are Under_13, 18 rooms). A destroyed piece stands for its room rather than
     being part of it. restPoint finds a bench's pin by it too. */
  const SCENE = new Set(Object.keys(G).map((k) => k.toLowerCase()));
  const ROOM_OF = new Map();
  function roomPiece(s) {
    if (ROOM_OF.has(s)) return ROOM_OF.get(s);
    let r = s;
    if (!/_Destroyed/.test(s) && !SCENE.has(s.toLowerCase())) {
      for (let i = s.lastIndexOf('_'); i > 0; i = s.lastIndexOf('_', i - 1)) {
        const b = s.slice(0, i);
        if (PIECE.has(b) && !/_Destroyed/.test(b)) { r = roomPiece(b); break; }
        if (SCENE.has(b.toLowerCase())) { r = b; break; }
      }
    }
    ROOM_OF.set(s, r);
    return r;
  }
  /* What the map shows for a game (null: Free mode). `all`: what the game doesn't draw (an area
     whose map isn't bought, a room or a part of one not mapped yet) is there too, faint (faint:
     true), as a guide; in colour, only what the game draws whole. Each piece: { e, cell (a CELLS index), faint }; zones: area → its move, when it has
     one that holds ({ at, dx, dy, sx, sy }); off: the scenes a rule takes off the map (their pins
     go with them). */
  function mapView(g, opts) {
    const all = !!(opts && opts.all), v = mapVars(g);
    const own = !!g, mapAll = own && g.mapAll === true;
    // A slot kept before the site read scenesMapped: what it visited, with the Quill.
    const known = own && Array.isArray(g.mapped) && (g.mapped.length || g.mappedRead);
    const set = new Set(own ? (known ? g.mapped : g.visited || []) : []);
    const quill = !own || g.quill !== false || !known;
    const bought = new Set(own ? g.maps || [] : []);
    const zoneOn = (a) => !own || mapAll || (!!(M.ZONES[a] || {}).bool && bought.has(M.ZONES[a].bool.slice(3, -3)));
    const memo = new Map();
    const mapped = (e) => {
      if (!e) return false;
      if (memo.has(e.s)) return memo.get(e.s);
      memo.set(e.s, false);
      const m = !own ? !e.act3 : mapAll || set.has(e.s) || (!!e.ifAll && e.ifAll.every((s) => set.has(s))) || (!!e.parent && mapped(PIECE.get(e.parent)));
      memo.set(e.s, m);
      return m;
    };
    const pieces = [], off = new Set();
    for (const e of M.PIECES) {
      // Off the map: a rule takes it off, or it's of Act 3 while the Cradle stands (with no game,
      // always: Free mode is the world before Act 3).
      const gone = e.dark || rule(e.off || false, v) || rule(e.hide || false, v) || (e.act3 && (!own || !v.act3MapUpdated));
      if (gone) { off.add(e.s); continue; }
      const isMapped = mapped(e), set1 = (e.st === 2 || isMapped) && quill;
      let cell = -1;
      if (set1) cell = whole(e, v);
      else if (!e.asleep) cell = e.st === 1 ? (e.r == null ? -1 : e.r) : e.st === 2 ? whole(e, v) : -1;
      const shown = zoneOn(e.a) && cell >= 0;
      if (shown && (set1 || !all)) { pieces.push({ e, cell, faint: false }); continue; }
      // As a guide: the whole drawing, faint, of what the game doesn't draw whole.
      if (all) { const w = whole(e, v); if (w >= 0) pieces.push({ e, cell: w, faint: true }); }
    }
    /* Piece by piece, also as a guide: a part of a room the game hasn't mapped stays faint beside
       its mapped parts, the game's straight cut a change of tone (Albert's choice, 14-Oct-2026,
       design/00-study.md; until then a room went whole in colour once any part of it was, which
       drew in colour parts not yet walked into, and across into areas whose map isn't bought). */
    const zones = {};
    for (const [a, z] of Object.entries(M.ZONES)) {
      const mv = (z.moves || []).find((m) => rule(m[0], v));
      if (mv && (mv[1] || mv[2] || mv[3] !== 1 || mv[4] !== 1)) zones[a] = { at: z.at, dx: mv[1], dy: mv[2], sx: mv[3], sy: mv[4] };
    }
    return { pieces, zones, off, zoneOn };
  }
  /* The pins drawn for a game: those whose piece a rule hasn't taken off the map, and a Flea
     Caravan bench, and the caravan's own pin, only where your caravan is (its here, over
     savefile's caravan, CaravanTroupeLocation); with no game, all of them, as a guide. */
  const pinsOn = (g) => {
    const off = mapView(g).off, at = { CaravanTroupeLocation: g ? g.caravan || 0 : 0 };
    return M.PINS.filter((p) => !off.has(p[3]) && !(g && p[5] && !rule(p[5], at)));
  };

  /* Where Hornet is on the map for a game: where the game wakes her, the respawn marker its save
     names (respawnScene and respawnMarkerName: a bench's RestBench, where she sits, or a room's
     Death Respawn Marker after a boss, an ability or an Act, where she stands), her feet on the
     ground under it (js/spots.js SEATS, from the game's files: a bench's own foot, the terrain
     under a marker), placed as the game places a point (mapPoint). The game's bench pins aren't
     that: it sets them by hand, a few pixels above the bench and in some rooms far off it (Bone
     Bottom's 24 px up, in mid-air; one of Mount Fay's 7 px down, in the rock). A slot kept before
     the marker was read: the scene's bench, or its Death Respawn Marker. A room the map draws as a
     point, or not at all (an interior: the Pilgrim's Rest, the Sprintmaster's cave), has no seat:
     sitting, she takes the game's pin for that bench, the one in her room or in a part of it
     (Tube_Hub's is in Tube_Hub_right: roomPiece) among `pins` (those shown), then among all; else
     her room's point (its middle), which inside the Seaswimmer is where the game draws her, at its
     mooring (sceneIn). → { x, y } in the map's pixels, or null with no room. */
  const seatsOf = (scene) => {
    const SP = SS.spots || (typeof require === 'function' ? require('./spots.js') : {});
    return (SP.SEATS || {})[String(scene).toLowerCase()] || null;
  };
  function restPoint(g, pins) {
    const at = sceneIn(g), scene = mapScene(at);
    const room = scene ? roomOf(scene) : null;
    if (!room) return null;
    const seats = seatsOf(scene) || {};
    const sits = g.rested !== false;
    const marker = scene === at ? g.marker : BESIDE[at.toLowerCase()][1];
    const name = marker && seats[marker] ? marker
      : Object.keys(seats).find((n) => (sits ? /^RestBench/.test(n) : n === 'Death Respawn Marker'));
    if (name) return { x: seats[name][0], y: seats[name][1] };
    if (sits) {
      const parts = [room.scene.toLowerCase(), scene.toLowerCase()];
      const inRoom = (p) => p[0] === 'bench' && (roomOf(p[3]) || {}).scene === room.scene;
      const inPart = (p) => p[0] === 'bench' && parts.includes(roomPiece(p[3]).toLowerCase());
      const p = (pins || []).find(inRoom) || (pins || []).find(inPart) || M.PINS.find(inRoom) || M.PINS.find(inPart);
      if (p) return { x: p[1], y: p[2] };
    }
    return { x: room.x, y: room.y };
  }
  /* A bench pin's bench on the ground: the foot of the RestBench it stands for (SEATS, the point
     Hornet sits on, restPoint), in its scene or the room it's a part of (Tube_Hub_right's is
     Tube_Hub's: roomPiece), the nearest to the pin where the room has more than one (Slab_16, the
     Underworks' three). The Map draws the bench's mark resting on it, as she sits there, rather
     than on the pin the game sets by hand (Bellhart's floats 24 px over its floor). null: a bench
     with no seat (an interior, a room the map draws as a point, Act 3's destroyed Ventrica hub),
     whose mark stays on its pin. → { x, y } in the map's pixels. */
  function benchSeat(p) {
    if (!p || p[0] !== 'bench') return null;
    const seats = seatsOf(p[3]) || seatsOf(roomPiece(p[3])) || {};
    let best = null;
    for (const [name, at] of Object.entries(seats)) {
      if (!/^RestBench/.test(name)) continue;
      const d = Math.hypot(at[0] - p[1], at[1] - p[2]);
      if (!best || d < best.d) best = { x: at[0], y: at[1], d };
    }
    return best && { x: best.x, y: best.y };
  }

  SS.rooms = { ENTRANCE, MOORINGS, sceneIn, mapScene, placeOf, roomOf, roomPiece, mapPoint, sceneOf, graphScene, rides, stationsOf, seaRides, ABYSS, CLIMB, isClimb, litOf, everyLit, shut, deadEnd, walk, steps, path, areaOf, mapVars, rule, mapView, pinsOn, restPoint, benchSeat, SEA, BOAT, PLACES };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.rooms;
})();
