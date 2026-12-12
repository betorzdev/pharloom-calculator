"""tools/extract-wish-icons.py: the game's own pictures for the wishes and the main objectives, for
Progress. One command, the game installed, UnityPy as tools/extract-map.py:
    /tmp/unitypy/bin/python tools/extract-wish-icons.py "<Steam>/steamapps/common/Hollow Knight Silksong"
What it writes (read on 11-Oct-2026 and 14-Oct-2026, patch 1.0.30000):
  assets/icons/wishes/<type>.webp  each type of wish's large emblem, the one the Wishwalls show (Caza,
      Reunir, Donar…; design/03-redesign.md, step 5, the restructure): each QuestType of
      dataassets_assets_assets/dataassets/questsystem/types.bundle names its title (displayName, the
      TYPE_<X>_TITLE key js/collectibles.js WISH_TYPES carries) and its largeIcon, a Sprite of
      atlases_assets_assets/sprites/_atlases/wish.spriteatlas.bundle (the Reeler's Rite's, the Catch type of
      Sea of Sorrow, in inventory_patch.spriteatlas), found by its path id.
      Beside them, board.webp: the pause menu's Wishes tab (Hornet_Inv_pane_icons_0002_wish, in
      _atlases/inventory.spriteatlas.bundle), the emblem of the wishes as a whole.
  assets/icons/tasks/<type>.webp  the picture the pane «Tareas» draws by each wish (design/75, 4 A): its
      QuestType's icon (QI_Hunt, QI_gather…, in inventory.spriteatlas; the Witness's QI_herald lives
      in types.bundle itself).
  assets/icons/tasks/main-<quest>.webp  the one it draws by each main objective: the MainQuest's own
      typeIcon in questsystem/mainquests.bundle (QI_Main_*: the Citadel's, the Bellshrines', the
      Snare's, the Black Thread's…; in inventory.spriteatlas or in mainquests.bundle itself), named by
      its m_Name, the name the save uses, in lower case with dashes («Citadel Seeker» →
      main-citadel-seeker.webp). js/app-progress.js TASK_ICON picks them.
  assets/icons/wishes/wall-<town>.webp  each Wishwall as it stands in its town, the Tasks tab's three
      boards (design/104b, 2 A): Bone Bottom's bonebottom_quest_board (bonetown.spriteatlas), Bellhart's
      belltown_quest_board_larger (bell.spriteatlas), the Songclave's sc_wishwall (tents.spriteatlas);
      Pharloom Bay's is no single picture but a post with its signs, its lamp and its shell for the
      rosaries (bay.spriteatlas), put together as its scene has them (Sea of Sorrow, 1.1.33339).
      Pilgrim's Rest has a fourth board in the game's files (pilgrimsrestquestboard), with no wish.
  assets/icons/tasks/bar.webp, bar-full.webp, dot.webp, dot-empty.webp  how the pane counts what a
      wish asks for (quest_dot_bar, quest_dot_bar_full, quest_dot_full, quest_dot_empty in
      inventory.spriteatlas; design/104b, 3 A): a slim bar, or a dot each for a few.
  assets/icons/tasks/spacer.webp  the pane's own filigree between the main objectives and the wishes
      (its Quest List / Quests / Current Heading / Spacer, completed_quests_spacer in
      inventory.spriteatlas; design/80, E): the pane gives the main objectives no heading and no
      emblem, only this line under them. Kept whole and lossless.
Each picture is cut to what it draws; the emblems are kept at most 128 px, the pane's pictures at
most 64 px and lossless. Team Cherry's art, published as the map is (the colophon says so). Re-run
after a patch. """
import os, re, sys
import UnityPy

UnityPy.config.FALLBACK_UNITY_VERSION = '6000.0.50f1'   # Unity 6 strips its version from the bundles
# The type's title key → the site's type id (js/collectibles.js WISH_TYPES).
TYPES = {
    'TYPE_WAYFARER_1_TITLE': 'wayfarer', 'TYPE_GATHER_1_TITLE': 'gather', 'TYPE_DONATE_1_TITLE': 'donate',
    'TYPE_HUNT_1_TITLE': 'hunt', 'TYPE_HUNT_2_TITLE': 'grand-hunt', 'TYPE_COURIER_TITLE': 'delivery',
    'TYPE_JOURNAL_TITLE': 'learn', 'TYPE_SPRINT_TITLE': 'sprint', 'TYPE_HERALD_TITLE': 'witness',
    'TYPE_STEELSENTINEL_TITLE': 'steel', 'QUEST_TYPE_CATCH_TITLE': 'catch',
}
BOARD = 'Hornet_Inv_pane_icons_0002_wish'
# The Wishwalls in their towns: town → (atlas, sprite).
WALLS = {'bonebottom': ('bonetown', 'bonebottom_quest_board'), 'bellhart': ('bell', 'belltown_quest_board_larger'),
         'songclave': ('tents', 'sc_wishwall')}
# One made of several sprites: town → (atlas, the scene it stands in, its object there, what of it isn't the board).
BUILT = {'bay': ('bay', 'bay_01', 'pirate states/post/Quest_Board Bay Variant/wishwall', re.compile(r'Badge|/light/|/Broken/|/Pole Bottom$'))}
# The pane's counters: sprite → file in assets/icons/tasks.
METERS = {'quest_dot_bar': 'bar', 'quest_dot_bar_full': 'bar-full', 'quest_dot_full': 'dot', 'quest_dot_empty': 'dot-empty'}
WALL_MAX = 384
SPACER = 'completed_quests_spacer'
MAX, PANE_MAX = 128, 64

def save(image, path, size=MAX, lossless=False):
    im = image.convert('RGBA')
    im = im.crop(im.getbbox())
    im.thumbnail((size, size))
    if lossless:
        im.save(path, 'WEBP', lossless=True, quality=100, method=6)
    else:
        im.save(path, 'WEBP', quality=90, method=6)

def sprites_of(*envs):
    return {o.path_id: o for env in envs for o in env.objects if o.type.name == 'Sprite'}

def built(aa, atlases, atlas, scene, root, skip):
    """The picture of an object of several sprites, each where the scene puts it (back to front by its
    depth), without those skip matches."""
    import math
    from PIL import Image
    art = sprites_of(UnityPy.load(os.path.join(atlases, atlas + '.spriteatlas.bundle')))
    objs, trs, drawn = {}, {}, []
    for o in UnityPy.load(os.path.join(aa, 'scenes_scenes_scenes', scene + '.bundle')).objects:
        if o.type.name == 'GameObject':
            objs[o.path_id] = o
        elif o.type.name == 'Transform':
            trs[o.path_id] = o.read_typetree()
        elif o.type.name == 'SpriteRenderer':
            drawn.append(o.read_typetree())
    at = {t['m_GameObject']['m_PathID']: t for t in trs.values()}
    names = {}
    def name(go):
        if go not in names:
            names[go] = objs[go].read_typetree()['m_Name']
        return names[go]
    def chain(go):
        out, t = [], at[go]
        while t:
            out.append(t)
            t = trs.get(t['m_Father']['m_PathID'])
        return out
    parts = []
    for r in drawn:
        go, sprite = r['m_GameObject']['m_PathID'], art.get(r['m_Sprite']['m_PathID'])
        if not sprite or not r['m_Enabled']:
            continue
        up = chain(go)
        path = '/'.join(name(t['m_GameObject']['m_PathID']) for t in reversed(up))
        if not path.startswith(root) or skip.search(path):
            continue
        x = y = z = turn = 0.0
        for t in up:
            s, p, q = t['m_LocalScale'], t['m_LocalPosition'], t['m_LocalRotation']
            a = 2 * math.atan2(q['z'], q['w'])
            x, y = x * s['x'], y * s['y']
            x, y, z, turn = x * math.cos(a) - y * math.sin(a) + p['x'], x * math.sin(a) + y * math.cos(a) + p['y'], z + p['z'], turn + a
        parts.append((z, x, y, turn, sprite.read()))
    if not parts:
        return None
    ppu = parts[0][4].m_PixelsToUnits
    x0, y1 = min(p[1] for p in parts), max(p[2] for p in parts)
    M = 400   # room around, cropped by save()
    size = [int((max(p[i] for p in parts) - min(p[i] for p in parts)) * ppu) + 2 * M for i in (1, 2)]
    out = Image.new('RGBA', size, (0, 0, 0, 0))
    for _, x, y, turn, s in sorted(parts, key=lambda p: -p[0]):
        im = s.image.convert('RGBA')
        # The sprite's pivot, from its own rectangle's corner, at the object's point; turned about it.
        rect, off, piv = s.m_Rect, s.m_RD.textureRectOffset, s.m_Pivot
        px, py = piv.x * rect.width - off.x, im.height - (piv.y * rect.height - off.y)
        side = 2 * max(im.width, im.height) + 8
        sheet = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        sheet.paste(im, (round(side / 2 - px), round(side / 2 - py)))
        sheet = sheet.rotate(math.degrees(turn), Image.BICUBIC)
        out.alpha_composite(sheet, (round(M + (x - x0) * ppu - side / 2), round(M + (y1 - y) * ppu - side / 2)))
    return out

def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')

def main(game):
    aa = os.path.join(game, 'Hollow Knight Silksong_Data', 'StreamingAssets', 'aa', 'StandaloneLinux64')
    qs = os.path.join(aa, 'dataassets_assets_assets', 'dataassets', 'questsystem')
    atlases = os.path.join(aa, 'atlases_assets_assets', 'sprites', '_atlases')
    types = UnityPy.load(os.path.join(qs, 'types.bundle'))
    mains = UnityPy.load(os.path.join(qs, 'mainquests.bundle'))
    wish = UnityPy.load(os.path.join(atlases, 'wish.spriteatlas.bundle'))
    # The inventory's atlas and its patch's (Sea of Sorrow's main quests' icons, 1.1.33339).
    inv = UnityPy.load(*[os.path.join(atlases, f) for f in ('inventory.spriteatlas.bundle', 'inventory_patch.spriteatlas.bundle')])
    large = sprites_of(wish, inv)
    small = sprites_of(inv, types, mains)
    here = os.path.dirname(__file__)
    out = os.path.join(here, '..', 'assets', 'icons', 'wishes')
    pane = os.path.join(here, '..', 'assets', 'icons', 'tasks')
    os.makedirs(out, exist_ok=True)
    os.makedirs(pane, exist_ok=True)
    done, panes, missing = [], [], []
    for o in types.objects:
        if o.type.name != 'MonoBehaviour':
            continue
        t = o.read_typetree()
        key = (t.get('displayName') or {}).get('Key')
        if key not in TYPES:
            continue
        s = large.get((t.get('largeIcon') or {}).get('m_PathID'))
        if s:
            save(s.read().image, os.path.join(out, TYPES[key] + '.webp'))
            done.append(TYPES[key])
        s = small.get((t.get('icon') or {}).get('m_PathID'))
        if s:
            save(s.read().image, os.path.join(pane, TYPES[key] + '.webp'), PANE_MAX, True)
            panes.append(TYPES[key])
        else:
            missing.append('tasks/' + TYPES[key])
    for o in mains.objects:
        if o.type.name != 'MonoBehaviour':
            continue
        t = o.read_typetree()
        if 'typeIcon' not in t or not t.get('m_Name'):
            continue
        s = small.get((t.get('typeIcon') or {}).get('m_PathID'))
        if s:
            save(s.read().image, os.path.join(pane, 'main-' + slug(t['m_Name']) + '.webp'), PANE_MAX, True)
            panes.append('main-' + slug(t['m_Name']))
        else:
            missing.append('tasks/main-' + slug(t['m_Name']))
    for s in small.values():
        name = s.read().m_Name
        if 'board' not in done and name == BOARD:
            save(s.read().image, os.path.join(out, 'board.webp'))
            done.append('board')
        if 'spacer' not in panes and name == SPACER:
            save(s.read().image, os.path.join(pane, 'spacer.webp'), 1024, True)
            panes.append('spacer')
        if name in METERS and METERS[name] not in panes:
            save(s.read().image, os.path.join(pane, METERS[name] + '.webp'), 1024, True)
            panes.append(METERS[name])
    for town, (atlas, sprite) in WALLS.items():
        found = [o for o in sprites_of(UnityPy.load(os.path.join(atlases, atlas + '.spriteatlas.bundle'))).values() if o.read().m_Name == sprite]
        if found:
            save(found[0].read().image, os.path.join(out, 'wall-' + town + '.webp'), WALL_MAX)
            done.append('wall-' + town)
    for town, (atlas, scene, root, skip) in BUILT.items():
        im = built(aa, atlases, atlas, scene, root, skip)
        if im:
            save(im, os.path.join(out, 'wall-' + town + '.webp'), WALL_MAX)
            done.append('wall-' + town)
    missing += [v for v in [*TYPES.values(), 'board', *('wall-' + w for w in [*WALLS, *BUILT])] if v not in done]
    missing += ['tasks/' + v for v in ['spacer', *METERS.values()] if v not in panes]
    print(f'{len(done)} pictures → assets/icons/wishes/, {len(panes)} → assets/icons/tasks/'
          + (f'; not found: {", ".join(missing)}' if missing else ''))
    if missing:
        sys.exit(1)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/.steam/steam/steamapps/common/Hollow Knight Silksong'))
