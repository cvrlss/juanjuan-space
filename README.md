# 卷卷空间

[打开网站](https://www.juanjuan.bond/) · [查看自动发布记录](https://github.com/cvrlss/juanjuan-space/actions/workflows/deploy.yml)

卷卷空间提供后端和 Agent 面试题、Claude Code 学习手册、Hot 100 和 CodeTop 练习。首页按需加载内容。访客可以直接学习，收藏、进度和个人笔记保存在浏览器中。站长可以编辑公开内容。登录 admin 后，个人学习记录也会自动同步到 Cloudflare D1，公开内容和个人记录分开保存。

## 跨设备学习

- 在电脑或手机的「学习设置」登录 admin。足迹、上次阅读位置、收藏、掌握程度、课程笔记、自建模块、计划和空间标题会同步。未保存的编辑器草稿、显示偏好和筛选条件留在设备上。
- 只有确认属于自己的旧记录才使用「学习设置 → 合并本机旧记录」。合并补齐缺少的记录，已有云端进度优先，访客原件仍留在浏览器。退出后显示本机访客记录。备份恢复会替换当前记录，登录时也会同步到其他设备。
- 页面先显示，确认站长会话后才加载同步代码。修改默认合并 800 毫秒后提交，切回页面、恢复网络或在设置中点「立即同步」会检查最新版本。前台页面每 30 秒检查一次，版本相同时不返回个人内容。离线修改暂存在本机，确认「已同步」后再清理浏览器数据。
- 个人接口 `/api/learning` 要求有效站长会话。只提交变化的记录，版本冲突时读取最新数据并合并。个人记录使用 `site_learning` 的单独一行，序列化后上限为 1,750,000 字节。超出时保留待同步记录并提示备份。旧库首次收到授权请求时自动创建新表，不改动原有数据。

## 管理八股题库

站长在专题列表左侧或卡片右上角按住六点手柄即可拖动，松开后自动保存到网站。拖动中按 Esc 可以取消，聚焦手柄后也可按方向键逐项移动。后端和 Agent 分别排序，访客刷新后可见。学习进度页、专题翻页与离线导出沿用该顺序。

登录站长账号，进入专题阅读页。专题顶部的「新增题目」会把题加到末尾。单题右上角的「管理」可以在下方插入题目、增加小问或删除整题。要保留主问题，先编辑并保存需要保留的答案，再点目标小问右侧的垃圾桶。确认删除前请核对弹窗里的题干，网站没有撤销删除的入口。

增删后题号和目录会自动更新，访客刷新即可看到。内置题目的删除记录只控制展示，原始素材仍在仓库及静态资源中。在线新增的题目和专题结构按专题保存在 D1 的 `site_edits` 中，使用 `b` 加专题编号作为键。首页索引只读取结构和标题，正文随专题加载。每个专题的新增数据和结构合计上限为 1,750,000 字节。维护源码时应保留原专题编号和题目 ID。

## 日常发布

1. 修改源码或题库，提交并推送到 `main`。
2. 打开 [GitHub Actions](https://github.com/cvrlss/juanjuan-space/actions/workflows/deploy.yml) 查看执行情况。工作流会安装锁定的依赖、构建网页、校验资源、编译 Pages Functions，并在 Chrome 中测试手机和桌面布局、旧备份、离线导出、站长保存、双端冲突和刷新同步。
3. 检查通过且密钥齐全时，工作流将静态资源和 Functions 一起发布到 Cloudflare Pages 的 `juanjuan` 项目。发布后会检查正式域名的首页、题目数据和访客接口。以运行摘要中的「已发布并验证」为准。

需要重新发布时，打开工作流，选择 **Run workflow**，分支选 `main`。旧提交的工作流重跑时会检查当前分支，避免把后来发布的更新覆盖。要回退代码，可以撤销相应提交并将新提交推送到 `main`。

刷新后，网站已发布的条目按当前公开版本显示，未修改的字段沿用内置内容。完整同步后，浏览器清除同一条目的旧本机副本，不影响个人笔记和进度。发布不会清空 D1、重建站长账号或重置密码。仓库没有保存线上数据库、站长密码或个人学习记录。

## 目录

| 目录 | 内容 |
| --- | --- |
| [frontend/src](frontend/src/) | 浏览器入口 `main.ts`，页面在 `views`，复用组件在 `components`，页面切换与按需加载在 `router` |
| [frontend/src/stores](frontend/src/stores/) | 题库、学习进度、本地空间和备份校验 |
| [frontend/src/composables](frontend/src/composables/) | 搜索、目录、答题和算法分栏交互 |
| [frontend/src/services](frontend/src/services/) | 分组加载、编辑、发布及导出。HTTP 请求通过 [api](frontend/src/api/) 发送 |
| [frontend/src/features](frontend/src/features/) | 各模块的操作处理及弹窗，保留原有 JavaScript 逻辑 |
| [frontend/src/writer](frontend/src/writer/) | 按需加载的 Tiptap 富文本与 CodeMirror Java 编辑器 |
| [backend](backend/) | Cloudflare Pages Functions 入口、路由、请求校验、会话、业务逻辑、D1 读写与建表脚本 |
| [content/interview](content/interview/) | 后端和 Agent 专题 Markdown 及固定编号表 |
| [content/algorithm](content/algorithm/) | Hot 100、CodeTop 补充题、Java 代码、插图和频度快照 |
| [content/claude-code](content/claude-code/) | 教程、复习题与插图 |
| [scripts](scripts/) | 题库转换、构建组装、Cloudflare 配置和正式站点验证 |
| [tests](tests/) | 兼容性、浏览器交互和临时 D1 集成测试 |
| [docs](docs/) | [使用说明](docs/使用说明.md)及课程核对记录 |
| [.github/workflows/deploy.yml](.github/workflows/deploy.yml) | 推送到主分支后的构建与发布流程 |

## 数据与构建

- `scripts/content.py` 调用 `build_bank.py`、`build_algo.py` 和 `build_course.py`，生成内容目录、分组数据、搜索索引和 D1 字段清单。Vite 从 `frontend/src/main.ts` 分别构建在线与离线脚本。`scripts/assemble.py` 组装 `backend/public` 和 `build/卷卷空间.html`。这两个输出均由构建生成，直接修改会被覆盖。
- 仅 `/api/*` 进入后端。`backend/functions/api/[[path]].js` 把请求交给 `routes`。`middleware` 负责请求与会话检查，`services` 处理内容约束与账号凭据，`repositories` 负责 D1 查询和写入。`migrations/0001_initial.sql` 用于空库初始化。
- 首页读取轻量目录和版本摘要。进入专题、章节或单道算法题时，浏览器并行加载静态内容与对应的公开修改。同一标签页刷新时按版本复用公开修改。全文搜索在 Web Worker 内执行，搜索和导出需要完整公开修改时才读取全量快照。
- 网站只在 D1 的 `site_edits` 中保留每个条目的最新公开内容，不提供历史恢复。`rev` 仅用于判断缓存是否过期和处理并发编辑。两台设备同时编辑时，旧版本提交会被拒绝，草稿留在本机。
- 单文件不请求网站接口。个人备份包含当前学习空间的记录。要带走网站公开修改，在网站设置中选择「导出修订版网页」。

### 内容标识

八股复习卡的顺序、章节和目录短标题由 `scripts/topic_layouts.py` 配置。MySQL、MySQL 高频重点手撕和 Redis 的特殊编排保留在 `scripts/study_cards.py`。配置使用原题永久 ID，一组 ID 共用一张复习卡，小问保留独立编辑入口。调整目录时保持题目源文件中的 ID 不变，例如 `12-7` 已显示在 JavaSE 中，原题仍保存在 Java 集合的源文件里。新增原题后请同步添加目录条目，运行构建检查遗漏和重复。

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

## 发布权限

现有站点使用 [Cloudflare Pages 的 Direct Upload 持续集成方式](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)。在仓库的 **Settings → Secrets and variables → Actions** 中维护下列 Repository secrets。

| 名称 | 用途 |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare 目标账户的 Pages 编辑权限 |
| `CLOUDFLARE_ACCOUNT_ID` | 站点所在账户的标识 |
| `CLOUDFLARE_D1_DATABASE_ID` | 已有数据库 `juanjuan-study` 的标识，绑定名为 `DB` |

缺少密钥时，工作流只构建和测试，在运行摘要中给出提示。补齐密钥后手动运行一次工作流即可。工作流不会执行生产数据库初始化或迁移。`backend/wrangler.json` 在运行时生成，部署必须在 `backend` 目录下执行才能包含 Functions。

## 内容与依赖

Hot 100 题面和标签参考 [LC100-ACM](https://github.com/lysheon/LC100-ACM)，保留[原许可](content/algorithm/LICENSE-LC100-ACM.txt)。频度来自 [CodeTop](https://codetop.cc/home/)。补充题解保留对应的力扣官方参考链接。Claude Code 学习手册的[参考来源](content/claude-code/sources.json)随内容保存。`frontend/src/assets/vendor/LICENSE` 是随附的 markdown-it 许可。
