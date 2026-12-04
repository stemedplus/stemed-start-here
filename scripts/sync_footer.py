"""Keep the Site Builder's shared STEMEd+ header menu and footer site map in step with the shared STEMEd+ menu.

    python scripts/sync_footer.py MENU.json        update COMMONS_FOOTER in site/build/builder.js
    python scripts/sync_footer.py MENU.json --check  exit 1 if builder.js is out of step (changes nothing)

MENU.json is stemedplus-theme's menu.json, the menu every STEMEd+ page shows. The Publish workflow runs this
after it fetches the theme, so the footer people paste always has the current links. The footer keeps its own
look; only the site map is rebuilt:

    first column   the STEMEd+ logo, then the top-level links (Why STEMEd+?, Join STEMEd+)
    one column     for each menu with groups (Find, Build, Share, About), with a small heading per group
                   when the menu has more than one group

The credit line above the site map (STEMEd+ Commons, NSF grants) is left as it is.

The header's STEMEd+ bar builds its dropdown menu from COMMONS_MENU in builder.js, a copy of the menu's items,
which this script also rewrites, along with FOOTER_PARTS, the pieces builder.js uses to rebuild the site map
itself when it reads the current menu live (so the page is never behind, even between rebuilds).
"""
import argparse
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILDER = ROOT / "site" / "build" / "builder.js"
CONST = re.compile(r'(  const COMMONS_FOOTER = )("(?:[^"\\]|\\.)*")(;)')
MENU_CONST = re.compile(r'(  const COMMONS_MENU = )(\{.*?\});\n')
PARTS_CONST = re.compile(r'(  const FOOTER_PARTS = )(\{.*?\});\n')

NAV_OPEN = ('<!-- wp:navigation {"overlayMenu":"never","style":{"typography":{"fontSize":"14px","fontWeight":"500",'
            '"lineHeight":"1.4"},"color":{"text":"#33402f"},"spacing":{"blockGap":"6px"}},"layout":{"type":"flex",'
            '"orientation":"vertical"}} -->\n')
NAV_CLOSE = "\n<!-- /wp:navigation -->"
HEADING = ('<!-- wp:heading {"level":3,"style":{"typography":{"fontSize":"16px","fontWeight":"800","textTransform":'
           '"uppercase","letterSpacing":"0.08em"},"color":{"text":"#0f1a0f"},"spacing":{"margin":{"top":"0","bottom":'
           '"4px"}}}} -->\n<h3 class="wp-block-heading has-text-color" style="color:#0f1a0f;margin-top:0;margin-bottom:'
           '4px;font-size:16px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase">{}</h3>\n'
           '<!-- /wp:heading -->')
GROUP = ('<!-- wp:paragraph {"style":{"typography":{"fontSize":"14px","fontWeight":"700"},"color":{"text":"#014704"},'
         '"spacing":{"margin":{"top":"14px","bottom":"6px"}}}} -->\n<p class="has-text-color" style="color:#014704;'
         'margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700">{}</p>\n<!-- /wp:paragraph -->')
LOGO = ('<!-- wp:image {"width":"110px","sizeSlug":"full","linkDestination":"custom"} -->\n<figure class="wp-block-image '
        'size-full is-resized"><a href="https://stemedplus.org/"><img src="https://stemedplus.github.io/stemed-start-here/'
        'stemedplus-commons-logo.png" alt="STEMEd+ Commons" style="width:110px"/></a></figure>\n<!-- /wp:image -->')
COLUMNS_OPEN = ('<!-- wp:columns {"align":"wide","style":{"spacing":{"blockGap":{"left":"var:preset|spacing|40"}}}} -->\n'
                '<div class="wp-block-columns alignwide">')
COLUMNS_CLOSE = "<!-- /wp:columns -->"


def link(item: dict) -> str:
    attrs = {"label": item["label"], "url": item["url"], "kind": "custom"}
    if item.get("new_tab"):
        attrs["opensInNewTab"] = True
    attrs["isTopLevelLink"] = True
    return "<!-- wp:navigation-link " + json.dumps(attrs, ensure_ascii=False) + " /-->"


def nav(items: list) -> str:
    return NAV_OPEN + "\n\n".join(link(i) for i in items) + NAV_CLOSE


def column(parts: list) -> str:
    return '<!-- wp:column -->\n<div class="wp-block-column">' + "\n\n".join(parts) + "</div>\n<!-- /wp:column -->"


def site_map(menu: dict) -> str:
    """The columns block for the site map, from the menu's items."""
    items = menu.get("items") or []
    top = [i for i in items if i.get("url") and not i.get("groups")]
    cols = [column([LOGO, nav(top)])]
    for item in items:
        groups = [g for g in item.get("groups") or [] if g.get("links")]
        if not groups:
            continue
        parts = [HEADING.replace("{}", html.escape(item["label"], quote=False))]
        for g in groups:
            if len(groups) > 1 and g.get("heading"):
                parts.append(GROUP.replace("{}", html.escape(g["heading"], quote=False)))
            parts.append(nav(g["links"]))
        cols.append(column(parts))
    return COLUMNS_OPEN + "\n\n".join(cols) + "</div>\n" + COLUMNS_CLOSE


def footer_parts() -> dict:
    """The site-map pieces, for the copy of site_map() in builder.js that builds the footer from the live menu."""
    return {"navOpen": NAV_OPEN, "navClose": NAV_CLOSE, "heading": HEADING, "group": GROUP, "logo": LOGO,
            "columnsOpen": COLUMNS_OPEN, "columnsClose": COLUMNS_CLOSE}


def menu_version(items: list) -> str:
    """The menu's fingerprint, as menuVersion() in builder.js computes it: FNV-1a over the UTF-8 of the items as
    compact JSON. The STEMEd+ bar and footer carry it as the class "stemedplus-menu-<fingerprint>"."""
    h = 0x811C9DC5
    for b in json.dumps(items, ensure_ascii=False, separators=(",", ":")).encode("utf-8"):
        h = ((h ^ b) * 0x01000193) & 0xFFFFFFFF
    return "%08x" % h


def updated_footer(footer: str, menu: dict) -> str:
    start, end = footer.index(COLUMNS_OPEN), footer.index(COLUMNS_CLOSE) + len(COLUMNS_CLOSE)
    return footer[:start] + site_map(menu) + footer[end:]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("menu")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--builder", default=str(BUILDER))
    a = ap.parse_args(argv)
    menu = json.loads(Path(a.menu).read_text(encoding="utf-8"))
    path = Path(a.builder)
    src = path.read_text(encoding="utf-8")
    m = CONST.search(src)
    if not m:
        print("COMMONS_FOOTER not found in builder.js")
        return 2
    old = json.loads(m.group(2))
    new = updated_footer(old, menu)
    out = src[:m.start(2)] + json.dumps(new, ensure_ascii=False) + src[m.end(2):]
    mm = MENU_CONST.search(out)
    if mm:
        out = out[:mm.start(2)] + json.dumps({"items": menu.get("items") or []}, ensure_ascii=False) + out[mm.end(2):]
    pm = PARTS_CONST.search(out)
    if pm:
        out = out[:pm.start(2)] + json.dumps(footer_parts(), ensure_ascii=False) + out[pm.end(2):]
    if out == src:
        print("The header menu and footer site map already match the menu.")
        return 0
    if a.check:
        print("The header menu or footer site map doesn't match the menu. Run scripts/sync_footer.py to update them.")
        return 1
    path.write_text(out, encoding="utf-8")
    print("Updated the header menu and footer site map from the menu.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
