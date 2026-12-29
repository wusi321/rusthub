"""Daily star/fork/issue snapshots and trend computation.

Snapshot file: data/history/stars/YYYY-MM-DD.json
    {"date": "2026-12-29", "projects": [{"id", "full_name", "stars",
                                          "forks", "open_issues"}, ...]}
"""
from __future__ import annotations

from datetime import date, timedelta
from pathlib import Path
from typing import Iterable, Optional

from .models import HistoryEntry, HistorySnapshot, Project
from .storage import DataPaths, atomic_write_json, read_json


def make_snapshot(projects: Iterable[Project], on: date) -> HistorySnapshot:
    entries = [
        HistoryEntry(id=p.id, full_name=p.full_name, stars=p.stars,
                     forks=p.forks, open_issues=p.open_issues)
        for p in sorted(projects, key=lambda p: p.id)
    ]
    return HistorySnapshot(date=on.isoformat(), projects=entries)


def write_snapshot(paths: DataPaths, projects: Iterable[Project], on: date) -> Path:
    snapshot = make_snapshot(projects, on)
    path = paths.history_file(snapshot.date)
    atomic_write_json(path, snapshot.model_dump())
    return path


def load_snapshots(paths: DataPaths) -> list[HistorySnapshot]:
    """All snapshots, oldest first. Malformed files raise via pydantic."""
    snapshots: list[HistorySnapshot] = []
    if not paths.history_dir.exists():
        return snapshots
    for path in sorted(paths.history_dir.glob("*.json")):
        snapshots.append(HistorySnapshot.model_validate(read_json(path, required=True)))
    return sorted(snapshots, key=lambda s: s.date)


def growth(current: int, historical: Optional[int]) -> dict:
    """Growth vs a historical value. Rate is None when the base is 0/unknown
    (never divide by zero, never fabricate a percentage)."""
    if historical is None:
        return {"growth": None, "growth_rate": None}
    delta = current - historical
    rate = None if historical == 0 else round(delta / historical * 100, 2)
    return {"growth": delta, "growth_rate": rate}


def _stars_on_or_before(snapshots: list[HistorySnapshot], project_id: str,
                        target: date) -> Optional[int]:
    best: Optional[int] = None
    for snap in snapshots:  # oldest first
        if date.fromisoformat(snap.date) > target:
            break
        for entry in snap.projects:
            if entry.id == project_id:
                best = entry.stars
    return best


def compute_trends(snapshots: list[HistorySnapshot]) -> dict[str, dict]:
    """Per-project 1d/7d/30d star growth based on the latest snapshot.

    Returns {project_id: {"stars": int, "growth_1d": {...}, ...}} where each
    growth dict is {"growth": int|None, "growth_rate": float|None}.
    """
    if not snapshots:
        return {}
    latest = snapshots[-1]
    latest_date = date.fromisoformat(latest.date)
    trends: dict[str, dict] = {}
    for entry in latest.projects:
        row: dict = {"stars": entry.stars}
        for days in (1, 7, 30):
            historical = _stars_on_or_before(
                snapshots[:-1], entry.id, latest_date - timedelta(days=days))
            # A snapshot exactly `days` old is the baseline; if the only
            # older data is the latest itself there is no baseline.
            row[f"growth_{days}d"] = growth(entry.stars, historical)
        trends[entry.id] = row
    return trends
