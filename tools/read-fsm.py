"""tools/read-fsm.py: a PlayMaker FSM of the game's, read as text: its states, where each event leads,
and each action with its parameters, the variables by name. To check a rule of the game in its own
logic before the site says it (tools/extract-reelbugs.py's header was checked so, 21-Dec-2026: which
lure bites where). Needs the game installed and UnityPy and dnfile, as tools/extract-wishes.py:
    uv pip install --python /tmp/unitypy/bin/python UnityPy dnfile
    /tmp/unitypy/bin/python tools/read-fsm.py "<Steam>/steamapps/common/Hollow Knight Silksong" \\
        <bundle> [--object <name>] [--fsm <name>] [--state <name>]... [--list]
  <bundle>       a bundle's file name under StreamingAssets/aa/StandaloneLinux64 (searched for in its
                 folders: localpoolprefabspatch_assets_shared.bundle), or a path
  --object       only the FSMs on game objects whose name holds this (case ignored)
  --fsm          only FSMs of this name (Control, Surface Water Region Control…)
  --state        only these states (repeat it); none: every state
  --list         only the FSMs found: object and name, and how many states
A scene's FSMs are in its scenes_scenes_scenes/<scene>.bundle. Read-only; prints, writes nothing.

How an action's parameters are kept (PlayMaker's ActionData): each parameter has a type
(paramDataType, PlayMaker's ParamDataType, read here from the game's PlayMaker.dll rather than
written down, so a version that renumbers it still reads), a place (paramDataPos) in the list of
its type (fsmBoolParams, fsmStringParams…; an event and a plain string in stringParams; a plain
int, float or bool in byteData), and a name (paramName). A Fsm* parameter that uses a variable is
shown as $name. An action switched off in the editor is marked (off). """
import os, struct, sys, warnings

warnings.filterwarnings('ignore')
import UnityPy
UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'   # Unity 6 strips its version from the bundles
warnings.simplefilter('ignore')   # UnityPy warns of the fallback once per file


def fail(msg):
    sys.exit('tools/read-fsm.py: ' + msg)


def param_types(game):
    """PlayMaker's ParamDataType: its names by number, from PlayMaker.dll's constants."""
    import dnfile
    pe = dnfile.dnPE(os.path.join(game, 'Hollow Knight Silksong_Data', 'Managed', 'PlayMaker.dll'))
    t = next((t for t in pe.net.mdtables.TypeDef.rows if str(t.TypeName) == 'ParamDataType'), None) or fail('no ParamDataType in PlayMaker.dll')
    fields = {f.row_index: str(f.row.Name) for f in t.FieldList}
    out = {}
    for c in pe.net.mdtables.Constant.rows:
        if c.Parent.table.name == 'Field' and c.Parent.row_index in fields:
            out[struct.unpack('<i', c.Value.value)[0]] = fields[c.Parent.row_index]
    return out


# The list an Fsm* parameter's value is kept in, by its type's name.
LISTS = {'FsmFloat': 'fsmFloatParams', 'FsmInt': 'fsmIntParams', 'FsmBool': 'fsmBoolParams', 'FsmString': 'fsmStringParams',
         'FsmGameObject': 'fsmGameObjectParams', 'FsmObject': 'fsmObjectParams', 'FsmEnum': 'fsmEnumParams', 'FsmVector2': 'fsmVector2Params',
         'FsmVector3': 'fsmVector3Params', 'FsmColor': 'fsmColorParams', 'FsmRect': 'fsmRectParams', 'FsmQuaternion': 'fsmQuaternionParams',
         'FsmMaterial': 'fsmMaterialParams', 'FsmTexture': 'fsmTextureParams', 'FsmArray': 'fsmArrayParams', 'FsmVar': 'fsmVarParams',
         'FsmProperty': 'fsmPropertyParams', 'FsmEventTarget': 'fsmEventTargetParams', 'FsmOwnerDefault': 'fsmOwnerDefaultParams'}


def value(ad, kind, pos, size):
    """One parameter's value as text."""
    if kind in ('FsmEvent', 'String'):
        v = ad['stringParams'][pos]
        return ('event ' + v) if kind == 'FsmEvent' and v else repr(v)
    if kind in ('Integer', 'Enum', 'LayerMask'):
        return str(struct.unpack('<i', bytes(ad['byteData'][pos:pos + 4]))[0])
    if kind == 'Float':
        return f"{struct.unpack('<f', bytes(ad['byteData'][pos:pos + 4]))[0]:g}"
    if kind == 'Boolean':
        return str(bool(ad['byteData'][pos]))
    if kind == 'FsmOwnerDefault':
        x = (ad.get('fsmOwnerDefaultParams') or [None] * (pos + 1))[pos]
        return 'owner' if not x or not x.get('ownerOption') else '$' + x['gameObject'].get('name', '?')
    if kind in LISTS:
        x = (ad.get(LISTS[kind]) or [None] * (pos + 1))[pos]
        if not isinstance(x, dict):
            return '?'
        if x.get('useVariable') or x.get('variableName'):
            n = x.get('name') or x.get('variableName')
            return '$' + n if n else '(none)'   # PlayMaker's «None»: the parameter left unset
        for k in ('value', 'intValue', 'floatValue', 'boolValue', 'stringValue'):
            if k in x:
                return repr(x[k]) if isinstance(x[k], str) else str(x[k])
        return '(' + kind + ')'
    if kind == 'Array':
        return f'[{size}]'
    return '(' + kind + ')'


def show(fsm, types, states):
    for s in fsm['states']:
        if states and s['name'] not in states:
            continue
        print(f"  state «{s['name']}»: " + ', '.join(f"{t['fsmEvent']['name']} → {t['toState']}" for t in s['transitions']))
        ad = s['actionData']
        starts = list(ad['actionStartIndex']) + [len(ad['paramDataType'])]
        for a, name in enumerate(ad['actionNames']):
            parts = []
            for p in range(starts[a], starts[a + 1]):
                kind = types.get(ad['paramDataType'][p], str(ad['paramDataType'][p]))
                try:
                    v = value(ad, kind, ad['paramDataPos'][p], ad['paramByteDataSize'][p])
                except (IndexError, KeyError, struct.error):
                    v = '?'
                parts.append(f"{ad['paramName'][p] or '·'}={v}")
            off = '' if ad['actionEnabled'][a] else ' (off)'
            print(f"    {name.split(',')[0].split('.')[-1]}{off}  " + ' '.join(parts))


def main(argv):
    if len(argv) < 2:
        fail('usage: read-fsm.py <game folder> <bundle> [--object name] [--fsm name] [--state name]... [--list]')
    game, bundle, opt, states = argv[0], argv[1], {}, []
    i = 2
    while i < len(argv):
        k = argv[i]
        if k == '--list':
            opt['list'] = True
            i += 1
            continue
        if k not in ('--object', '--fsm', '--state') or i + 1 >= len(argv):
            fail(f'unknown option {k}')
        if k == '--state':
            states.append(argv[i + 1])
        else:
            opt[k[2:]] = argv[i + 1]
        i += 2
    path = bundle
    if not os.path.isfile(path):
        root = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64')
        path = next((os.path.join(d, bundle) for d, _, fs in os.walk(root) if bundle in fs), None) or fail(f'no bundle {bundle} in {root}')
    types = param_types(game)
    found = 0
    for o in UnityPy.load(path).objects:
        if o.type.name != 'MonoBehaviour':
            continue
        try:
            d = o.read_typetree()
        except Exception:
            continue
        if not isinstance(d.get('fsm'), dict) or 'states' not in d['fsm']:
            continue
        try:
            go = o.read().m_GameObject.read().m_Name
        except Exception:
            go = '?'
        f = d['fsm']
        if opt.get('object') and opt['object'].lower() not in go.lower():
            continue
        if opt.get('fsm') and f.get('name') != opt['fsm']:
            continue
        found += 1
        print(f"«{go}» FSM «{f.get('name')}»: {len(f['states'])} states")
        if not opt.get('list'):
            show(f, types, states)
    if not found:
        fail('no FSM matched')


if __name__ == '__main__':
    main(sys.argv[1:])
