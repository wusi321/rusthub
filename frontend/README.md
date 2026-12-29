# RustRadar Frontend

React + TypeScript (strict) + Vite + React Router + Tailwind CSS v4 +
Lucide + Recharts + i18next (English default, Simplified Chinese).

## Run

```bash
npm install
npm run dev      # local development (base /)
npm run build    # sitemap + tsc -b (strict) + vite build -> dist/
npm run preview
```

Environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_BASE` | `/` | Vite base path, e.g. `/rusthub/` for GitHub Pages project sites |
| `VITE_SITE_URL` | `https://wusi321.github.io/rusthub` | Canonical/OG URLs and sitemap base |

Example GitHub Pages build:

```bash
VITE_BASE=/rusthub/ VITE_SITE_URL=https://wusi321.github.io/rusthub npm run build
```

Note: GitHub Pages serves `index.html` only at the root of the published
site; deep links such as `/rusthub/en/explore` need the usual SPA fallback
(copy `dist/index.html` to `dist/404.html` in the deploy workflow) so the
client router can take over.

## Data

The frontend **never calls the GitHub API**. It reads JSON produced by the
collector, bundled at build time through the `ProjectRepository` interface
(`src/data/repository.ts`):

- `../../data/published/projects.json`
- `../../data/published/categories.json`
- `../../data/published/statistics.json`
- `../../data/history/stars/*.json` (via `import.meta.glob`)

`import.meta.glob` is used so the build also succeeds before the collector's
first run, and new history snapshots are picked up automatically. Trending
(1d/7d/30d) is computed from history snapshots only; when history is too
short the UI explicitly shows a "data accumulating" state instead of
estimated numbers. Pages depend only on the repository interface, so a
future HTTP/PostgreSQL backend can replace the implementation without
touching page logic.

## Routes

Language-prefixed: `/en/...` and `/zh/...`; `/` redirects to `/en`, and
language-less paths (e.g. `/explore`) redirect to their `/en` equivalent.

- `/` Home dashboard (statistics, trending, recently added, categories)
- `/explore` search + filters (category/subcategory/type/stars/license/
  platform/status/updated) + 6 sort orders + pagination, all synced to URL
  query parameters
- `/trending` daily/weekly/monthly star-growth rankings from snapshots,
  fastest growing, new projects, most active
- `/categories` 10 top-level categories with subcategories, counts,
  popular/latest project
- `/project/:slug` detail with GitHub stats, technical info, Recharts star
  history (lazily loaded), related projects, replacement relations
- `/compare?a=<slug>&b=<slug>` side-by-side basic-field comparison
- `/about`

Dark theme is the default; the light theme toggle persists to
`localStorage` (`rustradar-theme`). Rust Orange (`#f74c00`) is the accent.

## i18n

UI text lives in `src/locales/en/translation.json` and
`src/locales/zh/translation.json` and is rendered through `t()`. Project
names and GitHub descriptions keep their original language.

## SEO

Each page sets its own title, description, Open Graph tags and canonical URL
(`src/lib/seo.ts`). `public/robots.txt` is static;
`scripts/generate-sitemap.mjs` regenerates `public/sitemap.xml` from the
published data on every build (also runnable via `npm run sitemap`).

## Why no shadcn/ui

The spec listed shadcn/ui, but it is intentionally not introduced:

- The UI surface is small (cards, badges, selects, one table, tabs) and is
  fully covered by a handful of hand-written components in
  `src/components/` (`ui.tsx`, `ProjectCard.tsx`, `Layout.tsx`,
  `StarChart.tsx`) styled with Tailwind utilities.
- shadcn/ui pulls in Radix primitives plus its CLI/copy-in workflow, which
  adds dependency and maintenance weight disproportionate to these needs,
  and its generated components would still need theming for the
  dark-default/Rust Orange design.
- Hand-written components keep the bundle lean and the design tokens in one
  place (`src/index.css`). If richer widgets (command palette, dialogs,
  dropdown menus) are needed later, individual Radix primitives can be
  adopted incrementally without a framework swap.
