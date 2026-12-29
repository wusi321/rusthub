"""Validate every JSON file under data/ against the contract.

Returns a list of human-readable problems (empty = valid). Missing data
directory/files produce clear messages, not tracebacks — e.g. running
`validate` before the first `seed`.
"""
from __future__ import annotations

from collections import Counter
from pathlib import Path

from pydantic import ValidationError

from .models import (Category, CollectionState, HistorySnapshot, Project,
                     Statistics)
from .processor import compute_statistics
from .storage import DataPaths, read_json


def _load_list(path: Path, model, errors: list[str], label: str) -> list:
    if not path.exists():
        errors.append(f"{label}: missing file {path} "
                      f"(run `python -m collector.main seed` first if data has not been generated yet)")
        return []
    try:
        raw = read_json(path, required=True)
    except Exception as exc:  # CollectorError with a clear message
        errors.append(f"{label}: {exc}")
        return []
    if not isinstance(raw, list):
        errors.append(f"{label}: expected a JSON array in {path}")
        return []
    items = []
    for i, entry in enumerate(raw):
        try:
            items.append(model.model_validate(entry))
        except ValidationError as exc:
            errors.append(f"{label}[{i}] ({entry.get('full_name', '?') if isinstance(entry, dict) else '?'}): {exc.errors()[0]['msg']} "
                          f"at {'.'.join(str(x) for x in exc.errors()[0]['loc'])}")
    return items


def validate_data(paths: DataPaths) -> list[str]:
    errors: list[str] = []
    if not paths.root.exists():
        return [f"data directory does not exist: {paths.root} "
                f"(run `python -m collector.main seed` to generate it)"]

    projects: list[Project] = _load_list(paths.projects, Project, errors, "projects")
    categories: list[Category] = _load_list(paths.categories, Category, errors, "categories")
    candidates: list[Project] = _load_list(paths.candidates, Project, errors, "pending/candidates")

    # Uniqueness within published data.
    for field in ("id", "slug", "full_name"):
        values = [getattr(p, field).lower() for p in projects]
        dupes = [v for v, n in Counter(values).items() if n > 1]
        if dupes:
            errors.append(f"projects: duplicate {field} value(s): {sorted(dupes)}")

    # Category references must resolve.
    category_ids = {c.id for c in categories}
    subcategory_ids = {s.id for c in categories for s in c.subcategories}
    if categories:
        for p in projects + candidates:
            for c in p.category:
                if c not in category_ids:
                    errors.append(f"project {p.id}: category {c!r} not in categories.json")
            for s in p.subcategory:
                if s not in subcategory_ids:
                    errors.append(f"project {p.id}: subcategory {s!r} not in categories.json")

    # Pending candidates must not already be published.
    published_names = {p.full_name.lower() for p in projects}
    for cand in candidates:
        if cand.full_name.lower() in published_names and cand.review_status != "rejected":
            errors.append(f"pending candidate {cand.id} ({cand.full_name}) is already published")

    # Statistics: schema + consistency with projects.
    if not paths.statistics.exists():
        errors.append(f"statistics: missing file {paths.statistics}")
    elif projects or not errors:
        try:
            stats = Statistics.model_validate(read_json(paths.statistics, required=True))
        except Exception as exc:
            errors.append(f"statistics: {exc}")
        else:
            expected = compute_statistics(projects)
            for field in ("total_projects", "total_stars", "total_forks",
                          "active_projects", "by_category", "by_type", "by_license"):
                actual, want = getattr(stats, field), getattr(expected, field)
                if actual != want:
                    errors.append(f"statistics.{field} = {actual!r} but projects imply {want!r}")
            # new_this_week depends on "now" at generation time; only check range.
            if not 0 <= stats.new_this_week <= stats.total_projects:
                errors.append(f"statistics.new_this_week out of range: {stats.new_this_week}")

    # Category counts.
    if categories and projects:
        counts: Counter[str] = Counter()
        for p in projects:
            counts.update(p.category)
        for c in categories:
            if c.project_count != counts.get(c.id, 0):
                errors.append(f"categories[{c.id}].project_count = {c.project_count} "
                              f"but projects imply {counts.get(c.id, 0)}")

    # History snapshots.
    if paths.history_dir.exists():
        for path in sorted(paths.history_dir.glob("*.json")):
            try:
                snap = HistorySnapshot.model_validate(read_json(path, required=True))
            except Exception as exc:
                errors.append(f"history/{path.name}: {exc}")
                continue
            if snap.date != path.stem:
                errors.append(f"history/{path.name}: date field {snap.date!r} != filename")
            ids = [e.id for e in snap.projects]
            if len(ids) != len(set(ids)):
                errors.append(f"history/{path.name}: duplicate project ids")

    # Collection state metadata.
    if not paths.collection_state.exists():
        errors.append(f"metadata: missing file {paths.collection_state}")
    else:
        try:
            CollectionState.model_validate(read_json(paths.collection_state, required=True))
        except Exception as exc:
            errors.append(f"metadata/collection_state: {exc}")

    return errors
