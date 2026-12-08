"""
Generates the three animated covers for "What I bring" (public/images/bring-*.svg).
Run: python scripts/make-bring-covers.py

The animation lives inside each SVG as CSS, so it plays wherever the image is shown.
Every element's resting (un-animated) state is the finished picture, so with
prefers-reduced-motion the animation is switched off and the final frame shows.
Each cover loops: build up, hold, fade out, start again.
"""
BG = "#171717"; LINE = "#242423"; FRAME = "#4B4B48"; INK = "#E9E8E3"; SOFT = "#A8A7A1"
BLUE = "#1E50FF"; PAPER = "#F7F7F4"; MUTE = "#313130"; CARD = "#3A3A39"
DUR = "6s"

def doc(label, css, body):
    w = len(label) * 21 + 56
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
    <style>
        .a {{ transform-box: fill-box; animation-duration: {DUR}; animation-iteration-count: infinite; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }}
{css}
        @media (prefers-reduced-motion: reduce) {{
            .a {{ animation: none !important; }}
        }}
    </style>
    <rect width="100%" height="100%" fill="{BG}"/>
    <g stroke="{LINE}" stroke-width="2"><path d="M125 0V1000M250 0V1000M375 0V1000M500 0V1000M625 0V1000M750 0V1000M875 0V1000"/></g>
    <rect x="60" y="60" width="880" height="880" fill="none" stroke="{FRAME}" stroke-width="2"/>
    <rect x="100" y="100" width="{w}" height="56" fill="{BLUE}"/>
    <text x="128" y="139" font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-size="30" font-weight="700" letter-spacing="3" fill="{PAPER}">{label}</text>
{body}
</svg>
'''

# A block that rises in at `start`% of the loop, holds, and fades out at the end.
def rise(name, start, end=None):
    end = end if end is not None else start + 8
    return f'''        @keyframes {name} {{ 0%, {start}% {{ opacity: 0; transform: translateY(24px); }} {end}%, 88% {{ opacity: 1; transform: none; }} 100% {{ opacity: 0; transform: none; }} }}
        .{name} {{ animation-name: {name}; }}'''

# A bar that grows from the left between `start`% and `end`%.
def grow(name, start, end, linear=False):
    timing = "animation-timing-function: linear;" if linear else ""
    return f'''        @keyframes {name} {{ 0%, {start}% {{ transform: scaleX(0); opacity: 1; }} {end}%, 88% {{ transform: scaleX(1); opacity: 1; }} 100% {{ transform: scaleX(1); opacity: 0; }} }}
        .{name} {{ animation-name: {name}; transform-origin: left center; {timing} }}'''

def fade(name, start, end):
    return f'''        @keyframes {name} {{ 0%, {start}% {{ opacity: 0; }} {end}%, 88% {{ opacity: 1; }} 100% {{ opacity: 0; }} }}
        .{name} {{ animation-name: {name}; }}'''

# ---------- Speed: "After" fills almost at once, "Before" crawls, then the arrow draws in. ----------
speed_css = "\n".join([
    grow("before", 4, 70, linear=True),
    grow("after", 4, 14),
    f'''        @keyframes arrow {{ 0%, 16% {{ stroke-dashoffset: 260; opacity: 1; }} 28%, 88% {{ stroke-dashoffset: 0; opacity: 1; }} 100% {{ stroke-dashoffset: 0; opacity: 0; }} }}
        .arrow {{ animation-name: arrow; stroke-dasharray: 260; }}''',
])
speed = f'''    <text x="100" y="330" font-family="Arial, Helvetica, sans-serif" font-size="34" fill="{SOFT}">Before</text>
    <rect x="100" y="360" width="800" height="72" fill="none" stroke="{FRAME}" stroke-width="2" stroke-dasharray="10 8"/>
    <rect class="a before" x="100" y="360" width="800" height="72" fill="{MUTE}"/>
    <text x="100" y="560" font-family="Arial, Helvetica, sans-serif" font-size="34" fill="{INK}">After</text>
    <rect class="a after" x="100" y="590" width="220" height="72" fill="{BLUE}"/>
    <path class="a arrow" d="M360 626H560M540 606L564 626L540 646" fill="none" stroke="{INK}" stroke-width="4"/>
    <text x="100" y="860" font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-size="72" font-weight="700" fill="{INK}">Faster pages</text>'''

# ---------- Craft: the custom layout builds itself piece by piece. ----------
craft_css = "\n".join([
    rise("c1", 2), rise("c2", 8), rise("c3", 12), rise("c4", 16), rise("c5", 20),
    rise("c6", 26), rise("c7", 31), rise("c8", 36),
    grow("c9", 42, 52),
])
craft = f'''    <rect x="100" y="220" width="800" height="560" fill="{MUTE}"/>
    <rect x="100" y="220" width="800" height="44" fill="{CARD}"/>
    <circle cx="130" cy="242" r="8" fill="{FRAME}"/><circle cx="158" cy="242" r="8" fill="{FRAME}"/><circle cx="186" cy="242" r="8" fill="{FRAME}"/>
    <rect class="a c1" x="140" y="300" width="440" height="44" fill="{INK}"/>
    <rect class="a c2" x="140" y="364" width="320" height="20" fill="{SOFT}"/>
    <rect class="a c2" x="140" y="400" width="360" height="20" fill="{SOFT}"/>
    <rect class="a c3" x="140" y="450" width="180" height="52" fill="{BLUE}"/>
    <g class="a c4">
        <rect x="620" y="300" width="240" height="202" fill="{CARD}"/>
        <path d="M620 502L700 420L760 470L800 440L860 502Z" fill="{FRAME}"/>
    </g>
    <rect class="a c6" x="140" y="540" width="230" height="200" fill="{CARD}"/>
    <rect class="a c7" x="385" y="540" width="230" height="200" fill="{CARD}"/>
    <rect class="a c8" x="630" y="540" width="230" height="200" fill="{CARD}"/>
    <rect class="a c9" x="140" y="540" width="720" height="8" fill="{BLUE}"/>
    <text x="100" y="880" font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-size="72" font-weight="700" fill="{INK}">Built for the brand</text>'''

# ---------- Independence: fields type in, Publish is pressed, "Published" appears. ----------
def field(y, label, w, cls):
    return f'''    <text x="140" y="{y}" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="{SOFT}">{label}</text>
    <rect x="140" y="{y+16}" width="{w}" height="56" fill="{BG}" stroke="{FRAME}" stroke-width="2"/>
    <rect class="a {cls}" x="160" y="{y+38}" width="{int(w*0.55)}" height="14" fill="{INK}"/>'''
indep_css = "\n".join([
    grow("f1", 4, 16, linear=True), grow("f2", 18, 28, linear=True), grow("f3", 30, 44, linear=True),
    f'''        @keyframes press {{ 0%, 50% {{ transform: scale(1); }} 53% {{ transform: scale(0.94); }} 57%, 100% {{ transform: scale(1); }} }}
        .press {{ animation-name: press; transform-origin: center; }}''',
    fade("ok", 57, 62),
    f'''        @keyframes hint {{ 0%, 56% {{ opacity: 1; }} 60%, 100% {{ opacity: 0; }} }}
        .hint {{ animation-name: hint; opacity: 0; }}''',
])
indep = f'''    <rect x="100" y="220" width="800" height="560" fill="{MUTE}"/>
{field(290, "Page title", 720, "f1")}
{field(410, "Course dates", 520, "f2")}
{field(530, "Intro text", 720, "f3")}
    <g class="a press">
        <rect x="140" y="660" width="220" height="64" fill="{BLUE}"/>
        <text x="250" y="702" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700" fill="{PAPER}">Publish</text>
    </g>
    <text class="a hint" x="390" y="702" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="{SOFT}">No developer needed</text>
    <g class="a ok">
        <path d="M396 690L408 702L430 678" fill="none" stroke="{BLUE}" stroke-width="5"/>
        <text x="444" y="702" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700" fill="{INK}">Published</text>
    </g>
    <text x="100" y="880" font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-size="72" font-weight="700" fill="{INK}">Your team updates it</text>'''

for name, label, css, body in [
    ("bring-speed.svg", "SPEED", speed_css, speed),
    ("bring-craft.svg", "CRAFT", craft_css, craft),
    ("bring-independence.svg", "INDEPENDENCE", indep_css, indep),
]:
    with open(f"public/images/{name}", "w", encoding="utf-8", newline="\n") as f:
        f.write(doc(label, css, body))
print("wrote 3 covers")
