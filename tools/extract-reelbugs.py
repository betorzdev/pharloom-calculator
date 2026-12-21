"""tools/extract-reelbugs.py: Sea of Sorrow's fishing from the game's own files, into
kb/data/game/reelbugs.json (tools/gen-reelbugs.js reads it, offline: js/reelbugs.js), and the sixty
reelbugs' pictures into assets/icons/reelbugs/<id>.webp. Needs the game installed and UnityPy, as
tools/extract-map.py:
    /tmp/unitypy/bin/python tools/extract-reelbugs.py "<Steam>/steamapps/common/Hollow Knight Silksong" [--cache=<file>]
About a minute (every scene, in parallel). Re-run it after a patch.

How the Linecaster catches, read in Assembly-CSharp's IL and the lure's own FSM (Linecaster Lure,
"Control", localpoolprefabspatch) of 1.1.33339 on 12-Dec-2026:
  · The lure lands on a ReelbugSource: a SurfaceWaterRegion, a LavaBox, or one of its own. It bites
    nowhere if the source says rejectReelbugLure, if the water is angled or a hazard's current
    (SurfaceWaterRegion.get_CanCatchReelbug), if the lava falls (LavaBox.isLavaFall), and nowhere in
    the ABYSS map zone (the FSM's Water Enter: the void takes it; its Lava Enter doesn't ask).
  · **What's caught in a memory isn't kept**: every reelbug asks GameManager.CanPickupsExist on leaving the water
    and fades into silk if not (its own FSM's Can Pick Up? → Memory Fade). IsMemoryScene: a scene whose
    CustomSceneManager is of zone CLOVER or MEMORY and doesn't force the contrary. Lost Verdania's ten
    rooms with water, then, are no place to fish, and they close for good with its Dancers beaten.
  · Some lava isn't where the file has it: the climb out of the Abyss and the Far Fields' gauntlet rise over a
    "Rising Lava", and once done, and on every return, it lies still at its FSM's End Y (RISEN).
  · What bites is one of the source's reelbugGroup, and **a source with no group of its own has its
    map zone's** (ReelbugSource.GetReelbug → Reelbugs.GetGroupForMapZone(GameMap.GetCurrentMapZone),
    the global settings' mapZoneDefaultGroups by the zone's number; a scene the map doesn't have is
    zone 0). reelbugGroupPersistent is a single thing more, had once (a string of rosaries, a Pristine Core).
    It's rolled first: while it hasn't come, Random.Range(1, 100) (1 to 99) no greater than its chance gives
    it, and only if not does the group draw. With its water's share s of a bite, anything else there has
    (1 - chance) of s until then. It doesn't grow (next line), so a chance c takes 1/c bites on average.
  · **It comes once, caught or not**: GetReelbug marks it the moment it draws it, and the lure draws on
    landing, before anything nibbles (the FSM's Get Reelbug Reference), and again after each missed strike
    (Nibble Fail). Reeled in too soon, missed or dropped back in the water, it's gone. With the Lifeblood
    Lure too: Locket Retry throws away what doesn't ask for that lure and draws again every half second.
  · ReelbugGroup.GetReelbug draws one by weight: a species' Probability over the sum of its group's,
    junk and rosaries included; nothing in the group asks for an Act, a state of the world or what's
    already caught. After each draw what didn't come weighs 1.4 times more (NOT_CHOSEN_MULTIPLIER) and what came goes back
    to its Probability: the longer one doesn't come, the likelier it is, until the game goes back to the main
    menu (GameManager.ReturnToMainMenu → Reelbugs.ResetProbabilities, its only caller). The weights live on
    the group, so every water with that group shares them. The site's % is the share of the bites this gives
    fishing a while, played over in tools/gen-reelbugs.js (longRun), not a first cast's odds.
    (Its near-the-edge rule, ten times the junk, is off in the code: the argument is set to false.)
  · Reelbug.requiredLureType (LureTypes: -1 none, 0 the plain lure, 1 lava, 2 Lifeblood): one that asks for another lure
    than the one set (PlayerData.LinecasterToolState) weighs 0. With the Lifeblood Lure the FSM draws again
    until what comes asks for it (Interest Score: Is Locket Lure and not Attracted To Locket → NO INTEREST → Locket Retry,
    half a second, and draw again), so only those five bite. No reelbug asks for lure 1: the Lava Lure is what doesn't burn
    in lava (Lava Enter: not Is Lava Lure → Lava Fail), and nothing bites it in water (Water Enter: Lava Lure Fails In Water
    → Lava Lure In Water Fail → No Catch Fail). So a species bites one lure in a water: the Linecaster's own in water, the
    Lava Lure in lava, or the Lifeblood Lure (in water) for those five; checked again in the FSM on 21-Dec-2026.
  · catchDifficulty (0 junk, 1 easy, 2 normal, 3 hard) is the time to strike once hooked (2, 1, 0.65 s) and the pulls it
    takes (4-5, 6-8, 9-10). affinityTools: with one equipped it bites sooner (the wait by 0.7 to 0.95) and
    there's half as much time again to strike; disaffinityTools, later. Neither changes which one comes.
  · A water holds so many (its Corpse Splash FSM's Value, the sea aside): fewer left is a longer
    wait, none is no bite, and it's as it was on coming back to the room.
What the save keeps: PlayerData.ReelbugsDeposited (what Saltservant Scratch has been given) and the
collectables held; and of a water's single thing, caughtReelbugPersistent by the PersistentBoolItem on
the same object (ReelbugSource.Awake), with no ID, no SceneName and IsSemiPersistent off in all eleven:
sceneData.persistentBools { SceneName: the scene, ID: the object's name, Value: it has come }, written
(false too) on leaving the room since 1.1. Read in the code and the scenes on 13-Dec-2026; none of
Albert's 95 saves has been back to one of the eleven rooms since the patch, so no row was seen yet.

Out:
  species  in the game's order (the global settings' masterList, as the collection shows them): its asset (the save's name), name
           and description keys, region (ReelbugRegion), tier (rewardTier), its Reelbug's lure,
           difficulty, size and the Tools it likes or not
  regions  ReelbugRegion → its hint's key and its colour (hintColor). Scratch's board (CollectionViewBoard, in
           Bay_Mansion_Interior; read on 14-Dec-2026) lays the sixty in the species' order, four to a row (its
           InventoryItemGrid's RowSplit), those given with their picture; once Reeler's Rite is done
           (CollectableItemReelbugList.ShowEmptyCollectionSlots), each still to give is an empty ring tinted so
  groups   ReelbugGroup → { what: Probability } (a species by its asset, anything else by its Reelbug's name)
  waters   scene (its own name) → each source a lure can be used in: kind (water, lava, source), x, y (the middle of its
           surface), w (how wide), open (the stretches [x from, x to] of that surface, inside the scene, in the
           open: what "open" below says), group, zone (its group is its map zone's, by that number), once ([what, chance in 100, the object's name: its ID in the save]), act (1: only before Act 3; 3: only in it), when (what else it waits for)
  things   what isn't a reelbug and is kept as an item (strings of rosaries, shards): its Reelbug's name →
           its name's key, and what it gives when used: [rosaries or shards, how many]
  patch    the game's version """
import json, os, pickle, re, struct, sys, warnings
from importlib import util
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
import UnityPy
from scene_place import placer

warnings.filterwarnings('ignore')
UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'kb', 'data', 'game', 'reelbugs.json')
ART = os.path.join(ROOT, 'assets', 'icons', 'reelbugs')
SOURCES = {'SurfaceWaterRegion': 'water', 'LavaBox': 'lava', 'ReelbugSource': 'source'}
STEP, HEAD = 0.5, 3   # a surface is looked at every STEP units; open: at least HEAD units free over it
VERSION = 4           # of what --cache keeps
SWITCH = {'TestGameObjectActivator', 'DeactivateIfPlayerdataTrue', 'DeactivateIfPlayerdataFalse'}
WORLD = 'blackThreadWorld'
USES = {1: 'rosaries', 2: 'shards'}   # CollectableItem.UseTypes, the two currencies
ABYSS = 37   # MapZone.ABYSS, where water takes the lure (the header)
MEMORY = {21, 33}   # MapZone.CLOVER and MEMORY, where nothing caught is kept (the header)
ASSETS = {'reelbugs.bundle', 'reelbugreferences.bundle', 'reelbuggroups.bundle', 'reelbugregions.bundle', 'globalsettings_assets_all.bundle',
          'dataassetsmasterlists_assets_all.bundle', 'collectableitems.bundle', 'toolitems.bundle', 'inventory_patch.spriteatlas.bundle'}
MAP = 'maps_assets_all.bundle'
# Sources off in the scene's file that no test switches on, read by hand on 12-Dec-2026: whether they're there.
OFF = {
    'aqueduct_05|Surface Water Region NoFleaGames': True,    # the lake under Fleatopia, its own FSM's (the festival's scene has it too)
    'bay_cave_10|Surface Water Region Normal': True,         # the boss's water takes its place until she's beaten
    'bone_east_lavachallenge|Lava Box': False,               # a second box of the same rising lava
    'bay_pirate_intro': False,                               # a cutscene's sea
}
# Lava an FSM raises (scene → the object, its FSM), and what says it has come to rest at its top: each tested or set
# by that scene's own scripts, read on 13-Dec-2026. The Abyss's, on every way in from the church above (Check Entry →
# Completed → End), which is shut until Hornet climbs out; the gauntlet's, by its Start Sequence (Completed).
RISEN = {
    'abyss_09': ('Rising Lava', 'Rise Control', 'completedAbyssAscent'),
    'bone_east_lavachallenge': ('Rising Lava', 'Rise Control', 'completedLavaChallenge'),
}
CTX = None


def fail(msg):
    sys.exit('extract-reelbugs: ' + msg)


def init(ctx):
    global CTX
    CTX = {**ctx, 'pickups': pickups()}   # a module doesn't travel to the workers


def script(o):
    raw = o.get_raw_data()
    return CTX['cls'].get(struct.unpack_from('<q', raw, 20)[0]) if len(raw) >= 28 else None


def far(o, p):
    """What a reference points at: (its file, its path id), or None."""
    if not p or not p.get('m_PathID'):
        return None
    f = o.assets_file.name if p['m_FileID'] == 0 else o.assets_file.externals[p['m_FileID'] - 1].path.split('/')[-1]
    return f.lower(), p['m_PathID']


def tests(t):
    """A PlayerDataTest's groups as [[field, what it must be]…]: [] for none."""
    return [[[x['FieldName'], bool(x.get('BoolValue')) if x.get('Type', 0) == 0 else [x.get('NumType', 0), x.get('IntValue', 0), x.get('StringValue') or '']]
             for x in g.get('Tests') or [] if x.get('FieldName')] for g in (t or {}).get('TestGroups') or []]


def pickups():
    """tools/extract-pickups.py, for the scene's terrain (ground) and the game's patch."""
    spec = util.spec_from_file_location('pickups', os.path.join(ROOT, 'tools', 'extract-pickups.py'))
    mod = util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def size_of(scene, sizes):
    """The scene's size (kb/data/game/pickups.json): its room's for one loaded over it (tools/map-point.js hostOf)."""
    while scene not in sizes and '_' in scene:
        scene = scene[:scene.rindex('_')]
    return sizes.get(scene)


def open_runs(edges, x0, x1, y):
    """Where the surface from x0 to x1 at y is in the open: no terrain in the HEAD units over it, and not
    inside the terrain (an even number of its edges above). A box is often wider than its pool, or
    runs under the floor beside it."""
    n = max(1, int((x1 - x0) / STEP))
    runs, start, last = [], None, None
    near = [e for e in edges if max(e[0][0], e[1][0]) > x0 and min(e[0][0], e[1][0]) < x1 and max(e[0][1], e[1][1]) > y]
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        ups = [ay + (x - ax) / (bx - ax) * (by - ay) - y for (ax, ay), (bx, by) in near if (ax <= x < bx) or (bx <= x < ax)]
        ups = [u for u in ups if u > 0]
        free = not len(ups) % 2 and (not ups or min(ups) >= HEAD)
        if free:
            start, last = x if start is None else start, x
        elif start is not None:
            runs.append([round(start, 1), round(last, 1)])
            start = None
    return runs + ([[round(start, 1), round(last, 1)]] if start is not None else [])


def risen(o, at, scene):
    """How far a Rising Lava's rest is from where the file has it: up to its FSM's End Y, across to where its Init puts it (if it does)."""
    f = o.read_typetree()['fsm']
    end = [v['value'] for v in f['variables']['floatVariables'] if v['name'] == 'End Y']
    if len(end) != 1:
        fail(f'{scene}: its rising lava has no End Y')
    x0, y0 = at(0, 0)
    ad = next(s for s in f['states'] if s['name'] == 'Init')['actionData']
    across = [ad['fsmFloatParams'][p]['value'] for a, i in zip(ad['actionNames'], ad['actionStartIndex']) if a.endswith('.SetPosition2d')
              for n, p in list(zip(ad['paramName'], ad['paramDataPos']))[i:i + 4] if n == 'x']
    return (across[0] - x0 if across else 0), end[0] - y0


def scene(path):
    """One scene's sources (the header's waters), raw: whether a lure can be used there is main's."""
    warnings.filterwarnings('ignore')
    env = UnityPy.load(path)
    found, switches, bools, fsms, sm = [], [], [], [], None
    for o in env.objects:
        if o.type.name == 'MonoBehaviour':
            c = script(o)
            if c in SOURCES:
                found.append((c, o))
            elif c in SWITCH:
                switches.append((c, o))
            elif c == 'PersistentBoolItem':
                bools.append(o)
            elif c == 'PlayMakerFSM':
                fsms.append(o)
            elif c == 'CustomSceneManager':
                sm = o.read_typetree()
    name = os.path.basename(path)[:-len('.bundle')]
    if not found:
        return name, []
    go = {o.path_id: o.read() for o in env.objects if o.type.name == 'GameObject'}
    T = {o.path_id: o.read() for o in env.objects if o.type.name in ('Transform', 'RectTransform')}
    of_go = {t.m_GameObject.m_PathID: t for t in T.values()}
    at = placer(T, of_go)
    edges, size = CTX['pickups'].ground(env, T, of_go, go), size_of(name, CTX['sizes'])
    box = {}
    for o in env.objects:
        if o.type.name == 'BoxCollider2D':
            d = o.read_typetree()
            box.setdefault(d['m_GameObject']['m_PathID'], d)
    sw = defaultdict(list)   # gid → [on or off when the test holds, the test, what it tests]
    for c, o in switches:
        d = o.read_typetree()
        if c == 'TestGameObjectActivator':
            q = [1 for k in ('questTests', 'equipTests', 'itemTests') if d.get(k)]
            for k, on in (('activateGameObject', True), ('deactivateGameObject', False)):
                if (d.get(k) or {}).get('m_PathID'):
                    sw[d[k]['m_PathID']].append([on, tests(d.get('playerDataTest')), bool(q)])
        else:
            gid = (d.get('objectToDeactivate') or {}).get('m_PathID') or d['m_GameObject']['m_PathID']
            sw[gid].append([False, [[[d.get('boolName'), c.endswith('True')]]], False])
    memory = bool(sm) and sm['mapZone'] in MEMORY and not sm['forceNotMemory']
    rise, up = RISEN.get(name), None   # up: the rising lava's object, how far its rest is
    for o in fsms if rise else []:
        gid = struct.unpack_from('<q', o.get_raw_data(), 4)[0]
        if gid in go and go[gid].m_Name == rise[0] and o.read_typetree()['fsm']['name'] == rise[1]:
            up = (gid, risen(o, at(gid), name))
    if rise and not up:
        fail(f'{name}: no {rise[0]} with its {rise[1]}')
    saved = {}   # gid → its PersistentBoolItem's ID, SceneName and IsSemiPersistent
    for o in bools:
        d = o.read_typetree()
        saved[d['m_GameObject']['m_PathID']] = [d['itemData'][k] for k in ('ID', 'SceneName', 'IsSemiPersistent')]
    out = []
    for c, o in found:
        d = o.read_typetree()
        gid = d['m_GameObject']['m_PathID']
        chain, t, after, by = [], of_go.get(gid), None, (0, 0)
        while t is not None:
            g = t.m_GameObject.m_PathID
            if up and g == up[0]:
                after, by = rise[2], up[1]
            chain.append([go[g].m_Name, bool(go[g].m_IsActive), sw.get(g, [])])
            t = T.get(t.m_Father.m_PathID) if t.m_Father.m_PathID else None
        b = box.get(gid)
        if b:
            s, f = b['m_Size'], b['m_Offset']
            x0, y0 = at(gid)(f['x'] - s['x'] / 2, f['y'] + s['y'] / 2)
            x1, y1 = at(gid)(f['x'] + s['x'] / 2, f['y'] + s['y'] / 2)
        else:
            x0, y0 = x1, y1 = at(gid)(0, 0)
        x0, x1, y0, y1 = x0 + by[0], x1 + by[0], y0 + by[1], y1 + by[1]
        a, b = max(0.5, min(x0, x1)), min(size[0] - 0.5, max(x0, x1)) if size else 0
        y = (y0 + y1) / 2
        out.append({'open': open_runs(edges, a, b, y) if b > a and 0 <= y <= size[1] else [], 'kind': SOURCES[c], 'on': bool(d.get('m_Enabled', 1)), 'x': round((x0 + x1) / 2, 1), 'y': round((y0 + y1) / 2, 1), 'w': round(abs(x1 - x0), 1),
                    'group': far(o, d['reelbugGroup']), 'once': [far(o, d['reelbugGroupPersistent']), d['reelbugGroupPersistentChance']], 'saved': saved.get(gid),
                    'dead': [k for k in ('rejectReelbugLure', 'angled', 'isFlowHazard', 'isLavaFall') if d.get(k)], 'memory': memory, 'after': after, 'chain': chain})
    return name, out


def slug(asset):
    """A species' picture file: its asset without the "Reelbug", in lower case."""
    return re.sub(r'[^a-z0-9]+', '-', asset.lower().replace('reelbug ', '')).strip('-')


def conds(chain, scene):
    """What has to hold for a source to be there, from the switches on it and above it: [act, when, off]
    (off: an object switched off in the file that no test switches on)."""
    act, when, off = 0, [], None
    for name, on, sw in chain:
        for right, groups, other in sw:
            if other or len(groups) != 1 or len(groups[0]) != 1 or not isinstance(groups[0][0][1], bool):
                fail(f'{scene}: {name} is switched by a test to be read: {groups}')
            field, value = groups[0][0]
            holds = value if right else not value
            if field == WORLD:
                act = 3 if holds else 1
            else:
                when.append([field, holds])
        if not on and not sw:
            off = name
    return act, when, off


def main(game, cache):
    aa = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64')
    bundles = {f: os.path.join(dp, f) for dp, dn, fn in os.walk(aa) for f in fn if f.endswith('.bundle')}
    mono = next(p for f, p in bundles.items() if f.endswith('_monoscripts.bundle'))
    cls = {o.path_id: o.read().m_ClassName for o in UnityPy.load(mono).objects if o.type.name == 'MonoScript'}
    with open(os.path.join(ROOT, 'kb', 'data', 'game', 'pickups.json')) as fh:
        pk = json.load(fh)
    patch = pickups().game_patch(game)
    if pk['patch'] != patch:
        fail(f"pickups.json is of patch {pk['patch']}, the game {patch}: run tools/extract-pickups.py first")
    ctx = {'cls': cls, 'sizes': pk['sizes']}
    init(ctx)
    sdir = os.path.join(aa, 'scenes_scenes_scenes')
    with open(os.path.join(aa, '..', 'catalog.bin'), 'rb') as fh:
        own = {n.decode().lower(): n.decode() for n in re.findall(rb'([A-Za-z0-9_ ()-]+)\.unity', fh.read())}
    kept = pickle.load(open(cache, 'rb')) if cache and os.path.exists(cache) else None
    if isinstance(kept, tuple) and kept[0] == VERSION:
        raw = kept[1]
    else:
        paths = sorted(os.path.join(sdir, f) for f in os.listdir(sdir) if f.endswith('.bundle') and f != 'menu_title.bundle')
        with ProcessPoolExecutor(min(6, os.cpu_count() or 1), initializer=init, initargs=(ctx,)) as ex:
            raw = {n: r for n, r in ex.map(scene, paths, chunksize=2) if r}
        if cache:
            pickle.dump((VERSION, raw), open(cache, 'wb'))

    # The assets: the species, their Reelbugs, the groups, the regions, the settings and the list.
    asset = {}   # (file, path id) → (class, its tree, the object)
    env = UnityPy.load(*(p for f, p in bundles.items() if f in ASSETS))
    for o in env.objects:
        if o.type.name != 'MonoBehaviour':
            continue
        c = script(o)
        if c and ('Reelbug' in c or c.startswith(('CollectableItem', 'ToolItem'))):
            asset[(o.assets_file.name.lower(), o.path_id)] = (c, o.read_typetree(), o)
    name = lambda k: asset[k][1]['m_Name'] if k in asset else fail(f'a reference outside the bundles read: {k}')
    of = lambda c: [(k, t, o) for k, (x, t, o) in asset.items() if x == c]
    settings = of('Reelbugs')
    if len(settings) != 1:
        fail(f'{len(settings)} global reelbug settings')
    _, st, so = settings[0]
    _, lt, lo = asset[far(so, st['masterList'])]
    listed = [far(lo, p) for p in lt['list']]   # every Reelbug, the junk too, in the order the collection shows them
    bug = {}   # Reelbug → its species (None: junk, rosaries, a thing)
    by = {}
    for k, t, o in of('Reelbug'):
        item = far(o, t['collectibleItem'])
        kind = asset[item][0] if item in asset else None
        bug[k] = name(item) if kind == 'CollectableItemReelbug' else None
        if bug[k] and k in listed and t['showInCollection'] and not t['m_Name'].startswith('Test '):
            if bug[k] in by:
                fail(f'{bug[k]} is had from two Reelbugs')
            by[bug[k]] = (t, o)
    order = [bug[k] for k in listed if bug.get(k) and by.get(bug[k], [None])[0] is asset[k][1]]
    species, icons = [], {}
    for k, t, o in of('CollectableItemReelbug'):
        n = t['m_Name']
        if n not in order:
            fail(f'{n} is not in the master list')
        if n not in by:
            fail(f'no Reelbug gives {n}')
        b, bo = by[n]
        likes = lambda f: [name(far(bo, p)) for p in b[f] if p['m_PathID']]
        species.append({'asset': n, 'name': t['displayName']['Key'], 'desc': t['description']['Key'], 'region': name(far(o, t['region'])), 'tier': t['rewardTier'],
                        'lure': b['requiredLureType'], 'difficulty': b['catchDifficulty'], 'size': b['size'],
                        'likes': likes('affinityTools'), 'dislikes': likes('disaffinityTools')})
        icons[n] = o.read().icon.read()
    species.sort(key=lambda x: order.index(x['asset']))
    if len(species) != len(order):
        fail(f'{len(species)} species, {len(order)} in the master list')
    groups = {}
    for k, t, o in of('ReelbugGroup'):
        g = groups[t['m_Name']] = {}
        for x in t['reelbugGroup']:
            b = far(o, x['Reelbug'])
            g[bug[b] or name(b)] = round(x['Probability'], 3)
    things = {}
    for k, t, o in of('Reelbug'):
        item = far(o, t['collectibleItem'])
        if item in asset and asset[item][0] == 'CollectableItemBasic':
            it = asset[item][1]
            uses = [[USES[u['UseType']], u['Amount']] for u in it['useResponses'] if u['UseType'] in USES]
            if len(uses) != 1:
                fail(f"{t['m_Name']}: {len(uses)} uses")
            things[t['m_Name']] = {'name': it['displayName']['Key'], 'gives': uses[0]}
    hue = lambda c: '#' + ''.join(f'{round(c[x] * 255):02x}' for x in 'rgb')
    regions = {t['m_Name']: {'hint': t['hintDescription']['Key'], 'hue': hue(t['hintColor'])} for k, t, o in of('ReelbugRegion')}
    zones = [name(far(so, p)) for p in st['mapZoneDefaultGroups']]

    # Each scene's map zone (GameMap.GetMapZoneForSceneCondition): the number of the first of mapZoneInfo
    # with it under one of its Parents, itself or one level down.
    zone_of = {}
    env = UnityPy.load(bundles[MAP])
    go = {o.path_id: o.read().m_Name for o in env.objects if o.type.name == 'GameObject'}
    T = {o.path_id: o.read() for o in env.objects if o.type.name in ('Transform', 'RectTransform')}
    of_go = {t.m_GameObject.m_PathID: t for t in T.values()}
    kids = lambda t: [T[c.m_PathID] for c in t.m_Children if c.m_PathID in T]
    for o in env.objects:
        if o.type.name == 'MonoBehaviour' and script(o) == 'GameMap':
            for i, z in enumerate(o.read_typetree()['mapZoneInfo']):
                for p in z['Parents']:
                    t = of_go.get(p['Parent']['m_PathID'])
                    for c in kids(t) if t else []:
                        for x in [c, *kids(c)]:
                            zone_of.setdefault(go[x.m_GameObject.m_PathID].lower(), i)
    if len(zone_of) < 400:
        fail(f'{len(zone_of)} scenes with a map zone: the map bundle changed')

    waters, left, out = {}, [], Counter()   # out: how many each rule leaves out
    for s, ws in sorted(raw.items()):
        for w in ws:
            obj = w['chain'][0][0]
            zone = zone_of.get(s, 0)
            no = next(iter(w['dead']), None) or (not w['on'] and 'off') or (w['kind'] == 'water' and zone == ABYSS and 'the void') or (w['memory'] and 'a memory')
            if no:
                out[no] += 1
                continue
            act, when, off = conds(w['chain'], s)
            if f'{s}|{off}' in OFF or s in OFF:
                if not OFF.get(f'{s}|{off}', OFF.get(s)):
                    left.append(f'{s} ({obj})')
                    out['OFF'] += 1
                    continue
            elif off:
                fail(f'{s}: {off} is off in the file and nothing read switches it on: add it to OFF')
            if w['after']:
                when.append([w['after'], True])
            group = name(w['group']) if w['group'] else zones[zone]
            e = {'kind': w['kind'], 'x': w['x'], 'y': w['y'], 'w': w['w'], 'open': w['open'], 'group': group}
            if not w['group']:
                e['zone'] = zone
            if w['once'][0]:
                if w['saved'] != ['', '', 0]:
                    fail(f"{s}: {obj}'s single thing isn't saved as the header says: {w['saved']}")
                e['once'] = [*groups[name(w['once'][0])], w['once'][1], obj]
            if act:
                e['act'] = act
            if when:
                e['when'] = when
            waters.setdefault(own.get(s, s), []).append(e)

    os.makedirs(ART, exist_ok=True)
    for old in os.listdir(ART):
        os.remove(os.path.join(ART, old))
    for n, sp in icons.items():
        img = sp.image.convert('RGBA')
        img = img.crop(img.getbbox())   # what it draws
        img.save(os.path.join(ART, slug(n) + '.webp'), 'WEBP', lossless=True, method=6)
    used = {w['group'] for ws in waters.values() for w in ws}
    fished = {x for g in used for x in groups[g]} | {w['once'][0] for ws in waters.values() for w in ws if 'once' in w}
    data = {'patch': patch, 'species': species, 'regions': dict(sorted(regions.items())),
            'groups': {g: groups[g] for g in sorted(used)},
            'things': {n: t for n, t in sorted(things.items()) if n in fished}, 'waters': waters}
    text = json.dumps(data, ensure_ascii=False, indent=1)
    text = re.sub(r'\[[\s\d.,-]+\]', lambda m: re.sub(r'\s+', ' ', m[0]).replace('[ ', '[').replace(' ]', ']'), text)   # a stretch on one line
    with open(OUT, 'w') as fh:
        fh.write(re.sub(r'\[\s+(\[[^\[\]]+\](?:,\s+\[[^\[\]]+\])*)\s+\]', lambda m: '[' + re.sub(r',\s+\[', ', [', m[1]) + ']', text) + '\n')
    print(f'{len(species)} species, {len(used)} groups, {sum(map(len, waters.values()))} waters in {len(waters)} scenes → {os.path.relpath(OUT)}; of {sum(map(len, raw.values()))} sources; left out: {dict(out)}, {", ".join(left)}')
    sizes = sorted(i.image.size for i in icons.values())
    print('pictures', sizes[0], '…', sizes[-1])


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        sys.exit(__doc__)
    main(args[0], next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--cache=')), None))
