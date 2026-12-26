# 卷卷空间 ECS 部署密钥

适用于北京 ECS `47.93.144.215`。网站账号、私有浏览账号 `jjviewer` 和部署账号 `jjdeploy` 各自独立。

## GitHub 自动发布

推送到 `cvrlss/juanjuan-space` 的 `main` 分支，或在 [Actions](https://github.com/cvrlss/juanjuan-space/actions/workflows/deploy.yml) 为该分支选择 Run workflow。

1. GitHub 托管的构建机运行构建、浏览器测试和部署测试。只上传校验通过的应用包，保留一天。测试用本地 D1，不连接生产数据库。
2. 独立发布任务从同一次运行取回制品，核对归档摘要和最新主分支提交。仅发布步骤使用 `ecs-production` 环境的 `ECS_PUBLISH_TOKEN`。环境策略只放行 `main` 分支。Windows 私钥留在本机。
3. Nginx 在现有 HTTPS 入口认证 `/_juanjuan/release`，经本机 Unix 套接字唤起 `juanjuan-ci@.service`。服务以 `jjdeploy` 运行，核对请求和包摘要，再调用现有受限部署程序。相同清单跳过上传和重启。常规更新只切换网站版本并重启 Node，内部健康检查失败会尝试回退。
4. 工作流再次读取活动版本，核对发布清单、公开首页和题库索引。外部验证失败会标红，先查询线上状态再重试。回退代码可在主分支还原对应提交，再走同一流程。不要用旧提交的任务覆盖新版本。

### 已打开的标签页

自动发布使用 `python -B server/pack.py --keep-previous`。手动升级现有站点时也使用此命令。构建机只读访问正式站首页和公开资源，核对摘要后将上一套前端独有的 JS、CSS 加入包内。相同前端重复发布时沿用原来的兼容文件。跨过多个前端版本的旧标签页可能仍需保存草稿后刷新。

资源清单保存在 `public/assets/chunks-<首页 SHA256>.json`。`bootstrap-assets.json` 只为首个没有清单的旧版本提供摘要。遇到缺失、校验失败或打包期间线上版本改变，先核查活动版本再重跑。无参数的 `python server/pack.py` 可供离线测试和全新安装使用，不读取线上资源。

### 维护与凭据

数据库、Java 沙箱、系统服务、证书和 Nginx 配置均在发布包之外。这些组件的修改要单独安排。保留用于回退的版本，定期检查服务器磁盘空间。维护时可查看 `journalctl -u 'juanjuan-ci@*'`。发布入口正常时，未认证请求返回 401。切勿把生产凭据写入日志、URL 或源码。

服务器初始化只需一次。`install-ci.sh` 是模板，依赖已经安装的 `gate.py`。`render_ci.py` 从标准输入读取一次性生成的 36 个随机字节的 Base64URL 编码，从参数读取已核验的 ECS 主机公钥指纹和输出路径。安装文件只有认证校验值。对应的原始随机值单独加密写入 GitHub 的生产环境密钥。渲染后的安装命令不入库。撤销自动部署时，停用服务器的 `juanjuan-ci.socket`，移除对应 Nginx 精确匹配路径并验证、重载配置，同时撤销 GitHub 环境凭据。

## 在这台 Windows 电脑上使用

在仓库根目录执行以下命令。使用生成密钥的 Windows 账户及已安装 Paramiko 和 pywin32 的 Python 3.13。

```powershell
# 离线检查能否解密，核对本机公钥和 ECS 主机指纹
python -E -P -B server/deploy/windows.py local-check

# 只读检查当前版本和后端公开接口
python -E -P -B server/deploy/windows.py status
```

以下两条命令使用已有的 `build/juanjuan-release.tar.gz`。构建和测试按上级目录的 README 执行，确认生成的包属于要发布的版本。客户端不会自动重新构建。

```powershell
# 上传并在临时目录验证发布包，完成后清理临时副本
python -E -P -B server/deploy/windows.py verify

# 正式发布。只在明确要上线时运行
python -E -P -B server/deploy/windows.py deploy
```

发布时只替换 `/var/www/juanjuan-space/current` 软链接，随后重启 `juanjuan.service` 并检查公开题库接口。健康检查失败会尝试切回旧版本。版本回退不撤销数据写入，涉及数据库结构的变更须另行备份并确认兼容性。部署成功后还需核对公网首页和功能。单独重启仅在需要时使用 `python -E -P -B server/deploy/windows.py restart`。

客户端只对建立 TCP 连接期间的超时和连接重置进行重试，最多尝试四次。签名验证失败或发布途中断线时，先查状态，避免重复操作。客户端只认本机固定的服务器主机公钥，指纹变化应先核实原因。

## 权限边界

- 本机 `%LOCALAPPDATA%\Juanjuan-Deploy\` 包含 Windows DPAPI 加密的 `deploy.dpapi`、公钥 `deploy.pub` 和固定主机密钥 `known_hosts`。不要复制或上传此目录。更换电脑或 Windows 用户时应单独授权新的公钥。
- 同一 Windows 用户下的程序也可能使用部署权限。该密钥可发布网站后端代码，能够影响应用可访问的数据，应视为生产凭据。
- 服务器的 `/var/lib/jjdeploy/.ssh/authorized_keys` 由 root 管理。受限密钥只能调用 `/usr/local/libexec/juanjuan-deploy.py`。不提供交互终端、转发、SFTP、任意 sudo 或 Docker 权限。
- 发布目录在 `/var/www/juanjuan-space/by-jjdeploy/`。成功发布的版本会保留，更新时留意磁盘余量。旧版本清理要避开当前版本和计划保留的回退版本。
- 吊销时在云助手中以管理权限核对公钥指纹，移除该专用授权文件中的对应公钥并终止该账号的存量会话。不要改动 `current`、发布目录、网站账号或其他 SSH 密钥。

## 开通与测试

模板 `install.sh` 不能直接执行。在指定 Windows 电脑上用 `python -I -B server/deploy/render.py ../outputs/juanjuan-ecs-deploy-key.sh` 生成含公钥的完整命令。此步骤只使用公开密钥信息。云助手应在目标实例上以 root 运行生成的文件，核对最后的 `JJ_KEY_INSTALLED` 指纹，然后从本机执行 `status`。只有远程验证返回 `JJ_DEPLOY_READY` 才能确认本机已接入。

用 `python -E -P -B tests/deploy_key.py` 运行本地检查。测试不会连接生产机。
