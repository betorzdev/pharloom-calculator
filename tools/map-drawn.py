"""tools/map-drawn.py: where the Map draws each room, into kb/data/game/map-drawn.json: a mark that has
to be in the open (tools/gen-reelbugs.js: the waters) is checked against it, in node, with nothing
to decode a picture with. From the sheet the Map paints (assets/map/pieces.webp), with every piece
of it in its place and in every state (js/map.js PIECES w), its rough sketches left out.
    python3 tools/map-drawn.py          (needs Pillow and node; a step of npm run refresh)
Out: rooms, scene in lower case → [x, y, w, h, bits]: the box of the room's pieces in the map's
pixels and, row by row, a bit a pixel (1: drawn, at least half opaque), zlib'd, in base64. A room's
parts (Greymoor_02_mid) are in it (js/rooms.js roomPiece); tools/map-point.js drawn() reads it.
fill, the same rooms → [x, y, w, h, bits] at twice the map's pixels (assets/map/pieces-hd.webp): a bit
for each pixel of a room's inside, drawn dark (opaque and darker than FILL: every area's inside is
22 to 70, its walls and outlines 120 to 215, measured on 22-Dec-2026), not its walls nor the
outlines between rooms; where two rooms meet the outline has a gap, the door. tools/gen-shapes.js
makes the way finder's cells of it (js/paths.js walks only inside). """
import base64
import json
import os
import subprocess
import zlib

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'kb', 'data', 'game', 'map-drawn.json')
FILL = 95   # a room's inside is darker than this (its luminance, 0 to 255), its walls brighter

LIST = """
const R = require('./js/rooms.js'), M = require('./js/map.js');
if (Object.keys(R.mapView(null, { all: true }).zones).length) throw new Error('areas moved aside: map-drawn.py reads pieces where they are');
process.stdout.write(JSON.stringify(M.PIECES.flatMap((e) => [e.w].flat(9).filter((c) => M.CELLS[c]).map((c) => [R.roomPiece(e.s), M.CELLS[c]]))));
"""


def main():
    pieces = json.loads(subprocess.run(['node', '-e', LIST], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    sheet = Image.open(os.path.join(ROOT, 'assets', 'map', 'pieces.webp')).convert('RGBA').getchannel('A').point(lambda a: 255 if a >= 128 else 0)
    rooms = {}
    for scene, cell in pieces:
        rooms.setdefault(scene.lower(), []).append(cell)
    out, fill = {}, {}
    hd = Image.open(os.path.join(ROOT, 'assets', 'map', 'pieces-hd.webp')).convert('RGBA')
    dark = hd.convert('L').point(lambda v: 255 if v < FILL else 0)
    fill_mask = Image.composite(dark, Image.new('L', hd.size), hd.getchannel('A').point(lambda a: 255 if a >= 128 else 0))
    for scene, cells in sorted(rooms.items()):
        x0, y0 = min(c[0] for c in cells), min(c[1] for c in cells)
        w, h = max(c[0] + c[2] for c in cells) - x0, max(c[1] + c[3] for c in cells) - y0
        mask = Image.new('L', (w, h))
        for x, y, cw, ch, sx, sy in cells:
            mask.paste(255, (x - x0, y - y0), sheet.crop((sx, sy, sx + cw, sy + ch)))
        bits = mask.convert('1', dither=Image.Dither.NONE).tobytes()   # each row to a whole byte
        out[scene] = [x0, y0, w, h, base64.b64encode(zlib.compress(bits, 9)).decode()]
        # The inside, from the sheet at twice the size: dark and opaque.
        inner = Image.new('L', (w * 2, h * 2))
        for x, y, cw, ch, sx, sy in cells:
            box = (sx * 2, sy * 2, (sx + cw) * 2, (sy + ch) * 2)
            inner.paste(255, ((x - x0) * 2, (y - y0) * 2), fill_mask.crop(box))
        fill[scene] = [x0, y0, w, h, base64.b64encode(zlib.compress(inner.convert('1', dither=Image.Dither.NONE).tobytes(), 9)).decode()]
    with open(OUT, 'w') as fh:
        fh.write('{"rooms": {\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v)}' for k, v in out.items()) + '\n},\n"fill": {\n'
                 + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v)}' for k, v in fill.items()) + '\n}}\n')
    print(f'{os.path.relpath(OUT, ROOT)}: {len(out)} rooms, {os.path.getsize(OUT) // 1024} KB')


main()
