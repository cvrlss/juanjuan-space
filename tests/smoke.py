"""Run the browser suite against a throwaway local Pages + D1 instance."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
import json
import os
import secrets
import signal
import socket
import ssl
import subprocess
import sys
import time
import urllib.request

root = Path(__file__).resolve().parents[1]
pages = root/'backend'
cli = ['node', 'node_modules/wrangler/bin/wrangler.js']
env = dict(os.environ, WRANGLER_SEND_METRICS='false', WRANGLER_HIDE_BANNER='true')
windows = os.name == 'nt'

def derive(value, salt, count):
    return hashlib.pbkdf2_hmac('sha256', value.encode(), salt.encode(), count, 32).hex()

def prepare(folder, password):
    salt = secrets.token_hex(24)
    proof = derive(password, 'juanjuan.bond:owner:v1:juan-admin', 600000)
    verifier = derive(proof, salt, 12000)
    init = folder/'init.sql'
    schema = '\n'.join(p.read_text('utf8') for p in sorted((pages/'migrations').glob('*.sql')))
    init.write_text(schema +
                    f"\nINSERT INTO site_owner VALUES(1,'admin','{salt}','{verifier}');\n", 'utf8')
    subprocess.run(cli+['d1','execute','juanjuan-study','--local','--persist-to',str(folder),
                        '--file',str(init)], cwd=pages, check=True, env=env, stdout=subprocess.DEVNULL)
    init.unlink()

def run(folder):
    password = secrets.token_urlsafe(28)
    prepare(folder, password)
    with socket.socket() as temp:
        temp.bind(('127.0.0.1',0))
        port = str(temp.getsockname()[1])
    url = f'https://127.0.0.1:{port}/'
    args = ['pages','dev','public','--ip','127.0.0.1','--port',port,'--local-protocol','https',
            '--persist-to',str(folder),'--show-interactive-dev-session=false']
    server = subprocess.Popen(cli+args,cwd=pages,env=env,start_new_session=not windows,
                              stdout=subprocess.DEVNULL)
    try:
        # Wrangler uses a self-signed certificate on loopback.
        local = urllib.request.build_opener(urllib.request.ProxyHandler({}),
            urllib.request.HTTPSHandler(context=ssl._create_unverified_context()))
        req = urllib.request.Request(url+'api/library?view=index',headers={'X-Juan':'1'})
        for _ in range(150):
            if server.poll() is not None:
                raise RuntimeError('Pages stopped during startup')
            try:
                with local.open(req,timeout=2) as response:
                    assert json.load(response)=={'owner':False,'items':[]}
                    break
            except OSError:
                time.sleep(.5)
        else:
            raise RuntimeError('Local Pages did not start')
        subprocess.run(['node','tests/smoke.cjs'],cwd=root,check=True,timeout=260,
                       env=dict(env,BASE=url,E2E_PASSWORD=password,E2E_DIR=str(folder)))
    finally:
        if server.poll() is None:
            if windows:
                subprocess.run(['taskkill.exe','/PID',str(server.pid),'/T','/F'],stdout=subprocess.DEVNULL)
            else:
                os.killpg(server.pid,signal.SIGTERM)
        server.wait(timeout=20)

if __name__=='__main__':
    config=pages/'wrangler.json'
    previous=config.read_bytes() if config.exists() else None
    try:
        subprocess.run([sys.executable,'scripts/configure.py','--local'],cwd=root,check=True)
        (pages/'.test').mkdir(exist_ok=True)
        with TemporaryDirectory(dir=pages/'.test',ignore_cleanup_errors=True) as name:
            run(Path(name))
    finally:
        if previous is None:config.unlink(missing_ok=True)
        else:config.write_bytes(previous)
