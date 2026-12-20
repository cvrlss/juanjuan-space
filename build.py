"""Build the static bundle, the Pages site and the editable field catalog."""
from pathlib import Path
from subprocess import run
import json
import os
import sys
import shutil

ROOT = Path(__file__).resolve().parent

def main():
    if not __debug__:
        raise SystemExit("Build checks require Python without -O.")
    npm = shutil.which('npm.cmd' if os.name == 'nt' else 'npm')
    if not npm:
        raise SystemExit('Install Node.js with npm first.')
    run([npm, 'run', 'build'], cwd=ROOT/'src/writer', check=True)
    for script, *args in [
        ('src/build.py',),
        ('scripts/webbuild.py',),
        ('scripts/on_demand.py', '--package'),
        ('pages/build.py',),
    ]:
        run([sys.executable, '-X', 'utf8', script, *args], cwd=ROOT, check=True)
    public = ROOT/'pages/public'
    catalog = json.loads((ROOT/'pages/catalog.json').read_text('utf-8'))
    for path in (public/'data').glob('algo-*.json'):
        n = path.name.split('.')[0].split('-')[1]
        assert all(k+n in catalog for k in 'azj'), path.name
    assert json.loads((public/'_routes.json').read_text('utf-8'))['include'] == ['/api/*']
    assert not any(p.suffix in ('.sql','.py','.env','.sqlite') or p.stat().st_size > 25*1024*1024
                   for p in public.rglob('*') if p.is_file())
    print('Pages build and editor catalog verified.')

if __name__ == '__main__':
    main()
