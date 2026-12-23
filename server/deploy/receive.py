"""One request on a systemd Unix socket behind the authenticated Nginx location."""
import hashlib
import hmac
from http.server import BaseHTTPRequestHandler
import json
from pathlib import Path
import re
import socket
import subprocess
import tempfile


PATH = '/_juanjuan/release'
GATE = '/usr/local/libexec/juanjuan-deploy.py'
AUTH = Path('/etc/juanjuan-ci/header.sha256')
LIMIT = 192 * 1024 * 1024


def gate(command, body=subprocess.DEVNULL):
    # Same restrictions and lock as the Windows SSH client. No shell input.
    result = subprocess.run(['/usr/bin/python3', '-I', GATE],
                            env={'SSH_ORIGINAL_COMMAND': command, 'PATH': '/usr/bin:/bin'},
                            stdin=body, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                            timeout=360, check=True)
    return result.stdout.decode('ascii').splitlines()


def status():
    lines = gate('status')
    if len(lines) != 3 or lines[2] != 'JJ_DEPLOY_READY':
        raise ValueError('unhealthy')
    manifest = lines[1].removeprefix('manifest: ')
    if not re.fullmatch('[0-9a-f]{64}', manifest):
        raise ValueError('manifest missing')
    return {'release': lines[0].removeprefix('release: '), 'manifest': manifest}


class Release(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Do not log request headers or arbitrary client input.

    def reply(self, code, result=None):
        data = json.dumps(result or {'ok': False}).encode('ascii')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def receive(self):
        # Verify the same high-entropy credential even on direct local socket use.
        auth = hashlib.sha256(self.headers.get('Authorization', '').encode('latin1')).hexdigest()
        if self.path != PATH or not hmac.compare_digest(auth, AUTH.read_text('ascii').strip()):
            return self.reply(403)
        if self.command == 'GET':
            return self.reply(200, status())
        length = self.headers.get('Content-Length', '')
        digest = self.headers.get('X-Juan-SHA256', '')
        if ('Transfer-Encoding' in self.headers or len(self.headers.get_all('Content-Length', [])) != 1
                or not re.fullmatch('[1-9][0-9]{0,8}', length) or int(length) > LIMIT
                or not re.fullmatch('[0-9a-f]{64}', digest)):
            return self.reply(400)
        with tempfile.TemporaryFile(dir='/var/www/juanjuan-space/by-jjdeploy') as bundle:
            left = int(length)
            check = hashlib.sha256()
            while left:
                piece = self.rfile.read(min(left, 128*1024))
                if not piece:
                    return self.reply(400)
                bundle.write(piece)
                check.update(piece)
                left -= len(piece)
            if check.hexdigest() != digest:
                return self.reply(422)
            bundle.seek(0)
            lines = gate('deploy ' + digest, bundle)
        if not lines or not lines[-1].startswith('JJ_DEPLOY_OK '):
            raise ValueError('activation failed')
        self.reply(200, status())

    def do_GET(self):
        try:
            self.receive()
        except (ValueError, OSError, subprocess.SubprocessError):
            self.reply(503)

    do_POST = do_GET


if __name__ == '__main__':
    with socket.socket(fileno=0) as connection:
        connection.settimeout(75)
        Release(connection, ('localhost', 0), None)
