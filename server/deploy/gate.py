"""Root-owned forced command. Runs as jjdeploy, never as root."""
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time

ROOT = Path('/var/www/juanjuan-space')
LIVE = ROOT / 'current'
STORE = ROOT / 'by-jjdeploy'
NEXT = STORE / 'next'
SERVICE = 'juanjuan.service'
MIB = 1024 * 1024
ALLOWED = re.compile(
    r'app\.mjs|SHA256SUMS|public/(?:index\.html|licenses\.txt|'
    r'(?:assets|data|media)/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,200})'
)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def unpack(stream, folder):
    # Never extract paths, modes, links or ownership supplied by the archive.
    digests = {}
    total = 0
    with tarfile.open(fileobj=stream, mode='r|gz') as archive:
        for entry in archive:
            name = entry.name
            total += entry.size
            require(len(digests) < 4096 and entry.isreg() and ALLOWED.fullmatch(name)
                    and name not in digests, 'unexpected archive member')
            require(0 <= entry.size <= 32*MIB and total <= 320*MIB, 'release too large')
            path = folder / name
            path.parent.mkdir(exist_ok=True, parents=True)
            digest = hashlib.sha256()
            with archive.extractfile(entry) as src, path.open('xb') as target:
                for buf in iter(lambda: src.read(128*1024), b''):
                    digest.update(buf)
                    target.write(buf)
            digests[name] = digest.hexdigest()
    require({'app.mjs', 'public/index.html', 'SHA256SUMS'} <= digests.keys(), 'incomplete')
    del digests['SHA256SUMS']
    expected = ''.join(f'{digests[k]}  {k}\n' for k in sorted(digests))
    require((folder/'SHA256SUMS').read_bytes() == expected.encode(), 'bad manifest')
    return len(digests)


def healthy():
    c = http.client.HTTPConnection('127.0.0.1', 8941, timeout=2)
    try:
        c.request('GET', '/api/library?view=index', headers={'X-Juan': '1'})
        r = c.getresponse()
        data = json.loads(r.read(2*MIB))
        return r.status == 200 and data.get('owner') is False and isinstance(data.get('items'), list)
    except (OSError, ValueError, http.client.HTTPException, AttributeError):
        return False
    finally:
        c.close()


def restart():
    subprocess.run(['/usr/bin/sudo', '-n', '/usr/bin/systemctl', 'restart', SERVICE],
                   check=True, stdin=subprocess.DEVNULL, timeout=90)
    for _ in range(18):
        if healthy():
            return
        time.sleep(0.5)
    raise RuntimeError('backend did not recover')


def switch(target):
    # Only a fixed rename is privileged. The parent and Java worker stay root-owned.
    require(LIVE.is_symlink() and (target/'public/index.html').is_file()
            and (target/'app.mjs').is_file(), 'bad release layout')
    if NEXT.is_symlink():
        NEXT.unlink()
    NEXT.symlink_to(target, target_is_directory=True)
    subprocess.run(['/usr/bin/sudo', '-n', '/usr/bin/mv', '-Tf', str(NEXT), str(LIVE)],
                   check=True, stdin=subprocess.DEVNULL)


def activate(folder):
    previous = LIVE.resolve(strict=True)
    require(healthy(), 'existing backend not healthy')
    switch(folder)
    try:
        restart()
    except Exception:
        switch(previous)
        restart()
        raise RuntimeError('health check failed, previous release restored')


def main():
    import fcntl
    import signal
    import resource
    os.umask(0o022)
    require(os.geteuid() != 0, 'must run unprivileged')
    cmd = os.environ.get('SSH_ORIGINAL_COMMAND', '')
    if cmd == 'status':
        print('release:', LIVE.resolve(strict=True).name)
        if os.access(LIVE/'SHA256SUMS', os.R_OK):
            print('manifest:', hashlib.sha256((LIVE/'SHA256SUMS').read_bytes()).hexdigest())
        require(healthy(), 'backend unhealthy')
        print('JJ_DEPLOY_READY')
        return
    upload = re.fullmatch(r'(verify|deploy) ([0-9a-f]{64})', cmd)
    require(cmd == 'restart' or upload, 'only status, restart, verify and deploy allowed')
    with (STORE/'.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if cmd == 'restart':
            restart()
            print('JJ_RESTART_OK')
            return
        require(shutil.disk_usage(STORE).free > 1024*MIB, 'insufficient disk space')
        resource.setrlimit(resource.RLIMIT_AS, (384*MIB, 384*MIB))
        signal.alarm(1200)
        folder = Path(tempfile.mkdtemp(prefix='release-', dir=STORE))
        try:
            with tempfile.TemporaryFile(dir=STORE) as archive:
                digest = hashlib.sha256()
                for part in iter(lambda: sys.stdin.buffer.read(256*1024), b''):
                    require(archive.tell()+len(part) <= 192*MIB, 'upload too large')
                    digest.update(part)
                    archive.write(part)
                require(digest.hexdigest() == upload[2], 'transfer incomplete')
                archive.seek(0)
                count = unpack(archive, folder)
            signal.alarm(0)
            print('verified files:', count)
            if upload[1] == 'deploy':
                # Finish the switch or recovery even if the SSH client disconnects.
                signal.signal(signal.SIGHUP, signal.SIG_IGN)
                folder.chmod(0o755)
                activate(folder)
                print('JJ_DEPLOY_OK', folder.name)
            else:
                print('JJ_VERIFY_OK')
        finally:
            if LIVE.resolve() != folder:
                shutil.rmtree(folder)


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print('error:', str(error)[:200], file=sys.stderr)
        sys.exit(1)
