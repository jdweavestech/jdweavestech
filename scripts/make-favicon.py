"""Build the site icons from one set of shapes.

Writes app/icon.svg (modern browsers), app/favicon.ico (16, 32, 48 px)
and app/apple-icon.png (180 px). Next.js picks all three up by file name.

The mark is "JD_" : the initials in the display style, with a blue cursor bar
under the J, on the site's black. Shapes sit on a 32 x 32 grid so the
straight edges land on whole pixels at 16 and 32 px.

Run: python scripts/make-favicon.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"

BLACK = "#171717"
WHITE = "#e9e8e3"
BLUE = "#1e50ff"

# J: one outline. D: outline plus a hole (drawn with even-odd fill).
J = [(10, 5), (14, 5), (14, 23), (4, 23), (4, 15), (8, 15), (8, 19), (10, 19)]
D_OUT = [(17, 5), (24, 5), (28, 9), (28, 19), (24, 23), (17, 23)]
D_IN = [(21, 9), (22.5, 9), (24, 10.5), (24, 17.5), (22.5, 19), (21, 19)]
CURSOR = [(4, 26), (12, 26), (12, 28), (4, 28)]


def path(points):
    def n(v):
        return f"{v:g}"

    return "M" + " L".join(f"{n(x)} {n(y)}" for x, y in points) + " Z"


def svg():
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
    <rect width="32" height="32" fill="{BLACK}"/>
    <path d="{path(J)}" fill="{WHITE}"/>
    <path d="{path(D_OUT)} {path(D_IN)}" fill="{WHITE}" fill-rule="evenodd"/>
    <path d="{path(CURSOR)}" fill="{BLUE}"/>
</svg>
"""


def png(size):
    # Draw 8x larger, then scale down, for clean diagonal edges.
    # RGBA, because Next.js only reads RGBA images inside a .ico.
    big = size * 8
    k = big / 32
    img = Image.new("RGBA", (big, big), BLACK)
    d = ImageDraw.Draw(img)

    def pts(points):
        return [(x * k, y * k) for x, y in points]

    d.polygon(pts(J), fill=WHITE)
    d.polygon(pts(D_OUT), fill=WHITE)
    d.polygon(pts(D_IN), fill=BLACK)
    d.polygon(pts(CURSOR), fill=BLUE)
    return img.resize((size, size), Image.LANCZOS)


def main():
    (APP / "icon.svg").write_text(svg(), encoding="utf-8")
    # Each size drawn on its own, so 16 px is not a blurry shrink of 48 px.
    png(48).save(
        APP / "favicon.ico",
        sizes=[(16, 16), (32, 32), (48, 48)],
        append_images=[png(16), png(32)],
    )
    png(180).save(APP / "apple-icon.png")
    print("Wrote app/icon.svg, app/favicon.ico, app/apple-icon.png")


if __name__ == "__main__":
    main()
