"""tools/extract-sea-art.py: Sea of Sorrow's own art from the game's main menu, for the two places the
site says it's in (design/03-redesign.md, step 1i): assets/sea-of-sorrow/poster.webp, the
expansion's poster without the titles under it (the front page's band, js/app-home.js), and
compass.webp, its icon (the band and the line under the site's title, js/app.js). One command, the
game installed, UnityPy as tools/extract-map.py:
    /tmp/unitypy/bin/python tools/extract-sea-art.py "<Steam>/steamapps/common/Hollow Knight Silksong"
Both are sprites of the menu's patch atlas (menupatch.spriteatlas.bundle, read in 1.1.33339). Team
Cherry's art, published as the map is (the colophon says so). Re-run after a patch (npm run
refresh, step game-art). """
import glob, os, sys
import UnityPy

UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'   # Unity 6 strips its version from the bundles
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'sea-of-sorrow')
WANT = {'Expansion_Poster_SOS': 'poster', 'sos_expansion_icon': 'compass'}
TITLES = 0.68   # the poster's share over its titles


def main(game):
    found = glob.glob(os.path.join(game, '*_Data', 'StreamingAssets', 'aa', '**', 'menupatch.spriteatlas.bundle'), recursive=True)
    if not found:
        raise SystemExit('menupatch.spriteatlas.bundle: not in the game, look for the expansion\'s poster again')
    os.makedirs(OUT, exist_ok=True)
    left = dict(WANT)
    for o in UnityPy.load(found[0]).objects:
        if o.type.name != 'Sprite' or o.peek_name() not in left:
            continue
        name = left.pop(o.peek_name())
        im = o.read().image
        if name == 'poster':
            im = im.convert('RGB').crop((0, 0, im.width, round(im.height * TITLES)))
            im.save(os.path.join(OUT, name + '.webp'), quality=86, method=6)
        else:
            im.save(os.path.join(OUT, name + '.webp'), lossless=True, method=6)
        print(f'assets/sea-of-sorrow/{name}.webp {im.width}x{im.height}')
    if left:
        raise SystemExit('not in the menu\'s atlas: ' + ', '.join(left))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
