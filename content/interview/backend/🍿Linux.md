# 🍿Linux

## <span style="color:#2058a8">1.</span> <span style="color:#1c304b">Linux 常用命令有哪些？</span> <!-- q:25-0 -->

| 用途 | 常用命令 |
| --- | --- |
| 定位目录 | `pwd` 看当前路径，`ls -la` 看详细列表和隐藏文件，`cd` 切换目录 |
| 管理文件 | `touch` 创建文件或更新时间，`mkdir` 建目录，`cp` 复制，`mv` 移动或改名，`rm` 删除 |
| 查看内容 | `cat` 打印全文，`less` 或 `more` 分页，`head` 看开头，`tail` 看末尾 |
| 定位日志 | `tail -f app.log` 持续查看新增日志，`grep 'ERROR' app.log` 筛选错误行 |
| 编辑文件 | `vim`、`nano` |
| 管理权限 | `chmod` 改权限，`chown` 改所有者，`chgrp` 改所属组 |

## <span style="color:#2058a8">2.</span> <span style="color:#1c304b">如何创建、删除、重命名文件和目录？</span> <!-- q:25-1 -->

| 操作 | 文件 | 目录 |
| --- | --- | --- |
| 创建 | `touch a.txt` | `mkdir -p logs/app`，自动补齐父目录 |
| 重命名 | `mv a.txt b.txt` | `mv logs archive`，目标名尚不存在 |
| 移动 | `mv a.txt logs/` | `mv logs backup/`，目标目录已存在 |
| 删除 | `rm -i a.txt`，删除前确认 | `rmdir logs` 只删空目录，`rm -ri logs` 递归删除并逐项确认 |

`touch` 遇到已有文件会更新它的时间戳，保留原内容。`mv` 在同一目录下换名字就是重命名。

## <span style="color:#2058a8">3.</span> <span style="color:#1c304b">软链接和硬链接有什么区别？</span> <!-- q:25-4 -->

**硬链接给同一个文件再起一个名字，软链接保存一条指向目标的路径。**

| 对比 | 硬链接 | 软链接 |
| --- | --- | --- |
| 命令 | `ln a.txt hard` | `ln -s a.txt soft` |
| 底层 | 与原文件共享同一个 inode | 有自己的 inode，保存目标路径 |
| 跨文件系统 | 不支持 | 支持 |
| 链接目录 | 通常不允许 | 允许 |
| 删除原文件名 | 仍能通过硬链接访问 | 目标路径不存在时成为失效链接 |

普通文件的最后一个硬链接被删除后，如果还有进程打开它，存储空间一般要等最后一个引用释放后才能回收。

## <span style="color:#2058a8">4.</span> <span style="color:#1c304b">如何查看 CPU、内存和磁盘的使用情况？</span> <!-- q:25-3 -->

| 想查什么 | 使用命令 | 重点看什么 |
| --- | --- | --- |
| CPU 占用 | `top`、`htop`、`mpstat -P ALL 1` | 忙进程、各核负载、用户态和内核态占用 |
| 内存 | `free -h`、`vmstat 1` | 可用内存 `available`，是否在频繁换入换出 |
| 磁盘空间 | `df -h`、`du -sh logs/` | 前者看文件系统容量，后者看具体目录占用 |
| 磁盘设备 | `lsblk` | 磁盘、分区和挂载点 |
| 磁盘读写 | `iostat -xz 1` | 读写吞吐量和请求等待时间 |

`mpstat` 和 `iostat` 通常由 `sysstat` 软件包提供。

## <span style="color:#2058a8">5.</span> <span style="color:#1c304b">如何查找并终止一个进程？</span> <!-- q:25-2 -->

**先确认进程身份，再按 PID 发送终止信号。**

1. 用 `pgrep -af java` 查看匹配的 PID 和完整命令行，也可以用 `ps`、`pidof` 或 `top`。
2. 用 `ps -p <PID> -o pid,user,args` 核对目标，执行 `kill -TERM <PID>` 请求正常退出，给程序清理资源的机会。
3. 再次检查进程。若仍未退出且确认需要强制结束，使用 `kill -KILL <PID>`，等价于 `kill -9 <PID>`。这个信号无法捕获，程序没有机会做退出清理。

`pkill` 和 `killall` 可以按名称匹配多个进程，同名实例较多时要先确认范围。
