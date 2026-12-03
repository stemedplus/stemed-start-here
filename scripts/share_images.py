"""Draw the share pictures: the 1200x630 image a link to a STEMEd+ page shows in email lists,
Slack, LinkedIn and Bluesky. One per site, named after its address, in site/home/share/.

    python scripts/share_images.py

stemedplus-theme's seo.json lists the names; its share tags point every page at these files.
Change a title or line here and run it again to redraw them.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "home" / "share"
FONT = ROOT / "site" / "manrope.woff"
LOGO = ROOT / "site" / "stemedplus-commons-logo-white.png"
GREEN, PALE, WHITE = (1, 71, 4), (215, 234, 215), (255, 255, 255)
W, H, PAD = 1200, 630, 72

SITES = {
    "stemed-start-here": ("Start here", "Open, community-run tools for STEM+ teaching and education research"),
    "stemed-jobs": ("Jobs", "Graduate, postdoc, faculty, staff, and teaching jobs in STEM+ education"),
    "stemed-funding": ("Funding", "Open calls and deadlines for STEM+ teaching and education research"),
    "stemed-awards": ("Awards", "Awards for STEM+ teaching, education research, and science communication"),
    "stemed-conferences": ("Conferences", "Upcoming meetings, proposal deadlines, and travel support"),
    "stemed-deadlines": ("Deadlines", "Every STEMEd+ deadline in one calendar you can subscribe to"),
    "stemed-professional-development": ("Professional Development",
                                        "National programs for K-12, informal, and college STEM+ educators"),
    "stem-ed-research-programs": ("Graduate Programs", "Graduate programs and research groups in STEM education research"),
    "stemed-digest": ("Digest", "New work in STEM+ teaching and education research, and where to publish it"),
    "stemed-collaborators": ("People to Meet", "Find STEM+ education researchers and practitioners to work with"),
    "stemed-lists": ("Lists to Join", "STEMEd+ email lists: find one to join, or set one up"),
    "stemed-atlas": ("Atlas", "Everything on STEMEd+ Commons in one view"),
}


def font(size: int, weight: int = 800) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(str(FONT), size)
    try:
        f.set_variation_by_axes([weight])
    except (OSError, ValueError):
        pass
    return f


def wrap(draw, text, f, width):
    lines, line = [], ""
    for word in text.split():
        trial = (line + " " + word).strip()
        if draw.textlength(trial, font=f) <= width or not line:
            line = trial
        else:
            lines.append(line)
            line = word
    return lines + [line]


def draw(title: str, line: str) -> Image.Image:
    img = Image.new("RGB", (W, H), GREEN)
    d = ImageDraw.Draw(img)
    logo = Image.open(LOGO).convert("RGBA")
    logo = logo.resize((380, round(380 * logo.height / logo.width)), Image.LANCZOS)
    img.paste(logo, (PAD - 8, PAD - 8), logo)
    size = 96
    while size > 56 and d.textlength(title, font=font(size)) > W - 2 * PAD:
        size -= 4
    tf, lf = font(size), font(36, 500)
    lines = wrap(d, line, lf, W - 2 * PAD)[:2]
    y = H - PAD - len(lines) * 48
    for text in lines:
        d.text((PAD, y), text, font=lf, fill=PALE)
        y += 48
    d.text((PAD, H - PAD - len(lines) * 48 - 32 - size), title, font=tf, fill=WHITE)
    d.rectangle([0, H - 14, W, H], fill=PALE)
    return img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (title, line) in SITES.items():
        draw(title, line).save(OUT / f"{name}.png", optimize=True)
    print(f"Wrote {len(SITES)} share pictures to {OUT}")


if __name__ == "__main__":
    main()
