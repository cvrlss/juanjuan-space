# 卷卷空间

[打开网站](https://www.juanjuan.bond/) · [查看自动发布记录](https://github.com/cvrlss/juanjuan-space/actions/workflows/deploy.yml)

卷卷空间提供后端和 Agent 面试题、Claude Code 学习手册、Hot 100 和 CodeTop 练习。首页按需加载内容。访客可以直接学习，收藏、进度和个人笔记保存在浏览器中。站长可在网站编辑公开内容，修改保存在 Cloudflare D1。

## 日常发布

1. 修改源码或题库，提交并推送到 `main`。
2. 打开 [GitHub Actions](https://github.com/cvrlss/juanjuan-space/actions/workflows/deploy.yml) 查看执行情况。工作流会安装锁定的依赖、构建网页、校验资源、编译 Pages Functions，并在 Chrome 中测试手机和桌面布局、旧备份、离线导出、站长保存、双端冲突和版本恢复。
3. 检查通过且密钥齐全时，工作流将静态资源和 Functions 一起发布到 Cloudflare Pages 的 `juanjuan` 项目。发布后会检查正式域名的首页、题目数据和访客接口。以运行摘要中的「已发布并验证」为准。

需要重新发布时，打开工作流，选择 **Run workflow**，分支选 `main`。旧提交的工作流重跑时会检查当前分支，避免把后来发布的更新覆盖。要回退代码，可以撤销相应提交并将新提交推送到 `main`。

网页内由站长保存的公开修改优先于仓库内相同字段的默认内容。发布不会清空 D1、重建站长账号或重置密码。仓库没有保存线上数据库、站长密码或个人学习记录。

## 目录

| 目录 | 内容 |
| --- | --- |
| [src](src/) | 网页源码、样式、图形、离线构建器和[使用说明](src/使用说明.md) |
| [src/笔记](src/笔记/) | 按专题组织的面试题 Markdown |
| [src/Claude Code](src/Claude%20Code/) | 教程、复习题与插图 |
| [src/Hot100](src/Hot100/) | Hot 100、CodeTop 补充题、Java 代码和频度快照 |
| [src/ui](src/ui/) | Vue 3 组件，包含导航、首页、八股专题、课程列表、算法筛选和编辑历史 |
| [src/features](src/features/) | 进入对应模块时才加载的阅读和练习逻辑 |
| [src/services](src/services/) | TypeScript 数据模型、导航、分组加载、全文搜索、历史和导出 |
| [src/writer](src/writer/) | Tiptap 富文本与 CodeMirror Java 编辑器 |
| [scripts](scripts/) | 本地测试、临时 D1 和线上验证 |
| [pages](pages/) | 站长功能、Functions、数据库表结构和 Wrangler 配置模板 |
| [.github/workflows/deploy.yml](.github/workflows/deploy.yml) | 推送到主分支后的构建与发布流程 |

## 数据与构建

- `src/content.py` 读取题库、Markdown 和图片，生成共用内容目录、分组数据、全文索引及 D1 字段清单。Vite 从 `src/entry.ts` 分别构建网页和离线脚本。`pages/build.py` 使用具名模板组合资源，输出 `pages/public` 和 `src/卷卷空间.html`。
- 首页读取轻量目录和版本摘要。进入专题、章节或单道算法题时，浏览器并行加载静态内容与对应的公开修改。同一标签页刷新时按版本复用公开修改。全文搜索在 Web Worker 内执行，搜索和导出需要完整公开修改时才读取全量快照。
- 站长保存后，已修改条目旁可打开「编辑历史」。有两个以上网站版本时，可对比并恢复旧版本。恢复会新建一版。两台设备同时编辑时，旧版本提交会被拒绝，草稿留在本机。
- 单文件不请求网站接口。个人备份只包含浏览器里的记录。要带走网站公开修改，在网站设置中选择「导出修订版网页」。

### 内容标识

`src/bank.json` 中的专题编号固定。八股标题后的 `<!-- q:13-0 -->` 和插图后的 `<!-- pic:0 -->` 与内容一起移动。新题使用该专题下从未使用过的编号。可以在同一专题内调序。Claude Code 的 `<!-- s:0-0 -->` 固定小节编号，`<!-- b:0 -->` 固定小节中的内容块编号。算法以力扣题号为准。不要重用旧编号或直接跨专题改号。

`tests/legacy.json` 记录迁移前的字段和长度限制。构建时核对该清单并测试插入和重排。删除旧条目、跨专题合并或变更字段前需先设计数据迁移，避免旧进度或已发布的内容失去对应关系。

## 本地构建与测试

使用 Python 3.13、Node.js 24、npm 和 Google Chrome。建议先启用独立的 Python 虚拟环境。在仓库根目录执行以下命令。

```sh
python -m pip install -r requirements.txt
npm ci --no-audit --no-fund --ignore-scripts
npm --prefix src/writer ci --no-audit --no-fund --ignore-scripts
npm --prefix pages ci --no-audit --no-fund --ignore-scripts
python build.py
python scripts/smoke.py
```

直接打开 `src/卷卷空间.html` 可以离线阅读。浏览器测试会在回环地址启动临时 HTTPS 服务，用随机站长密码初始化隔离的本地 D1，结束后清理。单独运行 `node scripts/browse.cjs` 可用临时浏览器只读检查正式站点。

要本地调试带后端的版本，可以使用独立的本地 D1 数据库。下列命令只创建本地表，不会导入生产账号或线上数据。启动前需先完成构建。

```sh
python scripts/configure.py --local
cd pages
npx --no-install wrangler d1 execute juanjuan-study --local --file schema.sql
npx --no-install wrangler pages dev public --ip 127.0.0.1 --port 8789 --local-protocol https
```

## 发布权限

现有站点使用 [Cloudflare Pages 的 Direct Upload 持续集成方式](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)。在仓库的 **Settings → Secrets and variables → Actions** 中维护下列 Repository secrets。

| 名称 | 用途 |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare 目标账户的 Pages 编辑权限 |
| `CLOUDFLARE_ACCOUNT_ID` | 站点所在账户的标识 |
| `CLOUDFLARE_D1_DATABASE_ID` | 已有数据库 `juanjuan-study` 的标识，绑定名为 `DB` |

缺少密钥时，工作流只构建和测试，在运行摘要中给出提示。补齐密钥后手动运行一次工作流即可。工作流不会执行生产数据库初始化或迁移。`pages/wrangler.json` 在运行时生成，部署必须在 `pages` 目录下执行才能包含 Functions。

## 内容与依赖

Hot 100 题面和标签参考 [LC100-ACM](https://github.com/lysheon/LC100-ACM)，保留[原许可](src/Hot100/LICENSE-LC100-ACM.txt)。频度来自 [CodeTop](https://codetop.cc/home/)。补充题解保留对应的力扣官方参考链接。Claude Code 学习手册的[参考来源](src/Claude%20Code/sources.json)随内容保存。`src/LICENSE` 是随附的 markdown-it 许可。
