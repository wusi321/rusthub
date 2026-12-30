import asyncio
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from collector import scheduler
from collector.publisher import load_projects, write_published
from collector.storage import DataPaths
from collector.tests.test_models import make_project
from collector.tests.test_processor import payload


class FakeClient:
    def __init__(self):
        self.fetched = []

    async def get_repository(self, full_name):
        self.fetched.append(full_name)
        name = full_name.split("/")[1]
        return payload(name=name, full_name=full_name,
                       html_url=f"https://github.com/{full_name}",
                       topics=["embedded", "no-std"])

    async def get_topics(self, full_name):
        return ["embedded"]

    async def get_latest_release(self, full_name):
        return None

    async def aclose(self):
        pass


class TestSeedOnlyNew(unittest.TestCase):
    def test_only_new_skips_published_and_applies_override(self):
        with tempfile.TemporaryDirectory() as tmp:
            paths = DataPaths(Path(tmp))
            existing = make_project()  # BurntSushi/ripgrep
            from datetime import datetime, timezone
            write_published(paths, [existing],
                            datetime(2026, 12, 30, tzinfo=timezone.utc))
            seeds = [
                {"full_name": "BurntSushi/ripgrep"},
                {"full_name": "embassy-rs/embassy",
                 "category": ["embedded-iot"], "subcategory": ["embedded"]},
            ]
            client = FakeClient()
            with patch.object(scheduler, "load_seeds", return_value=seeds):
                count, errors = asyncio.run(
                    scheduler.run_seed(paths, client=client, only_new=True))
            self.assertEqual(errors, [])
            self.assertEqual(count, 2)
            self.assertEqual(client.fetched, ["embassy-rs/embassy"])
            projects = {p.full_name: p for p in load_projects(paths)}
            self.assertEqual(projects["embassy-rs/embassy"].category,
                             ["embedded-iot"])
            self.assertEqual(projects["BurntSushi/ripgrep"].stars,
                             existing.stars)


if __name__ == "__main__":
    unittest.main()
