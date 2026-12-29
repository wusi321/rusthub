#!/usr/bin/env python3
"""Standalone consistency check: statistics.json / categories.json vs
projects.json. No collector imports — runs with a bare Python 3.11+.

Usage: python3 scripts/check_data_consistency.py [--data-dir data]
Exit code 0 = consistent, 1 = problems found (printed to stderr).
`python -m collector.main validate` runs this logic plus full schema checks.
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path


def load(path: Path, problems: list[str]):
    if not path.exists():
        problems.append(f"missing file: {path}")
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        problems.append(f"invalid JSON in {path}: {exc}")
        return None


def check(data_dir: Path) -> list[str]:
    problems: list[str] = []
    projects = load(data_dir / "published" / "projects.json", problems)
    stats = load(data_dir / "published" / "statistics.json", problems)
    categories = load(data_dir / "published" / "categories.json", problems)
    if projects is None:
        return problems
    if not isinstance(projects, list):
        return problems + ["projects.json must be a JSON array"]

    by_category: Counter = Counter()
    for p in projects:
        by_category.update(p.get("category") or [])
    expected = {
        "total_projects": len(projects),
        "total_stars": sum(p.get("stars") or 0 for p in projects),
        "total_forks": sum(p.get("forks") or 0 for p in projects),
        "active_projects": sum(1 for p in projects if p.get("status") == "active"),
        "by_category": dict(sorted(by_category.items())),
        "by_type": dict(sorted(Counter(p.get("project_type") for p in projects).items())),
        "by_license": dict(sorted(Counter(p.get("license") or "unknown"
                                          for p in projects).items())),
    }
    if isinstance(stats, dict):
        for field, want in expected.items():
            if stats.get(field) != want:
                problems.append(f"statistics.{field} = {stats.get(field)!r}, "
                                f"projects imply {want!r}")
    if isinstance(categories, list):
        for cat in categories:
            want = by_category.get(cat.get("id"), 0)
            if cat.get("project_count", 0) != want:
                problems.append(f"categories[{cat.get('id')}].project_count = "
                                f"{cat.get('project_count')!r}, projects imply {want}")
    ids = [p.get("id") for p in projects]
    dupes = [i for i, n in Counter(ids).items() if n > 1]
    if dupes:
        problems.append(f"duplicate project id(s): {sorted(dupes)}")
    return problems


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path,
                        default=Path(__file__).resolve().parent.parent / "data")
    args = parser.parse_args()
    problems = check(args.data_dir)
    if problems:
        print(f"Data consistency check FAILED ({len(problems)} problem(s)):", file=sys.stderr)
        for p in problems:
            print(f"  - {p}", file=sys.stderr)
        return 1
    print(f"Data consistency OK under {args.data_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
