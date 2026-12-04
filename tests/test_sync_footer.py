"""The Site Builder footer's site map follows the shared STEMEd+ menu (scripts/sync_footer.py)."""
import importlib.util
import json
import shutil
import subprocess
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


@unittest.skipUnless(shutil.which("node"), "Node is not installed")
class LiveMenuTest(unittest.TestCase):
    """builder.js rebuilds the header and footer from the live menu in people's browsers: its copy of the site map
    and its fingerprint must match this script's, or sites would be stamped and listed wrongly."""

    def node(self, script: str) -> str:
        run = subprocess.run(["node", "-e", script], capture_output=True, text=True, cwd=ROOT)
        self.assertEqual(run.returncode, 0, run.stderr)
        return run.stdout

    def test_browser_footer_matches_python(self):
        menu = dict(MENU, items=MENU["items"] + [{"label": "Ünïcode & <more>", "groups": [{"heading": "Ä", "links": [
            {"label": "Café “quoted”", "url": "https://example.org/a?b=1&c=2"}]}]}])
        out = json.loads(self.node(
            "const B=require('./site/build/builder.js');const m=" + json.dumps(menu) + ";"
            "if(!B.useMenu(m))process.exit(3);process.stdout.write(JSON.stringify({f:B.commonsFooter(),v:B.menuVersion()}))"))
        src = sf.BUILDER.read_text(encoding="utf-8")
        footer = json.loads(sf.CONST.search(src).group(2))
        version = sf.menu_version(menu["items"])
        self.assertEqual(out["v"], version, "same fingerprint in the browser and in Python")
        expected = sf.updated_footer(footer, menu)
        cls = "stemedplus-menu-" + version
        self.assertEqual(out["f"].replace('"className":"%s",' % cls, "").replace("wp-block-group %s " % cls, "wp-block-group "),
                         expected, "the browser builds the same site map as sync_footer.py")

    def test_built_in_fingerprint_matches_python(self):
        src = sf.BUILDER.read_text(encoding="utf-8")
        items = json.loads(sf.MENU_CONST.search(src).group(2))["items"]
        self.assertEqual(self.node("process.stdout.write(require('./site/build/builder.js').menuVersion())"), sf.menu_version(items))
