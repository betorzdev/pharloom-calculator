"""tools/door-map.py: the Map's picture on Your game without a save (js/app-home.js, doors): the
middle of the map, every room drawn, from the sheet the Map itself paints (assets/map/pieces.webp,
js/map.js, js/rooms.js mapView). A picture of its own, not the Map's canvas: the sheet is over a
megabyte, too much for a first screen.
    python3 tools/door-map.py          (needs Pillow and node; a step of npm run refresh) """
import json
import os
import subprocess

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'map', 'door.webp')
BOX = (830, 560, 1000, 910)   # x, y, width, height in the map's pixels: from Bellhart to the Citadel
WIDTH = 600                   # twice what the door draws

LIST = """
const R = require('./js/rooms.js'), M = require('./js/map.js');
const S = globalThis.SS;
const v = S.rooms.mapView(null, { all: true });
if (Object.keys(v.zones).length) throw new Error('areas moved aside: door-map.py copies pieces where they are');
process.stdout.write(JSON.stringify(v.pieces.map((p) => S.map.CELLS[p.cell])));
"""


def main():
    cells = json.loads(subprocess.run(['node', '-e', LIST], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    sheet = Image.open(os.path.join(ROOT, 'assets', 'map', 'pieces.webp')).convert('RGBA')
    x0, y0, w, h = BOX
    out = Image.new('RGBA', (w, h))
    for x, y, cw, ch, sx, sy in cells:
        if x + cw <= x0 or y + ch <= y0 or x >= x0 + w or y >= y0 + h:
            continue
        piece = Image.new('RGBA', (w, h))
        piece.paste(sheet.crop((sx, sy, sx + cw, sy + ch)), (x - x0, y - y0))
        out = Image.alpha_composite(out, piece)
    out.resize((WIDTH, round(WIDTH * h / w)), Image.LANCZOS).save(OUT, quality=60, alpha_quality=70, method=6)
    print(f'{os.path.relpath(OUT, ROOT)}: {len(cells)} pieces, {os.path.getsize(OUT) // 1024} KB')


main()
