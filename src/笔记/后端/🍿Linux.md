# 🍿Linux（这个章节面试考的很少，我尽量给大家精简题目，减轻大家背八股的负担）

以下5题足够了，事实上我面试这么多次，只被问过第一第二题。。这个章节确实没啥好考的，除了问你点命令还能问你啥？

## <span style="color:#2058a8">1.</span> <span style="color:#1c304b">linux常用命令</span> <!-- q:25-0 -->

:::color2

- <strong>文件与目录操作</strong>：ls（列出目录内容）、cd（切换目录）、pwd（显示当前路径）、mkdir（创建目录）、rmdir（删除空目录）、rm（删除文件或目录）、cp（复制）、mv（移动或重命名）、touch（创建空文件或更新时间戳）。
- 文件查看与编辑：cat（连接文件并打印）、more/less（分页查看）、head/tail（查看文件头/尾）、vim/nano（文本编辑）。
- 权限管理：chmod（修改权限）、chown（修改所有者）、chgrp（修改所属组）。<br>总结：背上面这些足够了，其实还有很多命令

:::

## <span style="color:#2058a8">2.</span> <span style="color:#1c304b">如何创建、删除、重命名文件和目录？请写出对应命令</span> <!-- q:25-1 -->

:::color2

- <strong>创建文件</strong>：<br>touch filename（创建空文件或更新时间戳）<br>使用重定向：&gt; filename（创建空文件，如果已存在则清空）<br>编辑器：vim filename（保存后创建）
- 创建目录：<br>mkdir dirname（创建单个目录）<br>mkdir -p path/to/dir（递归创建多级目录）
- 删除文件：<br>rm filename（删除文件，需确认）<br>rm -f filename（强制删除，不提示）
- 删除目录：<br>rmdir dirname（只能删除空目录）<br>rm -r dirname（递归删除目录及其内容）<br>rm -rf dirname（强制递归删除，谨慎使用）
- 重命名文件或目录：<br>mv oldname newname（移动或重命名，在同一目录下即为重命名）<br>mv file1 file2 dir/（将文件移动到目录）

:::

## <span style="color:#2058a8">3.</span> <span style="color:#1c304b">如何查找并杀死一个进程</span> <!-- q:25-2 -->

查找进程常用 ps、pgrep、pidof 或 top，杀死进程用 kill 命令。

:::color2

- 查找进程：
  - ps aux | grep 进程名：列出所有进程并过滤。
  - pgrep 进程名：直接输出匹配进程的 PID。
  - pidof 进程名：输出进程的 PID（用于单个程序）。
- 杀死进程：
  - kill PID：默认发送 TERM 信号（15），请求正常终止。
  - kill -9 PID：强制杀死，无法被捕获。
  - pkill 进程名：直接根据进程名杀死。
  - killall 进程名：杀死所有同名进程。

:::

## <span style="color:#2058a8">4.</span> <span style="color:#1c304b">如何查看系统的CPU、内存和磁盘使用情况</span> <!-- q:25-3 -->

:::color2

- CPU 和内存：
  - top / htop：动态显示 CPU 和内存使用率，以及每个进程的资源占用。
  - free -h：查看内存总量、已用、可用（-h 人性化显示）。
  - vmstat：报告虚拟内存、CPU 活动等。
  - mpstat（需安装 sysstat）：显示每个 CPU 的使用情况。
- 磁盘使用：
  - df -h：查看文件系统的磁盘空间占用情况（总大小、已用、可用、挂载点）。
  - du -sh 目录：查看指定目录的总大小（-s 汇总，-h 人性化）。
  - lsblk：列出块设备（磁盘分区）信息。
  - iostat（需安装 sysstat）：查看磁盘 I/O 统计。

:::

## <span style="color:#2058a8">5.</span> <span style="color:#1c304b">什么是软链接和硬链接？它们有什么区别？</span> <!-- q:25-4 -->

:::color2

- 硬链接（Hard Link）：
  - 通过索引节点（inode）进行连接。多个文件名指向同一个 inode（同一个数据块）。
  - 硬链接不能跨文件系统，也不能链接目录（避免循环引用）。
  - 删除其中一个硬链接，不影响其他链接访问数据，只有当所有硬链接都被删除，数据才会被释放。
  - 命令：ln 源文件 硬链接名
- 软链接（Symbolic Link / Soft Link）：
  - 类似于 Windows 的快捷方式，是一个特殊的文件，内容指向另一个文件或目录的路径。
  - 可以跨文件系统，也可以链接目录。
  - 如果源文件被删除，软链接成为“死链接”（指向不存在的文件）。
  - 命令：ln -s 源文件 软链接名

:::
