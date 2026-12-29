"""Rule-based classification from topics / description / name.

Auto-classification is only a suggestion: candidates still go through human
review, and manually maintained category fields are never overwritten by
later GitHub updates (see processor.MANUAL_FIELDS).
"""
from __future__ import annotations

import re

# (category, subcategory, keywords matched against topics+name+description)
# Order matters only for tie-breaking; scoring counts distinct keyword hits,
# with topic hits weighted double.
RULES: list[tuple[str, str, tuple[str, ...]]] = [
    ("system-os", "operating-systems", ("operating-system", "osdev", "kernel", "microkernel", "unikernel", "bootloader")),
    ("system-os", "virtualization", ("virtualization", "hypervisor", "microvm", "virtual-machine", "container-runtime", "wasm-runtime")),
    ("system-os", "file-systems", ("filesystem", "file-system", "fuse")),
    ("system-os", "system-services", ("init-system", "service-manager", "systemd", "daemon")),
    ("developer-tools", "compilers", ("compiler", "transpiler", "bundler", "minifier", "parser", "ast", "language-server", "lsp")),
    ("developer-tools", "linters-formatters", ("linter", "linting", "formatter", "static-analysis", "code-quality")),
    ("developer-tools", "package-managers", ("package-manager", "dependency-manager", "python-package")),
    ("developer-tools", "build-tools", ("build-tool", "build-system", "task-runner", "makefile", "ci", "automation")),
    ("developer-tools", "editors", ("text-editor", "code-editor", "editor", "ide")),
    ("developer-tools", "version-control", ("version-control", "git", "vcs")),
    ("terminal-cli", "shell", ("shell", "command-line", "nushell")),
    ("terminal-cli", "terminal-emulators", ("terminal-emulator", "terminal", "console")),
    ("terminal-cli", "file-management", ("file-manager", "ls-replacement", "find", "file-search", "directory", "disk-usage", "du")),
    ("terminal-cli", "text-processing", ("grep", "search-tool", "ripgrep", "cat", "pager", "diff", "syntax-highlighting")),
    ("terminal-cli", "system-monitoring", ("system-monitor", "process-viewer", "top", "htop", "monitoring", "benchmark", "benchmarking")),
    ("terminal-cli", "cli-utilities", ("cli", "command-line-tool", "prompt", "cd", "coreutils")),
    ("networking", "http", ("http", "http-client", "http-server", "reverse-proxy")),
    ("networking", "dns", ("dns",)),
    ("networking", "proxy", ("proxy", "vpn", "tunnel", "socks")),
    ("networking", "network-tools", ("networking", "network", "tcp", "udp", "packet", "sniffer")),
    ("database-storage", "databases", ("database", "sql", "sqlite", "key-value", "embedded-database", "distributed-database")),
    ("database-storage", "search-engines", ("search-engine", "full-text-search", "vector-search", "vector-database", "tantivy")),
    ("database-storage", "storage-engines", ("storage-engine", "storage", "object-storage")),
    ("database-storage", "data-processing", ("dataframe", "data-processing", "analytics", "etl", "arrow")),
    ("desktop-gui", "gui-frameworks", ("gui", "gui-framework", "desktop-app-framework", "tauri", "egui", "iced")),
    ("desktop-gui", "desktop-apps", ("desktop-application", "desktop-app", "window-manager", "compositor", "wayland")),
    ("web-backend", "web-frameworks", ("web-framework", "web", "backend", "rest-api", "graphql")),
    ("web-backend", "frontend-frameworks", ("frontend", "wasm", "webassembly", "ssr", "react-alternative")),
    ("web-backend", "async-runtime", ("async-runtime", "async", "tokio", "runtime")),
    ("web-backend", "serialization", ("serialization", "serde", "json", "deserialization")),
    ("ai-ml", "machine-learning", ("machine-learning", "deep-learning", "neural-network", "ml", "ai")),
    ("ai-ml", "inference", ("inference", "llm", "transformer", "onnx", "tensor")),
    ("security", "cryptography", ("cryptography", "encryption", "crypto", "tls", "ssl")),
    ("security", "security-tools", ("security", "authentication", "password", "vulnerability", "pentesting")),
    ("embedded-iot", "embedded", ("embedded", "embedded-hal", "no-std", "microcontroller", "firmware", "arm")),
    ("embedded-iot", "iot", ("iot", "robotics", "drone", "smart-home")),
]

# Well-known "replaces X" facts for seed projects; anything else stays empty
# until a human fills it in during review.
KNOWN_REPLACES: dict[str, list[str]] = {
    "burntsushi/ripgrep": ["grep"],
    "sharkdp/fd": ["find"],
    "sharkdp/bat": ["cat"],
    "eza-community/eza": ["ls"],
    "ajeetdsouza/zoxide": ["cd"],
    "clementtsang/bottom": ["top", "htop"],
    "dalance/procs": ["ps"],
    "bootandy/dust": ["du"],
    "uutils/coreutils": ["GNU coreutils"],
    "casey/just": ["make"],
    "sharkdp/hyperfine": ["time"],
    "astral-sh/ruff": ["flake8", "pylint"],
    "astral-sh/uv": ["pip", "virtualenv"],
    "biomejs/biome": ["eslint", "prettier"],
    "oxc-project/oxc": ["eslint", "babel"],
    "swc-project/swc": ["babel"],
    "web-infra-dev/rspack": ["webpack"],
    "redox-os/redox": [],
}

_PLATFORM_TOPICS = {
    "linux": "linux", "windows": "windows", "macos": "macos",
    "mac-os": "macos", "osx": "macos", "android": "android", "ios": "ios",
    "freebsd": "freebsd", "cross-platform": None,
}


def _tokens(name: str, description: str) -> set[str]:
    text = f"{name} {description}".lower()
    words = set(re.findall(r"[a-z0-9][a-z0-9-]*", text))
    return words


def classify(name: str, description: str = "", topics: list[str] | None = None,
             full_name: str = "") -> tuple[list[str], list[str]]:
    """Return (categories, subcategories), best first, at most 2 categories."""
    topics_l = [t.lower() for t in (topics or [])]
    words = _tokens(name, description or "")
    scores: dict[tuple[str, str], int] = {}
    for category, subcategory, keywords in RULES:
        score = 0
        for kw in keywords:
            if kw in topics_l:
                score += 3
            elif kw in words or kw.replace("-", " ") in (description or "").lower():
                score += 1
        if score:
            scores[(category, subcategory)] = score
    if not scores:
        return [], []
    ranked = sorted(scores.items(), key=lambda kv: -kv[1])
    categories: list[str] = []
    subcategories: list[str] = []
    for (category, subcategory), _ in ranked:
        if category not in categories:
            if len(categories) >= 2:
                continue
            categories.append(category)
        if subcategory not in subcategories and len(subcategories) < 3:
            subcategories.append(subcategory)
    return categories, subcategories


def infer_replaces(full_name: str) -> list[str]:
    return list(KNOWN_REPLACES.get(full_name.lower(), []))


def infer_project_type(full_name: str, description: str = "", topics: list[str] | None = None) -> str:
    text = f"{description} {' '.join(topics or [])}".lower()
    if infer_replaces(full_name):
        return "alternative"
    if any(w in text for w in ("rewrite", "reimplementation", "re-implementation")):
        return "rewrite"
    if any(w in text for w in ("alternative", "replacement", "drop-in")):
        return "alternative"
    if "port of" in text or "ported from" in text:
        return "port"
    return "unknown"


def infer_rust_usage(language: str | None, topics: list[str] | None = None) -> str:
    if (language or "").lower() == "rust":
        return "pure-rust"
    if any(t.lower() in ("rust", "rust-core") for t in (topics or [])):
        return "rust-core"
    return "unknown"


def infer_platforms(topics: list[str] | None = None) -> list[str]:
    out: list[str] = []
    for topic in topics or []:
        platform = _PLATFORM_TOPICS.get(topic.lower())
        if platform and platform not in out:
            out.append(platform)
    if any(t.lower() == "cross-platform" for t in (topics or [])):
        for p in ("linux", "windows", "macos"):
            if p not in out:
                out.append(p)
    return out
