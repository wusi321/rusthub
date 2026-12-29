"""Turn GitHub payloads into Projects; dedupe; merge; statistics.

Key invariant: manually maintained fields (MANUAL_FIELDS) are never
overwritten by an automatic GitHub refresh.
"""
from __future__ import annotations

import re
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Any, Iterable, Optional

from . import classifier
from .models import Category, Project, Statistics

#: Fields owned by human reviewers. Automatic updates must not touch them.
MANUAL_FIELDS = (
    "category", "subcategory", "project_type", "rust_usage",
    "replaces", "platforms", "verified", "added_at",
)

#: Fields refreshed from GitHub on every update.
GITHUB_FIELDS = (
    "name", "full_name", "description", "homepage", "github_url", "language",
    "stars", "forks", "open_issues", "watchers", "license", "topics",
    "created_at", "pushed_at", "updated_at", "latest_release", "status",
    "last_fetched_at",
)


def slugify(full_name: str) -> str:
    """Project id/slug from the repo name part of full_name."""
    repo = full_name.split("/")[-1].lower()
    slug = re.sub(r"[^a-z0-9._-]+", "-", repo).strip("-.")
    return slug or "project"


def unique_slug(base: str, taken: set[str]) -> str:
    if base not in taken:
        return base
    n = 2
    while f"{base}-{n}" in taken:
        n += 1
    return f"{base}-{n}"


def derive_status(pushed_at: Optional[str], archived: bool,
                  now: Optional[datetime] = None) -> str:
    if archived:
        return "archived"
    if not pushed_at:
        return "unknown"
    now = now or datetime.now(timezone.utc)
    try:
        pushed = datetime.fromisoformat(pushed_at.replace("Z", "+00:00"))
    except ValueError:
        return "unknown"
    age = now - pushed
    if age <= timedelta(days=180):
        return "active"
    if age <= timedelta(days=365):
        return "maintenance"
    return "inactive"


def project_from_github(payload: dict[str, Any],
                        latest_release: Optional[dict[str, Any]] = None,
                        *, taken_slugs: Optional[set[str]] = None,
                        review_status: str = "pending",
                        verified: bool = False,
                        data_source: str = "github",
                        added_at: Optional[str] = None,
                        now: Optional[datetime] = None) -> Project:
    """Build a Project from a GitHub REST repository payload."""
    now = now or datetime.now(timezone.utc)
    full_name = payload["full_name"]
    topics = list(payload.get("topics") or [])
    description = payload.get("description") or ""
    name = payload.get("name") or full_name.split("/")[-1]
    categories, subcategories = classifier.classify(name, description, topics, full_name)
    slug = unique_slug(slugify(full_name), taken_slugs or set())
    license_info = payload.get("license") or {}
    release = None
    if latest_release:
        release = {
            "tag_name": latest_release.get("tag_name", ""),
            "published_at": latest_release.get("published_at"),
            "html_url": latest_release.get("html_url"),
        }
    return Project(
        id=slug,
        slug=slug,
        name=name,
        full_name=full_name,
        description=description,
        homepage=payload.get("homepage") or None,
        github_url=payload.get("html_url") or f"https://github.com/{full_name}",
        language=payload.get("language"),
        category=categories,
        subcategory=subcategories,
        project_type=classifier.infer_project_type(full_name, description, topics),
        rust_usage=classifier.infer_rust_usage(payload.get("language"), topics),
        replaces=classifier.infer_replaces(full_name),
        stars=int(payload.get("stargazers_count") or 0),
        forks=int(payload.get("forks_count") or 0),
        open_issues=int(payload.get("open_issues_count") or 0),
        watchers=payload.get("subscribers_count", payload.get("watchers_count")),
        license=license_info.get("spdx_id") if license_info.get("spdx_id") not in (None, "NOASSERTION") else None,
        platforms=classifier.infer_platforms(topics),
        topics=topics,
        created_at=payload.get("created_at"),
        pushed_at=payload.get("pushed_at"),
        updated_at=payload.get("updated_at"),
        latest_release=release,
        status=derive_status(payload.get("pushed_at"), bool(payload.get("archived")), now),
        verified=verified,
        added_at=added_at,
        review_status=review_status,
        data_source=data_source,
        last_fetched_at=now.isoformat().replace("+00:00", "Z"),
    )


def merge_github_update(existing: Project, fresh: Project) -> Project:
    """Refresh GitHub-owned fields of `existing` from `fresh`, preserving
    every manually maintained field (and id/slug/review_status)."""
    data = existing.model_dump()
    fresh_data = fresh.model_dump()
    for field in GITHUB_FIELDS:
        data[field] = fresh_data[field]
    # Manual fields, identity and review state come from `existing` — they
    # are already in `data`, so simply never overwrite them.
    return Project.model_validate(data)


def dedupe(projects: Iterable[Project]) -> list[Project]:
    """Drop duplicates by full_name (case-insensitive), keeping the first."""
    seen: set[str] = set()
    out: list[Project] = []
    for project in projects:
        key = project.full_name.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(project)
    return out


def compute_statistics(projects: list[Project],
                       now: Optional[datetime] = None) -> Statistics:
    now = now or datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    new_this_week = 0
    for p in projects:
        if p.added_at:
            try:
                added = datetime.fromisoformat(p.added_at.replace("Z", "+00:00"))
                if added.tzinfo is None:
                    added = added.replace(tzinfo=timezone.utc)
                if added >= week_ago:
                    new_this_week += 1
            except ValueError:
                pass
    by_category: Counter[str] = Counter()
    for p in projects:
        by_category.update(p.category)
    return Statistics(
        generated_at=now.isoformat().replace("+00:00", "Z"),
        total_projects=len(projects),
        total_stars=sum(p.stars for p in projects),
        total_forks=sum(p.forks for p in projects),
        active_projects=sum(1 for p in projects if p.status == "active"),
        new_this_week=new_this_week,
        by_category=dict(sorted(by_category.items())),
        by_type=dict(sorted(Counter(p.project_type for p in projects).items())),
        by_license=dict(sorted(Counter(p.license or "unknown" for p in projects).items())),
    )


def apply_category_counts(categories: list[Category],
                          projects: list[Project]) -> list[Category]:
    counts: Counter[str] = Counter()
    for p in projects:
        counts.update(p.category)
    for category in categories:
        category.project_count = counts.get(category.id, 0)
    return categories
