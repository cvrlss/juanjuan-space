# 卷卷空间独立服务器版

本目录供 Ubuntu 22.04 x86_64 上的私下验收使用。Nginx 仅监听 `127.0.0.1:443`，Node 仅监听 `127.0.0.1:8941`。通过已授权的 SSH 本地转发访问。保持公网网站、域名解析和原有 Pages 流程独立。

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
