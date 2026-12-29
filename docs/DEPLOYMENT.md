# Deployment / 部署说明

RustRadar is a static site (GitHub Pages) plus a scheduled data collector
(GitHub Actions). There is no backend server.

## GitHub Pages (frontend)

`.github/workflows/deploy.yml` builds `frontend/` and deploys to Pages on
every push to `main` (and on manual dispatch):

1. `actions/setup-node` (Node 20, npm cache) → `npm ci` in `frontend/`
2. `VITE_BASE=/rusthub/ npm run build`
3. `actions/configure-pages` → `upload-pages-artifact` (`frontend/dist`)
   → `deploy-pages`, under `permissions: pages: write, id-token: write`
   and a `pages` concurrency group.

One-time setup in the repository: **Settings → Pages → Build and deployment
→ Source: GitHub Actions**.

The committed `data/` JSON must exist before the build (the frontend copies
it into the bundle); the collector workflows keep it fresh.

### Base path (`VITE_BASE`)

- Project site `https://<user>.github.io/rusthub/` → `VITE_BASE=/rusthub/`
  (the default in `deploy.yml`).
- User/organization site (`<user>.github.io` repo) or a custom domain served
  from the root → change `VITE_BASE` to `/` in `deploy.yml`.

All asset URLs and the router basename derive from this value, so no code
changes are needed when moving between the two.

## Data collection (collector)

`.github/workflows/collect.yml` runs daily (03:17 UTC) and on manual
dispatch, with minimal `permissions: contents: write`:

1. `setup-python` 3.12 → `pip install -r collector/requirements.txt`
2. `python -m collector.main update` with
   `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}` (the built-in token; no
   extra secret to configure, and it is never printed or committed)
3. `python -m collector.main validate` — if this fails, the job stops and
   **nothing is committed**, so the last valid data stays live
4. Commit + push `data/` only when `git diff` shows changes, with a dated
   message (`data: daily collector update YYYY-MM-DD`). The push to `main`
   in turn triggers the Pages deploy.

Discovery (`discover`) is deliberately not automated: candidates require
human review (`review approve` → `publish`) before they appear on the site.

## Local runs

```bash
python3 -m venv .venv && .venv/bin/pip install -r collector/requirements.txt
export GITHUB_TOKEN=ghp_…          # optional locally, strongly recommended
.venv/bin/python -m collector.main seed       # first data generation
.venv/bin/python -m collector.main validate
cd frontend && npm ci && npm run dev
```

Without a token the GitHub API allows 60 requests/hour, which is not enough
for a full seed/update of the whole catalog; with a token it is 5,000/hour.
The collector also uses an ETag cache (`collector/.cache/`, gitignored) so
unchanged repositories return `304` and do not consume quota, and retries
403/429 with bounded exponential backoff (max 4 retries, honoring
`Retry-After` / rate-limit reset) instead of looping forever.

## Failure behavior

- A single project's fetch failure keeps its previous published data and is
  recorded in `data/metadata/collection_state.json` (`last_errors`).
- All JSON writes are atomic (temp file + `os.replace`): a crashed run
  cannot leave truncated files behind.
- A failed validation in CI blocks the data commit; a failed Pages deploy
  leaves the previous deployment serving.
