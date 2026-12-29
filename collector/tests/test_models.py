import unittest

from pydantic import ValidationError

from collector.models import Category, HistorySnapshot, Project, Statistics


def make_project(**overrides):
    base = dict(
        id="ripgrep", slug="ripgrep", name="ripgrep",
        full_name="BurntSushi/ripgrep",
        description="A line-oriented search tool",
        github_url="https://github.com/BurntSushi/ripgrep",
        language="Rust", category=["terminal-cli"], subcategory=["text-processing"],
        project_type="alternative", rust_usage="pure-rust", replaces=["grep"],
        stars=50000, forks=3000, open_issues=100, license="MIT",
        platforms=["linux", "windows", "macos"], topics=["cli", "rust"],
        status="active", verified=True, review_status="approved",
        data_source="github",
    )
    base.update(overrides)
    return Project(**base)


class TestProjectModel(unittest.TestCase):
    def test_valid_project_defaults(self):
        p = make_project()
        self.assertEqual(p.watchers, None)
        self.assertEqual(p.latest_release, None)

    def test_negative_stars_rejected(self):
        with self.assertRaises(ValidationError):
            make_project(stars=-1)

    def test_bad_full_name_rejected(self):
        with self.assertRaises(ValidationError):
            make_project(full_name="ripgrep")

    def test_unknown_category_rejected(self):
        with self.assertRaises(ValidationError):
            make_project(category=["not-a-category"])

    def test_bad_enum_rejected(self):
        with self.assertRaises(ValidationError):
            make_project(project_type="clone")
        with self.assertRaises(ValidationError):
            make_project(review_status="maybe")

    def test_bad_slug_rejected(self):
        with self.assertRaises(ValidationError):
            make_project(slug="Rip Grep!")

    def test_null_description_becomes_empty(self):
        self.assertEqual(make_project(description=None).description, "")

    def test_round_trip(self):
        p = make_project(latest_release={"tag_name": "v1", "published_at": None,
                                         "html_url": "https://example.com"})
        self.assertEqual(Project.model_validate(p.model_dump()), p)


class TestOtherModels(unittest.TestCase):
    def test_category_requires_known_id_and_localized_text(self):
        cat = Category(id="terminal-cli", name={"en": "Terminal", "zh": "终端"},
                       description={"en": "CLI", "zh": "命令行"}, subcategories=[])
        self.assertEqual(cat.project_count, 0)
        with self.assertRaises(ValidationError):
            Category(id="nope", name={"en": "x", "zh": "x"},
                     description={"en": "x", "zh": "x"})

    def test_statistics_negative_rejected(self):
        with self.assertRaises(ValidationError):
            Statistics(generated_at="2026-12-29T00:00:00Z", total_projects=-1,
                       total_stars=0, total_forks=0, active_projects=0,
                       new_this_week=0)

    def test_history_date_format(self):
        snap = HistorySnapshot(date="2026-12-29", projects=[])
        self.assertEqual(snap.date, "2026-12-29")
        with self.assertRaises(ValidationError):
            HistorySnapshot(date="29/12/2026", projects=[])


if __name__ == "__main__":
    unittest.main()
