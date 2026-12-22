"""tools/extract-graph.py — how Pharloom's rooms connect, from the game's own files, into js/graph.js:
for each scene, the scenes its doors lead to. Needs the game installed and UnityPy, as
tools/extract-map.py does:
    uv venv /tmp/unitypy && uv pip install --python /tmp/unitypy/bin/python UnityPy
    /tmp/unitypy/bin/python tools/extract-graph.py "<Steam>/steamapps/common/Hollow Knight Silksong"
Re-run it after a patch that adds or moves rooms.

Where it is (found on 28-Sep-2026): each scene is a bundle of its own in
StreamingAssets/aa/StandaloneLinux64/scenes_scenes_scenes/, named after the scene in lower case,
and every way out of a room is a TransitionPoint (the game's class: a door, an edge, a drop),
whose targetScene is where it leads. Only those components are read: they're told apart by their
MonoScript's path id in the shared monoscripts bundle, without reading every MonoBehaviour's type
tree. A way out can be one-way (a drop, a door that only opens from one side), so the graph is
directed: A → B when A has a way to B. The scenes' own names, with their capitals, come from the
doors that lead to them and from js/map.js; a bundle nobody leads to keeps its lower-case name.
Some doors say "[dynamic]": where they lead is decided at run time, and the game's data says how
(read on 28-Sep-2026, each by its class): a DoorTargetCondition on the same object (targetIfTrue,
targetIfFalse: Verdania's webbed door), a PlayerDataTestResponse (the scene its IsFullfilled and
IsNotFulfilled events pass on: the Mist's ways in, the maze or its finished room); in the Mist
itself a MazeController (its rooms, taken at random, the rest room, the last hall and its exit), so
the entrance leads to every maze room, each to the others and the rest room, that to the last hall,
and that out. A door with none of these goes back where it was entered from (the caravan's Spa,
wherever the caravan stands). Three more ways that aren't doors: a scene loaded on top of another
(SceneAdditiveLoadConditional's sceneNameToLoad: the caravan at Greymoor and at Fleatopia), both
ways; a memory's way in (a "Memory Scene" object's FSM names the scene: Verdania), one way; and a
ride, an FSM's BeginSceneTransition action with a scene's name (read on 13-Oct-2026), kept when
that scene's FSM rides back: the Cogwork Core's lift to the Cradle (Cog_Dancers' Boss Scene and
Song_Tower_01's Travel Control), the Cradle's only way on foot, without which a bench at the
Terminus with no Ventrica station open reached nothing. A ride with no way back is an event, not
a way (a Slab Fly's cage carries Hornet to the Slab, a memory or a boss's arena ends, an ending).
Not in it: the Bellways and the Ventrica, which aren't doors (js/rooms.js adds the stations a
save has opened).

And where each door is, into js/doors.js (design/151-route-study.md, for the Map's route): a
TransitionPoint's position in its scene (its Transform and its parents', their scale; no door is
rotated), placed on the map as js/rooms.js mapPoint places a point: the scene's own room in js/map.js,
its size from kb/data/game/pickups.json (tools/extract-pickups.py). "from>to" in lower case → the
points of from's doors to to, in the map's pixels; a door whose scene the game decides at run time
(a DoorTargetCondition, a PlayerDataTestResponse) is one at each of the scenes it may lead to. A
door in a scene the map doesn't draw (an interior) has no point. The two sides of a doorway land a couple of pixels apart (median 2.1 px on
21-Dec-2026). """
import json, os, re, struct, sys
import UnityPy

UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
OUT = os.path.join(ROOT, 'js', 'graph.js')
DOORS_OUT = os.path.join(ROOT, 'js', 'doors.js')
PICKUPS = os.path.join(ROOT, 'kb', 'data', 'game', 'pickups.json')


def rides_of(tt, names_set):
    """The scenes an FSM sends Hornet to by name: each BeginSceneTransition action whose sceneName
    is a scene's, not a variable's (a station's or a memory's is decided at run time)."""
    out = set()
    for state in tt.get('fsm', {}).get('states', []):
        ad = state.get('actionData', {})
        actions, starts, on = ad.get('actionNames', []), ad.get('actionStartIndex', []), ad.get('actionEnabled', [])
        pname, ppos, strs = ad.get('paramName', []), ad.get('paramDataPos', []), ad.get('fsmStringParams', [])
        for i, a in enumerate(actions):
            if not a.endswith('.BeginSceneTransition') or (i < len(on) and not on[i]):
                continue
            end = starts[i + 1] if i + 1 < len(starts) else len(pname)
            for j in range(starts[i], end):
                if pname[j] != 'sceneName':
                    continue
                v = strs[ppos[j]]
                if not v.get('useVariable') and (v.get('value') or '').lower() in names_set:
                    out.add(v['value'])
    return out


def world_xy(objs, go):
    """A GameObject's position in its scene: its Transform's, carried up through its parents' (their
    position and scale)."""
    o = objs.get(go)
    if o is None:
        return None
    comps = o.read_typetree().get('m_Component', [])
    tid = comps[0]['component']['m_PathID'] if comps else 0
    x = y = 0.0
    while tid and tid in objs:
        t = objs[tid].read_typetree()
        p, sc = t['m_LocalPosition'], t['m_LocalScale']
        x, y = x * sc['x'] + p['x'], y * sc['y'] + p['y']
        tid = t['m_Father']['m_PathID']
    return x, y


def map_point(rooms, sizes, scene, x, y):
    """js/rooms.js mapPoint: a point of a scene on the map, by its own room and its size."""
    key = rooms.get(scene.lower())
    size = sizes.get(scene.lower())
    if not key or not size or not key[2] or not key[3] or not size[0] or not size[1]:
        return None
    p = [round(key[0] + x / size[0] * key[2], 1), round(key[1] + (1 - y / size[1]) * key[3], 1)]
    # One well past its room's edge is a trigger the scene keeps off where Hornet goes (Bay_Fort_07's
    # floor of trapdoors has one 560 px past its end, the sea's scenes others): no point.
    if p[0] < key[0] - 10 or p[0] > key[0] + key[2] + 10 or p[1] < key[1] - 10 or p[1] > key[1] + key[3] + 10:
        return None
    return p


def main(game):
    aa = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64')
    scenes = os.path.join(aa, 'scenes_scenes_scenes')
    mono = next(os.path.join(aa, f) for f in os.listdir(aa) if f.endswith('_monoscripts.bundle'))
    classes = {o.path_id: o.read().m_ClassName for o in UnityPy.load(mono).objects if o.type.name == 'MonoScript'}
    ids = {c: {k for k, v in classes.items() if v == c} for c in
           ('TransitionPoint', 'DoorTargetCondition', 'PlayerDataTestResponse', 'SceneAdditiveLoadConditional',
            'MazeController', 'PlayMakerFSM')}
    out, extra, back, mazes, rides, doors = {}, {}, set(), {}, {}, {}
    names = sorted(f[:-7] for f in os.listdir(scenes) if f.endswith('.bundle'))
    names_set = set(names)
    for i, name in enumerate(names):
        env = UnityPy.load(os.path.join(scenes, name + '.bundle'))
        objs = {o.path_id: o for o in env.objects}
        to, dyn, cond, memory = set(), [], {}, set()
        # The objects named "Memory Scene" (their raw data holds the name), for their FSMs.
        for o in env.objects:
            if o.type.name == 'GameObject' and b'Memory Scene' in o.get_raw_data():
                memory.add(o.path_id)
        for o in env.objects:
            if o.type.name != 'MonoBehaviour':
                continue
            raw = o.get_raw_data()
            if len(raw) < 28:
                continue
            sid = struct.unpack_from('<q', raw, 20)[0]
            kind = next((c for c, pids in ids.items() if sid in pids), None)
            if kind == 'PlayMakerFSM' and b'BeginSceneTransition' in raw:
                rides.setdefault(name, set()).update(rides_of(o.read_typetree(), names_set))
            if not kind or (kind == 'PlayMakerFSM' and struct.unpack_from('<q', raw, 4)[0] not in memory):
                continue
            tt = o.read_typetree()
            go = tt['m_GameObject']['m_PathID']
            if kind == 'TransitionPoint':
                t = tt.get('targetScene') or ''
                if t == '[dynamic]':
                    dyn.append(go)
                elif t and t.lower() != name:
                    to.add(t)
                if t and t != '[dynamic]' and t.lower() != name:
                    xy = world_xy(objs, go)
                    if xy:
                        doors.setdefault(name, []).append((t.lower(), xy))
            elif kind == 'DoorTargetCondition':
                cond.setdefault(go, set()).update(x for x in (tt.get('targetIfTrue'), tt.get('targetIfFalse')) if x)
            elif kind == 'PlayerDataTestResponse':
                for ev in ('IsFullfilled', 'IsNotFulfilled'):
                    for c in tt.get(ev, {}).get('m_PersistentCalls', {}).get('m_Calls', []):
                        a = c.get('m_Arguments', {}).get('m_StringArgument')
                        if a and a.lower() in names_set:   # not an entry point's name
                            cond.setdefault(go, set()).add(a)
            elif kind == 'SceneAdditiveLoadConditional':
                t = tt.get('sceneNameToLoad')
                if t:
                    extra.setdefault(t.lower(), set()).add(name)
            elif kind == 'MazeController':
                mazes[name] = tt
            else:
                for v in tt.get('fsm', {}).get('variables', {}).get('stringVariables', []):
                    if v.get('value', '').lower() in names_set:
                        to.add(v['value'])
        for go in dyn:
            if go in cond:
                to.update(cond[go])
                # Where it is, for each scene it may lead to (js/doors.js): a door the game decides
                # at run time is still a door (Shadow_04's to Dust_09 or the Mist).
                xy = world_xy(objs, go)
                if xy:
                    for t in cond[go]:
                        if t.lower() != name:
                            doors.setdefault(name, []).append((t.lower(), xy))
            elif name not in mazes:
                back.add(name)
        if dyn and name in mazes and not any(go in cond for go in dyn):
            back.discard(name)
            mazes[name]['dynamic'] = True
        out[name] = {t for t in to if t.lower() != name}
        if i % 50 == 0:
            print(f'{i}/{len(names)} {name}', file=sys.stderr, flush=True)
    # The Mist: the scenes with a MazeController whose doors are left to it. The last hall is the
    # scene the others name as their exit; its own exit is outside the maze.
    halls = {m.get('exitSceneName', '').lower() for m in mazes.values()}
    for name, m in mazes.items():
        if not m.get('dynamic'):
            continue
        rooms, rest, exit_ = m.get('sceneNames', []), m.get('restSceneName', ''), m.get('exitSceneName', '')
        if name in [r.lower() for r in rooms]:
            out[name].update([r for r in rooms if r.lower() != name] + [rest])
        elif name == rest.lower():
            out[name].update(rooms + [exit_])
        elif name in halls:
            out[name].add(exit_)
        else:   # the entrance: into the maze, and back where Hornet came from
            out[name].update(rooms)
            back.add(name)
    # A scene loaded on top of another is the same place, both ways, when it has doors of its own
    # (the caravan's); boss arenas, cutscenes and the Bellway's ride don't.
    for k, hosts in extra.items():
        if out.get(k):
            out[k].update(hosts)
            for h in hosts:
                out[h].add(k)
    # A ride is a way when the scene it leads to rides back (a lift); one way, it's an event.
    for name, to in rides.items():
        for t in to:
            if any(b.lower() == name for b in rides.get(t.lower(), ())):
                out[name].add(t)
    # A door with nothing else to say leads back to every scene that leads to it.
    for name in back:
        out[name].update(k for k, v in out.items() for t in v if t.lower() == name)
    out = {k: sorted(v, key=str.lower) for k, v in out.items()}
    # The scenes' names with their capitals: from the doors, then from the map. Every name met
    # above in lower case (a bundle's) takes them.
    proper = {}
    for to in out.values():
        for t in to:
            if t != t.lower():
                proper.setdefault(t.lower(), t)
    for to in out.values():
        for t in to:
            proper.setdefault(t.lower(), t)
    src = open(os.path.join(ROOT, 'js', 'map.js')).read()
    for k in json.loads(re.search(r'SS\.map = (\{.*\});', src).group(1))['ROOMS']:
        proper.setdefault(k.lower(), k)
    GRAPH = {proper.get(k, k): sorted({proper.get(t.lower(), t) for t in v}, key=str.lower) for k, v in sorted(out.items()) if v}
    edges = sum(len(v) for v in GRAPH.values())
    data = json.dumps(GRAPH, separators=(',', ':'))
    open(OUT, 'w').write(
        "/* js/graph.js — how the rooms connect: scene → the scenes its ways out lead to.\n"
        "   GENERATED by tools/extract-graph.py from the game's own files (each scene's\n"
        "   TransitionPoints, and the lifts its FSMs ride both ways): not edited by hand. Directed: a\n"
        "   drop leads one way. The Bellways and the Ventrica aren't in it (js/rooms.js adds a save's). */\n"
        "(() => {\n  'use strict';\n  const SS = globalThis.SS || (globalThis.SS = {});\n"
        f"  SS.graph = {data};\n"
        "  if (typeof module !== 'undefined' && module.exports) module.exports = SS.graph;\n})();\n")
    print(f'{len(GRAPH)} scenes with ways out, {edges} ways → js/graph.js ({os.path.getsize(OUT) // 1024} KB)')
    write_doors(doors, src)


def write_doors(doors, map_src):
    """js/doors.js: each door's point on the map, "from>to" → [[x, y]], a point once (two doors of a
    room to the same room a few pixels apart, a door and its firstEntry twin, are one)."""
    rooms = {k.lower(): v for k, v in json.loads(re.search(r'SS\.map = (\{.*\});', map_src).group(1))['ROOMS'].items()}
    sizes = json.load(open(PICKUPS))['sizes']
    out, n, placed = {}, 0, 0
    for scene in sorted(doors):
        for target, (x, y) in doors[scene]:
            n += 1
            p = map_point(rooms, sizes, scene, x, y)
            if not p:
                continue
            placed += 1
            pts = out.setdefault(scene + '>' + target, [])
            if not any(abs(q[0] - p[0]) + abs(q[1] - p[1]) < 3 for q in pts):
                pts.append(p)
    data = json.dumps({k: out[k] for k in sorted(out)}, separators=(',', ':'))
    open(DOORS_OUT, 'w').write(
        "/* js/doors.js: where each door is on the map: \"from>to\" (the scenes in lower case) → the points\n"
        "   of from's ways out to to, in the map's pixels (js/map.js). GENERATED by tools/extract-graph.py from\n"
        "   the game's TransitionPoints and kb/data/game/pickups.json's scene sizes: not edited by hand. The\n"
        "   Map's route draws its thread through them (js/route.js); a scene the map doesn't draw has none. */\n"
        "(() => {\n  'use strict';\n  const SS = globalThis.SS || (globalThis.SS = {});\n"
        f"  SS.doors = {data};\n"
        "  if (typeof module !== 'undefined' && module.exports) module.exports = SS.doors;\n})();\n")
    print(f'{placed} of {n} doors on the map, {len(out)} ways → js/doors.js ({os.path.getsize(DOORS_OUT) // 1024} KB)')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit('usage: extract-graph.py "<Steam>/steamapps/common/Hollow Knight Silksong"')
    main(sys.argv[1])
