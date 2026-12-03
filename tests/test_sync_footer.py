"""The Site Builder footer's site map follows the shared STEMEd+ menu (scripts/sync_footer.py)."""
import importlib.util
import json
import shutil
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("sync_footer", ROOT / "scripts" / "sync_footer.py")
sf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sf)

MENU = {"items": [
    {"label": "Why STEMEd+?", "url": "https://stemedplus.github.io/stemed-start-here/"},
    {"label": "Find", "groups": [
        {"heading": "People & Communities", "links": [{"label": "STEMEd+ People to Meet", "url": "https://stemedplus.github.io/stemed-collaborators/"}]},
        {"heading": "Library", "links": [{"label": "STEMEd+ Library", "url": "https://works.hcommons.org/"}]}]},
    {"label": "Build", "groups": [{"heading": "For You", "links": [{"label": "Create a STEMEd+ Site", "url": "https://stemedplus.github.io/stemed-start-here/build/"}]}]},
    {"label": "About", "url": "https://stemedplus.org/about/", "groups": [
        {"heading": "Policies", "links": [{"label": "Terms of Service", "url": "https://about.hcommons.org/terms-of-service/", "new_tab": True}]},
        {"heading": "Help", "links": [{"label": "FAQ", "url": "https://stemedplus.org/faq/"}]}]},
    {"label": "Join STEMEd+", "url": "https://stemedplus.org/join-stemed/"},
]}


class SyncFooterTest(unittest.TestCase):
    def test_rewrites_only_the_site_map(self):
        tmp = Path(tempfile.mkdtemp())
        builder = tmp / "builder.js"; shutil.copy(sf.BUILDER, builder)
        menu = tmp / "menu.json"; menu.write_text(json.dumps(MENU))
        self.assertEqual(sf.main([str(menu), "--builder", str(builder), "--check"]), 1)
        self.assertEqual(sf.main([str(menu), "--builder", str(builder)]), 0)
        self.assertEqual(sf.main([str(menu), "--builder", str(builder), "--check"]), 0)
        footer = json.loads(sf.CONST.search(builder.read_text()).group(2))
        self.assertIn("This site is part of", footer)                       # the credit line is kept
        self.assertIn('"label": "STEMEd+ People to Meet"', footer)
        self.assertIn('"label": "Join STEMEd+"', footer)                     # top-level links go under the logo
        self.assertIn(">People &amp; Communities</p>", footer)               # group headings when a menu has several
        self.assertNotIn(">For You</p>", footer)                             # but not for a single group
        self.assertIn('"opensInNewTab": true', footer)
        self.assertEqual(footer.count("<!-- wp:column -->"), 4)              # logo column, Find, Build, About
        self.assertEqual(footer.count("<!-- wp:navigation-link"), 7)
        menu_copy = json.loads(sf.MENU_CONST.search(builder.read_text()).group(2))
        self.assertEqual(menu_copy, {"items": MENU["items"]})                    # the header menu follows too

    def test_matches_the_theme_menu_when_it_is_next_door(self):
        theme = ROOT.parent / "stemedplus-theme" / "menu.json"
        if not theme.exists():
            self.skipTest("stemedplus-theme isn't checked out next to this repository")
        self.assertEqual(sf.main([str(theme), "--check"]), 0, "run scripts/sync_footer.py with the theme's menu.json")


if __name__ == "__main__":
    unittest.main()
