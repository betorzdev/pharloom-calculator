"""tools/site-card.py, the picture a link to the site shows in a chat or a post (og:image): Hornet
resting on her bench (assets/hornet/resting.png on Choral Chambers', as Your game draws her) over
the Map with everything still on it, and the site's name, one per language. Chosen over a shot of
Your game and the Map in a window because the name still reads at a chat's size
(design/03-redesign.md, step 1k). The Map is the site's own, shot in Free mode by tools/drive.js,
so run it again when the Map changes. It writes assets/site/card.jpg and card-es.jpg (1200x630):
a new name is the way to make the apps that cached the old picture fetch it. Needs Pillow, Node
and Chrome.

    python3 tools/site-card.py          (npm run site-card)
"""
import os, re, shutil, subprocess, tempfile
from PIL import Image

ROOT = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SIZE = (1200, 630)
# The name as the header writes it (js/i18n.js, title), its size so that it fits, and what the site does.
TEXT = {
    "en": ("Pharloom Calculator", 78, "Your Silksong save on the game's own map"),
    "es": ("Calculadora de Telalejana", 66, "Tu partida de Silksong en el mapa del propio juego"),
}
SCALE = 2
MAP = (160, 310, 1270, 950)   # the Map's kingdom and islands in a 1440 px wide shot, in CSS pixels
HIDE = ("(()=>{const s=document.createElement('style');"
        "s.textContent='.mp-stage > :not(.mp-view),.mp-names{visibility:hidden!important}';"
        "document.head.append(s)})()")
BENCH = "choral-chambers"
HORNET = (207, 186, 154)      # resting.png's size and her hem's row (js/app-home.js, HORNET)
GROW = 1.35


def figure():
    """Hornet on the bench, her hem on its seat (js/app-home.js, rest), centred in the card."""
    text = open(os.path.join(ROOT, "js", "benches.js"), encoding="utf-8").read()
    w, h, seat = map(int, re.search(r'"%s":\[(\d+),(\d+),(\d+)\]' % BENCH, text).groups())
    hw, hh, hem = HORNET
    img = '<img src="assets/%s" style="left:%.1fpx;top:%.1fpx;width:%.1fpx">'
    left = lambda x: SIZE[0] / 2 - x * GROW / 2
    top = 92 + max(0, hem - seat) * GROW
    return (img % ("benches/%s.png" % BENCH, left(w), top, w * GROW)
            + img % ("hornet/resting.png", left(hw), top + (seat - hem) * GROW, hw * GROW))


def page(lang, shot):
    name, size, line = TEXT[lang]
    return f"""<!DOCTYPE html><html lang="{lang}"><meta charset="utf-8"><base href="file://{ROOT}/">
<link rel="stylesheet" href="css/tokens.css"><link rel="stylesheet" href="css/app.css"><style>
body {{ width: {SIZE[0]}px; height: {SIZE[1]}px; overflow: hidden; position: relative; background: var(--scene-bg); }}
body > * {{ position: absolute; }}
.map {{ left: -10px; top: -60px; width: 1220px; filter: brightness(1.25); }}
.veil {{ inset: 0; background: radial-gradient(330px 250px at 50% 46%, rgba(0,0,0,.9) 30%, transparent), linear-gradient(to top, #000 22%, rgba(0,0,0,.85) 34%, transparent 62%); }}
.rest {{ inset: 0; filter: drop-shadow(0 0 30px color-mix(in oklab, var(--spotlight) 35%, transparent)); }}
.rest img {{ position: absolute; max-width: none; }}
.words {{ inset: auto 0 40px; display: grid; justify-items: center; gap: 14px; white-space: nowrap; }}
.words b {{ font: 900 {size}px/1 var(--font-display); letter-spacing: var(--track-title); color: var(--ink-strong); }}
.words span {{ font-size: 33px; }}
</style><img class="map" src="file://{shot}"><div class="veil"></div><div class="rest">{figure()}</div>
<div class="words"><b>{name}</b><span>{line}</span></div></html>"""


def main():
    chrome = next(filter(None, map(shutil.which, ("google-chrome", "chromium", "chromium-browser"))), None)
    if not chrome:
        raise SystemExit("no google-chrome or chromium on the PATH")
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["node", os.path.join(ROOT, "tools", "drive.js"), "--view", "map", "--width", "1440",
                        "--lang", ",".join(TEXT), "--scale", str(SCALE), "--out", tmp, "--eval", HIDE], check=True)
        for lang in TEXT:
            shot, html, png = (os.path.join(tmp, lang + x) for x in ("-map.png", ".html", ".png"))
            Image.open(os.path.join(tmp, f"free-map-1440-{lang}.png")).crop([n * SCALE for n in MAP]).save(shot)
            with open(html, "w", encoding="utf-8") as f:
                f.write(page(lang, shot))
            subprocess.run([chrome, "--headless=new", "--user-data-dir=" + os.path.join(tmp, "profile"), "--hide-scrollbars",
                            "--window-size=%d,%d" % SIZE, "--screenshot=" + png, "file://" + html],
                           check=True, stderr=subprocess.DEVNULL)
            out = os.path.join(ROOT, "assets", "site", "card.jpg" if lang == "en" else f"card-{lang}.jpg")
            Image.open(png).convert("RGB").crop((0, 0, *SIZE)).save(out, quality=88, optimize=True, progressive=True)
            print(os.path.relpath(out, ROOT), os.path.getsize(out))


main()
