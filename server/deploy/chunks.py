"""Carry one generation of public, fingerprinted frontend chunks in an ECS release."""
import hashlib
import json
from pathlib import Path
import re

# Only asset filenames produced by this site's Vite build. No URL, data or server paths.
CHUNK = re.compile(r'[A-Za-z0-9_][A-Za-z0-9_.-]{0,170}-[A-Za-z0-9_-]{8}\.(?:js|css)')
DIGEST = re.compile('[0-9a-f]{64}')


def sha(data):
    return hashlib.sha256(data).hexdigest()


def checked(files):
    if (not isinstance(files, dict) or len(files) > 128
            or not all(CHUNK.fullmatch(name) and isinstance(digest, str)
                       and DIGEST.fullmatch(digest) for name, digest in files.items())):
        raise ValueError('Invalid frontend asset list')
    return files


def inventory(home):
    return 'assets/chunks-' + home + '.json'


def previous(read, current):
    # The release immediately before this change predates the public inventory.
    # Its pinned digests also make the first upgrade verifiable.
    live = sha(read('/'))
    info = json.loads(Path(__file__).with_name('bootstrap-assets.json').read_bytes())
    if info['home'] != live:
        info = json.loads(read('/' + inventory(live)))
    active = checked(info['current'])
    if info['home'] != live or not active:
        raise ValueError('Asset list does not match the active site')
    # Re-deploying the same frontend (including a backend-only update) must
    # preserve the previous set rather than rotating it away.
    old = checked(info['retained']) if active == current else active
    for name, digest in sorted(old.items()):
        if name in current:
            if digest != current[name]:
                raise ValueError('Conflicting frontend asset: ' + name)
            continue
        data = read('/assets/' + name)
        if sha(data) != digest:
            raise ValueError('Corrupt previous frontend asset: ' + name)
        yield name, data
    if sha(read('/')) != live:
        raise ValueError('Active frontend changed while preparing release')


def include_chunks(files, staging, read=None):
    """Extend the package only. Never change the locally built site or its entry point."""
    home = sha(files['public/index.html'].read_bytes())
    current = checked({Path(key).name: sha(file.read_bytes()) for key, file in files.items()
                       if key.startswith('public/assets/') and file.suffix in {'.js', '.css'}})
    if not current:
        raise ValueError('No frontend assets')
    retained = {}
    if read:
        for name, data in previous(read, current):
            path = staging / name
            path.write_bytes(data)
            files['public/assets/' + name] = path
            retained[name] = sha(data)
    index = staging / 'chunks.json'
    index.write_text(json.dumps(dict(home=home, current=current, retained=retained),
                                sort_keys=True, separators=(',', ':')), encoding='ascii')
    files['public/' + inventory(home)] = index
    print('Frontend chunks:', len(current), 'current,', len(retained), 'retained')
