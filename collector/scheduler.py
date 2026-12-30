"""Orchestration: seed / discover / update runs.

Failure policy: a single project's fetch failure keeps its previous data
and is recorded in metadata/collection_state.json; it never aborts the run
or truncates published data. Writes are atomic (see storage.py).
"""
from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional

from . import history as history_mod
from .discovery import discover_candidates, load_seeds
from .github_api import GitHubClient
from .models import Project
from .processor import MANUAL_FIELDS, merge_github_update, project_from_github
from .publisher import (load_candidates, load_projects, load_state,
                        save_state, write_candidates, write_published)
from .storage import CollectorError, DataPaths

log = logging.getLogger(__name__)

CONCURRENCY = 5  # bounded parallelism: friendly to GitHub secondary limits


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(dt: datetime) -> str:
    return dt.isoformat().replace("+00:00", "Z")


async def _fetch_project(client: GitHubClient, full_name: str,
                         semaphore: asyncio.Semaphore, **kwargs) -> Project:
    async with semaphore:
        payload = await client.get_repository(full_name)
        # Topics are included in the repo payload; only call the topics
        # endpoint when the payload has none.
        if not payload.get("topics"):
            try:
                payload["topics"] = await client.get_topics(full_name)
            except CollectorError:
                payload["topics"] = []
        try:
            release = await client.get_latest_release(full_name)
        except CollectorError as exc:
            log.warning("latest release fetch failed for %s: %s", full_name, exc)
            release = None
    return project_from_github(payload, release, **kwargs)


async def run_seed(paths: DataPaths, client: Optional[GitHubClient] = None,
                   only_new: bool = False) -> tuple[int, list[str]]:
    """Fetch the seed list and (re)build published data incrementally.

    Existing projects keep their manually maintained fields; new seeds are
    added as verified/approved. With only_new, seeds already published are
    kept as-is without refetching (saves unauthenticated API quota when
    appending a few seeds). Returns (project_count, errors).
    """
    seeds = load_seeds()
    existing = {p.full_name.lower(): p for p in load_projects(paths)}
    if only_new:
        # Apply per-seed manual overrides to already-published projects
        # without refetching them.
        for seed in seeds:
            old = existing.get(seed["full_name"].lower())
            if old:
                for field in MANUAL_FIELDS:
                    if field in seed:
                        setattr(old, field, seed[field])
        seeds = [s for s in seeds if s["full_name"].lower() not in existing]
    taken_slugs = {p.slug for p in existing.values()}
    now = _now()
    errors: list[str] = []
    semaphore = asyncio.Semaphore(CONCURRENCY)
    own_client = client is None
    client = client or GitHubClient()
    try:
        async def fetch(seed: dict) -> Optional[Project]:
            full_name = seed["full_name"]
            try:
                fresh = await _fetch_project(
                    client, full_name, semaphore, taken_slugs=set(taken_slugs),
                    review_status="approved", verified=True,
                    data_source="github", added_at=_iso(now))
            except CollectorError as exc:
                errors.append(f"seed {full_name}: {exc}")
                log.error("seed fetch failed for %s: %s", full_name, exc)
                return existing.get(full_name.lower())  # keep old data if any
            old = existing.get(full_name.lower())
            project = merge_github_update(old, fresh) if old else fresh
            if old:  # merge keeps manual fields; identity comes from old
                project.verified = True
                project.review_status = "approved"
            # Optional per-seed manual overrides from seeds.yaml.
            for field in MANUAL_FIELDS:
                if field in seed:
                    setattr(project, field, seed[field])
            return project

        results = await asyncio.gather(*(fetch(s) for s in seeds))
    finally:
        if own_client:
            await client.aclose()

    projects = [p for p in results if p is not None]
    if not projects and not (only_new and existing):
        raise CollectorError(
            "seed fetched no projects (check network / GITHUB_TOKEN); "
            "existing data left untouched. Errors: " + "; ".join(errors[:5]))
    # Keep previously published projects that are not in the seed list.
    seeded = {p.full_name.lower() for p in projects}
    projects.extend(p for name, p in existing.items() if name not in seeded)

    write_published(paths, projects, now)
    if not paths.candidates.exists():
        write_candidates(paths, [])
    history_mod.write_snapshot(paths, projects, now.date())
    state = load_state(paths)
    state.last_seed_at = _iso(now)
    state.last_errors = errors
    save_state(paths, state)
    return len(projects), errors


async def run_update(paths: DataPaths, client: Optional[GitHubClient] = None) -> tuple[int, list[str]]:
    """Refresh GitHub fields of published projects + today's snapshot +
    statistics/category counts. Manual fields are preserved."""
    projects = load_projects(paths)
    if not projects:
        raise CollectorError(
            f"no published projects at {paths.projects}; run `seed` first")
    now = _now()
    errors: list[str] = []
    semaphore = asyncio.Semaphore(CONCURRENCY)
    own_client = client is None
    client = client or GitHubClient()
    try:
        async def refresh(old: Project) -> Project:
            try:
                fresh = await _fetch_project(client, old.full_name, semaphore)
            except CollectorError as exc:
                errors.append(f"update {old.full_name}: {exc}")
                log.error("update failed for %s (keeping old data): %s",
                          old.full_name, exc)
                return old
            return merge_github_update(old, fresh)

        updated = list(await asyncio.gather(*(refresh(p) for p in projects)))
    finally:
        if own_client:
            await client.aclose()

    write_published(paths, updated, now)
    history_mod.write_snapshot(paths, updated, now.date())
    state = load_state(paths)
    state.last_update_at = _iso(now)
    state.last_errors = errors
    save_state(paths, state)
    return len(updated), errors


async def run_discover(paths: DataPaths, client: Optional[GitHubClient] = None) -> int:
    """Search for new candidates and append them to the pending queue."""
    projects = load_projects(paths)
    candidates = load_candidates(paths)
    known = {p.full_name for p in projects} | {c.full_name for c in candidates}
    taken_slugs = {p.slug for p in projects} | {c.slug for c in candidates}
    own_client = client is None
    client = client or GitHubClient()
    try:
        new = await discover_candidates(client, known, taken_slugs)
    finally:
        if own_client:
            await client.aclose()
    write_candidates(paths, candidates + new)
    state = load_state(paths)
    state.last_discover_at = _iso(_now())
    save_state(paths, state)
    return len(new)
