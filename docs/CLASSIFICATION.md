# Classification / 分类规则

## Categories

Ten top-level categories, each with subcategories. Definitions (bilingual
names/descriptions) live in `collector/config/categories.yaml` and are
published to `data/published/categories.json`.

| id | EN | 中文 | Subcategories |
|---|---|---|---|
| `system-os` | System & OS | 系统与操作系统 | operating-systems, virtualization, file-systems, system-services |
| `developer-tools` | Developer Tools | 开发工具 | compilers, linters-formatters, package-managers, build-tools, editors, version-control |
| `terminal-cli` | Terminal & CLI | 终端与命令行 | shell, terminal-emulators, file-management, text-processing, system-monitoring, cli-utilities |
| `networking` | Networking | 网络 | http, dns, proxy, network-tools |
| `database-storage` | Database & Storage | 数据库与存储 | databases, search-engines, storage-engines, data-processing |
| `desktop-gui` | Desktop & GUI | 桌面与图形界面 | gui-frameworks, desktop-apps |
| `web-backend` | Web & Backend | Web 与后端 | web-frameworks, frontend-frameworks, async-runtime, serialization |
| `ai-ml` | AI & Machine Learning | 人工智能与机器学习 | machine-learning, inference |
| `security` | Security | 安全 | cryptography, security-tools |
| `embedded-iot` | Embedded & IoT | 嵌入式与物联网 | embedded, iot |

## Rule engine

`collector/classifier.py` scores each (category, subcategory) rule against a
project's GitHub **topics** (weight 3 per keyword hit), **name** and
**description** (weight 1). The best two categories and up to three
subcategories are kept, best first. No rule hit → uncategorized (`[]`), which
is a signal for the human reviewer, not an error.

Auto-classification is only a suggestion:

- Discovered candidates enter `data/pending/candidates.json` and must be
  approved by a human before publishing. A search hit alone never proves a
  project is a Rust rewrite/alternative.
- `category`, `subcategory`, `project_type`, `rust_usage`, `replaces`,
  `platforms`, `verified`, `added_at` are manually maintained fields.
  Automatic updates never overwrite them, so reviewer corrections stick.

## Inferred fields (initial values only)

- `project_type`: `alternative` when the project is a known replacement
  (`KNOWN_REPLACES` in classifier.py, e.g. ripgrep → grep) or the
  description/topics say alternative/replacement/drop-in; `rewrite` for
  rewrite/reimplementation wording; `port` for "port of"; else `unknown`.
- `rust_usage`: `pure-rust` when GitHub's primary language is Rust,
  `rust-core` when topics claim Rust but the primary language differs,
  else `unknown`.
- `replaces`: only from the curated `KNOWN_REPLACES` map; otherwise empty
  until a reviewer fills it in. We do not guess replacement relationships.
- `platforms`: only from explicit topics (`linux`, `windows`, `macos`, …,
  `cross-platform` → linux/windows/macos). Empty means "not yet curated",
  not "supports nothing".
- `status`: `archived` if GitHub says so; else by `pushed_at` age
  (≤180 days `active`, ≤365 `maintenance`, older `inactive`).

## Review workflow

```bash
python -m collector.main discover          # search -> pending queue
python -m collector.main review list       # inspect candidates
python -m collector.main review approve <id>
python -m collector.main review reject <id>
python -m collector.main publish           # approved -> published + stats
```

To correct a candidate's classification before publishing, edit its entry in
`data/pending/candidates.json` (manual fields), then approve + publish. To
correct a published project, edit `data/published/projects.json` manual
fields directly and run `validate` — later `update` runs preserve them.
