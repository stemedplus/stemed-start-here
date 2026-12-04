"""Build site/sites/sites.json, the list behind the STEMEd+ Sites board (site/sites/).

    python scripts/sites_index.py                 read stemedplus.org and every STEMEd+ site, write the list
    python scripts/sites_index.py --replay F.json  use saved answers ({url: body}) instead of the network

The site list comes from the STEMEd+ Commons BuddyPress API:

    https://stemedplus.org/wp-json/buddypress/v1/blogs        every STEMEd+ site (name, address, last active)

Most sites leave the description there blank, so each site is also read on its own:

    <site>/wp-json/                       tagline and site icon
    <site>/wp-json/wp/v2/pages            the About (or home) page's first real paragraph, when the tagline is blank
    <site>/wp-json/wp/v2/posts?per_page=1 the latest post
    <site>/                               a picture: the home page's cover image, or its first large image

Fields and topics come from the same shared lists and rules as the STEMEd+ Groups board (scripts/shared/). A
site's STEMEd+ group, if any, comes from the Lists board's groups.json (the group that names the site).

The hub (stemedplus.org), the old duplicate STEMEd+ Commons site, templates and showcases are left out. If the
site list can't be read, or comes back with less than half the sites, the last good list stays.
"""
import argparse
import datetime as dt
import html
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Callable, Optional, Tuple

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts" / "shared"))
sys.path.insert(0, str(ROOT / "scripts"))
import stemed_tagging as tagging  # noqa: E402
import sync_footer  # noqa: E402  (scripts/sync_footer.py: the menu's fingerprint)

OUT = ROOT / "site" / "sites" / "sites.json"
OVERRIDES = ROOT / "site" / "sites" / "overrides.json"   # hand corrections: hide a site, or set its picture, about or name
BLOGS = "https://stemedplus.org/wp-json/buddypress/v1/blogs?per_page=100&page={page}"
GROUPS = "https://stemedplus.github.io/stemed-lists/groups.json"
OLD_GROUPS = "https://stemedplus.github.io/stemed-groups/groups.json"   # the Lists board's address before it moved
UA = "stemed-sites (https://github.com/stemedplus/stemed-start-here)"

SKIP_HOSTS = {"stemedplus.org", "stemeducationplus.stemedplus.org"}   # the hub, and its old duplicate
SKIP_NAMES = re.compile(r"\b(?:template|showcase|test site|sample)\b", re.I)
PLAIN_TAGLINE = re.compile(r"^(?:just another .* site|my (?:wordpress|stemed\+?) (?:blog|site))$", re.I)
MIN_KEPT = 0.5


def http_get(url: str, accept: str = "application/json") -> Tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except (urllib.error.URLError, OSError):
        return 0, ""


def get_json(get: Callable, url: str):
    status, body = get(url)
    if status != 200:
        return None
    try:
        return json.loads(body)
    except ValueError:
        return None


def text(value) -> str:
    if isinstance(value, dict):
        value = value.get("raw") or value.get("rendered") or ""
    value = re.sub(r"<[^>]+>", " ", value or "")
    return " ".join(html.unescape(value).split())


def short(s: str, limit: int = 260) -> str:
    """At most about limit characters, ending at a sentence or a word."""
    s = re.sub(r"\s*(?:\[(?:&hellip;|…|\.\.\.)\]|Continue reading.*)$", "", s).strip()
    if len(s) <= limit:
        return s
    cut = s[:limit]
    end = max(cut.rfind(". "), cut.rfind("! "), cut.rfind("? "))
    return cut[:end + 1] if end > limit * 0.5 else cut[:cut.rfind(" ")].rstrip(",;:") + "…"


def host(url: str) -> str:
    return re.sub(r"^https?://", "", url or "").split("/")[0].lower()


def picture_from_home(page: str) -> str:
    """The home page's cover (background) image, or its first image at least 300px wide."""
    page = html.unescape(page or "")
    m = re.search(r"background-image:\s*url\(\s*['\"]?([^'\")]+)", page)
    if m:
        return m.group(1)
    for tag in re.findall(r"<img\b[^>]*>", page):
        src = re.search(r'\bsrc="([^"]+)"', tag)
        width = re.search(r'\bwidth="(\d+)"', tag)
        if not src or re.search(r"logo|icon|avatar|gravatar", tag, re.I):
            continue
        # A large image, or the site builder's placeholder art (which has no width).
        if (width and int(width.group(1)) >= 300) or "/build/placeholders/" in src.group(1):
            return src.group(1)
    return ""


PLACEHOLDER = re.compile(r"\[[A-Z][^\]]{0,80}\]|^(?:describe|write|add|replace|insert|load)\b|describe what|lorem ipsum|https?://", re.I)


def first_paragraph(page_html: str) -> str:
    """The first real paragraph of a page: at least 60 characters, and no [placeholder] text."""
    for para in re.findall(r"<p\b[^>]*>(.*?)</p>", page_html or "", re.S):
        t = text(para)
        # A line with no full stop is a heading or tagline set as a paragraph, not a description.
        if len(t) >= 60 and not PLACEHOLDER.search(t) and (re.search(r"[.!?]", t) or len(t) >= 120):
            return t
    return ""


def description(base: str, root: dict, pages: list, get: Callable, fallback: str) -> str:
    """The tagline if it says something; else the first real paragraph of the About page, then the home page."""
    tagline = text((root or {}).get("description"))
    if len(tagline) >= 25 and not PLAIN_TAGLINE.match(tagline):
        return short(tagline)
    pages = [p for p in (pages or []) if isinstance(p, dict)]
    def is_about(p):
        return re.match(r"^about", p.get("slug", "")) or text((p.get("title") or {}).get("rendered")).lower() == "about"
    def is_home(p):
        return (p.get("link") or "").rstrip("/") == base or p.get("slug") in ("home", "welcome")
    for page in [p for p in pages if is_about(p)] + [p for p in pages if is_home(p)]:
        body = get_json(get, f"{base}/wp-json/wp/v2/pages/{page.get('id')}?_fields=content") or {}
        found = first_paragraph(((body.get("content") or {}) if isinstance(body, dict) else {}).get("rendered", ""))
        if found:
            return short(found)
    return short(fallback or tagline)


MENU_STAMP = re.compile(r"\bstemedplus-menu-([0-9a-f]{8})\b")
STEMED_PARTS = re.compile(r"stemed-start-here/stemedplus-commons-logo(?:-white)?\.png|stemed-start-here/build/\"", re.I)


def menu_on_page(page: str) -> dict:
    """Which STEMEd+ menu a site's home page carries. The Site Builder stamps its STEMEd+ bar and footer with
    "stemedplus-menu-<fingerprint>" (see sync_footer.menu_version). versions: the stamps found; stemed: whether the
    page has the STEMEd+ bar or footer at all (sites made before the stamps have the parts but no stamp)."""
    page = page or ""
    return {"versions": sorted(set(MENU_STAMP.findall(page))), "stemed": bool(MENU_STAMP.search(page) or STEMED_PARTS.search(page))}


def current_menu_version(builder: Path = sync_footer.BUILDER) -> str:
    """The fingerprint of the menu the Site Builder hands out (its built-in copy, kept current by sync_footer.py)."""
    m = sync_footer.MENU_CONST.search(builder.read_text(encoding="utf-8"))
    return sync_footer.menu_version(json.loads(m.group(2))["items"]) if m else ""


def tidy(raw: dict, get: Callable, groups: list) -> Optional[dict]:
    name = text(raw.get("name"))
    url = raw.get("permalink") or ("https://" + (raw.get("domain") or "") + (raw.get("path") or "/"))
    if not name or host(url) in SKIP_HOSTS or SKIP_NAMES.search(name):
        return None
    base = url.rstrip("/")
    root = get_json(get, base + "/wp-json/") or {}
    pages = get_json(get, base + "/wp-json/wp/v2/pages?per_page=50&_fields=id,slug,title,link") or []
    posts = get_json(get, base + "/wp-json/wp/v2/posts?per_page=1&_fields=title,link,date") or []
    status, home = get(base + "/", accept="text/html")
    about = description(base, root, pages if isinstance(pages, list) else [], get, text(raw.get("description")))
    post = posts[0] if isinstance(posts, list) and posts else None
    # WordPress's own first post isn't news.
    if post and re.match(r"^hello world!?$", text((post.get("title") or {}).get("rendered")), re.I):
        post = None
    group = next((g for g in groups if g.get("site") and host(g["site"]) == host(url)), None)
    words = f"{name} {about}"
    return {
        "name": name,
        "url": url,
        "about": about,
        "icon": (root.get("site_icon_url") or "") if isinstance(root, dict) else "",
        "picture": picture_from_home(home) if status == 200 else "",
        "active": (raw.get("last_activity_gmt") or raw.get("last_activity") or "")[:10],
        "post": {"title": text((post.get("title") or {}).get("rendered")), "url": post.get("link"),
                 "date": (post.get("date") or "")[:10]} if post else None,
        "group": {"name": group["name"], "url": group["url"]} if group else None,
        "menu": menu_on_page(home) if status == 200 else None,
        "d": tagging.discipline_labels_for(words),
        "p": tagging.topic_ids_for(words),
    }


def load_overrides(path: Path = OVERRIDES) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def apply_overrides(sites: list, overrides: dict) -> list:
    hide = {h.lower() for h in overrides.get("hide") or []}
    fixes = {k.lower(): v for k, v in (overrides.get("sites") or {}).items() if isinstance(v, dict)}
    out = []
    for site in sites:
        h = host(site["url"])
        if h in hide:
            continue
        for key in ("picture", "about", "name"):
            if key in fixes.get(h, {}):
                site[key] = fixes[h][key]
        out.append(site)
    return out


def read_blogs(get: Callable) -> list:
    out, page = [], 1
    while True:
        batch = get_json(get, BLOGS.format(page=page))
        if not isinstance(batch, list):
            raise RuntimeError(f"the site list didn't answer (page {page})")
        out.extend(batch)
        if len(batch) < 100:
            return out
        page += 1


def build(get: Callable = http_get, old: Optional[dict] = None, now: Optional[dt.datetime] = None,
          overrides: Optional[dict] = None) -> Tuple[dict, str]:
    now = now or dt.datetime.now(dt.timezone.utc)
    old = old or {}
    try:
        raws = read_blogs(get)
    except RuntimeError as e:
        if old.get("sites"):
            return dict(old, status={"ok": False, "error": str(e)}), f"Kept the last good list: {e}."
        raise
    groups = (get_json(get, GROUPS) or get_json(get, OLD_GROUPS) or {}).get("groups") or []
    sites = apply_overrides([s for s in (tidy(r, get, groups) for r in raws) if s],
                            load_overrides() if overrides is None else overrides)
    if old.get("sites") and len(sites) < MIN_KEPT * len(old["sites"]):
        return dict(old, status={"ok": False, "error": f"only {len(sites)} sites read"}), \
            f"Kept the last good list: only {len(sites)} sites read, under half of {len(old['sites'])}."
    sites.sort(key=lambda s: s["active"], reverse=True)
    data = {
        "generated": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "status": {"ok": True},
        "menu_version": current_menu_version(),   # the menu sites should have; see menu_on_page()
        "sites": sites,
        "disciplines": [d["label"] for d in tagging.disciplines()],
        "topics": [{"id": t["id"], "label": t["label"]} for t in tagging.topics()],
    }
    return data, f"Wrote {len(sites)} sites."


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--replay", help="a JSON file of saved answers, {url: body}")
    ap.add_argument("--out", default=str(OUT))
    a = ap.parse_args(argv)
    get = http_get
    if a.replay:
        saved = json.loads(Path(a.replay).read_text(encoding="utf-8"))
        get = lambda url, accept="application/json": (200, saved[url]) if url in saved else (404, "")  # noqa: E731
    out = Path(a.out)
    old = json.loads(out.read_text(encoding="utf-8")) if out.exists() else None
    try:
        data, msg = build(get, old)
    except RuntimeError as e:
        print(f"No site list written: {e}.")
        return 0
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(msg)
    return 0


if __name__ == "__main__":
    sys.exit(main())
