"""Generate a public-only, single-file Cloud Assistant installer for this ECS."""
from pathlib import Path
import hashlib
import os
import re
import subprocess
import sys


def main():
    folder = Path(__file__).resolve().parent
    keys = Path(os.environ['LOCALAPPDATA'])/'Juanjuan-Deploy'
    keygen = Path(os.environ['WINDIR'])/'System32/OpenSSH/ssh-keygen.exe'

    def fingerprint(name):
        return subprocess.check_output([str(keygen), '-lf', str(keys/name), '-E', 'sha256'],
                                       text=True).split()[1]

    public = (keys/'deploy.pub').read_text('ascii').strip()
    if not re.fullmatch(r'ssh-ed25519 [A-Za-z0-9+/=]+ juanjuan-deploy-win', public):
        sys.exit('Unexpected public key format')
    gate = (folder/'gate.py').read_text('utf-8').rstrip()
    script = (folder/'install.sh').read_text('utf-8')
    for tag, value in {
        'PUBLIC_KEY': public,
        'HOST_FP': fingerprint('known_hosts'),
        'DEPLOY_FP': fingerprint('deploy.pub'),
        'GATE_SHA': hashlib.sha256((gate+'\n').encode()).hexdigest(),
        'GATE': gate
    }.items():
        script = script.replace('@@'+tag+'@@', value)
    content = script.encode('utf-8')
    if len(content) > 18*1024 or b'@@' in content or b'PRIVATE KEY' in content:
        sys.exit('Unexpected installer format')
    target = Path(sys.argv[1])
    target.write_bytes(content)
    print(target, len(content), hashlib.sha256(content).hexdigest())


if __name__ == '__main__':
    main()
