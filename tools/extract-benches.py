"""tools/extract-benches.py — which bench each bench room has, from the game's own files, into
js/benches.js, and the pictures of those the wiki doesn't give into assets/benches/: Your game's
card sits Hornet on the bench the save rests at (js/app-home.js).
Needs the game installed and UnityPy, as tools/extract-map.py:
    /tmp/unitypy/bin/python tools/extract-benches.py "<Steam>/steamapps/common/Hollow Knight Silksong"
after `npm run art` (it measures the seat on the pictures in assets/benches/). Re-run after a
patch that adds or moves benches; it takes a while (it opens every scene and every bundle once).

Where it is (read on 28-Sep-2026, patch 1.0.30000): each scene is a bundle of its own in
scenes_scenes_scenes/ (tools/extract-graph.py), and a bench is a GameObject named RestBench (or
«RestBench (1)», «RestBench Festival»…) whose SpriteRenderer draws it: `bone_bench_basic` in
Bone_04, `weaver_bench` in the Abyss. The sprite sits in another bundle (an atlas), named by its
CAB id, so every non-scene bundle is indexed first. In some rooms the RestBench draws nothing and
the bench is loose sprites around it (the Flea Caravan's two, the Cogwork retractor's five, the
Songclave's back and front): those rooms are named by hand in SCENE, from the sprites they hold.

The pictures are the wiki's (Bench_SS_<Style>.png on «Bench (Silksong)», tools/fetch-art.js):
the game's own art, with the benches of several pieces put together. STYLE says which one each
game sprite is, matched by eye on both (28-Sep-2026). A room whose sprite isn't in STYLE, or
that's in neither table, is left out, and the card draws Bone Bottom's, the first bench. Not told
apart: a bench's states (Songclave's and the Huntress's broken in Act 3, Choral Chambers' and
High Halls' cloth, the Slab's snow, Pharloom Bay's after the Captain's assault), each room keeps
the one it's drawn with.

Sea of Sorrow's benches (1.1.33339, read on 12-Dec-2026) aren't on the wiki, and seven of
Pharloom's weren't here (the wiki has them, but refuses scripts its files at times). GAME draws
those from the game: the bench's sprite, or the pieces it's made of, each where its scene puts it
and the farthest first, at the sprites' own 64 pixels a unit (the wiki's scale), with no tint,
trimmed to what's drawn. The Seaswimmer's is the chair before its wheel. At the islands' shores, on the raft
and out on the water she rests aboard the Boatbug (RestBench_Boat); in Pharloom Bay, which has that
and a bench of its own, the Bay's is drawn. """
import json, math, os, sys, warnings
import UnityPy
from PIL import Image

warnings.filterwarnings('ignore')
UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'   # Unity 6 strips its version from the bundles
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'js', 'benches.js')
ART = os.path.join(ROOT, 'assets', 'benches')

# The game's sprite → the wiki's picture (assets/benches/<id>.png).
STYLE = {
    'bone_bench_basic': 'bone-bottom', 'bone_bench_basic_repaired': 'bone-bottom-repaired',
    'bonebench_hornet': 'ruined-chapel', 'ant_bench_basic': 'ant', 'bed_depress0000': 'bellhome',
    'belltown_bench': 'bellhart', 'bell_bench_appear0008': 'toll', 'bell_bench_swamp_collapse': 'toll',
    'Coral_structure_0008_8_bench': 'coral-tower', 'coral_crust_bench': 'coral', 'cradle_rock_bench': 'cradle',
    'diving_bell_interior__0004_1': 'diving-bell', 'diving_bell_interior__0004_1_broken': 'diving-bell-broken',
    'greymoor_standard_bench': 'wisp-thicket', 'hang_bench_0000_1': 'high-halls', 'hang_bench_0000_1_arborium': 'memorium',
    'jail_extra_0004_cage_bench': 'jail', 'library_rest_bench_0000_1': 'whispering-vaults',
    'moss_table_break_0002_table_02_bench': 'mosshome', 'phantom_organ_0008_1': 'organ',
    'pilgrims_rest__0007_8': 'pilgrims-rest', 'pneumatic_tube_extra_thin_pipe_0001_1_angle_bench': 'terminus',
    'Room_Umbrella_0008_16': 'umbrella', 'sc_bench_front': 'songclave', 'sc_fountain_bench': 'choral-chambers',
    'swamp_bench_single': 'bilewater', 'understore_bench': 'toll-underworks', 'understore_bench_peak': 'mount-fay',
    'understore_bench_simple': 'deep-docks', 'ward_long_bench_0000_1': 'whiteward',
    'weaver_bench': 'weavenest', 'weaver_bench_front': 'weavenest', 'weaver_bench_moss': 'weavenest-moss',
    'crank_bench': 'architect',
    # Sea of Sorrow's (GAME).
    'barnacle_bench_clean': 'pharloom-bay', 'barnacle_bench': 'pharloom-bay', 'barnacle_town_extended_0011_n_base': 'bay-house',
    'boat_travel_0003_bench': 'boatbug', 'submersible_interior_0004_seat_base': 'seaswimmer',
    'town_bench': 'fort-house', 'boat_travel_0003_bench_mid': 'scourers-fort', 'boat_travel_0003_bench_wide': 'scourers-fort-cloth',
    'barnacle_steel_bench': 'gamorga', 'barnacle_bay_tavern_0028_bar_stool_hornet_bench': 'salty-shell',
    'bay_mansion_bench': 'saltbreak-manor', 'barnacle_ship_bench': 'dauntilus', 'barnacle_ship_bench_kelp': 'drowned-ship',
    'barnacle_kelp_floor_flat_corner_kelp_bench': 'drowned-depths',
}
# Rooms whose RestBench draws nothing: the bench their loose sprites make.
SCENE = {
    'aqueduct_05_caravan': 'caravan', 'aqueduct_05_festival': 'caravan', 'greymoor_08_caravan': 'caravan',
    'coral_judge_arena': 'caravan', 'crawl_08': 'caravan', 'cog_bench': 'cog-retractor', 'halfway_01': 'halfway-home',
    'room_huntress': 'huntress', 'room_pinstress': 'pinstress', 'shadow_18': 'bilehaven', 'song_enclave': 'songclave',
    'sprintmaster_cave': 'sprintmaster',
    # Drawn here (GAME).
    'clover_20': 'verdania', 'dock_10': 'sauna', 'dust_11': 'styx', 'greymoor_02': 'tent-greymoor', 'peak_02': 'tent-mount-fay',
    'tut_04': 'shaman',
}
# The pictures drawn from the game: id → the scene it's drawn from, and its pieces' sprites (of a
# piece there twice, a state's or its lit copy, the one nearest the RestBench).
GAME = {
    'shaman': ('tut_04', ['bone_church_plinth_0001_1']),
    'styx': ('dust_11', ['silk_farm__0005_1_mid_bench_back', 'silk_farm__0005_1_empty']),
    'sauna': ('dock_10', ['sauna_bits_0005_1']),
    'architect': ('under_17', ['crank_bench_0001_1', 'crank_bench', 'crank_bench_0004_1']),
    'tent-greymoor': ('greymoor_02', ['grey_0000_stone_sit', 'tent_rug_top']),
    'tent-mount-fay': ('peak_02', ['peak__0069_1_rock', 'peak_tent_rug']),
    'verdania': ('clover_20', ['clover_gate_arches_0004_1_top_map_board_break_base']),
    'pharloom-bay': ('bay_01', ['barnacle_bench_clean']),
    'bay-house': ('bay_house', ['barnacle_town_extended_0011_n_backing', 'barnacle_town_extended_0011_n_base']),
    'boatbug': ('bay_island_twins', ['boat_travel_0003_bench']),
    'seaswimmer': ('bay_submersible', ['submersible_interior_0006_chair_base', 'submersible_interior_0005_seat_top', 'submersible_interior_0004_seat_base']),
    'fort-house': ('bay_fort_01b', ['town_bench']),
    'scourers-fort': ('bay_fort_12', ['boat_travel_0003_bench_mid']),
    'scourers-fort-cloth': ('bay_fort_14', ['boat_travel_0003_bench_wide']),
    'gamorga': ('bay_island_basement', ['barnacle_steel_bench']),
    'salty-shell': ('bay_island_tavern_interior', ['barnacle_bay_tavern_0028_bar_stool_hornet_bench']),
    'saltbreak-manor': ('bay_mansion_interior_top', ['bay_mansion_bench']),
    'dauntilus': ('bay_ship_01', ['barnacle_ship_bench']),
    'drowned-ship': ('bay_cave_sub', ['barnacle_ship_bench_kelp']),
    'drowned-depths': ('bay_cave_07', ['barnacle_kelp_floor_flat_corner_kelp_bench']),
}
UNIT = 64   # pixels a unit: the game's sprites' and the wiki's pictures
# Where the seat is, in the picture's rows, when the rule below finds the back's top instead.
SEAT = {
    'mount-fay': 53, 'toll-underworks': 50,
    # GAME's: the backs as wide as their seats, and the rocks.
    'pharloom-bay': 58, 'bay-house': 150, 'boatbug': 86, 'seaswimmer': 108, 'fort-house': 50, 'scourers-fort': 86,
    'scourers-fort-cloth': 78, 'gamorga': 54, 'dauntilus': 38, 'drowned-ship': 38, 'tent-greymoor': 30, 'verdania': 38,
}


def seat_of(img):
    """The seat: the first row at least 80% as wide as the widest (the plank Hornet sits on)."""
    a = img.getchannel('A')
    w, h = img.size
    rows = [sum(1 for x in range(w) if a.getpixel((x, y)) > 128) for y in range(h)]
    top = max(rows)
    return next(y for y in range(h) if rows[y] >= 0.8 * top)


def full_image(s):
    """A sprite at its own size, its trimmed margins back (tools/extract-map.py full_image)."""
    im, r, off = s.image.convert('RGBA'), s.m_Rect, s.m_RD.textureRectOffset
    w, h = round(r.width), round(r.height)
    if (w, h) == im.size:
        return im
    whole = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    whole.paste(im, (round(off.x), h - round(off.y) - im.height))
    return whole


def world(t):
    """A Transform's place in its scene, as a 4 × 4 matrix."""
    import numpy as np
    m = np.eye(4)
    while t is not None:
        q, p, s = t.m_LocalRotation, t.m_LocalPosition, t.m_LocalScale
        x, y, z, w = q.x, q.y, q.z, q.w
        own = np.eye(4)
        own[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                                [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                                [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * [s.x, s.y, s.z]
        own[:3, 3] = [p.x, p.y, p.z]
        m = own @ m
        t = t.m_Father.read() if t.m_Father.m_PathID else None
    return m


def draw(env, names, sprite):
    """GAME's picture: its pieces as their scene puts them, round its RestBench."""
    import numpy as np
    at, found = None, []
    for o in env.objects:
        if o.type.name != 'GameObject':
            continue
        go = o.read()
        comps = [c.read() for c in go.m_Components if c.type.name in ('Transform', 'SpriteRenderer')]
        tr = next((c for c in comps if c.object_reader.type.name == 'Transform'), None)
        sr = next((c for c in comps if c.object_reader.type.name == 'SpriteRenderer'), None)
        if at is None and go.m_Name.startswith('RestBench'):
            at = world(tr)
        s = sprite(sr.m_Sprite) if sr and sr.m_Sprite.m_PathID else None
        if s and s.m_Name in names:
            found.append((s, world(tr)))
    pieces = []
    for n in names:
        near = min((f for f in found if f[0].m_Name == n), key=lambda f: math.hypot(*(f[1] - at)[:2, 3]), default=None)
        if not near:
            sys.exit(f'{n}: not in its scene any more: GAME needs reading again')
        pieces.append(near)
    if len(pieces) == 1:
        out = full_image(pieces[0][0])
        return out.crop(out.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    size = 16 * UNIT
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    for s, m in sorted(pieces, key=lambda p: -p[1][2, 3]):
        im = full_image(s)
        w, h = im.size
        # A pixel of the sprite (from its top left, its pivot at m's place) → one of the picture, the bench in its middle.
        k = UNIT / s.m_PixelsToUnits
        (a, b), (c, d) = m[0, :2] * k, m[1, :2] * k
        px, py = s.m_Pivot.x * w, (1 - s.m_Pivot.y) * h
        ox, oy = size / 2 + (m[0, 3] - at[0, 3]) * UNIT, size / 2 - (m[1, 3] - at[1, 3]) * UNIT
        to = np.array([[a, -b, ox - a * px + b * py], [-c, d, oy + c * px - d * py], [0, 0, 1]])
        out.alpha_composite(im.transform(out.size, Image.AFFINE, np.linalg.inv(to)[:2].flatten().tolist(), Image.BICUBIC))
    return out.crop(out.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())


def main(game):
    aa = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64')
    scenes_dir = os.path.join(aa, 'scenes_scenes_scenes')
    cab = {}   # CAB id → the bundle that holds it
    for dirpath, _, files in os.walk(aa):
        if dirpath.startswith(scenes_dir):
            continue
        for f in files:
            if not f.endswith('.bundle'):
                continue
            try:
                env = UnityPy.load(os.path.join(dirpath, f))
            except Exception:
                continue
            for bf in env.files.values():
                for k in getattr(bf, 'files', {}):
                    if not k.endswith(('.resS', '.resource')):
                        cab[k] = os.path.join(dirpath, f)
    loaded = {}

    def sprite(ptr):
        try:
            return ptr.read()
        except Exception:
            pass
        try:
            where = cab.get(ptr.assetsfile.externals[ptr.m_FileID - 1].path.split('/')[-1])
        except Exception:
            return None
        if not where:
            return None
        if where not in loaded:
            loaded[where] = UnityPy.load(where)
        for bf in loaded[where].files.values():
            for sf in getattr(bf, 'files', {}).values():
                objs = getattr(sf, 'objects', None)
                if objs and ptr.m_PathID in objs:
                    return objs[ptr.m_PathID].read()
        return None

    scenes, unknown = {}, {}
    for f in sorted(os.listdir(scenes_dir)):
        if not f.endswith('.bundle'):
            continue
        name = f[:-len('.bundle')]
        try:
            env = UnityPy.load(os.path.join(scenes_dir, f))
        except Exception:
            continue
        found = []
        for o in env.objects:
            if o.type.name != 'GameObject':
                continue
            try:
                go = o.read()
            except Exception:
                continue
            if not go.m_Name.startswith('RestBench'):
                continue
            for c in go.m_Components:
                try:
                    comp = c.read()
                except Exception:
                    continue
                if comp.object_reader.type.name == 'SpriteRenderer':
                    s = sprite(comp.m_Sprite)
                    found.append(s and s.m_Name)
        if not found and name not in SCENE:
            continue
        style = next((STYLE[s] for s in found if s in STYLE), None) or SCENE.get(name)
        if style:
            scenes[name] = style
        else:
            unknown[name] = [s for s in found if s]
        for style, (scene, names) in GAME.items():
            if scene == name:
                draw(env, names, sprite).save(os.path.join(ART, style + '.png'), optimize=True)

    art = {}
    for style in sorted(set(scenes.values())):
        p = os.path.join(ART, style + '.png')
        if not os.path.exists(p):
            sys.exit(f'assets/benches/{style}.png is missing: npm run art first')
        img = Image.open(p).convert('RGBA')
        art[style] = [img.width, img.height, SEAT.get(style, seat_of(img))]
    data = json.dumps({'scenes': scenes, 'art': art}, separators=(',', ':'))
    open(OUT, 'w').write(
        "/* js/benches.js — the bench in each bench room, for Your game's card (js/app-home.js).\n"
        "   GENERATED by tools/extract-benches.py from the game's own files (each scene's RestBench\n"
        "   sprite): not edited by hand. scenes: the room (lower case, as the scene bundles are named)\n"
        "   → its picture in assets/benches/; art: each picture's [width, height, the seat's row]. */\n"
        "(() => {\n  'use strict';\n  const SS = globalThis.SS || (globalThis.SS = {});\n"
        f"  SS.benches = {data};\n"
        "  if (typeof module !== 'undefined' && module.exports) module.exports = SS.benches;\n})();\n")
    print(f'{len(scenes)} bench rooms, {len(art)} pictures → js/benches.js')
    for name, sprites in sorted(unknown.items()):
        print(f'  not drawn: {name} {sprites or "(its RestBench draws nothing)"}')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit('usage: extract-benches.py "<Steam>/steamapps/common/Hollow Knight Silksong"')
    main(sys.argv[1])
