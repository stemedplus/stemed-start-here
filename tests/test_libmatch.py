"""Run the Profile Helper's Library matching check, if Node is installed."""
import shutil
import subprocess
import unittest
from pathlib import Path

CHECK = Path(__file__).with_name("libmatch_check.cjs")


@unittest.skipUnless(shutil.which("node"), "Node is not installed")
class LibMatchTest(unittest.TestCase):
    def test_matches(self):
        run = subprocess.run(["node", str(CHECK)], capture_output=True, text=True)
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)


if __name__ == "__main__":
    unittest.main()
