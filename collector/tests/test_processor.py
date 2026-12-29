import unittest
from datetime import datetime, timezone

from collector.processor import (compute_statistics, dedupe,
                                 merge_github_update, project_from_github,
                                 slugify, unique_slug)
from collector.tests.test_models import make_project

NOW = datetime(2026, 12, 29, tzinfo=timezone.utc)


def payload(**overrides):
    base = {
        "name": "ripgrep", "full_name": "BurntSushi/ripgrep",
        "description": "search tool", "homepage": "",
        "html_url": "https://github.com/BurntSushi/ripgrep",
        "language": "Rust", "stargazers_count": 60000, "forks_count": 3500,
        "open_issues_count": 90, "subscribers_count": 800,
        "license": {"spdx_id": "MIT"}, "topics": ["cli", "grep"],
        "created_at": "2016-09-01T00:00:00Z",
        "pushed_at": "2026-12-20T00:00:00Z",
        "updated_at": "2026-12-28T00:00:00Z", "archived": False,
    }
    base.update(overrides)
    return base


class TestProjectFromGithub(unittest.TestCase):
    def test_maps_fields(self):
        p = project_from_github(payload(), {"tag_name": "14.1.0",
                                            "published_at": "2026-01-01T00:00:00Z",
                                            "html_url": "https://example.com/r"},
                                now=NOW)
        self.assertEqual(p.id, "ripgrep")
        self.assertEqual(p.stars, 60000)
        self.assertEqual(p.watchers, 800)
        self.assertEqual(p.license, "MIT")
        self.assertEqual(p.latest_release.tag_name, "14.1.0")
        self.assertEqual(p.status, "active")
        self.assertIn("terminal-cli", p.category)
        self.assertEqual(p.replaces, ["grep"])

    def test_noassert_license_becomes_null(self):
        p = project_from_github(payload(license={"spdx_id": "NOASSERTION"}), now=NOW)
        self.assertIsNone(p.license)

    def test_archived_status(self):
        p = project_from_github(payload(archived=True), now=NOW)
        self.assertEqual(p.status, "archived")

    def test_slug_collision(self):
        p = project_from_github(payload(), taken_slugs={"ripgrep"}, now=NOW)
        self.assertEqual(p.slug, "ripgrep-2")
        self.assertEqual(unique_slug("x", {"x", "x-2"}), "x-3")
        self.assertEqual(slugify("Owner/My Repo"), "my-repo")


class TestMergePreservesManualFields(unittest.TestCase):
    def test_manual_fields_survive_update(self):
        existing = make_project(
            category=["developer-tools"], subcategory=["editors"],
            project_type="rewrite", rust_usage="mixed", replaces=["custom"],
            platforms=["linux"], verified=True,
            added_at="2026-01-01T00:00:00Z", stars=1)
        fresh = project_from_github(payload(), now=NOW)
        merged = merge_github_update(existing, fresh)
        # GitHub-owned fields refreshed:
        self.assertEqual(merged.stars, 60000)
        self.assertEqual(merged.description, "search tool")
        # Manual fields preserved:
        self.assertEqual(merged.category, ["developer-tools"])
        self.assertEqual(merged.subcategory, ["editors"])
        self.assertEqual(merged.project_type, "rewrite")
        self.assertEqual(merged.rust_usage, "mixed")
        self.assertEqual(merged.replaces, ["custom"])
        self.assertEqual(merged.platforms, ["linux"])
        self.assertTrue(merged.verified)
        self.assertEqual(merged.added_at, "2026-01-01T00:00:00Z")
        self.assertEqual(merged.review_status, "approved")


class TestDedupeAndStatistics(unittest.TestCase):
    def test_dedupe_case_insensitive_keeps_first(self):
        a = make_project(stars=10)
        b = make_project(stars=99)  # same full_name
        c = make_project(id="fd", slug="fd", name="fd", full_name="sharkdp/fd")
        result = dedupe([a, b, c])
        self.assertEqual([p.id for p in result], ["ripgrep", "fd"])
        self.assertEqual(result[0].stars, 10)

    def test_statistics(self):
        projects = [
            make_project(stars=100, forks=10, added_at="2026-12-28T00:00:00Z"),
            make_project(id="fd", slug="fd", name="fd", full_name="sharkdp/fd",
                         stars=50, forks=5, status="inactive", license=None,
                         category=["terminal-cli", "developer-tools"],
                         added_at="2026-01-01T00:00:00Z"),
        ]
        stats = compute_statistics(projects, NOW)
        self.assertEqual(stats.total_projects, 2)
        self.assertEqual(stats.total_stars, 150)
        self.assertEqual(stats.total_forks, 15)
        self.assertEqual(stats.active_projects, 1)
        self.assertEqual(stats.new_this_week, 1)
        self.assertEqual(stats.by_category, {"developer-tools": 1, "terminal-cli": 2})
        self.assertEqual(stats.by_license, {"MIT": 1, "unknown": 1})


if __name__ == "__main__":
    unittest.main()
