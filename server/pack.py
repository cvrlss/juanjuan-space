"""Package a verified build without local databases, credentials, tests or tool caches."""
from pathlib import Path
import hashlib
import subprocess
import tarfile
import os

root=Path(__file__).resolve().parents[1]
os.chdir(root)
subprocess.run(['node','server/build.mjs'],check=True)
public=root/'backend/public'
assert (public/'index.html').exists()
path=root/'build/juanjuan-release.tar.gz'
files={'app.mjs':root/'build/server/app.mjs'}
for file in public.rglob('*'):
    if not file.is_file() or file.name in ('_routes.json','_headers'):continue
    rel=file.relative_to(public)
    assert not file.is_symlink() and (rel.parts[0] in ('assets','data','media') or str(rel) in ('index.html','licenses.txt')), rel
    files['public/'+rel.as_posix()]=file
manifest=root/'build/server/SHA256SUMS'
manifest.write_bytes(''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+k+'\n' for k,p in sorted(files.items())).encode())
files['SHA256SUMS']=manifest
with tarfile.open(path,'w:gz',compresslevel=3) as bundle:
    for name,p in files.items():bundle.add(p,arcname=name)
print(path.name, path.stat().st_size, len(files), 'entries')
