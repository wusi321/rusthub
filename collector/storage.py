"""Filesystem layout + atomic JSON IO.

Writes go to a temp file in the same directory and are moved into place with
os.replace(), so a crash mid-write never leaves a truncated JSON file behind
and never destroys the previously published data.
"""
from __future__ import annotations

import json
import os
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

#: Package directory (collector/) and repository root, resolved from this
#: file so the CLI works from any CWD as long as it is run as a package.
PACKAGE_DIR = Path(__file__).resolve().parent
REPO_ROOT = PACKAGE_DIR.parent
CONFIG_DIR = PACKAGE_DIR / "config"
CACHE_DIR = PACKAGE_DIR / ".cache"


class CollectorError(Exception):
    """User-facing error: printed without a traceback by the CLI."""


@dataclass(frozen=True)
class DataPaths:
    root: Path

    @classmethod
    def default(cls) -> "DataPaths":
        return cls(REPO_ROOT / "data")

    @property
    def published_dir(self) -> Path:
        return self.root / "published"

    @property
    def projects(self) -> Path:
        return self.published_dir / "projects.json"

    @property
    def categories(self) -> Path:
        return self.published_dir / "categories.json"

    @property
    def statistics(self) -> Path:
        return self.published_dir / "statistics.json"

    @property
    def candidates(self) -> Path:
        return self.root / "pending" / "candidates.json"

    @property
    def history_dir(self) -> Path:
        return self.root / "history" / "stars"

    def history_file(self, date: str) -> Path:
        return self.history_dir / f"{date}.json"

    @property
    def collection_state(self) -> Path:
        return self.root / "metadata" / "collection_state.json"

    def ensure_dirs(self) -> None:
        for d in (self.published_dir, self.candidates.parent,
                  self.history_dir, self.collection_state.parent):
            d.mkdir(parents=True, exist_ok=True)


def atomic_write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=str(path.parent), prefix=path.name + ".", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)
            fh.write("\n")
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def read_json(path: Path, default: Any = None, *, required: bool = False) -> Any:
    if not path.exists():
        if required:
            raise CollectorError(f"missing required data file: {path}")
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise CollectorError(f"invalid JSON in {path}: {exc}") from exc
