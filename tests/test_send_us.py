"""Run the What to Send Us check, if Node is installed."""
import shutil
import subprocess
import unittest
from pathlib import Path

CHECK = Path(__file__).with_name("send_us_check.cjs")


@unittest.skipUnless(shutil.which("node"), "Node is not installed")
class SendUsTest(unittest.TestCase):
    def test_topics(self):
        run = subprocess.run(["node", str(CHECK)], capture_output=True, text=True)
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)


if __name__ == "__main__":
    unittest.main()
