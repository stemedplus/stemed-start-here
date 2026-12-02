"""Make the Site Builder's placeholder images: abstract patterns in nine color families.

Each image is a small SVG (1600 x 1200) that crops well to any shape. The Site Builder picks
the family closest to the site's own color, so a new site looks finished before its owner adds
photos. Run again after changing a pattern or a color:

    python scripts/make_placeholders.py
"""
import colorsys
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "site" / "build" / "placeholders"
W, H = 1600, 1200

# Family name -> hue in degrees (None = neutral gray). The builder (site/build/builder.js)
# uses the same list to choose the family nearest the site color.
FAMILIES = {
    "red": 355, "orange": 22, "amber": 42, "green": 140, "teal": 178,
    "blue": 212, "indigo": 245, "purple": 285, "gray": None,
}
MOTIFS = ["contours", "cells", "waves", "network", "tiles"]


def hexcolor(h, s, l):
    r, g, b = colorsys.hls_to_rgb(h / 360, l, s)
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255))


def palette(hue):
    """Background, three shape tones, and a line tone, light to dark."""
    if hue is None:
        return {"bg": "#f1f2f1", "t1": "#dfe2df", "t2": "#c4c9c4", "t3": "#8e968e", "ink": "#4a524a"}
    return {
        "bg": hexcolor(hue, 0.45, 0.95),
        "t1": hexcolor(hue, 0.42, 0.86),
        "t2": hexcolor(hue, 0.38, 0.72),
        "t3": hexcolor(hue, 0.40, 0.48),
        "ink": hexcolor(hue, 0.45, 0.28),
    }


def contours(p, rnd):
    """Topographic contour lines around two peaks."""
    out = []
    peaks = [(W * 0.32, H * 0.45, 1.0), (W * 0.74, H * 0.62, 0.8)]
    for cx, cy, scale in peaks:
        for i in range(14, 0, -1):
            r = i * 52 * scale
            pts = []
            for k in range(73):
                a = k / 72 * 2 * math.pi
                wob = 1 + 0.08 * math.sin(3 * a + i) + 0.05 * math.cos(5 * a - i * 0.7)
                pts.append((cx + r * 1.25 * wob * math.cos(a), cy + r * wob * math.sin(a)))
            d = "M" + " L".join("%.0f %.0f" % q for q in pts) + "Z"
            tone = p["t1"] if i > 9 else p["t2"] if i > 4 else p["t3"]
            fill = tone if i in (13, 8, 3) else "none"
            out.append('<path d="%s" fill="%s" fill-opacity=".35" stroke="%s" stroke-width="3"/>' % (d, fill, tone))
    return out


def cells(p, rnd):
    """Overlapping translucent circles, like cells or a Venn diagram."""
    out = []
    for _ in range(26):
        r = rnd.uniform(90, 330)
        x, y = rnd.uniform(-100, W + 100), rnd.uniform(-100, H + 100)
        tone = rnd.choice([p["t1"], p["t1"], p["t2"], p["t3"]])
        out.append('<circle cx="%.0f" cy="%.0f" r="%.0f" fill="%s" fill-opacity=".55"/>' % (x, y, r, tone))
    for _ in range(40):
        x, y = rnd.uniform(0, W), rnd.uniform(0, H)
        out.append('<circle cx="%.0f" cy="%.0f" r="%.0f" fill="%s" fill-opacity=".7"/>' % (x, y, rnd.uniform(6, 16), p["t3"]))
    return out


def waves(p, rnd):
    """Stacked wave bands, like signals or strata."""
    out = []
    bands = 9
    for i in range(bands, -1, -1):
        base = H * (0.25 + i * 0.085)
        amp = 40 + i * 6
        ph = rnd.uniform(0, math.pi * 2)
        pts = ["M0 %d" % H]
        for x in range(0, W + 41, 40):
            y = base + amp * math.sin(x / 210 + ph) + 0.4 * amp * math.sin(x / 90 + ph * 2)
            pts.append("L%d %.0f" % (x, y))
        pts.append("L%d %dZ" % (W, H))
        tone = [p["t1"], p["t2"], p["t3"]][i % 3]
        out.append('<path d="%s" fill="%s" fill-opacity="%.2f"/>' % (" ".join(pts), tone, 0.35 + i * 0.05))
    return out


def network(p, rnd):
    """Points joined to their nearest neighbors, like a network or constellation."""
    out = []
    pts = [(rnd.uniform(40, W - 40), rnd.uniform(40, H - 40)) for _ in range(46)]
    for i, (x, y) in enumerate(pts):
        near = sorted(range(len(pts)), key=lambda j: (pts[j][0] - x) ** 2 + (pts[j][1] - y) ** 2)[1:4]
        for j in near:
            if j > i or i not in sorted(range(len(pts)), key=lambda k: (pts[k][0] - pts[j][0]) ** 2 + (pts[k][1] - pts[j][1]) ** 2)[1:4]:
                out.append('<line x1="%.0f" y1="%.0f" x2="%.0f" y2="%.0f" stroke="%s" stroke-width="3" stroke-opacity=".8"/>'
                           % (x, y, pts[j][0], pts[j][1], p["t2"]))
    for x, y in pts:
        r = rnd.choice([10, 14, 20, 28])
        tone = p["t3"] if r > 14 else p["ink"]
        out.append('<circle cx="%.0f" cy="%.0f" r="%d" fill="%s"/>' % (x, y, r, tone))
        if r == 28:
            out.append('<circle cx="%.0f" cy="%.0f" r="%d" fill="none" stroke="%s" stroke-width="3"/>' % (x, y, 52, p["t2"]))
    return out


def tiles(p, rnd):
    """A loose grid of rounded tiles and quarter circles."""
    out = []
    size = 200
    for gx in range(0, W, size):
        for gy in range(0, H, size):
            kind = rnd.random()
            tone = rnd.choice([p["t1"], p["t1"], p["t2"], p["t3"]])
            if kind < 0.35:
                out.append('<rect x="%d" y="%d" width="%d" height="%d" rx="28" fill="%s"/>' % (gx + 12, gy + 12, size - 24, size - 24, tone))
            elif kind < 0.7:
                corner = rnd.choice([(gx, gy), (gx + size, gy), (gx, gy + size), (gx + size, gy + size)])
                out.append('<clipPath id="c%d_%d"><rect x="%d" y="%d" width="%d" height="%d"/></clipPath>' % (gx, gy, gx, gy, size, size))
                out.append('<circle cx="%d" cy="%d" r="%d" fill="%s" clip-path="url(#c%d_%d)"/>' % (corner[0], corner[1], size - 12, tone, gx, gy))
            elif kind < 0.85:
                out.append('<circle cx="%d" cy="%d" r="%d" fill="none" stroke="%s" stroke-width="10"/>' % (gx + size // 2, gy + size // 2, size // 2 - 30, tone))
    return out


def svg(motif, family, hue):
    p = palette(hue)
    rnd = random.Random("%s-%s" % (motif, family))
    shapes = globals()[motif](p, rnd)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d">'
            '<rect width="%d" height="%d" fill="%s"/>%s</svg>\n') % (W, H, W, H, W, H, p["bg"], "".join(shapes))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for family, hue in FAMILIES.items():
        for motif in MOTIFS:
            (OUT / ("%s-%s.svg" % (family, motif))).write_text(svg(motif, family, hue))
    print("wrote", len(FAMILIES) * len(MOTIFS), "placeholders to", OUT)


if __name__ == "__main__":
    main()
