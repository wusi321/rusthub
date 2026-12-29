import unittest
from datetime import date

from collector.history import compute_trends, growth, make_snapshot
from collector.models import HistoryEntry, HistorySnapshot
from collector.tests.test_models import make_project


def snap(day: str, stars: int) -> HistorySnapshot:
    return HistorySnapshot(date=day, projects=[
        HistoryEntry(id="ripgrep", full_name="BurntSushi/ripgrep",
                     stars=stars, forks=10, open_issues=5)])


class TestGrowth(unittest.TestCase):
    def test_normal_growth_and_rate(self):
        self.assertEqual(growth(1100, 1000), {"growth": 100, "growth_rate": 10.0})

    def test_zero_base_rate_is_null_not_division_error(self):
        result = growth(50, 0)
        self.assertEqual(result["growth"], 50)
        self.assertIsNone(result["growth_rate"])

    def test_missing_history_is_null(self):
        self.assertEqual(growth(50, None), {"growth": None, "growth_rate": None})

    def test_negative_growth(self):
        self.assertEqual(growth(900, 1000)["growth"], -100)


class TestTrends(unittest.TestCase):
    def test_1d_7d_30d(self):
        snapshots = [snap("2026-11-29", 1000),   # 30d before latest
                     snap("2026-12-22", 1200),   # 7d before
                     snap("2026-12-28", 1250),   # 1d before
                     snap("2026-12-29", 1300)]   # latest
        trends = compute_trends(snapshots)
        row = trends["ripgrep"]
        self.assertEqual(row["stars"], 1300)
        self.assertEqual(row["growth_1d"]["growth"], 50)
        self.assertEqual(row["growth_7d"]["growth"], 100)
        self.assertEqual(row["growth_30d"]["growth"], 300)
        self.assertAlmostEqual(row["growth_30d"]["growth_rate"], 30.0)

    def test_single_snapshot_has_no_baseline(self):
        trends = compute_trends([snap("2026-12-29", 1300)])
        self.assertIsNone(trends["ripgrep"]["growth_7d"]["growth"])

    def test_empty_history(self):
        self.assertEqual(compute_trends([]), {})

    def test_make_snapshot_shape(self):
        snapshot = make_snapshot([make_project()], date(2026, 12, 29))
        dumped = snapshot.model_dump()
        self.assertEqual(dumped["date"], "2026-12-29")
        self.assertEqual(dumped["projects"][0]["full_name"], "BurntSushi/ripgrep")
        self.assertEqual(dumped["projects"][0]["stars"], 50000)


if __name__ == "__main__":
    unittest.main()
