"""Systemd accepts connections only from the web user. One length-prefixed UTF-8 source per job."""
import fcntl
import json
import os
import select
import socket
import subprocess
import time

LIMIT = 32768
DOCKER = '/usr/bin/docker'


def run(client, data):
    name = 'juanjuan-java-' + os.urandom(12).hex()
    command = [DOCKER, 'run', '--name', name, '--pull=never', '--rm', '-i',
               '--network=none', '--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges',
               '--user=65534:65534', '--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=32m,mode=1777',
               '--workdir=/tmp', '--pids-limit=48', '--memory=384m', '--memory-swap=384m',
               '--cpus=0.8', '--ulimit=cpu=8:9', '--ulimit=nofile=128:128',
               '--log-driver=none', 'juanjuan-jdk:21']
    start = time.monotonic()
    output = bytearray()
    job = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                           stderr=subprocess.STDOUT, bufsize=0)
    try:
        while True:
            remaining = start + 10 - time.monotonic()
            if remaining <= 0:
                return 'timeout', output
            reads, writes, _ = select.select([client, job.stdout], [job.stdin] if data else [], [], remaining)
            if client in reads:
                return 'stopped', output
            if writes:
                try:
                    data = data[os.write(job.stdin.fileno(), data[:4096]):]
                except BrokenPipeError:
                    data = b''
                if not data:
                    job.stdin.close()
            if job.stdout in reads:
                chunk = job.stdout.read(4096)
                if not chunk:
                    code = job.wait(timeout=2)
                    if code in (125, 126, 127):
                        return 'failed', b''
                    return {0:'ok', 2:'compile', 3:'entry', 137:'memory'}.get(code, 'exception'), output
                output.extend(chunk)
                if len(output) > LIMIT:
                    return 'limit', output[:LIMIT]
    finally:
        if job.poll() is None:
            try:
                subprocess.run([DOCKER, 'rm', '-f', name], timeout=4, stdout=subprocess.DEVNULL,
                               stderr=subprocess.DEVNULL, check=False)
            finally:
                if job.poll() is None:
                    job.kill()
                job.wait()


def serve(client):
    client.settimeout(4)
    # Prevent two site tabs from competing for the server's remaining memory.
    with open(__file__, 'rb') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return 'busy', b''
        size = int.from_bytes(client.recv(4, socket.MSG_WAITALL), 'big')
        if not 0 < size <= 192000:
            return 'failed', b''
        data = bytearray()
        while len(data) < size:
            part = client.recv(size - len(data))
            if not part:
                return 'stopped', b''
            data.extend(part)
        return run(client, data)


if __name__ == '__main__':
    with socket.socket(fileno=0) as connection:
        try:
            status, result = serve(connection)
            if status != 'stopped':
                connection.sendall(json.dumps({'status': status, 'output':result.decode('utf-8', 'replace')},
                                              ensure_ascii=False).encode())
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            pass
