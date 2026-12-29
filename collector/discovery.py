"""Candidate discovery via GitHub Search.

Results are candidates only: they are written to the pending queue and must
be approved (`review approve`) and published (`publish`) by a human.
"""
from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

import yaml

from .github_api import GitHubClient
from .models import Project
from .processor import dedupe, project_from_github
from .storage import CONFIG_DIR, CollectorError

log = logging.getLogger(__name__)


def load_queries(path: Path = CONFIG_DIR / "queries.yaml") -> list[dict[str, Any]]:
    if not path.exists():
        raise CollectorError(f"queries config not found: {path}")
    data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    queries = data.get("queries") or []
    if not queries:
        raise CollectorError(f"no queries defined in {path}")
    return queries


def load_seeds(path: Path = CONFIG_DIR / "seeds.yaml") -> list[dict[str, Any]]:
    if not path.exists():
        raise CollectorError(f"seeds config not found: {path}")
    data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    seeds = data.get("seeds") or []
    for seed in seeds:
        if not isinstance(seed, dict) or "/" not in str(seed.get("full_name", "")):
            raise CollectorError(f"invalid seed entry in {path}: {seed!r}")
    return seeds


async def discover_candidates(client: GitHubClient,
                              known_full_names: set[str],
                              taken_slugs: set[str],
                              queries: list[dict[str, Any]] | None = None) -> list[Project]:
    """Search GitHub and return new candidates not already known."""
    queries = queries if queries is not None else load_queries()
    candidates: list[Project] = []
    seen = {n.lower() for n in known_full_names}
    for entry in queries:
        query = entry["query"]
        max_results = int(entry.get("max_results", 50))
        log.info("discovery search: %s", query)
        try:
            results = await client.search_repositories(query, max_results=max_results)
        except CollectorError as exc:
            # One failing query must not lose the candidates already found.
            log.error("discovery query failed (%s): %s", query, exc)
            continue
        for payload in results:
            full_name = payload.get("full_name", "")
            if not full_name or full_name.lower() in seen:
                continue
            if payload.get("fork") or payload.get("archived"):
                continue
            seen.add(full_name.lower())
            project = project_from_github(
                payload, taken_slugs=taken_slugs,
                review_status="pending", data_source="github-search")
            taken_slugs.add(project.slug)
            candidates.append(project)
    return dedupe(candidates)
