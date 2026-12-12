"""tools/extract-tools.py: the game's own list of Tools and Crests, from its files, into
kb/data/game/tools.json: what the save calls each one, its name's key, its colour and whether the
game's completion counts it. One command, the game installed, UnityPy as tools/extract-map.py:
    /tmp/unitypy/bin/python tools/extract-tools.py "<Steam>/steamapps/common/Hollow Knight Silksong"
A few seconds. Re-run it after a patch (npm run refresh, step items).

Why: the wiki (gen-data) and the completionist (gen-collectibles) name the Tools, and both trail
a patch. Sea of Sorrow (1.1.33339, 11-Dec-2026) brought five Tools whose wiki pages had no
{{Localisation}} a day later and which the completionist didn't list; the game had them all. The
generators fall back on this file for such a Tool: its key into the game's text by its English
name, its save name, its colour and whether it counts.

What it reads (12-Dec-2026, patch 1.1.33339): dataassets/tools/toolitems.bundle, one ToolItem
(a MonoBehaviour) per Tool: m_Name is the save's name (playerData Tools), displayName its name's
sheet and key (none on the two liquid Tools, Flea Brew and Lifeblood Syringe, named by their
states), type its colour (0 red, 1 blue, 2 yellow, 3 a Silk Skill), isCounted whether
PlayerData.CountGameCompletion counts it, and countKey the Tool it counts as (an upgrade counts
as its base: Curve Claws Upgraded as Curve Claws; the game groups by it, ToolItemManager.GetCount;
the three Silkshots' key is an object of its own, kept as #<file>:<path id>).
temptools.bundle (a test Tool with no name) is left out. dataassets/tools/crestitems.bundle, one
ToolCrest per Crest: m_Name the save's (playerData ToolEquips), displayName, isHidden (the Cursed
and Cloakless states) and previousVersion (an evolution: Hunter_v2, Seafarer_v2); the game counts
the Crests that are base versions and not hidden (GetUnlockedCrestsCount).

And the figures a wiki page that isn't finished leaves out (12-Dec-2026, for Sea of Sorrow's;
tools/gen-data.js checks each rule against every base Tool the wiki does give). How the game uses
them was read in its code the same day (Assembly-CSharp.dll, its IL):
  storage   baseStorageAmount, the uses with no Tool Pouch upgrade; what ToolItemManager
            .GetToolStorageAmount adds is floor(storage x 0.25 x upgrades).
  damage    per Tool (DAMAGE below). burst: a DamageReference's value (damages.bundle), one hit,
            x (1 + 0.6 x Crafting Kit), DamageEnemies.DoDamage. tick: a DamageTag
            (damagetags.bundle): its damageAmount, x the Kit's the same (DamageTag.OnHit), every
            delayPerHit seconds; how many ticks is the prefab's time or the tag's limit. strike:
            a NailImbuementConfig (profiles.bundle): NailDamageMultiplier, added into the Needle's
            own bracket like the Flintslate's, and with OnlyAffectNailArts on Needle Strikes only;
            with a DamageTag its LagHits aren't used (DoEnemyDamageNailImbuement). """
import json, os, sys
import UnityPy

UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'   # Unity 6 strips its version from the bundles
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'kb', 'data', 'game', 'tools.json')
COLORS = {0: 'red', 1: 'blue', 2: 'yellow', 3: 'skill'}


# save name -> what hurts with it: [figure, bundle, asset, the fields of it kept]
DAMAGE = {
    'Dustpilo': [('burst', 'damages', 'Tool_dustpilo_core_explosion DamageEnemies', ['value']),
                 ('tick', 'damagetags', 'Dust Cloud', ['damageAmount', 'delayPerHit', 'isToolDamage'])],
    'Salt Satchel': [('strike', 'profiles', 'Salt Nail', ['NailDamageMultiplier', 'OnlyAffectNailArts', 'DamageTagTicksOverride']),
                     ('tick', 'damagetags', 'Salt', ['damageAmount', 'delayPerHit', 'isToolDamage'])],
}


def objects(path, field):
    env = UnityPy.load(path)
    for o in env.objects:
        if o.type.name != 'MonoBehaviour':
            continue
        try:
            d = o.read_typetree()
        except Exception:
            continue
        if field in d:
            yield o.path_id, d


def key_of(d):
    n = d.get('displayName') or {}
    return (n.get('Key') or None), (n.get('Sheet') or None)


def main(game):
    base = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64',
                        'dataassets_assets_assets', 'dataassets', 'tools')
    raw = list(objects(os.path.join(base, 'toolitems.bundle'), 'isCounted'))
    by_id = {pid: d['m_Name'] for pid, d in raw}
    tools = []
    for pid, d in raw:
        if d.get('type') not in COLORS:
            sys.exit(f'extract-tools: {d["m_Name"]} has type {d.get("type")}, not one of {COLORS}: the Tools changed')
        key, sheet = key_of(d)
        ck = d.get('countKey') or {}
        # Another Tool by its save name; or, for a key that isn't a Tool of this bundle (the three
        # Silkshots count as one object of their own), the reference, the same for all of them.
        to = ck.get('m_PathID') or 0
        group = (by_id[to] if not ck.get('m_FileID') and to in by_id else f'#{ck.get("m_FileID")}:{to}') if to else None
        tools.append({'save': d['m_Name'], 'key': key, 'sheet': sheet, 'color': COLORS[d['type']],
                      'counted': bool(d['isCounted']), 'countsAs': group,
                      'storage': d.get('baseStorageAmount') or 0})
    # The figures (DAMAGE): each asset by its name, in its own bundle, wherever the catalogue keeps it.
    paths = {f: os.path.join(dp, f) for dp, _, fn in os.walk(os.path.join(base, '..', '..', '..')) for f in fn if f.endswith('.bundle')}
    for save, wants in DAMAGE.items():
        t = next((x for x in tools if x['save'] == save), None) or sys.exit(f'extract-tools: no Tool {save} for its damage')
        t['damage'] = {}
        for figure, bundle, asset, fields in wants:
            found = [d for _, d in objects(paths.get(bundle + '.bundle') or sys.exit(f'extract-tools: no {bundle}.bundle'), fields[0]) if d['m_Name'] == asset]
            if len(found) != 1:
                sys.exit(f'extract-tools: {len(found)} {asset} in {bundle}.bundle, not one')
            t['damage'][figure] = {k: round(found[0][k], 4) for k in fields}
    raw = list(objects(os.path.join(base, 'crestitems.bundle'), 'displayName'))
    by_id = {pid: d['m_Name'] for pid, d in raw}
    crests = []
    for pid, d in raw:
        key, sheet = key_of(d)
        prev = (d.get('previousVersion') or {}).get('m_PathID') or 0
        crests.append({'save': d['m_Name'], 'key': key, 'sheet': sheet, 'hidden': bool(d.get('isHidden')),
                       'previous': by_id.get(prev) if prev else None})
    tools.sort(key=lambda t: t['save'])
    crests.sort(key=lambda c: c['save'])
    if len(tools) < 60 or len(crests) < 10:
        sys.exit(f'extract-tools: {len(tools)} Tools and {len(crests)} Crests, fewer than the game had: the bundles moved')
    with open(OUT, 'w', encoding='utf-8') as fh:
        json.dump({'tools': tools, 'crests': crests}, fh, indent=1, sort_keys=True, ensure_ascii=False)
        fh.write('\n')
    counted = len({t['countsAs'] or t['save'] for t in tools if t['counted']})
    print(f'{os.path.relpath(OUT, ROOT)}: {len(tools)} Tools ({counted} count, upgrades as their base), {len(crests)} Crests')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1])
