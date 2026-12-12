"""tools/map-drawn.py: where the Map draws each room, into kb/data/game/map-drawn.json: a mark that has
to be in the open (tools/gen-reelbugs.js: the waters) is checked against it, in node, with nothing
to decode a picture with. From the sheet the Map paints (assets/map/pieces.webp), with every piece
of it in its place and in every state (js/map.js PIECES w), its rough sketches left out.
    python3 tools/map-drawn.py          (needs Pillow and node; a step of npm run refresh)
Out: rooms, scene in lower case → [x, y, w, h, bits]: the box of the room's pieces in the map's
pixels and, row by row, a bit a pixel (1: drawn, at least half opaque), zlib'd, in base64. A room's
parts (Greymoor_02_mid) are in it (js/rooms.js roomPiece); tools/map-point.js drawn() reads it. """
import base64
import json
import os
import subprocess
import zlib

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'kb', 'data', 'game', 'map-drawn.json')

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
    out = {}
    for scene, cells in sorted(rooms.items()):
        x0, y0 = min(c[0] for c in cells), min(c[1] for c in cells)
        w, h = max(c[0] + c[2] for c in cells) - x0, max(c[1] + c[3] for c in cells) - y0
        mask = Image.new('L', (w, h))
        for x, y, cw, ch, sx, sy in cells:
            mask.paste(255, (x - x0, y - y0), sheet.crop((sx, sy, sx + cw, sy + ch)))
        bits = mask.convert('1', dither=Image.Dither.NONE).tobytes()   # each row to a whole byte
        out[scene] = [x0, y0, w, h, base64.b64encode(zlib.compress(bits, 9)).decode()]
    with open(OUT, 'w') as fh:
        fh.write('{"rooms": {\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v)}' for k, v in out.items()) + '\n}}\n')
    print(f'{os.path.relpath(OUT, ROOT)}: {len(out)} rooms, {os.path.getsize(OUT) // 1024} KB')


main()
