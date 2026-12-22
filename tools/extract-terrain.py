"""tools/extract-terrain.py: which of a room's doors Hornet can walk between, from each scene's own
terrain, into kb/data/game/terrain.json, which tools/gen-shapes.js reads for the way finder
(js/paths.js). The Map's drawing can't say it (a platform is drawn as a wall is, and a room whose
pieces move, Song_20b's ring, looks open): the game's colliders can.
Needs the game installed and UnityPy, as tools/extract-graph.py does:
    uv venv /tmp/unitypy && uv pip install --python /tmp/unitypy/bin/python UnityPy numpy scipy Pillow
    /tmp/unitypy/bin/python tools/extract-terrain.py "<Steam>/steamapps/common/Hollow Knight Silksong" [scene …]
(with scenes, it prints what it finds in them and writes nothing).

How (22-Dec-2026):
  · The terrain is every collider on layer 8 (Terrain) that isn't a trigger, enabled, on an active
    GameObject under active parents: the tilemap's (its "Chunk" objects: EdgeCollider2D loops, closed,
    around the rock) and the scene's own (boxes, polygons, circles). Drawn solid on a grid of CELL
    units, inside the scene's size (kb/data/game/pickups.json).
  · A piece is fixed when nothing on it or its parents does anything (no MonoBehaviour but the
    harmless ones, FIXED: a roof, a surface's sound); else it moves, opens or breaks (a trap door's
    TiltPlat, a sliding platform, a secret wall's open and closed halves, a one-way wall, a lever's
    gate, a breakable floor): a moving piece, kept apart. The Act 3 world ("Black Thread States" /
    "Black Thread World") is left out: the room as it is before.
  · The free cells in parts (4-connected), twice: with the moving pieces shut (closed) and with them
    gone (open). Each door (a TransitionPoint, placed as tools/extract-graph.py places it) is in the
    part of the free cell nearest to it, within SNAP units.
Out: scenes, in lower case → { size: [w, h], doors: [[to, x, y, closed, open]] (to in lower case; x, y
in the scene's units; closed and open the parts, -1 for none near), moving: [[path, scripts]] (the
moving pieces, by their top GameObject's path), open: the parts with the moving pieces gone, one cell
a unit, rows from the top, each "label*count" runs joined by "," (-1 rock), for a point that isn't a
door (a mark, a click), cuts: [[ids, x, y, rows]] (only where there are any) }.
  · A cut is a moving piece the save keeps (a gate, a locked door, a wall to break) that parts the
    room while it's shut: drawn alone over the fixed terrain, the free space it touches falls in two
    parts or more of at least PART cells. ids: the names the save keeps it by, the PersistentBoolItem's
    on it or its parents, or of what opens it (a lever, a lock: any script beside a PersistentBoolItem
    that points at the piece). x, y its middle; rows as open's, the parts it leaves numbered from 0,
    the rest of the room -1. """
import json, math, os, struct, sys, warnings
from multiprocessing import Pool
import importlib.util

import numpy as np
from scipy import ndimage
import UnityPy
from PIL import Image, ImageDraw

warnings.filterwarnings('ignore')
UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
OUT = os.path.join(ROOT, 'kb', 'data', 'game', 'terrain.json')
PICKUPS = os.path.join(ROOT, 'kb', 'data', 'game', 'pickups.json')
CELL = 0.5    # units a cell (Hornet is about 1 wide and 2 tall)
PART = 40     # cells a part a cut leaves has to have (10 square units: Hornet fits, and it's no crack)
JOBS = 6      # scenes read at once (each takes up to 1 GB for a moment)
SNAP = 4      # units a door may stand off the free cells (they sit past a room's edge)
FIXED = {'NonSlider', 'Roof', 'DebugDrawColliderRuntime', 'NonBouncer', 'NonThunker', 'TinkEffect', 'TerrainMaterial',
         'SteepSlope', 'NonWalkable', 'CustomTag', 'PersonalObjectPool', 'SpriteRendererMaterialFix'}
SOLIDS = ('BoxCollider2D', 'PolygonCollider2D', 'EdgeCollider2D', 'CircleCollider2D')

spec = importlib.util.spec_from_file_location('extract_graph', os.path.join(HERE, 'extract-graph.py'))
graph = importlib.util.module_from_spec(spec)
spec.loader.exec_module(graph)


def rows_of(lab):
    """Parts, a unit a cell: a unit takes the part most of its cells are in (rock if none), in runs."""
    H, W = lab.shape
    k = int(round(1 / CELL))
    UW, UH = -(-W // k), -(-H // k)
    pad = np.full((UH * k, UW * k), -1, np.int32)
    pad[:H, :W] = lab
    blocks = pad.reshape(UH, k, UW, k).transpose(0, 2, 1, 3).reshape(UH, UW, k * k)
    rows = []
    for y in range(UH):
        runs, last, n = [], None, 0
        for x in range(UW):
            v = blocks[y, x]
            v = v[v >= 0]
            v = int(np.bincount(v).argmax()) if v.size else -1
            if v == last:
                n += 1
            else:
                if last is not None:
                    runs.append(f'{last}*{n}' if n > 1 else str(last))
                last, n = v, 1
        runs.append(f'{last}*{n}' if n > 1 else str(last))
        rows.append(','.join(runs))
    return rows


def pointers(v, out):
    """Every object of the scene's own file a script points at."""
    if isinstance(v, dict):
        if v.get('m_FileID') == 0 and v.get('m_PathID') and len(v) == 2:
            out.add(v['m_PathID'])
        else:
            for x in v.values():
                pointers(x, out)
    elif isinstance(v, (list, tuple)):
        for x in v:
            pointers(x, out)
    return out


def scene_terrain(env, classes, tp_ids, size):
    objs = {o.path_id: o for o in env.objects}
    cache = {}

    def node(tid):
        """A Transform: its parent, its matrix in the scene (a, b, c, d, tx, ty), its GameObject."""
        if tid in cache:
            return cache[tid]
        t = objs[tid].read()
        q = t.m_LocalRotation
        ang = 2 * math.atan2(q.z, q.w)
        sx, sy = t.m_LocalScale.x, t.m_LocalScale.y
        ca, sa = math.cos(ang), math.sin(ang)
        m = (ca * sx, sa * sx, -sa * sy, ca * sy, t.m_LocalPosition.x, t.m_LocalPosition.y)
        f = t.m_Father.path_id
        if f and f in objs:
            a, b, c, d, tx, ty = node(f)['m']
            m = (a * m[0] + c * m[1], b * m[0] + d * m[1], a * m[2] + c * m[3], b * m[2] + d * m[3], a * m[4] + c * m[5] + tx, b * m[4] + d * m[5] + ty)
        go = t.m_GameObject.read()
        n = {'m': m, 'father': f if f in objs else 0, 'go': go, 'name': go.m_Name, 'active': bool(go.m_IsActive)}
        n['scripts'] = []
        n['saved'] = []   # the names the save keeps it by
        for c in go.m_Component:
            p = c.component if hasattr(c, 'component') else c
            o = objs.get(p.path_id)
            if o is not None and o.type.name == 'MonoBehaviour':
                raw = o.get_raw_data()
                if len(raw) >= 28:
                    n['scripts'].append(classes.get(struct.unpack_from('<q', raw, 20)[0], '?'))
                    if n['scripts'][-1] == 'PersistentBoolItem':
                        item = o.read_typetree().get('itemData') or {}
                        if not item.get('IsSemiPersistent'):
                            n['saved'].append(item.get('ID') or go.m_Name)
        cache[tid] = n
        return n

    def transform_of(go):
        for c in go.m_Component:
            p = c.component if hasattr(c, 'component') else c
            o = objs.get(p.path_id)
            if o is not None and o.type.name in ('Transform', 'RectTransform'):
                return p.path_id
        return 0

    w, h = size
    W, H = max(1, int(math.ceil(w / CELL))), max(1, int(math.ceil(h / CELL)))
    fixed = Image.new('L', (W, H), 0)
    moving = Image.new('L', (W, H), 0)
    P = lambda x, y: (x / CELL, (h - y) / CELL)
    app = lambda m, x, y: (m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])
    def draw(dr, tn, d, m, ox, oy):
        if tn == 'BoxCollider2D':
            bw, bh = d.m_Size.x / 2, d.m_Size.y / 2
            dr.polygon([P(*app(m, ox + sx * bw, oy + sy * bh)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], fill=255)
        elif tn == 'PolygonCollider2D':
            for path in d.m_Points.m_Paths:
                if len(path) > 2:
                    dr.polygon([P(*app(m, ox + p.x, oy + p.y)) for p in path], fill=255)
        elif tn == 'EdgeCollider2D':
            pts = [app(m, ox + p.x, oy + p.y) for p in d.m_Points]
            if len(pts) > 2 and math.hypot(pts[0][0] - pts[-1][0], pts[0][1] - pts[-1][1]) < 0.01:
                dr.polygon([P(*p) for p in pts], fill=255)
            elif len(pts) > 1:
                dr.line([P(*p) for p in pts], fill=255, width=max(1, int(round(2 * max(d.m_EdgeRadius, CELL / 2) / CELL))))
        else:
            c = app(m, ox, oy)
            r = d.m_Radius * math.hypot(m[0], m[1])
            dr.ellipse([P(c[0] - r, c[1] + r), P(c[0] + r, c[1] - r)], fill=255)

    pieces = {}
    cutters = {}   # the nearest GameObject that does something → its chain, its own drawing
    for o in env.objects:
        tn = o.type.name
        if tn not in SOLIDS:
            continue
        d = o.read()
        if d.m_IsTrigger or not d.m_Enabled:
            continue
        go = d.m_GameObject.read()
        if go.m_Layer != 8:
            continue
        tid = transform_of(go)
        if not tid:
            continue
        chain, n = [], node(tid)
        while True:
            chain.append(n)
            if not n['father']:
                break
            n = node(n['father'])
        if not all(x['active'] for x in chain):
            continue
        if any(x['name'] == 'Black Thread World' for x in chain):
            continue
        busy = [x for x in chain if any(s not in FIXED for s in x['scripts'])]
        top = busy[-1] if busy else None
        dr = ImageDraw.Draw(moving if top else fixed)
        m, ox, oy = chain[0]['m'], d.m_Offset.x, d.m_Offset.y
        draw(dr, tn, d, m, ox, oy)
        if top:
            k = id(busy[0])
            if k not in cutters:
                cutters[k] = {'chain': chain[chain.index(busy[0]):], 'all': chain, 'mask': Image.new('L', (W, H), 0)}
            draw(ImageDraw.Draw(cutters[k]['mask']), tn, d, m, ox, oy)
            path = '/'.join(x['name'] for x in reversed(chain[chain.index(top):]))
            pieces.setdefault(path, set()).update(s for s in top['scripts'] if s not in FIXED)
    solid_fixed = np.array(fixed) > 0
    solid_all = solid_fixed | (np.array(moving) > 0)

    def parts(solid):
        lab, _ = ndimage.label(~solid)   # 4-connected, 1 on; 0 rock
        return lab.astype(np.int32) - 1

    lab_closed, lab_open = parts(solid_all), parts(solid_fixed)

    def part_at(lab, x, y):
        fx, fy = x / CELL, (h - y) / CELL
        r = int(SNAP / CELL)
        best, bd = -1, 1e9
        for Y in range(max(0, int(fy) - r), min(H, int(fy) + r + 1)):
            for X in range(max(0, int(fx) - r), min(W, int(fx) + r + 1)):
                if lab[Y, X] >= 0:
                    dd = math.hypot(X + 0.5 - fx, Y + 0.5 - fy)
                    if dd < bd:
                        bd, best = dd, int(lab[Y, X])
        return best

    # What opens each GameObject: the save's names of the objects whose scripts point at it.
    opens = {}
    for o in env.objects:
        if o.type.name not in ('Transform', 'RectTransform'):
            continue
        n = node(o.path_id)
        if not n['saved']:
            continue
        for c in n['go'].m_Component:
            p = c.component if hasattr(c, 'component') else c
            s = objs.get(p.path_id)
            if s is None or s.type.name != 'MonoBehaviour':
                continue
            try:
                refs = pointers(s.read_typetree(), set())
            except Exception:
                continue
            for pid in refs:
                t = objs.get(pid)
                if t is None or t.type.name not in ('GameObject', 'MonoBehaviour', 'Transform'):
                    continue
                gid = pid if t.type.name == 'GameObject' else t.read().m_GameObject.path_id
                if gid != n['go'].object_reader.path_id:
                    opens.setdefault(gid, set()).update(n['saved'])

    cuts = []
    for cut in cutters.values():
        ids = set()
        for x in cut['all']:
            ids.update(x['saved'])
            ids.update(opens.get(x['go'].object_reader.path_id, ()))
        if not ids:
            continue
        mask = np.array(cut['mask']) > 0
        only = mask & ~solid_fixed
        if not only.any():
            continue
        lab, _ = ndimage.label(~(solid_fixed | mask))
        ring = ndimage.binary_dilation(only, iterations=2) & (lab > 0)
        parts_by = [int(v) for v in np.unique(lab[ring]) if (lab == v).sum() >= PART]
        if len(parts_by) < 2:
            continue
        remap = np.full(lab.max() + 1, -1, np.int32)
        for n, v in enumerate(parts_by):
            remap[v] = n
        ys, xs = np.nonzero(only)
        cuts.append([sorted(ids), round(float(xs.mean() + 0.5) * CELL, 1), round(h - float(ys.mean() + 0.5) * CELL, 1), rows_of(remap[lab])])
    cuts.sort(key=lambda c: (c[0], c[1], c[2]))

    doors = []
    for o in env.objects:
        if o.type.name != 'MonoBehaviour':
            continue
        raw = o.get_raw_data()
        if len(raw) < 28 or struct.unpack_from('<q', raw, 20)[0] not in tp_ids:
            continue
        tt = o.read_typetree()
        to = (tt.get('targetScene') or '').lower()
        if not to or to == '[dynamic]':
            continue
        xy = graph.world_xy(objs, tt['m_GameObject']['m_PathID'])
        if not xy:
            continue
        doors.append([to, round(xy[0], 2), round(xy[1], 2), part_at(lab_closed, *xy), part_at(lab_open, *xy)])
    doors.sort()
    out = {'size': [w, h], 'doors': doors, 'moving': sorted([p, sorted(s)] for p, s in pieces.items()), 'open': rows_of(lab_open)}
    if cuts:
        out['cuts'] = cuts
    return out


def init(scenes, classes, tp_ids, sizes):
    global CTX
    CTX = (scenes, classes, tp_ids, sizes)


def one(name):
    scenes, classes, tp_ids, sizes = CTX
    size = sizes.get(name)
    if not size or not size[0] or not size[1]:
        return name, None
    t = scene_terrain(UnityPy.load(os.path.join(scenes, name + '.bundle')), classes, tp_ids, size)
    return name, t if t['doors'] else None


def main(game, only):
    aa = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64')
    scenes = os.path.join(aa, 'scenes_scenes_scenes')
    mono = next(os.path.join(aa, f) for f in os.listdir(aa) if f.endswith('_monoscripts.bundle'))
    classes = {o.path_id: o.read().m_ClassName for o in UnityPy.load(mono).objects if o.type.name == 'MonoScript'}
    tp_ids = {k for k, v in classes.items() if v == 'TransitionPoint'}
    sizes = json.load(open(PICKUPS))['sizes']
    names = sorted(f[:-7] for f in os.listdir(scenes) if f.endswith('.bundle'))
    if only:
        names = [n for n in names if n in {s.lower() for s in only}]
    out = {}
    with Pool(min(JOBS, os.cpu_count() or 1), init, (scenes, classes, tp_ids, sizes), maxtasksperchild=40) as pool:
        for i, (name, t) in enumerate(pool.imap_unordered(one, names)):
            if t:
                out[name] = t
            if i % 100 == 0:
                print(f'{i}/{len(names)}', file=sys.stderr, flush=True)
    if only:
        for name in sorted(out):
            print(name, json.dumps(out[name], indent=1))
        return
    with open(OUT, 'w') as fh:
        fh.write('{"scenes": {\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in sorted(out.items())) + '\n}}\n')
    print(f'{os.path.relpath(OUT, ROOT)}: {len(out)} scenes, {sum(len(v["doors"]) for v in out.values())} doors')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2:])
