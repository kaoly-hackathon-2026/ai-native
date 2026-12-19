"""Draws the snowflake and every logo file, with outlined text (no font to install).

uv run --with fonttools --with brotli --with resvg-py python scripts/build_brand_assets.py
"""
from math import cos, radians, sin
from pathlib import Path

import resvg_py
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "public/brand/geist.woff2"  # Geist by Vercel, SIL Open Font License 1.1
BRAND, APP = ROOT / "public/brand", ROOT / "app"
NAME = "coldflow.ai"
INK, GLACIER, WHITE, FROST = "#0B1418", "#0A66C2", "#FFFFFF", "#DCE8EE"


def snowflake(compact=False):
    """Six arrows pointing at an empty centre, on a 100 x 100 grid."""
    start, end, tip, barb = (14, 47, 28, 16) if compact else (12, 45, 23, 15)
    along, across = barb * cos(radians(50)), barb * sin(radians(50))
    path = []
    for i in range(6):
        a = radians(60 * i - 90)

        def at(r, t=0.0):
            return f"{50 + r * cos(a) - t * sin(a):.2f} {50 + r * sin(a) + t * cos(a):.2f}"

        path.append(f"M{at(end)}L{at(start)}M{at(tip + along, across)}L{at(tip)}L{at(tip + along, -across)}")
    return "".join(path)


def mark(colour, width, compact=False):
    return (f'<path d="{snowflake(compact)}" fill="none" stroke="{colour}" stroke-width="{width}" '
            'stroke-linecap="round" stroke-linejoin="round"/>')


def wordmark(size, x, baseline, tracking=-0.045):
    font = instantiateVariableFont(TTFont(FONT), {"wght": 500})
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    k = size / font["head"].unitsPerEm
    pen = SVGPathPen(glyphs, lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    for letter in NAME:
        glyph = glyphs[cmap[ord(letter)]]
        glyph.draw(TransformPen(pen, (k, 0, 0, -k, x, baseline)))
        x += glyph.width * k + tracking * size
    return pen.getCommands(), x - tracking * size


def svg(width, height, body, label=NAME):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" '
            f'role="img" aria-label="{label}">{body}</svg>\n')


def png(path, source, width):
    path.write_bytes(bytes(resvg_py.svg_to_bytes(svg_string=source, width=width)))


def main():
    BRAND.mkdir(parents=True, exist_ok=True)
    letters, right = wordmark(88, 108, 81)
    width = round(right)

    def lockup(colour):
        return f'<g transform="translate(4 6) scale(.88)">{mark(colour, 7)}</g><path fill="{colour}" d="{letters}"/>'

    for suffix, colour in [("", INK), ("-white", WHITE)]:
        logo, flake = svg(width, 100, lockup(colour)), svg(100, 100, mark(colour, 6))
        (BRAND / f"logo{suffix}.svg").write_text(logo)
        (BRAND / f"mark{suffix}.svg").write_text(flake)
        png(BRAND / f"logo{suffix}.png", logo, 2400)
        png(BRAND / f"mark{suffix}.png", flake, 1024)
    (BRAND / "mark-glacier.svg").write_text(svg(100, 100, mark(GLACIER, 6)))

    def icon(radius):
        return svg(100, 100, f'<rect width="100" height="100" rx="{radius}" fill="{INK}"/>'
                   f'<g transform="translate(13 13) scale(.74)">{mark(WHITE, 7, True)}</g>')

    (APP / "icon.svg").write_text(icon(23))
    (BRAND / "icon.svg").write_text(icon(23))
    png(BRAND / "icon.png", icon(23), 1024)
    png(APP / "apple-icon.png", icon(0), 180)  # iOS rounds the corners itself

    # Wide picture for link previews and the video: white flake on frost.
    shadow = "".join(f'<g transform="translate(0 {i * .22:.2f})" opacity=".018">{mark("#28536B", 7 + i * .5)}</g>'
                     for i in range(1, 13))
    cover = svg(1200, 630, '<defs><linearGradient id="g" x1="1" y1="0" x2="0" y2="1"><stop stop-color="#fff"/>'
                f'<stop offset="1" stop-color="{FROST}"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/>'
                f'<g transform="translate(1045 315) rotate(12) scale(8.2) translate(-50 -50)">{shadow}{mark(WHITE, 7)}</g>'
                f'<g transform="translate(64 268) scale(.94)">{lockup(INK)}</g>')
    png(APP / "opengraph-image.png", cover, 1200)
    png(BRAND / "cover.png", cover, 1920)


if __name__ == "__main__":
    main()
