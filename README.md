# RustRadar

**Discover the Rust Ecosystem.**

RustRadar is a discovery and tracking platform for the Rust open-source
ecosystem: Rust rewrites and alternatives of traditional software, native
Rust projects, and cross-language projects with a Rust core. It combines
GitHub Trending, an Awesome list, and a structured software database —
data is collected from the GitHub API, classified by rules, reviewed by
humans, and published as versioned JSON.

RustRadar 是 Rust 开源生态的发现与追踪平台：收录用 Rust 重写/替代传统
软件的项目、Rust 原生项目，以及以 Rust 为核心的跨语言项目。数据由
GitHub API 自动采集、规则分类、人工审核后，以版本化 JSON 发布。

- 🌐 Site: GitHub Pages (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md))
- 🗂 Categories: System & OS · Developer Tools · Terminal & CLI ·
  Networking · Database & Storage · Desktop & GUI · Web & Backend ·
  AI & ML · Security · Embedded & IoT
- 🌏 Languages: English (default) / 简体中文

## Architecture / 架构

```
GitHub REST API ──► collector/ (Python) ──► data/ (JSON, in git) ──► frontend/ (React SPA)
                         ▲                        │
              GitHub Actions (daily)     GitHub Actions → GitHub Pages
```

- **Frontend** (`frontend/`): React + TypeScript + Vite + Tailwind CSS,
  React Router, i18next, Recharts. It reads only the committed JSON under
  `data/` — never the GitHub API — through a repository interface, so the
  storage can later move to an API/database without touching pages.
- **Collector** (`collector/`): Python 3.11+, httpx + Pydantic + PyYAML +
  asyncio. Discovery, classification, review queue, publishing, history
  snapshots, validation. Fully decoupled from the frontend.
- **Data** (`data/`): `published/` (projects/categories/statistics),
  `pending/` (candidates awaiting review), `history/stars/` (daily
  snapshots), `metadata/` (collection state). See
  [docs/DATA_SCHEMA.md](docs/DATA_SCHEMA.md).
- **Automation** (`.github/workflows/`): `collect.yml` refreshes data
  daily; `deploy.yml` builds and deploys to GitHub Pages.

> **shadcn/ui trade-off:** the spec lists shadcn/ui. Its components are
> copied-in source built on Radix primitives + Tailwind; for this data-dense
> dashboard we keep the component set small and hand-rolled in the same
> visual language (Tailwind utilities, CSS variables, Lucide icons) to
> avoid pulling in Radix dependencies for a handful of controls. The design
> tokens follow shadcn conventions, so adopting real shadcn/ui components
> later is a drop-in change. / 说明：规格包含 shadcn/ui；本项目组件集
> 较小，采用相同的 Tailwind + CSS 变量设计语言手写组件，避免为少量控件
> 引入 Radix 依赖，后续可平滑替换为 shadcn/ui 组件。

## Quick start / 快速开始

Frontend:

```bash
cd frontend
npm ci
npm run dev        # local dev server
npm run build      # production build (VITE_BASE=/ by default locally)
```

Collector:

```bash
python3 -m venv .venv
.venv/bin/pip install -r collector/requirements.txt
export GITHUB_TOKEN=ghp_…                 # see Token below
.venv/bin/python -m collector.main seed   # generate data/ from the seed list
.venv/bin/python -m collector.main validate
```

## Collector usage / 采集器用法

Run from the repository root (`--data-dir PATH` overrides the default
`data/`):

| Command | What it does |
|---|---|
| `python -m collector.main seed` | Fetch `collector/config/seeds.yaml` (~40 well-known Rust projects) into published data; incremental, preserves manual fields |
| `python -m collector.main discover` | Search GitHub (`collector/config/queries.yaml`) → new candidates in `data/pending/candidates.json` |
| `python -m collector.main review list` | List pending candidates |
| `python -m collector.main review approve <id>` / `reject <id>` | Decide a candidate |
| `python -m collector.main publish` | Merge approved candidates into published data, recompute statistics/category counts |
| `python -m collector.main update` | Refresh GitHub fields of published projects, write today's history snapshot, recompute statistics |
| `python -m collector.main validate` | Validate all JSON (schema + statistics consistency); clear errors, exit 1 on problems |

Guarantees: manually maintained fields (`category`, `subcategory`,
`project_type`, `rust_usage`, `replaces`, `platforms`, `verified`,
`added_at`) are never overwritten by automatic updates; a single project's
fetch failure keeps its old data; all writes are atomic (temp file +
`os.replace`); candidates must pass human review before publishing.

Tests: `.venv/bin/python -m pytest collector/tests -q`
(or `python -m unittest discover -s collector/tests -t .`).

### GitHub Token

The token is read **only** from the `GITHUB_TOKEN` environment variable —
never from code, config, or data files, and never committed. Create a
classic/fine-grained token with public-repo read access at
<https://github.com/settings/tokens>. Without a token the API limit is
60 req/hour (not enough for a full seed/update); with one it is
5,000/hour. The collector tracks `X-RateLimit-*` headers, retries 403/429
with bounded exponential backoff (max 4 retries, honoring `Retry-After`),
and uses an ETag cache in `collector/.cache/` (gitignored) so unchanged
repos cost no quota. In GitHub Actions the built-in `secrets.GITHUB_TOKEN`
is used automatically — no extra secret needed.

## Deployment / 部署

- **Pages**: push to `main` → `deploy.yml` builds the frontend with
  `VITE_BASE=/rusthub/` and deploys via `configure-pages` /
  `upload-pages-artifact` / `deploy-pages`. Enable once in
  Settings → Pages → Source: GitHub Actions.
- **Base path**: `/rusthub/` suits a project site
  (`https://<user>.github.io/rusthub/`). For a user/organization site or
  root custom domain, change `VITE_BASE` to `/` in `deploy.yml` — no code
  change needed.
- **Daily data**: `collect.yml` (cron + manual) runs `update` + `validate`
  with minimal `contents: write` permission and commits `data/` only when
  it changed; a validation failure blocks the commit, keeping the last
  valid data live. Details: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Data & classification / 数据与分类

- Schema: [docs/DATA_SCHEMA.md](docs/DATA_SCHEMA.md) — Project fields,
  categories, statistics, history snapshots, trending growth
  (1d/7d/30d, `growth_rate = null` on a zero/missing base).
- Classification: [docs/CLASSIFICATION.md](docs/CLASSIFICATION.md) — rule
  engine over topics/description/name, ten top-level categories with
  subcategories, inferred `project_type`/`rust_usage`/`replaces`/`platforms`,
  and the human review workflow.
- UI design system: [docs/UI_DESIGN.md](docs/UI_DESIGN.md) — radius and
  spacing ladders, type hierarchy, component mapping, do/don't rules.
- Full original spec: [docs/DEVELOPMENT_PROMPT.md](docs/DEVELOPMENT_PROMPT.md).

## Contributors / 贡献者

<a href="https://github.com/wusi321"><img src="https://github.com/wusi321.png" width="56" height="56" alt="wusi321" /></a>

- **wusi321** — Creator & Maintainer

Full list, roles and how to join: the site's Contributors page
(`/en/contributors`, `/zh/contributors`), backed by
[`data/published/contributors.json`](data/published/contributors.json).
AI assistance is credited there under Acknowledgements, separately from
human contributors.

## Contributing / 贡献

Suggest projects, fix manual fields, or improve collector/frontend — see
[docs/CONTRIBUTING.md](docs/CONTRIBUTING.md). Real GitHub data only: no
fabricated statistics, no mock data in `data/`.

## Roadmap / TODO

- [ ] Import Awesome Rust Rewrites as an additional seed source
- [ ] Richer subcategory descriptions in `categories.yaml`
- [ ] Curate `platforms` / `replaces` for seed projects during review
- [ ] Compare page: deeper dimensions (activity, release cadence)
- [ ] Static pre-rendering / sitemap for SEO beyond the SPA baseline
- [ ] Optional API/PostgreSQL backend behind the repository interface

## Known limitations / 已知限制

- Auto-classification is a suggestion; uncategorized or misclassified
  candidates need human correction in review.
- `platforms` and `replaces` start sparse (topic/curated-map inference
  only) until reviewers fill them in.
- Trending needs accumulated daily snapshots; 7d/30d growth is `null`
  until enough history exists.
- GitHub search discovery is rate-limited and query-based; it complements,
  not replaces, curated seed lists.
- Data freshness is daily (Actions cron), not real-time.

## License

[MIT](LICENSE) © 2026 wusi321
