#!/bin/bash
# Render before running. The only credentials in this installer are verifiers.
set -euo pipefail
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
umask 077
stop() { printf 'STOP %s\n' "$*" >&2; exit 1; }
[[ $(id -u) == 0 ]] || stop 'expected root'
[[ $(ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub -E sha256 | awk '{print $2}') == '@@HOST@@' ]] || stop 'wrong machine'
gate=/usr/local/libexec/juanjuan-deploy.py
[[ $(sha256sum "$gate" | cut -d' ' -f1) == '@@GATE_SHA@@' ]] || stop 'unexpected deployment command'
runuser -u jjdeploy -- env SSH_ORIGINAL_COMMAND=status /usr/bin/python3 -I "$gate"
systemctl is-active --quiet nginx.service || stop 'public nginx inactive'
nginx -t
conf=/etc/nginx/conf.d/juanjuan-ip.conf
[[ -f "$conf" && ! -L "$conf" && $(stat -c %u "$conf") == 0 ]] || stop 'unexpected nginx layout'
getent passwd www-data >/dev/null || stop 'nginx account missing'
nginx -T 2>/dev/null | awk '/^[[:space:]]*user[[:space:]]+www-data[ ;]/ {ok=1} END{exit !ok}' || stop 'unexpected nginx account'
ci=/etc/juanjuan-ci
receiver=/usr/local/libexec/juanjuan-ci.py
unit=/etc/systemd/system/juanjuan-ci
for target in "$ci" "$receiver" "$unit.socket" "$unit@.service" /run/juanjuan-ci.sock; do
  [[ ! -e "$target" && ! -L "$target" ]] || stop "already exists: $target"
done
tmp=$(mktemp -d)
cat >"$tmp/receive" <<'JJ_RECEIVE'
@@RECEIVE@@
JJ_RECEIVE
[[ $(sha256sum "$tmp/receive" | cut -d' ' -f1) == '@@RECEIVE_SHA@@' ]] || stop 'incomplete script'
python3 -I -B -c 'import ast,sys; ast.parse(open(sys.argv[1]).read())' "$tmp/receive"
cat >"$tmp/socket" <<'JJ_SOCKET'
[Unit]
Description=Juanjuan release upload via local nginx
[Socket]
ListenStream=/run/juanjuan-ci.sock
SocketUser=www-data
SocketMode=0600
Accept=yes
MaxConnections=2
RemoveOnStop=true
[Install]
WantedBy=sockets.target
JJ_SOCKET
cat >"$tmp/service" <<'JJ_SERVICE'
[Unit]
Description=Juanjuan restricted GitHub release
[Service]
User=jjdeploy
Group=jjdeploy
ExecStart=/usr/bin/python3 -I -B /usr/local/libexec/juanjuan-ci.py
StandardInput=socket
StandardOutput=null
StandardError=journal
UMask=0077
PrivateTmp=true
ProtectHome=true
RuntimeMaxSec=1200
MemoryMax=256M
TasksMax=16
JJ_SERVICE
cat >"$tmp/location" <<'JJ_LOCATION'
    location = /_juanjuan/release {
        limit_except GET POST { deny all; }
        auth_basic "Juanjuan release";
        auth_basic_user_file /etc/juanjuan-ci/htpasswd;
        client_max_body_size 192m;
        client_body_timeout 60s;
        proxy_http_version 1.1;
        proxy_set_header Connection close;
        proxy_set_header Authorization $http_authorization;
        proxy_set_header X-Juan-SHA256 $http_x_juan_sha256;
        proxy_request_buffering off;
        proxy_read_timeout 400s;
        proxy_pass http://unix:/run/juanjuan-ci.sock;
    }
JJ_LOCATION
python3 -I - "$conf" "$tmp" <<'JJ_PATCH'
from pathlib import Path
import re,sys
p,folder=map(Path,sys.argv[1:])
old=p.read_text()
if '/_juanjuan/release' in old or '127.0.0.1:8941' not in old:
    sys.exit('STOP unexpected existing site config')
entries=list(re.finditer(r'(?m)^[ \t]*location[ \t]+(?:\^~[ \t]+)?/api/?[ \t]*\{',old))
if len(entries)!=1:
    sys.exit('STOP expected exactly one API location')
pos=entries[0].start()
block=re.split(r'(?m)^[ \t]*server\s*\{',old[:pos])[-1]
if not re.search(r'(?m)^[ \t]*listen\s+[^;]*\b443\s+[^;]*\bssl\b',block):
    sys.exit('STOP API location is outside HTTPS')
(folder/'site').write_text(old[:pos]+(folder/'location').read_text()+old[pos:])
JJ_PATCH
printf '%s\n' 'jjactions:@@CRYPT@@' >"$tmp/htpasswd"
printf '%s\n' '@@HEADER_SHA@@' >"$tmp/header"
grep -Eq '^jjactions:\$6\$' "$tmp/htpasswd" && grep -Eq '^[0-9a-f]{64}$' "$tmp/header" || stop 'render first'
cp -p -- "$conf" "$tmp/before"
rollback() {
  trap - ERR
  cp -p -- "$tmp/before" "$conf"
  nginx -t && systemctl reload nginx.service
  systemctl disable --now juanjuan-ci.socket || true
  echo 'STOP original nginx configuration restored; review the new unit files' >&2
  exit 1
}
trap rollback ERR
install -d -m 0755 -o root -g root "$ci"
install -m 0600 "$tmp/before" "$ci/nginx.before"
install -m 0640 -g www-data "$tmp/htpasswd" "$ci/htpasswd"
install -m 0640 -g jjdeploy "$tmp/header" "$ci/header.sha256"
install -m 0644 "$tmp/receive" "$receiver"
install -m 0644 "$tmp/socket" "$unit.socket"
install -m 0644 "$tmp/service" "$unit@.service"
cat "$tmp/site" >"$conf"
nginx -t
systemctl daemon-reload
systemctl enable --now juanjuan-ci.socket
systemctl is-active --quiet juanjuan-ci.socket
systemctl reload nginx.service
trap - ERR
rm -f -- "$tmp"/{before,site,htpasswd,header,receive,socket,service,location}
rmdir "$tmp"
echo JJ_CI_READY
