"""Windows deployment client. Use python -E -P server/deploy/windows.py status."""
import argparse
import hashlib
import io
import os
from pathlib import Path
import socket
import sys
import time

import paramiko
import win32crypt


HOME = Path(os.environ['LOCALAPPDATA']) / 'Juanjuan-Deploy'
HOST = '47.93.144.215'
USER = 'jjdeploy'
PACKAGE = Path(__file__).resolve().parents[2] / 'build/juanjuan-release.tar.gz'


def credentials():
    client = paramiko.SSHClient()
    client.load_host_keys(str(HOME / 'known_hosts'))
    client.set_missing_host_key_policy(paramiko.RejectPolicy())
    if not client.get_host_keys().lookup(HOST):
        raise ValueError('Missing ECS host key')
    # Decrypt in memory only. Never write or print the unprotected key.
    blob = win32crypt.CryptUnprotectData((HOME/'deploy.dpapi').read_bytes(), None, None, None, 1)[1]
    key = paramiko.Ed25519Key.from_private_key(io.StringIO(blob.decode('ascii')))
    if (HOME/'deploy.pub').read_text('ascii').split()[:2] != [key.get_name(), key.get_base64()]:
        raise ValueError('Local key pair mismatch')
    return client, key


def connect(client, key):
    # Retry the TCP connection only. Never replay a remote operation.
    for attempt in range(1, 5):
        try:
            sock = socket.create_connection((HOST, 22), timeout=6)
            break
        except (TimeoutError, ConnectionResetError):
            if attempt == 4:
                raise
            time.sleep(1)
    try:
        client.connect(HOST, username=USER, pkey=key, sock=sock, timeout=10,
                       auth_timeout=10, banner_timeout=10, allow_agent=False, look_for_keys=False)
        client.get_transport().set_keepalive(15)
    except Exception:
        client.close()
        sock.close()
        raise


def run(client, action, package):
    command = action
    if package:
        command += ' ' + hashlib.file_digest(package, 'sha256').hexdigest()
        package.seek(0)
    with client.get_transport().open_session(timeout=15) as channel:
        channel.settimeout(210)
        channel.set_combine_stderr(True)
        channel.exec_command(command)
        if package:
            try:
                for chunk in iter(lambda: package.read(128 * 1024), b''):
                    channel.sendall(chunk)
            except OSError:
                if not channel.closed:
                    raise
        channel.shutdown_write()
        with channel.makefile('rb') as output:
            print(output.read(16384).decode('utf8', 'replace').rstrip())
        return channel.recv_exit_status()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['local-check', 'status', 'verify', 'deploy', 'restart'])
    action = parser.parse_args().action
    client, key = credentials()
    with client:
        if action == 'local-check':
            print('Public fingerprint:', key.fingerprint)
            print('Pinned server:', client.get_host_keys()[HOST]['ssh-ed25519'].fingerprint)
            return 0
        connect(client, key)
        if action in ('verify', 'deploy'):
            with PACKAGE.open('rb') as archive:
                return run(client, action, archive)
        return run(client, action, None)


if __name__ == '__main__':
    try:
        sys.exit(main())
    except paramiko.AuthenticationException:
        sys.exit('Deployment key was not accepted. Check the key installation on the ECS.')
    except paramiko.BadHostKeyException:
        sys.exit('Unexpected server host key. Check the ECS identity before continuing.')
    except (OSError, ValueError, paramiko.SSHException) as error:
        sys.exit(f'{type(error).__name__}: {error}. Check status before retrying a deployment.')
