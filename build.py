"""Build and verify Cloudflare Pages and the standalone HTML from one content model."""
import sys
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT=Path(__file__).resolve().parent

def main():
    if not __debug__:raise SystemExit('Build validation requires Python without -O.')
    def run(*args):
        subprocess.run(args,cwd=ROOT,check=True)
    def python(script):
        run(sys.executable,'-X','utf8',script)
    folder=ROOT/'build'
    folder.mkdir(exist_ok=True)
    out=folder/'out'
    if out.exists():
        with TemporaryDirectory(dir=folder) as tmp:
            out.rename(Path(tmp)/'staging')
    python('scripts/content.py')
    python('tests/compatibility.py')
    run('node','node_modules/vue-tsc/bin/vue-tsc.js','--noEmit')
    for mode in ['production','portable']:
        run('node','node_modules/vite/bin/vite.js','build','--mode',mode)
    python('scripts/assemble.py')

if __name__=='__main__':
    main()
