"""tools/extract-achievements.py: the game's achievements, their order, which are hidden, and their
pictures, for Progress's Achievements tab (design/149-achievements-study.md). One command, the game
installed, UnityPy as tools/extract-map.py:
    /tmp/unitypy/bin/python tools/extract-achievements.py "<Steam>/steamapps/common/Hollow Knight Silksong"
What it reads (1.1.33404, 21-Dec-2026):
  dataassets_assets_assets/dataassets/achievementslist.asset.bundle  the MonoBehaviour "Achievements
      List": achievements[{ PlatformKey, Type, Icon }], 56 of them in the game's order (52 of the base
      game, then Sea of Sorrow's four). Type 1 is a hidden one (18): the game shows it as «Secreto»
      until earned. A key the list lacks is never awarded (AchievementHandler.AwardAchievementToPlayer
      drops it): the dump's MATERIUM_FULL, MEMENTO_FULL, HEART_OF_PHARLOOM, ENDING_ANY,
      SONGSHRINE_FIRST and ENDING_B stay out.
  atlases_assets_assets/sprites/_atlases/achievement_icons_hornet.spriteatlas.bundle and
      achievement_icons_hornet_patch.spriteatlas.bundle  the pictures, 268 px each, found by the
      list's Icon path ids. The base game has no grey copy for one not earned (only Sea of Sorrow's
      four do): the site greys the colour one (--missing-art), as those four look.
What it writes:
  kb/data/game/achievements.json  { patch, list: [{ key, hidden }] } in the game's order; tools/gen-achievements.js
      makes js/achievements.js of it, with the dump's names and conditions.
  assets/icons/achievements/<key>.webp  each one's picture, the key in lower case with dashes
      (ALL_TOOLS -> all-tools.webp), 128 px (the site draws them at 112 px at most), lossless.
Team Cherry's art, published as the map is (the colophon says so). Re-run after a patch (npm run
refresh, the game-art step). """
import json, os, sys, warnings
warnings.filterwarnings('ignore')
import UnityPy

UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'   # Unity 6 strips its version from the bundles
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SIZE = 128

def game_patch(game):
    from importlib import util
    spec = util.spec_from_file_location('pickups', os.path.join(ROOT, 'tools', 'extract-pickups.py'))
    m = util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m.game_patch(game)

def main(game):
    data = os.path.join(game, 'Hollow Knight Silksong_Data')
    aa = next(os.path.join(data, 'StreamingAssets', 'aa', d) for d in os.listdir(os.path.join(data, 'StreamingAssets', 'aa'))
              if d.startswith('Standalone'))
    atl = os.path.join(aa, 'atlases_assets_assets', 'sprites', '_atlases')
    env = UnityPy.load(os.path.join(aa, 'dataassets_assets_assets', 'dataassets', 'achievementslist.asset.bundle'),
                       os.path.join(atl, 'achievement_icons_hornet.spriteatlas.bundle'),
                       os.path.join(atl, 'achievement_icons_hornet_patch.spriteatlas.bundle'))
    sprites = {o.path_id: o for o in env.objects if o.type.name == 'Sprite'}
    lists = [o.read_typetree() for o in env.objects if o.type.name == 'MonoBehaviour']
    lists = [d for d in lists if isinstance(d.get('achievements'), list)]
    if len(lists) != 1:
        sys.exit(f'extract-achievements: {len(lists)} Achievements Lists in the bundle, one expected')
    out = os.path.join(ROOT, 'assets', 'icons', 'achievements')
    os.makedirs(out, exist_ok=True)
    rows, kept = [], set()
    for a in lists[0]['achievements']:
        key = a['PlatformKey']
        sp = sprites.get(a['Icon']['m_PathID'])
        if not sp:
            sys.exit(f'extract-achievements: {key} has no picture in the two atlases')
        im = sp.read().image.convert('RGBA')
        im.thumbnail((SIZE, SIZE))
        name = key.lower().replace('_', '-') + '.webp'
        im.save(os.path.join(out, name), 'WEBP', lossless=True, quality=100, method=6)
        kept.add(name)
        rows.append({'key': key, 'hidden': a.get('Type') == 1})
    for f in os.listdir(out):
        if f not in kept:
            os.remove(os.path.join(out, f))
    with open(os.path.join(ROOT, 'kb', 'data', 'game', 'achievements.json'), 'w') as f:
        json.dump({'patch': game_patch(game), 'list': rows}, f, indent=1)
        f.write('\n')
    print(f'{len(rows)} achievements, {sum(r["hidden"] for r in rows)} hidden: kb/data/game/achievements.json, assets/icons/achievements/')

if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
