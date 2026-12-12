"""tools/extract-journal.py: the game's own Hunter's Journal, from its files, into
kb/data/game/journal.json: every entry in the Journal's order with the kills it needs and whether
Nuu's reward needs it, and the enemies of the expansion's entries with their health and damage
modifiers. One command, the game installed, UnityPy as tools/extract-map.py:
    /tmp/unitypy/bin/python tools/extract-journal.py "<Steam>/steamapps/common/Hollow Knight Silksong"
About two minutes (every scene, in parallel). Re-run it after a patch (npm run refresh, step items).

Why: tools/gen-journal.js reads the wiki's table, which trails a patch. Sea of Sorrow (1.1.33339,
11-Dec-2026) brought 28 entries the table didn't have a day later, and the game puts them among the
others (200 to 222, 226 to 228, 230 and 231), so every number after them moved. The generators take from here what the wiki lacks, and check what it has against it.

What it reads (12-Dec-2026, patch 1.1.33339):
  · the order: the Master Journal List (dataassetsmasterlists_assets_all.bundle), the list
    EnemyJournalManager reads. An entry whose sprites are in the game's patch atlases
    (journal_enemy_icons_patch) is the expansion's: the game's own mark, the 28.
  · each EnemyJournalRecord (journalrecords.bundle): m_Name is the save's name
    (EnemyJournalKillData), displayName its key, killsRequired, isAlwaysUnlocked, and requiredType,
    what EnemyJournalRecord.IsRequiredForCompletion reads: 0 never, 1 always, 2 in Steel Soul only.
  · what the game counts with them (Assembly-CSharp): PlayerData.JournalIsCompleted is
    EnemyJournalManager.IsAllRequiredComplete, every required entry with its kills (the ones always
    unlocked aside), and Nuu gives the Hunter's Memento, and with it the achievement True Hunter
    (JOURNAL_FULL), only then (Halfway_01, her FSMs Dialogue and Control); no test of the expansion
    anywhere, so on 1.1 she asks every game for the expansion's too: 258, 259 in Steel Soul. The
    Journal pane's own count (JournalItemManager, with the Farsight) is out of those and the optional
    ones met, and shows an empty slot for each required entry not met. One who got the Memento
    before keeps it (nuuMementoAwarded).
  · the enemies of the expansion's entries: the HealthManager beside the EnemyDeathEffects that
    points at the record, in every scene: hp and damageScaling (Level1Mult…Level5Mult, the wiki's
    modifiers: the eight of these its pages give agree). Black-threaded health as the game makes it
    (BlackThreadState.SetupThreaded): hp × 2, or × its customHPMultiplier, floored, for an enemy
    with a BlackThreadState; the scene's zone doesn't matter but a memory's.
    BY_HAND: the bosses whose object doesn't point at their record. """
import importlib.util
import json, math, os, re, struct, sys, warnings
from collections import defaultdict
from multiprocessing import Pool
import UnityPy

warnings.filterwarnings('ignore')
UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'   # Unity 6 strips its version from the bundles
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'kb', 'data', 'game', 'journal.json')
REQUIRED = {0: 'never', 1: 'always', 2: 'steel'}
# (scene, object) → its entry: the bosses whose own EnemyDeathEffects names no record. The Captain's
# is recorded by his last scene once it's over (Award Boss Journal Entry), Plasmidia's by its corpse.
BY_HAND = {('bay_01_boss', 'Bay Pirate Boss'): 'NAME_PIRATE_BOSS', ('bay_treasure_island', 'Bay Pirate Boss'): 'NAME_PIRATE_BOSS',
           ('bay_cave_10', 'Blue Angel'): 'NAME_BLUEBLOOD_ANGEL'}
# (scene, object) → the state of its Control FSM that gives it another health for that fight (SetHP):
# the Captain's prefab has 400, his last fight's Final Idle sets 1600. What it sets is read, not written here.
SETS_HP = {('bay_treasure_island', 'Bay Pirate Boss'): 'Final Idle'}
G = {}


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def script(raw):
    return struct.unpack_from('<q', raw, 20)[0] if len(raw) >= 28 else None


def setup(game):
    aa = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64')
    mono = next(f for f in os.listdir(aa) if f.endswith('_monoscripts.bundle'))
    cls = {o.path_id: o.read().m_ClassName for o in UnityPy.load(os.path.join(aa, mono)).objects if o.type.name == 'MonoScript'}
    records, cab, files = {}, None, {}
    for o in UnityPy.load(os.path.join(aa, 'dataassets_assets_assets', 'dataassets', 'enemyjournal', 'journalrecords.bundle')).objects:
        if o.type.name != 'MonoBehaviour' or cls.get(script(o.get_raw_data())) != 'EnemyJournalRecord':
            continue
        d = o.read_typetree()
        records[o.path_id], cab = d, o.assets_file.name.lower()
        files[o.path_id] = o.assets_file.externals[d['iconSprite']['m_FileID'] - 1].path.split('/')[-1].lower()
    G.update(aa=aa, cls=cls, records=records, cab=cab, files=files, phases=load('phases', 'extract-phases.py'))


def scene(name):
    """The scene's enemies of the expansion's entries: (key, object, hp, modifiers, black-thread multiplier or None)."""
    cls, want = G['cls'], G['want']
    env = UnityPy.load(os.path.join(G['aa'], 'scenes_scenes_scenes', name + '.bundle'))
    rec, parts = {}, defaultdict(dict)
    fsms = defaultdict(list)
    for o in env.objects:
        if o.type.name != 'MonoBehaviour':
            continue
        raw = o.get_raw_data()
        c = cls.get(script(raw), '')
        go = struct.unpack_from('<q', raw, 4)[0] if len(raw) >= 12 else 0
        if c in ('HealthManager', 'BlackThreadState'):
            parts[go][c] = o
        elif c == 'PlayMakerFSM':
            fsms[go].append(o)
        elif c.startswith('EnemyDeathEffects') and c != 'EnemyDeathEffectsProfile':
            p = o.read_typetree().get('journalRecord') or {}
            ext = o.assets_file.externals
            if p.get('m_PathID') in want and p['m_FileID'] and ext[p['m_FileID'] - 1].path.split('/')[-1].lower() == G['cab']:
                rec[go] = want[p['m_PathID']]
    hand = {obj: k for (s, obj), k in BY_HAND.items() if s == name}
    out = []
    for go, c in parts.items():
        if 'HealthManager' not in c or (go not in rec and not hand):
            continue
        who = re.sub(r'\s*\(\d+\)$', '', c['HealthManager'].read().m_GameObject.read().m_Name)
        key = rec.get(go) or hand.get(who)
        if not key:
            continue
        h = c['HealthManager'].read_typetree()
        hp, times = h['hp'], None
        if (name, who) in SETS_HP:
            hp = next((ps['hp'] for o in fsms[go] for f in [o.read_typetree()['fsm']] if f['name'] == 'Control' for s in f['states']
                       if s['name'] == SETS_HP[(name, who)] for a, ps in G['phases'].actions(s) if a == 'SetHP'), None)
            if not isinstance(hp, int):
                raise SystemExit(f'extract-journal: {name} {who} sets no health in {SETS_HP[(name, who)]} any more: SETS_HP needs reading again')
        if 'BlackThreadState' in c:
            b = c['BlackThreadState'].read_typetree()
            times = round(b['customHPMultiplier'], 4) if b['useCustomHPMultiplier'] else 2
        out.append((key, who, hp, tuple(round(h['damageScaling'][f'Level{i}Mult'], 4) for i in range(1, 6)), times))
    return name, out


def init(game, want):
    setup(game)
    G['want'] = want


def main(game):
    setup(game)
    atlas = {}   # an atlas's file → whether it's the patch's
    folder = os.path.join(G['aa'], 'atlases_assets_assets', 'sprites', '_atlases')
    for f in os.listdir(folder):
        if f.startswith('journal_enemy_icons'):
            for o in UnityPy.load(os.path.join(folder, f)).objects:
                atlas[o.assets_file.name.lower()] = 'patch' in f
                break
    order = None
    for o in UnityPy.load(os.path.join(G['aa'], 'dataassetsmasterlists_assets_all.bundle')).objects:
        if o.type.name == 'MonoBehaviour' and G['cls'].get(script(o.get_raw_data())) == 'EnemyJournalRecordList':
            order = [x['m_PathID'] for x in o.read_typetree()['list']]
    if not order or sorted(order) != sorted(G['records']):
        sys.exit(f'extract-journal: the Master Journal List has {len(order or [])} entries and journalrecords.bundle {len(G["records"])}: the lists changed')
    records, want = [], {}
    for pid in order:
        d = G['records'][pid]
        if d['requiredType'] not in REQUIRED or G['files'][pid] not in atlas:
            sys.exit(f'extract-journal: {d["m_Name"]}: requiredType {d["requiredType"]}, its icon in {G["files"][pid]}: the records changed')
        r = {'key': d['displayName']['Key'], 'save': d['m_Name'], 'kills': d['killsRequired'], 'required': REQUIRED[d['requiredType']]}
        if d['isAlwaysUnlocked']:
            r['start'] = True
        others = [G['records'][x['m_PathID']]['displayName']['Key'] for x in d['completeOthers'] if x['m_PathID'] in G['records']]
        if others:
            r['completes'] = others
        if atlas[G['files'][pid]]:
            r['expansion'] = True
            want[pid] = r['key']
        records.append(r)
    scenes = sorted(f[:-7] for f in os.listdir(os.path.join(G['aa'], 'scenes_scenes_scenes')) if f.endswith('.bundle'))
    foes = defaultdict(lambda: defaultdict(lambda: {'n': 0, 'objects': set(), 'scenes': set()}))
    with Pool(int(os.environ.get('JOBS', 4)), init, (game, want)) as pool:
        for name, found in pool.imap_unordered(scene, scenes, chunksize=8):
            for key, who, hp, mods, times in found:
                x = foes[key][(hp, mods, times)]
                x['n'] += 1
                x['objects'].add(who)
                x['scenes'].add(name)
    out = {}
    for key in (r['key'] for r in records if r['key'] in foes):
        # One row per health: an enemy that can't be black-threaded where it is has the same health.
        rows = {}
        for (hp, mods, times), x in foes[key].items():
            r = rows.setdefault((hp, mods), {'hp': hp, 'mods': list(mods), 'n': 0, 'objects': set(), 'scenes': set(), 'bt': set()})
            r['n'] += x['n']
            r['objects'] |= x['objects']
            r['scenes'] |= x['scenes']
            if times:
                r['bt'].add(math.floor(hp * times))
        out[key] = []
        for r in sorted(rows.values(), key=lambda r: (-r['n'], r['hp'])):
            if len(r['bt']) > 1:
                sys.exit(f'extract-journal: {key} has {sorted(r["bt"])} black-threaded: read it')
            row = {'hp': r['hp'], 'mods': r['mods'], 'n': r['n'], 'objects': sorted(r['objects']), 'scenes': sorted(r['scenes'])}
            if r['bt']:
                row['bt'] = r['bt'].pop()
            out[key].append(row)
    patch = load('pickups', 'extract-pickups.py').game_patch(game)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('{\n"patch": ' + json.dumps(patch) + ',\n"records": [\n' + ',\n'.join(json.dumps(r) for r in records)
                + '\n],\n"foes": {\n' + ',\n'.join(json.dumps(k) + ': ' + json.dumps(v) for k, v in out.items()) + '\n}\n}\n')
    exp = [r for r in records if r.get('expansion')]
    none = [r['key'] for r in exp if r['key'] not in out]
    print(f'{len(records)} entries, {len(exp)} the expansion\'s; required {sum(r["required"] == "always" for r in records)}, '
          f'{sum(r["required"] == "steel" for r in records)} more in Steel Soul; health read for {len(out)}, none for {", ".join(none) or "none"} → kb/data/game/journal.json')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1])
