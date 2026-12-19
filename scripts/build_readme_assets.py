"""Draws every picture of the README: titles, buttons, badges, screens and diagrams.

The screens are captured on the live site, by using it: nothing is mocked up.

uv run --with fonttools --with brotli --with resvg-py --with pillow --with playwright python scripts/build_readme_assets.py
"""
import re
import sys
import tempfile
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image
from playwright.sync_api import sync_playwright

from build_brand_assets import FONT, FROST, GLACIER, INK, ROOT, WHITE, mark

SITE = "https://coldflow.murte.dev"
OUT = ROOT / "assets/readme"
SLATE, SNOW, LIVE = "#53636C", "#F3F7F9", "#0A66C2"
SAID = "Pompe changée, trois quarts d'heure, ça refait des glaçons."

TITLES = {
    "problem": "The problem",
    "product": "What we built",
    "try": "Try it in 60 seconds",
    "value": "What it is worth",
    "ai-workflow": "How we built it with AI",
    "architecture": "How it works",
    "honesty": "What is real",
    "team": "Team and credits",
}
BUTTONS = {"live": ("Open the live app", True), "video": ("Watch the demo", False), "proof": ("Check our numbers", False)}
BADGES = {  # file: icon on simpleicons.org or None, label, value
    "login": (None, "Login", "none needed"),
    "next": ("nextdotjs", "Next.js", "16"),
    "typescript": ("typescript", "TypeScript", "strict"),
    "mistral": ("mistralai", "Mistral", "Medium + Voxtral"),
    "vercel": ("vercel", "Vercel", "Paris"),
    "ci": ("githubactions", "CI", "types, lint, tests, build"),
}

_fonts = {}


def outline(text, size, x, baseline, weight=500, tracking=-0.025):
    """Text as a path, so it looks the same everywhere. Returns the path and where it ends."""
    if weight not in _fonts:
        _fonts[weight] = instantiateVariableFont(TTFont(FONT), {"wght": weight})
    font = _fonts[weight]
    glyphs, cmap, k = font.getGlyphSet(), font.getBestCmap(), size / font["head"].unitsPerEm
    pen = SVGPathPen(glyphs, lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    for letter in text:
        glyph = glyphs[cmap[ord(letter)]]
        glyph.draw(TransformPen(pen, (k, 0, 0, -k, x, baseline)))
        x += glyph.width * k + tracking * size
    return pen.getCommands(), x - tracking * size


def svg(width, height, label, body, box=True):
    view = f' viewBox="0 0 {width} {height}"' if box else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}"{view} role="img" aria-label="{label}">{body}</svg>\n'


def titles():
    """A snowflake, the title, then the app's blue route to the edge. No viewBox: the text keeps its size and only the route stretches."""
    for name, text in TITLES.items():
        for theme, ink, paper, road in (("light", INK, WHITE, LIVE), ("dark", WHITE, "#0D1117", "#3B8BE0")):
            letters, end = outline(text, 30, 48, 42)
            start = round(end + 34)
            body = (f'<defs><pattern id="r" width="36" height="12" y="27" patternUnits="userSpaceOnUse"><rect width="36" height="12" fill="{road}"/>'
                    f'<path d="M16 2.800l3.200 3.200-3.200 3.200" fill="none" stroke="{WHITE}" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></pattern></defs>'
                    f'<g transform="translate(0 14) scale(.36)">{mark(ink, 7)}</g><path fill="{ink}" d="{letters}"/>'
                    f'<line x1="{start}" y1="33" x2="100%" y2="33.01" stroke="{road}" stroke-width="12"/>'
                    f'<svg x="{start + 14}" width="100%" height="64"><rect y="27" width="100%" height="12" fill="url(#r)"/></svg>'
                    f'<circle cx="{start}" cy="33" r="9" fill="{paper}" stroke="{road}" stroke-width="5"/>')
            (OUT / f"title-{name}-{theme}.svg").write_text(svg("100%", 64, text, body, box=False))


def buttons():
    for name, (text, main) in BUTTONS.items():
        for theme, ink, paper, line in (("light", INK, WHITE, "#C5D4DC"), ("dark", WHITE, "#0D1117", "#3D4C55")):
            letters, end = outline(text, 18, 30, 34.5)
            arrow = end + 12
            width = round(arrow + 18 + 28)
            fill, stroke, colour = (ink, ink, paper) if main else ("none", line, ink)
            body = (f'<rect x="1" y="1" width="{width - 2}" height="54" rx="27" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>'
                    f'<path fill="{colour}" d="{letters}"/>'
                    f'<path d="M{arrow:.1f} 28h15.500m-6.500-6.500l6.500 6.500-6.500 6.500" fill="none" stroke="{colour}" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>')
            (OUT / f"button-{name}-{theme}.svg").write_text(svg(width, 56, text, body))


def badges():
    def draw(item):
        name, (icon, label, value) = item
        x, body = 12, ""
        if icon:
            with urllib.request.urlopen(f"https://cdn.jsdelivr.net/npm/simple-icons@15/icons/{icon}.svg", timeout=20) as answer:
                shape = re.search(r' d="([^"]+)"', answer.read().decode())[1]
            body, x = f'<path transform="translate(12 8) scale(.5833)" fill="{INK}" d="{shape}"/>', 33
        else:
            body, x = f'<path d="M13 15.5l4 4 7.5-8.5" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 32
        return name, label, value, body, x

    with ThreadPoolExecutor() as pool:
        drawn = list(pool.map(draw, BADGES.items()))
    for name, label, value, body, x in drawn:
        first, end = outline(label, 13, x, 19.6, 500, -.01)
        second, end = outline(value, 13, end + 6, 19.6, 400, -.01)
        width = round(end + 13)
        frame = f'<rect x=".75" y=".75" width="{width - 1.5}" height="28.5" rx="14.25" fill="{SNOW}" stroke="{FROST}" stroke-width="1.5"/>'
        (OUT / f"badge-{name}.svg").write_text(
            svg(width, 30, f"{label}: {value}", f'{frame}{body}<path fill="{INK}" d="{first}"/><path fill="{SLATE}" d="{second}"/>'))


def capture(browser, shots):
    """Uses the live site like a visitor would, and keeps what it shows."""
    phone = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    desk = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
    replay, page = desk.new_page(), phone.new_page()
    replay.goto(f"{SITE}/")

    page.goto(f"{SITE}/route/E097")
    page.wait_for_timeout(1500)
    page.screenshot(path=shots / "stop.png")
    page.get_by_role("button", name="Report this visit").click()
    page.get_by_role("button", name="Type instead").click()
    page.locator("textarea").first.fill(SAID)
    page.wait_for_timeout(1200)
    page.mouse.wheel(0, -14)  # The whole stop card, with the van's dot beside it.
    page.wait_for_timeout(300)
    page.screenshot(path=shots / "said.png")
    # The film starts by itself: its fifth beat shows the invoice, the van and the office's approval.
    replay.get_by_text("The invoice coldflow.ai prepares").first.wait_for(timeout=70_000)
    replay.wait_for_timeout(5000)
    replay.screenshot(path=shots / "replay.png")
    replay.close()
    page.get_by_role("button", name="Send").click()
    total = page.get_by_text("Total excl. VAT")
    total.wait_for(timeout=30_000)
    page.wait_for_timeout(1500)
    page.mouse.wheel(0, total.bounding_box()["y"] - 596)  # The total just above the button.
    page.wait_for_timeout(1000)
    page.screenshot(path=shots / "invoice.png")
    page.get_by_role("button", name="Looks right").click()
    page.get_by_role("button", name="Send without a signature").click()
    page.wait_for_timeout(3500)

    # Same visitor, so the office and Marion see the visit just reported.
    visitor = phone.cookies()
    desk.clear_cookies()
    desk.add_cookies(visitor)
    wide = {name: desk.new_page() for name in ("app", "office", "monday", "activity", "logistics", "proof")}
    for name, tab in wide.items():
        tab.goto(f"{SITE}/{name}")
    wide["activity"].get_by_role("button", name="Paris", exact=True).click()
    wide["proof"].get_by_role("button", name="Run the checks").click()
    call, label = phone.new_page(), phone.new_page()
    call.goto(f"{SITE}/call")
    call.wait_for_timeout(1000)
    call.get_by_role("button", name="Call", exact=True).click()
    call.get_by_text("How can I help?").first.wait_for(timeout=20_000)
    call.locator("input, textarea").first.fill("Hi, when is your technician coming today?")
    call.keyboard.press("Enter")
    call.get_by_text("Laurent").first.wait_for(timeout=20_000)
    label.goto(f"{SITE}/m/6DzCuag-4Ofy")
    label.wait_for_timeout(5000)
    call.screenshot(path=shots / "call.png")
    label.screenshot(path=shots / "machine.png")
    for name, tab in wide.items():
        tab.bring_to_front()
        tab.wait_for_timeout(1500)
        tab.screenshot(path=shots / f"{name}.png")

    # The entrance's own drawing, without its bubbles: the street behind the README's banner.
    street = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=2, reduced_motion="reduce").new_page()
    street.goto(f"{SITE}/app")
    street.add_style_tag(content="html,body,body *{background-color:transparent!important;background-image:none!important}"
                                 "header,h1,main>div,nav.entrance a>span{visibility:hidden!important}")
    street.wait_for_timeout(1000)
    street.locator("nav.entrance").screenshot(path=shots / "street.png", omit_background=True)


def pictures(browser, shots):
    """Lays the screens and the diagrams out with scripts/readme_assets.html."""
    page = browser.new_page(viewport={"width": 1300, "height": 900}, device_scale_factor=2)
    html = (ROOT / "scripts/readme_assets.html").read_text().replace("{{shots}}", shots.as_uri()).replace("{{brand}}", (ROOT / "public/brand").as_uri())
    (shots / "page.html").write_text(html)
    page.goto((shots / "page.html").as_uri())
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(500)
    for card in page.locator("section").all():
        name = card.get_attribute("id")
        card.screenshot(path=shots / f"out-{name}.png", omit_background=True)
        picture = Image.open(shots / f"out-{name}.png")
        if name == "ai-workflow":  # PNG: BuilderBase asks for this diagram as a picture too.
            picture.save(OUT / f"{name}.png")
        else:
            picture.save(OUT / f"{name}.webp", quality=88)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    titles()
    buttons()
    badges()
    # An optional folder keeps the captures, to work on the layout without using the site again.
    keep = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as p:
        shots = (keep or Path(folder)).resolve()
        shots.mkdir(parents=True, exist_ok=True)
        browser = p.chromium.launch(channel="chrome", args=["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist"])
        if not (shots / "proof.png").exists():
            capture(browser, shots)
        pictures(browser, shots)
        browser.close()


if __name__ == "__main__":
    main()
