RustRadar — AI Coding Agent 项目开发总提示词



1. 项目概述



你是一名资深全栈工程师、产品架构师和开源生态数据工程师。



现在需要你负责开发一个名为 RustRadar 的开源软件生态发现平台。



产品定位



RustRadar 是一个综合型 Rust 软件生态发现与追踪平台，主要收录：



- 使用 Rust 重写的传统软件。

- 使用 Rust 开发的原生开源项目。

- 使用 Rust 作为核心组件的跨语言项目。



平台通过 GitHub API 自动发现、采集和更新项目数据，经过数据清洗、分类和人工审核后，向用户展示统一的软件信息。



产品目标



打造一个类似 GitHub Trending + Awesome List + 开源软件数据库的综合平台。



核心功能：



1. Discover：发现 Rust 软件。

2. Explore：分类浏览与搜索。

3. Trending：追踪热门项目。

4. Compare：比较传统软件与 Rust 替代品。

5. Track：追踪项目发展与 Star 增长。

6. Analyze：分析 Rust 生态发展趋势。



品牌信息



- 产品名称：RustRadar

- Slogan：Discover the Rust Ecosystem.

- 主色调：深色、灰色、Rust Orange。

- 风格：现代开发者工具、简洁、专业、数据驱动。

- 默认语言：英文。

- 支持语言：英文、简体中文。



---



2. 开发原则



必须遵循以下原则：



1. 采用模块化架构，禁止将所有业务逻辑堆积在单个文件。

2. 前端与数据采集系统完全解耦。

3. 所有项目数据使用统一 Schema。

4. GitHub 原始数据与平台人工维护的数据分离。

5. 数据采集必须支持增量更新。

6. 采集失败不能破坏已有数据。

7. 自动发现的项目必须经过审核才能进入正式展示数据。

8. 前端不能直接依赖 GitHub API。

9. 所有页面必须响应式，兼容桌面端和移动端。

10. 代码必须具有可维护性和可扩展性。



不要为了追求技术复杂度而引入不必要的后端服务。



---



3. 技术栈



前端



- React

- TypeScript

- Vite

- React Router

- Tailwind CSS

- shadcn/ui

- Lucide Icons

- Recharts



数据采集



- Python 3.11+

- httpx

- Pydantic

- asyncio

- PyYAML（配置管理）



数据存储



第一阶段采用 JSON 文件：



data/

├── published/

│ ├── projects.json

│ ├── categories.json

│ └── statistics.json

├── pending/

│ └── candidates.json

├── history/

│ └── stars/

└── metadata/

 └── collection_state.json



自动化



- GitHub Actions

- GitHub REST API

- GitHub Search API

- GitHub Releases API



部署



- GitHub Pages

- GitHub Actions 自动构建和部署



---



4. 前端页面需求



4.1 首页 "/"



首页为生态数据 Dashboard。



必须包含：



Navigation



- RustRadar Logo

- Home

- Explore

- Trending

- Categories

- About

- 全局搜索框

- EN / 中文语言切换



Hero Section



标题：



Discover the Rust Ecosystem.



描述：



Explore modern Rust projects, discover powerful alternatives, and track the evolution of open-source software.



包含搜索输入框。



Ecosystem Statistics



展示：



- Total Projects

- Total Stars

- Active Projects

- New This Week



数据必须来自 JSON，不允许写死。



Trending Projects



展示近期 Star 增长较快的项目。



Recently Added



展示最近审核通过的项目。



Categories



展示软件分类及项目数量。



---



4.2 项目发现页 "/explore"



实现完整项目浏览系统。



支持：



- 项目搜索。

- 分类筛选。

- 项目类型筛选。

- Star 数量筛选。

- License 筛选。

- 操作系统筛选。

- 项目状态筛选。

- 最近更新时间筛选。



排序方式：



- Trending

- Most Stars

- Recently Added

- Recently Updated

- Fastest Growing

- Most Forked



支持分页或虚拟列表。



筛选条件同步到 URL Query Parameters。



---



4.3 趋势页面 "/trending"



提供：



- Daily Trending

- Weekly Trending

- Monthly Trending

- Fastest Growing

- New Projects

- Most Active



每个项目展示：



- 项目名称

- 描述

- Star 总数

- Star 增长数量

- Star 增长率

- 最近更新时间

- GitHub 地址



Trending 不能简单使用 Star 总量排序。



必须基于历史快照计算增长情况。



---



4.4 分类页面 "/categories"



一级分类：



1. System & OS

2. Developer Tools

3. Terminal & CLI

4. Networking

5. Database & Storage

6. Desktop & GUI

7. Web & Backend

8. AI & Machine Learning

9. Security

10. Embedded & IoT



支持二级分类。



每个分类展示：



- 分类名称

- 分类描述

- 项目数量

- 热门项目

- 最新项目



分类必须通过独立 JSON 配置管理。



---



4.5 项目详情页 "/project/:slug"



展示：



Basic Information



- 项目名称

- GitHub 仓库

- 项目简介

- 项目 Logo（可选）

- 项目类型

- 分类

- 项目状态



GitHub Statistics



- Stars

- Forks

- Open Issues

- Watchers（如可获取）



Technical Information



- Programming Language

- License

- Platforms

- Repository Created

- Last Push

- Latest Release



Activity



使用 Recharts 展示 Star 历史曲线。



Related Projects



展示相关 Rust 项目。



Replacement Information



如果属于重写或替代项目，展示原软件与替代关系。



---



4.6 项目对比页 "/compare"



允许用户选择两个项目进行对比。



对比维度：



- 项目简介

- 技术语言

- Star 数量

- License

- 操作系统支持

- 项目活跃度

- Release 状态

- 原始软件与替代关系



首版先支持基本字段比较，不做复杂性能结论。



---



4.7 About 页面 "/about"



介绍：



- RustRadar 的目标。

- 数据来源。

- 数据更新方式。

- 项目收录规则。

- 数据准确性说明。

- 开源贡献方式。



---



5. 国际化设计



使用 i18next 或同类成熟方案。



要求：



- 英文为默认语言。

- 支持简体中文。

- 所有 UI 文本必须通过语言文件管理。

- 不允许在组件中散落大量硬编码文本。

- 项目原始名称和 GitHub 描述默认保留原文。

- 支持未来增加其他语言。



建议结构：



src/locales/

├── en/

│ └── translation.json

└── zh/

 └── translation.json



URL 结构：



/en/explore

/zh/explore

/en/project/ripgrep

/zh/project/ripgrep



---



6. 数据模型设计



必须设计统一的 Project Schema。



示例：



{

 "id": "ripgrep",

 "slug": "ripgrep",

 "name": "ripgrep",

 "full_name": "BurntSushi/ripgrep",

 "description": "A line-oriented search tool",

 "github_url": "https://github.com/BurntSushi/ripgrep",

 "language": "Rust",

 "category": [

 "terminal",

 "developer-tools"

 ],

 "project_type": "alternative",

 "rust_usage": "pure-rust",

 "replaces": [

 "grep"

 ],

 "stars": 0,

 "forks": 0,

 "open_issues": 0,

 "license": "MIT",

 "platforms": [

 "linux",

 "windows",

 "macos"

 ],

 "created_at": null,

 "pushed_at": null,

 "latest_release": null,

 "status": "active",

 "verified": true,

 "data_source": "github",

 "last_fetched_at": null

}



注意：



上述内容仅为 Schema 示例，真实数据必须通过 GitHub API 获取。



项目类型



rewrite

alternative

new

port

rust-core

unknown



Rust 使用程度



pure-rust

rust-core

mixed

unknown



项目状态



active

maintenance

inactive

archived

unknown



审核状态



pending

approved

rejected

needs_review



必须使用 Pydantic 定义数据模型，并执行数据校验。



---



7. GitHub 数据采集器



这是项目的核心子系统。



使用 Python 编写独立 Collector。



建议目录：



collector/

├── config/

│ ├── categories.yaml

│ └── queries.yaml

├── discovery.py

├── github_api.py

├── processor.py

├── classifier.py

├── validator.py

├── history.py

├── publisher.py

├── models.py

├── storage.py

├── scheduler.py

└── main.py



7.1 GitHub API



使用 GitHub REST API。



官方文档：



https://docs.github.com/en/rest



需要实现：



- Repository Search

- Repository Details

- Releases

- Topics

- README 获取（按需）



使用环境变量管理 Token：



GITHUB_TOKEN=your_token



禁止将 Token 写入源代码、配置文件或 JSON 数据。



7.2 自动发现



使用多组搜索条件。



示例：



language:Rust stars:>50



language:Rust alternative



language:Rust replacement



language:Rust rewrite



language:Rust reimplementation



language:Rust port



language:Rust CLI



language:Rust terminal



language:Rust database



language:Rust networking



language:Rust AI



搜索结果仅作为候选项目。



不能因为搜索命中就直接认定为 Rust 重写项目。



7.3 初始种子数据



优先导入：



Awesome Rust Rewrites：



https://github.com/TaKO8Ki/awesome-rust-rewrites



同时允许后续添加其他 Awesome Rust 列表作为数据源。



导入时必须保留来源信息，并通过 GitHub API 验证仓库是否存在。



7.4 数据获取



每个仓库采集：



- Full Name

- Description

- HTML URL

- Language

- Stars

- Forks

- Open Issues

- License

- Topics

- Created At

- Updated At

- Pushed At

- Default Branch

- Archived

- Disabled

- Latest Release



对于无法获取的字段，允许为 null。



7.5 数据更新策略



必须实现增量更新。



首次运行：



1. 读取种子数据。

2. 执行候选项目发现。

3. 获取仓库详细信息。

4. 数据清洗。

5. 生成候选列表。



后续运行：



1. 读取现有项目。

2. 获取新候选。

3. 去重。

4. 更新已有项目。

5. 保存历史快照。

6. 检查仓库状态。

7. 生成新的待审核数据。



不能每天重新创建整个数据库。



7.6 GitHub API 限额



必须实现：



- Token 认证。

- Rate Limit 检测。

- 429 和 403 处理。

- Retry。

- Exponential Backoff。

- 请求缓存。

- 分批执行。

- 失败日志。



禁止在 API 限额耗尽时无限循环请求。



7.7 项目分类



采用规则引擎。



分类参考：



- GitHub Topics

- README

- Repository Description

- 仓库名称

- Cargo.toml（按需）



自动分类只作为建议。



不确定的项目进入人工审核队列。



7.8 历史数据



每日记录：



{

 "repository": "owner/repo",

 "date": "2026-12-29",

 "stars": 1000,

 "forks": 100,

 "open_issues": 20

}



至少保存：



- 每日 Star

- 每日 Fork

- 每日 Open Issues



趋势计算：



star_growth_7d =

current_stars - stars_7_days_ago



star_growth_30d =

current_stars - stars_30_days_ago



growth_rate =

star_growth / historical_stars * 100



历史基数为零时，不能进行除零计算，应返回 null 或使用明确的特殊展示逻辑。



---



8. 人工审核系统



第一阶段不需要复杂 Web 管理后台。



使用 JSON 候选队列和命令行工具即可。



候选数据：



data/pending/candidates.json



审核操作：



python -m collector.main discover



python -m collector.main update



python -m collector.main review list



python -m collector.main review approve <id>



python -m collector.main review reject <id>



python -m collector.main publish



审核通过后：



1. 写入 published/projects.json。

2. 从 pending 中移除。

3. 记录审核结果。

4. 记录来源和审核时间。



人工维护的数据不能被后续 GitHub 自动更新覆盖。



---



9. GitHub Actions 自动化



建立：



.github/workflows/collect.yml



执行计划：



- 每天执行一次项目发现。

- 每天更新已收录项目数据。

- 每天记录历史快照。

- 校验 JSON Schema。

- 校验成功后发布数据。

- 触发前端部署。



环境变量：



GITHUB_TOKEN



安全要求：



- Token 使用 GitHub Secrets。

- 不在日志中输出 Token。

- 不允许不可信 PR 执行具有写权限的采集流程。

- 数据更新失败时保留最后一次有效发布数据。



---



10. 数据架构



第一阶段采用 Git 管理 JSON。



rust-radar/

│

├── frontend/

│

├── collector/

│

├── data/

│ ├── published/

│ ├── pending/

│ ├── history/

│ └── metadata/

│

├── scripts/

│

├── .github/

│ └── workflows/

│

├── docs/

│

└── README.md



前端通过统一 Repository 接口读取数据。



export interface ProjectRepository {

 getAll(): Promise<Project[]>;

 getById(id: string): Promise<Project | null>;

 search(query: string): Promise<Project[]>;

 getTrending(): Promise<Project[]>;

 getByCategory(category: string): Promise<Project[]>;

}



未来迁移到 PostgreSQL 或 API 时，不修改页面业务逻辑。



---



11. UI/UX 设计规范



整体风格



参考：



- Linear

- Vercel

- GitHub Explore

- Raycast



设计特点：



- 默认深色主题。

- 提供浅色模式。

- Rust Orange 作为品牌强调色。

- 现代化排版。

- 清晰的信息层级。

- 简洁的数据图表。

- 避免过度装饰。

- 不使用大量渐变和玻璃拟态。



组件设计



统一开发：



components/

├── layout/

│ ├── Header

│ ├── Footer

│ ├── Navigation

│ └── PageContainer

│

├── project/

│ ├── ProjectCard

│ ├── ProjectList

│ ├── ProjectStats

│ ├── ProjectTags

│ └── ProjectHeader

│

├── search/

│ ├── SearchBar

│ └── SearchResults

│

├── filters/

│ ├── CategoryFilter

│ ├── LanguageFilter

│ ├── LicenseFilter

│ └── SortSelector

│

├── charts/

│ ├── StarChart

│ └── GrowthChart

│

└── common/

 ├── Loading

 ├── EmptyState

 └── ErrorState



所有组件必须有明确的职责。



---



12. SEO 和性能



必须实现：



- 页面独立 Title。

- 页面 Description。

- Open Graph 元数据。

- Canonical URL。

- Sitemap。

- Robots.txt。

- 项目详情页独立 SEO 信息。

- 图片懒加载。

- 按需加载图表。

- 项目列表分页。

- JSON 数据缓存。

- 避免不必要的重复请求。



注意：如果使用纯 SPA，必须评估搜索引擎对页面内容的索引能力。后续可以根据需要迁移到支持静态预渲染的方案。



---



13. 开发阶段与执行计划



不要一次性生成整个项目。



必须按照以下阶段逐步实施。



Phase 1：项目初始化



完成：



- Git 仓库结构。

- React + TypeScript + Vite。

- Tailwind CSS。

- shadcn/ui。

- React Router。

- i18n。

- Python Collector 项目初始化。

- Pydantic 数据模型。



验收：



- 前后端均可独立运行。

- 基础构建通过。

- 目录结构符合规划。



Phase 2：数据采集系统



完成：



- GitHub API Client。

- Repository Search。

- 项目发现。

- 仓库数据获取。

- 数据清洗。

- 项目去重。

- 分类规则。

- 候选队列。

- 数据验证。



验收：



- 能够真实获取 GitHub 仓库数据。

- 能生成合法 JSON。

- API 限额处理有效。

- 失败不会损坏原有数据。



Phase 3：前端 MVP



完成：



- 首页。

- Explore。

- Trending。

- Categories。

- Project Detail。

- 搜索。

- 筛选。

- 排序。

- 中英文切换。

- 深浅色主题。



验收：



- 页面使用真实 JSON 数据。

- 搜索和筛选正确。

- 手机端正常显示。

- 不依赖虚构数据。



Phase 4：历史数据和自动化



完成：



- Star 历史记录。

- 趋势计算。

- GitHub Actions。

- 自动更新。

- JSON Schema 验证。

- 自动部署。



验收：



- 工作流可以定时执行。

- 数据可以增量更新。

- 历史快照不会被覆盖。

- 部署失败不影响上次有效版本。



Phase 5：完善与优化



完成：



- SEO。

- 性能优化。

- 错误处理。

- 文档。

- 部署说明。

- 项目贡献指南。



---



14. 代码质量要求



必须满足：



1. TypeScript 开启严格模式。

2. Python 使用类型注解。

3. Pydantic 校验数据。

4. 核心业务逻辑编写单元测试。

5. API Client 与业务逻辑分离。

6. 所有配置集中管理。

7. 所有错误必须有明确日志。

8. 不允许提交真实 Token。

9. 不允许使用虚构的 GitHub 统计数据作为正式展示数据。

10. 不允许为了演示而将临时 Mock 数据混入生产 JSON。



建议增加：



- ESLint

- Prettier

- Ruff

- Pytest

- JSON Schema Validation



---



15. 最终交付要求



项目完成后必须提供：



1. 完整项目源代码。

2. 前端运行说明。

3. Python Collector 运行说明。

4. GitHub Token 配置说明。

5. GitHub Actions 配置说明。

6. JSON 数据结构文档。

7. 项目分类规则文档。

8. 部署说明。

9. 测试报告。

10. 后续迭代建议。



最终必须保证：



- 前端可以独立运行。

- 数据采集器可以独立运行。

- 两者通过统一 JSON Schema 通信。

- 数据采集不依赖前端。

- 前端不依赖 GitHub API。

- 项目可以部署到 GitHub Pages。

- 可以在后续迁移到独立后端。



---



16. AI Agent 执行指令



现在开始执行开发任务。



请遵循以下工作方式：



第一原则：先检查，再开发



如果当前目录已经存在项目：



- 检查现有目录。

- 检查依赖。

- 检查已有代码。

- 不要覆盖已有有效实现。

- 尽量复用已有组件和配置。



如果是空目录：



- 初始化完整项目结构。

- 创建必要配置。

- 安装依赖。

- 编写基础文档。



第二原则：分阶段交付



每个 Phase 完成后：



1. 汇报完成内容。

2. 列出新增和修改文件。

3. 执行测试。

4. 报告未解决问题。

5. 给出下一阶段计划。



不要只生成代码而不执行验证。



第三原则：优先保证真实可用



- GitHub 数据必须真实获取。

- 采集器必须能够实际运行。

- 页面必须能够读取真实数据。

- 不允许只搭建静态 UI 就宣称项目完成。

- 不允许使用虚假的项目数据掩盖功能缺失。



第四原则：合理处理不确定性



当需求不明确时：



- 优先采用简单、可靠、可扩展的方案。

- 不要擅自增加复杂功能。

- 将不确定的功能记录在 TODO。

- 不要因为某个非核心功能阻塞整个项目。



第五原则：保持架构可演进



当前采用静态 JSON 架构，但必须为未来的数据库、API、管理后台和用户系统预留合理的扩展接口。



---



现在请先检查当前工作目录，制定 Phase 1 的具体实施清单，然后开始执行 Phase 1。不要一次性跳过阶段直接生成所有代码。