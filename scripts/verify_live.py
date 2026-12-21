"""Read-only production check. Never print items returned by the library API."""
from pathlib import Path
import json
import os
import subprocess
import time

site = 'https://www.juanjuan.bond/'
public = Path(__file__).resolve().parents[1]/'backend/public'

def fetch(key):
    return subprocess.check_output(['curl', '-fsS', '--compressed', '--max-time', '18', '-H', 'X-Juan: 1', site+key])

def check():
    if fetch('') != (public/'index.html').read_bytes():
        raise ValueError('Domain is not serving the new build yet')
    for prefix in ('bank-0', 'course-0', 'algo-103', 'review'):
        asset, = (public/'data').glob(prefix+'.*.json')
        if fetch(asset.relative_to(public).as_posix()) != asset.read_bytes():
            raise ValueError('Content mismatch: '+prefix)
    manifest = json.loads((public.parents[1]/'build/web/.vite/manifest.json').read_text('utf8'))
    for resource in [manifest['frontend/src/main.ts']['file'], *manifest['frontend/src/main.ts']['css']]:
        if fetch(resource) != (public/resource).read_bytes():
            raise ValueError('Published entry files do not match build')
    private = subprocess.check_output(['curl','-sS','-o',os.devnull,'-w','%{http_code}',
                                       '--max-time','18','-H','X-Juan: 1',site+'api/learning'])
    if private != b'401':
        raise ValueError('Private learning records are not protected')
    library = json.loads(fetch('api/library?view=index'))
    if library.get('owner') is not False or not isinstance(library.get('items'), list):
        raise ValueError('Public library API check failed')

if __name__=='__main__':
    for attempt in range(1,9):
        try:
            check()
            print('Production HTML, study modules and guest API verified.')
            break
        except (subprocess.CalledProcessError, ValueError, KeyError):
            if attempt == 8:
                raise SystemExit('Production checks failed. Inspect Pages deployment and domain status.')
            print(f'Waiting for production, attempt {attempt}/8',flush=True)
            time.sleep(8)
