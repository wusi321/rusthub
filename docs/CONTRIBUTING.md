# Contributing / 贡献指南

Thanks for helping map the Rust ecosystem! 谢谢你一起完善 Rust 生态地图。

## Suggest a project / 推荐项目

Open an issue with the repository (`owner/repo`) and why it belongs here:
Rust rewrite/alternative of a traditional tool, a native Rust project, or a
project with a Rust core. Maintainers run discovery + review; alternatively,
send a PR adding the repo to `collector/config/seeds.yaml` (seed list) —
data itself is generated from the GitHub API, never hand-written statistics.

## Fix project data / 修正数据

Manually maintained fields (`category`, `subcategory`, `project_type`,
`rust_usage`, `replaces`, `platforms`, `verified`) can be corrected by PR
against `data/published/projects.json`. Automatic updates preserve these
fields. Please do not edit GitHub-owned fields (stars, forks, …) — they are
refreshed daily and your change would be overwritten. After editing, run:

```bash
python -m collector.main validate
```

## Collector development / 采集器开发

```bash
python3 -m venv .venv
.venv/bin/pip install -r collector/requirements.txt pytest
.venv/bin/python -m pytest collector/tests -q     # or: -m unittest discover -s collector/tests -t .
export GITHUB_TOKEN=ghp_…                          # env only, never commit it
.venv/bin/python -m collector.main --help
```

Rules that keep the data trustworthy:

- Real GitHub data only — no fabricated statistics, no mock data in
  `data/`.
- Candidates from search must pass human review before publishing.
- Collection failures must not destroy existing data (atomic writes,
  per-project failure isolation).
- New classification rules go in `collector/classifier.py` with a test;
  new categories/subcategories also need entries in
  `collector/config/categories.yaml` (ids are part of the data contract).
- Python 3.11+, type annotations, Pydantic models for anything persisted.

## Frontend development / 前端开发

```bash
cd frontend && npm ci && npm run dev
```

The frontend reads only the committed JSON under `data/`; it must not call
the GitHub API. UI text goes through the i18n locale files (en default,
zh supported).

## Pull requests

Keep PRs focused, describe what changed and how you verified it (tests,
`validate`, screenshots for UI). CI runs the collector validation and the
Pages build; data commits from the daily collector are automated and should
not be mixed into feature PRs.
