"""tools/extract-journal-art.py — each Hunter's Journal entry's whole drawing, as the game's Journal
pane shows it beside the list (design/03-redesign.md, step 7, third round), into
assets/journal/art/, and the Hunter's symbol that heads the notes, into assets/journal/.
Needs the game installed and UnityPy, as tools/extract-map.py:
    /tmp/unitypy/bin/python tools/extract-journal-art.py "<Steam>/steamapps/common/Hollow Knight Silksong"
Where they are (read on 28-Sep-2026): each EnemyJournalRecord in
dataassets_assets_assets/dataassets/enemyjournal/journalrecords.bundle carries an iconSprite (the
round portrait, which the site takes from the wiki) and an enemySprite, the whole drawing, in
atlases_assets_assets/sprites/_atlases/journal_enemy_images.spriteatlas.bundle: 237, one per
entry, transparent, all at 64 px to the unit, drawn as they are (no scaling) on a soft light.
Each is written by its record's NAME_ key, lower-case (name_mossbone_crawler.webp), the key
js/journal.js carries. Sea of Sorrow's 28 have their round portrait from here too (their iconSprite,
in journal_enemy_icons_patch), into assets/icons/journal/ by the entry's id, as the wiki's show the
rest: the game's 86 px square in the pane's white ring, on black, in the middle of 96 by 108. The
Bell Beast's, made so, is the wiki's (12-Dec-2026, when its table hadn't them). hunter_symbol (Hornet's mask between two filigree strokes) is in
inventory.spriteatlas.bundle. Team Cherry's art, published as the map is (the colophon says so).
Takes a few minutes (UnityPy draws each sprite from its tight mesh). Re-run after a patch. """
import json, os, subprocess, sys
import UnityPy
from PIL import Image, ImageDraw

UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'   # Unity 6 strips its version from the bundles
SIZE, DISC, RING = (96, 108), 86, 4   # a portrait's canvas, its disc across and its ring, the wiki's
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

def disc(d, up=4):
    """A circle d px across in the middle of the canvas, as a mask with a smooth edge."""
    m = Image.new('L', (SIZE[0] * up, SIZE[1] * up))
    x, y = (SIZE[0] - d) * up / 2, (SIZE[1] - d) * up / 2
    ImageDraw.Draw(m).ellipse((x, y, x + d * up - 1, y + d * up - 1), fill=255)
    return m.resize(SIZE, Image.LANCZOS)


def face(sp):
    """An entry's round portrait from its iconSprite, which the atlas keeps cut to its drawing."""
    im, r, off = sp.image.convert('RGBA'), sp.m_Rect, sp.m_RD.textureRectOffset
    inner = Image.new('RGBA', SIZE, (0, 0, 0, 255))
    inner.alpha_composite(im, (round((SIZE[0] - r.width) / 2 + off.x), round((SIZE[1] + r.height) / 2 - off.y - im.height)))
    out = Image.new('RGBA', SIZE, (255, 255, 255, 0))
    out.paste((255, 255, 255, 255), mask=disc(DISC))
    out.paste(inner, mask=disc(DISC - 2 * RING))
    out.putalpha(disc(DISC))
    return out


def main(game):
    aa = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64')
    atl = os.path.join(aa, 'atlases_assets_assets', 'sprites', '_atlases')
    out = os.path.join(ROOT, 'assets', 'journal', 'art')
    os.makedirs(out, exist_ok=True)
    # The site's entries, and the expansion's of them, whose portrait is taken here too.
    book = json.loads(subprocess.run(['node', '-e', "require('./js/journal.js'); console.log(JSON.stringify(SS.journal.BOOK.map((e) => [e.key, e.id, !!e.expansion])))"],
                                     cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    faces = {k: i for k, i, x in book if x}
    icons = os.path.join(ROOT, 'assets', 'icons', 'journal')
    # The drawings' atlas, and its patch's (Sea of Sorrow's entries, 1.1.33339).
    env = UnityPy.load(os.path.join(aa, 'dataassets_assets_assets', 'dataassets', 'enemyjournal', 'journalrecords.bundle'),
                       *[os.path.join(atl, f) for f in sorted(os.listdir(atl)) if f.startswith('journal_enemy_')])
    done = set()
    for o in env.objects:
        if o.type.name != 'MonoBehaviour':
            continue
        try:
            d = o.read_typetree()
        except Exception:
            continue
        if 'enemySprite' not in d:
            continue
        key = d['displayName']['Key']
        o.read().enemySprite.read().image.convert('RGBA').save(os.path.join(out, key.lower() + '.webp'), 'WEBP', quality=86, method=4)
        done.add(key)
        if key in faces:
            face(o.read().iconSprite.read()).save(os.path.join(icons, faces[key] + '.webp'), 'WEBP', quality=86, method=6)
    # Every entry the site has needs its drawing.
    missing = [k for k, _, _ in book if k not in done]
    if missing:
        sys.exit(f'extract-journal-art: no drawing for {missing}: the records changed')
    for o in UnityPy.load(os.path.join(atl, 'inventory.spriteatlas.bundle')).objects:
        if o.type.name == 'Sprite' and o.read().m_Name == 'hunter_symbol':
            o.read().image.convert('RGBA').save(os.path.join(ROOT, 'assets', 'journal', 'hunter-symbol.webp'), 'WEBP', quality=90, method=6)
            break
    else:
        sys.exit('extract-journal-art: hunter_symbol is no longer in inventory.spriteatlas.bundle')
    print(f'{len(done)} drawings → assets/journal/art/, {len(faces)} portraits → assets/icons/journal/, hunter_symbol → assets/journal/')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/.steam/steam/steamapps/common/Hollow Knight Silksong'))
