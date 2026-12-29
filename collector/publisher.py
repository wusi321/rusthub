"""Reading/writing the published + pending datasets as a unit.

Every write is atomic (storage.atomic_write_json) and statistics/category
counts are recomputed from the project list being written, so the files can
never drift apart within a single publish/update/seed run.
"""
from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import yaml

from .models import Category, CollectionState, Project
from .processor import apply_category_counts, compute_statistics
from .storage import CONFIG_DIR, DataPaths, atomic_write_json, read_json


def load_projects(paths: DataPaths) -> list[Project]:
    raw = read_json(paths.projects, default=[]) or []
    return [Project.model_validate(p) for p in raw]


def load_candidates(paths: DataPaths) -> list[Project]:
    raw = read_json(paths.candidates, default=[]) or []
    return [Project.model_validate(p) for p in raw]


def load_category_definitions(path: Path = CONFIG_DIR / "categories.yaml") -> list[Category]:
    data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    return [Category.model_validate(c) for c in data.get("categories") or []]


def load_categories(paths: DataPaths) -> list[Category]:
    """Published categories if present, else the config definitions."""
    if paths.categories.exists():
        raw = read_json(paths.categories, default=[]) or []
        if raw:
            return [Category.model_validate(c) for c in raw]
    return load_category_definitions()


def load_state(paths: DataPaths) -> CollectionState:
    raw = read_json(paths.collection_state, default={}) or {}
    return CollectionState.model_validate(raw)


def save_state(paths: DataPaths, state: CollectionState) -> None:
    atomic_write_json(paths.collection_state, state.model_dump())


def write_published(paths: DataPaths, projects: list[Project],
                    now: Optional[datetime] = None) -> None:
    """Write projects + categories (with counts) + statistics together."""
    now = now or datetime.now(timezone.utc)
    projects = sorted(projects, key=lambda p: (-p.stars, p.id))
    paths.ensure_dirs()
    categories = apply_category_counts(load_categories(paths), projects)
    atomic_write_json(paths.projects, [p.model_dump() for p in projects])
    atomic_write_json(paths.categories, [c.model_dump() for c in categories])
    atomic_write_json(paths.statistics, compute_statistics(projects, now).model_dump())


def write_candidates(paths: DataPaths, candidates: list[Project]) -> None:
    paths.ensure_dirs()
    atomic_write_json(paths.candidates,
                      [c.model_dump() for c in sorted(candidates, key=lambda c: -c.stars)])


def publish_approved(paths: DataPaths) -> tuple[int, int]:
    """Merge approved candidates into published data.

    Returns (published_count, remaining_pending_count). Rejected candidates
    are dropped from the queue; pending/needs_review stay queued.
    """
    projects = load_projects(paths)
    candidates = load_candidates(paths)
    known = {p.full_name.lower() for p in projects}
    taken_slugs = {p.slug for p in projects}
    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")

    published = 0
    remaining: list[Project] = []
    for cand in candidates:
        if cand.review_status == "approved" and cand.full_name.lower() not in known:
            if cand.slug in taken_slugs:  # slug collision with published data
                from .processor import unique_slug
                cand.slug = cand.id = unique_slug(cand.slug, taken_slugs)
            cand.added_at = cand.added_at or now_iso
            projects.append(cand)
            known.add(cand.full_name.lower())
            taken_slugs.add(cand.slug)
            published += 1
        elif cand.review_status == "rejected":
            continue  # reviewed and dropped
        elif cand.review_status == "approved":
            continue  # already published; drop the duplicate queue entry
        else:
            remaining.append(cand)

    write_published(paths, projects)
    write_candidates(paths, remaining)
    state = load_state(paths)
    state.last_publish_at = now_iso
    save_state(paths, state)
    return published, len(remaining)
