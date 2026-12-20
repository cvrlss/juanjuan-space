"""Run the mobile browser test against a local, isolated static server."""
from pathlib import Path
import http.server
import os
import subprocess
import threading

base = Path(__file__).resolve().parent

class Local(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(base/'lazy-site'), **kw)
    def log_message(self, *a):
        pass

with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Local) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        env = dict(os.environ, BASE=f'http://127.0.0.1:{server.server_port}/',
                   NODE_PATH=str(base.parent/'pages/node_modules'))
        subprocess.run(['node', str(base/'smoke.cjs')], env=env, check=True, timeout=150)
    finally:
        server.shutdown()
