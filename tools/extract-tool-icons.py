"""tools/extract-tool-icons.py: the game's own pictures of the Tools and Crests js/data.js marks
expansion (Sea of Sorrow's, whose wiki pictures tools/fetch-icons.js can't fetch: the wiki refuses
scripts its files, 403, and their pages were a day old), into assets/icons/tools/<id>.webp and
assets/icons/crests/<id>.webp, and the Seafarer's evolution as crests/seafarer-2.webp (Progress
draws it as its own point of the %). One command, the game installed, UnityPy as
tools/extract-map.py:
    /tmp/unitypy/bin/python tools/extract-tool-icons.py "<Steam>/steamapps/common/Hollow Knight Silksong"
Each is found by its save name (js/collectibles.js TOOLS and CRESTS) in dataassets/tools/: a
ToolItem's inventorySprite (or, for one with states, as the Linecaster's lava variant, its first
state's InventorySprite), a ToolCrest's crestSprite, the sprites in the inventory atlases. A Tool
is saved at its own size, a Crest scaled to 256 px wide as the wiki's are (assets/icons/crests/),
lossless. Team Cherry's art, published as the map is (the colophon says so). Re-run after a patch
(npm run refresh, step game-art). """
import json, os, subprocess, sys
import UnityPy
from PIL import Image

UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'   # Unity 6 strips its version from the bundles
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'icons')
EVOLVED = {'seafarer': 'Seafarer_v2'}   # a Crest whose evolution is a point of the %: its picture as <id>-2


def sprite_of(r, d):
    if 'crestSprite' in d:
        return r.crestSprite
    if (d.get('inventorySprite') or {}).get('m_PathID'):
        return r.inventorySprite
    if d.get('states'):
        return r.states[0].InventorySprite
    return None


def main(game):
    want = json.loads(subprocess.run(['node', '-e', "require('./js/data.js'); const CO = require('./js/collectibles.js'); console.log(JSON.stringify(["
                                      "...SS.data.TOOLS.filter((x) => x.expansion).map((x) => ['tools', x.id, CO.TOOLS[x.id][0]]),"
                                      "...SS.data.CRESTS.filter((x) => x.expansion).map((x) => ['crests', x.id, CO.CRESTS[x.id]])]))"],
                                     cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    for kind, id, save in list(want):
        if kind == 'crests' and id in EVOLVED:
            want.append(['crests', id + '-2', EVOLVED[id]])
    by_save = {save: (kind, id) for kind, id, save in want}
    aa = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64')
    atl = os.path.join(aa, 'atlases_assets_assets', 'sprites', '_atlases')
    tools = os.path.join(aa, 'dataassets_assets_assets', 'dataassets', 'tools')
    env = UnityPy.load(os.path.join(tools, 'toolitems.bundle'), os.path.join(tools, 'crestitems.bundle'),
                       *[os.path.join(atl, f) for f in sorted(os.listdir(atl)) if f.startswith('inventory')])
    done = {}
    for o in env.objects:
        if o.type.name != 'MonoBehaviour':
            continue
        try:
            d = o.read_typetree()
        except Exception:
            continue
        hit = by_save.get(d.get('m_Name'))
        if not hit or hit in done.values() or 'displayName' not in d and 'isCounted' not in d:
            continue
        m = sprite_of(o.read(), d)
        if m is None:
            continue
        sp = m.read()
        img = sp.image.convert('RGBA')
        img = img.crop(img.getbbox())   # what it draws
        kind, id = hit
        if kind == 'crests' and img.width != 256:
            img = img.resize((256, round(img.height * 256 / img.width)), Image.LANCZOS)
        os.makedirs(os.path.join(OUT, kind), exist_ok=True)
        img.save(os.path.join(OUT, kind, id + '.webp'), 'WEBP', lossless=True, method=6)
        done[d['m_Name']] = hit
        print(f'{kind}/{id:14} {sp.m_Name:32} {img.size[0]}x{img.size[1]}')
    missing = [f'{k}/{i}' for k, i, s in want if s not in done]
    if missing:
        sys.exit(f'extract-tool-icons: no picture found for {", ".join(missing)}: the Tools changed')
    print(f'{len(done)} pictures → {os.path.relpath(OUT, ROOT)}/tools|crests')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1])
