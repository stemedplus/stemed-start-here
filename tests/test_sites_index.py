"""The STEMEd+ Sites board list (scripts/sites_index.py), on made-up answers."""
import importlib.util
import json
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("sites_index", Path(__file__).resolve().parent.parent / "scripts" / "sites_index.py")
si = importlib.util.module_from_spec(spec)
spec.loader.exec_module(si)

BLOGS = [
    {"name": "STEMEd+ Commons", "permalink": "https://stemedplus.org/", "last_activity_gmt": "2026-12-02T10:00:00"},
    {"name": "Lake Physics Lab", "permalink": "https://lakephysics.stemedplus.org/", "last_activity_gmt": "2026-11-01T10:00:00"},
    {"name": "Template", "permalink": "https://template.stemedplus.org/", "last_activity_gmt": "2026-12-01T10:00:00"},
    {"name": "Chem Teaching Circle", "permalink": "https://chemcircle.stemedplus.org/", "last_activity_gmt": "2026-12-01T09:00:00",
     "description": {"raw": ""}},
]
L, C = "https://lakephysics.stemedplus.org", "https://chemcircle.stemedplus.org"
ANSWERS = {
    si.BLOGS.format(page=1): json.dumps(BLOGS),
    si.GROUPS: json.dumps({"groups": [{"name": "Chem Teaching Circle group", "url": "https://stemedplus.org/stemed-groups/chem/",
                                       "site": "https://chemcircle.stemedplus.org/"}]}),
    L + "/wp-json/": json.dumps({"description": "We study how students learn physics in introductory courses.", "site_icon_url": "https://x/icon.png"}),
    L + "/wp-json/wp/v2/pages?per_page=50&_fields=id,slug,title,link": "[]",
    L + "/wp-json/wp/v2/posts?per_page=1&_fields=title,link,date": json.dumps([{"title": {"rendered": "Hello world!"}, "link": "x", "date": "2026-01-01"}]),
    L + "/": '<div style="background-image:url(&apos;https://stemedplus.github.io/stemed-start-here/build/placeholders/teal-cells.svg&apos;)">',
    C + "/wp-json/": json.dumps({"description": "", "site_icon_url": ""}),
    C + "/wp-json/wp/v2/pages?per_page=50&_fields=id,slug,title,link": json.dumps([
        {"id": 5, "slug": "home", "link": C + "/", "title": {"rendered": "Home"}},
        {"id": 7, "slug": "lean-more", "link": C + "/lean-more/", "title": {"rendered": "About"}}]),
    C + "/wp-json/wp/v2/pages/7?_fields=content": json.dumps({"content": {"rendered":
        "<p>Describe what the circle is. [Our story]</p><p>See https://example.org/notes for drafts we still need to write up.</p>"}}),
    C + "/wp-json/wp/v2/pages/5?_fields=content": json.dumps({"content": {"rendered":
        "<p>The Chem Teaching Circle: Chemistry Teachers Together Online</p>"
        "<p>We are chemistry instructors who share activities and teaching ideas for general chemistry courses every month.</p>"}}),
    C + "/wp-json/wp/v2/posts?per_page=1&_fields=title,link,date": json.dumps([{"title": {"rendered": "Spring meeting"}, "link": C + "/spring/", "date": "2026-11-30T10:00:00"}]),
    C + "/": '<img src="https://x/logo.png" width="900"><img src="https://x/class.jpg" width="1024" height="600">',
}


def get(url, accept="application/json"):
    return (200, ANSWERS[url]) if url in ANSWERS else (404, "")


class SitesIndexTest(unittest.TestCase):
    def test_build(self):
        data, msg = si.build(get, overrides={})
        names = [s["name"] for s in data["sites"]]
        self.assertEqual(names, ["Chem Teaching Circle", "Lake Physics Lab"])     # hub and template left out; most active first
        chem, lake = data["sites"]
        self.assertTrue(chem["about"].startswith("We are chemistry instructors"))  # heading, placeholders and URL notes skipped
        self.assertEqual(chem["picture"], "https://x/class.jpg")                    # the logo is skipped
        self.assertEqual(chem["group"]["url"], "https://stemedplus.org/stemed-groups/chem/")
        self.assertEqual(chem["post"], {"title": "Spring meeting", "url": C + "/spring/", "date": "2026-11-30"})
        self.assertIn("Chemistry", chem["d"])
        self.assertEqual(lake["about"], "We study how students learn physics in introductory courses.")
        self.assertTrue(lake["picture"].endswith("teal-cells.svg"))
        self.assertIsNone(lake["post"])                                              # "Hello world!" isn't news
        self.assertEqual(lake["icon"], "https://x/icon.png")

    def test_keeps_last_list_when_stemedplus_does_not_answer(self):
        old = {"sites": [{"name": "A"}, {"name": "B"}]}
        data, msg = si.build(lambda url, accept="": (503, ""), old)
        self.assertEqual(data["sites"], old["sites"])
        self.assertFalse(data["status"]["ok"])

    def test_overrides(self):
        data, _ = si.build(get, overrides={"hide": ["lakephysics.stemedplus.org"],
                                           "sites": {"chemcircle.stemedplus.org": {"picture": "", "about": "Hand-written."}}})
        self.assertEqual([s["name"] for s in data["sites"]], ["Chem Teaching Circle"])
        self.assertEqual((data["sites"][0]["picture"], data["sites"][0]["about"]), ("", "Hand-written."))

    def test_menu_stamps(self):
        current = si.current_menu_version()
        self.assertRegex(current, r"^[0-9a-f]{8}$")
        data, _ = si.build(get, overrides={})
        self.assertEqual(data["menu_version"], current)
        chem, lake = data["sites"]
        self.assertEqual(chem["menu"], {"versions": [], "stemed": False})          # no STEMEd+ parts
        self.assertEqual(lake["menu"], {"versions": [], "stemed": False})          # placeholder art is not the STEMEd+ bar
        page = ('<div class="wp-block-group stemedplus-menu-0a1b2c3d has-background"></div>'
                '<div class="wp-block-group stemedplus-menu-%s"></div>' % current)
        self.assertEqual(si.menu_on_page(page), {"versions": sorted(["0a1b2c3d", current]), "stemed": True})
        self.assertEqual(si.menu_on_page('<img src="https://stemedplus.github.io/stemed-start-here/stemedplus-commons-logo.png">'),
                         {"versions": [], "stemed": True})
        unread = si.tidy({"name": "Quiet", "permalink": "https://quiet.stemedplus.org/"}, lambda u, accept="": (500, ""), [])
        self.assertIsNone(unread["menu"])                                         # home page not read: unknown

    def test_short(self):
        self.assertEqual(si.short("One. " * 80, 30), "One. One. One. One. One. One.")


if __name__ == "__main__":
    unittest.main()
