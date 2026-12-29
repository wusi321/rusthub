"""Pydantic data models — the single source of truth for the JSON contract.

Field names and enum values here are the contract shared with the frontend
(see docs/DATA_SCHEMA.md). Do not rename them casually.
"""
from __future__ import annotations

import re
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

ProjectType = Literal["rewrite", "alternative", "new", "port", "rust-core", "unknown"]
RustUsage = Literal["pure-rust", "rust-core", "mixed", "unknown"]
ProjectStatus = Literal["active", "maintenance", "inactive", "archived", "unknown"]
ReviewStatus = Literal["pending", "approved", "rejected", "needs_review"]

#: Top-level category ids (kept in sync with config/categories.yaml).
CATEGORY_IDS = (
    "system-os",
    "developer-tools",
    "terminal-cli",
    "networking",
    "database-storage",
    "desktop-gui",
    "web-backend",
    "ai-ml",
    "security",
    "embedded-iot",
)

_SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9._-]*$")


class LatestRelease(BaseModel):
    model_config = ConfigDict(extra="ignore")

    tag_name: str
    published_at: Optional[str] = None
    html_url: Optional[str] = None


class Project(BaseModel):
    """One tracked Rust project (published entry or pending candidate)."""

    model_config = ConfigDict(extra="ignore")

    id: str
    slug: str
    name: str
    full_name: str  # "owner/repo"
    description: str = ""
    homepage: Optional[str] = None
    github_url: str
    language: Optional[str] = None
    category: list[str] = Field(default_factory=list)
    subcategory: list[str] = Field(default_factory=list)
    project_type: ProjectType = "unknown"
    rust_usage: RustUsage = "unknown"
    replaces: list[str] = Field(default_factory=list)
    stars: int = Field(default=0, ge=0)
    forks: int = Field(default=0, ge=0)
    open_issues: int = Field(default=0, ge=0)
    watchers: Optional[int] = Field(default=None, ge=0)
    license: Optional[str] = None
    platforms: list[str] = Field(default_factory=list)
    topics: list[str] = Field(default_factory=list)
    created_at: Optional[str] = None
    pushed_at: Optional[str] = None
    updated_at: Optional[str] = None
    latest_release: Optional[LatestRelease] = None
    status: ProjectStatus = "unknown"
    verified: bool = False
    added_at: Optional[str] = None
    review_status: ReviewStatus = "pending"
    data_source: str = "github"
    last_fetched_at: Optional[str] = None

    @field_validator("id", "slug")
    @classmethod
    def _slug_like(cls, v: str) -> str:
        if not _SLUG_RE.match(v):
            raise ValueError(f"must be a lowercase slug, got {v!r}")
        return v

    @field_validator("full_name")
    @classmethod
    def _full_name(cls, v: str) -> str:
        parts = v.split("/")
        if len(parts) != 2 or not all(parts):
            raise ValueError(f"full_name must be 'owner/repo', got {v!r}")
        return v

    @field_validator("description", mode="before")
    @classmethod
    def _description(cls, v: Any) -> str:
        return "" if v is None else v

    @field_validator("category")
    @classmethod
    def _known_categories(cls, v: list[str]) -> list[str]:
        unknown = [c for c in v if c not in CATEGORY_IDS]
        if unknown:
            raise ValueError(f"unknown category id(s): {unknown}")
        return v


class LocalizedText(BaseModel):
    en: str
    zh: str


class Subcategory(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    name: LocalizedText
    description: LocalizedText


class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    name: LocalizedText
    description: LocalizedText
    subcategories: list[Subcategory] = Field(default_factory=list)
    #: Recomputed by the collector on seed/update/publish; 0 in config.
    project_count: int = Field(default=0, ge=0)

    @field_validator("id")
    @classmethod
    def _known_id(cls, v: str) -> str:
        if v not in CATEGORY_IDS:
            raise ValueError(f"unknown category id: {v!r}")
        return v


class Statistics(BaseModel):
    model_config = ConfigDict(extra="ignore")

    generated_at: str
    total_projects: int = Field(ge=0)
    total_stars: int = Field(ge=0)
    total_forks: int = Field(ge=0)
    active_projects: int = Field(ge=0)
    new_this_week: int = Field(ge=0)
    by_category: dict[str, int] = Field(default_factory=dict)
    by_type: dict[str, int] = Field(default_factory=dict)
    by_license: dict[str, int] = Field(default_factory=dict)


class HistoryEntry(BaseModel):
    id: str
    full_name: str
    stars: int = Field(ge=0)
    forks: int = Field(ge=0)
    open_issues: int = Field(ge=0)


class HistorySnapshot(BaseModel):
    """data/history/stars/YYYY-MM-DD.json"""

    date: str  # YYYY-MM-DD
    projects: list[HistoryEntry] = Field(default_factory=list)

    @field_validator("date")
    @classmethod
    def _date(cls, v: str) -> str:
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", v):
            raise ValueError(f"date must be YYYY-MM-DD, got {v!r}")
        return v


class CollectionState(BaseModel):
    """data/metadata/collection_state.json — free-form-ish bookkeeping."""

    model_config = ConfigDict(extra="allow")

    last_discover_at: Optional[str] = None
    last_update_at: Optional[str] = None
    last_publish_at: Optional[str] = None
    last_seed_at: Optional[str] = None
    last_errors: list[str] = Field(default_factory=list)
