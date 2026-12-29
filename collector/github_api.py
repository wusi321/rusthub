"""Async GitHub REST client.

- Token comes only from the GITHUB_TOKEN environment variable.
- Rate-limit headers (X-RateLimit-*) are tracked; 403/429 responses are
  retried with bounded exponential backoff (never an infinite loop).
- ETag file cache under collector/.cache (gitignored): conditional requests
  that return 304 reuse the cached body and do not burn rate-limit quota.
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import os
import time
from pathlib import Path
from typing import Any, Optional

import httpx

from .storage import CACHE_DIR, CollectorError

log = logging.getLogger(__name__)

API_BASE = "https://api.github.com"
MAX_RETRIES = 4          # hard cap: 1 initial attempt + up to 4 retries
BACKOFF_BASE_SECONDS = 2.0
BACKOFF_CAP_SECONDS = 120.0


class GitHubAPIError(CollectorError):
    def __init__(self, message: str, status: Optional[int] = None):
        super().__init__(message)
        self.status = status


class RateLimitInfo:
    def __init__(self) -> None:
        self.limit: Optional[int] = None
        self.remaining: Optional[int] = None
        self.reset: Optional[int] = None  # epoch seconds

    def update(self, headers: httpx.Headers) -> None:
        def _int(name: str) -> Optional[int]:
            try:
                return int(headers[name]) if name in headers else None
            except ValueError:
                return None
        self.limit = _int("x-ratelimit-limit") or self.limit
        remaining = _int("x-ratelimit-remaining")
        if remaining is not None:
            self.remaining = remaining
        self.reset = _int("x-ratelimit-reset") or self.reset
        if self.remaining is not None and self.remaining < 10:
            log.warning("GitHub rate limit nearly exhausted: %s/%s remaining, resets at %s",
                        self.remaining, self.limit, self.reset)


class GitHubClient:
    def __init__(self, token: Optional[str] = None, *,
                 cache_dir: Path = CACHE_DIR,
                 transport: Optional[httpx.AsyncBaseTransport] = None,
                 max_retries: int = MAX_RETRIES) -> None:
        # Token: explicit arg (tests) or environment only. Never from files.
        self._token = token if token is not None else os.environ.get("GITHUB_TOKEN")
        self.cache_dir = cache_dir
        self.max_retries = max_retries
        self.rate_limit = RateLimitInfo()
        headers = {
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "RustRadar-Collector",
        }
        if self._token:
            headers["Authorization"] = f"Bearer {self._token}"
        else:
            log.warning("GITHUB_TOKEN not set; using unauthenticated GitHub API "
                        "(60 requests/hour). Set GITHUB_TOKEN for real runs.")
        self._client = httpx.AsyncClient(base_url=API_BASE, headers=headers,
                                         timeout=30.0, transport=transport,
                                         follow_redirects=True)

    async def __aenter__(self) -> "GitHubClient":
        return self

    async def __aexit__(self, *exc: Any) -> None:
        await self.aclose()

    async def aclose(self) -> None:
        await self._client.aclose()

    # -- ETag cache -------------------------------------------------------
    def _cache_path(self, url: str) -> Path:
        digest = hashlib.sha256(url.encode()).hexdigest()
        return self.cache_dir / f"{digest}.json"

    def _cache_read(self, url: str) -> Optional[dict[str, Any]]:
        path = self._cache_path(url)
        if not path.exists():
            return None
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            return None

    def _cache_write(self, url: str, etag: Optional[str], body: Any) -> None:
        if not etag:
            return
        try:
            self.cache_dir.mkdir(parents=True, exist_ok=True)
            self._cache_path(url).write_text(
                json.dumps({"etag": etag, "body": body}), encoding="utf-8")
        except OSError as exc:  # cache is best-effort, never fatal
            log.debug("cache write failed for %s: %s", url, exc)

    # -- core request with bounded retry ----------------------------------
    async def _get(self, path: str, params: Optional[dict[str, Any]] = None,
                   *, allow_404: bool = False) -> Optional[Any]:
        url_key = path + ("?" + "&".join(f"{k}={v}" for k, v in sorted((params or {}).items())) if params else "")
        cached = self._cache_read(url_key)
        headers = {"If-None-Match": cached["etag"]} if cached and cached.get("etag") else {}

        attempt = 0
        while True:
            try:
                response = await self._client.get(path, params=params, headers=headers)
            except httpx.TransportError as exc:
                if attempt >= self.max_retries:
                    raise GitHubAPIError(f"network error fetching {path}: {exc}") from exc
                await self._sleep_backoff(attempt, None)
                attempt += 1
                continue

            self.rate_limit.update(response.headers)

            if response.status_code == 304 and cached is not None:
                return cached["body"]
            if response.status_code == 404 and allow_404:
                return None
            if response.status_code in (403, 429):
                # Secondary/primary rate limit or abuse detection.
                if attempt >= self.max_retries:
                    raise GitHubAPIError(
                        f"GitHub rate limit / forbidden for {path} after "
                        f"{attempt + 1} attempts (HTTP {response.status_code}); "
                        f"remaining={self.rate_limit.remaining}, "
                        f"reset={self.rate_limit.reset}. Aborting this request.",
                        status=response.status_code)
                await self._sleep_backoff(attempt, response)
                attempt += 1
                continue
            if response.status_code >= 500:
                if attempt >= self.max_retries:
                    raise GitHubAPIError(f"GitHub HTTP {response.status_code} for {path} "
                                         f"after {attempt + 1} attempts",
                                         status=response.status_code)
                await self._sleep_backoff(attempt, response)
                attempt += 1
                continue
            if response.status_code != 200:
                raise GitHubAPIError(
                    f"GitHub HTTP {response.status_code} for {path}: "
                    f"{response.text[:200]}", status=response.status_code)

            body = response.json()
            self._cache_write(url_key, response.headers.get("etag"), body)
            return body

    async def _sleep_backoff(self, attempt: int, response: Optional[httpx.Response]) -> None:
        delay = min(BACKOFF_BASE_SECONDS * (2 ** attempt), BACKOFF_CAP_SECONDS)
        if response is not None:
            retry_after = response.headers.get("retry-after")
            if retry_after and retry_after.isdigit():
                delay = min(float(retry_after), BACKOFF_CAP_SECONDS)
            elif self.rate_limit.remaining == 0 and self.rate_limit.reset:
                wait = self.rate_limit.reset - int(time.time())
                if 0 < wait <= BACKOFF_CAP_SECONDS:
                    delay = float(wait)
        log.warning("backing off %.1fs before retry (attempt %d)", delay, attempt + 1)
        await asyncio.sleep(delay)

    # -- endpoints ---------------------------------------------------------
    async def search_repositories(self, query: str, *, per_page: int = 50,
                                  max_results: int = 100) -> list[dict[str, Any]]:
        items: list[dict[str, Any]] = []
        page = 1
        while len(items) < max_results:
            data = await self._get("/search/repositories", {
                "q": query, "sort": "stars", "order": "desc",
                "per_page": min(per_page, 100), "page": page,
            })
            batch = (data or {}).get("items") or []
            items.extend(batch)
            if len(batch) < min(per_page, 100):
                break
            page += 1
        return items[:max_results]

    async def get_repository(self, full_name: str) -> dict[str, Any]:
        data = await self._get(f"/repos/{full_name}")
        assert isinstance(data, dict)
        return data

    async def get_latest_release(self, full_name: str) -> Optional[dict[str, Any]]:
        """None when the repo has no releases (404 is expected, not an error)."""
        return await self._get(f"/repos/{full_name}/releases/latest", allow_404=True)

    async def get_topics(self, full_name: str) -> list[str]:
        data = await self._get(f"/repos/{full_name}/topics", allow_404=True)
        return list((data or {}).get("names") or [])
