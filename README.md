# 卷卷空间

[阿里云 ECS 部署与维护](server/README.md) · [自动发布记录](https://github.com/cvrlss/juanjuan-space/actions/workflows/deploy.yml)

卷卷空间提供后端和 Agent 面试题、Claude Code 学习手册、Hot 100 和 CodeTop 练习。首页按需加载内容。访客可以直接学习，记录保存在浏览器中。站长登录后可以编辑网站内容、在服务器运行 Java 21，并在不同设备间同步个人记录。网站和 SQLite 数据库都在同一台 ECS，公开内容和个人记录分开保存。

## 跨设备学习

- 在电脑或手机的「学习设置」登录 admin。足迹、上次阅读位置、收藏、掌握程度、课程笔记、自建模块、计划和空间标题会同步。未保存的编辑器草稿、显示偏好和筛选条件留在设备上。
- 只有确认属于自己的旧记录才使用「学习设置 → 合并本机旧记录」。合并补齐缺少的记录，已有云端进度优先，访客原件仍留在浏览器。退出后显示本机访客记录。备份恢复会替换当前记录，登录时也会同步到其他设备。
- 页面先显示，确认站长会话后才加载同步代码。修改默认合并 800 毫秒后提交，切回页面、恢复网络或在设置中点「立即同步」会检查最新版本。前台页面每 30 秒检查一次，版本相同时不返回个人内容。离线修改暂存在本机，确认「已同步」后再清理浏览器数据。
- 个人接口 `/api/learning` 要求有效站长会话。只提交变化的记录，版本冲突时读取最新数据并合并。个人记录使用 `site_learning` 的单独一行，序列化后上限为 1,750,000 字节。超出时保留待同步记录并提示备份。旧库首次收到授权请求时自动创建新表，不改动原有数据。

## 管理八股题库

站长在专题列表左侧或卡片右上角按住六点手柄即可拖动，松开后自动保存到网站。拖动中按 Esc 可以取消，聚焦手柄后也可按方向键逐项移动。后端和 Agent 分别排序，访客刷新后可见。学习进度页、专题翻页与离线导出沿用该顺序。

登录站长账号，进入专题阅读页。专题顶部的「新增题目」会把题加到末尾。单题右上角的「管理」可以在下方插入题目、增加小问或删除整题。要保留主问题，先编辑并保存需要保留的答案，再点目标小问右侧的垃圾桶。确认删除前请核对弹窗里的题干，网站没有撤销删除的入口。

增删后题号和目录会自动更新，访客刷新即可看到。内置题目的删除记录只控制展示，原始素材仍在仓库及静态资源中。在线新增的题目和专题结构按专题保存在 SQLite 的 `site_edits` 中，使用 `b` 加专题编号作为键。首页索引只读取结构和标题，正文随专题加载。每个专题的新增数据和结构合计上限为 1,750,000 字节。维护源码时应保留原专题编号和题目 ID。

## 日常维护

- 修改题目、代码和题解时，登录新机上的站长账号，点「保存到网站」。内容直接写入 ECS 数据库。点击「运行」只执行当前代码。
- 推送到 `main` 后，[GitHub Actions](.github/workflows/deploy.yml) 自动构建、测试并发布到阿里云 ECS。完成后校验线上版本、首页和题库接口。可在 [Actions](https://github.com/cvrlss/juanjuan-space/actions/workflows/deploy.yml) 查看结果或手动重跑。
- 更新时保留现有数据库。发布包只含应用、静态文件和校验清单，站长密码、学习记录、私钥都不进入仓库或发布包。

## 目录

| 目录 | 内容 |
| --- | --- |
| [frontend/src](frontend/src/) | 浏览器入口 `main.ts`，页面在 `views`，复用组件在 `components`，页面切换与按需加载在 `router` |
| [frontend/src/stores](frontend/src/stores/) | 题库、学习进度、本地空间和备份校验 |
| [frontend/src/composables](frontend/src/composables/) | 搜索、目录、答题和算法分栏交互 |
| [frontend/src/services](frontend/src/services/) | 分组加载、编辑、发布及导出。HTTP 请求通过 [api](frontend/src/api/) 发送 |
| [frontend/src/features](frontend/src/features/) | 各模块的操作处理及弹窗，保留原有 JavaScript 逻辑 |
| [frontend/src/writer](frontend/src/writer/) | 按需加载的 Tiptap 富文本与 CodeMirror Java 编辑器 |
| [backend](backend/) | 公共路由、会话、请求校验、数据库读写与建表脚本 |
| [server](server/) | ECS 应用、SQLite 适配、Java 运行器、Nginx 和系统服务 |
| [content/interview](content/interview/) | 后端和 Agent 专题 Markdown 及固定编号表 |
| [content/algorithm](content/algorithm/) | Hot 100、CodeTop 补充题、Java 代码、插图和频度快照 |
| [content/claude-code](content/claude-code/) | 教程、复习题与插图 |
| [scripts](scripts/) | 题库转换、构建组装、Cloudflare 配置和正式站点验证 |
| [tests](tests/) | 兼容性、浏览器交互和临时 D1 集成测试 |
| [docs](docs/) | [使用说明](docs/使用说明.md)及课程核对记录 |
| [.github/workflows/deploy.yml](.github/workflows/deploy.yml) | 推送到主分支后的构建与发布流程 |

## 数据与构建

- `scripts/content.py` 调用 `build_bank.py`、`build_algo.py` 和 `build_course.py`，生成内容目录、分组数据、搜索索引和 D1 字段清单。Vite 从 `frontend/src/main.ts` 分别构建在线与离线脚本。`scripts/assemble.py` 组装 `backend/public` 和 `build/卷卷空间.html`。这两个输出均由构建生成，直接修改会被覆盖。
- ECS 上的 `server/app.mjs` 把 `/api/*` 请求交给 `backend/routes`。`middleware` 检查请求与会话，`services` 处理内容约束与账号凭据，`repositories` 通过 `server/sqlite.mjs` 读写 SQLite。空库按顺序使用 `backend/migrations` 中的脚本初始化。
- 首页读取轻量目录和版本摘要。进入专题、章节或单道算法题时，浏览器并行加载静态内容与对应的公开修改。同一标签页刷新时按版本复用公开修改。全文搜索在 Web Worker 内执行，搜索和导出需要完整公开修改时才读取全量快照。
- 网站只在 SQLite 的 `site_edits` 中保留每个条目的最新公开内容，不提供历史恢复。`rev` 仅用于判断缓存是否过期和处理并发编辑。两台设备同时编辑时，旧版本提交会被拒绝，草稿留在本机。
- 单文件不请求网站接口。个人备份包含当前学习空间的记录。要带走网站公开修改，在网站设置中选择「导出修订版网页」。

### 内容标识

八股复习卡的顺序、章节和目录短标题由 `scripts/topic_layouts.py` 配置。MySQL 和 Redis 的特殊编排保留在 `scripts/study_cards.py`。配置使用原题永久 ID，一组 ID 共用一张复习卡，小问保留独立编辑入口。调整目录时保持题目源文件中的 ID 不变，例如 `12-7` 已显示在 JavaSE 中，原题仍保存在 Java 集合的源文件里。新增原题后请同步添加目录条目，运行构建检查遗漏和重复。

后端最后 9 个专题按面试精简版保留 60 题。合并为单一答案的题目沿用首题 ID，旧小问及被合并的题号保存在 `content/interview/retired.json` 的 `merged` 中，供旧收藏、掌握记录和阅读位置定位。筛掉的题号在 `removed` 中保留，均不得复用。27 道筛除题对应 28 个原始 ID，其中一题包含两个小问。

`content/interview/bank.json` 中的专题编号固定。八股标题后的 `<!-- q:13-0 -->` 和插图后的 `<!-- pic:0 -->` 与内容一起移动。新题使用该专题下从未使用过的编号。可以在同一专题内调序。Claude Code 的 `<!-- s:0-0 -->` 固定小节编号，`<!-- b:0 -->` 固定小节中的内容块编号。算法以力扣题号为准。不要重用旧编号或直接跨专题改号。

`tests/legacy.json` 记录迁移前的字段和长度限制。构建时核对该清单并测试插入和重排。删除旧条目、跨专题合并或变更字段前需先设计数据迁移，避免旧进度或已发布的内容失去对应关系。

## 本地构建与测试

使用 Python 3.13、Node.js 24、npm 和 Google Chrome。建议先启用独立的 Python 虚拟环境。在仓库根目录执行以下命令。

```sh
python -m pip install -r requirements.txt
npm ci --no-audit --no-fund --ignore-scripts
npm --prefix frontend/src/writer ci --no-audit --no-fund --ignore-scripts
npm --prefix backend ci --no-audit --no-fund --ignore-scripts
python build.py
python tests/smoke.py
```

直接打开 `build/卷卷空间.html` 可以离线阅读。浏览器测试会在回环地址启动临时 HTTPS 服务，用随机站长密码初始化隔离的本地 D1，结束后清理。单独运行 `node tests/browse.cjs` 可用临时浏览器只读检查正式站点。

要本地调试带后端的版本，可以使用独立的本地 D1 数据库。下列命令只创建本地表，不会导入生产账号或线上数据。启动前需先完成构建。

```sh
python scripts/configure.py --local
cd backend
npx --no-install wrangler d1 execute juanjuan-study --local --file migrations/0001_initial.sql
npx --no-install wrangler d1 execute juanjuan-study --local --file migrations/0002_latest_only.sql
npx --no-install wrangler d1 execute juanjuan-study --local --file migrations/0003_learning.sql
npx --no-install wrangler pages dev public --ip 127.0.0.1 --port 8789 --local-protocol https
```

## 访问和部署权限

网站登录、[手工 SSH 部署和 GitHub 自动发布](server/deploy/README.md)各自使用独立凭据。构建和测试阶段没有生产发布凭据。本地 D1 模拟器只用于兼容性测试。

## 内容与依赖

Hot 100 题面和标签参考 [LC100-ACM](https://github.com/lysheon/LC100-ACM)，保留[原许可](content/algorithm/LICENSE-LC100-ACM.txt)。频度来自 [CodeTop](https://codetop.cc/home/)。补充题解保留对应的力扣官方参考链接。Claude Code 学习手册的[参考来源](content/claude-code/sources.json)随内容保存。`frontend/src/assets/vendor/LICENSE` 是随附的 markdown-it 许可。
