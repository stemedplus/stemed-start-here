"""Run the Add a Work helper check, if Node is installed."""
import shutil
import subprocess
import unittest
from pathlib import Path

CHECK = Path(__file__).with_name("add_work_check.cjs")


@unittest.skipUnless(shutil.which("node"), "Node is not installed")
class AddWorkTest(unittest.TestCase):
    def test_fields(self):
        run = subprocess.run(["node", str(CHECK)], capture_output=True, text=True)
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)


if __name__ == "__main__":
    unittest.main()
