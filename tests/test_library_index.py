"""The STEMEd+ Library list for the Profile Helper (scripts/library_index.py)."""
import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("library_index", Path(__file__).resolve().parent.parent / "scripts" / "library_index.py")
li = importlib.util.module_from_spec(spec)
spec.loader.exec_module(li)


def hit(i, title, creators, doi="10.17613/x", kind="Article"):
    return {"id": i, "links": {"self_html": f"https://works.hcommons.org/records/{i}"}, "pids": {"doi": {"identifier": doi}},
            "metadata": {"title": title, "publication_date": "2024-05-01", "resource_type": {"title": {"en": kind}},
                         "creators": [{"person_or_org": c} for c in creators]}}


class LibraryIndexTest(unittest.TestCase):
    def test_keeps_people_and_short_fields(self):
        data = li.build([
            hit("a1", "  Drawing  to Assess ", [{"type": "personal", "family_name": "Libarkin", "given_name": "Julie"},
                                                 {"type": "organizational", "name": "STEMEd+ Commons"}]),
            hit("a1", "Duplicate", [{"type": "personal", "family_name": "X", "given_name": "Y"}]),
            hit("b2", "Name only", [{"type": "personal", "name": "Rivera, Alex"}]),
            hit("c3", "No people", [{"type": "organizational", "name": "A Lab"}]),
        ])
        self.assertEqual(data["count"], 2)
        first, second = data["works"]
        self.assertEqual(first["t"], "Drawing to Assess")
        self.assertEqual(first["a"], [["Libarkin", "Julie"]])
        self.assertEqual(first["y"], "2024")
        self.assertEqual(second["a"], [["Rivera", "Alex"]])

    def test_pages_until_total(self):
        pages = {1: {"hits": {"hits": [hit("a", "A", [{"family_name": "Q"}])], "total": 2}},
                 2: {"hits": {"hits": [hit("b", "B", [{"family_name": "Q"}])], "total": 2}}}
        got = li.records(lambda url: pages[int(url.split("page=")[1].split("&")[0])], "stemedplus", pause=0)
        self.assertEqual([h["id"] for h in got], ["a", "b"])


if __name__ == "__main__":
    unittest.main()
