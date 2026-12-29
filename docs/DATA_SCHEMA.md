# Data Schema / 数据结构

All data lives as JSON in `data/` and is committed to git. The frontend reads
only these files; it never calls the GitHub API. The collector
(`collector/models.py`, Pydantic) is the source of truth for this contract.

```
data/
├── published/
│   ├── projects.json      # Project[]
│   ├── categories.json    # Category[]
│   └── statistics.json    # Statistics
├── pending/
│   └── candidates.json    # Project[] awaiting human review
├── history/stars/
│   └── YYYY-MM-DD.json    # daily HistorySnapshot
└── metadata/
    └── collection_state.json
```

## Project

| Field | Type | Notes |
|---|---|---|
| `id` / `slug` | string | Lowercase slug, unique. URL: `/project/:slug` |
| `name` | string | Repo name |
| `full_name` | string | `owner/repo` |
| `description` | string | From GitHub, may be `""` |
| `homepage` | string \| null | |
| `github_url` | string | |
| `language` | string \| null | Primary language per GitHub |
| `category` | string[] | Top-level category ids (see CLASSIFICATION.md). **Manual** |
| `subcategory` | string[] | Subcategory ids. **Manual** |
| `project_type` | `rewrite` \| `alternative` \| `new` \| `port` \| `rust-core` \| `unknown` | **Manual** |
| `rust_usage` | `pure-rust` \| `rust-core` \| `mixed` \| `unknown` | **Manual** |
| `replaces` | string[] | Traditional tools this replaces, e.g. `["grep"]`. **Manual** |
| `stars` / `forks` / `open_issues` | int ≥ 0 | Refreshed from GitHub |
| `watchers` | int \| null | Subscribers count when available |
| `license` | string \| null | SPDX id; `null` when unknown/`NOASSERTION` |
| `platforms` | string[] | e.g. `["linux","windows","macos"]`. **Manual** |
| `topics` | string[] | GitHub topics |
| `created_at` / `pushed_at` / `updated_at` | ISO-8601 \| null | From GitHub |
| `latest_release` | `{tag_name, published_at, html_url}` \| null | |
| `status` | `active` \| `maintenance` \| `inactive` \| `archived` \| `unknown` | Derived from `pushed_at` (≤180d active, ≤365d maintenance) / archived flag |
| `verified` | bool | Human-verified. **Manual** |
| `added_at` | ISO-8601 \| null | When it entered published data. **Manual** |
| `review_status` | `pending` \| `approved` \| `rejected` \| `needs_review` | |
| `data_source` | string | `github`, `github-search`, … |
| `last_fetched_at` | ISO-8601 \| null | Last successful GitHub refresh |

**Manual** fields are owned by human reviewers: automatic `update` runs
refresh GitHub-owned fields only and never overwrite manual ones
(`collector/processor.py: MANUAL_FIELDS`).

## Category (`categories.json`)

```json
{
  "id": "terminal-cli",
  "name": {"en": "Terminal & CLI", "zh": "终端与命令行"},
  "description": {"en": "…", "zh": "…"},
  "subcategories": [
    {"id": "shell", "name": {"en": "Shells", "zh": "Shell"},
     "description": {"en": "…", "zh": "…"}}
  ],
  "project_count": 12
}
```

Definitions live in `collector/config/categories.yaml`; `project_count` is
recomputed by the collector on every seed/update/publish. Top-level ids:
`system-os`, `developer-tools`, `terminal-cli`, `networking`,
`database-storage`, `desktop-gui`, `web-backend`, `ai-ml`, `security`,
`embedded-iot`.

## Statistics (`statistics.json`)

```json
{
  "generated_at": "2026-12-29T03:17:00Z",
  "total_projects": 42, "total_stars": 0, "total_forks": 0,
  "active_projects": 0, "new_this_week": 0,
  "by_category": {"terminal-cli": 12},
  "by_type": {"alternative": 10},
  "by_license": {"MIT": 20, "unknown": 2}
}
```

Always recomputed from `projects.json` in the same write; `validate` asserts
the two agree. `new_this_week` counts `added_at` within 7 days of
`generated_at`. A project in two categories counts in both `by_category`
buckets.

## History snapshot (`history/stars/YYYY-MM-DD.json`)

```json
{"date": "2026-12-29",
 "projects": [{"id": "ripgrep", "full_name": "BurntSushi/ripgrep",
               "stars": 50000, "forks": 3000, "open_issues": 100}]}
```

One file per day, written by `seed`/`update`. Trending growth is computed
from snapshots: `growth_Nd = stars_now − stars_N_days_ago`,
`growth_rate = growth / stars_N_days_ago × 100`, with `growth_rate = null`
when the historical base is 0 or missing (never divide by zero).
See `collector/history.py: compute_trends`.

## Pending candidates & collection state

`pending/candidates.json` is a `Project[]` with `review_status` of
`pending`/`approved`/`rejected`/`needs_review`. Only `approved` entries are
merged into published data by `publish`; rejected entries are dropped.

`metadata/collection_state.json` records `last_seed_at`, `last_discover_at`,
`last_update_at`, `last_publish_at` and `last_errors` (per-project failures
from the most recent run; failed projects keep their previous data).

## Validation

```bash
python -m collector.main validate            # full schema + consistency
python3 scripts/check_data_consistency.py    # standalone, stdlib only
```
