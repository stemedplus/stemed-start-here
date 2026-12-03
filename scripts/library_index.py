"""Save a short list of STEMEd+ Library deposits for the Profile Helper: site/profile-helper/library.json.

    python scripts/library_index.py              # read the STEMEd+ Library (KC Works) and update the file
    python scripts/library_index.py pages.json   # build from a saved JSON list of API pages instead

The Profile Helper runs in the visitor's browser, and KC Works does not let other websites read its
API from a browser, so the Publish workflow saves this list every day and the helper reads it from
this site. For each deposit in the STEMEd+ Collection and its subcollections it keeps only what the
helper needs to match a CV: title, year, type, link, DOI, and the authors' names as they appear on
the public record.

If the Library cannot be read, or the list shrinks to less than half of the last one, the file is
left as it was.
"""
import datetime as dt
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://works.hcommons.org/api/communities/"
COLLECTION = "stemedplus"
OUT = Path(__file__).resolve().parent.parent / "site" / "profile-helper" / "library.json"
USER_AGENT = "STEMEd+ Commons Profile Helper (https://github.com/stemedplus/stemed-start-here)"
PAUSE = 0.2


def get_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def records(get, slug: str, pause: float = PAUSE) -> list:
    """Every record in one collection, 100 a page."""
    hits, page = [], 1
    while True:
        data = get(API + slug + "/records?" + urllib.parse.urlencode({"size": 100, "page": page, "sort": "newest"}))
        batch = data["hits"]["hits"]
        hits.extend(batch)
        if not batch or len(hits) >= data["hits"]["total"] or page > 200:
            return hits
        page += 1
        if pause:
            time.sleep(pause)


def collection_slugs(get) -> list:
    subs = get(API + COLLECTION + "/subcommunities?size=100")["hits"]["hits"]
    return [COLLECTION] + [h["slug"] for h in subs if h.get("slug")]


def entry(hit: dict) -> dict:
    """The few fields the helper uses, kept short so the file stays small."""
    md = hit.get("metadata") or {}
    doi = ((hit.get("pids") or {}).get("doi") or {}).get("identifier", "")
    authors = []
    for c in md.get("creators") or []:
        p = c.get("person_or_org") or {}
        if p.get("type", "personal") != "personal":
            continue
        family, given = (p.get("family_name") or "").strip(), (p.get("given_name") or "").strip()
        if not family and p.get("name"):
            parts = [x.strip() for x in p["name"].split(",", 1)]
            family, given = parts[0], (parts[1] if len(parts) > 1 else "")
        if family:
            authors.append([family, given])
    kind = ((md.get("resource_type") or {}).get("title") or {}).get("en", "")
    return {
        "t": " ".join(str(md.get("title") or "").split()),
        "y": str(md.get("publication_date") or "")[:4],
        "k": kind,
        "u": (hit.get("links") or {}).get("self_html") or (f"https://doi.org/{doi}" if doi else ""),
        "d": doi,
        "a": authors,
    }


def build(hits: list) -> dict:
    seen, works = set(), []
    for hit in hits:
        if hit.get("id") in seen:
            continue
        seen.add(hit.get("id"))
        e = entry(hit)
        if e["t"] and e["a"] and e["u"]:
            works.append(e)
    return {"updated": dt.date.today().isoformat(), "count": len(works), "works": works}


def main(argv) -> int:
    try:
        if len(argv) > 1:
            pages = json.loads(Path(argv[1]).read_text())
            hits = [h for p in pages for h in p["hits"]["hits"]]
        else:
            hits = []
            for slug in collection_slugs(get_json):
                hits.extend(records(get_json, slug))
        data = build(hits)
    except Exception as e:  # the Library is down or changed: keep the last list
        print(f"library index: kept the last list ({e})")
        return 0
    old = {}
    if OUT.exists():
        try:
            old = json.loads(OUT.read_text())
        except ValueError:
            old = {}
    if data["count"] < (old.get("count") or 0) / 2:
        print(f"library index: kept the last list ({data['count']} works now, {old.get('count')} before)")
        return 0
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"library index: {data['count']} works")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
