# 卷卷空间独立服务器版

当前生产站运行于 Ubuntu 22.04 x86_64。公网 Nginx 负责 HTTPS，Node 只监听 `127.0.0.1:8941`。推送到 `main` 会触发 [GitHub 自动发布](deploy/README.md)。线上数据库和 Java 运行器独立于每次发布。下文的 `127.0.0.1:443` 和 `127.0.0.1:19662` 为单独的本机验收和双机访问入口。

## 两台电脑访问

启用设备授权后，两台电脑都可以打开 `http://juanjuan.localhost:19662/`。浏览器到本机 SSH 客户端这一段走回环地址，电脑到阿里云 ECS 这一段通过 SSH 加密。普通网页流量不经过这条连接。建议使用新版 Edge 或 Chrome。首次在每台电脑上使用时，需分别登录站长账号。原网址的浏览器草稿不会自动出现在新地址。

- Windows 双击桌面入口。启动脚本读取当前用户 `%LOCALAPPDATA%\Juanjuan-Private` 下的设备密钥和主机公钥。
- Mac 在访达解压专用包并双击「打开卷卷空间.command」。按终端提示输入独立的设备解锁码。加密密钥和主机公钥保存在 `~/.ssh/juanjuan-space/` 下。断开连接后再次打开启动文件即可。
- 每台电脑对应 `/etc/ssh/juanjuan-viewer.keys` 中的一条公钥。只允许 jjviewer 向指定的网站端口转发，不提供登录终端。配置模板在 `private/sshd.conf`。添加公钥时每行使用 `restrict,port-forwarding,permitopen="127.0.0.1:19662"` 限制范围，文件归 root 所有，网站用户不可写。设备密钥、解锁码及连接包均不进入源码库。
- 设备丢失时，管理员移除该设备公钥，并断开对应的存量 SSH 连接。如果设备内还保存着站长会话，另行撤销该会话。

## 使用

登录站长后，进入「算法」，打开单题，在代码栏或编辑器中点击「运行」。服务会编译当前 Java 21 源码，执行唯一的 `public static void main(String[] args)`。可在 `main` 中换样例。无标准输入框和隐藏用例判题。运行会将代码发送到本机独立容器，只有点「保存到网站」才更新公开代码。退出后访客看不到运行按钮。

## 文件与服务

| 位置 | 用途 |
| --- | --- |
| `/var/www/juanjuan-space/current` | 指向已校验的发布目录，含 public、app.mjs 和 SHA256SUMS |
| `/var/lib/juanjuan/site.sqlite` | 由 juanjuan 账户读写的独立 SQLite 库，权限 0600。更新应用时保留 |
| `/opt/juanjuan/node` | Node.js 22，使用内置 node:sqlite，验收版本为 22.24.0 |
| `/etc/juanjuan/https.conf` | 独立 Nginx 配置，证书和私钥只在服务器上 |
| `/var/www/juanjuan-space/runner` | 由 root 管理的 worker.py、Run.java 和 make-image.sh |
| `/etc/systemd/system/juanjuan*` | 网站、HTTPS 和 Java 任务服务，模板见本目录 systemd |

站点复用 `backend/routes`。只有独立服务器注入 Java 运行能力。运行前检查请求来源和站长会话。Node 通过权限为 0600 的 Unix 套接字提交源码，网站用户没有 Docker 权限。每次任务使用无网络、非特权用户、只读根目录的临时容器。当前配置为单任务、0.8 核、384 MiB、10 秒、32 KiB 输出，源码最多 192000 字节。任务结束或中止后移除容器。

## 更新与复核

按仓库根目录 README 安装依赖。构建和检查使用以下命令。

```sh
npm run typecheck
python build.py
python tests/smoke.py
python server/pack.py
```

将 `build/juanjuan-release.tar.gz` 解压到全新的 releases 子目录，执行 `sha256sum --check --quiet SHA256SUMS`。发布包不包含站长、数据库、私钥和系统服务配置。切换 current 软链接后重启 juanjuan.service。若需要回退应用，可将链接切回原目录再重启。涉及表结构变化时，先用 SQLite 的备份接口创建一致性备份并核对兼容性。

SQLite 有待执行的迁移时，服务会先用 `VACUUM INTO` 在数据库旁生成一份仅服务账号可读写的快照，文件名形如 `site.sqlite.pre-v10-<随机编号>.bak`。服务校验完整性后才开始迁移。版本 2 会逐行核对账号、会话、限流、学习记录和公开修改。版本 3 仅在消息队列第 5、6 题和目录仍匹配误操作时的版本时，恢复第 6 题原文并把重复消费的新版答案放回第 5 题。版本 4 仅对 JUC 中版本号和正文摘要均匹配的 4 条旧答案改用新版 Markdown，保留自定义标题和题目结构。版本 5 按同样的版本号和正文摘要核对 MySQL 手撕与 MyBatis 的 6 份已发布答案，清除 4 份旧正文覆盖和 2 份已筛除的答案，保留更新的编辑。版本 6 仅向版本号与代码摘要均匹配的 7 条 Java 手改记录追加注释，保留原有覆盖和题解。版本 7 仅在版本号和代码摘要均匹配时移除第 5、200 题的旧代码覆盖，显示已恢复的中心扩展和递归 DFS。版本 8 仅在版本号和代码摘要均匹配时，将第 25、206 题已保存示例中的建链表步骤提取为 `buildList()`，保留手改算法。版本 9 核对第 3、15、25、146、206、215 题已保存题解的版本号和正文摘要，匹配时才改用分步题解和示例推演，不修改 Java 记录。版本 10 仅在版本号和代码摘要均匹配时，更新第 33 题手改记录中的中点公式和第 215 题手改记录中的入队方法，保留原注释和两条记录。其他字段及后续编辑保留。正常重启不会重复备份。快照含隐私数据，保留在服务器私有目录，勿上传或放到网站目录。恢复时要先停服，另存当前数据库及其 WAL 和 SHM 文件，检查快照完整性后再以服务账号恢复，避免混用旧的旁路文件。

修改运行器时单独部署 `server/java`，在服务器上执行 `bash /var/www/juanjuan-space/runner/make-image.sh`。它使用 Ubuntu 的软件源及 Docker 构建本地镜像，下一次任务生效。修改 systemd 文件后执行 daemon-reload，修改 Nginx 配置后先校验配置再重载。

```sh
systemctl is-active juanjuan.service juanjuan-https.service juanjuan-java.socket
curl --noproxy '*' --cacert /etc/juanjuan/acceptance.pem https://127.0.0.1/healthz
ss -lnt
```

`tests/server-java.cjs` 会写入测试题解和代码，只在独立测试库运行。通过 SSH 将测试服务转发到 `https://127.0.0.1:19661/`，设置 BASE、E2E_PASSWORD 与 E2E_DIR 后执行 `node tests/server-java.cjs`。用 `tests/browse.cjs` 中的 browse 进行访客只读验证。

## 数据切换

管局审核通过后，在运行 `python build.py` 的环境中将 `VITE_ICP_NUMBER` 设为该网站获批的完整 ICP 备案号，再打包。首页底部会显示备案号并链接至工信部。未设置时和离线版均不显示。切勿使用订单号、示例编号或其他网站的备案号。

新机已导入站长账号、公开修改和学习记录。开始在新机上编辑或学习后，以 ECS 的 site.sqlite 为准。旧站数据独立，不再自动导入。切换域名时保留现有 SQLite 库，先做一致性备份并执行 `PRAGMA integrity_check`。如果旧站仍有单独保存的改动，先逐项比对，避免整库覆盖。浏览器未同步的草稿留在原设备。
