"""Render Cloud Assistant script with verifiers only. Supply a random credential via stdin."""
import base64
import hashlib
from pathlib import Path
import re
import subprocess
import sys


def render(host, password):
    if not re.fullmatch(r'SHA256:[a-zA-Z0-9+/]{43}', host):
        raise ValueError('Expected pinned Ed25519 host fingerprint')
    if not re.fullmatch(rb'[a-zA-Z0-9_-]{48}', password):
        raise ValueError('Expected 36 random bytes encoded as base64url')
    folder = Path(__file__).resolve().parent
    htpasswd = subprocess.check_output(['openssl', 'passwd', '-6', '-stdin'],
                                       input=password+b'\n').strip().decode('ascii')
    if not re.fullmatch(r'\$6\$[./A-Za-z0-9]+\$[./A-Za-z0-9]+', htpasswd):
        raise ValueError('Invalid password verifier')
    header = b'Basic '+base64.b64encode(b'jjactions:'+password)
    script = (folder/'install-ci.sh').read_text('utf-8')
    receive = (folder/'receive.py').read_text('utf-8').rstrip()
    gate = (folder/'gate.py').read_text('utf-8').rstrip()
    for k, v in {
        'HOST': host, 'CRYPT': htpasswd, 'HEADER_SHA': hashlib.sha256(header).hexdigest(),
        'RECEIVE': receive, 'RECEIVE_SHA': hashlib.sha256((receive+'\n').encode()).hexdigest(),
        'GATE_SHA': hashlib.sha256((gate+'\n').encode()).hexdigest()
    }.items():
        script = script.replace('@@'+k+'@@', v)
    data = script.encode('utf-8')
    if b'@@' in data or password in data or header in data or len(data) > 18*1024:
        raise ValueError('Invalid rendered command')
    return data


if __name__ == '__main__':
    content = render(sys.argv[1], sys.stdin.buffer.readline().strip())
    with Path(sys.argv[2]).open('xb') as out:
        out.write(content)
    print(hashlib.sha256(content).hexdigest())
