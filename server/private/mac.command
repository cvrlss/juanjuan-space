#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
url='http://juanjuan.localhost:19662/'
peer='jjviewer@47.93.144.215'
folder="$HOME/.ssh/juanjuan-space"
sock="$folder/link"
function unavailable() {
    printf '\n连接没有建立。请检查网络或解锁码，等待半分钟后再打开。\n'
    read -r -p '按回车关闭窗口。' _ || true
}
trap unavailable ERR
mkdir -p "$folder"
chmod 700 "$folder"
if [ ! -e "$folder/mac" ]; then
    printf '正在为这台 Mac 安装卷卷空间的专用连接。\n'
    /usr/bin/install -m 600 mac "$folder/mac"
    /usr/bin/install -m 600 known_hosts "$folder/known_hosts"
fi
cd "$folder"
if ! /usr/bin/ssh -F /dev/null -S "$sock" -O check "$peer" >/dev/null 2>&1; then
    printf '请输入 Mac 连接包的解锁码，输入时不会显示字符。请勿输入网站密码。\n'
    /usr/bin/ssh -fNT -F /dev/null -S "$sock" -M -i ./mac \
        -o IdentitiesOnly=yes -o ExitOnForwardFailure=yes -o ConnectTimeout=12 \
        -o ServerAliveInterval=15 -o ServerAliveCountMax=2 -o StrictHostKeyChecking=yes \
        -o UserKnownHostsFile=./known_hosts -o PreferredAuthentications=publickey \
        -L 127.0.0.1:19662:127.0.0.1:19662 "$peer"
fi
result=$(/usr/bin/curl --noproxy '*' --max-time 10 --resolve juanjuan.localhost:19662:127.0.0.1 -fsS "${url}healthz")
test "$result" = 'juanjuan-ready'
printf '已连接卷卷空间。可以关闭这个终端窗口。\n%s\n' "$url"
if [ -d '/Applications/Google Chrome.app' ] || [ -d "$HOME/Applications/Google Chrome.app" ]; then
    /usr/bin/open -a 'Google Chrome' "$url"
elif [ -d '/Applications/Microsoft Edge.app' ] || [ -d "$HOME/Applications/Microsoft Edge.app" ]; then
    /usr/bin/open -a 'Microsoft Edge' "$url"
else
    /usr/bin/open "$url"
    printf '如果默认浏览器打不开，请用 Chrome 或 Edge 打开上面的网址。\n'
fi
