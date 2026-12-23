#!/bin/bash
# Run the rendered copy once via Alibaba Cloud Assistant, as root on the intended ECS.
set -euo pipefail
umask 077
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
export LC_ALL=C
test "$(id -u)" = 0
pub='@@PUBLIC_KEY@@'
hostfp='@@HOST_FP@@'
keyfp='@@DEPLOY_FP@@'
site=/var/www/juanjuan-space
home=/var/lib/jjdeploy
dir=$site/by-jjdeploy
keyfile=$home/.ssh/authorized_keys
gate=/usr/local/libexec/juanjuan-deploy.py
policy=/etc/sudoers.d/juanjuan-deploy
fail() { echo "Stopped: $*" >&2; exit 1; }
for bin in ssh-keygen sshd visudo sudo python3 runuser systemctl useradd; do
  command -v "$bin" >/dev/null || fail "missing $bin"
done
fingerprint() { ssh-keygen -lf "$1" -E sha256 | awk '{print $2}'; }
[[ $pub == 'ssh-ed25519 '* && $hostfp == SHA256:* && $keyfp == SHA256:* ]] || fail 'use the rendered installer'
[[ $(fingerprint /etc/ssh/ssh_host_ed25519_key.pub) == "$hostfp" ]] || fail 'unexpected host'
[[ -L $site/current && -f $site/current/SHA256SUMS && -f $site/current/app.mjs ]] || fail 'unexpected site layout'
[[ $(systemctl show -p User --value juanjuan.service) == juanjuan ]] || fail 'wrong application account'
[[ $(stat -c %u "$site") == 0 && ! -L $site ]] || fail 'site root must be root-owned'
sshd -t
work=$(mktemp -d)
trap 'rm -f "$work/pub" "$work/gate.py" "$work/key" "$work/policy"; rmdir "$work"' EXIT
printf '%s\n' "$pub" >"$work/pub"
[[ $(fingerprint "$work/pub") == "$keyfp" ]] || fail 'public key mismatch'
printf 'restrict,command="/usr/bin/python3 -I %s" %s\n' "$gate" "$pub" >"$work/key"
cat >"$work/gate.py" <<'END_JUANJUAN_GATE'
@@GATE@@
END_JUANJUAN_GATE
[[ $(sha256sum "$work/gate.py" | awk '{print $1}') == '@@GATE_SHA@@' ]] || fail 'incomplete command'
python3 -I -B -c 'import ast,sys; ast.parse(open(sys.argv[1]).read())' "$work/gate.py"
cat >"$work/policy" <<'END_SUDO'
jjdeploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart juanjuan.service, /usr/bin/mv -Tf /var/www/juanjuan-space/by-jjdeploy/next /var/www/juanjuan-space/current
END_SUDO
chmod 0440 "$work/policy"
visudo -cqf "$work/policy"
if id jjdeploy >/dev/null 2>&1; then
  [[ ! -L $home && -f $home/provisioned && $(stat -c %u "$home/provisioned") == 0 ]] || fail 'unrelated account exists'
  grep -Fxq "$keyfp" "$home/provisioned" || fail 'account belongs to another key'
  [[ -f $keyfile ]] || fail 'key absent or revoked; review manually'
  cmp -s "$work/key" "$keyfile" && cmp -s "$work/policy" "$policy" && cmp -s "$work/gate.py" "$gate" || fail 'configuration differs'
else
  for p in "$home" "$dir" "$gate" "$policy"; do
    [[ ! -e $p && ! -L $p ]] || fail "path already exists: $p"
  done
  useradd --system --user-group --no-create-home --home-dir "$home" --shell /bin/sh jjdeploy
  install -d -o root -g root -m 0755 "$home" "$home/.ssh"
  printf '%s\n' "$keyfp" >"$home/provisioned"
  install -d -o jjdeploy -g jjdeploy -m 0755 "$dir"
  [[ -d /usr/local/libexec ]] || install -d -m 0755 /usr/local/libexec
  install -o root -g root -m 0644 "$work/gate.py" "$gate"
  install -o root -g root -m 0440 "$work/policy" "$policy"
fi
[[ $(id -nG jjdeploy) == jjdeploy && $(passwd -S jjdeploy | awk '{print $2}') == L ]] || fail 'check groups or password lock'
for p in "$home" "$home/.ssh" "$site" "$site/runner" "$gate" "$policy" /var/lib/juanjuan/site.sqlite; do
  if runuser -u jjdeploy -- test -w "$p"; then fail "unexpected write access: $p"; fi
done
if runuser -u jjdeploy -- test -r /var/lib/juanjuan/site.sqlite; then fail 'database readable by deploy account'; fi
sshd -T -C user=jjdeploy,host=localhost,addr=127.0.0.1 | awk '$1=="authorizedkeysfile" && /\.ssh\/authorized_keys( |$)/ {ok=1} END {exit !ok}'
visudo -cq
runuser -u jjdeploy -- sudo -n -l /usr/bin/systemctl restart juanjuan.service >/dev/null
runuser -u jjdeploy -- sudo -n -l /usr/bin/mv -Tf "$dir/next" "$site/current" >/dev/null
runuser -u jjdeploy -- env SSH_ORIGINAL_COMMAND=status /usr/bin/python3 -I "$gate"
if runuser -u jjdeploy -- env SSH_ORIGINAL_COMMAND=shell /usr/bin/python3 -I "$gate" >/dev/null 2>&1; then fail 'unexpected command allowed'; fi
if [[ ! -e $keyfile ]]; then install -o root -g root -m 0644 "$work/key" "$keyfile"; fi
printf 'JJ_KEY_INSTALLED %s\n' "$(fingerprint "$keyfile")"
