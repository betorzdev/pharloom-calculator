"""tools/extract-map.py — Pharloom's map from the game's own files, piece by piece as the game's map
screen draws it: every piece's drawings into assets/map/pieces.webp (and pieces-hd.webp, twice as
fine, for close up), and the rules that say which drawing each piece shows for a save, with where
each room is, into js/map.js.
Needs the game installed and UnityPy (no pip on the author's machine: uv, in an env of its own):
    uv venv /tmp/unitypy && uv pip install --python /tmp/unitypy/bin/python UnityPy numpy
    /tmp/unitypy/bin/python tools/extract-map.py "<Steam>/steamapps/common/Hollow Knight Silksong"
The image is Team Cherry's art, published as the Hollow Knight site publishes its map (a fan
project; the colophon says so). Re-run it after a patch that touches the map.

Where it is (found on 27-Sep-2026, design/00-study.md §4.7):
  · maps_assets_all.bundle (Addressables, StreamingAssets/aa/StandaloneLinux64/): a tree under
    Game_Map_Hornet, one child per area (Bone, Crawl, Dock…), and under each area one GameObject
    per map piece named after its scene (Greymoor_02, and its parts Greymoor_02_mid,
    Greymoor_02_top: the game maps a room by its parts), with its Transform, a SpriteRenderer and
    a GameMapScene; the icons (pins, arrows, markers) are deeper in the tree or in groups of their
    own, and aren't drawn: the site draws its own.
  · the pins the site draws (found on 28-Sep-2026): under a room, a "Bench Pin" (also "Toll",
    "Bellshrine", "Swamp Shaman"), "Bellway Pin" or "Tube Pin" (a Ventrica station), with a
    component whose visibleCondition is the pin set bought from the Mapper (hasPinBench…) and
    whose materialCondition is what lights it: the station unlocked (UnlockedShadowStation…),
    the toll paid (the room's bell_toll_machine). They're written to js/map.js as PINS, the
    condition in js/collectibles.js's form; a plain bench has none. The Flea Caravan's benches
    ("Bench Pin Caravan", 11-Oct-2026) carry where the caravan has to be for the game to show
    them (their DeactivatePlayerDataTest on CaravanTroupeLocation), and Fleatopia's "Pre" bench
    is there until the caravan comes, so Fleatopia always has one; they go after the rest, so
    the pins before keep their index (js/map-fixes.js keys them by it; tools/follow-fixes.js rekeys
    them when they shift, below). The caravan itself ("Flea Caravan Pin", pin_flea, the map key's
    KEY_CARAVAN; read on 24-Oct-2026) has a pin at each of its four stops, Bone_10_left,
    Greymoor_08, Coral_Judge_Arena and Aqueduct_05, switched off (DeactivatePlayerDataTest) while
    CaravanTroupeLocation names another stop, while SeenFleaCaravan is false, or without the
    vendor pins (hasPinShop): kind 'caravan', here its stop and lit SeenFleaCaravan, last of all
    so no pin before moves. Left out: the Steel Soul
    and fake ones, the vendors (each with its own merchant's state), and the arrows and markers.
    Three benches have no pin on the game's map: the Songclave's (UNPINNED), placed by its RestBench
    (kb/data/game/pickups.json, tools/extract-pickups.py) as tools/gen-spots.js places a point, and
    the Bellhome's (INSIDE: Belltown_Room_Spare has no drawing of its own, so it goes at its door in
    Belltown, the one the Belltown House Key opens, and it's lit once BelltownHouseUnlocked).
    The Border Caves' too (INSIDE).
    Song_01b's RestBench is not one: its GameObject is switched off in the scene and nothing in the
    scene turns it on (read 12-Oct-2026), and no save rests there.
  · the sprites are in atlases_assets_assets/sprites/_atlases/hornet_map.spriteatlas.bundle (a
    4096² BC7 texture, 1,199 sprites) and hornet_map_patch.spriteatlas.bundle.
  · Unity 6 strips its version from the bundles: UnityPy needs it set (6000.0.50f1, the one
    globalgamemanagers carries).

How the game draws it (its code, Assembly-CSharp 1.0.30000, read with ILSpy on 3-Oct-2026:
GameMap.SetupMap and EnableUnlockedAreas, GameMapScene, PlayerDataTest, PositionConditions,
DeactivatePlayerDataTest, DeactivateIfPlayerdataFalse). js/rooms.js piecesOn does the same:
  · an area shows while its playerData bool holds (GameMap.mapZoneInfo's Parents: HasGreymoorMap
    for Greymoor and Wisp, HasMossGrottoMap for Bonetown and Tut…) or mapAllRooms is set. Dust
    Maze and Surface have no bool: the game never shows them.
  · a piece is mapped when mapAllRooms is set, its scene is in scenesMapped, every scene of its
    mappedIfAllMapped is, or its mappedParent is mapped.
  · how a name gets into scenesMapped (read on 14-Oct-2026: CustomSceneManager.AddSceneMapped,
    MapSceneRegion, GameManager.AddToScenesVisited, GameMap.UpdateGameMap, HasMapForScene and
    IsSceneMappable): entering a scene writes its name into scenesVisited (unless the scene leaves
    it to a trigger, manualMapTrigger), and a trigger in it (a MapSceneRegion, its sceneName
    trimmed) writes a part's when Hornet enters it; the next map update (at a bench, a map bought)
    moves into scenesMapped each name visited that a piece of the map has as written (mapCaches is
    a case-sensitive dictionary), Dust_09, Dust_09_top_2, Dust_09_into_citadel and
    Dust_Maze_08_completed only once defeatedPhantom. So a part is drawn only once Hornet has been
    in it: a secret part's trigger (behind a breakable or twig wall, under a mask the game lifts)
    is inside it, and the author's 100% save lacks ten such parts (Belltown_06_fisher,
    Greymoor_02_top_right…), as its map in the game does. Coral_19_base never is: its trigger
    writes Coral_19_Base.
  · a piece is drawn whole (SetMapped) when it starts Full, or is mapped, and Hornet has the Quill
    (hasQuill): a Rough piece then shows its fullSprite (its renderer's own sprite if it has
    none), a Hidden or Full one its renderer's own; the first altFullSprites whose condition holds
    replaces it, and the first altColors' colour its tint. Otherwise (SetNotMapped) a Hidden piece
    shows nothing and a Rough one its renderer's sprite, the rough sketch (grey when it has no
    fullSprite); a Full one, never set, keeps its renderer's sprite and tint.
  · hideCondition switches the renderer off when it holds (it has to have tests);
    DeactivatePlayerDataTest switches the piece off when its test holds; DeactivateIfPlayerdataFalse
    when its bool is false. A renderer off in the scene file stays off; a piece switched off in it
    is switched on by SetMapped.
  · a PlayerDataTest holds when any of its groups holds, a group when all its tests do; with no
    groups it holds. Tests read a bool, a number or a string of playerData.
  · PositionConditions moves an area: the first position whose condition holds gives an offset
    from where it is and a scale (the Slab with the Cloakless crest, the Dust Maze by its
    entrance).

Where a point of a scene goes (GameMap.GetMapPosition, Assembly-CSharp 1.0.30000, re-read on
13-Oct-2026 with dnfile and dncil): the game puts Hornet's compass and her cocoon by it, x / width
across a box of the scene's piece and y / height up it, the scene's size its tilemap's. ROOMS
keeps that box (bounds_box, below); js/rooms.js mapPoint applies the rule, for tools/gen-spots.js
and tools/gen-people.js (the things in a room) and for the cocoon on the Map. The box is the
drawing's canvas to within a pixel (the canvas, rounded one by one, was ROOMS until then), and
the scenes' own walls (their TileMap Render Data colliders) placed so trace the drawings. The
bench pins, which the game sets by hand, sit a median 2.8 px from their RestBench placed so
(about 3 px above it; Belltown's 36 px and Bonetown's 25 px off).

What js/map.js carries for that (its header says it field by field): PIECES, each piece's rules
and its drawings' places in pieces.webp; ZONES, each area's bool and moves; VARS, the playerData
fields the rules read; FREE, their values with no save (the world explored before Act 3, with
Verdania's Dancers and the Unravelled beaten). With no save the site maps every piece but those
that only exist once the Cradle has fallen (act3 in PIECES).

How it's drawn (3-Oct-2026, against mapgenie's map of Pharloom): the game's sprites, placed at
their native 100 pixels a unit, meet cleanly. So each drawing is placed here to the fraction of a
pixel (placed()): rounded one by one, rooms that touch drew a gap or an overlap where they join.
Nothing reaches under its neighbours: a drawing grown a pixel to hide the seams drew its soft
edges and the ends of its outline over them. The seams were the browser's, which smoothed the
edge of each piece's window; the site now composes the pieces on a canvas first
(js/map-paint.js), and they meet as in the game.
Two more seams were ours (11-Oct-2026): drawn one over the other, two drawings that meet edge to
edge cover the pixel on the line less than whole (close_joins() gives it to the later one), and
the sheets were lossy, coding each drawing's edge against its neighbours in the sheet (a lighter
and a darker line along joins, blotched fills): they're lossless now. Each drawing's box holds
everything either size draws, so the fine one's faintest pixels aren't cut along it.
"""
import json, math, os, re, subprocess, sys
import UnityPy
from PIL import Image

UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'
PPU = 48                # pixels per world unit on the site's map (the whole map is ~73 × 54 units)
HD = 2                  # pieces-hd.webp: twice as fine (the game draws its map at 100 pixels a unit)
NOT_AREAS = {'Pan Audio Loop', 'Main Quest Pins', 'Compass Icon', 'Shade Pos', 'Map Markers', 'Flea Tracker Markers'}
# Sea of Sorrow's open sea (1.1.33339, read on 12-Dec-2026; design/00-study.md §9): five zones east
# of the Bay (Undersea, BlueIsland, Bay_Fort, Galleon, Kelp_Forest) holding ten islands, each a
# GameMapIsolatedSceneGroup (Undersea / Bay_Island_Twins / Bay_Island_Twins_Left), with the name the
# game gives it (areaNameOverride) and its zone's map (HasBaySeaMap…). The game never shows two: its
# map draws only the island Hornet stands on, alone (GameMap.EnableUnlockedAreas, IsOnIslandMap), so
# their places lie over one another. Here each island is an area of its own, read as root / island
# / piece, and the site lays them out on Pharloom's map in the black east of it, each at the game's
# own scale (Albert's choice, design/03-redesign.md step 6d, 1A): SEA_PLACE, the top left corner of
# its drawing in the map's pixels, the place the site's and not the game's. Their pins come after
# every other (none before moves), and the map grows east to hold them with SEA_MARGIN to spare.
# What lies in one of the five zones outside an island (Bay_Raft: no drawing) is left out, said.
SEA = {'Undersea', 'BlueIsland', 'Bay_Fort', 'Galleon', 'Kelp_Forest'}
SEA_PLACE = {
    # West column, beside the Bay: the small isles, top to bottom, 130 px apart: from the whole map
    # (1440 px wide), room for an island's Seaswimmer stop at its waterline and the next one's name
    # over it (js/app-map.js AREA_NAMES).
    'Bay_Island_Pillars': (2810, 170), 'Bay_Island_Tavern': (2835, 442), 'Bay_Island_Twins': (2790, 658),
    'Bay_Island_Clam': (2780, 885), 'Bay_Island_Test': (2680, 1181), 'Bay_Mansion': (2770, 1366),
    # East column: the large ones (Scourer's Fort high enough for its name, the widest in Spanish, to
    # clear the Twin Isles'); under both, the Drowned Depths (Kelp_Forest), the deep one.
    'Bay_Island': (3140, 130), 'Bay_Fort': (3160, 570), 'Galleon': (3160, 1080), 'Kelp_Forest': (2560, 1668),
}
SEA_MARGIN = 5          # world units east of the sea's drawings to the map's edge (the rest has 2 to 5): room for
                        # the east islands' names, wider than them («Fortaleza de los Saqueadores» from afar)
# The Seaswimmer's stops (the "Boat Pin" in each island's mooring room, and the Bay's): the game's own
# pin, drawn once Hornet has been carried by the Boatbug or the Seaswimmer. The site lights each as its
# travel map shows the stop (the Bay Sub Travel Map's BaySubTravelMapButton playerDataBool): the Bay,
# the Twin Isles, Clambite Cove and the Salty Shell always, the rest once found. Hatchery Rock (Armada,
# the Dauntilus's stop) has no room on the map, nor a pin.
# The pin says which stops there are, not where the mark goes: one pin does for both boats, and the
# Bay's is at the Boatbug's end of the dock, with the Seaswimmer moored at the other, under the
# house (found on 14-Dec-2026: 89 px off; the islands' pins, 4 to 9). So each mark goes where the
# Seaswimmer itself lies in the stop's scene (SUBMERSIBLE), placed as any point of a scene.
SUBMERSIBLE = 'submersible_outer'
BOAT_PIN = re.compile(r'^Boat Pin( \(\d+\))?$')
STOP_LIT = {'Bay_Island_Test': 'DiscoveredLocation_Reef', 'Bay_Island_Pillars': 'DiscoveredLocation_Pillars',
            'Bay_Island': 'DiscoveredLocation_Blue', 'Bay_Fort': 'DiscoveredLocation_Fort',
            'Bay_Mansion': 'DiscoveredLocation_Mansion', 'Kelp_Forest': 'DiscoveredLocation_DeepCave'}
# Where the game draws Hornet when she's inside the Seaswimmer (Bay_Submersible, on no map): the place
# it's moored at, by a point of its own named after that scene (GameMap.GetSceneName, 1.1.33339, read
# on 12-Dec-2026: BaySubmersibleLocation's scene, FastTravelScenes, and "_sub"). Kept in ROOMS as any
# room with no drawing. Hatchery Rock's two (Bay_Armada, Bay_Treasure_Island) have none.
MOORED = re.compile(r'^Bay_\w+_sub$')
STOP_ALWAYS = {'Pharloom_Bay', 'Bay_Island_Twins', 'Bay_Island_Clam', 'Bay_Island_Tavern'}
ICONS = ('pin_', 'quest_map_icon', 'Map_Arrow')
PIN = re.compile(r'^(Bench|Bellway|Tube) Pin( Toll| Bellshrine| Swamp Shaman| Caravan| Pre)?( \(\d+\))?$')
PIN_KIND = {'Bench': 'bench', 'Bellway': 'bellway', 'Tube': 'ventrica'}
CARAVAN_PIN = re.compile(r'^Flea Caravan Pin( \(\d+\))?$')
# The benches the game's map has no pin for, placed by their scene's RestBench: the Songclave's
# (Song_Enclave; it appears once the Songclave grows, enclaveLevel, and stays in Act 3).
UNPINNED = ['Song_Enclave']
# A bench in a room with no place on the map: its scene → [the scene it's entered from, the playerData
# field whose door (pickups.json pd) it's entered by, the field that lights it].
INSIDE = {'Belltown_Room_Spare': ['Belltown', 'BelltownHouseUnlocked', 'BelltownHouseUnlocked'],
          # The Border Caves' bench (the Nameless Town above the Cradle, Act 3, in the wiki's The Cradle):
          # its room has no drawing nor a point of its own; the game places its neighbour, Challenge_02
          # (js/rooms.js ENTRANCE), at the surface above the Cradle, so it goes there, lit with Act 3.
          'Cradle_Destroyed_Challenge_Bench': ['Cradle_Destroyed_Challenge_02', None, 'blackThreadWorld']}
PICKUPS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kb', 'data', 'game', 'pickups.json')
HIDDEN, ROUGH, FULL = 0, 1, 2   # GameMapScene.States
GREY = (0.5, 0.5, 0.5)          # Color.grey: a Rough piece with no fullSprite, not mapped
SHEET_W = 2048                  # pieces.webp's width, in the map's pixels
GAP = 2                         # between drawings in the sheet
# With no save: the world explored before Act 3, with Verdania's Dancers and the Unravelled beaten
# (Verdania's colours and its two rooms, Whiteward's pit). Every field a rule reads has to be here:
# one that isn't stops the run, so a patch that adds one is seen.
FREE = {
    'act3MapUpdated': False,          # the Cradle, Cogwork Core and the Ventrica hub before they fall
    'defeatedCloverDancers': True,
    'wardBossDefeated': True,
    'HasWhiteFlower': False,          # the Abyss's diving bell, broken until the Everbloom
    'SeenDivingBellGoneAbyss': False,
    'HasJudgeStepsMap': True,         # Coral_19_base, on with the Blasted Steps' map (only mapAllRooms draws it)
    'CurrentCrestID': 'Hunter',       # the Slab where it is (it moves with the Cloakless crest)
    'MazeEntranceScene': '',          # the Dust Maze where it is
    'BaySubmersibleDidFirstTravel': True,   # the Bay's sea after the Seaswimmer's first trip (1.1.33339)
}


def full_image(sprite):
    """A sprite at its own size. The atlas packs most of the map's sprites with their transparent
    margins trimmed (869 of 1,204 in 1.0.30000), and UnityPy gives the trimmed texture; the pivot,
    the room's point on the map, is a fraction of the whole rectangle. So the texture goes back
    where it was in it: textureRectOffset from the rectangle's bottom left corner. Without this,
    every trimmed room was drawn off its place by what it lost (found on 28-Sep-2026). """
    im = sprite.image.convert('RGBA')
    rect, off = sprite.m_Rect, sprite.m_RD.textureRectOffset
    w, h = round(rect.width), round(rect.height)
    if (w, h) == im.size:
        return im
    whole = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    whole.paste(im, (round(off.x), h - round(off.y) - im.height))
    return whole


# The playerData bools a pin tests that the game works out rather than keeps, so a save never
# carries them: each → the kept fields it's true by (any of them). Read in Assembly-CSharp 1.0.30000
# on 12-Oct-2026: PlayerData.get_UnlockedAnyTube, the Ventrica hub's two pins.
DERIVED = {
    'UnlockedAnyTube': ['UnlockedArboriumTube', 'UnlockedEnclaveTube', 'UnlockedHangTube', 'UnlockedSongTube',
                        'UnlockedUnderTube', 'UnlockedCityBellwayTube'],
}


def condition(c):
    """A pin's condition → js/collectibles.js's form, or None when it's always true: its
    PlayerDataTest is groups (any) of tests (all), each a playerData bool that must be BoolValue
    (one the game works out, DERIVED, as the kept ones it comes from); its PersistentBool, a
    sceneData flag, is one more way to be true."""
    if not c:
        return None
    alts = []
    for g in c['PlayerDataTest']['TestGroups']:
        tests = []
        for t in g['Tests']:
            if t['Type'] != 0:
                raise ValueError(f'a test that is not a bool: {t}')
            f = t['FieldName']
            flag = ['any'] + [['flag', x] for x in DERIVED[f]] if f in DERIVED else ['flag', f]
            tests.append(flag if t['BoolValue'] else ['not', flag])
        if tests:
            alts.append(tests[0] if len(tests) == 1 else ['all'] + tests)
    pb = c.get('PersistentBool') or {}
    if pb.get('Id'):
        b = ['bool', pb['SceneName'], pb['Id']]
        alts.append(b if pb['ExpectedValue'] else ['not', b])
    return None if not alts else alts[0] if len(alts) == 1 else ['any'] + alts


def caravan_here(t):
    """A caravan bench's DeactivatePlayerDataTest → where the caravan has to be for the pin to
    show, in js/rooms.js's rule form over CaravanTroupeLocation: 'is' for a caravan's bench (off
    while the caravan is elsewhere), 'not is' for Fleatopia's "Pre" one (off once it's there). The
    group that tests the pin set bought (hasPinBench) is left out, as for every pin."""
    here = None
    for g in t['TestGroups']:
        for x in g['Tests']:
            if x['Type'] == 0 and x['FieldName'].startswith('hasPin'):
                continue
            if x['FieldName'] != 'CaravanTroupeLocation' or x['Type'] not in (1, 3) or x['NumType'] not in (0, 1) or here:
                raise ValueError(f'a bench pin switched off by something else: {t}')
            at = ['is', 'CaravanTroupeLocation', x['IntValue']]
            here = at if x['NumType'] == 1 else ['not', at]
    return here


def caravan_pin(t):
    """The Flea Caravan's own pin's DeactivatePlayerDataTest → (here, lit): its stop, the
    CaravanTroupeLocation it shows at, and SeenFleaCaravan, without which the game doesn't draw it
    yet (the site dims it). The pin set bought (hasPinShop) is left out, as for every pin."""
    here = lit = None
    for g in t['TestGroups']:
        for x in g['Tests']:
            if x['Type'] == 0 and x['FieldName'].startswith('hasPin'):
                continue
            if x['Type'] == 0 and x['FieldName'] == 'SeenFleaCaravan' and not x['BoolValue'] and not lit:
                lit = ['flag', 'SeenFleaCaravan']
            elif x['FieldName'] == 'CaravanTroupeLocation' and x['Type'] in (1, 3) and x['NumType'] == 1 and not here:
                here = ['is', 'CaravanTroupeLocation', x['IntValue']]
            else:
                raise ValueError(f'a caravan pin switched off by something else: {t}')
    if not (here and lit):
        raise ValueError(f'a caravan pin with no stop or no sighting: {t}')
    return here, lit


# ── A map rule: a PlayerDataTest in js/rooms.js's form, read against a save's VARS ──
# True (always), False (never), or ['flag', f] (a bool), ['is', f, v] (a string, an enum or a
# number equal to v), ['has', f, v] (a string containing v), ['lt', f, v], ['gt', f, v], and
# 'not', 'all', 'any' over them. A field read goes into VARS.
VARS = set()


def c_not(c):
    return (not c) if isinstance(c, bool) else c[1] if c[0] == 'not' else ['not', c]


def c_join(op, cs):
    stop, skip = (False, True) if op == 'all' else (True, False)
    if any(c is stop for c in cs):
        return stop
    cs = [c for c in cs if c is not skip]
    return skip if not cs else cs[0] if len(cs) == 1 else [op] + cs


def test(t):
    """One PlayerDataTest.Test: Bool, Int, Float, Enum (by its number), String."""
    f = t['FieldName']
    if f not in FREE:
        raise KeyError(f'a map rule reads {f}: give it its value with no save in FREE')
    VARS.add(f)
    ty = t['Type']
    if ty == 0:
        return ['flag', f] if t['BoolValue'] else ['not', ['flag', f]]
    if ty == 4:
        v, op = t['StringValue'], t['StringType']   # Equal, NotEqual, Contains, NotContains
        c = ['is', f, v] if op in (0, 1) else ['has', f, v]
        return c if op in (0, 2) else ['not', c]
    v = t['IntValue'] if ty in (1, 3) else t['FloatValue']
    op = t['NumType']                               # Equal, NotEqual, LessThan, MoreThan
    return [['is', f, v], ['not', ['is', f, v]], ['lt', f, v], ['gt', f, v]][op]


def rule(pdt):
    """A PlayerDataTest: any group holds, a group when all its tests do; no groups: it holds."""
    groups = (pdt or {}).get('TestGroups') or []
    if not groups:
        return True
    return c_join('any', [c_join('all', [test(t) for t in g['Tests']]) for g in groups])


def holds(c, v):
    """A rule against a save's values (FREE, for the drawing with no save)."""
    if isinstance(c, bool):
        return c
    op = c[0]
    if op == 'flag':
        return v[c[1]] is True
    if op == 'is':
        return v[c[1]] == c[2]
    if op == 'has':
        return c[2] in str(v[c[1]])
    if op == 'lt':
        return v[c[1]] < c[2]
    if op == 'gt':
        return v[c[1]] > c[2]
    if op == 'not':
        return not holds(c[1], v)
    return (all if op == 'all' else any)(holds(x, v) for x in c[1:])


def resolve(owner, pptr, byfile):
    """A type tree's PPtr, relative to the file that holds `owner`: 0 is that file, n its n-th
    external (the atlas bundle's file, for the sprites)."""
    f, pid = pptr['m_FileID'], pptr['m_PathID']
    if not pid:
        return None
    name = owner.assets_file.name if f == 0 else owner.assets_file.externals[f - 1].path.split('/')[-1]
    o = byfile.get(name.lower(), {}).get(pid)
    return o.read() if o else None


SUPER = 4   # placed drawings are drawn this many times finer, then averaged down


def placed(sprite, color, wx, wy, sx, sy, ox, oy, ppu):
    """A sprite drawn on the map's own pixel grid at `ppu` pixels a unit: flipped as its scale
    says, at its exact place (its pivot at world point wx, wy; ox, oy the map's top left corner in
    world units), multiplied by its tint (the renderer's colour, alpha 1: GameMapScene.OnAwake
    sets it). Returns the drawing and its top left pixel. Each drawing is placed to the fraction
    of a pixel, not rounded on its own, so that edges which meet in the game meet here: rounded
    one by one, rooms that touch drew a hairline gap or overlap where they join (3-Oct-2026)."""
    im = full_image(sprite)
    pvx, pvy = sprite.m_Pivot.x, sprite.m_Pivot.y
    if sx < 0:
        im, pvx = im.transpose(Image.FLIP_LEFT_RIGHT), 1 - pvx
    kx, ky = ppu / sprite.m_PixelsToUnits * abs(sx), ppu / sprite.m_PixelsToUnits * abs(sy)
    left = (wx - ox) * ppu - im.width * kx * pvx
    top = (oy - wy) * ppu - im.height * ky * (1 - pvy)
    X0, Y0 = math.floor(left), math.floor(top)
    w, h = max(1, math.ceil(left + im.width * kx) - X0), max(1, math.ceil(top + im.height * ky) - Y0)
    pre = im.convert('RGBa')   # premultiplied, so that the averaging doesn't darken the edges
    out = pre.transform((w * SUPER, h * SUPER), Image.AFFINE,
                        (1 / (SUPER * kx), 0, (X0 - left) / kx, 0, 1 / (SUPER * ky), (Y0 - top) / ky),
                        resample=Image.BILINEAR).reduce(SUPER).convert('RGBA')
    ch = out.split()
    out = Image.merge('RGBA', tuple(band.point(lambda v, m=m: int(v * m)) for band, m in zip(ch, tuple(color) + (1.0,))))
    return out, X0, Y0


def bounds_box(p, ox, oy, ppu):
    """A room's box in ROOMS: the one GameMap.GetMapPosition places a point of its scene by
    (Assembly-CSharp 1.0.30000, read on 13-Oct-2026). That is how the game puts Hornet's compass
    on its map, and her cocoon (PositionCompassAndCorpse, from HeroDeathScenePos and
    HeroDeathSceneSize):
      · GetSceneInfo finds the piece named as the scene among its area's children; the scene's
        place is the area's localPosition plus the piece's (no scale between them), in the map's
        own space (Game_Map_Hornet: the compass is its child);
      · its GameMapScene's BoundsSprite: the fullSprite of a piece that starts Rough and has one,
        else the renderer's sprite as the scene file has it (initialSprite), else none, and none
        while unmappedNoBounds holds and the piece isn't mapped (Dust_09: the marks are a guide,
        so its box as once mapped);
      · its size, Sprite.bounds' (the sprite's whole rectangle over its pixels per unit, the
        transparent margins in: the trimmed meshes would have put the benches off their pins) by
        the piece's localScale; the box centred on the scene's place, whatever the sprite's pivot;
      · a point (x, y) of the scene goes x / width across it and y / height up, the scene's size
        being its tilemap's (pickups.json sizes; currentSceneSize is the TileMap's width and
        height): js/rooms.js mapPoint. With no BoundsSprite the point is the scene's place as is.
    The drawings are placed by the same transforms, so the box is the drawing's canvas (every map
    sprite has its pivot in the middle). Kept to a tenth of a pixel. → [x, y, w, h] in the map's
    pixels (w = h = 0 when the piece has no BoundsSprite)."""
    # root / area / piece, or root / area / its zone / piece (1.1.33339's Hang inside Cog): every
    # level between the root and the piece adds its place (none of them is scaled).
    root, me = p['ts'][0], p['ts'][-1]
    lx = sum(t.m_LocalPosition.x for t in p['ts'][1:])
    ly = sum(t.m_LocalPosition.y for t in p['ts'][1:])
    if any(t.m_LocalScale.x != 1 or t.m_LocalScale.y != 1 for t in p['ts'][1:-1]):
        raise ValueError(f'{p["scene"]}: a scaled area above the piece: the box needs its scale')
    rs = root.m_LocalScale
    wx, wy = root.m_LocalPosition.x + lx * rs.x, root.m_LocalPosition.y + ly * rs.y
    wx, wy = wx + p.get('dx', 0), wy + p.get('dy', 0)   # an island where the site lays it (SEA_PLACE)
    cx, cy = (wx - ox) * ppu, (oy - wy) * ppu
    s = p['full'] if p['state'] == ROUGH and p['full'] is not None else p['own']
    if s is None:
        return [round(cx, 1), round(cy, 1), 0, 0]
    w = s.m_Rect.width / s.m_PixelsToUnits * me.m_LocalScale.x * rs.x * ppu
    h = s.m_Rect.height / s.m_PixelsToUnits * me.m_LocalScale.y * rs.y * ppu
    if w <= 0 or h <= 0:
        # The game mirrors a point in a flipped piece (its size comes out negative); ROOMS' readers
        # take a box's width and height as positive. None is flipped in 1.0.30000.
        raise ValueError(f'{p["scene"]}: a flipped map piece: ROOMS and js/rooms.js mapPoint need it handled')
    return [round(cx - w / 2, 1), round(cy - h / 2, 1), round(w, 1), round(h, 1)]


JOIN = (0.92, 1.08)   # two partly covered pixels whose coverages add up to about one: a join
OVERLAP = 1.5         # up to this, two facing edges that add up to more than one: a join placed a fraction over
EDGE = (8, 247)       # partly covered: the fills are 254 or 255, and below 8 a pixel's colour is a guess


def close_joins(looks, which, f, W):
    """Where two pieces meet edge to edge (a room's parts along their cut, two rooms that touch),
    each drawing has the pixel on the line partly covered, a coverage and its complement: the
    drawing whose edge falls 0.25 of the way in has 0.25 there, its neighbour 0.75. Drawn one over
    the other, they cover it 0.25 + 0.75 × 0.75, not 1, and the black under them shows through
    along the whole join (up to a quarter of it: Library_09_top against Enclave_bridge_left).
    Each drawing is smoothed on its own, so only here, where all of them are known, can this be
    put right: on such a pixel the piece the game draws later (its neighbour is under it) takes
    both coverages and their colours, mixed by them, so the two cover it whole together as one
    drawing of both would; alone, its edge is at most a pixel harder. So too where two edges
    face each other (their drawings on opposite sides of the pixel) and add up to a little more
    than one (up to OVERLAP): placed to the fraction, the two drawings overlap there by part of a
    pixel, which the fine drawing shows (Library_09_top's 191 and Enclave_bridge_left's 128 of
    255 made 223, a darker line along the join), and one drawing of both would cover it whole.
    Other pixels partly covered by two pieces are overlaps or gaps, and are left as they are; so are drawings of the same piece (its sprites and tints are alternatives, never
    drawn together). `which` is the drawing at `f` pixels a map pixel ('im', 'hd'); W the map's
    width. Returns how many pixels it closed."""
    import numpy as np
    idx, px, own, grad = [], [], [], []
    for i, lk in enumerate(looks):
        a = np.asarray(lk[which], dtype=np.int64)
        ys, xs = np.nonzero((a[:, :, 3] >= EDGE[0]) & (a[:, :, 3] <= EDGE[1]))
        idx.append((ys + lk['y'] * f) * (W * f) + xs + lk['x'] * f)
        px.append(a[ys, xs])
        own.append(np.full(len(ys), i))
        # Which way the drawing lies from the pixel: towards where its coverage grows.
        al = np.pad(a[:, :, 3], 1)
        grad.append(np.stack([al[ys + 1, xs + 2] - al[ys + 1, xs], al[ys + 2, xs + 1] - al[ys, xs + 1]], axis=1))
    idx, px, own, grad = np.concatenate(idx), np.concatenate(px), np.concatenate(own), np.concatenate(grad)
    o = np.argsort(idx, kind='stable')
    idx, px, own, grad = idx[o], px[o], own[o], grad[o]
    starts = np.flatnonzero(np.r_[True, idx[1:] != idx[:-1]])
    ends = np.r_[starts[1:], len(idx)]
    lo, hi = JOIN[0] * 255, JOIN[1] * 255
    fix = {}   # look → {pixel: (r, g, b, a)}
    for s, e in zip(starts[ends - starts >= 2], ends[ends - starts >= 2]):
        es = [(looks[own[k]]['rank'], own[k], px[k], grad[k]) for k in range(s, e)]
        for rl, il, pl, gl in es:
            for re_, ie, pe, ge in es:
                al_, ae = int(pl[3]), int(pe[3])
                facing = int(gl[0]) * int(ge[0]) + int(gl[1]) * int(ge[1]) < 0
                if re_ < rl and (lo <= al_ + ae <= hi or (facing and hi < al_ + ae <= OVERLAP * 255)):
                    rgb = [round((int(pl[c]) * al_ + int(pe[c]) * ae) / (al_ + ae)) for c in range(3)]
                    fix.setdefault(il, {})[int(idx[s])] = tuple(rgb) + (min(255, al_ + ae),)
                    break
    n = 0
    for i, at in fix.items():
        lk = looks[i]
        a = np.array(lk[which])
        for k, v in at.items():
            y, x = divmod(k, W * f)
            a[y - lk['y'] * f, x - lk['x'] * f] = v
            n += 1
        lk[which] = Image.fromarray(a, 'RGBA')
    return n


HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')


# Pieces for a place no game gets to, so no save ever maps them (none of the author's 94 does, read on
# 13-Dec-2026, half of them past Act 3), and the Map drew them faint for good, as if they were left to find:
NOWHERE = {
    'Belltown_06_fisher',   # Belltown_06's attic, shut on all sides but its door, to Belltown_Room_Fisher, a scene the game doesn't have
    'Cog_11_Destroyed',     # past Hang_08's «right2», a door switched off to a scene the game doesn't have
}


def submersible_at(aa, scene):
    """Where the Seaswimmer lies in a scene, in the scene's units: the one SUBMERSIBLE of its bundle."""
    env = UnityPy.load(os.path.join(aa, 'scenes_scenes_scenes', scene.lower() + '.bundle'))
    found = []
    for o in env.objects:
        if o.type.name != 'GameObject':
            continue
        go = o.read()
        if go.m_Name != SUBMERSIBLE:
            continue
        comps = [(getattr(c, 'component', c)).deref() for c in go.m_Components]
        t = next(c.read() for c in comps if c.type.name == 'Transform')
        x = y = 0.0
        while t:
            x = x * t.m_LocalScale.x + t.m_LocalPosition.x
            y = y * t.m_LocalScale.y + t.m_LocalPosition.y
            t = t.m_Father.read() if t.m_Father.m_PathID else None
        found.append((x, y))
    if len(found) != 1:
        raise ValueError(f'{scene}: {len(found)} {SUBMERSIBLE}, not one: where its Seaswimmer stop goes needs reading again')
    return found[0]


def main(game):
    aa = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64')
    atl = os.path.join(aa, 'atlases_assets_assets', 'sprites', '_atlases')
    mono = next(f for f in os.listdir(aa) if f.endswith('_monoscripts.bundle'))   # the scripts' class names
    env = UnityPy.load(os.path.join(aa, 'maps_assets_all.bundle'), os.path.join(atl, 'hornet_map.spriteatlas.bundle'),
                       os.path.join(atl, 'hornet_map_patch.spriteatlas.bundle'), os.path.join(aa, mono))
    CLASS, BYFILE, T = {}, {}, {}
    for o in env.objects:
        BYFILE.setdefault(o.assets_file.name.lower(), {})[o.path_id] = o
        if o.type.name == 'MonoScript':
            CLASS[o.path_id] = o.read().m_ClassName
        if o.type.name in ('Transform', 'RectTransform'):
            T[o.path_id] = o.read()
    go_name = {}

    def chain(t):
        out = []
        while t is not None:
            out.append(t)
            f = t.m_Father.m_PathID
            t = T.get(f) if f else None
        return list(reversed(out))   # root first

    def names_of(t):
        return [x.m_GameObject.read().m_Name for x in chain(t)]

    def world(ts):
        x = y = 0.0
        sx = sy = 1.0
        for t in ts:
            lp, ls = t.m_LocalPosition, t.m_LocalScale
            x, y = x + lp.x * sx, y + lp.y * sy
            sx, sy = sx * ls.x, sy * ls.y
        return x, y, sx, sy

    for t in T.values():
        go_name[t.m_GameObject.m_PathID] = t
    behaviours = {}   # GameObject's path id → [(class, type tree, object)]
    for o in env.objects:
        if o.type.name == 'MonoBehaviour':
            tree = o.read_typetree()
            behaviours.setdefault(tree['m_GameObject']['m_PathID'], []).append((CLASS.get(tree['m_Script']['m_PathID']), tree, o))

    # The areas: which bool shows each (GameMap.mapZoneInfo), and how it moves (PositionConditions).
    zone_bool, zone_moves = {}, {}
    for gid, bs in behaviours.items():
        for cls, tree, o in bs:
            if cls == 'GameMap':
                for z in tree['mapZoneInfo']:
                    for p in z['Parents']:
                        t = go_name.get(p['Parent']['m_PathID'])
                        if t is not None:
                            zone_bool[names_of(t)[-1]] = p['PlayerDataBool'] or None
            elif cls == 'PositionConditions':
                t = go_name[gid]
                ns = names_of(t)
                if len(ns) == 2 and ns[0] == 'Game_Map_Hornet':
                    zone_moves[ns[1]] = [[rule(q['Condition']), q['Offset']['x'], q['Offset']['y'], q['Scale']['x'], q['Scale']['y']]
                                         for q in tree['positionsOrdered']]
    # The open sea's islands (SEA): each GameMapIsolatedSceneGroup, root / zone / island, shown by
    # its zone's map, and named as the game names it on its own map (areaNameOverride).
    isles = {}
    for gid, bs in behaviours.items():
        for cls, tree, o in bs:
            if cls == 'GameMapIsolatedSceneGroup':
                ns = names_of(go_name[gid])
                if len(ns) != 3 or ns[1] not in SEA:
                    raise ValueError(f'an island off the open sea\'s zones: {"/".join(ns)}')
                isles[ns[2]] = {'zone': ns[1], 'name': tree['areaNameOverride']['Key']}
                zone_bool[ns[2]] = zone_bool.get(ns[1])
    if set(isles) != set(SEA_PLACE):
        raise ValueError(f'the open sea\'s islands are {sorted(isles)}: SEA_PLACE needs reading again')

    # The pieces: Game_Map_Hornet / <area> / <piece>, with the GameMapScene's rules.
    pieces, pins, caravans, stops, moored = [], [], [], [], []
    sea_out = set()
    by_id = {}
    for o in env.objects:
        if o.type.name != 'GameObject':
            continue
        go = o.read()
        comps = [(getattr(c, 'component', c)).deref() for c in go.m_Components]
        tr = next((c.read() for c in comps if c.type.name in ('Transform', 'RectTransform')), None)
        sr = next((c.read() for c in comps if c.type.name == 'SpriteRenderer'), None)
        if tr is None:
            continue
        ts = chain(tr)
        names = [t.m_GameObject.read().m_Name for t in ts]
        # A zone inside another (1.1.33339 put the High Halls' Hang, HasHangMap, inside Cog): read as
        # an area of its own, as before; its transforms stay in ts, for its place on the map.
        if len(names) >= 3 and names[0] == 'Game_Map_Hornet' and names[2] in zone_bool and names[2] != names[1]:
            names = [names[0]] + names[2:]
        # An island: root / zone / island / … read as root / island / …, an area of its own; anything
        # else in the sea's zones, left out.
        if len(names) >= 2 and names[0] == 'Game_Map_Hornet' and names[1] in SEA:
            if len(names) < 3 or names[2] not in isles:
                if len(names) == 3:
                    sea_out.add('/'.join(names[1:]))
                continue
            names = [names[0]] + names[2:]
        # A Seaswimmer stop: Game_Map_Hornet / <area> / <room> / … / Boat Pin.
        if BOAT_PIN.match(go.m_Name) and sr is not None and len(names) >= 4 and names[0] == 'Game_Map_Hornet':
            area = names[1]
            if area not in STOP_LIT and area not in STOP_ALWAYS:
                raise ValueError(f'a Seaswimmer stop in {area}: STOP_LIT needs reading again')
            x, y, _, _ = world(ts)
            stops.append({'scene': names[2], 'area': area, 'x': x, 'y': y, 'lit': ['flag', STOP_LIT[area]] if area in STOP_LIT else None})
            continue
        # Where the Seaswimmer is moored: Game_Map_Hornet / <area> / <room>_sub, a point with no drawing.
        if MOORED.match(go.m_Name) and sr is None and len(names) == 3 and names[0] == 'Game_Map_Hornet':
            x, y, _, _ = world(ts)
            moored.append({'scene': names[2], 'area': names[1], 'x': x, 'y': y})
            continue
        # A pin: Game_Map_Hornet / <area> / <room> / … / <kind> Pin.
        m = PIN.match(go.m_Name)
        if m and sr is not None and len(names) >= 4 and names[0] == 'Game_Map_Hornet':
            lit = here = None
            caravan = m.group(2) in (' Caravan', ' Pre')
            for cls, tree, _ in behaviours.get(o.path_id, []):
                if 'materialCondition' in tree:
                    lit = condition(tree['materialCondition'])
                if caravan and cls == 'DeactivatePlayerDataTest':
                    here = caravan_here(tree['test'])
            if caravan and not here:
                raise ValueError(f'a caravan bench that never goes: {"/".join(names)}')
            x, y, _, _ = world(ts)
            pins.append({'kind': PIN_KIND[m.group(1)], 'scene': names[2], 'area': names[1], 'x': x, 'y': y, 'lit': lit, 'here': here, 'caravan': caravan})
            continue
        if CARAVAN_PIN.match(go.m_Name) and sr is not None and len(names) >= 4 and names[0] == 'Game_Map_Hornet':
            test = next((tree['test'] for cls, tree, _ in behaviours.get(o.path_id, []) if cls == 'DeactivatePlayerDataTest'), None)
            if not test:
                raise ValueError(f'a caravan pin that never goes: {"/".join(names)}')
            x, y, _, _ = world(ts)
            caravans.append((names[2], x, y) + caravan_pin(test))
            continue
        if sr is None or len(names) != 3 or names[0] != 'Game_Map_Hornet' or names[1] in NOT_AREAS:
            continue
        bs = behaviours.get(o.path_id, [])
        gms = next((tree for cls, tree, _ in bs if cls == 'GameMapScene'), None)
        gms_o = next((ob for cls, tree, ob in bs if cls == 'GameMapScene'), None)
        try:
            own = sr.m_Sprite.read()
        except Exception:
            own = None   # a room with no drawing of its own (Halfway_01): kept as a point
        if own is not None and own.m_Name.startswith(ICONS):
            continue
        p = {'scene': names[2], 'area': names[1], 'own': own, 'color': (sr.m_Color.r, sr.m_Color.g, sr.m_Color.b),
             'renderer': bool(sr.m_Enabled), 'active': bool(go.m_IsActive), 'ts': ts, 'state': FULL, 'full': None,
             'alt_sprites': [], 'alt_colors': [], 'hide': False, 'off': False, 'parent': None, 'ifall': [], 'gid': o.path_id}
        if gms is not None:
            p['state'] = gms['initialState']
            p['full'] = resolve(gms_o, gms['fullSprite'], BYFILE) if gms['fullSprite']['m_PathID'] else None
            p['alt_sprites'] = [(rule(a['Condition']), resolve(gms_o, a['Sprite'], BYFILE)) for a in gms['altFullSprites']]
            p['alt_colors'] = [(rule(a['Condition']), (a['Color']['r'], a['Color']['g'], a['Color']['b'])) for a in gms['altColors']]
            # hideCondition only counts with tests (OnEnable checks TestGroups.Length).
            p['hide'] = rule(gms['hideCondition']) if (gms['hideCondition'].get('TestGroups') or []) else False
            p['parent'] = gms['mappedParent']['m_PathID'] or None
            p['ifall'] = [x['m_PathID'] for x in gms['mappedIfAllMapped'] if x['m_PathID']]
        offs = []
        for cls, tree, _ in bs:
            if cls == 'DeactivatePlayerDataTest':
                offs.append(rule(tree['test']))
            elif cls == 'DeactivateIfPlayerdataFalse':
                if tree['objectToDeactivate']['m_PathID']:
                    raise ValueError(f'{names[2]}: DeactivateIfPlayerdataFalse switches off another object')
                if tree['boolName'] not in FREE:
                    raise KeyError(f'a map rule reads {tree["boolName"]}: give it its value with no save in FREE')
                VARS.add(tree['boolName'])
                offs.append(['not', ['flag', tree['boolName']]])
        p['off'] = c_join('any', offs)
        pieces.append(p)
        by_id[o.path_id] = p
        if gms_o is not None:
            by_id[gms_o.path_id] = p   # mappedParent and mappedIfAllMapped point at the GameMapScene, not its GameObject
    for p in pieces:
        p['parent'] = by_id[p['parent']]['scene'] if p['parent'] in by_id else None
        p['ifall'] = [by_id[i]['scene'] for i in p['ifall'] if i in by_id]

    # The extent, without the few objects parked far from the map (an editor's leftovers).
    for p in pieces:
        p['x'], p['y'], p['sx'], p['sy'] = world(p['ts'])
        p['z'] = sum(t.m_LocalPosition.z for t in p['ts'])
    xs = sorted(p['x'] for p in pieces)
    pieces = [p for p in pieces if xs[5] - 30 <= p['x'] <= xs[-6] + 30]

    # Each piece's drawings: whole (each sprite × each tint the rules can give), and the sketch.
    def whole_sprite(p):
        return (p['full'] or p['own']) if p['state'] == ROUGH else p['own']
    for p in pieces:
        sprites = [(c, s) for c, s in p['alt_sprites'] if s is not None] + [(True, whole_sprite(p))]
        colors = p['alt_colors'] + [(True, p['color'])]
        p['sprites'], p['colors'] = sprites, colors
        p['looks'] = {}
        if sprites[-1][1] is None:
            continue
        for si, (_, s) in enumerate(sprites):
            for ci, (_, c) in enumerate(colors):
                p['looks'][f'{si},{ci}'] = (s, c)
        if p['state'] == ROUGH and p['own'] is not None:
            p['looks']['rough'] = (p['own'], p['color'] if p['full'] else GREY)

    # The map's frame, as before (the same pixels for ROOMS, PINS and the marks): the free-mode
    # drawing of every piece of Pharloom with one, 4 units of margin. The islands are laid out in it
    # after (SEA_PLACE), and the frame grows to hold them.
    drawn = [p for p in pieces if p['looks']]
    land = [p for p in drawn if p['area'] not in isles]
    minx = min(p['x'] for p in land) - 4
    maxx = max(p['x'] for p in land) + 4
    miny = min(p['y'] for p in land) - 4
    maxy = max(p['y'] for p in land) + 4
    W, H = round((maxx - minx) * PPU), round((maxy - miny) * PPU)

    # Each island where the site lays it: its drawing's box (every piece's whole drawing, as with no
    # save) moved, by whole pixels, to its SEA_PLACE; its pieces, pins and stops with it.
    def ink(p):
        key = f'{len(p["sprites"]) - 1},{len(p["colors"]) - 1}'
        s, c = p['looks'].get(key) or next(iter(p['looks'].values()))
        im, px, py = placed(s, c, p['x'], p['y'], p['sx'], p['sy'], minx, maxy, PPU)
        bb = im.getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox()
        return bb and (px + bb[0], py + bb[1], px + bb[2], py + bb[3])
    shift = {}
    for isle, (tx, ty) in SEA_PLACE.items():
        bbs = [b for b in (ink(p) for p in drawn if p['area'] == isle) if b]
        if not bbs:
            raise ValueError(f'{isle}: no drawing to lay out')
        x0, y0 = min(b[0] for b in bbs), min(b[1] for b in bbs)
        shift[isle] = ((tx - x0) / PPU, -(ty - y0) / PPU)
    for p in pieces:
        if p['area'] in shift:
            p['dx'], p['dy'] = shift[p['area']]
            p['x'] += p['dx']
            p['y'] += p['dy']
    for q in pins + stops + moored:
        if q['area'] in shift:
            q['x'] += shift[q['area']][0]
            q['y'] += shift[q['area']][1]

    # Each drawing at both sizes, placed on the map (in its own pixels at that size).
    raw, boxes = [], {}
    for p in drawn:
        for key, (s, c) in p['looks'].items():
            im, px, py = placed(s, c, p['x'], p['y'], p['sx'], p['sy'], minx, maxy, PPU)
            # ROOMS: the box the game places a point of the scene by (bounds_box), the first piece of
            # that name with a drawing (the pieces that share a name are parts, not scenes).
            if key == f'{len(p["sprites"]) - 1},{len(p["colors"]) - 1}':
                boxes.setdefault(p['scene'], bounds_box(p, minx, maxy, PPU) + [p['area']])
            hd, hpx, hpy = placed(s, c, p['x'], p['y'], p['sx'], p['sy'], minx, maxy, PPU * HD)
            raw.append((p, key, im, px, py, hd, hpx, hpy))

    # Each drawing's tight box on the map (in PPU pixels) and its place in the sheet: everything
    # either size draws, so that no soft edge or fade is cut along the box (a fine drawing cropped
    # to the coarse one's box lost the faintest pixels of its fades in a straight line).
    rank = {p['gid']: i for i, p in enumerate(sorted(pieces, key=lambda p: -p['z']))}   # the game's order
    looks = []
    for p, key, im, px, py, hd, hpx, hpy in raw:
        p.setdefault('cells', {})
        # A drawing with nothing to see (no pixel above 4 in 255) is no drawing.
        if not im.getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox():
            continue
        bb, bh = im.getchannel('A').getbbox(), hd.getchannel('A').getbbox()
        x0, y0 = px + bb[0], py + bb[1]
        x1, y1 = px + bb[2], py + bb[3]
        if bh:
            x0, y0 = min(x0, (hpx + bh[0]) // HD), min(y0, (hpy + bh[1]) // HD)
            x1, y1 = max(x1, -(-(hpx + bh[2]) // HD)), max(y1, -(-(hpy + bh[3]) // HD))
        w, h = x1 - x0, y1 - y0
        # The fine drawing cropped to the same box, twice as big (its own rounding aside).
        hd = hd.crop((x0 * HD - hpx, y0 * HD - hpy, x1 * HD - hpx, y1 * HD - hpy))
        p['cells'][key] = len(looks)
        looks.append({'x': x0, 'y': y0, 'w': w, 'h': h, 'im': im.crop((x0 - px, y0 - py, x1 - px, y1 - py)), 'hd': hd,
                      'rank': rank[p['gid']], 'area': p['area']})
    for p in pieces:
        if not p['looks']:
            boxes.setdefault(p['scene'], bounds_box(p, minx, maxy, PPU) + [p['area']])   # no drawing: its point
    for q in moored:
        boxes.setdefault(q['scene'], [round((q['x'] - minx) * PPU, 1), round((maxy - q['y']) * PPU, 1), 0, 0, q['area']])
    # The frame grows east (and down) to hold the islands, SEA_MARGIN to spare.
    sea = [lk for lk in looks if lk['area'] in isles]
    W = max(W, max(lk['x'] + lk['w'] for lk in sea) + round(SEA_MARGIN * PPU))
    H = max(H, max(lk['y'] + lk['h'] for lk in sea) + round(SEA_MARGIN * PPU))
    # Where two pieces meet edge to edge, each drawing's pixel on the line is partly covered, and
    # drawn one over the other they cover it less than whole: a dark line along every such join.
    joined = close_joins(looks, 'im', 1, W), close_joins(looks, 'hd', HD, W)

    # pieces.webp: the drawings on shelves, tallest first, SHEET_W wide; pieces-hd.webp the same,
    # twice as big.
    order = sorted(range(len(looks)), key=lambda i: (-looks[i]['h'], i))
    cx = cy = shelf = 0
    for i in order:
        lk = looks[i]
        if cx + lk['w'] > SHEET_W:
            cx, cy, shelf = 0, cy + shelf + GAP, 0
        lk['sx'], lk['sy'] = cx, cy
        cx += lk['w'] + GAP
        shelf = max(shelf, lk['h'])
    SW, SH = SHEET_W, cy + shelf
    sheet = Image.new('RGBA', (SW, SH), (0, 0, 0, 0))
    sheet_hd = Image.new('RGBA', (SW * HD, SH * HD), (0, 0, 0, 0))
    for lk in looks:
        sheet.paste(lk['im'], (lk['sx'], lk['sy']))
        sheet_hd.paste(lk['hd'], (lk['sx'] * HD, lk['sy'] * HD))

    # The pieces that only exist once the Cradle has fallen: the destroyed ones (no rule of their
    # own: the game maps each once Hornet is in it, in Act 3). With no save they're left out; a
    # save maps them or not.
    # js/map.js PIECES, in the order the game draws them: every piece has the same sorting layer
    # and order, so its orthographic camera draws the farthest first (the largest z) and the
    # nearest over them (Song_09b over Song_09b_top, its broken top edge showing); a tie keeps the
    # bundle's order.
    cells = [[lk['x'], lk['y'], lk['w'], lk['h'], lk['sx'], lk['sy']] for lk in looks]
    lost = NOWHERE - {p['scene'] for p in pieces}
    if lost:
        sys.exit(f"{', '.join(sorted(lost))}: no such map piece any more (NOWHERE needs reading again)")
    PIECES = []
    for p in sorted(pieces, key=lambda p: -p['z']):
        if not p.get('cells'):
            continue
        e = {'s': p['scene'], 'a': p['area'], 'st': p['state']}
        n_s, n_c = len(p['sprites']), len(p['colors'])
        # The whole drawing: a cell per sprite × tint, the rules in order (the last always holds).
        e['w'] = [[p['cells'].get(f'{si},{ci}', -1) for ci in range(n_c)] for si in range(n_s)]
        if n_s > 1:
            e['ws'] = [c for c, _ in p['sprites'][:-1]]
        if n_c > 1:
            e['wc'] = [c for c, _ in p['colors'][:-1]]
        if 'rough' in p['cells']:
            e['r'] = p['cells']['rough']
        if p['hide'] is not False:
            e['hide'] = p['hide']
        if p['off'] is not False:
            e['off'] = p['off']
        if not p['renderer'] or p['scene'] in NOWHERE:
            e['dark'] = 1          # its renderer is off in the scene file, or no game gets there: never drawn
        if not p['active']:
            e['asleep'] = 1        # switched off in the scene file: only SetMapped switches it on
        if p['parent']:
            e['parent'] = p['parent']
        if p['ifall']:
            e['ifAll'] = p['ifall']
        if '_Destroyed' in p['scene']:
            e['act3'] = 1
        PIECES.append(e)

    # The areas: their bool and their moves, with the point they scale from (the area's own
    # position on the map, in pixels).
    ZONES = {}
    for area in sorted({p['area'] for p in pieces}):
        z = {'bool': zone_bool.get(area)}
        if area in zone_moves:
            t = next(p['ts'][1] for p in pieces if p['area'] == area)
            ax, ay = t.m_LocalPosition.x, t.m_LocalPosition.y
            z['at'] = [round((ax - minx) * PPU, 2), round((maxy - ay) * PPU, 2)]
            z['moves'] = [[c, round(dx * PPU, 2), round(-dy * PPU, 2), sx, sy] for c, dx, dy, sx, sy in zone_moves[area]]
        if area in isles:
            z['name'] = isles[area]['name']
        ZONES[area] = z

    # The pins in the map's pixels; one of a kind per spot and piece rule (a room's two states can
    # draw it twice). A pin in a piece that can be off is there when its piece is. The caravan's
    # last; one on the spot of another is there whenever either is (the Marrow's is the Act 3
    # bench's spot, which the game always pins; Fleatopia's "Pre" and caravan benches make one).
    rule_of = {p['scene']: json.dumps([p['hide'], p['off']]) for p in pieces}
    either = lambda a, b: None if a is None or b is None or a == ['not', b] or b == ['not', a] else ['any', a, b]
    PINS, heres = [], {}
    def add_pins(qs):
        for q in sorted(qs, key=lambda q: (q['caravan'], q['kind'], q['scene'], q['x'], q['y'])):
            px, py = round((q['x'] - minx) * PPU), round((maxy - q['y']) * PPU)
            same = next((i for i, o in enumerate(PINS) if o[0] == q['kind'] and abs(o[1] - px) < 12 and abs(o[2] - py) < 12
                         and rule_of.get(o[3]) == rule_of.get(q['scene'])), None)
            if same is not None:
                heres[same] = either(heres[same], q['here'])
                continue
            heres[len(PINS)] = q['here']
            PINS.append([q['kind'], px, py, q['scene']] + ([q['lit']] if q['lit'] else []))
    add_pins([q for q in pins if q['area'] not in isles])
    for i, h in heres.items():
        if h:
            PINS[i] += ([None] if len(PINS[i]) == 4 else []) + [h]
    # The benches the game doesn't pin: at their RestBench, placed as the game places a point of a
    # scene (bounds_box: x / width across its room's box and y / height up it, the scene's size its
    # tilemap's), as js/rooms.js mapPoint does for tools/gen-spots.js.
    seen = json.load(open(PICKUPS))
    def map_point(r, size, x, y):
        return r[0] + x / size[0] * r[2], r[1] + (1 - y / size[1]) * r[3]
    for s in UNPINNED:
        r, b, size = boxes.get(s), seen['benches'].get(s.lower()), seen['sizes'].get(s.lower())
        if not (r and r[2] and b and size) or any(o[0] == 'bench' and o[3] == s for o in PINS):
            raise ValueError(f'{s}: no room, RestBench or size to place its bench by, or the game pins it now')
        x, y = map_point(r, size, b[0], b[1])
        PINS.append(['bench', round(x), round(y), s])
    for s, (host, door, flag) in INSIDE.items():
        r, size = boxes.get(host), seen['sizes'].get(host.lower())
        if not (r and seen['benches'].get(s.lower())) or any(o[3] == s for o in PINS):
            raise ValueError(f'{s}: no room or RestBench to place its bench by, or the game pins it now')
        if door:
            at = next((e for e in seen['pd'].get(door, []) if e[0] == host.lower() and isinstance(e[3], (int, float))), None)
            if not (r[2] and size and at):
                raise ValueError(f'{s}: no door {door} in {host} to place its bench by')
            x, y = map_point(r, size, at[3], at[4])
        else:
            x, y = r[0], r[1]   # a room with no drawing: the point where the game places it
        PINS.append(['bench', round(x), round(y), s, ['flag', flag]])
    # The caravan's own pin, one per stop, in the order of its stops (CaravanTroupeLocation).
    if sorted(c[3][2] for c in caravans) != [0, 1, 2, 3]:
        raise ValueError(f'the caravan\'s pins are not one per stop: {caravans}')
    for s, x, y, here, lit in sorted(caravans, key=lambda c: c[3][2]):
        PINS.append(['caravan', round((x - minx) * PPU), round((maxy - y) * PPU), s, lit, here])
    # The open sea's last (1.1.33339), so no pin before moves: the islands' benches, then the
    # Seaswimmer's stops (kind seaswimmer), the Bay's first, the islands' as SEA_PLACE lists them.
    n = len(PINS)
    add_pins([q for q in pins if q['area'] in isles])
    if any(heres.get(i) for i in range(n, len(PINS))):
        raise ValueError('a Flea Caravan bench at sea: its here needs writing')
    order = ['Pharloom_Bay'] + list(SEA_PLACE)
    if sorted(q['area'] for q in stops) != sorted(order[:1] + [a for a in SEA_PLACE if a != 'Galleon']):
        raise ValueError(f'the Seaswimmer\'s stops are {sorted(q["area"] for q in stops)}: STOP_LIT needs reading again')
    for q in sorted(stops, key=lambda q: order.index(q['area'])):
        scene = q['scene']   # the pin's piece, a part of its scene (Bay_01_Main → Bay_01)
        while scene.lower() not in seen['sizes'] and '_' in scene:
            scene = scene[:scene.rindex('_')]
        r, size = boxes.get(scene), seen['sizes'].get(scene.lower())
        if not (r and r[2] and size):
            raise ValueError(f'{q["scene"]}: no room or size to place its Seaswimmer stop by')
        x, y = map_point(r, size, *submersible_at(aa, scene))
        PINS.append(['seaswimmer', round(x), round(y), q['scene']] + ([q['lit']] if q['lit'] else []))

    out = os.path.join(ROOT, 'assets', 'map')
    os.makedirs(out, exist_ok=True)
    # Lossless: lossy, every drawing's edge pixels were coded against what lay beside it in the
    # sheet (another drawing, the gap), and where two drawings meet on the map one came out lighter
    # and the other darker, a line along the join; its fills were blotched and its colours ran.
    sheet.save(os.path.join(out, 'pieces.webp'), 'WEBP', lossless=True, quality=100, method=6)
    sheet_hd.save(os.path.join(out, 'pieces-hd.webp'), 'WEBP', lossless=True, quality=100, method=6)
    data = {'W': W, 'H': H, 'PPU': PPU, 'ROOMS': dict(sorted(boxes.items())), 'PINS': PINS,
            'PIECES': PIECES, 'CELLS': cells, 'SW': SW, 'SH': SH, 'ZONES': ZONES,
            'VARS': sorted(VARS), 'FREE': {k: FREE[k] for k in sorted(VARS)}}
    src = ("/* js/map.js — Pharloom's map piece by piece, as the game's map screen draws it, and where each\n"
           "   room is on it. GENERATED by tools/extract-map.py from the game's own files (the map\n"
           "   screen's tree and its code; the rules are in its header): not edited by hand.\n"
           "   W, H: the map's size in pixels; PPU: its pixels per world unit.\n"
           "   ROOMS: scene → [x, y, w, h, area] in the map's pixels (the area as the game names its\n"
           "   branch of the map: Bone, Crawl, Dock…): the box the game places a point of the scene by\n"
           "   (GameMap.GetMapPosition: its piece's BoundsSprite by its scale, centred on its place; the\n"
           "   drawing's canvas), to a tenth of a pixel; w = h = 0 for a room with no drawing of its own,\n"
           "   a point where the game places it (Bay_01_sub and its kind: Hornet inside the Seaswimmer\n"
           "   moored there, js/rooms.js sceneIn).\n"
           "   PINS: [kind, x, y, scene, lit?, here?]: the game's own pins for the benches, the Bellways and\n"
           "   the Ventrica stations (kind: bench, bellway, ventrica), and what lights one (the station\n"
           "   unlocked, the toll paid) in js/collectibles.js's form; a plain bench has none (null when\n"
           "   here follows). A pin is there when its scene's piece is; a Flea Caravan bench's here is\n"
           "   where the caravan has to be, a rule over CaravanTroupeLocation. The caravan's come after\n"
           "   the rest, then the Songclave's and the Bellhome's benches, which the game doesn't pin, then\n"
           "   the Flea Caravan's own pin at each of its four stops (kind: caravan; lit once seen). The open\n"
           "   sea's come last: its islands' benches, then the Seaswimmer's stops (kind: seaswimmer; lit as\n"
           "   its travel map shows the stop, DiscoveredLocation_*), each where the Seaswimmer lies in its\n"
           "   scene: the game's pin does for the Boatbug too, and the Bay's is on her end of the dock.\n"
           "   PIECES: each map piece, in the order the game draws them (the farthest first): s its\n"
           "   scene, a its area, st its first state (0 Hidden, 1 Rough,\n"
           "   2 Full); w its whole drawing, a CELLS index per sprite (ws: the rules of all but the last)\n"
           "   and tint (wc), -1 for none; r its rough sketch; hide (hideCondition), off (switched off),\n"
           "   dark (its renderer off, or a place no game gets to), asleep (switched off until mapped), parent (mappedParent), ifAll\n"
           "   (mappedIfAllMapped), act3 (only once the Cradle has fallen: left out with no save).\n"
           "   The rules: true, or ['flag', f], ['is', f, v], ['has', f, v], ['lt', f, v], ['gt', f, v],\n"
           "   'not', 'all', 'any', over VARS.\n"
           "   CELLS: [x, y, w, h, sx, sy]: a drawing's box on the map and its place in\n"
           "   assets/map/pieces.webp (SW × SH; pieces-hd.webp is twice as big).\n"
           "   ZONES: area → { bool: the playerData bool that shows it (none: never shown), at: the\n"
           "   point it scales from and moves: [rule, dx, dy, scale x, scale y], the first that holds;\n"
           "   name: an island's, the game's text key it's named by (the open sea's ten, each an area of\n"
           "   its own, laid out east of Pharloom by the site: the game shows one at a time) }.\n"
           "   VARS: the playerData fields the rules read; FREE: their values with no save. */\n"
           "(() => {\n  'use strict';\n  const SS = globalThis.SS || (globalThis.SS = {});\n"
           f"  SS.map = {json.dumps(data, separators=(',', ':'))};\n"
           "  if (typeof module !== 'undefined' && module.exports) module.exports = SS.map;\n})();\n")
    # The Map admin's fixes keyed by a PINS index follow their pins (tools/follow-fixes.js): it checks
    # the new file before js/map.js is replaced, and stops here if a fix can't follow.
    new = os.path.join(ROOT, 'js', 'map.js.new')
    open(new, 'w').write(src)
    if subprocess.run(['node', os.path.join(ROOT, 'tools', 'follow-fixes.js'), 'map', new]).returncode:
        os.remove(new)
        sys.exit('js/map.js not written: a fix in js/map-fixes.js can\'t follow its pin')
    os.replace(new, os.path.join(ROOT, 'js', 'map.js'))
    kb = lambda f: os.path.getsize(os.path.join(out, f)) // 1024
    print(f'left out, in the open sea\'s zones but on no island: {", ".join(sorted(sea_out)) or "nothing"}')
    print(f'{len(PINS)} pins ({", ".join(f"{sum(q[0] == k for q in PINS)} {k}" for k in [*PIN_KIND.values(), "caravan", "seaswimmer"])}), '
          f'{len(PIECES)} pieces ({len(cells)} drawings), {len(boxes)} rooms, {len(ZONES)} areas, map {W} × {H} px; '
          f'assets/map/pieces.webp {SW} × {SH} ({kb("pieces.webp")} KB), pieces-hd.webp ({kb("pieces-hd.webp")} KB); '
          f'rules read {", ".join(sorted(VARS))}; joins closed: {joined[0]} pixels, {joined[1]} close up')

    # A check (not written): every piece as it shows with no save, over the map, to set against
    # the earlier single image (assets/map/rooms.webp, when it's still there).
    if len(sys.argv) > 2:
        flat = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        for e in PIECES:
            if e.get('act3') or e.get('dark') or holds(e.get('hide', False), FREE) or holds(e.get('off', False), FREE):
                continue
            si = next(i for i, c in enumerate(e.get('ws', []) + [True]) if holds(c, FREE))
            ci = next(i for i, c in enumerate(e.get('wc', []) + [True]) if holds(c, FREE))
            c = e['w'][si][ci]
            if c < 0:
                continue
            x, y, w, h, sx, sy = cells[c]
            flat.alpha_composite(sheet.crop((sx, sy, sx + w, sy + h)), (x, y))
        flat.save(sys.argv[2])
        print('free-mode drawing →', sys.argv[2])


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit('usage: extract-map.py "<Steam>/steamapps/common/Hollow Knight Silksong" [check.png]')
    main(sys.argv[1])
