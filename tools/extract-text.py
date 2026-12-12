"""tools/extract-text.py: the game's text dump made from the installed game, the plan B for
kb/data/all_text.json when stradivari96/silksong-translator (where tools/game-text.js downloads it
from) hasn't caught up with a patch. Same shape as the dump ({ EN: { key: text }, ES: ... }, 11
languages), made the way that repository makes it (its decrypt_textassets.py and generate_json.py,
read on 30-Nov-2026), so tools/game-text.js and every generator read it unchanged.
Needs the game installed and UnityPy, as tools/extract-map.py, and pycryptodome for the cipher:
    uv venv /tmp/unitypy && uv pip install --python /tmp/unitypy/bin/python UnityPy pycryptodome
    /tmp/unitypy/bin/python tools/extract-text.py "<Steam>/steamapps/common/Hollow Knight Silksong" [--out=<file>] [--check=<file>]
It writes kb/data/all_text.json (or --out); --check=<file> writes nothing and compares what it reads
with that dump instead, key by key, and exits 1 on any difference (npm run refresh -- --text=game
runs it). A few seconds.

Where the text is (read on 30-Nov-2026, patch 1.0.30000; design/00-study.md §4.1): 405 TextAssets in
Hollow Knight Silksong_Data/resources.assets, one per language and sheet, named <LANG>_<Sheet>
(EN_Tools, ES_Journal, ZH_TW_Map Zones…). Each is base64 of AES-256-ECB with PKCS7 padding, under the
same key as the saves (js/savefile.js), and decrypts to an XML sheet of <entry name="KEY">text</entry>.
The dump keeps a sheet's entries as the translator's generate_json.py does: <br> becomes a line
break, each page mark (<page>, <hpage>, <page=S>…) a blank line, the text trimmed, the empty ones
left out, and the _Deprecated sheets skipped. A key in two sheets of one language keeps the last
sheet's text (by name, as the translator's files sort): the dump of 1.0.30000 has none that differ.
An expansion that brings its sheets in an Addressables bundle instead of resources.assets would
need BUNDLES below to name it: the script stops if a language's sheet count changes. """
import base64, json, os, re, sys, warnings
import xml.etree.ElementTree as ET
import UnityPy
from Crypto.Cipher import AES

UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'   # Unity 6 strips its version from the bundles
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'kb', 'data', 'all_text.json')
KEY = b'UKu52ePUBwetZ9wNX88o54dnfKRu0T1l'   # the saves' key (js/savefile.js)
LANGS = ['DE', 'EN', 'ES', 'FR', 'IT', 'JA', 'KO', 'PT', 'RU', 'ZH_TW', 'ZH']   # the dump's order
# Sheets per language, the _Deprecated one among them (ZH_TW has no _Deprecated sheet): 36 in 1.0.30000,
# 37 in 1.1.33339 (Sea of Sorrow brought <LANG>_Bay, Pharloom Bay's, in resources.assets too)
SHEETS = {l: 36 if l == 'ZH_TW' else 37 for l in LANGS}
BUNDLES = []         # Addressables bundles (under StreamingAssets/aa/StandaloneLinux64/) with sheets of their own: none (the *bay* ones read on 12-Dec-2026)
PAGE = re.compile(r'<hpage>|<page(=[A-Z])?>|<Page>')


def lang_of(name):
    return 'ZH_TW' if name.startswith('ZH_TW_') else name[:2] if name[2:3] == '_' and name[:2] in LANGS else None


def decrypt(script):
    raw = base64.b64decode(script.strip())
    out = AES.new(KEY, AES.MODE_ECB).decrypt(raw)
    pad = out[-1]
    return out[:-pad] if 1 <= pad <= 16 else out


def sheets(game):
    data = os.path.join(game, 'Hollow Knight Silksong_Data')
    if not os.path.isdir(data):
        sys.exit(f'extract-text: no "Hollow Knight Silksong_Data" in {game}: is that the game\'s folder?')
    files = [os.path.join(data, 'resources.assets')]
    files += [os.path.join(data, 'StreamingAssets', 'aa', 'StandaloneLinux64', b) for b in BUNDLES]
    found = {}
    for f in files:
        env = UnityPy.load(f)
        for o in env.objects:
            if o.type.name != 'TextAsset':
                continue
            d = o.read()
            if lang_of(d.m_Name):
                s = d.m_Script
                found[d.m_Name] = s.encode('utf-8', 'surrogateescape') if isinstance(s, str) else bytes(s)
    return found


def dump(found):
    out = {l: {} for l in LANGS}
    count = {l: 0 for l in LANGS}
    for name in sorted(found):
        lang = lang_of(name)
        count[lang] += 1
        if name.endswith('_Deprecated'):
            continue
        root = ET.fromstring(decrypt(found[name]).decode('utf-8-sig'))
        for e in root:
            if not e.text:
                continue
            text = PAGE.sub('\n\n', e.text.replace('<br>', '\n')).strip()
            if text:
                out[lang][e.get('name')] = text
    odd = {l: n for l, n in count.items() if n != SHEETS[l]}
    if odd:
        sys.exit(f'extract-text: sheets per language changed: {odd}. A patch moved or added '
                 'sheets: check where (BUNDLES), then set SHEETS')
    return out


def check(mine, theirs):
    bad = 0
    for l in LANGS:
        a, b = mine.get(l, {}), theirs.get(l, {})
        only_a, only_b = sorted(set(a) - set(b)), sorted(set(b) - set(a))
        diff = sorted(k for k in set(a) & set(b) if a[k] != b[k])
        if only_a or only_b or diff:
            bad += 1
            print(f'{l}: {len(only_a)} keys only in the game, {len(only_b)} only in the dump, {len(diff)} differ')
            for k in (only_a[:5] + only_b[:5] + diff[:5]):
                print(f'   {k}: {a.get(k)!r} | {b.get(k)!r}'[:200])
        else:
            print(f'{l}: {len(a)} keys, identical')
    extra = sorted(set(theirs) - set(LANGS))
    if extra:
        bad += 1
        print('languages only in the dump: ' + ', '.join(extra))
    return bad


def main(game, out, against):
    warnings.filterwarnings('ignore')
    mine = dump(sheets(game))
    if against:
        sys.exit(1 if check(mine, json.load(open(against, encoding='utf-8'))) else 0)
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(mine, f, ensure_ascii=False, indent=2)
    print(f'{os.path.relpath(out)}: ' + ', '.join(f'{l} {len(mine[l])}' for l in LANGS))


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        sys.exit(__doc__)
    opt = lambda k: next((a.split('=', 1)[1] for a in sys.argv if a.startswith(k + '=')), None)
    main(args[0], opt('--out') or OUT, opt('--check'))
